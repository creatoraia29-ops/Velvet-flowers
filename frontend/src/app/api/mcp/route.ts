import { NextRequest, NextResponse } from 'next/server';
import { mcpClient } from '@/server/mcp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const info = await mcpClient.listTools();
  return NextResponse.json({
    protocol: 'model-context-protocol',
    server: 'velvet-floral-mcp',
    transport: 'http-jsonrpc',
    ...info,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      jsonrpc?: string;
      id?: string | number | null;
      method?: string;
      params?: { name?: string; arguments?: Record<string, unknown> };
    };

    const id = body.id ?? 1;
    if (body.method === 'tools/list') {
      const info = await mcpClient.listTools();
      return NextResponse.json({ jsonrpc: '2.0', id, result: { tools: info.tools } });
    }

    if (body.method === 'tools/call' && body.params?.name) {
      const result = await mcpClient.callTool(body.params.name, body.params.arguments || {});
      return NextResponse.json({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] },
      });
    }

    return NextResponse.json(
      { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found (use tools/list or tools/call)' } },
      { status: 400 },
    );
  } catch (err) {
    return NextResponse.json(
      { jsonrpc: '2.0', id: null, error: { code: -32000, message: err instanceof Error ? err.message : 'MCP error' } },
      { status: 500 },
    );
  }
}
