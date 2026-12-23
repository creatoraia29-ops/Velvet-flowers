import { NextRequest, NextResponse } from 'next/server';
import { processVerifiedStripeEvent } from '@/server/stripe';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const sig = req.headers.get('stripe-signature');
    const updatedOrder = await processVerifiedStripeEvent(rawBody, sig);
    return NextResponse.json({
      received: true,
      orderNumber: updatedOrder?.orderNumber ?? null,
      status: updatedOrder?.status ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ошибка проверки подписи Stripe webhook' },
      { status: 400 },
    );
  }
}
