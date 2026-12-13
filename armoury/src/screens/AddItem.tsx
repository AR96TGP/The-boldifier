import { useState } from 'react';
import { AlertTriangle, ArrowLeft, Check, PenLine, Sparkles, Swords } from 'lucide-react';
import type { IdentifyResult, Item, ItemFields } from '../types';
import { identifyItem, errorText } from '../ai';
import { saveItem } from '../db';
import { blankItem, takeDraft } from '../draft';
import { back, MicButton, PhotoPicker, replace, SourceLinks } from '../ui';
import { ItemForm } from './ItemForm';

type Step = 'start' | 'searching' | 'suggest' | 'manual';

const FACT_ROWS: [keyof ItemFields, string][] = [
  ['type', 'Тип'], ['country', 'Страна'], ['years', 'Годы'], ['maker', 'Изготовитель'], ['bladeLength', 'Длина клинка'],
];

export const AddItem = () => {
  // A piece can arrive pre-filled from the auction screen.
  const [initial] = useState(() => {
    const d = takeDraft();
    const it = blankItem();
    if (!d) return { item: it, fromLot: false };
    return {
      fromLot: true,
      item: {
        ...it, ...(d.fields || {}), name: d.fields?.name || d.name, photos: d.photos,
        sources: d.sources || [], pricePaid: d.pricePaid || '', estimate: d.estimate || '', purchasedFrom: d.purchasedFrom || '',
      } as Item,
    };
  });
  const [step, setStep] = useState<Step>(initial.fromLot ? 'manual' : 'start');
  const [name, setName] = useState(initial.item.name);
  const [photos, setPhotos] = useState<string[]>(initial.item.photos);
  const [result, setResult] = useState<IdentifyResult | null>(null);
  const [fields, setFields] = useState<ItemFields | null>(null);
  const [manualNote, setManualNote] = useState('');
  const [error, setError] = useState('');
  const [manualBase, setManualBase] = useState<Item>(initial.item);

  const search = async () => {
    if (!name.trim() && !photos.length) {
      setError('Сфотографируйте предмет или напишите его название.');
      return;
    }
    setError('');
    setStep('searching');
    try {
      const r = await identifyItem(name.trim(), photos);
      setResult(r);
      if (r.found && r.match) {
        setFields({ ...r.match, name: r.match.name || name.trim() });
        setStep('suggest');
      } else {
        toManual('ИИ не нашёл точного описания. Заполните то, что знаете, остальное можно добавить позже.');
      }
    } catch (e) {
      setStep('start');
      setError(errorText(e));
    }
  };

  const toManual = (note = '', f?: ItemFields) => {
    setManualNote(note);
    setManualBase((b) => ({ ...b, ...(f || {}), name: f?.name || name.trim(), photos }));
    setStep('manual');
  };

  const saveAndOpen = async (it: Item) => {
    try {
      await saveItem(it);
      replace(`/item/${it.id}`);
    } catch {
      setError('Не удалось сохранить предмет на этом устройстве. Попробуйте ещё раз.');
    }
  };

  const addSuggested = () => {
    if (!fields) return;
    saveAndOpen({ ...blankItem(), ...fields, name: fields.name.trim() || name.trim() || 'Без названия', photos, sources: result?.sources || [] });
  };

  const header = (title: string, onBack: () => void) => (
    <div className="topbar">
      <button type="button" className="icon-btn" aria-label="Назад" onClick={onBack}><ArrowLeft size={22} aria-hidden="true" /></button>
      <h1 className="title-sm">{title}</h1>
    </div>
  );

  if (step === 'searching') {
    return (
      <div className="screen">
        {header('Изучаю предмет', () => setStep('start'))}
        <div className="center-block">
          <div className="spinner" aria-hidden="true" />
          <div>ИИ изучает «{name || 'предмет по фото'}»<span className="dots" /></div>
          <div className="small muted">Обычно это занимает 10–40 секунд</div>
        </div>
      </div>
    );
  }

  if (step === 'suggest' && fields) {
    const set = (k: keyof ItemFields) => (e: { target: { value: string } }) => setFields({ ...fields, [k]: e.target.value });
    return (
      <div className="screen">
        {header('Вот что я думаю', () => setStep('start'))}
        <div className="match-card">
          {photos[0] ? <img className="thumb" src={photos[0]} alt="" /> : <div className="thumb"><Swords size={26} aria-hidden="true" /></div>}
          <div className="grow">
            <div className="tag good">Похоже на</div>
            <input className="input" style={{ minHeight: 44, marginTop: 4, fontFamily: 'var(--serif)', fontWeight: 600 }}
              value={fields.name} onChange={set('name')} aria-label="Название" />
          </div>
        </div>
        <p className="small muted" style={{ margin: 0 }}>Проверьте и поправьте, если что-то не так. Всё можно изменить и потом.</p>
        <div className="facts">
          {FACT_ROWS.map(([k, label]) => (
            <label className="fact" key={k}>
              <span className="k">{label}</span>
              <input value={fields[k]} onChange={set(k)} placeholder="—" />
            </label>
          ))}
        </div>
        <label className="field"><span>Описание</span>
          <textarea className="textarea" value={fields.description} onChange={set('description')} rows={6} />
        </label>
        <SourceLinks sources={result?.sources || []} />
        {result && result.alternatives.length > 0 && (
          <div className="stack" style={{ gap: 8 }}>
            <div className="small muted">Может быть и это:</div>
            {result.alternatives.map((a, i) => (
              <button type="button" key={i} className="item-card" onClick={() => setFields({ ...a, name: a.name || name })}>
                <div className="grow">
                  <div className="name" style={{ fontSize: 17 }}>{a.name}</div>
                  <div className="meta">{[a.country, a.years].filter(Boolean).join(' · ')}</div>
                </div>
              </button>
            ))}
          </div>
        )}
        {error && <div className="notice bad">{error}</div>}
        <button type="button" className="btn" onClick={addSuggested}><Check size={20} aria-hidden="true" />Добавить в коллекцию</button>
        <button type="button" className="btn ghost" onClick={() => toManual('', fields)}><PenLine size={20} aria-hidden="true" />Добавить и дописать подробности</button>
        <button type="button" className="btn link" onClick={() => toManual('Заполните то, что знаете.')}>Ничего не подошло, ввести вручную</button>
      </div>
    );
  }

  if (step === 'manual') {
    return (
      <div className="screen">
        {header(initial.fromLot ? 'В коллекцию' : 'Ввести вручную', () => (initial.fromLot ? back('/scan') : setStep('start')))}
        {manualNote && <div className="notice warn"><AlertTriangle size={20} color="var(--brass)" aria-hidden="true" />{manualNote}</div>}
        {error && <div className="notice bad">{error}</div>}
        <ItemForm initial={manualBase} saveLabel="Сохранить в коллекцию" onSave={saveAndOpen} />
      </div>
    );
  }

  return (
    <div className="screen">
      {header('Новый предмет', () => back('/'))}
      <PhotoPicker photos={photos} onChange={setPhotos} />
      <div className="field">
        <label htmlFor="nm" style={{ fontSize: 15, fontWeight: 600 }}>Название</label>
        <div className="row" style={{ gap: 8 }}>
          <input id="nm" className="input" value={name} onChange={(e) => setName(e.target.value)}
            placeholder="Например: шашка казачья 1881 года" onKeyDown={(e) => e.key === 'Enter' && search()} />
          <MicButton onText={(t) => setName(t)} className="icon-btn brass" />
        </div>
        <span className="small muted">Можно коротко. ИИ подскажет подробности.</span>
      </div>
      {error && <div className="notice bad">{error}</div>}
      <button type="button" className="btn" onClick={search}><Sparkles size={20} aria-hidden="true" />Узнать о предмете у ИИ</button>
      <button type="button" className="btn ghost" onClick={() => toManual()}><PenLine size={20} aria-hidden="true" />Заполнить вручную</button>
    </div>
  );
};
