import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

export const SIZE_MULTIPLIER: Record<'S' | 'M' | 'L', number> = {
  S: 0.8,
  M: 1,
  L: 1.35,
};

// Authoritative server-side pricing table for 3D Constructor bouquets (UZS)
export const STEM_UNIT_PRICE: Record<'rose' | 'tulip' | 'peony' | 'lavender', number> = {
  rose: 65000,
  tulip: 45000,
  peony: 95000,
  lavender: 35000,
};

export const STEM_LABEL: Record<'rose' | 'tulip' | 'peony' | 'lavender', string> = {
  rose: 'Роза',
  tulip: 'Тюльпан',
  peony: 'Пион',
  lavender: 'Лаванда',
};

export const EXTRA_PRICE: Record<'eucalyptus' | 'gypsophila' | 'postcard' | 'aquabox' | 'aroma', number> = {
  eucalyptus: 65000,
  gypsophila: 55000,
  postcard: 35000,
  aquabox: 70000,
  aroma: 45000,
};

export const EXTRA_LABEL: Record<'eucalyptus' | 'gypsophila' | 'postcard' | 'aquabox' | 'aroma', string> = {
  eucalyptus: 'Эвкалипт Синерея',
  gypsophila: 'Облачко гипсофилы',
  postcard: 'Открытка с каллиграфией',
  aquabox: 'Аквабокс + уход',
  aroma: 'Аромат лаванды',
};

// Legacy single-flower fallback pricing
export const CUSTOM_FLOWER_PRICE: Record<'rose' | 'tulip' | 'peony' | 'lavender', number> = {
  rose: 680000,
  tulip: 540000,
  peony: 820000,
  lavender: 590000,
};

export const CUSTOM_FLOWER_LABEL: Record<'rose' | 'tulip' | 'peony' | 'lavender', string> = {
  rose: 'Садовые розы',
  tulip: 'Пионовидные тюльпаны',
  peony: 'Воздушные пионы',
  lavender: 'Французская лаванда',
};

export const CUSTOM_PALETTE_PRICE: Record<'lavender' | 'milk' | 'powder', number> = {
  lavender: 60000,
  milk: 40000,
  powder: 50000,
};

export const CUSTOM_PALETTE_LABEL: Record<'lavender' | 'milk' | 'powder', string> = {
  lavender: 'Лавандовая гамма',
  milk: 'Молочно-белая гамма',
  powder: 'Пудровая гамма',
};

export const CUSTOM_WRAP_PRICE: Record<'tracing' | 'silk', number> = {
  tracing: 50000,
  silk: 95000,
};

export const CUSTOM_WRAP_LABEL: Record<'tracing' | 'silk', string> = {
  tracing: 'Матовая калька',
  silk: 'Шёлковая лента',
};

export const customConfigSchema = z.object({
  flower: z.enum(['rose', 'tulip', 'peony', 'lavender']).optional(),
  stems: z
    .object({
      rose: z.number().int().min(0).max(25).default(0),
      tulip: z.number().int().min(0).max(25).default(0),
      peony: z.number().int().min(0).max(25).default(0),
      lavender: z.number().int().min(0).max(25).default(0),
    })
    .optional(),
  extras: z
    .array(z.enum(['eucalyptus', 'gypsophila', 'postcard', 'aquabox', 'aroma']))
    .optional()
    .default([]),
  palette: z.enum(['lavender', 'milk', 'powder']),
  wrap: z.enum(['tracing', 'silk']),
});

export const cartItemInputSchema = z.object({
  bouquetId: z.string().optional(),
  customConfig: customConfigSchema.optional(),
  size: z.enum(['S', 'M', 'L']).default('M'),
  quantity: z.number().int().min(1).max(20).default(1),
});

export type CartItemInput = z.infer<typeof cartItemInputSchema>;

export interface PricedItem {
  bouquetId: string | null;
  customConfig: string | null;
  title: string;
  size: 'S' | 'M' | 'L';
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl: string;
}

export function calcSizePrice(basePrice: number, size: 'S' | 'M' | 'L'): number {
  return Math.round((basePrice * SIZE_MULTIPLIER[size]) / 1000) * 1000;
}

export function calcCustomBasePrice(cfg: z.infer<typeof customConfigSchema>): number {
  const uniqueExtras = Array.from(new Set(cfg.extras || []));
  const extrasTotal = uniqueExtras.reduce((sum, key) => sum + EXTRA_PRICE[key], 0);

  if (cfg.stems) {
    const stemsTotal =
      cfg.stems.rose * STEM_UNIT_PRICE.rose +
      cfg.stems.tulip * STEM_UNIT_PRICE.tulip +
      cfg.stems.peony * STEM_UNIT_PRICE.peony +
      cfg.stems.lavender * STEM_UNIT_PRICE.lavender;
    const totalCount = cfg.stems.rose + cfg.stems.tulip + cfg.stems.peony + cfg.stems.lavender;
    if (totalCount < 1) {
      throw new Error('Добавьте хотя бы один цветок в ваш авторский букет');
    }
    return stemsTotal + extrasTotal + CUSTOM_PALETTE_PRICE[cfg.palette] + CUSTOM_WRAP_PRICE[cfg.wrap];
  }

  const fallbackFlower = cfg.flower ?? 'rose';
  return (
    CUSTOM_FLOWER_PRICE[fallbackFlower] +
    extrasTotal +
    CUSTOM_PALETTE_PRICE[cfg.palette] +
    CUSTOM_WRAP_PRICE[cfg.wrap]
  );
}

export function formatCustomTitle(cfg: z.infer<typeof customConfigSchema>): string {
  const uniqueExtras = Array.from(new Set(cfg.extras || []));
  const extrasPart =
    uniqueExtras.length > 0 ? ` + ${uniqueExtras.map((e) => EXTRA_LABEL[e]).join(', ')}` : '';

  if (cfg.stems) {
    const parts = (['rose', 'peony', 'tulip', 'lavender'] as const)
      .filter((k) => cfg.stems![k] > 0)
      .map((k) => `${STEM_LABEL[k]} ×${cfg.stems![k]}`);
    return `Авторский Velvet: ${parts.join(', ')}${extrasPart} (${CUSTOM_WRAP_LABEL[cfg.wrap]})`;
  }

  const fallbackFlower = cfg.flower ?? 'rose';
  return `Авторский Velvet: ${CUSTOM_FLOWER_LABEL[fallbackFlower]}${extrasPart} (${CUSTOM_PALETTE_LABEL[cfg.palette]}, ${CUSTOM_WRAP_LABEL[cfg.wrap]})`;
}

export function calcDeliveryFee(method: 'COURIER' | 'EXPRESS' | 'PICKUP', subtotal: number): number {
  if (method === 'PICKUP') return 0;
  if (method === 'EXPRESS') return 90000;
  return subtotal >= 700000 ? 0 : 50000;
}

/**
 * Always recalculates prices on the server from DB / authoritative config.
 * Any client-supplied price is completely ignored.
 */
export async function calculateOrderPricing(
  items: CartItemInput[],
  deliveryMethod: 'COURIER' | 'EXPRESS' | 'PICKUP',
): Promise<{
  items: PricedItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
}> {
  if (items.length === 0) {
    throw new Error('Корзина пуста');
  }

  const pricedItems: PricedItem[] = [];

  for (const item of items) {
    if (item.bouquetId) {
      const bouquet = await prisma.bouquet.findUnique({ where: { id: item.bouquetId } });
      if (!bouquet || bouquet.archived) {
        throw new Error(`Букет ${item.bouquetId} недоступен для заказа`);
      }
      if (bouquet.stock < item.quantity) {
        throw new Error(`Недостаточно букетов «${bouquet.name}» на складе (доступно: ${bouquet.stock})`);
      }

      const unitPrice = calcSizePrice(bouquet.price, item.size);
      pricedItems.push({
        bouquetId: bouquet.id,
        customConfig: null,
        title: bouquet.name,
        size: item.size,
        unitPrice,
        quantity: item.quantity,
        lineTotal: unitPrice * item.quantity,
        imageUrl: bouquet.imageUrl,
      });
    } else if (item.customConfig) {
      const base = calcCustomBasePrice(item.customConfig);
      const unitPrice = calcSizePrice(base, item.size);
      const title = formatCustomTitle(item.customConfig);

      pricedItems.push({
        bouquetId: null,
        customConfig: JSON.stringify(item.customConfig),
        title,
        size: item.size,
        unitPrice,
        quantity: item.quantity,
        lineTotal: unitPrice * item.quantity,
        imageUrl: '/images/bouquets/lavande-royale.jpg',
      });
    } else {
      throw new Error('Позиция корзины должна содержать bouquetId или customConfig');
    }
  }

  const subtotal = pricedItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const deliveryFee = calcDeliveryFee(deliveryMethod, subtotal);
  const totalAmount = subtotal + deliveryFee;

  return {
    items: pricedItems,
    subtotal,
    deliveryFee,
    totalAmount,
  };
}
