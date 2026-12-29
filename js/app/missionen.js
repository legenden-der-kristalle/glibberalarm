// Tägliche und wöchentliche Missionen: aussuchen, zählen, belohnen.
// Ausgesucht wird nach dem Datum, also bekommen alle mit gleichem Fortschritt dieselben. Wer eine verpasst, verliert nichts: Am nächsten Tag gibt es neue.
import { MISSIONEN, GRUPPEN, HELFER, EICHELN, HAERTE, GRADE, TAGPREIS } from '../data/missionen.js';
import { TOWERS, BUYABLE } from '../data/towers.js';
import { MAPS, MAP_ORDER } from '../data/maps.js';
import { KLASSEN, SCHULE, klasse } from '../data/schule.js';
import { store, addXP, hasTower, hasMap, rankOf, uebeZu } from './store.js';
import { fuerMission } from './pass.js';
import { jetzt } from './kalender.js';

const zwei = n => String(n).padStart(2, '0'), text = d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
/** laufende Nummer eines Tages, unabhängig von Zeitzone und Sommerzeit */
export const tagNr = t => { const [j, m, d] = t.split('-').map(Number); return Math.round(Date.UTC(j, m - 1, d) / 864e5); };
export const heute = (d = jetzt()) => text(d);
/** der Montag dieser Woche */
export const montag = (d = jetzt()) => text(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7));
/** Zahl von 0 bis 1 aus Wörtern: gleiche Wörter, gleiche Zahl */
const wurf = (...x) => { let h = 2166136261; for (const c of x.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** Reihenfolge einer Gruppe: jede kommt einmal dran, bevor sich etwas wiederholt, und nie dieselbe zweimal nacheinander */
const misch = (a, g, b) => [...GRUPPEN[a][g]].sort((x, y) => wurf(a, g, b, x) - wurf(a, g, b, y));
function folge(a, g, nr) {
  const n = GRUPPEN[a][g].length, b = Math.floor(nr / n), l = misch(a, g, b), v = misch(a, g, b - 1); if (l[0] === v[n - 1]) [l[0], l[1]] = [l[1], l[0]];
  const i = nr - b * n; return [...l.slice(i), ...l.slice(0, i)];
}
/** Bild einer Mission als Kennung für pic(): ihr Turm, ihre Karte oder ein festes Bild */
export const missionsBild = m => { const M = MISSIONEN[m.k]; return M.x === 'turm' ? 'h:' + m.x : M.x === 'karte' ? 'm:' + m.x : M.i; };
/** Türme, um die es gehen kann; für den Tag nur bezahlbare */
const tuerme = (k, a) => BUYABLE.filter(t => hasTower(t) && (k !== 'sch' || !HELFER.includes(t)) && (a !== 'd' || TOWERS[t].cost <= TAGPREIS));
/** Härtestufe nach dem Rang */
export const haerte = () => HAERTE.filter(r => rankOf(store.p.xp) >= r).length - 1;
/** Lässt sich die Mission mit dem bisherigen Fortschritt schaffen? */
const geht = (a, k) => { const M = MISSIONEN[k]; return !!(M[a] && M[a][haerte()]) && rankOf(store.p.xp) >= (M.ab || 0) && (k !== 'kla' || BUYABLE.filter(t => hasTower(t) && klasse(store.p.ueb[t] || 0) < KLASSEN.length - 1).length > 2) && (k !== 'art' || tuerme(k).length > 3); };
/** Ziel und Bedingungen auf Härtestufe h: { h, z, s?, g?, r? } */
function ziel(a, k, h, x) { const M = MISSIONEN[k], o = { h, z: M.f ? M.f(M[a][h], x) : M[a][h] }; if (M.s) o.s = M.s[h]; if (M.g) o.g = M.g[a][h]; if (M.r && a === 'd') o.r = M.r[h]; if (k === 'art') o.z = Math.min(o.z, tuerme(k).length); return o; }
function baue(a, k, w) {
  const M = MISSIONEN[k], m = { k, z: 0, n: 0, f: 0 }, l = M.x === 'turm' ? tuerme(k, a) : M.x === 'karte' ? MAP_ORDER.filter(hasMap) : null;
  if (l) m.x = l[Math.floor(w * l.length)]; if (k === 'art') m.l = []; return Object.assign(m, ziel(a, k, haerte(), m.x));
}
/** laufende Nummer des Tages oder der Woche */
const nummer = (a, t) => (a === 'd' ? tagNr(t) : Math.floor((tagNr(t) + 3) / 7));
/** die drei Missionen eines Zeitraums; t = Tag oder Montag */
export function stelle(a, t) {
  const nr = nummer(a, t), da = [];
  return GRUPPEN[a].map((_, g) => { const k = folge(a, g, nr).find(q => geht(a, q) && !da.includes(q)); da.push(k); return baue(a, k, wurf(a, t, g, 'x')); });
}
/** Härtestufe eines Eintrags; ohne h ist er aus der Zeit davor */
const stufe = m => (m.h >= 0 ? m.h : haerte());
/** Lässt sich mit diesem Eintrag noch etwas anfangen? Geschafftes bleibt stehen, auch wenn es die Mission so nicht mehr gibt */
const gut = (m, a) => !!(m && MISSIONEN[m.k] && (m.f || (MISSIONEN[m.k][a] && MISSIONEN[m.k][a][stufe(m)])) && (!MISSIONEN[m.k].x || (MISSIONEN[m.k].x === 'turm' ? TOWERS[m.x] : MAPS[m.x])) && m.z > 0 && m.n >= 0 && (m.k !== 'art' || Array.isArray(m.l)));
const geprueft = new WeakSet();
/** Einträge von früher an die heutigen Regeln anpassen: Was es nicht mehr gibt, wird ersetzt, zu hohe Ziele sinken, Gezähltes und Geschafftes bleibt */
function pruefe(a, t, l) {
  if (!Array.isArray(l) || l.length !== 3 || !l.some(m => gut(m, a))) return stelle(a, t);
  l.forEach((m, i) => {
    if (m && geprueft.has(m)) return; if (!gut(m, a)) { const da = l.map(q => q && q.k), k = folge(a, i, nummer(a, t)).find(q => geht(a, q) && !da.includes(q)); m = l[i] = baue(a, k, wurf(a, t, i, 'x')); }
    if (!m.f) { const o = ziel(a, m.k, stufe(m), m.x); Object.assign(m, o, m.h >= 0 ? { z: Math.min(m.z, o.z) } : {}); }
    geprueft.add(m);
  }); return l;
}
/** Missionen von heute und dieser Woche. Beginnt ein neuer Tag oder eine neue Woche, gibt es neue: { t, w, d: […], s: […], n } */
export function missionen(um = jetzt()) {
  const p = store.p, t = heute(um), w = montag(um); let m = p.mis; if (!m || typeof m !== 'object') m = p.mis = { t: '', w: '', d: [], s: [], n: 0 };
  if (m.t !== t) { m.t = t; m.d = stelle('d', t); m.n = 0; } else m.d = pruefe('d', t, m.d);
  if (m.w !== w) { m.w = w; m.s = stelle('w', w); } else m.s = pruefe('w', w, m.s);
  return m;
}
const faktor = a => (1 + 0.1 * (store.p.perks.xp || 0)) * (a === 'd' ? 2 : 10);
/** Erfahrung für eine Tages- oder Wochenmission */
export const erfahrung = a => Math.round((30 + 12 * Math.min(20, rankOf(store.p.xp))) * faktor(a));
/** Belohnung für eine Mission: Erfahrung und, wenn es um einen Turm geht, Übung für ihn */
export function lohn(a, m) { const f = faktor(a); return { xp: erfahrung(a), ub: MISSIONEN[m.k].x === 'turm' && SCHULE[m.x] ? Math.round(15 * f) : 0 }; }
const schein = (a, m) => a + (a === 'd' ? m.t : m.w); // jede Tages- und Wochenbelohnung gibt es nur einmal, auch über mehrere Geräte
function fertig(a, m, M) {
  const p = store.p, L = lohn(a, m), vor = p.ueb[m.x] || 0, r = { a, m, xp: L.xp, ub: L.ub, be: fuerMission(p, a, a === 'd' ? M.t : M.w, (a === 'd' ? M.d : M.s).indexOf(m)), eich: 0, up: addXP(L.xp), kl: L.ub ? uebeZu(m.x, L.ub) : [] }; m.n = m.z; p.st.beeren += r.be; m.f = 1; p.st[a === 'd' ? 'mis' : 'misw']++; r.eich = alle(a, M); r.ug = L.ub ? p.ueb[m.x] - vor : 0; return r;
}
/** Sind alle drei geschafft, gibt es Goldeicheln dazu */
function alle(a, M) { const p = store.p, k = schein(a, M); if (p.mb[k] || !(a === 'd' ? M.d : M.s).every(q => q.f)) return 0; p.mb[k] = 1; p.acorns += EICHELN[a]; if (a === 'w') p.st.wochen++; return EICHELN[a]; }
/** Nach dem Abgleich mit einem anderen Gerät kann zusammen schon genug geschafft sein: dann jetzt belohnen */
export function nachholen() {
  const M = missionen(), out = []; for (const [a, l] of [['d', M.d], ['w', M.s]]) { for (const m of l) if (!m.f && m.n >= m.z) { out.push(fertig(a, m, M)); if (a === 'd') out.push(...zaehle('tag')); } const e = alle(a, M); if (e) out.push({ a, m: null, xp: 0, ub: 0, ug: 0, be: 0, eich: e, up: [], kl: [] }); }
  return out;
}
/** Etwas ist passiert: k = Art der Mission, n = wie oft, x = Turm oder Karte, passt = erfüllt das Spiel die Bedingungen der Mission? Liefert die Missionen, die damit geschafft sind */
export function zaehle(k, n = 1, x = '', passt = null) {
  const M = missionen(), out = []; if (!(n > 0)) return out;
  for (const [a, l] of [['d', M.d], ['w', M.s]]) for (const m of l) {
    if (m.k !== k || m.f || (m.x && m.x !== x) || (passt && !passt(m))) continue;
    if (m.l) { if (!m.l.includes(x)) m.l = [...m.l, x].sort(); m.n = m.l.length; } else m.n = Math.min(m.z, m.n + n);
    if (m.n >= m.z) { out.push(fertig(a, m, M)); if (a === 'd') out.push(...zaehle('tag')); }
  }
  return out;
}
/** so viele Tagesmissionen lassen sich heute noch tauschen (Baumhaus: Schwarzes Brett) */
export const tauschFrei = () => Math.max(0, (store.p.perks.brett || 0) - (missionen().n || 0));
/** Tagesmission i gegen eine andere aus derselben Gruppe tauschen */
export function tausche(i) {
  const M = missionen(), m = M.d[i]; if (!m || m.f || !tauschFrei()) return false; const l = folge('d', i, tagNr(M.t)).filter(k => geht('d', k)), j = l.indexOf(m.k); M.n++;
  const k = l[(j + 1) % l.length]; M.d[i] = baue('d', k, wurf('d', M.t, i, 'y', M.n)); store.save(); return true;
}
/** Zeit bis zu den nächsten Missionen in Worten */
export function rest(a, d = jetzt()) {
  const e = a === 'd' ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 - (d.getDay() + 6) % 7), m = Math.max(1, Math.ceil((e - d) / 6e4)), st = Math.floor(m / 60), t = Math.floor(st / 24);
  return t > 1 ? `noch ${t}\u00a0Tage` : t === 1 ? 'noch 1\u00a0Tag' : st > 1 ? `noch ${st}\u00a0Stunden` : st === 1 ? 'noch 1\u00a0Stunde' : m === 1 ? 'noch 1\u00a0Minute' : `noch ${m}\u00a0Minuten`;
}

/** Zählt während eines Spiels mit. me = eigener Platz, neu(liste) wird gerufen, wenn etwas geschafft ist */
export class Zaehler {
  constructor(sim, me, neu) { this.sim = sim; this.me = me; this.neu = neu; this.pop = this.rx = this.leak = 0; this.frisch = new Map(); missionen(); }
  zu(...a) { const l = zaehle(...a); if (l.length) this.neu(l); }
  schaden(k, d) { this.zu('sch', d, k); }
  event(e) {
    const t = this.sim.byT; switch (e[0]) {
      case 'pop': this.pop++; break; // sehr häufig: erst am Ende der Runde verrechnen
      case 'rx': this.rx++; break;
      case 'leak': this.leak += e[1]; break;
      case 'bossDead': this.zu('bos'); break;
      case 'place': if (e[2] === this.me && t.has(e[1])) this.frisch.set(e[1], t.get(e[1]).t); break; // zählt erst, wenn der Turm am Ende der Runde noch steht
      case 'sell': for (const id of this.frisch.keys()) if (!t.has(id)) this.frisch.delete(id); break;
      case 'up': if (e[2] === this.me) { this.zu('up'); const q = t.get(e[1]), st = q && (e[3] ? q.b : q.a); if (st === 3) this.zu('stu'); if (st === 4) this.zu('max'); } break;
      case 'fuse': if (e[2] === this.me) { this.steht(1); this.zu('mix'); if (e[9]) this.zu('dop'); } break;
      case 'abil': if (e[4] === this.me) this.zu('abi'); break;
      case 'roundEnd': this.steht(); this.ende(); { const S = this.sim.S, n = S.pl.length > 1 && !S.pl[1 - this.me].gone ? 2 : 1; this.zu('run', n); if (!this.leak) this.zu('san', n); this.leak = 0; this.zu('kar', n, S.map); this.probe(S.map, m => m.r && e[1] >= m.r); } break; // zu zweit sind die Runden länger und zählen doppelt
    }
  }
  /** Neue Türme zählen, die noch stehen; weg = nur die eben in einen anderen gemischten */
  steht(weg) { for (const [id, k] of this.frisch) if (this.sim.byT.has(id) !== !!weg) { this.frisch.delete(id); this.zu('bau', 1, k); this.zu('art', 1, k); } else if (!weg) this.frisch.delete(id); }
  /** Gesammeltes verrechnen */
  ende() { const { pop, rx } = this; this.pop = this.rx = 0; this.zu('pop', pop); this.zu('rx', rx); }
  /** Welche Herausforderungen hat das Spiel bis hierher erfüllt? mt, ar, fus führt der Spielkern; fehlen sie (alter Spielstand), zählt die Bedingung als nicht erfüllt */
  probe(map, wann) {
    const S = this.sim.S, P = S.pl[this.me], d = GRADE.indexOf(S.diff), J = { sie: () => 1, kwi: () => 1, kle: m => P.mt > 0 && P.mt <= m.g, eig: m => P.ar && P.ar.length <= m.g, ohn: () => !P.fus, hei: () => !S.leaked };
    for (const k in J) this.zu(k, 1, map, m => wann(m) && d >= (m.s || 0) && J[k](m));
  }
  /** Gewonnen: jetzt zählen die Herausforderungen ohne Rundenziel */
  sieg(map) { this.probe(map, m => !m.r); }
}
