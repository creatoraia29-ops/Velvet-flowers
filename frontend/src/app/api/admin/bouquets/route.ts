import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/server/prisma';
import { verifyAdminRequest } from '@/server/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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

export async function GET(req: NextRequest) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Требуется авторизация администратора' }, { status: 401 });
  }
  const rows = await prisma.bouquet.findMany({ orderBy: [{ archived: 'asc' }, { createdAt: 'desc' }] });
  return NextResponse.json({
    bouquets: rows.map((b) => ({ ...b, composition: JSON.parse(b.composition) as string[] })),
  });
}

export async function POST(req: NextRequest) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Требуется авторизация администратора' }, { status: 401 });
  }
  const parsed = bouquetInputSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Некорректные данные' }, { status: 400 });
  }
  const slug =
    parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9а-яё]+/gi, '-')
      .replace(/^-|-$/g, '') +
    '-' +
    Math.floor(100 + Math.random() * 900);

  const created = await prisma.bouquet.create({
    data: { ...parsed.data, slug, composition: JSON.stringify(parsed.data.composition) },
  });
  return NextResponse.json(
    { bouquet: { ...created, composition: JSON.parse(created.composition) } },
    { status: 201 },
  );
}
