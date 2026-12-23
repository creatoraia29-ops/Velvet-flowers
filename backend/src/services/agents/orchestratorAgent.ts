import { env } from '../../config/env.js';
import { mcpClient } from '../mcpClient.js';
import { logAgentStep } from './logger.js';
import { runFloristAgent } from './floristAgent.js';
import { detectDeliveryMethod, runLogisticsAgent } from './logisticsAgent.js';
import type {
  AgentStepEvent,
  BouquetRecommendation,
  DraftOrderSummary,
  OrchestratorResult,
} from './types.js';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

async function maybePolishWithOpenAI(
  userMessage: string,
  contextSummary: string,
  fallbackReply: string,
): Promise<string> {
  if (!env.OPENAI_API_KEY) return fallbackReply;

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        temperature: 0.6,
        max_tokens: 400,
        messages: [
          {
            role: 'system',
            content:
              'Ты — элитный AI-флорист и консьерж премиального цветочного бутика «Velvet» в Ташкенте (Узбекистан, лавандово-белая эстетика, цены в сумах — UZS). Отвечай тепло, элегантно и лаконично на русском языке. Используй ТОЛЬКО реальные данные о букетах, ценах и заказах из переданного контекста MCP, ничего не выдумывай.',
          },
          {
            role: 'user',
            content: `Запрос клиента: ${userMessage}\n\nДанные от агентов и MCP:\n${contextSummary}`,
          },
        ],
      }),
    });

    if (!res.ok) return fallbackReply;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() || fallbackReply;
  } catch {
    return fallbackReply;
  }
}

export async function runMultiAgentOrchestrator(params: {
  sessionId: string;
  message: string;
  history?: ChatMessage[];
  onStep: (step: AgentStepEvent) => void;
}): Promise<OrchestratorResult> {
  const { sessionId, message, onStep } = params;
  const steps: AgentStepEvent[] = [];
  const emit = (step: AgentStepEvent) => {
    steps.push(step);
    onStep(step);
  };

  const started = Date.now();
  emit({
    agent: 'ORCHESTRATOR',
    label: 'Думает... Агент-оркестратор анализирует запрос',
    status: 'running',
  });

  // 1. Check if the user is asking for order status (e.g. VLV-2026-1002)
  const orderMatch = message.toUpperCase().match(/VLV-\d{4}-\d{4}/);
  if (orderMatch) {
    const orderNumber = orderMatch[0];
    emit({
      agent: 'ORCHESTRATOR',
      label: `Агент-оркестратор проверяет статус заказа ${orderNumber} через MCP`,
      mcpTool: 'get_order_status',
      status: 'running',
    });

    const toolStart = Date.now();
    const statusRes = await mcpClient.callTool<{
      found: boolean;
      orderNumber?: string;
      status?: string;
      statusLabel?: string;
      deliveryDate?: string;
      deliveryTime?: string;
      totalAmount?: number;
      items?: Array<{ title: string; size: string; quantity: number }>;
      message?: string;
    }>('get_order_status', { orderNumber });

    const durationMs = Date.now() - toolStart;
    await logAgentStep({
      sessionId,
      agentName: 'ORCHESTRATOR',
      action: `Проверка статуса заказа ${orderNumber}`,
      mcpTool: 'get_order_status',
      toolInput: { orderNumber },
      toolOutput: statusRes,
      status: 'SUCCESS',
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
        reply: `Я проверил базу бутика Velvet: заказ **${orderNumber}** не найден. Пожалуйста, уточните номер заказа (например, \`VLV-2026-1002\`), и я сразу сообщу его статус.`,
        recommendations: [],
        steps,
      };
    }

    const itemsStr = (statusRes.items || [])
      .map((i) => `«${i.title}» (${i.size}) × ${i.quantity}`)
      .join(', ');

    const fallback = `Заказ **${statusRes.orderNumber}** сейчас в статусе: **${statusRes.statusLabel}**.\n\n• Состав: ${itemsStr}\n• Доставка: ${statusRes.deliveryDate}, ${statusRes.deliveryTime}\n• Итого: ${statusRes.totalAmount?.toLocaleString('ru-RU')} сум\n\nЕсли нужно изменить текст открытки или время доставки по Ташкенту — просто напишите мне.`;

    const reply = await maybePolishWithOpenAI(message, JSON.stringify(statusRes), fallback);
    return { reply, recommendations: [], steps };
  }

  // 2. Standard multi-agent flow: Orchestrator -> Florist (MCP search_bouquets) -> Logistics (MCP check_inventory)
  await logAgentStep({
    sessionId,
    agentName: 'ORCHESTRATOR',
    action: `Маршрутизация запроса клиента: «${message.slice(0, 90)}»`,
    status: 'SUCCESS',
    durationMs: Date.now() - started,
  });

  emit({
    agent: 'ORCHESTRATOR',
    label: 'Агент-оркестратор подключил Флориста и Логиста',
    status: 'done',
    durationMs: Date.now() - started,
  });

  const { params: prefs, bouquets } = await runFloristAgent(sessionId, message, emit);
  const enrichedBouquets: BouquetRecommendation[] = await runLogisticsAgent(
    sessionId,
    message,
    bouquets,
    emit,
  );

  // 3. If user explicitly asks to order / reserve / add to cart -> create draft order via MCP
  let draftOrder: DraftOrderSummary | undefined;
  const wantsOrder = /оформ|заказ|в корзин|беру|купить|черновик|резерв/.test(message.toLowerCase());

  if (wantsOrder && enrichedBouquets.length > 0) {
    const top = enrichedBouquets[0];
    const deliveryMethod = detectDeliveryMethod(message);
    emit({
      agent: 'ORCHESTRATOR',
      label: `Агент-оркестратор формирует черновик заказа для «${top.name}» через MCP`,
      mcpTool: 'create_draft_order',
      status: 'running',
    });

    const draftStart = Date.now();
    const draftRes = await mcpClient.callTool<DraftOrderSummary & { error?: string }>(
      'create_draft_order',
      {
        bouquetId: top.id,
        size: 'M',
        quantity: 1,
        deliveryMethod,
      },
    );
    const durationMs = Date.now() - draftStart;

    if (!draftRes.error && draftRes.orderNumber) {
      draftOrder = draftRes;
      await logAgentStep({
        sessionId,
        agentName: 'ORCHESTRATOR',
        action: `Создан черновик заказа ${draftRes.orderNumber} (${top.name})`,
        mcpTool: 'create_draft_order',
        toolInput: { bouquetId: top.id, size: 'M', deliveryMethod },
        toolOutput: draftRes,
        status: 'SUCCESS',
        durationMs,
      });

      emit({
        agent: 'ORCHESTRATOR',
        label: `Черновик заказа ${draftRes.orderNumber} создан через MCP`,
        mcpTool: 'create_draft_order',
        status: 'done',
        durationMs,
      });
    }
  }

  // 4. Compose elegant Russian response
  const occasionLabels: Record<string, string> = {
    romance: 'романтического повода',
    birthday: 'дня рождения',
    wedding: 'свадебного торжества',
    gratitude: 'тёплого комплимента',
  };

  let fallbackReply: string;
  if (enrichedBouquets.length === 0) {
    fallbackReply =
      'Сейчас в бутике обновляется свежая поставка. Расскажите чуть подробнее о поводе и бюджете, или соберите авторскую композицию в нашем 3D-конструкторе «Собери свой Velvet»!';
  } else {
    const intro = prefs.occasion
      ? `Для ${occasionLabels[prefs.occasion] || 'вашего повода'} я подобрал самые свежие композиции Velvet и проверил их наличие на складе:`
      : 'Я подобрал для вас актуальные композиции из каталога Velvet и уточнил у логиста наличие и доставку:';

    const list = enrichedBouquets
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
      ? `\n\n✨ Я уже подготовил черновик заказа **${draftOrder.orderNumber}** на «${draftOrder.bouquetName}» (${draftOrder.totalAmount.toLocaleString('ru-RU')} сум). Нажмите кнопку ниже, чтобы добавить букет в корзину и перейти к оплате.`
      : '\n\nВы можете добавить любой букет в корзину прямо из карточки ниже или попросить меня оформить черновик заказа.';

    fallbackReply = `${intro}\n\n${list}${draftNote}`;
  }

  const reply = await maybePolishWithOpenAI(
    message,
    JSON.stringify({ prefs, bouquets: enrichedBouquets, draftOrder }),
    fallbackReply,
  );

  return {
    reply,
    recommendations: enrichedBouquets,
    draftOrder,
    steps,
  };
}
