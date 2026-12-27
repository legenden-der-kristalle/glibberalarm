// Lange Runden zu zweit: Schübe, Gold, Speichern mittendrin, eine Person geht, alte Spielstände. node tests/koop.mjs [saat]
import { Sim, newGame, COOP_SHARE, KOOP_GOLD } from '../js/sim/sim.js';
import { Bot } from '../js/app/bot.js';
import { roundDef, langDef, langGold, roundTotal, waves, mehr, ROUNDS } from '../js/data/rounds.js';
import { TOWERS } from '../js/data/towers.js';
import { ENEMIES, CAMO } from '../js/data/enemies.js';
const saat = +process.argv[2] || 1; let n = 0, f = 0; const ok = (b, ...t) => { n++; if (!b) { f++; console.log('FEHLER', ...t); } };
const summe = l => l.reduce((s, g) => s + g.n * ENEMIES[g.t].total, 0), neu = (k, r = 1, o = {}) => { const S = newGame({ map: 'wiese', diff: 'leicht', seed: saat, players: Array.from({ length: k }, (_, i) => ({ name: 'P' + i, pk: {} })), ...o }); S.round = r; return new Sim(S); };
const los = z => { z.step(z.S.pl.map((p, i) => ({ k: 'ready', p: i, v: 1 }))); return z; }, auf = z => { const s = JSON.parse(z.serialize()); return new Sim(s); };

// ---------- Aufbau jeder Runde, auch im Freispiel ----------
for (let r = 1; r <= 160; r++) {
  const k = roundDef(r), l = langDef(r), w = waves(l), ende = i => Math.max(...l.filter(g => g.w === i).map(g => g.at + (g.n - 1) * g.gap)), start = i => Math.min(...l.filter(g => g.w === i).map(g => g.at)), z = l.filter(g => g.w === w);
  ok(w >= 1 && w <= 4 && (w > 1 || k.every(g => ENEMIES[g.t].boss)), 'Zahl der Schübe', r, w);
  ok(l.every((g, i) => Number.isInteger(g.n) && g.n > 0 && Number.isFinite(g.at) && g.at >= 0 && (!i || g.w >= l[i - 1].w)), 'Gruppen', r);
  ok(z.length === k.length && z.every((g, i) => g.f === k[i].f && g.t === k[i].t && g.gap <= k[i].gap && (k[i].n < 3 ? g.n === k[i].n : Math.abs(g.n - k[i].n * mehr(r)) <= 0.5)), 'Der letzte Schub ist mindestens die ganze Runde', r);
  ok(mehr(r) === 1 ? r <= 15 || r > ROUNDS.length : mehr(r) > 1 && mehr(r) <= 1.5 && mehr(r) >= mehr(r - 1), 'Zuwachs', r, mehr(r));
  for (let i = 2; i <= w; i++) ok(start(i) - ende(i - 1) === 150, 'Pause', r, i, start(i) - ende(i - 1));
  ok(l.every(g => g.w === w || !(g.f & CAMO)), 'Getarnte vor dem letzten Schub', r);
  const b = q => q.reduce((s, g) => s + (ENEMIES[g.t].boss ? g.n : 0), 0); ok(b(l) <= b(k) * 2 * mehr(r), 'zu viele Bosse', r, b(k), b(l));
  const gold = langGold(r) * summe(l) / roundTotal(r); ok(Math.abs(gold - 1.1) < 1e-9, 'Gold', r, gold);
  ok(JSON.stringify(roundDef(r)) === JSON.stringify(k) && k.every(g => g.w === undefined), 'Die kurze Runde bleibt, wie sie ist', r);
}
// ---------- allein bleibt alles beim Alten ----------
{ const z = los(neu(1, 12)); ok(!z.S.lang && z.S.grp.length === roundDef(12).length && z.gk === 1, 'allein lang'); ok(z.kommt().length === roundDef(12).length, 'Vorschau allein'); }

// ---------- ganze Runden: jeder Schub wird einmal angesagt, alle Glibber kommen, das Gold stimmt ----------
for (const r of [1, 4, 11, 20, 40, 57]) {
  const z = neu(2, r), l = langDef(r), an = []; z.S.lives = 1e9; z.S.free = 1; const vor = z.S.spn; ok(JSON.stringify(z.kommt()) === JSON.stringify(l), 'Vorschau', r); los(z); ok(z.S.lang === 1 && z.S.sb === 1, 'nicht lang', r); let da = 0, end = null;
  for (let i = 0; i < 20000 && z.S.phase === 'run'; i++) { z.step(null); for (const e of z.ev) { if (e[0] === 'wave') { an.push(e[1]); ok(e[2] === waves(l), 'Schubzahl', r); const g = l.findIndex(x => x.w === e[1]); ok(z.S.grp[g].i === 0, 'Ansage zu spät', r, e[1]); } if (e[0] === 'roundEnd') end = e; } z.ev.length = 0; }
  da = z.S.spn - vor; ok(da === l.reduce((s, g) => s + g.n, 0), 'nicht alle da', r, da); ok(an.join() === Array.from({ length: waves(l) - 1 }, (_, i) => i + 2).join(), 'Ansagen', r, an); ok(end && end[3] === waves(l), 'Rundenende', r, end); ok(z.S.phase === 'build' && z.S.round === r + 1, 'Runde endet nicht', r, z.S.phase);
}
// ---------- Speichern, Laden und Weggehen in jedem Schub ----------
for (const r of [3, 14, 33]) for (const t of [0, 40, 500, 900, 1500]) {
  const z = los(neu(2, r)); z.S.lives = 1e9; for (let i = 0; i < t && z.S.phase === 'run'; i++) z.step(null); if (z.S.phase !== 'run') continue; z.ev.length = 0;
  const y = auf(z); ok(y.lang && y.def.length === y.S.grp.length && y.gk === z.gk, 'geladen', r, t); for (let i = 0; i < 700; i++) { z.step(null); y.step(null); z.ev.length = y.ev.length = 0; } ok(z.serialize() === y.serialize(), 'läuft auseinander', r, t);
  const x = auf(z); if (x.S.phase !== 'run') continue; x.step([{ k: 'leave', p: 1 }]); ok(x.lang && x.def.length === x.S.grp.length, 'Weggehen', r, t); const v = auf(x); ok(v.lang && v.def.length === v.S.grp.length, 'Weggehen, dann laden', r, t);
  for (let i = 0; i < 9000 && x.S.phase === 'run'; i++) { x.step(null); x.ev.length = 0; } ok(x.S.phase === 'build', 'Runde endet nach dem Weggehen nicht', r, t); los(x); ok(!x.S.lang && x.S.grp.length === roundDef(x.S.round).length && x.gk === 1, 'danach wieder kurz', r, t);
}
// ---------- alles verdiente Gold zählt zu zweit doppelt, Verkaufen und Verschenken einfach ----------
ok(KOOP_GOLD === 2, 'Faktor');
for (const [wer, a, b, feld] of [['bienen', 0, 0, 'farm'], ['bienen', 4, 0, 'farm'], ['bienen', 0, 4, 'farm'], ['dachs', TOWERS.dachs.A[3].n === 'Waldfest' ? 4 : 0, TOWERS.dachs.B[3].n === 'Waldfest' ? 4 : 0, 'bonus']]) { // Honig und Waldfest, dazu der Rundenlohn samt Vorteil „Rundenlohn“
  const e = [1, 2, 3].map(k => { const S = newGame({ map: 'wiese', diff: 'leicht', seed: saat, players: Array.from({ length: Math.min(k, 2) }, (_, i) => ({ name: 'P' + i, pk: { bonus: 3 } })) }), z = new Sim(S), t = z.addTower(wer, 0, 60, 60, 0); S.round = 12; S.lives = 1e9; t.a = a; t.b = b; z.recalc(); const s = z.st.get(t.id); if (k === 3) z.step([{ k: 'leave', p: 1 }]); los(z); S.grp.forEach(g => { g.n = 0; }); S.en.length = 0; S.pl[0].gold = 0; z.ev.length = 0; let lohn = 0, turm = 0; for (let i = 0; i < 9000 && S.phase === 'run'; i++) { z.step(null); for (const x of z.ev) { if (x[0] === 'bonus' && x[1] === 0) lohn = x[2]; if (x[0] === 'gold') turm += x[3]; } z.ev.length = 0; } return { lohn, turm, sum: S.pl[0].gold, fest: s.farm ? s.farm.n * s.farm.g : s.bonus }; });
  const [x, y, g] = e; ok(x.fest > 0, 'Turm ohne Gold', wer, a, b); ok(x.turm === x.fest && y.turm === x.fest * 2 && g.turm === x.fest, 'Gold aus Türmen', wer, a, b, e); ok(x.lohn === 112 + 36 && y.lohn === (Math.round(112 * 0.78) + 36) * 2 && g.lohn === x.lohn, 'Rundenlohn', wer, e); ok(e.every(q => q.sum === q.lohn + q.turm), 'Summe', wer, e);
}
{ const e = [1, 2, 3].map(k => { const z = neu(Math.min(k, 2), 12); if (k === 3) z.step([{ k: 'leave', p: 1 }]); los(z); for (const p of z.S.pl) p.gold = 0; z.inc = 100; z.pay(); return z.S.pl.map(p => p.gold); }), k = langGold(12); ok(e[0][0] === 100 && e[2][0] === 100 && e[2][1] === 0 && e[1].every(g => Math.abs(g - 100 * COOP_SHARE * 2 * k) < 1e-9), 'Gold fürs Platzen', e, k); }
{ const e = [1, 2].map(k => { const z = neu(k, 5), t = z.addTower('igel', 0, 60, 60, 100); t.inv = 1000; z.S.pl[0].gold = 0; z.step([{ k: 'sell', p: 0, id: t.id }]); return z.S.pl[0].gold; }); ok(e[0] > 0 && e[0] === e[1], 'Verkaufen', e); }
{ const z = neu(2, 5), P = z.S.pl; P[0].gold = 1000; P[1].gold = 0; z.step([{ k: 'gift', p: 0, g: 300 }]); ok(P[0].gold + P[1].gold === 1000 && P[1].gold > 0, 'Verschenken', P.map(p => p.gold)); }
// ---------- Beutezug: zu zweit doppelt so viel, dafür der längeren Runden wegen seltener ----------
{ const cd = [1, 2].map(k => { const z = neu(k, 20), t = z.addTower('eule', 0, 60, 60, 0); t.b = 4; z.recalc(); if (!z.st.get(t.id).ab) { t.b = 0; t.a = 4; z.recalc(); } los(z); const v = z.S.pl[0].gold; z.step([{ k: 'abil', p: 0, id: t.id }]); ok(z.S.pl[0].gold - v === 900 * k, 'Beutezug zahlt falsch', k, z.S.pl[0].gold - v); return t.ab - z.S.time; }); ok(Math.abs(cd[1] / cd[0] - 2.6) < 0.01, 'Beutezug lädt falsch', cd); }
// ---------- Spielstand aus einer Fassung ohne Schübe, mitten in der Runde ----------
{ const z = neu(2, 12); z.S.lives = 1e9; const alt = JSON.parse(z.serialize()); alt.phase = 'run'; delete alt.lang; delete alt.sb; alt.grp = roundDef(12).map(g => ({ i: 0, n: g.n, nx: alt.time + g.at })); const y = new Sim(alt); ok(!y.lang && y.def.length === y.S.grp.length && y.gk === 1, 'alter Stand'); let e = 0; for (let i = 0; i < 9000 && y.S.phase === 'run'; i++) { y.step(null); if (y.ev.some(x => x[0] === 'wave')) e++; y.ev.length = 0; } ok(y.S.phase === 'build' && !e, 'alter Stand läuft nicht aus', e); los(y); ok(y.lang && y.S.lang === 1, 'danach lang'); }
// ---------- zwei Automaten spielen, unterwegs wird geladen ----------
{ const S = newGame({ map: 'wiese', diff: 'leicht', seed: saat * 7, players: [{ name: 'a', pk: {} }, { name: 'b', pk: {} }] }); let z = new Sim(S); const b = [0, 1].map(i => new Bot(z, i, saat + i, { fuse: 0.25 })); let y = auf(z); const st = Date.now(); while (z.S.phase !== 'won' && z.S.phase !== 'lost' && z.S.round < 26 && Date.now() - st < 20000) { const c = z.S.tick % 15 === 0 ? b.flatMap(q => q.act()) : null; z.step(c); y.step(c); if (z.S.tick % 997 === 0) { ok(z.serialize() === y.serialize(), 'Gleichlauf', z.S.tick); y = auf(y); } z.ev.length = y.ev.length = 0; } ok(z.S.round >= 15, 'Automaten kommen nicht weit', z.S.round); }
console.log(`${n} Prüfungen zu langen Runden, ${f} Fehler`); process.exit(f ? 1 : 0);
