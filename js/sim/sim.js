// Der Spielkern. Läuft auf beiden Geräten identisch: gleicher Startzustand + gleiche Befehle = gleiches Ergebnis.
// Alles Veränderliche liegt in S (reines JSON), damit Speichern, Wiederverbinden und Abgleich einfach bleiben.
import { ENEMIES, EI, GROW, SP, KN, FR, MA, WU, ALL, CAMO, REGEN, CRUST } from '../data/enemies.js';
import { TOWERS, BUYABLE, ABILITIES, bauchStufe } from '../data/towers.js';
import { applyMix, essLevel, kraftAus, FUSE_COST, FUSE_COST2 } from '../data/fusion.js';
import { roundDef, langDef, langGold, waves, druck, zaeher, WEITER, KOPF_BOSS, PLAETZE } from '../data/rounds.js';
import { grad } from '../data/geschichte.js';
import { MAPS, W, H, PATH_R } from '../data/maps.js';
import { PERKS } from '../data/perks.js';
import { lerne, rabatt, entpacke, packe } from '../data/schule.js';
import { buildPath, pathAt, STEP } from './path.js';
import { rnd, dsin, dcos, TAU, hashStr, bremsSumme, RESTTEMPO, RESTBOSS } from './math.js';

export const TPS = 30;
export const COOP_SHARE = 0.52, KOOP_GOLD = 2; // Anteil je Person am Gold fürs Platzen; zu zweit zählt dann alles verdiente Gold doppelt
const ABSTAND = 6; // so viel Luft bleibt zwischen zwei Standflächen: Türme stehen einzeln erkennbar da, und es passen nicht beliebig viele auf eine Karte
const SEIFE = 8 * TPS; // so lange klebt an einem Turm nichts, den ein Strahl mit Seifenlauge gewaschen hat (t.se)
const GC = 80, GW = 17, GH = 10; // Suchgitter
const tmp = { x: 0, y: 0 };
const round5 = v => Math.max(0, Math.round(v / 5) * 5);

/** nur bekannte Verbesserungen in erlaubter Höhe übernehmen (kommen beim Koop über das Netz) */
const okPerks = pk => { const o = {}; for (const k in PERKS) { const n = Math.min(PERKS[k].max, Math.max(0, Math.floor(+(pk && pk[k])) || 0)); if (n) o[k] = n; } const u = packe(entpacke(pk && pk.u)); if (u) o.u = u; return o; }; // u = Turmschule

/** fremd = über die Spielersuche entstanden: Ist nur eine Person bereit, beginnt die Runde nach einer Weile trotzdem. kap, kr = Stufe der Geschichte und Meisterlauf, siehe geschichte.js */
export function newGame({ map, diff, seed, players, fremd, kap, kr }) {
  players = players.slice(0, PLAETZE).map(p => ({ name: String(p.name || '').slice(0, 14), pk: okPerks(p.pk) }));
  const D = grad({ diff, kap, kr });
  const coop = players.length > 1;
  let lives = D.lives;
  if (D.lives > 1) for (const p of players) lives += Math.round(((p.pk && p.pk.life) || 0) * 10 / players.length);
  const S = {
    v: 1, map, diff, seed, rng: seed | 0, tick: 0, time: 0, coop: coop ? 1 : 0,
    lives, maxLives: lives, round: 1, phase: 'build', speed: 1, tb: 0, tbT: 0, paused: 0, auto: 0, free: 0, wait: 0,
    pl: players.map(p => ({ name: p.name, gold: (coop ? Math.round(D.gold * 0.66) : D.gold) + ((p.pk && p.pk.gold) || 0) * 40, pk: p.pk || {}, ready: 0, gone: 0, pops: 0, r0: 0, fus: 0, built: 0, mt: 0, ar: [], abil: 0, gave: 0 })),
    nid: 1, spn: 0, grp: [], lang: 0, sb: 1, en: [], tw: [], sh: [], tr: [], ask: null, wir: 0, haste: 0, bossK: 0, leaked: 0, rx: 0, kl: 0, fremd: coop && fremd ? 1 : 0, rt: 0, // kl = schon geopferte Katzenleben; rt = so lange (Ticks) wartet schon jemand auf die andere Person
  };
  if (!kap) return S; S.kap = kap; S.kr = kr ? 1 : 0;
  if (D.vor.length) { const s = new Sim(S); for (const [t, x, y, a, b] of D.vor) { const w = s.addTower(t, 0, x, y, 0); w.a = a; w.b = b; } } // Hilfe, die schon dasteht. Sie hat nichts gekostet und bringt beim Verkaufen nichts
  return S;
}

/** Hiebe, während Minka ihre fünf wilden Minuten hat */
const WILD = { dmg: 28, ty: ALL, r: 40, max: 5, voll: 9, spr: 'kralle' };
/** Angriffe, die nasse und gefrorene Glibber besonders treffen */
const BLITZ = { blitz: 1, strom: 1 };
/** So viele Ticks wartet eine Runde unter Fremden höchstens, wenn nur eine Person bereit ist: 25 Sekunden, vor der ersten Runde 60 */
export const warteZeit = S => (S.round > 1 ? 25 : 60) * TPS * S.speed;
/** Blitztempo: fünffach */
export const TURBO = 5;
/** Wirkungen, die mit dem Kräuterbeet länger halten */
const DAUER = ['slowT', 'freeze', 'frzT', 'schl', 'mdT', 'wundT'];
const pathCache = {};
export function mapPaths(key) { return pathCache[key] || (pathCache[key] = MAPS[key].paths.map(buildPath)); }
/** Karten für Gruppen (viele) öffnen mehr Eingänge, je mehr Leute mitspielen, zu viert alle. Vor den übrigen steht eine Schranke. Sonst sind immer alle offen */
export function offen(key, n) { const l = MAPS[key].paths.length; return MAPS[key].viele ? Math.min(l, Math.floor((Math.max(1, n) * l + PLAETZE - 1) / PLAETZE)) : l; }

/** Werte eines Turms aus Grundwerten, Ausbaustufen, Turmschule (lk) und Essenz – ohne Unterstützung von außen. vor(s) liefert, was ein Nachahmer bei seinen Nachbarn sieht. ev, ev2 = welche der beiden Kräfte die Zutaten mitbringen */
export function towerStats(type, a, b, es, el, es2, el2, lk, vor, ev, ev2) {
  const T = TOWERS[type], s = T.base();
  for (let i = 0; i < a; i++) if (T.A[i]) T.A[i].f(s);
  for (let i = 0; i < b; i++) if (T.B[i]) T.B[i].f(s);
  if (lk) lerne(s, type, lk);
  if (vor && s.nach) vor(s);
  applyMix(s, es, el, es2, el2, type, ev, ev2);
  if (s.lenk) for (const a of s.atk) if (a.k === 'ring') { a.hm = Math.max(a.hm || 0, 0.2); a.zu = 1; a.life = Math.max(1800, Math.round(a.life * 3.5)); } // Lenkfedern: Was rundherum losfliegt, findet immer zum Ziel, auch Eingemischtes
  return s;
}

export function airPos(t, st, time, out) {
  const k = time + (t.id * 37 % 211);
  if (st.air === 2) { const a = k * 0.0155; out.x = t.x + 84 * dsin(a * 2); out.y = t.y - 6 + 50 * dsin(a * 3); return out; } // Ente eingemischt: weite Schleifen um den eigenen Platz
  switch (t.tm) {
    case 1: { const a = k * 0.034; out.x = t.x + 180 * dcos(a); out.y = t.y + 150 * dsin(a); break; }
    case 2: { const a = k * 0.021; out.x = W / 2 + 500 * dcos(a); out.y = H / 2 + 200 * dsin(a); break; }
    case 3: { const a = k * 0.021; out.x = W / 2 + 230 * dsin(a * 2); out.y = H / 2 + 290 * dcos(a); break; }
    default: { const a = k * 0.018; out.x = W / 2 + 470 * dsin(a); out.y = H / 2 + 240 * dsin(a * 2); }
  }
  return out;
}
export const AIR_MODES = ['Achterflug', 'Eigener Kreis', 'Große Runde', 'Hochkant'];

/** Ereignisse, die nur zu sehen und zu hören sind. Alle anderen zählen irgendwo mit (Statistik, Missionen, Rundenende, Sieg) */
const SCHAU = new Set(['shoot', 'nova', 'beam', 'boom', 'imm', 'suck', 'gulp', 'egg', 'poof', 'nass', 'hieb', 'prall', 'pick', 'knab', 'kratz', 'mini', 'gaehn', 'mecker', 'uhr', 'ramm']);

export class Sim {
  constructor(S) { this.load(S); }

  load(S) {
    this.S = S;
    if (S.tb === undefined) S.tb = S.tbT = 0; if (S.kl === undefined) S.kl = 0;
    this.map = MAPS[S.map];
    this.D = grad(S);
    this.alle = mapPaths(S.map); const auf = offen(S.map, S.pl.length); this.paths = auf < this.alle.length ? this.alle.slice(0, auf) : this.alle; // alle = auch gesperrte Wege, dort steht nie ein Turm
    this.ev = [];
    for (const x of [...S.tw, ...S.pl]) if (x.r0 === undefined) x.r0 = x.pops; // Spielstände von früher
    for (const t of S.tw) { if (t.es2 === undefined) t.es2 = t.el2 = 0; if (t.fk === undefined) { t.fk = {}; t.wg = 0; } }
    for (const e of S.en) { if (e.wb === undefined) e.wb = e.wz = e.ns = 0; if (e.sl === undefined) { e.sl = e.mu = e.gb = e.gt = 0; e.wk = 2; } }
    for (const t of S.tw) if (t.be === undefined) t.be = 0;
    for (const t of S.tw) if (t.ev === undefined) t.ev = t.ev2 = t.bst = 0; // früher gab es je Zutat nur die erste Kraft
    for (const e of S.en) if (e.wu === undefined) e.wu = e.wp = e.zr = 0;
    for (const e of S.en) if (e.br === undefined) { e.br = e.su > S.time ? [[0, e.sf, e.su, e.dp ? 2 : e.hn > S.time ? 1 : 0]] : null; if (!e.br) e.su = 0; }
    this.st = new Map();
    this.byE = new Map(); this.byT = new Map();
    for (const e of S.en) this.byE.set(e.id, e);
    for (const t of S.tw) this.byT.set(t.id, t);
    this.grid = Array.from({ length: GW * GH }, () => []);
    this.born = [];
    this.lern = S.pl.map(p => entpacke(p.pk.u)); // was die Türme beider Seiten in der Turmschule gelernt haben
    this.inc = 0;
    this.plan();
    this.recalc();
    this.buildGrid();
  }

  /** Was in dieser Runde kommt. Gemeinsam sind die Runden lang und kommen in Schüben, zu dritt und zu viert mit mehr Glibbern. S.lang (0 = allein, sonst Personen - 1) hält das fest, solange die Runde läuft, auch wenn jemand mittendrin geht */
  plan() { const S = this.S; this.lang = S.phase === 'run' ? S.lang | 0 : S.coop ? this.active() - 1 : 0; const n = this.lang + 1; this.zb = KOPF_BOSS[n] || 1; this.def = this.lang ? langDef(S.round, this.D, n) : roundDef(S.round, this.D); this.gk = (this.lang ? langGold(S.round, this.D, n) : 1) * (this.D.gk || 1); this.zug = druck(S.round + (this.D.ab || 0), this.lang || this.D.duo); this.zh = zaeher(S.round, this.D) * (this.D.hp || 1); } // Kuchendämmerung wird nicht leichter, wenn jemand geht

  /** die nächste Runde für die Vorschau; ändert nichts */
  kommt() { const S = this.S, n = S.coop ? this.active() : 1; return n > 1 ? langDef(S.round, this.D, n) : roundDef(S.round, this.D); }

  serialize() { return JSON.stringify(this.S); }

  hash() {
    const S = this.S;
    let s = S.tick + '|' + S.rng + '|' + S.lives + '|' + S.round + S.phase + '|' + S.nid + '|' + S.pl.map(p => p.gold).join() + '|' + S.tw.length + ',' + S.sh.length + ',' + S.tr.length;
    for (const e of S.en) s += ';' + e.id + ',' + e.t + ',' + e.hp + ',' + e.d;
    for (const t of S.tw) s += ';' + t.id + ',' + t.a + t.b + ',' + t.pops + (t.wg > S.time ? 'w' : '');
    return hashStr(s);
  }

  /** Ist in einem Schritt sehr viel los, fällt nur reine Schau weg. Was zählt, kommt immer an: Spät im Spiel platzen auf einen Schlag über 1000 Glibber, und danach kommt vielleicht noch „gewonnen“ */
  emit(...a) { if (this.ev.length < 700 || !SCHAU.has(a[0])) this.ev.push(a); }

  // ---------- Werte ----------
  recalc() {
    const S = this.S;
    this.st.clear();
    this.supT = [];
    for (const t of S.tw) {
      const s = towerStats(t.t, t.a, t.b, t.es, t.el, t.es2, t.el2, this.lern[t.p][t.t], q => this.nachahmen(t, q), t.ev, t.ev2);
      if (s.abg) { const [atk, arten, leit] = this.abschauen(t, Math.min(s.range, 180), s.abg); for (const a of atk) { a.es = 1; s.atk.push(a); } s.abv = arten; if (leit) s.leit = Math.max(s.leit || 0, leit); }
      if (s.bauch && s.bauch.alle) this.verdaut(t, s);
      const pk = S.pl[t.p].pk;
      if (pk.range && s.range < 900) s.range *= 1 + pk.range * 0.03;
      if (pk.beet) for (const a of s.atk) for (const q of [a, a.frag]) if (q && q.fx) for (const z of DAUER) if (q.fx[z]) q.fx[z] = Math.round(q.fx[z] * (1 + pk.beet * 0.04));
      this.st.set(t.id, s);
      if (s.sup) this.supT.push(t);
    }
    // Unterstützung: Boni stapeln sich nicht, der jeweils beste zählt
    for (const t of S.tw) {
      const s = this.st.get(t.id);
      let rate = 0, range = 0, pc = 0, dmg = 0, all = 0;
      for (const u of this.supT) {
        if (u === t) continue;
        const su = this.st.get(u.id).sup, R = su.rng || this.st.get(u.id).range;
        const dx = u.x - t.x, dy = u.y - t.y;
        if (dx * dx + dy * dy > R * R) continue;
        if (su.rate > rate) rate = su.rate;
        if (su.range > range) range = su.range;
        if (su.pc > pc) pc = su.pc;
        if (su.dmg > dmg) dmg = su.dmg;
        if (su.all) all = 1;
        if (su.camo) s.camo = 1;
      }
      s.supported = rate > 0 ? 1 : 0; s.takt = rate;
      for (const a of s.atk) {
        if (rate) a.rate /= 1 + rate;
        if (pc && a.pc) a.pc += pc;
        if (dmg && (a.dmg > 0)) a.dmg += dmg;
        if (all && a.ty) a.ty = ALL;
        if (a.rng) a.rng *= 1 + range;
      }
      if (range && s.range < 900 && !s.sup) s.range *= 1 + range;
      while (t.cd.length < s.atk.length) t.cd.push(8);
    }
    this.leitungen(); this.uhrwerk();
    this.inRange = new Map();
  }

  /** Türme, deren Fähigkeiten bei Oma Tick schneller laden: [Turm, Vorsprung je Tick] */
  uhrwerk() {
    const S = this.S, m = new Map();
    for (const t of S.tw) { const s = this.st.get(t.id); if (!s.lade) continue; const R = s.range < 900 ? s.range : 200; for (const u of S.tw) if (u !== t && this.st.get(u.id).ab) { const dx = u.x - t.x, dy = u.y - t.y; if (dx * dx + dy * dy <= R * R) m.set(u, Math.max(m.get(u) || 0, s.lade)); } }
    this.flott = [...m];
  }

  /** Stromleitungen des Zitteraals zu den nächsten Türmen (s.netz). Eine Ladestation macht sie schneller, wenn sie nicht schon besser angefeuert werden */
  leitungen() {
    const S = this.S;
    for (const t of S.tw) {
      const s = this.st.get(t.id), a = s.leit && s.atk.find(z => z.k === 'zaun'); if (!a) continue;
      const l = this.netz(t, a.rng || s.range, a.br, s.leit); s.netz = l.map(z => z[1]); s.quer = l.some(z => z[0]) ? 1 : 0;
      if (s.lad) for (const u of s.netz) { const q = this.st.get(u.id); if (s.lad > q.takt) { for (const z of q.atk) z.rate *= (1 + q.takt) / (1 + s.lad); q.takt = s.lad; q.supported = 1; } }
    }
  }
  /** Leitungen eines Zitteraals am Ort t: [führt über den Weg, Turm]. Am liebsten quer über den Weg, unter gleichen die nächsten */
  netz(t, rng, br, n) { const l = this.nachbarn(t, rng, 99).map(u => [this.quert(t, u, br), u]); return [...l.filter(z => z[0]), ...l.filter(z => !z[0])].slice(0, Math.round(n)); }
  /** Vorschau: welche Leitungen bekäme ein neuer Zitteraal von Person p am Ort (x, y)? */
  kabel(p, x, y) { const s = towerStats('aal', 0, 0, '', 0, '', 0, this.lern[p].aal); return this.netz({ x, y }, this.reach(p, 'aal'), s.atk[0].br, s.leit); }
  /** führt die Strecke zwischen zwei Türmen über einen Weg? */
  quert(t, u, br) {
    const vx = u.x - t.x, vy = u.y - t.y, L = vx * vx + vy * vy || 1;
    for (const p of this.paths) for (let i = 0; i < p.xs.length; i += 3) { const x = p.xs[i] - t.x, y = p.ys[i] - t.y, k = (x * vx + y * vy) / L; if (k < 0 || k > 1) continue; const dx = x - vx * k, dy = y - vy * k; if (dx * dx + dy * dy < br * br) return true; }
    return false;
  }
  /** die n nächsten Türme im Umkreis */
  nachbarn(t, rng, n) {
    const l = [];
    for (const u of this.S.tw) { if (u === t || TOWERS[u.t].hidden) continue; const dx = u.x - t.x, dy = u.y - t.y, q = dx * dx + dy * dy; if (q <= rng * rng) l.push([q, u]); }
    l.sort((x, y) => x[0] - y[0] || x[1].id - y[1].id); return l.slice(0, n).map(z => z[1]);
  }

  /** Das Chamäleon übernimmt die Angriffe der nächsten Nachbarn, je Art einmal */
  nachahmen(t, s) { const [atk, arten, leit] = this.abschauen(t, s.range, s.nach); if (!arten.length) return; if (leit) s.leit = Math.max(s.leit || 0, leit); s.atk = atk; s.vor = arten; }
  /** Angriffe der N.n nächsten Nachbarn im Umkreis R bis zur Ausbaustufe N.lv, mit Tempo N.v: [Angriffe, Arten, Leitungen]. Was sie gelernt oder eingemischt haben, sieht man ihnen nicht an */
  abschauen(t, R, N) {
    const l = [], arten = [], atk = []; let leit = 0;
    for (const u of this.S.tw) {
      const U = TOWERS[u.t]; if (u === t || U.hidden || u.t === t.t || u.t === 'hirsch') continue;
      const dx = u.x - t.x, dy = u.y - t.y, q = dx * dx + dy * dy; if (q <= R * R) l.push([q, u]);
    }
    l.sort((x, y) => x[0] - y[0] || x[1].id - y[1].id);
    for (const [, u] of l) {
      if (arten.length >= N.n) break; if (arten.includes(u.t)) continue;
      const v = towerStats(u.t, Math.min(u.a, N.lv), Math.min(u.b, N.lv)), z = v.atk.filter(a => a.k !== 'mini' && a.k !== 'bomb'); if (!z.length) continue;
      arten.push(u.t); if (v.leit) leit = Math.max(leit, v.leit);
      for (const a of z) {
        const o = { ...a, rate: (a.rate + (a.eig ? 70 : 0)) / N.v, rng: Math.min(a.rng || v.range, R * 1.35) }; if (a.fx) o.fx = { ...a.fx };
        if (a.eig) o.eig = 0; if (a.k === 'ring') { o.near = R; if (a.dmg && v.air) o.life = Math.min(a.life, 300); } if (N.bk) (o.fx || (o.fx = {})).bk = N.bk; if (N.pc && o.pc) o.pc += N.pc;
        atk.push(o);
      }
    }
    return [atk, arten, leit];
  }
  /** Vier Mägen: Jede Bauchstufe macht alle Angriffe des Turms wuchtiger. Die Stufe steht als t.bst im Spielstand, damit ein geladenes Spiel genauso weiterläuft */
  verdaut(t, s) {
    const n = Math.min(t.bst, s.bauch.n), v = 1 + s.bauch.k * n; if (!n) return; const mal = (o, k) => { if (o && o[k]) o[k] *= v; };
    for (const a of s.atk) { for (const k of ['dmg', 'biss', 'bd', 'mul']) mal(a, k); for (const k of ['frag', 'boom', 'saft']) if (a[k]) { a[k] = { ...a[k] }; mal(a[k], 'dmg'); } }
  }

  /** Rabatt eines Dachs-Werkzeugschuppens an dieser Stelle */
  offAt(x, y) {
    let off = 0;
    for (const u of this.supT) {
      const s = this.st.get(u.id);
      if (!s.sup.off || s.sup.off <= off) continue;
      const dx = u.x - x, dy = u.y - y;
      const R = s.sup.rng || s.range; if (dx * dx + dy * dy <= R * R) off = s.sup.off;
    }
    return off;
  }
  cost(p, base, x, y) {
    const pk = this.S.pl[p].pk;
    return round5(base * this.D.cost * (1 - (pk.cost || 0) * 0.02) * (1 - (x === undefined ? 0 : this.offAt(x, y))));
  }
  /** Kaufpreis einer Turmart an dieser Stelle */
  price(p, k, x, y) { const P = this.S.pl[p]; return this.cost(p, TOWERS[k].cost * (1 - rabatt(k, this.lern[p][k])) * (P.built ? 1 : 1 - (P.pk.erst || 0) * 0.1), x, y); }
  /** Reichweite eines neu aufgestellten Turms */
  reach(p, k) { const r = towerStats(k, 0, 0, '', 0, '', 0, this.lern[p][k]).range; return r < 900 ? r * (1 + (this.S.pl[p].pk.range || 0) * 0.03) : r; }
  /** Preis einer Zutat der Stufe lv für den Turm a; die zweite Zutat kostet mehr */
  fuseCost(p, lv, a) { return round5((a.es ? FUSE_COST2 : FUSE_COST)[lv] * this.D.cost * (1 - (this.S.pl[p].pk.fuse || 0) * 0.1)); }
  sellValue(t) { return Math.floor(t.inv * (0.75 + (this.S.pl[t.p].pk.sell || 0) * 0.04)); }
  /** Ausbauregel: ein Weg bis 4, der andere bis 2. Das gilt auch für gemischte Türme */
  canUp(t, path) {
    const own = path ? t.b : t.a, other = path ? t.a : t.b;
    const list = path ? TOWERS[t.t].B : TOWERS[t.t].A;
    return own < (this.D.hoch || 4) && own < list.length && !(own >= 2 && other > 2);
  }
  upCost(t, path) { const l = path ? TOWERS[t.t].B : TOWERS[t.t].A, i = path ? t.b : t.a; return l[i] ? this.cost(t.p, l[i].c * (1 - rabatt(t.t, this.lern[t.p][t.t])), t.x, t.y) : 0; }

  canPlace(type, x, y) {
    const T = TOWERS[type], r = T.r;
    if (!(x >= r && x <= W - r && y >= r + 4 && y <= H - r)) return false;
    const m = PATH_R + r * 0.72, m2 = m * m;
    for (const p of this.alle) {
      for (let i = 0; i < p.xs.length; i += 2) {
        const dx = p.xs[i] - x, dy = p.ys[i] - y;
        if (dx * dx + dy * dy < m2) return false;
      }
      const l = p.xs.length - 1, dx = p.xs[l] - x, dy = p.ys[l] - y;
      if (dx * dx + dy * dy < (52 + r * 0.6) * (52 + r * 0.6)) return false;
    }
    for (const b of this.map.block) {
      if (T.water && b[0] === 'water') continue;
      const rx = b[3] + r * 0.62, ry = (b[4] || b[3] * 0.8) + r * 0.62;
      const dx = (x - b[1]) / rx, dy = (y - b[2]) / ry;
      if (dx * dx + dy * dy < 1) return false;
    }
    for (const t of this.S.tw) {
      if (t.t === 'mini' || t.t === 'phoenix') continue;
      const q = r + TOWERS[t.t].r + ABSTAND, dx = t.x - x, dy = t.y - y;
      if (dx * dx + dy * dy < q * q) return false;
    }
    return true;
  }

  /** Regeln einer Stufe der Geschichte: Warum darf dieser Turm hier nicht aufgestellt werden? '' = er darf */
  verboten(p, type) { const D = this.D; return D.nur && !D.nur.includes(type) ? 'Dieser Turm macht hier nicht mit.' : D.max && this.S.tw.filter(t => t.p === p && !TOWERS[t.t].hidden).length >= D.max ? `Hier sind höchstens ${D.max} Türme erlaubt.` : ''; }

  // ---------- Befehle ----------
  active() { return this.S.pl.filter(p => !p.gone).length; }

  /** Gemeinsam gibt es alles Gold doppelt, zu dritt und zu viert genauso für jede Person: fürs Platzen, nach der Runde, aus Honig, Waldfest und Beutezug. Verkaufen und Verschenken zählen einfach, sonst ließe sich Gold vermehren */
  mal() { return this.S.coop && this.active() > 1 ? KOOP_GOLD : 1; }
  /** Gold, das ein Turm verdient */
  verdient(t, g) { g *= this.mal(); this.S.pl[t.p].gold += g; return g; }

  cmd(c) {
    const S = this.S, p = c.p | 0, P = S.pl[p];
    if (!P || (P.gone && c.k !== 'back')) return;
    const own = id => { const t = this.byT.get(id); return t && t.p === p && !TOWERS[t.t].hidden ? t : null; };
    const over = S.phase === 'won' || S.phase === 'lost';
    switch (c.k) {
      case 'place': {
        const T = BUYABLE.includes(c.t) && TOWERS[c.t]; if (!T || over) return;
        const x = Math.round(+c.x), y = Math.round(+c.y), nein = this.verboten(p, c.t); if (!Number.isFinite(x + y)) return; if (nein) return this.emit('deny', p, nein); const cost = this.price(p, c.t, x, y);
        if (P.gold < cost) return this.emit('deny', p, 'Nicht genug Gold');
        if (!this.canPlace(c.t, x, y)) return this.emit('deny', p, 'Hier ist kein Platz');
        P.gold -= cost; P.built++;
        const t = this.addTower(c.t, p, x, y, cost);
        { const n = S.tw.filter(q => q.p === p && !TOWERS[q.t].hidden).length; if (n > (P.mt || 0)) P.mt = n; if (P.ar && !P.ar.includes(c.t)) P.ar.push(c.t); } // für die Missionen: meiste Türme zugleich und alle aufgestellten Arten
        this.emit('place', t.id, p, c.n | 0);
        break;
      }
      case 'up': {
        const t = own(c.id); if (!t || over) return;
        const path = c.path ? 1 : 0; if (!this.canUp(t, path)) return;
        const cost = this.upCost(t, path);
        if (P.gold < cost) return this.emit('deny', p, 'Nicht genug Gold');
        P.gold -= cost; t.inv += cost;
        if (path) t.b++; else t.a++;
        this.recalc();
        this.emit('up', t.id, p, path);
        break;
      }
      case 'sell': {
        const t = own(c.id); if (!t || over) return;
        const g = this.sellValue(t); P.gold += g;
        this.emit('sell', t.x, t.y, p, g);
        this.dropTower(t);
        break;
      }
      case 'tgt': { const t = own(c.id); if (t) t.tm = ((c.m | 0) % 4 + 4) % 4; break; }
      case 'fuse': {
        const a = own(c.a), b = own(c.b); if (!a || !b || over) return;
        const lv = essLevel(b.a, b.b, 0), cost = this.fuseCost(p, lv, a);
        if (!this.canFuse(a, b)) return;
        if (P.gold < cost) return this.emit('deny', p, 'Nicht genug Gold');
        P.gold -= cost; a.inv += cost + b.inv;
        this.doFuse(a, b, lv, p);
        break;
      }
      case 'fuseAsk': {
        const a = own(c.a), b = this.byT.get(c.b); if (!a || !b || b.p === p || over || S.ask) return;
        const lv = essLevel(b.a, b.b, 1), cost = this.fuseCost(p, lv, a);
        if (!this.canFuse(a, b) || S.pl[b.p].gone) return;
        if (P.gold < cost) return this.emit('deny', p, 'Nicht genug Gold');
        S.ask = { p, z: b.p, a: a.id, b: b.id, m: a.es ? 1 : 0, till: S.tick + 30 * TPS }; // z = wem die Zutat gehört, nur diese Person darf antworten
        this.emit('ask', p, b.p);
        break;
      }
      case 'fuseAns': {
        const q = S.ask; if (!q || q.p === p || (q.z !== undefined && q.z !== p)) return;
        S.ask = null;
        const a = this.byT.get(q.a), b = this.byT.get(q.b), Q = S.pl[q.p];
        if (!c.ok) return this.emit('askNo', p, q.p);
        if (!a || !b || b.p !== p || a.p !== q.p || !this.canFuse(a, b) || over) return;
        if ((a.es ? 1 : 0) !== (q.m | 0)) return this.emit('askEnd'); // inzwischen anders gemischt: Preis und Ergebnis wären nicht mehr die abgesprochenen
        const lv = essLevel(b.a, b.b, 1), cost = this.fuseCost(q.p, lv, a);
        if (Q.gold < cost) return this.emit('deny', q.p, 'Nicht genug Gold');
        Q.gold -= cost; a.inv += cost;
        P.gold += this.sellValue(b);
        P.fus++;
        this.doFuse(a, b, lv, q.p, 1);
        break;
      }
      case 'abil': {
        if (S.phase !== 'run') return;
        const t = own(c.id); if (!t) return;
        const s = this.st.get(t.id); if (!s.ab || t.ab > S.time || t.sn > S.time) return;
        t.ab = S.time + Math.round(ABILITIES[s.ab].cd * (1 - (P.pk.cool || 0) * 0.06) * (1 - (s.abk || 0)) * (s.ab === 'beute' && this.lang ? 2.6 : 1)); // Gold gibt es je Runde, nicht je Minute: in langen Runden lädt der Beutezug entsprechend langsamer
        P.abil++;
        this.emit('abil', s.ab, t.x, t.y, p, t.id);
        this.ability(s.ab, t);
        break;
      }
      case 'ready': if (S.phase === 'build') P.ready = c.v === 0 ? 0 : 1; break;
      case 'auto': S.auto = c.v ? 1 : 0; break;
      case 'speed': { const v = c.v | 0; if (v < 1 || v > 3) return; const an = S.speed === TURBO; S.speed = v; S.tb = 0; if (an) this.emit('turbo', p, 3); break; }
      case 'turbo': { // Blitztempo gibt es nur gemeinsam und nur, wenn alle es wollen. S.tb = wer gefragt hat (Platz + 1), S.tj = wer schon dafür ist (ein Bit je Platz)
        if (!S.coop || this.active() < 2) return;
        if (!c.v) { if (S.tb) { S.tb = 0; this.emit('turbo', p, 2); } break; }
        if (S.speed === TURBO || S.tb === p + 1) return;
        if (S.tb) { if (S.tj >> p & 1) return; S.tj |= 1 << p | 1 << S.tb - 1; if (S.pl.every((q, i) => q.gone || S.tj >> i & 1)) { S.tb = 0; S.speed = TURBO; this.emit('turbo', p, 1); } else this.emit('turbo', p, 5); } else { S.tb = p + 1; S.tj = 1 << p; S.tbT = S.tick + 25 * TPS * S.speed; this.emit('turbo', p, 0); }
        break;
      }
      case 'pause': S.paused = c.v ? 1 : 0; this.emit('pause', p, S.paused); break;
      case 'free': if (S.phase === 'won') { S.free = 1; S.phase = 'build'; S.pl.forEach(q => { q.ready = 0; }); } break;
      case 'weiter': { // Verloren, aber jemand gibt Goldeicheln dafür, dass es genau hier weitergeht. Bezahlt wird in der App, sobald die Meldung kommt: Drücken beide zugleich, gilt nur der erste
        if (S.phase !== 'lost') return;
        S.phase = 'run'; S.lives = S.maxLives; S.speed = 1; S.tb = 0; S.haste = 0;
        for (const q of S.pl) if (!q.gone) q.gold += WEITER.gold;
        for (const e of S.en) { e.d *= WEITER.weg; pathAt(this.paths[e.p], e.d, tmp); e.x = e.ox = tmp.x; e.y = e.oy = tmp.y; } // sonst wäre gleich wieder Schluss, und das Gold käme zu spät
        this.emit('weiter', p, S.lives);
        break;
      }
      case 'gift': {
        const z = c.z === undefined ? S.pl.findIndex((q, i) => i !== p && !q.gone) : c.z | 0, o = S.pl[z], g = Math.floor(+c.g); if (!o || z === p || o.gone || !(g > 0) || over) return; // z = wer es bekommt
        const amt = Math.min(g, Math.floor(P.gold)); if (amt <= 0) return;
        P.gold -= amt; o.gold += amt; P.gave += amt;
        this.emit('gift', p, amt, z);
        break;
      }
      case 'ping': this.emit('ping', p, Math.max(0, Math.min(W, +c.x || 0)), Math.max(0, Math.min(H, +c.y || 0))); break;
      case 'emo': this.emit('emo', p, c.i | 0); break;
      case 'leave': { // Jemand ist weg: Türme und Gold gehen an die anderen
        const l = S.pl.map((q, i) => i).filter(i => i !== p && !S.pl[i].gone), g = Math.floor(P.gold); if (!l.length) return;
        P.gone = 1; P.ready = 0; P.gold = 0; l.forEach((i, k) => { S.pl[i].gold += Math.floor(g / l.length) + (k < g % l.length ? 1 : 0); }); if (S.ask && l.length > 1) this.emit('askEnd'); S.ask = null; S.tb = 0; if (S.speed > 3 && l.length < 2) S.speed = 3;
        const wert = l.map(() => 0); for (const t of S.tw.filter(t => t.p === p).sort((x, y) => y.inv - x.inv || x.id - y.id)) { let k = 0; for (let j = 1; j < l.length; j++) if (wert[j] < wert[k]) k = j; t.p = l[k]; wert[k] += t.inv + 1; } // die wertvollsten zuerst, immer an die Person, die bisher am wenigsten bekommen hat
        for (const s of [...S.sh, ...S.tr]) if (s.w === p) { const t = this.byT.get(s.o); s.w = t ? t.p : l[0]; }
        this.recalc();
        this.emit('leave', p);
        break;
      }
    }
  }

  addTower(type, p, x, y, inv) {
    const t = { id: this.S.nid++, t: type, p, x, y, a: 0, b: 0, es: 0, el: 0, ev: 0, es2: 0, el2: 0, ev2: 0, cd: [], tm: 0, inv, pops: 0, r0: 0, sn: 0, se: 0, ab: 0, bf: 0, bm: 1, ax: 0, ay: 1, lf: 0, bag: 0, fm: 0, exp: 0, par: 0, by: -1, fin: 0, fk: {}, wg: 0, be: 0, bst: 0 };
    this.S.tw.push(t); this.byT.set(t.id, t);
    this.recalc();
    return t;
  }
  dropTower(t) {
    this.S.tw.splice(this.S.tw.indexOf(t), 1);
    this.byT.delete(t.id);
    this.recalc();
  }
  /** Ein Turm nimmt bis zu zwei Zutaten auf. Jede Art passt nur einmal hinein, auch die eigene. Eine Zutat darf selbst nicht gemischt sein. */
  canFuse(a, b) { return this.D.mix !== 0 && a !== b && a.es !== b.t && !a.es2 && !b.es && !TOWERS[a.t].hidden && !TOWERS[b.t].hidden; }
  doFuse(a, b, lv, p, partner) {
    const from = [b.x, b.y], vor = a.es, v = kraftAus(a.t, b.t, b.a, b.b);
    if (a.t === b.t) { // zwei Gleiche: je Weg zählt die höhere Stufe, aber nur einer geht über 2 hinaus, und zwar der des Turms, der bleibt
      const x = Math.max(a.a, b.a), y = Math.max(a.b, b.b), rot = a.b > a.a || (a.a === a.b && y > x), eng = x > 2 && y > 2; a.a = eng && rot ? 2 : x; a.b = eng && !rot ? 2 : y;
    }
    if (vor) { a.es2 = b.t; a.el2 = lv; a.ev2 = v; } else { a.es = b.t; a.el = lv; a.ev = v; }
    this.S.tr = this.S.tr.filter(q => !q.gd || q.o !== a.id); a.cd = []; a.fk = {}; // neue Angriffe verschieben die alten Plätze
    a.by = partner ? b.p : -1; a.pops += b.pops; a.r0 += b.r0;
    this.S.pl[p].fus++;
    this.dropTower(b);
    this.emit('fuse', a.id, p, b.t, from[0], from[1], partner ? 1 : 0, b.id, b.pops, vor, v);
  }

  // ---------- Ein Zeitschritt ----------
  step(cmds) {
    const S = this.S; if (this.ev.length > 20000) this.ev.length = 0; // hört niemand zu, nicht ewig sammeln
    S.tick++;
    if (cmds) { for (const c of cmds) this.cmd(c); this.pay(); } // Gold aus Fähigkeiten gehört noch zu diesem Schritt
    if (S.tb && S.tick > S.tbT) { const q = S.tb - 1; S.tb = 0; this.emit('turbo', q, 4); }
    if (S.ask && S.tick > S.ask.till) { S.ask = null; this.emit('askEnd'); }
    if (S.paused || S.phase === 'won' || S.phase === 'lost') return;
    S.time++;
    if (S.phase === 'build') {
      S.wait++;
      let ok = true, da = false;
      for (const p of S.pl) if (!p.gone) { if (p.ready) da = true; else ok = false; }
      if (S.fremd) S.rt = da && !ok ? S.rt + 1 : 0;
      if (ok || (S.auto && S.wait > 45) || (S.fremd && S.rt >= warteZeit(S)) || (this.D.eilig && S.round > 1 && S.wait > 45)) this.startRound(); // eilig: Stufe ohne Pause zwischen den Runden
    }
    if (S.phase === 'run') this.spawn();
    this.moveEnemies();
    this.buildGrid();
    this.towers();
    this.shots();
    this.traps();
    this.statuses();
    this.cleanup();
    this.pay();
    if (S.lives <= 0 && S.phase === 'run') { S.lives = 0; S.phase = 'lost'; this.emit('lost'); return; }
    if (S.phase === 'run' && !S.en.length && S.grp.every(g => g.i >= g.n)) this.endRound();
  }

  /** Gold für geplatzte Schichten auszahlen. inc steht nicht im Spielstand und muss deshalb am Ende jedes Schrittes leer sein */
  pay() {
    if (!this.inc) return;
    const S = this.S, m = this.mal(), g = this.inc * this.goldRate() * this.gk * (m > 1 ? COOP_SHARE * m : 1);
    for (const p of S.pl) if (!p.gone) p.gold += g;
    this.inc = 0;
  }

  goldRate() { const r = this.S.round + (this.D.ab || 0); return r <= 50 ? 1 : r <= 60 ? 0.6 : r <= 75 ? 0.35 : r <= 90 ? 0.2 : 0.12; }

  startRound() {
    const S = this.S;
    this.plan();
    S.phase = 'run'; S.wait = 0; S.lang = this.lang; S.sb = 1; // sb = laufender Schub
    for (const p of S.pl) { p.ready = 0; p.r0 = p.pops; } // r0 = Schaden bis zum Rundenbeginn
    S.grp = this.def.map(g => ({ i: 0, n: g.n, nx: S.time + g.at }));
    for (const t of S.tw) { t.fm = 0; t.be = 0; t.r0 = t.pops; }
    this.emit('round', S.round, waves(this.def));
  }

  endRound() {
    const S = this.S, r = S.round, m = this.mal();
    S.pl.forEach((p, i) => {
      if (p.gone) return;
      const b = (Math.round((100 + r + (this.D.ab || 0)) * (m > 1 ? 0.78 : 1)) + (p.pk.bonus || 0) * 12) * m;
      p.gold += b;
      this.emit('bonus', i, b);
    });
    for (const t of S.tw) {
      const s = this.st.get(t.id); t.wg = 0; t.fk = {}; // wer noch unterwegs war, ist wieder daheim. fk = Gedächtnis je Angriff (Art + Platz): Beim Ausbauen mitten in der Runde rutschen die Plätze, die Art gehört deshalb zum Schlüssel
      if (s.farm) { const left = s.farm.n - t.fm; if (left > 0) { this.emit('gold', t.x, t.y, this.verdient(t, left * s.farm.g), t.p); t.fm = s.farm.n; } }
      if (s.bonus) this.emit('gold', t.x, t.y - 20, this.verdient(t, s.bonus), t.p);
    }
    if (this.D.lives > 1 && S.lives < S.maxLives) { let u = null, h = 0; for (const t of S.tw) { const z = this.st.get(t.id).heil; if (z > h) { h = z; u = t; } } if (u) this.flicken(h, u); }
    if (S.kl > 0) S.kl = Math.max(0, S.kl - this.katzen()[1]);
    S.tr = S.tr.filter(q => q.keep);
    S.sh = [];
    S.haste = 0;
    if (r % 10 === 0 && this.D.lives > 1 && S.lives < S.maxLives) { const n = Math.min(S.maxLives - S.lives, Math.round(S.pl.reduce((a, p) => a + (p.gone ? 0 : (p.pk.back || 0) * 3), 0) / this.active())); if (n > 0) { S.lives += n; this.emit('back', n); } }
    this.emit('roundEnd', r, m > 1 ? 1 : 0, S.lang ? waves(this.def) : 0);
    S.round++;
    S.phase = 'build';
    if (r >= this.D.end && !S.free) { S.phase = 'won'; this.emit('won'); }
  }

  /** Katzen auf dem Feld: [Leben im Ganzen, so viele kommen je Runde zurück, Katze]. Alle teilen sich dieselben neun, sonst brächte Verkaufen und Neukaufen frische */
  katzen() { let n = 0, r = 0, u = null; if (this.D.lives > 1) for (const t of this.S.tw) { const l = this.st.get(t.id).leben; if (!l) continue; if (l.n > n) { n = l.n; u = t; } if (l.r > r) r = l.r; } return [n, r, u]; }
  /** Eine Katze geht für n Kuchenstücke dazwischen. Rückgabe: wie viele sie rettet */
  rettung(n, x, y) { const S = this.S, [m, , t] = this.katzen(), g = Math.min(n, m - S.kl); if (!(g > 0)) return 0; S.kl += g; this.emit('neun', x, y, g, t.id, m - S.kl); return g; }

  /** Die Backmaus bringt frische Kuchenstücke, aber nie mehr, als am Anfang da waren */
  flicken(n, t) { const S = this.S; n = Math.min(S.maxLives - S.lives, n); if (this.D.lives < 2 || n <= 0) return; S.lives += n; this.emit('flick', t.x, t.y, n, t.id); }

  spawn() {
    const S = this.S;
    for (let g = 0; g < S.grp.length; g++) {
      const q = S.grp[g], d = this.def[g];
      if (d.w > S.sb && S.time >= q.nx - 30) { S.sb = d.w; this.emit('wave', d.w, waves(this.def)); } // kurz vor den ersten Glibbern ankündigen
      while (q.i < q.n && S.time >= q.nx) {
        const pi = S.spn++ % this.paths.length;
        const e = this.addEnemy(d.t, pi, 0, d.f);
        if (ENEMIES[d.t].boss) this.emit('boss', d.t, e.id);
        q.i++; q.nx += d.gap;
      }
    }
  }

  maxHp(t, f) { const E = ENEMIES[t], n = E.boss ? Math.round(E.hp * (1 + this.D.boss * this.zug) * this.zh * this.zb) : E.hp; return n > 1 && (f & CRUST) ? n * 2 : n; }

  addEnemy(t, p, d, f) {
    const E = ENEMIES[t], S = this.S;
    if (E.key === 'G') f |= CAMO;
    pathAt(this.paths[p], d, tmp);
    const e = { id: S.nid++, t, hp: this.maxHp(t, f), p, d, x: tmp.x, y: tmp.y, ox: tmp.x, oy: tmp.y, f, org: t, gr: 0, rg: 0, br: null, su: 0, sf: 1, hn: 0, fz: 0, st: 0, ch: 0, trt: 0, co: 0, cp: 0, bt: 0, pd: null, fd: null, rx: 0, tt: 0, wb: 0, wz: 0, ns: 0, sl: 0, mu: 0, wk: 2, gb: 0, gt: 0, wu: 0, wp: 0, zr: 0, ca: 150, dead: 0 };
    S.en.push(e); this.byE.set(e.id, e);
    return e;
  }

  total(e) { const E = ENEMIES[e.t]; return E.total - E.hp + e.hp; }

  /** Grundtempo aller Glibber in dieser Runde */
  grund() { return this.D.speed * (this.map.tempo || 1) * (1 + this.D.eile * this.zug) / TPS; }

  moveEnemies() {
    const S = this.S, T = S.time, base = this.grund(), haste = S.haste > T ? 1.3 : 1, list = S.en;
    for (let i = 0, n = list.length; i < n; i++) {
      const e = list[i], E = ENEMIES[e.t];
      e.ox = e.x; e.oy = e.y;
      let v = E.speed * base * haste;
      if (e.fz > T || e.st > T || e.sl > T) v = 0;
      else {
        if (e.su) { if (e.su <= T) this.tempo(e); v *= e.sf; }
        if (e.ch > T) v *= -0.75;
      }
      e.d += v;
      if (e.d < 0) e.d = 0;
      const path = this.paths[e.p];
      if (e.d >= path.len) {
        const dmg = Math.ceil(this.total(e)); // angeschlagene Bosse haben krumme Lebenspunkte, der Kuchen nur ganze Stücke
        const ex = path.xs[path.xs.length - 1], ey = path.ys[path.ys.length - 1], weg = dmg - this.rettung(dmg, ex, ey); e.dead = 1;
        if (weg > 0) { S.lives -= weg; S.leaked += weg; this.emit('leak', weg, ex, ey); }
        continue;
      }
      pathAt(path, e.d, tmp); e.x = tmp.x; e.y = tmp.y;
      if ((e.f & REGEN) && e.t < e.org && !E.boss) {
        if (++e.rg >= 75) {
          e.rg = 0;
          let nx = GROW[e.t]; if (nx === undefined || nx > e.org) nx = e.org;
          e.t = nx; e.hp = this.maxHp(nx, e.f); e.gr++;
        }
      }
      if (E.boss === 2) this.bossTick(e, E);
    }
  }

  bossTick(e, E) {
    const S = this.S;
    if (e.d < 60 || --e.ca > 0) return;
    const near = (R, n) => {
      const c = [];
      for (const t of S.tw) { const dx = t.x - e.x, dy = t.y - e.y, q = dx * dx + dy * dy; if (q < R * R && t.sn <= S.time && t.t !== 'phoenix' && t.t !== 'elefant') c.push([q, t]); } // am Elefanten bleibt nichts kleben, er sitzt im Wasser
      c.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
      return c.slice(0, n).map(z => z[1]);
    };
    const hit = (list, ticks) => { for (const t of list) { if (t.se > S.time) { this.emit('rutsch', t.id, e.x, e.y); continue; } t.sn = S.time + ticks; this.emit('stun', t.id, e.x, e.y, ticks); } };
    if (E.key === 'T') { e.ca = 210; hit(near(270, 1), 80); }
    else if (E.key === 'D') { e.ca = 300; hit(near(330, 3), 90); S.haste = S.time + 75; this.emit('roar', e.x, e.y); }
    else {
      e.ca = 330; hit(near(400, 5), 100); this.emit('roar', e.x, e.y);
      e.hp = Math.min(this.maxHp(e.t, e.f), e.hp + 500);
      for (let i = 0; i < 6; i++) this.addEnemy(EI.o, e.p, e.d + 30 + i * 14, CAMO);
    }
  }

  /** Verklebte Türme im Umkreis, auch die der anderen: Wasserstrahlen waschen sie sauber */
  verklebt(x, y, R) { const T = this.S.time, l = []; for (const u of this.S.tw) if (u.sn > T) { const dx = u.x - x, dy = u.y - y; if (dx * dx + dy * dy <= R * R) l.push(u); } return l; }

  buildGrid() {
    const g = this.grid;
    for (let i = 0; i < g.length; i++) g[i].length = 0;
    this.big = [];
    for (const e of this.S.en) {
      if (e.dead) continue;
      if (ENEMIES[e.t].boss) { this.big.push(e); continue; }
      const cx = Math.min(GW - 1, Math.max(0, Math.floor(e.x / GC))), cy = Math.min(GH - 1, Math.max(0, Math.floor(e.y / GC)));
      g[cy * GW + cx].push(e);
    }
  }

  /** Ruft fn für alle Glibber im Umkreis auf; fn gibt true zurück, um abzubrechen */
  around(x, y, r, fn) {
    for (const e of this.big) {
      if (e.dead) continue;
      const R = r + ENEMIES[e.t].r * 0.85, dx = e.x - x, dy = e.y - y;
      if (dx * dx + dy * dy <= R * R && fn(e)) return;
    }
    const q = r + 22;
    const x0 = Math.max(0, Math.floor((x - q) / GC)), x1 = Math.min(GW - 1, Math.floor((x + q) / GC));
    const y0 = Math.max(0, Math.floor((y - q) / GC)), y1 = Math.min(GH - 1, Math.floor((y + q) / GC));
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const c = this.grid[cy * GW + cx];
      for (let i = 0; i < c.length; i++) {
        const e = c[i]; if (e.dead) continue;
        const R = r + ENEMIES[e.t].r, dx = e.x - x, dy = e.y - y;
        if (dx * dx + dy * dy <= R * R && fn(e)) return;
      }
    }
  }

  /** Ziel in Reichweite. aus = Glibber, die schon vergeben sind */
  find(x, y, rng, camo, mode, a, aus) {
    const S = this.S, T = S.time, R0 = rng;
    let best = null, bs = -1e15;
    const ty = a ? a.ty : 0, honey = a && a.dmg === 0, charm = a && a.fx && a.fx.charm, schl = a && a.fx && a.fx.schl, zur = a && a.fx && a.fx.zur === 1;
    for (let i = 0; i < S.en.length; i++) {
      const e = S.en[i];
      if (e.dead || ((e.f & CAMO) && !camo) || (aus && aus.includes(e.id))) continue;
      const E = ENEMIES[e.t];
      if (e.x < -E.r || e.x > W + E.r || e.y < -E.r || e.y > H + E.r) continue;
      const dx = e.x - x, dy = e.y - y, q = dx * dx + dy * dy, R = R0 + E.r * 0.6;
      if (q > R * R) continue;
      const rem = this.paths[e.p].len - e.d;
      let s = mode === 1 ? rem : mode === 2 ? -q : mode === 3 ? this.total(e) * 1e4 - rem : -rem;
      if (E.imm & ty) s -= 1e10;
      if (honey && e.hn > T + 25) s -= 1e9;
      if (charm && (e.ch > T || E.boss)) s -= 1e9;
      if (schl && e.mu > T) s -= 1e9;
      if (zur && e.zr > T) s -= 1e9;
      if (s > bs) { bs = s; best = e; }
    }
    return best;
  }

  // ---------- Schaden ----------
  credit(o, w, n) {
    const t = this.byT.get(o);
    if (t) { t.pops += n; if (t.par) { const q = this.byT.get(t.par); if (q) q.pops += n; } }
    if (this.S.pl[w]) this.S.pl[w].pops += n;
  }

  /** Reiner Schaden, läuft durch alle Schichten. o = Turm-Id, w = Spieler */
  hurt(e, dmg, ty, o, w) {
    if (e.dead || dmg <= 0) return;
    const E = ENEMIES[e.t];
    if (E.imm & ty) return;
    if (E.boss) { const b = this.S.pl[w] && this.S.pl[w].pk.boss; if (b) dmg *= 1 + b * 0.06; }
    e.rg = 0;
    if (e.hp > dmg) { e.hp -= dmg; this.credit(o, w, dmg); return; }
    const over = dmg - e.hp;
    this.credit(o, w, e.hp);
    // Schicht platzt
    if (e.gr > 0) e.gr--; else this.inc += 1;
    this.emit('pop', e.x, e.y, e.t);
    if (E.boss) { this.S.bossK++; this.emit('bossDead', e.t, e.x, e.y); }
    const kids = E.kids;
    if (!kids.length) { e.dead = 1; return; }
    e.fz = 0;
    const list = [e];
    e.t = kids[0]; if (e.br) { e.br = e.br.filter(b => b[3] === 2); this.tempo(e); } // nur tief eingezogener Honig klebt auch an der nächsten Schicht
    e.hp = this.maxHp(e.t, e.f); e.ca = 120;
    if (!(e.f & REGEN) || E.boss) e.org = e.t;
    for (let i = 1; i < kids.length; i++) {
      const back = E.boss ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 18 : -i * 9;
      const k = this.addEnemy(kids[i], e.p, Math.max(0, Math.min(this.paths[e.p].len - 2, e.d + back)), e.f);
      k.org = (e.f & REGEN) && !E.boss ? e.org : kids[i];
      if (e.br) { k.br = e.br.map(b => b.slice()); k.su = e.su; k.sf = e.sf; k.hn = e.hn; }
      k.st = e.st; k.ch = e.ch; k.trt = e.trt; k.co = e.co; k.cp = e.cp; k.bt = e.bt; k.rx = e.rx; k.tt = e.tt; k.wb = e.wb; k.wz = e.wz; k.ns = e.ns; k.sl = e.sl; k.mu = e.mu; k.wk = e.wk; k.wu = e.wu; k.wp = e.wp; k.zr = e.zr; k.gr = e.gr;
      if (e.pd) k.pd = e.pd.slice(); if (e.fd) k.fd = e.fd.slice();
      this.born.push(k); list.push(k);
    }
    if (over > 0 && !E.boss) for (const k of list) this.hurt(k, over, ty, o, w);
  }

  /** Voller Treffer eines Angriffs: Immunität, Reaktionen, Schaden, Zusatzeffekte. Rückgabe: getroffen? */
  hit(e, dmg, ty, fx, o, w, seen, spr) {
    if (e.dead) return false;
    const S = this.S, T = S.time, E = ENEMIES[e.t];
    if (seen) seen.push(e.id);
    if (E.imm & ty) { this.emit('imm', e.x, e.y); return false; }
    if (fx && fx.gulp && !E.boss && this.total(e) <= fx.gulpL && rnd(S) < fx.gulp) {
      this.swallow(e, o, w);
      this.emit('gulp', e.x, e.y, o); return true;
    }
    if (dmg > 0) {
      if (fx && fx.boss && (E.boss || (fx.krok && e.t === EI.o))) dmg += fx.boss;
      if (fx && fx.bk && E.boss) dmg *= 1 + fx.bk;
      if (fx && fx.kk && (e.f & CRUST)) dmg *= 1 + fx.kk;
      if (fx && fx.fest && (e.st > T || e.fz > T || (E.boss && e.su > T))) dmg += fx.fest;
      if (e.bt > T) dmg += 1;
      if (e.wu > T) dmg *= 1 + e.wp;
      if (e.sl > T) { dmg *= e.wk; e.sl = 0; this.emit('wach', e.x, e.y, e.wk); }
      if (e.fz > T) {
        if (ty === KN || ty === WU) { dmg *= 2; this.react(e, 1, w); }
        else if (BLITZ[spr]) { dmg *= 3; this.react(e, 3, w); }
      } else if (e.ns > T && BLITZ[spr]) { dmg *= 2; this.react(e, 4, w); }
    }
    if (fx && fx.fire && e.rx <= T) {
      if (e.hn > T) {
        e.rx = T + 45; e.br = (e.br || []).filter(b => !b[3]); this.tempo(e); e.st = Math.max(e.st, T + (E.boss ? 8 : 30)); dmg += 3; this.react(e, 0, w, 1);
      } else if (e.pd) {
        const p = e.pd[0]; e.pd = null; e.rx = T + 45; this.react(e, 2, w, 1);
        this.boom(e.x, e.y, 62, 14, 1 + p * 2, MA, null, o, w, 'stich');
        if (e.dead) return true;
      }
    }
    const b0 = this.born.length;
    this.hurt(e, dmg, ty, o, w);
    if (fx && !e.dead) this.applyFx(e, fx, o, w);
    for (let i = b0; i < this.born.length; i++) {
      const k = this.born[i];
      if (seen) seen.push(k.id);
      if (fx && !k.dead) this.applyFx(k, fx, o, w);
    }
    this.born.length = b0;
    return true;
  }

  /** ganz weg mit allen Schichten; für nachgewachsene gibt es kein Gold */
  swallow(e, o, w) { const n = this.total(e); e.dead = 1; this.inc += Math.max(0, n - e.gr); this.credit(o, w, n); }

  react(e, i, w, force) {
    const S = this.S;
    if (!force) { if (e.rx > S.time) return; e.rx = S.time + 30; }
    S.rx |= 1 << i;
    this.emit('rx', i, e.x, e.y, w);
  }

  /** Eine Bremse kommt dazu. Verschiedene addieren sich; trifft derselbe Turm mit derselben Wirkung noch einmal, hält sie nur länger. art: 0 = Kälte, Duft …, 1 = Honig, 2 = Honig, der tief einzieht */
  bremse(e, sf, bis, o, art) {
    const L = e.br || (e.br = []); let b = null; for (const q of L) if (q[0] === o && q[1] === sf) { b = q; break; }
    if (b) { b[2] = Math.max(b[2], bis); b[3] = art; } else L.push([o, sf, bis, art]);
    this.tempo(e);
  }

  /** Aus allen Bremsen, die noch wirken: e.sf = Rest vom Tempo, e.su = wann die nächste nachlässt, e.hn = so lange klebt Honig */
  tempo(e) {
    const T = this.S.time, L = e.br, rest = ENEMIES[e.t].boss ? RESTBOSS : RESTTEMPO; let n = 0, sf = 0, su = 0, hn = 0;
    if (L) for (const b of L) if (b[2] > T) { L[n++] = b; sf = bremsSumme(sf, b[1], rest); if (!su || b[2] < su) su = b[2]; if (b[3] && b[2] > hn) hn = b[2]; }
    if (n) L.length = n; else e.br = null;
    e.sf = n ? sf : 1; e.su = su; e.hn = hn;
  }

  applyFx(e, fx, o, w) {
    const S = this.S, T = S.time, boss = ENEMIES[e.t].boss, imF = ENEMIES[e.t].imm & FR;
    const sf = boss ? fx.bossSlow : fx.slow;
    if (sf) this.bremse(e, sf, T + (fx.slowT || 60), o, fx.honey ? (fx.deep ? 2 : 1) : 0);
    if (boss) { if (fx.bossStun) e.st = Math.max(e.st, T + fx.bossStun); }
    else {
      if (fx.freeze && !imF) e.fz = Math.max(e.fz, T + fx.freeze);
      if (fx.frz && !imF && rnd(S) < fx.frz) e.fz = Math.max(e.fz, T + fx.frzT);
      if (fx.stun) e.st = Math.max(e.st, T + fx.stun);
      if (fx.kb && e.t !== EI.o) e.d = Math.max(0, e.d - fx.kb); else if (fx.kb) e.d = Math.max(0, e.d - fx.kb * 0.4);
      const ch = fx.charm || (fx.chc && rnd(S) < fx.chc ? fx.chT : 0);
      if (ch && e.ch <= T) { e.ch = T + ch; e.trt = fx.traitor || 0; e.co = o; e.cp = w; }
      if (fx.strip) e.f &= ~(CAMO | REGEN);
      if (fx.knack && (e.f & CRUST)) { e.f &= ~CRUST; e.hp = Math.min(e.hp, this.maxHp(e.t, e.f)); }
      const sl = fx.schl || (fx.mde && rnd(S) < fx.mde ? fx.mdT : 0);
      if (sl && e.mu <= T) { e.sl = T + sl; e.mu = T + sl + 50; e.wk = fx.wk || 2; } // danach ist er eine Weile munter, sonst käme er nie voran
    }
    if (fx.wund) { const p = boss ? fx.wundB || fx.wund * 0.5 : fx.wund; if (e.wu <= T || p >= e.wp) { e.wu = Math.max(e.wu, T + fx.wundT); e.wp = p; } } // angespuckt: Es zählt die schlimmste Beleidigung
    if (fx.zur && e.zr <= T && (fx.zur >= 1 || rnd(S) < fx.zur)) { // in der Zeit zurück. Danach ist er eine Weile sicher, sonst käme er nie an
      const vor = e.d, n = boss ? fx.zurB || fx.zurS * 0.2 : fx.zurS; e.d = fx.zurA && !boss ? 0 : Math.max(0, e.d - ENEMIES[e.t].speed * this.grund() * n);
      e.zr = T + (fx.zurA ? 900 : 90 + Math.round(n * 1.4)); this.emit('zurueck', e.x, e.y, e.id, e.p, Math.round(vor), Math.round(e.d));
    }
    if (fx.bite) e.bt = T + 90;
    if (fx.nass) e.ns = T + fx.nass;
    if (fx.dot) {
      const k = fx.fire ? 'fd' : 'pd', q = e[k];
      const neu = q ? fx.dot * q[3] - q[0] * fx.dotE : 1; // Schaden je Zeit im Vergleich: > 0 stärker, 0 gleich, < 0 schwächer
      // Schwächeres verdrängt Stärkeres erst, wenn das fast vorbei ist. Der Takt bleibt, sonst käme bei schnellen Treffern nie der nächste Schaden
      if (neu >= 0 || q[2] < T + 15) e[k] = [fx.dot, q ? Math.min(q[1], T + fx.dotE) : T + fx.dotE, neu ? T + fx.dotT : Math.max(q[2], T + fx.dotT), fx.dotE, o, w];
    }
  }

  boom(x, y, r, max, dmg, ty, fx, o, w, spr) {
    const hitl = [];
    this.around(x, y, r, e => { hitl.push(e); return hitl.length >= max; });
    for (const e of hitl) this.hit(e, dmg, ty, fx, o, w, null, spr);
    this.emit('boom', x, y, r, spr);
  }

  // ---------- Türme ----------
  towers() {
    const S = this.S, T = S.time, any = S.en.length > 0, wir = S.wir > T ? 1.8 : 1;
    if (T % 30 === 0) { let neu = 0; for (const t of S.tw) { const s = this.st.get(t.id), n = s && s.bauch && s.bauch.alle ? bauchStufe(s.bauch, t.pops) : 0; if (n > t.bst) { t.bst = n; neu = 1; } } if (neu) this.recalc(); } // Vier Mägen: eine Stufe dicker
    const list = S.tw.slice(); if (T % 10 === 0) for (const [t, l] of this.flott) if (t.ab > T) t.ab = Math.max(T, t.ab - Math.round(l * 10));
    for (const t of list) {
      if (t.exp && T >= t.exp) { this.emit('gone', t.x, t.y); this.dropTower(t); continue; }
      if (t.sn > T) continue;
      const s = this.st.get(t.id);
      if (!s) continue;
      if (s.farm && S.phase === 'run' && t.fm < s.farm.n && (T + t.id * 13) % 75 === 0) { t.fm++; this.emit('gold', t.x, t.y, this.verdient(t, s.farm.g), t.p); }
      const v = wir * (t.bf > T ? t.bm : 1);
      let x = t.x, y = t.y;
      if (s.air) { airPos(t, s, T, tmp); x = tmp.x; y = tmp.y; }
      if (t.fin > T) this.finale(t, s, x, y);
      for (let i = 0; i < s.atk.length; i++) {
        const a = s.atk[i];
        if (t.cd[i] > 0) { t.cd[i] -= v; if (t.cd[i] > 0) continue; }
        if (!any && a.k !== 'mini') { t.cd[i] = 0; continue; }
        if (this.fire(t, s, a, x, y, i)) t.cd[i] += a.rate; else t.cd[i] = 0;
      }
    }
  }

  mk(t, s, a, x, y, vx, vy, rng) {
    const q = { x, y, ox: x, oy: y, vx, vy, l: a.life || rng * 1.45, r: a.r, dmg: a.dmg, ty: a.ty, pc: a.pc || 1, spr: a.spr, sp: a.splash || 0, sm: a.smax || 0, hm: a.hm || 0, tg: 0, fx: a.fx || null, fr: a.frag || null, o: t.id, w: t.p, c: s.camo ? 1 : 0, h: [], id: this.S.nid++ }; if (a.zu) q.zu = 1;
    this.S.sh.push(q);
    return q;
  }

  aim(t, x, y, e, spd) {
    let dx = e.x - x, dy = e.y - y, l = Math.sqrt(dx * dx + dy * dy) || 1;
    const k = Math.min(14, l / spd);
    dx += (e.x - e.ox) * k; dy += (e.y - e.oy) * k;
    l = Math.sqrt(dx * dx + dy * dy) || 1;
    t.ax = dx / l; t.ay = dy / l; t.lf = this.S.time;
  }

  spotsInRange(t, rng) {
    const key = t.id + ':' + Math.round(rng);
    let l = this.inRange.get(key);
    if (!l) {
      l = [];
      this.paths.forEach((p, pi) => {
        for (let i = 6; i < p.xs.length - 8; i += 2) {
          const dx = p.xs[i] - t.x, dy = p.ys[i] - t.y, q = dx * dx + dy * dy;
          if (q <= rng * rng && p.xs[i] > 0 && p.xs[i] < W && p.ys[i] > 0 && p.ys[i] < H) l.push([pi, i * STEP, q]);
        }
      });
      this.inRange.set(key, l);
    }
    return l;
  }

  fire(t, s, a, x, y, idx) {
    const S = this.S, T = S.time, rng = a.rng || s.range;
    switch (a.k) {
      case 'shot': {
        const e = this.find(x, y, rng, s.camo, a.tm || (s.air === 1 ? 2 : t.tm), a); if (!e) return false; // a.tm: dieser Angriff sucht sich sein Ziel selbst aus
        this.aim(t, x, y, e, a.spd);
        for (let i = 0; i < a.n; i++) {
          const an = (i - (a.n - 1) / 2) * a.spread, c = dcos(an), q = dsin(an);
          this.mk(t, s, a, x + t.ax * 12, y + t.ay * 12, (t.ax * c - t.ay * q) * a.spd, (t.ax * q + t.ay * c) * a.spd, rng);
        }
        this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'ring': {
        if (a.near) { if (!this.find(x, y, a.near, s.camo, 0, a)) return false; }
        else if (!this.find(W / 2, H / 2, 1200, s.camo, 0, a)) return false;
        const off = (T % 97) * 0.13;
        for (let i = 0; i < a.n; i++) { const an = off + TAU * i / a.n; this.mk(t, s, a, x, y, dcos(an) * a.spd, dsin(an) * a.spd, rng > 900 ? 500 : rng); }
        t.lf = T; this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'hit': {
        let e = this.find(x, y, rng, s.camo, t.tm, a); if (!e) return false;
        this.aim(t, x, y, e, 9999);
        const pts = [x, y], seen = [];
        for (let i = 0; ; i++) {
          pts.push(e.x, e.y);
          const ex = e.x, ey = e.y;
          this.hit(e, a.dmg, a.ty, a.fx, t.id, t.p, seen, a.spr);
          if (i >= (a.bounce || 0)) break;
          let nb = null, nq = 1e9;
          this.around(ex, ey, 130, o => {
            if (seen.includes(o.id) || ((o.f & CAMO) && !s.camo)) return false;
            const dx = o.x - ex, dy = o.y - ey, q = dx * dx + dy * dy;
            if (q < nq) { nq = q; nb = o; }
            return false;
          });
          if (!nb) break;
          e = nb;
        }
        this.emit('beam', a.spr, pts, t.id);
        this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'nova': {
        const l = [];
        this.around(x, y, rng, e => { if (!(e.f & CAMO) || s.camo) l.push(e); return l.length >= a.max; });
        if (!l.length) return false;
        for (const e of l) this.hit(e, a.dmg, a.ty, a.fx, t.id, t.p, null, a.spr);
        t.lf = T;
        this.emit('nova', x, y, rng, a.spr, t.id);
        return true;
      }
      case 'bume': { // Bumerang: ein Bogen hin, ein Bogen zurück
        const e = this.find(x, y, rng, s.camo, t.tm, a); if (!e) return false;
        const dx = e.x - x, dy = e.y - y, l = Math.sqrt(dx * dx + dy * dy) || 1; this.aim(t, x, y, e, l * 2 / a.dauer);
        for (let i = 0; i < a.n; i++) {
          const an = (Math.floor(i / 2) - (Math.ceil(a.n / 2) - 1) / 2) * 0.7, c = dcos(an), q = dsin(an), u = this.mk(t, s, a, x, y, 0, 0, rng);
          u.l = 1e9; u.hm = 0; u.bz = 0; u.bu = [x, y, t.ax * c - t.ay * q, t.ax * q + t.ay * c, Math.max(rng * 0.62, Math.min(l + 16, rng * 1.12)), (i % 2 ? -1 : 1) * rng * 0.3, a.dauer];
        }
        this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'dieb': case 'flip': { // rollt oder fliegt selbst los (eig) oder schickt nur eine Kugel oder Elster
        if (a.eig && t.wg > T) return false;
        const e = this.find(x, y, rng, s.camo, t.tm, a); if (!e) return false;
        this.aim(t, x, y, e, a.spd);
        for (let i = 0; i <= (a.kind | 0); i++) {
          const an = i ? (i % 2 ? 1 : -1) * (0.5 + 0.25 * i) : 0, c = dcos(an), g = dsin(an), jung = i > 0, u = this.mk(t, s, a, x, y, (t.ax * c - t.ay * g) * a.spd, (t.ax * g + t.ay * c) * a.spd, rng);
          u.l = 1e9; u.hm = 0; u.sx = x; u.sy = y; u.fl = jung ? Math.ceil(a.fl * 0.7) : a.fl; u.sc = 0; u.up = a.up; u.wt = jung ? 5 : 2; u.hb = 0; u.v = a.spd; u.tg = jung ? 0 : e.id; u.ix = a.eig && !jung ? idx : -1; u.ru = a.rate; if (a.k === 'dieb') { u.dg = a.g; u.cp = a.cap || 0; u.be = 0; if (jung) { u.fl = a.fl; u.dmg = Math.max(1, Math.round(a.dmg * 0.7)); } continue; }
          if (jung) { u.r = a.r * 0.65; u.dmg = Math.max(1, Math.round(a.dmg * 0.6)); u.spr = a.spr === 'eisenkugel' ? 'eisenjunges' : 'rolljunges'; }
        }
        if (a.eig) t.wg = T + 600;
        this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'strahl': { // Wasserstrahl, der sich im Kreis dreht: t.fk = [Winkel, zuletzt]. Jede Umdrehung trifft jeden einmal
        const voll = s.ab === 'vollepulle' && t.fin > T, R = voll ? 1500 : rng, kleb = this.verklebt(x, y, R); if (!kleb.length && !this.find(x, y, R, s.camo, 0, a)) return false; // für einen verklebten Turm dreht er sich auch, wenn kein Glibber nah ist
        const F = t.fk['strahl' + idx] || (t.fk['strahl' + idx] = [0, 0]), n = voll ? Math.max(3, a.n) : a.n, w = TAU * 3 / a.um * (voll ? 1.6 : 1), l = [];
        for (let i = 0; i < n; i++) {
          const b = F[0] + TAU * i / n, ax = dcos(b), ay = dsin(b), bx = dcos(b + w), by = dsin(b + w); let k = 0;
          this.around(x, y, R, e => { const dx = e.x - x, dy = e.y - y; if (ax * dy - ay * dx >= 0 && bx * dy - by * dx < 0 && ax * dx + ay * dy > 0 && (!(e.f & CAMO) || s.camo)) { l.push(e); k++; } return k >= a.max; });
          for (const u of kleb) { const dx = u.x - x, dy = u.y - y; if (u.sn > T && ax * dy - ay * dx >= 0 && bx * dy - by * dx < 0 && ax * dx + ay * dy > 0) { u.sn = T; if (a.spr === 'seife') u.se = T + SEIFE; this.emit('sauber', u.id, u.x, u.y, a.spr, t.p); } }
        }
        F[0] += w; if (F[0] > TAU) F[0] -= TAU; if (T - F[1] > 20 || T % 36 < a.rate) this.emit('shoot', t.id, a.spr, idx); F[1] = T;
        for (const e of l) { this.emit('nass', e.x, e.y, a.spr); this.hit(e, a.dmg, a.ty, a.fx, t.id, t.p, null, a.spr); }
        return true;
      }
      case 'gaehn': { // Kegel vor dem Turm; keg = Kosinus des halben Winkels
        const e = this.find(x, y, rng, s.camo, t.tm, a); if (!e) return false; this.aim(t, x, y, e, 9999); const l = [];
        this.around(x, y, rng, o => { if (((o.f & CAMO) && !s.camo) || o.sl > T) return false; const dx = o.x - x, dy = o.y - y; if (dx * t.ax + dy * t.ay >= a.keg * Math.sqrt(dx * dx + dy * dy)) l.push(o); return l.length >= a.max; });
        for (const o of l) this.hit(o, a.dmg, a.ty, a.fx, t.id, t.p, null, a.spr);
        this.emit('gaehn', x, y, rng, a.keg, t.id); this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'zaun': {
        const N = s.ab === 'starkstrom' && t.fin > T ? this.nachbarn(t, 2000, 40) : s.netz || [];
        if (!N.length || (!s.quer && N === s.netz)) { // allein oder keine Leitung über den Weg: nur der nächste Glibber
          const e = this.find(x, y, Math.min(rng, 130), s.camo, 2, a); if (!e) return false; const p = [x, y, e.x, e.y];
          this.hit(e, a.dmg * 2, a.ty, a.fx, t.id, t.p, null, a.spr); this.emit('zaun', t.id, p, 0); this.emit('shoot', t.id, a.spr, idx); return true;
        }
        for (const q of N) {
          const vx = q.x - x, vy = q.y - y, L = vx * vx + vy * vy || 1, l = [];
          this.around(x + vx / 2, y + vy / 2, Math.sqrt(L) / 2 + a.br, e => {
            if ((e.f & CAMO) && !s.camo) return false; const u = Math.min(1, Math.max(0, ((e.x - x) * vx + (e.y - y) * vy) / L)), dx = e.x - x - vx * u, dy = e.y - y - vy * u, R = a.br + ENEMIES[e.t].r * 0.8;
            if (dx * dx + dy * dy <= R * R) l.push(e); return l.length >= a.max;
          });
          if (!l.length) continue; const p = [x, y, q.x, q.y]; for (let i = 0; i < l.length && i < 6; i++) p.push(l[i].x, l[i].y);
          this.emit('zaun', t.id, p, q.id); if (t.lf < T - 12) { t.lf = T; this.emit('shoot', t.id, a.spr, idx); }
          for (const e of l) this.hit(e, a.dmg, a.ty, a.fx, t.id, t.p, null, a.spr);
        }
        return true;
      }
      case 'garde': return this.garde(t, s, a, idx);
      case 'back': { // t.fk = wann das letzte Blech aus dem Ofen kam. Wer warten kann, bekommt Riesenmuffins
        const e = this.find(x, y, rng, s.camo, t.tm, a); if (!e) return false; this.aim(t, x, y, e, a.spd);
        const vor = t.fk['back' + idx], g = vor === undefined ? 1 : Math.min(1, Math.max(0, T - vor - a.rate - 6) / a.auf); t.fk['back' + idx] = T;
        for (let i = 0; i < a.n; i++) {
          const an = (i - (a.n - 1) / 2) * a.spread, c = dcos(an), q = dsin(an), u = this.mk(t, s, a, x + t.ax * 12, y + t.ay * 12, (t.ax * c - t.ay * q) * a.spd, (t.ax * q + t.ay * c) * a.spd, rng);
          u.g = g; u.dmg = a.dmg * (1 + 2 * g); u.r *= 1 + 0.4 * g; u.sp *= 1 + 0.4 * g; u.sm = Math.round(u.sm * (1 + g));
        }
        this.emit('shoot', t.id, a.spr, idx, g);
        return true;
      }
      case 'ramm': { // rennt selbst los (eig) oder schickt nur einen Vetter
        if ((a.eig && t.wg > T) || !this.find(x, y, rng, s.camo, 0, a)) return false; let bs = 0, bu = 0, bv = 0;
        for (let i = 0; i < 24; i++) {
          const u = dcos(TAU * i / 24), v = dsin(TAU * i / 24); let n = 0;
          for (const e of S.en) { const E = ENEMIES[e.t]; if (e.dead || (E.imm & a.ty) || ((e.f & CAMO) && !s.camo)) continue; const l0 = Math.sqrt((e.x - x) * (e.x - x) + (e.y - y) * (e.y - y)) / a.spd + 10, dx = e.x + (e.x - e.ox) * l0 - x, dy = e.y + (e.y - e.oy) * l0 - y, k = dx * u + dy * v, q = dx * v - dy * u, R = a.r + E.r * 0.5; if (k > 0 && k < a.weg && q < R && q > -R) n += 1 + Math.min(40, this.total(e)) * 0.2; }
          if (n > bs) { bs = n; bu = u; bv = v; }
        }
        if (!bs) return false; t.ax = bu; t.ay = bv; t.lf = T;
        const q = this.mk(t, s, a, x, y, bu, bv, rng); Object.assign(q, { l: 1e9, rn: a.weg, v: a.spd, sx: x, sy: y, wt: 9, bz: 0, hb: 0, be: 0, ix: a.eig ? idx : -1, ru: a.rate, bb: a.beb || 0, rk: a.retour || 0, hv: (a.heim ? 9 : 5.5) * (a.flott || 1) });
        if (a.eig) t.wg = T + 900;
        this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'kratz': { // Hieb mit der Pfote: t.fk zählt mit, der neunte sitzt
        if (s.ab === 'wild' && t.fin > T) return false; const e = this.find(x, y, rng, s.camo, t.tm, a); if (!e) return false; this.aim(t, x, y, e, 9999);
        const n = (t.fk['kratz' + idx] | 0) + 1, voll = n >= 9; t.fk['kratz' + idx] = voll ? 0 : n;
        this.kralle(t, a, e, voll, s.camo); this.emit('shoot', t.id, a.spr, idx, voll ? 1 : 0);
        return true;
      }
      case 'mecker': { // Kegel wie beim Gähnen. Mit Echo kommt jedes Meckern nach zwei Fünfteln der Pause noch einmal: t.fk = Richtung, in die es ging
        const key = 'mecker' + idx, F = a.echo && t.fk[key]; let ux, uy;
        if (F) { ux = F[0]; uy = F[1]; t.fk[key] = 0; t.cd[idx] -= a.rate * 0.4; } else { const e = this.find(x, y, rng, s.camo, t.tm, a); if (!e) return false; this.aim(t, x, y, e, 9999); ux = t.ax; uy = t.ay; if (a.echo) { t.fk[key] = [ux, uy]; t.cd[idx] -= a.rate * 0.6; } }
        const l = [], st = s.bauch && !s.bauch.alle ? bauchStufe(s.bauch, t.pops) : 0, d = a.dmg * (st ? 1 + s.bauch.k * st : 1);
        this.around(x, y, rng, o => { if ((o.f & CAMO) && !s.camo) return false; const dx = o.x - x, dy = o.y - y; if (dx * ux + dy * uy >= a.keg * Math.sqrt(dx * dx + dy * dy)) l.push(o); return l.length >= a.max; });
        this.emit('mecker', x, y, rng, a.keg, t.id, F ? 1 : 0, ux, uy); for (const o of l) this.hit(o, d, a.ty, a.fx, t.id, t.p, null, a.spr);
        if (!F) this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'uhr': {
        const e = this.find(x, y, rng, s.camo, t.tm, a); if (!e) return false; this.aim(t, x, y, e, 9999); const l = [], ex = e.x, ey = e.y;
        this.around(ex, ey, a.r, o => { if (!(o.f & CAMO) || s.camo) l.push(o); return l.length >= a.max; });
        this.emit('uhr', ex, ey, a.r, t.id, a.fx.zurA ? 2 : a.fx.zurS > 120 ? 1 : 0);
        for (const o of l) this.hit(o, a.dmg, a.ty, a.fx, t.id, t.p, null, a.spr);
        this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'lupe': this.around(x, y, rng, e => { this.bremse(e, ENEMIES[e.t].boss ? a.bs : a.sl, T + 14, t.id, 0); return false; }); return true;
      case 'happs': { // t.fk = je Maul: wann es wieder Hunger hat
        const F = t.fk['happs' + idx] || (t.fk['happs' + idx] = []), v = (S.wir > T ? 1.8 : 1) * (t.bf > T ? t.bm : 1);
        for (let i = 0; i < a.n; i++) {
          if ((F[i] | 0) > T) continue; const n = this.happs(t, a, x, y, rng, s.camo, i); if (n < 0) break; F[i] = T + Math.max(4, Math.round(a.rate * (1 + n * a.je) / v));
        }
        return false; // jedes Maul hat seine eigene Uhr
      }
      case 'web': {
        if (S.phase !== 'run') return false;
        const own = []; for (const q of S.tr) if (q.o === t.id && q.web) own.push(q);
        if (own.length >= a.max) return false;
        const l = this.spotsInRange(t, rng); if (!l.length) return false;
        let b = null, bq = 34 * 34; // von ein paar zufälligen Stellen die, die am weitesten von den eigenen Netzen weg ist
        for (let k = 0; k < 7; k++) {
          const q = l[Math.floor(rnd(S) * l.length)]; pathAt(this.paths[q[0]], q[1], tmp); let m = 1e9;
          for (const o of own) { const dx = o.x - tmp.x, dy = o.y - tmp.y; m = Math.min(m, dx * dx + dy * dy); }
          if (m > bq) { bq = m; b = q; }
        }
        if (!b) return false;
        this.addWeb(t, a, b[0], b[1], x, y);
        t.lf = T; t.ax = tmp.x - x; t.ay = tmp.y - y; const m = Math.sqrt(t.ax * t.ax + t.ay * t.ay) || 1; t.ax /= m; t.ay /= m;
        this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'brenn': { // Brennglas: t.fk merkt sich je Angriff und Strahl [Ziel, Hitze]
        const F = t.fk['brenn' + idx] || (t.fk['brenn' + idx] = []), used = []; let any = false;
        for (let i = 0; i < a.n; i++) {
          const f = F[i] || (F[i] = [0, 0]); let e = this.byE.get(f[0]);
          if (e) { const E = ENEMIES[e.t], dx = e.x - x, dy = e.y - y, R = rng + E.r; if (e.dead || dx * dx + dy * dy > R * R || ((e.f & CAMO) && !s.camo) || (E.imm & a.ty) || used.includes(e.id)) e = null; }
          if (!e) { e = this.find(x, y, rng, s.camo, t.tm, a, used); f[0] = e ? e.id : 0; f[1] = e ? f[1] * a.rest : 0; }
          if (!e) continue;
          used.push(e.id); f[1] = Math.min(a.hmax, f[1] + a.ha);
          const d = Math.floor(a.dmg * (1 + f[1])), ex = e.x, ey = e.y; if (!any) this.aim(t, x, y, e, 9999); any = true;
          this.emit('beam', a.spr, [x, y, ex, ey], t.id, idx * 8 + i, f[1] / a.hmax);
          this.hit(e, d, a.ty, a.fx, t.id, t.p, null, a.spr);
          if (a.splash) { const l = []; this.around(ex, ey, a.splash, o => { if (o !== e && (!(o.f & CAMO) || s.camo)) l.push(o); return l.length >= a.smax - 1; }); for (const o of l) this.hit(o, d, a.ty, a.fx, t.id, t.p, null, a.spr); }
        }
        if (any && idx === 0 && T % 24 < a.rate) this.emit('shoot', t.id, a.spr, idx);
        return any;
      }
      case 'log': case 'sheep': case 'wolke': {
        const l = this.spotsInRange(t, rng); if (!l.length) return false;
        // Startpunkt: der dem Ziel zugewandte Wegabschnitt, möglichst weit hinten am Weg
        const e = this.find(x, y, a.k === 'log' ? Math.max(rng, a.life * 0.7) : rng + 110, s.camo, t.tm, a); if (!e) return false;
        let b = null, bs = 1e12;
        for (const q of l) { if (q[0] !== e.p) continue; const g = q[1] - e.d, sc = (g < 20 ? 1e5 - g : g) + q[2] * 0.002; if (sc < bs) { bs = sc; b = q; } }
        if (!b) return false;
        pathAt(this.paths[b[0]], b[1], tmp);
        const dx = tmp.x - x, dy = tmp.y - y, m = Math.sqrt(dx * dx + dy * dy) || 1;
        t.ax = dx / m; t.ay = dy / m; t.lf = T;
        for (let i = 0; i < (a.n || 1); i++) {
          const d = Math.min(this.paths[b[0]].len - 5, b[1] + i * (a.k === 'log' ? 52 : 34));
          if (a.k === 'wolke') this.wolke(t, s, a, b[0], d, x, y); else this.roll(t, s, a, b[0], d, x, y);
        }
        this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'trap': {
        if (S.phase !== 'run') return false;
        let own = 0; for (const q of S.tr) if (q.o === t.id) own++;
        if (own >= a.max) return false;
        const l = this.spotsInRange(t, rng); if (!l.length) return false;
        const q = l[Math.floor(rnd(S) * l.length)];
        this.addTrap(t, a, q[0], q[1], x, y);
        t.lf = T; this.emit('shoot', t.id, a.spr, idx);
        return true;
      }
      case 'mini': {
        if (S.phase !== 'run') return false;
        for (let k = 0; k < 8; k++) {
          const an = rnd(S) * TAU, d = 42 + rnd(S) * 46, mx = Math.round(t.x + dcos(an) * d), my = Math.round(t.y + dsin(an) * d);
          if (mx < 16 || my < 20 || mx > W - 16 || my > H - 16) continue;
          let ok = true;
          for (const p of this.alle) for (let i = 0; i < p.xs.length && ok; i += 3) { const dx = p.xs[i] - mx, dy = p.ys[i] - my; if (dx * dx + dy * dy < 1500) ok = false; }
          if (!ok) continue;
          const m = this.addTower('mini', t.p, mx, my, 0);
          m.a = a.lv; m.exp = T + a.life; m.par = t.id; m.tm = t.tm;
          this.recalc();
          this.emit('mini', mx, my);
          return true;
        }
        return true;
      }
      case 'bomb': {
        let ok = false;
        this.around(x, y, a.splash * 0.7, e => { if (!(e.f & CAMO) || s.camo) ok = true; return ok; });
        if (!ok) return false;
        this.emit('egg', x, y);
        this.boom(x, y, a.splash, a.smax, a.dmg, a.ty, a.fx, t.id, t.p, a.spr);
        return true;
      }
      case 'suck': {
        // erst saugen, dann bei vollen Backen spucken
        if (t.bag >= a.cap || (t.bag > 0 && T - t.lf > 45)) {
          const e = this.find(x, y, rng + 40, s.camo, t.tm, a);
          if (!e) return false;
          this.aim(t, x, y, e, a.spd);
          const q = this.mk(t, s, a, x + t.ax * 14, y + t.ay * 14, t.ax * a.spd, t.ay * a.spd, rng);
          q.dmg = Math.max(1, Math.round(t.bag * a.mul));
          q.l = rng * 1.5; t.bag = 0;
          this.emit('shoot', t.id, 'spuck', idx);
          return true;
        }
        let best = null, bs = -1e12, gross = null, gs = -1e12;
        this.around(x, y, rng, e => {
          if ((e.f & CAMO) && !s.camo) return false;
          const sc = t.tm === 1 ? -e.d : e.d - this.paths[e.p].len;
          if (ENEMIES[e.t].boss || this.total(e) > a.lim) { if (sc > gs) { gs = sc; gross = e; } } else if (sc > bs) { bs = sc; best = e; }
          return false;
        });
        if (!best) { // Was nicht hineinpasst, wird angeknabbert
          if (!gross) return false; const b = Math.max(1, Math.round(a.lim * 0.15)) + (a.biss || 0);
          this.emit('knab', gross.x, gross.y, t.id, gross.t); this.hit(gross, b, a.ty, null, t.id, t.p, null, 'biss'); t.bag += b; t.lf = T; return true;
        }
        const n = this.total(best);
        this.swallow(best, t.id, t.p);
        t.bag += n; t.lf = T;
        const dx = best.x - x, dy = best.y - y, l = Math.sqrt(dx * dx + dy * dy) || 1; t.ax = dx / l; t.ay = dy / l;
        this.emit('suck', best.x, best.y, t.id, best.t);
        return true;
      }
      case 'jongl': {
        const e = this.find(x, y, rng, s.camo, t.tm, { ty: 0, dmg: 1 }); if (!e) return false;
        this.aim(t, x, y, e, a.spd);
        for (let i = 0; i < a.n; i++) {
          const an = a.rund ? (T % 53) * 0.12 + TAU * i / a.n : (i - (a.n - 1) / 2) * 0.22;
          this.juggle(t, s, a, x, y, t.ax * dcos(an) - t.ay * dsin(an), t.ax * dsin(an) + t.ay * dcos(an), rng);
        }
        this.emit('shoot', t.id, 'jongl', idx);
        return true;
      }
    }
    return false;
  }

  /** Ein zufälliges Requisit der Jonglierkrake */
  juggle(t, s, a, x, y, ux, uy, rng) {
    const d = a.dmg, el = Math.floor(rnd(this.S) * a.els);
    const o = { spd: a.spd, dmg: d, pc: 1, r: 10, fx: a.fx || null, hm: 0.06 };
    if (el === 0) Object.assign(o, { ty: SP, pc: a.pc, spr: 'dorn', r: 8 });
    else if (el === 1) Object.assign(o, { ty: KN, spr: 'nuss', splash: 54, smax: 18 });
    else if (el === 2) Object.assign(o, { ty: ALL, spr: 'honig', splash: 44, smax: 10, fx: { ...(a.fx || {}), slow: bremsSumme(a.fx && a.fx.slow, 0.45, RESTTEMPO), slowT: 150, honey: 1, deep: 1 } });
    else if (el === 3) Object.assign(o, { ty: WU, spr: 'schnee', splash: 46, smax: 12, fx: { ...(a.fx || {}), slow: bremsSumme(a.fx && a.fx.slow, 0.6, RESTTEMPO), slowT: 60, freeze: 26 } });
    else if (el === 4) Object.assign(o, { ty: MA, spr: 'feuerball', splash: 46, smax: 14, fx: { ...(a.fx || {}), dot: d, dotE: 20, dotT: 80, fire: 1 } });
    else if (el === 5) { // Blitz trifft sofort
      const e = this.find(x, y, rng, s.camo, t.tm, null); if (!e) return;
      const pts = [x, y], seen = []; let c = e;
      for (let i = 0; i < 6 && c; i++) {
        pts.push(c.x, c.y); const cx = c.x, cy = c.y;
        this.hit(c, d + 1, MA, a.fx, t.id, t.p, seen, 'blitz');
        c = null; this.around(cx, cy, 110, z => { if (!seen.includes(z.id) && (!(z.f & CAMO) || s.camo)) { c = z; return true; } return false; });
      }
      this.emit('beam', 'blitz', pts, t.id); return;
    } else Object.assign(o, { ty: ALL, spr: 'stinki', splash: 62, smax: 20, fx: { ...(a.fx || {}), dot: d, dotE: 15, dotT: 120 } });
    this.mk(t, s, o, x + ux * 14, y + uy * 14, ux * a.spd, uy * a.spd, rng);
  }

  /** Fähigkeiten, die eine Weile laufen; wird jeden Tick gerufen, solange t.fin in der Zukunft liegt */
  finale(t, s, x, y) {
    const S = this.S, T = S.time, r = t.fin - T;
    if (s.ab === 'sprung') {
      if (r % 12 !== 6) return; const e = this.find(W / 2, H / 2, 1300, 1, 3, null); if (!e) return; const ex = e.x, ey = e.y;
      this.emit('drop', 'sprung', ex, ey, t.id); this.boom(ex, ey, 74, 24, 20, WU, { stun: 24 }, t.id, t.p, 'stampf'); if (!e.dead) this.hit(e, 140, ALL, null, t.id, t.p, null, 'stampf'); this.born.length = 0; return;
    }
    if (s.ab === 'brennfleck') { // wandert auf allen Wegen vom Kuchen zurück zum Eingang
      if (T % 3) return; const f = r / 150;
      for (const p of this.paths) { pathAt(p, p.len * f, tmp); const l = []; this.around(tmp.x, tmp.y, 66, e => { l.push(e); return l.length >= 40; }); for (const e of l) this.hit(e, 30, ALL, { dot: 4, dotE: 15, dotT: 90, fire: 1 }, t.id, t.p, null, 'lupe'); }
      this.born.length = 0; return;
    }
    if (s.ab === 'garten') {
      if (T % 6) return; const e = this.find(W / 2, H / 2, 1300, 1, T % 12 ? 0 : 3, null); if (!e) return; const b = ENEMIES[e.t].boss; this.emit('happs', e.x, e.y, t.id, e.t, 9, b ? 0 : 1);
      if (b) this.hit(e, 120, ALL, null, t.id, t.p, null, 'happs'); else this.swallow(e, t.id, t.p); this.born.length = 0; return;
    }
    if (s.ab === 'wild') { // jeder dritte Schritt ein Hieb, abwechselnd auf den vordersten und den stärksten
      if (r % 3) return; const n = r / 3, e = this.find(W / 2, H / 2, 1300, 1, n % 2 ? 0 : 3, null); if (e) { this.kralle(t, WILD, e, n % 9 === 0, 1); this.born.length = 0; } return;
    }
    if (s.ab === 'gipfel') {
      if (r % 24 !== 1) return; this.emit('gipfel', x, y, t.id, (r - 1) / 24); const st = s.bauch ? 1 + s.bauch.k * bauchStufe(s.bauch, t.pops) : 1;
      for (const e of S.en.slice()) this.hit(e, 90 * st, ALL, { kb: 46 }, t.id, t.p, null, 'mecker'); this.born.length = 0; return;
    }
    const a = s.atk[0]; if (a.k !== 'jongl' || T % 3) return;
    const an = (this.S.time % 40) * TAU / 40 * 3;
    for (let i = 0; i < 4; i++) this.juggle(t, s, a, x, y, dcos(an + i * TAU / 4), dsin(an + i * TAU / 4), Math.max(a.rng || s.range, 260));
  }

  /** Katzenpranke auf e und ein paar Glibber daneben. voll = der neunte Hieb */
  kralle(t, a, e, voll, camo) {
    const l = [e], x = e.x, y = e.y, R = voll && a.satz ? a.satz : a.r, n = voll && a.satz ? a.smax : a.max, d = a.dmg * (voll ? a.voll : 1); this.emit('kratz', x, y, t.id, voll ? 1 : 0, R);
    if (n > 1) this.around(x, y, R, o => { if (o !== e && (!(o.f & CAMO) || camo)) l.push(o); return l.length >= n; });
    for (const o of l) this.hit(o, d, a.ty, a.fx || null, t.id, t.p, null, a.spr);
  }

  /** Ein Maul schnappt zu: Der dickste Glibber, der hineinpasst, verschwindet ganz. Sonst gibt es einen Biss. Rückgabe: wie viel zu verdauen ist, -1 = nichts da */
  happs(t, a, x, y, rng, camo, i) {
    let best = null, bs = -1e12, gross = null, gs = -1e12;
    this.around(x, y, rng, e => {
      if (((e.f & CAMO) && !camo) || e.d < 20) return false; const n = this.total(e), sc = Math.min(n, 1e5) * 1e4 + e.d - this.paths[e.p].len;
      if (ENEMIES[e.t].boss || n > a.lim) { if (sc > gs) { gs = sc; gross = e; } } else if (sc > bs) { bs = sc; best = e; } return false;
    });
    const e = gross && ENEMIES[gross.t].boss && (i % 2 === 0 || !best) ? gross : best || gross; if (!e) return -1; const ex = e.x, ey = e.y, ganz = e === best, n = ganz ? this.total(e) : 0;
    this.emit('happs', ex, ey, t.id, e.t, i, ganz ? 1 : 0); t.lf = this.S.time;
    if (ganz) this.swallow(e, t.id, t.p); else this.hit(e, a.biss, a.ty, a.fx || null, t.id, t.p, null, a.spr);
    if (a.saft) this.boom(ex, ey, a.saft.r, a.saft.max, a.saft.dmg, ALL, a.saft.fx, t.id, t.p, 'saft');
    return n;
  }

  roll(t, s, a, p, d, x, y) {
    pathAt(this.paths[p], d, tmp);
    const sheep = a.k === 'sheep';
    this.S.sh.push({ x: tmp.x, y: tmp.y, ox: x, oy: y, sx: x, sy: y, roll: sheep ? 2 : 1, p, d, v: sheep ? 5 : a.spd, l: sheep ? a.hops * 62 : a.life, hp: 0, r: a.r || 18, dmg: a.dmg, ty: a.ty, pc: a.pc || 99, spr: a.spr, sp: a.splash || 0, sm: a.smax || 0, fx: a.fx || null, o: t.id, w: t.p, c: s.camo ? 1 : 0, h: [], fly: 9, id: this.S.nid++ });
  }

  /** Regenwolke: zieht langsam den Glibbern entgegen */
  wolke(t, s, a, p, d, x, y) {
    pathAt(this.paths[p], d, tmp);
    this.S.sh.push({ x: tmp.x, y: tmp.y, ox: x, oy: y, sx: x, sy: y, roll: 3, p, d, v: a.spd, l: a.life, l0: a.life, r: a.r, dmg: a.dmg, ty: a.ty, pc: a.max, tk: a.takt, bl: a.bl, bd: a.bd, spr: a.spr, fx: a.fx || null, o: t.id, w: t.p, c: s.camo ? 1 : 0, h: [], fly: 14, id: this.S.nid++ });
  }

  /** Netz quer über den Weg; vx, vy = Wegrichtung an dieser Stelle */
  addWeb(t, a, p, d, x, y) {
    const S = this.S, P = this.paths[p]; pathAt(P, Math.min(P.len - 2, d + 8), tmp); const ax = tmp.x, ay = tmp.y; pathAt(P, d, tmp); const dx = ax - tmp.x, dy = ay - tmp.y, m = Math.sqrt(dx * dx + dy * dy) || 1;
    S.tr.push({ id: S.nid++, x: tmp.x, y: tmp.y, sx: x, sy: y, vx: dx / m, vy: dy / m, bt: S.time, web: 1, r: a.r, halt: a.halt, zieh: a.zieh || 0.6, ch: a.ch, mx: a.ch, dmg: a.dmg, ty: a.ty, end: S.time + a.life, keep: 0, bo: null, spr: a.spr, fx: a.fx || null, o: t.id, w: t.p });
  }

  /** Meerschweinchen: Wer fehlt und ausgeruht ist, rückt aus. Alle auf dem Weg schlagen zu; das kostet Kraft, je dicker der Glibber, desto mehr */
  garde(t, s, a, idx) {
    const S = this.S, T = S.time; if (S.phase !== 'run') return false;
    const key = 'p' + t.id + ':' + idx, F = t.fk['garde' + idx] || (t.fk['garde' + idx] = []), own = S.tr.filter(q => q.gd && q.o === t.id && q.ix === idx); let l = this.inRange.get(key), hieb = 0;
    if (!l) { l = []; for (const [pi, d, q] of this.spotsInRange(t, a.rng || s.range)) { const z = l.find(o => o[0] === pi); if (!z) l.push([pi, d, q]); else if (q < z[2]) { z[1] = d; z[2] = q; } } l.sort((x, y) => x[2] - y[2] || x[0] - y[0]); this.inRange.set(key, l); }
    if (!l.length) return false;
    for (let i = 0; i < a.n; i++) {
      if (own.some(q => q.nr === i) || (F[i] | 0) > T) continue;
      const z = l[i % l.length], k = Math.floor(i / l.length), P = this.paths[z[0]], d = Math.min(P.len - 40, Math.max(40, z[1] + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 50));
      pathAt(P, d - 10, tmp); const ax = tmp.x, ay = tmp.y; pathAt(P, d, tmp); const dx = ax - tmp.x, dy = ay - tmp.y, m = Math.sqrt(dx * dx + dy * dy) || 1;
      S.tr.push({ id: S.nid++, gd: 1, ix: idx, nr: i, x: tmp.x, y: tmp.y, sx: t.x, sy: t.y, vx: dx / m, vy: dy / m, bt: T, kr: a.kr, mx: a.kr, ls: 0, ch: 1, dmg: a.dmg, end: 1e15, keep: 0, spr: a.spr, o: t.id, w: t.p });
      this.emit('raus', tmp.x, tmp.y, t.id);
    }
    for (const q of own) {
      if (T - q.bt < 20) continue; q.spr = a.spr; const z = []; let ko = 0;
      this.around(q.x, q.y, a.r, e => { const B = ENEMIES[e.t].boss, fest = e.gt >= T && e.gb === q.id; if (((e.f & CAMO) && !s.camo) || !(B || fest || a.rund)) return false; z.push(e); if (B) ko += 6; else if (fest) ko += 1 + Math.min(5, Math.floor(this.total(e) / 12)); return z.length >= (a.rund || a.halt + 1); });
      if (!z.length) continue; const e = z[0], dx = e.x - q.x, dy = e.y - q.y, m = Math.sqrt(dx * dx + dy * dy) || 1; q.vx = dx / m; q.vy = dy / m; q.ls = T; q.kr -= ko; hieb = 1;
      for (const o of z) this.hit(o, a.dmg, a.ty, a.fx, t.id, t.p, null, a.spr);
      this.emit('hieb', q.x, q.y, e.x, e.y, q.id, a.rund ? 1 : 0);
      if (q.kr <= 0) { q.x0 = 1; F[q.nr] = T + a.ruh; this.emit('heim', q.x, q.y, q.id, t.id); }
    }
    if (hieb) t.lf = T;
    return true;
  }
  /** Wache auf dem Weg: hält so viele Glibber fest, wie sie Pfoten hat. Wer schon festhängt, bleibt es */
  wache(q) {
    const T = this.S.time, t = this.byT.get(q.o), s = t && this.st.get(t.id), a = s && s.atk[q.ix]; if (!a || a.k !== 'garde') { q.x0 = 1; return; }
    if (T - q.bt < 20 || t.sn > T) return; let n = 0;
    const halte = e => { e.gb = q.id; e.gt = T + 1; e.st = Math.max(e.st, T + 2); return ++n >= a.halt; };
    this.around(q.x, q.y, a.r, e => e.gb === q.id && e.gt >= T && halte(e));
    if (n < a.halt) this.around(q.x, q.y, a.r * 0.8, e => { if (ENEMIES[e.t].boss) { this.bremse(e, 0.85, T + 15, t.id, 0); return false; } return !((e.f & CAMO) && !s.camo) && e.gt < T && halte(e); });
  }
  /** Mauer aus Schilden kurz vor dem Ziel */
  wall(t, dauer) {
    const S = this.S, T = S.time;
    this.paths.forEach((P, pi) => { const d = P.len - 150; pathAt(P, d - 10, tmp); const ax = tmp.x, ay = tmp.y; pathAt(P, d, tmp); const dx = ax - tmp.x, dy = ay - tmp.y, m = Math.sqrt(dx * dx + dy * dy) || 1; S.tr.push({ id: S.nid++, wl: 1, p: pi, d, x: tmp.x, y: tmp.y, sx: t.x, sy: t.y, vx: dx / m, vy: dy / m, bt: T, ch: 1, end: T + dauer, keep: 0, spr: 'schild', o: t.id, w: t.p }); });
  }

  addTrap(t, a, p, d, x, y) {
    const S = this.S;
    pathAt(this.paths[p], d, tmp);
    S.tr.push({ id: S.nid++, x: tmp.x + (rnd(S) - 0.5) * 18, y: tmp.y + (rnd(S) - 0.5) * 18, sx: x, sy: y, bt: S.time, ch: a.ch, mx: a.ch, dmg: a.dmg, ty: a.ty, end: S.time + a.life, keep: a.keep || 0, bo: a.boom || null, spr: a.spr, fx: a.fx || null, o: t.id, w: t.p });
  }

  // ---------- Geschosse ----------
  shots() {
    const S = this.S, list = S.sh;
    let dead = false;
    for (let i = 0, n = list.length; i < n; i++) {
      const q = list[i];
      if (q.roll) { this.rollStep(q); if (q.x0) dead = true; continue; }
      if (q.fl !== undefined) { this.flipp(q); if (q.x0) dead = true; continue; }
      if (q.rn !== undefined) { this.rennen(q); if (q.x0) dead = true; continue; }
      q.ox = q.x; q.oy = q.y;
      if (q.hm) this.steer(q);
      if (q.bu) this.bogen(q);
      q.x += q.vx; q.y += q.vy;
      const v = Math.sqrt(q.vx * q.vx + q.vy * q.vy);
      q.l -= v;
      // schnelle Geschosse in zwei Teilschritten prüfen
      const sub = v > q.r + 12 ? 2 : 1;
      for (let k = 1; k <= sub && !q.x0; k++) {
        const cx = q.ox + q.vx * k / sub, cy = q.oy + q.vy * k / sub, hits = [];
        this.around(cx, cy, q.r, e => { if (((e.f & CAMO) && !q.c) || q.h.includes(e.id)) return false; hits.push(e); return hits.length >= (q.sp ? 1 : q.pc); });
        for (const e of hits) {
          if (q.sp) {
            q.h.push(e.id);
            this.boom(e.x, e.y, q.sp, q.sm, q.dmg, q.ty, q.fx, q.o, q.w, q.spr);
            if (q.fr) this.frag(q, e.x, e.y);
          } else this.hit(e, q.dmg, q.ty, q.fx, q.o, q.w, q.h, q.spr);
          if (--q.pc <= 0) { q.x0 = 1; q.x = cx; q.y = cy; break; }
        }
      }
      const rand = q.zu ? 240 : 60; if (q.l <= 0 || q.x < -rand || q.x > W + rand || q.y < -rand || q.y > H + rand) q.x0 = 1; // was sein Ziel sucht, darf am Rand wenden
      if (q.x0) dead = true;
    }
    if (dead) S.sh = S.sh.filter(q => !q.x0);
  }

  /** Bumerang: Blattform durch den Startpunkt. Ab der Hälfte trifft er alle noch einmal */
  bogen(q) {
    const [x, y, ux, uy, l, b, D] = q.bu, a = ++q.bz / D * TAU / 2, c = dsin(a) * l, s = dsin(a * 2) * b;
    q.vx = x + ux * c - uy * s - q.x; q.vy = y + uy * c + ux * s - q.y;
    if (q.bz === D >> 1) q.h = [];
    if (q.bz >= D) q.l = 0;
  }

  /** Nashorn: scharrt kurz, rennt geradeaus (vx, vy = Richtung) und trottet dann heim. Jeden trifft es je Strecke einmal */
  rennen(q) {
    q.ox = q.x; q.oy = q.y; if (q.wt > 0) { q.wt--; return; }
    let v = q.v, tr = 1;
    if (q.hb) {
      const dx = q.sx - q.x, dy = q.sy - q.y, l = Math.sqrt(dx * dx + dy * dy); v = q.rk ? q.v * 0.8 : q.hv; tr = q.rk;
      if (l <= v) { q.x = q.sx; q.y = q.sy; q.x0 = 1; const t = this.byT.get(q.o); if (t && q.ix >= 0) { t.wg = 0; t.cd[q.ix] = q.ru; this.emit('daheim', t.id); } return; }
      q.vx = dx / l; q.vy = dy / l;
    } else { q.bz++; v *= Math.min(1, 0.4 + q.bz * 0.1); q.rn -= v; }
    q.x += q.vx * v; q.y += q.vy * v;
    if (tr) {
      const l = []; this.around(q.x, q.y, q.r, e => { if (!((e.f & CAMO) && !q.c) && !q.h.includes(e.id)) l.push(e); return false; });
      for (const e of l) { q.h.push(e.id); this.emit('ramm', e.x, e.y, q.id, q.bb ? 1 : 0); this.hit(e, q.dmg, q.ty, q.fx, q.o, q.w, q.h, q.spr); }
      if (q.bb && (q.be += v) >= 88) { q.be = 0; this.boom(q.x, q.y, q.bb, 22, Math.round(q.dmg * 0.4), WU, null, q.o, q.w, 'beben'); }
    }
    if (!q.hb && (q.rn <= 0 || (q.bz > 8 && (q.x < 24 || q.x > W - 24 || q.y < 24 || q.y > H - 24) && !q.hd))) { if (q.ix < 0) { q.x0 = 1; if (!q.hd) this.emit('poof', q.x, q.y, 'staub'); return; } q.hb = 1; q.h = []; q.wt = 8; q.sp = 0; }
  }

  /** Flipperkugel: von Glibber zu Glibber, danach zurück zum Turm */
  flipp(q) {
    const S = this.S; q.ox = q.x; q.oy = q.y;
    if (q.wt > 0) { q.wt--; q.x += q.vx; q.y += q.vy; return; }
    let e = q.hb ? null : this.byE.get(q.tg);
    if (!q.hb && (!e || e.dead)) {
      e = null; let bq = 1e12, alt = null;
      this.around(q.x, q.y, 185, o => {
        if (((o.f & CAMO) && !q.c) || (ENEMIES[o.t].imm & q.ty)) return false;
        if (q.h.includes(o.id)) { alt = o; return false; }
        const dx = o.x - q.x, dy = o.y - q.y, d = dx * dx + dy * dy; if (d < bq) { bq = d; e = o; }
        return false;
      });
      e = e || alt; if (e) q.tg = e.id; else q.hb = 1;
    }
    const zx = e ? e.x : q.sx, zy = e ? e.y : q.sy, dx = zx - q.x, dy = zy - q.y, l = Math.sqrt(dx * dx + dy * dy) || 1, v = q.hb ? q.v * 1.5 : q.v, nah = e ? ENEMIES[e.t].r * 0.7 + q.r * 0.5 : 0;
    q.vx = dx / l * v; q.vy = dy / l * v;
    if (l > v + nah) { q.x += q.vx; q.y += q.vy; return; }
    if (!e) { q.x = zx; q.y = zy; q.x0 = 1; const t = this.byT.get(q.o); if (t && q.be) this.beute(t, q); if (t && q.ix >= 0) { t.wg = 0; t.cd[q.ix] = q.ru; this.emit('daheim', t.id); } return; }
    const k = Math.max(0, l - nah) / l; q.x += dx * k; q.y += dy * k;
    const d = q.dmg + q.up * q.sc, an = (rnd(S) - 0.5) * 2, c = -dcos(an), s = -dsin(an), ux = dx / l, uy = dy / l;
    if (q.dg !== undefined) { if (q.dg) q.be++; this.emit('pick', q.x, q.y, q.id); } else this.emit('prall', q.x, q.y, q.sc, q.spr); q.h.push(e.id); if (q.h.length > 3) q.h.shift();
    if (q.sp) this.boom(e.x, e.y, q.sp, q.sm, d, q.ty, q.fx, q.o, q.w, q.spr); else this.hit(e, d, q.ty, q.fx, q.o, q.w, null, q.spr);
    q.sc++; q.tg = 0; q.wt = 4; if (--q.fl <= 0) q.hb = 1;
    q.vx = (ux * c - uy * s) * q.v; q.vy = (ux * s + uy * c) * q.v;
  }

  /** Eine Elster ist zurück: Was sie mitbringt, wird Gold. Je Runde passt nur eine bestimmte Menge ins Nest */
  beute(t, q) { let n = q.be; if (q.cp) { n = Math.max(0, Math.min(n, Math.round(q.cp) - t.be)); t.be += n; } this.emit('klau', t.x, t.y, n ? this.verdient(t, n * q.dg) : 0, t.p, t.id); }

  frag(q, x, y) {
    const f = q.fr, off = (this.S.time % 31) * 0.2;
    for (let i = 0; i < f.n; i++) {
      const an = off + TAU * i / f.n;
      this.S.sh.push({ x, y, ox: x, oy: y, vx: dcos(an) * f.spd, vy: dsin(an) * f.spd, l: f.life, r: f.r, dmg: f.dmg, ty: f.ty, pc: f.pc, spr: f.spr, sp: 0, sm: 0, hm: 0, tg: 0, fx: null, fr: null, o: q.o, w: q.w, c: q.c, h: q.h.slice(), id: this.S.nid++ });
    }
  }

  /** der nächste Glibber im Umkreis R, den das Geschoss q noch nicht getroffen hat. zaeh = auch einer, dem es nichts tut */
  naechster(q, R, zaeh) {
    let e = null, bq = 1e12;
    this.around(q.x, q.y, R, o => {
      const E = ENEMIES[o.t]; if (((o.f & CAMO) && !q.c) || q.h.includes(o.id) || ((E.imm & q.ty) && !zaeh)) return false;
      if (q.zu && (o.x < -E.r || o.x > W + E.r || o.y < -E.r || o.y > H + E.r)) return false; // erst, wenn er im Bild ist
      const dx = o.x - q.x, dy = o.y - q.y, d = dx * dx + dy * dy;
      if (d < bq) { bq = d; e = o; }
      return false;
    });
    return e;
  }

  /** Geschosse mit Zielsuche: q.hm = wie stark sie lenken. q.zu = sie suchen auf der ganzen Karte und kommen sicher an (Lenkfedern der Ente) */
  steer(q) {
    let e = this.byE.get(q.tg);
    if (!e || e.dead || q.h.includes(e.id)) {
      e = this.naechster(q, 190);
      if (!e && q.zu && !(q.wa > this.S.time)) { e = this.naechster(q, 1700) || this.naechster(q, 1700, 1); if (!e) q.wa = this.S.time + 6; } // weit schauen kostet Rechenzeit: Ist keiner da, genügt es fünfmal je Sekunde
      q.tg = e ? e.id : 0;
    }
    if (!e) {
      if (q.zu && !q.h.length) { // noch keinen getroffen und niemand da: über der Karte kreisen, bis der nächste kommt. Wer schon alle getroffen hat, fliegt davon
        const x = q.vx, y = q.vy, v = Math.sqrt(x * x + y * y), innen = q.x > 110 && q.x < W - 110 && q.y > 110 && q.y < H - 110, u = innen || x * (H / 2 - q.y) > y * (W / 2 - q.x) ? 0.13 : -0.13, nx = x - y * u, ny = y + x * u, m = v / (Math.sqrt(nx * nx + ny * ny) || 1);
        q.vx = nx * m; q.vy = ny * m; q.l += v;
      }
      return;
    }
    const v = Math.sqrt(q.vx * q.vx + q.vy * q.vy), dx = e.x - q.x, dy = e.y - q.y, l = Math.sqrt(dx * dx + dy * dy) || 1, k = q.zu && l < 90 ? 1.2 : q.hm * 2; // nah dran scharf einlenken, sonst kreisen sie um ihr Ziel
    let nx = q.vx / v + dx / l * k, ny = q.vy / v + dy / l * k;
    if (q.zu && (q.vx * dx + q.vy * dy) < -0.9 * v * l) { const u = q.id % 2 ? 0.4 : -0.4; nx -= q.vy / v * u; ny += q.vx / v * u; } // Ziel genau im Rücken: zu einer Seite wenden
    const m = Math.sqrt(nx * nx + ny * ny) || 1;
    q.vx = nx / m * v; q.vy = ny / m * v;
  }

  rollStep(q) {
    if (q.roll === 3) return this.regnen(q);
    if (q.fly > 0) { q.fly--; if (q.fly === 0 && q.roll === 2) { this.boom(q.x, q.y, q.sp, q.sm, q.dmg, q.ty, q.fx, q.o, q.w, q.spr); } return; }
    q.ox = q.x; q.oy = q.y;
    q.d -= q.v; q.l -= q.v;
    pathAt(this.paths[q.p], q.d, tmp); q.x = tmp.x; q.y = tmp.y;
    if (q.roll === 2) {
      q.hp += q.v;
      if (q.hp >= 62) { q.hp -= 62; this.boom(q.x, q.y, q.sp, q.sm, q.dmg, q.ty, q.fx, q.o, q.w, q.spr); }
    } else {
      const hits = [];
      this.around(q.x, q.y, q.r, e => { if (((e.f & CAMO) && !q.c) || q.h.includes(e.id)) return false; hits.push(e); return hits.length >= q.pc; });
      for (const e of hits) { this.hit(e, q.dmg, q.ty, q.fx, q.o, q.w, q.h, q.spr); if (--q.pc <= 0) break; }
    }
    if (q.l <= 0 || q.d <= 0 || q.pc <= 0) { q.x0 = 1; this.emit('poof', q.x, q.y, q.spr); }
  }

  regnen(q) {
    if (q.fly > 0) { q.fly--; return; }
    q.ox = q.x; q.oy = q.y; q.l--; if (q.d > q.v + 20) q.d -= q.v;
    pathAt(this.paths[q.p], q.d, tmp); q.x = tmp.x; q.y = tmp.y;
    const n = q.l0 - q.l;
    if (n % q.tk === 0) {
      const l = []; this.around(q.x, q.y, q.r, e => { if (!(e.f & CAMO) || q.c) l.push(e); return l.length >= q.pc; });
      for (const e of l) this.hit(e, q.dmg, q.ty, q.fx, q.o, q.w, null, q.spr);
      this.born.length = 0;
    }
    if (q.bl && n % (q.tk * 2) === q.tk) {
      const l = []; this.around(q.x, q.y, q.r * 1.35, e => { if (!(e.f & CAMO) || q.c) l.push(e); return l.length >= q.bl; });
      if (l.length) { const pts = [q.x, q.y]; for (const e of l) pts.push(e.x, e.y); this.emit('beam', 'wblitz', pts, q.o); for (const e of l) this.hit(e, q.bd, MA, null, q.o, q.w, null, 'wblitz'); this.born.length = 0; }
    }
    if (q.l <= 0) { q.x0 = 1; this.emit('poof', q.x, q.y, q.spr); }
  }

  /** Wer ins Netz läuft, hängt fest. Danach hat er kurz Ruhe, sonst käme er aus mehreren Netzen nie mehr heraus */
  fangen(q) {
    const T = this.S.time, hits = [];
    this.around(q.x, q.y, q.r, e => { if (e.wb === q.id || e.wz > T) return false; hits.push(e); return hits.length >= q.ch; });
    for (const e of hits) {
      e.wb = q.id; e.wz = T + q.halt + 24;
      if (ENEMIES[e.t].boss) this.bremse(e, q.zieh, T + q.halt * 2, q.o, 0); else e.st = Math.max(e.st, T + q.halt);
      this.hit(e, q.dmg, q.ty, q.fx, q.o, q.w, null, q.spr);
      if (--q.ch <= 0) break;
    }
    this.born.length = 0;
    if (q.ch <= 0) { q.x0 = 1; this.emit('poof', q.x, q.y, q.spr); }
  }

  traps() {
    const S = this.S, T = S.time;
    if (!S.tr.length) return;
    let dead = false;
    for (const q of S.tr) {
      if (T >= q.end) { q.x0 = 1; dead = true; continue; }
      if (q.gd) { this.wache(q); if (q.x0) dead = true; continue; }
      if (q.wl) { for (const e of S.en) if (!e.dead && e.p === q.p && e.d >= q.d - 6 && e.d < q.d + 34) { if (ENEMIES[e.t].boss) this.bremse(e, 0.4, T + 15, q.o, 0); else e.st = Math.max(e.st, T + 2); } continue; }
      if (T - q.bt < 10) continue;
      if (q.web) { this.fangen(q); if (q.x0) dead = true; continue; }
      const hits = [];
      this.around(q.x, q.y, 15, e => { if (T - e.tt < 5) return false; hits.push(e); return hits.length >= q.ch; });
      for (const e of hits) {
        e.tt = T;
        const b0 = this.born.length;
        this.hit(e, q.dmg, q.ty, q.fx, q.o, q.w, null, q.spr);
        this.born.length = b0;
        if (--q.ch <= 0) break;
      }
      if (q.ch <= 0) {
        q.x0 = 1; dead = true;
        if (q.bo) this.boom(q.x, q.y, q.bo.r, q.bo.max, q.bo.dmg, q.bo.ty, null, q.o, q.w, 'mine');
        else this.emit('poof', q.x, q.y, q.spr);
      }
    }
    if (dead) S.tr = S.tr.filter(q => !q.x0);
  }

  statuses() {
    const S = this.S, T = S.time, list = S.en;
    for (let i = 0, n = list.length; i < n; i++) {
      const e = list[i]; if (e.dead) continue;
      for (const k of ['pd', 'fd']) {
        const q = e[k]; if (!q) continue;
        if (T >= q[1]) { q[1] += q[3]; this.hurt(e, q[0], ALL, q[4], q[5]); if (e.dead) break; }
        if (T >= q[2]) e[k] = null;
      }
      if (!e.dead && e.trt && e.ch > T && (T + e.id) % 6 === 0) {
        let c = 0; const l = [];
        this.around(e.x, e.y, 14, o => { if (o !== e && o.ch <= T) { l.push(o); c++; } return c >= 3; });
        for (const o of l) this.hurt(o, e.trt, WU, e.co, e.cp);
      }
    }
    this.born.length = 0;
  }

  cleanup() {
    const S = this.S;
    let any = false;
    for (const e of S.en) if (e.dead) { any = true; this.byE.delete(e.id); }
    if (any) S.en = S.en.filter(e => !e.dead);
  }

  // ---------- Aktive Fähigkeiten ----------
  ability(key, t) {
    const S = this.S, T = S.time, p = t.p, list = S.en.filter(e => !e.dead && e.d > 0);
    const all = (dmg, ty, fx) => { for (const e of list) this.hit(e, dmg, ty, fx, t.id, p, null, key); };
    switch (key) {
      case 'sturm': for (const q of S.tw) if (q.p === p && q.t === 'igel') { q.bf = T + 180; q.bm = 3; } break;
      case 'honigflut': all(2, ALL, { slow: 0.35, slowT: 300, honey: 1, deep: 1, bossSlow: 0.6 }); break;
      case 'stinkbombe': all(1, ALL, { dot: 5, dotE: 15, dotT: 240 }); break;
      case 'nuss': {
        const e = this.find(W / 2, H / 2, 1300, 1, 3, null);
        if (e) { this.emit('drop', 'nuss', e.x, e.y); this.boom(e.x, e.y, 70, 20, 40, ALL, null, t.id, p, 'gnuss'); if (!e.dead) this.hit(e, 1160, ALL, null, t.id, p, null, 'gnuss'); }
        break;
      }
      case 'beute': this.emit('gold', t.x, t.y, this.verdient(t, 900), p); break;
      case 'winter': for (const e of list) { if (ENEMIES[e.t].boss) this.bremse(e, 0.4, T + 150, t.id, 0); else e.fz = T + 150; } break;
      case 'flut': for (const e of list) { const b = ENEMIES[e.t].boss; e.d = Math.max(0, e.d - (b ? 90 : 420)); this.hurt(e, 4, WU, t.id, p); } break;
      case 'dornen': {
        const a = this.st.get(t.id).atk.find(z => z.k === 'trap');
        for (let i = 0; i < 44; i++) { const pi = i % this.paths.length, len = this.paths[pi].len; this.addTrap(t, { ...a, ch: a.ch + 8, dmg: a.dmg + 2, ty: WU, keep: 0 }, pi, 60 + (len - 160) * (i + rnd(S)) / 44, t.x, t.y); }
        break;
      }
      case 'phoenix': { const m = this.addTower('phoenix', p, t.x, t.y, 0); m.exp = T + 540; m.par = t.id; break; }
      case 'turbo': { const R = this.st.get(t.id).range + 20; for (const q of S.tw) { const dx = q.x - t.x, dy = q.y - t.y; if (dx * dx + dy * dy <= R * R) { q.bf = T + 360; q.bm = 2; } } break; }
      case 'teppich': all(350, ALL, null); break;
      case 'wirbel': S.wir = T + 300; break;
      case 'ruelps': for (const e of list) { const b = ENEMIES[e.t].boss; this.hurt(e, 12, ALL, t.id, p); if (!e.dead) e.d = Math.max(0, e.d - (b ? 40 : 170)); } break;
      case 'finale': t.fin = T + 150; break;
      case 'schafsturm': {
        const s = this.st.get(t.id), a = s.atk.find(z => z.k === 'sheep');
        for (let i = 0; i < 16; i++) { const pi = i % this.paths.length; this.roll(t, s, a, pi, this.paths[pi].len * (0.18 + 0.8 * i / 16), t.x, t.y); }
        break;
      }
      case 'raubzug': {
        const s = this.st.get(t.id), a = s.atk.find(z => z.k === 'dieb'), aus = [];
        for (let i = 0; i < 12; i++) {
          let e = this.find(W / 2, H / 2, 1300, 1, 3, a, aus); if (!e && aus.length) { aus.length = 0; e = this.find(W / 2, H / 2, 1300, 1, 3, a); } if (!e) break; aus.push(e.id);
          const an = TAU * i / 12, u = this.mk(t, s, { ...a, dmg: 120, ty: ALL, splash: 0 }, t.x, t.y, dcos(an) * a.spd, dsin(an) * a.spd, 999);
          Object.assign(u, { l: 1e9, hm: 0, sx: t.x, sy: t.y, fl: 1, sc: 0, up: 0, wt: 7, hb: 0, v: Math.max(17, a.spd), tg: e.id, ix: -1, ru: 0, dg: 30, cp: 0, be: 0, c: 1 });
        }
        break;
      }
      case 'vollepulle': t.fin = T + 210; break;
      case 'starkstrom': t.fin = T + 240; break;
      case 'schlaflied': for (const e of list) { if (ENEMIES[e.t].boss) this.bremse(e, 0.5, T + 180, t.id, 0); else { e.sl = T + 180; e.mu = T + 230; e.wk = Math.max(3, this.st.get(t.id).atk[0].fx.wk || 0); } } break;
      case 'schildwall': this.wall(t, 240); break;
      case 'drama': all(12, ALL, { wund: 1, wundB: 1, wundT: 240 }); break;
      case 'backtag': {
        const aus = []; this.flicken(25, t);
        for (let i = 0; i < 12; i++) { const e = this.find(W / 2, H / 2, 1300, 1, i % 2 ? 0 : 3, null, aus) || (aus.length ? this.find(W / 2, H / 2, 1300, 1, 3, null) : null); if (!e) break; aus.push(e.id); this.emit('drop', 'torte', e.x, e.y, t.id, i); this.boom(e.x, e.y, 78, 30, 150, ALL, { slow: 0.6, slowT: 90, bossSlow: 0.8 }, t.id, p, 'torte'); }
        break;
      }
      case 'stampede': {
        const s = this.st.get(t.id), a = s.atk.find(z => z.k === 'ramm') || {};
        for (let i = 0; i < 8; i++) { const q = this.mk(t, s, { k: 'ramm', dmg: 140, ty: ALL, r: 40, spd: 15, spr: 'nashorn', fx: { ...(a.fx || {}), kb: 70, stun: 20, boss: 160 } }, -60 - (i * 5 % 8) * 26, H * (i + 0.5) / 8, 1, 0, 1); Object.assign(q, { l: 1e9, rn: W + 340, v: 15, sx: t.x, sy: t.y, wt: 0, bz: 0, hb: 0, be: 0, ix: -1, ru: 0, bb: 0, rk: 0, hv: 9, hd: 1, c: 1 }); }
        break;
      }
      case 'nochmal': for (const q of S.tw) { const s = this.st.get(q.id); if (q !== t && q.p === p && s.ab && s.ab !== 'beute' && s.ab !== 'nochmal') q.ab = Math.min(q.ab, T); } for (const e of list) this.applyFx(e, { zur: 1, zurS: 90, zurB: 30 }, t.id, p); break;
      case 'garten': t.fin = T + 180; break;
      case 'sprung': t.fin = T + 96; break;
      case 'brennfleck': t.fin = T + 150; break;
      case 'netzwerk': {
        const a = this.st.get(t.id).atk.find(z => z.k === 'web');
        this.paths.forEach((P, pi) => { const n = Math.round(12 / this.paths.length) + 2; for (let i = 0; i < n; i++) this.addWeb(t, { ...a, ch: a.ch + 20, r: a.r + 4 }, pi, 90 + (P.len - 240) * (i + 0.5) / n, t.x, t.y); });
        break;
      }
      case 'kegeln': this.paths.forEach((P, pi) => this.roll(t, this.st.get(t.id), { k: 'log', spd: 13, life: 1e5, r: 46, dmg: 90, ty: WU, pc: 400, fx: { kb: 70, stun: 20 }, spr: 'riesenkugel' }, pi, P.len - 5, t.x, t.y)); break;
      case 'unwetter': {
        const s = this.st.get(t.id), a = s.atk.find(z => z.k === 'wolke');
        for (let i = 0; i < 10; i++) { const pi = i % this.paths.length; this.wolke(t, s, { ...a, spr: 'gewitter', r: Math.max(a.r, 62), dmg: a.dmg + 6, bl: Math.max(a.bl, 6), bd: Math.max(a.bd, 18), life: 240 }, pi, this.paths[pi].len * (0.1 + 0.86 * (i + 0.5) / 10), t.x, t.y); }
        break;
      }
      case 'wild': t.fin = T + 243; break;
      case 'gipfel': t.fin = T + 50; break;
      case 'farbrausch': t.bf = T + 240; t.bm = 4; break;
      case 'verkehrt': for (const e of list) { if (ENEMIES[e.t].boss) e.st = Math.max(e.st, T + 45); else { e.ch = T + 150; e.trt = 2; e.co = t.id; e.cp = p; } } break;
      case 'mond': for (const e of list) { if (ENEMIES[e.t].boss) this.hurt(e, 4000, ALL, t.id, p); else { this.emit('pop', e.x, e.y, e.t); this.swallow(e, t.id, p); } } break;
    }
    this.born.length = 0;
  }
}
