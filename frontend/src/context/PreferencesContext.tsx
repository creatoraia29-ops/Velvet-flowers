'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { TRANSLATIONS, type Lang } from '@/lib/translations';

export type ThemeMode = 'dark' | 'light';

interface PreferencesContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
  formatPrice: (amount: number) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

const THEME_KEY = 'velvet_theme_v2';
const LANG_KEY = 'velvet_lang_v1';

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  // Default to clean Light Velvet Lavender (#FAF8FC / #FFFFFF / #7E5FA6)
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [lang, setLangState] = useState<Lang>('ru');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_KEY) as ThemeMode | null;
      const savedLang = window.localStorage.getItem(LANG_KEY) as Lang | null;
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setThemeState(savedTheme);
      }
      if (savedLang === 'ru' || savedLang === 'uz') {
        setLangState(savedLang);
      }
    } catch {
      // ignore
    } finally {
      setMounted(true);
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.lang = lang;
    if (mounted) {
      try {
        window.localStorage.setItem(THEME_KEY, theme);
        window.localStorage.setItem(LANG_KEY, lang);
      } catch {
        // ignore
      }
    }
  }, [theme, lang, mounted]);

  const setTheme = useCallback((mode: ThemeMode) => setThemeState(mode), []);
  const toggleTheme = useCallback(
    () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark')),
    [],
  );
  const setLang = useCallback((l: Lang) => setLangState(l), []);

  const t = useCallback(
    (key: string) => TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.ru[key] ?? key,
    [lang],
  );

  const formatPrice = useCallback(
    (amount: number) => `${amount.toLocaleString('ru-RU')} ${TRANSLATIONS[lang].currency}`,
    [lang],
  );

  return (
    <PreferencesContext.Provider
      value={{ theme, setTheme, toggleTheme, lang, setLang, t, formatPrice }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}
