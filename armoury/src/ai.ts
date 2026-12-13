// All AI calls go to Claude through the Claude page runtime, on the viewer's own
// Claude account. No key is needed. Claude answers from its own knowledge
// (it cannot browse the web), so prices are estimates and the prompts say so.
import type { ChatMsg, IdentifyResult, Item, ItemFields, LotResult, Verdict } from './types';
import { emptyFields } from './types';
import { getSample } from './claude';

export class NoAiError extends Error {}

const SYSTEM = `Ты — опытный эксперт по антикварному холодному оружию (сабли, шашки, мечи, кинжалы, штыки, ножи XVII–XX веков), помощник коллекционера.
Всегда отвечай по-русски, простым и понятным языком: собеседнику около 60 лет, он не любит жаргон.
Опирайся на свои знания об истории, клеймах, аукционных ценах и типичных подделках. Доступа к интернету у тебя нет, поэтому цены называй как ориентир и честно говори, если данных мало.
Если не уверен — так и скажи. Никогда не выдумывай клейма, даты, цены или источники.
Цены называй в шекелях (₪), а при необходимости добавляй исходную валюту.
Пиши обычным текстом без Markdown: без звёздочек, решёток и таблиц.`;

const sampler = async () => {
  const s = await getSample();
  if (!s) throw new NoAiError('no ai');
  return s;
};

const dataUrlToBlob = (dataUrl: string): Blob => {
  const [head, data] = dataUrl.split(',');
  const mime = head.match(/data:(.*?);/)?.[1] || 'image/jpeg';
  const bin = atob(data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
};

/** Up to `n` photos as Blobs, if this view may send images to Claude. */
const imagesFor = async (s: any, photos: string[], n: number): Promise<Blob[] | undefined> => {
  if (!photos.length) return undefined;
  const lim = await s.limits().catch(() => null);
  if (!lim?.images) return undefined;
  return photos.slice(0, Math.min(n, lim.images.maxCount || n)).map(dataUrlToBlob);
};

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v));
const toFields = (o: any): ItemFields => ({
  ...emptyFields(),
  name: str(o?.name), type: str(o?.type), country: str(o?.country), years: str(o?.years),
  maker: str(o?.maker), bladeLength: str(o?.bladeLength), description: str(o?.description),
});

const FIELDS_SPEC = `{"name": "полное название по-русски", "type": "одно из: Шашка, Сабля, Меч, Палаш, Шпага, Кинжал, Кортик, Нож, Штык, Другое", "country": "страна или регион", "years": "годы изготовления, например 1881–1910", "maker": "мастер, фабрика или арсенал, если известно", "bladeLength": "типичная длина клинка, например около 88 см", "description": "2–4 предложения: что это, кто и когда этим пользовался, чем интересно для коллекции"}`;

/** Add-a-piece: identify the piece from its photos and name. */
export async function identifyItem(name: string, photos: string[]): Promise<IdentifyResult> {
  const s = await sampler();
  const images = await imagesFor(s, photos, 4);
  const prompt = `${SYSTEM}

Коллекционер добавляет предмет в коллекцию. Он назвал его так: «${name || 'без названия'}». ${images ? `Приложено фото: ${images.length}.` : 'Фото нет.'}
Определи, что это за предмет, и предложи данные для карточки.
Верни ТОЛЬКО JSON без пояснений в таком виде:
{"found": true или false, "match": ${FIELDS_SPEC}, "alternatives": [до двух других возможных вариантов в том же виде]}
Если уверенного совпадения нет, поставь "found": false, "match": null и всё равно дай до двух вариантов, если они есть.`;
  const json: any = await s.json(prompt, { images });
  const match = json?.match ? toFields(json.match) : null;
  return {
    found: Boolean(json?.found && match && match.name),
    match: match && match.name ? match : null,
    alternatives: (Array.isArray(json?.alternatives) ? json.alternatives : []).map(toFields).filter((f: ItemFields) => f.name),
    sources: [],
  };
}

const itemContext = (it: Item) =>
  `Предмет из коллекции: ${it.name}. Тип: ${it.type || '—'}. Страна: ${it.country || '—'}. Годы: ${it.years || '—'}. ` +
  `Изготовитель: ${it.maker || '—'}. Клинок: ${it.bladeLength || '—'}. Состояние: ${it.condition || '—'}. ` +
  `Куплен за: ${it.pricePaid ? it.pricePaid + ' ₪' : '—'}. Где куплен: ${it.purchasedFrom || '—'}. ` +
  `Описание: ${it.description || '—'}. Заметки владельца: ${it.notes || '—'}.`;

/** The last turns of a chat, so long conversations stay small. */
const turns = (history: ChatMsg[]) =>
  history.slice(-16).map((m) => ({ role: m.role === 'model' ? 'assistant' : 'user', content: m.text || '…' }));

const chat = async (intro: string, photos: string[], history: ChatMsg[], question: string): Promise<ChatMsg> => {
  const s = await sampler();
  const images = await imagesFor(s, photos, 3);
  const { text } = await s(
    [{ role: 'user', content: `${SYSTEM}\n\n${intro}${images ? `\nК вопросу приложены фото предмета (${images.length}).` : ''}` }, ...turns(history), { role: 'user', content: question }],
    { images, cache: false },
  );
  return { role: 'model', text: String(text || '').trim() || 'Не удалось получить ответ.' };
};

/** Chat about one piece of the collection. */
export const askAboutItem = (item: Item, history: ChatMsg[], question: string) =>
  chat(`${itemContext(item)}\nОтвечай на вопросы владельца об этом предмете. Коротко, по делу, 3–8 предложений, если не просят подробнее.`,
    item.photos, history, question);

const collectionSummary = (items: Item[]) =>
  items.length
    ? items.slice(0, 60).map((i) => `- ${i.name} (${[i.country, i.years].filter(Boolean).join(', ')})`).join('\n')
    : '(коллекция пока пуста)';

/** Auction: identify a lot from photos and judge the price. */
export async function appraiseLot(photos: string[], price: string, items: Item[]): Promise<LotResult> {
  const s = await sampler();
  const images = await imagesFor(s, photos, 4);
  const prompt = `${SYSTEM}

Коллекционер на аукционе сфотографировал лот (фото приложены). ${price ? `Цена лота или эстимейт: ${price} ₪.` : 'Цена лота не указана.'}
Его коллекция сейчас:
${collectionSummary(items)}

1) Определи предмет. 2) Вспомни, за сколько обычно продаются похожие предметы на аукционах и у дилеров в последние годы. 3) Оцени, стоит ли брать по этой цене, учитывая и то, есть ли похожее в коллекции. 4) Дай 3 вещи, которые надо проверить вживую перед ставкой.
Верни ТОЛЬКО JSON без пояснений:
{"fields": ${FIELDS_SPEC}, "confidence": "насколько уверено определение: высокая, средняя или низкая", "priceRange": "примерный диапазон цен похожих продаж в ₪, например 3 000–5 500 ₪, или пустая строка если не знаешь", "verdict": "good если цена ниже рынка, fair если в рынке, high если дороже рынка, unknown если цены нет или данных мало", "verdictText": "1–3 простых предложения с советом", "checks": ["что проверить 1", "что проверить 2", "что проверить 3"]}`;
  const j: any = await s.json(prompt, { images });
  const verdict: Verdict = ['good', 'fair', 'high'].includes(j?.verdict) ? j.verdict : 'unknown';
  return {
    fields: toFields(j?.fields),
    confidence: str(j?.confidence),
    priceRange: str(j?.priceRange),
    verdict,
    verdictText: str(j?.verdictText),
    checks: (Array.isArray(j?.checks) ? j.checks : []).map(str).filter(Boolean).slice(0, 5),
    sources: [],
  };
}

/** Follow-up questions about a lot at the auction. */
export const askAboutLot = (lot: LotResult, photos: string[], price: string, history: ChatMsg[], question: string) =>
  chat(`Лот на аукционе: ${lot.fields.name} (${lot.fields.country}, ${lot.fields.years}). Цена лота: ${price || 'не указана'} ₪. ` +
    `Похожие продаются примерно за: ${lot.priceRange || 'неизвестно'}. Твоя оценка: ${lot.verdictText}\n` +
    'Отвечай на вопросы коллекционера об этом лоте коротко и по делу.', photos, history, question);

/** Turns an AI error into a short Russian message. */
export const errorText = (e: unknown): string => {
  if (e instanceof NoAiError) return 'ИИ доступен, только когда приложение открыто в Claude. Откройте ссылку и войдите в свой аккаунт Claude.';
  const code = String((e as any)?.code || '');
  switch (code) {
    case 'not_granted': return 'Вы не разрешили приложению пользоваться Claude. Разрешение можно дать в меню приложения (Permissions) и попробовать снова.';
    case 'sampling_disabled': return 'Для этого аккаунта Claude недоступен.';
    case 'rate_limited': return 'Слишком много запросов или исчерпан лимит Claude. Подождите немного и попробуйте снова.';
    case 'session_expired': return 'Нужно заново войти в Claude.';
    case 'image_rejected': return 'Это фото не подошло. Попробуйте другое.';
    case 'refused': return 'ИИ не смог ответить на этот вопрос. Попробуйте сформулировать иначе.';
    case 'invalid_json': return 'ИИ ответил непонятно. Попробуйте ещё раз.';
    case 'cancelled': return 'Запрос отменён.';
    default: return 'Что-то пошло не так. Попробуйте ещё раз.';
  }
};
