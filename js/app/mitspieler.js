// Blechbert, der Computer-Mitspieler, und seine beiden Geschwister, wenn man zu dritt oder zu viert mit dem Computer spielt. Er spielt immer gleich stark: feste Vorteile, feste Bauregeln, egal welche Schwierigkeit
// und welchen Rang der Mensch hat. Er merkt sich nichts, was nicht auch im Spielstand steht, und spielt deshalb nach dem Laden einfach weiter.
import { TOWERS } from '../data/towers.js';
import { ENEMIES } from '../data/enemies.js';
import { MAPS } from '../data/maps.js';
import { essLevel } from '../data/fusion.js';
import { packe, SCHULE } from '../data/schule.js';
import { TPS } from '../sim/sim.js';
import { mulberry } from './bot.js';

const { max } = Math, TAKT = 20, GUT = 0, HERZ = 1, HILFE = 2, HAHA = 3, WARTE = 5, ANTWORT = [HERZ, GUT, 0, HAHA, HAHA, GUT]; // Gesten in der Reihenfolge der Knöpfe

export const BLECH = 'Blechbert', BLECHE = [BLECH, 'Blechlinde', 'Rostrud'];
/** alle Plätze, auf denen im Spielstand der Computer sitzt */
export const blechPlaetze = S => S.pl.map((p, i) => i).filter(i => S.pl[i].bot && !S.pl[i].gone);
/** der erste davon, sonst -1 */
export const blechPlatz = S => blechPlaetze(S)[0] ?? -1;
/** macht aus Platz p des Spielstands einen Computer-Mitspieler */
export function einsetzen(S, p) { const da = S.pl.filter((q, i) => i !== p && q.bot).map(q => q.name); S.pl[p].bot = 1; S.pl[p].name = BLECHE.find(n => !da.includes(n)) || BLECH; S.pl[p].ready = 0; return S; }
/** Was er mitbringt: ungefähr das, was man nach einigen Wochen freigespielt hat */
export const VORTEILE = { gold: 3, life: 3, sell: 2, cost: 2, bonus: 3, range: 2, boss: 3, cool: 2, fuse: 2, back: 2, erst: 2, beet: 2, u: packe(Object.fromEntries(Object.keys(SCHULE).map(k => [k, [2, 1, 1, 0, 0, 0, 0]]))) };

/** Mannschaften, eine davon je Spiel. Die Reihenfolge ist die Kaufreihenfolge, dahinter der Weg, der bis zum Ende ausgebaut wird (0 grün, 1 rot) */
export const TEAMS = [
  [['igel', 0], ['stinktier', 1], ['eule', 0], ['lama', 0], ['schaf', 1], ['frosch', 1], ['ameise', 0], ['nashorn', 0], ['waschbaer', 0], ['aal', 0], ['dachs', 0], ['krake', 0]],
  [['biber', 0], ['stinktier', 1], ['eule', 0], ['lama', 0], ['frosch', 1], ['waschbaer', 0], ['ameise', 0], ['schnappi', 1], ['nashorn', 1], ['dachs', 0], ['elefant', 1], ['maus', 0]],
  [['igel', 0], ['stinktier', 1], ['eule', 0], ['waschbaer', 1], ['schaf', 1], ['schnappi', 1], ['frosch', 1], ['ameise', 0], ['nashorn', 0], ['dachs', 0], ['maus', 0], ['hoernchen', 0]],
  [['biber', 0], ['eule', 0], ['stinktier', 1], ['kaenguru', 0], ['frosch', 1], ['schnappi', 1], ['schaf', 1], ['ameise', 0], ['guertel', 0], ['dachs', 0], ['nashorn', 0], ['fuchs', 1]],
  [['igel', 0], ['stinktier', 1], ['eule', 0], ['waschbaer', 0], ['kaenguru', 0], ['schnappi', 1], ['frosch', 1], ['ameise', 0], ['krake', 1], ['dachs', 0], ['nashorn', 0], ['schaf', 1]],
  [['biber', 0], ['stinktier', 1], ['eule', 0], ['kaenguru', 0], ['lama', 0], ['schaf', 1], ['ameise', 0], ['frosch', 1], ['aal', 0], ['dachs', 0], ['garde', 0], ['nashorn', 0]],
  [['igel', 0], ['stinktier', 1], ['eule', 0], ['katze', 0], ['schaf', 1], ['frosch', 1], ['ameise', 0], ['ziege', 0], ['waschbaer', 0], ['dachs', 0], ['schnappi', 1], ['nashorn', 0]],
];
const ZUTAT = ['hoernchen', 'igel', 'baer'];

export class Mitspieler {
  constructor(sim, p, opt = {}) {
    this.sim = sim; this.p = p; const S = sim.S; this.r = mulberry(S.seed * 31 + S.nid * 7 + p); this.o = opt; const T = opt.teams || TEAMS; this.team = T[(Math.abs(S.seed) + max(0, p - 1) * 2) % T.length]; /* sitzen mehrere Computer am Tisch, bringt jeder eine andere Mannschaft mit */ this.zut = opt.zutat || ZUTAT;
    this.post = []; this.hier = null; this.hilf = 0; this.gruss = -1e9; this.voll = { n: -1, l: [] }; this.seit = S.tick; // Antworten, die noch unterwegs sind; gezeigte Stelle; Runde der letzten Hilfe; letzte Geste; Arten, für die gerade nirgends Platz ist
    this.g = { a1: 3, a2: 2.6, a3: 1.7, a4: 1.9, b1: 2.4, b2: 2.4, neu: 2, m1: 1.4, m2: 1.1, ab: 0.05, tz: [1, 3, 7, 13, 19, 27, 36, 46, 56, 66, 78, 88], ...opt.g };
  }
  /** Befehle des Computers zu denen des Menschen dazulegen. Er denkt anderthalbmal je Spielsekunde nach, egal wie schnell das Spiel läuft */
  mit(cmds) {
    const S = this.sim.S; if (S.paused || S.phase === 'won' || S.phase === 'lost') return cmds; const l = [], t = S.tick; if (this.post.length) this.post = this.post.filter(q => q[0] > t || !l.push({ ...q[1], p: this.p }));
    if (t % TAKT === 0) { this.antworte(); l.push(...this.act()); } return l.length ? (cmds ? cmds.concat(l) : l) : cmds;
  }
  /** s Sekunden warten (echte Zeit, nicht Spielzeit), damit man seine Antwort mitbekommt */
  bald(s, c) { this.post.push([this.sim.S.tick + Math.round(s * TPS * this.sim.S.speed), c]); }
  geste(i, s = 0.9) { const t = this.sim.S.tick; if (t - this.gruss < 120) return; this.gruss = t; this.bald(s, { k: 'emo', i }); }
  /** offene Fragen beantworten. Sie stehen im Spielstand, gehen also auch beim Neuladen nicht verloren */
  antworte() {
    const S = this.sim.S, noch = k => !this.post.some(q => q[1].k === k); if (S.ask && S.ask.p !== this.p && (S.ask.z === undefined || S.ask.z === this.p) && noch('fuseAns')) this.bald(1.1, { k: 'fuseAns', ok: 1 }); if (S.tb && S.tb !== this.p + 1 && !(S.tj >> this.p & 1) && noch('turbo')) this.bald(1, { k: 'turbo', v: 1 });
  }
  /** auf das hören, was im Spiel passiert: Geschenke, Gesten, gezeigte Stellen */
  hoer(e) {
    const S = this.sim.S, fremd = e[1] !== this.p && !S.pl[e[1]]?.bot; switch (e[0]) { // auf andere Computer hört er nicht, sonst schaukeln sie sich hoch
      case 'gift': if (fremd && (e[3] === undefined || e[3] === this.p)) this.geste(HERZ); break;
      case 'ping': if (fremd) { this.hier = [e[2], e[3]]; this.geste(GUT, 0.7); } break;
      case 'emo': if (fremd) { if (e[2] === HILFE) this.helfen(e[1]); else if (blechPlatz(S) === this.p || this.r() < 0.35) /* nicht alle auf einmal */ this.geste(ANTWORT[e[2]] ?? GUT); } break;
      case 'roundEnd': if (e[1] % 10 === 0 && !(S.leaked > this.leck)) this.geste(GUT, 1.2); break; // Bossrunde heil überstanden
    }
  }
  /** Wer um Hilfe bittet, bekommt einmal je Runde die Hälfte von dem Gold, das gerade übrig ist */
  helfen(z) { const S = this.sim.S, g = Math.floor(S.pl[this.p].gold / 2); if (this.hilf === S.round || g < 50) { this.gruss = -1e9; return this.geste(WARTE); } this.hilf = S.round; this.bald(0.8, { k: 'gift', g, z }); }
  /** wem er abgibt: dem ärmsten Menschen am Tisch */
  armer() { const l = this.sim.S.pl; let z = -1; l.forEach((q, i) => { if (i !== this.p && !q.gone && !q.bot && (z < 0 || q.gold < l[z].gold)) z = i; }); return z; }
  /** eigene Türme und ihr Platz in der Mannschaft; was übrig bleibt, ist Zutat */
  ordne() {
    const l = this.sim.S.tw.filter(t => t.p === this.p && !TOWERS[t.t].hidden), platz = this.team.map(([k]) => { const i = l.findIndex(t => t.t === k); return i < 0 ? null : l.splice(i, 1)[0]; }); return { platz, rest: l };
  }
  /** Karten für Gruppen: der Weg, der bisher am schlechtesten bewacht ist. Steht noch nirgends etwas, nimmt sich jeder Computer einen anderen. Sonst -1 */
  luecke() {
    const z = this.sim, S = z.S, n = z.paths.length; if (!MAPS[S.map].viele || n < 2) return -1; const v = z.paths.map(() => 0);
    for (const t of S.tw) { const T = TOWERS[t.t]; if (T.hidden || T.kind === 'Unterstützung') continue; const R = Math.min(z.reach(t.p, t.t), 260); z.paths.forEach((p, i) => { let c = 0; for (let j = 0; j < p.xs.length; j += 10) if ((p.xs[j] - t.x) ** 2 + (p.ys[j] - t.y) ** 2 < R * R) c++; v[i] += (t.inv || 1) * Math.min(c, 30); }); }
    const m = Math.min(...v), l = v.map((q, i) => i).filter(i => v[i] === m); return l[this.p % l.length];
  }
  /** guter Platz: viel Weg in Reichweite. Von den besten wird einer gelost, damit nicht jedes Spiel gleich aussieht. Wer überallhin schießt, stellt sich an den Rand */
  ort(k) {
    const z = this.sim, S = z.S, T = TOWERS[k], w = z.reach(this.p, k), weit = w > 900, hilf = T.kind === 'Unterstützung', R = Math.min(w, 260), l = [], arm = weit || hilf ? -1 : this.luecke();
    for (let n = 0; n < 130; n++) {
      const x = Math.round(30 + this.r() * 1220), y = Math.round(30 + this.r() * 660); if (!z.canPlace(k, x, y)) continue; let c = 0;
      if (hilf) { for (const t of S.tw) if ((t.x - x) ** 2 + (t.y - y) ** 2 < R * R) c += (t.p === this.p ? 1 : 0.6) * (t.inv || 1); } else z.paths.forEach((p, j) => { const g = arm < 0 || j === arm ? 1 : 0.3; for (let i = 0; i < p.xs.length; i += 5) { const d = (p.xs[i] - x) ** 2 + (p.ys[i] - y) ** 2; if (weit ? d < 160 * 160 : d < R * R) c += g; } });
      if (k === 'aal') c *= 1 + z.netz({ x, y }, w, T.base().atk[0].br, 2).filter(q => q[0]).length; l.push([weit ? -c : c, x, y]);
    }
    if (this.hier && !weit) { const [X, Y] = this.hier, n = l.filter(q => q[0] > 0 && (q[1] - X) ** 2 + (q[2] - Y) ** 2 < 150 * 150); this.hier = null; if (n.length) l.splice(0, l.length, ...n); } // dorthin, wo der Mensch hingezeigt hat
    if (!l.length) return null; l.sort((a, b) => b[0] - a[0]); const m = l.filter(q => q[0] >= l[0][0] * (l[0][0] < 0 ? 1.15 : 0.92)).slice(0, 4), q = m[Math.floor(this.r() * m.length)]; return [q[1], q[2]];
  }
  /** Was kommt als Nächstes? Alle sinnvollen Schritte mit ihrem Nutzen je Gold, der beste gewinnt; für ihn wird gespart */
  plane() {
    const z = this.sim, S = z.S, g = this.g, { platz, rest } = this.ordne(), l = [], da = platz.filter(Boolean).length, r = S.round, up = (t, w, v) => { if (z.canUp(t, w)) l.push({ k: 'up', id: t.id, path: w, c: z.upCost(t, w), v }); };
    const soll = g.tz.filter(x => r >= x).length, i = platz.indexOf(null); if (i >= 0 && da < soll) l.push({ k: 'new', t: this.team[i][0], c: z.price(this.p, this.team[i][0]), v: g.neu * (1 + 0.2 * (soll - da)) });
    platz.forEach((t, n) => {
      if (!t) return; const w = this.team[n][1], a = w ? t.b : t.a, b = w ? t.a : t.b, f = 1 - g.ab * n; if (a < 4) up(t, w, [g.a1, g.a2, g.a3, g.a4][a] * f); if (b < 2 && a) up(t, 1 - w, [g.b1, g.b2][b] * f);
      if (a < 3 + (g.m3 ? 0 : 1) || t.es2) return; const k = this.zut.find(q => q !== t.es && q !== t.t); if (!k) return; const u = rest.find(q => q.t === k && !q.es), v = (t.es ? g.m2 : g.m1) * f;
      if (!u) l.push({ k: 'new', t: k, c: z.price(this.p, k), v, zu: 1 }); else if (u.a + u.b < 5) { const w = u.id % 2; up(u, (w ? u.b : u.a) < 3 ? w : 1 - w, v); } // mal der grüne, mal der rote Weg: So probiert er beide Kräfte aus
      else l.push({ k: 'fuse', a: t.id, b: u.id, c: z.fuseCost(this.p, essLevel(u.a, u.b, 0), t), v });
    });
    for (const t of rest) if (!this.zut.includes(t.t) && (t.a || t.b)) { const w = t.b > t.a ? 1 : 0; up(t, w, 1.3); if ((w ? t.a : t.b) < 2) up(t, 1 - w, 1.2); } // Türme, die er mit einem fremden Spielstand übernommen hat
    l.sort((a, b) => b.v - a.v || a.c - b.c); return l;
  }
  act() {
    const z = this.sim, S = z.S, P = S.pl[this.p], out = [], p = this.p; if (!P || P.gone || S.phase === 'won' || S.phase === 'lost') return out;
    if (this.voll.n !== S.tw.length) this.voll = { n: S.tw.length, l: [] }; const l = this.plane().filter(q => !this.voll.l.includes(q.t)); let n = l[0]; if (n && P.gold < n.c && S.leaked > (this.leck ?? S.leaked)) n = l.find(q => q.c <= P.gold) || n; let kauf = 0;
    if (n && P.gold >= n.c) { kauf = 1; if (n.k === 'new') { const s = this.ort(n.t); if (s) out.push({ k: 'place', p, t: n.t, x: s[0], y: s[1] }); else this.voll.l.push(n.t); } else if (n.k === 'up') out.push({ k: 'up', p, id: n.id, path: n.path }); else out.push({ k: 'fuse', p, a: n.a, b: n.b }); }
    if (!l.length && P.gold > 4000 && this.gabe !== S.round) { const z = this.armer(); this.gabe = S.round; if (z >= 0) out.push({ k: 'gift', p, z, g: Math.floor(P.gold / 2) }); } // alles fertig ausgebaut: was übrig ist, teilt er
    if (S.phase === 'build') { this.leck = S.leaked; if (!S.pl.every((q, i) => i === p || q.gone || q.bot || q.ready)) this.seit = S.tick; if (!P.ready && (!kauf || S.tick - this.seit >= 2 * TAKT)) out.push({ k: 'ready', p, v: 1 }); } // Ist der Mensch bereit, lässt er ihn nicht warten und kauft in der Runde weiter
    if (S.phase === 'run' && S.en.length) this.faehig(out); return out;
  }
  /** Fähigkeiten: wenn ein Boss da ist oder jemand dem Kuchen nahe kommt, immer nur eine auf einmal */
  faehig(out) {
    const z = this.sim, S = z.S, l = S.tw.filter(t => t.p === this.p && !TOWERS[t.t].hidden && t.ab <= S.time && t.sn <= S.time && z.st.get(t.id).ab); if (!l.length) return; const geld = l.find(t => z.st.get(t.id).ab === 'beute'); if (geld) { out.push({ k: 'abil', p: this.p, id: geld.id }); return; }
    let not = 0; for (const e of S.en) { const f = e.d / z.paths[e.p].len; if (f > 0.55 || (ENEMIES[e.t].boss && f > 0.2)) { not = 1; break; } } if (not) out.push({ k: 'abil', p: this.p, id: l[0].id });
  }
}
