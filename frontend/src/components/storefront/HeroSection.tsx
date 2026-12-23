'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { ArrowDownRight, Sparkles } from 'lucide-react';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { useCart } from '@/context/CartContext';
import { usePreferences } from '@/context/PreferencesContext';

const HeroFlowerScene = dynamic(
  () => import('@/components/three/HeroFlowerScene').then((m) => m.HeroFlowerScene),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full rounded-3xl bg-velvet-milk animate-pulse" />
    ),
  },
);

export function HeroSection() {
  const { openChat } = useCart();
  const { t, lang } = usePreferences();

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative bg-white pt-10 pb-16 md:pt-14 md:pb-20 lg:pt-12 lg:pb-20">
      <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
        {/* Left 50%: Editorial Copy */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex flex-col items-start"
        >
          <p className="text-[11px] uppercase tracking-[0.28em] text-velvet-lavender font-medium mb-4">
            {t('heroBadge')}
          </p>

          <h1 className="font-serif text-[44px] sm:text-[54px] lg:text-[62px] leading-[1.06] tracking-tight text-velvet-ink mb-5">
            {t('heroTitle1')}
            <span className="block italic font-normal text-velvet-lavender mt-1">
              {t('heroTitle2')}
            </span>
          </h1>

          <p className="text-[15px] md:text-[16px] text-velvet-muted max-w-lg leading-relaxed mb-8">
            {t('heroSubtitle')}
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <MagneticButton size="lg" variant="primary" onClick={scrollToCatalog}>
              <span>{t('heroCtaCatalog')}</span>
              <ArrowDownRight className="w-4 h-4" />
            </MagneticButton>

            <MagneticButton
              size="lg"
              variant="secondary"
              onClick={() =>
                openChat(
                  lang === 'uz'
                    ? 'Romantik kecha uchun 1 100 000 so‘mgacha nafis lavanda guldasta tanlab bering'
                    : 'Помоги подобрать нежный лавандовый букет на романтический вечер до 1 100 000 сум',
                )
              }
            >
              <Sparkles className="w-4 h-4 text-velvet-lavender" />
              <span>{t('heroCtaAi')}</span>
            </MagneticButton>
          </div>

          <div className="grid grid-cols-3 gap-6 mt-10 pt-7 border-t border-velvet-border w-full max-w-md">
            <div>
              <p className="font-serif text-2xl sm:text-3xl text-velvet-ink tabular-nums">100%</p>
              <p className="text-xs text-velvet-muted mt-1">{t('heroStat1Label')}</p>
            </div>
            <div>
              <p className="font-serif text-2xl sm:text-3xl text-velvet-ink tabular-nums">
                {t('heroStat2Value')}
              </p>
              <p className="text-xs text-velvet-muted mt-1">{t('heroStat2Label')}</p>
            </div>
            <div>
              <p className="font-serif text-2xl sm:text-3xl text-velvet-ink tabular-nums">3D + AI</p>
              <p className="text-xs text-velvet-muted mt-1">{t('heroStat3Label')}</p>
            </div>
          </div>
        </motion.div>

        {/* Right 50%: Unclipped 3D Botanical Canvas */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.85, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative h-[360px] sm:h-[430px] lg:h-[490px] w-full"
        >
          <div className="w-full h-full rounded-3xl bg-velvet-milk border border-velvet-border shadow-velvet overflow-hidden relative">
            <HeroFlowerScene />
            <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-center justify-between text-[11px] text-velvet-muted">
              <span className="rounded-full bg-white/85 backdrop-blur-md px-3.5 py-1 border border-velvet-border">
                {t('hero3dHint')}
              </span>
              <span className="hidden sm:inline rounded-full bg-white/85 backdrop-blur-md px-3.5 py-1 border border-velvet-border">
                Lavande &amp; Rose
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
