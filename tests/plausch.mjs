// Lebendige Türme: Gespräche und Sprüche vollständig, Auswahl und Platz der Sprechblasen, Launen ohne Spuren im Spielzustand
globalThis.localStorage = { m: new Map(), getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }, setItem(k, v) { this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); } };
globalThis.location = { search: '', origin: '', pathname: '/' }; globalThis.sessionStorage = globalThis.localStorage;
import { readFileSync, readdirSync } from 'node:fs';
import { PAARE, SPRUCH, ANTWORT, ZWILLING } from '../js/data/plausch.js';
import { BUYABLE, TOWERS } from '../js/data/towers.js';
const { auswahl, platz, lesen, Plausch, PAUSE, NAH } = await import('../js/app/plausch.js'), L = await import('../js/gfx/laune.js'), { TIME } = await import('../js/gfx/props.js'), { store } = await import('../js/app/store.js'), { BIT } = await import('../js/art/fx-art.js');
let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 25) console.log('FEHLER', ...a); };

// 1. Texte
const paare = new Set(PAARE.map(([a, b]) => [a, b].sort().join('+'))), zahl = {}; ok(paare.size >= 40 && paare.size === PAARE.length, 'mindestens 40 verschiedene Paare', paare.size, PAARE.length);
const text = (t, wo) => ok(typeof t === 'string' && t.length > 1 && t.length <= 66 && t === t.trim() && /[.!?…]$/.test(t) && !/["'<>&]|\.\.\.|  /.test(t), 'Text', wo, t, t.length);
for (const [a, b, ...t] of PAARE) { ok(BUYABLE.includes(a) && BUYABLE.includes(b) && a !== b, 'Turm gibt es nicht', a, b); ok(t.length >= 2 && t.length <= 4, 'Zahl der Sätze', a, b, t.length); t.forEach(x => text(x, a + '+' + b)); zahl[a] = (zahl[a] || 0) + 1; zahl[b] = (zahl[b] || 0) + 1; }
for (const k of BUYABLE) { ok(zahl[k] >= 2, 'zu wenige Gespräche', k, zahl[k]); ok(SPRUCH[k] && SPRUCH[k].length === 3 && new Set(SPRUCH[k]).size === 3, 'drei Sprüche', k); for (const t of SPRUCH[k] || []) text(t, k); }
ok(Object.keys(SPRUCH).length === BUYABLE.length, 'überzählige Sprüche'); ANTWORT.forEach(t => text(t, 'Antwort')); ZWILLING.forEach(z => z.forEach(t => text(t, 'Zwilling'))); const alle = [...PAARE.flatMap(p => p.slice(2)), ...Object.values(SPRUCH).flat()]; ok(!alle.some(t => /platsch|bumm!|krach|zack|peng/i.test(t)), 'Comicwort');
ok(!alle.some(t => /\b(Huberta|Mimi|Mähtilda|Oma Tick|Schnappi)\b.*\b(er|sein|seine|ihm|mein Junge)\b/.test(t)), 'Geschlecht'); ok(lesen('Mpf.') > 1.5 && lesen('x'.repeat(66)) < 6, 'Lesezeit');

// 2. Auswahl: Nachbarn zuerst, nichts Fremdes, Gehörtes zuletzt
const T = (id, t, x, y) => ({ id, t, x, y });
for (let i = 0; i < 300; i++) {
  const l = auswahl([T(1, 'igel', 100, 100), T(2, 'baer', 180, 100), T(3, 'mini', 120, 120), T(4, 'eule', 700, 500), T(5, 'maulwurf', 700 - NAH - 5, 500)]); ok(l.length > 0, 'leer');
  for (const k of l) { ok(k.wer.every(t => t.t !== 'mini') && k.text.length > 0, 'wer redet', k); if (k.id[0] === 'p' && /^p\d/.test(k.id)) { const p = PAARE[+k.id.slice(1)]; ok(p[0] === k.wer[0].t && p[1] === k.wer[1].t && Math.hypot(k.wer[0].x - k.wer[1].x, k.wer[0].y - k.wer[1].y) <= NAH, 'falsches Paar', k.id); } if (k.wer[0].t === 'eule') ok(k.wer[1] === k.wer[0] && k.text.length === 1, 'allein'); }
  const z = auswahl([T(1, 'igel', 100, 100), T(2, 'baer', 180, 100)], ['p0']); ok(z[0].id !== 'p0', 'Gehörtes kommt zuletzt');
}
ok(auswahl([]).length === 0 && auswahl([T(1, 'mini', 1, 1), T(2, 'phoenix', 2, 2)]).length === 0, 'niemand da'); { const z = auswahl([T(1, 'hase', 100, 100), T(2, 'hase', 150, 100)], ['hase0', 'hase1', 'hase2']); ok(z[0].id[0] === 'z' && z[0].wer[0] !== z[0].wer[1], 'Zwillinge'); }

// 3. Platz: nie über einem Hindernis, immer im Bild, Zipfel am Turm
let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (let i = 0; i < 4000; i++) { const X = r() * 800, Y = r() * 380, b = 80 + r() * 130, t = 30 + r() * 50, H = Array.from({ length: 6 }, () => { const x = r() * 700, y = r() * 330; return { left: x, top: y, right: x + 30 + r() * 120, bottom: y + 20 + r() * 80 }; }), p = platz(X, Y, Y + 60, b, t, [6, 6, 794, 384], H); if (!p) continue; const [x, y, u] = p; ok(x >= 5.99 && x + b <= 794.01 && y >= 5.99 && y + t <= 384.01 && !H.some(q => x < q.right && x + b > q.left && y < q.bottom && y + t > q.top) && X >= x + 16 && X <= x + b - 16 && (u ? y === Y + 60 : y === Y - t), 'Platz', p); }
ok(platz(400, 200, 260, 100, 40, [6, 6, 794, 384], [{ left: 0, top: 0, right: 800, bottom: 390 }]) === null, 'alles verdeckt');

// 4. Regeln des Redens: nur in der Bauphase, höchstens eines, frühestens nach 30 Sekunden, abschaltbar
{ store.reset(); let beg = 0; const s = { S: { phase: 'build', paused: 0, auto: 0, tw: [], time: 0 }, view: { offen: 0, tv: new Map() }, app: { ruhe: 5 }, t: 0, over: 0, pl: null, tut: 0, sim: { byT: new Map() } }, P = new Plausch(s), zeiten = []; P.beginne = () => { beg++; zeiten.push(s.t); P.g = { els: [], id: 'x' + beg, d: 4 }; return true; }; P.weiter = dt => { if ((P.g.d -= dt) <= 0) P.ende(); };
  const lauf = (sek, dt = 0.05) => { for (let i = 0; i < sek / dt; i++) { s.t += dt; P.tick(dt); } }; lauf(600); ok(beg > 8 && beg < 20, 'Zahl der Gespräche in zehn Minuten', beg); ok(zeiten.every((t, i) => !i || t - zeiten[i - 1] >= PAUSE), 'Abstand', zeiten);
  const b0 = beg; s.S.phase = 'run'; lauf(200); ok(beg === b0 && !P.g, 'in der Runde still'); s.S.phase = 'build'; s.S.paused = 1; lauf(100); ok(beg === b0, 'Pause'); s.S.paused = 0; s.pl = {}; lauf(100); ok(beg === b0, 'beim Bauen'); s.pl = null; s.S.auto = 1; lauf(100); ok(beg === b0, 'Auto'); s.S.auto = 0; store.p.set.blasen = 0; lauf(100); ok(beg === b0, 'abgeschaltet'); store.p.set.blasen = 1; s.app.ruhe = 400; lauf(100); ok(beg === b0, 'niemand am Gerät'); s.app.ruhe = 5; lauf(60); ok(beg > b0, 'danach wieder');
  P.g = P.g || { els: [], id: 'y' }; s.S.phase = 'run'; P.tick(0.02); ok(!P.g, 'Rundenstart beendet das Gespräch sofort'); }

// 5. Launen: jede läuft zu Ende, bleibt klein, endet in Ruhe und fasst den Spielzustand nicht an
{ const S = { tw: [T(1, 'igel', 100, 100), T(2, 'ente', 300, 200), T(3, 'mini', 320, 200), T(4, 'hirsch', 500, 300)] }, vor = JSON.stringify(S), mk = () => ({ tv: new Map(S.tw.map(t => [t.id, { x: t.x, y: t.y, h: 0, dir: 1, air: t.t === 'ente' ? 1 : 0 }])), n: 0, bit(k) { ok(BIT[k], 'Zeichen fehlt', k); this.n++; }, spray(k) { for (const q of [].concat(k)) ok(BIT[q], 'Zeichen fehlt', q); this.n++; }, later(t, f) { f(); }, schreckT: 0 });
  for (const [name, f] of Object.entries({ jubel: F => L.jubel(F, S, 0), boss: F => L.jubel(F, S, 1), schreck: F => L.schreck(F, S, 500, 300), gaehn: F => L.gaehne(F, S), rede: F => L.rede(F, 1, 2), nick: F => L.nicke(F, 1) })) {
    const F = mk(); f(F); const start = new Set(); let h = 0, q = 0; for (let t = 0; t < 6; t += 1 / 30) { TIME.value += 1 / 30; for (const [id, v] of F.tv) { const m = L.laune(F, v); if (!m) continue; if (!start.has(id)) start.add(id); h = Math.max(h, m.h); q = Math.max(q, Math.abs(m.q)); ok(Number.isFinite(m.h + m.q + m.w) && m.h >= 0, 'Werte', name, m); } }
    ok(start.size > 0 && !start.has(3) && [...F.tv.values()].every(v => !v.mo), 'endet', name, start.size); ok(h < 36 && q < 0.2, 'Maß', name, h, q); if (name === 'boss') { const G = mk(); L.jubel(G, S, 0); ok(h > 20, 'nach einem Boss höher', h); } }
  ok(JSON.stringify(S) === vor, 'Spielzustand verändert'); const F = mk(); L.schreck(F, S, 0, 0); for (const v of F.tv.values()) v.mo = null; L.schreck(F, S, 0, 0); ok([...F.tv.values()].every(v => !v.mo), 'nicht bei jedem Stück aufs Neue'); const zeiten = new Set(); { const G = mk(); L.jubel(G, S, 0); for (const v of G.tv.values()) if (v.mo) zeiten.add(v.mo.t); } ok(zeiten.size === 3, 'versetzt'); }
for (const f of readdirSync(new URL('../js/sim/', import.meta.url))) ok(!/plausch|laune/i.test(readFileSync(new URL('../js/sim/' + f, import.meta.url), 'utf8')), 'in der Simulation', f);
console.log(bad ? `${bad} von ${n} Prüfungen fehlgeschlagen` : `Lebendige Türme: ${n} Prüfungen in Ordnung, ${PAARE.length} Gespräche`); process.exit(bad ? 1 : 0);
