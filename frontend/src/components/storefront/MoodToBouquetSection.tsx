'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Loader2, ShoppingBag, Sliders, ArrowRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { Bouquet, CustomBouquetConfig } from '@/lib/types';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { usePreferences } from '@/context/PreferencesContext';
import { MagneticButton } from '@/components/ui/MagneticButton';

interface MoodResponse {
  moodTitle: string;
  symbolism: string;
  bouquet: Bouquet | null;
  builderRecipe: CustomBouquetConfig;
}

const MOOD_OCCASIONS = [
  { id: 'romance' as const, label: 'Романтика' },
  { id: 'birthday' as const, label: 'День рождения' },
  { id: 'wedding' as const, label: 'Торжество' },
  { id: 'gratitude' as const, label: 'Благодарность' },
  { id: 'any' as const, label: 'Без повода' },
];

export function MoodToBouquetSection() {
  const [tendernessPassion, setTendernessPassion] = useState(35);
  const [minimalismLuxury, setMinimalismLuxury] = useState(60);
  const [occasion, setOccasion] = useState<'romance' | 'birthday' | 'wedding' | 'gratitude' | 'any'>('romance');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MoodResponse | null>(null);

  const { addItem } = useCart();
  const { showToast } = useToast();
  const { formatPrice } = usePreferences();

  const handleMatchMood = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<MoodResponse>('/api/ai/mood', {
        method: 'POST',
        body: JSON.stringify({ tendernessPassion, minimalismLuxury, occasion }),
      });
      setResult(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Не удалось подобрать букет', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenInConstructor = () => {
    if (!result?.builderRecipe) return;
    window.dispatchEvent(
      new CustomEvent('velvet:apply-builder-preset', { detail: result.builderRecipe }),
    );
    document.getElementById('builder')?.scrollIntoView({ behavior: 'smooth' });
    showToast('Рецепт настроения перенесён в конструктор Velvet');
  };

  return (
    <section id="mood-ai" className="py-20 md:py-28 lg:py-32 relative z-10">
      <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12">
        <div className="glass-card rounded-3xl p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Controls */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="inline-flex items-center gap-3 mb-3">
                <span className="h-[1px] w-6 bg-velvet-lavender/80" />
                <p className="text-[11px] uppercase tracking-[0.26em] text-velvet-lavender font-semibold">
                  Mood-to-Bouquet AI • MCP
                </p>
              </div>
              <h2 className="font-serif text-4xl sm:text-5xl font-medium tracking-[-0.015em] leading-[1.08] text-velvet-ink">
                Подбор по настроению
              </h2>
              <p className="text-[15px] text-velvet-muted mt-3 leading-relaxed max-w-lg">
                Настройте эмоциональный оттенок подарка — наш AI-флорист обратится к каталогу через MCP, подберёт композицию и раскроет символику цветов.
              </p>
            </div>

            {/* Sliders */}
            <div className="space-y-5 pt-2">
              <div>
                <div className="flex justify-between text-xs font-medium text-velvet-ink mb-2">
                  <span>Нежность</span>
                  <span className="tabular-nums text-velvet-lavender">{tendernessPassion}%</span>
                  <span>Страсть</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={tendernessPassion}
                  onChange={(e) => setTendernessPassion(Number(e.target.value))}
                  className="w-full accent-velvet-plum cursor-pointer"
                  aria-label="Нежность или Страсть"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-velvet-ink mb-2">
                  <span>Минимализм</span>
                  <span className="tabular-nums text-velvet-lavender">{minimalismLuxury}%</span>
                  <span>Роскошь</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={minimalismLuxury}
                  onChange={(e) => setMinimalismLuxury(Number(e.target.value))}
                  className="w-full accent-velvet-plum cursor-pointer"
                  aria-label="Минимализм или Роскошь"
                />
              </div>
            </div>

            {/* Occasion pills */}
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-velvet-muted font-semibold mb-2.5">
                Повод
              </p>
              <div className="flex flex-wrap gap-2">
                {MOOD_OCCASIONS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setOccasion(o.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                      occasion === o.id
                        ? 'bg-velvet-plum text-white border-transparent'
                        : 'bg-velvet-milk border-velvet-border text-velvet-ink hover:border-velvet-lavender'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <MagneticButton size="lg" onClick={handleMatchMood} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Подобрать композицию по настроению</span>
            </MagneticButton>
          </div>

          {/* Right Result Card */}
          <div className="lg:col-span-6">
            {result ? (
              <motion.div
                key={result.moodTitle + (result.bouquet?.id || '')}
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-3xl p-5 sm:p-6 velvet-rose-surface border border-velvet-border space-y-5"
              >
                <div className="flex flex-col sm:flex-row gap-5 items-center">
                  {result.bouquet && (
                    <img
                      src={result.bouquet.imageUrl}
                      alt={result.bouquet.name}
                      className="w-36 aspect-[4/5] rounded-2xl object-cover border border-velvet-border shrink-0"
                    />
                  )}
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-velvet-milk border border-velvet-border px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-semibold text-velvet-lavender">
                      <Sparkles className="w-3 h-3" />
                      {result.moodTitle}
                    </span>
                    {result.bouquet && (
                      <>
                        <h3 className="font-serif text-3xl text-velvet-ink leading-tight">
                          {result.bouquet.name}
                        </h3>
                        <p className="tabular-nums text-base font-semibold text-velvet-lavender">
                          {formatPrice(result.bouquet.price)}
                        </p>
                      </>
                    )}
                    <p className="text-xs sm:text-sm text-velvet-muted leading-relaxed">
                      {result.symbolism}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-4 border-t border-velvet-border">
                  {result.bouquet && (
                    <button
                      type="button"
                      onClick={() => {
                        addItem({
                          bouquetId: result.bouquet!.id,
                          title: result.bouquet!.name,
                          imageUrl: result.bouquet!.imageUrl,
                          size: 'M',
                          unitPrice: result.bouquet!.price,
                          quantity: 1,
                        });
                        showToast(`«${result.bouquet!.name}» добавлен в корзину`);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white px-5 py-2.5 text-xs font-medium transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Выбрать этот букет
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleOpenInConstructor}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-velvet-milk border border-velvet-border hover:border-velvet-lavender text-velvet-ink px-5 py-2.5 text-xs font-medium transition-colors"
                  >
                    <span>Открыть в 3D-конструкторе</span>
                    <ArrowRight className="w-3.5 h-3.5 text-velvet-lavender" />
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="rounded-3xl p-8 sm:p-10 velvet-rose-surface border border-velvet-border text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-velvet-milk border border-velvet-border flex items-center justify-center mx-auto">
                  <Sliders className="w-5 h-5 text-velvet-lavender" />
                </div>
                <h3 className="font-serif text-3xl text-velvet-ink">
                  Ваш идеальный букет — в одном клике
                </h3>
                <p className="text-sm text-velvet-muted max-w-sm mx-auto leading-relaxed">
                  Подвигайте ползунки настроения и нажмите «Подобрать композицию» — AI-флорист найдёт живой букет на складе и подготовит персональный рецепт для конструктора.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
