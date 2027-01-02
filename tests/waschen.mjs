// Elefant wäscht verklebte Türme sauber, mit Seifenlauge klebt danach eine Weile nichts mehr. node tests/waschen.mjs
import { Sim, newGame } from '../js/sim/sim.js';
import { ENEMIES } from '../js/data/enemies.js';
let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 20) console.log('FEHLER', ...a); };
const EI = k => ENEMIES.findIndex(e => e.key === k), neu = (leute = 1, map = 'wiese') => { const S = newGame({ map, diff: 'mittel', seed: 7, players: Array.from({ length: leute }, (_, i) => ({ name: 'P' + i })) }), z = new Sim(S); S.lives = S.maxLives = 1e6; S.phase = 'run'; S.round = 5; z.recalc(); return z; };
const turm = (z, t, x, y, a = 0, b = 0, p = 0) => { const u = z.addTower(t, p, x, y, 100); u.a = a; u.b = b; z.recalc(); return u; }, weg = z => z.addEnemy(EI('T'), 0, 0, 0); // ein Boss ganz am Anfang des Wegs: Es läuft etwas, aber weit weg
/** Schritte, bis u wieder sauber ist (höchstens max). Der Boss am Anfang darf dabei selbst nichts werfen */
const dauer = (z, u, max = 400) => { for (let i = 1; i <= max; i++) { for (const e of z.S.en) { e.ca = 1e6; e.d = 0; } z.step(); if (!(u.sn > z.S.time)) return i; } return max; };
const ruhe = z => { const e = weg(z); e.hp = 1e9; return e; };

{ // Reichweite, Tempo und Seife
  const lauf = (a, b, x) => { let s = 0, m = 0; for (let k = 0; k < 24; k++) { const z = neu(); ruhe(z); const E = turm(z, 'elefant', 640, 360, a, b), w = k / 24 * 6.283, u = turm(z, 'igel', 640 + Math.cos(w) * x, 360 + Math.sin(w) * x); u.sn = z.S.time + 300; const q = dauer(z, u); s += q; m = Math.max(m, q); ok(E.sn === 0, 'Elefant verklebt'); } return [s / 24, m]; };
  const [g, gm] = lauf(0, 0, 120), [f, fm] = lauf(0, 1, 120), [z2, zm] = lauf(2, 1, 120), [fern] = lauf(0, 0, 200), [lang, lm] = lauf(0, 2, 175);
  ok(gm <= 100, 'eine Umdrehung reicht nicht', gm); ok(fm <= 68 && f < g, 'Flotte Pirouette wäscht nicht schneller', fm, f, g); ok(zm <= 40 && z2 < f, 'zweiter Strahl wäscht nicht schneller', zm, z2, f); ok(fern >= 299, 'außer Reichweite gewaschen', fern); ok(lm <= 68, 'Langer Rüssel reicht nicht weiter', lang, lm);
  console.log(`sauber nach Ø ${(g / 30).toFixed(1)} s, mit Flotter Pirouette ${(f / 30).toFixed(1)} s, dazu Gartenschlauch ${(z2 / 30).toFixed(1)} s`);
}
{ // ohne Elefant bleibt es kleben, ohne Gegner im Bild steht alles still wie bisher
  const z = neu(); ruhe(z); const u = turm(z, 'igel', 640, 300); u.sn = z.S.time + 100; ok(dauer(z, u) >= 99, 'von selbst sauber');
}
{ // Seifenlauge schützt acht Sekunden, klares Wasser nicht; echte Würfe des Tortengolems
  for (const b of [2, 3]) {
    const z = neu(), E = turm(z, 'elefant', 640, 360, 0, b), u = turm(z, 'igel', 640, 250), e = ruhe(z); u.sn = z.S.time + 300; dauer(z, u); const T = z.S.time; ok(b === 3 ? u.se > T + 230 && u.se <= T + 240 : !u.se, 'Schutz', b, u.se - T);
    const wurf = () => { e.x = u.x; e.y = u.y; e.d = 100; e.ca = 1; z.ev.length = 0; z.bossTick(e, ENEMIES[e.t]); return z.ev.map(q => q[0]).filter(k => k === 'stun' || k === 'rutsch').join(); };
    ok(wurf() === (b === 3 ? 'rutsch' : 'stun') && (u.sn > z.S.time) === (b < 3), 'Wurf nach dem Waschen', b); u.sn = 0; if (b === 3) { z.S.time = u.se; ok(wurf() === 'stun', 'Schutz hört nicht auf'); } ok(E.sn === 0, 'Elefant getroffen');
  }
}
{ // Am Elefanten bleibt nichts kleben, auch wenn er am nächsten steht: Es trifft dann den nächsten
  for (const k of ['T', 'D', 'K']) { const i = EI(k); if (i < 0) continue; const z = neu(), E = turm(z, 'elefant', 640, 360), u = turm(z, 'igel', 640, 240), e = z.addEnemy(i, 0, 100, 0); e.x = 640; e.y = 360; e.d = 100; e.ca = 1; z.bossTick(e, ENEMIES[i]); ok(!E.sn && u.sn > 0, 'Boss trifft falsch', k, E.sn, u.sn); }
}
{ // zusammen: auch die Türme der anderen. Gezählt wird für den, dem der Elefant gehört
  const z = neu(3); ruhe(z); turm(z, 'elefant', 640, 360, 0, 0, 1); const u = turm(z, 'igel', 640, 250, 0, 0, 2); u.sn = z.S.time + 300; let e = null; for (let i = 0; i < 110 && !e; i++) { z.ev.length = 0; for (const q of z.S.en) { q.ca = 1e6; q.d = 0; } z.step(); e = z.ev.find(q => q[0] === 'sauber'); } ok(e && e[1] === u.id && e[2] === u.x && e[3] === u.y && e[5] === 1, 'Turm der anderen', e);
}
{ // Volle Pulle wäscht die ganze Karte
  const z = neu(); ruhe(z); const E = turm(z, 'elefant', 640, 360, 0, 4), l = [[80, 80], [1200, 640], [90, 620], [1190, 90]].map(([x, y]) => turm(z, 'igel', x, y)); for (const u of l) u.sn = z.S.time + 300; for (let i = 0; i < 40; i++) { for (const q of z.S.en) { q.ca = 1e6; q.d = 0; } z.step(i ? null : [{ k: 'abil', p: 0, id: E.id }]); } ok(l.every(u => u.sn <= z.S.time), 'Volle Pulle lässt welche aus', l.map(u => u.sn - z.S.time));
}
{ // eingemischt: beide Arten waschen, die Seifenlauge schützt
  for (const ev of [0, 1]) for (const lv of [1, 4]) { const z = neu(); ruhe(z); const m = turm(z, 'igel', 640, 360); m.es = 'elefant'; m.el = lv; m.ev = ev; z.recalc(); const a = z.st.get(m.id).atk.find(q => q.k === 'strahl'); ok(!!a, 'Mischung ohne Strahl', ev, lv); const u = turm(z, 'eule', 640, 250); u.sn = z.S.time + 300; ok(dauer(z, u) <= 104, 'Mischung wäscht nicht', ev, lv); ok((u.se > 0) === (a.spr === 'seife'), 'Schutz der Mischung', ev, lv); }
}
{ // Stand von früher (ohne se) und Stand mitten im Waschen laufen gleich weiter
  const z = neu(2, 'pirat'); z.S.phase = 'build'; for (const [t, x, y, b] of [['elefant', 640, 330, 3], ['igel', 560, 260, 2], ['eule', 700, 250, 2], ['baer', 560, 420, 2], ['stinktier', 720, 420, 2]]) turm(z, t, x, y, 1, b, x > 600 ? 1 : 0); z.S.round = 60; z.step([{ k: 'ready', p: 0, v: 1 }, { k: 'ready', p: 1, v: 1 }]); let zwei = null, sauber = 0, kleb = 0;
  for (let i = 0; i < 6000 && z.S.phase === 'run'; i++) { z.step(); for (const e of z.ev) { if (e[0] === 'sauber') sauber++; if (e[0] === 'stun') kleb++; } z.ev.length = 0; if (i === 500) { const S = JSON.parse(z.serialize()); zwei = new Sim(S); } else if (zwei) { zwei.step(); zwei.ev.length = 0; if (i % 50 === 0) ok(z.hash() === zwei.hash() && z.S.tw.every((t, j) => t.sn === zwei.S.tw[j].sn && t.se === zwei.S.tw[j].se), 'geladener Stand läuft anders', i); } }
  ok(kleb > 0 && sauber > 0, 'in Runde 60 nichts verklebt oder gewaschen', kleb, sauber);
  const alt = neu(); ruhe(alt); turm(alt, 'elefant', 640, 360); const u = turm(alt, 'igel', 640, 250); u.sn = alt.S.time + 300; const S = JSON.parse(alt.serialize()); for (const t of S.tw) delete t.se; const w = new Sim(S); ok(dauer(w, w.S.tw[1]) <= 100 && !(w.S.tw[1].se > 0), 'Stand von früher');
}
console.log(`Waschen: ${n} Prüfungen, ${bad} Fehler`); if (bad) process.exitCode = 1;
