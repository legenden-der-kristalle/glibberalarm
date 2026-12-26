// Doppelt mischen: alle 2448 Kombinationen, Regeln, Preise, Namen, alte Spielstände und gemeinsames Mischen
import { Sim, newGame, towerStats } from '../js/sim/sim.js';
import { TOWERS, BUYABLE } from '../js/data/towers.js';
import { ESS, ESS_ORDER, fusionName, mixKey, mixOf, FUSE_COST, FUSE_COST2, essLevel } from '../js/data/fusion.js';
let n = 0, bad = 0; const err = (...a) => { if (++bad < 30) console.log('FEHLER', ...a); }, ok = (v, ...a) => { n++; if (!v) err(...a); };
ok(ESS_ORDER.length === 18 && new Set(ESS_ORDER).size === 18 && BUYABLE.every(k => ESS_ORDER.includes(k)), 'Reihenfolge unvollständig');

// 1. Namen und Werte aller Paare
const namen = new Map(); let paare = 0, lang = '';
for (const c of BUYABLE) for (const x of BUYABLE) for (const y of BUYABLE) {
  if (x === y || c === x || c === y) continue;
  ok(mixKey(x, y) === mixKey(y, x), 'Schlüssel hängt an der Reihenfolge', x, y);
  for (const [a, b] of [[0, 0], [4, 2], [2, 4]]) for (const [l1, l2] of [[1, 1], [4, 4], [1, 4]]) {
    const s = towerStats(c, a, b, x, l1, y, l2), r = JSON.stringify(s); n++;
    if (r !== JSON.stringify(towerStats(c, a, b, y, l2, x, l1))) err('Reihenfolge ändert die Werte', c, x, y);
    if (/null|NaN/.test(r)) err('ungültiger Wert', c, x, y, r.slice(0, 200));
    if (s.atk.length > 14) err('zu viele Angriffe', c, x, y, s.atk.length);
    for (const q of s.atk) if (!(q.rate >= 2) || q.dmg < 0) err('Angriff', c, x, y, JSON.stringify(q));
    if (!(s.range > 0)) err('Reichweite', c, x, y, s.range);
    // zwei Zutaten dürfen nie weniger Angriffe haben als eine
    const e1 = towerStats(c, a, b, x, l1), e2 = towerStats(c, a, b, y, l2); if (s.atk.length < Math.max(e1.atk.length, e2.atk.length)) err('Angriff verloren', c, x, y);
  }
  if (x < y) { paare++; const w = fusionName(c, mixKey(x, y)); if (/undefined/.test(w)) err('Name', c, x, y, w); if (w.length > lang.length) lang = w; if (namen.has(w)) err('Name doppelt', w, c, x, y, namen.get(w)); namen.set(w, [c, x, y]); }
}
for (const c of BUYABLE) for (const x of BUYABLE) if (c !== x) { const w = fusionName(c, x); ok(!namen.has(w), 'Name doppelt', w); namen.set(w, [c, x]); }
ok(paare === 2448, 'Anzahl', paare);

// 2. Regeln im Spiel
const neu = (k = 1) => { const S = newGame({ map: 'wiese', diff: 'leicht', seed: 7, players: Array.from({ length: k }, (_, i) => ({ name: 'P' + i })) }), z = new Sim(S); for (const p of S.pl) p.gold = 1e6; return z; };
const turm = (z, t, a = 0, b = 0, p = 0) => { const q = z.addTower(t, p, 100 + z.S.tw.length * 7, 100, TOWERS[t].cost); q.a = a; q.b = b; z.recalc(); return q; }, tu = (z, c) => { z.ev.length = 0; z.step([c]); return z.ev.map(e => e[0]); };
{ const z = neu(), a = turm(z, 'igel', 2, 0), b = turm(z, 'hase', 4, 2), c = turm(z, 'hase'), d = turm(z, 'igel'), e = turm(z, 'eule'), f = turm(z, 'eule', 3), g = turm(z, 'ente'); a.pops = 10; b.pops = 5; f.pops = 7;
  ok(!z.canFuse(a, a) && !z.canFuse(a, d), 'gleiche Art'); let gold = z.S.pl[0].gold, c1 = z.fuseCost(0, 3, a); tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id }); ok(a.es === 'hase' && a.el === 3 && !a.es2 && gold - z.S.pl[0].gold === c1, 'erste Zutat', a, c1);
  ok(!z.canFuse(a, c), 'Hase zweimal'); ok(!z.canFuse(e, a), 'gemischter Turm als Zutat'); const inv = a.inv; tu(z, { k: 'fuse', p: 0, a: a.id, b: c.id }); ok(!a.es2 && z.byT.has(c.id), 'Hase zweimal trotz Befehl');
  gold = z.S.pl[0].gold; const c2 = z.fuseCost(0, 2, a); z.ev.length = 0; z.step([{ k: 'fuse', p: 0, a: a.id, b: f.id }]); const ev = z.ev.find(q => q[0] === 'fuse'); ok(ev && ev[9] === 'hase' && ev[3] === 'eule', 'Ereignis', ev);
  ok(a.es2 === 'eule' && a.el2 === 2 && a.es === 'hase' && gold - z.S.pl[0].gold === c2 && c2 > c1 / 3 && a.inv === inv + c2 + f.inv, 'zweite Zutat', a); ok(a.pops >= 22, 'Schaden', a.pops); ok(!z.byT.has(f.id), 'Zutat bleibt stehen'); ok(z.st.get(a.id).camo === 1, 'Nachtaugen wirken nicht');
  ok(!z.canFuse(a, g), 'dritte Zutat'); tu(z, { k: 'fuse', p: 0, a: a.id, b: g.id }); ok(z.byT.has(g.id), 'dritte Zutat trotz Befehl'); ok(!z.canFuse(g, a), 'doppelt gemischter als Zutat');
  const h = z.hash(), z2 = new Sim(JSON.parse(z.serialize())), a2 = z2.byT.get(a.id); ok(z2.hash() === h && mixOf(a2) === mixOf(a) && JSON.stringify(z2.st.get(a.id)) === JSON.stringify(z.st.get(a.id)), 'Laden'); ok(z.sellValue(a) === Math.floor(a.inv * 0.75), 'Verkaufswert');
  // Ausbauen geht auch danach noch
  const up = tu(z, { k: 'up', p: 0, id: a.id, path: 0 }); ok(up.includes('up') && a.a === 3 && a.es2 === 'eule', 'Ausbau danach', up); }
{ const z = neu(), a = turm(z, 'baer'), b = turm(z, 'fuchs'), c = turm(z, 'pilz'); tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id }); z.S.pl[0].gold = z.fuseCost(0, 1, a) - 1; const e = tu(z, { k: 'fuse', p: 0, a: a.id, b: c.id }); ok(e.includes('deny') && !a.es2, 'zu wenig Gold'); z.S.pl[0].gold++; tu(z, { k: 'fuse', p: 0, a: a.id, b: c.id }); ok(a.es2 === 'pilz' && z.S.pl[0].gold >= 0 && z.S.pl[0].gold < 1, 'genau genug Gold'); }
// Spielstand aus der Zeit vor dem doppelten Mischen
{ const z = neu(), a = turm(z, 'igel'), b = turm(z, 'hase'), c = turm(z, 'fuchs'); tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id }); const S = JSON.parse(z.serialize()); for (const t of S.tw) { delete t.es2; delete t.el2; } const y = new Sim(S), a2 = y.byT.get(a.id); ok(a2.es2 === 0 && mixOf(a2) === 'hase', 'alter Stand'); tu(y, { k: 'fuse', p: 0, a: a.id, b: c.id }); ok(a2.es2 === 'fuchs', 'alter Stand: zweite Zutat'); }
// 3. Zu zweit: Zutat der anderen Person als zweite Zutat
{ const z = neu(2), a = turm(z, 'krake'), b = turm(z, 'biber'), c = turm(z, 'schaf', 4, 2, 1), w = turm(z, 'biber', 0, 0, 1), d = turm(z, 'ente'); tu(z, { k: 'fuse', p: 0, a: a.id, b: b.id }); ok(!tu(z, { k: 'fuseAsk', p: 0, a: a.id, b: w.id }).includes('ask'), 'gleiche Art erfragen'); ok(tu(z, { k: 'fuseAsk', p: 0, a: a.id, b: c.id }).includes('ask'), 'fragen');
  const g0 = z.S.pl[0].gold, g1 = z.S.pl[1].gold, v = z.sellValue(c), k = z.fuseCost(0, 4, a), e = tu(z, { k: 'fuseAns', p: 1, ok: 1 }); ok(e.includes('fuse') && a.es2 === 'schaf' && a.el2 === 4 && g0 - z.S.pl[0].gold === k && z.S.pl[1].gold - g1 === v, 'gemeinsam', e, a);
  // zwischen Frage und Antwort anders gemischt: nichts passiert, nur die Frage endet
  const x = turm(z, 'fuchs'), y = turm(z, 'eule', 0, 0, 1); tu(z, { k: 'fuseAsk', p: 0, a: x.id, b: y.id }); tu(z, { k: 'fuse', p: 0, a: x.id, b: d.id }); const f = tu(z, { k: 'fuseAns', p: 1, ok: 1 }); ok(f.includes('askEnd') && !f.includes('fuse') && !x.es2 && z.byT.has(y.id) && !z.S.ask, 'überholte Frage', f); }
ok(FUSE_COST2.every((v, i) => !i || v > FUSE_COST[i]) && essLevel(4, 2, 1) === 4, 'Preise');

// 4. Jede Kombination kämpft: alle Paare eines Trägers, verteilt auf viele kleine Spiele, mit Laden mittendrin
let spiele = 0, most = 0, takt = 0; const t0 = performance.now(), alle = []; for (const c of BUYABLE) for (let i = 0; i < 18; i++) for (let j = i + 1; j < 18; j++) { const x = ESS_ORDER[i], y = ESS_ORDER[j]; if (x !== c && y !== c) alle.push([c, x, y]); }
for (let k = 0; k < alle.length; k += 24) {
  const S = newGame({ map: ['wiese', 'mond', 'keks'][spiele % 3], diff: 'leicht', seed: 11 + k, players: [{ name: 'P' }] }); let z = new Sim(S); S.round = 38 + spiele % 30; S.lives = S.maxLives = 1e9; const W = z.paths[0];
  alle.slice(k, k + 24).forEach(([c, x, y], i) => { const at = Math.floor(W.xs.length * (0.1 + 0.8 * i / 24)), t = z.addTower(c, 0, Math.round(W.xs[at]) + (i % 2 ? 46 : -46), Math.round(W.ys[at]) + 30, 1000), l = 1 + (i + spiele) % 4; [t.a, t.b] = [[4, 2], [2, 4], [1, 1], [0, 3]][(i + spiele) % 4]; if (i % 3) { t.es = x; t.el = l; t.es2 = y; t.el2 = 5 - l; } else { t.es = y; t.el = l; t.es2 = x; t.el2 = 5 - l; } }); z.recalc();
  z.step([{ k: 'ready', p: 0, v: 1 }]); for (let i = 0; i < 1100 && z.S.phase === 'run'; i++) { const ab = i % 200 === 60 ? z.S.tw.filter(t => !TOWERS[t.t].hidden).map(t => ({ k: 'abil', p: 0, id: t.id })) : null; z.step(ab); z.ev.length = 0; takt++; most = Math.max(most, z.S.sh.length + z.S.tr.length); if (i === 400) { const s = z.serialize(); if (/null,|NaN/.test(s) && /NaN/.test(s)) err('NaN im Stand', k); const h = z.hash(), q = new Sim(JSON.parse(s)); if (q.hash() !== h) err('Laden im Kampf', k); z = q; } }
  for (const p of [...z.S.sh, ...z.S.tr, ...z.S.en]) if (!Number.isFinite(p.x + p.y)) { err('Ort', k, JSON.stringify(p).slice(0, 160)); break; } for (const t of z.S.tw) if (!Number.isFinite(t.pops) || t.pops < 0) err('Schaden', t.t, t.es, t.es2, t.pops); n++; spiele++;
}
const ms = (performance.now() - t0) / takt; console.log(`${n} Prüfungen, ${paare} Doppelmischungen, ${spiele} Kämpfe, höchstens ${most} Geschosse, ${ms.toFixed(2)} ms je Takt mit 24 Türmen, längster Name „${lang}“ (${lang.length}), ${bad} Fehler`);
process.exit(bad ? 1 : 0);
