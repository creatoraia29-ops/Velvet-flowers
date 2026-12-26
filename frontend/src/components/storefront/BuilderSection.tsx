'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShoppingBag,
  Sparkles,
  Plus,
  Minus,
  RotateCcw,
  Check,
  Flower2,
  Mail,
  Droplets,
  Wind,
  Box,
  Image as ImageIcon,
  Ruler,
} from 'lucide-react';
import { type BouquetExtraKey, type CustomBouquetConfig } from '@/lib/types';
import { resolveBouquetPreview } from '@/lib/bouquetPreview';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { usePreferences } from '@/context/PreferencesContext';
import { MagneticButton } from '@/components/ui/MagneticButton';

const BouquetBuilder3D = dynamic(
  () => import('@/components/three/BouquetBuilder3D').then((m) => m.BouquetBuilder3D),
  {
    ssr: false,
    loading: () => <div className="w-full h-full bg-velvet-milk animate-pulse" />,
  },
);

type SceneMode = 'studio' | 'table' | 'interior';

const STEM_OPTIONS: Array<{
  id: keyof CustomBouquetConfig['stems'];
  label: string;
  unit: string;
  price: number;
  photo: string;
}> = [
  { id: 'rose', label: 'Садовая роза', unit: 'шт.', price: 65000, photo: '/images/bouquets/chanson-d-amour.jpg' },
  { id: 'peony', label: 'Воздушный пион', unit: 'шт.', price: 95000, photo: '/images/bouquets/variants/peony-pink.jpg' },
  { id: 'tulip', label: 'Тюльпан', unit: 'шт.', price: 45000, photo: '/images/bouquets/lavande-royale.jpg' },
  { id: 'lavender', label: 'Французская лаванда', unit: 'ветка', price: 35000, photo: '/images/bouquets/variants/lavender-bouquet.jpg' },
];

const EXTRA_OPTIONS: Array<{
  id: BouquetExtraKey;
  label: string;
  price: number;
}> = [
  { id: 'eucalyptus', label: 'Эвкалипт Синерея', price: 65000 },
  { id: 'gypsophila', label: 'Облачко гипсофилы', price: 55000 },
  { id: 'postcard', label: 'Открытка с каллиграфией', price: 35000 },
  { id: 'aquabox', label: 'Аквабокс + уход', price: 70000 },
  { id: 'aroma', label: 'Аромат лаванды', price: 45000 },
];

const PALETTES: Array<{ id: CustomBouquetConfig['palette']; label: string; price: number; swatch: string }> = [
  { id: 'lavender', label: 'Салатово-розовый', price: 60000, swatch: 'linear-gradient(135deg,#9ABA7E,#CF90A3)' },
  { id: 'milk', label: 'Молочно-кремовый', price: 40000, swatch: '#F7F1EE' },
  { id: 'powder', label: 'Пудрово-коричневый', price: 50000, swatch: 'linear-gradient(135deg,#CF90A3,#8E6B58)' },
];

const WRAPS: Array<{ id: CustomBouquetConfig['wrap']; label: string; price: number }> = [
  { id: 'tracing', label: 'Матовая калька', price: 50000 },
  { id: 'silk', label: 'Шёлковая лента', price: 95000 },
];

const SIGNATURE_PRESET: CustomBouquetConfig = {
  stems: { rose: 3, peony: 2, tulip: 0, lavender: 4 },
  extras: ['eucalyptus'],
  palette: 'lavender',
  wrap: 'tracing',
};

const EMPTY_PRESET: CustomBouquetConfig = {
  stems: { rose: 0, peony: 0, tulip: 0, lavender: 0 },
  extras: [],
  palette: 'lavender',
  wrap: 'tracing',
};

export function BuilderSection() {
  const [config, setConfig] = useState<CustomBouquetConfig>(SIGNATURE_PRESET);
  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo');
  const [sceneMode, setSceneMode] = useState<SceneMode>('studio');

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<CustomBouquetConfig>).detail;
      if (detail?.stems) {
        setConfig(detail);
      }
    };
    window.addEventListener('velvet:apply-builder-preset', handler);
    return () => window.removeEventListener('velvet:apply-builder-preset', handler);
  }, []);

  const { addItem, openChat } = useCart();
  const { showToast } = useToast();
  const { t, lang, formatPrice } = usePreferences();

  const stemLabels: Record<keyof CustomBouquetConfig['stems'], { label: string; unit: string }> = {
    rose: { label: t('flowerRose'), unit: t('unitPiece') },
    peony: { label: t('flowerPeony'), unit: t('unitPiece') },
    tulip: { label: t('flowerTulip'), unit: t('unitPiece') },
    lavender: { label: t('flowerLavender'), unit: t('unitBranch') },
  };
  const extraLabels: Record<BouquetExtraKey, string> = {
    eucalyptus: t('extraEucalyptus'),
    gypsophila: t('extraGypsophila'),
    postcard: t('extraPostcard'),
    aquabox: t('extraAquabox'),
    aroma: t('extraAroma'),
  };
  const paletteLabels: Record<CustomBouquetConfig['palette'], string> = {
    lavender: t('palLavender'),
    milk: t('palMilk'),
    powder: t('palPowder'),
  };
  const wrapLabels: Record<CustomBouquetConfig['wrap'], string> = {
    tracing: t('wrapTracing'),
    silk: t('wrapSilk'),
  };

  const totalStems =
    config.stems.rose + config.stems.peony + config.stems.tulip + config.stems.lavender;

  const stemsPrice = STEM_OPTIONS.reduce((sum, s) => sum + config.stems[s.id] * s.price, 0);
  const extrasPrice = config.extras.reduce(
    (sum, key) => sum + (EXTRA_OPTIONS.find((e) => e.id === key)?.price ?? 0),
    0,
  );
  const paletteObj = PALETTES.find((p) => p.id === config.palette)!;
  const wrapObj = WRAPS.find((w) => w.id === config.wrap)!;
  const totalPrice = totalStems > 0 ? stemsPrice + extrasPrice + paletteObj.price + wrapObj.price : 0;

  // Dynamic photo + grading resolver covering every combination of stems, palette, wrap & extras
  const preview = useMemo(() => resolveBouquetPreview(config), [config]);

  const updateStem = (key: keyof CustomBouquetConfig['stems'], delta: number) => {
    setConfig((prev) => ({
      ...prev,
      stems: {
        ...prev.stems,
        [key]: Math.max(0, Math.min(25, prev.stems[key] + delta)),
      },
    }));
  };

  const toggleExtra = (key: BouquetExtraKey) => {
    setConfig((prev) => ({
      ...prev,
      extras: prev.extras.includes(key)
        ? prev.extras.filter((k) => k !== key)
        : [...prev.extras, key],
    }));
  };

  const buildSummaryTitle = () => {
    const stemParts = STEM_OPTIONS.filter((s) => config.stems[s.id] > 0).map(
      (s) => `${s.label} ×${config.stems[s.id]}`,
    );
    const extraParts = config.extras
      .map((id) => EXTRA_OPTIONS.find((e) => e.id === id)?.label)
      .filter(Boolean);
    const extraStr = extraParts.length > 0 ? ` + ${extraParts.join(', ')}` : '';
    return `Авторский Velvet: ${stemParts.join(', ')}${extraStr} (${wrapObj.label})`;
  };

  const handleAddCustom = () => {
    if (totalStems === 0) {
      showToast('Добавьте хотя бы один цветок в букет', 'error');
      return;
    }
    addItem({
      customConfig: config,
      title: buildSummaryTitle(),
      imageUrl: preview.imageUrl,
      size: 'M',
      unitPrice: totalPrice,
      quantity: 1,
    });
    showToast('Ваш авторский букет добавлен в корзину');
  };

  const handleDiscussWithAI = () => {
    if (totalStems === 0) {
      openChat('Хочу собрать свой авторский букет с нуля в ателье Velvet — какие цветы лучше сочетать?');
      return;
    }
    openChat(
      `Я собрал свой букет в конструкторе: ${buildSummaryTitle()}, гамма «${paletteObj.label}» (~${totalPrice.toLocaleString('ru-RU')} сум). Подскажи, гармоничное ли это сочетание и что можно улучшить?`,
    );
  };

  const hasPostcard = config.extras.includes('postcard');
  const hasAquabox = config.extras.includes('aquabox');
  const hasAroma = config.extras.includes('aroma');

  return (
    <section id="builder" className="py-20 md:py-28 lg:py-32 relative z-10">
      <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <div className="inline-flex items-center justify-center gap-3 mb-3">
            <span className="h-[1px] w-6 bg-velvet-lavender/80" />
            <p className="text-[11px] uppercase tracking-[0.26em] text-velvet-lavender font-semibold">
              {t('builderEyebrow')}
            </p>
            <span className="h-[1px] w-6 bg-velvet-lavender/80" />
          </div>
          <h2 className="font-serif text-4xl sm:text-5xl font-medium tracking-[-0.015em] leading-[1.08] text-velvet-ink">
            {t('builderTitle')}
          </h2>
          <p className="text-[15px] md:text-[16px] text-velvet-muted leading-[1.7] max-w-[54ch] mx-auto mt-4">
            {t('builderSubtitle')}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Dynamic Bouquet Photography & Optional 3D Studio Preview */}
          <div className="lg:col-span-6 rounded-3xl p-3 velvet-rose-surface border border-velvet-border shadow-velvet flex flex-col gap-3">
            {/* Mode & Scene Switcher Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="inline-flex items-center rounded-full bg-velvet-milk border border-velvet-border p-0.5 text-[11px] font-medium">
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

              <div className="inline-flex items-center rounded-full bg-velvet-milk border border-velvet-border p-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setViewMode('photo')}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full transition-colors ${
                    viewMode === 'photo'
                      ? 'bg-velvet-plum text-white'
                      : 'text-velvet-muted hover:text-velvet-ink'
                  }`}
                >
                  <ImageIcon className="w-3 h-3" />
                  Фото
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full transition-colors ${
                    viewMode === '3d'
                      ? 'bg-velvet-plum text-white'
                      : 'text-velvet-muted hover:text-velvet-ink'
                  }`}
                >
                  <Box className="w-3 h-3" />
                  3D
                </button>
              </div>
            </div>

            <div
              className={`relative flex-1 min-h-[440px] sm:min-h-[530px] rounded-2xl overflow-hidden transition-all duration-500 ${
                sceneMode === 'table'
                  ? 'bg-gradient-to-b from-[#2A221E] via-[#3A2E28] to-[#524036]'
                  : sceneMode === 'interior'
                    ? 'bg-gradient-to-b from-[#232821] via-[#2C2623] to-[#1D1816]'
                    : 'bg-velvet-milk'
              }`}
            >
              {viewMode === '3d' ? (
                <div className="w-full h-full absolute inset-0">
                  <BouquetBuilder3D config={config} />
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.img
                    key={`${preview.imageUrl}-${config.palette}-${sceneMode}`}
                    src={preview.imageUrl}
                    alt={lang === 'uz' ? preview.captionUz : preview.captionRu}
                    style={{ filter: preview.filterStyle }}
                    initial={{ opacity: 0.2, scale: 1.03 }}
                    animate={{
                      opacity: totalStems === 0 ? 0.32 : 1,
                      scale: sceneMode === 'studio' ? 1 : sceneMode === 'table' ? 0.86 : 0.74,
                      y: sceneMode === 'studio' ? 0 : sceneMode === 'table' ? -8 : -16,
                    }}
                    exit={{ opacity: 0.2 }}
                    transition={{ duration: 0.45 }}
                    className={`w-full h-full object-cover absolute inset-0 ${
                      sceneMode !== 'studio' ? 'rounded-2xl shadow-2xl' : ''
                    }`}
                  />
                </AnimatePresence>
              )}

              {/* Scale reference cue when viewing "На столе" or "В интерьере" */}
              {sceneMode !== 'studio' && (
                <div className="pointer-events-none absolute left-4 bottom-28 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#171210]/85 backdrop-blur-md px-3 py-1 text-[11px] text-[#F7F1EE] border border-white/15">
                  <Ruler className="w-3.5 h-3.5 text-[#9ABA7E]" />
                  <span>
                    {sceneMode === 'table'
                      ? 'Масштаб на столе: высота ~42 см · диаметр ~35 см'
                      : 'В интерьере гостиной: акцентная композиция ~45 см'}
                  </span>
                </div>
              )}

              {/* Subtle palette editorial tint */}
              <div
                className="pointer-events-none absolute inset-0 transition-all duration-500"
                style={{ background: preview.tintGradient }}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

              {/* Top bar: High-contrast dark-glass pills readable over any photo */}
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#171210]/82 backdrop-blur-md px-3.5 py-1.5 text-[11px] text-[#F7F1EE] border border-white/15 font-medium">
                  <Flower2 className="w-3.5 h-3.5 text-[#9ABA7E] shrink-0" />
                  <span className="truncate max-w-[230px] sm:max-w-xs">
                    {lang === 'uz' ? preview.captionUz : preview.captionRu}
                  </span>
                </span>
                <span className="tabular-nums rounded-full bg-[#171210]/82 backdrop-blur-md px-3 py-1.5 text-[11px] font-medium text-[#9ABA7E] border border-white/15 shrink-0">
                  {totalStems > 0 ? `${t('stemsInBouquet')} ${totalStems}` : t('emptyBase')}
                </span>
              </div>

              {/* Visual Postcard Preview when "Открытка с каллиграфией" is selected */}
              <AnimatePresence>
                {hasPostcard && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, rotate: 4 }}
                    animate={{ opacity: 1, y: 0, rotate: 2 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-16 right-4 w-36 rounded-xl bg-[#FCF9F7] text-[#2A201C] border border-[#E4DAD4] shadow-lg p-3 pointer-events-none"
                  >
                    <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.2em] text-[#7E5E4C]">
                      <span>Velvet</span>
                      <Mail className="w-3 h-3" />
                    </div>
                    <p className="font-serif italic text-xs mt-1.5 leading-snug text-[#2A201C]">
                      «Для особенного момента»
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Bottom Studio Spec Card */}
              <div className="absolute inset-x-4 bottom-4 space-y-2">
                {/* Active accessory visual badges (Aquabox / Aroma) */}
                {(hasAquabox || hasAroma) && (
                  <div className="flex flex-wrap gap-2">
                    {hasAquabox && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/92 backdrop-blur-md border border-velvet-border px-3 py-1 text-[11px] font-medium text-velvet-ink">
                        <Droplets className="w-3.5 h-3.5 text-velvet-lavender" />
                        {extraLabels.aquabox}
                      </span>
                    )}
                    {hasAroma && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/92 backdrop-blur-md border border-velvet-border px-3 py-1 text-[11px] font-medium text-velvet-ink">
                        <Wind className="w-3.5 h-3.5 text-velvet-lavender" />
                        {extraLabels.aroma}
                      </span>
                    )}
                  </div>
                )}

                {totalStems === 0 ? (
                  <div className="rounded-2xl bg-white/92 backdrop-blur-md border border-velvet-border p-4 text-center">
                    <p className="text-xs text-velvet-ink font-medium">{t('emptyPrompt')}</p>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white/92 backdrop-blur-md border border-velvet-border p-4 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {STEM_OPTIONS.filter((s) => config.stems[s.id] > 0).map((s) => (
                        <span
                          key={s.id}
                          className="tabular-nums rounded-full bg-velvet-milk border border-velvet-border px-2.5 py-1 text-[11px] font-medium text-velvet-ink"
                        >
                          {stemLabels[s.id].label} ×{config.stems[s.id]}
                        </span>
                      ))}
                      {config.extras.map((exId) => (
                        <span
                          key={exId}
                          className="rounded-full bg-velvet-mist px-2.5 py-1 text-[11px] font-medium text-velvet-lavender"
                        >
                          + {extraLabels[exId]}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-velvet-muted pt-1 border-t border-velvet-border/70">
                      <span>{paletteLabels[config.palette]}</span>
                      <span className="font-medium text-velvet-ink">{wrapLabels[config.wrap]}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Configurator Controls */}
          <div className="lg:col-span-6 glass-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-velvet-border">
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-velvet-muted">
                  {t('step1Title')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfig(EMPTY_PRESET)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-velvet-milk border border-velvet-border hover:border-velvet-lavender px-3 py-1 text-[11px] font-medium text-velvet-ink transition-colors"
                  >
                    <RotateCcw className="w-3 h-3 text-velvet-lavender" />
                    {t('btnFromScratch')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig(SIGNATURE_PRESET)}
                    className="rounded-full bg-velvet-mist/70 hover:bg-velvet-mist px-3 py-1 text-[11px] font-medium text-velvet-lavender transition-colors"
                  >
                    {t('btnPreset')}
                  </button>
                </div>
              </div>

              {/* Stems Steppers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STEM_OPTIONS.map((stem) => {
                  const count = config.stems[stem.id];
                  return (
                    <div
                      key={stem.id}
                      className={`rounded-2xl p-3 border transition-colors flex items-center justify-between gap-3 ${
                        count > 0
                          ? 'bg-velvet-milk border-velvet-lavender/80'
                          : 'bg-white border-velvet-border'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={stem.photo}
                          alt={stemLabels[stem.id].label}
                          className="w-10 h-10 rounded-xl object-cover shrink-0 border border-velvet-border"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-velvet-ink truncate">
                            {stemLabels[stem.id].label}
                          </p>
                          <p className="tabular-nums text-[11px] text-velvet-muted mt-0.5">
                            {formatPrice(stem.price)} / {stemLabels[stem.id].unit}
                          </p>
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-velvet-border px-1.5 py-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateStem(stem.id, -1)}
                          disabled={count === 0}
                          aria-label={`Уменьшить ${stem.label}`}
                          className="w-6 h-6 rounded-full flex items-center justify-center text-velvet-ink hover:bg-velvet-mist/60 disabled:opacity-30 transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="tabular-nums text-xs font-semibold text-velvet-ink w-5 text-center">
                          {count}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateStem(stem.id, 1)}
                          aria-label={`Добавить ${stem.label}`}
                          className="w-6 h-6 rounded-full flex items-center justify-center bg-velvet-plum text-white hover:bg-velvet-plum-dark transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 2. Add-ons / Extras */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-velvet-muted mb-3">
                  {t('step2Title')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {EXTRA_OPTIONS.map((ex) => {
                    const active = config.extras.includes(ex.id);
                    return (
                      <button
                        type="button"
                        key={ex.id}
                        onClick={() => toggleExtra(ex.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs border transition-all ${
                          active
                            ? 'bg-velvet-plum text-white border-transparent'
                            : 'bg-velvet-milk/70 text-velvet-ink border-velvet-border hover:border-velvet-lavender'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        <span>{extraLabels[ex.id]}</span>
                        <span
                          className={`tabular-nums text-[11px] ${
                            active ? 'text-white/80' : 'text-velvet-muted'
                          }`}
                        >
                          +{formatPrice(ex.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Palette & Wrapping */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-velvet-muted mb-2.5">
                    {t('step3Title')}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {PALETTES.map((p) => {
                      const active = config.palette === p.id;
                      return (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() => setConfig((c) => ({ ...c, palette: p.id }))}
                          className={`rounded-2xl p-2.5 text-center border transition-all flex flex-col items-center gap-1.5 ${
                            active
                              ? 'bg-velvet-mist/70 border-velvet-lavender text-velvet-ink'
                              : 'bg-velvet-milk/70 border-velvet-border text-velvet-muted hover:border-velvet-lavender'
                          }`}
                        >
                          <span
                            className="w-6 h-6 rounded-full border border-velvet-border"
                            style={{ background: p.swatch }}
                          />
                          <span className="text-[11px] font-medium text-velvet-ink leading-tight">
                            {paletteLabels[p.id]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-velvet-muted mb-2.5">
                    {t('step4Title')}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {WRAPS.map((w) => {
                      const active = config.wrap === w.id;
                      return (
                        <button
                          type="button"
                          key={w.id}
                          onClick={() => setConfig((c) => ({ ...c, wrap: w.id }))}
                          className={`rounded-2xl p-2.5 text-left border transition-all ${
                            active
                              ? 'bg-velvet-plum text-white border-transparent'
                              : 'bg-velvet-milk/70 text-velvet-ink border-velvet-border hover:border-velvet-lavender'
                          }`}
                        >
                          <div className="text-xs font-medium leading-snug">{wrapLabels[w.id]}</div>
                          <div
                            className={`tabular-nums text-[11px] mt-1 ${
                              active ? 'text-white/80' : 'text-velvet-muted'
                            }`}
                          >
                            +{formatPrice(w.price)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Price & Actions */}
            <div className="pt-5 border-t border-velvet-border space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <span className="text-xs uppercase tracking-[0.18em] text-velvet-muted block">
                    {t('totalLabel')}
                  </span>
                  <span className="text-[11px] text-velvet-muted">
                    {totalStems > 0
                      ? `${totalStems} • ${wrapLabels[config.wrap]}`
                      : t('addFlowersHint')}
                  </span>
                </div>
                <motion.span
                  key={totalPrice}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="tabular-nums font-serif text-3xl sm:text-4xl text-velvet-lavender whitespace-nowrap"
                >
                  {formatPrice(totalPrice)}
                </motion.span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <MagneticButton
                  size="lg"
                  onClick={handleAddCustom}
                  disabled={totalStems === 0}
                  className="w-full"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {t('addToCart')}
                </MagneticButton>
                <MagneticButton
                  size="lg"
                  variant="secondary"
                  onClick={handleDiscussWithAI}
                  className="w-full"
                >
                  <Sparkles className="w-4 h-4 text-velvet-lavender" />
                  {t('discussAi')}
                </MagneticButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
