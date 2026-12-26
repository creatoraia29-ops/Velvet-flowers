import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

export const runtime = 'nodejs';

const postcardSchema = z.object({
  tone: z.enum(['tender', 'romantic', 'festive', 'gratitude']).default('tender'),
  recipientName: z.string().max(80).optional().default(''),
});

const TEMPLATES: Record<string, string[]> = {
  tender: [
    'Пусть этот букет наполнит твой день тихой нежностью, ароматом свежих цветов и теплом моих мыслей о тебе.',
    'Для самой светлой и утончённой — пусть каждый момент будет таким же воздушным и прекрасным, как эти лепестки.',
  ],
  romantic: [
    'В каждом бутоне — моё восхищение тобой. Спасибо за то, что делаешь этот мир таким красивым и живым.',
    'Ты — моё главное вдохновение. Пусть этот вечер запомнится ароматом роз, тихим светом и нашей близостью.',
  ],
  festive: [
    'С особенным днём! Желаю вдохновения, лёгкости, исполнения самых смелых желаний и бесконечного цветения в душе.',
    'Пусть этот праздник станет началом удивительной главы — полной радости, эстетики и тёплых встреч!',
  ],
  gratitude: [
    'Искренне благодарю за вашу поддержку, внимание и теплоту. Пусть этот букет станет знаком моего глубокого уважения.',
    'Спасибо за вдохновение и прекрасные мгновения — пусть в вашем доме всегда царят гармония и свежесть цветов.',
  ],
};

export async function POST(req: NextRequest) {
  try {
    const parsed = postcardSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Некорректные параметры открытки' }, { status: 400 });
    }

    const { tone, recipientName } = parsed.data;
    const prefix = recipientName.trim() ? `${recipientName.trim()}, ` : '';
    const variants = TEMPLATES[tone] || TEMPLATES.tender;
    const fallback = `${prefix}${variants[Math.floor(Math.random() * variants.length)]}`;

    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey) {
      try {
        const toneNames: Record<string, string> = {
          tender: 'нежный и воздушный',
          romantic: 'романтичный и страстный',
          festive: 'торжественный и поздравительный',
          gratitude: 'искренний и благодарственный',
        };
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
            temperature: 0.85,
            max_tokens: 120,
            messages: [
              {
                role: 'system',
                content:
                  'Ты — автор поэтичных каллиграфических открыток премиального цветочного ателье Velvet. Напиши 1 короткое, тёплое поздравление (2 предложения, до 180 символов) на русском языке без кавычек.',
              },
              {
                role: 'user',
                content: `Тон: ${toneNames[tone]}. Получатель: ${recipientName || 'близкий человек'}.`,
              },
            ],
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
          const text = data.choices?.[0]?.message?.content?.trim();
          if (text) return NextResponse.json({ text });
        }
      } catch {
        // fallback below
      }
    }

    return NextResponse.json({ text: fallback });
  } catch {
    return NextResponse.json({ error: 'Не удалось сгенерировать текст открытки' }, { status: 500 });
  }
}
