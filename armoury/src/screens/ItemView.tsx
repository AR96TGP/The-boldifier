import { useEffect, useState } from 'react';
import { ArrowLeft, Pencil, Swords, Trash2, X } from 'lucide-react';
import type { Item } from '../types';
import { deleteItem, getItem, saveItem } from '../db';
import { askAboutItem, errorText } from '../ai';
import { back, ChatBox, go, SourceLinks } from '../ui';
import { ItemForm } from './ItemForm';

const FACTS: [keyof Item, string][] = [
  ['type', 'Тип'], ['country', 'Страна'], ['years', 'Годы'], ['maker', 'Изготовитель'], ['bladeLength', 'Клинок'],
  ['condition', 'Состояние'], ['pricePaid', 'Куплено за'], ['estimate', 'Стоит сейчас'], ['purchasedFrom', 'Где куплено'],
];

const SUGGESTIONS = ['Расскажи историю этого предмета', 'Сколько он стоит сейчас?', 'Как за ним ухаживать?', 'Как отличить подделку?'];

export const ItemView = ({ id, edit }: { id: string; edit: boolean }) => {
  const [item, setItem] = useState<Item | null | undefined>(undefined);
  const [viewer, setViewer] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    getItem(id).then((i) => setItem(i || null)).catch(() => setItem(null));
  }, [id]);

  if (item === undefined) return <div className="screen" />;
  if (item === null) {
    return (
      <div className="screen">
        <div className="center-block">Предмет не найден.<a href="#/" className="btn" style={{ width: 'auto' }}>К коллекции</a></div>
      </div>
    );
  }

  if (edit) {
    return (
      <div className="screen">
        <div className="topbar">
          <button type="button" className="icon-btn" aria-label="Назад" onClick={() => back(`/item/${id}`)}><ArrowLeft size={22} aria-hidden="true" /></button>
          <h1 className="title-sm">Изменить</h1>
        </div>
        <ItemForm initial={item} saveLabel="Сохранить" onSave={async (it) => {
          await saveItem(it);
          setItem(it);
          go(`/item/${id}`);
        }} />
      </div>
    );
  }

  const ask = async (q: string) => {
    const history = item.chat;
    const withQ: Item = { ...item, chat: [...history, { role: 'user', text: q }] };
    setItem(withQ);
    setBusy(true);
    setError('');
    try {
      const a = await askAboutItem(item, history, q);
      const next = { ...withQ, chat: [...withQ.chat, a] };
      setItem(next);
      await saveItem(next);
    } catch (e) {
      setItem(item);
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    await deleteItem(item.id);
    go('/');
  };

  const val = (k: keyof Item) => {
    const v = String(item[k] || '');
    if (!v) return '';
    return (k === 'pricePaid' || k === 'estimate') && /^\d[\d\s]*$/.test(v) ? `${v} ₪` : v;
  };
  const facts = FACTS.filter(([k]) => val(k));

  return (
    <div className="screen">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Назад" onClick={() => back('/')}><ArrowLeft size={22} aria-hidden="true" /></button>
        <div className="grow" />
        <a href={`#/item/${id}/edit`} className="icon-btn" aria-label="Изменить"><Pencil size={20} aria-hidden="true" /></a>
        <button type="button" className="icon-btn danger" aria-label="Удалить" onClick={() => setConfirmDel(true)}><Trash2 size={20} aria-hidden="true" /></button>
      </div>

      {item.photos[0] ? (
        <button type="button" style={{ padding: 0, border: 0, background: 'none' }} onClick={() => setViewer(item.photos[0])} aria-label="Открыть фото">
          <img className="photo-main" src={item.photos[0]} alt={item.name} />
        </button>
      ) : (
        <div className="photo-drop"><Swords size={40} aria-hidden="true" />Нет фото</div>
      )}
      {item.photos.length > 1 && (
        <div className="photo-strip">
          {item.photos.slice(1).map((p, i) => (
            <button type="button" key={i} style={{ padding: 0, border: 0, background: 'none' }} onClick={() => setViewer(p)} aria-label="Открыть фото">
              <img src={p} alt="" />
            </button>
          ))}
        </div>
      )}

      <h1 className="title">{item.name}</h1>

      {confirmDel && (
        <div className="notice bad" style={{ flexDirection: 'column' }}>
          Удалить «{item.name}» из коллекции? Это нельзя отменить.
          <div className="btn-row" style={{ width: '100%' }}>
            <button type="button" className="btn danger" onClick={remove}>Удалить</button>
            <button type="button" className="btn ghost" onClick={() => setConfirmDel(false)}>Отмена</button>
          </div>
        </div>
      )}

      {facts.length > 0 && (
        <div className="facts">
          {facts.map(([k, label]) => (
            <div className="fact" key={k}><span className="k">{label}</span><span className="v">{val(k)}</span></div>
          ))}
        </div>
      )}
      {item.description && <p className="desc">{item.description}</p>}
      {item.notes && <div className="panel"><div className="small muted">Заметки</div><p className="desc">{item.notes}</p></div>}
      <SourceLinks sources={item.sources} />

      <ChatBox title="Спросить ИИ об этом предмете" messages={item.chat} suggestions={SUGGESTIONS}
        onAsk={ask} busy={busy} error={error} />

      {viewer && (
        <div className="viewer" role="dialog" aria-label="Фото" onClick={() => setViewer(null)}>
          <img src={viewer} alt="" />
          <button type="button" className="icon-btn" aria-label="Закрыть"><X size={22} aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
};
