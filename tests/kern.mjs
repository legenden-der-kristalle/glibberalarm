// Spielkern im Kleinen: Gold aus Fähigkeiten, Gift und Feuer, schnelle Angriffe, nachgewachsene Schichten, alle Fähigkeiten, Spielstände mit Unsinn
globalThis.localStorage = { m: new Map(), getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }, setItem(k, v) { this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); } };
const { Sim, newGame, towerStats, TPS, COOP_SHARE, KOOP_GOLD } = await import('../js/sim/sim.js'), { TOWERS, BUYABLE, ABILITIES } = await import('../js/data/towers.js'), { ENEMIES } = await import('../js/data/enemies.js'), { MAP_ORDER } = await import('../js/data/maps.js'), { store } = await import('../js/app/store.js'), { DIFFS } = await import('../js/data/rounds.js');
let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 30) console.log('FEHLER', ...a); }, nah = (a, b) => Math.abs(a - b) < 1e-6;
const EI = Object.fromEntries(ENEMIES.map((e, i) => [e.key, i])), klein = ENEMIES.findIndex(e => !e.boss && e.total > 8 && e.kids.length > 1);
/** Runde läuft, aber es kommt nichts von selbst */
const leer = (k = 1, map = 'wiese', round = 20) => { const S = newGame({ map, diff: 'leicht', seed: 5, players: Array.from({ length: k }, (_, i) => ({ name: 'P' + i })) }); S.round = round; const z = new Sim(S); z.startRound(); for (const g of S.grp) g.i = g.n; S.grp[0].i = 0; S.grp[0].nx = 1e9; z.ev.length = 0; return z; };
const dazu = (z, t, d = 400, f = 0) => { const e = z.addEnemy(t, 0, d, f); return z.S.en.includes(e) ? e : (z.S.en.push(e), e); }, turm = (z, t, a, b, p = 0) => { const q = z.addTower(t, p, 60, 60, TOWERS[t].cost); q.a = a; q.b = b; z.recalc(); return q; };

// 1. Jede Fähigkeit: läuft, zahlt ihr Gold aus und lässt nichts liegen, das im Spielstand fehlt
const wer = {}; for (const k of BUYABLE) for (const [a, b] of [[4, 0], [0, 4], [4, 2], [2, 4]]) { const s = towerStats(k, a, b); if (s.ab) wer[s.ab] = [k, a, b]; } ok(Object.keys(ABILITIES).every(k => wer[k]), 'Fähigkeit ohne Turm', Object.keys(ABILITIES).filter(k => !wer[k]));
for (const k in wer) for (const zu2 of [0, 1]) for (const map of ['wiese', 'grotte', 'mond']) {
  const z = leer(1 + zu2, map), t = turm(z, ...wer[k]), S = z.S; for (let i = 0; i < ENEMIES.length; i++) dazu(z, i, 200 + i * 25, i % 4); for (const p of S.pl) p.gold = 100;
  // nur die Fähigkeit selbst zählt: ohne Türme, die im selben Takt schießen
  t.cd = t.cd.map(() => 1e6); while (t.cd.length < 14) t.cd.push(1e6); const l0 = S.en.reduce((q, e) => q + z.total(e), 0); z.step([{ k: 'abil', p: 0, id: t.id }]); ok(z.ev.some(e => e[0] === 'abil' && e[1] === k), 'nicht ausgelöst', k); ok(z.inc === 0 && z.born.length === 0, 'Rest im Speicher', k, z.inc);
  const weg = l0 - S.en.reduce((q, e) => q + z.total(e), 0), g = S.pl[0].gold - 100 - (k === 'beute' ? 900 * (zu2 ? KOOP_GOLD : 1) : 0); if (['mond', 'teppich', 'ruelps', 'flut', 'stinkbombe', 'honigflut'].includes(k)) ok(g > 0, 'Fähigkeit bringt kein Gold', k, weg, g); if (zu2) ok(nah(S.pl[1].gold - 100, g), 'Gold ungleich verteilt', k);
  const z2 = new Sim(JSON.parse(z.serialize())); for (let i = 0; i < 700; i++) { const c = i === 300 ? [{ k: 'abil', p: 0, id: t.id }] : null; z.step(c); z2.step(c); ok(z.inc === 0, 'Rest im Speicher', k); z.ev.length = z2.ev.length = 0; if (i % 100 === 0) ok(z.hash() === z2.hash(), 'Laden mitten in der Fähigkeit', k, i); } ok(Number.isFinite(S.pl[0].gold) && S.en.every(e => Number.isFinite(e.hp + e.d)), 'Werte', k);
}
{ const z = leer(), t = turm(z, ...wer.mond); t.cd = [1e6, 1e6, 1e6, 1e6]; let s = 0; for (const i of [0, 1, 2, 3, klein]) s += z.total(dazu(z, i, 300)); z.S.pl[0].gold = 0; z.step([{ k: 'abil', p: 0, id: t.id }]); ok(nah(z.S.pl[0].gold, s) && !z.S.en.length, 'Mondfinsternis: Gold', z.S.pl[0].gold, s); ok(t.pops === s, 'Mondfinsternis: Schaden', t.pops, s); }
{ const z = leer(2), t = turm(z, ...wer.mond); t.cd = [1e6, 1e6, 1e6, 1e6]; const s = z.total(dazu(z, klein, 300)); for (const p of z.S.pl) p.gold = 0; z.step([{ k: 'abil', p: 0, id: t.id }]); ok(z.S.pl.every(p => nah(p.gold, s * COOP_SHARE * KOOP_GOLD * z.gk)), 'Mondfinsternis zu zweit', z.S.pl.map(p => p.gold), s); }

// 2. Nachgewachsene Schichten bringen nirgends Gold
for (const [name, f] of [['mond', (z, e) => z.ability('mond', turm(z, ...wer.mond))], ['schlucken', (z, e) => z.hit(e, 1, 32, { gulp: 1, gulpL: 999 }, 1, 0)]]) { const z = leer(), e = dazu(z, 5, 300), t = z.total(e); e.gr = 2; f(z, e); ok(z.inc === t - 2 && e.dead, 'nachgewachsen', name, z.inc, t); }

// 3. Gift und Feuer: Stärkeres verdrängt Schwächeres, Gleiches frischt auf, der Takt bleibt
const G1 = { dot: 1, dotE: 30, dotT: 150 }, G4 = { dot: 2, dotE: 15, dotT: 180 }, G20 = { dot: 5, dotE: 15, dotT: 240 }, F1 = { dot: 1, dotE: 15, dotT: 120, fire: 1 };
{ const z = leer(), S = z.S, e = dazu(z, EI.o === undefined ? klein : EI.o, 300), T = S.time;
  z.applyFx(e, G1, 91, 0); ok(e.pd[0] === 1 && e.pd[1] === T + 30 && e.pd[2] === T + 150, 'erstes Gift', e.pd); S.time += 20; z.applyFx(e, G4, 7, 0); ok(e.pd[0] === 2 && e.pd[3] === 15 && e.pd[2] === T + 200 && e.pd[1] === T + 30 && e.pd[4] === 7, 'stärkeres Gift', e.pd);
  S.time += 5; const v = [...e.pd]; z.applyFx(e, G1, 91, 0); ok(String(e.pd) === String(v), 'schwächeres Gift verdrängt stärkeres', e.pd); S.time += 60; z.applyFx(e, G4, 8, 0); ok(e.pd[2] === S.time + 180, 'gleiches Gift frischt nicht auf', e.pd, S.time); z.applyFx(e, G20, 9, 0); ok(e.pd[0] === 5 && e.pd[4] === 9, 'Stinkbombe', e.pd); z.applyFx(e, F1, 9, 0); ok(e.fd[0] === 1 && e.pd[0] === 5, 'Feuer neben Gift'); e.pd[2] = S.time + 10; z.applyFx(e, G1, 3, 0); ok(e.pd[0] === 1 && e.pd[2] === S.time + 150, 'kurz vor Schluss übernimmt das schwächere', e.pd); }
for (const abstand of [1, 4, 9, 14, 40]) { // egal wie schnell getroffen wird: das Gift wirkt in seinem Takt
  const z = leer(1, 'wiese', 80), e = dazu(z, EI.D, 300); z.S.pl[0].gold = 0; const h = e.hp; for (let i = 0; i < 300; i++) { if (i % abstand === 0) z.applyFx(e, G4, 1, 0); z.step(); z.ev.length = 0; } const s = h - e.hp; ok(s >= 36 && s <= 42, 'Gift bei schnellen Treffern', abstand, s); }

// 4. „Greift schneller an“ stimmt für jeden Turm, auch für die ganz schnellen
for (const k of BUYABLE) for (const x of ['waschbaer', 'dachs']) if (k !== x) for (const [a, b] of [[0, 0], [4, 2], [2, 4]]) { let v = towerStats(k, a, b).atk.map(q => q.rate); const m = v.length; for (let l = 1; l <= 4; l++) { const w = towerStats(k, a, b, x, l).atk.slice(0, m).map(q => q.rate); ok(w.every((q, i) => q < v[i] || q === 2), 'nicht schneller', k, x, l, v, w); v = w; } }

// 5. Lange Partien mit allem: Gold, Leben und Zähler bleiben sauber, das Gold passt zu den geplatzten Schichten
let seed = +process.argv[2] || 3; const r = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), pick = l => l[Math.floor(r() * l.length)];
for (let g = 0; g < 10; g++) {
  const map = MAP_ORDER[(g * 7 + (seed & 15)) % MAP_ORDER.length], k = 1 + g % 2, S = newGame({ map, diff: 'leicht', seed: seed + g, players: [{ name: 'A' }, { name: 'B' }].slice(0, k) }); S.round = 12 + g * 9; S.auto = 1; S.lives = 1e6; for (const p of S.pl) p.gold = 1e6; const z = new Sim(S);
  for (let i = 0; i < 26; i++) for (let v = 0; v < 40; v++) { const t = pick(BUYABLE), x = Math.round(r() * 1280), y = Math.round(r() * 720); if (z.canPlace(t, x, y)) { const q = z.addTower(t, i % k, x, y, TOWERS[t].cost); const h = r() < 0.5; q.a = h ? 4 : 2; q.b = h ? 2 : 4; if (r() < 0.6) { const l = BUYABLE.filter(j => j !== t); q.es = pick(l); q.el = 1 + Math.floor(r() * 4); if (r() < 0.5) { q.es2 = pick(l.filter(j => j !== q.es)); q.el2 = 1 + Math.floor(r() * 4); } } break; } }
  z.recalc(); for (let i = 0; i < 2400 && S.phase !== 'lost'; i++) { const c = i % 9 ? null : S.tw.filter(t => { const s = z.st.get(t.id); return s && s.ab && t.ab <= S.time; }).slice(0, 2).map(t => ({ k: 'abil', p: t.p, id: t.id })); const p0 = S.pl.reduce((a, p) => a + p.pops, 0), g0 = S.pl.map(p => p.gold); z.step(c); const dp = S.pl.reduce((a, p) => a + p.pops, 0) - p0; z.ev.length = 0;
    if (z.inc !== 0 || z.born.length || !(dp >= 0) || S.pl.some((p, j) => !Number.isFinite(p.gold) || p.gold < g0[j] - 1e-6) || S.en.some(e => !(e.hp > 0) || !(e.gr >= 0) || !Number.isFinite(e.d)) || S.tw.some(t => !Number.isFinite(t.pops))) { ok(0, 'Partie', map, S.round, i, z.inc, z.born.length, dp); break; } }
  n++; }

// 6. Spielstand mit Unsinn darin verändert nichts außerhalb
{ const t = btoa('{"v":1,"st":{"pops":5},"__proto__":{"boese":1},"set":{"__proto__":{"boese":1}},"xp":"abc","perks":{"quatsch":3},"name":7}'); store.import(t); ok(({}).boese === undefined && Object.prototype.boese === undefined, 'Prototyp verändert'); ok(store.p.st.pops === 5 && store.p.xp === 0 && !store.p.perks.quatsch && store.p.name === '', 'Reparatur', store.p.xp, store.p.perks, store.p.name); ok(!store.import('Unsinn') && !store.import(''), 'Unsinn angenommen'); }

// 7. Der letzte Schlag einer Runde lässt sehr viele auf einmal platzen: Jeder Platzer zählt, und Rundenende, Sieg und Niederlage kommen an. Früher war nach 700 Ereignissen Schluss, dann blieb das Spiel nach dem Sieg stehen
for (const m of [10, 699, 700, 2500]) for (const won of [1, 0]) {
  const z = leer(1, 'dino', DIFFS.leicht.end), S = z.S; S.grp[0].i = S.grp[0].n; for (let i = 0; i < m; i++) dazu(z, 0, 100 + i % 800).hp = 1; const war = z.towers; z.towers = function () { z.towers = war; for (const e of [...S.en]) z.hurt(e, 1e6, 255, 0, 0); if (!won) S.lives = 0; return war.call(z); }; z.step();
  const g = k => z.ev.filter(e => e[0] === k).length; ok(S.phase === (won ? 'won' : 'lost') && g('pop') === m && g(won ? 'won' : 'lost') === 1 && g('roundEnd') === won, 'Ende geht unter', m, won, S.phase, z.ev.length, g('pop'), g('won'), g('lost')); }
{ const z = leer(); for (let i = 0; i < 5000; i++) z.emit('boom', 1, 1, 1, ''); ok(z.ev.length === 700, 'Schau ist begrenzt', z.ev.length); for (let i = 0; i < 30000; i++) z.emit('pop', 1, 1, 0); z.step(); ok(z.ev.length < 700, 'ohne Zuhörer läuft die Liste voll', z.ev.length); }
{ const { readFileSync } = await import('node:fs'), lies = f => readFileSync(new URL('../js/' + f, import.meta.url), 'utf8'), schau = [...lies('sim/sim.js').match(/SCHAU = new Set\(\[([^\]]*)/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]); ok(schau.length > 10, 'Liste der Schau'); // was gezählt wird, darf nicht wegfallen
  for (const [f, a] of [['app/store.js', 'export class Tally'], ['app/missionen.js', 'export class Zaehler'], ['app/mitspieler.js', '  hoer(e)']]) { const t = lies(f), q = t.slice(t.indexOf(a)); ok(t.includes(a), 'Zähler fehlt', f); for (const k of schau) ok(!q.includes(`case '${k}'`), 'zählt mit, ist aber nur Schau', f, k); } }
console.log(`${n} Prüfungen, ${Object.keys(wer).length} Fähigkeiten, ${bad} Fehler`); process.exit(bad ? 1 : 0);
