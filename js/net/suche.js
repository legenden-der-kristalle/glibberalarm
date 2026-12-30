// Spielersuche: Zwei, die gleichzeitig suchen, landen in einem Raum, ohne sich zu kennen.
// Es gibt feste Treffpunkte: Räume, deren Code mit SUCHE beginnt. Wer sucht, schaut sie der Reihe nach durch. Wartet dort jemand, setzt man sich dazu, sonst eröffnet man den ersten freien und wartet selbst.
// Dass sich nie zwei in die Quere kommen, regelt die Datenbank: Ein Raum lässt sich nur anlegen, solange er leer ist, und der zweite Platz nur besetzen, solange er frei ist. Eigene Regeln braucht die Suche nicht.
// Der Gast gilt erst als angekommen, wenn der Gastgeber antwortet, also die Karte auslost. So bleibt niemand an einem Gerät hängen, das gerade die Verbindung verloren hat.
import { connect, timeout, LOCAL } from './transport.js';
import { Room, SUCHE, remembered, forget } from './room.js';
import { store, HART, STUFE3, hartZahl } from '../app/store.js';
import { MAP_ORDER } from '../data/maps.js';
import { DIFFS } from '../data/rounds.js';
import { VERSION } from '../version.js';

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ', WUNSCH = 'glibber.wunsch', FENSTER = 'glibber.sucht', ALT = 12 * 36e5 + 6e4, now = () => Date.now(), zufall = l => l[Math.floor(Math.random() * l.length)];
/** Sekunden, um „Bereit!“ zu drücken. Danach geht die Suche ohne einen weiter */
export const FRIST = 90;

export class Suche {
  constructor(app) {
    Object.assign(this, { app, an: false, nr: 0, r: null, g: null, seit: 0, netz: 1, meide: new Map(), uhr: 0, leer: 0, geprueft: 0, setzt: 0, halt: null }); // r = eigener Raum, in dem ich warte; g = Raum mit jemandem darin
    /** Oberfläche: was = 'stand' | 'gefunden' | 'weiter' (jemand ist wieder weg) | 'spaet' (selbst nicht bereit) | 'aus' */
    this.sage = () => {};
    addEventListener('storage', e => { if (e.key === FENSTER && e.newValue && this.an && !LOCAL) { this.aus(); this.sage('fenster'); } }); // zwei Fenster desselben Browsers haben dieselbe Kennung und fänden sich nie
  }
  verbinde() { return connect(); }
  get wunsch() { let w = ''; try { w = localStorage.getItem(WUNSCH) || ''; } catch (e) { /* egal */ } return DIFFS[w] && (!HART.includes(w) || hartZahl() > 0) ? w : 'egal'; }
  set wunsch(w) { try { localStorage.setItem(WUNSCH, w); } catch (e) { /* egal */ } const r = this.r; if (r && !r.closed) { r.wunsch = this.wunsch; if (r.p[0]) { r.p[0].m = r.self().m; r.put('p/0/m', r.p[0].m); } } }

  // ---------- Suchen ----------
  start() {
    if (this.an) return; this.an = true; this.seit = now(); this.netz = 1; try { localStorage.setItem(FENSTER, String(now())); } catch (e) { /* egal */ }
    const alt = remembered(); if (alt) { forget(); store.dropCoop(); if (alt.me === 0) this.verbinde().then(n => n.del('rooms/' + alt.code)).catch(() => {}); } this.lauf();
  }
  /** ganz aufhören */
  aus() { if (!this.an) return; const l = [this.r, this.g]; this.an = false; this.nr++; if (this.halt) this.halt(); this.r = this.g = null; for (const r of l) this.verlasse(r); this.sage('aus'); }
  /** Das Spiel mit der gefundenen Person beginnt */
  fertig() { this.an = false; this.nr++; this.r = this.g = null; clearInterval(this.uhr); }
  verlasse(r) { clearTimeout(this.leer); this.leer = 0; if (!r) return; r.onLobby = r.onGone = r.zeige = null; r.leave(); }
  /** nicht gleich wieder dieselbe Person */
  meiden(r) { const u = r && (r.me ? r.wirt : r.gegner); if (u) this.meide.set(u, now() + 18e4); }
  /** die andere Person behagt einem nicht oder rührt sich nicht: weitersuchen */
  naechster() { const r = this.g; this.meiden(r); this.g = null; this.verlasse(r); if (!this.an) return this.start(); this.seit = now(); this.lauf(); }
  pause(ms) { return new Promise(f => { const t = setTimeout(f, ms); this.weck = () => { clearTimeout(t); f(); }; }); }

  async lauf() {
    const k = ++this.nr, gilt = () => this.an && this.nr === k && !this.g; let fehl = 0; if (this.weck) this.weck(); if (this.halt) this.halt();
    while (gilt()) {
      let ms; try {
        const n = await this.verbinde(); if (!gilt()) return; if (!this.r || document.visibilityState === 'visible') await this.schau(n, gilt); fehl = 0; this.netz = 1; ms = this.r ? (now() - this.seit < 12e4 ? 7000 : 18000) * (0.8 + Math.random() * 0.4) : 150 + Math.random() * 500; // Wer wartet, wird gefunden. Nachgesehen wird nur, falls sich zwei verpasst haben
      } catch (e) { this.netz = 0; ms = Math.min(15000, 1500 * 2 ** fehl++); console.warn('Suche:', e.code || e.message); }
      if (!gilt()) return; this.sage('stand'); await this.pause(ms);
    }
  }
  /** wartet in diesem Raum jemand, zu dem ich mich setzen kann? */
  wartet(o, ich) { const p = o.p && o.p[0]; return o.st === 'lobby' && !o.guest && !!o.host && o.host !== ich && !!(p && p.n) && p.on !== false && !!o.set && o.set.d === 'suche' && o.t > now() - ALT && !(this.meide.get(o.host) > now()); }
  /** alle Treffpunkte durchsehen, bis einer passt */
  async schau(n, gilt) {
    for (const b of ABC) {
      const l = await Promise.all([...ABC].map(c => { const code = SUCHE + b + c; if (this.r && this.r.code === code) return { code, mein: 1 }; return n.get('rooms/' + code).then(o => ({ code, o }), e => { if (/permission/i.test((e.code || '') + e.message)) return { code, voll: 1 }; throw e; }); }));
      if (!gilt()) return; const m = l.findIndex(x => x.mein), da = l.filter((x, i) => x.o && this.wartet(x.o, n.uid) && (m < 0 || i < m)); // Warten zwei nebeneinander, zieht immer der hintere nach vorn, sonst tauschten sie endlos
      if (da.some(x => x.o.v !== VERSION)) this.veraltet();
      const w = this.wunsch, gleich = x => +((/,w(\w+)/.exec(x.o.p[0].m || '') || [])[1] === w);
      for (const x of da.filter(x => x.o.v === VERSION).sort((x, y) => gleich(y) - gleich(x) || x.o.t - y.o.t)) { if (this.r && this.r.gast) return; if (await this.setze(n, x, gilt) || !gilt()) return; }
      if (m >= 0 || this.r) return; const f = l.find(x => !x.voll && (!x.o || x.o.host === n.uid || !(x.o.t > now() - ALT))); if (f) return this.eroeffne(n, f.code, gilt);
    }
    throw new Error('alle Treffpunkte besetzt');
  }
  /** Jemand sucht mit einer anderen Fassung: nachsehen, ob es hier eine neue gibt. Das andere Gerät tut dasselbe */
  veraltet() { if (this.app.ses || now() - this.geprueft < 6e4) return; this.geprueft = now(); this.app.fassung.holen({ hash: 'suche' }); }

  // ---------- Selbst warten ----------
  async eroeffne(n, code, gilt) {
    const r = new Room(this.app, n, code, 0); r.wunsch = this.wunsch; const o = { host: n.uid, t: n.now(), v: VERSION, st: 'lobby', set: r.set, p: { 0: r.self() } };
    Promise.resolve(n.gone(r.path, null)).catch(() => {}); // zuerst festlegen, dass der Raum mit der Verbindung verschwindet, sonst bliebe er bei einem Abriss im falschen Augenblick stehen. wache() danach noch einmal, falls er eben noch jemand anderem gehörte und der erste Auftrag abgelehnt wurde
    try { const auf = n.set(r.path, o); r.wache(); await timeout(auf); } catch (e) { if (/permission/i.test((e.code || '') + e.message)) { Promise.resolve(n.ungone(r.path)).catch(() => {}); return; } n.del(r.path).catch(() => {}); throw e; } // jemand war schneller: gleich noch einmal schauen
    if (!gilt()) { r.leave(); return; } this.warte(r); r.listen();
  }
  warte(r) { this.r = r; r.onLobby = () => this.besuch(r); r.onGone = () => { if (this.r !== r) return; this.r = null; if (this.an) this.lauf(); }; }
  /** Im eigenen Raum hat sich etwas getan: Ist jemand da, wird die Karte ausgelost */
  besuch(r) {
    if (this.r !== r || r.closed || this.setzt || !r.p[0]) return; const da = r.gast && r.p[1];
    if (r.gast && !da) { if (!this.leer) this.leer = setTimeout(() => { this.leer = 0; if (this.r === r && r.gast && !r.p[1]) r.raus(); }, 8000); return; } // Platz genommen, aber nie angekommen
    clearTimeout(this.leer); this.leer = 0; if (!da) return; if (this.meide.get(r.gast) > now()) return r.raus(); r.gegner = r.gast; const l = this.lose(r); this.r = null; this.gefunden(r); r.choose(l.m, l.d);
  }
  // ---------- Sich dazusetzen ----------
  async setze(n, x, gilt) {
    const r = new Room(this.app, n, x.code, 1); r.wunsch = this.wunsch; r.wirt = x.o.host; this.setzt = r; // wache() gleich nach dem Platznehmen: Vorher lehnt die Datenbank den Auftrag ab, später bliebe bei einem Abriss ein leerer Stuhl besetzt
    try {
      try { const platz = n.set(r.path + '/guest', n.uid); r.wache(); await timeout(platz); } catch (e) { if (/permission/i.test((e.code || '') + e.message)) return null; n.up(r.path, { 'p/1': null, guest: null }).catch(() => {}); throw e; }
      const fort = () => { this.verlasse(r); return null; }; if (!gilt()) return fort(); await r.put('p/1', r.self()); if (!gilt()) return fort(); // Suche inzwischen beendet oder neu begonnen: Platz sofort wieder frei
      const da = new Promise(f => { const t = setTimeout(f, 6000, 'stumm'), ende = wie => { clearTimeout(t); f(wie); }; this.halt = () => ende('aus'); r.onLobby = () => { if (r.set.d !== 'suche' && r.p[0] && r.p[1]) ende('da'); }; r.onGone = () => ende('weg'); });
      r.listen(); const wie = await da; this.halt = null; if (wie !== 'da' || r.closed || !gilt()) { if (wie === 'stumm' || r.ausgeladen) this.meide.set(x.o.host, now() + 4e4); return fort(); } // Wer nicht antwortet oder mich gleich wieder auslädt, wird kurz übergangen. Wer selbst gerade jemanden gefunden hat, ist ohnehin weg
    } finally { if (this.setzt === r) this.setzt = 0; if (this.r) { const q = this.r; queueMicrotask(() => this.besuch(q)); } }
    const alt = this.r; this.r = null; this.verlasse(alt); this.gefunden(r); return r;
  }

  // ---------- Gefunden ----------
  /** Schwierigkeit nach den Wünschen (sind sie verschieden, die leichtere), dazu eine Karte, die beide offen haben, am liebsten eine, auf der diese Medaille noch fehlt */
  lose(r) {
    const D = Object.keys(DIFFS), w = [r.wunschVon(0), r.wunschVon(1)].filter(x => x !== 'egal').sort((a, b) => D.indexOf(a) - D.indexOf(b)), rang = Math.min(...r.p.filter(Boolean).map(p => p.r || 1)); let d = w[0] || (rang < 6 ? 'leicht' : rang < 16 ? 'mittel' : 'schwer');
    const beide = MAP_ORDER.filter(m => r.stand(0, m) & r.stand(1, m) & 1), auf = beide.length ? beide : [...r.maps()]; let l = auf.filter(m => r.darf(m, d)); if (!l.length) { d = 'schwer'; l = auf; }
    const j = STUFE3.indexOf(d); if (j >= 0) for (const n of [0, 1]) { const f = l.filter(m => r.geschafft(0, m)[j] + r.geschafft(1, m)[j] <= n); if (f.length) { l = f; break; } } return { m: zufall(l.length ? l : ['wiese']), d };
  }
  gefunden(r) { this.g = r; clearTimeout(this.leer); this.leer = 0; this.halte(r); this.sage('gefunden', r); }
  /** Raum betreuen, auch nach dem Neuladen oder nach einem Spiel */
  halte(r) {
    r.frist = now() + FRIST * 1000; let s = JSON.stringify(r.set); r.onStart = () => this.fertig();
    r.onLobby = () => { const x = JSON.stringify(r.set); if (x !== s) { s = x; r.frist = now() + FRIST * 1000; } if (r.me === 0 && !r.p[1] && !r.closed) { if (r.gespielt || !this.an) return this.weg(r); return this.zurueck(r); } if (r.zeige) r.zeige(); };
    r.onGone = () => this.weg(r); clearInterval(this.uhr); if (!r.gespielt) this.uhr = setInterval(() => this.tick(r), 1000);
  }
  tick(r) {
    if (r !== this.g || r.closed || r.ses) return clearInterval(this.uhr); const t = now(), ich = r.p[r.me]; if (ich) r.bereit = ich.rdy; if (r.uhr) r.uhr();
    if (t > r.frist && ich && !ich.rdy) { this.aus(); this.sage('spaet', r); } else if (t > r.frist + 12e3) { this.naechster(); this.sage('weiter'); } // die andere Person rührt sich nicht
  }
  /** Haben beide die Frist verschlafen, läuft sie bei einem zuerst ab. Dann soll auch das andere Gerät nicht allein weitersuchen */
  saeumig(r) { if (r.gespielt || r.bereit || !(r.frist - now() < 5000)) return false; this.aus(); this.sage('spaet', r); return true; }
  /** Gastgeber: Der Gast ist vor dem Spiel gegangen. Der Raum bleibt und wartet auf die nächste Person */
  zurueck(r) { if (this.saeumig(r)) return; this.meiden(r); this.g = null; clearInterval(this.uhr); r.zeige = r.uhr = null; r.raus(); this.warte(r); this.seit = now(); this.lauf(); this.sage('weiter', r); }
  /** Der Raum ist zu */
  weg(r) { const nach = r.gespielt; if (!r.closed) this.verlasse(r); clearInterval(this.uhr); r.onLobby = r.onGone = null; if (this.g === r) this.g = null; if (nach || !this.an) return this.sage('vorbei', r); if (this.saeumig(r)) return; this.meiden(r); this.seit = now(); this.lauf(); this.sage('weiter', r); }
}
