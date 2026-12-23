import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/server/prisma';
import { generateStripeSignature, isStripeLiveTestConfigured, processVerifiedStripeEvent } from '@/server/stripe';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    if (isStripeLiveTestConfigured && process.env.STRIPE_DEMO_MODE !== 'true') {
      return NextResponse.json({ error: 'Симулятор отключён при активных ключах Stripe' }, { status: 403 });
    }
    const parsed = z.object({ orderNumber: z.string().min(5), sessionId: z.string().min(5) }).safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: 'Некорректные параметры оплаты' }, { status: 400 });

    const order = await prisma.order.findUnique({ where: { orderNumber: parsed.data.orderNumber } });
    if (!order || order.stripeSessionId !== parsed.data.sessionId) {
      return NextResponse.json({ error: 'Платёжная сессия не найдена' }, { status: 404 });
    }

    const payload = JSON.stringify({
      id: `evt_test_${Date.now()}`,
      type: 'checkout.session.completed',
      data: {
        object: {
          id: parsed.data.sessionId,
          payment_intent: `pi_test_velvet_${Date.now()}`,
          payment_status: 'paid',
          metadata: { orderId: order.id, orderNumber: order.orderNumber },
        },
      },
    });

    const sig = generateStripeSignature(payload);
    const updated = await processVerifiedStripeEvent(payload, sig);

    return NextResponse.json({
      success: true,
      orderNumber: updated?.orderNumber ?? order.orderNumber,
      status: updated?.status ?? 'PAID',
      redirectUrl: `/checkout/success?order=${order.orderNumber}&session_id=${parsed.data.sessionId}`,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Ошибка оплаты' }, { status: 500 });
  }
}
