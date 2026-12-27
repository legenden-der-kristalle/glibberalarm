// Verbindung zum Raumspeicher. Zwei Ausführungen mit gleicher Bedienung: Firebase und (zum Testen) mehrere Fenster im selben Browser.
import { FIREBASE } from './config.js';
const q = new URLSearchParams(location.search);
export const EMU = q.get('emu');
export const LOCAL = q.has('lokal');
export const online = () => !!(FIREBASE || EMU || LOCAL);
export const timeout = (p, ms = 9000) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(Object.assign(new Error('Zeitüberschreitung'), { code: 'zeit' })), ms))]);

class FireNet {
  async open() {
    const F = this.F = await import('../../vendor/firebase.js'), cfg = !EMU ? FIREBASE : { apiKey: 'demo', projectId: 'demo-glibber', databaseURL: `http://${EMU}:9000/?ns=demo-glibber-default-rtdb` };
    const app = F.initializeApp(cfg), auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence, F.inMemoryPersistence] }); this.db = F.getDatabase(app); if (EMU) { F.connectAuthEmulator(auth, `http://${EMU}:9099`, { disableWarnings: true }); F.connectDatabaseEmulator(this.db, EMU, 9000); }
    this.uid = (await timeout(F.signInAnonymously(auth))).user.uid; this.live = true;
  }
  r(p) { return this.F.ref(this.db, p); }
  now() { return this.F.serverTimestamp(); }
  async get(p) { return (await timeout(this.F.get(this.r(p)))).val(); }
  set(p, v) { return this.F.set(this.r(p), v); }
  up(p, o) { return this.F.update(this.r(p), o); }
  push(p, v) { return this.F.push(this.r(p), v); }
  del(p) { return this.F.remove(this.r(p)); }
  on(p, f, err) { return this.F.onValue(this.r(p), s => f(s.val()), err || (() => {})); }
  onAdd(p, f) { return this.F.onChildAdded(this.r(p), s => f(s.val(), s.key), () => {}); }
  gone(p, v) { return this.F.onDisconnect(this.r(p)).set(v); }
  goneUp(p, o) { return this.F.onDisconnect(this.r(p)).update(o); }
  ungone(p) { return this.F.onDisconnect(this.r(p)).cancel(); }
  link(f) { return this.F.onValue(this.r('.info/connected'), s => f(!!s.val())); }
}

/** Testverbindung über BroadcastChannel; ?lokal=80 verzögert jede Nachricht um rund 80 ms */
class LocalNet {
  async open() {
    this.uid = sessionStorage.getItem('gl.uid') || Math.random().toString(36).slice(2); sessionStorage.setItem('gl.uid', this.uid); this.tree = {}; this.subs = new Set(); this.goneL = new Map(); this.lat = +q.get('lokal') || 0; this.last = 0; this.n = 0; this.bc = new BroadcastChannel('glibberalarm');
    this.bc.onmessage = e => { const m = e.data; if (m.hallo) { if (Object.keys(this.tree).length) this.bc.postMessage({ tree: this.tree, an: m.hallo }); return; } if (m.tree) { if (m.an === this.uid && !Object.keys(this.tree).length) this.tree = m.tree; return; } const d = this.lat ? this.lat * (0.6 + Math.random() * 0.8) : 0, t = Math.max(performance.now() + d, this.last); this.last = t; setTimeout(() => this.put(m.p, m.v), t - performance.now()); };
    this.bc.postMessage({ hallo: this.uid }); await new Promise(f => setTimeout(f, 180)); addEventListener('pagehide', () => { for (const [p, v] of this.goneL) this.set(p, v); });
  }
  now() { return Date.now(); }
  at(p) { let o = this.tree; for (const k of p.split('/')) { if (o === null || typeof o !== 'object') return null; o = o[k]; if (o === undefined) return null; } return o; }
  put(p, v) { const ks = p.split('/'), l = ks.pop(); let o = this.tree; for (const k of ks) { if (typeof o[k] !== 'object' || o[k] === null) { if (v === null) return; o[k] = {}; } o = o[k]; } if (v === null) delete o[l]; else o[l] = v; for (const s of [...this.subs]) if (p === s.p || p.startsWith(s.p + '/') || s.p.startsWith(p + '/')) s.f(); }
  /** die wichtigsten Zugriffsregeln der Datenbank, damit sich Fenster hier genauso in die Quere kommen */
  darf(p, v) {
    const [, c, x] = /^rooms\/(\w+)(?:\/(.+))?$/.exec(p) || [], o = c && this.at('rooms/' + c); if (!c || !o || !o.host || o.host === this.uid) return; const weg = o.p && o.p[1] && o.p[1].on === false;
    if (!x ? v !== undefined || (o.guest && o.guest !== this.uid && !weg) : x === 'guest' ? o.guest && o.guest !== this.uid && !weg : v !== undefined && o.guest !== this.uid) throw new Error('PERMISSION_DENIED');
  }
  async set(p, v) { this.darf(p, v === undefined ? null : v); v = v === undefined ? null : JSON.parse(JSON.stringify(v)); this.bc.postMessage({ p, v }); this.put(p, v); }
  async up(p, o) { for (const k of Object.keys(o).sort((a, b) => (a === 'guest') - (b === 'guest'))) await this.set(p + '/' + k, o[k]); }
  async get(p) { this.darf(p); return this.at(p); }
  push(p, v) { return this.set(p + '/' + String(Date.now()).padStart(15, '0') + String(this.n++).padStart(5, '0'), v); }
  del(p) { return this.set(p, null); }
  on(p, f) { const s = { p, f: () => { const v = this.at(p), j = JSON.stringify(v); if (j !== s.j) { s.j = j; f(v); } } }; this.subs.add(s); queueMicrotask(s.f); return () => this.subs.delete(s); }
  onAdd(p, f) { const seen = new Set(), s = { p, f: () => { const o = this.at(p) || {}; for (const k of seen) if (!(k in o)) seen.delete(k); /* gelöscht: darf neu kommen, wie bei Firebase */ for (const k of Object.keys(o).sort()) if (!seen.has(k)) { seen.add(k); f(o[k], k); } } }; this.subs.add(s); queueMicrotask(s.f); return () => this.subs.delete(s); }
  async gone(p, v) { this.goneL.set(p, v); }
  async goneUp(p, o) { for (const k in o) this.goneL.set(p + '/' + k, o[k]); }
  async ungone(p) { for (const k of this.goneL.keys()) if (k === p || k.startsWith(p + '/')) this.goneL.delete(k); }
  link(f) { queueMicrotask(() => f(true)); return () => {}; }
}
let net = null, opening = null;
/** eine Verbindung für die ganze Sitzung */
export function connect() { if (net) return Promise.resolve(net); if (!opening) { const n = LOCAL ? new LocalNet() : new FireNet(); opening = n.open().then(() => (net = n)).finally(() => { opening = null; }); } return opening; }
