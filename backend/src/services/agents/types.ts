export type AgentRole = 'ORCHESTRATOR' | 'FLORIST' | 'LOGISTICS';

export interface AgentStepEvent {
  agent: AgentRole;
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
  size: 'S' | 'M' | 'L';
  quantity: number;
  unitPrice: number;
  deliveryFee: number;
  totalAmount: number;
}

export interface OrchestratorResult {
  reply: string;
  recommendations: BouquetRecommendation[];
  draftOrder?: DraftOrderSummary;
  steps: AgentStepEvent[];
}
