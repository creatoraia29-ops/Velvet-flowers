'use client';

import React, { useState } from 'react';
import { apiFetch } from '@/lib/api';
import { formatRub, type OrderRecord } from '@/lib/types';
import { useToast } from '@/context/ToastContext';

const STATUS_OPTIONS: OrderRecord['status'][] = [
  'NEW',
  'PAID',
  'ASSEMBLING',
  'DELIVERING',
  'COMPLETED',
  'CANCELLED',
];

const STATUS_BADGE: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-600',
  NEW: 'bg-amber-50 text-amber-700 border border-amber-200',
  PAID: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  ASSEMBLING: 'bg-velvet-mist text-velvet-plum border border-velvet-lavender/40',
  DELIVERING: 'bg-sky-50 text-sky-700 border border-sky-200',
  COMPLETED: 'bg-velvet-plum text-white',
  CANCELLED: 'bg-rose-50 text-rose-600 border border-rose-200',
};

export function OrdersTab({
  orders,
  onReload,
}: {
  orders: OrderRecord[];
  onReload: () => void;
}) {
  const [filter, setFilter] = useState<string>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const { showToast } = useToast();

  const filtered = filter === 'ALL' ? orders : orders.filter((o) => o.status === filter);

  const handleStatusChange = async (orderId: string, status: OrderRecord['status']) => {
    setUpdatingId(orderId);
    try {
      await apiFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Статус заказа обновлён на ${status}`);
      onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка обновления статуса', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        {['ALL', 'NEW', 'PAID', 'ASSEMBLING', 'DELIVERING', 'COMPLETED', 'DRAFT'].map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filter === st
                ? 'bg-velvet-plum text-white'
                : 'bg-white border border-velvet-border text-velvet-muted hover:text-velvet-plum'
            }`}
          >
            {st === 'ALL' ? `Все (${orders.length})` : st}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-velvet-milk/80 border-b border-velvet-border text-[11px] uppercase tracking-[0.15em] text-velvet-muted">
              <tr>
                <th className="py-4 px-5 font-medium">Заказ</th>
                <th className="py-4 px-5 font-medium">Клиент</th>
                <th className="py-4 px-5 font-medium">Состав</th>
                <th className="py-4 px-5 font-medium">Доставка</th>
                <th className="py-4 px-5 font-medium text-right">Сумма</th>
                <th className="py-4 px-5 font-medium">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-velvet-border/70">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-velvet-milk/50 transition-colors">
                  <td className="py-4 px-5 align-top">
                    <p className="tabular-nums font-mono font-semibold text-velvet-ink">{o.orderNumber}</p>
                    <p className="text-[10px] text-velvet-muted mt-0.5">{o.source}</p>
                  </td>
                  <td className="py-4 px-5 align-top">
                    <p className="font-medium text-velvet-ink">{o.customerName}</p>
                    <p className="tabular-nums text-[11px] text-velvet-muted">{o.customerPhone}</p>
                    <p className="text-[11px] text-velvet-muted">{o.customerEmail}</p>
                  </td>
                  <td className="py-4 px-5 align-top max-w-xs">
                    {o.items.map((item) => (
                      <p key={item.id} className="text-xs text-velvet-ink">
                        {item.title} ({item.size}) × {item.quantity}
                      </p>
                    ))}
                    {o.cardMessage && (
                      <p className="text-[11px] text-velvet-lavender italic mt-1">
                        «{o.cardMessage}»
                      </p>
                    )}
                  </td>
                  <td className="py-4 px-5 align-top text-xs text-velvet-muted">
                    <p className="tabular-nums text-velvet-ink font-medium">
                      {o.deliveryDate} • {o.deliveryTime}
                    </p>
                    <p className="text-[11px] mt-0.5">{o.deliveryAddress || o.deliveryMethod}</p>
                  </td>
                  <td className="py-4 px-5 align-top text-right tabular-nums font-semibold text-velvet-plum whitespace-nowrap">
                    {formatRub(o.totalAmount)}
                  </td>
                  <td className="py-4 px-5 align-top">
                    <select
                      value={o.status}
                      disabled={updatingId === o.id}
                      onChange={(e) => handleStatusChange(o.id, e.target.value as OrderRecord['status'])}
                      className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer focus:outline-none ${
                        STATUS_BADGE[o.status] || 'bg-velvet-mist text-velvet-plum'
                      }`}
                    >
                      {o.status === 'DRAFT' && <option value="DRAFT">DRAFT</option>}
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-white text-velvet-plum">
                          {opt}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-velvet-muted">
                    Заказов с таким статусом пока нет.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
