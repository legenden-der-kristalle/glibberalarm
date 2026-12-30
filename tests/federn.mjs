// Lenkfedern (Ente, roter Weg, dritte Stufe): Jede Feder fliegt zu einem Glibber, egal wo er ist. node tests/federn.mjs
import { Sim, newGame, towerStats } from '../js/sim/sim.js';
import { MAP_ORDER } from '../js/data/maps.js';
let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 20) console.log('FEHLER', ...a); };
// Wer sucht sich sein Ziel? Nur, was die Ente ab der dritten Stufe des roten Wegs rundherum verstreut, auch Eingemischtes
for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) if (Math.min(a, b) <= 2) ok(towerStats('ente', a, b).atk.filter(x => x.zu).length === (b >= 3 ? 1 : 0), 'Lenkfedern bei Ausbau', a, b);
ok(towerStats('ente', 0, 3, 'igel', 2).atk.filter(x => x.k === 'ring').every(x => x.zu && x.hm && x.life >= 1800) && towerStats('ente', 0, 3, 'igel', 2).atk.filter(x => x.zu).length === 2, 'eingemischte Stacheln');
ok(!towerStats('igel', 0, 3, 'ente', 4).atk.some(x => x.zu) && !towerStats('eule', 2, 4, 'ente', 4).atk.some(x => x.zu), 'die Zutat Ente bleibt, wie sie ist');
const neu = (map, r, tm, a = 0, b = 3) => { const S = newGame({ map, diff: 'mittel', seed: 40 + r, players: [{ name: 'A', pk: {} }] }), z = new Sim(S); S.round = r; S.lives = S.maxLives = 1e6; let t = null; for (let x = 100; x < 1200 && !t; x += 60) for (let y = 100; y < 650 && !t; y += 60) if (z.canPlace('ente', x, y)) t = z.addTower('ente', 0, x, y, 100); t.a = a; t.b = b; t.tm = tm; z.recalc(); z.step([{ k: 'ready', p: 0, v: 1 }]); return [z, t]; };
let feder = 0, fehl = 0;
MAP_ORDER.forEach((map, i) => { // auf jeder Karte: treffen, nicht ansammeln, nicht verirren, Spielstand mitten im Flug
  const [z, t] = neu(map, [12, 28, 45, 63][i % 4], i % 4), ich = new Map(), voll = z.st.get(t.id).atk[0].pc; let zwei = null;
  for (let k = 0; k < 1500 && z.S.phase === 'run'; k++) {
    z.step(); z.ev.length = 0; if (zwei) { zwei.step(); zwei.ev.length = 0; if (k % 50 === 0) ok(z.hash() === zwei.hash(), 'geladener Stand läuft anders', map, k); } if (k === 200) zwei = new Sim(JSON.parse(z.serialize()));
    const da = new Set(); for (const q of z.S.sh) if (q.spr === 'daune') { da.add(q.id); ich.set(q.id, q); ok(q.x > -260 && q.x < 1540 && q.y > -260 && q.y < 980, 'Feder verirrt', map, k, q.x, q.y); }
    ok(da.size < 130, 'Federn sammeln sich an', map, k, da.size);
    for (const [id, q] of ich) if (!da.has(id)) { if (z.S.phase === 'run') { feder++; if (q.pc === voll && !q.h.length && z.S.en.some(e => !e.dead)) fehl++; } ich.delete(id); }
  }
});
ok(feder > 3000 && fehl < feder * 0.06, 'zu viele Federn gehen daneben', fehl, feder);
console.log(`Lenkfedern: ${feder} Federn, ${(fehl / feder * 100).toFixed(1)} % ohne Treffer, ${n} Prüfungen, ${bad} Fehler`); if (bad) process.exitCode = 1;
