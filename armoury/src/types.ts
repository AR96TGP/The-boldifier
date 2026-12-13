export interface Source {
  title: string;
  uri: string;
}

export interface ChatMsg {
  role: 'user' | 'model';
  text: string;
  sources?: Source[];
}

/** The descriptive fields of a piece, as the AI suggests them or the user types them. */
export interface ItemFields {
  name: string;
  type: string;
  country: string;
  years: string;
  maker: string;
  bladeLength: string;
  description: string;
}

export interface Item extends ItemFields {
  id: string;
  condition: string;
  pricePaid: string;
  purchasedFrom: string;
  estimate: string;
  notes: string;
  /** JPEG data URLs, first one is the main photo. */
  photos: string[];
  sources: Source[];
  chat: ChatMsg[];
  createdAt: number;
  updatedAt: number;
}

export interface IdentifyResult {
  found: boolean;
  match: ItemFields | null;
  alternatives: ItemFields[];
  sources: Source[];
}

export type Verdict = 'good' | 'fair' | 'high' | 'unknown';

export interface LotResult {
  fields: ItemFields;
  confidence: string;
  priceRange: string;
  verdict: Verdict;
  verdictText: string;
  checks: string[];
  sources: Source[];
}

export const TYPES = ['Шашка', 'Сабля', 'Меч', 'Палаш', 'Шпага', 'Кинжал', 'Кортик', 'Нож', 'Штык', 'Другое'];
export const CONDITIONS = ['Отличное', 'Хорошее', 'Среднее', 'Плохое'];

export const emptyFields = (): ItemFields => ({
  name: '', type: '', country: '', years: '', maker: '', bladeLength: '', description: '',
});
