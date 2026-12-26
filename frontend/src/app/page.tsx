'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Header } from '@/components/storefront/Header';
import { HeroSection } from '@/components/storefront/HeroSection';
import { CatalogSection } from '@/components/storefront/CatalogSection';
import { BoutiquesSection } from '@/components/storefront/BoutiquesSection';
import { usePreferences } from '@/context/PreferencesContext';
import { clearAdminToken } from '@/lib/api';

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
        <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12 pt-10 pb-20 lg:py-12 grid grid-cols-1 md:grid-cols-3 items-center gap-6">
          <div className="md:justify-self-start">
            <p className="font-serif text-3xl tracking-[0.04em] text-velvet-ink leading-none">Velvet</p>
            <p className="text-xs text-velvet-muted mt-2">{t('footerAddress')}</p>
          </div>

          <div className="flex flex-wrap items-center md:justify-self-center gap-6 lg:gap-7 text-xs font-medium text-velvet-muted">
            <a href="#catalog" className="hover:text-velvet-plum transition-colors">
              {t('navCollection')}
            </a>
            <a href="#boutiques" className="hover:text-velvet-plum transition-colors">
              {lang === 'uz' ? 'Butiklar' : 'Бутики'}
            </a>
            <Link href="/checkout" className="hover:text-velvet-plum transition-colors">
              {t('footerCheckout')}
            </Link>
            <a
              href="https://myakish-amber.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="velvet-btn-press inline-flex items-center gap-1 rounded-full bg-velvet-milk border border-velvet-border hover:border-velvet-plum px-3.5 py-1.5 text-velvet-plum hover:text-velvet-plum-dark transition-colors"
            >
              <span>{lang === 'uz' ? 'Desertlar' : 'Десерты'}</span>
              <span aria-hidden="true" className="text-[11px] leading-none">↗</span>
            </a>
          </div>

          <div className="flex items-center md:justify-self-end gap-5 text-xs">
            <Link
              href="/admin/login"
              onClick={() => clearAdminToken()}
              className="inline-flex items-center gap-1.5 text-velvet-plum font-medium hover:text-velvet-plum-dark transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {t('footerAdmin')}
            </Link>
            <span className="text-velvet-muted/85">© 2026 Velvet</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
