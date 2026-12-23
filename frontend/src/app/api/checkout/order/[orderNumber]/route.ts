import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';
import { stripe } from '@/server/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, context: { params: Promise<{ orderNumber: string }> }) {
  try {
    const { orderNumber } = await context.params;
    let order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true },
    });
    if (!order) return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 });

    const sessionId = req.nextUrl.searchParams.get('session_id') || order.stripeSessionId;
    if (stripe && sessionId && order.status === 'NEW') {
      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (
          session.payment_status === 'paid' &&
          (session.id === order.stripeSessionId || session.metadata?.orderNumber === order.orderNumber)
        ) {
          order = await prisma.order.update({
            where: { id: order.id },
            data: {
              status: 'PAID',
              stripePaymentIntentId:
                typeof session.payment_intent === 'string' ? session.payment_intent : order.stripePaymentIntentId,
            },
            include: { items: true },
          });
          for (const item of order.items) {
            if (item.bouquetId) {
              await prisma.bouquet.updateMany({
                where: { id: item.bouquetId, stock: { gte: item.quantity } },
                data: { stock: { decrement: item.quantity } },
              });
            }
          }
        }
      } catch (e) {
        console.error('Stripe session verify error:', e);
      }
    }

    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Ошибка загрузки заказа' }, { status: 500 });
  }
}
