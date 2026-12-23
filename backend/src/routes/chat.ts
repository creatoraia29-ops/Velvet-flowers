import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { runMultiAgentOrchestrator } from '../services/agents/orchestratorAgent.js';

export const chatRouter = Router();

const chatSchema = z.object({
  sessionId: z.string().optional(),
  message: z.string().min(1, 'Введите сообщение').max(1500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      }),
    )
    .optional(),
});

// Server-Sent Events endpoint for real-time agent status visualization
chatRouter.post('/stream', async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Некорректный запрос' });
    return;
  }

  const sessionId = parsed.data.sessionId || `sess_${crypto.randomBytes(6).toString('hex')}`;

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const result = await runMultiAgentOrchestrator({
      sessionId,
      message: parsed.data.message,
      history: parsed.data.history,
      onStep: (step) => {
        sendEvent('step', step);
      },
    });

    sendEvent('done', {
      sessionId,
      ...result,
    });
  } catch (err) {
    sendEvent('error', {
      message: err instanceof Error ? err.message : 'Ошибка обработки AI-агентов',
    });
  } finally {
    res.end();
  }
});

// Standard JSON endpoint for simple API testing
chatRouter.post('/', async (req, res, next) => {
  try {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Некорректный запрос' });
      return;
    }

    const sessionId = parsed.data.sessionId || `sess_${crypto.randomBytes(6).toString('hex')}`;
    const result = await runMultiAgentOrchestrator({
      sessionId,
      message: parsed.data.message,
      history: parsed.data.history,
      onStep: () => {},
    });

    res.json({ sessionId, ...result });
  } catch (err) {
    next(err);
  }
});
