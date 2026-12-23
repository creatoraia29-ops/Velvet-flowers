import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/server/prisma';
import { calculateOrderPricing, cartItemInputSchema } from '@/server/pricing';
import { isStripeLiveTestConfigured, stripe } from '@/server/stripe';

export const runtime = 'nodejs';

const createSessionSchema = z.object({
  items: z.array(cartItemInputSchema).min(1, 'Добавьте хотя бы один букет в корзину'),
  customerName: z.string().min(2, 'Укажите имя').max(120),
  customerEmail: z.string().email('Укажите корректный email'),
  customerPhone: z.string().min(6, 'Укажите контактный телефон').max(40),
  deliveryMethod: z.enum(['COURIER', 'EXPRESS', 'PICKUP']).default('COURIER'),
  deliveryAddress: z.string().max(300).optional().default(''),
  deliveryDate: z.string().min(8, 'Выберите дату доставки'),
  deliveryTime: z.string().min(3, 'Выберите интервал доставки'),
  cardMessage: z.string().max(400).optional().default(''),
  source: z.enum(['STOREFRONT', 'AI_AGENT', 'BUILDER']).optional().default('STOREFRONT'),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = createSessionSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Проверьте заполненные поля' }, { status: 400 });
    }

    const data = parsed.data;
    if (data.deliveryMethod !== 'PICKUP' && data.deliveryAddress.trim().length < 5) {
      return NextResponse.json({ error: 'Укажите адрес доставки' }, { status: 400 });
    }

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
    });

    const origin = process.env.FRONTEND_URL || req.nextUrl.origin;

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
              name:
                data.deliveryMethod === 'EXPRESS'
                  ? 'Экспресс-доставка Velvet (Ташкент)'
                  : 'Курьерская доставка Velvet (Ташкент)',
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
        metadata: { orderId: order.id, orderNumber: order.orderNumber },
        success_url: `${origin}/checkout/success?order=${order.orderNumber}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/checkout/cancel?order=${order.orderNumber}`,
      });

      await prisma.order.update({ where: { id: order.id }, data: { stripeSessionId: session.id } });

      return NextResponse.json(
        {
          mode: 'stripe',
          orderId: order.id,
          orderNumber: order.orderNumber,
          totalAmount: order.totalAmount,
          sessionId: session.id,
          checkoutUrl: session.url,
        },
        { status: 201 },
      );
    }

    const demoSessionId = `cs_test_velvet_${order.id}`;
    await prisma.order.update({ where: { id: order.id }, data: { stripeSessionId: demoSessionId } });

    return NextResponse.json(
      {
        mode: 'stripe_test_simulator',
        orderId: order.id,
        orderNumber: order.orderNumber,
        totalAmount: order.totalAmount,
        sessionId: demoSessionId,
        checkoutUrl: null,
      },
      { status: 201 },
    );
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Ошибка создания заказа' }, { status: 500 });
  }
}
