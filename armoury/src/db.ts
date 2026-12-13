// The collection lives only on this phone, in the browser's IndexedDB.
import { createStore, get, set, del, values, clear } from 'idb-keyval';
import type { Item } from './types';

const store = createStore('armoury', 'items');

export const listItems = async (): Promise<Item[]> => {
  const all = (await values(store)) as Item[];
  return all.sort((a, b) => b.createdAt - a.createdAt);
};

export const getItem = (id: string) => get<Item>(id, store);
export const saveItem = (item: Item) => set(item.id, { ...item, updatedAt: Date.now() }, store);
export const deleteItem = (id: string) => del(id, store);

export const newId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** Backup: the whole collection, photos included, as one JSON file. */
export const exportBackup = async (): Promise<Blob> => {
  const items = await listItems();
  return new Blob([JSON.stringify({ app: 'armoury', version: 1, items })], { type: 'application/json' });
};

export const importBackup = async (file: File, replace: boolean): Promise<number> => {
  const data = JSON.parse(await file.text());
  const items: Item[] = Array.isArray(data?.items) ? data.items : [];
  if (replace) await clear(store);
  for (const it of items) if (it && it.id) await set(it.id, it, store);
  return items.length;
};

// Settings are small, so they live in localStorage.
const KEY = 'armoury.geminiKey';
const MODEL = 'armoury.model';
export const DEFAULT_MODEL = 'gemini-flash-latest';
export const getApiKey = () => localStorage.getItem(KEY) || '';
export const setApiKey = (k: string) => localStorage.setItem(KEY, k.trim());
export const getModel = () => localStorage.getItem(MODEL) || DEFAULT_MODEL;
export const setModel = (m: string) =>
  m.trim() ? localStorage.setItem(MODEL, m.trim()) : localStorage.removeItem(MODEL);
