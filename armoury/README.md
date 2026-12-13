# Оружейная (Armoury)

A phone app for keeping a collection of antique blades, in Russian.

- **Collection:** starts empty. Add a piece with photos and a name; the AI searches the web and suggests the details, or you type them in by hand.
- **Ask the AI:** every piece has its own chat (history, value, care, fakes). Answers come with web sources.
- **Auction:** photograph a lot, type its price, and the AI identifies it, compares the price with similar sales and lists what to check in person.
- **Data stays on the phone** (IndexedDB). Settings has a backup to a JSON file and a restore.

## AI key

The app calls Google Gemini directly from the phone, with Google Search grounding. Nothing secret is in this repo: the key is typed into **Настройки** once and kept on that phone only.

Get a free key at https://aistudio.google.com/apikey (Create API key). The free tier is enough for one collector.

## Run and build

```
cd armoury
npm install
npm run dev      # http://localhost:3001
npm run build    # static site in armoury/dist
```

## Put it online

It's a static site. On Vercel: New Project → this repo → Root Directory `armoury` → Framework Vite → Deploy. Open the link on the phone and use "Add to Home Screen".
