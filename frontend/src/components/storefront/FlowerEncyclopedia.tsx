'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, Wind, Heart, Layers, ArrowRight } from 'lucide-react';
import type { CustomBouquetConfig } from '@/lib/types';

interface FlowerStory {
  id: keyof CustomBouquetConfig['stems'];
  name: string;
  latin: string;
  image: string;
  character: string;
  aroma: string;
  symbolism: string;
  pairings: string[];
  preset: CustomBouquetConfig;
}

const FLOWER_STORIES: FlowerStory[] = [
  {
    id: 'rose',
    name: 'Садовая роза Охара',
    latin: 'Rosa × hybrida',
    image: '/images/bouquets/chanson-d-amour.jpg',
    character: 'Бархатная глубина и аристократичное спокойствие. Раскрывается постепенно, меняя силуэт каждый день.',
    aroma: 'Тёплый медово-фруктовый шлейф с лёгкой нотой чая и дамасской розы.',
    symbolism: 'Искреннее восхищение, преданность и зрелая, осознанная нежность.',
    pairings: ['Французская лаванда', 'Эвкалипт Синерея', 'Кремовая эустома'],
    preset: { stems: { rose: 7, peony: 0, tulip: 0, lavender: 3 }, extras: ['eucalyptus'], palette: 'powder', wrap: 'silk' },
  },
  {
    id: 'peony',
    name: 'Воздушный пион',
    latin: 'Paeonia lactiflora',
    image: '/images/bouquets/variants/peony-pink.jpg',
    character: 'Многослойная мягкость и лёгкая торжественность. Один бутон способен заполнить ароматом всю комнату.',
    aroma: 'Свежий пудрово-цитрусовый аромат утреннего сада после дождя.',
    symbolism: 'Благополучие, трепетная романтика и счастье в доме.',
    pairings: ['Садовая роза', 'Облачко гипсофилы', 'Белая фрезия'],
    preset: { stems: { rose: 2, peony: 5, tulip: 0, lavender: 2 }, extras: ['gypsophila'], palette: 'powder', wrap: 'tracing' },
  },
  {
    id: 'tulip',
    name: 'Пионовидный тюльпан',
    latin: 'Tulipa double',
    image: '/images/bouquets/variants/tulip-white.jpg',
    character: 'Скульптурная чистота и живая пластика — тюльпаны продолжают расти и тянуться к свету даже в вазе.',
    aroma: 'Деликатная зелёная свежесть весенней листвы и утренней росы.',
    symbolism: 'Обновление, лёгкость намерений и искреннее тепло без пафоса.',
    pairings: ['Французская лаванда', 'Эвкалипт бэби-блю', 'Белый ранункулюс'],
    preset: { stems: { rose: 0, peony: 0, tulip: 9, lavender: 3 }, extras: ['eucalyptus'], palette: 'milk', wrap: 'tracing' },
  },
  {
    id: 'lavender',
    name: 'Французская лаванда',
    latin: 'Lavandula angustifolia',
    image: '/images/bouquets/variants/lavender-bouquet.jpg',
    character: 'Атмосфера тишины, умиротворения и прованского утра. Сохраняет красоту и аромат даже после высыхания.',
    aroma: 'Успокаивающий травяно-цветочный аромат с прохладными древесными нотами.',
    symbolism: 'Внутренняя гармония, верность и забота о душевном покое.',
    pairings: ['Молочная роза', 'Белый тюльпан', 'Серебристый эвкалипт'],
    preset: { stems: { rose: 3, peony: 0, tulip: 0, lavender: 8 }, extras: ['aroma', 'eucalyptus'], palette: 'lavender', wrap: 'tracing' },
  },
];

export function FlowerEncyclopedia() {
  const [activeId, setActiveId] = useState<FlowerStory['id']>('rose');
  const active = FLOWER_STORIES.find((f) => f.id === activeId) || FLOWER_STORIES[0];

  const handleOpenInBuilder = (preset: CustomBouquetConfig) => {
    window.dispatchEvent(new CustomEvent('velvet:apply-builder-preset', { detail: preset }));
    document.getElementById('builder')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="encyclopedia" className="py-20 md:py-28 lg:py-32 bg-velvet-milk relative z-10">
      <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
        >
          <div>
            <div className="inline-flex items-center gap-3 mb-3">
              <span className="h-[1px] w-6 bg-velvet-lavender/80" />
              <p className="text-[11px] uppercase tracking-[0.26em] text-velvet-lavender font-semibold">
                Язык цветов Velvet
              </p>
            </div>
            <h2 className="font-serif text-4xl sm:text-5xl font-medium tracking-[-0.015em] leading-[1.08] text-velvet-ink">
              Энциклопедия смыслов
            </h2>
          </div>
          <p className="text-[15px] text-velvet-muted max-w-md leading-relaxed">
            Нажмите или наведите на цветок, чтобы раскрыть его характер, аромат, тайную символику и идеальные сочетания.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left selector list */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {FLOWER_STORIES.map((flower) => {
              const isSelected = flower.id === activeId;
              return (
                <button
                  key={flower.id}
                  type="button"
                  onClick={() => setActiveId(flower.id)}
                  onMouseEnter={() => setActiveId(flower.id)}
                  className={`w-full text-left rounded-3xl p-4 sm:p-5 border transition-all duration-300 flex items-center gap-4 ${
                    isSelected
                      ? 'glass-card border-velvet-lavender shadow-velvet translate-x-1'
                      : 'bg-velvet-white/80 border-velvet-border hover:border-velvet-lavender/60'
                  }`}
                >
                  <img
                    src={flower.image}
                    alt={flower.name}
                    className="w-16 h-16 rounded-2xl object-cover border border-velvet-border shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-2xl text-velvet-ink leading-tight">{flower.name}</p>
                    <p className="text-[11px] italic text-velvet-muted mt-0.5">{flower.latin}</p>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 transition-all ${
                      isSelected ? 'text-velvet-lavender translate-x-0.5' : 'text-velvet-muted/40'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Right detail editorial spread */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="glass-card rounded-3xl p-6 sm:p-8 h-full grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
              >
                <div className="md:col-span-5">
                  <div className="aspect-[4/5] rounded-2xl overflow-hidden border border-velvet-border bg-velvet-milk">
                    <img
                      src={active.image}
                      alt={active.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div className="md:col-span-7 flex flex-col justify-between h-full gap-5">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.24em] text-velvet-lavender font-semibold">
                      {active.latin}
                    </p>
                    <h3 className="font-serif text-3xl sm:text-4xl text-velvet-ink mt-1">
                      {active.name}
                    </h3>

                    <div className="mt-5 space-y-4 text-sm">
                      <div className="flex items-start gap-3">
                        <Sparkles className="w-4 h-4 text-velvet-lavender shrink-0 mt-1" />
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-velvet-muted font-semibold">
                            Характер
                          </p>
                          <p className="text-velvet-ink/90 leading-relaxed mt-0.5">{active.character}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Wind className="w-4 h-4 text-velvet-lavender shrink-0 mt-1" />
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-velvet-muted font-semibold">
                            Аромат
                          </p>
                          <p className="text-velvet-ink/90 leading-relaxed mt-0.5">{active.aroma}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Heart className="w-4 h-4 text-velvet-lavender shrink-0 mt-1" />
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-velvet-muted font-semibold">
                            Символизм
                          </p>
                          <p className="text-velvet-ink/90 leading-relaxed mt-0.5">{active.symbolism}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Layers className="w-4 h-4 text-velvet-lavender shrink-0 mt-1" />
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-velvet-muted font-semibold mb-1.5">
                            Идеальные сочетания
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {active.pairings.map((p) => (
                              <span
                                key={p}
                                className="rounded-full bg-velvet-milk border border-velvet-border px-3 py-1 text-[11px] text-velvet-ink"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-velvet-border">
                    <button
                      type="button"
                      onClick={() => handleOpenInBuilder(active.preset)}
                      className="inline-flex items-center gap-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white px-5 py-2.5 text-xs font-medium transition-colors shadow-velvet"
                    >
                      <span>Собрать букет с этим цветком</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
