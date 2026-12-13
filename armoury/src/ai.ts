// All AI calls go straight from the phone to Google's Gemini API, using the key
// the user typed in Settings. Every call can search the web (Google Search grounding).
import { GoogleGenAI } from '@google/genai';
import type { ChatMsg, IdentifyResult, Item, ItemFields, LotResult, Source, Verdict } from './types';
import { emptyFields } from './types';
import { getApiKey, getModel } from './db';
import { dataUrlParts } from './image';

export class NoKeyError extends Error {}

const SYSTEM = `Ты — опытный эксперт по антикварному холодному оружию (сабли, шашки, мечи, кинжалы, штыки, ножи XVII–XX веков), помощник коллекционера.
Всегда отвечай по-русски, простым и понятным языком: собеседнику около 60 лет, он не любит жаргон.
Пользуйся поиском в интернете, чтобы проверить факты, цены и похожие лоты на аукционах.
Если не уверен — так и скажи. Никогда не выдумывай клейма, даты, цены или источники.
Цены называй в шекелях (₪), а при необходимости добавляй исходную валюту.`;

const client = () => {
  const key = getApiKey();
  if (!key) throw new NoKeyError('no key');
  return new GoogleGenAI({ apiKey: key });
};

const imagePart = (dataUrl: string) => {
  const { mimeType, data } = dataUrlParts(dataUrl);
  return { inlineData: { mimeType, data } };
};

const sourcesOf = (res: any): Source[] => {
  const chunks = res?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const seen = new Set<string>();
  const out: Source[] = [];
  for (const c of chunks) {
    const uri = c?.web?.uri;
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      out.push({ uri, title: c.web.title || new URL(uri).hostname });
    }
  }
  return out.slice(0, 6);
};

const extractJson = (text: string): any => {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start < 0 || end < 0) throw new Error('Ответ ИИ не удалось прочитать');
  return JSON.parse(body.slice(start, end + 1));
};

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v));
const toFields = (o: any): ItemFields => ({
  ...emptyFields(),
  name: str(o?.name), type: str(o?.type), country: str(o?.country), years: str(o?.years),
  maker: str(o?.maker), bladeLength: str(o?.bladeLength), description: str(o?.description),
});

const FIELDS_SPEC = `{"name": "полное название по-русски", "type": "одно из: Шашка, Сабля, Меч, Палаш, Шпага, Кинжал, Кортик, Нож, Штык, Другое", "country": "страна или регион", "years": "годы изготовления, например 1881–1910", "maker": "мастер, фабрика или арсенал, если известно", "bladeLength": "типичная длина клинка, например около 88 см", "description": "2–4 предложения: что это, кто и когда этим пользовался, чем интересно для коллекции"}`;

/** Add-a-piece: identify the piece from its photos and name, with a web search. */
export async function identifyItem(name: string, photos: string[]): Promise<IdentifyResult> {
  const prompt = `Коллекционер добавляет предмет в коллекцию. Он назвал его так: «${name || 'без названия'}». Фото приложены (если есть).
Найди в интернете, что это за предмет, и предложи данные для карточки.
Верни ТОЛЬКО JSON без пояснений в таком виде:
{"found": true или false, "match": ${FIELDS_SPEC}, "alternatives": [до двух других возможных вариантов в том же виде]}
Если уверенного совпадения нет, поставь "found": false, "match": null и всё равно дай до двух вариантов, если они есть.`;
  const res = await client().models.generateContent({
    model: getModel(),
    contents: [{ role: 'user', parts: [...photos.slice(0, 4).map(imagePart), { text: prompt }] }],
    config: { systemInstruction: SYSTEM, tools: [{ googleSearch: {} }] },
  });
  const json = extractJson(res.text || '');
  const match = json.match ? toFields(json.match) : null;
  return {
    found: Boolean(json.found && match && match.name),
    match: match && match.name ? match : null,
    alternatives: (Array.isArray(json.alternatives) ? json.alternatives : []).map(toFields).filter((f: ItemFields) => f.name),
    sources: sourcesOf(res),
  };
}

const itemContext = (it: Item) =>
  `Предмет из коллекции: ${it.name}. Тип: ${it.type || '—'}. Страна: ${it.country || '—'}. Годы: ${it.years || '—'}. ` +
  `Изготовитель: ${it.maker || '—'}. Клинок: ${it.bladeLength || '—'}. Состояние: ${it.condition || '—'}. ` +
  `Куплен за: ${it.pricePaid ? it.pricePaid + ' ₪' : '—'}. Где куплен: ${it.purchasedFrom || '—'}. ` +
  `Описание: ${it.description || '—'}. Заметки владельца: ${it.notes || '—'}.`;

const toContents = (history: ChatMsg[]) =>
  history.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));

/** Chat about one piece of the collection. */
export async function askAboutItem(item: Item, history: ChatMsg[], question: string, extraPhoto?: string): Promise<ChatMsg> {
  const first = {
    role: 'user' as const,
    parts: [
      ...item.photos.slice(0, 3).map(imagePart),
      { text: `${itemContext(item)}\nОтвечай на вопросы владельца об этом предмете. Коротко, по делу, 3–8 предложений, если не просят подробнее.` },
    ],
  };
  const res = await client().models.generateContent({
    model: getModel(),
    contents: [
      first,
      { role: 'model', parts: [{ text: 'Понял. Задавайте вопросы об этом предмете.' }] },
      ...toContents(history),
      { role: 'user', parts: [...(extraPhoto ? [imagePart(extraPhoto)] : []), { text: question }] },
    ],
    config: { systemInstruction: SYSTEM, tools: [{ googleSearch: {} }] },
  });
  return { role: 'model', text: (res.text || '').trim() || 'Не удалось получить ответ.', sources: sourcesOf(res) };
}

const collectionSummary = (items: Item[]) =>
  items.length
    ? items.slice(0, 60).map((i) => `- ${i.name} (${[i.country, i.years].filter(Boolean).join(', ')})`).join('\n')
    : '(коллекция пока пуста)';

/** Auction: identify a lot from photos and judge the price. */
export async function appraiseLot(photos: string[], price: string, items: Item[]): Promise<LotResult> {
  const prompt = `Коллекционер на аукционе сфотографировал лот. ${price ? `Цена лота или эстимейт: ${price} ₪.` : 'Цена лота не указана.'}
Его коллекция сейчас:
${collectionSummary(items)}

1) Определи предмет. 2) Найди в интернете, за сколько продавались похожие предметы (аукционы, дилеры) за последние годы. 3) Оцени, стоит ли брать по этой цене, учитывая и то, есть ли похожее в коллекции. 4) Дай 3 вещи, которые надо проверить вживую перед ставкой.
Верни ТОЛЬКО JSON без пояснений:
{"fields": ${FIELDS_SPEC}, "confidence": "насколько уверено определение: высокая, средняя или низкая", "priceRange": "диапазон цен похожих продаж в ₪, например 3 000–5 500 ₪, или пустая строка если не нашёл", "verdict": "good если цена ниже рынка, fair если в рынке, high если дороже рынка, unknown если цены нет или данных мало", "verdictText": "1–3 простых предложения с советом", "checks": ["что проверить 1", "что проверить 2", "что проверить 3"]}`;
  const res = await client().models.generateContent({
    model: getModel(),
    contents: [{ role: 'user', parts: [...photos.slice(0, 4).map(imagePart), { text: prompt }] }],
    config: { systemInstruction: SYSTEM, tools: [{ googleSearch: {} }] },
  });
  const j = extractJson(res.text || '');
  const verdict: Verdict = ['good', 'fair', 'high'].includes(j.verdict) ? j.verdict : 'unknown';
  return {
    fields: toFields(j.fields),
    confidence: str(j.confidence),
    priceRange: str(j.priceRange),
    verdict,
    verdictText: str(j.verdictText),
    checks: (Array.isArray(j.checks) ? j.checks : []).map(str).filter(Boolean).slice(0, 5),
    sources: sourcesOf(res),
  };
}

/** Follow-up questions about a lot at the auction. */
export async function askAboutLot(lot: LotResult, photos: string[], price: string, history: ChatMsg[], question: string): Promise<ChatMsg> {
  const ctx = `Лот на аукционе: ${lot.fields.name} (${lot.fields.country}, ${lot.fields.years}). Цена лота: ${price || 'не указана'} ₪. ` +
    `Похожие продавались за: ${lot.priceRange || 'неизвестно'}. Твоя оценка: ${lot.verdictText}`;
  const res = await client().models.generateContent({
    model: getModel(),
    contents: [
      { role: 'user', parts: [...photos.slice(0, 3).map(imagePart), { text: ctx + '\nОтвечай на вопросы коллекционера об этом лоте коротко и по делу.' }] },
      { role: 'model', parts: [{ text: 'Понял. Спрашивайте.' }] },
      ...toContents(history),
      { role: 'user', parts: [{ text: question }] },
    ],
    config: { systemInstruction: SYSTEM, tools: [{ googleSearch: {} }] },
  });
  return { role: 'model', text: (res.text || '').trim() || 'Не удалось получить ответ.', sources: sourcesOf(res) };
}

/** Turns an API error into a short Russian message. */
export const errorText = (e: unknown): string => {
  if (e instanceof NoKeyError) return 'Сначала добавьте ключ ИИ в настройках.';
  const msg = String((e as any)?.message || e);
  if (/API key not valid|API_KEY_INVALID|401|403/i.test(msg)) return 'Ключ ИИ не подходит. Проверьте его в настройках.';
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(msg)) return 'Слишком много запросов. Подождите минуту и попробуйте снова.';
  if (/not found|404/i.test(msg) && /model/i.test(msg)) return 'Модель ИИ не найдена. Проверьте название модели в настройках.';
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return 'Нет связи с интернетом.';
  if (/прочитать/.test(msg)) return 'ИИ ответил непонятно. Попробуйте ещё раз.';
  return 'Что-то пошло не так. Попробуйте ещё раз.';
};
