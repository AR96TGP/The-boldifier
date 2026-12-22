import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { defineConfig, type Plugin } from 'vite';

/** the number on the start page: raise it in package.json with every publish (1.2.0 shows as 1.2) */
const VERSION = (JSON.parse(readFileSync('package.json', 'utf8')).version as string).replace(/\.0$/, '');

/** writes the list of built files into sw.js, so the game works offline after one visit */
const offline = (): Plugin => ({
  name: 'offline-files',
  apply: 'build',
  closeBundle() {
    const files = (readdirSync('dist', { recursive: true, withFileTypes: true }) as { name: string; parentPath: string; isFile(): boolean }[])
      .filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`.replace(/^dist\/+/, '')).filter((f) => f !== 'sw.js' && f !== 'index.html' && f !== 'version.json').sort();
    const hash = createHash('sha1');
    for (const f of [...files, 'index.html']) hash.update(f).update(readFileSync(`dist/${f}`));
    writeFileSync('dist/version.json', JSON.stringify({ version: VERSION })); // never kept offline, so not in the list
    const sw = readFileSync('dist/sw.js', 'utf8');
    writeFileSync('dist/sw.js', sw.replace('/*FILES*/', ['./', ...files].map((f) => JSON.stringify(f)).join(', ')).replace('/*BUILD*/', hash.digest('hex').slice(0, 8)));
  },
});

export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(VERSION) },
  server: { port: 5173, host: '0.0.0.0' },
  plugins: [offline()],
});
