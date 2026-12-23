'use client';

import React, { useState } from 'react';
import { Plus, Archive, RotateCcw, Save, Pencil, Trash2, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatRub, type Bouquet } from '@/lib/types';
import { useToast } from '@/context/ToastContext';

export function CatalogTab({
  bouquets,
  onReload,
}: {
  bouquets: Bouquet[];
  onReload: () => void;
}) {
  const { showToast } = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Bouquet | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Create form
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(850000);
  const [stock, setStock] = useState(10);
  const [color, setColor] = useState<Bouquet['color']>('lavender');
  const [occasion, setOccasion] = useState<Bouquet['occasion']>('romance');
  const [imageUrl, setImageUrl] = useState('/images/bouquets/lavande-royale.jpg');

  const openEditModal = (b: Bouquet) => {
    setEditing(b);
    setName(b.name);
    setSubtitle(b.subtitle);
    setDescription(b.description);
    setPrice(b.price);
    setStock(b.stock);
    setColor(b.color);
    setOccasion(b.occasion);
    setImageUrl(b.imageUrl);
    setShowCreate(false);
  };

  const resetForm = () => {
    setEditing(null);
    setShowCreate(false);
    setName('');
    setSubtitle('');
    setDescription('');
    setPrice(850000);
    setStock(10);
    setColor('lavender');
    setOccasion('romance');
    setImageUrl('/images/bouquets/lavande-royale.jpg');
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await apiFetch(`/api/admin/bouquets/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name,
            subtitle,
            description,
            price: Number(price),
            stock: Number(stock),
            color,
            occasion,
            imageUrl: imageUrl.trim() || '/images/bouquets/lavande-royale.jpg',
          }),
        });
        showToast(`Букет «${name}» обновлён`);
      } else {
        await apiFetch('/api/admin/bouquets', {
          method: 'POST',
          body: JSON.stringify({
            name,
            subtitle,
            description,
            composition: ['Авторский сезонный состав Velvet', 'Матовая калька и шёлковая лента'],
            price: Number(price),
            stock: Number(stock),
            color,
            occasion,
            imageUrl: imageUrl.trim() || '/images/bouquets/lavande-royale.jpg',
          }),
        });
        showToast(`Букет «${name}» добавлен в каталог`);
      }
      resetForm();
      onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка сохранения букета', 'error');
    }
  };

  const handleQuickPatch = async (b: Bouquet, patch: Partial<Bouquet>) => {
    setSavingId(b.id);
    try {
      await apiFetch(`/api/admin/bouquets/${b.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      showToast(`Букет «${b.name}» обновлён`);
      onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка обновления', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (b: Bouquet) => {
    if (!window.confirm(`Удалить букет «${b.name}» из каталога?`)) return;
    setSavingId(b.id);
    try {
      await apiFetch(`/api/admin/bouquets/${b.id}`, { method: 'DELETE' });
      showToast(`Букет «${b.name}» удалён`);
      onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка удаления букета', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-2xl tracking-tight text-velvet-ink">
            Управление каталогом и остатками
          </h3>
          <p className="text-xs text-velvet-muted mt-0.5">
            Изменения мгновенно отражаются на витрине и в MCP-инструментах AI-агентов.
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white px-5 py-2.5 text-xs font-medium shadow-velvet transition-colors"
        >
          <Plus className="w-4 h-4" />
          Добавить букет
        </button>
      </div>

      {(showCreate || editing) && (
        <form onSubmit={handleSubmitForm} className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-serif text-xl text-velvet-ink">
              {editing ? `Редактирование: ${editing.name}` : 'Новый букет в каталоге'}
            </h4>
            <button
              type="button"
              onClick={resetForm}
              className="w-8 h-8 rounded-full bg-velvet-milk flex items-center justify-center text-velvet-muted hover:text-velvet-ink"
              aria-label="Закрыть форму"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <input
              required
              placeholder="Название (напр. Rêve de Lavande)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl border border-velvet-border bg-velvet-milk/60 px-3.5 py-2.5 text-xs text-velvet-ink"
            />
            <input
              required
              placeholder="Краткий подзаголовок"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="rounded-xl border border-velvet-border bg-velvet-milk/60 px-3.5 py-2.5 text-xs text-velvet-ink"
            />
            <input
              required
              type="number"
              min={50000}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              placeholder="Цена (сум)"
              className="rounded-xl border border-velvet-border bg-velvet-milk/60 px-3.5 py-2.5 text-xs text-velvet-ink tabular-nums"
            />
            <input
              required
              type="number"
              min={0}
              value={stock}
              onChange={(e) => setStock(Number(e.target.value))}
              placeholder="Остаток"
              className="rounded-xl border border-velvet-border bg-velvet-milk/60 px-3.5 py-2.5 text-xs text-velvet-ink tabular-nums"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <select
              value={color}
              onChange={(e) => setColor(e.target.value as Bouquet['color'])}
              className="rounded-xl border border-velvet-border bg-velvet-milk/60 px-3.5 py-2.5 text-xs text-velvet-ink"
            >
              <option value="lavender">Лавандовый</option>
              <option value="white">Молочно-белый</option>
              <option value="powder">Пудровый</option>
              <option value="lilac">Сливовый</option>
            </select>
            <select
              value={occasion}
              onChange={(e) => setOccasion(e.target.value as Bouquet['occasion'])}
              className="rounded-xl border border-velvet-border bg-velvet-milk/60 px-3.5 py-2.5 text-xs text-velvet-ink"
            >
              <option value="romance">Романтика</option>
              <option value="birthday">День рождения</option>
              <option value="wedding">Свадьба</option>
              <option value="gratitude">Благодарность</option>
            </select>
            <input
              placeholder="Путь к фото (/images/bouquets/...)"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="rounded-xl border border-velvet-border bg-velvet-milk/60 px-3.5 py-2.5 text-xs text-velvet-ink"
            />
            <input
              required
              placeholder="Описание букета"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-xl border border-velvet-border bg-velvet-milk/60 px-3.5 py-2.5 text-xs text-velvet-ink"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 rounded-full text-xs text-velvet-muted hover:text-velvet-ink"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-velvet-plum hover:bg-velvet-plum-dark text-white text-xs font-medium"
            >
              <Save className="w-3.5 h-3.5" />
              {editing ? 'Сохранить изменения' : 'Создать букет'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {bouquets.map((b) => (
          <div
            key={b.id}
            className={`glass-card rounded-3xl p-5 h-full flex gap-4 ${b.archived ? 'opacity-60' : ''}`}
          >
            <img
              src={b.imageUrl}
              alt={b.name}
              onError={(e) => {
                e.currentTarget.src = '/images/bouquets/lavande-royale.jpg';
              }}
              className="w-20 aspect-[4/5] rounded-2xl object-cover bg-velvet-milk border border-velvet-border shrink-0"
            />
            <div className="flex-1 min-w-0 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-serif text-xl tracking-tight text-velvet-ink truncate">{b.name}</h4>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      disabled={savingId === b.id}
                      onClick={() => openEditModal(b)}
                      title="Редактировать"
                      className="text-velvet-muted hover:text-velvet-plum"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      disabled={savingId === b.id}
                      onClick={() => handleQuickPatch(b, { archived: !b.archived })}
                      title={b.archived ? 'Восстановить' : 'Архивировать'}
                      className="text-velvet-muted hover:text-velvet-ink"
                    >
                      {b.archived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      disabled={savingId === b.id}
                      onClick={() => handleDelete(b)}
                      title="Удалить"
                      className="text-velvet-muted hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="tabular-nums text-xs font-medium text-velvet-plum mt-0.5">{formatRub(b.price)}</p>
              </div>

              <div className="mt-auto flex items-center justify-between pt-3 border-t border-velvet-border/70">
                <span className="tabular-nums text-[11px] text-velvet-muted">Остаток: {b.stock} шт.</span>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={savingId === b.id || b.stock <= 0}
                    onClick={() => handleQuickPatch(b, { stock: Math.max(0, b.stock - 1) })}
                    className="w-7 h-7 rounded-full bg-velvet-milk border border-velvet-border text-xs font-semibold text-velvet-plum hover:bg-velvet-mist"
                  >
                    -
                  </button>
                  <button
                    disabled={savingId === b.id}
                    onClick={() => handleQuickPatch(b, { stock: b.stock + 5 })}
                    className="px-2.5 h-7 rounded-full bg-velvet-mist text-[11px] font-semibold text-velvet-plum hover:bg-velvet-lavender hover:text-white transition-colors"
                  >
                    +5
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
