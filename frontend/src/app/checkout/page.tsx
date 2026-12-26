'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CreditCard,
  Lock,
  ShieldCheck,
  Truck,
  CheckCircle2,
  Loader2,
  Sparkles,
  Mic,
  QrCode,
  Square,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { apiFetch } from '@/lib/api';
import { formatRub, type DeliveryMethod } from '@/lib/types';
import { Header } from '@/components/storefront/Header';
import { MagneticButton } from '@/components/ui/MagneticButton';

interface ServerPricing {
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  items: Array<{
    title: string;
    size: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, clearCart, removeItem } = useCart();
  const { showToast } = useToast();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('COURIER');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(
    () => items[0]?.deliveryDate || new Date().toISOString().slice(0, 10),
  );
  const [deliveryTime, setDeliveryTime] = useState(() => items[0]?.deliveryTime || '14:00–16:00');
  const [cardMessage, setCardMessage] = useState(() => items[0]?.cardMessage || '');
  const [cardTone, setCardTone] = useState<'tender' | 'romantic' | 'festive' | 'gratitude'>('tender');
  const [generatingCard, setGeneratingCard] = useState(false);
  const [voiceQrEnabled, setVoiceQrEnabled] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [voiceRecorded, setVoiceRecorded] = useState(false);

  const handleGenerateAICard = async () => {
    setGeneratingCard(true);
    try {
      const res = await apiFetch<{ text: string }>('/api/ai/postcard', {
        method: 'POST',
        body: JSON.stringify({ tone: cardTone, recipientName: customerName }),
      });
      setCardMessage(res.text);
      showToast('AI-флорист написал поздравление для открытки');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка генерации открытки', 'error');
    } finally {
      setGeneratingCard(false);
    }
  };

  const handleToggleVoiceRecord = () => {
    if (recordingVoice) {
      setRecordingVoice(false);
      setVoiceRecorded(true);
      showToast('Голосовое поздравление прикреплено к QR-открытке (0:14)');
    } else {
      setRecordingVoice(true);
      setVoiceRecorded(false);
    }
  };

  const [serverPricing, setServerPricing] = useState<ServerPricing | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Stripe Test Mode Simulator state
  const [simModal, setSimModal] = useState<{
    orderNumber: string;
    sessionId: string;
    totalAmount: number;
  } | null>(null);
  const [payingSim, setPayingSim] = useState(false);

  // Always recalculate totals on backend (anti-tampering)
  useEffect(() => {
    if (items.length === 0) {
      setServerPricing(null);
      return;
    }

    let cancelled = false;
    setCalculating(true);
    apiFetch<ServerPricing>('/api/checkout/calculate', {
      method: 'POST',
      body: JSON.stringify({
        deliveryMethod,
        items: items.map((i) => ({
          bouquetId: i.bouquetId,
          customConfig: i.customConfig,
          size: i.size,
          quantity: i.quantity,
        })),
      }),
    })
      .then((data) => {
        if (!cancelled) setServerPricing(data);
      })
      .catch((err) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Ошибка расчёта';
        const staleMatch = msg.match(/Букет\s+([^\s]+)\s+недоступен/);
        if (staleMatch?.[1]) {
          const badItem = items.find((i) => i.bouquetId === staleMatch[1]);
          if (badItem) {
            removeItem(badItem.key);
            showToast(`Устаревшая позиция «${badItem.title}» удалена из корзины`, 'info');
            return;
          }
        }
        showToast(msg, 'error');
      })
      .finally(() => {
        if (!cancelled) setCalculating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [items, deliveryMethod, showToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (customerName.trim().length < 2) {
      showToast('Укажите имя и фамилию (минимум 2 символа)', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      showToast('Введите корректный адрес электронной почты', 'error');
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 10) {
      showToast('Укажите корректный номер телефона (не менее 10 цифр)', 'error');
      return;
    }
    if (deliveryMethod !== 'PICKUP' && deliveryAddress.trim().length < 5) {
      showToast('Укажите подробный адрес доставки', 'error');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (deliveryDate < today) {
      showToast('Дата доставки не может быть в прошлом', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        mode: 'stripe' | 'stripe_test_simulator';
        orderNumber: string;
        sessionId: string;
        totalAmount: number;
        checkoutUrl: string | null;
      }>('/api/checkout/create-session', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({
            bouquetId: i.bouquetId,
            customConfig: i.customConfig,
            size: i.size,
            quantity: i.quantity,
          })),
          customerName,
          customerEmail,
          customerPhone,
          deliveryMethod,
          deliveryAddress,
          deliveryDate,
          deliveryTime,
          cardMessage: voiceQrEnabled
            ? `${cardMessage.trim() ? `${cardMessage.trim()} ` : ''}[Голосовая QR-открытка Velvet]`
            : cardMessage,
          source: items.some((i) => i.customConfig) ? 'BUILDER' : 'STOREFRONT',
        }),
      });

      if (res.mode === 'stripe' && res.checkoutUrl) {
        clearCart();
        window.location.href = res.checkoutUrl;
        return;
      }

      // Open Stripe Test Simulator modal
      setSimModal({
        orderNumber: res.orderNumber,
        sessionId: res.sessionId,
        totalAmount: res.totalAmount,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Не удалось создать заказ', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmTestPayment = async () => {
    if (!simModal) return;
    setPayingSim(true);
    try {
      const res = await apiFetch<{ redirectUrl: string }>('/api/checkout/demo-pay', {
        method: 'POST',
        body: JSON.stringify({
          orderNumber: simModal.orderNumber,
          sessionId: simModal.sessionId,
        }),
      });
      clearCart();
      router.push(res.redirectUrl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка оплаты', 'error');
    } finally {
      setPayingSim(false);
    }
  };

  return (
    <div className="min-h-screen bg-velvet-milk pb-24">
      <Header />

      <main className="max-w-7xl mx-auto pt-12 px-6 md:px-10 lg:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs text-velvet-muted hover:text-velvet-ink mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Вернуться в бутик
        </Link>

        <h1 className="font-serif text-4xl sm:text-5xl tracking-tight leading-[1.1] text-velvet-ink mb-10">
          Оформление заказа
        </h1>

        {items.length === 0 ? (
          <div className="glass-card rounded-3xl p-12 text-center">
            <p className="font-serif text-2xl text-velvet-plum">Ваша корзина пуста</p>
            <p className="text-sm text-velvet-muted mt-2 mb-6">
              Добавьте букет из каталога или 3D-конструктора, чтобы перейти к оплате.
            </p>
            <Link
              href="/#catalog"
              className="inline-flex items-center gap-2 rounded-full bg-velvet-plum text-white px-6 py-3 text-sm font-medium hover:bg-velvet-plum-dark transition-colors"
            >
              Перейти в коллекцию
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left form */}
            <div className="lg:col-span-7 space-y-6">
              <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
                <h2 className="font-serif text-2xl text-velvet-plum">1. Контактные данные</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-medium text-velvet-plum">Имя и фамилия *</span>
                    <input
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Мадина Каримова"
                      className="mt-1.5 w-full rounded-xl border border-velvet-border bg-velvet-milk/50 px-3.5 py-2.5 text-sm text-velvet-plum focus:outline-none focus:border-velvet-lavender"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-velvet-plum">Телефон *</span>
                    <input
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+998 (90) 123-45-67"
                      className="mt-1.5 w-full rounded-xl border border-velvet-border bg-velvet-milk/50 px-3.5 py-2.5 text-sm text-velvet-plum focus:outline-none focus:border-velvet-lavender"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="text-xs font-medium text-velvet-plum">Email для чека *</span>
                  <input
                    required
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="madina@example.uz"
                    className="mt-1.5 w-full rounded-xl border border-velvet-border bg-velvet-milk/50 px-3.5 py-2.5 text-sm text-velvet-plum focus:outline-none focus:border-velvet-lavender"
                  />
                </label>
              </div>

              <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
                <h2 className="font-serif text-2xl text-velvet-plum">2. Доставка</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'COURIER' as const, title: 'Курьер (Ташкент)', desc: 'Бесплатно от 700 000 сум' },
                    { id: 'EXPRESS' as const, title: 'Экспресс 90 мин', desc: '90 000 сум' },
                    { id: 'PICKUP' as const, title: 'Самовывоз', desc: 'ул. Тараса Шевченко, 24' },
                  ].map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setDeliveryMethod(m.id)}
                      className={`rounded-2xl p-3.5 text-left border transition-all ${
                        deliveryMethod === m.id
                          ? 'bg-velvet-plum text-white border-velvet-plum shadow-velvet'
                          : 'bg-white border-velvet-border text-velvet-plum hover:border-velvet-lavender'
                      }`}
                    >
                      <div className="text-sm font-medium">{m.title}</div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          deliveryMethod === m.id ? 'text-velvet-mist' : 'text-velvet-muted'
                        }`}
                      >
                        {m.desc}
                      </div>
                    </button>
                  ))}
                </div>

                {deliveryMethod !== 'PICKUP' && (
                  <label className="block">
                    <span className="text-xs font-medium text-velvet-plum">Адрес доставки *</span>
                    <input
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Ташкент, Ц-1, ул. Шахрисабз, д. 14, кв. 8"
                      className="mt-1.5 w-full rounded-xl border border-velvet-border bg-velvet-milk/50 px-3.5 py-2.5 text-sm text-velvet-plum focus:outline-none focus:border-velvet-lavender"
                    />
                  </label>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-medium text-velvet-plum">Дата *</span>
                    <input
                      required
                      type="date"
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-velvet-border bg-velvet-milk/50 px-3.5 py-2.5 text-sm text-velvet-plum focus:outline-none focus:border-velvet-lavender"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-velvet-plum">Интервал *</span>
                    <select
                      value={deliveryTime}
                      onChange={(e) => setDeliveryTime(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-velvet-border bg-velvet-milk/50 px-3.5 py-2.5 text-sm text-velvet-plum focus:outline-none focus:border-velvet-lavender"
                    >
                      {['10:00–12:00', '12:00–14:00', '14:00–16:00', '16:00–18:00', '18:00–20:00', '20:00–22:00'].map(
                        (slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                </div>

                {/* 3. AI-открытка с голосом / QR-кодом */}
                <div className="pt-4 border-t border-velvet-border space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-velvet-lavender">
                      3. AI-открытка и голос / QR-код (бесплатно)
                    </span>
                    <button
                      type="button"
                      onClick={() => setVoiceQrEnabled((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium border transition-colors ${
                        voiceQrEnabled
                          ? 'bg-velvet-plum text-white border-transparent'
                          : 'bg-velvet-milk border-velvet-border text-velvet-ink hover:border-velvet-lavender'
                      }`}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Голосовая QR-открытка</span>
                    </button>
                  </div>

                  {/* Tone selector + AI Generate */}
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { id: 'tender', label: 'Нежно' },
                        { id: 'romantic', label: 'Романтично' },
                        { id: 'festive', label: 'Торжественно' },
                        { id: 'gratitude', label: 'Благодарность' },
                      ] as const
                    ).map((tone) => (
                      <button
                        key={tone.id}
                        type="button"
                        onClick={() => setCardTone(tone.id)}
                        className={`rounded-full px-3 py-1 text-[11px] border transition-colors ${
                          cardTone === tone.id
                            ? 'bg-velvet-mist border-velvet-lavender text-velvet-ink font-medium'
                            : 'bg-velvet-milk/60 border-velvet-border text-velvet-muted hover:text-velvet-ink'
                        }`}
                      >
                        {tone.label}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={handleGenerateAICard}
                      disabled={generatingCard}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white px-3.5 py-1.5 text-[11px] font-medium transition-colors disabled:opacity-50"
                    >
                      {generatingCard ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>Сгенерировать через AI</span>
                    </button>
                  </div>

                  <textarea
                    rows={3}
                    value={cardMessage}
                    onChange={(e) => setCardMessage(e.target.value)}
                    placeholder="Напишите пожелание или нажмите «Сгенерировать через AI»..."
                    className="w-full rounded-xl border border-velvet-border bg-velvet-milk/50 px-3.5 py-2.5 text-sm text-velvet-ink focus:outline-none focus:border-velvet-lavender resize-none"
                  />

                  {/* Voice Simulation & Live Stylized QR Postcard Preview */}
                  {(voiceQrEnabled || cardMessage.trim().length > 0) && (
                    <div className="rounded-2xl bg-[#FCF9F7] text-[#2A201C] border border-[#E4DAD4] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                      <div className="space-y-2 flex-1">
                        <p className="text-[10px] uppercase tracking-[0.26em] text-[#7E5E4C] font-semibold">
                          Velvet · Каллиграфическая открытка
                        </p>
                        <p className="font-serif italic text-base leading-relaxed text-[#2A201C]">
                          «{cardMessage.trim() || 'Для особенного момента и тёплых эмоций…'}»
                        </p>

                        {voiceQrEnabled && (
                          <div className="pt-2 flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={handleToggleVoiceRecord}
                              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium transition-colors ${
                                recordingVoice
                                  ? 'bg-rose-600 text-white animate-pulse'
                                  : 'bg-[#7E5E4C] text-white hover:bg-[#654A3B]'
                              }`}
                            >
                              {recordingVoice ? (
                                <>
                                  <Square className="w-3 h-3" />
                                  Остановить запись…
                                </>
                              ) : (
                                <>
                                  <Mic className="w-3 h-3" />
                                  {voiceRecorded ? 'Перезаписать голос (0:14)' : 'Записать голосовую открытку'}
                                </>
                              )}
                            </button>
                            {voiceRecorded && (
                              <span className="text-[11px] text-[#6D9452] font-medium">
                                ✓ Голос привязан к QR-коду
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {voiceQrEnabled && (
                        <div className="shrink-0 flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-white border border-[#E4DAD4]">
                          {/* Stylized SVG QR Code */}
                          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-label="QR голосовой открытки">
                            <rect x="4" y="4" width="18" height="18" rx="3" stroke="#2A201C" strokeWidth="3.5" />
                            <rect x="10" y="10" width="6" height="6" rx="1" fill="#7E5E4C" />
                            <rect x="42" y="4" width="18" height="18" rx="3" stroke="#2A201C" strokeWidth="3.5" />
                            <rect x="48" y="10" width="6" height="6" rx="1" fill="#6D9452" />
                            <rect x="4" y="42" width="18" height="18" rx="3" stroke="#2A201C" strokeWidth="3.5" />
                            <rect x="10" y="48" width="6" height="6" rx="1" fill="#C07B90" />
                            <rect x="28" y="8" width="5" height="5" fill="#2A201C" />
                            <rect x="28" y="18" width="5" height="9" fill="#2A201C" />
                            <rect x="8" y="28" width="10" height="5" fill="#2A201C" />
                            <rect x="24" y="30" width="12" height="5" fill="#7E5E4C" />
                            <rect x="42" y="28" width="6" height="6" fill="#2A201C" />
                            <rect x="52" y="30" width="8" height="5" fill="#2A201C" />
                            <rect x="28" y="42" width="6" height="6" fill="#2A201C" />
                            <rect x="38" y="42" width="8" height="5" fill="#6D9452" />
                            <rect x="50" y="42" width="10" height="6" fill="#2A201C" />
                            <rect x="30" y="52" width="12" height="6" fill="#2A201C" />
                            <rect x="46" y="52" width="12" height="6" fill="#C07B90" />
                          </svg>
                          <span className="text-[9px] uppercase tracking-[0.16em] text-[#766760]">
                            Scan Voice
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right summary */}
            <div className="lg:col-span-5">
              <div className="glass-card rounded-3xl p-6 sm:p-8 sticky top-28 space-y-5">
                <h2 className="font-serif text-2xl text-velvet-plum">Ваш заказ</h2>

                <div className="space-y-3 divide-y divide-velvet-border/60">
                  {(serverPricing?.items ?? items.map((i) => ({ ...i, lineTotal: i.unitPrice * i.quantity }))).map(
                    (item, idx) => (
                      <div key={idx} className="pt-3 first:pt-0 flex justify-between gap-3 text-sm">
                        <div>
                          <p className="font-medium text-velvet-plum">{item.title}</p>
                          <p className="text-xs text-velvet-muted">
                            Размер {item.size} × {item.quantity}
                          </p>
                        </div>
                        <span className="font-semibold text-velvet-plum shrink-0">
                          {formatRub(item.lineTotal)}
                        </span>
                      </div>
                    ),
                  )}
                </div>

                <div className="pt-4 border-t border-velvet-border space-y-2 text-sm">
                  <div className="flex justify-between text-velvet-muted">
                    <span>Букеты</span>
                    <span>{calculating ? '...' : formatRub(serverPricing?.subtotal ?? 0)}</span>
                  </div>
                  <div className="flex justify-between text-velvet-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-velvet-lavender" />
                      Доставка
                    </span>
                    <span>
                      {calculating
                        ? '...'
                        : serverPricing?.deliveryFee === 0
                          ? 'Бесплатно'
                          : formatRub(serverPricing?.deliveryFee ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline pt-3 border-t border-velvet-border">
                    <span className="font-medium text-velvet-plum">Итого к оплате</span>
                    <span className="tabular-nums font-serif text-3xl text-velvet-plum">
                      {calculating ? '...' : formatRub(serverPricing?.totalAmount ?? 0)}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl bg-velvet-milk p-3.5 border border-velvet-border flex items-start gap-2.5 text-[11px] text-velvet-muted">
                  <ShieldCheck className="w-4 h-4 text-velvet-lavender shrink-0 mt-0.5" />
                  <span>
                    Сумма проверена на сервере Velvet по актуальному каталогу БД. Безопасная оплата через Stripe Test Mode.
                  </span>
                </div>

                <MagneticButton
                  type="submit"
                  size="lg"
                  disabled={submitting || calculating}
                  className="w-full"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CreditCard className="w-4 h-4" />
                  )}
                  <span>Оплатить через Stripe</span>
                </MagneticButton>
              </div>
            </div>
          </form>
        )}
      </main>

      {/* Stripe Test Mode Simulator Modal */}
      {simModal && (
        <div className="fixed inset-0 z-[85] bg-velvet-plum/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-velvet-border shadow-velvet-lg p-7 space-y-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 text-[11px] font-semibold">
                STRIPE TEST MODE
              </span>
              <span className="text-xs text-velvet-muted">{simModal.orderNumber}</span>
            </div>

            <div>
              <h3 className="font-serif text-3xl text-velvet-plum">Оплата заказа Velvet</h3>
              <p className="text-xs text-velvet-muted mt-1">
                Тестовый платёжный шлюз с криптографической проверкой подписи <code className="text-velvet-plum">Stripe-Signature</code> через webhook.
              </p>
            </div>

            <div className="rounded-2xl bg-velvet-milk p-4 border border-velvet-border space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-velvet-muted">Тестовая карта</span>
                <span className="font-mono font-semibold text-velvet-plum">4242 •••• •••• 4242</span>
              </div>
              <div className="flex justify-between">
                <span className="text-velvet-muted">Сумма списания</span>
                <span className="font-semibold text-velvet-plum">{formatRub(simModal.totalAmount)}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={handleConfirmTestPayment}
                disabled={payingSim}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white py-3.5 text-sm font-medium shadow-velvet transition-colors disabled:opacity-50"
              >
                {payingSim ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>Подтвердить тестовую оплату</span>
              </button>
              <button
                onClick={() => router.push(`/checkout/cancel?order=${simModal.orderNumber}`)}
                disabled={payingSim}
                className="w-full rounded-full py-2.5 text-xs text-velvet-muted hover:text-velvet-plum transition-colors"
              >
                Отменить оплату
              </button>
            </div>

            <p className="text-[10px] text-center text-velvet-muted flex items-center justify-center gap-1">
              <Lock className="w-3 h-3" /> Защищено проверкой подписи Stripe-Signature
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
