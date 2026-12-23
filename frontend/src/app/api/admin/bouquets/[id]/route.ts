import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/server/prisma';
import { verifyAdminRequest } from '@/server/auth';

export const runtime = 'nodejs';

const patchSchema = z
  .object({
    name: z.string().min(2).max(120),
    subtitle: z.string().min(2).max(200),
    description: z.string().min(5).max(1500),
    composition: z.array(z.string().min(1)).min(1),
    price: z.coerce.number().int().min(50000).max(50000000),
    color: z.enum(['lavender', 'white', 'powder', 'lilac']),
    occasion: z.enum(['romance', 'birthday', 'wedding', 'gratitude', 'sympathy']),
    imageUrl: z.string().min(1),
    stock: z.coerce.number().int().min(0).max(999),
    featured: z.boolean(),
    archived: z.boolean(),
  })
  .partial();

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Требуется авторизация администратора' }, { status: 401 });
  }
  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: 'Некорректные данные' }, { status: 400 });

  const { id } = await context.params;
  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.composition) updateData.composition = JSON.stringify(parsed.data.composition);

  const updated = await prisma.bouquet.update({ where: { id }, data: updateData });
  return NextResponse.json({ bouquet: { ...updated, composition: JSON.parse(updated.composition) } });
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Требуется авторизация администратора' }, { status: 401 });
  }
  const { id } = await context.params;
  await prisma.bouquet.delete({ where: { id } });
  return NextResponse.json({ deleted: true, id });
}
