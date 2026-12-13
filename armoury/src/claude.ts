// Bridge to the Claude page runtime. When the app is opened as a Claude page,
// `window.claude.use(name)` gives access to Claude's AI, dictation and downloads.
// Anywhere else (a plain browser tab) these resolve to null and the app still works,
// just without those features.

type Use = (name: string) => Promise<any>;

const runtime = (): { use: Use } | null => (window as any).claude ?? null;

const cache = new Map<string, Promise<any>>();

export const useCap = <T = any>(name: string): Promise<T | null> => {
  if (!cache.has(name)) {
    const r = runtime();
    cache.set(name, r ? r.use(name).catch(() => null) : Promise.resolve(null));
  }
  return cache.get(name)!;
};

export const getSample = () => useCap<any>('sample');
export const getDictation = () => useCap<any>('dictation');
export const getDownloads = () => useCap<any>('downloads');

/** Resolves true/false once we know whether Claude's AI is available here. */
export const aiAvailable = async () => Boolean(await getSample());
