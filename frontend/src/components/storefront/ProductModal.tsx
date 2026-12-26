'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  ShoppingBag,
  Calendar,
  Clock,
  MessageSquareHeart,
  Check,
  Leaf,
  ChevronDown,
  Ruler,
} from 'lucide-react';
import { calcDisplaySizePrice, formatRub, type Bouquet, type BouquetSize } from '@/lib/types';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { MagneticButton } from '@/components/ui/MagneticButton';

const SIZES: Array<{ id: BouquetSize; label: string; desc: string }> = [
  { id: 'S', label: 'S — Камерный', desc: 'Утончённый комплимент' },
  { id: 'M', label: 'M — Классик', desc: 'Идеальный баланс' },
  { id: 'L', label: 'L — Гранд', desc: 'Впечатляющий объём' },
];

const TIME_SLOTS = ['10:00–12:00', '12:00–14:00', '14:00–16:00', '16:00–18:00', '18:00–20:00', '20:00–22:00'];

export function ProductModal({ bouquet, onClose }: { bouquet: Bouquet | null; onClose: () => void }) {
  const [size, setSize] = useState<BouquetSize>('M');
  const [sceneMode, setSceneMode] = useState<'studio' | 'table' | 'interior'>('studio');
  const [careOpen, setCareOpen] = useState(false);
  const [cardMessage, setCardMessage] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [deliveryTime, setDeliveryTime] = useState('14:00–16:00');
  const { addItem } = useCart();
  const { showToast } = useToast();

  useEffect(() => {
    setSize('M');
    setCardMessage('');
    setDeliveryTime('14:00–16:00');
  }, [bouquet?.id]);

  useEffect(() => {
    if (!bouquet) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bouquet, onClose]);

  if (!bouquet) return null;

  const finalPrice = calcDisplaySizePrice(bouquet.price, size);

  const handleAdd = () => {
    addItem({
      bouquetId: bouquet.id,
      title: bouquet.name,
      imageUrl: bouquet.imageUrl,
      size,
      unitPrice: finalPrice,
      quantity: 1,
      cardMessage: cardMessage.trim() || undefined,
      deliveryDate,
      deliveryTime,
    });
    showToast(`«${bouquet.name}» (${size}) добавлен в корзину`);
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[70] bg-velvet-ink/30 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label={bouquet.name}
          className="relative w-full max-w-4xl bg-white rounded-3xl border border-velvet-border shadow-velvet-lg overflow-hidden grid grid-cols-1 md:grid-cols-12 max-h-[90vh]"
        >
          <button
            onClick={onClose}
            aria-label="Закрыть окно"
            className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/90 border border-velvet-border flex items-center justify-center text-velvet-plum hover:bg-velvet-mist transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Left Image with Scene/Scale Switcher */}
          <div className="md:col-span-5 bg-velvet-milk flex flex-col justify-between p-5 gap-3">
            <div className="inline-flex items-center self-center rounded-full bg-white/90 border border-velvet-border p-0.5 text-[11px] font-medium">
              {(
                [
                  { id: 'studio', label: 'Студия' },
                  { id: 'table', label: 'На столе' },
                  { id: 'interior', label: 'В интерьере' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSceneMode(s.id)}
                  className={`px-3 py-1 rounded-full transition-colors ${
                    sceneMode === s.id
                      ? 'bg-velvet-plum text-white'
                      : 'text-velvet-muted hover:text-velvet-ink'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div
              className={`relative flex-1 flex items-center justify-center rounded-2xl overflow-hidden transition-all duration-500 ${
                sceneMode === 'table'
                  ? 'bg-gradient-to-b from-[#2A221E] via-[#3A2E28] to-[#524036] p-6'
                  : sceneMode === 'interior'
                    ? 'bg-gradient-to-b from-[#232821] via-[#2C2623] to-[#1D1816] p-10'
                    : ''
              }`}
            >
              <img
                src={bouquet.imageUrl}
                alt={bouquet.name}
                onError={(e) => {
                  e.currentTarget.src = '/images/bouquets/lavande-royale.jpg';
                }}
                className="w-full aspect-[4/5] max-h-[400px] object-cover rounded-2xl shadow-lg transition-transform duration-500"
              />
              {sceneMode !== 'studio' && (
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#171210]/85 px-2.5 py-1 text-[10px] text-[#F7F1EE] border border-white/15">
                  <Ruler className="w-3 h-3 text-[#9ABA7E]" />
                  {size === 'S' ? '~32 см' : size === 'L' ? '~52 см' : '~42 см'}
                </span>
              )}
            </div>
          </div>

          {/* Right details — single clean scroll container */}
          <div className="md:col-span-7 p-6 sm:p-8 overflow-y-auto flex flex-col gap-5">
            <div>
              {/* Freshness Tracker Badge */}
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-velvet-mist px-3 py-1 text-[11px] font-medium text-velvet-lavender">
                  <span className="w-1.5 h-1.5 rounded-full bg-velvet-lavender animate-pulse" />
                  Срезаны сегодня · Стойкость 10–14 дней
                </span>
                <span className="tabular-nums text-[11px] text-velvet-muted">
                  В наличии: {bouquet.stock} шт.
                </span>
              </div>
              <h3 className="font-serif text-3xl sm:text-4xl tracking-tight leading-[1.1] text-velvet-ink">{bouquet.name}</h3>
              <p className="text-[14px] text-velvet-muted mt-2.5 leading-relaxed max-w-xl">{bouquet.description}</p>
            </div>

            {/* Expandable Care Checklist */}
            <div className="rounded-2xl bg-velvet-milk border border-velvet-border/80 overflow-hidden">
              <button
                type="button"
                onClick={() => setCareOpen((v) => !v)}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-velvet-ink hover:bg-velvet-mist/30 transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Leaf className="w-3.5 h-3.5 text-velvet-lavender" />
                  Мини-чек-лист по уходу за букетом
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-velvet-muted transition-transform ${careOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {careOpen && (
                <ul className="px-4 pb-3.5 pt-1 space-y-1.5 text-xs text-velvet-muted border-t border-velvet-border/60">
                  <li>• Подрежьте стебли под углом 45° острым секатором перед постановкой в воду.</li>
                  <li>• Меняйте прохладную воду каждые 2 дня и добавьте подкормку Chrysal из комплекта.</li>
                  <li>• Держите вдали от прямых солнечных лучей, сквозняков и спелых фруктов.</li>
                  <li>• Опрыскивайте внешние лепестки роз и гортензий утром мягкой водой.</li>
                </ul>
              )}
            </div>

            {/* Composition */}
            <div className="rounded-2xl bg-velvet-milk p-4 border border-velvet-border/70">
              <p className="text-xs font-semibold uppercase tracking-wider text-velvet-plum mb-2">
                Состав композиции
              </p>
              <ul className="space-y-1 text-xs text-velvet-muted">
                {bouquet.composition.map((line, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-velvet-lavender shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Size selector */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-velvet-plum mb-2">
                Размер букета
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {SIZES.map((s) => {
                  const p = calcDisplaySizePrice(bouquet.price, s.id);
                  const active = size === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setSize(s.id)}
                      className={`rounded-2xl p-3 text-left border transition-all ${
                        active
                          ? 'bg-velvet-plum text-white border-velvet-plum shadow-velvet'
                          : 'bg-white text-velvet-plum border-velvet-border hover:border-velvet-lavender'
                      }`}
                    >
                      <div className="text-xs font-semibold">{s.label}</div>
                      <div className={`tabular-nums text-[11px] mt-0.5 ${active ? 'text-velvet-mist' : 'text-velvet-muted'}`}>
                        {formatRub(p)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Delivery Date & Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="flex items-center gap-1.5 text-xs font-medium text-velvet-plum mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-velvet-lavender" />
                  Дата доставки
                </span>
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full rounded-xl border border-velvet-border bg-velvet-milk/50 px-3 py-2 text-xs text-velvet-plum focus:outline-none focus:border-velvet-lavender"
                />
              </label>
              <label className="block">
                <span className="flex items-center gap-1.5 text-xs font-medium text-velvet-plum mb-1.5">
                  <Clock className="w-3.5 h-3.5 text-velvet-lavender" />
                  Интервал доставки
                </span>
                <select
                  value={deliveryTime}
                  onChange={(e) => setDeliveryTime(e.target.value)}
                  className="w-full rounded-xl border border-velvet-border bg-velvet-milk/50 px-3 py-2 text-xs text-velvet-plum focus:outline-none focus:border-velvet-lavender"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Postcard text */}
            <label className="block">
              <span className="flex items-center gap-1.5 text-xs font-medium text-velvet-plum mb-1.5">
                <MessageSquareHeart className="w-3.5 h-3.5 text-velvet-lavender" />
                Текст для фирменной открытки (бесплатно)
              </span>
              <textarea
                rows={2}
                value={cardMessage}
                onChange={(e) => setCardMessage(e.target.value)}
                placeholder="Напишите тёплые слова, и наш каллиграф подпишет открытку вручную..."
                className="w-full rounded-xl border border-velvet-border bg-velvet-milk/50 px-3.5 py-2.5 text-xs text-velvet-plum placeholder:text-velvet-muted/60 focus:outline-none focus:border-velvet-lavender resize-none"
              />
            </label>

            {/* CTA */}
            <div className="flex items-center justify-between pt-3 border-t border-velvet-border">
              <div>
                <p className="text-[11px] text-velvet-muted">Итоговая стоимость</p>
                <p className="tabular-nums font-serif text-3xl text-velvet-plum">{formatRub(finalPrice)}</p>
              </div>
              <MagneticButton size="lg" onClick={handleAdd} cursorText="В корзину">
                <ShoppingBag className="w-4 h-4" />
                Добавить в корзину
              </MagneticButton>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
