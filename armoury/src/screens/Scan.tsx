import { useState } from 'react';
import { CheckCircle2, CircleAlert, FolderPlus, RotateCcw, ScanLine, ShieldCheck } from 'lucide-react';
import type { ChatMsg, LotResult } from '../types';
import { appraiseLot, askAboutLot, errorText } from '../ai';
import { listItems } from '../db';
import { setDraft } from '../draft';
import { ChatBox, go, PhotoPicker, SourceLinks, TabBar } from '../ui';

const VERDICT: Record<LotResult['verdict'], { label: string; cls: string }> = {
  good: { label: 'Хорошая цена', cls: 'good' },
  fair: { label: 'Цена в рынке', cls: 'warn' },
  high: { label: 'Дороже рынка', cls: 'bad' },
  unknown: { label: 'Мало данных о цене', cls: 'warn' },
};

const SUGGESTIONS = ['Какую максимальную ставку сделать?', 'Как проверить, что это не подделка?', 'Есть ли у меня похожее?'];

export const Scan = () => {
  const [photos, setPhotos] = useState<string[]>([]);
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [lot, setLot] = useState<LotResult | null>(null);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState('');

  const run = async () => {
    if (!photos.length) {
      setError('Сначала сфотографируйте лот.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const items = await listItems();
      setLot(await appraiseLot(photos, price.trim(), items));
      setChat([]);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const ask = async (q: string) => {
    if (!lot) return;
    const history = chat;
    setChat([...history, { role: 'user', text: q }]);
    setChatBusy(true);
    setChatError('');
    try {
      const a = await askAboutLot(lot, photos, price, history, q);
      setChat([...history, { role: 'user', text: q }, a]);
    } catch (e) {
      setChat(history);
      setChatError(errorText(e));
    } finally {
      setChatBusy(false);
    }
  };

  const reset = () => {
    setLot(null);
    setPhotos([]);
    setPrice('');
    setChat([]);
    setError('');
  };

  const toCollection = () => {
    if (!lot) return;
    setDraft({ name: lot.fields.name, photos, fields: lot.fields, sources: lot.sources, pricePaid: price.replace(/[^\d]/g, ''), purchasedFrom: 'Аукцион' });
    go('/add');
  };

  let body;
  if (busy) {
    body = (
      <div className="center-block">
        <div className="spinner" aria-hidden="true" />
        <div>Определяю предмет и сравниваю с похожими продажами<span className="dots" /></div>
        <div className="small muted">Обычно 20–60 секунд</div>
      </div>
    );
  } else if (lot) {
    const v = VERDICT[lot.verdict];
    body = (
      <>
        <div className="match-card">
          <img className="thumb" src={photos[0]} alt="" />
          <div className="grow">
            <div className="name" style={{ fontFamily: 'var(--serif)', fontSize: 19, fontWeight: 600 }}>{lot.fields.name || 'Предмет'}</div>
            <div className="small muted">{[lot.fields.country, lot.fields.years].filter(Boolean).join(' · ')}</div>
            {lot.confidence && <div className="small muted">Уверенность: {lot.confidence}</div>}
          </div>
        </div>
        <div className="stats">
          <div className="stat"><div className="k">Цена лота</div><div className="v">{price ? `${price} ₪` : '—'}</div></div>
          <div className="stat"><div className="k">Похожие продавались</div><div className="v" style={{ fontSize: 18 }}>{lot.priceRange || 'нет данных'}</div></div>
        </div>
        <div className={`notice ${v.cls === 'warn' ? 'warn' : v.cls}`} style={{ flexDirection: 'column', gap: 6 }}>
          <div className={`tag ${v.cls}`} style={{ fontSize: 16 }}>{v.label}</div>
          <div>{lot.verdictText}</div>
        </div>
        {lot.checks.length > 0 && (
          <div className="panel stack" style={{ gap: 10 }}>
            <div className="row" style={{ gap: 8 }}><ShieldCheck size={18} color="var(--brass)" aria-hidden="true" /><strong>Проверьте вживую</strong></div>
            <div className="checklist">
              {lot.checks.map((c, i) => <div key={i}><CheckCircle2 size={18} aria-hidden="true" />{c}</div>)}
            </div>
          </div>
        )}
        {lot.fields.description && <p className="desc">{lot.fields.description}</p>}
        <SourceLinks sources={lot.sources} />
        <ChatBox title="Спросить про этот лот" messages={chat} suggestions={SUGGESTIONS} onAsk={ask} busy={chatBusy} error={chatError} />
        <button type="button" className="btn" onClick={toCollection}><FolderPlus size={20} aria-hidden="true" />Купил, добавить в коллекцию</button>
        <button type="button" className="btn ghost" onClick={reset}><RotateCcw size={20} aria-hidden="true" />Новый лот</button>
      </>
    );
  } else {
    body = (
      <>
        <p className="desc" style={{ margin: 0 }}>Сфотографируйте лот (лучше несколько фото: целиком, клеймо, рукоять) и укажите цену. ИИ определит предмет и сравнит цену с тем, за сколько обычно продаются похожие.</p>
        <PhotoPicker photos={photos} onChange={setPhotos} max={6} emptyLabel="Сфотографировать лот" />
        <label className="field"><span>Цена лота, ₪</span>
          <input className="input" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Например: 4500" />
        </label>
        {error && <div className="notice bad"><CircleAlert size={20} aria-hidden="true" />{error}</div>}
        <button type="button" className="btn" onClick={run} disabled={!photos.length}><ScanLine size={20} aria-hidden="true" />Оценить лот</button>
      </>
    );
  }

  return (
    <>
      <div className="screen">
        <div>
          <div className="eyebrow">Аукцион</div>
          <h1 className="title">Стоит ли брать?</h1>
        </div>
        {body}
      </div>
      <TabBar active="scan" />
    </>
  );
};
