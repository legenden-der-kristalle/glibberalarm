// Was ein Spiel einbringt: mitgezählt für die Belohnungstafel am Spielende. Gutgeschrieben wird alles anderswo, hier steht nur, wie viel es war.
// Der Zettel liegt nur auf diesem Gerät neben dem Spielstand. So stimmt die Tafel auch, wenn man zwischendurch neu lädt oder das Spiel später fortsetzt.
import { store } from './store.js';
import { missionen } from './missionen.js';

const KEY = 'glibberalarm.beute', MERK = 10, num = v => (Number.isFinite(v) && v > 0 ? v : 0), OBJ = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const lies = () => { try { return OBJ(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return {}; } };
/** Stand aller Missionen von heute und dieser Woche: Kennung → gezählt */
const staende = () => { const M = missionen(), r = {}; for (const [a, t, l] of [['d', M.t, M.d], ['w', M.w, M.s]]) for (const m of l) r[[a, t, m.k, m.x || ''].join('.')] = m.f ? m.z : m.n; return r; };

export class Beute {
  /** S = Spielzustand, me = eigener Platz. xp Erfahrung, be Beeren, ei Goldeicheln, u Übung je Turm, v Neues in der Vitrine, l Belohnungen aus dem Picknick-Pass, m Missionen am Anfang */
  constructor(S, me) {
    this.k = [S.seed, S.map, S.diff, me].join('.'); const o = OBJ(lies()[this.k]); this.xp = num(o.xp); this.be = num(o.be); this.ei = num(o.ei); this.u = {}; for (const k in OBJ(o.u)) this.u[k] = num(o.u[k]); this.v = Array.isArray(o.v) ? o.v.filter(x => typeof x === 'string') : []; this.l = Array.isArray(o.l) ? o.l.filter(r => r && r.k) : []; this.m = o.m ? OBJ(o.m) : staende();
  }
  /** f ausführen und zählen, was dabei gutgeschrieben wird */
  messe(f) {
    const p = store.p, x = p.xp, b = p.st.beeren, e = p.acorns + p.spent, u = { ...p.ueb }, r = f(); this.xp += p.xp - x; this.be += p.st.beeren - b; this.ei += p.acorns + p.spent - e; for (const k in p.ueb) if (p.ueb[k] > (u[k] || 0)) this.u[k] = (this.u[k] || 0) + p.ueb[k] - (u[k] || 0); return r;
  }
  /** eine geschaffte Mission, siehe missionen.js */
  mission(r) { this.xp += r.xp; this.be += r.be; this.ei += r.eich + r.up.reduce((s, u) => s + u.e, 0); if (r.ug) this.u[r.m.x] = (this.u[r.m.x] || 0) + r.ug; }
  /** ausgezahlte Stufen, siehe passlohn.js. Erfahrung und Goldeicheln daraus zählt messe() */
  stufen(l) { for (const { mo, k, art, n, turm, id, xp, eich } of l) this.l.push({ mo, k, art, n, turm, id, xp, eich }); }
  neu(ids) { for (const id of ids) if (!this.v.includes(id)) this.v.push(id); }
  /** Zettel auf dem Gerät ablegen, nur die letzten Spiele bleiben */
  merke() { try { const o = lies(), { xp, be, ei, u, v, l: ps, m } = this; o[this.k] = { xp, be, ei, u, v, l: ps, m, t: Date.now() }; const l = Object.keys(o).sort((a, b) => num(o[b] && o[b].t) - num(o[a] && o[a].t)); for (const k of l.slice(MERK)) delete o[k]; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* Speicher voll: Dann fehlt nach einem Neuladen nur die Übersicht */ } }
  /** die Türme mit der meisten Übung: [[Turm, Übung], …] */
  fleissig(n = 3) { return Object.entries(this.u).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n); }
  /** Missionen, die in diesem Spiel vorangekommen sind: [{ a, m, vor }, …], geschaffte zuerst */
  missionen() {
    const M = missionen(), l = []; for (const [a, t, q] of [['d', M.t, M.d], ['w', M.w, M.s]]) for (const m of q) { const vor = Math.min(m.z, num(this.m[[a, t, m.k, m.x || ''].join('.')])), n = m.f ? m.z : m.n; if (n > vor) l.push({ a, m, vor, n }); } return l.sort((a, b) => !!b.m.f - !!a.m.f);
  }
}
