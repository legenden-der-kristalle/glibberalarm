// Bremsen addieren sich: verschiedene Türme und Wirkungen, Grenzen, Ablauf, nächste Schicht, Mischungen, alte Spielstände. node tests/bremsen.mjs
import { Sim, newGame } from '../js/sim/sim.js';
import { bremsSumme, RESTTEMPO, RESTBOSS } from '../js/sim/math.js';
import { ENEMIES } from '../js/data/enemies.js';
import { TOWERS } from '../js/data/towers.js';
let n = 0, f = 0; const ok = (b, ...t) => { n++; if (!b) { f++; console.log('FEHLER', ...t); } }, nah = (a, b) => Math.abs(a - b) < 1e-9, art = k => ENEMIES.findIndex(e => e.key === k);
const neu = () => { const z = new Sim(newGame({ map: 'wiese', diff: 'leicht', seed: 1, players: [{ name: 'P', pk: {} }] })); z.S.phase = 'run'; return z; }, boss = ENEMIES.findIndex(e => e.boss), klein = ENEMIES.findIndex(e => !e.boss && e.kids.length === 2);

{ // verschiedene Bremsen addieren sich, dieselbe wird nur aufgefrischt
  const z = neu(), T = z.S.time, e = z.addEnemy(klein, 0, 200, 0);
  z.applyFx(e, { slow: 0.75, slowT: 60 }, 1, 0); ok(nah(e.sf, 0.75) && e.su === T + 60, 'eine Bremse', e.sf);
  z.applyFx(e, { slow: 0.6, slowT: 120 }, 2, 0); ok(nah(e.sf, 0.35) && e.su === T + 60, '25 % + 40 % = 65 %', e.sf);
  z.applyFx(e, { slow: 0.75, slowT: 90 }, 1, 0); ok(nah(e.sf, 0.35) && e.su === T + 90 && e.br.length === 2, 'derselbe Turm zählt einmal', e.sf, e.br);
  z.applyFx(e, { slow: 0.75, slowT: 90 }, 3, 0); ok(nah(e.sf, RESTTEMPO), 'Grenze', e.sf);
  z.S.time = T + 90; z.tempo(e); ok(nah(e.sf, 0.6) && e.su === T + 120 && e.br.length === 1, 'eine läuft ab, die andere wirkt weiter', e.sf);
  z.S.time = T + 120; z.tempo(e); ok(e.sf === 1 && e.su === 0 && e.br === null, 'alles vorbei', e);
}
{ // Weg auf der Strecke: so weit kommt er wirklich
  const weg = l => { const z = neu(), e = z.addEnemy(klein, 0, 100, 0); l.forEach((s, i) => z.applyFx(e, { slow: s, slowT: 300 }, i + 1, 0)); const d = e.d; for (let i = 0; i < 100; i++) { z.moveEnemies(); z.S.time++; } return e.d - d; }, frei = weg([]);
  ok(nah(weg([0.75]) / frei, 0.75) && Math.abs(weg([0.75, 0.6]) / frei - 0.35) < 1e-6 && Math.abs(weg([0.5, 0.5, 0.5]) / frei - RESTTEMPO) < 1e-6, 'Weg', weg([0.75, 0.6]) / frei);
}
{ // Bosse: eigene Werte, eigene Grenze; der Winter kommt dazu
  const z = neu(), e = z.addEnemy(boss, 0, 200, 0); z.applyFx(e, { slow: 0.2, slowT: 60 }, 1, 0); ok(e.sf === 1 && !e.br, 'Boss ohne bossSlow');
  z.applyFx(e, { slow: 0.2, bossSlow: 0.9, slowT: 60 }, 1, 0); z.applyFx(e, { bossSlow: 0.75, slowT: 60 }, 2, 0); ok(nah(e.sf, 0.65), 'Boss addiert', e.sf);
  z.applyFx(e, { bossSlow: 0.5, slowT: 60 }, 3, 0); ok(nah(e.sf, RESTBOSS), 'Grenze Boss', e.sf);
}
{ // nächste Schicht: nur tiefer Honig bleibt, jedes Kind hat seine eigene Liste
  const z = neu(), T = z.S.time, e = z.addEnemy(klein, 0, 200, 0); z.applyFx(e, { slow: 0.6, slowT: 200 }, 1, 0); z.applyFx(e, { slow: 0.7, slowT: 200, honey: 1 }, 2, 0); z.applyFx(e, { slow: 0.8, slowT: 200, honey: 1, deep: 1 }, 3, 0); ok(nah(e.sf, RESTTEMPO) && e.hn === T + 200, 'drei Bremsen');
  z.hurt(e, e.hp, 0, 0, 0); const k = z.S.en[1]; ok(!e.dead && k && nah(e.sf, 0.8) && nah(k.sf, 0.8) && e.hn === T + 200 && k.br !== e.br && k.br[0] !== e.br[0], 'tiefer Honig zieht durch', e.sf, k && k.sf);
  z.applyFx(k, { slow: 0.5, slowT: 60 }, 9, 0); ok(nah(e.sf, 0.8) && nah(k.sf, 0.3), 'Kinder getrennt');
  const o = z.addEnemy(klein, 0, 300, 0); z.applyFx(o, { slow: 0.6, slowT: 200, honey: 1 }, 2, 0); z.hurt(o, o.hp, 0, 0, 0); ok(o.sf === 1 && !o.su && !o.hn && !o.br, 'einfacher Honig fällt mit der Schicht ab', o.sf);
}
{ // Feuer brennt nur den Honig weg
  const z = neu(), e = z.addEnemy(boss, 0, 200, 0); z.applyFx(e, { bossSlow: 0.8, slowT: 200, honey: 1 }, 1, 0); z.applyFx(e, { bossSlow: 0.9, slowT: 200 }, 2, 0); z.hit(e, 1, 0, { fire: 1 }, 3, 0, null, 'feuer'); ok(nah(e.sf, 0.9) && !e.hn, 'Honig verbrannt, Kälte bleibt', e.sf, e.hn);
}
{ // Reihenfolge und Mischung: gleich, egal wer zuerst kommt
  const W = [0.75, 0.62, 0.9, 0.81, 0.95]; let a = 0, b = 0; for (const w of W) a = bremsSumme(a, w, 0); for (const w of [...W].reverse()) b = bremsSumme(b, w, 0); ok(a === b, 'Reihenfolge', a, b);
  const z = neu(); z.S.pl[0].gold = 1e6; const baue = (t, x, y) => { z.step([{ k: 'place', t, x, y, p: 0 }]); return z.S.tw[z.S.tw.length - 1]; }; let t = null; for (let y = 240; y < 640 && !t; y += 20) for (let x = 260; x < 1100 && !t; x += 20) if (z.canPlace('baer', x, y)) t = baue('baer', x, y);
  ok(t && t.t === 'baer', 'Bär steht'); t.es = 'hase'; t.el = 1; z.recalc(); const fx = z.st.get(t.id).atk[0].fx; ok(nah(fx.slow, bremsSumme(0.5, 0.62, RESTTEMPO)), 'Bär mit Hase bremst mit beidem', fx.slow);
}
{ // Spielstand von früher, mitten in der Runde gespeichert
  const z = neu(), e = z.addEnemy(klein, 0, 200, 0); z.addEnemy(klein, 0, 100, 0); const S = JSON.parse(z.serialize()); Object.assign(S.en[0], { su: S.time + 50, sf: 0.5, hn: S.time + 50, dp: 1 }); for (const q of S.en) delete q.br; const y = new Sim(S), [a, b] = y.S.en; ok(nah(a.sf, 0.5) && a.br.length === 1 && a.br[0][3] === 2 && b.br === null, 'alter Spielstand', a.br);
  y.applyFx(a, { slow: 0.75, slowT: 60 }, 4, 0); ok(nah(a.sf, 0.25), 'alt und neu addieren sich', a.sf); const w = new Sim(JSON.parse(y.serialize())); ok(JSON.stringify(w.S.en) === JSON.stringify(y.S.en), 'Speichern und Laden');
}
console.log(`bremsen: ${n} geprüft, ${f} Fehler`); process.exit(f ? 1 : 0);
