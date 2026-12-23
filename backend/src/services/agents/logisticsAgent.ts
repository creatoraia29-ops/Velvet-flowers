import { mcpClient } from '../mcpClient.js';
import { logAgentStep } from './logger.js';
import type { AgentStepEvent, BouquetRecommendation } from './types.js';

interface InventoryCheckResult {
  available: boolean;
  bouquetId: string;
  bouquetName: string;
  stock: number;
  unitPrice: number;
  deliveryFee: number;
  totalAmount: number;
  etaText: string;
}

export function detectDeliveryMethod(message: string): 'COURIER' | 'EXPRESS' | 'PICKUP' {
  const text = message.toLowerCase();
  if (/срочн|экспресс|быстр|сегодня за час|прямо сейчас/.test(text)) return 'EXPRESS';
  if (/самовывоз|заберу сам|в бутике/.test(text)) return 'PICKUP';
  return 'COURIER';
}

export async function runLogisticsAgent(
  sessionId: string,
  userMessage: string,
  bouquets: BouquetRecommendation[],
  onStep: (step: AgentStepEvent) => void,
): Promise<BouquetRecommendation[]> {
  if (bouquets.length === 0) return [];

  const deliveryMethod = detectDeliveryMethod(userMessage);
  onStep({
    agent: 'LOGISTICS',
    label: 'Агент-логист проверяет наличие на складе и доставку через MCP',
    mcpTool: 'check_inventory',
    status: 'running',
  });

  const started = Date.now();
  const enriched: BouquetRecommendation[] = [];

  try {
    // Check top 3 bouquets via MCP check_inventory
    const toCheck = bouquets.slice(0, 3);
    for (const b of toCheck) {
      const inv = await mcpClient.callTool<InventoryCheckResult>('check_inventory', {
        bouquetId: b.id,
        size: 'M',
        quantity: 1,
        deliveryMethod,
      });

      enriched.push({
        ...b,
        stock: inv.stock ?? b.stock,
        deliveryInfo: {
          available: inv.available,
          deliveryFee: inv.deliveryFee ?? 0,
          totalAmount: inv.totalAmount ?? b.price,
          etaText: inv.etaText || 'Доставка в аквабоксе к выбранному времени',
        },
      });
    }

    const durationMs = Date.now() - started;
    await logAgentStep({
      sessionId,
      agentName: 'LOGISTICS',
      action: `Проверка склада и расчёт доставки (${deliveryMethod}) для ${enriched.length} букетов`,
      mcpTool: 'check_inventory',
      toolInput: { bouquetIds: toCheck.map((b) => b.id), deliveryMethod },
      toolOutput: enriched.map((e) => ({
        name: e.name,
        stock: e.stock,
        deliveryFee: e.deliveryInfo?.deliveryFee,
        totalAmount: e.deliveryInfo?.totalAmount,
      })),
      status: 'SUCCESS',
      durationMs,
    });

    onStep({
      agent: 'LOGISTICS',
      label: 'Агент-логист подтвердил наличие на складе и рассчитал доставку',
      mcpTool: 'check_inventory',
      status: 'done',
      durationMs,
    });

    return enriched;
  } catch (err) {
    const durationMs = Date.now() - started;
    await logAgentStep({
      sessionId,
      agentName: 'LOGISTICS',
      action: 'Ошибка проверки склада через MCP',
      mcpTool: 'check_inventory',
      toolInput: { deliveryMethod },
      toolOutput: { error: String(err) },
      status: 'ERROR',
      durationMs,
    });

    onStep({
      agent: 'LOGISTICS',
      label: 'Агент-логист столкнулся с ошибкой при проверке склада',
      mcpTool: 'check_inventory',
      status: 'error',
      durationMs,
    });
    return bouquets;
  }
}
