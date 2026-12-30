// Gerechnete Uhr und nachgebaute Datenbank für die Netztests (suche.mjs, vier.mjs). Erst laden, wenn alle Bausteine des Spiels schon da sind, denn ab hier geht die Uhr anders.
let q = (+process.argv[2] || 1) * 7919 + 13; export const R = () => (q = (q * 48271) % 2147483647) / 2147483647;
// Die Uhr ist gerechnet: Sie springt von Termin zu Termin. So hängt nichts davon ab, wie viel der Rechner gerade zu tun hat, und jede Saat läuft immer gleich ab
const T0 = Date.now(), plan = []; export const START = performance.now(), ECHT = performance.now.bind(performance); let zeit = 0;
globalThis.setTimeout = (f, ms, ...a) => { const e = { t: zeit + Math.max(0, +ms || 0), f: () => f(...a) }; let i = plan.length; while (i && plan[i - 1].t > e.t) i--; plan.splice(i, 0, e); return e; }; globalThis.clearTimeout = e => { const i = plan.indexOf(e); if (i >= 0) plan.splice(i, 1); };
globalThis.setInterval = (f, ms) => { const u = {}, r = () => { u.e = setTimeout(r, ms); f(); }; u.e = setTimeout(r, ms); return u; }; globalThis.clearInterval = u => { if (u) clearTimeout(u.e); };
Date.now = () => T0 + Math.floor(zeit); performance.now = () => zeit; Math.random = R; export const w = ms => new Promise(f => setTimeout(f, ms)), warn = console.warn; console.warn = () => {};
setImmediate(function weiter() { const e = plan.shift(); if (!e) { console.log('FEHLER: Alle warten, nichts geschieht mehr'); process.exit(1); } zeit = e.t; e.f(); setImmediate(weiter); });
/** Datenbank mit den Regeln aus database.rules.json, soweit sie Räume betreffen */
export class Bank {
  constructor() { this.t = {}; this.s = new Set(); this.nein = 0; }
  at(p) { let o = this.t; for (const k of p.split('/')) { if (o === null || typeof o !== 'object') return null; o = o[k]; if (o === undefined) return null; } return o; }
  darf(uid, p, v) {
    const [, c, x = ''] = /^rooms\/(\w+)\/?(.*)$/.exec(p), o = this.at('rooms/' + c), weg = o && o.p && o.p[1] && o.p[1].on === false; if (!/^[A-HJ-NP-Z]{4}$/.test(c)) return false; if (v === undefined) return !o || o.host === uid || o.guest === uid || !o.guest || weg;
    if (!o || o.host === uid || o.t < Date.now() - 432e5) { if (x === '') return v === null || v.host === uid && !!v.t && !!v.v; return !!o && o.host === uid; }
    if (x === 'guest') return (v === uid && (!o.guest || o.guest === uid || weg)) || (v === null && o.guest === uid); if (/^(p\/1|ack|cmds\/)/.test(x)) return o.guest === uid; return false;
  }
  setz(p, v) { const ks = p.split('/'), l = ks.pop(); let o = this.t; for (const k of ks) { if (typeof o[k] !== 'object' || o[k] === null) { if (v === null) return; o[k] = {}; } o = o[k]; } if (v === null) delete o[l]; else o[l] = JSON.parse(JSON.stringify(v)); }
  /** die .validate-Regeln: nur bekannte Felder, nichts zu lang */
  passt(o) {
    const s = (v, n) => typeof v === 'string' && v.length < n, z = v => typeof v === 'number', alle = (x, f) => !x || Object.entries(x).every(([k, v]) => f(k, v)); if (!o) return true;
    return alle(o, (k, v) => ({ host: () => s(v, 1e9), guest: () => s(v, 129), t: () => z(v) && v <= Date.now(), v: () => s(v, 20), st: () => v === 'lobby' || v === 'spiel', set: () => alle(v, (a, b) => (a === 'm' || a === 'd') && s(b, 20)), p: () => alle(v, (i, q) => (i === '0' || i === '1') && alle(q, (a, b) => ({ n: () => s(b, 15), pk: () => s(b, 400), m: () => s(b, 200), r: () => z(b), on: () => typeof b === 'boolean', rdy: () => z(b) })[a]?.())), cmds: () => alle(v, (_, b) => s(b, 300)), ack: () => alle(v, (_, b) => z(b) || s(b, 20)), turns: () => alle(v, (_, b) => s(b, 60000)), snap: () => alle(v, (a, b) => (a === 's' ? s(b, 6e6) : z(b) || typeof b === 'string')) })[k]?.());
  }
  schreib(uid, l) { const R = this.t.rooms || {}, alt = [...new Set(l.map(([p]) => p.split('/')[1]))].map(c => [c, JSON.stringify(R[c])]); if (!this.schreibe(uid, l)) { for (const [c, x] of alt) this.setz('rooms/' + c, x ? JSON.parse(x) : null); this.kaputt = (this.kaputt || 0) + 1; throw Object.assign(new Error('PERMISSION_DENIED ungültig ' + JSON.stringify(l).slice(0, 300)), { code: 'PERMISSION_DENIED' }); } }
  schreibe(uid, l) { for (const [p, v] of l) if (!this.darf(uid, p, v)) { this.nein++; throw Object.assign(new Error('PERMISSION_DENIED'), { code: 'PERMISSION_DENIED' }); } for (const [p, v] of l) this.setz(p, v); for (const c of new Set(l.map(([p]) => p.split('/')[1]))) if (!this.passt(this.at('rooms/' + c))) return false; for (const s of [...this.s]) if (!this.darf(s.uid, s.p)) s.zu(); else if (l.some(([p]) => p === s.p || p.startsWith(s.p + '/') || s.p.startsWith(p + '/'))) s.f(); return true; }
}
/** Verbindung eines Geräts: jede Nachricht braucht ihre Zeit, die Reihenfolge bleibt. Wer nicht mehr lesen darf, hört nichts mehr (zu). Aufträge für den Abriss gelten erst, wenn sie angekommen und erlaubt sind */
export class Netz {
  constructor(bank, uid, lat) { Object.assign(this, { bank, uid, lat, an: true, g: new Map(), k: 0, hin: 0, her: 0, ls: new Set() }); }
  reihe(r) { const z = r + 'T', jetzt = performance.now(), v = this[r]; if (!this[z] || this[z][0] !== jetzt) this[z] = [jetzt, jetzt + this.lat * (0.5 + R())]; const t = this[z][1]; /* im selben Augenblick abgeschickt: reist zusammen */ return this[r] = (async () => { await v; const d = t - performance.now(); if (d > 0) await w(d); })(); }
  async tu(l) { if (!this.an) return new Promise(() => {}); await this.reihe('hin'); if (!this.an) return new Promise(() => {}); let e; try { this.bank.schreib(this.uid, l); } catch (x) { e = x; } await this.reihe('her'); if (e) throw e; }
  now() { return Date.now(); } set(p, v) { return this.tu([[p, v === undefined ? null : v]]); } up(p, o) { return this.tu(Object.entries(o).map(([k, v]) => [p + '/' + k, v])); } del(p) { return this.set(p, null); } push(p, v) { return this.set(`${p}/${this.uid}${++this.k}`, v); }
  async get(p) { if (!this.an) return new Promise(() => {}); await this.reihe('hin'); if (!this.bank.darf(this.uid, p)) { await this.reihe('her'); throw Object.assign(new Error('Permission denied'), {}); } const v = JSON.parse(JSON.stringify(this.bank.at(p))); await this.reihe('her'); return v; }
  on(p, f, zu) {
    let alt; const s = { p, uid: this.uid, an: 1, f: () => { const v = JSON.stringify(this.bank.at(p)); if (v === alt) return; alt = v; this.reihe('her').then(() => { if (s.an && this.an) f(JSON.parse(v)); }); }, zu: () => { this.bank.s.delete(s); this.reihe('her').then(() => { if (s.an && this.an && zu) zu(); }); } };
    this.reihe('hin').then(() => { if (!s.an || !this.an) return; if (!this.bank.darf(this.uid, p)) return s.zu(); this.bank.s.add(s); s.f(); }); return () => { s.an = 0; this.bank.s.delete(s); };
  }
  onAdd(p, f) { const da = new Set(); return this.on(p, o => { for (const k of da) if (!o || !(k in o)) da.delete(k); /* gelöscht: darf neu kommen, wie beim echten Dienst */ for (const k in o || {}) if (!da.has(k)) { da.add(k); f(o[k], k); } }); }
  async auftrag(p, l) { await this.reihe('hin'); if (!this.an) return; for (const [q, v] of l) if (!this.bank.darf(this.uid, q, v)) throw new Error('PERMISSION_DENIED'); const nr = ++this.k; for (const [q, v] of l) { if ([...this.g.keys()].some(k => q.startsWith(k + '/'))) continue; /* ein Auftrag für den ganzen Raum verschluckt spätere für Teile davon, so macht es der echte Dienst */ for (const k of [...this.g.keys()]) if (k.startsWith(q + '/')) this.g.delete(k); this.g.set(q, { v, nr }); } } gone(p, v) { return this.auftrag(p, [[p, v]]); } goneUp(p, o) { return this.auftrag(p, Object.entries(o).map(([k, v]) => [p + '/' + k, v])); }
  async ungone(p) { await this.reihe('hin'); if (this.an) for (const k of [...this.g.keys()]) if (k === p || k.startsWith(p + '/')) this.g.delete(k); }
  link(f) { this.ls.add(f); setTimeout(() => f(true), 0); return () => this.ls.delete(f); }
  /** Verbindung reißt ab, der Dienst führt aus, was für diesen Fall hinterlegt ist */
  ab() { this.an = false; const l = {}; for (const [p, { v, nr }] of this.g) (l[nr] = l[nr] || []).push([p, v]); for (const k in l) try { this.bank.schreib(this.uid, l[k]); } catch (e) { /* Platz gehört inzwischen jemand anderem */ } this.g.clear(); }
}
