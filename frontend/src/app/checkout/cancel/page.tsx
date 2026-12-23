'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { XCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { Header } from '@/components/storefront/Header';

function CancelContent() {
  const params = useSearchParams();
  const orderNumber = params.get('order');

  return (
    <div className="min-h-screen pb-20">
      <Header />
      <main className="max-w-xl mx-auto pt-32 px-4 sm:px-6">
        <div className="glass-card rounded-[32px] p-8 sm:p-12 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
            <XCircle className="w-8 h-8 text-rose-500" />
          </div>
          <div>
            <h1 className="font-serif text-4xl text-velvet-plum">Оплата отменена</h1>
            <p className="text-sm text-velvet-muted mt-2">
              {orderNumber
                ? `Заказ ${orderNumber} не был оплачен. Средства не списаны, а ваша корзина сохранена.`
                : 'Оплата не завершена. Вы можете повторить попытку в любое время.'}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/checkout"
              className="inline-flex items-center gap-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white px-6 py-3 text-sm font-medium transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Повторить оплату</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-white border border-velvet-border text-velvet-plum px-6 py-3 text-sm font-medium hover:bg-velvet-mist/60 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>На главную</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function CheckoutCancelPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-velvet-milk" />}>
      <CancelContent />
    </Suspense>
  );
}
