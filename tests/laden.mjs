// Laden: jeder Turm hat eine gültige Kategorie, alle Listen sind nach Preis sortiert. Jeder Rang bringt höchstens einen neuen Turm. Fehlt bei einem neuen Turm die Kategorie oder ist sein Rang schon vergeben, schlägt diese Prüfung an
import { readFileSync } from 'node:fs';
const M = new Map(); globalThis.localStorage = { getItem: k => (M.has(k) ? M.get(k) : null), setItem: (k, v) => M.set(k, String(v)), removeItem: k => M.delete(k) };
import { TOWERS, BUYABLE, KATEGORIEN, sortiert } from '../js/data/towers.js';
let n = 0, bad = 0; const ok = (c, ...m) => { n++; if (!c) { bad++; console.log('FEHLER', ...m); } }, J = JSON.stringify, sym = readFileSync(new URL('../js/ui/icons.js', import.meta.url), 'utf8');

for (const k of BUYABLE) ok(Object.hasOwn(KATEGORIEN, TOWERS[k].kat), `Turm „${k}“ braucht in js/data/towers.js eine Kategorie (kat): ${Object.keys(KATEGORIEN).join(', ')}`);
for (const [k, K] of Object.entries(KATEGORIEN)) {
  const l = sortiert(k); ok(l.length > 0, 'leere Kategorie', k); ok(K.n && K.n.length <= 7, 'Name passt nicht auf die Tafel', k, K.n); ok(K.d && /\.$/.test(K.d), 'Beschreibung', k); ok(sym.includes(`\n  ${K.ico}: g =>`), 'Symbol fehlt', k, K.ico);
  ok(l.every((x, i) => !i || TOWERS[l[i - 1]].cost <= TOWERS[x].cost), 'nicht nach Preis', k, l.join()); ok(J(l) === J(sortiert().filter(x => TOWERS[x].kat === k)), 'andere Reihenfolge als unter „Alle“', k);
}
ok(J(Object.keys(KATEGORIEN).flatMap(k => sortiert(k)).sort()) === J([...BUYABLE].sort()), 'Kategorien zusammen ergeben nicht alle Türme'); ok(new Set(Object.values(KATEGORIEN).map(K => K.n)).size === Object.keys(KATEGORIEN).length, 'Name doppelt');
// gesperrte Türme: hinter allen freien, der nächste Rang zuerst
for (let r = 1; r < 40; r++) { const frei = k => TOWERS[k].rank <= r, l = sortiert('', frei), a = l.filter(frei), b = l.filter(k => !frei(k)); ok(l.length === BUYABLE.length && J(l) === J([...a, ...b]) && b.every((x, i) => !i || TOWERS[b[i - 1]].rank <= TOWERS[x].rank) && a.every((x, i) => !i || TOWERS[a[i - 1]].cost <= TOWERS[x].cost), 'gesperrte falsch einsortiert', r, l.join()); }
// Rabatt aus der Turmschule: es zählt der Preis, der im Laden steht
{ const p = k => TOWERS[k].cost * (k === 'hirsch' ? 0.01 : 1); ok(sortiert('', () => true, p)[0] === 'hirsch', 'Rabatt wird nicht beachtet'); }
// Einstellung „Nach Rang“: dieselbe Reihenfolge wie die Freischaltung
ok(J(sortiert('', () => true, k => TOWERS[k].rank)) === J(BUYABLE), 'nach Rang');
// ein neuer Turm ordnet sich von selbst ein
{ TOWERS.probe = { ...TOWERS.igel, cost: 395, kat: 'bremse' }; BUYABLE.push('probe'); const l = sortiert('bremse'), i = l.indexOf('probe'); ok(TOWERS[l[i - 1]].cost <= 395 && TOWERS[l[i + 1]].cost >= 395 && !sortiert('schuss').includes('probe'), 'neuer Turm', l.join()); BUYABLE.pop(); delete TOWERS.probe; }
// Freischalten: drei zum Anfang, dann mit jedem Rang genau einer
{ const R = BUYABLE.map(k => TOWERS[k].rank), max = Math.max(...R); ok(R.filter(r => r === 1).length === 3, 'Türme zum Anfang'); for (let r = 2; r <= max; r++) { const l = BUYABLE.filter(k => TOWERS[k].rank === r); ok(l.length === 1, `Rang ${r}: ${l.length} Türme (${l.join()}), es soll genau einer sein`); } }
// Spielstände von früher (zwei Türme je Rang) behalten, was sie hatten, neue bekommen es nicht geschenkt
{
  const { store, hasTower, needXP, addXP, rankOf } = await import('../js/app/store.js'), { mergeProgress } = await import('../js/app/abgleich.js'), alt = { 1: 3, 2: 5, 3: 7, 4: 9, 5: 11, 8: 17, 12: 25, 15: 31, 16: 32, 17: 33, 18: 34, 32: 34 }, hat = () => BUYABLE.filter(hasTower).length;
  for (const r in alt) {
    store.reset(); const q = JSON.parse(JSON.stringify(store.p)); delete q.da; q.xp = needXP(+r); localStorage.setItem('glibberalarm.v1', JSON.stringify(q)); store.load(); ok(hat() === alt[r], 'alter Stand, Rang', r, hat(), alt[r]); store.save(); store.load(); ok(hat() === alt[r], 'nach dem Speichern, Rang', r, hat());
    const a = JSON.parse(JSON.stringify(store.p)); store.reset(); store.p.xp = needXP(+r); ok(hat() === Math.min(BUYABLE.length, +r + 2), 'neuer Stand, Rang', r, hat()); const b = JSON.parse(JSON.stringify(store.p));
    for (const m of [mergeProgress(null, a, b), mergeProgress(null, b, a), mergeProgress(null, b, q), mergeProgress(q, b, q)]) { store.p = m; store.fix(); ok(hat() === alt[r], 'nach dem Abgleich, Rang', r, hat()); }
    store.p = a; store.fix(); const da = Object.keys(store.p.da), neu = addXP(needXP(40)).flatMap(u => u.t); ok(!neu.some(k => da.includes(k)) && new Set([...neu, ...da]).size === neu.length + da.length && hat() === BUYABLE.length, 'als neu gemeldet, obwohl schon da', r);
  }
  store.reset(); ok(hat() === 3 && rankOf(store.p.xp) === 1 && !Object.keys(store.p.da).length, 'neuer Spielstand');
}
console.log(`Laden: ${n} Prüfungen, ${bad} Fehler`); process.exit(bad ? 1 : 0);
