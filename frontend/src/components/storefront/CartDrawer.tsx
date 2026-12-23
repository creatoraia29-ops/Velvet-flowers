'use client';

import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { usePreferences } from '@/context/PreferencesContext';

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQty, removeItem, subtotal } = useCart();
  const { t, formatPrice } = usePreferences();
  const freeThreshold = 700000;
  const remaining = Math.max(0, freeThreshold - subtotal);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-[75] bg-velvet-plum/25 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="fixed top-0 right-0 bottom-0 z-[80] w-full max-w-md bg-white/95 backdrop-blur-xl border-l border-velvet-border shadow-velvet-lg flex flex-col"
          >
            <div className="p-6 border-b border-velvet-border flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-velvet-lavender" />
                <h3 className="font-serif text-2xl tracking-tight text-velvet-ink">{t('cartTitle')}</h3>
              </div>
              <button
                onClick={closeCart}
                aria-label="Закрыть корзину"
                className="w-9 h-9 rounded-full bg-velvet-milk hover:bg-velvet-mist flex items-center justify-center text-velvet-plum transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Free delivery indicator */}
            <div className="px-6 py-3 bg-velvet-milk border-b border-velvet-border/70">
              <div className="flex items-center gap-2 text-xs text-velvet-plum">
                <Truck className="w-4 h-4 text-velvet-lavender shrink-0" />
                {remaining === 0 ? (
                  <span>{t('cartFreeUnlocked')}</span>
                ) : (
                  <span>
                    {t('cartFreeRemaining')} <strong>{formatPrice(remaining)}</strong>
                  </span>
                )}
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-velvet-mist overflow-hidden">
                <div
                  className="h-full bg-velvet-plum transition-all duration-300"
                  style={{ width: `${Math.min(100, (subtotal / freeThreshold) * 100)}%` }}
                />
              </div>
            </div>

            {/* Items list */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <div className="w-16 h-16 rounded-full bg-velvet-mist/60 flex items-center justify-center mb-4">
                    <ShoppingBag className="w-7 h-7 text-velvet-lavender" />
                  </div>
                  <p className="font-serif text-2xl text-velvet-ink">{t('cartEmptyTitle')}</p>
                  <p className="text-xs text-velvet-muted mt-1 max-w-xs">{t('cartEmptyDesc')}</p>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.key}
                    className="flex gap-3.5 p-3 rounded-2xl bg-velvet-milk/70 border border-velvet-border/80"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      onError={(e) => {
                        e.currentTarget.src = '/images/bouquets/lavande-royale.jpg';
                      }}
                      className="w-20 h-24 rounded-xl object-cover bg-white border border-velvet-border shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-serif text-lg tracking-tight text-velvet-ink leading-tight truncate">
                            {item.title}
                          </h4>
                          <button
                            onClick={() => removeItem(item.key)}
                            className="text-velvet-muted hover:text-rose-500 transition-colors"
                            aria-label="Удалить"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-[11px] text-velvet-muted mt-0.5">
                          {t('sizeLabel')} {item.size}
                        </p>
                        {item.cardMessage && (
                          <p className="text-[11px] text-velvet-lavender italic mt-0.5 truncate">
                            Открытка: «{item.cardMessage}»
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        <div className="inline-flex items-center gap-2 rounded-full bg-white border border-velvet-border px-2 py-0.5">
                          <button
                            onClick={() => updateQty(item.key, -1)}
                            className="w-5 h-5 flex items-center justify-center text-velvet-plum hover:text-velvet-plum-dark"
                            aria-label="Уменьшить количество"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-semibold text-velvet-plum w-4 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQty(item.key, 1)}
                            className="w-5 h-5 flex items-center justify-center text-velvet-plum hover:text-velvet-plum-dark"
                            aria-label="Увеличить количество"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="tabular-nums text-sm font-semibold text-velvet-lavender">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t border-velvet-border bg-velvet-milk/70 space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs uppercase tracking-[0.18em] text-velvet-muted">
                    {t('cartSubtotal')}
                  </span>
                  <span className="tabular-nums font-serif text-3xl text-velvet-lavender">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <p className="text-[11px] text-velvet-muted">{t('cartServerNote')}</p>
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white py-3.5 text-sm font-medium shadow-velvet transition-colors"
                >
                  <span>{t('cartCheckoutCta')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
