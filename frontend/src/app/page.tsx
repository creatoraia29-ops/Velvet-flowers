'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Header } from '@/components/storefront/Header';
import { HeroSection } from '@/components/storefront/HeroSection';
import { CatalogSection } from '@/components/storefront/CatalogSection';
import { BoutiquesSection } from '@/components/storefront/BoutiquesSection';
import { usePreferences } from '@/context/PreferencesContext';

export default function HomePage() {
  const { t, lang } = usePreferences();

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <Header />

      <main>
        <HeroSection />
        <CatalogSection />
        <BoutiquesSection />
      </main>

      <footer className="relative z-10 border-t border-velvet-border bg-white/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-serif text-3xl tracking-[0.04em] text-velvet-ink">Velvet</p>
            <p className="text-xs text-velvet-muted mt-1.5">{t('footerAddress')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-7 text-xs text-velvet-muted">
            <a href="#catalog" className="hover:text-velvet-ink transition-colors">
              {t('navCollection')}
            </a>
            <a href="#boutiques" className="hover:text-velvet-ink transition-colors">
              {lang === 'uz' ? 'Butiklar' : 'Бутики'}
            </a>
            <Link href="/checkout" className="hover:text-velvet-ink transition-colors">
              {t('footerCheckout')}
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-velvet-plum font-medium hover:text-velvet-plum-dark transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {t('footerAdmin')}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
