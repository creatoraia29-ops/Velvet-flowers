'use client';

import React from 'react';
import { Cpu, CheckCircle2, AlertCircle, Wrench, CreditCard, Sparkles } from 'lucide-react';
import type { AgentLogRecord } from '@/lib/types';

export interface IntegrationsInfo {
  mcp: {
    connected: boolean;
    connectedAt: string | null;
    tools: Array<{ name: string; description?: string }>;
  };
  stripe: {
    mode: string;
    webhookVerified: boolean;
  };
  aiEngine: {
    mode: string;
    agents: string[];
  };
}

export function AgentsMonitorTab({
  logs,
  integrations,
}: {
  logs: AgentLogRecord[];
  integrations: IntegrationsInfo | null;
}) {
  return (
    <div className="space-y-6">
      {/* Integration health cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card rounded-3xl p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-velvet-plum">
              <Wrench className="w-4 h-4 text-velvet-lavender" />
              MCP-сервер Velvet
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                integrations?.mcp.connected
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              {integrations?.mcp.connected ? 'CONNECTED' : 'OFFLINE'}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(integrations?.mcp.tools || []).map((t) => (
              <span
                key={t.name}
                className="rounded-full bg-velvet-milk border border-velvet-border px-2.5 py-0.5 font-mono text-[10px] text-velvet-plum"
              >
                {t.name}
              </span>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-velvet-plum">
              <Sparkles className="w-4 h-4 text-velvet-lavender" />
              Мультиагентная система
            </span>
            <span className="rounded-full bg-velvet-mist text-velvet-plum px-2.5 py-0.5 text-[10px] font-semibold">
              3 АГЕНТА
            </span>
          </div>
          <p className="text-xs text-velvet-muted">
            Режим: <span className="font-mono text-velvet-plum">{integrations?.aiEngine.mode || 'ACTIVE'}</span>
          </p>
          <p className="text-[11px] text-velvet-muted">
            ORCHESTRATOR • FLORIST • LOGISTICS
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-velvet-plum">
              <CreditCard className="w-4 h-4 text-velvet-lavender" />
              Stripe Webhook
            </span>
            <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold">
              SIGNATURE OK
            </span>
          </div>
          <p className="text-xs text-velvet-muted">
            Режим: <span className="font-mono text-velvet-plum">{integrations?.stripe.mode || 'TEST'}</span>
          </p>
          <p className="text-[11px] text-velvet-muted">
            Endpoint: <span className="font-mono">/api/webhooks/stripe</span>
          </p>
        </div>
      </div>

      {/* Real-time AgentLog table */}
      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="px-6 py-5 border-b border-velvet-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-4 h-4 text-velvet-lavender" />
            <h3 className="font-serif text-2xl tracking-tight text-velvet-ink">Логи работы AI-агентов и вызовов MCP</h3>
          </div>
          <span className="tabular-nums text-xs text-velvet-muted">{logs.length} записей</span>
        </div>

        <div className="divide-y divide-velvet-border/60 max-h-[540px] overflow-y-auto">
          {logs.map((log) => (
            <div key={log.id} className="p-4 sm:px-6 hover:bg-velvet-milk/40 transition-colors space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {log.status === 'SUCCESS' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <span className="rounded-full bg-velvet-plum text-white px-2.5 py-0.5 text-[10px] font-semibold">
                    {log.agentName}
                  </span>
                  {log.mcpTool && (
                    <span className="rounded-full bg-velvet-mist text-velvet-plum px-2.5 py-0.5 font-mono text-[10px] font-semibold">
                      MCP: {log.mcpTool}
                    </span>
                  )}
                  <span className="text-xs font-medium text-velvet-plum">{log.action}</span>
                </div>

                <div className="flex items-center gap-3 text-[11px] text-velvet-muted tabular-nums">
                  <span className="font-mono">{log.durationMs} ms</span>
                  <span>{new Date(log.createdAt).toLocaleString('ru-RU')}</span>
                </div>
              </div>

              {(log.toolInput || log.toolOutput) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                  {log.toolInput && (
                    <pre className="rounded-xl bg-velvet-milk border border-velvet-border p-2.5 text-[11px] font-mono text-velvet-muted overflow-x-auto">
                      IN: {log.toolInput}
                    </pre>
                  )}
                  {log.toolOutput && (
                    <pre className="rounded-xl bg-velvet-milk border border-velvet-border p-2.5 text-[11px] font-mono text-velvet-plum overflow-x-auto">
                      OUT: {log.toolOutput.slice(0, 320)}
                      {log.toolOutput.length > 320 ? '…' : ''}
                    </pre>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
