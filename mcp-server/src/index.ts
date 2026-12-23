import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');

// Ensure DATABASE_URL resolves cleanly to root prisma/dev.db when spawned from any CWD
if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith('file:./')) {
  const dbPath = path.resolve(rootDir, 'prisma', 'dev.db').replace(/\\/g, '/');
  process.env.DATABASE_URL = `file:${dbPath}`;
}

const prisma = new PrismaClient();

const SIZE_MULTIPLIER: Record<string, number> = {
  S: 0.8,
  M: 1,
  L: 1.35,
};

function calcSizePrice(basePrice: number, size: string): number {
  const mult = SIZE_MULTIPLIER[size] ?? 1;
  return Math.round((basePrice * mult) / 1000) * 1000;
}

function calcDeliveryFee(method: string, subtotal: number): number {
  if (method === 'PICKUP') return 0;
  if (method === 'EXPRESS') return 90000;
  // Standard courier in Tashkent is free from 700,000 UZS
  return subtotal >= 700000 ? 0 : 50000;
}

const server = new McpServer({
  name: 'velvet-floral-mcp',
  version: '1.0.0',
});

// 1. search_bouquets
server.tool(
  'search_bouquets',
  'Поиск букетов в каталоге Velvet по поводу, цветовой гамме, бюджету или ключевым словам',
  {
    query: z.string().optional().describe('Поисковый запрос по названию, составу или описанию'),
    occasion: z
      .enum(['romance', 'birthday', 'wedding', 'gratitude', 'sympathy'])
      .optional()
      .describe('Повод букета'),
    color: z
      .enum(['lavender', 'white', 'powder', 'lilac'])
      .optional()
      .describe('Цветовая гамма'),
    minPrice: z.number().optional().describe('Минимальная цена в сумах (UZS)'),
    maxPrice: z.number().optional().describe('Максимальная цена в сумах (UZS)'),
    limit: z.number().min(1).max(20).optional().default(5),
  },
  async ({ query, occasion, color, minPrice, maxPrice, limit }) => {
    const bouquets = await prisma.bouquet.findMany({
      where: {
        archived: false,
        stock: { gt: 0 },
        ...(occasion ? { occasion } : {}),
        ...(color ? { color } : {}),
        ...(minPrice !== undefined || maxPrice !== undefined
          ? {
              price: {
                ...(minPrice !== undefined ? { gte: minPrice } : {}),
                ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
              },
            }
          : {}),
      },
      orderBy: [{ featured: 'desc' }, { price: 'asc' }],
    });

    const normalizedQuery = query?.trim().toLowerCase();
    const filtered = normalizedQuery
      ? bouquets.filter((b) => {
          const hay = `${b.name} ${b.subtitle} ${b.description} ${b.composition}`.toLowerCase();
          return hay.includes(normalizedQuery);
        })
      : bouquets;

    const results = filtered.slice(0, limit).map((b) => ({
      id: b.id,
      slug: b.slug,
      name: b.name,
      subtitle: b.subtitle,
      price: b.price,
      color: b.color,
      occasion: b.occasion,
      stock: b.stock,
      imageUrl: b.imageUrl,
      composition: JSON.parse(b.composition) as string[],
    }));

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              count: results.length,
              bouquets: results,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

// 2. check_inventory
server.tool(
  'check_inventory',
  'Проверка наличия букета на складе Velvet, доступности доставки к нужному времени и расчёт стоимости',
  {
    bouquetId: z.string().optional().describe('ID букета'),
    bouquetSlug: z.string().optional().describe('Slug букета'),
    size: z.enum(['S', 'M', 'L']).optional().default('M'),
    quantity: z.number().int().min(1).max(20).optional().default(1),
    deliveryMethod: z.enum(['COURIER', 'EXPRESS', 'PICKUP']).optional().default('COURIER'),
    deliveryDate: z.string().optional().describe('Желаемая дата доставки (YYYY-MM-DD)'),
    deliveryTime: z.string().optional().describe('Желаемый интервал доставки'),
  },
  async ({ bouquetId, bouquetSlug, size, quantity, deliveryMethod, deliveryDate, deliveryTime }) => {
    const bouquet = await prisma.bouquet.findFirst({
      where: {
        archived: false,
        ...(bouquetId ? { id: bouquetId } : {}),
        ...(bouquetSlug ? { slug: bouquetSlug } : {}),
      },
    });

    if (!bouquet) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              available: false,
              reason: 'Букет не найден в активном каталоге',
            }),
          },
        ],
      };
    }

    const inStock = bouquet.stock >= quantity;
    const unitPrice = calcSizePrice(bouquet.price, size);
    const subtotal = unitPrice * quantity;
    const deliveryFee = calcDeliveryFee(deliveryMethod, subtotal);
    const totalAmount = subtotal + deliveryFee;

    const etaText =
      deliveryMethod === 'EXPRESS'
        ? 'Экспресс-доставка по Ташкенту за 60–90 минут'
        : deliveryMethod === 'PICKUP'
          ? 'Готов к самовывозу через 40 минут (Ташкент, ул. Тараса Шевченко, 24)'
          : 'Бережная курьерская доставка по Ташкенту в аквабоксе к выбранному интервалу';

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              available: inStock,
              bouquetId: bouquet.id,
              bouquetName: bouquet.name,
              bouquetSlug: bouquet.slug,
              stock: bouquet.stock,
              requestedQuantity: quantity,
              size,
              unitPrice,
              subtotal,
              deliveryMethod,
              deliveryFee,
              totalAmount,
              freeDeliveryThreshold: 700000,
              deliveryDate: deliveryDate || new Date().toISOString().slice(0, 10),
              deliveryTime: deliveryTime || 'Ближайший доступный слот (2 часа)',
              etaText,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

// 3. create_draft_order
server.tool(
  'create_draft_order',
  'Создание черновика заказа в базе данных Velvet с серверным пересчётом итоговой стоимости',
  {
    bouquetId: z.string().describe('ID букета из каталога'),
    size: z.enum(['S', 'M', 'L']).optional().default('M'),
    quantity: z.number().int().min(1).max(10).optional().default(1),
    customerName: z.string().optional().default('Гость бутика'),
    customerEmail: z.string().optional().default('guest@velvet.flowers'),
    customerPhone: z.string().optional().default('+998 (90) 000-00-00'),
    deliveryMethod: z.enum(['COURIER', 'EXPRESS', 'PICKUP']).optional().default('COURIER'),
    deliveryAddress: z.string().optional().default('Уточняется при оформлении'),
    deliveryDate: z.string().optional(),
    deliveryTime: z.string().optional().default('14:00–16:00'),
    cardMessage: z.string().optional(),
  },
  async ({
    bouquetId,
    size,
    quantity,
    customerName,
    customerEmail,
    customerPhone,
    deliveryMethod,
    deliveryAddress,
    deliveryDate,
    deliveryTime,
    cardMessage,
  }) => {
    const bouquet = await prisma.bouquet.findUnique({ where: { id: bouquetId } });
    if (!bouquet || bouquet.archived) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ error: 'Букет не найден или снят с продажи' }),
          },
        ],
      };
    }

    if (bouquet.stock < quantity) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              error: `Недостаточно букетов на складе (доступно: ${bouquet.stock})`,
            }),
          },
        ],
      };
    }

    const unitPrice = calcSizePrice(bouquet.price, size);
    const subtotal = unitPrice * quantity;
    const deliveryFee = calcDeliveryFee(deliveryMethod, subtotal);
    const totalAmount = subtotal + deliveryFee;
    const orderNumber = `VLV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        status: 'DRAFT',
        customerName,
        customerEmail,
        customerPhone,
        deliveryMethod,
        deliveryAddress,
        deliveryDate: deliveryDate || new Date().toISOString().slice(0, 10),
        deliveryTime,
        cardMessage: cardMessage || null,
        subtotal,
        deliveryFee,
        totalAmount,
        source: 'AI_AGENT',
        items: {
          create: [
            {
              bouquetId: bouquet.id,
              title: bouquet.name,
              size,
              unitPrice,
              quantity,
            },
          ],
        },
      },
      include: { items: true },
    });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              draftOrderId: order.id,
              orderNumber: order.orderNumber,
              status: order.status,
              bouquetId: bouquet.id,
              bouquetName: bouquet.name,
              imageUrl: bouquet.imageUrl,
              size,
              quantity,
              unitPrice,
              subtotal,
              deliveryFee,
              totalAmount,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

// 4. get_order_status
server.tool(
  'get_order_status',
  'Получение актуального статуса и деталей заказа Velvet по номеру заказа (например, VLV-2026-1001)',
  {
    orderNumber: z.string().describe('Номер заказа формата VLV-YYYY-NNNN'),
  },
  async ({ orderNumber }) => {
    const order = await prisma.order.findUnique({
      where: { orderNumber: orderNumber.trim().toUpperCase() },
      include: { items: true },
    });

    if (!order) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              found: false,
              message: `Заказ ${orderNumber} не найден. Проверьте правильность номера.`,
            }),
          },
        ],
      };
    }

    const statusLabels: Record<string, string> = {
      DRAFT: 'Черновик заказа (ожидает оформления)',
      NEW: 'Создан (ожидает оплаты)',
      PAID: 'Оплачен — передан флористам',
      ASSEMBLING: 'Флористы собирают ваш букет',
      DELIVERING: 'Курьер уже в пути',
      COMPLETED: 'Доставлен получателю',
      CANCELLED: 'Отменён',
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              found: true,
              orderNumber: order.orderNumber,
              status: order.status,
              statusLabel: statusLabels[order.status] || order.status,
              customerName: order.customerName,
              deliveryDate: order.deliveryDate,
              deliveryTime: order.deliveryTime,
              deliveryMethod: order.deliveryMethod,
              totalAmount: order.totalAmount,
              items: order.items.map((i) => ({
                title: i.title,
                size: i.size,
                quantity: i.quantity,
                unitPrice: i.unitPrice,
              })),
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('🌸 Velvet MCP Server running on stdio');
}

main().catch((error) => {
  console.error('MCP Server fatal error:', error);
  process.exit(1);
});
