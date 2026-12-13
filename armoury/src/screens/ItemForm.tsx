import { useState } from 'react';
import type { Item } from '../types';
import { CONDITIONS, TYPES } from '../types';
import { MicButton, PhotoPicker } from '../ui';

/** Full form for a piece: used for typing it in by hand and for editing. */
export const ItemForm = ({
  initial, onSave, saveLabel, showPhotos = true,
}: { initial: Item; onSave: (it: Item) => void; saveLabel: string; showPhotos?: boolean }) => {
  const [it, setIt] = useState<Item>(initial);
  const [error, setError] = useState('');
  const upd = (k: keyof Item) => (e: { target: { value: string } }) => setIt({ ...it, [k]: e.target.value });

  const save = () => {
    if (!it.name.trim()) {
      setError('Напишите название предмета.');
      return;
    }
    onSave({ ...it, name: it.name.trim() });
  };

  const typeOptions = it.type && !TYPES.includes(it.type) ? [it.type, ...TYPES] : TYPES;

  return (
    <div className="stack" style={{ gap: 14 }}>
      {showPhotos && <PhotoPicker photos={it.photos} onChange={(photos) => setIt({ ...it, photos })} />}
      <label className="field"><span>Название</span>
        <input className="input" value={it.name} onChange={upd('name')} placeholder="Например: кинжал кавказский" />
      </label>
      <div className="grid-2">
        <label className="field"><span>Тип</span>
          <select className="select" value={it.type} onChange={upd('type')}>
            <option value="">—</option>
            {typeOptions.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="field"><span>Страна</span>
          <input className="input" value={it.country} onChange={upd('country')} placeholder="Например: Дагестан" />
        </label>
        <label className="field"><span>Годы</span>
          <input className="input" value={it.years} onChange={upd('years')} placeholder="1880–1900" />
        </label>
        <label className="field"><span>Состояние</span>
          <select className="select" value={it.condition} onChange={upd('condition')}>
            <option value="">—</option>
            {CONDITIONS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="field"><span>Изготовитель</span>
          <input className="input" value={it.maker} onChange={upd('maker')} placeholder="Мастер, фабрика" />
        </label>
        <label className="field"><span>Клинок</span>
          <input className="input" value={it.bladeLength} onChange={upd('bladeLength')} placeholder="Например: 75 см" />
        </label>
        <label className="field"><span>Куплено за, ₪</span>
          <input className="input" inputMode="numeric" value={it.pricePaid} onChange={upd('pricePaid')} placeholder="0" />
        </label>
        <label className="field"><span>Стоит сейчас, ₪</span>
          <input className="input" value={it.estimate} onChange={upd('estimate')} placeholder="Оценка" />
        </label>
      </div>
      <label className="field"><span>Где куплено</span>
        <input className="input" value={it.purchasedFrom} onChange={upd('purchasedFrom')} placeholder="Аукцион, магазин, у кого" />
      </label>
      <label className="field"><span>Описание</span>
        <textarea className="textarea" value={it.description} onChange={upd('description')} placeholder="Что это за предмет" />
      </label>
      <div className="field">
        <div className="row between">
          <label htmlFor="notes" style={{ fontSize: 15, fontWeight: 600 }}>Заметки</label>
          <MicButton onText={(t) => setIt((p) => ({ ...p, notes: (p.notes ? p.notes + ' ' : '') + t }))} className="icon-btn brass" />
        </div>
        <textarea id="notes" className="textarea" value={it.notes} onChange={upd('notes')} placeholder="Клейма, история, от кого получен…" />
      </div>
      {error && <div className="notice bad">{error}</div>}
      <button type="button" className="btn" onClick={save}>{saveLabel}</button>
    </div>
  );
};
