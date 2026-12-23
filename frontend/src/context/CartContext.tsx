'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { CartItem } from '@/lib/types';

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, 'key'>) => void;
  updateQty: (key: string, delta: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  totalCount: number;
  subtotal: number;
  chatOpen: boolean;
  chatPrefill: string | null;
  openChat: (prefill?: string) => void;
  closeChat: () => void;
  clearChatPrefill: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'velvet_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatPrefill, setChatPrefill] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  const addItem = useCallback((item: Omit<CartItem, 'key'>) => {
    const key = item.bouquetId
      ? `${item.bouquetId}:${item.size}`
      : `custom:${JSON.stringify(item.customConfig)}:${item.size}`;

    setItems((prev) => {
      const idx = prev.findIndex((x) => x.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: next[idx].quantity + item.quantity,
          cardMessage: item.cardMessage || next[idx].cardMessage,
          deliveryDate: item.deliveryDate || next[idx].deliveryDate,
          deliveryTime: item.deliveryTime || next[idx].deliveryTime,
        };
        return next;
      }
      return [...prev, { ...item, key }];
    });
    setIsOpen(true);
  }, []);

  const updateQty = useCallback((key: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((x) => (x.key === key ? { ...x, quantity: x.quantity + delta } : x))
        .filter((x) => x.quantity > 0),
    );
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((x) => x.key !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const openChat = useCallback((prefill?: string) => {
    if (prefill) setChatPrefill(prefill);
    setChatOpen(true);
  }, []);

  const closeChat = useCallback(() => setChatOpen(false), []);
  const clearChatPrefill = useCallback(() => setChatPrefill(null), []);

  const totalCount = items.reduce((s, i) => s + i.quantity, 0);
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
        addItem,
        updateQty,
        removeItem,
        clearCart,
        totalCount,
        subtotal,
        chatOpen,
        chatPrefill,
        openChat,
        closeChat,
        clearChatPrefill,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
