import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/server/prisma';
import { signToken } from '@/server/auth';

export const runtime = 'nodejs';

const loginSchema = z.object({
  email: z.string().email('Введите корректный email'),
  password: z.string().min(4, 'Введите пароль'),
  accessKey: z.string().min(1, 'Введите секретный ключ владельца').optional(),
});

// Simple in-memory brute-force protection: max 5 failed attempts per IP per 15 min
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'local';
}

function timingSafeMatch(input: string, expected: string): boolean {
  const a = Buffer.from(input, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const now = Date.now();
    const record = failedAttempts.get(ip);

    if (record && record.resetAt > now && record.count >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { error: 'Слишком много неудачных попыток входа. Попробуйте через 15 минут.' },
        { status: 429 },
      );
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Некорректные данные' },
        { status: 400 },
      );
    }

    const requiredKey = process.env.ADMIN_ACCESS_KEY;
    if (requiredKey) {
      const providedKey = parsed.data.accessKey || '';
      if (!timingSafeMatch(providedKey, requiredKey)) {
        const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
        failedAttempts.set(ip, { count: nextCount, resetAt: now + WINDOW_MS });
        return NextResponse.json({ error: 'Неверные учётные данные или ключ владельца' }, { status: 401 });
      }
    }

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      failedAttempts.set(ip, { count: nextCount, resetAt: now + WINDOW_MS });
      return NextResponse.json({ error: 'Неверные учётные данные или ключ владельца' }, { status: 401 });
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Доступ разрешён только владельцу бутика' }, { status: 403 });
    }

    // Clear failed counter on successful owner login
    failedAttempts.delete(ip);

    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    return NextResponse.json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ошибка входа' },
      { status: 500 },
    );
  }
}
