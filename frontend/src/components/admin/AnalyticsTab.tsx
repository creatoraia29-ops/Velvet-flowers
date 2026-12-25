'use client';

import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { TrendingUp, ShoppingBag, CreditCard, Percent } from 'lucide-react';
import { formatRub } from '@/lib/types';

export interface AnalyticsData {
  kpi: {
    totalRevenue: number;
    totalOrders: number;
    paidCount: number;
    avgCheck: number;
    conversionRate: number;
  };
  revenueSeries: Array<{ date: string; revenue: number; orders: number }>;
  statusDistribution: Array<{ status: string; count: number }>;
}

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Черновик',
  NEW: 'Новый',
  PAID: 'Оплачен',
  ASSEMBLING: 'Сборка',
  DELIVERING: 'Доставка',
  COMPLETED: 'Выполнен',
  CANCELLED: 'Отменён',
};

export function AnalyticsTab({ data }: { data: AnalyticsData | null }) {
  if (!data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-card rounded-3xl p-6 h-32 animate-pulse" />
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: 'Выручка (оплаченные)',
      value: formatRub(data.kpi.totalRevenue),
      sub: `${data.kpi.paidCount} оплаченных заказов`,
      icon: TrendingUp,
    },
    {
      label: 'Всего заказов',
      value: String(data.kpi.totalOrders),
      sub: 'Без учёта черновиков',
      icon: ShoppingBag,
    },
    {
      label: 'Средний чек',
      value: formatRub(data.kpi.avgCheck),
      sub: 'Премиальный сегмент Velvet',
      icon: CreditCard,
    },
    {
      label: 'Конверсия в оплату',
      value: `${data.kpi.conversionRate}%`,
      sub: 'Stripe Test Mode + Webhook',
      icon: Percent,
    },
  ];

  const chartStatusData = data.statusDistribution.map((s) => ({
    name: STATUS_LABELS[s.status] || s.status,
    count: s.count,
  }));

  return (
    <div className="space-y-8">
      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((c, idx) => (
          <div key={idx} className="glass-card rounded-3xl p-6 h-full flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-velvet-muted">{c.label}</span>
              <div className="w-9 h-9 rounded-2xl bg-velvet-milk border border-velvet-border flex items-center justify-center">
                <c.icon className="w-4 h-4 text-velvet-plum" />
              </div>
            </div>
            <div>
              <p className="tabular-nums font-serif text-[34px] tracking-tight leading-none text-velvet-ink">
                {c.value}
              </p>
              <p className="text-[11px] text-velvet-muted mt-2">{c.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-card rounded-3xl p-6 sm:p-7">
          <h3 className="font-serif text-2xl tracking-tight text-velvet-ink mb-1">Динамика выручки</h3>
          <p className="text-xs text-velvet-muted mb-5">Оплаченные заказы по дням (сум)</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueSeries}>
                <defs>
                  <linearGradient id="velvetRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4899F" stopOpacity={0.48} />
                    <stop offset="55%" stopColor="#9E7660" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#A8D682" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE4F2" />
                <XAxis dataKey="date" tick={{ fill: '#6E6A7C', fontSize: 11 }} />
                <YAxis tick={{ fill: '#6E6A7C', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 16,
                    border: '1px solid #EAE4F2',
                    backgroundColor: 'rgba(255,255,255,0.95)',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Выручка (сум)"
                  stroke="#D4899F"
                  strokeWidth={2.5}
                  fill="url(#velvetRev)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 glass-card rounded-3xl p-6 sm:p-7">
          <h3 className="font-serif text-2xl tracking-tight text-velvet-ink mb-1">Статусы заказов</h3>
          <p className="text-xs text-velvet-muted mb-5">Распределение по этапам обработки</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartStatusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE4F2" />
                <XAxis dataKey="name" tick={{ fill: '#6E6A7C', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#6E6A7C', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 16,
                    border: '1px solid #EAE4F2',
                    backgroundColor: 'rgba(255,255,255,0.95)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Заказов" fill="#9ED177" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
