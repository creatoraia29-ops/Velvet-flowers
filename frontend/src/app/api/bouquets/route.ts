import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const occasion = sp.get('occasion');
    const color = sp.get('color');
    const minPrice = sp.get('minPrice');
    const maxPrice = sp.get('maxPrice');
    const sort = sp.get('sort');
    const search = sp.get('search')?.trim().toLowerCase() || '';

    const where: Record<string, unknown> = { archived: false };
    if (occasion && occasion !== 'all') where.occasion = occasion;
    if (color && color !== 'all') where.color = color;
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
    const filtered = search
      ? rows.filter((b) => `${b.name} ${b.subtitle} ${b.description} ${b.composition}`.toLowerCase().includes(search))
      : rows;

    return NextResponse.json({
      bouquets: filtered.map((b) => ({ ...b, composition: JSON.parse(b.composition) as string[] })),
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Ошибка загрузки каталога' }, { status: 500 });
  }
}
