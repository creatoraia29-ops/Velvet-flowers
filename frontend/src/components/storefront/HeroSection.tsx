'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, Sparkles } from 'lucide-react';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { useCart } from '@/context/CartContext';
import { usePreferences } from '@/context/PreferencesContext';

export function HeroSection() {
  const { openChat } = useCart();
  const { t, lang } = usePreferences();

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative pt-10 pb-16 md:pt-14 md:pb-20 lg:pt-14 lg:pb-24">
      <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
        {/* Left 50%: Editorial Copy */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex flex-col items-start"
        >
          <p className="text-[11px] uppercase tracking-[0.28em] text-velvet-lavender font-semibold mb-4">
            {t('heroBadge')}
          </p>

          <h1 className="font-serif text-[44px] sm:text-[54px] lg:text-[62px] leading-[1.06] tracking-tight text-velvet-ink mb-5">
            {t('heroTitle1')}
            <span className="block italic font-normal velvet-rose-text mt-1">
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
                    ? 'Romantik kecha uchun 1 100 000 so‘mgacha nafis guldasta tanlab bering'
                    : 'Помоги подобрать нежный букет на романтический вечер до 1 100 000 сум',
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
              <p className="font-serif text-2xl sm:text-3xl text-velvet-ink tabular-nums">AI + VIP</p>
              <p className="text-xs text-velvet-muted mt-1">{t('heroStat3Label')}</p>
            </div>
          </div>
        </motion.div>

        {/* Right 50%: Editorial Bouquet Photography Showcase (No 3D) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.85, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full"
        >
          <div className="relative rounded-3xl p-3 velvet-rose-surface border border-velvet-border shadow-velvet-lg">
            <div className="relative aspect-[4/4.6] max-h-[510px] w-full rounded-2xl overflow-hidden bg-velvet-milk">
              <img
                src="/images/bouquets/poudre-de-soie.jpg"
                alt="Velvet Signature Bouquet"
                className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-700"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />

              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2 text-[11px]">
                <span className="rounded-full bg-white/90 backdrop-blur-md px-3.5 py-1.5 text-velvet-ink border border-velvet-border font-medium">
                  {t('hero3dHint')}
                </span>
                <span className="hidden sm:inline rounded-full bg-white/90 backdrop-blur-md px-3.5 py-1.5 text-velvet-lavender border border-velvet-border font-medium">
                  Poudre de Soie
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
