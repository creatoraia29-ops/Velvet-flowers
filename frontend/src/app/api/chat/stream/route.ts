import crypto from 'node:crypto';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { runMultiAgentOrchestrator } from '@/server/agents';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const chatSchema = z.object({
  sessionId: z.string().optional(),
  message: z.string().min(1).max(1500),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: 'Некорректный запрос' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const sessionId = parsed.data.sessionId || `sess_${crypto.randomBytes(6).toString('hex')}`;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };
      try {
        const result = await runMultiAgentOrchestrator({
          sessionId,
          message: parsed.data.message,
          onStep: (step) => send('step', step),
        });
        send('done', { sessionId, ...result });
      } catch (err) {
        send('error', { message: err instanceof Error ? err.message : 'Ошибка AI-агентов' });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
