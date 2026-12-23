import path from 'node:path';
import fs from 'node:fs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { ROOT_DIR } from '../config/env.js';

export interface McpToolInfo {
  name: string;
  description?: string;
}

class VelvetMcpClient {
  private client: Client | null = null;
  private connecting: Promise<Client> | null = null;
  private connectedAt: string | null = null;

  private async connect(): Promise<Client> {
    if (this.client) return this.client;
    if (this.connecting) return this.connecting;

    this.connecting = (async () => {
      const distEntry = path.resolve(ROOT_DIR, 'mcp-server', 'dist', 'index.js');
      const srcEntry = path.resolve(ROOT_DIR, 'mcp-server', 'src', 'index.ts');
      const useCompiled = fs.existsSync(distEntry);

      const isWin = process.platform === 'win32';
      const command = useCompiled ? process.execPath : isWin ? 'npx.cmd' : 'npx';
      const args = useCompiled ? [distEntry] : ['tsx', srcEntry];

      const transport = new StdioClientTransport({
        command,
        args,
        cwd: ROOT_DIR,
        env: {
          ...process.env,
          DATABASE_URL: process.env.DATABASE_URL || '',
        } as Record<string, string>,
      });

      const client = new Client(
        { name: 'velvet-backend-orchestrator', version: '1.0.0' },
        { capabilities: {} },
      );

      await client.connect(transport);
      this.client = client;
      this.connectedAt = new Date().toISOString();
      console.log(`🔌 Connected to Velvet MCP Server (${useCompiled ? 'dist' : 'tsx'})`);
      return client;
    })().finally(() => {
      this.connecting = null;
    });

    return this.connecting;
  }

  async listTools(): Promise<{ connected: boolean; connectedAt: string | null; tools: McpToolInfo[] }> {
    try {
      const client = await this.connect();
      const res = await client.listTools();
      return {
        connected: true,
        connectedAt: this.connectedAt,
        tools: res.tools.map((t) => ({ name: t.name, description: t.description })),
      };
    } catch (err) {
      this.client = null;
      return {
        connected: false,
        connectedAt: null,
        tools: [],
      };
    }
  }

  async callTool<T = Record<string, unknown>>(name: string, args: Record<string, unknown>): Promise<T> {
    try {
      const client = await this.connect();
      const result = await client.callTool({ name, arguments: args });
      const content = result.content as Array<{ type: string; text?: string }>;
      const textItem = content?.find((c) => c.type === 'text' && c.text);
      if (!textItem?.text) {
        return {} as T;
      }
      return JSON.parse(textItem.text) as T;
    } catch (err) {
      this.client = null;
      throw err;
    }
  }
}

export const mcpClient = new VelvetMcpClient();
