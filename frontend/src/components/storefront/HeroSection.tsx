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
    <section className="relative pt-12 pb-16 md:pt-16 md:pb-24 lg:pt-16 lg:pb-24">
      <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        {/* Left 50%: Editorial Typography */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex flex-col items-start"
        >
          <div className="inline-flex items-center gap-3 mb-5">
            <span className="h-[1px] w-7 bg-velvet-lavender/80" />
            <p className="text-[11px] uppercase tracking-[0.26em] text-velvet-lavender font-semibold">
              {t('heroBadge')}
            </p>
          </div>

          <h1 className="font-serif text-[46px] sm:text-[56px] lg:text-[66px] leading-[1.04] tracking-[-0.02em] font-medium text-velvet-ink mb-6">
            {t('heroTitle1')}
            <span className="block italic font-normal velvet-rose-text mt-1.5 tracking-[-0.01em]">
              {t('heroTitle2')}
            </span>
          </h1>

          <p className="text-[15px] md:text-[16px] text-velvet-muted max-w-[46ch] leading-[1.72] mb-9">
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

          <div className="grid grid-cols-3 gap-6 mt-11 pt-7 border-t border-velvet-border w-full max-w-md">
            <div>
              <p className="font-serif text-[28px] sm:text-[32px] font-medium tracking-[-0.01em] text-velvet-ink tabular-nums leading-none">
                100%
              </p>
              <p className="text-xs text-velvet-muted mt-2 leading-snug">{t('heroStat1Label')}</p>
            </div>
            <div>
              <p className="font-serif text-[28px] sm:text-[32px] font-medium tracking-[-0.01em] text-velvet-ink tabular-nums leading-none">
                {t('heroStat2Value')}
              </p>
              <p className="text-xs text-velvet-muted mt-2 leading-snug">{t('heroStat2Label')}</p>
            </div>
            <div>
              <p className="font-serif text-[28px] sm:text-[32px] font-medium tracking-[-0.01em] text-velvet-ink tabular-nums leading-none">
                AI + VIP
              </p>
              <p className="text-xs text-velvet-muted mt-2 leading-snug">{t('heroStat3Label')}</p>
            </div>
          </div>
        </motion.div>

        {/* Right 50%: Editorial Florist Crafting Bouquet Photography */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.85, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full"
        >
          <div className="relative rounded-3xl p-3 velvet-rose-surface border border-velvet-border shadow-velvet-lg">
            <div className="relative aspect-[4/4.6] max-h-[520px] w-full rounded-2xl overflow-hidden bg-velvet-milk">
              <img
                src="/images/hero-florist.jpg"
                alt="Флорист Velvet собирает авторский букет вручную"
                className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-700"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171210]/65 via-transparent to-transparent" />

              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2 text-[11px]">
                <span className="rounded-full bg-[#171210]/82 backdrop-blur-md px-4 py-1.5 text-[#F7F1EE] border border-white/15 font-medium tracking-[0.04em]">
                  {t('hero3dHint')}
                </span>
                <span className="hidden sm:inline rounded-full bg-[#171210]/82 backdrop-blur-md px-3.5 py-1.5 text-[#9ABA7E] border border-white/15 font-medium tracking-[0.06em] uppercase text-[10px]">
                  Atelier Tashkent
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
