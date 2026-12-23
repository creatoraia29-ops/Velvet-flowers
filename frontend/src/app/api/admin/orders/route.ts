import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';
import { verifyAdminRequest } from '@/server/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Требуется авторизация администратора' }, { status: 401 });
  }
  const status = req.nextUrl.searchParams.get('status');
  const orders = await prisma.order.findMany({
    where: status && status !== 'ALL' ? { status } : {},
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ orders });
}
