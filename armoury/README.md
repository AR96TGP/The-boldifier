# Оружейная (Armoury)

A phone app for keeping a collection of antique blades, in Russian.

- **Collection:** starts empty. Add a piece with photos and a name; the AI searches the web and suggests the details, or you type them in by hand.
- **Ask the AI:** every piece has its own chat (history, value, care, fakes). Answers come with web sources.
- **Auction:** photograph a lot, type its price, and the AI identifies it, compares the price with similar sales and lists what to check in person.
- **Data stays on the phone** (IndexedDB). Settings has a backup to a JSON file and a restore.

## Where it lives

It is published as a Claude page (artifact): open the link, sign in to Claude, and it works. Share it from the page's Share menu.

- **AI** runs on the viewer's own Claude account through the page's `sample` capability, with photos. No key is needed. Claude answers from its own knowledge (no web search), so prices are a guide.
- **Collection** is kept in the viewer's browser (IndexedDB), per device.
- **Voice input** and **saving a backup file** use Claude's `dictation` and `downloads` capabilities, which Claude offers only to people in the owner's organization. Restoring from a backup file works for everyone.

## Build and publish

```
cd armoury
npm install
npm run build    # dist/index.html: one self-contained page (JS and CSS inlined)
```

Publish `dist/index.html` as the artifact's `index.html`, with capabilities `{"sample": {"images": true}, "dictation": {}, "downloads": true}`.
Opened outside Claude (`npm run dev`), the app works without AI, voice or backup download.
