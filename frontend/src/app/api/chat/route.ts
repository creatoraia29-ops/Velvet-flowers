import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runMultiAgentOrchestrator } from '@/server/agents';

export const runtime = 'nodejs';

const chatSchema = z.object({
  sessionId: z.string().optional(),
  message: z.string().min(1, 'Введите сообщение').max(1500),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = chatSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Некорректный запрос' }, { status: 400 });
    }
    const sessionId = parsed.data.sessionId || `sess_${crypto.randomBytes(6).toString('hex')}`;
    const result = await runMultiAgentOrchestrator({
      sessionId,
      message: parsed.data.message,
      onStep: () => {},
    });
    return NextResponse.json({ sessionId, ...result });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Ошибка AI-агента' }, { status: 500 });
  }
}
