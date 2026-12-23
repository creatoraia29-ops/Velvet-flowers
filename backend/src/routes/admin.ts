import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAdmin } from '../middleware/auth.js';
import { mcpClient } from '../services/mcpClient.js';
import { isStripeLiveTestConfigured } from '../config/env.js';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

// 1. Analytics & KPIs
adminRouter.get('/analytics', async (_req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'asc' },
      include: { items: true },
    });

    const paidStatuses = new Set(['PAID', 'ASSEMBLING', 'DELIVERING', 'COMPLETED']);
    const paidOrders = orders.filter((o) => paidStatuses.has(o.status));
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalOrders = orders.filter((o) => o.status !== 'DRAFT').length;
    const paidCount = paidOrders.length;
    const avgCheck = paidCount > 0 ? Math.round(totalRevenue / paidCount) : 0;
    const conversionRate = totalOrders > 0 ? Math.round((paidCount / totalOrders) * 1000) / 10 : 0;

    // Revenue by day
    const revenueByDayMap = new Map<string, { date: string; revenue: number; orders: number }>();
    for (const o of paidOrders) {
      const day = o.createdAt.toISOString().slice(5, 10); // MM-DD
      const prev = revenueByDayMap.get(day) || { date: day, revenue: 0, orders: 0 };
      prev.revenue += o.totalAmount;
      prev.orders += 1;
      revenueByDayMap.set(day, prev);
    }

    // Status distribution
    const statusMap = new Map<string, number>();
    for (const o of orders) {
      statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);
    }

    // Source distribution
    const sourceMap = new Map<string, number>();
    for (const o of orders) {
      sourceMap.set(o.source, (sourceMap.get(o.source) || 0) + 1);
    }

    res.json({
      kpi: {
        totalRevenue,
        totalOrders,
        paidCount,
        avgCheck,
        conversionRate,
      },
      revenueSeries: Array.from(revenueByDayMap.values()),
      statusDistribution: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
      sourceDistribution: Array.from(sourceMap.entries()).map(([source, count]) => ({ source, count })),
    });
  } catch (err) {
    next(err);
  }
});

// 2. Orders management
adminRouter.get('/orders', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' && req.query.status !== 'ALL' ? req.query.status : undefined;
    const orders = await prisma.order.findMany({
      where: status ? { status } : {},
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

const statusUpdateSchema = z.object({
  status: z.enum(['DRAFT', 'NEW', 'PAID', 'ASSEMBLING', 'DELIVERING', 'COMPLETED', 'CANCELLED']),
});

adminRouter.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const parsed = statusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Недопустимый статус заказа' });
      return;
    }

    const updated = await prisma.order.update({
      where: { id: req.params.id },
      data: { status: parsed.data.status },
      include: { items: true },
    });
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

// 3. Catalog & Inventory CRUD
adminRouter.get('/bouquets', async (_req, res, next) => {
  try {
    const rows = await prisma.bouquet.findMany({ orderBy: [{ archived: 'asc' }, { createdAt: 'desc' }] });
    res.json({
      bouquets: rows.map((b) => ({
        ...b,
        composition: JSON.parse(b.composition) as string[],
      })),
    });
  } catch (err) {
    next(err);
  }
});

const bouquetInputSchema = z.object({
  name: z.string().min(2).max(120),
  subtitle: z.string().min(2).max(200),
  description: z.string().min(5).max(1500),
  composition: z.array(z.string().min(1)).min(1),
  price: z.coerce.number().int().min(50000).max(50000000),
  color: z.enum(['lavender', 'white', 'powder', 'lilac']),
  occasion: z.enum(['romance', 'birthday', 'wedding', 'gratitude', 'sympathy']),
  imageUrl: z.string().min(1).default('/images/bouquets/lavande-royale.jpg'),
  stock: z.coerce.number().int().min(0).max(999),
  featured: z.boolean().optional().default(false),
  archived: z.boolean().optional().default(false),
});

adminRouter.post('/bouquets', async (req, res, next) => {
  try {
    const parsed = bouquetInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Некорректные данные букета' });
      return;
    }

    const slug =
      parsed.data.name
        .toLowerCase()
        .replace(/[^a-z0-9а-яё]+/gi, '-')
        .replace(/^-|-$/g, '') +
      '-' +
      Math.floor(100 + Math.random() * 900);

    const created = await prisma.bouquet.create({
      data: {
        ...parsed.data,
        slug,
        composition: JSON.stringify(parsed.data.composition),
      },
    });
    res.status(201).json({
      bouquet: { ...created, composition: JSON.parse(created.composition) },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/bouquets/:id', async (req, res, next) => {
  try {
    const parsed = bouquetInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Некорректные данные' });
      return;
    }

    const updateData: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.composition) {
      updateData.composition = JSON.stringify(parsed.data.composition);
    }

    const updated = await prisma.bouquet.update({
      where: { id: req.params.id },
      data: updateData,
    });
    res.json({
      bouquet: { ...updated, composition: JSON.parse(updated.composition) },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/bouquets/:id', async (req, res, next) => {
  try {
    await prisma.bouquet.delete({ where: { id: req.params.id } });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

// 4. AI Agents & MCP Monitor
adminRouter.get('/agent-logs', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const [logs, mcpStatus] = await Promise.all([
      prisma.agentLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      mcpClient.listTools(),
    ]);

    res.json({
      logs,
      integrations: {
        mcp: mcpStatus,
        stripe: {
          mode: isStripeLiveTestConfigured ? 'STRIPE_TEST_API' : 'STRIPE_TEST_SIMULATOR',
          webhookVerified: true,
        },
        aiEngine: {
          mode: process.env.OPENAI_API_KEY ? 'OPENAI_HYBRID' : 'LOCAL_MULTI_AGENT_NLU',
          agents: ['ORCHESTRATOR', 'FLORIST', 'LOGISTICS'],
        },
      },
    });
  } catch (err) {
    next(err);
  }
});
