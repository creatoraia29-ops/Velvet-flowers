'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Package,
  Flower2,
  Cpu,
  LogOut,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react';
import { apiFetch, clearAdminToken } from '@/lib/api';
import type { AgentLogRecord, Bouquet, OrderRecord } from '@/lib/types';
import { AnalyticsTab, type AnalyticsData } from '@/components/admin/AnalyticsTab';
import { OrdersTab } from '@/components/admin/OrdersTab';
import { CatalogTab } from '@/components/admin/CatalogTab';
import { AgentsMonitorTab, type IntegrationsInfo } from '@/components/admin/AgentsMonitorTab';

type TabKey = 'analytics' | 'orders' | 'catalog' | 'agents';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>('analytics');
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [bouquets, setBouquets] = useState<Bouquet[]>([]);
  const [agentLogs, setAgentLogs] = useState<AgentLogRecord[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationsInfo | null>(null);

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const me = await apiFetch<{ user: { name: string } }>('/api/auth/me');
      setUserName(me.user.name);

      const [aData, oData, bData, lData] = await Promise.all([
        apiFetch<AnalyticsData>('/api/admin/analytics'),
        apiFetch<{ orders: OrderRecord[] }>('/api/admin/orders'),
        apiFetch<{ bouquets: Bouquet[] }>('/api/admin/bouquets'),
        apiFetch<{ logs: AgentLogRecord[]; integrations: IntegrationsInfo }>('/api/admin/agent-logs'),
      ]);

      setAnalytics(aData);
      setOrders(oData.orders);
      setBouquets(bData.bouquets);
      setAgentLogs(lData.logs);
      setIntegrations(lData.integrations);
      setLoading(false);
    } catch {
      clearAdminToken();
      router.replace('/admin/login');
    } finally {
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
    // Require re-authentication whenever leaving the admin panel
    return () => {
      clearAdminToken();
    };
  }, [loadAll]);

  const handleLogout = () => {
    clearAdminToken();
    router.push('/admin/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-velvet-milk">
        <div className="text-center space-y-2">
          <p className="font-serif text-3xl text-velvet-plum animate-pulse">Velvet Admin</p>
          <p className="text-xs text-velvet-muted">Загрузка аналитики и монитора MCP...</p>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'analytics', label: 'Аналитика и KPI', icon: BarChart3 },
    { id: 'orders', label: `Заказы (${orders.length})`, icon: Package },
    { id: 'catalog', label: `Каталог (${bouquets.length})`, icon: Flower2 },
    { id: 'agents', label: `AI-агенты и MCP (${agentLogs.length})`, icon: Cpu },
  ];

  return (
    <div className="min-h-screen bg-velvet-milk pb-20">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-velvet-border">
        <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12 h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-velvet-muted hover:text-velvet-ink transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              Витрина
            </Link>
            <div className="h-5 w-[1px] bg-velvet-border" />
            <div>
              <h1 className="font-serif text-2xl tracking-tight text-velvet-ink leading-none">
                Velvet Dashboard
              </h1>
              <p className="text-[11px] text-velvet-muted mt-0.5 hidden sm:block">{userName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <button
              onClick={loadAll}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full bg-velvet-milk border border-velvet-border px-4 py-2 text-xs text-velvet-ink hover:border-velvet-lavender transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Обновить</span>
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-velvet-plum text-white px-4 py-2 text-xs font-medium hover:bg-velvet-plum-dark transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Выйти</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12 pt-10 space-y-8">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-medium transition-all ${
                tab === t.id
                  ? 'bg-velvet-plum text-white shadow-velvet'
                  : 'bg-white/80 border border-velvet-border text-velvet-muted hover:text-velvet-plum hover:bg-velvet-mist/50'
              }`}
            >
              <t.icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Active Tab Content */}
        {tab === 'analytics' && <AnalyticsTab data={analytics} />}
        {tab === 'orders' && <OrdersTab orders={orders} onReload={loadAll} />}
        {tab === 'catalog' && <CatalogTab bouquets={bouquets} onReload={loadAll} />}
        {tab === 'agents' && <AgentsMonitorTab logs={agentLogs} integrations={integrations} />}
      </main>
    </div>
  );
}
