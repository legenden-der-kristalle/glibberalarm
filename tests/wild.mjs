// Harter Zufallstest des Spielkerns: node tests/wild.mjs [saat] [sekunden]. Viel Gold, wenige Turmarten je Spiel, ständig mischen, ausbauen, verkaufen und zünden mitten im Kampf; mittendrin speichern, laden und Gleichlauf vergleichen
// Nur bestimmte Türme: ART=ameise,schnappi node tests/wild.mjs. Andere Fassung prüfen: D=/pfad node tests/wild.mjs
const D = process.env.D || '..', { Sim, newGame } = await import(D + '/js/sim/sim.js'), { BUYABLE, TOWERS } = await import(D + '/js/data/towers.js'), { MAP_ORDER } = await import(D + '/js/data/maps.js'), { SCHULE, packe } = await import(D + '/js/data/schule.js'), { PERKS } = await import(D + '/js/data/perks.js');
let q = (+process.argv[2] || 1) * 7919 + 13; const R = n => (q = (q * 48271) % 2147483647, Math.floor(q / 2147483647 * n)), w = l => l[R(l.length)]; const T0 = Date.now(), G = (+process.argv[3] || 12) * 1000; let spiele = 0, takte = 0, bef = 0, fus = 0, bad = 0, ups = 0; const gesehen = new Set();
const nan = (o, pf, tiefe = 0) => { if (tiefe > 6) return null; if (typeof o === 'number') return Number.isFinite(o) ? null : pf; if (o && typeof o === 'object') for (const k in o) { const r = nan(o[k], pf + '.' + k, tiefe + 1); if (r) return r; } return null; };
while (Date.now() - T0 < G) {
  const n = 1 + R(2), map = w(MAP_ORDER), u = () => R(2) ? packe(Object.fromEntries(Object.keys(SCHULE).map(k => [k, SCHULE[k].map ? SCHULE[k].map(() => R(4)) : [R(4), R(4), R(4), R(2)]]))) : undefined;
  const players = Array.from({ length: n }, (_, i) => { const pk = R(2) ? Object.fromEntries(Object.keys(PERKS).map(k => [k, R(PERKS[k].max + 1)])) : {}; const x = u(); if (x) pk.u = x; return { name: 'P' + i, pk }; });
  let S = newGame({ map, diff: w(['leicht', 'mittel', 'schwer', 'albtraum', 'daemmer']), seed: R(1e6), players }), z = new Sim(S), z2 = null; S.round = 1 + R(118); S.free = R(4) ? 0 : 1; const log = [], ART = process.env.ART ? process.env.ART.split(',') : Array.from({ length: 4 + R(3) }, () => w(BUYABLE)); spiele++;
  try { for (let i = 0; i < 3000; i++) {
    S.lives = Math.max(S.lives, 500); for (const p of S.pl) p.gold = Math.max(p.gold, 60000); if (z2) { z2.S.lives = S.lives; z2.S.pl.forEach((p, j) => p.gold = S.pl[j].gold); }
    const c = []; if (S.phase !== 'run') { for (let p = 0; p < n; p++) c.push({ k: 'ready', p, v: 1 }); }
    for (let j = R(i < 300 ? 3 : 14) ? 0 : 1 + R(3); j > 0; j--) { const p = R(n), M = S.tw.filter(t => t.p === p), t = M.length && w(M);
      switch (S.tw.length < 9 ? R(3) : R(13)) {
        case 0: case 1: case 2: if (S.tw.length < 34) c.push({ k: 'place', p, t: w(ART), x: 20 + R(1240), y: 20 + R(680) }); break;
        case 3: case 4: case 5: { const D2 = M.filter(t => t.es2 && t.a + t.b < 6), x = D2.length && R(4) ? w(D2) : t; if (x) { c.push({ k: 'up', p, id: x.id, path: R(2) }); ups++; } break; } case 6: case 7: case 8: { const E1 = M.filter(t => t.es && !t.es2), a = E1.length && R(3) ? w(E1) : t, b = w(S.tw.filter(t => !t.es)); if (a && b) { c.push({ k: 'fuse', p, a: a.id, b: b.id }); if (z.canFuse(a, b)) fus++; } break; }
        case 9: if (t && !R(3)) c.push({ k: 'sell', p, id: t.id }); break; case 10: case 11: for (const x of S.tw) if (x.p === p && z.st.get(x.id).ab) c.push({ k: 'abil', p, id: x.id }); break;
        case 12: if (t) c.push(w([{ k: 'tgt', p, id: t.id, m: R(4) }, { k: 'gift', p, v: 100, n: 100 }, { k: 'turbo', p, v: 1 }, { k: 'speed', p, v: 1 + R(3) }, { k: 'fuseAsk', p, a: t.id, b: w(S.tw).id }, { k: 'fuseAns', p, v: 1 }])); break; } }
    for (const x of c) { bef++; if (log.push(JSON.stringify(x)) > 6) log.shift(); } z.step(c.length ? c : null); for (const e of z.ev) gesehen.add(e[0]); z.ev.length = 0; takte++;
    if (z2) { z2.step(c.length ? JSON.parse(JSON.stringify(c)) : null); z2.ev.length = 0; if (i % 50 === 0 && z.hash() !== z2.hash()) { console.log('FEHLER Gleichlauf', map, S.round, i, log.join(' ')); bad++; break; } }
    if (i === 700 + (spiele % 5) * 173) z2 = new Sim(JSON.parse(z.serialize()));
    if (i % 400 === 399) { const r = nan(S, 'S'); if (r) { console.log('FEHLER keine Zahl', r, map, S.round); bad++; break; } }
  } } catch (e) { bad++; console.log('FEHLER', map, 'R' + S.round, e.stack.split('\n').slice(0, 4).join(' | ').slice(0, 420), '\n   ', log.join(' ').slice(0, 400)); if (bad > 6) break; }
}
console.log(`${spiele} Spiele, ${takte} Takte, ${bef} Befehle, ${ups} Ausbauten, ${fus} Mischungen, ${gesehen.size} Ereignisarten, ${bad} Fehler`);
process.exit(bad ? 1 : 0);
