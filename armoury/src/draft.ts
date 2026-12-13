// Hands a half-made piece from one screen to the next (for example from the
// auction scan to "add to collection") without putting photos in the URL.
import type { Item, ItemFields, Source } from './types';
import { newId } from './db';

export interface Draft {
  name: string;
  photos: string[];
  fields?: ItemFields;
  sources?: Source[];
  pricePaid?: string;
  estimate?: string;
  purchasedFrom?: string;
}

let draft: Draft | null = null;
export const setDraft = (d: Draft | null) => { draft = d; };
export const takeDraft = (): Draft | null => { const d = draft; draft = null; return d; };

export const blankItem = (): Item => ({
  id: newId(), name: '', type: '', country: '', years: '', maker: '', bladeLength: '', description: '',
  condition: '', pricePaid: '', purchasedFrom: '', estimate: '', notes: '',
  photos: [], sources: [], chat: [], createdAt: Date.now(), updatedAt: Date.now(),
});
