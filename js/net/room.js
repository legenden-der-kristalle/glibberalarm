// Ein Raum für zwei. Der Gastgeber rechnet und gibt den Takt vor, der Gast spielt dieselben Schritte nach.
// Übertragen werden nur Befehle, nicht das Spielfeld. Regelmäßige Prüfsummen decken Abweichungen auf, dann kommt ein voller Spielstand.
import { TPS, Sim, newGame } from '../sim/sim.js';
import { VERSION } from '../version.js';
import { store, rankOf, vorteile, kartenStand, okGame, HART, STUFE3 } from '../app/store.js';
import { MAP_ORDER } from '../data/maps.js';
import { DIFFS } from '../data/rounds.js';
import { timeout } from './transport.js';
import { duoStart } from '../app/abgleich.js';
import { packe, lies } from '../app/vitrine.js';

const { min, max } = Math, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ', now = () => performance.now(), key = n => String(n).padStart(8, '0'), HERE = 'glibber.raum';
const EVERY = 150, IDLE = 1000, CHECK = 150; // ms zwischen Paketen, ms im Leerlauf, Schritte zwischen Prüfsummen
/** So beginnen die Codes der Räume, die über die Spielersuche entstehen, siehe suche.js. Von Hand eröffnete Räume fangen nie so an */
export const SUCHE = 'QX';
/** Namen von Fremden: nur Buchstaben, Ziffern und einfache Zeichen */
export const sauber = (n, sonst = 'Streusel') => String(n || '').replace(/[^\p{L}\p{N} .,!?'_-]/gu, '').trim().slice(0, 14) || sonst;
export const remembered = () => { try { const o = JSON.parse(localStorage.getItem(HERE)); return o && Date.now() - o.t < 11 * 36e5 ? o : null; } catch (e) { return null; } };
export const forget = () => { try { localStorage.removeItem(HERE); } catch (e) { /* egal */ } };
const remember = o => { try { localStorage.setItem(HERE, JSON.stringify({ ...o, t: Date.now() })); } catch (e) { /* egal */ } };

export class HostDriver {
  constructor(room, e) { Object.assign(this, { room, e, n: 0, q: [], seq: 0, acc: 0, log: [], hs: null, sent: 0, last: 0, keys: [] }); }
  get frac() { return min(1, this.acc); }
  send(c) { this.q.push(c); }
  exec(ses) { const c = this.q.length ? this.q.splice(0) : null; if (c) this.log.push([this.n, c]); ses.step(c); this.n++; if (this.n % CHECK === 0) this.hs = [this.n, ses.sim.hash()]; }
  advance(dt, ses) {
    const S = ses.sim.S; if (S.paused) { if (this.q.length) this.exec(ses); this.acc = 0; } else { this.acc = min(this.acc + dt * TPS * S.speed * this.room.zug(), 8); let k = 0; const t = now(); while (this.acc >= 1 && !S.paused) { this.acc--; this.exec(ses); if (++k > 1 && now() - t > 24) { this.acc = min(this.acc, 1); break; } } }
    this.flush();
  }
  flush(force) {
    const t = now(), d = t - this.last; if (!force && !(this.log.length && d > 60) && !(this.n > this.sent && d > EVERY) && d < IDLE) return; this.last = t; this.sent = this.n; this.seq++; const k = key(this.seq), o = { e: this.e, q: this.seq, a: this.n }; if (this.log.length) o.c = this.log; if (this.hs) { o.h = this.hs; this.hs = null; } this.log = []; this.keys.push(this.seq); this.room.put('turns/' + k, JSON.stringify(o));
  }
  /** alles, was der Gast bestätigt hat, wieder aus dem Speicher nehmen */
  prune(q) { const o = {}; let n = 0; while (this.keys.length && this.keys[0] <= q) { o['turns/' + key(this.keys.shift())] = null; n++; } if (n) this.room.up(o); }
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

export class Room {
  constructor(app, net, code, me) { Object.assign(this, { app, net, code, me, fremd: code.startsWith(SUCHE), wunsch: 'egal', kw: 0, gespielt: 0, gast: '', path: 'rooms/' + code, p: [null, null], set: { m: 'wiese', d: 'mittel' }, st: 'lobby', off: [], ses: null, up_: true, w: 0, ackT: 0, awayT: 0, drv: null, onLobby: null, live: true, closed: false }); if (this.fremd) this.set.d = 'suche'; }
  put(p, v) { return this.net.set(this.path + '/' + p, v).catch(e => this.fail(e)); }
  up(o) { return this.net.up(this.path, o).catch(e => this.fail(e)); }
  fail(e) { if (!this.closed) console.warn('Raum:', e && (e.code || e.message)); }
  self() { const p = store.p; return { n: (p.name || (this.me ? 'Streusel' : 'Krümel')).slice(0, 14), pk: JSON.stringify(vorteile()), r: rankOf(p.xp), m: kartenStand() + packe(p) + (this.fremd ? ',w' + this.wunsch : ''), on: true, rdy: 0 }; } // Feld m: je Karte ein Zeichen, dahinter Kuchen und Skins (,v), bei der Spielersuche die Wünsche (,w und ,k). Mehr Felder erlauben die Datenbankregeln nicht

  static async create(app, net) {
    const old = remembered(); if (old && old.me === 0) await timeout(net.del('rooms/' + old.code), 3000).catch(() => {}); // eigenen alten Raum aufräumen
    for (let i = 0; i < 8; i++) { let code = ''; for (let j = 0; j < 4; j++) code += ABC[Math.floor(Math.random() * ABC.length)]; if (code.startsWith(SUCHE)) continue; const r = new Room(app, net, code, 0); try { await timeout(net.set(r.path, { host: net.uid, t: net.now(), v: VERSION, st: 'lobby', set: r.set, p: { 0: r.self() } })); r.listen(); remember({ code, me: 0 }); return r; } catch (e) { if (e.code === 'zeit') throw e; } } throw new Error('kein freier Raum');
  }
  static async join(app, net, code) {
    let o; try { o = await net.get('rooms/' + code); } catch (e) { throw e.code === 'zeit' ? e : Object.assign(new Error('voll'), { code: 'voll' }); } if (!o || !o.host) throw Object.assign(new Error('weg'), { code: 'weg' }); if (o.v !== VERSION) throw Object.assign(new Error('fassung'), { code: 'fassung' });
    if (o.host === net.uid) { const r = new Room(app, net, code, 0); await r.back(o); return r; } const r = new Room(app, net, code, 1); r.rejoin = o.st === 'spiel'; try { await timeout(net.set(r.path + '/guest', net.uid)); } catch (e) { throw e.code === 'zeit' ? e : Object.assign(new Error('voll'), { code: 'voll' }); }
    await r.put('p/1', r.self()); r.listen(); remember({ code, me: 1 }); return r;
  }
  /** Gastgeber kommt nach Neuladen zurück: letzter gesicherter Stand wird neuer Startpunkt für beide */
  async back(o) { this.set = o.set || this.set; if (this.mode.r && o.st !== 'spiel') { this.set = { m: this.set.m, d: this.mode.d }; await this.put('set', this.set); } // das gewählte gespeicherte Spiel kennt nach einem Neuladen niemand mehr
    const sv = store.loadCoop(); await this.put('p/0', this.self()); remember({ code: this.code, me: 0 }); if (o.st === 'spiel' && sv && sv.code === this.code) { this.p = [o.p && o.p[0], o.p && o.p[1]]; this.listen(); await this.launch(sv.S); } else { if (o.st !== 'lobby') await this.put('st', 'lobby'); this.listen(); } }

  /** Was die Datenbank tun soll, wenn die Verbindung abreißt: Im Spiel gilt man als abwesend und kann zurückkommen. Wer über die Suche hier ist und noch nicht spielt, gibt seinen Platz sofort frei */
  wache() {
    const n = this.net, leise = p => Promise.resolve(p).catch(() => {}), mine = `${this.path}/p/${this.me}/on`; if (this.closed) return; if (this.fremd && (this.me || this.ses)) leise(n.ungone(this.path)); // Alte Aufträge für diesen Raum zuerst weg: Einer für den ganzen Raum verschluckt sonst spätere für den Platz darin. Der Gastgeber vor dem Spiel überschreibt ihn einfach, so gilt immer einer
    if (this.fremd && !this.ses) leise(this.me ? n.goneUp(this.path, { 'p/1': null, guest: null }) : n.gone(this.path, null)); else leise(n.gone(mine, false));
  }
  da() { if (this.up_ && !this.closed) this.net.set(`${this.path}/p/${this.me}/on`, true).catch(() => {}); }
  listen() {
    const n = this.net, on = (p, f) => this.off.push(n.on(this.path + '/' + p, f, () => this.entzogen())), o = 1 - this.me, rein = v => { if (v && this.fremd) v.n = sauber(v.n, 'Krümel'); return v; };
    const ich = v => { if (v && v.on === false && this.live) { v.on = true; this.da(); } }; // Nach einem Netzwechsel meldet die alte Verbindung einen manchmal erst spät ab, obwohl man längst wieder da ist
    this.off.push(n.link(c => { this.up_ = c; if (c && !this.closed) { this.wache(); this.da(); } }));
    on('p/0', v => { this.p[0] = rein(v); if (!v && this.me) this.lost(); if (!this.me) ich(v); this.changed(); }); on('p/1', v => { if (v && !v.n) v = null; this.p[1] = rein(v); if (this.me) { ich(v); if (!v && this.fremd && !this.ses && (this.drin || !this.rejoin)) { this.ausgeladen = 1; return this.lost(); } if (v) this.drin = 1; } if (!v && this.me === 0 && this.ses) { this.lost(); n.del(this.path).catch(() => {}); return; } if (v && !this.me) this.gewuenscht(v); if (!v && !this.me) this.kw = 0; this.changed(); if (this.me === 0) this.maybe(); }); if (this.fremd && !this.me) on('guest', v => { this.gast = v || ''; this.changed(); }); on('set', v => { if (v) this.set = v; this.changed(); }); on('st', v => { this.st = v; if (v === null) return this.lost(); if (v === 'lobby' && this.me && this.ses && this.ses.over) this.ses.roomBack(); this.changed(); });
    if (this.me === 0) { this.off.push(n.onAdd(this.path + '/cmds', (v, k) => { n.del(`${this.path}/cmds/${k}`).catch(() => {}); if (!this.drv || !this.ses) return; try { const c = JSON.parse(v); if (c && typeof c.k === 'string') { c.p = 1; this.drv.send(c); } } catch (e) { /* kaputter Befehl */ } })); on('ack', v => this.acked(v)); } else { on('snap', v => this.snapped(v)); this.off.push(n.onAdd(this.path + '/turns', v => { try { const t = JSON.parse(v); if (this.drv && this.drv.e === t.e) this.drv.turn(t); else (this.early = this.early || []).push(t); if (this.early && this.early.length > 400) this.early.shift(); } catch (e) { /* kaputtes Paket */ } })); }
    void o;
  }
  /** Gast vor dem Spiel: Auf meinem Platz sitzt längst jemand anderes, die Datenbank zeigt mir den Raum nicht mehr */
  entzogen() { if (!this.fremd || !this.me || this.ses || this.rejoin || this.closed) return; this.ausgeladen = 1; this.lost(); }
  /** Kuchen und Skins von Platz i, so wie sie im Raum stehen */
  aussehen(i) { return lies(this.p[i] && this.p[i].m); }
  /** Stand einer Person auf einer Karte, siehe kartenStand() */
  stand(i, m) { const p = this.p[i]; return p ? parseInt(String(p.m || '').split(',')[0][MAP_ORDER.indexOf(m)] || 0, 32) || 0 : 0; }
  /** geschaffte unter Leicht, Mittel und Schwer als Liste aus 0 und 1 */
  geschafft(i, m) { const x = this.stand(i, m); return STUFE3.map((_, j) => x >> (j + 1) & 1); }
  /** Albtraum und Kuchendämmerung gibt es zu zweit nur, wenn beide sie auf dieser Karte freigeschaltet haben */
  darf(m, d) { return !HART.includes(d) || this.p.every((p, i) => !p || this.stand(i, m) & 16); }
  /** Wer dazukommt, hat sie vielleicht noch nicht: dann stellt der Gastgeber auf Schwer. Gespeicherte Spiele gehen trotzdem weiter */
  strenge() { if (this.me || this.ses || this.starting || this.closed || this.st !== 'lobby' || this.darf(this.set.m, this.set.d)) return; this.choose(this.set.m, this.set.d); }
  changed() { this.strenge(); if (this.onLobby && !this.ses) this.onLobby(); }
  ready(v) { const p = this.p[this.me]; if (p) p.rdy = v; this.put(`p/${this.me}/rdy`, v); this.changed(); if (this.me === 0) this.maybe(); }
  /** gespeichertes Spiel zu zweit weiterspielen: Der Raum zeigt Karte und Runde, los geht es, wenn beide bereit sind */
  pick(o) { this.choose(o.S.map, `${o.S.diff}@${o.S.round}`); this.saved = o; }
  /** Schwierigkeit und, bei einem gespeicherten Spiel, die Runde */
  get mode() { const [d, r] = String(this.set.d).split('@'); return { d, r: +r || 0 }; }
  choose(m, d) { if (!this.darf(m, d)) { if (this.onZu) this.onZu(d); d = 'schwer'; } this.saved = null; this.set = { m, d }; this.up(this.p[1] ? { set: this.set, 'p/0/rdy': 0, 'p/1/rdy': 0 } : { set: this.set, 'p/0/rdy': 0 }); if (this.p[0]) this.p[0].rdy = 0; this.changed(); }
  /** Karten, die mindestens einer der beiden offen hat */
  maps() { return new Set(MAP_ORDER.filter(k => (this.stand(0, k) | this.stand(1, k)) & 1)); }
  // ---------- Spielersuche: beide dürfen Karte und Schwierigkeit ändern ----------
  /** Der Gastgeber stellt gleich um, der Gast hängt seinen Vorschlag an Feld m an */
  schlageVor(m, d) { if (this.me === 0) return this.choose(m, d); const p = this.p[1]; if (p) this.put('p/1/m', p.m = `${p.m.split(',k')[0]},k${++this.kw}:${m}.${d}`); }
  gewuenscht(v) { const x = this.fremd && this.st === 'lobby' && !this.ses && /,k(\d+):(\w+)\.(\w+)$/.exec(v.m || ''); if (!x || +x[1] === this.kw) return; this.kw = +x[1]; if (DIFFS[x[3]] && this.maps().has(x[2])) this.choose(x[2], x[3]); }
  /** gewünschte Schwierigkeit: 'egal' oder ein Schlüssel aus DIFFS */
  wunschVon(i) { const x = this.p[i] && /,w(\w+)/.exec(this.p[i].m || ''); return x && DIFFS[x[1]] ? x[1] : 'egal'; }
  /** Platz des Gastes wieder frei machen */
  raus() { this.p[1] = null; this.gast = ''; this.kw = 0; this.set = { m: 'wiese', d: 'suche' }; if (this.p[0]) this.p[0].rdy = 0; this.up({ 'p/1': null, guest: null, set: this.set, 'p/0/rdy': 0 }); }
  maybe() { const [a, b] = this.p; if (this.ses || this.starting || this.st !== 'lobby' || !a || !b || !a.rdy || !b.rdy || !b.on) return; this.starting = 1; const pk = p => { try { return JSON.parse(p.pk) || {}; } catch (e) { return {}; } }; this.launch(this.saved ? duoStart(this.saved, a.n, b.n) : newGame({ map: this.set.m, diff: this.mode.d, seed: (Math.random() * 2 ** 31) | 0, fremd: this.fremd, players: [{ name: a.n, pk: pk(a) }, { name: b.n, pk: pk(b) }] })).finally(() => { this.starting = 0; }); }
  /** Gastgeber: Spielstand als neuen Startpunkt veröffentlichen und loslegen */
  async launch(S) { const e = Math.random().toString(36).slice(2, 9), d = this.drv = new HostDriver(this, e); this.w = 0; this.seenW = 0; this.ackN = 0; this.ackAt = now(); store.saveCoop({ code: this.code, S }); await this.up({ turns: null, cmds: null, ack: null, snap: { e, n: 0, q: 0, s: JSON.stringify(S) }, st: 'spiel', t: this.net.now(), 'p/0/rdy': 0, 'p/1/rdy': 0 }); if (this.closed) return; this.begin(S, d); }
  begin(S, drv) { if (!S.tick) { store.p.st.games++; store.p.st.coop++; if (this.fremd) store.p.st.fremd++; } this.drv = drv; this.app.net = this; this.app.begin({ S, me: this.me, drv, link: this }); this.ses = this.app.ses; if (this.fremd) { this.gespielt = 1; this.wache(); remember({ code: this.code, me: this.me }); if (this.onStart) this.onStart(); } if (S.paused === 1) drv.send({ k: 'pause', p: this.me, v: 0 }); /* wer (wieder) einsteigt, hebt die Pause auf */ }
  acked(v) { const d = this.drv; if (!v || !d || v.e !== d.e) return; this.ackN = v.n; this.ackAt = now(); d.prune(v.q); if (v.w > this.seenW && this.ses) { this.seenW = v.w; this.put('snap', { e: d.e, n: d.n, q: d.seq, w: v.w, s: this.ses.sim.serialize() }); if (d.log.length) d.flush(1); } }
  // ---------- Gast ----------
  /** vollen Spielstand anfordern (nach Lücke, Abweichung oder Wiedereinstieg) */
  want(desync) { if (this.wait && now() - this.wait < 4000) return; this.wait = now(); this.w = Math.max(this.w + 1, Math.floor(Date.now() / 1000)); if (desync) console.warn('Abweichung erkannt, Spielstand wird neu geladen'); this.sendAck(); }
  sendAck() { const d = this.drv; this.ackT = now(); if (d || this.w) this.put('ack', { e: d ? d.e : this.snapE || '', n: d ? d.n : 0, q: d ? d.seq : 0, w: this.w }); }
  snapped(v) {
    if (!v || this.closed) return; this.snapE = v.e; const d = this.drv; if (this.rejoin) { this.rejoin = false; this.want(); return; } // Wiedereinstieg: erst einen aktuellen Stand anfordern
    if (d && d.e === v.e && !(this.wait && v.w === this.w)) return; if (!d && this.wait && v.w !== this.w && v.n) return; let S; try { S = JSON.parse(v.s); } catch (e) { return; } if (!okGame({ S, me: 1 })) { console.warn('Unbrauchbarer Spielstand'); this.leave(); if (this.onGone && !(this.ses && !this.ses.dead)) this.onGone(); return; } if (this.fremd) S.pl.forEach((p, i) => { p.name = sauber(p.name, i ? 'Streusel' : 'Krümel'); }); this.wait = 0; const g = new GuestDriver(this, v.e, v.n, v.q), l = (this.early || []).filter(t => t.e === v.e).sort((a, b) => a.q - b.q); this.early = []; if (this.app.ses && this.ses) { this.drv = g; this.ses.swap(new Sim(S), g); } else this.begin(S, g); for (const t of l) g.turn(t); this.sendAck();
  }
  /** Gast sitzt schon im Raum, das Gegenüber spielt aber noch (Freispiel): wieder einsteigen */
  again() { this.wait = 0; this.want(); }
  // ---------- laufend ----------
  /** Gastgeber: um wie viele Sekunden der Gast hinterherhinkt. Bestätigt wird jede Sekunde, bis gut zwei sind also normal */
  lag() { const d = this.drv, S = this.ses && this.ses.sim.S; return d && S ? (d.n - this.ackN) / (TPS * S.speed) : 0; }
  /** Kommt das andere Gerät beim schnellen Spielen nicht mit, läuft es für beide etwas langsamer statt stehen zu bleiben */
  zug() { const l = this.lag(); return l > 2.2 ? max(0.25, 1 - (l - 2.2) / 3) : 1; }
  get mateName() { const p = this.p[1 - this.me]; return (p && p.n) || 'Dein Gegenüber'; }
  frame() {
    const s = this.ses, d = this.drv, t = now(); if (!s || !d || this.closed) return; const S = s.sim.S, o = this.p[1 - this.me]; if (s.over) { if (this.away) { this.away = false; s.away(false); } this.awayT = 0; if (this.me === 1 && t - this.ackT > 1000) this.sendAck(); return; } if (this.me === 1 && t - this.ackT > 1000) this.sendAck();
    const silent = this.me === 0 ? t - this.ackAt > 6000 : t - d.last > 6000, lag = this.me === 0 && !S.paused && this.lag() > 6, away = !this.up_ || !o || o.on === false || silent || lag;
    if (this.wait && t - this.wait > 5000) this.want(); if (away) { if (!this.awayT) this.awayT = t; } else this.awayT = 0; const a = away && t - this.awayT > 1800; if (a !== !!this.away) { this.away = a; if (a) { if (this.me === 0 && !S.paused) { d.send({ k: 'pause', p: 0, v: 1 }); this.auto = 1; } s.away(true); } else { s.away(false); if (this.auto) { this.auto = 0; d.send({ k: 'pause', p: 0, v: 0 }); } } }
  }
  /** Raum wurde geschlossen oder der andere ist ausdrücklich gegangen */
  lost() { if (this.closed) return; const s = this.ses; this.shut(); if (s && !s.dead) s.mateLeft(); else if (this.onGone) this.onGone(); }
  shut() { this.closed = true; this.live = false; for (const f of this.off) f(); this.off = []; forget(); store.dropCoop(); if (this.app.net === this) this.app.net = null; }
  /** aufhören: Gastgeber schließt den Raum, Gast gibt seinen Platz frei. Bei der Spielersuche bleibt stehen, was wache() hinterlegt hat: Reißt die Verbindung gerade jetzt ab, räumt die Datenbank trotzdem auf. Räume und Plätze anderer trifft das nicht, das verbieten die Regeln */
  leave() { if (this.closed) return; const n = this.net, mine = `${this.path}/p/${this.me}/on`; if (!this.fremd) Promise.resolve(n.ungone(mine)).catch(() => {}); this.shut(); if (this.me === 0) n.del(this.path).catch(() => {}); else if (this.fremd) n.up(this.path, { 'p/1': null, guest: null }).catch(() => {}); else n.set(`${this.path}/p/1`, null).then(() => n.del(`${this.path}/guest`)).catch(() => {}); }
  /** nach dem Spiel gemeinsam zurück in den Raum */
  lobby() { this.ses = null; this.drv = null; this.away = false; this.awayT = 0; this.early = []; this.wait = 0; store.dropCoop(); if (this.fremd) { forget(); this.wache(); } if (this.me === 0) this.up({ st: 'lobby', snap: null, turns: null, cmds: null, ack: null, 'p/0': this.self() }); else this.put('p/1', this.self()); } // neue Ränge, Karten und Medaillen gelten sofort
}
