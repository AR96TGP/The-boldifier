import { useEffect, useRef, useState } from 'react';
import { Download, Sparkles, Upload } from 'lucide-react';
import { exportBackup, importBackup } from '../db';
import { getDownloads } from '../claude';
import { TabBar } from '../ui';

const today = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const Settings = () => {
  const [msg, setMsg] = useState<{ cls: string; text: string } | null>(null);
  const [downloads, setDownloads] = useState<any>(undefined);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    getDownloads().then((d) => live && setDownloads(d));
    return () => {
      live = false;
    };
  }, []);

  const doExport = async () => {
    setMsg(null);
    try {
      const blob = await exportBackup();
      await downloads.save({ filename: `kollektsiya-${today()}.json`, data: blob });
      setMsg({ cls: 'good', text: 'Копия сохранена.' });
    } catch (e: any) {
      if (e?.code === 'declined') return;
      setMsg({ cls: 'bad', text: 'Не удалось сохранить копию. Попробуйте ещё раз или откройте приложение на компьютере.' });
    }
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
          <div className="row" style={{ gap: 8 }}><Sparkles size={20} color="var(--brass)" aria-hidden="true" /><h2 className="title-sm" style={{ fontSize: 20 }}>ИИ</h2></div>
          <p className="desc" style={{ margin: 0 }}>ИИ работает через ваш аккаунт Claude, ключ не нужен. В первый раз Claude спросит разрешение: нажмите «Разрешить».</p>
          <p className="small muted" style={{ margin: 0 }}>ИИ отвечает по своим знаниям и не ищет в интернете, поэтому цены — это ориентир, а не точная оценка.</p>
        </section>

        <section className="panel stack" style={{ gap: 12 }}>
          <h2 className="title-sm" style={{ fontSize: 20 }}>Резервная копия</h2>
          <p className="desc" style={{ margin: 0 }}>Коллекция хранится только на этом устройстве, в этом браузере. Время от времени сохраняйте копию, например в Google Диск или себе в почту.</p>
          {downloads ? (
            <button type="button" className="btn ghost" onClick={doExport}><Download size={20} aria-hidden="true" />Сохранить копию</button>
          ) : downloads === null ? (
            <p className="small muted" style={{ margin: 0 }}>В этом окне сохранить копию нельзя. Коллекция остаётся в этом браузере — не очищайте его данные.</p>
          ) : null}
          <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}><Upload size={20} aria-hidden="true" />Восстановить из копии</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr" onChange={(e) => doImport(e.target.files?.[0])} />
          {msg && <div className={`notice ${msg.cls}`}>{msg.text}</div>}
        </section>
      </div>
      <TabBar active="settings" />
    </>
  );
};
