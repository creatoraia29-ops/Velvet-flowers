import type { Metadata } from 'next';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import './globals.css';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { CartProvider } from '@/context/CartContext';
import { ToastProvider } from '@/context/ToastContext';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { AIFloristWidget } from '@/components/chat/AIFloristWidget';

const cormorant = Cormorant_Garamond({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Velvet — Премиальный цветочный бутик в Ташкенте',
  description:
    'Авторская флористика Velvet в Ташкенте, интерактивный 3D-конструктор букетов и персональный AI-флорист.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" data-theme="light" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="font-sans antialiased min-h-screen selection:bg-velvet-mist selection:text-velvet-ink">
        <PreferencesProvider>
          <ToastProvider>
            <CartProvider>
              {children}
              <CartDrawer />
              <AIFloristWidget />
            </CartProvider>
          </ToastProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
