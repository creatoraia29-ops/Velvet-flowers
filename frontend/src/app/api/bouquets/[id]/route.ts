import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';

export const runtime = 'nodejs';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const bouquet = await prisma.bouquet.findFirst({
    where: { OR: [{ id }, { slug: id }], archived: false },
  });
  if (!bouquet) return NextResponse.json({ error: 'Букет не найден' }, { status: 404 });
  return NextResponse.json({
    bouquet: { ...bouquet, composition: JSON.parse(bouquet.composition) as string[] },
  });
}
