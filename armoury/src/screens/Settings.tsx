import { useRef, useState } from 'react';
import { Download, Eye, EyeOff, KeyRound, Upload } from 'lucide-react';
import { DEFAULT_MODEL, exportBackup, getApiKey, getModel, importBackup, setApiKey, setModel } from '../db';
import { TabBar } from '../ui';

export const Settings = () => {
  const [key, setKey] = useState(getApiKey());
  const [show, setShow] = useState(false);
  const [model, setM] = useState(getModel());
  const [msg, setMsg] = useState<{ cls: string; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const saveKey = () => {
    setApiKey(key);
    setModel(model.trim() || DEFAULT_MODEL);
    setMsg({ cls: 'good', text: key.trim() ? 'Сохранено. ИИ готов к работе.' : 'Ключ удалён.' });
  };

  const doExport = async () => {
    const blob = await exportBackup();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `kollektsiya-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const doImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const n = await importBackup(f, false);
      setMsg({ cls: 'good', text: `Восстановлено предметов: ${n}.` });
    } catch {
      setMsg({ cls: 'bad', text: 'Не удалось прочитать файл копии.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <>
      <div className="screen">
        <div>
          <div className="eyebrow">Оружейная</div>
          <h1 className="title">Настройки</h1>
        </div>

        <section className="panel stack" style={{ gap: 12 }}>
          <div className="row" style={{ gap: 8 }}><KeyRound size={20} color="var(--brass)" aria-hidden="true" /><h2 className="title-sm" style={{ fontSize: 20 }}>Ключ ИИ</h2></div>
          <p className="desc" style={{ margin: 0 }}>Чтобы ИИ искал информацию и отвечал на вопросы, нужен бесплатный ключ Google Gemini. Его нужно ввести один раз.</p>
          <ol className="steps">
            <li>Откройте <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--brass)' }}>aistudio.google.com/apikey</a> и войдите через Google.</li>
            <li>Нажмите «Create API key».</li>
            <li>Скопируйте ключ и вставьте его сюда.</li>
          </ol>
          <div className="row" style={{ gap: 8 }}>
            <label className="sr" htmlFor="key">Ключ</label>
            <input id="key" className="input" type={show ? 'text' : 'password'} value={key} onChange={(e) => setKey(e.target.value)}
              placeholder="AIza…" autoComplete="off" spellCheck={false} />
            <button type="button" className="icon-btn" aria-label={show ? 'Скрыть ключ' : 'Показать ключ'} onClick={() => setShow(!show)}>
              {show ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
            </button>
          </div>
          <details>
            <summary className="small muted">Дополнительно</summary>
            <label className="field" style={{ marginTop: 10 }}><span>Модель ИИ</span>
              <input className="input" value={model} onChange={(e) => setM(e.target.value)} placeholder={DEFAULT_MODEL} />
            </label>
          </details>
          <button type="button" className="btn" onClick={saveKey}>Сохранить</button>
          {msg && <div className={`notice ${msg.cls}`}>{msg.text}</div>}
          <p className="small muted" style={{ margin: 0 }}>Ключ хранится только на этом телефоне.</p>
        </section>

        <section className="panel stack" style={{ gap: 12 }}>
          <h2 className="title-sm" style={{ fontSize: 20 }}>Резервная копия</h2>
          <p className="desc" style={{ margin: 0 }}>Коллекция хранится только на этом телефоне. Время от времени сохраняйте копию, например в Google Диск или себе в почту.</p>
          <button type="button" className="btn ghost" onClick={doExport}><Download size={20} aria-hidden="true" />Сохранить копию</button>
          <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}><Upload size={20} aria-hidden="true" />Восстановить из копии</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr" onChange={(e) => doImport(e.target.files?.[0])} />
        </section>

        <section className="panel stack" style={{ gap: 12 }}>
          <h2 className="title-sm" style={{ fontSize: 20 }}>Значок на экране</h2>
          <ol className="steps">
            <li>iPhone: в Safari нажмите «Поделиться», затем «На экран Домой».</li>
            <li>Android: в Chrome нажмите ⋮, затем «Добавить на главный экран».</li>
          </ol>
        </section>
      </div>
      <TabBar active="settings" />
    </>
  );
};
