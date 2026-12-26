import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { mcpClient } from '@/server/mcp';
import { prisma } from '@/server/prisma';

export const runtime = 'nodejs';

const moodSchema = z.object({
  tendernessPassion: z.number().min(0).max(100), // 0 = Нежность, 100 = Страсть
  minimalismLuxury: z.number().min(0).max(100),  // 0 = Минимализм, 100 = Роскошь
  occasion: z.enum(['romance', 'birthday', 'wedding', 'gratitude', 'any']).default('romance'),
});

export async function POST(req: NextRequest) {
  const started = Date.now();
  try {
    const parsed = moodSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Некорректные параметры настроения' }, { status: 400 });
    }

    const { tendernessPassion, minimalismLuxury, occasion } = parsed.data;
    const sessionId = `mood_${crypto.randomBytes(5).toString('hex')}`;

    // Map sliders to floral palette, budget tier, and custom 3D builder recipe
    const color: 'lavender' | 'white' | 'powder' | 'lilac' =
      tendernessPassion > 68
        ? 'lilac'
        : tendernessPassion > 38
          ? 'powder'
          : minimalismLuxury < 45
            ? 'white'
            : 'lavender';

    const maxPrice = minimalismLuxury < 35 ? 950000 : minimalismLuxury < 70 ? 1250000 : 2000000;

    // Query real bouquets via MCP Server
    let mcpRes = await mcpClient.callTool<{
      count: number;
      bouquets: Array<{
        id: string;
        slug: string;
        name: string;
        subtitle: string;
        price: number;
        color: string;
        occasion: string;
        stock: number;
        imageUrl: string;
        composition: string[];
      }>;
    }>('search_bouquets', {
      ...(occasion !== 'any' ? { occasion } : {}),
      maxPrice,
      limit: 5,
    });

    if (!mcpRes.bouquets?.length) {
      mcpRes = await mcpClient.callTool('search_bouquets', { limit: 4 });
    }

    // Pick best matching bouquet by color affinity & luxury tier
    const sorted = [...(mcpRes.bouquets || [])].sort((a, b) => {
      const aMatch = a.color === color ? 1 : 0;
      const bMatch = b.color === color ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      return minimalismLuxury > 55 ? b.price - a.price : a.price - b.price;
    });

    const recommended = sorted[0] || null;

    // Build custom 3D constructor recipe reflecting the sliders
    const roseCount = tendernessPassion > 55 ? Math.round(3 + (tendernessPassion / 100) * 4) : 2;
    const peonyCount = minimalismLuxury > 50 ? Math.round(2 + (minimalismLuxury / 100) * 3) : 1;
    const tulipCount = minimalismLuxury < 45 ? 4 : 0;
    const lavenderCount = tendernessPassion < 65 ? 4 : 2;

    const builderRecipe = {
      stems: {
        rose: roseCount,
        peony: peonyCount,
        tulip: tulipCount,
        lavender: lavenderCount,
      },
      extras: (minimalismLuxury > 60
        ? ['eucalyptus', 'gypsophila', 'postcard']
        : ['eucalyptus']) as Array<'eucalyptus' | 'gypsophila' | 'postcard'>,
      palette: (tendernessPassion > 55
        ? 'powder'
        : minimalismLuxury < 40
          ? 'milk'
          : 'lavender') as 'lavender' | 'milk' | 'powder',
      wrap: (minimalismLuxury > 55 ? 'silk' : 'tracing') as 'tracing' | 'silk',
    };

    const moodTitle =
      tendernessPassion > 65 && minimalismLuxury > 60
        ? 'Вечерняя бархатная драматургия'
        : tendernessPassion < 40 && minimalismLuxury < 45
          ? 'Утренний минимализм и тишина'
          : tendernessPassion > 55
            ? 'Тёплое притяжение и глубина'
            : 'Нежный шёлк и утончённая гармония';

    const symbolism =
      tendernessPassion > 60
        ? 'Садовые розы и глубокие сливово-пудровые акценты говорят о сильном чувстве и искреннем восхищении, а шёлковая лента подчёркивает торжественность момента.'
        : minimalismLuxury < 45
          ? 'Чистые линии пионовидных тюльпанов, эвкалипта и французской лаванды дарят ощущение свежего воздуха, искренности и тонкого вкуса без лишних деталей.'
          : 'Воздушные пионы в сочетании с душистой лавандой и кремовыми розами символизируют нежность, заботу и тёплое вдохновение.';

    // Log into AgentLog so it appears live in /admin
    await prisma.agentLog.create({
      data: {
        sessionId,
        agentName: 'FLORIST',
        action: `Mood-to-Bouquet AI: ${moodTitle} (${recommended?.name || 'авторский микс'})`,
        mcpTool: 'search_bouquets',
        toolInput: JSON.stringify({ tendernessPassion, minimalismLuxury, occasion, color }),
        toolOutput: JSON.stringify({ matched: recommended?.name, builderRecipe }),
        status: 'SUCCESS',
        durationMs: Date.now() - started,
      },
    });

    return NextResponse.json({
      moodTitle,
      symbolism,
      bouquet: recommended,
      builderRecipe,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ошибка подбора по настроению' },
      { status: 500 },
    );
  }
}
