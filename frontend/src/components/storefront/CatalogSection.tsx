'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { SlidersHorizontal, ShoppingBag, Eye, Sparkles } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatRub, type Bouquet } from '@/lib/types';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { usePreferences } from '@/context/PreferencesContext';
import { ProductModal } from './ProductModal';

const OCCASIONS = [
  { id: 'all', label: 'Все поводы' },
  { id: 'romance', label: 'Романтика' },
  { id: 'birthday', label: 'День рождения' },
  { id: 'wedding', label: 'Свадьба' },
  { id: 'gratitude', label: 'Благодарность' },
];

const COLORS = [
  { id: 'all', label: 'Все оттенки', swatch: 'linear-gradient(135deg,#FFFDF9,#F4CED7,#D4728A)' },
  { id: 'lavender', label: 'Лавандовый', swatch: '#C49BB2' },
  { id: 'white', label: 'Молочный', swatch: '#FFFDF9' },
  { id: 'powder', label: 'Пудровый', swatch: '#F4CED7' },
  { id: 'lilac', label: 'Розовый', swatch: '#D4728A' },
];

export function CatalogSection() {
  const [bouquets, setBouquets] = useState<Bouquet[]>([]);
  const [loading, setLoading] = useState(true);
  const [occasion, setOccasion] = useState('all');
  const [color, setColor] = useState('all');
  const [maxPrice, setMaxPrice] = useState<number>(2000000);
  const [sort, setSort] = useState('featured');
  const [selected, setSelected] = useState<Bouquet | null>(null);

  const { addItem, openChat } = useCart();
  const { showToast } = useToast();
  const { t, formatPrice } = usePreferences();

  const occasions = [
    { id: 'all', label: t('occAll') },
    { id: 'romance', label: t('occRomance') },
    { id: 'birthday', label: t('occBirthday') },
    { id: 'wedding', label: t('occWedding') },
    { id: 'gratitude', label: t('occGratitude') },
  ];

  const loadBouquets = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (occasion !== 'all') qs.set('occasion', occasion);
      if (color !== 'all') qs.set('color', color);
      if (maxPrice < 2000000) qs.set('maxPrice', String(maxPrice));
      if (sort !== 'featured') qs.set('sort', sort);

      const data = await apiFetch<{ bouquets: Bouquet[] }>(`/api/bouquets?${qs.toString()}`);
      setBouquets(data.bouquets);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Не удалось загрузить каталог', 'error');
    } finally {
      setLoading(false);
    }
  }, [occasion, color, maxPrice, sort, showToast]);

  useEffect(() => {
    loadBouquets();
  }, [loadBouquets]);

  const handleQuickAdd = (e: React.MouseEvent, b: Bouquet) => {
    e.stopPropagation();
    addItem({
      bouquetId: b.id,
      title: b.name,
      imageUrl: b.imageUrl,
      size: 'M',
      unitPrice: b.price,
      quantity: 1,
    });
    showToast(`Букет «${b.name}» добавлен в корзину`);
  };

  return (
    <section id="catalog" className="py-16 md:py-24 border-t border-velvet-border/70 relative z-10">
      <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10"
        >
          <div>
            <div className="inline-flex items-center gap-3 mb-3">
              <span className="h-[1px] w-6 bg-velvet-lavender/80" />
              <p className="text-[11px] uppercase tracking-[0.26em] text-velvet-lavender font-semibold">
                {t('catalogEyebrow')}
              </p>
            </div>
            <h2 className="font-serif text-4xl sm:text-5xl font-medium tracking-[-0.015em] leading-[1.08] text-velvet-ink">
              {t('catalogTitle')}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <SlidersHorizontal className="w-4 h-4 text-velvet-lavender shrink-0" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-full bg-white border border-velvet-border px-4 py-2 text-xs text-velvet-ink focus:outline-none focus:border-velvet-lavender"
              aria-label="Сортировка букетов"
            >
              <option value="featured">{t('sortFeatured')}</option>
              <option value="price_asc">{t('sortAsc')}</option>
              <option value="price_desc">{t('sortDesc')}</option>
              <option value="newest">{t('sortNewest')}</option>
            </select>
          </div>
        </motion.div>

        {/* Single-line quiet glass filter bar on desktop */}
        <div className="bg-white/85 backdrop-blur-md rounded-[24px] border border-velvet-border shadow-glass px-5 py-4 mb-10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {occasions.map((o) => (
              <button
                key={o.id}
                onClick={() => setOccasion(o.id)}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  occasion === o.id
                    ? 'bg-velvet-plum text-white'
                    : 'bg-velvet-milk text-velvet-muted hover:text-velvet-ink hover:bg-velvet-mist/50'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              {COLORS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setColor(c.id)}
                  title={c.label}
                  className={`w-6 h-6 rounded-full border transition-transform ${
                    color === c.id
                      ? 'border-velvet-plum ring-2 ring-velvet-mist scale-110'
                      : 'border-velvet-border hover:scale-105'
                  }`}
                  style={{ background: c.swatch }}
                  aria-label={c.label}
                />
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-velvet-muted whitespace-nowrap">
              <span className="tabular-nums min-w-[125px]">
                {t('maxPricePrefix')} {formatPrice(maxPrice)}
              </span>
              <input
                type="range"
                min={550000}
                max={2000000}
                step={50000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-28 accent-velvet-plum cursor-pointer"
                aria-label="Максимальная цена"
              />
            </div>
          </div>
        </div>

        {/* Symmetrical 4-column desktop (2x4 for 8 bouquets), 2-column tablet, 1-column mobile grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="glass-card rounded-[24px] p-3.5 animate-pulse">
                <div className="aspect-[4/5] rounded-[18px] bg-velvet-milk mb-4" />
                <div className="h-5 w-2/3 bg-velvet-milk rounded mb-2" />
                <div className="h-4 w-full bg-velvet-milk rounded mb-4" />
                <div className="h-9 w-full bg-velvet-milk rounded-full" />
              </div>
            ))}
          </div>
        ) : bouquets.length === 0 ? (
          <div className="glass-card rounded-3xl p-12 text-center max-w-2xl mx-auto">
            <p className="font-serif text-3xl text-velvet-ink mb-2">
              По выбранным фильтрам композиций не найдено
            </p>
            <p className="text-[15px] text-velvet-muted mb-7">
              Попробуйте расширить диапазон цены или попросите AI-флориста подобрать альтернативу.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => {
                  setOccasion('all');
                  setColor('all');
                  setMaxPrice(2000000);
                }}
                className="px-5 py-2.5 rounded-full bg-velvet-milk border border-velvet-border text-velvet-ink text-xs font-medium hover:border-velvet-lavender transition-colors"
              >
                Сбросить фильтры
              </button>
              <button
                onClick={() => openChat('Помоги подобрать букет по моим параметрам')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-velvet-plum text-white text-xs font-medium hover:bg-velvet-plum-dark transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Спросить AI-флориста
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bouquets.map((b, idx) => (
              <motion.article
                key={b.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: Math.min(idx * 0.04, 0.24) }}
                onClick={() => setSelected(b)}
                data-cursor="Смотреть"
                className="group glass-card rounded-[24px] p-3.5 cursor-pointer hover:shadow-velvet-lg hover:-translate-y-0.5 transition-all duration-300 h-full flex flex-col"
              >
                <div className="relative aspect-[4/5] rounded-[18px] overflow-hidden bg-velvet-milk mb-4">
                  <img
                    src={b.imageUrl}
                    alt={b.name}
                    onError={(e) => {
                      e.currentTarget.src = '/images/bouquets/lavande-royale.jpg';
                    }}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  {b.featured && (
                    <span className="absolute top-3 left-3 rounded-full bg-white/90 backdrop-blur-md px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] font-semibold text-velvet-plum border border-velvet-border">
                      Signature
                    </span>
                  )}
                  <span className="tabular-nums absolute top-3 right-3 rounded-full bg-white/90 backdrop-blur-md px-2.5 py-1 text-[11px] text-velvet-muted border border-velvet-border">
                    {b.stock} {t('inStockShort')}
                  </span>

                  <div className="absolute inset-x-3 bottom-3 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelected(b);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-white/95 backdrop-blur-md py-2 text-xs font-medium text-velvet-ink border border-velvet-border hover:bg-white transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-velvet-lavender" />
                      {t('detailsBtn')}
                    </button>
                  </div>
                </div>

                <div className="px-1 flex-1 flex flex-col">
                  <h3 className="font-serif text-[22px] tracking-tight leading-[1.18] text-velvet-ink">
                    {b.name}
                  </h3>
                  <p className="text-[13px] text-velvet-muted mt-1.5 leading-relaxed line-clamp-2">
                    {b.subtitle}
                  </p>

                  {/* Strictly aligned bottom bar */}
                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between gap-2 pt-3.5 border-t border-velvet-border/80">
                      <span className="tabular-nums text-[15px] font-semibold text-velvet-plum whitespace-nowrap">
                        {formatPrice(b.price)}
                      </span>
                      <button
                        onClick={(e) => handleQuickAdd(e, b)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        {t('addToCart')}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>

      <ProductModal bouquet={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
