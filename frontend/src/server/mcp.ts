import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { z } from 'zod';
import { prisma } from './prisma';
import { calcDeliveryFee, calcSizePrice } from './pricing';

function buildVelvetMcpServer(): McpServer {
  const server = new McpServer({
    name: 'velvet-floral-mcp',
    version: '1.0.0',
  });

  server.tool(
    'search_bouquets',
    'Поиск букетов в каталоге Velvet по поводу, цветовой гамме, бюджету (UZS) или ключевым словам',
    {
      query: z.string().optional(),
      occasion: z.enum(['romance', 'birthday', 'wedding', 'gratitude', 'sympathy']).optional(),
      color: z.enum(['lavender', 'white', 'powder', 'lilac']).optional(),
      minPrice: z.number().optional(),
      maxPrice: z.number().optional(),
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

      const q = query?.trim().toLowerCase();
      const filtered = q
        ? bouquets.filter((b) =>
            `${b.name} ${b.subtitle} ${b.description} ${b.composition}`.toLowerCase().includes(q),
          )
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
        content: [{ type: 'text', text: JSON.stringify({ count: results.length, bouquets: results }) }],
      };
    },
  );

  server.tool(
    'check_inventory',
    'Проверка наличия букета на складе Velvet и расчёт доставки по Ташкенту',
    {
      bouquetId: z.string().optional(),
      bouquetSlug: z.string().optional(),
      size: z.enum(['S', 'M', 'L']).optional().default('M'),
      quantity: z.number().int().min(1).max(20).optional().default(1),
      deliveryMethod: z.enum(['COURIER', 'EXPRESS', 'PICKUP']).optional().default('COURIER'),
      deliveryDate: z.string().optional(),
      deliveryTime: z.string().optional(),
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
          content: [{ type: 'text', text: JSON.stringify({ available: false, reason: 'Букет не найден' }) }],
        };
      }

      const unitPrice = calcSizePrice(bouquet.price, size);
      const subtotal = unitPrice * quantity;
      const deliveryFee = calcDeliveryFee(deliveryMethod, subtotal);

      const etaText =
        deliveryMethod === 'EXPRESS'
          ? 'Экспресс-доставка по Ташкенту за 60–90 минут'
          : deliveryMethod === 'PICKUP'
            ? 'Самовывоз через 40 минут (Ташкент, ул. Тараса Шевченко, 24)'
            : 'Бережная курьерская доставка по Ташкенту в аквабоксе';

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              available: bouquet.stock >= quantity,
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
              totalAmount: subtotal + deliveryFee,
              freeDeliveryThreshold: 700000,
              deliveryDate: deliveryDate || new Date().toISOString().slice(0, 10),
              deliveryTime: deliveryTime || 'Ближайший доступный слот (2 часа)',
              etaText,
            }),
          },
        ],
      };
    },
  );

  server.tool(
    'create_draft_order',
    'Создание черновика заказа в базе данных Velvet с серверным пересчётом цены',
    {
      bouquetId: z.string(),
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
        return { content: [{ type: 'text', text: JSON.stringify({ error: 'Букет не найден' }) }] };
      }
      if (bouquet.stock < quantity) {
        return {
          content: [
            { type: 'text', text: JSON.stringify({ error: `Недостаточно на складе (доступно: ${bouquet.stock})` }) },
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
      });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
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
            }),
          },
        ],
      };
    },
  );

  server.tool(
    'get_order_status',
    'Получение актуального статуса заказа Velvet по номеру (например VLV-2026-1002)',
    {
      orderNumber: z.string(),
    },
    async ({ orderNumber }) => {
      const order = await prisma.order.findUnique({
        where: { orderNumber: orderNumber.trim().toUpperCase() },
        include: { items: true },
      });

      if (!order) {
        return {
          content: [
            { type: 'text', text: JSON.stringify({ found: false, message: `Заказ ${orderNumber} не найден.` }) },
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
            text: JSON.stringify({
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
            }),
          },
        ],
      };
    },
  );

  return server;
}

class ServerlessVelvetMcpClient {
  private client: Client | null = null;
  private connectedAt: string | null = null;
  private connecting: Promise<Client> | null = null;

  private async getClient(): Promise<Client> {
    if (this.client) return this.client;
    if (this.connecting) return this.connecting;

    this.connecting = (async () => {
      const server = buildVelvetMcpServer();
      const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
      const client = new Client({ name: 'velvet-vercel-orchestrator', version: '1.0.0' }, { capabilities: {} });
      await server.connect(serverTransport);
      await client.connect(clientTransport);
      this.client = client;
      this.connectedAt = new Date().toISOString();
      return client;
    })().finally(() => {
      this.connecting = null;
    });

    return this.connecting;
  }

  async listTools() {
    const client = await this.getClient();
    const res = await client.listTools();
    return {
      connected: true,
      connectedAt: this.connectedAt,
      tools: res.tools.map((t) => ({ name: t.name, description: t.description })),
    };
  }

  async callTool<T = Record<string, unknown>>(name: string, args: Record<string, unknown>): Promise<T> {
    const client = await this.getClient();
    const result = await client.callTool({ name, arguments: args });
    const content = result.content as Array<{ type: string; text?: string }>;
    const textItem = content?.find((c) => c.type === 'text' && c.text);
    return textItem?.text ? (JSON.parse(textItem.text) as T) : ({} as T);
  }
}

export const mcpClient = new ServerlessVelvetMcpClient();
