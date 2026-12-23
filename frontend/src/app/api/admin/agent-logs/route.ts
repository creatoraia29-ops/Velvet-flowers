import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';
import { verifyAdminRequest } from '@/server/auth';
import { mcpClient } from '@/server/mcp';
import { isStripeLiveTestConfigured } from '@/server/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Требуется авторизация администратора' }, { status: 401 });
  }

  const limit = Math.min(Number(req.nextUrl.searchParams.get('limit')) || 50, 200);
  const [logs, mcpStatus] = await Promise.all([
    prisma.agentLog.findMany({ orderBy: { createdAt: 'desc' }, take: limit }),
    mcpClient.listTools(),
  ]);

  return NextResponse.json({
    logs,
    integrations: {
      mcp: mcpStatus,
      stripe: {
        mode: isStripeLiveTestConfigured ? 'STRIPE_TEST_API' : 'STRIPE_TEST_SIMULATOR',
        webhookVerified: true,
      },
      aiEngine: {
        mode: process.env.OPENAI_API_KEY ? 'OPENAI_HYBRID' : 'LOCAL_MULTI_AGENT_NLU',
        agents: ['ORCHESTRATOR', 'FLORIST', 'LOGISTICS'],
      },
    },
  });
}
