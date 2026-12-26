// Blitztempo zu zweit: läuft erst, wenn beide zustimmen; Ablehnen, Zurückziehen, Ablaufen, Weggehen, Laden, alte Stände. node tests/tempo.mjs
import { Sim, newGame, TURBO, TPS } from '../js/sim/sim.js';
import { duoStart } from '../js/app/abgleich.js';
let n = 0, f = 0; const ok = (b, ...t) => { n++; if (!b) { f++; console.log('FEHLER', ...t); } };
const neu = (k = 2) => new Sim(newGame({ map: 'wiese', diff: 'leicht', seed: 3, players: Array.from({ length: k }, (_, i) => ({ name: 'P' + i })) })), tu = (z, ...c) => { z.ev.length = 0; z.step(c.length ? c : null); return z.ev.filter(e => e[0] === 'turbo').map(e => e.slice(1).join()); };
const frag = p => ({ k: 'turbo', p, v: 1 }), nein = p => ({ k: 'turbo', p, v: 0 }), tempo = (p, v) => ({ k: 'speed', p, v });
{ const z = neu(1); ok(!tu(z, frag(0)).length && z.S.speed === 1 && !z.S.tb, 'allein'); tu(z, tempo(0, TURBO)); ok(z.S.speed === 1, 'allein über das normale Tempo'); }
for (const [a, b] of [[0, 1], [1, 0]]) {
  const z = neu(); tu(z, tempo(a, 3)); tu(z, tempo(a, TURBO)); ok(z.S.speed === 3, 'ohne Zustimmung'); ok(tu(z, frag(a)).join() === a + ',0' && z.S.speed === 3 && z.S.tb === a + 1, 'Frage'); ok(!tu(z, frag(a)).length && z.S.speed === 3, 'zweimal dieselbe Person');
  const y = new Sim(JSON.parse(z.serialize())); ok(y.S.tb === a + 1 && tu(y, frag(b)).join() === b + ',1' && y.S.speed === TURBO, 'Laden behält die Frage');
  ok(tu(z, nein(b)).join() === b + ',2' && !z.S.tb && z.S.speed === 3, 'Ablehnen'); ok(!tu(z, nein(b)).length, 'nichts mehr abzulehnen');
  tu(z, frag(a)); ok(tu(z, nein(a)).join() === a + ',2' && !z.S.tb, 'Zurückziehen'); tu(z, frag(a)); ok(!tu(z, tempo(a, 1)).length && !z.S.tb && z.S.speed === 1, 'Weiterschalten zieht zurück'); ok(tu(z, frag(b)).join() === b + ',0' && z.S.speed === 1, 'danach zählt die alte Frage nicht mehr');
  ok(tu(z, frag(a)).join() === a + ',1' && z.S.speed === TURBO && !z.S.tb, 'beide einverstanden'); ok(!tu(z, frag(a)).length && !z.S.tb, 'läuft schon'); ok(tu(z, tempo(b, 1)).join() === b + ',3' && z.S.speed === 1, 'jeder darf es beenden');
  ok(tu(z, frag(a), frag(b)).length === 2 && z.S.speed === TURBO, 'beide zugleich');
  const alt = JSON.parse(z.serialize()), d = duoStart({ S: alt, me: 0 }, 'x', 'y'); ok(d.speed === 3 && !d.tb, 'gespeichertes Spiel fragt neu'); tu(z, { k: 'leave', p: b }); ok(z.S.speed === 3 && !z.S.tb, 'wer allein bleibt, spielt wieder normal'); ok(!tu(z, frag(a)).length && z.S.speed === 3, 'danach allein');
}
{ const z = neu(); tu(z, tempo(0, 2)); tu(z, frag(0)); let i = 0, e = []; while (z.S.tb && i < 9999) { e = tu(z); i++; } ok(e.join() === '0,4' && Math.abs(i - 25 * TPS * 2) < 5 && z.S.speed === 2, 'ohne Antwort', i, e); }
{ const z = neu(); tu(z, { k: 'pause', p: 0, v: 1 }); tu(z, frag(0)); ok(tu(z, frag(1)).length === 1 && z.S.speed === TURBO && z.S.paused === 1, 'in der Pause'); }
{ const S = JSON.parse(neu().serialize()); delete S.tb; delete S.tbT; const z = new Sim(S); ok(z.S.tb === 0 && tu(z, frag(1)).length === 1 && z.S.tb === 2, 'Stand von früher'); }
console.log(`${n} Prüfungen zum Tempo, ${f} Fehler`); process.exit(f ? 1 : 0);
