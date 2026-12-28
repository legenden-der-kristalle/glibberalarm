// Skins: Zu jedem Turm gibt es genau einen, mit Namen, Text, sauberen Farbregeln und Platz im Bilderspeicher. Gekauft, geübt und getragen wird in tests/vitrine.mjs geprüft
import { SKIN } from '../js/art/skins.js'; import { LAUF, kleide } from '../js/art/skinlauf.js'; import { SKINS, SKINKLASSE, SKINPREIS } from '../js/data/vitrine.js'; import { TUERME } from '../js/app/vitrine.js';
import { BUYABLE, TOWERS } from '../js/data/towers.js'; import { KLASSEN } from '../js/data/schule.js'; import { verteile, LETZTE } from '../js/gfx/bilderplan.js'; import { readFileSync } from 'node:fs';
let n = 0, fehler = 0; const ok = (b, ...t) => { n++; if (!b) { fehler++; if (fehler < 40) console.log('FEHLER', ...t); } };
const FARBE = /^#[0-9a-f]{6}$/i, BILD = /^([nab]?[rsw]|[nab][rsw]m?|[nab]m|alle)$/, farben = v => (Array.isArray(v) ? v : [v]).every(c => FARBE.test(c)), gleich = (a, b) => [...a].sort().join() === [...b].sort().join();
ok(gleich(TUERME, BUYABLE), 'Türme in der Schule und im Laden'); ok(gleich(TUERME, Object.keys(SKIN)), 'gemalte Skins'); ok(gleich(TUERME, Object.keys(SKINS)), 'Texte'); ok(SKINKLASSE > 0 && SKINKLASSE <= KLASSEN.length && SKINPREIS > 0, 'Klasse und Preis');
const namen = new Set(), texte = new Set();
for (const k of TUERME) {
  const T = SKINS[k], S = SKIN[k]; ok(T.n && T.n.length <= 16 && !namen.has(T.n), k, 'Name', T.n); namen.add(T.n); ok(/^[A-ZÄÖÜ].*[.!?]$/.test(T.d) && T.d.length < 70 && !texte.has(T.d), k, 'Text', T.d); texte.add(T.d);
  const regeln = (f, wo) => { for (const [von, zu, o] of f) { ok(farben(von), k, wo, 'von', von); ok(zu === null || farben(zu) && (!Array.isArray(zu) || zu.length === 3), k, wo, 'zu', zu); if (o) for (const q in o) ok('rmuok'.includes(q) && Number.isFinite(o[q]), k, wo, q, o[q]); } };
  regeln(S.f, 'f'); ok(S.f.length || (S.zonen || []).length, k, 'ohne Farben');
  for (const z of S.zonen || []) { regeln(z.f, 'Zone'); for (const b in z.wo) { ok(BILD.test(b), k, 'Bild', b); for (const f of z.wo[b]) ok(f.length >= 4 && (f.length < 6 || f.length % 2 === 0) && f.every(Number.isFinite), k, 'Form', b, f); } }
  for (const m of S.malen || []) { ok(typeof m.m === 'function', k, 'malen'); for (const [von] of m.auf) ok(farben(von), k, 'auf', von); }
  ok(S.vorn || S.hinten || (S.malen || []).length, k, 'ohne Zubehör und Muster');
}
// Läufer bekommen andere Stiftfarben, ohne Skin bleibt der Stift, wie er ist
for (const k in LAUF) { ok(SKIN[k], 'Läufer ohne Skin', k); for (const f in LAUF[k].tausch || {}) ok(FARBE.test(f) && f === f.toLowerCase() && FARBE.test(LAUF[k].tausch[f]), k, 'tausch', f); const g = {}; kleide(g, k); ok(g.tausch === LAUF[k].tausch && !g.zub === !LAUF[k].zub, k, 'kleide'); }
{ const g = {}; kleide(g, 'igel'); ok(!Object.keys(g).length, 'Igel läuft nicht'); }
// In den Quellen der gezeichneten Läufer kommen die getauschten Farben auch vor
{ const Q = ['laeufer', 'fx-art'].map(f => readFileSync(new URL(`../js/art/${f}.js`, import.meta.url), 'utf8').toLowerCase()).join(''); for (const k in LAUF) for (const f in LAUF[k].tausch || {}) ok(Q.includes(f), k, 'Farbe gibt es nicht mehr', f); }
// Zu zweit, jede Person mit eigenen Skins und verschieden ausgebaut: Alles passt in den Bilderspeicher
for (const C of [396, 576]) for (const viele of [20, 40, 60, 72]) { const L = Array.from({ length: viele }, (_, i) => { const t = TUERME[i % TUERME.length], a = i % 3 === 1 ? 4 : 0, b = i % 3 === 2 ? 4 : 0, sk = i % 2; return { t, a, b, sk, n: 1, key: t + a + b + (sk ? '*' : '') + (i >= TUERME.length ? 'x' : '') }; }), P = verteile(L, C), sum = P.reduce((a, l) => a + l.f.length, 0); ok(sum <= C, 'Platz', C, viele, sum); ok(P.length === viele && P.every(l => l.f.length > 2), 'jeder bekommt Bilder', C, viele, Math.min(...P.map(l => l.f.length))); if (viele <= 40) ok(P.every(l => l.s < LETZTE), 'zu geizig', C, viele); }
console.log(`Skins: ${TUERME.length} Stück, ${n} Prüfungen, ${fehler} Fehler`); process.exit(fehler ? 1 : 0);
