// Gespeicherte Spiele: Laden ändert nichts am Verlauf, auch nicht mitten in der Runde und nicht mit getauschten Plätzen
import { Sim, newGame } from '../js/sim/sim.js';
import { duoStart, sameGame } from '../js/app/abgleich.js';
import { MAP_ORDER, W, H } from '../js/data/maps.js';
import { DIFFS } from '../js/data/rounds.js';
import { BUYABLE } from '../js/data/towers.js';
let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 12) console.log('FEHLER', ...a); };
let s = 5; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, ri = m => Math.floor(r() * m), D = Object.keys(DIFFS), cl = x => JSON.parse(JSON.stringify(x));
/** Stand so umschreiben, als säßen beide auf dem anderen Platz */
const tausch = S => { const o = duoStart({ S, me: 1 }, S.pl[1].name, S.pl[0].name); o.paused = S.paused; o.ask = S.ask; o.pl.forEach((p, i) => { p.ready = S.pl[1 - i].ready; }); return o; };
for (let g = 0; g < 36; g++) {
  const map = MAP_ORDER[g % MAP_ORDER.length], a = new Sim(newGame({ map, diff: D[g % 2], seed: 1000 + g, players: [{ name: 'A', pk: {} }, { name: 'B', pk: {} }] })), S = a.S; let laenge = 0;
  const kauf = p => { for (let i = 0; i < 60; i++) { const t = BUYABLE[ri(BUYABLE.length)], x = 40 + ri(W - 80), y = 40 + ri(H - 80); if (a.canPlace(t, x, y)) return { k: 'place', p, t, x, y }; } return null; };
  for (let round = 0; round < 7 && S.phase === 'build'; round++) {
    for (const p of S.pl) p.gold += 4000; for (let i = 0; i < 6; i++) { const c = kauf(i % 2); a.step([c].filter(Boolean)); const t = S.tw[ri(S.tw.length)]; if (t) a.step([{ k: 'up', p: t.p, id: t.id, w: ri(2) }]); } if (r() < 0.6 && S.tw.length > 3) { const p = ri(2), l = S.tw.filter(t => t.p === p); if (l.length > 1) a.step([{ k: 'fuse', p, a: l[0].id, b: l[1].id }]); }
    a.step([{ k: 'ready', p: 0, v: 1 }]); a.step([{ k: 'ready', p: 1, v: 1 }]); const stop = 60 + ri(500); for (let i = 0; i < stop && S.phase === 'run'; i++) a.step(null); a.ev.length = 0;
    // geladen: derselbe Stand, dann auf vertauschten Plätzen; beides muss denselben Verlauf nehmen
    const b = new Sim(JSON.parse(a.serialize())), c = new Sim(tausch(cl(S))); ok(sameGame({ S }, { S: b.S }) && b.hash() === a.hash(), 'geladen abweichend', map, S.round);
    for (let i = 0; i < 6000 && S.phase === 'run'; i++) { a.step(null); b.step(null); c.step(null); a.ev.length = b.ev.length = c.ev.length = 0; laenge++; if (i % 200 === 0) { ok(a.hash() === b.hash(), 'Verlauf nach Laden', map, S.round, i); } }
    ok(JSON.stringify(a.S) === JSON.stringify(b.S), 'Rundenende nach Laden', map, S.round); const z = tausch(cl(c.S)); for (const k of ['lives', 'round', 'phase', 'rng', 'tick', 'leaked']) ok(z[k] === S[k], 'getauschte Plätze: ' + k, map, S.round, z[k], S[k]); ok(JSON.stringify(z.pl) === JSON.stringify(S.pl) && JSON.stringify(z.tw) === JSON.stringify(S.tw), 'getauschte Plätze: Türme oder Konten', map, S.round);
  }
}
{ const S = newGame({ map: 'wiese', diff: 'leicht', seed: 1, players: [{ name: 'Alt1' }, { name: 'Alt2' }] }); S.phase = 'run'; S.ask = { p: 0 }; const o = { S, me: 1 }, v = JSON.stringify(o), q = duoStart(o, 'Neu1', 'Neu2'); ok(JSON.stringify(o) === v, 'Vorlage verändert'); ok(q.paused === 2 && q.ask === null && q.pl[0].name === 'Neu1', 'Vorbereitung', q); const z = new Sim(q); z.step([{ k: 'pause', p: 1, v: 0 }]); ok(z.S.paused === 0, 'Pause beenden'); }
console.log(`${n} Prüfungen, ${bad} Fehler`); process.exit(bad ? 1 : 0);
