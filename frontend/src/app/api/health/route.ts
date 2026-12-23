import { NextResponse } from 'next/server';
import { mcpClient } from '@/server/mcp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const mcp = await mcpClient.listTools();
  return NextResponse.json({
    status: 'ok',
    service: 'velvet-vercel-fullstack',
    mcpConnected: mcp.connected,
    mcpToolsCount: mcp.tools.length,
    timestamp: new Date().toISOString(),
  });
}
