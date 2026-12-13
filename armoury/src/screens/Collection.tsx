import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Plus, Search, Swords } from 'lucide-react';
import type { Item } from '../types';
import { listItems } from '../db';
import { TabBar } from '../ui';

export const Collection = () => {
  const [items, setItems] = useState<Item[] | null>(null);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');

  useEffect(() => {
    listItems().then(setItems).catch(() => setItems([]));
  }, []);

  const types = useMemo(() => {
    const t = new Set<string>();
    (items || []).forEach((i) => i.type && t.add(i.type));
    return Array.from(t).sort();
  }, [items]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (items || []).filter((i) =>
      (!type || i.type === type) &&
      (!s || [i.name, i.country, i.years, i.maker, i.notes, i.type].join(' ').toLowerCase().includes(s)));
  }, [items, q, type]);

  return (
    <>
      <div className="screen">
        <div className="row between">
          <div>
            <div className="eyebrow">Оружейная</div>
            <h1 className="title">Моя коллекция</h1>
          </div>
          <a href="#/add" className="icon-btn brass" aria-label="Добавить предмет"><Plus size={24} aria-hidden="true" /></a>
        </div>

        {items === null ? null : items.length === 0 ? (
          <div className="empty">
            <div className="badge"><Swords size={60} strokeWidth={1.6} aria-hidden="true" /></div>
            <h2 className="title-sm">Коллекция пока пуста</h2>
            <p>Добавьте первый предмет: сфотографируйте его и напишите название. Остальное ИИ найдёт сам.</p>
            <a href="#/add" className="btn" style={{ width: 'auto', textDecoration: 'none' }}>
              <Plus size={20} aria-hidden="true" />Добавить предмет
            </a>
          </div>
        ) : (
          <>
            <label className="search">
              <Search size={18} aria-hidden="true" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по названию, мастеру, году" aria-label="Поиск по коллекции" />
            </label>
            {types.length > 1 && (
              <div className="chips" role="group" aria-label="Тип">
                <button type="button" className={`chip ${type === '' ? 'on' : ''}`} onClick={() => setType('')}>Все · {items.length}</button>
                {types.map((t) => (
                  <button type="button" key={t} className={`chip ${type === t ? 'on' : ''}`} onClick={() => setType(t)}>{t}</button>
                ))}
              </div>
            )}
            <div className="stack" style={{ gap: 10 }}>
              {shown.map((i) => (
                <a key={i.id} href={`#/item/${i.id}`} className="item-card">
                  {i.photos[0] ? <img className="thumb" src={i.photos[0]} alt="" /> : <div className="thumb"><Swords size={28} aria-hidden="true" /></div>}
                  <div className="grow">
                    <div className="name">{i.name}</div>
                    <div className="meta">{[i.country, i.years, i.maker].filter(Boolean).join(' · ') || i.type}</div>
                  </div>
                  <ChevronRight size={20} color="var(--muted)" aria-hidden="true" />
                </a>
              ))}
              {shown.length === 0 && <p className="muted" style={{ textAlign: 'center' }}>Ничего не найдено.</p>}
            </div>
          </>
        )}
      </div>
      <TabBar active="collection" />
    </>
  );
};
