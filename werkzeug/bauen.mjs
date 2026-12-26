// Vor jeder Veröffentlichung ausführen: node werkzeug/bauen.mjs
// Schreibt Fassungskennung (js/version.js) und Offline-Dateiliste (sw.js). Mit --pruefen wird nur kontrolliert.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
const root = new URL('..', import.meta.url).pathname, check = process.argv.includes('--pruefen');
const walk = d => readdirSync(join(root, d)).flatMap(f => { const p = join(d, f); return statSync(join(root, p)).isDirectory() ? walk(p) : [p]; });
const hash = l => { const h = createHash('sha256'); for (const f of l) { h.update(relative('.', f)); h.update(readFileSync(join(root, f))); } return h.digest('hex').slice(0, 8); };
const sim = [...walk('js/sim'), ...walk('js/data'), 'js/net/room.js'].sort(), num = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const out = {};
out['js/version.js'] = `// Erzeugt von werkzeug/bauen.mjs. Beide brauchen dieselbe Fassung, sonst rechnen die Geräte verschieden.\nexport const VERSION = '${num}-${hash(sim)}';\n`;
const old = readFileSync(join(root, 'js/version.js'), 'utf8'); if (!check) writeFileSync(join(root, 'js/version.js'), out['js/version.js']);
const files = ['index.html', 'manifest.webmanifest', ...walk('css'), ...walk('js'), ...walk('fonts').filter(f => f.endsWith('.woff2')), ...walk('img').filter(f => !f.includes('vorschau')), ...walk('vendor').filter(f => f.endsWith('.js'))].sort();
out['sw.js'] = `// Erzeugt von werkzeug/bauen.mjs. Hält das ganze Spiel offline bereit; neue Fassungen warten, bis die Seite neu geladen wird.
const NAME = 'glibberalarm-${hash(files)}';
const DATEIEN = ${JSON.stringify(['./', ...files.filter(f => f !== 'index.html')], null, 1).replace(/\n /g, '\n  ')};
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(DATEIEN.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('glibberalarm-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'weiter') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const seite = e.request.mode === 'navigate'; if (seite && !new URL('./', location).pathname.startsWith(u.pathname.replace(/index\\.html$/, ''))) return;
  e.respondWith(caches.open(NAME).then(c => c.match(seite ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
`;
if (check) { const bad = Object.keys(out).filter(f => (f === 'js/version.js' ? old : readFileSync(join(root, f), 'utf8')) !== out[f]); if (bad.length) { console.log('Veraltet, bitte node werkzeug/bauen.mjs ausführen:', bad.join(', ')); process.exit(1); } console.log('Fassung aktuell'); } else { writeFileSync(join(root, 'sw.js'), out['sw.js']); console.log(out['js/version.js'].split('\n')[1], files.length, 'Dateien'); }
