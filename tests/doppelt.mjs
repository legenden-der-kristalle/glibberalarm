// Doppelt mischen: alle Kombinationen, Regeln, Preise, Namen, alte Spielstände und gemeinsames Mischen
import { Sim, newGame, towerStats } from '../js/sim/sim.js';
import { TOWERS, BUYABLE, PAARE, DREIER } from '../js/data/towers.js';
import { ESS, ZWEI, essenz, ESS_ORDER, fusionName, mixKey, mixOf, mixBits, bitsOf, kraftAus, kraftWeg, FUSE_COST, FUSE_COST2, essLevel } from '../js/data/fusion.js';
let n = 0, bad = 0; const err = (...a) => { if (++bad < 30) console.log('FEHLER', ...a); }, ok = (v, ...a) => { n++; if (!v) err(...a); };
ok(ESS_ORDER.length === BUYABLE.length && new Set(ESS_ORDER).size === BUYABLE.length && BUYABLE.every(k => ESS_ORDER.includes(k)), 'Reihenfolge unvollständig');

// 1. Namen und Werte aller Paare
ok(BUYABLE.every(k => ZWEI[k]) && Object.keys(ZWEI).length === BUYABLE.length, 'zweite Kräfte unvollständig');
const namen = new Map(); let paare = 0, lang = '';
for (const c of BUYABLE) for (const x of BUYABLE) for (const y of BUYABLE) {
  if (x === y) continue; // die eigene Art darf dabei sein
  ok(mixKey(x, y) === mixKey(y, x), 'Schlüssel hängt an der Reihenfolge', x, y);
  for (const [a, b, l1, l2] of [[0, 0, 1, 1], [4, 2, 4, 4], [2, 4, 1, 4], [4, 4, 3, 2]]) for (const [v1, v2] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
    const s = towerStats(c, a, b, x, l1, y, l2, null, null, v1, v2), r = JSON.stringify(s); n++;
    if (r !== JSON.stringify(towerStats(c, a, b, y, l2, x, l1, null, null, v2, v1))) err('Reihenfolge ändert die Werte', c, x, y);
    if (/null|NaN/.test(r)) err('ungültiger Wert', c, x, y, r.slice(0, 200));
    if (s.atk.length > 14) err('zu viele Angriffe', c, x, y, s.atk.length);
    for (const q of s.atk) if (!(q.rate >= 2) || q.dmg < 0) err('Angriff', c, x, y, JSON.stringify(q));
    if (!(s.range > 0)) err('Reichweite', c, x, y, s.range);
    // zwei Zutaten dürfen nie weniger Angriffe haben als eine
    const e1 = towerStats(c, a, b, x, l1, '', 0, null, null, v1), e2 = towerStats(c, a, b, y, l2, '', 0, null, null, v2); if (s.atk.length < Math.max(e1.atk.length, e2.atk.length)) err('Angriff verloren', c, x, y);
  }
  if (x < y) { paare++; for (let v = 0; v < 4; v++) { const w = fusionName(c, mixKey(x, y), v); if (/undefined/.test(w)) err('Name', c, x, y, w); if (w.length > lang.length) lang = w; if (namen.has(w)) err('Name doppelt', w, c, x, y, namen.get(w)); namen.set(w, [c, x, y]); } }
}
for (const c of BUYABLE) for (const x of BUYABLE) for (const v of [0, 1]) { const w = fusionName(c, x, v); ok(!namen.has(w) && !/undefined/.test(w), 'Name doppelt', w); namen.set(w, [c, x]); }
// Zwei Kräfte je Zutat: Beide tun in jedem Träger etwas, und zwar nicht dasselbe. Der weiter ausgebaute Weg entscheidet, bei Gleichstand der grüne
for (const x of BUYABLE) { ok(ESS[x].t !== ZWEI[x].t && ESS[x].pre !== ZWEI[x].pre && !/undefined|NaN/.test(ZWEI[x].t + ZWEI[x].d + ZWEI[x].pre), 'zweite Kraft', x);
  for (const c of BUYABLE) { const g = kraftAus(c, x, 4, 2), r = kraftAus(c, x, 2, 4), J = (v, l) => JSON.stringify(towerStats(c, 4, 2, x, l, '', 0, null, null, v)), o = JSON.stringify(towerStats(c, 4, 2)); ok(g !== r && kraftAus(c, x, 0, 0) === g && kraftAus(c, x, 2, 2) === g && kraftAus(c, x, 0, 1) === r && kraftWeg(c, x, g) === 0 && kraftWeg(c, x, r) === 1, 'Weg', c, x);
    for (let l = 1; l < 5; l++) ok(J(0, l) !== J(1, l) && J(1, l) !== o && (l < 2 || J(1, l) !== J(1, l - 1)), 'Kraft ohne Unterschied', c, x, l); ok(J(undefined, 2) === J(0, 2), 'alte Aufrufe'); } }
ok(kraftAus('igel', 'fuchs', 2, 4) === 0 && kraftAus('igel', 'hase', 4, 2) === 0 && kraftAus('igel', 'igel', 4, 2) === 0, 'erste Kräfte gehören zum richtigen Weg');
for (const [x, y] of [['igel', 'hase'], ['ente', 'dachs']]) for (const v of [0, 1]) for (const w of [0, 1]) ok(mixBits(x, v, y, w) === mixBits(y, w, x, v), 'Bits hängen an der Reihenfolge');
ok(paare === DREIER && paare === 22680 && PAARE === 1296, 'Anzahl', paare);
// Zwillingskraft: jeder Turm hat etwas davon, je Stufe mehr, und sie schadet nie
for (const c of BUYABLE) for (const [a, b] of [[0, 0], [4, 2], [2, 4], [4, 4]]) { let vor = towerStats(c, a, b); for (const v of [0, 1]) for (let l = 1; l < 5; l++) { if (l < 2) vor = towerStats(c, a, b); const s = towerStats(c, a, b, c, l, '', 0, null, null, v); ok(JSON.stringify(s) !== JSON.stringify(vor) && s.atk.length === vor.atk.length && s.atk.every((q, i) => q.rate <= vor.atk[i].rate && (q.rng || 0) >= (vor.atk[i].rng || 0)) && s.range >= vor.range, 'Zwillingskraft', c, a, b, l); vor = s; } ok(essenz(c, c).t === 'Zwillingskraft' && essenz(c, c, 1).t === 'Zwillingswucht' && (c === 'igel' || essenz(c, 'igel') === ESS.igel), 'essenz'); }

// 2. Regeln im Spiel
const neu = (k = 1) => { const S = newGame({ map: 'wiese', diff: 'leicht', seed: 7, players: Array.from({ length: k }, (_, i) => ({ name: 'P' + i })) }), z = new Sim(S); for (const p of S.pl) p.gold = 1e6; return z; };
const turm = (z, t, a = 0, b = 0, p = 0) => { const q = z.addTower(t, p, 100 + z.S.tw.length * 7, 100, TOWERS[t].cost); q.a = a; q.b = b; z.recalc(); return q; }, tu = (z, c) => { z.ev.length = 0; z.step([c]); return z.ev.map(e => e[0]); };
{ const z = neu(), a = turm(z, 'igel', 2, 0), b = turm(z, 'hase', 4, 2), c = turm(z, 'hase'), d = turm(z, 'igel'), e = turm(z, 'eule'), f = turm(z, 'eule', 3), g = turm(z, 'ente'); a.pops = 10; b.pops = 5; f.pops = 7;
  ok(!z.canFuse(a, a) && z.canFuse(a, d) && z.canFuse(d, a), 'gleiche Art'); let gold = z.S.pl[0].gold, c1 = z.fuseCost(0, 3, a); tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id }); ok(a.es === 'hase' && a.el === 3 && !a.es2 && gold - z.S.pl[0].gold === c1, 'erste Zutat', a, c1);
  ok(!z.canFuse(a, c), 'Hase zweimal'); ok(!z.canFuse(e, a), 'gemischter Turm als Zutat'); const inv = a.inv; tu(z, { k: 'fuse', p: 0, a: a.id, b: c.id }); ok(!a.es2 && z.byT.has(c.id), 'Hase zweimal trotz Befehl');
  gold = z.S.pl[0].gold; const c2 = z.fuseCost(0, 2, a); z.ev.length = 0; z.step([{ k: 'fuse', p: 0, a: a.id, b: f.id }]); const ev = z.ev.find(q => q[0] === 'fuse'); ok(ev && ev[9] === 'hase' && ev[3] === 'eule', 'Ereignis', ev);
  ok(a.es2 === 'eule' && a.el2 === 2 && a.es === 'hase' && gold - z.S.pl[0].gold === c2 && c2 > c1 / 3 && a.inv === inv + c2 + f.inv, 'zweite Zutat', a); ok(a.pops >= 22, 'Schaden', a.pops); ok(!z.byT.has(f.id), 'Zutat bleibt stehen'); ok(z.st.get(a.id).camo === 1, 'Nachtaugen wirken nicht');
  ok(!z.canFuse(a, g), 'dritte Zutat'); tu(z, { k: 'fuse', p: 0, a: a.id, b: g.id }); ok(z.byT.has(g.id), 'dritte Zutat trotz Befehl'); ok(!z.canFuse(g, a), 'doppelt gemischter als Zutat');
  const h = z.hash(), z2 = new Sim(JSON.parse(z.serialize())), a2 = z2.byT.get(a.id); ok(z2.hash() === h && mixOf(a2) === mixOf(a) && JSON.stringify(z2.st.get(a.id)) === JSON.stringify(z.st.get(a.id)), 'Laden'); ok(z.sellValue(a) === Math.floor(a.inv * 0.75), 'Verkaufswert');
  // Ausbauen geht auch danach noch
  ok(!z.canFuse(d, a), 'gemischter Igel als Zutat'); const up = tu(z, { k: 'up', p: 0, id: a.id, path: 0 }); ok(up.includes('up') && a.a === 3 && a.es2 === 'eule', 'Ausbau danach', up); }
{ const z = neu(), a = turm(z, 'baer'), b = turm(z, 'fuchs'), c = turm(z, 'pilz'); tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id }); z.S.pl[0].gold = z.fuseCost(0, 1, a) - 1; const e = tu(z, { k: 'fuse', p: 0, a: a.id, b: c.id }); ok(e.includes('deny') && !a.es2, 'zu wenig Gold'); z.S.pl[0].gold++; tu(z, { k: 'fuse', p: 0, a: a.id, b: c.id }); ok(a.es2 === 'pilz' && z.S.pl[0].gold >= 0 && z.S.pl[0].gold < 1, 'genau genug Gold'); }
// Zwei Gleiche: je Weg die höhere Stufe, danach geht noch eine fremde Zutat, aber keine dritte gleiche
{ const z = neu(), a = turm(z, 'igel', 4, 1), b = turm(z, 'igel', 2, 4), c = turm(z, 'igel'), d = turm(z, 'hase', 1, 0), e = turm(z, 'eule'), g = z.S.pl[0].gold, k = z.fuseCost(0, 3, a), i = a.inv + b.inv; a.pops = 9; b.pops = 4; const ev = tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id });
  ok(ev.includes('fuse') && a.a === 4 && a.b === 2 && a.es === 'igel' && a.el === 3 && !z.byT.has(b.id) && g - z.S.pl[0].gold === k && a.inv === i + k && a.pops >= 13, 'zwei Igel', a); ok(JSON.stringify(z.st.get(a.id).atk[0]) === JSON.stringify(towerStats('igel', 4, 2, 'igel', 3, '', 0, null, null, 1).atk[0]), 'Werte'); ok(!z.canUp(a, 0) && !z.canUp(a, 1), 'voll ausgebaut');
  ok(!z.canFuse(a, c) && !tu(z, { k: 'fuse', p: 0, a: a.id, b: c.id }).includes('fuse'), 'dritter Igel'); tu(z, { k: 'fuse', p: 0, a: a.id, b: d.id }); ok(a.es2 === 'hase' && a.a === 4 && a.b === 2, 'Hase dazu'); ok(!z.canFuse(a, e), 'dritte Zutat');
  tu(z, { k: 'fuse', p: 0, a: c.id, b: e.id }); const f = turm(z, 'igel', 3, 0); tu(z, { k: 'fuse', p: 0, a: c.id, b: f.id }); ok(c.es === 'eule' && c.es2 === 'igel' && c.a === 3 && c.b === 0, 'erst Eule, dann Igel', c); const h = z.hash(), y = new Sim(JSON.parse(z.serialize())); ok(y.hash() === h && JSON.stringify(y.st.get(a.id)) === JSON.stringify(z.st.get(a.id)), 'Laden mit Zwilling'); }
// Der zweite Weg endet bei Stufe 2, ungemischt wie gemischt; der Preis bleibt durch das Mischen gleich
for (const c of BUYABLE) { const z = neu(), a = turm(z, c, 4, 1), p = turm(z, c, 0, 1), d = turm(z, c === 'igel' ? 'hase' : 'igel'), up = () => { z.S.pl[0].gold = 1e7; return tu(z, { k: 'up', p: 0, id: a.id, path: 1 }).includes('up'); }; tu(z, { k: 'fuse', p: 0, a: a.id, b: d.id }); const t = z.upCost(a, 1); ok(z.canUp(a, 1) && t === z.upCost(p, 1), 'Preis des zweiten Wegs', c, t); const i = a.inv; ok(up() && a.b === 2 && a.inv === i + t && !z.canUp(a, 1) && !up() && a.b === 2, 'zweiter Weg endet bei 2', c, a.b); }
// Zwei Gleiche mit verschiedenen Hauptwegen: der Turm, der bleibt, behält seinen
for (const [a1, b1, a2, b2, a3, b3] of [[1, 4, 4, 0, 2, 4], [4, 0, 2, 3, 4, 2], [0, 0, 1, 4, 1, 4], [2, 2, 4, 1, 4, 2], [3, 1, 4, 2, 4, 2], [0, 3, 3, 0, 2, 3], [1, 2, 4, 0, 4, 2]]) { const z = neu(), a = turm(z, 'fuchs', a1, b1), b = turm(z, 'fuchs', a2, b2); tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id }); ok(a.a === a3 && a.b === b3, 'Hauptweg', [a1, b1, a2, b2], [a.a, a.b]); }
// Spiel aus der Zeit, als beide Wege bis 4 gingen: es behält, was es hat, mehr geht nicht
{ const z = neu(), a = turm(z, 'igel', 4, 3); a.es = 'hase'; a.el = 2; z.recalc(); const y = new Sim(JSON.parse(z.serialize())), q = y.byT.get(a.id); ok(q.a === 4 && q.b === 3 && !y.canUp(q, 1) && !y.canUp(q, 0) && y.hash() === z.hash(), 'alter Stand mit zwei langen Wegen'); }
// Welche Kraft hineinkommt, steht danach im Turm, im Ereignis und im Spielstand
{ const z = neu(), a = turm(z, 'igel', 2, 0), b = turm(z, 'hase', 1, 3), c = turm(z, 'fuchs', 3, 1), d = turm(z, 'hase', 1, 0); z.ev.length = 0; z.step([{ k: 'fuse', p: 0, a: a.id, b: b.id }]); const e = z.ev.find(q => q[0] === 'fuse'); ok(a.es === 'hase' && a.ev === 1 && a.ev2 === 0 && e[10] === 1 && bitsOf(a) === 1, 'rote Kraft', a, e);
  z.ev.length = 0; z.step([{ k: 'fuse', p: 0, a: a.id, b: c.id }]); const f = z.ev.find(q => q[0] === 'fuse'); ok(a.es2 === 'fuchs' && a.ev2 === 1 && f[10] === 1 && bitsOf(a) === 3 && z.st.get(a.id).atk.some(q => q.spr === 'flamme') && z.st.get(a.id).atk.some(q => q.spr === 'schnee'), 'zweite Zutat, zweite Kraft', a); ok(!z.canFuse(a, d), 'dieselbe Art geht auch mit der anderen Kraft nicht noch einmal');
  const y = new Sim(JSON.parse(z.serialize())); ok(y.hash() === z.hash() && JSON.stringify(y.st.get(a.id)) === JSON.stringify(z.st.get(a.id)), 'Laden mit Kräften'); }
// Vier Mägen: Der Turm wird mit seinem Schaden stärker, auch nach dem Laden gleich
{ const z = neu(), a = turm(z, 'igel', 3, 0), b = turm(z, 'ziege', 2, 4); tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id }); const v = z.st.get(a.id).atk[0].dmg; a.pops = 5000; for (let i = 0; i < 31; i++) z.step(null); const w = z.st.get(a.id).atk[0].dmg; ok(a.ev === 1 && a.bst > 2 && w > v, 'Vier Mägen', a.bst, v, w); const y = new Sim(JSON.parse(z.serialize())); ok(y.st.get(a.id).atk[0].dmg === w && y.hash() === z.hash(), 'Vier Mägen nach dem Laden'); }
// Abgeguckt: ein Angriff vom nächsten Nachbarn kommt dazu, ohne Nachbarn bleibt es bei der Farbe
{ const z = neu(), a = turm(z, 'hase', 3, 0), b = turm(z, 'chamaeleon', 0, 3); tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id }); const n1 = z.st.get(a.id).atk.length; turm(z, 'igel', 2, 0); const s = z.st.get(a.id); ok(n1 === towerStats('hase', 3, 0).atk.length + 1 && s.atk.length > n1 && s.abv.join() === 'igel', 'Abgeguckt', n1, s.atk.length, s.abv); }
// Spielstand aus der Zeit vor dem doppelten Mischen
{ const z = neu(), a = turm(z, 'igel'), b = turm(z, 'hase'), c = turm(z, 'fuchs'); tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id }); const S = JSON.parse(z.serialize()); for (const t of S.tw) for (const k of ['es2', 'el2', 'ev', 'ev2', 'bst']) delete t[k]; const y = new Sim(S), a2 = y.byT.get(a.id); ok(a2.es2 === 0 && a2.ev === 0 && mixOf(a2) === 'hase' && JSON.stringify(y.st.get(a.id)) === JSON.stringify(z.st.get(a.id)), 'alter Stand'); tu(y, { k: 'fuse', p: 0, a: a.id, b: c.id }); ok(a2.es2 === 'fuchs', 'alter Stand: zweite Zutat'); }
// 3. Zu zweit: Zutat der anderen Person als zweite Zutat
{ const z = neu(2), a = turm(z, 'krake'), b = turm(z, 'biber'), c = turm(z, 'schaf', 4, 2, 1), w = turm(z, 'biber', 0, 0, 1), d = turm(z, 'ente'), m = turm(z, 'pilz', 4, 0), o = turm(z, 'pilz', 0, 3, 1); tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id }); ok(!tu(z, { k: 'fuseAsk', p: 0, a: a.id, b: w.id }).includes('ask'), 'gleiche Art erfragen'); ok(tu(z, { k: 'fuseAsk', p: 0, a: a.id, b: c.id }).includes('ask'), 'fragen');
  const g0 = z.S.pl[0].gold, g1 = z.S.pl[1].gold, v = z.sellValue(c), k = z.fuseCost(0, 4, a), e = tu(z, { k: 'fuseAns', p: 1, ok: 1 }); ok(e.includes('fuse') && a.es2 === 'schaf' && a.el2 === 4 && g0 - z.S.pl[0].gold === k && z.S.pl[1].gold - g1 === v, 'gemeinsam', e, a);
  ok(tu(z, { k: 'fuseAsk', p: 0, a: m.id, b: o.id }).includes('ask') && tu(z, { k: 'fuseAns', p: 1, ok: 1 }).includes('fuse') && m.es === 'pilz' && m.a === 4 && m.b === 2, 'zwei Gleiche gemeinsam', m);
  // zwischen Frage und Antwort anders gemischt: nichts passiert, nur die Frage endet
  const x = turm(z, 'fuchs'), y = turm(z, 'eule', 0, 0, 1); tu(z, { k: 'fuseAsk', p: 0, a: x.id, b: y.id }); tu(z, { k: 'fuse', p: 0, a: x.id, b: d.id }); const f = tu(z, { k: 'fuseAns', p: 1, ok: 1 }); ok(f.includes('askEnd') && !f.includes('fuse') && !x.es2 && z.byT.has(y.id) && !z.S.ask, 'überholte Frage', f); }
ok(FUSE_COST2.every((v, i) => !i || v > FUSE_COST[i]) && essLevel(4, 2, 1) === 4, 'Preise');

// 4. Jede Kombination kämpft: alle Paare eines Trägers, verteilt auf viele kleine Spiele, mit Laden mittendrin
let spiele = 0, most = 0, takt = 0; const t0 = performance.now(), alle = []; for (const c of BUYABLE) for (let i = 0; i < ESS_ORDER.length; i++) for (let j = i + 1; j < ESS_ORDER.length; j++) { const x = ESS_ORDER[i], y = ESS_ORDER[j]; alle.push([c, x, y]); }
for (let k = 0; k < alle.length; k += 24) {
  const S = newGame({ map: ['wiese', 'mond', 'keks'][spiele % 3], diff: 'leicht', seed: 11 + k, players: [{ name: 'P' }] }); let z = new Sim(S); S.round = 38 + spiele % 30; S.lives = S.maxLives = 1e9; const W = z.paths[0];
  alle.slice(k, k + 24).forEach(([c, x, y], i) => { const at = Math.floor(W.xs.length * (0.1 + 0.8 * i / 24)), t = z.addTower(c, 0, Math.round(W.xs[at]) + (i % 2 ? 46 : -46), Math.round(W.ys[at]) + 30, 1000), l = 1 + (i + spiele) % 4; [t.a, t.b] = [[4, 2], [2, 4], [4, 4], [3, 3]][(i + spiele) % 4]; if (i % 3) { t.es = x; t.el = l; t.es2 = y; t.el2 = 5 - l; } else { t.es = y; t.el = l; t.es2 = x; t.el2 = 5 - l; } const v = (i + spiele * 3) % 4; t.ev = v & 1; t.ev2 = v >> 1; }); z.recalc();
  z.step([{ k: 'ready', p: 0, v: 1 }]); for (let i = 0; i < 1100 && z.S.phase === 'run'; i++) { const ab = i % 200 === 60 ? z.S.tw.filter(t => !TOWERS[t.t].hidden).map(t => ({ k: 'abil', p: 0, id: t.id })) : null; z.step(ab); z.ev.length = 0; takt++; most = Math.max(most, z.S.sh.length + z.S.tr.length); if (i === 400) { const s = z.serialize(); if (/null,|NaN/.test(s) && /NaN/.test(s)) err('NaN im Stand', k); const h = z.hash(), q = new Sim(JSON.parse(s)); if (q.hash() !== h) err('Laden im Kampf', k); z = q; } }
  for (const p of [...z.S.sh, ...z.S.tr, ...z.S.en]) if (!Number.isFinite(p.x + p.y)) { err('Ort', k, JSON.stringify(p).slice(0, 160)); break; } for (const t of z.S.tw) if (!Number.isFinite(t.pops) || t.pops < 0) err('Schaden', t.t, t.es, t.es2, t.pops); n++; spiele++;
}
const ms = (performance.now() - t0) / takt;

// 5. Ausbauen mitten im Kampf: Neue Angriffe schieben sich vor die der Zutat, was sich ein Angriff gemerkt hat, darf keinen anderen treffen
let stufen = 0; const merkt = ESS_ORDER.filter(x => towerStats('igel', 0, 0, x, 4).atk.some(q => ['strahl', 'back', 'happs', 'brenn', 'garde'].includes(q.k)));
ok(merkt.length === 5, 'Zutaten mit Gedächtnis', merkt.join()); const paar = BUYABLE.flatMap(c => [...ESS_ORDER.map(x => [c, x, '']), ...merkt.flatMap(x => merkt.filter(y => y !== x).map(y => [c, x, y]))]);
for (const seite of ['a', 'b']) for (let k = 0; k < paar.length; k += 17) {
  const S = newGame({ map: ['garten', 'teich', 'bahn'][k % 3], diff: 'leicht', seed: 5 + k, players: [{ name: 'P' }] }), z = new Sim(S), W = z.paths[0]; S.round = 45 + k % 20; S.lives = S.maxLives = 1e9; S.pl[0].gold = 1e9;
  const l = paar.slice(k, k + 17).map(([c, x, y], i) => { const at = Math.floor(W.xs.length * (0.05 + 0.6 * i / 17)), t = z.addTower(c, 0, Math.round(W.xs[at]) + (i % 2 ? 46 : -46), Math.round(W.ys[at]) + 30, 1000); t.es = x; t.el = 4; if (y) { t.es2 = y; t.el2 = 4; } return t; }); z.recalc();
  z.step([{ k: 'ready', p: 0, v: 1 }]); try { for (let i = 0; i < 700 && S.phase === 'run'; i++) { const vor = l.map(t => t[seite]); z.step(i > 90 && i % 110 === 0 ? l.map(t => ({ k: 'up', p: 0, id: t.id, path: seite === 'b' ? 1 : 0 })) : null); z.ev.length = 0; stufen += l.filter((t, j) => t[seite] > vor[j]).length; } } catch (e) { err('Ausbau im Kampf', seite, l.map(t => t.t + '+' + mixOf(t)).join(' '), e.message); }
  if (l.some(t => !Number.isFinite(t.pops))) err('Schaden nach Ausbau', k); n++;
}
ok(stufen > paar.length * 7, 'zu wenige Stufen', stufen);
console.log(`${n} Prüfungen, ${paare} Doppelmischungen, ${spiele} Kämpfe, ${stufen} Ausbauten im Kampf, höchstens ${most} Geschosse, ${ms.toFixed(2)} ms je Takt mit 24 Türmen, längster Name „${lang}“ (${lang.length}), ${bad} Fehler`);
process.exit(bad ? 1 : 0);
