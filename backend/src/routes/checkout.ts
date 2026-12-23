import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { env, isStripeLiveTestConfigured } from '../config/env.js';
import { calculateOrderPricing, cartItemInputSchema } from '../services/pricing.js';
import { generateStripeSignature, stripe } from '../services/stripe.js';
import { processVerifiedStripeEvent } from './webhooks.js';

export const checkoutRouter = Router();

const calculateSchema = z.object({
  items: z.array(cartItemInputSchema).min(1),
  deliveryMethod: z.enum(['COURIER', 'EXPRESS', 'PICKUP']).default('COURIER'),
});

const createSessionSchema = z.object({
  items: z.array(cartItemInputSchema).min(1, 'Добавьте хотя бы один букет в корзину'),
  customerName: z.string().min(2, 'Укажите имя получателя или заказчика').max(120),
  customerEmail: z.string().email('Укажите корректный email'),
  customerPhone: z.string().min(6, 'Укажите контактный телефон').max(40),
  deliveryMethod: z.enum(['COURIER', 'EXPRESS', 'PICKUP']).default('COURIER'),
  deliveryAddress: z.string().max(300).optional().default(''),
  deliveryDate: z.string().min(8, 'Выберите дату доставки'),
  deliveryTime: z.string().min(3, 'Выберите интервал доставки'),
  cardMessage: z.string().max(400).optional().default(''),
  source: z.enum(['STOREFRONT', 'AI_AGENT', 'BUILDER']).optional().default('STOREFRONT'),
});

// Server-authoritative cart calculation (client cannot forge prices)
checkoutRouter.post('/calculate', async (req, res, next) => {
  try {
    const parsed = calculateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Ошибка валидации' });
      return;
    }

    const pricing = await calculateOrderPricing(parsed.data.items, parsed.data.deliveryMethod);
    res.json(pricing);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Ошибка расчёта корзины' });
  }
});

// Creates order with server-calculated totals + Stripe Checkout Session
checkoutRouter.post('/create-session', async (req, res, next) => {
  try {
    const parsed = createSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Проверьте заполненные поля' });
      return;
    }

    const data = parsed.data;
    if (data.deliveryMethod !== 'PICKUP' && data.deliveryAddress.trim().length < 5) {
      res.status(400).json({ error: 'Укажите адрес доставки' });
      return;
    }

    // Authoritative server-side price recalculation
    const pricing = await calculateOrderPricing(data.items, data.deliveryMethod);
    const orderNumber = `VLV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        status: 'NEW',
        customerName: data.customerName.trim(),
        customerEmail: data.customerEmail.trim(),
        customerPhone: data.customerPhone.trim(),
        deliveryMethod: data.deliveryMethod,
        deliveryAddress:
          data.deliveryMethod === 'PICKUP'
            ? 'Самовывоз из бутика Velvet (Ташкент, ул. Тараса Шевченко, 24)'
            : data.deliveryAddress.trim(),
        deliveryDate: data.deliveryDate,
        deliveryTime: data.deliveryTime,
        cardMessage: data.cardMessage.trim() || null,
        subtotal: pricing.subtotal,
        deliveryFee: pricing.deliveryFee,
        totalAmount: pricing.totalAmount,
        source: data.source,
        items: {
          create: pricing.items.map((i) => ({
            bouquetId: i.bouquetId,
            customConfig: i.customConfig,
            title: i.title,
            size: i.size,
            unitPrice: i.unitPrice,
            quantity: i.quantity,
          })),
        },
      },
      include: { items: true },
    });

    // Mode 1: Real Stripe Test Mode (when sk_test_... is configured)
    if (stripe && isStripeLiveTestConfigured) {
      const lineItems: Array<{
        price_data: {
          currency: string;
          product_data: { name: string; description?: string };
          unit_amount: number;
        };
        quantity: number;
      }> = pricing.items.map((item) => ({
        price_data: {
          currency: 'uzs',
          product_data: {
            name: `${item.title} (${item.size})`,
            description: 'Премиальный цветочный бутик Velvet (Ташкент)',
          },
          unit_amount: item.unitPrice * 100,
        },
        quantity: item.quantity,
      }));

      if (pricing.deliveryFee > 0) {
        lineItems.push({
          price_data: {
            currency: 'uzs',
            product_data: {
              name: data.deliveryMethod === 'EXPRESS' ? 'Экспресс-доставка Velvet (Ташкент)' : 'Курьерская доставка Velvet (Ташкент)',
            },
            unit_amount: pricing.deliveryFee * 100,
          },
          quantity: 1,
        });
      }

      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        customer_email: data.customerEmail,
        line_items: lineItems,
        metadata: {
          orderId: order.id,
          orderNumber: order.orderNumber,
        },
        success_url: `${env.FRONTEND_URL}/checkout/success?order=${order.orderNumber}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.FRONTEND_URL}/checkout/cancel?order=${order.orderNumber}`,
      });

      await prisma.order.update({
        where: { id: order.id },
        data: { stripeSessionId: session.id },
      });

      res.status(201).json({
        mode: 'stripe',
        orderId: order.id,
        orderNumber: order.orderNumber,
        totalAmount: order.totalAmount,
        sessionId: session.id,
        checkoutUrl: session.url,
      });
      return;
    }

    // Mode 2: Local Stripe Test Simulator (signed webhook flow when no sk_test_ key is provided)
    const demoSessionId = `cs_test_velvet_${order.id}`;
    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: demoSessionId },
    });

    res.status(201).json({
      mode: 'stripe_test_simulator',
      orderId: order.id,
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount,
      sessionId: demoSessionId,
      checkoutUrl: null,
    });
  } catch (err) {
    next(err);
  }
});

// Completes a test payment in Stripe Test Simulator mode by dispatching a signed webhook event
checkoutRouter.post('/demo-pay', async (req, res, next) => {
  try {
    if (isStripeLiveTestConfigured && env.STRIPE_DEMO_MODE !== 'true') {
      res.status(403).json({ error: 'Симулятор отключён при активных ключах Stripe' });
      return;
    }

    const schema = z.object({
      orderNumber: z.string().min(5),
      sessionId: z.string().min(5),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Некорректные параметры оплаты' });
      return;
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber: parsed.data.orderNumber },
    });
    if (!order || order.stripeSessionId !== parsed.data.sessionId) {
      res.status(404).json({ error: 'Платёжная сессия не найдена' });
      return;
    }

    const eventPayload = JSON.stringify({
      id: `evt_test_${Date.now()}`,
      type: 'checkout.session.completed',
      data: {
        object: {
          id: parsed.data.sessionId,
          payment_intent: `pi_test_velvet_${Date.now()}`,
          payment_status: 'paid',
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
          },
        },
      },
    });

    const signature = generateStripeSignature(eventPayload);
    const updatedOrder = await processVerifiedStripeEvent(Buffer.from(eventPayload, 'utf8'), signature);

    res.json({
      success: true,
      orderNumber: updatedOrder?.orderNumber ?? order.orderNumber,
      status: updatedOrder?.status ?? 'PAID',
      redirectUrl: `/checkout/success?order=${order.orderNumber}&session_id=${parsed.data.sessionId}`,
    });
  } catch (err) {
    next(err);
  }
});

checkoutRouter.get('/order/:orderNumber', async (req, res, next) => {
  try {
    let order = await prisma.order.findUnique({
      where: { orderNumber: req.params.orderNumber },
      include: { items: true },
    });
    if (!order) {
      res.status(404).json({ error: 'Заказ не найден' });
      return;
    }

    // Direct server-side Stripe verification when returning to /checkout/success?session_id=...
    // Ensures order transitions to PAID even if local `stripe listen` CLI isn't running
    const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id : order.stripeSessionId;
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
      } catch (stripeErr) {
        console.error('Stripe session retrieve check failed:', stripeErr);
      }
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
});
