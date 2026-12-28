// Unsinnige Befehle dürfen die Simulation nie aus dem Tritt bringen
import { Sim, newGame } from '../js/sim/sim.js';
import { Bot } from './bot.mjs';
let seed = +process.argv[2] || 1; const r = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), pick = l => l[Math.floor(r() * l.length)];
const K = ['place', 'up', 'sell', 'tgt', 'fuse', 'fuseAsk', 'fuseAns', 'abil', 'ready', 'auto', 'speed', 'turbo', 'pause', 'free', 'weiter', 'gift', 'ping', 'emo', 'quatsch', '__proto__'], V = [0, 1, 2, 3, -1, 5, 1e9, -1e9, NaN, Infinity, null, undefined, '', 'igel', 'constructor', 'toString', 'mini', {}, [], '7', 0.5];
let n = 0, bad = 0; const maps = ['wiese', 'teich', 'grotte', 'mond', 'schnee', 'riff', 'wolken', 'hof']; const t0 = Date.now();
for (let g = 0; g < 8; g++) {
  const S = newGame({ map: maps[g % maps.length], diff: 'leicht', seed: g + 1, players: [{ name: 'A', pk: { gold: 1e9, life: -5, quatsch: 3 } }, { name: 'B', pk: { gold: 'x', cost: 99 } }] }), sim = new Sim(S), bot = [new Bot(sim, 0, g + 2, { fuse: 0.4 }), new Bot(sim, 1, g + 3, { fuse: 0.4 })]; S.pl[0].gold += 9000; S.pl[1].gold += 9000;
  for (let i = 0; i < 9000 && S.phase !== 'lost' && Date.now() - t0 < 45000; i++) {
    const c = []; if (i % 12 === 0) for (const b of bot) { const a = b.act(); if (a) c.push(...a); }
    if (r() < 0.25) { const ids = S.tw.map(t => t.id), o = { k: pick(K), p: pick([0, 1, 1, 1]) }; for (const f of ['t', 'x', 'y', 'id', 'path', 'm', 'a', 'b', 'v', 'g', 'i', 'ok']) if (r() < 0.6) o[f] = r() < 0.4 && ids.length ? pick(ids) : pick(V); if (o.k === 'pause') o.v = 0; c.push(o); n++; }
    const gold = S.pl[0].gold + S.pl[1].gold; sim.step(c); sim.ev.length = 0; void gold;
    if (S.pl.some(p => !Number.isFinite(p.gold) || p.gold < 0) || !Number.isFinite(S.lives) || S.tw.some(t => !Number.isFinite(t.x + t.y + t.inv))) { bad++; console.log('FEHLER', g, i, JSON.stringify(c), S.pl.map(p => p.gold)); break; }
  }
  const h = sim.hash(), z = new Sim(JSON.parse(sim.serialize())); if (z.hash() !== h) { bad++; console.log('Speichern verändert den Stand', g); }
}
console.log(`${n} unsinnige Befehle, ${bad} Fehler`); process.exit(bad ? 1 : 0);
