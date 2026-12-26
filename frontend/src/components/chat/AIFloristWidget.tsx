'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles,
  X,
  Send,
  ShoppingBag,
  CheckCircle2,
  Loader2,
  Bot,
  Cpu,
  Truck,
  Flower2,
} from 'lucide-react';
import { API_URL } from '@/lib/api';
import {
  formatRub,
  type AgentStepEvent,
  type BouquetRecommendation,
  type DraftOrderSummary,
} from '@/lib/types';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { usePreferences } from '@/context/PreferencesContext';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  steps?: AgentStepEvent[];
  recommendations?: BouquetRecommendation[];
  draftOrder?: DraftOrderSummary;
}

const QUICK_PROMPTS = [
  'Подбери нежный лавандовый букет на свидание до 1 000 000 сум',
  'Нужен свадебный букет с белыми пионами и срочная доставка по Ташкенту',
  'Оформи черновик заказа на Lavande Royale',
  'Какой статус у заказа VLV-2026-1002?',
];

export function AIFloristWidget() {
  const { isOpen: cartOpen, chatOpen, openChat, closeChat, chatPrefill, clearChatPrefill, addItem } = useCart();
  const { showToast } = useToast();
  const { t, formatPrice } = usePreferences();

  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [liveSteps, setLiveSteps] = useState<AgentStepEvent[]>([]);
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Добро пожаловать в Velvet! Я ваш AI-флорист. Вместе с Агентом-логистом и Оркестратором (подключёнными к нашему MCP-серверу) я помогу подобрать букет, проверить наличие на складе, создать черновик заказа или отследить доставку.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, liveSteps, chatOpen]);

  useEffect(() => {
    if (chatOpen && chatPrefill) {
      setInput(chatPrefill);
      clearChatPrefill();
    }
  }, [chatOpen, chatPrefill, clearChatPrefill]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || streaming) return;

    const userMsg: ChatItem = {
      id: `u_${Date.now()}`,
      role: 'user',
      content,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setStreaming(true);
    setLiveSteps([{ agent: 'ORCHESTRATOR', label: 'Думает...', status: 'running' }]);

    try {
      const res = await fetch(`${API_URL}/api/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          message: content,
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error('Сервер AI-агентов временно недоступен');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let currentEvent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (line.startsWith('event:')) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            const payloadStr = line.slice(5).trim();
            if (!payloadStr) continue;
            const payload = JSON.parse(payloadStr);

            if (currentEvent === 'step') {
              const step = payload as AgentStepEvent;
              setLiveSteps((prev) => {
                // Replace running step for same agent+tool or append
                const filtered = prev.filter(
                  (s) => !(s.agent === step.agent && s.status === 'running' && (s.mcpTool === step.mcpTool || s.label === 'Думает...')),
                );
                return [...filtered, step];
              });
            } else if (currentEvent === 'done') {
              setSessionId(payload.sessionId);
              setMessages((prev) => [
                ...prev,
                {
                  id: `a_${Date.now()}`,
                  role: 'assistant',
                  content: payload.reply,
                  steps: payload.steps,
                  recommendations: payload.recommendations,
                  draftOrder: payload.draftOrder,
                },
              ]);
              setLiveSteps([]);
            } else if (currentEvent === 'error') {
              throw new Error(payload.message || 'Ошибка AI-агента');
            }
          }
        }
      }
    } catch (err) {
      setLiveSteps([]);
      showToast(err instanceof Error ? err.message : 'Ошибка связи с AI-флористом', 'error');
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: 'Извините, не удалось связаться с сервером агентов. Попробуйте повторить запрос чуть позже.',
        },
      ]);
    } finally {
      setStreaming(false);
    }
  };

  const formatRichText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|_[^_]+_)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('_') && part.endsWith('_')) {
        return (
          <em key={idx} className="italic opacity-85">
            {part.slice(1, -1)}
          </em>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const agentIcon = (agent: AgentStepEvent['agent']) => {
    if (agent === 'FLORIST') return <Flower2 className="w-3 h-3 text-velvet-lavender" />;
    if (agent === 'LOGISTICS') return <Truck className="w-3 h-3 text-velvet-lavender" />;
    return <Cpu className="w-3 h-3 text-velvet-plum" />;
  };

  return (
    <>
      {/* Floating launcher button — hidden while Cart Drawer or Chat is open to prevent overlap */}
      {!chatOpen && !cartOpen && (
        <motion.button
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileTap={{ scale: 0.955 }}
          onClick={() => openChat()}
          data-cursor="AI-чат"
          className="group velvet-ai-btn fixed bottom-6 right-6 z-[60] inline-flex items-center gap-2.5 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white px-5 py-3.5 shadow-velvet-lg"
        >
          {/* Minimalist silk sheen */}
          <span aria-hidden="true" className="velvet-ai-sheen" />
          {/* 3 delicate thematic floral petals rising on hover */}
          <span
            aria-hidden="true"
            className="velvet-ai-petal velvet-ai-petal-1 w-2 h-1.5 -top-1 left-5"
          />
          <span
            aria-hidden="true"
            className="velvet-ai-petal velvet-ai-petal-2 w-1.5 h-1.5 -top-1.5 right-10 bg-white/90"
          />
          <span
            aria-hidden="true"
            className="velvet-ai-petal velvet-ai-petal-3 w-2 h-1.5 -top-1 right-4"
          />
          <Sparkles className="relative z-10 w-4 h-4 text-velvet-mist transition-transform duration-300 ease-out group-hover:rotate-[22deg] group-hover:scale-110" />
          <span className="relative z-10 text-sm font-medium">{t('aiLauncher')}</span>
        </motion.button>
      )}

      {/* Chat Panel */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-5 right-5 z-[72] w-[calc(100vw-2.5rem)] sm:w-[440px] h-[620px] max-h-[82vh] bg-white rounded-3xl border border-velvet-border shadow-velvet-lg flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 bg-velvet-plum text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-velvet-mist" />
                </div>
                <div>
                  <h4 className="font-serif text-xl leading-none">{t('aiHeaderTitle')}</h4>
                  <p className="text-[11px] text-velvet-mist/90 mt-1">{t('aiHeaderSub')}</p>
                </div>
              </div>
              <button
                onClick={closeChat}
                aria-label="Закрыть чат"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 bg-velvet-milk/50">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  {/* Completed agent pipeline badges */}
                  {m.steps && m.steps.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5 max-w-[95%]">
                      {m.steps
                        .filter((s) => s.status === 'done')
                        .map((s, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 rounded-full bg-white border border-velvet-border px-2.5 py-0.5 text-[10px] text-velvet-muted"
                          >
                            <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span>{s.mcpTool ? `MCP: ${s.mcpTool}` : s.agent}</span>
                            {s.durationMs ? <span className="opacity-60">{s.durationMs}мс</span> : null}
                          </span>
                        ))}
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-velvet-plum text-white rounded-br-sm'
                        : 'bg-white border border-velvet-border text-velvet-ink rounded-bl-sm shadow-glass'
                    }`}
                  >
                    {m.role === 'assistant' ? formatRichText(m.content) : m.content}
                  </div>

                  {/* Interactive Bouquet Recommendations */}
                  {m.recommendations && m.recommendations.length > 0 && (
                    <div className="mt-2.5 w-full space-y-2">
                      {m.recommendations.slice(0, 3).map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-velvet-border shadow-glass"
                        >
                          <img
                            src={b.imageUrl}
                            alt={b.name}
                            onError={(e) => {
                              e.currentTarget.src = '/images/bouquets/lavande-royale.jpg';
                            }}
                            className="w-14 h-16 rounded-xl object-cover bg-velvet-milk shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-serif text-base text-velvet-plum leading-tight truncate">
                              {b.name}
                            </p>
                            <p className="tabular-nums text-[11px] text-velvet-muted">
                              {formatPrice(b.price)} • {b.stock} {t('inStockShort')}
                            </p>
                            {b.deliveryInfo && (
                              <p className="text-[10px] text-velvet-lavender truncate">
                                {b.deliveryInfo.deliveryFee === 0
                                  ? 'Бесплатная доставка'
                                  : `Доставка ${formatRub(b.deliveryInfo.deliveryFee)}`}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => {
                              addItem({
                                bouquetId: b.id,
                                title: b.name,
                                imageUrl: b.imageUrl,
                                size: 'M',
                                unitPrice: b.price,
                                quantity: 1,
                              });
                              showToast(`«${b.name}» добавлен в корзину из AI-чата`);
                            }}
                            className="shrink-0 inline-flex items-center gap-1 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white px-3 py-1.5 text-[11px] font-medium transition-colors"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            В корзину
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Draft Order CTA */}
                  {m.draftOrder && (
                    <div className="mt-2.5 w-full p-3 rounded-2xl bg-velvet-mist/60 border border-velvet-lavender/40 flex items-center justify-between gap-2">
                      <div className="text-xs text-velvet-plum">
                        <p className="font-semibold">Черновик {m.draftOrder.orderNumber}</p>
                        <p className="text-[11px] text-velvet-muted">
                          {m.draftOrder.bouquetName} • {formatRub(m.draftOrder.totalAmount)}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          addItem({
                            bouquetId: m.draftOrder!.bouquetId,
                            title: m.draftOrder!.bouquetName,
                            imageUrl: m.draftOrder!.imageUrl,
                            size: m.draftOrder!.size,
                            unitPrice: m.draftOrder!.unitPrice,
                            quantity: m.draftOrder!.quantity,
                          });
                          showToast(`Черновик ${m.draftOrder!.orderNumber} перенесён в корзину`);
                        }}
                        className="rounded-full bg-velvet-plum text-white px-3.5 py-1.5 text-[11px] font-medium hover:bg-velvet-plum-dark transition-colors"
                      >
                        Оформить
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {/* Real-time streaming agent status pipeline */}
              {liveSteps.length > 0 && (
                <div className="rounded-2xl bg-white/90 border border-velvet-lavender/40 p-3 space-y-2 shadow-glass">
                  {liveSteps.map((s, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-velvet-plum">
                      {s.status === 'running' ? (
                        <Loader2 className="w-3.5 h-3.5 text-velvet-lavender animate-spin shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      )}
                      {agentIcon(s.agent)}
                      <span className="flex-1 leading-snug">{s.label}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick suggestion chips on initial view */}
              {messages.length === 1 && !streaming && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {QUICK_PROMPTS.map((qp) => (
                    <button
                      key={qp}
                      onClick={() => sendMessage(qp)}
                      className="text-left text-[11px] rounded-xl bg-white border border-velvet-border hover:border-velvet-lavender px-3 py-1.5 text-velvet-plum transition-colors"
                    >
                      {qp}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 bg-white border-t border-velvet-border flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={streaming}
                placeholder={t('aiInputPlaceholder')}
                className="flex-1 rounded-full bg-velvet-milk px-4 py-2.5 text-xs sm:text-sm text-velvet-ink placeholder:text-velvet-muted/70 border border-velvet-border focus:outline-none focus:border-velvet-lavender"
              />
              <button
                type="submit"
                disabled={streaming || !input.trim()}
                aria-label="Отправить сообщение"
                className="w-10 h-10 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark disabled:opacity-40 text-white flex items-center justify-center transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
