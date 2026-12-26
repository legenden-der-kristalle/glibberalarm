// Cloud-Spielstand: hält Fortschritt und Spiele auf mehreren Geräten gleich.
// In der Cloud liegt je Speichercode ein Eintrag aus einzelnen Teilen (siehe abgleich.js) mit laufender Nummer r. Geschrieben wird nur mit r + 1:
// War ein anderes Gerät schneller, lehnt die Datenbank ab, dann wird erst geholt und zusammengeführt. So überschreibt niemand etwas aus Versehen.
import { PARTS, mergeParts } from './abgleich.js';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', KEY = 'glibberalarm.wolke', RUHE = 60000, GLEICH = 5000; // ms zwischen zwei Sicherungen im Spiel, ms bis zur ersten
export const LEN = 12, tidy = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), valid = c => c.length === LEN && [...c].every(x => ABC.includes(x)), pretty = c => c.replace(/(.{4})(?=.)/g, '$1-');
const roll = n => { const b = new Uint8Array(n); globalThis.crypto.getRandomValues(b); return [...b].map(x => ABC[x & 31]).join(''); };
const pick = o => Object.fromEntries(PARTS.map(k => [k, (o && typeof o[k] === 'string' && o[k]) || '']));
const diff = (a, b) => { const o = {}; for (const k of PARTS) if ((a[k] || '') !== ((b && b[k]) || '')) o[k] = a[k] || ''; return o; };

export class Cloud {
  /**
   * net: get/patch/del/jetzt · ls: localStorage · read(): Teile dieses Geräts · write(neu, geänderteTeile) · rewards: Eicheln je Erfolg
   * play(): läuft gerade ein Einzelspiel? · other(stand): dasselbe Spiel ist woanders weiter, liefert true = übernehmen · on(): Zustand hat sich geändert
   */
  constructor(o) { Object.assign(this, { play: () => false, other: async () => false, on() {}, rewards: {} }, o); this.state = 'aus'; this.busy = null; this.timer = 0; this.last = 0; this.seen = 0; this.hold = 0; this.fails = 0; this.byeT = 0; this.stale = 0; if (this.meta()) this.state = 'neu'; }
  load(k, d = null) { try { const r = this.ls.getItem(KEY + k); return r ? JSON.parse(r) : d; } catch (e) { return d; } }
  put(k, v) { try { if (v === null) this.ls.removeItem(KEY + k); else this.ls.setItem(KEY + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  meta() { const m = this.load(''); return m && valid(m.code || '') ? m : null; }
  get code() { const m = this.meta(); return m ? m.code : ''; }
  /** Zeitpunkt der letzten geglückten Sicherung */
  get when() { const m = this.meta(); return m ? m.t : 0; }
  get dirty() { return !!this.meta() && Object.keys(diff(this.read(), this.load('.basis'))).length > 0; }
  set(s) { if (s !== this.state) { this.state = s; } this.on(); }

  /** neuen Speichercode anlegen und alles hochladen */
  async create() {
    if (this.meta()) return this.code; for (let i = 0; ; i++) { const code = roll(LEN); if (await this.net.get(code + '/r') && i < 5) continue; this.put('.basis', null); this.put('.offen', null); if (!this.put('', { code, dev: roll(6), n: 0, k: 0, r: 0, t: 0 })) throw Object.assign(new Error('voll'), { code: 'voll' }); try { await this.sync({ err: 1, first: 1 }); } catch (e) { this.leave(); throw e; } return code; }
  }
  /** nachsehen, was unter einem Code liegt */
  async look(code) { const c = await this.net.get(code); return c && typeof c.p === 'string' ? { code, r: c.r, t: c.t, parts: pick(c) } : null; }
  /** Gerät mit einem Code verbinden. nur = Stand der Cloud nehmen, sonst zusammenführen. Klappt es nicht, gilt der bisherige Code weiter */
  async join(f, nur) {
    const alt = ['.basis', '.offen', ''].map(k => [k, this.load(k)]), fehl = c => Object.assign(new Error(c), { code: c }); clearTimeout(this.timer); this.timer = 0; this.hold = 0;
    try {
      this.put('.basis', null); this.put('.offen', null); if (!this.put('', { code: f.code, dev: roll(6), n: 0, k: 0, r: 0, t: 0 })) throw fehl('voll');
      if (!nur) { await this.sync({ err: 1, pull: 1 }); if (this.code !== f.code) throw fehl('weg'); return; }
    } catch (e) { this.leave(); if (alt[2][1]) { for (const [k, v] of alt) this.put(k, v); this.set('neu'); this.touch(); } throw e; }
    const m = this.meta(), a = this.read(); this.write(f.parts, Object.keys(diff(f.parts, a))); this.put('.basis', f.parts); this.put('', { ...m, r: f.r }); await this.sync({ pull: 1 }); // schon geladen, alles Weitere darf warten
  }
  /** Verbindung auf diesem Gerät lösen; der Stand bleibt hier und in der Cloud */
  leave(s = 'aus') { clearTimeout(this.timer); this.timer = 0; for (const k of ['', '.basis', '.offen']) this.put(k, null); this.hold = 0; this.set(s); }
  /** Stand in der Cloud löschen */
  async erase() { const c = this.code; if (!c) return; await this.net.del(c); this.leave(); }

  /** Auf diesem Gerät hat sich etwas geändert: bald sichern, im laufenden Spiel höchstens einmal in der Minute */
  touch() { if (this.timer || !this.meta()) return; const t = Date.now(); this.timer = setTimeout(() => { this.timer = 0; this.sync(); }, Math.max(GLEICH, this.last + RUHE * Math.min(8, 1 + this.fails) - t)); }
  /** wieder da: nachsehen, ob ein anderes Gerät weiter ist */
  check(ms = 30000) { if (this.meta() && (this.stale || this.fails || Date.now() - this.seen > ms)) { this.stale = 0; return this.sync({ pull: 1 }); } return null; }
  /** Abgleich. pull = auch nachsehen, ob es Neues gibt; bye = Seite wird geschlossen; err = Fehler weitergeben */
  sync(o = {}) {
    if (o.bye) { if (Date.now() - this.byeT < 3000) return Promise.resolve(this.busy).catch(() => {}); this.byeT = Date.now(); if (this.busy) return this.run(o).catch(() => { this.stale = 1; }); }
    else if (this.busy) { this.again = { ...this.again, ...o }; return o.err ? this.busy : this.busy.catch(() => {}); }
    clearTimeout(this.timer); this.timer = 0; if (!this.meta()) return Promise.resolve(); if (this.state !== 'ok') this.set('laeuft');
    const go = async () => { let e = null; try { await this.run(o); this.fails = 0; if (this.meta()) this.set('ok'); } catch (x) { if (o.bye && x.code === 'nein') { this.stale = 1; return; } e = x; this.fails++; this.set(x.code === 'nein' || x.code === 'voll' ? x.code : 'netz'); } finally { this.busy = null; } const w = this.again; this.again = null; if (w) await this.sync(w); else if (e && !o.err) this.touch(); if (e && o.err) throw e; };
    const p = this.busy = go(); return o.err ? p : p.catch(() => {});
  }
  async run({ pull, bye, first }) {
    let m = this.meta(), base = this.load('.basis'), open = this.load('.offen', []), get = !first && (pull || !base || open.length > 0), nein = 0; const code = m.code, net = this.net;
    const same = () => { const q = this.meta(); return !!q && q.code === code; };
    for (;;) {
      if (get && !bye) {
        const r = base && !nein ? await net.get(code + '/r') : -1; if (!same()) return; this.seen = Date.now();
        if (r !== m.r) {
          const c = await net.get(code); if (!same()) return; if (!c) { this.leave('weg'); return; } const k = (c.d && c.d[m.dev]) || 0, b = pick(c);
          if (k !== m.k) { const h = open.find(x => x.n === k); base = h ? { ...base, ...h.ch } : null; } // Sicherung kam an, nur die Antwort nicht: ab da weiterrechnen, damit nichts doppelt zählt
          const a = this.read(), { out, other } = mergeParts(base, a, b, { rewards: this.rewards, play: this.play() }), neu = Object.keys(diff(out, a)); if (neu.length) this.write(out, neu); base = b; if (c.r !== m.r) open = []; m = { ...m, r: c.r, k }; this.put('.basis', base); this.put('.offen', open); this.put('', m);
          if (other) this.wait(other);
        } get = 0;
      }
      const ch = diff(this.read(), base); if (this.hold) delete ch.g; if (!Object.keys(ch).length) { if (pull && !bye) this.put('', { ...m, t: Date.now() }); return; }
      const n = m.n + 1; m = { ...m, n }; open = [...open, { n, ch }].slice(-3); this.put('.offen', open); this.put('', m); this.last = Date.now(); const body = { r: m.r + 1, t: net.jetzt, ['d/' + m.dev]: n }; for (const q in ch) body[q] = ch[q] || null;
      try { await net.patch(code, body, bye); } catch (e) { if (e.code !== 'nein' || bye || first || ++nein > 4) throw e; get = 1; if (!same()) return; continue; }
      if (!same()) return; const q = this.meta(); if (q.r !== m.r) return; base = { ...base, ...ch }; this.put('.basis', base); this.put('.offen', []); this.put('', { ...q, r: m.r + 1, k: n, t: Date.now() }); return;
    }
  }
  /** Dasselbe Spiel ist auf einem anderen Gerät weiter: bis zur Entscheidung wird der Platz in der Cloud nicht überschrieben */
  async wait(o) { if (this.hold) return; this.hold = 1; try { await this.other(o); } finally { this.hold = 0; } this.touch(); }
}
