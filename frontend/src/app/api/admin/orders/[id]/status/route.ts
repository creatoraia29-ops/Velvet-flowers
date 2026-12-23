import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/server/prisma';
import { verifyAdminRequest } from '@/server/auth';

export const runtime = 'nodejs';

const statusUpdateSchema = z.object({
  status: z.enum(['DRAFT', 'NEW', 'PAID', 'ASSEMBLING', 'DELIVERING', 'COMPLETED', 'CANCELLED']),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Требуется авторизация администратора' }, { status: 401 });
  }
  const parsed = statusUpdateSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: 'Недопустимый статус заказа' }, { status: 400 });

  const { id } = await context.params;
  const updated = await prisma.order.update({
    where: { id },
    data: { status: parsed.data.status },
    include: { items: true },
  });
  return NextResponse.json({ order: updated });
}
