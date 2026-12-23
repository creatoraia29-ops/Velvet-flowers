import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { verifyStripeWebhook } from '../services/stripe.js';

export const webhooksRouter = Router();

export async function processVerifiedStripeEvent(rawBody: Buffer, signatureHeader: string | undefined) {
  const event = verifyStripeWebhook(rawBody, signatureHeader);

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as {
      id?: string;
      payment_intent?: string;
      metadata?: { orderId?: string; orderNumber?: string };
    };

    const orderId = session.metadata?.orderId;
    const sessionId = session.id;

    const order = await prisma.order.findFirst({
      where: {
        OR: [
          ...(orderId ? [{ id: orderId }] : []),
          ...(sessionId ? [{ stripeSessionId: sessionId }] : []),
        ],
      },
      include: { items: true },
    });

    if (!order) return null;

    // Idempotent transition to PAID
    if (order.status !== 'PAID' && order.status !== 'ASSEMBLING' && order.status !== 'DELIVERING' && order.status !== 'COMPLETED') {
      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'PAID',
          stripePaymentIntentId:
            typeof session.payment_intent === 'string' ? session.payment_intent : `pi_test_${Date.now()}`,
        },
      });

      // Decrement stock for catalog bouquets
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

webhooksRouter.post('/stripe', async (req, res) => {
  try {
    const sig = req.headers['stripe-signature'];
    const signatureHeader = Array.isArray(sig) ? sig[0] : sig;
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body), 'utf8');

    const updatedOrder = await processVerifiedStripeEvent(rawBody, signatureHeader);
    res.json({
      received: true,
      orderNumber: updatedOrder?.orderNumber ?? null,
      status: updatedOrder?.status ?? null,
    });
  } catch (err) {
    console.error('Stripe webhook verification failed:', err);
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Ошибка проверки подписи Stripe webhook',
    });
  }
});
