// Folds the built JS and CSS into dist/index.html, so the app is one self-contained page
// (that is how it is published as a Claude page).
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('./dist/', import.meta.url);
let html = readFileSync(new URL('index.html', dir), 'utf8');
html = html.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>\s*/, (_, f) => {
  const js = readFileSync(new URL(f, dir), 'utf8').replace(/<\/script/gi, '<\\/script');
  // Run after <div id="root"> exists.
  html_js = `<script type="module">${js}</script>`;
  return '';
});
var html_js;
html = html.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/, (_, f) =>
  `<style>${readFileSync(new URL(f, dir), 'utf8')}</style>`);
const svg = readFileSync(new URL('icon.svg', dir));
html = html.replace('href="./icon.svg"', `href="data:image/svg+xml;base64,${svg.toString('base64')}"`);
html = html.replace('</body>', `${html_js}\n  </body>`);
writeFileSync(new URL('index.html', dir), html);
console.log('inlined', html.length, 'bytes');
