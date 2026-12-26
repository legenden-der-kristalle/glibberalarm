// Turmschule: Lektionen wirken, bleiben in ihren Grenzen und laufen auf beiden Geräten gleich
import { SCHULE, STUFEN, KLASSEN, klasse, stimmig, punkte, packe, entpacke, rabatt } from '../js/data/schule.js';
import { TOWERS, BUYABLE } from '../js/data/towers.js';
import { MAP_ORDER } from '../js/data/maps.js';
import { Sim, newGame, towerStats } from '../js/sim/sim.js';
import { store, stand, lernbar, lernen, verlernen, uebe, vorteile, lektionen, meisterZahl } from '../js/app/store.js';
import { mergeProgress } from '../js/app/abgleich.js';
let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 20) console.log('FEHLER', ...a.map(x => (typeof x === 'string' ? x : JSON.stringify(x)))); };
let s = 9; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, ri = m => Math.floor(r() * m), J = JSON.stringify, VOLL = [3, 3, 3, 1], alle = Object.fromEntries(BUYABLE.map(k => [k, VOLL]));
const zahlen = (o, w) => { for (const k in o) { const v = o[k]; if (v && typeof v === 'object') zahlen(v, w); else if (typeof v === 'number') ok(Number.isFinite(v), 'keine Zahl', w, k); } };

// Aufbau
ok(STUFEN.reduce((a, b) => a + b, 0) === KLASSEN.length && KLASSEN.every((v, i) => !i || v > KLASSEN[i - 1]), 'Klassen'); ok(BUYABLE.length === Object.keys(SCHULE).length && BUYABLE.every(k => SCHULE[k] && SCHULE[k].length === 4), 'jeder Turm hat vier Lektionen');
for (const k of BUYABLE) SCHULE[k].forEach((L, i) => { for (let l = 1; l <= STUFEN[i]; l++) ok(L.n && /^[A-ZÄÖÜ0-9].*\.$/.test(L.d(l)) && !/undefined|NaN|#/.test(L.d(l)), 'Text', k, L.d(l)); if (i < 3) ok(L.d(1) !== L.d(2) && L.d(2) !== L.d(3), 'Text gleich', k, i); });
// Werte: jede Lektion wirkt, nichts wird schlechter, die Grundwerte bleiben unberührt
for (const k of BUYABLE) for (const [a, b] of [[0, 0], [1, 0], [2, 0], [0, 2], [3, 2], [4, 2], [2, 4], [4, 0], [0, 4]]) {
  const o = J(towerStats(k, a, b)), O = JSON.parse(o);
  for (let i = 0; i < 4; i++) for (let l = 1; l <= STUFEN[i]; l++) { const lk = [0, 0, 0, 0]; lk[i] = l; const t = towerStats(k, a, b, '', 0, '', 0, lk); zahlen(t, k); const w = J(t) !== o || rabatt(k, lk) > 0; if (!w) ok(k === 'bienen' && i === 2 && !b, 'Lektion ohne Wirkung', k, a, b, SCHULE[k][i].n); O.atk.forEach((x, j) => { const y = t.atk[j]; ok(y.rate <= x.rate && y.dmg >= x.dmg === (x.dmg !== undefined) && (y.pc || 0) >= (x.pc || 0) && (y.splash || 0) >= (x.splash || 0), 'schlechter geworden', k, a, b, i); }); ok(t.range >= O.range, 'Reichweite kleiner', k); }
  ok(J(towerStats(k, a, b)) === o, 'Grundwerte verändert', k);
  for (const z of BUYABLE) if (z !== k) { const q = BUYABLE[ri(BUYABLE.length)], x = q !== k && q !== z ? q : '', t = towerStats(k, a, b, z, 3, x, x ? 2 : 0, VOLL); zahlen(t, k); ok(t.atk.every(y => y.rate >= 1), 'zu schnell', k, z, t.atk.map(y => y.rate)); if (x) ok(J(t) === J(towerStats(k, a, b, x, 2, z, 3, VOLL)), 'Reihenfolge der Zutaten', k, z, x); }
}
// Kürzen und Kurzform
for (let i = 0; i < 20000; i++) { const x = [ri(6) - 1, ri(6) - 1, ri(6) - 1, ri(3)], k = ri(11), l = stimmig(x, k); ok(punkte(l) <= k && l.every((v, j) => v >= 0 && v <= STUFEN[j]) && (!l[3] || punkte(l) === 10) && J(stimmig(l, k)) === J(l), 'stimmig', x, k, l); }
ok(J(stimmig(VOLL, 10)) === J(VOLL) && J(stimmig(null, 5)) === '[0,0,0,0]' && J(stimmig(['x', {}, NaN, Infinity], 10)) === '[0,0,0,0]', 'Unsinn'); ok(klasse(0) === 0 && klasse(KLASSEN[0]) === 1 && klasse(KLASSEN[0] - 1) === 0 && klasse(1e12) === 10, 'Klassengrenzen');
for (let i = 0; i < 2000; i++) { const tw = {}; for (const k of BUYABLE) if (r() < 0.5) { const l = stimmig([ri(4), ri(4), ri(4), ri(2)], 10); if (punkte(l)) tw[k] = l; } const e = entpacke(packe(tw)); ok(Object.keys(e).length === Object.keys(tw).length && Object.keys(tw).every(k => J(tw[k]) === J(e[k])), 'Kurzform', tw); }
ok(packe({}) === '' && packe(null) === '' && JSON.stringify({ gold: 5, life: 5, sell: 4, cost: 4, bonus: 5, range: 4, boss: 5, cool: 4, fuse: 4, xp: 4, u: packe(alle) }).length < 400, 'passt in die Datenbankregel');
for (const q of [undefined, null, 5, {}, 'abc', '9'.repeat(96), '3'.repeat(97), '3'.repeat(400), '-1-1']) ok(Object.values(entpacke(q)).every(l => J(stimmig(l, 10)) === J(l)), 'fremder Text', q);
{ const S = newGame({ map: 'wiese', diff: 'leicht', seed: 1, players: [{ name: 'A', pk: { u: '9'.repeat(96), gold: 99, quatsch: 1 } }, { name: 'B', pk: { u: packe(alle) } }] }); ok(!S.pl[0].pk.u && S.pl[0].pk.gold === 5 && S.pl[1].pk.u === packe(alle), 'Vorteile aus dem Netz', S.pl.map(p => p.pk)); }
// Spiel: Preise, Reichweite, Besitzwechsel, gleicher Verlauf mit und ohne Zwischenspeichern
{ const S = newGame({ map: 'wiese', diff: 'mittel', seed: 3, players: [{ name: 'A', pk: { u: packe({ eule: [0, 0, 3, 0], igel: [0, 3, 0, 0] }) } }, { name: 'B', pk: {} }] }), a = new Sim(S); ok(a.price(0, 'eule') === 370 && a.price(1, 'eule') === 410, 'Preis', a.price(0, 'eule'), a.price(1, 'eule')); ok(Math.abs(a.reach(0, 'igel') - 130 * 1.12) < 1e-9 && a.reach(1, 'igel') === 130 && a.reach(0, 'eule') === 9999, 'Reichweite');
  S.pl[0].gold = S.pl[1].gold = 5000; for (let i = 0, x = 40; i < 2 && x < 1200; x += 20) if (a.canPlace('igel', x, 60)) { a.step([{ k: 'place', p: i, t: 'igel', x, y: 60 }]); i++; } const w = () => S.tw.map(t => Math.round(a.st.get(t.id).range)); ok(J(w()) === '[146,130]', 'je Person eigene Lektionen', w()); a.step([{ k: 'leave', p: 1 }]); ok(J(w()) === '[146,146]', 'übernommene Türme', w()); }
let mit = 0, ohne = 0; for (let g = 0; g < BUYABLE.length; g++) {
  const k = BUYABLE[g], neu = u => { const S = newGame({ map: MAP_ORDER[g % MAP_ORDER.length], diff: 'leicht', seed: 50 + g, players: [{ name: 'A', pk: { u } }] }); S.lives = S.maxLives = 1e6; S.pl[0].gold = 1e6; return new Sim(S); };
  const a = neu(packe(alle)), c = neu(''); for (const x of [a, c]) { let q = 11 + g; const R = () => (q = (q * 48271) % 2147483647) / 2147483647; for (const [t, m] of [[k, 3], ['igel', 2], ['dachs', 1]]) for (let i = 0, j = 0; i < 400 && j < m; i++) { const X = 60 + Math.floor(R() * 1160), Y = 60 + Math.floor(R() * 600); if (x.canPlace(t, X, Y)) { x.step([{ k: 'place', p: 0, t, x: X, y: Y }]); const id = x.S.tw[x.S.tw.length - 1].id; for (let u = 0; u < 5; u++) x.step([{ k: 'up', p: 0, id, path: j % 2 ? +(u < 3) : +(u >= 3) }]); j++; } } x.S.round = 58 + g; x.S.auto = x.S.free = 1; }
  let b = null; for (let i = 0; i < 2400; i++) { const cmd = i === 5 ? [{ k: 'ready', p: 0, v: 1 }] : null; a.step(cmd); c.step(cmd); if (b) b.step(null); a.ev.length = c.ev.length = 0; if (b) b.ev.length = 0; if (i === 300) b = new Sim(JSON.parse(a.serialize())); if (b && i % 100 === 0) ok(a.hash() === b.hash(), 'Verlauf nach Laden', k, i); }
  zahlen(a.S, 'Spielstand ' + k); ok(Number.isInteger(a.S.lives) && Number.isInteger(a.S.leaked), 'krumme Kuchenstücke', k, a.S.lives); ok(Math.abs(a.S.pl[0].gold * 20 - Math.round(a.S.pl[0].gold * 20)) < 1e-4 || !Number.isInteger(c.S.pl[0].gold), 'krummes Gold', k, a.S.pl[0].gold); mit += a.S.leaked; ohne += c.S.leaked; ok(a.S.leaked <= c.S.leaked * 1.5 + 2000, 'mit Schule deutlich mehr Verlust', k, a.S.leaked, c.S.leaked);
}
ok(mit < ohne * 0.9 && ohne > 1000, 'Schule hilft', mit, ohne);
// Fortschritt
{ const p = store.p; ok(J(p.ueb) === '{}' && J(p.tw) === '{}', 'neuer Stand'); ok(!lernbar('igel', 0) && !lernen('igel', 0), 'ohne Klasse nichts zu lernen'); p.ueb.igel = KLASSEN[1]; ok(stand('igel').k === 2 && stand('igel').frei === 2 && lernen('igel', 0) && lernen('igel', 1) && !lernen('igel', 2) && !lernbar('igel', 3), 'zwei Lernpunkte'); verlernen('igel'); ok(stand('igel').frei === 2 && lektionen(p) === 0, 'verlernen');
  p.ueb.igel = KLASSEN[9]; for (let i = 0; i < 9; i++) ok(!lernen('igel', 3) && lernen('igel', i % 3), 'Reihenfolge', i); ok(lernen('igel', 3) && !lernen('igel', 0) && meisterZahl(p) === 1 && lektionen(p) === 10, 'Meisterprüfung'); ok(J(entpacke(vorteile().u)) === J({ igel: VOLL }), 'Vorteile fürs Spiel');
  const S = { diff: 'mittel', tw: [{ p: 0, t: 'eule', a: 4, b: 1 }, { p: 0, t: 'eule', a: 0, b: 0 }, { p: 0, t: 'baer', a: 0, b: 0, es: 'hase', el: 2, es2: 'ente', el2: 3 }, { p: 1, t: 'krake', a: 4, b: 2 }, { p: 0, t: 'mini', a: 3, b: 0 }] }; const l = uebe(S, 0); ok(J(p.ueb) === J({ igel: 2000, eule: 3, baer: 1, hase: 1, ente: 2 }) && !l.length, 'Übung einer Runde', p.ueb); for (let i = 0; i < 4; i++) l.push(...uebe(S, 0)); ok(J(l) === '[["eule",1]]', 'neue Klasse gemeldet', l);
  // beschädigte und alte Stände
  store.p.tw = { igel: [9, 9, 9, 9], eule: [3, 3, 3, 1], quatsch: [1, 1, 1, 1], baer: 'x' }; store.p.ueb = { igel: 1e99, eule: 60, baer: -5, hase: 'x', quatsch: 7 }; store.fix(); ok(J(store.p.tw) === J({ igel: VOLL, eule: stimmig([3, 3, 3, 1], 2) }) && J(store.p.ueb) === J({ igel: 1e9, eule: 60 }), 'repariert', store.p.tw, store.p.ueb);
  store.p.ueb = null; store.p.tw = undefined; store.p.st.built = { igel: 400, eule: 3, mini: 9 }; store.fix(); ok(J(store.p.ueb) === J({ igel: KLASSEN[4], eule: 24 }) && J(store.p.tw) === '{}', 'alter Stand bekommt Übung', store.p.ueb);
  const alt = JSON.parse(J(store.p)), v = JSON.parse(J(alt)); delete v.ueb; delete v.tw; ok(J(mergeProgress(v, alt, v).ueb) === J(alt.ueb) && J(mergeProgress(v, alt, alt).ueb) === J(alt.ueb) && J(mergeProgress(v, v, v).tw) === '{}', 'Abgleich mit altem Stand'); }
console.log(`Turmschule: ${n} Prüfungen, ${bad} Fehler`); process.exit(bad ? 1 : 0);
