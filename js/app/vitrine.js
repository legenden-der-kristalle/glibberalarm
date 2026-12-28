// Kuchen, Skins und Funde im Fortschritt. Reine Rechnung auf einem Fortschritt p: kein Speicher, kein Netz, damit auch der Geräteabgleich sie benutzen kann.
// p.frei = freigeschaltet, p.kauf = gekauft (mit dem bezahlten Preis), p.ku = gewählter Kuchen, p.sk = angezogene Skins, p.fund = gefundene Geheimnisse
// Kennungen: k.<Kuchen>, s.<Turm>, d.<Decke>, e.<Platzeffekt> und t.<Titel>, Funde <Karte>.<0 bis 2>
import { KUCHEN, KUCHENL, START, SKINKLASSE, SKINPREIS } from '../data/vitrine.js';
import { PERKS } from '../data/perks.js';
import { SCHULE, klasse } from '../data/schule.js';
import { MAP_ORDER } from '../data/maps.js';
import { TOWERS } from '../data/towers.js';
import { rankOf } from './raenge.js';

const ID = /^[ksetd]\.[a-z]{2,14}$/, FUND = /^[a-z]{2,16}\.[0-2]$/, OBJ = v => !!v && typeof v === 'object' && !Array.isArray(v), sum = o => Object.values(o || {}).reduce((a, n) => a + (Number.isFinite(n) ? n : 0), 0);
export const TUERME = Object.keys(SCHULE); // Reihenfolge für unterwegs, wird nur hinten länger
export const ALLE = [...KUCHENL.map(k => 'k.' + k), ...TUERME.map(k => 's.' + k)];
export const istSkin = id => id[0] === 's';
/** Aufzählung mit „und“, ab sechs Namen gekürzt */
export const liste = l => (l.length > 5 ? [...l.slice(0, 4), `${l.length - 4} weitere`] : l).join(', ').replace(/, ([^,]*)$/, ' und $1');
export const funde = p => Object.keys(p.fund || {}).length;
const ZAEHLER = { koenig: p => (p.st && p.st.boss && p.st.boss.K) || 0, misch: p => Object.keys(p.fus || {}).filter(k => p.fus[k]).length, duo: p => (p.st && p.st.coopWins) || 0, funde };

/** ausgegebene Goldeicheln: Vorteile im Baumhaus, Käufe in der Vitrine */
export const vorteilSumme = perks => Object.keys(perks || {}).reduce((n, k) => n + (PERKS[k] ? PERKS[k].cost.slice(0, perks[k]).reduce((x, y) => x + y, 0) : 0), 0);
export const kaufSumme = p => sum(p.kauf);

/** Bedingung als [geschafft, nötig, Text]. Für Gekauftes gibt es keine */
export function ziel(p, id) {
  const k = id.slice(2); if (istSkin(id)) return [klasse((p.ueb && p.ueb[k]) || 0), SKINKLASSE, `Klasse ${SKINKLASSE} in der Turmschule`];
  const K = KUCHEN[k]; if (!K || K.preis) return null; if (K.rang) return [rankOf(p.xp || 0), K.rang, `Erreiche Rang ${K.rang}.`]; if (K.med) return [MAP_ORDER.filter(m => p.medals && p.medals[m + '.' + K.med[0]]).length, K.med[1], '']; if (K.erf) return [ZAEHLER[K.erf[0]](p), K.erf[1], K.erf[2]]; return [1, 1, ''];
}
const verdient = (p, id) => { const z = ziel(p, id); return !!z && z[0] >= z[1]; };
/** gehört es einem? Einmal Freigeschaltetes bleibt */
export const hat = (p, id) => !!((p.frei && p.frei[id]) || (p.kauf && p.kauf[id])) || verdient(p, id);
/** Wie viele Kuchen (die Picknicktorte zählt mit) und Skins gehören einem? */
export const kuchenZahl = p => KUCHENL.filter(k => hat(p, 'k.' + k)).length, skinZahl = p => TUERME.filter(k => hat(p, 's.' + k)).length;
export const turmFrei = (p, k) => !!TOWERS[k] && (rankOf(p.xp || 0) >= TOWERS[k].rank || !!(p.da && p.da[k]));
/** Preis in Goldeicheln, 0 = nicht zu kaufen (gehört einem schon, ist nur zu verdienen, oder der Turm fehlt noch) */
export function preis(p, id) { if (hat(p, id)) return 0; if (istSkin(id)) return turmFrei(p, id.slice(2)) ? SKINPREIS : 0; const K = KUCHEN[id.slice(2)]; return (K && K.preis) || 0; }
export function kaufe(p, id) { const c = preis(p, id); if (!c || p.acorns < c) return false; p.acorns -= c; p.spent += c; p.kauf[id] = c; return true; }
/** Kuchen auf die Decke stellen, Skin an- oder ausziehen */
export function waehle(p, id, an = 1) { const k = id.slice(2); if (an && !hat(p, id)) return false; if (!istSkin(id)) p.ku = k; else if (an) p.sk[k] = 1; else delete p.sk[k]; return true; }
/** Was ist seit dem letzten Mal dazugekommen? erst: Der Spielstand sieht die Vitrine zum ersten Mal, dann genügt eine gemeinsame Meldung. Schon Gekauftes wird nur still vermerkt */
export function neues(p, welche = ALLE) { const erst = !p.frei, l = []; if (erst) p.frei = {}; for (const id of welche) if (!p.frei[id] && verdient(p, id)) { p.frei[id] = 1; if (!p.kauf[id] && id !== 'k.' + START) l.push(id); } return { erst, l }; }

/** Fortschritt prüfen: Unsinn fliegt heraus. Kennungen, die diese Fassung nicht kennt, bleiben, sie können aus einer neueren stammen */
export function fixVitrine(p) {
  const rein = (o, re) => Object.fromEntries(Object.keys(o).filter(k => re.test(k) && o[k]).map(k => [k, 1])); p.frei = OBJ(p.frei) ? rein(p.frei, ID) : null; p.fund = OBJ(p.fund) ? rein(p.fund, FUND) : {};
  p.kauf = OBJ(p.kauf) ? Object.fromEntries(Object.keys(p.kauf).filter(k => ID.test(k) && p.kauf[k] >= 1).map(k => [k, Math.min(99, Math.floor(p.kauf[k]))])) : {}; stimme(p);
  // Eine ältere Fassung kennt die Käufe nicht und hat ihre Goldeicheln vielleicht zurückgegeben: wieder abziehen
  const k = kaufSumme(p); if (k) { const T = p.acorns + p.spent, s = Math.min(T, vorteilSumme(p.perks) + k); if (p.spent < s) { p.spent = s; p.acorns = T - s; } }
}
/** Kuchen und Skins, die einem nicht (mehr) gehören, werden abgelegt */
export function stimme(p) { if (typeof p.ku !== 'string' || !Object.hasOwn(KUCHEN, p.ku) || !hat(p, 'k.' + p.ku)) p.ku = START; const s = OBJ(p.sk) ? p.sk : {}; p.sk = Object.fromEntries(TUERME.filter(k => s[k] && hat(p, 's.' + k)).map(k => [k, 1])); }

// ---------- Geräteabgleich ----------
const eint = (a, b) => { const r = {}; for (const o of [a, b]) for (const k in o || {}) if (k !== '__proto__' && Number.isFinite(o[k])) r[k] = Math.max(r[k] || 0, o[k]); return r; };
/** Käufe zusammenführen. frei = Goldeicheln, die nach den Vorteilen übrig sind. Was beide haben, bleibt sicher; Neues kommt dazu, solange es reicht, Günstiges zuerst. Was nicht mehr passt, ist nicht gekauft, die Goldeicheln bleiben */
export const sichereKaeufe = (a, b) => { const r = {}; for (const k in (a && a.kauf) || {}) if (b && b.kauf && b.kauf[k] && Number.isFinite(a.kauf[k])) r[k] = Math.max(a.kauf[k], b.kauf[k]); return r; };
export function kaeufe(a, b, frei) { const alle = eint(a.kauf, b.kauf), r = sichereKaeufe(a, b); let n = frei - sum(r); for (const k of Object.keys(alle).filter(k => !r[k]).sort((x, y) => alle[x] - alle[y] || (x < y ? -1 : 1))) if (alle[k] <= n) { r[k] = alle[k]; n -= alle[k]; } return r; }
/** Freigeschaltetes und Funde zusammenlegen, Auswahl wie zuletzt geändert. r = Ergebnis, in dem alles Übrige schon steht */
export function legeZusammen(r, o, a, b) {
  for (const k of ['frei', 'fund']) if (a[k] || b[k]) r[k] = eint(a[k], b[k]);
  if (a.ku !== undefined || b.ku !== undefined) { const x = a.ku || START, y = b.ku || START, z = o ? o.ku || START : START; r.ku = x === z ? y : y === z ? x : x < y ? x : y; }
  if (a.sk || b.sk) { const A = a.sk || {}, B = b.sk || {}, O = (o && o.sk) || {}; r.sk = {}; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { const x = !!A[k], y = !!B[k]; if (x === y ? x : !!O[k] === x ? y : x) r.sk[k] = 1; } }
  if (r.ku !== undefined || r.sk) { const ku = r.ku, sk = r.sk; stimme(r); if (ku === undefined) delete r.ku; if (!sk) delete r.sk; }
}

// ---------- Zu zweit ----------
const ZIFF = '0123456789abcdefghijklmnopqrstuv';
/** Kuchen und Skins kurz verpackt für das Feld m im Raum: „,v“, zwei Zeichen für den Kuchen, dann je fünf Türme ein Zeichen. Normales Aussehen braucht nichts */
export function packe(p) {
  const k = Math.max(0, KUCHENL.indexOf(p.ku)); let s = ''; for (let i = 0; i < TUERME.length; i += 5) s += ZIFF[TUERME.slice(i, i + 5).reduce((n, t, j) => n | (p.sk && p.sk[t] ? 1 << j : 0), 0)]; s = s.replace(/0+$/, ''); return k || s ? ',v' + k.toString(36).padStart(2, '0') + s : '';
}
/** … und wieder auspacken. Unbekanntes und Kaputtes ergibt das normale Aussehen */
export function lies(m) {
  const x = /,v([0-9a-z]{2})([0-9a-v]{0,30})(?:,|$)/.exec(typeof m === 'string' ? m : ''), r = { ku: START, sk: {} }; if (!x) return r; r.ku = KUCHENL[parseInt(x[1], 36)] || START;
  [...x[2]].forEach((c, i) => { const n = ZIFF.indexOf(c); for (let j = 0; j < 5; j++) if (n >> j & 1 && TUERME[i * 5 + j]) r.sk[TUERME[i * 5 + j]] = 1; }); return r;
}
/** das eigene Aussehen, so wie es das Spielfeld braucht */
export const aussehen = p => ({ ku: p.ku || START, sk: { ...p.sk } });
