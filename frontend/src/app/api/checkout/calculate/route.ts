import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { calculateOrderPricing, cartItemInputSchema } from '@/server/pricing';

export const runtime = 'nodejs';

const schema = z.object({
  items: z.array(cartItemInputSchema).min(1),
  deliveryMethod: z.enum(['COURIER', 'EXPRESS', 'PICKUP']).default('COURIER'),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Ошибка валидации' }, { status: 400 });
    }
    const pricing = await calculateOrderPricing(parsed.data.items, parsed.data.deliveryMethod);
    return NextResponse.json(pricing);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Ошибка расчёта' }, { status: 400 });
  }
}
