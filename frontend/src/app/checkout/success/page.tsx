'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatRub, type OrderRecord } from '@/lib/types';
import { useCart } from '@/context/CartContext';
import { Header } from '@/components/storefront/Header';

function SuccessContent() {
  const params = useSearchParams();
  const orderNumber = params.get('order');
  const sessionId = params.get('session_id');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const { clearCart } = useCart();

  useEffect(() => {
    clearCart();
  }, [clearCart]);

  useEffect(() => {
    if (!orderNumber) return;
    const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : '';
    apiFetch<{ order: OrderRecord }>(`/api/checkout/order/${orderNumber}${qs}`)
      .then((d) => setOrder(d.order))
      .catch(() => {});
  }, [orderNumber, sessionId]);

  return (
    <div className="min-h-screen pb-20">
      <Header />
      <main className="max-w-2xl mx-auto pt-32 px-4 sm:px-6">
        <div className="glass-card rounded-[32px] p-8 sm:p-12 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.26em] text-velvet-lavender mb-2">
              Оплата подтверждена
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-velvet-plum">
              Спасибо за заказ!
            </h1>
            <p className="text-sm text-velvet-muted mt-3">
              Ваш букет уже передан флористам Velvet. Статус заказа обновлён через защищённый Stripe Webhook.
            </p>
          </div>

          {order && (
            <div className="rounded-2xl bg-velvet-milk p-5 border border-velvet-border text-left space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-velvet-muted">Номер заказа</span>
                <span className="font-mono font-semibold text-velvet-plum">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-velvet-muted">Статус</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-xs font-semibold">
                  {order.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-velvet-muted">Доставка</span>
                <span className="text-velvet-plum">
                  {order.deliveryDate}, {order.deliveryTime}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-velvet-border">
                <span className="font-medium text-velvet-plum">Оплачено</span>
                <span className="font-serif text-2xl text-velvet-plum">
                  {formatRub(order.totalAmount)}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white px-6 py-3 text-sm font-medium transition-colors"
            >
              <span>Вернуться на витрину</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-full bg-white border border-velvet-border hover:bg-velvet-mist/60 text-velvet-plum px-6 py-3 text-sm font-medium transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-velvet-lavender" />
              <span>Открыть в дашборде</span>
            </Link>
          </div>

          <p className="text-[11px] text-velvet-muted inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-velvet-lavender" />
            Вы можете в любой момент спросить статус заказа {orderNumber} у AI-флориста в чате.
          </p>
        </div>
      </main>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-velvet-milk" />}>
      <SuccessContent />
    </Suspense>
  );
}
