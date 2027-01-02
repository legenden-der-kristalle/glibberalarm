// Zwei Spielstände zusammenführen, ohne dass etwas verloren geht. Reine Rechnung: kein Speicher, kein Netz.
// Vergleich zu dritt: base = letzter gemeinsamer Stand, a = dieses Gerät, b = Cloud. Ohne base zählt jeweils das Beste aus beiden.
import { EICHELN } from '../data/missionen.js';
import { behalten } from './raenge.js';
import { doppelt, legePass } from './pass.js';
import { vorteilSumme as spent, kaufSumme, sichereKaeufe, kaeufe, legeZusammen } from './vitrine.js';
import { vereine, wert } from '../data/geschichte.js';
import { SCHULE, STUFEN, ALLES, klasse, stimmig, punkte } from '../data/schule.js';

/** JSON mit fester Reihenfolge der Schlüssel, damit sich gleiche Stände auch als Text gleichen */
export const stable = v => (Array.isArray(v) ? '[' + v.map(x => stable(x === undefined ? null : x)).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join() + '}' : JSON.stringify(v) || 'null');
const num = v => (Number.isFinite(v) ? v : 0), keys = (...o) => [...new Set(o.flatMap(x => Object.keys(x || {})))].filter(k => k !== '__proto__'), { max, min } = Math;
/** Zähler: was auf beiden Geräten dazukam, zusammenrechnen */
const count = (o, a, b) => (o === null ? max(num(a), num(b)) : max(num(a), num(b), num(a) + num(b) - num(o)));
const counts = (o, a, b) => { const r = {}; for (const k of keys(a, b)) r[k] = count(o ? o[k] || 0 : null, a && a[k], b && b[k]); return r; };
const best = (a, b) => { const r = {}; for (const k of keys(a, b)) r[k] = max(num(a && a[k]), num(b && b[k])); return r; };
/** Entdeckte Mischungen: ein Bit je Fassung, bekannt ist, was eines der Geräte kennt */
const beide = (a, b) => { const r = {}; for (const k of keys(a, b)) r[k] = num(a && a[k]) | num(b && b[k]); return r; };
const HIGH = ['maxRound', 'bauch']; // Bestwerte in der Statistik, keine Zähler

/** Missionen eines Zeitraums zusammenführen. t = Datum, l = Liste */
function teil(o, a, b, t, l) {
  const n = t === 't' ? { n: max(num(a.n), num(b.n)) } : {}; if (a[t] !== b[t]) { const j = a[t] > b[t] ? a : b; return { [t]: j[t], [l]: j[l], ...(t === 't' ? { n: num(j.n) } : {}) }; }
  const z = o && o[t] === a[t] ? o[l] : null, A = a[l] || [], B = b[l] || [], id = m => m.k + '.' + (m.x || '') + '.' + (m.h || 0) + (m.u ? '.' + m.u : ''), vorn = (m, q) => (!!m.f !== !!q.f ? !!m.f : m.z !== q.z ? m.z > q.z : stable({ ...m, n: 0, f: 0, l: 0 }) <= stable({ ...q, n: 0, f: 0, l: 0 })); // verschiedene Ziele für dieselbe Mission: ein Gerät hat noch die ältere Fassung. Geschafftes gilt, sonst das größere Ziel
  return { [t]: a[t], [l]: Array.from({ length: max(A.length, B.length) }, (_, i) => { const m = A[i], q = B[i], p = z && z[i]; if (!m || !q) return m || q; /* früher waren es nur drei */ if (id(m) !== id(q)) return !!m.f !== !!q.f ? (m.f ? m : q) : p && id(p) === id(m) ? q : p && id(p) === id(q) ? m : id(m) < id(q) ? m : q; // getauscht: die neue gilt
    const r = { ...(vorn(m, q) ? m : q), f: m.f || q.f ? 1 : 0 }; if (m.l) { r.l = [...new Set([...m.l, ...(q.l || [])])].sort(); r.n = min(r.z, r.l.length); } else r.n = min(r.z, count(p && id(p) === id(m) ? num(p.n) : z ? 0 : null, m.n, q.n)); return r; }), ...n };
}

/** Fortschritt (Rang, Eicheln, Medaillen, Statistik …). rewards: Eicheln je Erfolg, damit doppelt Geschafftes nicht doppelt zählt */
export function mergeProgress(base, a, b, rewards = {}) {
  const o = base || null, r = { ...b, ...a }, dp = doppelt(o, a, b); // dp: dieselbe Stufe im Picknick-Pass auf beiden Geräten ausgezahlt, siehe pass.js
  r.xp = max(num(a.xp), num(b.xp), count(o ? num(o.xp) : null, a.xp, b.xp) - dp.x); if (a.da || b.da) r.da = best(behalten(a), behalten(b)); // Türme von früher, siehe raenge.js
  for (const k of ['medals', 'seen', 'best', 'done']) r[k] = best(a[k], b[k]);
  for (const k of ['fus', 'fus2']) r[k] = beide(a[k], b[k]);
  r.ach = {}; let twice = dp.e; for (const k of keys(a.ach, b.ach)) { const x = num(a.ach && a.ach[k]), y = num(b.ach && b.ach[k]); r.ach[k] = x && y ? min(x, y) : x || y; if (o && x && y && !(o.ach && o.ach[k])) twice += rewards[k] || 0; }
  if (o) for (const k of keys(a.mb)) for (let i = num(o.mb && o.mb[k]), m = min(num(a.mb[k]), num(b.mb && b.mb[k]), 2); i < m; i++) twice += (EICHELN[k[0]] || [])[i] || 0; // dieselbe Belohnung für Missionen auf beiden Geräten
  // Geschichte: Was eines der Geräte geschafft hat, gilt. Dieselben Sterne auf beiden sind einmal zu viel bezahlt; zusammen können sie auch eine Truhe füllen, die noch keines hatte
  if (a.ge || b.ge) { r.ge = vereine(a.ge, b.ge); if (o) twice += wert(a.ge) + wert(b.ge) - wert(o.ge) - wert(r.ge); }
  // Eicheln: Kaufen und Zurückgeben ändern die Summe aus Vorrat und Ausgegebenem nicht, sie lässt sich also wie ein Zähler behandeln
  const T = x => num(x.acorns) + num(x.spent), total = max(T(a), T(b), count(o ? T(o) : null, T(a), T(b)) - twice), pj = x => stable(x.perks || {});
  const wg = x => num(x && x.st && x.st.weg), weg = min(count(o ? wg(o) : null, wg(a), wg(b)), total); // Weitermachen nach dem Verlieren: Diese Goldeicheln sind weg
  const sicher = kaufSumme({ kauf: sichereKaeufe(a, b) }) + weg; let perks = o && pj(a) === pj(o) ? b.perks : o && pj(b) === pj(o) ? a.perks : best(a.perks, b.perks); if (spent(perks) + sicher > total) perks = T(a) > T(b) || (T(a) === T(b) && pj(a) >= pj(b)) ? a.perks : b.perks; // reicht nicht für beides: bei Gleichstand entscheidet die Schreibweise, damit alle Geräte dasselbe wählen
  r.perks = { ...perks }; if (a.kauf || b.kauf) r.kauf = kaeufe(a, b, total - spent(r.perks) - weg); const fest = spent(r.perks) + kaufSumme({ kauf: r.kauf }); r.spent = min(fest + weg, total); r.acorns = total - r.spent;
  // Turmschule: Übung zählt zusammen; Lektionen je Turm wie zuletzt geändert, sonst die weiter gelernten, soweit die Klasse reicht
  r.ueb = counts(o && o.ueb ? o.ueb : null, a.ueb, b.ueb); r.tw = {}; for (const k in dp.u) if (r.ueb[k]) r.ueb[k] = max(0, r.ueb[k] - dp.u[k]);
  const lek = l => (l ? stimmig(l, ALLES) : l);
  for (const k of keys(a.tw, b.tw)) { if (!SCHULE[k]) continue; const x = lek(a.tw && a.tw[k]), y = lek(b.tw && b.tw[k]), z = lek(o && o.tw && o.tw[k]), jx = stable(x || 0), jy = stable(y || 0), jz = stable(z || 0); const l = stimmig(o && jx === jz ? y : o && jy === jz ? x : STUFEN.map((_, i) => max(num(x && x[i]), num(y && y[i]))), klasse(r.ueb[k] || 0)); if (punkte(l)) r.tw[k] = l; }
  r.tut = max(num(a.tut), num(b.tut)); r.name = a.name || b.name || '';
  const s = o ? o.st || {} : null, x = a.st || {}, y = b.st || {}, st = r.st = {};
  for (const k of keys(x, y)) { const u = x[k], v = y[k], w = u === undefined ? v : u; if (k === 'topT') st[k] = num(u && u.n) >= num(v && v.n) ? u || v : v; else if (HIGH.includes(k)) st[k] = max(num(u), num(v)); else if (w && typeof w === 'object') st[k] = counts(s ? s[k] || {} : null, u, v); else if (typeof w === 'number') st[k] = count(s ? num(s[k]) : null, u, v); else st[k] = w; }
  if (st.weg) st.weg = max(0, min(weg, total - fest)); // Haben zwei Geräte dieselben Goldeicheln ausgegeben, bleibt keine Schuld stehen, die später Neues auffräße
  // Missionen: derselbe Tag oder dieselbe Woche zählt zusammen, sonst gilt die neuere
  if (a.mb || b.mb) r.mb = best(a.mb, b.mb); const ma = a.mis, mb = b.mis, mo = o && o.mis; if (ma && mb) r.mis = { ...teil(mo, ma, mb, 't', 'd'), ...teil(mo, ma, mb, 'w', 's') }; else if (ma || mb) r.mis = ma || mb;
  // Anmeldung (siehe konto.js): zuletzt geänderte
  const jk = v => stable((v && v.konto) || null), ko = o && jk(a) === jk(o) ? b.konto : o && jk(b) === jk(o) ? a.konto : num(a.konto && a.konto.t) > num(b.konto && b.konto.t) || (num(a.konto && a.konto.t) === num(b.konto && b.konto.t) && jk(a) >= jk(b)) ? a.konto : b.konto; if (ko === undefined) delete r.konto; else r.konto = ko;
  legePass(r, o, a, b); legeZusammen(r, o, a, b); // Beeren und Pass; Kuchen, Skins und Funde
  return r;
}

export const parse = t => { try { return t ? JSON.parse(t) : null; } catch (e) { return null; } };
/** Erfahrung kann nie sinken. Ist ein Fortschritt kleiner als ein früherer, wurde er beschädigt oder überschrieben: dann das Beste aus beiden, sonst '' */
export function heile(jetzt, frueher, ...mehr) { const v = parse(frueher); if (!v) return ''; const x = parse(jetzt); if (x && num(x.xp) >= num(v.xp)) return ''; return stable([x || {}, ...mehr.map(q => parse(q) || {})].reduce((a, b) => mergeProgress(null, a, b), v)); }
/** gehören zwei Spielstände zum selben Spiel? */
export const sameGame = (x, y) => !!(x && y && x.S && y.S && x.S.seed === y.S.seed && x.S.map === y.S.map && x.S.diff === y.S.diff && x.S.kap === y.S.kap && !x.S.kr === !y.S.kr && x.S.pl.length === y.S.pl.length);
export const SLOTS = ['s1', 's2', 's3', 's4', 's5'], PARTS = ['p', 'g', 's0', ...SLOTS]; // Fortschritt, laufendes Spiel, Sicherung, feste Plätze
/**
 * Alle Teile abgleichen. Jeder Teil ist ein Text, '' = leer. play: Das laufende Spiel ist gerade offen und darf nicht ausgetauscht werden.
 * Ergebnis: { out: neue Teile für dieses Gerät, other: laufendes Spiel aus der Cloud, falls es hier nicht übernommen werden konnte }
 */
export function mergeParts(base, a, b, { rewards, play } = {}) {
  const out = {}, B = base || {}, over = []; let other = null;
  for (const k of PARTS) {
    const x = a[k] || '', y = b[k] || '', z = base ? B[k] || '' : null; let r = x; const ganz = k === 'p' && z ? heile(x, z, y) || heile(y, z, x) : '';
    if (ganz) r = ganz;
    else if (x === y || y === z) r = x; // die Cloud bringt nichts Neues
    else if (k === 'p') r = !x || x === z ? y : !y ? x : stable(mergeProgress(z ? parse(z) : null, parse(x) || {}, parse(y) || {}, rewards));
    else if (k === 'g' && play) { r = x; const v = parse(y); if (v && x && !sameGame(parse(x), v)) over.push(y); else other = v; } // offenes Spiel bleibt; ob der Stand vom anderen Gerät gilt, entscheidet die Person, die gerade spielt
    else if (x === z || !x) r = z === null && !y ? x : y;
    else if (!y) r = x; // dort gelöscht, hier geändert: behalten
    else { const u = parse(x), v = parse(y), neu = num(v && v.t) > num(u && u.t); r = neu ? y : x; const alt = neu ? u : v; if (alt && !(sameGame(u, v) && k === 'g')) over.push(neu ? x : y); }
    out[k] = r;
  }
  // was beim Abgleich keinen Platz fand, kommt auf einen freien Platz, sonst in die Sicherung. Eine ältere Ablage desselben Spiels wird dabei ersetzt.
  for (const t of over) {
    const o = parse(t); if (!o || PARTS.some(k => k !== 'p' && out[k] && (out[k] === t || (sameGame(parse(out[k]), o) && num(parse(out[k]).t) >= num(o.t))))) continue;
    const alt = SLOTS.find(k => { const q = parse(out[k]); return q && q.ab && sameGame(q, o); }), f = alt || SLOTS.find(k => !out[k] && !b[k]) || SLOTS.find(k => !out[k]) || 's0'; out[f] = stable({ ...o, ab: 1 });
  }
  return { out, other };
}

/** So viele Personen spielen in diesem Spielstand noch mit */
export const plaetze = S => S.pl.filter(p => !p.gone).length;
/** gespeichertes Spiel für den Raum vorbereiten: Wer den Raum eröffnet, bekommt den eigenen Platz und sitzt vorn. Die anderen bekommen den Platz mit ihrem Namen von damals, sonst der Reihe nach, was frei ist. Plätze ohne Person bleiben hinten stehen. Mitten in einer Runde geht es erst weiter, wenn jemand die Pause beendet */
export function duoStart(o, ...namen) {
  const S = JSON.parse(JSON.stringify(o.S)), me = o.me || 0, frei = S.pl.map((_, i) => i).filter(i => i !== me && !S.pl[i].gone), n = namen.map(x => String(x || '').slice(0, 14)), w = [me]; for (let i = 1; i < n.length; i++) { const j = frei.findIndex(q => n[i] && S.pl[q].name === n[i]); if (j >= 0) w[i] = frei.splice(j, 1)[0]; } for (let i = 1; i < n.length; i++) if (w[i] === undefined && frei.length) w[i] = frei.shift();
  const alt = w.filter(i => i !== undefined); S.pl.forEach((_, i) => { if (!alt.includes(i) && !S.pl[i].gone) alt.push(i); }); S.pl.forEach((_, i) => { if (!alt.includes(i)) alt.push(i); });
  if (alt.some((x, i) => x !== i)) { const neu = i => (alt.indexOf(i) < 0 ? i : alt.indexOf(i)); S.pl = alt.map(i => S.pl[i]); for (const t of S.tw) t.p = neu(t.p); for (const l of [S.sh, S.tr]) for (const x of l) if (Number.isInteger(x.w)) x.w = neu(x.w); for (const e of S.en) for (const k of ['pd', 'fd']) if (e[k]) e[k][5] = neu(e[k][5]); }
  n.forEach((x, i) => { if (S.pl[i]) S.pl[i].name = x; }); for (const p of S.pl) p.ready = 0; S.ask = null; S.tb = 0; S.tj = 0; S.fremd = 0; S.rt = 0; S.speed = Math.min(3, S.speed || 1); S.paused = S.phase === 'run' ? 2 : 0; return S;
}
