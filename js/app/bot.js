// Automatischer Spieler für Balance- und Stabilitätstests
import { Sim, newGame } from '../sim/sim.js';
import { BUYABLE, TOWERS } from '../data/towers.js';
import { ENEMIES } from '../data/enemies.js';
import { essLevel } from '../data/fusion.js';
import { grad } from '../data/geschichte.js';

export function mulberry(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Bot {
  constructor(sim, p, seed, opt = {}) {
    this.sim = sim; this.p = p; this.r = mulberry(seed * 7919 + p); this.opt = opt;
    const D = grad(sim.S); this.ab = D.ab || 0; this.max = D.max || 1e9; // in der Geschichte zählt die Runde aus der langen Liste
    this.pool = (opt.pool || BUYABLE).filter(k => !D.nur || D.nur.includes(k)); this.plan = new Map(); this.next = null; this.fuse = opt.fuse ?? 0.25;
    this.cov = {};
  }
  pick(l) { return l[Math.floor(this.r() * l.length)]; }
  spot(type) {
    const sim = this.sim, T = TOWERS[type], st = T.base(), rng = Math.min(st.range, 240);
    let best = null, bs = -1;
    for (let k = 0; k < 90; k++) {
      let x = 40 + this.r() * 1200, y = 40 + this.r() * 640;
      if (T.kind === 'Unterstützung' && sim.S.tw.length) { const t = this.pick(sim.S.tw); x = t.x + (this.r() - 0.5) * 220; y = t.y + (this.r() - 0.5) * 220; }
      x = Math.round(x); y = Math.round(y);
      if (!sim.canPlace(type, x, y)) continue;
      let c = 0;
      if (T.kind === 'Unterstützung') { for (const t of sim.S.tw) if ((t.x - x) ** 2 + (t.y - y) ** 2 < rng * rng) c += 1; }
      else for (const p of sim.paths) for (let i = 0; i < p.xs.length; i += 4) if ((p.xs[i] - x) ** 2 + (p.ys[i] - y) ** 2 < rng * rng) c++;
      if (type === 'aal') c *= 1 + sim.netz({ x, y }, st.range, st.atk[0].br, 2).filter(z => z[0]).length; // Leitungen sollen über den Weg führen
      c *= 0.85 + this.r() * 0.3;
      if (c > bs) { bs = c; best = [x, y]; }
    }
    return best;
  }
  choose() {
    const S = this.sim.S, runde = S.round + this.ab, mine = S.tw.filter(t => t.p === this.p && !TOWERS[t.t].hidden), r = this.r;
    const camo = mine.filter(t => this.sim.st.get(t.id).camo && t.t !== 'dachs' && t.t !== 'baer').length, need = runde < 15 ? 0 : runde < 28 ? 1 : runde < 42 ? 3 : 5, platz = mine.length < this.max;
    const kandis = mine.some(t => this.sim.st.get(t.id).atk.some(a => a.dmg > 0 && !(a.ty === 1 || a.ty === 16)));
    if (camo < need) {
      const c = mine.filter(t => !this.sim.st.get(t.id).camo && t.a <= 2 && t.b < 3 && t.t !== 'baer').map(t => { const st = [1, 2, 3].find(i => this.sim.canUp(t, 1) && TOWERS[t.t].B[t.b] && i === 1); return st ? { k: 'up', id: t.id, path: 1, c: this.sim.upCost(t, 1), l: 2 - t.b } : null; }).filter(u => u && u.l > 0).sort((a, b) => a.c * a.l - b.c * b.l);
      if (c.length && (camo || r() < 0.5)) return c[0];
      if (platz && this.pool.includes('eule')) return { k: 'new', t: 'eule' };
    }
    if (platz && runde >= 22 && !kandis) { const l = ['hoernchen', 'biber', 'fuchs'].filter(t => this.pool.includes(t)); if (l.length) return { k: 'new', t: this.pick(l) }; }
    const ups = [];
    for (const t of mine) {
      if (!this.plan.has(t.id)) this.plan.set(t.id, r() < 0.5 ? 0 : 1);
      const pl = this.plan.get(t.id);
      const main = pl ? t.b : t.a, side = pl ? t.a : t.b;
      if (main < 4) ups.push({ k: 'up', id: t.id, path: pl, c: this.sim.upCost(t, pl) });
      if (side < 2 && main >= 1) ups.push({ k: 'up', id: t.id, path: 1 - pl, c: this.sim.upCost(t, 1 - pl) });
    }
    if (platz && (mine.length < 3 || !ups.length || r() < (mine.length < 8 ? 0.35 : 0.14))) {
      let l = this.pool.filter(t => TOWERS[t].cost < (runde < 5 ? 600 : runde < 15 ? 1300 : 1e9) && (t !== 'bienen' || runde < 25) && (mine.length || !['baer', 'dachs', 'bienen', 'spinne', 'chamaeleon', 'faultier', 'aal', 'lama', 'kroete'].includes(t)) && mine.filter(q => q.t === t).length < ({ baer: 1, dachs: 2, bienen: 3, hase: 2, pilz: 2, spinne: 2, frosch: 3, chamaeleon: 2, elster: 2, elefant: 3, faultier: 2, aal: 2, garde: 2, lama: 2, maus: 3, nashorn: 3, kroete: 1, schnappi: 3, katze: 3, ziege: 3 }[t] || 5));
      return { k: 'new', t: this.pick(l.length ? l : this.pool) };
    }
    if (r() < this.fuse && mine.length > 5) {
      const a = mine.filter(t => !t.es2 && t.a + t.b >= 3), b = mine.filter(t => !t.es && t.a + t.b >= 2);
      if (a.length && b.length) { const x = this.pick(a), z = b.filter(t => t.t === x.t && t !== x), y = z.length && r() < 0.3 ? this.pick(z) : this.pick(b); if (this.sim.canFuse(x, y)) return { k: 'fuse', a: x.id, b: y.id }; }
    }
    if (!ups.length) return { k: 'warten' };
    // eher günstige zuerst, aber nicht nur
    ups.sort((a, b) => a.c - b.c);
    return ups[Math.min(ups.length - 1, Math.floor(r() * r() * ups.length))];
  }
  act() {
    const S = this.sim.S, P = S.pl[this.p], out = [];
    if (S.phase === 'won' || S.phase === 'lost') return out;
    if (!this.next) this.next = this.choose();
    const n = this.next;
    if (n.k === 'new') {
      const c = this.sim.price(this.p, n.t);
      if (P.gold >= c) { const s = this.spot(n.t); if (s) out.push({ k: 'place', p: this.p, t: n.t, x: s[0], y: s[1] }); this.next = null; }
    } else if (n.k === 'up') {
      const t = this.sim.byT.get(n.id);
      if (!t || !this.sim.canUp(t, n.path)) this.next = null;
      else if (P.gold >= this.sim.upCost(t, n.path)) { out.push({ k: 'up', p: this.p, id: n.id, path: n.path }); this.next = null; }
    } else if (n.k === 'warten') this.next = null;
    else { // auf eine Mischung wird gespart
      const a = this.sim.byT.get(n.a), b = this.sim.byT.get(n.b);
      if (!a || !b || !this.sim.canFuse(a, b)) this.next = null;
      else if (P.gold >= this.sim.fuseCost(this.p, essLevel(b.a, b.b, 0), a)) { out.push({ k: 'fuse', p: this.p, a: n.a, b: n.b }); this.next = null; }
    }
    if (S.phase === 'build' && !S.auto && !(S.kap && out.length)) out.push({ k: 'ready', p: this.p }); // in der Geschichte wird erst das Startgold ausgegeben
    if (S.phase === 'run' && S.en.length) {
      const danger = S.en.some(e => ENEMIES[e.t].boss || e.d > this.sim.paths[e.p].len * 0.55);
      if (danger) for (const t of S.tw) if (t.p === this.p && t.t !== 'mini' && t.t !== 'phoenix' && t.ab <= S.time && this.sim.st.get(t.id).ab && this.r() < 0.3) out.push({ k: 'abil', p: this.p, id: t.id });
    }
    return out;
  }
}

export function play(o) {
  const n = o.players || 1;
  const S = newGame({ map: o.map, diff: o.diff, kap: o.kap, kr: o.kr, seed: o.seed, players: Array.from({ length: n }, (_, i) => ({ name: 'B' + i, pk: o.pk || {} })) });
  const sim = new Sim(S), bots = Array.from({ length: n }, (_, i) => new Bot(sim, i, o.seed + 1000 * i, o));
  const hist = []; let last = 1, maxEn = 0, maxSh = 0;
  while (S.phase !== 'won' && S.phase !== 'lost' && S.tick < 400000) {
    const cmds = S.tick % 15 === 0 ? bots.flatMap(b => b.act()) : null;
    sim.step(cmds); sim.ev.length = 0;
    if (S.en.length > maxEn) maxEn = S.en.length; if (S.sh.length > maxSh) maxSh = S.sh.length;
    if (S.round !== last) { hist.push([last, S.lives, Math.floor(S.pl[0].gold)]); last = S.round; }
    if (o.until && S.round >= o.until) break;
  }
  return { sim, S, hist, maxEn, maxSh };
}
