import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, LayoutGrid, Mic, Plus, ScanLine, Send, Settings, Sparkles, X } from 'lucide-react';
import type { ChatMsg, Source } from './types';
import { fileToJpeg } from './image';

/* ---------- tiny hash router ---------- */

export const useRoute = () => {
  const [hash, setHash] = useState(() => window.location.hash.slice(1) || '/');
  useEffect(() => {
    const on = () => {
      setHash(window.location.hash.slice(1) || '/');
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
};

export const go = (path: string) => {
  window.location.hash = path;
};

export const back = (fallback = '/') => {
  if (window.history.length > 1) window.history.back();
  else go(fallback);
};

/* ---------- tab bar ---------- */

export const TabBar = ({ active }: { active: 'collection' | 'scan' | 'settings' }) => (
  <div className="tabbar">
    <nav aria-label="Разделы">
      <a href="#/" className={`tab ${active === 'collection' ? 'on' : ''}`}>
        <LayoutGrid size={24} aria-hidden="true" />Коллекция
      </a>
      <a href="#/scan" className={`tab ${active === 'scan' ? 'on' : ''}`}>
        <ScanLine size={24} aria-hidden="true" />Аукцион
      </a>
      <a href="#/settings" className={`tab ${active === 'settings' ? 'on' : ''}`}>
        <Settings size={24} aria-hidden="true" />Настройки
      </a>
    </nav>
  </div>
);

/* ---------- photo picker ---------- */

export const PhotoPicker = ({
  photos, onChange, max = 8, emptyLabel = 'Главное фото предмета',
}: { photos: string[]; onChange: (p: string[]) => void; max?: number; emptyLabel?: string }) => {
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setBusy(true);
    setError('');
    try {
      const next = [...photos];
      for (const f of Array.from(files)) {
        if (next.length >= max) break;
        next.push(await fileToJpeg(f));
      }
      onChange(next);
    } catch {
      setError('Не удалось открыть фото. Попробуйте другое.');
    } finally {
      setBusy(false);
      if (camRef.current) camRef.current.value = '';
      if (galRef.current) galRef.current.value = '';
    }
  };

  return (
    <div className="stack">
      {photos[0] ? (
        <img className="photo-main" src={photos[0]} alt="Главное фото" />
      ) : (
        <button type="button" className="photo-drop" onClick={() => camRef.current?.click()}>
          <Camera size={36} aria-hidden="true" />
          {busy ? 'Загружаю фото…' : emptyLabel}
        </button>
      )}
      <div className="btn-row">
        <button type="button" className="btn" onClick={() => camRef.current?.click()} disabled={busy || photos.length >= max}>
          <Camera size={20} aria-hidden="true" />Снять фото
        </button>
        <button type="button" className="btn ghost" onClick={() => galRef.current?.click()} disabled={busy || photos.length >= max}>
          <ImagePlus size={20} aria-hidden="true" />Из галереи
        </button>
      </div>
      {photos.length > 0 && (
        <div className="row">
          <div className="photo-strip">
            {photos.map((p, i) => (
              <div className="ph" key={i}>
                <button type="button" style={{ padding: 0, border: 0, background: 'none' }} aria-label="Сделать главным фото"
                  onClick={() => onChange([p, ...photos.filter((_, j) => j !== i)])}>
                  <img src={p} alt="" className={i === 0 ? 'sel' : ''} />
                </button>
                <button type="button" className="x" aria-label="Убрать фото" onClick={() => onChange(photos.filter((_, j) => j !== i))}>
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
            {photos.length < max && (
              <button type="button" className="add" aria-label="Добавить ещё фото" onClick={() => galRef.current?.click()}>
                <Plus size={20} aria-hidden="true" />
              </button>
            )}
          </div>
          <span className="small muted">Фото клейм и деталей помогают ИИ</span>
        </div>
      )}
      {error && <div className="notice bad">{error}</div>}
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="sr" onChange={(e) => add(e.target.files)} />
      <input ref={galRef} type="file" accept="image/*" multiple className="sr" onChange={(e) => add(e.target.files)} />
    </div>
  );
};

/* ---------- voice dictation (where the phone's browser supports it) ---------- */

const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
export const canDictate = Boolean(SR);

export const MicButton = ({ onText, className = 'round ghost' }: { onText: (t: string) => void; className?: string }) => {
  const [on, setOn] = useState(false);
  const recRef = useRef<any>(null);
  if (!SR) return null;
  const toggle = () => {
    if (on) {
      recRef.current?.stop();
      return;
    }
    const rec = new SR();
    rec.lang = 'ru-RU';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      const t = Array.from(e.results).map((r: any) => r[0].transcript).join(' ');
      if (t) onText(t);
    };
    rec.onend = () => setOn(false);
    rec.onerror = () => setOn(false);
    recRef.current = rec;
    setOn(true);
    rec.start();
  };
  return (
    <button type="button" className={`${className} ${on ? 'listening' : ''}`} onClick={toggle}
      aria-label={on ? 'Остановить запись' : 'Сказать голосом'}>
      <Mic size={20} aria-hidden="true" />
    </button>
  );
};

/* ---------- sources ---------- */

export const SourceLinks = ({ sources }: { sources: Source[] }) =>
  sources.length ? (
    <div className="sources">
      <span className="muted">Источники:</span>
      {sources.map((s) => (
        <a key={s.uri} href={s.uri} target="_blank" rel="noopener noreferrer">{s.title}</a>
      ))}
    </div>
  ) : null;

/* ---------- chat ---------- */

export const ChatBox = ({
  title, messages, suggestions, onAsk, busy, error,
}: {
  title: string;
  messages: ChatMsg[];
  suggestions: string[];
  onAsk: (q: string) => void;
  busy: boolean;
  error: string;
}) => {
  const [q, setQ] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length || busy) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, busy]);
  const send = (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    onAsk(t);
    setQ('');
  };
  return (
    <section className="chat" aria-label={title}>
      <div className="row" style={{ gap: 8 }}>
        <Sparkles size={18} color="var(--brass)" aria-hidden="true" />
        <h2 style={{ fontSize: 16, fontWeight: 600 }}>{title}</h2>
      </div>
      {messages.map((m, i) => (
        <div key={i} className={`bubble ${m.role}`}>
          {m.text}
          {m.role === 'model' && m.sources && m.sources.length > 0 && (
            <div className="src">
              {m.sources.slice(0, 3).map((s) => (
                <a key={s.uri} href={s.uri} target="_blank" rel="noopener noreferrer">{s.title}</a>
              ))}
            </div>
          )}
        </div>
      ))}
      {busy && <div className="bubble model muted">Думаю<span className="dots" /></div>}
      {error && <div className="notice bad">{error}</div>}
      {!busy && messages.length === 0 && (
        <div className="suggest-chips">
          {suggestions.map((s) => (
            <button type="button" key={s} onClick={() => send(s)}>{s}</button>
          ))}
        </div>
      )}
      <div ref={endRef} />
      <div className="composer">
        <label className="sr" htmlFor={`q-${title}`}>{title}</label>
        <textarea id={`q-${title}`} rows={1} value={q} placeholder="Спросите что угодно…"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send(q);
            }
          }} />
        {q.trim() || !canDictate ? (
          <button type="button" className="round" aria-label="Отправить" onClick={() => send(q)} disabled={busy || !q.trim()}>
            <Send size={20} aria-hidden="true" />
          </button>
        ) : (
          <MicButton onText={(t) => send(t)} className="round" />
        )}
      </div>
    </section>
  );
};
