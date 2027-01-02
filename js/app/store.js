// Spielstand auf diesem Gerät: Rang, Goldeicheln, Baumhaus, Medaillen, Erfolge, Statistik, laufendes Spiel.
// Alles hier wird ausschließlich erspielt. Es gibt nichts zu kaufen.
import { PERKS } from '../data/perks.js';
import { SCHULE, STUFEN, KLASSEN, klasse, stimmig, punkte, meister, grossmeister, offen, packe } from '../data/schule.js';
import { TOWERS, BUYABLE, PAARE, bauchStufe } from '../data/towers.js';
import { MAPS, MAP_ORDER } from '../data/maps.js';
import { DIFFS, WEITER, PLAETZE, finster } from '../data/rounds.js';
import { ENEMIES } from '../data/enemies.js';
import { mixKey, mixOf, bitsOf } from '../data/fusion.js';
import { TURBO } from '../sim/sim.js';
import { damage } from './schaden.js';
import { PARTS, SLOTS, stable, mergeProgress } from './abgleich.js';
import { needXP, rankOf, behalten } from './raenge.js';
import { fixPass, stempel } from './pass.js';
import { fixVitrine, kaufSumme, funde, kuchenZahl, stammZahl, STAMM, skinZahl, liste, eintrag } from './vitrine.js';
import { GEHEIM_ZAHL } from '../data/geheim.js';
import { KARTEN, ANZAHL, BOSS1, BOSS2, ZUGABE, grad, kennt, sterne, vereine, wert, alleSterne, kronen, stufenZahl, kapSterne, kapitelZahl, kapFertig, artZahl } from '../data/geschichte.js';

const KEY = 'glibberalarm.v1', ALT = KEY + '.alt', SAVE = 'glibberalarm.spiel', at = k => (k === 'g' ? SAVE : `${SAVE}.${k}`);
const fresh = () => ({
  v: 1, name: '', xp: 0, acorns: 0, spent: 0, perks: {}, ueb: null, tw: {}, medals: {}, best: {}, seen: {}, fus: {}, fus2: {}, ach: {}, done: {}, tut: 0, konto: null, mis: null, mb: {}, da: null, frei: null, kauf: {}, ku: 'picknick', de: 'rot', ef: 'klecks', ti: 'rang', sk: {}, fund: {}, pass: {}, stempel: {}, ge: { s: {}, v: {} }, // ge: Sterne und gesehene Szenen der Geschichte, siehe js/data/geschichte.js; frei bis fund: Kuchen, Skins und Funde, siehe vitrine.js; pass, stempel: Beeren und geschaffte Pässe, siehe pass.js; da: Türme von früher, siehe raenge.js; konto: Anmeldung, siehe konto.js; mis, mb: Missionen und schon ausgezahlte Eicheln dafür, siehe missionen.js
  // ueb = Übung je Turmart, tw = gelernte Lektionen (Turmschule)
  st: { games: 0, wins: 0, coop: 0, coopWins: 0, fremd: 0, fremdWins: 0, blech: 0, blechWins: 0, finster: 0, blitz: 0, schub: 0, rounds: 0, pops: 0, kinds: {}, boss: {}, built: {}, ups: 0, max: 0, fuse: 0, fuse2: 0, fuseP: 0, abil: 0, leaks: 0, clean: 0, time: 0, gift: 0, maxRound: 0, sold: 0, tpops: {}, topT: { n: 0, t: '', es: 0, r: 0 }, rx: 0, stuns: 0, wasch: 0, klau: 0, wach: 0, flick: 0, happs: 0, neun: 0, bauch: 0, zur: 0, mis: 0, misw: 0, wochen: 0, plausch: 0, beeren: 0, koerbe: 0, weiter: 0, weg: 0 }, // weiter = so oft nach dem Verlieren weitergemacht, weg = Goldeicheln dafür
  set: { music: 0.5, sound: 0.8, q: 'auto', shake: 1, sway: 1, hold: 0, ord: 'preis', blasen: 1 },
});
const merge = (a, b) => { for (const k of Object.keys(b)) { if (k === '__proto__') continue; if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else if (b[k] !== undefined && b[k] !== null) a[k] = b[k]; } return a; };

/** Taugt ein gespeichertes Spiel? Ein beschädigter Stand oder einer aus einer neueren Fassung wird nicht geladen */
export const okGame = o => { const S = o && o.S; return !!(S && S.v === 1 && MAPS[S.map] && kennt(S) && Number.isFinite(S.round) && Number.isFinite(S.lives) && Array.isArray(S.pl) && S.pl.length > 0 && S.pl.length <= PLAETZE && S.pl[o.me || 0] && Array.isArray(S.tw) && S.tw.every(t => t && TOWERS[t.t]) && Array.isArray(S.en) && S.en.every(e => e && ENEMIES[e.t]) && Array.isArray(S.sh) && Array.isArray(S.tr) && Array.isArray(S.grp)); };
/** Spiel, in dem noch mindestens zwei Personen dabei sind. Mit dem Computer spielt man allein an einem Gerät, das zählt hier nicht */
export const isDuo = o => o.S.pl.filter(p => !p.gone && !p.bot).length > 1;
export const mitBlech = o => o.S.pl.some(p => p.bot && !p.gone);
const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };

/** Turmschule prüfen. Stände von früher bekommen für aufgestellte Türme etwas Übung angerechnet, höchstens bis Klasse 5 */
function fixSchule(p) {
  if (!p.ueb || typeof p.ueb !== 'object') { p.ueb = {}; for (const k in SCHULE) { const n = Math.floor(+p.st.built[k]) || 0; if (n > 0) p.ueb[k] = Math.min(KLASSEN[4], n * 8); } }
  for (const k in p.ueb) { const v = Math.floor(+p.ueb[k]); if (!SCHULE[k] || !(v > 0)) delete p.ueb[k]; else p.ueb[k] = Math.min(v, 1e9); }
  if (!p.tw || typeof p.tw !== 'object') p.tw = {};
  for (const k in p.tw) { const l = SCHULE[k] ? stimmig(p.tw[k], klasse(p.ueb[k] || 0)) : null; if (l && punkte(l)) p.tw[k] = l; else delete p.tw[k]; }
}

export const store = {
  p: fresh(), ok: true, /** wird nach jeder Änderung gerufen (Cloud) */ on() {},
  /** Ist der Stand unlesbar, gilt der vom vorigen Start */
  load() {
    const lies = k => { try { const r = localStorage.getItem(k), d = r && JSON.parse(r); return d && d.v === 1 && d.st ? [d, r] : null; } catch (e) { return null; } }, q = lies(KEY) || lies(ALT);
    try { if (q) { this.p = merge(fresh(), q[0]); if (localStorage.getItem(ALT) !== q[1]) localStorage.setItem(ALT, q[1]); } } catch (e) { this.ok = false; } this.fix(); return this.p;
  },
  /** gibt es schon etwas, das sich zu sichern lohnt? */
  hat() { return this.p.xp > 0 || this.p.acorns > 0 || PARTS.some(k => k !== 'p' && get(at(k))); },
  /** fremd: Ein anderes Fenster hat den Spielstand gewechselt, von hier darf nichts mehr hinein */
  fremd: 0,
  save() { if (this.fremd) return; try { localStorage.setItem(KEY, JSON.stringify(this.p)); this.ok = true; } catch (e) { this.ok = false; } this.on(); },
  /** Werte prüfen, damit ein beschädigter Spielstand nichts kaputt macht */
  fix() { const p = this.p; p.ge = vereine(p.ge, null); const n = (v, a = 0, b = 1e12) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : a); p.xp = n(p.xp); p.da = behalten(p); p.acorns = Math.floor(n(p.acorns)); for (const k in p.perks) if (!PERKS[k]) delete p.perks[k]; else p.perks[k] = Math.floor(n(p.perks[k], 0, PERKS[k].max)); for (const k of ['music', 'sound']) p.set[k] = n(p.set[k], 0, 1); if (typeof p.name !== 'string') p.name = ''; p.name = p.name.slice(0, 14); const q = p.konto; p.konto = q && q.n && typeof q.n === 'string' && /^[A-HJ-NP-Z2-9]{12}$/.test(q.k) ? { n: q.n.slice(0, 20), k: q.k, t: n(q.t, 0, 1e14) } : null; const mb = Object.keys(p.mb).filter(k => /^[dw]\d{4}-\d\d-\d\d$/.test(k) && p.mb[k] > 0).sort((a, b) => (a.slice(1) < b.slice(1) ? 1 : -1)); p.mb = Object.fromEntries(mb.slice(0, 60).map(k => [k, p.mb[k] >= 2 ? 2 : 1])); fixSchule(p); fixPass(p); fixVitrine(p); },
  /** von vorn anfangen, nur die Einstellungen bleiben. Vorher muss der alte Stand sicher abgelegt sein: cloud.frei() */
  reset() { const s = this.p.set; this.p = fresh(); this.p.set = s; this.fix(); try { localStorage.removeItem(ALT); } catch (e) { /* egal */ } for (const k of PARTS) if (k !== 'p') this.setRaw(k, ''); this.dropCoop(); this.save(); },
  // Gespeicherte Spiele: g = laufendes Spiel, s1 bis s5 = feste Plätze, s0 = Sicherung aus dem Abgleich
  setRaw(k, t) { if (this.fremd) return true; try { if (t) localStorage.setItem(at(k), t); else localStorage.removeItem(at(k)); return true; } catch (e) { return false; /* Speicher voll: Spiel läuft trotzdem weiter */ } },
  game(k) { try { const o = JSON.parse(get(at(k)) || 'null'); return okGame(o) ? o : null; } catch (e) { return null; } },
  put(k, o) { const r = this.setRaw(k, o ? JSON.stringify(o) : ''); this.on(); return r; },
  saveGame(o) { return this.put('g', o); },
  loadGame() { return this.game('g'); },
  /** erster freier Speicherplatz */
  free() { return SLOTS.find(k => !get(at(k))) || ''; },
  /** alles, was in die Cloud gehört, als Texte. Einstellungen bleiben auf dem Gerät: Ein Handy braucht andere als ein Computer */
  parts() { const { set, ...p } = this.p; void set; return Object.fromEntries(PARTS.map(k => [k, k === 'p' ? stable(p) : get(at(k))])); },
  /** Stand aus dem Abgleich übernehmen; keys = geänderte Teile */
  take(o, keys) { for (const k of keys) if (k !== 'p') this.setRaw(k, o[k]); if (!keys.includes('p')) return; try { const d = JSON.parse(o.p), p = this.p, s = p.set; if (!d || d.v !== 1 || !d.st) return; const q = merge(fresh(), d); q.set = s; for (const k in p) delete p[k]; Object.assign(p, q); this.fix(); this.save(); } catch (e) { /* unlesbar: eigenen Stand behalten */ } },
  // Koop: der Gastgeber sichert den Stand, um nach einem Neuladen weiterzumachen
  saveCoop(o) { try { localStorage.setItem(SAVE + '.koop', JSON.stringify(o)); } catch (e) { /* Speicher voll */ } },
  loadCoop() { try { const o = JSON.parse(localStorage.getItem(SAVE + '.koop')); return o && o.S && o.S.v === 1 ? o : null; } catch (e) { return null; } },
  dropCoop() { try { localStorage.removeItem(SAVE + '.koop'); } catch (e) { /* egal */ } },
  dropGame() { this.put('g', null); },
  export() { return btoa(unescape(encodeURIComponent(JSON.stringify({ ...this.p, konto: null })))); }, // ohne Anmeldung, damit ein weitergegebener Text niemandem die Tür öffnet
  /** Text dazuholen: von beiden Ständen bleibt das Beste, verloren geht nichts */
  import(t) { try { const d = JSON.parse(decodeURIComponent(escape(atob(t.trim())))); if (!d || d.v !== 1 || !d.st) return false; const q = this.p; let neu; try { this.p = merge(fresh(), d); this.fix(); neu = this.p; } finally { this.p = q; } this.p = { ...merge(fresh(), mergeProgress(null, q, neu)), set: q.set, konto: q.konto }; this.fix(); this.save(); return true; } catch (e) { return false; } },
};

store.fix();

// ---------- Rang ----------
export { needXP, rankOf };
export const rankBar = xp => { const r = rankOf(xp), a = needXP(r), b = needXP(r + 1); return { r, have: Math.floor(xp - a), need: b - a, f: (xp - a) / (b - a) }; };
const TITLE = [[1, 'Krümelwache'], [3, 'Flinke Pfote'], [5, 'Tortenwache'], [8, 'Glibberschreck'], [12, 'Lichtungswacht'], [16, 'Kuchengarde'], [20, 'Waldkrone'], [26, 'Glibberalbtraum'], [34, 'Waldlegende'], [45, 'Ewige Tortenwacht']];
export const rankTitle = r => { let t = TITLE[0][1]; for (const [k, n] of TITLE) if (r >= k) t = n; return t; };
/** angezeigter Titel: der aus der Vitrine gewählte (ti = Kennung aus der festen Liste), sonst der nach Rang */
export const titel = (ti, r) => { const T = ti && ti !== 'rang' && eintrag('t.' + ti); return T ? T.n : rankTitle(r); };
const TEMPO = 0.5; // Rang und Turmschule: Zuwachs je Runde. Hier drehen statt an den Grenzen, sonst verlöre jemand schon Erreichtes
export const LANG = 1.6; // Lange Runden zu zweit dauern mehr als doppelt so lang und bringen deshalb mehr Erfahrung und Übung
/** D = Schwierigkeit: Eintrag aus DIFFS oder die Angaben einer Stufe der Geschichte. Die beginnt nicht bei Runde 1, gezählt wird so, als wären die Runden davor gespielt */
export const roundXP = (round, D, pk, lang) => Math.round((20 + 4 * Math.min(round + (D.ab || 0), 120)) * D.xp * (1 + 0.1 * ((pk && pk.xp) || 0)) * (lang ? LANG : 1) * TEMPO);
/** schreibt Erfahrung gut und liefert, was dadurch neu freigeschaltet wurde */
export function addXP(n) { const p = store.p, a = rankOf(p.xp); p.xp += n; const b = rankOf(p.xp), out = []; for (let r = a + 1; r <= b; r++) { const e = r % 2 ? 0 : 1; p.acorns += e; out.push({ r, e, t: BUYABLE.filter(k => TOWERS[k].rank === r && !(p.da || {})[k]), m: MAP_ORDER.filter(k => MAPS[k].rank === r && !kapFertig(p.ge, KARTEN[k])) }); } return out; }
export const hasTower = k => rankOf(store.p.xp) >= TOWERS[k].rank || !!(store.p.da || {})[k];
/** Die Karten der Geschichte kommen mit ihrem Kapitel dazu oder ab ihrem Rang, was zuerst da ist */
export const hasMap = k => rankOf(store.p.xp) >= MAPS[k].rank || (!!KARTEN[k] && kapFertig(store.p.ge, KARTEN[k]));
export const DORD = Object.keys(DIFFS), MEDAL = { leicht: 'bronze', mittel: 'silber', schwer: 'gold', albtraum: 'kristall', daemmer: 'mondstein' };
/** Leicht, Mittel und Schwer: Sind alle drei auf einer Karte geschafft, öffnen sich dort Albtraum und zu zweit die Kuchendämmerung */
export const STUFE3 = ['leicht', 'mittel', 'schwer'];
const FRUEHER = Date.UTC(2026, 11, 28); // bis dahin öffnete Gold auf allen Karten Albtraum überall. Wer das geschafft hat, behält ihn
/** Ist auf dieser Karte alles offen? Wer Albtraum dort schon bezwungen hat, darf immer wieder hinein */
export const hasHart = m => STUFE3.every(d => store.p.medals[m + '.' + d]) || !!store.p.medals[m + '.albtraum'] || !!store.p.medals[m + '.daemmer'] || (store.p.ach.go > 0 && store.p.ach.go < FRUEHER);
/** Karten, auf denen Albtraum offen ist */
export const hartZahl = () => MAP_ORDER.filter(hasHart).length;
/** Schwierigkeiten, die erst freigeschaltet werden */
export const HART = DORD.filter(d => !STUFE3.includes(d));
/** Darf man diese Schwierigkeit auf dieser Karte allein spielen? duo = mit dem Computer, dann geht auch die Kuchendämmerung */
export const hasDiff = (d, m, duo) => (duo || !DIFFS[d].duo) && (!HART.includes(d) || hasHart(m));
/** Stand je Karte als ein Zeichen, für den Raum zu zweit: 1 = Karte offen, 2, 4, 8 = Leicht, Mittel, Schwer geschafft, 16 = Albtraum offen */
export const kartenStand = () => MAP_ORDER.map(m => ((hasMap(m) ? 1 : 0) | STUFE3.reduce((a, d, i) => a | (store.p.medals[m + '.' + d] ? 2 << i : 0), 0) | (hasHart(m) ? 16 : 0)).toString(32)).join('');
/** merkt sich belohnte Spiele, damit keines zweimal zählt */
const fertig = seed => { const d = store.p.done; if (!seed) return; d[seed] = Date.now(); const a = Object.keys(d).sort((x, y) => d[x] - d[y]); while (a.length > 80) delete d[a.shift()]; };
/** Medaille eintragen; liefert die Belohnung in Goldeicheln. Jedes Spiel zählt einmal, auch wenn es von einem Speicherplatz noch einmal gewonnen wird */
export function win(map, diff, coop, seed) { const p = store.p, k = map + '.' + diff, first = !p.medals[k]; if (seed && p.done[seed]) return { n: 0, first: false, again: 1 }; fertig(seed); p.medals[k] = (p.medals[k] || 0) + 1; if (coop) p.medals[k + '.2'] = 1; const n = first ? DIFFS[diff].acorns : DIFFS[diff].noch || 0; p.acorns += n; return { n, first }; }
/** Stufe der Geschichte gewonnen: Sterne eintragen, Goldeicheln für alles, was dabei neu ist. Liefert { n: Goldeicheln, alt, neu: Sterne vorher und jetzt als Bits, hier: Sterne dieses Spiels, kap: Kapitel zum ersten Mal geschafft } */
export function winStufe(S) {
  const p = store.p, id = S.kap, alt = p.ge.s[id] | 0, hier = sterne(S); if (S.seed && p.done[S.seed]) return { n: 0, alt, neu: alt, hier, kap: 0, again: 1 }; fertig(S.seed); const v = wert(p.ge), k = +id.split('.')[0], f = kapFertig(p.ge, k); p.ge.s[id] = alt | hier; const n = wert(p.ge) - v; p.acorns += n; return { n, alt, neu: p.ge.s[id], hier, kap: !f && kapFertig(p.ge, k) ? k : 0 };
}
export const buyPerk = k => { const p = store.p, l = p.perks[k] || 0, P = PERKS[k]; if (l >= P.max || p.acorns < P.cost[l]) return false; p.acorns -= P.cost[l]; p.spent += P.cost[l]; p.perks[k] = l + 1; store.save(); return true; };
/** Weitermachen nach dem Verlieren bezahlen. spent zählt mit, damit der Abgleich die Goldeicheln nicht zurückbringt */
export const zahleWeiter = () => { const p = store.p, n = Math.min(p.acorns, WEITER.eicheln); p.acorns -= n; p.spent += n; p.st.weg += n; p.st.weiter++; store.save(); return n; };
/** Goldeicheln, die in Vorteilen stecken. Nur die gibt das Baumhaus zurück, Kuchen und Skins behält man */
export const zurueck = () => Math.max(0, store.p.spent - kaufSumme(store.p));
export const refund = () => { const p = store.p, n = zurueck(); p.acorns += n; p.spent -= n; p.perks = {}; store.save(); };

// ---------- Turmschule ----------
export const stand = k => { const u = store.p.ueb[k] || 0, c = klasse(u), a = c ? KLASSEN[c - 1] : 0, b = KLASSEN[c] || 0, lk = store.p.tw[k] || STUFEN.map(() => 0); return { u, k: c, lk, frei: c - punkte(lk), have: u - a, need: b - a, f: b ? (u - a) / (b - a) : 1 }; };
/** darf Lektion i jetzt gelernt werden? */
export const lernbar = (k, i) => { const s = stand(k); return s.frei > 0 && s.lk[i] < STUFEN[i] && offen(s.lk, i); };
export function lernen(k, i) { if (!lernbar(k, i)) return false; const l = [...stand(k).lk]; l[i]++; store.p.tw[k] = l; store.save(); return true; }
export const verlernen = k => { delete store.p.tw[k]; store.save(); };
/** Türme, die gerade etwas lernen könnten */
export const lernt = () => BUYABLE.filter(k => hasTower(k) && stand(k).frei > 0);
/** Vorteile für den Spielstart: Baumhaus und Turmschule zusammen, so gehen sie auch zur anderen Person */
export const vorteile = () => { const u = packe(store.p.tw); return u ? { ...store.p.perks, u } : { ...store.p.perks }; };
/** Übung gutschreiben. Liefert die neue Klasse, falls eine erreicht ist: [[Turm, Klasse]] oder [] */
export function uebeZu(k, n) { const p = store.p, u = p.ueb[k] || 0, a = klasse(u); p.ueb[k] = u + Math.max(1, Math.round(n * (a < 8 ? 1 + 0.2 * (p.perks.hilf || 0) : 1))); const b = klasse(p.ueb[k]); return b > a ? [[k, b]] : []; }
/** Nach jeder Runde: Übung für alle Turmarten, die auf der Karte stehen. Der am weitesten ausgebaute Turm zählt, Zutaten üben mit. Liefert neue Klassen */
export function uebe(S, me, lang) {
  const p = store.p, best = {}, out = []; const an = (k, n) => { if (SCHULE[k] && n > (best[k] || 0)) best[k] = n; };
  for (const t of S.tw) if (t.p === me) { an(t.t, 1 + Math.max(t.a, t.b)); if (t.es) an(t.es, t.el); if (t.es2) an(t.es2, t.el2); }
  for (const k in best) out.push(...uebeZu(k, best[k] * grad(S).xp * (1 + 0.1 * (p.perks.xp || 0)) * (lang ? LANG : 1) * TEMPO));
  return out;
}

// ---------- Erfolge ----------
const sum = o => Object.values(o).reduce((a, b) => a + b, 0), cnt = o => Object.keys(o).filter(k => o[k]).length;
export const lektionen = p => Object.values(p.tw).reduce((a, l) => a + punkte(l), 0), meisterZahl = p => Object.values(p.tw).filter(meister).length, grossZahl = p => Object.values(p.tw).filter(grossmeister).length;
const KAPL = Array.from({ length: 10 }, (_, i) => i + 1), bosse = p => artZahl(p.ge, BOSS1) + artZahl(p.ge, BOSS2);
const medals = (p, d) => MAP_ORDER.filter(m => p.medals[m + '.' + d]).length;
// [Schlüssel, Name, Text, Goldeicheln, Ziel, Fortschritt(p), Bild]
export const ACH = [
  ['erst', 'Aller Anfang', 'Überstehe 5 Runden.', 1, 5, p => p.st.rounds, 'h:igel'],
  ['pop1', 'Glibberplatzer', 'Bringe 1.000 Glibber zum Platzen.', 1, 1e3, p => p.st.pops, 'g:0'],
  ['pop2', 'Blitzsauber', 'Bringe 25.000 Glibber zum Platzen.', 1, 25e3, p => p.st.pops, 'g:2'],
  ['pop3', 'Großreinigung', 'Bringe 250.000 Glibber zum Platzen.', 2, 25e4, p => p.st.pops, 'g:9'],
  ['pop4', 'Eine glatte Million', 'Bringe 1.000.000 Glibber zum Platzen.', 4, 1e6, p => p.st.pops, 'g:10'],
  ['win1', 'Kuchen gerettet', 'Gewinne ein Spiel.', 1, 1, p => p.st.wins, 'i:cake'],
  ['win10', 'Zuverlässige Wache', 'Gewinne 10 Spiele.', 2, 10, p => p.st.wins, 'i:cup'],
  ['r100', 'Hundert voll', 'Überstehe Runde 100.', 3, 100, p => p.st.maxRound, 'i:star'],
  ['r120', 'Kein Ende in Sicht', 'Überstehe im Freispiel Runde 120.', 5, 120, p => p.st.maxRound, 'g:16'],
  ['br', 'Bronzesammlung', 'Bronze auf allen Karten.', 2, MAP_ORDER.length, p => medals(p, 'leicht'), 'i:bronze'],
  ['si', 'Silbersammlung', 'Silber auf allen Karten.', 4, MAP_ORDER.length, p => medals(p, 'mittel'), 'i:silber'],
  ['go', 'Goldsammlung', 'Gold auf allen Karten.', 7, MAP_ORDER.length, p => medals(p, 'schwer'), 'i:gold'],
  ['kr', 'Kristallklar', 'Eine Kristallmedaille: Albtraum geschafft.', 5, 1, p => medals(p, 'albtraum'), 'i:kristall'],
  ['kd1', 'Nachtwache', 'Übersteht zusammen 25 finstere Runden in der Kuchendämmerung.', 1, 25, p => p.st.finster, 'i:nacht'],
  ['kd2', 'Dem Dunkel getrotzt', 'Ein Mondstein: Kuchendämmerung geschafft.', 3, 1, p => medals(p, 'daemmer'), 'i:mondstein'],
  ['kd3', 'Mondsüchtig', 'Mondsteine auf 5 Karten.', 5, 5, p => medals(p, 'daemmer'), 'i:mondstein'],
  ['fu1', 'Erste Mischung', 'Verschmelze zwei Türme.', 1, 1, p => p.st.fuse, 'i:fuse'],
  ['fu2', 'Der Kessel brodelt', 'Entdecke 25 verschiedene Mischungen.', 2, 25, p => cnt(p.fus), 'f:baer.hase'],
  ['fu3', 'Verrückte Wissenschaft', 'Entdecke 100 verschiedene Mischungen.', 5, 100, p => cnt(p.fus), 'f:ente.hase'],
  ['fu4', 'Kombi-Buch komplett', `Entdecke alle ${PAARE} Mischungen.`, 20, PAARE, p => cnt(p.fus), 'f:hase.hirsch'],
  ['fd1', 'Aller guten Dinge sind drei', 'Mische einen Turm ein zweites Mal.', 2, 1, p => p.st.fuse2, 'f:hase.hirsch+ente'],
  ['fd2', 'Wildes Dreierlei', 'Entdecke 20 verschiedene Doppelmischungen.', 3, 20, p => cnt(p.fus2), 'f:baer.fuchs+eule'],
  ['fd3', 'Darf es noch etwas mehr sein?', 'Entdecke 100 verschiedene Doppelmischungen.', 8, 100, p => cnt(p.fus2), 'f:pilz.krake+igel'],
  ['zwi', 'Doppelt hält besser', 'Mische zwei Türme derselben Art.', 1, 1, p => Object.keys(p.fus).filter(k => k.split('+')[0] === k.split('+')[1]).length, 'f:igel.igel'],
  ['fup', 'Geteilte Zutaten', 'Verschmelze mit einem Turm einer anderen Person.', 2, 1, p => p.st.fuseP, 'i:duo'],
  ['bau', 'Fleißig gebaut', 'Stelle 250 Türme auf.', 1, 250, p => sum(p.st.built), 'h:biber'],
  ['all', 'Waldversammlung', 'Stelle jeden Turm mindestens einmal auf.', 2, BUYABLE.length, p => cnt(p.st.built), 'h:eule'],
  ['max', 'Ausgereizt', 'Baue 20 Türme bis zur höchsten Stufe aus.', 2, 20, p => p.st.max, 'h:fuchs'],
  ['kr1', 'Kraftpaket', 'Ein einzelner Turm von dir macht in einer Runde 1.000 Schaden.', 2, 1e3, p => p.st.topT.n, 'i:chart'],
  ['kr2', 'Urgewalt', 'Ein einzelner Turm von dir macht in einer Runde 10.000 Schaden.', 3, 1e4, p => p.st.topT.n, 'h:hirsch'],
  ['fae', 'Großes Kino', 'Setze 100 Fähigkeiten ein.', 2, 100, p => p.st.abil, 'i:bolt'],
  ['bos', 'Bosse weggeputzt', 'Besiege 50 Bosse.', 2, 50, p => sum(p.st.boss), 'g:11'],
  ['dra', 'Drache gezähmt', 'Besiege den Glibberdrachen.', 2, 1, p => p.st.boss.D || 0, 'g:15'],
  ['kon', 'Schachmatt', 'Besiege König Wabbel.', 4, 1, p => p.st.boss.K || 0, 'g:16'],
  ['sau', 'Kein Krümel verloren', 'Überstehe 50 Runden ohne Verlust.', 1, 50, p => p.st.clean, 'i:ok'],
  ['duo', 'Zusammen ist schöner', 'Spiele ein Spiel zusammen mit jemandem.', 1, 1, p => p.st.coop, 'i:duo'],
  ['duw', 'Eingespieltes Team', 'Gewinnt 5 Spiele zusammen.', 3, 5, p => p.st.coopWins, 'i:e_herz'],
  ['ble', 'Blechfreundschaft', 'Gewinne 3 Spiele zusammen mit dem Computer.', 2, 3, p => p.st.blechWins, 'i:blech'],
  ['fr1', 'Neue Bekanntschaft', 'Spiele ein Spiel mit jemandem aus der Spielersuche.', 1, 1, p => p.st.fremd, 'i:suche'],
  ['fr2', 'Aus Fremden werden Freunde', 'Gewinnt 5 Spiele, die über die Spielersuche entstanden sind.', 2, 5, p => p.st.fremdWins, 'i:suche'],
  ['sch', 'Langer Atem', 'Übersteht zusammen 200 Schübe.', 3, 200, p => p.st.schub, 'i:clock'],
  ['bli', 'Im Zeitraffer', 'Schafft zusammen 20 Runden im Blitztempo.', 2, 20, p => p.st.blitz, 'i:fast5'],
  ['ges', 'Großzügig', 'Verschenke 5.000 Gold.', 1, 5e3, p => p.st.gift, 'i:gift'],
  ['rea', 'Chemielehre', 'Löse 200 Reaktionen aus.', 2, 200, p => p.st.rx, 'b:tropfen'],
  ['klu', 'Diebische Freude', 'Lass deine Elstern Gold im Wert von 3.000 stibitzen.', 1, 3e3, p => p.st.klau, 'h:elster'],
  ['wac', 'Böses Erwachen', 'Wecke 1.000 schlafende Glibber.', 1, 1e3, p => p.st.wach, 'h:faultier'],
  ['fli', 'Notbäckerei', 'Lass deine Backmäuse 150 Kuchenstücke nachbacken.', 1, 150, p => p.st.flick, 'h:maus'],
  ['hap', 'Haps und weg', 'Lass Schnappi 1.500 Glibber verschlingen.', 1, 1500, p => p.st.happs, 'h:schnappi'],
  ['neu', 'Neun Leben', 'Lass deine Katzen 100 Kuchenstücke retten.', 1, 100, p => p.st.neun, 'h:katze'],
  ['dic', 'Rundum satt', 'Füttere eine Bergziege, bis ihr Bauch acht Stufen dick ist.', 2, 8, p => p.st.bauch, 'h:ziege'],
  ['zei', 'Alles auf Anfang', 'Schick 2.500 Glibber in der Zeit zurück.', 1, 2500, p => p.st.zur, 'h:kroete'],
  ['tu1', 'Erster Schultag', 'Bringe einem Turm in der Turmschule etwas bei.', 1, 1, p => lektionen(p), 'i:hut'],
  ['tu2', 'Fleißige Klasse', 'Verteile 50 Lernpunkte in der Turmschule.', 3, 50, p => lektionen(p), 'i:hut'],
  ['tu3', 'Meisterstück', 'Bringe einen Turm durch die Meisterprüfung.', 3, 1, p => meisterZahl(p), 'i:gold'],
  ['tu4', 'Lauter Naturtalente', `Bringe alle ${BUYABLE.length} Türme durch die Meisterprüfung.`, 13, BUYABLE.length, p => meisterZahl(p), 'i:kristall'],
  ['tu5', 'Hohe Schule', 'Mache einen Turm in der Oberstufe zum Großmeister.', 4, 1, p => grossZahl(p), 'i:hut'],
  ['mi1', 'Fleißige Biene', 'Schaffe 10 Tagesmissionen.', 1, 10, p => p.st.mis, 'i:mission'],
  ['mi2', 'Auf dich ist Verlass', 'Schaffe 100 Tagesmissionen.', 3, 100, p => p.st.mis, 'i:mission'],
  ['mi3', 'Rundum gelungene Wochen', 'Schaffe in 8 Wochen mindestens 4 Wochenmissionen.', 5, 8, p => p.st.wochen, 'i:mission'],
  ['pa1', 'Ein ganzer Korb voll', 'Schaffe einen Picknick-Pass bis Stufe 30.', 1, 1, p => stempel(p).length, 'i:korb'],
  ['pa2', 'Stammgast am Picknicktisch', 'Schaffe drei Picknick-Pässe.', 2, 3, p => stempel(p).length, 'i:korb'],
  ['pa3', 'Einmal rund ums Jahr', 'Schaffe zwölf Picknick-Pässe.', 3, 12, p => stempel(p).length, 'i:korb'],
  ['ge1', 'Adleraugen', 'Finde 10 Geheimnisse auf den Karten.', 1, 10, funde, 'i:geheim'],
  ['ge2', 'Spürnase', 'Finde 36 Geheimnisse.', 2, 36, funde, 'i:geheim'],
  ['ge3', 'Nichts bleibt verborgen', 'Finde 72 Geheimnisse.', 4, 72, funde, 'i:geheim'],
  ['ge4', 'Album komplett', `Finde alle ${GEHEIM_ZAHL} Geheimnisse.`, 6, GEHEIM_ZAHL, funde, 'i:geheim'],
  ['ku1', 'Süßer Zahn', 'Hab 8 Kuchen in der Vitrine.', 1, 8, kuchenZahl, 'k:erdbeer'],
  ['ku2', 'Volle Vitrine', `Hab alle ${STAMM.length} Kuchen, die es das ganze Jahr gibt. Die aus der Geschichte zählen extra.`, 4, STAMM.length, stammZahl, 'k:hochzeit'],
  ['sk1', 'Neu eingekleidet', 'Hol dir den ersten Skin.', 1, 1, skinZahl, 's:igel'],
  ['sk2', 'Modenschau', 'Hab 12 Skins im Schrank.', 2, 12, skinZahl, 's:fuchs'],
  ['sk3', 'Der ganze Wald in neuen Kleidern', `Hab alle ${BUYABLE.length} Skins.`, 5, BUYABLE.length, skinZahl, 's:hirsch'],
  ['pla', 'Waldgeflüster', 'Lausche 30 Gesprächen deiner Türme bis zum Ende.', 1, 30, p => p.st.plausch, 'i:plausch'],
  // Geschichte
  ['gs1', 'Es war einmal', 'Schaffe die erste Stufe der Geschichte.', 1, 1, p => stufenZahl(p.ge), 'i:brief'],
  ['gs2', 'Auf dem Rezeptzettel', 'Schaffe das erste Kapitel der Geschichte.', 1, 1, p => kapitelZahl(p.ge), 'i:mehl'],
  ['gs3', 'Halber Weg zum Mondfest', 'Schaffe fünf Kapitel der Geschichte.', 3, 5, p => kapitelZahl(p.ge), 'i:kakao'],
  ['gs4', 'Mondfest', 'Schaffe alle zehn Kapitel der Geschichte.', 8, 10, p => kapitelZahl(p.ge), 'i:einladung'],
  ['gb1', 'Nicht mit uns', 'Gewinne in der Geschichte 5 Bossstufen.', 2, 5, p => bosse(p), 'g:14'],
  ['gb2', 'Bosse können einpacken', 'Gewinne alle 20 Bossstufen der Geschichte.', 5, 20, p => bosse(p), 'g:16'],
  ['gt1', 'Sternenstaub', 'Sammle 50 Sterne in der Geschichte.', 2, 50, p => alleSterne(p.ge), 'i:stern3'],
  ['gt2', 'Sternenhimmel', 'Sammle 150 Sterne in der Geschichte.', 4, 150, p => alleSterne(p.ge), 'i:stern3'],
  ['gt3', 'Kein Stern fehlt', `Sammle alle ${3 * ANZAHL} Sterne der Geschichte.`, 12, 3 * ANZAHL, p => alleSterne(p.ge), 'i:stern3'],
  ['gt4', 'Blitzblank', 'Hol dir in einem Kapitel der Geschichte jeden Stern.', 3, 33, p => Math.max(...KAPL.map(k => kapSterne(p.ge, k))), 'i:ok'],
  ['gz1', 'Zugabe!', 'Schaffe eine Zugabe. Sie öffnet sich mit 20 Sternen im Kapitel.', 2, 1, p => artZahl(p.ge, ZUGABE), 'i:zugabe'],
  ['gz2', 'Nachschlag, bitte', 'Schaffe alle zehn Zugaben.', 6, 10, p => artZahl(p.ge, ZUGABE), 'i:zugabe'],
  ['gm1', 'Gekrönt', 'Gewinne einen Meisterlauf in der Geschichte.', 2, 1, p => kronen(p.ge), 'i:krone'],
  ['gm2', 'Kronensammlung', 'Gewinne 30 Meisterläufe.', 5, 30, p => kronen(p.ge), 'i:krone'],
  ['gm3', 'Meister des Mondfests', `Gewinne alle ${ANZAHL} Meisterläufe.`, 15, ANZAHL, p => kronen(p.ge), 'i:krone'],
  ['bmh', 'Ausgebaut', 'Kaufe 15 Verbesserungen im Baumhaus.', 2, 15, p => sum(p.perks), 'i:house'],
];
/** prüft alle Erfolge und liefert die neu geschafften */
export function checkAch() { const p = store.p, out = []; for (const a of ACH) if (!p.ach[a[0]] && a[5](p) >= a[4]) { p.ach[a[0]] = Date.now(); p.acorns += a[3]; out.push(a); } return out; }
/** Meldung für neu geschaffte Erfolge als [Überschrift, Text]. Kommen mehr als zwei auf einmal, genügt eine für alle */
export function erfolgText(l) { const n = l.reduce((s, a) => s + a[3], 0), e = `+${n} ${n === 1 ? 'Goldeichel' : 'Goldeicheln'}`; return l.length > 2 ? [[`${l.length} neue Erfolge`, `${liste(l.map(a => a[1]))}. ${e}`]] : l.map(a => [a[1], `${a[2]} +${a[3]} ${a[3] === 1 ? 'Goldeichel' : 'Goldeicheln'}`]); }

/** Ereignisse der Simulation in die Statistik übernehmen. me = eigener Platz */
export class Tally {
  /** mis = Zähler für Missionen, siehe missionen.js */
  constructor(sim, me, mis = null) { this.sim = sim; this.me = me; this.mis = mis; this.leak = 0; this.pops = 0; this.by = {}; for (const t of sim.S.tw) if (t.p === me) this.by[t.id] = t.pops; }
  event(e) {
    const st = store.p.st, sim = this.sim; if (this.mis) this.mis.event(e);
    switch (e[0]) {
      case 'pop': st.pops++; this.pops++; { const k = ENEMIES[e[3]].key; st.kinds[k] = (st.kinds[k] || 0) + 1; } break;
      case 'bossDead': { const k = ENEMIES[e[1]].key; st.boss[k] = (st.boss[k] || 0) + 1; break; }
      case 'place': if (e[2] === this.me) { const t = sim.byT.get(e[1]); if (t) st.built[t.t] = (st.built[t.t] || 0) + 1; this.by[e[1]] = 0; } break;
      case 'up': if (e[2] === this.me) { st.ups++; const t = sim.byT.get(e[1]); if (t && (e[3] ? t.b : t.a) === 4) st.max++; } break;
      case 'fuse': { const t = sim.byT.get(e[1]); if (t) { const [F, k, n] = e[9] ? [store.p.fus2, t.t + '+' + mixKey(e[9], e[3]), bitsOf(t)] : [store.p.fus, t.t + '+' + e[3], e[10]]; F[k] |= 1 << n; /* je Mischung ein Bit für jede Fassung, siehe mixBits */ if (e[2] === this.me) { st.fuse++; if (e[9]) st.fuse2++; } if (e[6]) st.fuseP++; const mein = e[2] === this.me; if (mein !== !!e[6]) this.add(e[3], e[8] - (this.by[e[7]] || 0)); delete this.by[e[7]]; if (mein) this.by[e[1]] = (this.by[e[1]] || 0) + e[8]; } break; } // Schaden der Zutat bleibt bei ihrer Art
      case 'abil': if (e[4] === this.me) st.abil++; break;
      case 'rx': st.rx++; break;
      case 'klau': if (e[4] === this.me) st.klau += Math.floor(e[3]); break;
      case 'wach': st.wach++; break;
      case 'zurueck': st.zur++; break;
      case 'happs': if (e[6] && sim.byT.get(e[3])?.p === this.me) st.happs++; break;
      case 'flick': if (sim.byT.get(e[4])?.p === this.me) st.flick += e[3]; break;
      case 'neun': if (sim.byT.get(e[4])?.p === this.me) st.neun += e[3]; break;
      case 'leak': this.leak += e[1]; st.leaks += e[1]; break;
      case 'gift': if (e[1] === this.me) st.gift += e[2]; break;
      case 'sell': if (e[3] === this.me) st.sold++; break;
      case 'stun': st.stuns++; break;
      case 'sauber': if (e[5] === this.me) st.wasch++; break;
      case 'leave': if (e[1] !== this.me) for (const t of sim.S.tw) if (this.by[t.id] === undefined) this.by[t.id] = t.pops; break; // übernommene Türme: nur zählen, was sie ab jetzt schaffen
      case 'roundEnd': st.rounds++; for (const t of sim.S.tw) if (t.t === 'ziege' && t.p === this.me) st.bauch = Math.max(st.bauch, bauchStufe(sim.st.get(t.id).bauch, t.pops)); if (sim.S.speed === TURBO) st.blitz++; st.schub += e[3]; if (grad(sim.S).duo && finster(e[1])) st.finster++; if (!this.leak) st.clean++; this.leak = 0; if (!sim.S.kap) { st.maxRound = Math.max(st.maxRound, e[1]); const k = sim.S.map; store.p.best[k] = Math.max(store.p.best[k] || 0, e[1]); } { const o = damage(sim.S, 0).rows.find(x => x.t.p === this.me); if (o && o.d > st.topT.n) st.topT = { n: Math.floor(o.d), t: o.t.t, es: mixOf(o.t) || 0, v: bitsOf(o.t), r: e[1] }; } this.flush(); break;
    }
  }
  add(k, d) { const o = store.p.st.tpops; if (d > 0) { o[k] = (o[k] || 0) + d; if (this.mis) this.mis.schaden(k, d); } }
  /** Schaden je Turmart nachtragen */
  flush() { if (this.mis) this.mis.ende(); for (const t of this.sim.S.tw) if (t.p === this.me && !TOWERS[t.t].hidden) { this.add(t.t, t.pops - (this.by[t.id] || 0)); this.by[t.id] = t.pops; } }
}
