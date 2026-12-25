'use client';

import React from 'react';
import Link from 'next/link';
import { ShoppingBag, Sparkles, ShieldCheck, Moon, Sun } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { usePreferences } from '@/context/PreferencesContext';

export function Header() {
  const { totalCount, openCart, openChat } = useCart();
  const { theme, toggleTheme, lang, setLang, t } = usePreferences();

  return (
    <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-velvet-border/80">
      <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12 h-[72px] flex items-center justify-between gap-4">
        {/* Left: Brand */}
        <div className="flex items-center shrink-0">
          <Link href="/" className="inline-flex items-center gap-3 group whitespace-nowrap">
            <span className="font-serif text-[30px] font-medium tracking-[0.06em] text-velvet-ink group-hover:text-velvet-lavender transition-colors leading-none">
              Velvet
            </span>
            <span className="hidden xl:inline-block h-3.5 w-[1px] bg-velvet-border" />
            <span className="hidden xl:inline text-[10px] uppercase tracking-[0.3em] text-velvet-muted">
              Maison de Fleurs
            </span>
          </Link>
        </div>

        {/* Center: Navigation (strictly single-line) */}
        <nav
          aria-label="Основная навигация"
          className="hidden lg:flex items-center justify-center gap-7 text-[14px] text-velvet-muted whitespace-nowrap"
        >
          <a href="/#catalog" className="hover:text-velvet-ink transition-colors">
            {t('navCollection')}
          </a>
          <a href="/#builder" className="hover:text-velvet-ink transition-colors">
            {t('navBuilder')}
          </a>
          <a href="/#atelier" className="hover:text-velvet-ink transition-colors">
            {t('navAtelier')}
          </a>
        </nav>

        {/* Right: Language + Theme + Actions */}
        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
          {/* RU / UZ Switcher */}
          <div
            role="group"
            aria-label="Выбор языка"
            className="inline-flex items-center rounded-full bg-velvet-milk border border-velvet-border p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setLang('ru')}
              className={`px-2.5 py-1 rounded-full transition-colors ${
                lang === 'ru'
                  ? 'bg-velvet-plum text-white'
                  : 'text-velvet-muted hover:text-velvet-ink'
              }`}
            >
              RU
            </button>
            <button
              type="button"
              onClick={() => setLang('uz')}
              className={`px-2.5 py-1 rounded-full transition-colors ${
                lang === 'uz'
                  ? 'bg-velvet-plum text-white'
                  : 'text-velvet-muted hover:text-velvet-ink'
              }`}
            >
              UZ
            </button>
          </div>

          {/* Dark / Light Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-velvet-milk border border-velvet-border hover:border-velvet-lavender/70 text-velvet-lavender hover:text-velvet-ink transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => openChat()}
            className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-velvet-milk border border-velvet-border hover:border-velvet-lavender/70 px-3.5 py-2 text-xs font-medium text-velvet-ink transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-velvet-lavender" />
            <span>{t('aiFlorist')}</span>
          </button>

          <Link
            href="/admin"
            title={t('adminTooltip')}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-velvet-milk border border-velvet-border hover:border-velvet-lavender/70 text-velvet-muted hover:text-velvet-lavender transition-colors"
            aria-label={t('adminTooltip')}
          >
            <ShieldCheck className="w-4 h-4" />
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="relative inline-flex items-center gap-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white px-4 py-2 text-xs font-medium transition-colors shadow-velvet"
            aria-label={t('cart')}
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">{t('cart')}</span>
            {totalCount > 0 && (
              <span className="tabular-nums min-w-[18px] h-[18px] px-1 rounded-full bg-white text-velvet-plum text-[11px] font-semibold flex items-center justify-center">
                {totalCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
