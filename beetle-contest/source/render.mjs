// Renders the GLB from the reference camera views and builds side-by-side comparison sheets.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.dirname(new URL(import.meta.url).pathname);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(8765, r));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const K = 3; // render scale vs reference pixels
const views = process.argv.slice(2).length ? process.argv.slice(2) : ['side', 'front', 'back', 'q34'];
const dims = { side: [430, 210], front: [240, 210], back: [236, 210], q34: [326, 210], top: [520, 260] };
const extra = process.env.Q34 || 'az=38&el=14&d=7.5&fov=30';
for (const v of views) {
  const [w, h] = dims[v];
  const page = await browser.newPage({ viewport: { width: w * K, height: h * K } });
  page.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
  await page.goto(`http://localhost:8765/render.html?view=${v}&w=${w * K}&h=${h * K}&${extra}&model=${process.env.MODEL || 'out/beetle.glb'}&only=${process.env.ONLY || ''}`);
  await page.waitForFunction(() => window.DONE, null, { timeout: 120000 });
  await page.screenshot({ path: `${root}/out/r_${v}.png` });
  await page.close();
}
await browser.close(); server.close();
