// Startpunkt: lädt Schriften, baut die Bühne auf und verbindet Menüs, Spiel und Netz.
import { frames } from './ui/icons.js';
import { h, closeDialogs, dialog, topDialog, btn, ico, ask, vormalen } from './ui/dom.js';
import * as scr from './ui/screens.js';
import { View } from './gfx/view.js';
import { Session, SoloDriver } from './app/session.js';
import { Demo } from './app/demo.js';
import { store, checkAch, erfolgText, hasMap, hasDiff, okGame, ACH, vorteile } from './app/store.js';
import { nachholen, vorgabe } from './app/missionen.js';
import { halteAnsicht } from './app/ansicht.js';
import { Cloud, tidy } from './app/cloud.js';
import { Konto } from './app/konto.js';
import { speicher } from './net/speicher.js';
import { online, EMU, LOCAL } from './net/transport.js';
import { joinDialog, erinnern } from './ui/staende.js';
import { audio } from './app/audio.js';
import { newGame } from './sim/sim.js';
import { einsetzen, VORTEILE } from './app/mitspieler.js';
import { MAP_ORDER } from './data/maps.js';
import { MODUS, eintrag, istStufe, offen, kapFertig, teil } from './data/geschichte.js';
import { geschichte, vorspann } from './ui/geschichte.js';
import { DIFFS } from './data/rounds.js';
import { Fassung } from './app/fassung.js';
import { stelle } from './app/kalender.js';
import { vitrineMeldung } from './ui/vitrine.js';
import { beeren, passMeldung, feiern, feierOffen } from './ui/pass.js';
import { auszahlen } from './app/passlohn.js';
import { gemalte } from './art/bilder.js';
import { VERSION } from './version.js';

const q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const app = window.glibberalarm = {
  VERSION, cv: null, view: null, ses: null, demo: null, suche: null, scale: 1, neu: 0, wipp: null, // neu: so viele Bilder auch hinter Menüs noch zeichnen
  // ---------- Grafik ----------
  makeView() {
    const old = this.cv, cv = h('canvas#cv'); if (old) old.replaceWith(cv); else document.body.prepend(cv); this.cv = cv; const s = store.p.set, low = s.q === 'spar' || (navigator.deviceMemory && navigator.deviceMemory < 4);
    this.view = new View(cv, { hi: low ? 0 : 1, particles: s.q === 'spar' ? 0 : 1, sway: s.sway, shake: s.shake }); this.kleider();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = 1; }); cv.addEventListener('webglcontextrestored', () => this.rebuild()); this.resize();
  },
  /** nach verlorenem Grafikkontext alles neu aufbauen, das Spiel läuft danach weiter */
  rebuild() { this.lost = 0; const s = this.ses; if (s) { const o = { S: s.sim.S, me: s.me, drv: s.drv, link: s.link, cp: s.cp, aus: s.aus, beute: s.beute }; const close = s.drv.close; s.drv.close = () => {}; s.end(); s.drv.close = close; this.makeView(); const n = this.ses = new Session(this, o); n.tally.leak = s.tally.leak; n.tally.mis.leak = s.tally.mis.leak; if (s.link) s.link.ses = n; } else { this.makeView(); this.startDemo(); } },
  resize() {
    const w = innerWidth, hh = innerHeight, s = store.p.set.q; if (!this.view || !w || !hh) return; this.neu = 4; if (this.ses) this.ses.zeig = 4; let d = Math.min(devicePixelRatio || 1, 2); const lim = s === 'spar' ? 0.9e6 : s === 'hoch' ? 5e6 : 2.8e6; d = Math.min(d, Math.sqrt(lim / (w * hh))) * (s === 'auto' ? this.scale : 1);
    this.view.turn(hh > w); this.view.stage.pad = [4, 4, 4, 4]; this.view.stage.size(w, hh, Math.max(0.5, d)); if (this.ses) this.ses.layout(); else this.view.stage.fit(hh > w ? [-w * 0.12, hh * 0.02, -w * 0.12, 0] : [-w * 0.03, -hh * 0.05, -w * 0.03, -hh * 0.09]);
    if (this.lost) return; if (this.ses) this.ses.male(); else if (this.demo) this.demo.frame(0); // eine neue Größe leert das Bild: sofort neu zeichnen, sonst blitzt es schwarz auf
  },
  apply() { const s = store.p.set, v = this.view.q; v.shake = s.shake; v.sway = s.sway; v.particles = s.q === 'spar' ? 0 : 1; audio.vol(s.sound, s.music); this.scale = 1; this.resize(); },
  // ---------- Wege durch das Spiel ----------
  home() { this.leaveSes(); closeDialogs(); this.kleider(); this.startDemo(); this.nachholen(); const neu = this.passlohn(1); this.neuesFach(); scr.title(this); audio.music('menue'); if (online()) this.cloud.sync({ pull: Date.now() - this.cloud.seen > 60000 }); this.fassung.nachsehen(); if (!this.fassung.melden() && !feiern(this, neu)) erinnern(this); },
  /** eigene Skins für die Vorführung hinter dem Menü; im Spiel setzt sie die Sitzung */
  /** gewähltes Aussehen auf das Spielfeld bringen. Im Spiel macht das die Session (js/app/session.js) */
  kleider() { if (this.ses || !this.view) return; const V = this.view, p = store.p; V.kuchen = p.ku; V.decke = p.de; V.effekt = p.ef; V.skins = [p.sk]; V.tvn = -1; vormalen(Object.keys(store.p.sk)); },
  maps() { return scr.maps(this); },
  startDemo() { if (this.demo || this.ses) return; const l = MAP_ORDER.filter(hasMap); this.demo = new Demo(this.view, q.get('demo') || l[Math.floor(Math.random() * l.length)]); this.resize(); },
  leaveSes() { if (this.ses) { this.ses.end(); this.ses = null; } },
  begin(o) { this.last = o.S.kap ? [o.S.kap, o.S.kr, 1] : [o.S.map, o.S.diff, o.S.pl.filter(p => p.bot && !p.gone).length, o.S.nur]; this.leaveSes(); this.demo = null; closeDialogs(); scr.show(null); this.ses = new Session(this, o); this.resize(); store.save(); },
  /** blech = Zahl der Computer, die mitspielen */
  /** nur = Türme eines Auftrags, über den das Spiel gestartet wurde (1 = selbst nachsehen): Der Laden graut die anderen aus */
  start(map, diff, blech = 0, nur = null) {
    if (this.ses && this.ses.over && this.fassung.da) { this.fassung.holen({ hash: `spiel=${map}.${diff}${blech ? '.b' + blech : ''}${nur ? '.n' : ''}` }).then(neu => { if (!neu) this.los(map, diff, blech, nur); }); return; } this.los(map, diff, blech, nur); // „Neues Spiel“ direkt nach einem Ende: vorher eine wartende Fassung übernehmen
  },
  async los(map, diff, blech, nur) {
    if (this.vor) return; this.vor = 1; try { await this.neuHier(); } finally { this.vor = 0; } // vor: Ein zweiter Tipp während des Vorspanns startet kein zweites Spiel
    if (!hasDiff(diff, map, blech)) { this.home(); scr.maps(this); return scr.diff(this, map); } // „Neues Spiel“ nach einem alten Albtraum-Spiel
    const p = store.p, S = newGame({ map, diff, seed: (Math.random() * 2 ** 31) | 0, players: [{ name: p.name || 'Du', pk: vorteile() }, ...Array.from({ length: blech }, () => ({ name: '', pk: VORTEILE }))] }); p.st.games++; if (blech) { p.st.coop++; p.st.blech++; for (let i = 1; i <= blech; i++) einsetzen(S, i); } if (nur) S.nur = nur === 1 ? vorgabe(S, 0) : nur; this.begin({ S, tut: !p.tut && p.st.games <= 2 });
  },
  /** Wer neu ist, erfährt vor dem ersten Spiel, worum es geht */
  async neuHier() { const p = store.p; if (p.ge.v['0'] || p.tut || p.st.games) return; await vorspann(); },
  /** Seite der Geschichte: k = Kapitel (0 = das aktuelle), auf = Stufe, deren Fenster gleich aufgeht */
  geschichte(k = 0, auf = '') { if (this.ses) { this.leaveSes(); closeDialogs(); this.kleider(); this.startDemo(); this.passlohn(); this.neuesFach(); audio.music('menue'); if (online()) this.cloud.sync({}); } return geschichte(this, k, auf); },
  /** Stufe der Geschichte spielen, kr = 1: Meisterlauf */
  stufe(id, kr = 0) { if (this.ses && this.ses.over && this.fassung.da) { this.fassung.holen({ hash: `stufe=${id}${kr ? 'm' : ''}` }).then(neu => { if (!neu) this.losStufe(id, kr); }); return; } this.losStufe(id, kr); },
  losStufe(id, kr) { const p = store.p, S = newGame({ map: eintrag(id).m, diff: MODUS, kap: id, kr, seed: (Math.random() * 2 ** 31) | 0, players: [{ name: p.name || 'Du', pk: vorteile() }] }); p.st.games++; this.begin({ S, tut: !p.tut && p.st.games <= 2 }); },
  resume(S, me = 0, cp = null) { this.begin({ S, me, cp }); },
  restart() { if (this.ses ? this.ses.S.kap : this.last[2] === 1 && istStufe(this.last[0])) this.stufe(this.last[0], this.last[1]); else this.start(...this.last); },
  quitGame() { if (this.ses && !this.ses.over) this.ses.keep(); this.home(); },
  async toLobby() { const r = this.net; if (!r) return this.home(); this.leaveSes(); r.lobby(); this.startDemo(); audio.music('menue'); const m = await import('./net/lobby.js'); m.roomPage(this, r); },
  leaveGame() { if (this.net) this.net.leave(); this.home(); },
  async online(code, laden, suchen) { if (this.sucht) return; this.sucht = 1; const neu = !(this.net && !this.net.closed) && await this.fassung.holen(code ? { raum: code } : { hash: suchen || (this.suche && this.suche.an) ? 'suche' : 'zuzweit' }); this.sucht = 0; if (neu) return; const m = await import('./net/lobby.js'); m.lobby(this, code, laden, suchen); },
  settings() { return scr.settings(this); }, book() { return scr.book(this, 'anl', { over: 1 }); },
  /** Missionen, die zusammen mit einem anderen Gerät geschafft sind */
  nachholen() { const l = nachholen(); if (!l.length) return; const e = l.reduce((a, r) => a + r.eich, 0), x = l.reduce((a, r) => a + r.xp, 0), b = l.reduce((a, r) => a + r.be, 0); this.toast(ico('mission'), `Mission geschafft: ${[x ? `+${x} Erfahrung` : '', b ? `+${beeren(b)}` : '', e ? `+${e} ${e === 1 ? 'Goldeichel' : 'Goldeicheln'}` : ''].filter(Boolean).join(', ')}`); store.save(); },
  /** Picknick-Pass: alles Erreichte gutschreiben, auch was über Nacht gereift ist. Eine Meldung für alles zusammen. Im Spiel macht das die Sitzung. feier = 1: Steht eine Feier an, sagt sie es */
  passlohn(feier = 0) { const l = auszahlen(); if (!l.length) return ''; const m = passMeldung(l); if (!feier || !feierOffen()) this.toast(m[0], h('span', h('b', m[1]), h('br'), m[2]), 5600); store.save(); return m[2]; },
  /** Neues in der Vitrine: eine Meldung für alles zusammen */
  neuesFach() {
    const v = vitrineMeldung(); if (!v) return this.awards();
    if (v[3]) { const l = checkAch(), n = l.reduce((s, a) => s + a[3], 0); if (l.length) v[2] += ` Dazu ${l.length > 1 ? `kommen ${l.length} neue Erfolge` : 'kommt ein neuer Erfolg'}: +${n} ${n === 1 ? 'Goldeichel' : 'Goldeicheln'}.`; } // alter Spielstand: alles in einer Meldung
    this.toast(v[0], h('span', h('b', v[1]), h('br'), v[2]), v[3] ? 6500 : 5200); this.awards();
  },
  awards() { for (const [t, d] of erfolgText(checkAch())) this.toast(ico('cup'), h('span', h('b', t), h('br'), d), 4200); store.save(); },
  toast(i, t, ms = 3000) { const m = h('.mel', i, h('p', t)); let l = $('toasts'); if (!l) $('ui').append(l = h('#toasts')); l.append(m); setTimeout(() => m.remove(), ms); },
  installable() { return !!this.ip; }, async install() { if (!this.ip) return; const p = this.ip; this.ip = null; p.prompt(); },
};
app.fassung = new Fassung(app);
// ---------- Cloud-Spielstand ----------
const daheim = /^(localhost|127\.|\[::1\])/.test(location.hostname); // beim Entwickeln nicht von selbst in die echte Datenbank schreiben
if (daheim) stelle(q.get('monat')); // zum Testen: ?monat=2027-03 oder ?monat=2027-03-15 verstellt den Kalender für Missionen und Picknick-Pass
app.cloud = new Cloud({
  auto: () => online() && !LOCAL && (!daheim || !!EMU), hat: () => store.hat(), aus: () => !!store.fremd,
  net: speicher, ls: { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v), removeItem: k => localStorage.removeItem(k) }, rewards: Object.fromEntries(ACH.map(a => [a[0], a[3]])),
  read: () => store.parts(), write(o, k) { store.take(o, k); app.kleider(); if (app.redraw) app.redraw(k); if (!app.ses && document.querySelector('.scr.titel')) { app.passlohn(); scr.title(app); } }, on() { if (app.redraw) app.redraw(); },
  play: () => !!(app.ses && !app.ses.link && !app.ses.over),
  /** dasselbe Spiel ist auf einem anderen Gerät schon weiter */
  async other(o) {
    const s = app.ses; if (!s || s.link || s.over || !okGame(o) || o.S.tick <= s.S.tick) return; if (!s.S.paused) s.cmd({ k: 'pause', v: 1 });
    const ja = await ask('Dort weitermachen?', `Auf einem anderen Gerät ist dieses Spiel schon in Runde ${o.S.round}. Hier bist du in Runde ${s.S.round}.`, `Zu Runde ${o.S.round}`, 'Hier bleiben', 'gruen'); if (app.ses !== s || s.over) return; if (ja) app.resume(o.S, o.me || 0, o.cp || null); else if (!s.pm) s.cmd({ k: 'pause', v: 0 });
  },
});
app.konto = new Konto({ net: speicher, cloud: app.cloud, lesen: () => store.p.konto, merken(k, still) { store.p.konto = k; if (still) return; store.save(); if (app.redraw) app.redraw(); } });
store.on = () => { if (online()) app.cloud.touch(); };
addEventListener('online', () => app.cloud.check(0));
// In einem zweiten Fenster wurde der Spielstand gewechselt: hier nichts mehr speichern, sonst vermischen sich beide, und neu laden
addEventListener('storage', e => { const code = t => { try { return (JSON.parse(t) || {}).code || ''; } catch (x) { return ''; } }; if (e.key === 'glibberalarm.wolke' && code(e.oldValue) && code(e.oldValue) !== code(e.newValue)) { store.fremd = 1; location.reload(); } });

// ---------- Bildtakt mit Stromsparen ----------
// Gezeichnet wird nur, was sich bewegt und zu sehen ist: Runde 60, Bau und Titelbild 30, angehalten oder verdeckt gar nicht.
// Dazwischen schläft der Takt, eine Berührung weckt ihn sofort. Wird der Akku knapp (20 %, kein Ladekabel), läuft bei „Automatisch“ auch die Runde mit 30.
// In ruhigen Zeiten (bis 30 Bilder) zeichnet der Wecker gleich selbst, kurz nach einem Bildwechsel. Müsste er den Browser erst um ein Bild bitten,
// wacht für jedes Bild alles doppelt auf. Ab und zu schaut er nach, wo der Bildwechsel liegt (abgleich). Kommt er oft zu spät, geht es auf die alte Art weiter.
let last = 0, vor = 0, slow = 0, sec = 0, rid = 0, wart = 0, regung = 0, doest = 0, ziel = 0, plan = 0, spaet = 0, stur = 0, nr = 0; const sanft = matchMedia('(prefers-reduced-motion: reduce)');
const bitte = () => { if (!rid) rid = requestAnimationFrame(loop); }, spaeter = (ms, z) => { clearTimeout(wart); wart = 0; plan = performance.now() + ms; ziel = z || plan; if (ms > 8) wart = setTimeout(weckt, ms); else bitte(); };
const naechstes = s => { const z = last + s * 1000; spaeter(z - performance.now() + (s > 0.03 && !stur ? 3 : -12), z); };
const weckt = () => { wart = 0; if (stur || takt() > 30 || document.visibilityState !== 'visible') return bitte(); const t = performance.now(), zu = t - plan > 9; spaet = zu ? spaet + 1 : Math.max(0, spaet - 0.2); if (spaet > 5) stur = 1; loop(zu ? t : ziel); if (++nr % 40 === 0) abgleich(); };
const abgleich = () => requestAnimationFrame(a => requestAnimationFrame(b => { let P = b - a; if (P > 20) P /= 2; const n = 1000 / 30 / P; if (!(P > 5 && P < 18) || Math.abs(n - Math.round(n)) > 0.06) return; const e = last - b, r = e - Math.round(e / P) * P; if (Math.abs(r) > 1) { last -= r; ziel -= r; } }));
const verdeckt = () => scr.verdeckt() || !!topDialog();
function takt() { if (app.ses) return app.ses.fps; if (app.neu > 0) return 30; const r = app.ruhe; return verdeckt() || r > 180 ? (app.net ? 8 : 2) : r > 40 ? 15 : r > 12 ? 20 : 30; }
function loop(now) {
  rid = 0; const fps = takt(), dt = (now - last) / 1000, soll = 1 / fps; if (app.lost) return spaeter(250); if (dt < soll - 0.004) return naechstes(soll);
  last = now; const d = Math.min(dt, 0.25);
  if (app.ses) app.ses.frame(d); else if (app.demo && (app.neu > 0 || fps > 8)) { if (app.neu > 0) app.neu--; app.demo.frame(Math.min(d, 0.1), app.ruhe > 7); if (app.wipp && !sanft.matches) { const k = (1 - Math.cos(now * 0.0012566)) / 2; app.wipp.style.transform = `rotate(${(-k).toFixed(3)}deg) translateY(${(5 * k).toFixed(2)}px)`; } }
  if (app.net) app.net.frame();
  if (document.visibilityState === 'visible' && app.ses) { sec += d; if (sec > 5) { store.p.st.time += sec; sec = 0; } }
  if (store.p.set.q === 'auto' && app.ses && fps === 60 && vor === 60) { if (dt > 1 / 42) slow += dt; else slow = Math.max(0, slow - dt * 0.5); if (slow > 2.5 && app.scale > 0.6) { app.scale *= 0.85; slow = 0; app.resize(); } } // auf schwachen Geräten etwas gröber rechnen statt ruckeln
  if (!doest && !app.net && app.ruhe > 180 && (!app.ses || app.ses.S.paused)) { doest = 1; audio.sleep(1); } vor = fps; naechstes(1 / takt());
}
if (navigator.getBattery) navigator.getBattery().then(b => { const f = () => { app.knapp = !b.charging && b.level <= 0.2; }; f(); b.addEventListener('levelchange', f); b.addEventListener('chargingchange', f); }).catch(() => {});
const wecken = () => { regung = performance.now(); if (doest) { doest = 0; audio.sleep(0); } if (wart) { clearTimeout(wart); wart = 0; bitte(); } };
app.wecken = wecken; Object.defineProperty(app, 'ruhe', { configurable: true, get: () => (performance.now() - regung) / 1000 }); for (const k of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) addEventListener(k, wecken, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { const v = document.visibilityState === 'visible'; if (!v) { if (app.ses) app.ses.hidden(); store.save(); app.cloud.sync({ bye: 1 }); } else { app.cloud.check(); if (app.ready && !app.ses && document.querySelector('.scr.titel') && app.passlohn()) scr.title(app); } audio.sleep(!v); doest = 0; last = regung = performance.now(); app.neu = 4; if (app.ses) app.ses.zeig = 4; });
addEventListener('pagehide', () => { if (app.ses) app.ses.hidden(); store.save(); app.cloud.sync({ bye: 1 }); });
let rt = 0; const passe = (ms = 60) => { clearTimeout(rt); rt = setTimeout(() => app.resize(), ms); }; addEventListener('resize', () => passe()); addEventListener('orientationchange', () => passe(250)); addEventListener('pageshow', () => passe()); document.addEventListener('fullscreenchange', () => passe(250));
addEventListener('pointerdown', () => audio.unlock(), true); addEventListener('keydown', () => audio.unlock(), true); addEventListener('beforeinstallprompt', e => { e.preventDefault(); app.ip = e; });
document.addEventListener('dblclick', e => e.preventDefault()); halteAnsicht(() => app.resize());

async function boot() {
  const voran = v => { if (!app.fassung.deckt) $('laden').stand(v); }; voran(0.15); // das Programm ist da, jetzt kommen die Bilder
  const neu = 'serviceWorker' in navigator && (location.protocol === 'https:' || q.has('sw')) ? app.fassung.start() : false; // sucht schon, während Schriften und Bühne laden
  store.load(); const s = store.p.set; audio.vol(s.sound, s.music); const F = document.fonts; await Promise.all([F.load('900 40px "Londrina Solid"', 'Aä1'), F.load('400 20px "Londrina Solid"', 'A'), F.load('600 20px Grandstander', 'Aä1'), gemalte(v => voran(0.15 + v * 0.75))]).catch(() => {});
  if (store.hat() && navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); // Bitte an den Browser, den Spielstand nicht von selbst wegzuräumen. Firefox würde dafür ein Fenster öffnen
  frames(); try { app.makeView(); } catch (e) { $('laden').remove(); dialog('Keine 3D-Grafik', h('p', 'Dieses Gerät oder dieser Browser stellt gerade kein WebGL 2 bereit. Bitte aktualisiere den Browser oder schließe andere Programme und lade die Seite neu.'), [btn('gelb', 'Neu laden', () => location.reload())], { fest: 1 }); console.error(e); return; }
  if (await neu) return; // gleich kommt die neue Fassung
  app.home(); const l = $('laden'); if (l) { voran(1); l.classList.add('weg'); setTimeout(() => { if (l.classList.contains('weg')) l.remove(); }, 400); } wecken(); bitte(); app.ready = 1;
  const r = q.get('raum'); if (r) { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]raum=[^&]*/, '').replace(/^&/, '?')); app.online(r.toUpperCase().slice(0, 4)); }
  const ha = location.hash, su = /^#stufe=(\d+\.\d+)(m)?$/.exec(ha), sp = /^#spiel=(\w+)\.(\w+)(\.b([1-3])?)?(\.n)?$/.exec(ha); if (sp || su || ha === '#zuzweit' || ha === '#suche') history.replaceState(null, '', location.pathname + location.search); if (ha === '#zuzweit' || ha === '#suche') app.online('', null, ha === '#suche'); else if (su && istStufe(su[1]) && offen(store.p.ge, su[1]) && (!su[2] || kapFertig(store.p.ge, teil(su[1])[0])) && !store.loadGame()) app.stufe(su[1], su[2] ? 1 : 0); else if (sp && MAP_ORDER.includes(sp[1]) && hasMap(sp[1]) && DIFFS[sp[2]] && !store.loadGame()) app.start(sp[1], sp[2], sp[3] ? +sp[4] || 1 : 0, sp[5] ? 1 : null); // nach dem Laden einer neuen Fassung dort weiter
  const st = /^#stand=([\w-]+)$/.exec(location.hash); if (st) { history.replaceState(null, '', location.pathname + location.search); if (online() && tidy(st[1]) !== app.cloud.code) joinDialog(app, tidy(st[1])); }
}
boot();
export { app, SoloDriver };
