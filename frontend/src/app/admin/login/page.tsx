'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Lock, ArrowLeft, Loader2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

export default function AdminLoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState('admin@velvet.flowers');
  const [password, setPassword] = useState('velvet-admin-2026');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: { name: string } }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      window.localStorage.setItem('velvet_admin_token', res.token);
      showToast(`Добро пожаловать, ${res.user.name}`);
      router.push('/admin');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка входа', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md glass-card rounded-[32px] p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-velvet-mist flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6 text-velvet-plum" />
          </div>
          <p className="font-serif text-3xl text-velvet-plum">Velvet Admin</p>
          <p className="text-xs text-velvet-muted">
            Вход в панель управления бутиком, заказами и AI-агентами
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-velvet-plum">Email администратора</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-velvet-border bg-velvet-milk/60 px-3.5 py-2.5 text-sm text-velvet-plum focus:outline-none focus:border-velvet-lavender"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-velvet-plum">Пароль</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-velvet-border bg-velvet-milk/60 px-3.5 py-2.5 text-sm text-velvet-plum focus:outline-none focus:border-velvet-lavender"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white py-3 text-sm font-medium shadow-velvet transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            <span>Войти в дашборд</span>
          </button>
        </form>

        <div className="rounded-2xl bg-velvet-milk p-3.5 border border-velvet-border text-[11px] text-velvet-muted text-center">
          Демо-доступ: <span className="font-mono text-velvet-plum">admin@velvet.flowers</span> /{' '}
          <span className="font-mono text-velvet-plum">velvet-admin-2026</span>
        </div>

        <div className="text-center">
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
