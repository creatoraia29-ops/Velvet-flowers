import crypto from 'node:crypto';
import Stripe from 'stripe';
import { prisma } from './prisma';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_velvet_local_test_secret';

export const isStripeLiveTestConfigured = STRIPE_SECRET_KEY.startsWith('sk_test_');
export const stripe = isStripeLiveTestConfigured ? new Stripe(STRIPE_SECRET_KEY) : null;

export function generateStripeSignature(payload: string, secret = STRIPE_WEBHOOK_SECRET): string {
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${payload}`, 'utf8')
    .digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

export function verifyStripeWebhook(
  rawBody: string,
  signatureHeader: string | null,
): { id: string; type: string; data: { object: Record<string, unknown> } } {
  if (!signatureHeader) {
    throw new Error('Отсутствует заголовок Stripe-Signature');
  }

  if (stripe) {
    const event = stripe.webhooks.constructEvent(rawBody, signatureHeader, STRIPE_WEBHOOK_SECRET);
    return event as unknown as { id: string; type: string; data: { object: Record<string, unknown> } };
  }

  const parts = Object.fromEntries(
    signatureHeader.split(',').map((part) => {
      const [k, v] = part.split('=');
      return [k?.trim(), v?.trim()];
    }),
  );

  const timestamp = parts.t;
  const receivedSig = parts.v1;
  if (!timestamp || !receivedSig) {
    throw new Error('Некорректный формат заголовка Stripe-Signature');
  }

  const expectedSig = crypto
    .createHmac('sha256', STRIPE_WEBHOOK_SECRET)
    .update(`${timestamp}.${rawBody}`, 'utf8')
    .digest('hex');

  const a = Buffer.from(receivedSig, 'hex');
  const b = Buffer.from(expectedSig, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new Error('Недействительная подпись Stripe-Signature');
  }

  return JSON.parse(rawBody);
}

export async function processVerifiedStripeEvent(rawBody: string, signatureHeader: string | null) {
  const event = verifyStripeWebhook(rawBody, signatureHeader);

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as {
      id?: string;
      payment_intent?: string;
      metadata?: { orderId?: string; orderNumber?: string };
    };

    const order = await prisma.order.findFirst({
      where: {
        OR: [
          ...(session.metadata?.orderId ? [{ id: session.metadata.orderId }] : []),
          ...(session.id ? [{ stripeSessionId: session.id }] : []),
        ],
      },
      include: { items: true },
    });

    if (!order) return null;

    if (!['PAID', 'ASSEMBLING', 'DELIVERING', 'COMPLETED'].includes(order.status)) {
      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'PAID',
          stripePaymentIntentId:
            typeof session.payment_intent === 'string' ? session.payment_intent : `pi_test_${Date.now()}`,
        },
      });

      for (const item of order.items) {
        if (item.bouquetId) {
          await prisma.bouquet.updateMany({
            where: { id: item.bouquetId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }
      return updated;
    }
    return order;
  }

  return null;
}
