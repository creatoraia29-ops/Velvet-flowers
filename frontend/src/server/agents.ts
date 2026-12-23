import { prisma } from './prisma';
import { mcpClient } from './mcp';
import type { AgentStepEvent, BouquetRecommendation, DraftOrderSummary } from '@/lib/types';

async function logAgentStep(params: {
  sessionId: string;
  agentName: 'ORCHESTRATOR' | 'FLORIST' | 'LOGISTICS';
  action: string;
  mcpTool?: string;
  toolInput?: unknown;
  toolOutput?: unknown;
  status?: 'SUCCESS' | 'ERROR';
  durationMs: number;
}) {
  try {
    await prisma.agentLog.create({
      data: {
        sessionId: params.sessionId,
        agentName: params.agentName,
        action: params.action,
        mcpTool: params.mcpTool ?? null,
        toolInput: params.toolInput !== undefined ? JSON.stringify(params.toolInput) : null,
        toolOutput: params.toolOutput !== undefined ? JSON.stringify(params.toolOutput) : null,
        status: params.status ?? 'SUCCESS',
        durationMs: params.durationMs,
      },
    });
  } catch (err) {
    console.error('Failed to persist AgentLog:', err);
  }
}

function extractFloristPreferences(message: string) {
  const text = message.toLowerCase();
  const params: {
    query?: string;
    occasion?: 'romance' | 'birthday' | 'wedding' | 'gratitude' | 'sympathy';
    color?: 'lavender' | 'white' | 'powder' | 'lilac';
    maxPrice?: number;
  } = {};

  if (/свидан|романт|любов|девушк|жен[еу]|признан|годовщин|romant|sevgi/.test(text)) {
    params.occasion = 'romance';
  } else if (/дн[яеёю]\s*рожден|др\b|юбиле|поздравит|маме|подруг|tug/.test(text)) {
    params.occasion = 'birthday';
  } else if (/свадьб|невест|бракосочет|торжеств|to['’`]?y/.test(text)) {
    params.occasion = 'wedding';
  } else if (/благодар|спасибо|коллег|учител|комплимент|без повода|minnat/.test(text)) {
    params.occasion = 'gratitude';
  }

  if (/лаванд|lavand/.test(text)) params.color = 'lavender';
  else if (/бел|молочн|айвори|светл|oq\b/.test(text)) params.color = 'white';
  else if (/пудр|розов|нежн|pudra/.test(text)) params.color = 'powder';
  else if (/сирен|сливов|фиолет|лилов/.test(text)) params.color = 'lilac';

  const mlnMatch = text.match(/(?:до|бюджет|около|меньше|не дороже|gacha)?\s*(\d(?:[.,]\d)?)\s*(?:млн|миллион|mln)/);
  const kMatch = text.match(/(?:до|бюджет|около|меньше|не дороже|gacha)?\s*(\d{3,4})\s*(?:к|тыс|ming)/);
  const numMatch = text.match(/(?:до|бюджет|около|меньше|не дороже|за)?\s*(\d[\d\s]{5,9})/);
  if (mlnMatch) {
    params.maxPrice = Math.round(parseFloat(mlnMatch[1].replace(',', '.')) * 1000000);
  } else if (kMatch) {
    params.maxPrice = parseInt(kMatch[1], 10) * 1000;
  } else if (numMatch) {
    const parsed = parseInt(numMatch[1].replace(/\s+/g, ''), 10);
    if (parsed >= 200000 && parsed <= 50000000) params.maxPrice = parsed;
  }

  for (const kw of ['пион', 'роз', 'тюльпан', 'гортенз', 'ирис', 'калл', 'ранункулюс', 'эустом']) {
    if (text.includes(kw)) {
      params.query = kw;
      break;
    }
  }
  return params;
}

function detectDeliveryMethod(message: string): 'COURIER' | 'EXPRESS' | 'PICKUP' {
  const text = message.toLowerCase();
  if (/срочн|экспресс|быстр|сегодня за час|прямо сейчас|ekspress|tez/.test(text)) return 'EXPRESS';
  if (/самовывоз|заберу сам|в бутике/.test(text)) return 'PICKUP';
  return 'COURIER';
}

async function maybePolishWithOpenAI(userMessage: string, contextSummary: string, fallbackReply: string) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return fallbackReply;

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.6,
        max_tokens: 420,
        messages: [
          {
            role: 'system',
            content:
              'Ты — элитный AI-флорист и консьерж премиального цветочного бутика «Velvet» в Ташкенте (Узбекистан, цены в сумах — UZS). Отвечай на языке клиента (русский или узбекский), тепло и элегантно. Используй ТОЛЬКО реальные данные из контекста MCP.',
          },
          {
            role: 'user',
            content: `Запрос клиента: ${userMessage}\n\nДанные MCP:\n${contextSummary}`,
          },
        ],
      }),
    });
    if (!res.ok) return fallbackReply;
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return data.choices?.[0]?.message?.content?.trim() || fallbackReply;
  } catch {
    return fallbackReply;
  }
}

export async function runMultiAgentOrchestrator(params: {
  sessionId: string;
  message: string;
  onStep: (step: AgentStepEvent) => void;
}) {
  const { sessionId, message, onStep } = params;
  const steps: AgentStepEvent[] = [];
  const emit = (step: AgentStepEvent) => {
    steps.push(step);
    onStep(step);
  };

  const started = Date.now();
  emit({ agent: 'ORCHESTRATOR', label: 'Думает... Агент-оркестратор анализирует запрос', status: 'running' });

  // 1. Order status lookup
  const orderMatch = message.toUpperCase().match(/VLV-\d{4}-\d{4}/);
  if (orderMatch) {
    const orderNumber = orderMatch[0];
    emit({
      agent: 'ORCHESTRATOR',
      label: `Агент-оркестратор проверяет статус заказа ${orderNumber} через MCP`,
      mcpTool: 'get_order_status',
      status: 'running',
    });

    const t0 = Date.now();
    const statusRes = await mcpClient.callTool<{
      found: boolean;
      orderNumber?: string;
      statusLabel?: string;
      deliveryDate?: string;
      deliveryTime?: string;
      totalAmount?: number;
      items?: Array<{ title: string; size: string; quantity: number }>;
    }>('get_order_status', { orderNumber });
    const durationMs = Date.now() - t0;

    await logAgentStep({
      sessionId,
      agentName: 'ORCHESTRATOR',
      action: `Проверка статуса заказа ${orderNumber}`,
      mcpTool: 'get_order_status',
      toolInput: { orderNumber },
      toolOutput: statusRes,
      durationMs,
    });

    emit({
      agent: 'ORCHESTRATOR',
      label: `Статус заказа ${orderNumber} получен через MCP`,
      mcpTool: 'get_order_status',
      status: 'done',
      durationMs,
    });

    if (!statusRes.found) {
      return {
        reply: `Заказ **${orderNumber}** не найден. Проверьте номер (например, \`VLV-2026-1002\`).`,
        recommendations: [] as BouquetRecommendation[],
        steps,
      };
    }

    const itemsStr = (statusRes.items || [])
      .map((i) => `«${i.title}» (${i.size}) × ${i.quantity}`)
      .join(', ');
    const fallback = `Заказ **${statusRes.orderNumber}** сейчас в статусе: **${statusRes.statusLabel}**.\n\n• Состав: ${itemsStr}\n• Доставка: ${statusRes.deliveryDate}, ${statusRes.deliveryTime}\n• Итого: ${statusRes.totalAmount?.toLocaleString('ru-RU')} сум`;
    const reply = await maybePolishWithOpenAI(message, JSON.stringify(statusRes), fallback);
    return { reply, recommendations: [] as BouquetRecommendation[], steps };
  }

  // 2. Orchestrator -> Florist (MCP search_bouquets) -> Logistics (MCP check_inventory)
  await logAgentStep({
    sessionId,
    agentName: 'ORCHESTRATOR',
    action: `Маршрутизация запроса: «${message.slice(0, 90)}»`,
    durationMs: Date.now() - started,
  });
  emit({
    agent: 'ORCHESTRATOR',
    label: 'Агент-оркестратор подключил Флориста и Логиста',
    status: 'done',
    durationMs: Date.now() - started,
  });

  // Florist
  const prefs = extractFloristPreferences(message);
  emit({
    agent: 'FLORIST',
    label: 'Агент-флорист ищет идеальные букеты через MCP',
    mcpTool: 'search_bouquets',
    status: 'running',
  });
  const fStart = Date.now();
  let searchRes = await mcpClient.callTool<{ count: number; bouquets: BouquetRecommendation[] }>(
    'search_bouquets',
    {
      ...(prefs.query ? { query: prefs.query } : {}),
      ...(prefs.occasion ? { occasion: prefs.occasion } : {}),
      ...(prefs.color ? { color: prefs.color } : {}),
      ...(prefs.maxPrice ? { maxPrice: prefs.maxPrice } : {}),
      limit: 4,
    },
  );
  if (!searchRes.bouquets?.length) {
    searchRes = await mcpClient.callTool<{ count: number; bouquets: BouquetRecommendation[] }>(
      'search_bouquets',
      { limit: 3 },
    );
  }
  const fDur = Date.now() - fStart;
  await logAgentStep({
    sessionId,
    agentName: 'FLORIST',
    action: `Подбор букетов (${searchRes.bouquets.length} найдено)`,
    mcpTool: 'search_bouquets',
    toolInput: prefs,
    toolOutput: { count: searchRes.bouquets.length, names: searchRes.bouquets.map((b) => b.name) },
    durationMs: fDur,
  });
  emit({
    agent: 'FLORIST',
    label: `Агент-флорист подобрал ${searchRes.bouquets.length} композиции через MCP`,
    mcpTool: 'search_bouquets',
    status: 'done',
    durationMs: fDur,
  });

  // Logistics
  const deliveryMethod = detectDeliveryMethod(message);
  emit({
    agent: 'LOGISTICS',
    label: 'Агент-логист проверяет наличие на складе и доставку через MCP',
    mcpTool: 'check_inventory',
    status: 'running',
  });
  const lStart = Date.now();
  const enriched: BouquetRecommendation[] = [];
  for (const b of searchRes.bouquets.slice(0, 3)) {
    const inv = await mcpClient.callTool<{
      available: boolean;
      stock: number;
      deliveryFee: number;
      totalAmount: number;
      etaText: string;
    }>('check_inventory', { bouquetId: b.id, size: 'M', quantity: 1, deliveryMethod });
    enriched.push({
      ...b,
      stock: inv.stock ?? b.stock,
      deliveryInfo: {
        available: inv.available,
        deliveryFee: inv.deliveryFee ?? 0,
        totalAmount: inv.totalAmount ?? b.price,
        etaText: inv.etaText || 'Доставка по Ташкенту в аквабоксе',
      },
    });
  }
  const lDur = Date.now() - lStart;
  await logAgentStep({
    sessionId,
    agentName: 'LOGISTICS',
    action: `Проверка склада и расчёт доставки (${deliveryMethod})`,
    mcpTool: 'check_inventory',
    toolInput: { bouquetIds: enriched.map((e) => e.id), deliveryMethod },
    toolOutput: enriched.map((e) => ({ name: e.name, stock: e.stock, deliveryFee: e.deliveryInfo?.deliveryFee })),
    durationMs: lDur,
  });
  emit({
    agent: 'LOGISTICS',
    label: 'Агент-логист подтвердил наличие на складе и рассчитал доставку',
    mcpTool: 'check_inventory',
    status: 'done',
    durationMs: lDur,
  });

  // 3. Optional draft order via MCP
  let draftOrder: DraftOrderSummary | undefined;
  if (/оформ|заказ|в корзин|беру|купить|черновик|резерв|buyurtma/.test(message.toLowerCase()) && enriched.length > 0) {
    const top = enriched[0];
    emit({
      agent: 'ORCHESTRATOR',
      label: `Агент-оркестратор формирует черновик заказа для «${top.name}» через MCP`,
      mcpTool: 'create_draft_order',
      status: 'running',
    });
    const dStart = Date.now();
    const draftRes = await mcpClient.callTool<DraftOrderSummary & { error?: string }>('create_draft_order', {
      bouquetId: top.id,
      size: 'M',
      quantity: 1,
      deliveryMethod,
    });
    const dDur = Date.now() - dStart;
    if (!draftRes.error && draftRes.orderNumber) {
      draftOrder = draftRes;
      await logAgentStep({
        sessionId,
        agentName: 'ORCHESTRATOR',
        action: `Создан черновик заказа ${draftRes.orderNumber}`,
        mcpTool: 'create_draft_order',
        toolInput: { bouquetId: top.id, deliveryMethod },
        toolOutput: draftRes,
        durationMs: dDur,
      });
      emit({
        agent: 'ORCHESTRATOR',
        label: `Черновик заказа ${draftRes.orderNumber} создан через MCP`,
        mcpTool: 'create_draft_order',
        status: 'done',
        durationMs: dDur,
      });
    }
  }

  const list = enriched
    .map((b, idx) => {
      const delivery = b.deliveryInfo
        ? b.deliveryInfo.deliveryFee === 0
          ? 'бесплатная доставка по Ташкенту'
          : `доставка ${b.deliveryInfo.deliveryFee.toLocaleString('ru-RU')} сум`
        : 'в наличии';
      return `${idx + 1}. **${b.name}** — ${b.price.toLocaleString('ru-RU')} сум (в наличии ${b.stock} шт., ${delivery})\n   _${b.subtitle}_`;
    })
    .join('\n');

  const draftNote = draftOrder
    ? `\n\n✨ Черновик заказа **${draftOrder.orderNumber}** на «${draftOrder.bouquetName}» (${draftOrder.totalAmount.toLocaleString('ru-RU')} сум) готов.`
    : '\n\nНажмите «В корзину» на карточке ниже или попросите оформить черновик заказа.';

  const fallback = `Я подобрал актуальные композиции Velvet и проверил наличие на складе в Ташкенте:\n\n${list}${draftNote}`;
  const reply = await maybePolishWithOpenAI(message, JSON.stringify({ prefs, bouquets: enriched, draftOrder }), fallback);

  return { reply, recommendations: enriched, draftOrder, steps };
}
