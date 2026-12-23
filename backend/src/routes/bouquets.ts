import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

export const bouquetsRouter = Router();

bouquetsRouter.get('/', async (req, res, next) => {
  try {
    const { occasion, color, minPrice, maxPrice, sort, search } = req.query;

    const where: Record<string, unknown> = { archived: false };
    if (typeof occasion === 'string' && occasion && occasion !== 'all') {
      where.occasion = occasion;
    }
    if (typeof color === 'string' && color && color !== 'all') {
      where.color = color;
    }
    if (minPrice || maxPrice) {
      where.price = {
        ...(minPrice ? { gte: Number(minPrice) } : {}),
        ...(maxPrice ? { lte: Number(maxPrice) } : {}),
      };
    }

    let orderBy: Array<Record<string, 'asc' | 'desc'>> = [{ featured: 'desc' }, { createdAt: 'desc' }];
    if (sort === 'price_asc') orderBy = [{ price: 'asc' }];
    else if (sort === 'price_desc') orderBy = [{ price: 'desc' }];
    else if (sort === 'newest') orderBy = [{ createdAt: 'desc' }];

    const rows = await prisma.bouquet.findMany({ where, orderBy });

    const q = typeof search === 'string' ? search.trim().toLowerCase() : '';
    const filtered = q
      ? rows.filter((b) =>
          `${b.name} ${b.subtitle} ${b.description} ${b.composition}`.toLowerCase().includes(q),
        )
      : rows;

    res.json({
      bouquets: filtered.map((b) => ({
        ...b,
        composition: JSON.parse(b.composition) as string[],
      })),
    });
  } catch (err) {
    next(err);
  }
});

bouquetsRouter.get('/:id', async (req, res, next) => {
  try {
    const bouquet = await prisma.bouquet.findFirst({
      where: {
        OR: [{ id: req.params.id }, { slug: req.params.id }],
        archived: false,
      },
    });
    if (!bouquet) {
      res.status(404).json({ error: 'Букет не найден' });
      return;
    }
    res.json({
      bouquet: {
        ...bouquet,
        composition: JSON.parse(bouquet.composition) as string[],
      },
    });
  } catch (err) {
    next(err);
  }
});
