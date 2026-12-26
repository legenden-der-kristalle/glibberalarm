// Cloud-Spielstand: sichert Fortschritt und Spiele von selbst und hält sie auf mehreren Geräten gleich.
// In der Cloud liegt je Speicherplatz (zwölf Zeichen, im Spiel unsichtbar) ein Eintrag aus einzelnen Teilen (siehe abgleich.js) mit laufender Nummer r.
// Geschrieben wird nur mit r + 1: War ein anderes Gerät schneller, lehnt die Datenbank ab, dann wird erst geholt und zusammengeführt. So überschreibt niemand etwas aus Versehen.
// Gelöscht wird nie: Fehlt ein Eintrag, legt ihn das nächste Gerät wieder an. Wer den Spielstand wechselt, findet den vorigen unter „andere“ wieder.
import { PARTS, mergeParts, heile, parse } from './abgleich.js';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', KEY = 'glibberalarm.wolke', RUHE = 60000, GLEICH = 5000; // ms zwischen zwei Sicherungen im Spiel, ms bis zur ersten
export const LEN = 12, tidy = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), valid = c => c.length === LEN && [...c].every(x => ABC.includes(x)), pretty = c => c.replace(/(.{4})(?=.)/g, '$1-');
/** Bytes als Zeichen, die sich beim Abschreiben nicht verwechseln lassen */
export const zeichen = b => [...b].map(x => ABC[x & 31]).join('');
const roll = n => zeichen(globalThis.crypto.getRandomValues(new Uint8Array(n)));
export const fehl = c => Object.assign(new Error(c), { code: c });
const pick = o => Object.fromEntries(PARTS.map(k => [k, (o && typeof o[k] === 'string' && o[k]) || '']));
const diff = (a, b) => { const o = {}; for (const k of PARTS) if ((a[k] || '') !== ((b && b[k]) || '')) o[k] = a[k] || ''; return o; };

export class Cloud {
  /**
   * net: get/patch/jetzt · ls: localStorage · read(): Teile dieses Geräts · write(neu, geänderteTeile) · rewards: Eicheln je Erfolg
   * auto(): darf von selbst ein Speicherplatz angelegt werden? · hat(): gibt es hier schon etwas zu sichern? · aus(): gerade gar nichts tun
   * play(): läuft gerade ein Einzelspiel? · other(stand): dasselbe Spiel ist woanders weiter, liefert true = übernehmen · on(): Zustand hat sich geändert
   */
  constructor(o) { Object.assign(this, { play: () => false, other: async () => false, on() {}, rewards: {}, auto: () => false, hat: () => true, aus: () => false }, o); this.state = 'aus'; this.busy = null; this.legtAn = null; this.timer = 0; this.last = 0; this.seen = 0; this.hold = 0; this.fails = 0; this.byeT = 0; this.stale = 0; if (this.meta()) this.state = 'neu'; }
  load(k, d = null) { try { const r = this.ls.getItem(KEY + k); return r ? JSON.parse(r) : d; } catch (e) { return d; } }
  put(k, v) { try { if (v === null) this.ls.removeItem(KEY + k); else this.ls.setItem(KEY + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  meta() { const m = this.load(''); return m && valid(m.code || '') ? m : null; }
  get code() { const m = this.meta(); return m ? m.code : ''; }
  /** Zeitpunkt der letzten geglückten Sicherung */
  get when() { const m = this.meta(); return m ? m.t : 0; }
  get dirty() { return !!this.meta() && Object.keys(diff(this.read(), this.load('.basis'))).length > 0; }
  set(s) { if (s !== this.state) { this.state = s; } this.on(); }

  /** Speicherplatz anlegen und alles hochladen. Bricht das Hochladen ab, bleibt der Platz gemerkt und der nächste Abgleich holt es nach */
  create() {
    if (!this.legtAn) this.legtAn = (async () => {
      for (let i = 0; !this.meta(); i++) { const code = roll(LEN); if (await this.net.get(code + '/r') && i < 5) continue; if (this.meta()) break; /* ein zweites Fenster war schneller */ this.put('.basis', null); this.put('.offen', null); if (!this.put('', { code, dev: roll(6), n: 0, k: 0, r: 0, t: 0 })) throw fehl('voll'); await this.sync({ err: 1, first: 1 }); return this.code; }
      await this.sync({ err: 1 }); return this.code;
    })().finally(() => { this.legtAn = null; }); return this.legtAn;
  }
  /** erst zurückkehren, wenn alles sicher in der Cloud liegt; sonst Fehler */
  async fest() { if (!this.meta()) await this.create(); await this.sync({ err: 1, pull: 1 }); if (!this.meta() || this.dirty) throw fehl('netz'); return this.code; }
  /** nachsehen, was unter einem Code liegt */
  async look(code) { const c = await this.net.get(code); return c && typeof c.p === 'string' ? { code, r: c.r, t: c.t, parts: pick(c) } : null; }
  /**
   * Gerät mit einem Spielstand verbinden. nur = zu ihm wechseln, sonst zusammenführen. Klappt es nicht, gilt der bisherige weiter.
   * Vor dem Wechseln muss der Stand von hier sicher in der Cloud liegen, er bleibt dann unter „andere“ erreichbar.
   */
  async join(f, nur) {
    if (nur && this.code !== f.code && this.hat()) { await this.fest(); this.ablegen(); }
    const alt = ['.basis', '.offen', ''].map(k => [k, this.load(k)]); clearTimeout(this.timer); this.timer = 0; this.hold = 0;
    try {
      this.put('.basis', null); this.put('.offen', null); if (!this.put('', { code: f.code, dev: roll(6), n: 0, k: 0, r: 0, t: 0 })) throw fehl('voll');
      if (!nur) { await this.sync({ err: 1, pull: 1 }); this.vergiss(f.code); return; }
    } catch (e) { this.leave(); if (alt[2][1]) { for (const [k, v] of alt) this.put(k, v); this.set('neu'); this.touch(); } throw e; }
    const m = this.meta(), a = this.read(); this.write(f.parts, Object.keys(diff(f.parts, a))); this.put('.basis', f.parts); this.put('', { ...m, r: f.r }); this.vergiss(f.code); await this.sync({ pull: 1 }); // schon geladen, alles Weitere darf warten
  }
  /** Verbindung auf diesem Gerät lösen; der Stand bleibt hier und in der Cloud */
  leave() { clearTimeout(this.timer); this.timer = 0; for (const k of ['', '.basis', '.offen']) this.put(k, null); this.hold = 0; this.set('aus'); }

  // ---------- Weitere Spielstände, die auf diesem Gerät schon benutzt wurden ----------
  /** Liste aus { code, t, p: { name, xp, konto } }, die neuesten zuerst */
  get andere() { const l = this.load('.andere', []); return Array.isArray(l) ? l.filter(x => x && valid(x.code || '') && x.p && x.code !== this.code) : []; }
  ablegen() { const p = parse(this.read().p) || {}, e = { code: this.code, t: Date.now(), p: { name: p.name || '', xp: p.xp || 0, konto: p.konto || null } }; if (!this.put('.andere', [e, ...this.andere.filter(x => x.code !== e.code)])) throw fehl('voll'); }
  vergiss(code) { const l = this.load('.andere', []); if (Array.isArray(l) && l.some(x => x && x.code === code)) this.put('.andere', l.filter(x => x && x.code !== code)); }
  /** den jetzigen Stand sicher ablegen und dieses Gerät für einen neuen freimachen. leeren() folgt ohne Pause, damit kein anderes Fenster dazwischenkommt */
  async frei(leeren) { await this.fest(); this.ablegen(); this.leave(); if (leeren) leeren(); }

  /** Auf diesem Gerät hat sich etwas geändert: bald sichern, im laufenden Spiel höchstens einmal in der Minute */
  touch() { if (this.timer || !(this.meta() || (this.auto() && this.hat()))) return; const t = Date.now(); this.timer = setTimeout(() => { this.timer = 0; this.sync(); }, Math.max(GLEICH, this.last + RUHE * Math.min(8, 1 + this.fails) - t)); }
  /** wieder da: nachsehen, ob ein anderes Gerät weiter ist */
  check(ms = 30000) { if (!this.meta()) return this.sync(); if ((this.stale || this.fails || Date.now() - this.seen > ms)) { this.stale = 0; return this.sync({ pull: 1 }); } return null; }
  /** Abgleich. pull = auch nachsehen, ob es Neues gibt; bye = Seite wird geschlossen; err = Fehler weitergeben */
  sync(o = {}) {
    if (this.aus()) return Promise.resolve();
    if (o.bye) { if (Date.now() - this.byeT < 3000) return Promise.resolve(this.busy).catch(() => {}); this.byeT = Date.now(); if (this.busy) return this.run(o).catch(() => { this.stale = 1; }); }
    else if (this.busy) { this.again = { ...this.again, ...o }; return o.err ? this.busy : this.busy.catch(() => {}); }
    if (!this.meta()) return this.selbst(o); clearTimeout(this.timer); this.timer = 0; if (this.state !== 'ok') this.set('laeuft');
    const go = async () => { let e = null; try { await this.run(o); this.fails = 0; if (this.meta()) this.set('ok'); } catch (x) { if (o.bye && x.code === 'nein') { this.stale = 1; return; } e = x; this.fails++; this.last = Date.now(); this.set(x.code === 'nein' || x.code === 'voll' ? x.code : 'netz'); } finally { this.busy = null; } const w = this.again; this.again = null; if (w) await this.sync(w); else if (e && !o.err) this.touch(); if (e && o.err) throw e; };
    const p = this.busy = go(); return o.err ? p : p.catch(() => {});
  }
  /** noch kein Speicherplatz: still einen anlegen, sobald es etwas zu sichern gibt */
  async selbst(o) { if (o.bye || this.legtAn || !this.auto() || !this.hat()) return; clearTimeout(this.timer); this.timer = 0; try { await this.create(); } catch (e) { if (!this.meta()) { this.fails++; this.last = Date.now(); this.set(e.code === 'nein' || e.code === 'voll' ? e.code : 'netz'); } this.touch(); } }
  async run({ pull, bye, first }) {
    const b0 = this.load('.basis'), l0 = this.read(), ganz = b0 && heile(l0.p, b0.p); if (ganz) this.write({ ...l0, p: ganz }, ['p']); // Fortschritt wird nie weniger: Ist er es doch, war der Speicher hier beschädigt
    let m = this.meta(), base = b0, open = this.load('.offen', []), get = !first && (pull || !base || open.length > 0), nein = 0; const code = m.code, net = this.net;
    const same = () => { const q = this.meta(); return !!q && q.code === code; };
    for (;;) {
      if (get && !bye) {
        const r = base && !nein ? await net.get(code + '/r') : -1; if (!same()) return; this.seen = Date.now();
        if (r !== m.r) {
          const c = await net.get(code); if (!same()) return; if (!c) { base = pick({}); open = []; m = { ...m, r: 0, k: 0 }; this.put('.basis', base); this.put('.offen', open); this.put('', m); get = 0; continue; } // der Eintrag fehlt: von hier aus neu anlegen
          const k = (c.d && c.d[m.dev]) || 0, b = pick(c);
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
