// Ein Raum für zwei bis vier. Der Gastgeber rechnet und gibt den Takt vor, die Gäste spielen dieselben Schritte nach.
// Übertragen werden nur Befehle, nicht das Spielfeld. Regelmäßige Prüfsummen decken Abweichungen auf, dann kommt ein voller Spielstand.
// In der Datenbank hat ein Raum genau zwei Plätze. Sitzt schon jemand da, legt der Gastgeber deshalb einen Nebenraum an, dessen Code sich aus dem ersten ergibt (siehe platz()), und danach noch einen.
// Jeder Gast sieht nur seinen eigenen Raum. Wer sonst noch dabei ist, schreibt ihm der Gastgeber als Liste in snap/l, und Befehle der einen gehen über den Gastgeber an alle anderen.
import { TPS, Sim, newGame } from '../sim/sim.js';
import { VERSION } from '../version.js';
import { store, rankOf, vorteile, kartenStand, okGame, HART, STUFE3 } from '../app/store.js';
import { MAP_ORDER } from '../data/maps.js';
import { DIFFS, PLAETZE } from '../data/rounds.js';
import { timeout } from './transport.js';
import { duoStart, plaetze } from '../app/abgleich.js';
import { packe, lies } from '../app/vitrine.js';

const { min, max } = Math, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ', now = () => performance.now(), key = n => String(n).padStart(8, '0'), HERE = 'glibber.raum';
const EVERY = 150, IDLE = 1000, CHECK = 150; // ms zwischen Paketen, ms im Leerlauf, Schritte zwischen Prüfsummen
/** So beginnen die Codes der Räume, die über die Spielersuche entstehen, siehe suche.js. Von Hand eröffnete Räume fangen nie so an */
export const SUCHE = 'QX';
/** Namen von Fremden: nur Buchstaben, Ziffern und einfache Zeichen */
export const sauber = (n, sonst = 'Streusel') => String(n || '').replace(/[^\p{L}\p{N} .,!?'_-]/gu, '').trim().slice(0, 14) || sonst;
export const remembered = () => { try { const o = JSON.parse(localStorage.getItem(HERE)); return o && Date.now() - o.t < 11 * 36e5 ? o : null; } catch (e) { return null; } };
export const forget = () => { try { localStorage.removeItem(HERE); } catch (e) { /* egal */ } };
/** Code des Raums für Platz s (1 bis 3): Der letzte Buchstabe rückt um acht weiter. Drei solche Codes gehören immer zusammen, egal bei welchem man anfängt */
export const platz = (code, s) => code.slice(0, 3) + ABC[(ABC.indexOf(code[3]) + 8 * (s - 1)) % ABC.length];
/** So heißt, wer keinen Namen angibt, je nach Platz */
const NAMEN = ['Krümel', 'Streusel', 'Zimt', 'Mandel'];
const zu = e => /permission/i.test((e && e.code || '') + (e && e.message)), fehler = c => Object.assign(new Error(c), { code: c }), liste = o => { try { const l = JSON.parse(o.snap.l); return l && Array.isArray(l.p) ? l : null; } catch (e) { return null; } };
const remember = o => { try { localStorage.setItem(HERE, JSON.stringify({ ...o, t: Date.now() })); } catch (e) { /* egal */ } };

export class HostDriver {
  constructor(room, e) { Object.assign(this, { room, e, n: 0, q: [], seq: 0, acc: 0, log: [], hs: null, sent: 0, last: 0 }); }
  get frac() { return min(1, this.acc); }
  send(c) { this.q.push(c); }
  exec(ses) { const c = this.q.length ? this.q.splice(0) : null; if (c) this.log.push([this.n, c]); ses.step(c); this.n++; if (this.n % CHECK === 0) this.hs = [this.n, ses.sim.hash()]; }
  advance(dt, ses) {
    const S = ses.sim.S; if (S.paused) { if (this.q.length) this.exec(ses); this.acc = 0; } else { this.acc = min(this.acc + dt * TPS * S.speed * this.room.zug(), 8); let k = 0; const t = now(); while (this.acc >= 1 && !S.paused) { this.acc--; this.exec(ses); if (++k > 1 && now() - t > 24) { this.acc = min(this.acc, 1); break; } } }
    this.flush();
  }
  flush(force) {
    const t = now(), d = t - this.last; if (!force && !(this.log.length && d > 60) && !(this.n > this.sent && d > EVERY) && d < IDLE) return; this.last = t; this.sent = this.n; this.seq++; const k = key(this.seq), o = { e: this.e, q: this.seq, a: this.n }; if (this.log.length) o.c = this.log; if (this.hs) { o.h = this.hs; this.hs = null; } this.log = []; this.room.takt(this.seq, 'turns/' + k, JSON.stringify(o));
  }
  close() { /* der Raum räumt auf */ }
}

export class GuestDriver {
  constructor(room, e, n, q) { Object.assign(this, { room, e, n, seq: q, to: n, cm: new Map(), hs: new Map(), acc: 0, last: now() }); }
  get frac() { return min(1, this.acc); }
  send(c) { const { p, ...o } = c; void p; this.room.net.push(this.room.path + '/cmds', JSON.stringify(o)).catch(() => {}); }
  turn(o) { if (o.e !== this.e || o.q <= this.seq) return; if (o.q !== this.seq + 1) { this.room.want(); return; } this.seq = o.q; this.to = o.a; this.last = now(); if (o.c) for (const [i, c] of o.c) this.cm.set(i, c); if (o.h) this.hs.set(o.h[0], o.h[1]); }
  /** Rückstand in Sekunden */
  behind(S) { return (this.to - this.n) / (TPS * S.speed); }
  advance(dt, ses) {
    let S = ses.sim.S; const b = this.behind(S), f = b > 1.6 ? min(10, b * 2) : max(0.6, min(1.5, 1 + (b - 0.32) * 0.9)), t = now(); this.acc += dt * TPS * S.speed * f; if (S.paused) this.acc = max(this.acc, 1); let k = 0;
    while (this.acc >= 1 && this.n < this.to) { this.acc--; const c = this.cm.get(this.n); if (c) this.cm.delete(this.n); ses.step(c); S = ses.sim.S; this.n++; const h = this.hs.get(this.n); if (h !== undefined) { this.hs.delete(this.n); if (h !== ses.sim.hash()) { this.room.want(1); return; } } if (S.paused) this.acc = max(this.acc, 1); if (++k > 2 && now() - t > (b > 1.6 ? 40 : 22)) break; }
    if (this.n >= this.to) this.acc = min(this.acc, 0.999); else this.acc = min(this.acc, 6);
  }
  close() { /* der Raum räumt auf */ }
}

/** Leitung des Gastgebers zu einem Gast: der Raum mit dessen Platz und wie weit das Gerät dort ist */
class Leitung {
  constructor(code, sitz) { Object.assign(this, { sitz, path: 'rooms/' + (sitz > 1 ? platz(code, sitz) : code), off: [], keys: [], ackN: 0, ackAt: now(), seenW: 0, i: 0, txt: '' }); } // i = Nummer im Spiel, 0 = spielt nicht mit
}

export class Room {
  /** me = Platz im Raum: 0 eröffnet, 1 bis 3 kommen dazu */
  constructor(app, net, code, me) { Object.assign(this, { app, net, code, me, feld: me ? 1 : 0, idx: me ? 1 : 0, fremd: code.startsWith(SUCHE), wunsch: 'egal', kw: 0, gespielt: 0, gast: '', path: 'rooms/' + (me > 1 ? platz(code, me) : code), p: Array(PLAETZE).fill(null), sitze: [0, 1], set: { m: 'wiese', d: 'mittel' }, st: 'lobby', off: [], ses: null, up_: true, w: 0, ackT: 0, wegT: {}, wegS: '', fehlen: [], sig: '', drv: null, onLobby: null, live: true, closed: false }); if (this.fremd) this.set.d = 'suche'; this.l = me ? [] : [new Leitung(code, 1)]; }
  put(p, v, l = this) { return this.net.set(l.path + '/' + p, v).catch(e => this.fail(e)); }
  up(o, l = this) { return this.net.up(l.path, o).catch(e => this.fail(e)); }
  fail(e) { if (!this.closed) console.warn('Raum:', e && (e.code || e.message)); }
  self() { const p = store.p; return { n: (p.name || NAMEN[this.me]).slice(0, 14), pk: JSON.stringify(vorteile()), r: rankOf(p.xp), m: kartenStand() + packe(p) + (this.fremd ? ',w' + this.wunsch : ''), on: true, rdy: 0 }; } // Feld m: je Karte ein Zeichen, dahinter Kuchen und Skins (,v), bei der Spielersuche die Wünsche (,w und ,k). Mehr Felder erlauben die Datenbankregeln nicht
  /** Plätze, auf denen gerade jemand sitzt */
  get da_() { return this.p.map((p, i) => (p ? i : -1)).filter(i => i >= 0); }
  get voll() { return this.fremd ? this.da_.length > 1 : this.da_.length >= PLAETZE; }

  static async create(app, net) {
    const old = remembered(); if (old && old.me === 0) await timeout(Promise.all((old.code.startsWith(SUCHE) ? [1] : [1, 2, 3]).map(s => net.del('rooms/' + platz(old.code, s)).catch(() => {}))), 3000).catch(() => {}); // eigenen alten Raum samt Nebenräumen aufräumen
    const frei = async c => { try { const o = await net.get('rooms/' + c); return !o || o.host === net.uid || o.t < Date.now() - 432e5; } catch (e) { if (zu(e)) return false; throw e; } };
    for (let i = 0; i < 8; i++) { let code = ''; for (let j = 0; j < 4; j++) code += ABC[Math.floor(Math.random() * ABC.length)]; if (code.startsWith(SUCHE) || !(await Promise.all([2, 3].map(s => frei(platz(code, s))))).every(Boolean)) continue; const r = new Room(app, net, code, 0); try { await timeout(net.set(r.path, { host: net.uid, t: net.now(), v: VERSION, st: 'lobby', set: r.set, p: { 0: r.self() } })); r.listen(); remember({ code, me: 0 }); return r; } catch (e) { if (e.code === 'zeit') throw e; } } throw new Error('kein freier Raum');
  }
  /** Dazusetzen: erst der Raum mit diesem Code, ist er besetzt, die Nebenräume. Eigene Plätze zuerst, dann freie, dann solche, deren Gast die Verbindung verloren hat */
  static async join(app, net, code) {
    const lies1 = async s => { try { return { s, o: await net.get('rooms/' + platz(code, s)) }; } catch (e) { if (zu(e)) return { s, voll: 1 }; throw e; } }, fremd = code.startsWith(SUCHE); let wart = 0;
    for (let mal = 0; mal < 9; mal++) {
      const a = await lies1(1), o = a.o; if (!a.voll) { if (!o || !o.host) throw fehler('weg'); const l = liste(o); if (l && l.h !== code) throw fehler('weg'); /* ein Nebenraum: Dessen Code kennt niemand, da hat sich jemand vertippt */ if (o.v !== VERSION) throw fehler('fassung'); if (o.host === net.uid) { const r = new Room(app, net, code, 0); await r.back(o); return r; } }
      const mein = x => x.o.guest === net.uid, frei = x => !x.o.guest && x.o.st !== 'spiel', fort = x => x.o.guest && x.o.p && x.o.p[1] && x.o.p[1].on === false, ich = store.p.name.trim().slice(0, 14), alt = x => fort(x) && ich && x.o.p[1].n === ich; // alt: dieselbe Person mit einem anderen Gerät
      let w = !a.voll && (mein(a) || frei(a) || fremd) ? a : null, alle = 1; if (!w && !fremd) { const n = await Promise.all([lies1(2), lies1(3)]), l = n.filter(x => x.o && x.o.host && x.o.v === VERSION && (liste(x.o) || {}).h === code); alle = n.every(x => x.voll || x.o); if (!a.voll) l.unshift(a); w = l.find(mein) || l.find(alt) || l.find(frei) || l.find(fort); }
      if (!w) { if (alle || wart++ > 2) break; await new Promise(f => setTimeout(f, 700)); continue; } // Der nächste Nebenraum entsteht erst, wenn alle anderen Plätze besetzt sind: kurz warten
      const r = new Room(app, net, code, w.s); r.rejoin = w.o.st === 'spiel'; try { await timeout(net.set(r.path + '/guest', net.uid)); } catch (e) { if (e.code === 'zeit') throw e; continue; } // jemand war schneller
      await r.put('p/1', r.self()); r.listen(); remember({ code, me: w.s }); return r;
    } throw fehler('voll');
  }
  /** Gastgeber kommt nach Neuladen zurück: letzter gesicherter Stand wird neuer Startpunkt für alle */
  async back(o) {
    this.set = o.set || this.set; if (this.mode.r && o.st !== 'spiel') { this.set = { m: this.set.m, d: this.mode.d }; await this.put('set', this.set); } // das gewählte gespeicherte Spiel kennt nach einem Neuladen niemand mehr
    const n = this.net, sv = store.loadCoop(), ich = this.self(), spiel = o.st === 'spiel' && sv && sv.code === this.code; if (!this.fremd) for (const s of [2, 3]) { const l = new Leitung(this.code, s), x = await n.get(l.path).catch(() => null); if (!x || x.host !== n.uid) continue; if (!x.guest || !(x.p && x.p[1] && x.p[1].n)) { n.del(l.path).catch(() => {}); continue; } this.l.push(l); this.p[s] = x.p[1]; }
    await Promise.all(this.l.map(l => this.put('p/0', ich, l))); remember({ code: this.code, me: 0 }); if (spiel) { this.p[0] = o.p && o.p[0]; this.p[1] = o.p && o.p[1] && o.p[1].n ? o.p[1] : null; this.listen(); await this.launch(sv.S, sv.sitze || [0, 1]); } else { if (o.st !== 'lobby') await Promise.all(this.l.map(l => this.up({ st: 'lobby', set: this.set }, l))); this.listen(); }
  }

  /** Was die Datenbank tun soll, wenn die Verbindung abreißt: Im Spiel gilt man als abwesend und kann zurückkommen. Wer über die Suche hier ist und noch nicht spielt, gibt seinen Platz sofort frei */
  wache(l = null) {
    const n = this.net, leise = p => Promise.resolve(p).catch(() => {}), wo = l ? [l] : this.me ? [this] : this.l; if (this.closed) return; if (this.fremd && (this.me || this.ses)) leise(n.ungone(this.path)); // Alte Aufträge für diesen Raum zuerst weg: Einer für den ganzen Raum verschluckt sonst spätere für den Platz darin. Der Gastgeber vor dem Spiel überschreibt ihn einfach, so gilt immer einer
    if (this.fremd && !this.ses) leise(this.me ? n.goneUp(this.path, { 'p/1': null, guest: null }) : n.gone(this.path, null)); else for (const x of wo) leise(n.gone(`${x.path}/p/${this.feld}/on`, false));
  }
  da(l = null) { if (this.up_ && !this.closed) for (const x of l ? [l] : this.me ? [this] : this.l) this.net.set(`${x.path}/p/${this.feld}/on`, true).catch(() => {}); }
  listen() {
    const n = this.net, on = (p, f) => this.off.push(n.on(this.path + '/' + p, f, () => this.entzogen())), rein = v => { if (v && this.fremd) v.n = sauber(v.n, 'Krümel'); return v; };
    const ich = v => { if (v && v.on === false && this.live) { v.on = true; this.da(); } }; // Nach einem Netzwechsel meldet die alte Verbindung einen manchmal erst spät ab, obwohl man längst wieder da ist
    this.off.push(n.link(c => { this.up_ = c; if (c && !this.closed) { this.wache(); this.da(); } }));
    on('p/0', v => { this.p[0] = rein(v); if (!v && this.me) this.lost(); if (!this.me) ich(v); this.changed(); }); if (this.me) on('p/1', v => { if (v && !v.n) v = null; this.p[this.me] = rein(v); ich(v); if (!v && (this.fremd ? !this.ses && (this.drin || !this.rejoin) : this.drin)) { this.ausgeladen = 1; return this.lost(); } if (v) this.drin = 1; this.changed(); }); if (this.fremd && !this.me) on('guest', v => { this.gast = v || ''; this.changed(); }); on('set', v => { if (v) this.set = v; this.changed(); }); on('st', v => { this.st = v; if (v === null) return this.lost(); if (v === 'lobby' && this.me && this.ses && this.ses.over) this.ses.roomBack(); this.changed(); });
    if (!this.me) for (const l of this.l) this.hoere(l); else { on('snap', v => this.snapped(v)); this.off.push(n.onAdd(this.path + '/turns', v => { try { const t = JSON.parse(v); if (this.drv && this.drv.e === t.e) this.drv.turn(t); else (this.early = this.early || []).push(t); if (this.early && this.early.length > 400) this.early.shift(); } catch (e) { /* kaputtes Paket */ } })); }
  }
  // ---------- Gastgeber: Leitungen zu den Gästen ----------
  hoere(l) {
    const n = this.net, on = (p, f) => l.off.push(n.on(l.path + '/' + p, f)); l.hoert = 1; if (l.sitz > 1) { this.wache(l); on('p/0/on', v => { if (v === false && this.live) this.da(l); }); }
    on('p/1', v => this.kam(l, v && v.n ? v : null)); on('ack', v => this.acked(v, l)); l.off.push(n.onAdd(l.path + '/cmds', (v, k) => { n.del(`${l.path}/cmds/${k}`).catch(() => {}); if (!this.drv || !this.ses || !l.i) return; try { const c = JSON.parse(v); if (c && typeof c.k === 'string') { c.p = l.i; this.drv.send(c); } } catch (e) { /* kaputter Befehl */ } }));
  }
  /** Auf dem Platz am anderen Ende hat sich etwas getan */
  kam(l, v) {
    const s = l.sitz; if (v && this.fremd) v.n = sauber(v.n, 'Krümel'); this.p[s] = v; if (this.ses || this.starting) { if (!v && l.i && this.ses) return this.gegangen(l); if (v && !l.i) return this.raeume(l); /* zu spät: Das Spiel läuft schon ohne ihn */ }
    if (v && s === 1) this.gewuenscht(v); if (!v && s === 1) this.kw = 0; this.changed(); this.maybe();
  }
  /** wer gerade mitspielt */
  get dabei() { return this.l.filter(l => l.i); }
  /** Jemand hat das Spiel ausdrücklich verlassen. Die übrigen spielen weiter, der Letzte allein */
  gegangen(l) { if (this.dabei.length < 2) { this.lost(); this.schliesse(); return; } this.drv.send({ k: 'leave', p: l.i }); this.raeume(l); }
  /** Weiterspielen ohne jemanden, der nicht zurückkommt */
  ohne(s) { const l = this.dabei.find(l => l.sitz === s); if (l && this.dabei.length > 1) this.gegangen(l); }
  /** Platz frei machen: Ein Nebenraum verschwindet, der erste bleibt, denn sein Code gilt für alle */
  raeume(l) { this.p[l.sitz] = null; l.i = 0; l.keys = []; l.txt = ''; delete this.wegT[l.sitz]; if (l.sitz > 1) { this.kappe(l); this.net.del(l.path).catch(() => {}); } else this.up({ 'p/1': null, guest: null, turns: null, cmds: null, ack: null, snap: null }); this.changed(); }
  /** Vor dem Spiel: jemanden hinaussetzen, der die Verbindung verloren hat */
  wirf(s) { const l = this.l.find(l => l.sitz === s); if (l && !this.ses && !this.starting) this.raeume(l); }
  kappe(l) { for (const f of l.off) f(); l.off = []; this.l = this.l.filter(x => x !== l); Promise.resolve(this.net.ungone(`${l.path}/p/0/on`)).catch(() => {}); }
  schliesse() { for (const l of this.l) this.net.del(l.path).catch(() => {}); }
  /** Solange noch jemand dazukommen kann, steht immer ein freier Platz bereit */
  nachlegen() {
    if (this.me || this.fremd || this.ses || this.starting || this.closed || this.st !== 'lobby' || !this.p[0] || this.legt || !this.l[0].hoert || this.l.length >= PLAETZE - 1 || !this.l.every(l => this.p[l.sitz])) return; const s = [2, 3].find(s => !this.l.some(l => l.sitz === s)), l = new Leitung(this.code, s), n = this.net; this.legt = 1; this.l.push(l);
    timeout(n.set(l.path, { host: n.uid, t: n.now(), v: VERSION, st: 'lobby', set: this.set, p: { 0: { ...this.p[0], on: true } }, snap: { l: l.txt = this.liste(l) } })).then(() => { this.legt = 0; if (this.closed || !this.l.includes(l)) return n.del(l.path); this.hoere(l); this.changed(); }).catch(e => { this.fail(e); this.l = this.l.filter(x => x !== l); setTimeout(() => { this.legt = 0; this.changed(); }, 5000); });
  }
  /** Wer ist da? h = Code zum Weitersagen, s = welcher Platz welche Nummer im Spiel hat */
  liste() { return JSON.stringify({ h: this.code, s: this.sitze, p: this.p.map((p, i) => p && { n: p.n, r: p.r, m: p.m, rdy: p.rdy, on: p.on !== false && !this.fehlen.includes(i) }) }); }
  verbreite() { if (this.me || this.closed || this.fremd || !this.p[0]) return; const t = this.liste(), viele = this.da_.length > 2; for (const l of this.l) if (l.hoert && (viele || l.txt || l.sitz > 1) && l.txt !== t && this.p[l.sitz]) { l.txt = t; this.put('snap/l', t, l); } } // zu zweit sieht jeder den anderen auch so
  /** Paket an alle, die mitspielen */
  takt(q, p, t) { for (const l of this.dabei) { l.keys.push(q); this.put(p, t, l); } }

  /** Gast vor dem Spiel: Auf meinem Platz sitzt längst jemand anderes, die Datenbank zeigt mir den Raum nicht mehr */
  entzogen() { if (!this.fremd || !this.me || this.ses || this.rejoin || this.closed) return; this.ausgeladen = 1; this.lost(); }
  /** Kuchen und Skins der Person mit Nummer i im Spiel, so wie sie im Raum stehen */
  aussehen(i) { const p = this.p[this.sitze[i]]; return lies(p && p.m); }
  /** Stand einer Person auf einer Karte, siehe kartenStand() */
  stand(i, m) { const p = this.p[i]; return p ? parseInt(String(p.m || '').split(',')[0][MAP_ORDER.indexOf(m)] || 0, 32) || 0 : 0; }
  /** geschaffte unter Leicht, Mittel und Schwer als Liste aus 0 und 1 */
  geschafft(i, m) { const x = this.stand(i, m); return STUFE3.map((_, j) => x >> (j + 1) & 1); }
  /** Albtraum und Kuchendämmerung gibt es zusammen nur, wenn alle sie auf dieser Karte freigeschaltet haben */
  darf(m, d) { return !HART.includes(d) || this.p.every((p, i) => !p || this.stand(i, m) & 16); }
  /** Wer dazukommt, hat sie vielleicht noch nicht: dann stellt der Gastgeber auf Schwer. Gespeicherte Spiele gehen trotzdem weiter */
  strenge() { if (this.me || this.ses || this.starting || this.closed || this.st !== 'lobby' || this.darf(this.set.m, this.set.d)) return; this.choose(this.set.m, this.set.d); }
  changed() { this.strenge(); this.nachlegen(); this.verbreite(); if (this.onLobby && !this.ses) this.onLobby(); }
  ready(v) { const p = this.p[this.me]; if (p) p.rdy = v; if (this.me) this.put('p/1/rdy', v); else for (const l of this.l) this.put('p/0/rdy', v, l); this.changed(); if (this.me === 0) this.maybe(); }
  /** gespeichertes Spiel zusammen weiterspielen: Der Raum zeigt Karte und Runde, los geht es, wenn alle bereit sind */
  pick(o) { this.choose(o.S.map, `${o.S.diff}@${o.S.round}`); this.saved = o; this.changed(); }
  /** Das gewählte gespeicherte Spiel hat weniger Plätze, als Leute im Raum sind */
  get zuviele() { return this.saved && this.da_.length > plaetze(this.saved.S) ? plaetze(this.saved.S) : 0; }
  /** Schwierigkeit und, bei einem gespeicherten Spiel, die Runde */
  get mode() { const [d, r] = String(this.set.d).split('@'); return { d, r: +r || 0 }; }
  choose(m, d) { if (!this.darf(m, d)) { if (this.onZu) this.onZu(d); d = 'schwer'; } this.saved = null; this.set = { m, d }; for (const l of this.l) this.up(this.p[l.sitz] ? { set: this.set, 'p/0/rdy': 0, 'p/1/rdy': 0 } : { set: this.set, 'p/0/rdy': 0 }, l); if (this.p[0]) this.p[0].rdy = 0; this.changed(); }
  /** Karten, die mindestens einer im Raum offen hat */
  maps() { return new Set(MAP_ORDER.filter(k => this.p.some((_, i) => this.stand(i, k) & 1))); }
  // ---------- Spielersuche: beide dürfen Karte und Schwierigkeit ändern ----------
  /** Der Gastgeber stellt gleich um, der Gast hängt seinen Vorschlag an Feld m an */
  schlageVor(m, d) { if (this.me === 0) return this.choose(m, d); const p = this.p[1]; if (p) this.put('p/1/m', p.m = `${p.m.split(',k')[0]},k${++this.kw}:${m}.${d}`); }
  gewuenscht(v) { const x = this.fremd && this.st === 'lobby' && !this.ses && /,k(\d+):(\w+)\.(\w+)$/.exec(v.m || ''); if (!x || +x[1] === this.kw) return; this.kw = +x[1]; if (DIFFS[x[3]] && this.maps().has(x[2])) this.choose(x[2], x[3]); }
  /** gewünschte Schwierigkeit: 'egal' oder ein Schlüssel aus DIFFS */
  wunschVon(i) { const x = this.p[i] && /,w(\w+)/.exec(this.p[i].m || ''); return x && DIFFS[x[1]] ? x[1] : 'egal'; }
  /** Spielersuche: Platz des Gastes wieder frei machen */
  raus() { this.p[1] = null; this.gast = ''; this.kw = 0; this.set = { m: 'wiese', d: 'suche' }; if (this.p[0]) this.p[0].rdy = 0; this.up({ 'p/1': null, guest: null, set: this.set, 'p/0/rdy': 0 }); }
  /** Los geht es, sobald alle bereit sind, die im Raum sitzen. Nummer im Spiel ist die Reihenfolge der besetzten Plätze */
  maybe() {
    const s = this.da_, P = s.map(i => this.p[i]); if (this.me || this.ses || this.starting || this.closed || this.st !== 'lobby' || !this.p[0] || P.length < 2 || !P.every((p, i) => p.rdy && (!i || p.on)) || this.zuviele) return; this.starting = 1; const pk = p => { try { return JSON.parse(p.pk) || {}; } catch (e) { return {}; } };
    this.launch(this.saved ? duoStart(this.saved, ...P.map(p => p.n)) : newGame({ map: this.set.m, diff: this.mode.d, seed: (Math.random() * 2 ** 31) | 0, fremd: this.fremd, players: P.map(p => ({ name: p.n, pk: pk(p) })) }), s).finally(() => { this.starting = 0; });
  }
  /** Gastgeber: Spielstand als neuen Startpunkt veröffentlichen und loslegen. sitze[i] = Platz der Person mit Nummer i im Spiel */
  async launch(S, sitze) {
    const e = Math.random().toString(36).slice(2, 9), d = this.drv = new HostDriver(this, e), n = this.net; this.w = 0; this.sitze = sitze; for (const l of [...this.l]) { Object.assign(l, { i: sitze.length > 2 && !this.p[l.sitz] ? 0 : Math.max(0, sitze.indexOf(l.sitz)), keys: [], seenW: 0, ackN: 0, ackAt: now() }); if (!l.i && l.sitz > 1) { this.kappe(l); n.del(l.path).catch(() => {}); } } const s = JSON.stringify(S), t = this.liste(); store.saveCoop({ code: this.code, S, sitze });
    await Promise.all(this.l.map(l => { const o = { turns: null, cmds: null, ack: null, snap: l.i ? this.stand_(l, { e, n: 0, q: 0, s }, t) : null, st: 'spiel', t: n.now(), 'p/0/rdy': 0 }; if (l.i) o['p/1/rdy'] = 0; return this.up(o, l); })); if (this.closed) return; this.begin(S, d);
    S.pl.forEach((p, i) => { if (i && !p.gone && !this.dabei.some(l => l.i === i)) d.send({ k: 'leave', p: i }); }); if (sitze.length > 2) for (const l of this.dabei) if (!this.p[l.sitz]) this.gegangen(l); if (!this.dabei.length) { this.lost(); this.schliesse(); } // Plätze eines gespeicherten Spiels, für die niemand da ist, und wer inzwischen gegangen ist
  }
  /** Spielstand für eine Leitung, mit der Nummer des Gastes und der Liste aller, sobald mehr als zwei mitspielen */
  stand_(l, o, t = this.liste()) { if (l.i > 1) o.i = l.i; if (this.sitze.length > 2 || l.sitz > 1 || l.txt) o.l = l.txt = t; return o; }
  begin(S, drv) { if (!S.tick) { store.p.st.games++; store.p.st.coop++; if (this.fremd) store.p.st.fremd++; } this.drv = drv; this.app.net = this; this.app.begin({ S, me: this.idx, drv, link: this }); this.ses = this.app.ses; if (this.fremd) { this.gespielt = 1; this.wache(); remember({ code: this.code, me: this.me }); if (this.onStart) this.onStart(); } if (S.paused === 1) drv.send({ k: 'pause', p: this.idx, v: 0 }); /* wer (wieder) einsteigt, hebt die Pause auf */ }
  acked(v, l) { const d = this.drv; if (!v || !d || v.e !== d.e) return; l.ackN = v.n; l.ackAt = now(); this.prune(l, v.q); if (v.w > l.seenW && this.ses) { l.seenW = v.w; this.put('snap', this.stand_(l, { e: d.e, n: d.n, q: d.seq, w: v.w, s: this.ses.sim.serialize() }), l); if (d.log.length) d.flush(1); } }
  /** alles, was der Gast bestätigt hat, wieder aus dem Speicher nehmen */
  prune(l, q) { const o = {}; let n = 0; while (l.keys.length && l.keys[0] <= q) { o['turns/' + key(l.keys.shift())] = null; n++; } if (n) this.up(o, l); }
  // ---------- Gast ----------
  /** vollen Spielstand anfordern (nach Lücke, Abweichung oder Wiedereinstieg) */
  want(desync) { if (this.wait && now() - this.wait < 4000) return; this.wait = now(); this.w = Math.max(this.w + 1, Math.floor(Date.now() / 1000)); if (desync) console.warn('Abweichung erkannt, Spielstand wird neu geladen'); this.sendAck(); }
  sendAck() { const d = this.drv; this.ackT = now(); if (d || this.w) this.put('ack', { e: d ? d.e : this.snapE || '', n: d ? d.n : 0, q: d ? d.seq : 0, w: this.w }); }
  /** Liste aller im Raum: Mich selbst und den Gastgeber kenne ich genauer */
  gelistet(v) { const l = liste({ snap: v }); if (!l || v.l === this.lTxt) return; this.lTxt = v.l; if (Array.isArray(l.s)) this.sitze = l.s; l.p.slice(0, PLAETZE).forEach((p, i) => { if (i && i !== this.me) this.p[i] = p && p.n ? p : null; }); this.changed(); }
  snapped(v) {
    if (!v || this.closed) return; if (v.l) this.gelistet(v); if (!v.s) return; const sig = [v.e, v.n, v.q, v.w].join(); if (sig === this.sig) return; this.sig = sig; // nur die Liste ist neu
    this.snapE = v.e; const d = this.drv; if (this.rejoin) { this.rejoin = false; this.want(); return; } // Wiedereinstieg: erst einen aktuellen Stand anfordern
    if (d && d.e === v.e && !(this.wait && v.w === this.w)) return; if (!d && this.wait && v.w !== this.w && v.n) return; let S; try { S = JSON.parse(v.s); } catch (e) { return; } this.idx = v.i || 1; if (!okGame({ S, me: this.idx })) { console.warn('Unbrauchbarer Spielstand'); this.leave(); if (this.onGone && !(this.ses && !this.ses.dead)) this.onGone(); return; } if (this.fremd) S.pl.forEach((p, i) => { p.name = sauber(p.name, i ? 'Streusel' : 'Krümel'); }); this.wait = 0; const g = new GuestDriver(this, v.e, v.n, v.q), l = (this.early || []).filter(t => t.e === v.e).sort((a, b) => a.q - b.q); this.early = []; if (this.app.ses && this.ses) { this.drv = g; this.ses.swap(new Sim(S), g); } else this.begin(S, g); for (const t of l) g.turn(t); this.sendAck();
  }
  /** Gast sitzt schon im Raum, die anderen spielen aber noch (Freispiel): wieder einsteigen */
  again() { this.wait = 0; this.want(); }
  // ---------- laufend ----------
  /** Gastgeber: um wie viele Sekunden das langsamste Gerät hinterherhinkt. Bestätigt wird jede Sekunde, bis gut zwei sind also normal */
  lag(l = null) { const d = this.drv, S = this.ses && this.ses.sim.S; return d && S ? (l ? [l] : this.dabei).reduce((m, l) => max(m, (d.n - l.ackN) / (TPS * S.speed)), 0) : 0; }
  /** Kommt ein anderes Gerät beim schnellen Spielen nicht mit, läuft es für alle etwas langsamer statt stehen zu bleiben */
  zug() { const l = this.lag(); return l > 2.2 ? max(0.25, 1 - (l - 2.2) / 3) : 1; }
  /** Name der Person auf Platz s */
  nameVon(s) { const p = this.p[s]; return (p && p.n) || 'Dein Gegenüber'; }
  /** Wer rührt sich nicht? Der Gastgeber sieht alle, ein Gast nur den Gastgeber und in der Liste, wen dieser vermisst */
  stumm(S, d, t) {
    const l = []; if (this.me) { const o = this.p[0]; if (!this.up_ || !o || o.on === false || t - d.last > 6000) l.push(0); else for (const s of this.sitze) if (s && s !== this.me && this.p[s] && this.p[s].on === false) l.push(s); } else for (const x of this.dabei) { const p = this.p[x.sitz]; if (!this.up_ || !p || p.on === false || t - x.ackAt > 6000 || !S.paused && this.lag(x) > 6) l.push(x.sitz); } return l;
  }
  frame() {
    const s = this.ses, d = this.drv, t = now(); if (!s || !d || this.closed) return; const S = s.sim.S; if (this.me && t - this.ackT > 1000) this.sendAck(); if (s.over) { if (this.away) { this.away = false; this.fehlen = []; this.wegS = ''; s.away(false); this.verbreite(); } this.wegT = {}; return; }
    if (this.wait && t - this.wait > 5000) this.want(); const weg = this.stumm(S, d, t); for (const k in this.wegT) if (!weg.includes(+k)) delete this.wegT[k]; for (const k of weg) this.wegT[k] = this.wegT[k] || t;
    const f = weg.filter(k => t - this.wegT[k] > (this.me && k ? 0 : 1800)), k = f.join(); if (k === this.wegS) return; this.wegS = k; this.fehlen = f; const a = f.length > 0; this.away = a; if (a && !this.me && !S.paused) { d.send({ k: 'pause', p: 0, v: 1 }); this.auto = 1; } s.away(a); if (!a && this.auto) { this.auto = 0; d.send({ k: 'pause', p: 0, v: 0 }); } this.verbreite();
  }
  /** Raum wurde geschlossen oder der andere ist ausdrücklich gegangen */
  lost() { if (this.closed) return; const s = this.ses; this.shut(); if (s && !s.dead) s.mateLeft(); else if (this.onGone) this.onGone(); }
  shut() { this.closed = true; this.live = false; for (const f of this.off) f(); this.off = []; for (const l of this.l) { for (const f of l.off) f(); l.off = []; } forget(); store.dropCoop(); if (this.app.net === this) this.app.net = null; }
  /** aufhören: Gastgeber schließt den Raum, Gast gibt seinen Platz frei. Bei der Spielersuche bleibt stehen, was wache() hinterlegt hat: Reißt die Verbindung gerade jetzt ab, räumt die Datenbank trotzdem auf. Räume und Plätze anderer trifft das nicht, das verbieten die Regeln */
  leave() { if (this.closed) return; const n = this.net; if (!this.fremd) for (const l of this.me ? [this] : this.l) Promise.resolve(n.ungone(`${l.path}/p/${this.feld}/on`)).catch(() => {}); this.shut(); if (this.me === 0) this.schliesse(); else if (this.fremd) n.up(this.path, { 'p/1': null, guest: null }).catch(() => {}); else n.set(`${this.path}/p/1`, null).then(() => n.del(`${this.path}/guest`)).catch(() => {}); }
  /** nach dem Spiel gemeinsam zurück in den Raum */
  lobby() {
    Object.assign(this, { ses: null, drv: null, away: false, wegT: {}, wegS: '', fehlen: [], early: [], wait: 0, auto: 0 }); store.dropCoop(); if (this.fremd) { forget(); this.wache(); } const ich = this.self(); if (this.me) return void this.put('p/1', ich); // neue Ränge, Karten und Medaillen gelten sofort
    this.p[0] = { ...ich }; for (const l of this.l) { l.i = 0; l.txt = ''; this.up({ st: 'lobby', snap: null, turns: null, cmds: null, ack: null, 'p/0': ich }, l); }
  }
}
