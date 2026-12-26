// Schwierigkeit und Fortschritt: Albtraum-Sperre (zu zweit brauchen ihn beide), Goldeicheln, Rang, zunehmender Druck in den Runden
globalThis.localStorage = { m: new Map(), getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }, setItem(k, v) { this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); } };
globalThis.location = { search: '', origin: '', pathname: '/' }; globalThis.sessionStorage = globalThis.localStorage;
const { store, win, addXP, needXP, roundXP, hasDiff, goldZahl, ohneGold, checkAch, DORD } = await import('../js/app/store.js'), { MAP_ORDER } = await import('../js/data/maps.js'), { Room } = await import('../js/net/room.js'), { PERKS } = await import('../js/data/perks.js'), { DIFFS, druck } = await import('../js/data/rounds.js'), { Sim, newGame } = await import('../js/sim/sim.js'), { ENEMIES, CRUST } = await import('../js/data/enemies.js'), { ACH } = await import('../js/app/store.js'), { EICHELN } = await import('../js/data/missionen.js');
let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 20) console.log('FEHLER', ...a); }, N = MAP_ORDER.length, leer = () => { store.p.medals = {}; delete store.p.ach.go; };

// 1. Allein: nur Schwer zählt, und zwar auf jeder Karte
for (const d of DORD) ok(hasDiff(d) === (d !== 'albtraum'), 'am Anfang', d);
for (const d of ['leicht', 'mittel', 'albtraum']) for (const m of MAP_ORDER) win(m, d, 0); ok(goldZahl() === 0 && !hasDiff('albtraum'), 'andere Medaillen öffnen nichts');
MAP_ORDER.forEach((m, i) => { ok(!hasDiff('albtraum') && goldZahl() === i && ohneGold()[0] === m, 'zu früh offen', m); win(m, 'schwer', i % 2); win(m, 'schwer', 0); }); ok(hasDiff('albtraum') && goldZahl() === N && !ohneGold().length, 'mit allen offen'); ok(checkAch().some(a => a[0] === 'go'), 'Erfolg kommt zugleich');
{ const g = store.p.ach.go, m = store.p.medals; store.p.medals = {}; ok(hasDiff('albtraum'), 'einmal offen, bleibt offen, auch mit neuen Karten'); store.p.medals = m; delete store.p.ach.go; ok(g > 0, 'Zeitpunkt'); }
for (const m of MAP_ORDER) { const v = store.p.medals[m + '.schwer']; delete store.p.medals[m + '.schwer']; ok(!hasDiff('albtraum'), 'eine fehlt', m); store.p.medals[m + '.schwer'] = v; }

// 2. Zu zweit: ein Raum ohne Netz, die Datenbank antwortet sofort
const raum = (me, set) => { const log = [], r = new Room({ ses: null }, { up: async (p, o) => { log.push(o); }, set: async (p, v) => { log.push([p, v]); } }, 'ABCD', me); r.log = log; r.zu = 0; r.onZu = () => r.zu++; if (set) r.set = set; return r; };
const zwei = MAP_ORDER.map(m => +(m === 'wiese' || m === 'teich')).join(''), gast = g => { const p = { n: 'Gast', pk: '{}', r: 20, m: zwei + (g === null ? '' : ',gold' + g), on: true, rdy: 0 }; return p; };
for (const ich of [0, N - 1, N]) for (const du of [null, 0, 9, N - 1, N]) for (const me of [0, 1]) {
  leer(); for (const m of MAP_ORDER.slice(0, ich)) win(m, 'schwer', 0); const r = raum(me), darf = ich === N && du === N; r.p[me] = r.self(); r.p[1 - me] = gast(du);
  ok(r.p[me].m.length < 200, 'zu lang für die Datenbankregeln', r.p[me].m.length); ok(r.gold(me) === ich && r.gold(1 - me) === (du || 0), 'Goldstand im Raum', ich, du); { const M = r.maps(), allein = new Set(raum(me, 0).maps()); ok(M.has('wiese') && M.has('teich') && [...M].every(m => MAP_ORDER.includes(m)) && !allein.size, 'Karten im Raum'); } ok(r.albtraum() === darf, 'beide nötig', ich, du);
  if (me) continue; for (const d of DORD) { r.zu = 0; r.choose('teich', d); ok(r.set.m === 'teich' && r.set.d === (d === 'albtraum' && !darf ? 'schwer' : d) && r.zu === (d === 'albtraum' && !darf ? 1 : 0), 'Auswahl', ich, du, d, r.set); }
}
{ // allein im Raum gewählt, dann kommt jemand ohne Gold dazu
  leer(); for (const m of MAP_ORDER) win(m, 'schwer', 0); const r = raum(0); r.p[0] = r.self(); r.choose('mond', 'albtraum'); ok(r.set.d === 'albtraum' && !r.zu, 'allein im Raum'); r.p[1] = gast(3); r.changed(); ok(r.set.d === 'schwer' && r.set.m === 'mond' && r.zu === 1, 'Gast ohne Gold', r.set); r.changed(); ok(r.zu === 1, 'nur einmal gemeldet');
  r.p[1] = gast(N); r.choose('mond', 'albtraum'); r.changed(); ok(r.set.d === 'albtraum', 'Gast mit Gold');
  // gespeichertes Spiel geht weiter, auch wenn jemand noch kein Gold hat
  r.p[1] = gast(0); r.pick({ S: { map: 'riff', diff: 'albtraum', round: 40 } }); r.changed(); ok(r.set.d === 'albtraum@40' && r.saved && r.mode.d === 'albtraum' && r.zu === 1, 'gespeichertes Spiel', r.set);
  const g = raum(1, { m: 'mond', d: 'albtraum' }); g.p = [gast(N), gast(0)]; g.changed(); ok(g.set.d === 'albtraum' && !g.log.length, 'Gast stellt nichts um');
  // nach dem Spiel zählt das neue Gold sofort
  leer(); const z = raum(0); z.p[0] = z.self(); ok(z.gold(0) === 0, 'vorher'); win('wiese', 'schwer', 1); z.lobby(); const o = z.log.at(-1); ok(/,gold1$/.test(o['p/0'].m) && o['p/0'].rdy === 0 && o.st === 'lobby', 'Rückkehr Gastgeber', o); const y = raum(1); y.lobby(); ok(/p\/1$/.test(y.log.at(-1)[0]) && /,gold1$/.test(y.log.at(-1)[1].m), 'Rückkehr Gast'); }

// 3. Goldeicheln: neue Medaille einmal, Wiederholung nur auf Schwer und Albtraum, jeder zweite Rang
{ leer(); const p = store.p; for (const d of DORD) { p.acorns = 0; const a = win('hof', d, 0), b = win('hof', d, 0), w = d === 'schwer' || d === 'albtraum' ? 1 : 0; ok(a.n === DIFFS[d].acorns && a.first && b.n === w && !b.first && p.acorns === a.n + w, 'Medaille', d, a, b); }
  p.xp = 0; p.acorns = 0; const o = addXP(needXP(12)); ok(o.length === 11 && o.every(u => u.e === (u.r % 2 ? 0 : 1)) && p.acorns === 6, 'Ränge', p.acorns); let v = 0; for (const u of o) v += u.e; ok(v === p.acorns, 'Meldung und Konto');
  const alles = ACH.reduce((s, a) => s + a[3], 0) + DORD.reduce((s, d) => s + DIFFS[d].acorns * N, 0) + 10 * (7 * EICHELN.d + EICHELN.w), kosten = Object.values(PERKS).reduce((s, q) => s + q.cost.reduce((x, y) => x + y, 0), 0); ok(ACH.every(a => a[3] >= 1 && Number.isInteger(a[3])) && alles > kosten * 0.9 && alles < kosten * 1.1, 'alles erspielen und zehn Wochen lang alle Missionen reicht gerade für alles im Baumhaus', alles, kosten);
  for (const d of DORD) for (let r = 1; r < 130; r++) for (const l of [0, 3]) { const x = roundXP(r, d, {}, l); ok(Number.isInteger(x) && x > 0 && x >= (r > 1 ? roundXP(r - 1, d, {}, l) : 0), 'Erfahrung', d, r); } }

// 4. Druck: am Anfang nichts, dann gleichmäßig, zu zweit etwas mehr, jede Schwierigkeit härter als die davor; Heilen und Kruste halten sich an die neue Obergrenze
{ ok(druck(1) === 0 && druck(15) === 0 && druck(16) === 1 && druck(100) === 85 && druck(500) === 85 && druck(60, 1) > druck(60), 'Verlauf'); const tempo = (d, r) => DIFFS[d].speed * (1 + DIFFS[d].eile * druck(r)); DORD.forEach((d, i) => { if (i) for (const r of [1, 20, 40, 80]) ok(tempo(d, r) > tempo(DORD[i - 1], r) && DIFFS[d].cost > DIFFS[DORD[i - 1]].cost, 'Reihenfolge', d, r); });
  for (const d of DORD) for (const k of [1, 2]) for (const r of [5, 40, 80]) { const S = newGame({ map: 'wiese', diff: d, seed: 4, players: Array.from({ length: k }, (_, i) => ({ name: 'P' + i })) }); S.round = r; const z = new Sim(S), z2 = new Sim(JSON.parse(z.serialize())); ENEMIES.forEach((E, t) => { const m = z.maxHp(t, 0), q = E.boss ? Math.round(E.hp * (1 + DIFFS[d].boss * druck(r, k > 1))) : E.hp; ok(m === q && Number.isInteger(m) && z2.maxHp(t, 0) === m && z.maxHp(t, CRUST) === (m > 1 ? m * 2 : m), 'Bossleben', d, k, r, E.key, m, q); }); } }
console.log(`Schwierigkeit und Fortschritt: ${n} Prüfungen, ${bad} Fehler`); process.exit(bad ? 1 : 0);
