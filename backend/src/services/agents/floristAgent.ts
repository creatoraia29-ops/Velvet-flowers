import { mcpClient } from '../mcpClient.js';
import { logAgentStep } from './logger.js';
import type { AgentStepEvent, BouquetRecommendation } from './types.js';

export interface FloristSearchParams {
  query?: string;
  occasion?: 'romance' | 'birthday' | 'wedding' | 'gratitude' | 'sympathy';
  color?: 'lavender' | 'white' | 'powder' | 'lilac';
  maxPrice?: number;
}

export function extractFloristPreferences(message: string): FloristSearchParams {
  const text = message.toLowerCase();
  const params: FloristSearchParams = {};

  // Occasion detection
  if (/свидан|романт|любов|девушк|жен[еу]|признан|годовщин/.test(text)) {
    params.occasion = 'romance';
  } else if (/дн[яеёю]\s*рожден|др\b|юбиле|поздравит|маме|подруг/.test(text)) {
    params.occasion = 'birthday';
  } else if (/свадьб|невест|бракосочет|торжеств/.test(text)) {
    params.occasion = 'wedding';
  } else if (/благодар|спасибо|коллег|учител|комплимент|без повода/.test(text)) {
    params.occasion = 'gratitude';
  }

  // Color detection
  if (/лаванд/.test(text)) {
    params.color = 'lavender';
  } else if (/бел|молочн|айвори|светл/.test(text)) {
    params.color = 'white';
  } else if (/пудр|розов|нежн/.test(text)) {
    params.color = 'powder';
  } else if (/сирен|сливов|фиолет|лилов/.test(text)) {
    params.color = 'lilac';
  }

  // Budget detection in UZS (e.g. "до 1 000 000", "до 1 млн", "до 900к", "до 900 тыс")
  const mlnMatch = text.match(/(?:до|бюджет|около|меньше|не дороже)?\s*(\d(?:[.,]\d)?)\s*(?:млн|миллион)/);
  const kMatch = text.match(/(?:до|бюджет|около|меньше|не дороже)?\s*(\d{3,4})\s*(?:к|тыс)/);
  const numMatch = text.match(/(?:до|бюджет|около|меньше|не дороже|за)\s*(\d[\d\s]{4,9})/);
  if (mlnMatch) {
    params.maxPrice = Math.round(parseFloat(mlnMatch[1].replace(',', '.')) * 1000000);
  } else if (kMatch) {
    params.maxPrice = parseInt(kMatch[1], 10) * 1000;
  } else if (numMatch) {
    const parsed = parseInt(numMatch[1].replace(/\s+/g, ''), 10);
    if (parsed >= 200000 && parsed <= 50000000) {
      params.maxPrice = parsed;
    }
  }

  // Specific flower keyword query
  const flowerKeywords = ['пион', 'роз', 'тюльпан', 'гортенз', 'ирис', 'калл', 'ранункулюс', 'эустом'];
  for (const kw of flowerKeywords) {
    if (text.includes(kw)) {
      params.query = kw;
      break;
    }
  }

  return params;
}

export async function runFloristAgent(
  sessionId: string,
  userMessage: string,
  onStep: (step: AgentStepEvent) => void,
): Promise<{ params: FloristSearchParams; bouquets: BouquetRecommendation[] }> {
  const params = extractFloristPreferences(userMessage);

  onStep({
    agent: 'FLORIST',
    label: 'Агент-флорист ищет идеальные букеты через MCP',
    mcpTool: 'search_bouquets',
    status: 'running',
  });

  const started = Date.now();
  try {
    let result = await mcpClient.callTool<{ count: number; bouquets: BouquetRecommendation[] }>(
      'search_bouquets',
      {
        ...(params.query ? { query: params.query } : {}),
        ...(params.occasion ? { occasion: params.occasion } : {}),
        ...(params.color ? { color: params.color } : {}),
        ...(params.maxPrice ? { maxPrice: params.maxPrice } : {}),
        limit: 4,
      },
    );

    // Graceful broadening if exact combination returned 0 results
    if (!result.bouquets || result.bouquets.length === 0) {
      result = await mcpClient.callTool<{ count: number; bouquets: BouquetRecommendation[] }>(
        'search_bouquets',
        {
          ...(params.maxPrice ? { maxPrice: params.maxPrice } : {}),
          limit: 3,
        },
      );
    }

    if (!result.bouquets || result.bouquets.length === 0) {
      result = await mcpClient.callTool<{ count: number; bouquets: BouquetRecommendation[] }>(
        'search_bouquets',
        { limit: 3 },
      );
    }

    const durationMs = Date.now() - started;
    await logAgentStep({
      sessionId,
      agentName: 'FLORIST',
      action: `Подбор букетов по предпочтениям (${result.bouquets.length} найдено)`,
      mcpTool: 'search_bouquets',
      toolInput: params,
      toolOutput: {
        count: result.bouquets.length,
        names: result.bouquets.map((b) => b.name),
      },
      status: 'SUCCESS',
      durationMs,
    });

    onStep({
      agent: 'FLORIST',
      label: `Агент-флорист подобрал ${result.bouquets.length} композиции через MCP`,
      mcpTool: 'search_bouquets',
      status: 'done',
      durationMs,
    });

    return { params, bouquets: result.bouquets };
  } catch (err) {
    const durationMs = Date.now() - started;
    await logAgentStep({
      sessionId,
      agentName: 'FLORIST',
      action: 'Ошибка поиска букетов через MCP',
      mcpTool: 'search_bouquets',
      toolInput: params,
      toolOutput: { error: String(err) },
      status: 'ERROR',
      durationMs,
    });

    onStep({
      agent: 'FLORIST',
      label: 'Агент-флорист не смог обратиться к каталогу MCP',
      mcpTool: 'search_bouquets',
      status: 'error',
      durationMs,
    });
    return { params, bouquets: [] };
  }
}
