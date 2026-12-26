'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag, Sparkles, ShieldCheck, Moon, Sun, Menu, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { usePreferences } from '@/context/PreferencesContext';
import { clearAdminToken } from '@/lib/api';

export function Header() {
  const { totalCount, openCart, openChat } = useCart();
  const { theme, toggleTheme, lang, setLang, t } = usePreferences();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/#catalog', label: t('navCollection') },
    { href: '/#boutiques', label: lang === 'uz' ? 'Butiklar' : 'Бутики' },
    { href: '/checkout', label: t('footerCheckout') },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-velvet-border">
      <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12 h-[74px] grid grid-cols-2 lg:grid-cols-3 items-center gap-4">
        {/* Left: Brand */}
        <div className="flex items-center gap-2.5 justify-self-start shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Открыть меню навигации"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-velvet-milk border border-velvet-border text-velvet-ink"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <Link href="/" className="inline-flex items-center gap-3 group whitespace-nowrap">
            <span className="font-serif text-[30px] font-medium tracking-[0.06em] text-velvet-ink group-hover:text-velvet-plum transition-colors leading-none">
              Velvet
            </span>
            <span className="hidden xl:inline-block h-3.5 w-[1px] bg-velvet-border" />
            <span className="hidden xl:inline text-[10px] uppercase tracking-[0.3em] text-velvet-muted">
              Maison de Fleurs
            </span>
          </Link>
        </div>

        {/* Center: Optically Centered Navigation */}
        <nav
          aria-label="Основная навигация"
          className="hidden lg:flex items-center justify-self-center gap-9 text-[14px] font-medium text-velvet-muted whitespace-nowrap"
        >
          {navLinks.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-velvet-plum transition-colors">
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right: Language + Theme + Actions */}
        <div className="flex items-center justify-self-end gap-2 whitespace-nowrap">
          <div
            role="group"
            aria-label="Выбор языка"
            className="inline-flex items-center rounded-full bg-velvet-milk border border-velvet-border p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setLang('ru')}
              className={`px-2 py-1 rounded-full transition-colors ${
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
              className={`px-2 py-1 rounded-full transition-colors ${
                lang === 'uz'
                  ? 'bg-velvet-plum text-white'
                  : 'text-velvet-muted hover:text-velvet-ink'
              }`}
            >
              UZ
            </button>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-velvet-milk border border-velvet-border hover:border-velvet-plum text-velvet-muted hover:text-velvet-plum transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => openChat()}
            className="group relative velvet-ai-btn hidden md:inline-flex items-center gap-1.5 rounded-full bg-velvet-milk border border-velvet-border hover:border-velvet-plum px-3.5 py-2 text-xs font-medium text-velvet-ink"
          >
            <span aria-hidden="true" className="velvet-ai-sheen" />
            <Sparkles className="relative z-10 w-3.5 h-3.5 text-velvet-plum transition-transform duration-300 ease-out group-hover:rotate-[22deg] group-hover:scale-110" />
            <span className="relative z-10">{t('aiFlorist')}</span>
          </button>

          <Link
            href="/admin/login"
            onClick={() => clearAdminToken()}
            title={t('adminTooltip')}
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-velvet-milk border border-velvet-border hover:border-velvet-plum text-velvet-muted hover:text-velvet-plum transition-colors"
            aria-label={t('adminTooltip')}
          >
            <ShieldCheck className="w-4 h-4" />
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="velvet-btn-press relative inline-flex items-center gap-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white px-3.5 sm:px-4 py-2 text-xs font-medium"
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

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden border-t border-velvet-border bg-white/95 backdrop-blur-xl"
          >
            <div className="px-6 py-4 flex flex-col gap-2">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 px-3 rounded-2xl text-sm font-medium text-velvet-ink hover:bg-velvet-milk transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <div className="pt-2 mt-1 border-t border-velvet-border flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openChat();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-velvet-milk border border-velvet-border py-2.5 text-xs font-medium text-velvet-ink"
                >
                  <Sparkles className="w-3.5 h-3.5 text-velvet-plum" />
                  {t('aiFlorist')}
                </button>
                <Link
                  href="/admin/login"
                  onClick={() => {
                    clearAdminToken();
                    setMobileOpen(false);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-velvet-milk border border-velvet-border py-2.5 text-xs font-medium text-velvet-ink"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-velvet-plum" />
                  {t('footerAdmin')}
                </Link>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
