import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';
import { verifyAdminRequest } from '@/server/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Требуется авторизация администратора' }, { status: 401 });
  }

  const orders = await prisma.order.findMany({ orderBy: { createdAt: 'asc' }, include: { items: true } });
  const paidStatuses = new Set(['PAID', 'ASSEMBLING', 'DELIVERING', 'COMPLETED']);
  const paidOrders = orders.filter((o) => paidStatuses.has(o.status));
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalOrders = orders.filter((o) => o.status !== 'DRAFT').length;
  const paidCount = paidOrders.length;
  const avgCheck = paidCount > 0 ? Math.round(totalRevenue / paidCount) : 0;
  const conversionRate = totalOrders > 0 ? Math.round((paidCount / totalOrders) * 1000) / 10 : 0;

  const revenueByDayMap = new Map<string, { date: string; revenue: number; orders: number }>();
  for (const o of paidOrders) {
    const day = o.createdAt.toISOString().slice(5, 10);
    const prev = revenueByDayMap.get(day) || { date: day, revenue: 0, orders: 0 };
    prev.revenue += o.totalAmount;
    prev.orders += 1;
    revenueByDayMap.set(day, prev);
  }

  const statusMap = new Map<string, number>();
  for (const o of orders) statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);

  return NextResponse.json({
    kpi: { totalRevenue, totalOrders, paidCount, avgCheck, conversionRate },
    revenueSeries: Array.from(revenueByDayMap.values()),
    statusDistribution: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
  });
}
