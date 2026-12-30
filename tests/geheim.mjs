// Geheimnisse: 117 Einträge, Bild, Klang, Bewegung und Teilchen vorhanden, Lage quer und hoch, Funde und Erfolge im Fortschritt
globalThis.localStorage = { m: new Map(), getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }, setItem(k, v) { this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); } };
globalThis.location = { search: '', origin: '', pathname: '/' }; globalThis.sessionStorage = globalThis.localStorage;
import { readFileSync, readdirSync } from 'node:fs';
import { GEHEIMES, GEHEIM_IDS, GEHEIM_ZAHL, geheim, gefunden } from '../js/data/geheim.js';
import { GEHEIM } from '../js/art/geheim.js';
import { BIT } from '../js/art/fx-art.js';
import { MAPS, MAP_ORDER } from '../js/data/maps.js';
import { SFX_KEYS } from '../js/app/audio.js';
import { mergeProgress } from '../js/app/abgleich.js';
import { funde, hat } from '../js/app/vitrine.js';
import * as B from '../js/gfx/blick.js';
const { orte, BEWEGUNGEN } = await import('../js/gfx/geheim.js'), { store, ACH, checkAch } = await import('../js/app/store.js');
let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 25) console.log('FEHLER', ...a); }, cl = x => JSON.parse(JSON.stringify(x));

// 1. Tafel: jede Karte drei, alles da, was sie nennen
ok(GEHEIM_ZAHL === 117 && MAP_ORDER.length === 39 && Object.keys(GEHEIMES).length === 39, 'Zahl', GEHEIM_ZAHL); const namen = new Set();
for (const k of MAP_ORDER) { ok(GEHEIMES[k] && GEHEIMES[k].length === 3, 'drei je Karte', k); GEHEIMES[k].forEach((o, i) => {
  const id = `${k}.${i}`; ok(GEHEIM[id], 'Bild fehlt', id); ok(SFX_KEYS.includes(o.w), 'Klang fehlt', id, o.w); ok(BEWEGUNGEN.includes(o.m), 'Bewegung fehlt', id, o.m); ok(BIT[o.t], 'Teilchen fehlt', id, o.t); ok(MAPS[k].block[o.b], 'Hindernis fehlt', id, o.b);
  ok(o.n.length < 28 && o.d.length > 15 && o.d.length < 80 && /[.!?]$/.test(o.d), 'Text', id, o.n.length, o.d.length); ok(!namen.has(o.n), 'Name doppelt', o.n); namen.add(o.n); ok(o.s >= 0.65 && o.s <= 0.95, 'Größe', id, o.s); ok(geheim(id) === o, 'Kennung', id); }); }
ok(Object.keys(GEHEIM).length === 117 && Object.keys(GEHEIM).every(k => GEHEIM_IDS.includes(k)), 'überzählige Bilder');

// 2. Lage, quer und hoch: im Feld, nicht auf dem Weg, nicht am Kuchen, nicht zu dicht beieinander
for (const t of [0, 1]) { B.setTurn(t); for (const k of MAP_ORDER) { const l = orte(k), P = B.paths(k); l.forEach((g, i) => {
  ok(g.x > 24 && g.x < B.FW - 24 && g.y > 24 && g.y < B.FH - 6, 'außerhalb', g.k, t ? 'hoch' : 'quer', Math.round(g.x), Math.round(g.y)); let d = 1e9; for (const p of P) for (let j = 0; j < p.xs.length; j += 3) d = Math.min(d, Math.hypot(p.xs[j] - g.x, p.ys[j] - g.y)); ok(d > 30, 'auf dem Weg', g.k, t ? 'hoch' : 'quer', Math.round(d));
  for (let j = 0; j < i; j++) ok(Math.hypot(g.x - l[j].x, g.y - l[j].y) > 56, 'zu dicht', g.k, l[j].k); }); } } B.setTurn(0);

// 3. Funde: zählen, abgleichen, Erfolge nur einmal
{ store.reset(); const p = store.p; ok(funde(p) === 0 && gefunden(p.fund, 'wiese') === 0 && gefunden(undefined, 'wiese') === 0, 'leer'); const gib = m => { for (const id of GEHEIM_IDS.slice(0, m)) p.fund[id] = 1; }, da = () => ACH.filter(a => /^ge\d$/.test(a[0]) && p.ach[a[0]]).length;
  const e0 = p.acorns; for (const [m, z] of [[9, 0], [10, 1], [35, 1], [36, 2], [71, 2], [72, 3], [116, 3], [117, 4]]) { gib(m); checkAch(); checkAch(); ok(da() === z, 'Erfolge bei', m, da()); ok(hat(p, 'k.rate') === m >= 36, 'Überraschungstorte bei', m); }
  ok(p.acorns - e0 === ACH.filter(a => /^ge\d$/.test(a[0])).reduce((s, a) => s + a[3], 0), 'Goldeicheln', p.acorns - e0); ok(gefunden(p.fund, 'labor') === 3, 'alle drei');
  store.reset(); const a = cl(store.p), b = cl(store.p), o = cl(store.p); GEHEIM_IDS.slice(0, 8).forEach(i => { a.fund[i] = 1; }); GEHEIM_IDS.slice(5, 12).forEach(i => { b.fund[i] = 1; }); const r = mergeProgress(o, a, b), q = mergeProgress(o, b, a); ok(funde(r) === 12 && funde(q) === 12, 'zwei Geräte', funde(r), funde(q)); }

// 4. Die Spielregeln wissen nichts davon
for (const f of readdirSync(new URL('../js/sim/', import.meta.url))) ok(!/geheim/i.test(readFileSync(new URL('../js/sim/' + f, import.meta.url), 'utf8')), 'Geheimnis in der Simulation', f);
console.log(bad ? `${bad} von ${n} Prüfungen fehlgeschlagen` : `Geheimnisse: ${n} Prüfungen in Ordnung`); process.exit(bad ? 1 : 0);
