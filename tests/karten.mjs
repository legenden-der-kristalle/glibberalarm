// Karten: Wege, Hindernisse, Bauplatz und auf den Karten für Gruppen die Eingänge je nach Zahl der Mitspielenden
import { existsSync } from 'node:fs';
import { Sim, newGame, mapPaths, offen } from '../js/sim/sim.js';
import { MAPS, MAP_ORDER, W, H, PATH_R } from '../js/data/maps.js';
import { THEMES } from '../js/gfx/themen.js';
import { PROPS } from '../js/gfx/props.js';
import '../js/gfx/world.js';
import { Mitspieler, einsetzen, VORTEILE } from '../js/app/mitspieler.js';
let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 20) console.log('FEHLER', ...a); }, leute = k => Array.from({ length: k }, (_, i) => ({ name: 'P' + i, pk: VORTEILE })), { hypot, min } = Math;
const platz = z => { const l = []; for (let y = 24; y < H; y += 6) for (let x = 24; x < W; x += 6) if (z.canPlace('igel', x, y) && !l.some(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 < 46 * 46)) l.push([x, y]); return l.length; };
for (const k of MAP_ORDER) {
  const M = MAPS[k], P = mapPaths(k), z = new Sim(newGame({ map: k, diff: 'leicht', seed: 3, players: leute(1) })); ok(M.name && M.desc && M.rank > 0 && THEMES[M.theme], 'Angaben', k); ok(existsSync(new URL(`../img/karte-${k}.webp`, import.meta.url)), 'Bild fehlt', k);
  const e = P.map(p => [p.xs[p.xs.length - 1], p.ys[p.ys.length - 1]]); for (const q of e) ok(hypot(q[0] - e[0][0], q[1] - e[0][1]) < 9, 'Wege enden nicht am selben Kuchen', k);
  for (const [t, x, y, r, r2 = r] of M.block) { ok(['tree', 'rock', 'water', 'lava'].includes(t) || PROPS[t], 'Modell fehlt', k, t); if (M.viele) { let d = 1e9; for (const p of P) for (let i = 0; i < p.xs.length; i++) d = min(d, hypot((p.xs[i] - x) / (r + PATH_R), (p.ys[i] - y) / (r2 + PATH_R))); ok(d >= 0.97, 'Hindernis ragt in den Weg', k, t, x, y, d.toFixed(2)); } }
  const auf = [1, 2, 3, 4].map(i => offen(k, i)); if (M.viele) ok(auf[0] === 1 && auf[3] === P.length && auf.every((a, i) => !i || a >= auf[i - 1]), 'offene Eingänge', k, auf.join()); else ok(auf.every(a => a === P.length), 'sonst sind immer alle offen', k, auf.join());
  if (!M.viele) continue; const frei = platz(z); ok(frei >= 130, 'zu wenig Bauplatz', k, frei);
  for (const c of [1, 2, 3, 4]) {
    const S = newGame({ map: k, diff: 'leicht', seed: 5 + c, players: leute(c) }), s = new Sim(S), da = new Set(); ok(s.paths.length === offen(k, c) && s.alle.length === P.length, 'Wege im Spiel', k, c);
    for (const p of s.alle) for (let i = 30; i < p.xs.length; i += 25) ok(!s.canPlace('igel', p.xs[i], p.ys[i]), 'Turm auf einem Weg', k, c);
    S.lives = S.maxLives = 1e9; S.pl.forEach((_, i) => s.step([{ k: 'ready', p: i, v: 1 }])); for (let i = 0; i < 900; i++) { s.step(null); for (const g of S.en) da.add(g.p); } ok(da.size === offen(k, c) && [...da].every(i => i < offen(k, c)), 'Glibber kommen aus den falschen Eingängen', k, c, [...da].join());
    const T = JSON.stringify(S), u = new Sim(JSON.parse(T)); ok(u.paths.length === s.paths.length, 'nach dem Laden', k, c); if (S.pl.length > 1) { s.step([{ k: 'leave', p: c - 1 }]); ok(s.paths.length === offen(k, c) && new Sim(JSON.parse(JSON.stringify(S))).paths.length === offen(k, c), 'geht jemand, bleiben die Eingänge offen', k, c); }
  }
  for (const c of [2, 3, 4]) { let gut = 0; for (let s = 0; s < 6; s++) { // die Computer lassen keinen Weg unbewacht
    const S = newGame({ map: k, diff: 'mittel', seed: 60 + s, players: leute(c) }); for (let i = 0; i < c; i++) einsetzen(S, i); const w = new Sim(S), m = S.pl.map((_, i) => new Mitspieler(w, i)); for (let i = 0; i < 60000 && S.round < 8 && S.phase !== 'lost'; i++) { let q = null; for (const a of m) q = a.mit(q); w.step(q); w.ev.length = 0; } if (S.round >= 8) gut++; } ok(gut === 6, 'Computer verlieren zu früh', k, c, gut); }
  console.log(k, 'Bauplätze', frei, 'offen', auf.join('/'));
}
console.log(`Karten: ${n} Prüfungen, ${bad} Fehler`); process.exit(bad ? 1 : 0);
