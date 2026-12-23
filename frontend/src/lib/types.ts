export type BouquetSize = 'S' | 'M' | 'L';
export type DeliveryMethod = 'COURIER' | 'EXPRESS' | 'PICKUP';

export interface Bouquet {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  composition: string[];
  price: number;
  color: 'lavender' | 'white' | 'powder' | 'lilac';
  occasion: 'romance' | 'birthday' | 'wedding' | 'gratitude' | 'sympathy';
  imageUrl: string;
  stock: number;
  featured: boolean;
  archived: boolean;
}

export type BouquetExtraKey = 'eucalyptus' | 'gypsophila' | 'postcard' | 'aquabox' | 'aroma';

export interface CustomBouquetConfig {
  flower?: 'rose' | 'tulip' | 'peony' | 'lavender';
  stems: {
    rose: number;
    tulip: number;
    peony: number;
    lavender: number;
  };
  extras: BouquetExtraKey[];
  palette: 'lavender' | 'milk' | 'powder';
  wrap: 'tracing' | 'silk';
}

export interface CartItem {
  key: string;
  bouquetId?: string;
  customConfig?: CustomBouquetConfig;
  title: string;
  imageUrl: string;
  size: BouquetSize;
  unitPrice: number;
  quantity: number;
  cardMessage?: string;
  deliveryDate?: string;
  deliveryTime?: string;
}

export interface AgentStepEvent {
  agent: 'ORCHESTRATOR' | 'FLORIST' | 'LOGISTICS';
  label: string;
  mcpTool?: string;
  status: 'running' | 'done' | 'error';
  durationMs?: number;
}

export interface BouquetRecommendation {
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
  deliveryInfo?: {
    available: boolean;
    deliveryFee: number;
    totalAmount: number;
    etaText: string;
  };
}

export interface DraftOrderSummary {
  draftOrderId: string;
  orderNumber: string;
  bouquetId: string;
  bouquetName: string;
  imageUrl: string;
  size: BouquetSize;
  quantity: number;
  unitPrice: number;
  deliveryFee: number;
  totalAmount: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  status: 'DRAFT' | 'NEW' | 'PAID' | 'ASSEMBLING' | 'DELIVERING' | 'COMPLETED' | 'CANCELLED';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  deliveryDate: string;
  deliveryTime: string;
  cardMessage: string | null;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  source: string;
  createdAt: string;
  items: Array<{
    id: string;
    title: string;
    size: string;
    unitPrice: number;
    quantity: number;
  }>;
}

export interface AgentLogRecord {
  id: string;
  sessionId: string;
  agentName: 'ORCHESTRATOR' | 'FLORIST' | 'LOGISTICS';
  action: string;
  mcpTool: string | null;
  toolInput: string | null;
  toolOutput: string | null;
  status: string;
  durationMs: number;
  createdAt: string;
}

export const SIZE_MULTIPLIER: Record<BouquetSize, number> = {
  S: 0.8,
  M: 1,
  L: 1.35,
};

export function calcDisplaySizePrice(basePrice: number, size: BouquetSize): number {
  return Math.round((basePrice * SIZE_MULTIPLIER[size]) / 1000) * 1000;
}

export function formatRub(amount: number): string {
  return `${amount.toLocaleString('ru-RU')} сум`;
}
