import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');

async function runDemo() {
  console.log('🌸 Connecting to Velvet MCP Server...');
  const transport = new StdioClientTransport({
    command: 'npx',
    args: ['tsx', path.resolve(rootDir, 'mcp-server', 'src', 'index.ts')],
    cwd: rootDir,
  });

  const client = new Client({ name: 'velvet-mcp-demo', version: '1.0.0' }, { capabilities: {} });
  await client.connect(transport);

  const tools = await client.listTools();
  console.log('\n📋 Registered MCP Tools:', tools.tools.map((t) => t.name).join(', '));

  console.log('\n1) Calling search_bouquets (occasion: romance, maxPrice: 1100000)...');
  const searchRes = await client.callTool({
    name: 'search_bouquets',
    arguments: { occasion: 'romance', maxPrice: 1100000 },
  });
  console.log(searchRes.content);

  console.log('\n2) Calling check_inventory (bouquetSlug: lavande-royale, size: L)...');
  const invRes = await client.callTool({
    name: 'check_inventory',
    arguments: { bouquetSlug: 'lavande-royale', size: 'L', deliveryMethod: 'EXPRESS' },
  });
  console.log(invRes.content);

  console.log('\n3) Calling get_order_status (orderNumber: VLV-2026-1002)...');
  const orderRes = await client.callTool({
    name: 'get_order_status',
    arguments: { orderNumber: 'VLV-2026-1002' },
  });
  console.log(orderRes.content);

  await client.close();
  console.log('\n✅ Velvet MCP Demo completed successfully.');
}

runDemo().catch((err) => {
  console.error('Demo failed:', err);
  process.exit(1);
});
