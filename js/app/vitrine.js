// Kuchen, Skins und Funde im Fortschritt. Reine Rechnung auf einem Fortschritt p: kein Speicher, kein Netz, damit auch der Geräteabgleich sie benutzen kann.
// p.frei = freigeschaltet, p.kauf = gekauft (mit dem bezahlten Preis), p.fund = gefundene Geheimnisse, p.sk = angezogene Skins; gewählt sind p.ku = Kuchen, p.de = Decke, p.ef = Platzeffekt, p.ti = Titel
// Kennungen: k.<Kuchen>, s.<Turm>, d.<Decke>, e.<Platzeffekt> und t.<Titel>, Funde <Karte>.<0 bis 2>
import { KUCHEN, KUCHENL, DECKEN, EFFEKTE, TITEL, PASSPREIS, START, SKINKLASSE, SKINPREIS } from '../data/vitrine.js';
import { ANFANG } from '../data/pass.js';
import { PERKS } from '../data/perks.js';
import { SCHULE, klasse } from '../data/schule.js';
import { MAP_ORDER } from '../data/maps.js';
import { TOWERS } from '../data/towers.js';
import { rankOf } from './raenge.js';
import { jetzt, monat } from './kalender.js';
import { kapFertig, KAPITEL } from '../data/geschichte.js';

const ID = /^[ksetd]\.[a-z]{2,14}$/, FUND = /^[a-z]{2,16}\.[0-2]$/, OBJ = v => !!v && typeof v === 'object' && !Array.isArray(v), sum = o => Object.values(o || {}).reduce((a, n) => a + (Number.isFinite(n) ? n : 0), 0);
export const TUERME = Object.keys(SCHULE); // Reihenfolge für unterwegs, wird nur hinten länger
/** Sorten außer den Skins: Tafel, Feld im Fortschritt und was allen gehört. Von jeder ist genau eines gewählt */
export const SORTEN = { k: [KUCHEN, 'ku', START], d: [DECKEN, 'de', 'rot'], e: [EFFEKTE, 'ef', 'klecks'], t: [TITEL, 'ti', 'rang'] }, WAHL = Object.entries(SORTEN).map(([a, [, f, start]]) => [a, f, start]);
export const istSkin = id => id[0] === 's', istStart = id => !istSkin(id) && id.slice(2) === SORTEN[id[0]][2];
/** Kennungen einer Sorte in der Reihenfolge der Tafel */
export const kennungen = a => Object.keys(SORTEN[a][0]).map(k => a + '.' + k);
export const ALLE = [...kennungen('k'), ...TUERME.map(k => 's.' + k), ...['d', 'e', 't'].flatMap(a => kennungen(a).filter(id => !istStart(id)))];
/** Eintrag in der Tafel oder undefined */
export const eintrag = id => { const S = SORTEN[id[0]], k = id.slice(2); return S && Object.hasOwn(S[0], k) ? S[0][k] : undefined; };
/** Monat mo (1 bis 12) war schon einmal ganz im Pass: ab jetzt gibt es seine Sachen für Goldeicheln */
export const verpasst = (mo, t = jetzt()) => { const [y, m] = ANFANG.split('-').map(Number); return monat(t) > `${mo < m ? y + 1 : y}-${String(mo).padStart(2, '0')}`; };
/** Aufzählung mit „und“, ab sechs Namen gekürzt */
export const liste = l => (l.length > 5 ? [...l.slice(0, 4), `${l.length - 4} weitere`] : l).join(', ').replace(/, ([^,]*)$/, ' und $1');
export const funde = p => Object.keys(p.fund || {}).length;
const ZAEHLER = { koenig: p => (p.st && p.st.boss && p.st.boss.K) || 0, misch: p => Object.keys(p.fus || {}).filter(k => p.fus[k]).length, duo: p => (p.st && p.st.coopWins) || 0, funde };

/** ausgegebene Goldeicheln: Vorteile im Baumhaus, dann alles, was es nicht zurückgibt: Käufe in der Vitrine und Weitermachen nach dem Verlieren (st.weg) */
export const vorteilSumme = perks => Object.keys(perks || {}).reduce((n, k) => n + (PERKS[k] ? PERKS[k].cost.slice(0, perks[k]).reduce((x, y) => x + y, 0) : 0), 0);
export const kaufSumme = p => sum(p.kauf) + ((p.st && p.st.weg) || 0);

/** Bedingung als [geschafft, nötig, Text]. Für Gekauftes und für Sachen aus dem Picknick-Pass gibt es keine */
export function ziel(p, id) {
  const k = id.slice(2); if (istSkin(id)) return [klasse((p.ueb && p.ueb[k]) || 0), SKINKLASSE, `Klasse ${SKINKLASSE} in der Turmschule`];
  const K = eintrag(id); if (!K || K.preis || K.mo) return null; if (K.kap) return [kapFertig(p.ge, K.kap) ? 1 : 0, 1, `Liegt am Ende von Kapitel ${K.kap} der Geschichte: ${KAPITEL[K.kap - 1].n}.`]; if (K.rang) return [rankOf(p.xp || 0), K.rang, `Erreiche Rang ${K.rang}.`]; if (K.med) return [MAP_ORDER.filter(m => p.medals && p.medals[m + '.' + K.med[0]]).length, K.med[1], '']; if (K.erf) return [ZAEHLER[K.erf[0]](p), K.erf[1], K.erf[2]]; return [1, 1, ''];
}
const verdient = (p, id) => { const z = ziel(p, id); return !!z && z[0] >= z[1]; };
/** gehört es einem? Einmal Freigeschaltetes bleibt */
export const hat = (p, id) => !!((p.frei && p.frei[id]) || (p.kauf && p.kauf[id])) || verdient(p, id);
/** Wie viele Kuchen (die Picknicktorte zählt mit) und Skins gehören einem? STAMM = Kuchen, die es immer gibt, ohne die zwölf aus dem Picknick-Pass und die Fundstücke der Geschichte */
export const STAMM = KUCHENL.filter(k => !KUCHEN[k].mo && !KUCHEN[k].kap), stammZahl = p => STAMM.filter(k => hat(p, 'k.' + k)).length;
export const kuchenZahl = p => KUCHENL.filter(k => hat(p, 'k.' + k)).length, skinZahl = p => TUERME.filter(k => hat(p, 's.' + k)).length;
/** wie viele Decken (d), Platzeffekte (e) oder Titel (t) gehören einem? Das Übliche zählt mit */
export const sortenZahl = (p, a) => kennungen(a).filter(id => hat(p, id)).length;
export const turmFrei = (p, k) => !!TOWERS[k] && (rankOf(p.xp || 0) >= TOWERS[k].rank || !!(p.da && p.da[k]));
/** Preis in Goldeicheln, 0 = nicht zu kaufen (gehört einem schon, ist nur zu verdienen, kommt erst noch in den Pass, oder der Turm fehlt noch) */
export function preis(p, id) { if (hat(p, id)) return 0; if (istSkin(id)) return turmFrei(p, id.slice(2)) ? SKINPREIS : 0; const K = eintrag(id); return K && K.mo ? (verpasst(K.mo) ? PASSPREIS[id[0]] : 0) : (K && K.preis) || 0; }
export function kaufe(p, id) { const c = preis(p, id); if (!c || p.acorns < c) return false; p.acorns -= c; p.spent += c; p.kauf[id] = c; return true; }
/** Kuchen auf die Decke stellen, Decke, Platzeffekt oder Titel wählen, Skin an- oder ausziehen */
export function waehle(p, id, an = 1) { const k = id.slice(2); if (an && !hat(p, id)) return false; if (!istSkin(id)) p[SORTEN[id[0]][1]] = k; else if (an) p.sk[k] = 1; else delete p.sk[k]; return true; }
/** Was ist seit dem letzten Mal dazugekommen? erst: Der Spielstand sieht die Vitrine zum ersten Mal, dann genügt eine gemeinsame Meldung. Schon Gekauftes wird nur still vermerkt */
export function neues(p, welche = ALLE) { const erst = !p.frei, l = []; if (erst) p.frei = {}; for (const id of welche) if (!p.frei[id] && verdient(p, id)) { p.frei[id] = 1; if (!p.kauf[id] && id !== 'k.' + START) l.push(id); } return { erst, l }; }

/** Fortschritt prüfen: Unsinn fliegt heraus. Kennungen, die diese Fassung nicht kennt, bleiben, sie können aus einer neueren stammen */
export function fixVitrine(p) {
  const rein = (o, re) => Object.fromEntries(Object.keys(o).filter(k => re.test(k) && o[k]).map(k => [k, 1])); p.frei = OBJ(p.frei) ? rein(p.frei, ID) : null; p.fund = OBJ(p.fund) ? rein(p.fund, FUND) : {};
  p.kauf = OBJ(p.kauf) ? Object.fromEntries(Object.keys(p.kauf).filter(k => ID.test(k) && p.kauf[k] >= 1).map(k => [k, Math.min(99, Math.floor(p.kauf[k]))])) : {}; if (p.st) p.st.weg = p.st.weg > 0 && Number.isFinite(p.st.weg) ? Math.floor(p.st.weg) : 0; stimme(p);
  // Eine ältere Fassung kennt die Käufe nicht und hat ihre Goldeicheln vielleicht zurückgegeben: wieder abziehen
  const k = kaufSumme(p); if (k) { const T = p.acorns + p.spent, s = Math.min(T, vorteilSumme(p.perks) + k); if (p.spent < s) { p.spent = s; p.acorns = T - s; } }
}
/** Was einem nicht (mehr) gehört, wird abgelegt */
export function stimme(p) { for (const [a, f, start] of WAHL) if (typeof p[f] !== 'string' || !eintrag(a + '.' + p[f]) || !hat(p, a + '.' + p[f])) p[f] = start; const s = OBJ(p.sk) ? p.sk : {}; p.sk = Object.fromEntries(TUERME.filter(k => s[k] && hat(p, 's.' + k)).map(k => [k, 1])); }

// ---------- Geräteabgleich ----------
const eint = (a, b) => { const r = {}; for (const o of [a, b]) for (const k in o || {}) if (k !== '__proto__' && Number.isFinite(o[k])) r[k] = Math.max(r[k] || 0, o[k]); return r; };
/** Käufe zusammenführen. frei = Goldeicheln, die nach den Vorteilen übrig sind. Was beide haben, bleibt sicher; Neues kommt dazu, solange es reicht, Günstiges zuerst. Was nicht mehr passt, ist nicht gekauft, die Goldeicheln bleiben */
export const sichereKaeufe = (a, b) => { const r = {}; for (const k in (a && a.kauf) || {}) if (b && b.kauf && b.kauf[k] && Number.isFinite(a.kauf[k])) r[k] = Math.max(a.kauf[k], b.kauf[k]); return r; };
export function kaeufe(a, b, frei) { const alle = eint(a.kauf, b.kauf), r = sichereKaeufe(a, b); let n = frei - sum(r); for (const k of Object.keys(alle).filter(k => !r[k]).sort((x, y) => alle[x] - alle[y] || (x < y ? -1 : 1))) if (alle[k] <= n) { r[k] = alle[k]; n -= alle[k]; } return r; }
/** Freigeschaltetes und Funde zusammenlegen, Auswahl wie zuletzt geändert. r = Ergebnis, in dem alles Übrige schon steht */
export function legeZusammen(r, o, a, b) {
  for (const k of ['frei', 'fund']) if (a[k] || b[k]) r[k] = eint(a[k], b[k]);
  for (const [, f, start] of WAHL) if (a[f] !== undefined || b[f] !== undefined) { const x = a[f] || start, y = b[f] || start, z = (o && o[f]) || start; r[f] = x === z ? y : y === z ? x : x < y ? x : y; }
  if (a.sk || b.sk) { const A = a.sk || {}, B = b.sk || {}, O = (o && o.sk) || {}; r.sk = {}; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { const x = !!A[k], y = !!B[k]; if (x === y ? x : !!O[k] === x ? y : x) r.sk[k] = 1; } }
  const fehlt = ['sk', ...WAHL.map(w => w[1])].filter(f => r[f] === undefined); if (fehlt.length < 5) { stimme(r); for (const f of fehlt) delete r[f]; }
}

// ---------- Zu zweit ----------
const ZIFF = '0123456789abcdefghijklmnopqrstuv';
/** Aussehen kurz verpackt für das Feld m im Raum: „,v“, zwei Zeichen für den Kuchen, dann je fünf Türme ein Zeichen; „,d“, zwei Zeichen für die Decke, zwei für den Titel. Normales Aussehen braucht nichts. Den Platzeffekt sieht nur, wer ihn gewählt hat */
export function packe(p) {
  const nr = (o, k) => Math.max(0, Object.keys(o).indexOf(k)), zwei = n => n.toString(36).padStart(2, '0'), k = nr(KUCHEN, p.ku), d = nr(DECKEN, p.de), t = nr(TITEL, p.ti); let s = ''; for (let i = 0; i < TUERME.length; i += 5) s += ZIFF[TUERME.slice(i, i + 5).reduce((n, t, j) => n | (p.sk && p.sk[t] ? 1 << j : 0), 0)]; s = s.replace(/0+$/, ''); return (k || s ? ',v' + zwei(k) + s : '') + (d || t ? ',d' + zwei(d) + zwei(t) : '');
}
/** … und wieder auspacken. Unbekanntes und Kaputtes ergibt das normale Aussehen */
export function lies(m) {
  const q = typeof m === 'string' ? m : '', x = /,v([0-9a-z]{2})([0-9a-v]{0,30})(?:,|$)/.exec(q), y = /,d([0-9a-z]{2})([0-9a-z]{2})(?:,|$)/.exec(q), r = { ku: START, sk: {}, de: 'rot', ti: 'rang' };
  if (y) { r.de = Object.keys(DECKEN)[parseInt(y[1], 36)] || 'rot'; r.ti = Object.keys(TITEL)[parseInt(y[2], 36)] || 'rang'; } if (!x) return r; r.ku = KUCHENL[parseInt(x[1], 36)] || START;
  [...x[2]].forEach((c, i) => { const n = ZIFF.indexOf(c); for (let j = 0; j < 5; j++) if (n >> j & 1 && TUERME[i * 5 + j]) r.sk[TUERME[i * 5 + j]] = 1; }); return r;
}
/** das eigene Aussehen, so wie es das Spielfeld braucht */
export const aussehen = p => ({ ku: p.ku || START, sk: { ...p.sk }, de: p.de || 'rot', ti: p.ti || 'rang' });
