import { Sim, newGame } from '../js/sim/sim.js';
import { BUYABLE, TOWERS } from '../js/data/towers.js';
import { MAPS } from '../js/data/maps.js';
const S = newGame({ map: 'wiese', diff: 'leicht', seed: 5, players: [{ name: 'A', pk: {} }] });
const sim = new Sim(S);
for (const m in MAPS) { const z = new Sim(newGame({ map: m, diff: 'leicht', seed: 1, players: [{ name: 'A' }] })); console.log(m, z.paths.map(p => Math.round(p.len)).join('/')); }
S.pl[0].gold = 1e6;
let i = 0;
for (let y = 40; y < 700; y += 30) for (let x = 40; x < 1240 && i < BUYABLE.length; x += 40) if (sim.canPlace(BUYABLE[i], x, y)) { sim.step([{ k: 'place', p: 0, t: BUYABLE[i], x, y }]); i++; }
console.log('gebaut', S.tw.length);
S.auto = 1;
const t0 = Date.now(); let ev = {};
while (S.phase !== 'won' && S.phase !== 'lost' && S.tick < 200000) { sim.step(); for (const e of sim.ev) ev[e[0]] = (ev[e[0]] || 0) + 1; sim.ev.length = 0; }
console.log(S.phase, 'Runde', S.round, 'Leben', S.lives, 'Ticks', S.tick, 'ms', Date.now() - t0);
console.log(ev);
console.log(S.tw.map(t => t.t + ':' + Math.round(t.pops)).join(' '));
