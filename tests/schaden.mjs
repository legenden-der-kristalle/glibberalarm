// Schadensanalyse: die Anteile müssen immer aufgehen, auch nach Mischen, Verkaufen, Speichern und wenn jemand geht
import { Sim, newGame } from '../js/sim/sim.js';
import { damage, dmgOf, dmgRound } from '../js/app/schaden.js';
import { TOWERS } from '../js/data/towers.js';
import { Bot } from './bot.mjs';
let bad = 0, n = 0, fus = 0, sold = 0, saves = 0, maxT = 0, partner = 0, dop = 0; const err = (...a) => { bad++; if (bad < 12) console.log('FEHLER', ...a); }, near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a));
const t0 = Date.now(), G = [['wiese', 'leicht', 2], ['keks', 'mittel', 1], ['mond', 'leicht', 2], ['hof', 'leicht', 1]];
for (const [g, [map, diff, np]] of G.entries()) {
  const S0 = newGame({ map, diff, seed: g + 3, players: Array.from({ length: np }, (_, i) => ({ name: 'P' + i, pk: {} })) }); let sim = new Sim(S0), bots = Array.from({ length: np }, (_, i) => new Bot(sim, i, g * 5 + i + 2, { fuse: 0.5 })), gone = 0, base = null, lastR = 0; for (const p of S0.pl) p.gold += 6000; let r = 77 + g; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 60000 && sim.S.phase !== 'lost' && sim.S.phase !== 'won' && Date.now() - t0 < 9000 * (g + 1); i++) {
    let S = sim.S; const c = []; if (i % 9 === 0) for (const b of bots) if (!S.pl[b.p].gone) { const a = b.act(); if (a) c.push(...a); }
    if (rnd() < 0.0012 && S.tw.length > 4) { const t = S.tw[Math.floor(rnd() * S.tw.length)]; if (!TOWERS[t.t].hidden) { c.push({ k: 'sell', p: t.p, id: t.id }); sold++; } }
    if (np > 1 && !gone && rnd() < 0.002) { const a = S.tw.filter(t => t.p === 0), b = S.tw.filter(t => t.p === 1), x = a[Math.floor(rnd() * a.length)], y = b[Math.floor(rnd() * b.length)]; if (x && y && sim.canFuse(x, y)) { c.push({ k: 'fuseAsk', p: 0, a: x.id, b: y.id }, { k: 'fuseAns', p: 1, ok: 1 }); } }
    if (np > 1 && !gone && S.round > 24) { gone = 1; c.push({ k: 'leave', p: 1 }, { k: 'ready', p: 0, v: 0 }); }
    const vor = S.pl.reduce((q, p) => q + p.pops, 0), ph = S.phase; sim.step(c); for (const e of sim.ev) { if (e[0] === 'fuse') { fus++; if (e[6]) partner++; if (e[9]) dop++; if (!(e[7] > 0) || !(e[8] >= 0)) err('Mischung ohne Zutat', e); } } sim.ev.length = 0; S = sim.S;
    if (ph === 'build' && S.phase === 'run') { base = vor; lastR = S.round; }
    if (i % 23 === 0 && base !== null) {
      n++; const a = damage(S, 0), b = damage(S, 1), ges = S.pl.reduce((q, p) => q + p.pops, 0);
      if (!near(b.sum, ges)) err(map, i, 'Gesamt', b.sum, ges); if (!near(a.sum, ges - base)) err(map, i, 'Runde', a.sum, ges - base); if (dmgRound(S) !== lastR) err(map, i, 'Rundennummer', dmgRound(S), lastR);
      for (const x of [a, b]) { if (!near(x.rows.reduce((q, z) => q + z.d, 0) + x.rest, x.sum)) err(map, i, 'Anteile gehen nicht auf'); if (x.rows.some((z, k) => !(z.d >= 0) || (k && z.d > x.rows[k - 1].d))) err(map, i, 'Reihenfolge'); if (x.rows.some(z => TOWERS[z.t.t].hidden)) err('versteckter Turm'); }
      for (const t of S.tw) if (t.r0 > t.pops + 1e-9) err('Rundenwert größer als Gesamtwert', t.t, t.r0, t.pops); if (a.rows[0]) maxT = Math.max(maxT, dmgOf(a.rows[0].t, 0));
      if (i % 4600 === 0) { saves++; const z = new Sim(JSON.parse(sim.serialize())), q = damage(z.S, 0); if (JSON.stringify(q.rows.map(o => [o.t.id, o.d])) !== JSON.stringify(a.rows.map(o => [o.t.id, o.d]))) err('nach dem Laden anders'); sim = z; for (const b2 of bots) b2.sim = z; }
    }
  }
  console.log(map, diff, np + 'P', 'Runde', sim.S.round, sim.S.phase, 'Türme', sim.S.tw.length, 'stärkster Turm bisher', Math.round(maxT));
}
{ const S = newGame({ map: 'wiese', diff: 'leicht', seed: 1, players: [{ name: 'A' }] }); delete S.pl[0].r0; S.pl[0].pops = 50; const z = new Sim(S); if (damage(z.S, 0).sum !== 0 || damage(z.S, 1).sum !== 50) err('alter Spielstand'); }
console.log(`${n} Prüfungen, ${fus} Mischungen (${partner} gemeinsam, ${dop} doppelt), ${sold} Verkäufe, ${saves} Mal geladen, ${bad} Fehler`); if (!dop || !partner) { console.log('FEHLER: zu wenig gemischt, der Test prüft nichts'); bad++; } process.exit(bad ? 1 : 0);
