'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, Sparkles } from 'lucide-react';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { useCart } from '@/context/CartContext';
import { usePreferences } from '@/context/PreferencesContext';

const HERO_PETALS: Array<{
  left: string;
  size: number;
  duration: string;
  delay: string;
  sway: string;
  opacity: number;
  color: string;
}> = [
  { left: '6%', size: 10, duration: '13s', delay: '-2s', sway: '22px', opacity: 0.45, color: '#F4CED7' },
  { left: '16%', size: 8, duration: '16s', delay: '-7s', sway: '-18px', opacity: 0.38, color: '#E8A8B8' },
  { left: '27%', size: 12, duration: '14s', delay: '-4s', sway: '28px', opacity: 0.35, color: '#F9E4E8' },
  { left: '38%', size: 9, duration: '17s', delay: '-11s', sway: '-24px', opacity: 0.42, color: '#F4CED7' },
  { left: '49%', size: 11, duration: '15s', delay: '-6s', sway: '20px', opacity: 0.34, color: '#D4728A' },
  { left: '61%', size: 8, duration: '13.5s', delay: '-9s', sway: '-22px', opacity: 0.4, color: '#F4CED7' },
  { left: '72%', size: 12, duration: '16.5s', delay: '-3s', sway: '26px', opacity: 0.36, color: '#E8A8B8' },
  { left: '83%', size: 9, duration: '14.5s', delay: '-10s', sway: '-20px', opacity: 0.44, color: '#F4CED7' },
  { left: '92%', size: 10, duration: '15.5s', delay: '-5s', sway: '18px', opacity: 0.38, color: '#F9E4E8' },
];

export function HeroSection() {
  const { openChat } = useCart();
  const { t, lang } = usePreferences();

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative overflow-hidden pt-10 pb-16 md:pt-14 md:pb-20 lg:pt-16 lg:pb-24">
      {/* Minimalist falling blush petals in Hero background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        {HERO_PETALS.map((p, idx) => (
          <span
            key={idx}
            className="velvet-hero-petal"
            style={
              {
                left: p.left,
                width: `${p.size}px`,
                height: `${Math.round(p.size * 0.72)}px`,
                backgroundColor: p.color,
                animationDuration: p.duration,
                animationDelay: p.delay,
                '--petal-sway': p.sway,
                '--petal-opacity': p.opacity,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left 6 cols: Clean Editorial Copy */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 relative z-10 flex flex-col items-start"
        >
          <div className="inline-flex items-center gap-3 mb-5">
            <span className="h-[1px] w-7 bg-velvet-plum" />
            <p className="text-[11px] uppercase tracking-[0.26em] text-velvet-plum font-semibold">
              {t('heroBadge')}
            </p>
          </div>

          <h1 className="font-serif text-[46px] sm:text-[56px] lg:text-[64px] leading-[1.05] tracking-[-0.02em] font-medium text-velvet-ink mb-6">
            {t('heroTitle1')}
            <span className="block italic font-normal text-velvet-plum mt-1.5 tracking-[-0.01em]">
              {lang === 'uz' ? 'pushti ipaklarda' : 'в нежном шёлке'}
            </span>
          </h1>

          <p className="text-[15px] md:text-[16px] text-velvet-muted max-w-[46ch] leading-[1.7] mb-9">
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
              className="group velvet-ai-btn"
              onClick={() =>
                openChat(
                  lang === 'uz'
                    ? 'Romantik kecha uchun 1 100 000 so‘mgacha nafis guldasta tanlab bering'
                    : 'Помоги подобрать нежный розовый букет до 1 100 000 сум',
                )
              }
            >
              <Sparkles className="w-4 h-4 text-velvet-plum transition-transform duration-300 ease-out group-hover:rotate-[22deg] group-hover:scale-110" />
              <span>{t('aiFlorist')}</span>
            </MagneticButton>
          </div>

          <div className="grid grid-cols-3 gap-6 mt-11 pt-7 border-t border-velvet-border w-full max-w-md">
            <div>
              <p className="font-serif text-[28px] sm:text-[32px] font-medium text-velvet-ink tabular-nums leading-none">
                100%
              </p>
              <p className="text-xs text-velvet-muted mt-2 leading-snug">{t('heroStat1Label')}</p>
            </div>
            <div>
              <p className="font-serif text-[28px] sm:text-[32px] font-medium text-velvet-ink tabular-nums leading-none">
                {t('heroStat2Value')}
              </p>
              <p className="text-xs text-velvet-muted mt-2 leading-snug">{t('heroStat2Label')}</p>
            </div>
            <div>
              <p className="font-serif text-[28px] sm:text-[32px] font-medium text-velvet-ink tabular-nums leading-none">
                AI
              </p>
              <p className="text-xs text-velvet-muted mt-2 leading-snug">{t('heroStat3Label')}</p>
            </div>
          </div>
        </motion.div>

        {/* Right 6 cols: Clean Framed Florist Photography */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 relative w-full"
        >
          <div className="rounded-[28px] p-2.5 bg-white/85 backdrop-blur-md border border-velvet-border shadow-velvet">
            <div className="relative aspect-[5/4.7] max-h-[520px] w-full rounded-[20px] overflow-hidden bg-velvet-milk">
              <img
                src="/images/hero-florist.jpg"
                alt="Флорист Velvet собирает авторский букет вручную"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
