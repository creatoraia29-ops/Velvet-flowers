import { prisma } from '../../lib/prisma.js';
import type { AgentRole } from './types.js';

export async function logAgentStep(params: {
  sessionId: string;
  agentName: AgentRole;
  action: string;
  mcpTool?: string;
  toolInput?: unknown;
  toolOutput?: unknown;
  status?: 'SUCCESS' | 'ERROR';
  durationMs: number;
}): Promise<void> {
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
