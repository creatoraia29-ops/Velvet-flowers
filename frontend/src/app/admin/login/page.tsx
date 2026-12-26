'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Lock, KeyRound, ArrowLeft, Loader2 } from 'lucide-react';
import { apiFetch, clearAdminToken, setAdminToken } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

export default function AdminLoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [loading, setLoading] = useState(false);

  // Always wipe any prior session when opening the login screen
  useEffect(() => {
    clearAdminToken();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: { name: string } }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password, accessKey: accessKey.trim() }),
      });
      setAdminToken(res.token);
      showToast(`Добро пожаловать, ${res.user.name}`);
      router.push('/admin');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Доступ запрещён', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md glass-card rounded-[28px] p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-velvet-milk border border-velvet-border flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6 text-velvet-plum" />
          </div>
          <p className="font-serif text-3xl text-velvet-ink">Velvet · Закрытый вход</p>
          <p className="text-xs text-velvet-muted">
            Панель управления доступна только владельцу бутика
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4" autoComplete="off">
          <label className="block">
            <span className="text-xs font-medium text-velvet-ink">Email владельца</span>
            <input
              type="email"
              required
              autoComplete="username"
              placeholder="Введите email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-velvet-border bg-white px-3.5 py-2.5 text-sm text-velvet-ink placeholder:text-velvet-muted/60 focus:outline-none focus:border-velvet-plum"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-velvet-ink">Пароль</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Введите пароль"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-velvet-border bg-white px-3.5 py-2.5 text-sm text-velvet-ink placeholder:text-velvet-muted/60 focus:outline-none focus:border-velvet-plum"
            />
          </label>

          <label className="block">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-velvet-ink">
              <KeyRound className="w-3.5 h-3.5 text-velvet-plum" />
              Секретный ключ владельца
            </span>
            <input
              type="password"
              required
              autoComplete="off"
              placeholder="Введите ключ доступа"
              value={accessKey}
              onChange={(e) => setAccessKey(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-velvet-border bg-white px-3.5 py-2.5 text-sm text-velvet-ink placeholder:text-velvet-muted/60 focus:outline-none focus:border-velvet-plum"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="velvet-btn-press w-full inline-flex items-center justify-center gap-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white py-3 text-sm font-medium shadow-velvet disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            <span>Войти в панель</span>
          </button>
        </form>

        <div className="text-center pt-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-velvet-muted hover:text-velvet-plum transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Вернуться на витрину
          </Link>
        </div>
      </div>
    </div>
  );
}
