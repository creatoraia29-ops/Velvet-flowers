'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Sparkles, Truck, ShieldCheck, Flower2 } from 'lucide-react';
import { Preloader } from '@/components/ui/Preloader';
import { AmbientParticles } from '@/components/three/AmbientParticles';
import { Header } from '@/components/storefront/Header';
import { HeroSection } from '@/components/storefront/HeroSection';
import { CatalogSection } from '@/components/storefront/CatalogSection';
import { MoodToBouquetSection } from '@/components/storefront/MoodToBouquetSection';
import { BuilderSection } from '@/components/storefront/BuilderSection';
import { FlowerEncyclopedia } from '@/components/storefront/FlowerEncyclopedia';
import { usePreferences } from '@/context/PreferencesContext';

export default function HomePage() {
  const { t } = usePreferences();

  return (
    <div className="relative min-h-screen bg-white overflow-x-hidden">
      <Preloader />
      <AmbientParticles />
      <Header />

      <main>
        <HeroSection />
        <CatalogSection />
        <MoodToBouquetSection />
        <BuilderSection />
        <FlowerEncyclopedia />

        {/* Atelier Philosophy */}
        <section id="atelier" className="py-20 md:py-28 lg:py-32 relative z-10">
          <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.6 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
            >
              <div className="lg:col-span-4">
                <div className="inline-flex items-center gap-3 mb-3">
                  <span className="h-[1px] w-6 bg-velvet-lavender/80" />
                  <p className="text-[11px] uppercase tracking-[0.26em] text-velvet-lavender font-semibold">
                    {t('atelierEyebrow')}
                  </p>
                </div>
                <h2 className="font-serif text-4xl sm:text-5xl font-medium tracking-[-0.015em] leading-[1.08] text-velvet-ink">
                  {t('atelierTitle')}
                </h2>
                <p className="text-[15px] text-velvet-muted mt-5 leading-[1.72] max-w-[40ch]">
                  {t('atelierDesc')}
                </p>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    icon: Flower2,
                    title: t('pillar1Title'),
                    desc: t('pillar1Desc'),
                  },
                  {
                    icon: Sparkles,
                    title: t('pillar2Title'),
                    desc: t('pillar2Desc'),
                  },
                  {
                    icon: Truck,
                    title: t('pillar3Title'),
                    desc: t('pillar3Desc'),
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="glass-card rounded-3xl p-6 h-full flex flex-col gap-3.5"
                  >
                    <div className="w-10 h-10 rounded-full bg-velvet-mist/75 flex items-center justify-center">
                      <item.icon className="w-4 h-4 text-velvet-lavender" />
                    </div>
                    <h3 className="font-serif text-2xl tracking-tight leading-[1.15] text-velvet-ink">
                      {item.title}
                    </h3>
                    <p className="text-[14px] text-velvet-muted leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-velvet-border bg-white">
        <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-serif text-3xl tracking-tight text-velvet-ink">Velvet</p>
            <p className="text-xs text-velvet-muted mt-1.5">{t('footerAddress')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-7 text-xs text-velvet-muted">
            <a href="#catalog" className="hover:text-velvet-ink transition-colors">
              {t('navCollection')}
            </a>
            <a href="#mood-ai" className="hover:text-velvet-ink transition-colors">
              Mood AI
            </a>
            <a href="#builder" className="hover:text-velvet-ink transition-colors">
              {t('navBuilder')}
            </a>
            <Link href="/checkout" className="hover:text-velvet-ink transition-colors">
              {t('footerCheckout')}
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-velvet-lavender font-medium hover:text-velvet-ink transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-velvet-lavender" />
              {t('footerAdmin')}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
