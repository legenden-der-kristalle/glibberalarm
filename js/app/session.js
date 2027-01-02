// Ein laufendes Spiel: Bedienung, Anzeige, Ton und Fortschritt. Der Takt kommt vom Treiber (allein, Gastgeber oder Gast).
import { h, clear, ico, hero, heroBald, glib, kuchen, geheimBild, btn, num, short, dialog, ask, closeDialogs, topDialog } from '../ui/dom.js';
import { Sim, TPS, AIR_MODES, warteZeit } from '../sim/sim.js';
import { TOWERS, KATEGORIEN, sortiert, ABILITIES, TARGET_MODES, bauchStufe } from '../data/towers.js';
import { essenz, essLevel, fusionName, mixKey, mixOf, mixBits, bitsOf, kraftAus, kraftWeg } from '../data/fusion.js';
import { ENEMIES, CAMO, REGEN, CRUST } from '../data/enemies.js';
import { roundDef, waves, finster, DIFFS, WEITER } from '../data/rounds.js';
import { grad, freund, eintrag, BOSS1, BOSS2, teil } from '../data/geschichte.js';
import { stufenEnde } from '../ui/geschichte.js';
import { MAPS, W, H } from '../data/maps.js';
import { store, Tally, zahleWeiter, roundXP, addXP, hasTower, win, winStufe, checkAch, erfolgText, uebe, hasHart, STUFE3, rankTitle, MEDAL } from './store.js';
import { gelernt } from '../ui/schule.js';
import { missionsDialog, eicheln } from '../ui/missionen.js';
import { beeren, passMeldung } from '../ui/pass.js';
import { Zaehler, vorgabe, beschraenkt } from './missionen.js';
import { fuerRunde, fuerSieg, fuerStufe, auszahlen } from './passlohn.js';
import { MISSIONEN } from '../data/missionen.js';
import { Beute } from './beute.js';
import { belohnung } from '../ui/tafel.js';
import { audio } from './audio.js';
import { damage, dmgOf, dmgRound, share } from './schaden.js';
import { Analyse, damageDialog } from '../ui/schaden.js';
import { saveDialog } from '../ui/staende.js';
import { sameGame } from './abgleich.js';
import { PCOL } from '../gfx/view.js';
import { geheimAt, geheimTipp, GEHEIM_DAUER } from '../gfx/geheim.js';
import { toField } from '../gfx/blick.js';
import { gefunden } from '../data/geheim.js';
import { Plausch } from './plausch.js';
import { Mitspieler, blechPlaetze } from './mitspieler.js';
import { aussehen, lies } from './vitrine.js';
import { vitrineMeldung } from '../ui/vitrine.js';
import { KUCHEN } from '../data/vitrine.js';

const { max, min, hypot, floor } = Math, STEP_MAX = 8;
const EMO = ['e_gut', 'e_herz', 'e_hilfe', 'e_haha', 'e_wow', 'e_warte'], EMON = ['Gut!', 'Danke!', 'Hilfe!', 'Haha', 'Wow!', 'Warte!'];
const SHOT_SND = { dorn: 'wurf', splitter: 'wurf', riese: 'wurf', bohrer: 'wurf', honig: 'honig', nuss: 'wurf', feder: 'feder', schnee: 'schnee', magie: 'magie', feuerball: 'feuer', flamme: 'feuer', gas: 'dunst', biene: 'summ', stamm: 'stamm', mammut: 'stamm', schaf: 'maeh', dornen: 'graben', feuerstein: 'graben', nagel: 'tacker', daune: 'wurf', ball: 'schluck', spuck: 'honig', licht: 'magie', jongl: 'wurf', gnuss: 'wurf', kugel: 'wurf', schaum: 'honig', sonne: 'magie', feuerstamm: 'stamm', schwarzschaf: 'maeh', mammutschaf: 'maeh', mine: 'graben', bumerang: 'bumerang', eisenbumerang: 'bumerang', netz: 'masche', giftnetz: 'masche', nadel: 'wurf', rollkugel: 'sprungfeder', eisenkugel: 'sprungfeder', riesenkugel: 'stamm', wolke: 'quak', gewitter: 'quak', eiswolke: 'quak', farbe: 'klecks', elster: 'schack', strahl: 'spritz', seife: 'spritz', gaehn: 'gaehn', zett: 'schnarch', saegezett: 'schnarch', strom: 'knister', spucke: 'spuck', kaktus: 'spuck', muffin: 'ofen', chilimuffin: 'ofen', torte: 'ofen', nashorn: 'galopp', jungnashorn: 'galopp', uhr: 'ticken', kralle: 'kratz', topf: 'wurf', mecker: 'mecker' };
const ABIL_SND = { wild: 'miau', gipfel: 'jodel', raubzug: 'schack', vollepulle: 'platsch', schlaflied: 'schlaflied', starkstrom: 'donner', schildwall: 'trommel', drama: 'platsch', stampede: 'herde', nochmal: 'zurueck', garten: 'graben' };
const BOOM_SND = { honig: 'honig', schnee: 'schnee', frost: 'schnee', feuerball: 'feuer', flamme: 'feuer', gas: 'dunst', stinki: 'dunst', magie: 'magie', licht: 'magie', spuck: 'platsch', ball: 'platsch', schaum: 'platsch', ei: 'plopp', farbe: 'klecks', stampf: 'faust', spucke: 'klecks', kaktus: 'klecks', saft: 'platsch', beben: 'faust', topf: 'klirr' };
/** Aufzählung mit „und“ vor dem letzten */
const und = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0] || '');
const uhr = s => `${floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
/** weiche Trennstellen, damit lange Namen auf schmalen Knöpfen umbrechen */
const trenn = n => n.replace(/^(Riesen|Mond|Trommel|Dornen|Stachel|Nuss|Über|Stink|Schaf|Honig|Damm|Beute|Kegel|Farb|Brenn|Netz|Raub|Schlaf|Stark|Schild|Zeit)(?=[a-zäöü])/, '$1\u00AD');
export const flagIcons = f => [f & CAMO ? ico('camo') : null, f & REGEN ? ico('regen') : null, f & CRUST ? ico('crust') : null];

/** Takt für das Einzelspiel */
export class SoloDriver {
  constructor() { this.q = []; this.acc = 0; }
  send(c) { this.q.push(c); }
  advance(dt, ses) {
    const S = ses.sim.S; if (S.paused) { if (this.q.length) ses.step(this.q.splice(0)); return; }
    this.acc = min(this.acc + dt * TPS * S.speed, STEP_MAX); let n = 0; const t = performance.now();
    while (this.acc >= 1 && !S.paused) { this.acc--; ses.step(this.q.length ? this.q.splice(0) : null); if (++n > 1 && performance.now() - t > 24) { this.acc = min(this.acc, 1); break; } }
  }
  get frac() { return min(1, this.acc); }
  close() { /* nichts offen */ }
}

export class Session {
  constructor(app, o) {
    this.app = app; this.view = app.view; this.cv = app.cv; this.me = o.me || 0; this.drv = o.drv || new SoloDriver(); this.link = o.link || null; this.wasDuo = o.link ? 1 : 0;
    this.sim = new Sim(o.S); this.bleche = this.link ? [] : blechPlaetze(o.S).filter(i => i !== this.me).map(i => new Mitspieler(this.sim, i)); /* Computer-Mitspieler */ this.tally = new Tally(this.sim, this.me, new Zaehler(this.sim, this.me, l => this.missionen(l))); this.sel = 0; this.pl = null; this.fus = 0; this.kat = ''; this.t = 0; this.hud = 0; this.cp = null; this.over = o.S.phase === 'won' || o.S.phase === 'lost' ? 1 : 0; this.tut = o.tut ? 1 : 0; this.pingM = 0; this.cutT = 0; this.msgs = []; this.sellT = 0; this.nw = 0; this.beute = o.beute || new Beute(o.S, this.me); /* zählt mit, was das Spiel einbringt */ if (o.cp) this.cp = o.cp;
    { const wer = i => i === this.me ? aussehen(store.p) : this.link ? this.link.aussehen(i) : lies(''); this.aus = o.aus || o.S.pl.map((_, i) => wer(i)); const wirt = this.aus[this.link ? 0 : this.me]; this.view.kuchen = wirt.ku; this.view.decke = wirt.de || 'rot'; this.view.effekt = store.p.ef; this.view.skins = this.aus.map(a => a.sk); } // Aussehen aller Plätze: reine Optik, steht nicht im Spielzustand. Zusammen gelten Kuchen und Decke der Person, die den Raum eröffnet hat, den Platzeffekt sieht jede Person nur bei sich
    this.view.setMap(o.S.map, o.S.pl.length); this.view.dim = 0; this.view.tore = 1; this.view.torA = o.S.phase === 'build' ? 1 : 0; for (const t of o.S.tw) this.view.towerView(t); this.view.gehAn = 1; this.view.gehNeu = [0, 1, 2].map(i => store.p.fund[o.S.map + '.' + i] ? 0 : 1); // Geheimnisse: Jede Person sucht für sich, auch zu zweit
    this.plausch = new Plausch(this); this.build(); this.bind(); this.layout(); this.dunkel(); if (!o.S.paused || this.link) this.keep(); this.music(); if (o.S.phase === 'won' || o.S.phase === 'lost') this.finish(o.S.phase === 'won', !!this.link || o.S.phase === 'lost' || !o.S.seed || !!store.p.done[o.S.seed]); /* ein Sieg, der noch nicht belohnt ist, wird es jetzt */ if (o.S.paused && !this.link) this.cmd({ k: 'pause', v: 0 });
  }
  get S() { return this.sim.S; }
  /** trägt der Turm einen Skin? Zusammen zählt, was die Person anhat, der er gehört */
  skin(t) { const a = this.aus[t.p]; return a && a.sk[t.t] ? 1 : 0; }
  get mine() { return this.S.pl[this.me]; }
  /** Nummern aller anderen, die noch mitspielen */
  get andere() { const l = []; this.S.pl.forEach((p, i) => { if (i !== this.me && !p.gone) l.push(i); }); return l; }
  get duo() { return !this.weg && this.S.pl.some((p, i) => i !== this.me && !p.gone); } // weg = erst nach dem Spielende gegangen
  /** Wer hat die Pause begonnen? Nach dem Neuladen weiß man es zu mehreren nicht mehr */
  pauser() { const l = this.andere; return l.includes(this.pzW) ? this.name(this.pzW) : l.length === 1 ? this.name(l[0]) : 'Jemand'; }
  /** Namen aufgezählt: „Mia, Ben und Zoe“ */
  namen(l) { return und(l.map(i => this.name(i))); }
  cmd(c) { this.drv.send({ ...c, p: this.me }); }
  music() { const S = this.S, b = S.phase === 'run' && (roundDef(S.round, grad(S)).some(g => ENEMIES[g.t].boss === 2) || S.round + (grad(S).ab || 0) >= 60); audio.music(b ? 'boss' : 'spiel'); }

  // ---------- Takt ----------
  step(cmds) { const B = this.bleche; for (const c of B) cmds = c.mit(cmds); this.sim.step(cmds); const ev = this.sim.ev; if (cmds || ev.length) this.zeig = 4; for (let i = 0; i < ev.length; i++) { const e = ev[i]; try { if (i < 700 || e[0] !== 'pop') this.view.event(this.sim, e); this.event(e); for (const c of B) c.hoer(e); } catch (x) { console.error(x); } } ev.length = 0; } // geht bei einem Ereignis etwas schief, kommen die übrigen trotzdem an, sonst bliebe das Spiel stehen
  /** das Feld zeichnen, ohne dass Zeit vergeht */
  male() { const S = this.S; this.view.draw(this.sim, this.drv.frac, 0, this.still ? -1 : S.phase === 'lost' ? 0 : S.speed); }
  frame(dt) {
    this.t += dt; this.drv.advance(dt, this); const S = this.S; const p = this.pl; if (p && p.show) { const frei = this.sim.canPlace(p.t, p.x, p.y), gold = !this.tabu(p.t) && this.mine.gold >= this.price(p.t, p.x, p.y); p.ok = frei && gold; p.bald = frei && !gold; this.view.place = p; } else { if (this.pend && this.t > this.pend.t1) this.pend = null; this.view.place = this.pend; } // Gast: Vorschau bleibt stehen, bis der Gastgeber bestätigt
    this.view.sel = this.sel; if (this.neuFrei && !this.view.stage.ziel) { this.neuFrei = 0; this.frei(); } const still = this.still; if (this.app.ruhe < 1 || this.view.offen) this.zeig = 4;
    if (!still || this.zeig > 0) { if (this.zeig > 0) this.zeig--; this.view.draw(this.sim, this.drv.frac, dt, still ? -1 : S.phase === 'lost' ? 0 : S.speed); }
    const pu = this.puls && this.app.ruhe < 60 && (this.t - this.puls) % 9 < 3; if (pu !== this.pu) { this.pu = pu; this.el.go.classList.toggle('puls', !!pu); } // „Los!“ klopft zweimal und ruht dann: Eine Dauerbewegung hielte das Gerät ständig wach
    if ((this.hud -= dt) <= 0) { this.hud = 0.12; this.refresh(); } this.plausch.tick(dt);
    this.ana.tick(dt); for (const e of this.emos || []) { const [x, y] = this.view.stage.project(e.x, e.y, 100); e.el.style.left = x - 36 + 'px'; e.el.style.top = y - 60 + 'px'; }
  }
  /** Pause oder Auswertung: Das Bild steht, gezeichnet wird nur nach einer Berührung oder einem Befehl (zeig) */
  get still() { return !!this.S.paused || (!!this.over && this.t > this.overT + 6 && !!topDialog()); }
  /** gewünschte Bilder pro Sekunde: im Bau und in der Pause spart das Spiel Strom */
  get fps() {
    const r = this.app.ruhe; if ((this.pl && (this.pl.show || !this.pl.arm)) || this.t < this.busy) return 60; if (this.still) return r < 0.6 || this.view.offen ? 30 : 4;
    const q = store.p.set.q; return this.S.phase === 'run' ? (q === 'spar' || (q === 'auto' && this.app.knapp) ? 30 : 60) : r > 40 || topDialog() ? 15 : r > 12 ? 20 : 30;
  }
  price(k, x, y) { return this.sim.price(this.me, k, x, y); }
  /** Stand für einen Speicherplatz */
  snapshot() { const S = JSON.parse(this.sim.serialize()); if (!this.link) S.paused = 0; return { S, cp: this.link || S.phase === 'build' ? undefined : this.cp || undefined, me: this.me, t: Date.now() }; }
  keep() {
    if (!this.link && this.wasDuo) { this.wasDuo = 0; const c = store.loadGame(), f = store.free() || 's0'; if (c && !sameGame(c, { S: this.S }) && store.put(f, { ...c, ab: 1 })) this.mel([ico('save'), h('p', `Dein angefangenes Einzelspiel liegt jetzt ${f === 's0' ? 'als Sicherung bei den Spielständen' : 'auf Platz ' + f[1]}.`)], 5000); }
    if (this.link) { if (this.me === 0) store.saveCoop({ code: this.link.code, S: this.S, sitze: this.link.sitze }); return; } if (this.S.phase === 'build' || !this.cp) this.cp = this.sim.serialize(); // cp = Stand vor der Runde, für „Runde wiederholen“
    store.saveGame({ S: this.S, cp: this.S.phase === 'build' ? undefined : this.cp, me: this.me, t: Date.now() });
  }
  /** neuer Spielstand vom Gastgeber: Ansicht darauf umstellen */
  swap(sim, drv) { this.sim = sim; this.drv = drv; this.zeig = 4; this.tally.sim = this.tally.mis.sim = sim; const v = this.view; v.reset(); for (const t of sim.S.tw) v.towerView(t).born = -9; this.markiere(); this.select(sim.byT.has(this.sel) ? this.sel : 0); this.gs = ''; this.abs = null; this.hud = 0; this.ana.reset(); this.closeAsk(); const ph = sim.S.phase; if (ph === 'build' || ph === 'run') { this.over = 0; if (this.ed) this.ed.close(); } else if (!this.over) this.finish(ph === 'won'); this.dunkel(); this.duoBar(); }
  /** Jemand ist nicht erreichbar. Fehlen nicht alle, kann der Gastgeber ohne die Fehlenden weitermachen */
  away(on) {
    if (this.aw) { this.aw.close(); this.aw = null; } if (!on || this.dead) return; const L = this.link, self = !L.up_, f = L.fehlen, n = und(f.map(s => L.nameVon(s))), viele = f.length > 1, rest = !this.me && L.dabei.length > f.length, wirt = f.includes(0) || !this.me || self;
    this.aw = dialog(self ? 'Keine Verbindung' : 'Warte auf ' + n, h('p', self ? 'Deine Internetverbindung ist weg. Sobald sie wieder da ist, geht es weiter.' : `${n} ${viele ? 'sind' : 'ist'} gerade nicht erreichbar. Sobald die Verbindung steht, geht es von selbst weiter.${wirt ? '' : ` Dauert es zu lange, kann ${L.nameVon(0)} auch ohne ${n} weitermachen.`}`), [rest && !self ? btn('gelb', `Ohne ${n} weiter`, () => { for (const s of [...f]) L.ohne(s); }) : wirt ? btn('gelb', 'Allein weiterspielen', () => this.alone()) : null, btn('grau', 'Zum Menü', () => this.app.leaveGame())].filter(Boolean), { fest: 1 });
  }
  /** aus dem gemeinsamen Spiel ein Einzelspiel machen; die Türme der anderen gehen auf uns über */
  alone() { const l = this.link; if (!l) return; if (this.aw) { this.aw.close(); this.aw = null; } if (this.over) { l.leave(); return this.nachher(); } this.link = null; l.leave(); const o = this.andere; this.drv = new SoloDriver(); this.sim.S.paused = 0; if (this.pm) this.pm.close(); this.step([...o.map(p => ({ k: 'leave', p })), { k: 'ready', v: 0, p: this.me }]); this.gs = ''; this.keep(); }
  mateLeft() { const raus = this.link && this.link.ausgeladen && !this.over, a = this.andere, n = this.name(a.includes(0) ? 0 : a[0]); if (this.aw) { this.aw.close(); this.aw = null; } if (this.over) { this.mel([ico('solo'), h('p', n + ' hat den Raum verlassen.')], 4000); return this.nachher(); } const d = dialog(raus ? 'Die anderen sind weiter' : n + ' ist gegangen', h('p', (raus ? 'Du warst länger nicht erreichbar, deshalb spielen sie ohne dich. ' : this.me && a.length > 1 ? 'Damit ist der Raum zu. ' : '') + 'Du kannst allein weiterspielen. Alle Türme und das Gold gehören dann dir.'), [btn('grau', 'Zum Menü', () => { d.close(); this.alone(); this.app.quitGame(); }), btn('gruen', 'Allein weiterspielen', () => { d.close(); this.alone(); })], { fest: 1 }); this.drv = new SoloDriver(); this.sim.S.paused = 1; }
  /** Das andere Gerät ist nach dem Spielende gegangen. Die Auswertung zeigt noch alle, erst mit dem Freispiel gehören uns alle Türme */
  nachher() { this.link = null; this.weg = 1; this.drv = new SoloDriver(); if (this.ed && this.ed.isConnected) { this.ed.close(); this.endD(); } }

  // ---------- Ereignisse: Ton, Anzeige, Fortschritt ----------
  event(e) {
    const S = this.S, me = this.me, pan = x => this.port ? 0 : x / W * 2 - 1; this.tally.event(e);
    switch (e[0]) {
      case 'shoot': { const k = SHOT_SND[e[2]]; if (k) { const t = this.sim.byT.get(e[1]); audio.play(k, 0.8, t ? pan(t.x) : 0); } break; }
      case 'nova': audio.play(e[4] === 'frost' ? 'schnee' : e[4] === 'aurora' ? 'magie' : 'dunst', 0.9, pan(e[1])); break;
      case 'beam': if (e[1] === 'lupe') audio.play('brutzel', 0.6 + (e[5] || 0) * 0.4); else audio.play(e[1] === 'faust' ? 'faust' : e[1] === 'wblitz' ? 'donner' : e[1] === 'blitz' ? 'blitz' : e[1] === 'hypno' ? 'hypno' : e[1] === 'feder' ? 'feder' : 'magie', 0.9); break;
      case 'boom': audio.play(BOOM_SND[e[4]] || 'bumm', min(1.2, 0.5 + e[3] / 130), pan(e[1])); break;
      case 'pop': audio.play('plopp', 1, pan(e[1])); break;
      case 'imm': audio.play('pling', 0.8, pan(e[1])); break;
      case 'suck': case 'gulp': audio.play('schluck', 0.8, pan(e[1])); break;
      case 'egg': audio.play('wurf', 0.6); break;
      case 'rx': audio.play(['feuer', 'schnee', 'bumm', 'blitz', 'donner'][e[1]], 0.9, pan(e[2])); break;
      case 'prall': audio.play('prall', 0.7 + min(10, e[3]) * 0.04, pan(e[1])); break;
      case 'pick': audio.play('tacker', 0.7, pan(e[1])); break;
      case 'klau': if (e[3]) audio.play('muenze', 0.5, pan(e[1])); break;
      case 'wach': audio.play('prall', 0.4, pan(e[1])); break;
      case 'raus': case 'heim': audio.play('quiek', e[0] === 'raus' ? 0.9 : 0.5, pan(e[1])); break;
      case 'hieb': audio.play('faust', 0.45, pan(e[1])); break;
      case 'knab': audio.play('schluck', 0.5, pan(e[1])); break;
      case 'ramm': audio.play('faust', 0.6, pan(e[1])); break;
      case 'happs': audio.play('schnapp', e[6] ? 0.9 : 0.6, pan(e[1])); break;
      case 'flick': audio.play('fertig', 0.35, pan(e[1])); break;
      case 'kratz': if (e[4]) audio.play('faust', 0.6, pan(e[1])); break;
      case 'neun': audio.play('miau', 0.8, pan(e[1])); break;
      case 'mecker': if (e[6]) audio.play('mecker', 0.35, pan(e[1])); break;
      case 'gipfel': audio.play('mecker', 1.2); break;
      case 'daheim': audio.play('setzen', 0.35); break;
      case 'place': audio.play('setzen'); if (e[2] === me) { this.pend = null; this.markiere(); if (this.tut === 1) this.tutor(2); this.busy = this.t + 1; if (e[3] && this.last !== e[1]) { this.last = e[1]; } } break;
      case 'up': audio.play('ausbau', e[2] === me ? 1 : 0.5); if (this.tut === 3 && e[2] === me) this.tutor(4); break;
      case 'sell': audio.play('muenzen'); break;
      case 'fuse': { audio.play('kessel'); const t = this.sim.byT.get(e[1]); if (t && (e[2] === me || e[6])) { const mx = mixKey(e[9] || '', e[3]), E = essenz(t.t, e[3], e[10]); this.mel([hero(t.t, t.a, t.b, mx, '', this.skin(t)), h('div', h('h3', fusionName(t.t, mx, bitsOf(t))), h('p', (e[9] ? 'Dazu ' : ''), h('b', E.t + ': '), E.d))], 5200); } break; }
      case 'abil': audio.play(e[1] === 'nuss' ? 'zauber' : e[1] === 'ruelps' ? 'bruellen' : e[1] === 'beute' ? 'muenzen' : e[1] === 'unwetter' ? 'donner' : e[1] === 'kegeln' ? 'stamm' : ABIL_SND[e[1]] || 'zauber'); this.cut(e[1], e[5]); break;
      case 'deny': if (e[1] === me) { this.pend = null; this.deny(e[2]); } break;
      case 'gold': audio.play('muenze', 0.7); break;
      case 'leak': audio.play('mampf', 1); { const c = this.el.cake; c.classList.remove('weg'); void c.offsetWidth; c.classList.add('weg'); } break;
      case 'boss': audio.play('bruellen', 0.9); this.wave(ENEMIES[e[1]].name, 'Achtung, Boss!'); break;
      case 'roar': audio.play('bruellen'); break;
      case 'bossDead': audio.play('bossweg'); break;
      case 'stun': audio.play('platsch', 1.1, pan(e[2])); break;
      case 'sauber': audio.play('platsch', 0.6, pan(e[2])); audio.play('pling', 0.7, pan(e[2])); break;
      case 'rutsch': audio.play('klecks', 0.8, pan(e[2])); break;
      case 'drop': if (e[1] === 'sprung') audio.play('sprungfeder', 0.9, pan(e[2])); break;
      case 'round': this.rt = this.t; this.dunkel(); if (this.finster(e[1])) { audio.play('gong', 0.8); this.wave('Finstere Runde ' + e[1], this.finster(e[1])); } else this.wave('Runde ' + e[1], e[2] > 1 ? `in ${e[2]} Schüben` : S.free ? 'Freispiel' : 'von ' + grad(S).end); audio.play('start'); this.music(); this.fresh(e[1]); if (this.tut === 2) this.tutor(0, 1); this.keepAwake(1); break;
      case 'wave': this.wave('Schub ' + e[1], e[1] === e[2] ? 'Der letzte und größte!' : 'von ' + e[2]); audio.play('start', 0.7); break;
      case 'back': this.mel([kuchen(this.view.kuchen), h('p', `Frisch aus der Backstube: ${e[1]} ${e[1] === 1 ? 'Kuchenstück' : 'Kuchenstücke'} mehr.`)], 2600); break;
      case 'bonus': if (e[1] === me) { this.bonus = e[2]; for (const s of this.sim.st.values()) if (s.air === 2) { this.busy = max(this.busy || 0, this.t + 1.1); break; } } break; // Türme mit Flugschein landen jetzt: so lange flüssig zeichnen
      case 'roundEnd': this.endRound(e[1], e[3]); this.dunkel(); break;
      case 'won': this.finish(1); break;
      case 'lost': this.finish(0); break;
      case 'weiter': { // jemand hat bezahlt, es geht genau hier weiter
        const ich = e[1] === me; if (ich) zahleWeiter(); this.over = 0; if (this.ed) this.ed.close(); this.gs = ''; this.keep(); this.keepAwake(1); this.music(); audio.play('gewonnen', 0.7); this.busy = this.t + 1;
        this.mel([kuchen(this.view.kuchen), h('div', h('h3', 'Weiter geht’s!'), h('p', `${ich || !this.duo ? '' : this.name(e[1]) + ' hat Goldeicheln gegeben. '}Der Kuchen ist wieder ganz, und du hast ${num(WEITER.gold)} Gold mehr.`))], 4200); break;
      }
      case 'pause': this.pzW = e[1]; this.keepAwake(!e[2] && (S.phase === 'run' || S.auto)); if (!e[2] && e[1] !== me && this.pm) this.pm.close(); if (this.duo && e[1] !== me && !e[2] && !(this.link && (this.link.auto || this.link.away))) this.mel([ico(e[2] ? 'pause' : 'play'), h('p', `${this.name(e[1])} ${e[2] ? 'macht eine Pause.' : 'spielt weiter.'}`)], 2200); break;
      case 'gift': audio.play('geschenk'); this.mel([ico('gift'), h('p', e[1] === me ? `Du verschenkst ${num(e[2])} Gold${this.andere.length > 1 ? ' an ' + this.name(e[3]) : ''}.` : `${this.name(e[1])} schenkt ${e[3] === me ? 'dir' : this.name(e[3])} ${num(e[2])} Gold!`)], 2800); break;
      case 'ping': audio.play('ruf'); break;
      case 'emo': this.emote(e[1], e[2]); break;
      case 'ask': if (e[2] === me) this.asked(); else if (e[1] === me) this.mel([ico('duo'), h('p', `${this.name(e[2])} wird gefragt …`)], 2500); break;
      case 'askNo': this.closeAsk(); if (e[2] === me) this.mel([ico('x'), h('p', `${this.name(e[1])} möchte den Turm behalten.`)], 2800); break;
      case 'askEnd': this.closeAsk(); break;
      case 'turbo': { const ich = e[1] === me, a = this.andere, viele = a.length > 1, n = this.name(ich ? a[0] : e[1]), s = (i, t) => this.mel([ico(i), h('p', t)], 2600, 'tempo'); if (e[2] === 0) { if (ich) s('fast5', viele ? 'Die anderen werden gefragt …' : `${n} wird gefragt …`); else audio.play('ruf'); } else if (e[2] === 1) { audio.play('start'); s('fast5', 'Blitztempo! Fünfmal so schnell.'); } else if (e[2] === 2) { if (!ich) s('x', `${n} möchte lieber nicht so schnell.`); } else if (e[2] === 3) { if (!ich) s('fast' + this.S.speed, `${n} hat das Blitztempo beendet.`); } else if (e[2] === 5) { const w = a.filter(i => !(this.S.tj >> i & 1)); if (w.length) s('fast5', ich ? `Jetzt ${w.length > 1 ? 'fehlen' : 'fehlt'} noch ${this.namen(w)}.` : `${n} ist dabei.`); } else if (ich) s('x', viele ? 'Nicht alle haben geantwortet. Das Tempo bleibt.' : `${n} hat nicht geantwortet. Das Tempo bleibt.`); break; }
      case 'leave': this.mel([ico('solo'), h('p', e[1] === me ? 'Du hast das Spiel verlassen.' : this.andere.length ? `${this.name(e[1])} ist gegangen. Türme und Gold sind unter euch aufgeteilt.` : 'Du spielst allein weiter. Alle Türme gehören jetzt dir.')], 4200, 'leave'); if (S.paused && this.pzW === e[1] && this.link && !me && this.andere.length) this.cmd({ k: 'pause', v: 0 }); /* seine Pause endet mit ihm */ this.select(this.sel); this.paintShop(); this.duoBar(); break;
      case 'poof': if (SHOT_SND[e[3]] === 'stamm') audio.play('stamm', 0.6); break;
      case 'mini': audio.play('tacker'); break;
    }
  }
  name(p) { return p === this.me && !this.duo ? 'Du' : (this.S.pl[p] && this.S.pl[p].name) || 'Dein Gegenüber'; }
  /** lang: Zahl der Schübe, 0 = kurze Runde */
  endRound(r, lang) {
    this.markiere(); // um Mitternacht gibt es neue Aufträge
    const S = this.S, B = this.beute, d = Math.round(roundXP(r, grad(S), store.p.perks, lang) * (this.kennt() ? 0.5 : 1)), up = B.messe(() => addXP(d)), be = B.messe(() => fuerRunde(S.kap ? 0 : r, lang)); audio.play(be.korb ? 'korb' : 'fertig', 0.8); for (const u of up) this.rankUp(u); this.klassen(B.messe(() => uebe(S, this.me, lang))); this.passlohn(); this.erfolge(); this.kuchenDa(); store.save(); B.merke(); this.music();
    setTimeout(() => { if (!this.dead && this.S.phase === 'build') this.keep(); }, 60);
    if (this.bonus || be.n) { // im Picknickkorb liegt mehr: etwas größer, sonst genauso flüchtig
      const t = `Runde ${r} geschafft${this.bonus ? `: +${num(this.bonus)} Gold` : ''}`, plus = be.n ? h('b.bplus', { title: beeren(be.n) }, '+' + be.n, ico('beere')) : null; this.bonus = 0;
      if (be.korb) this.mel(h('.korbm', ico('korb'), h('.grow', h('h3', 'Picknickkorb!'), h('p', t)), plus), 2700, 'r'); else this.mel([ico('coin'), h('p', t), plus], 1900, 'r');
    }
    if (this.tut === 0 && this.tutN === 1) { this.tutN = 2; this.tutor(3); } else if (this.tut === 4 && r >= 4 && this.sim.D.mix !== 0 && new Set(S.tw.map(t => t.t)).size > 1) this.tutor(5);
    if (r > 1 && !this.tut && !this.tutN && !store.p.seen.ana && !this.ana.on) { store.p.seen.ana = 1; this.mel([ico('chart'), h('div', h('h3', 'Schadensanalyse'), h('p', 'Tippe oben auf die drei Balken. Dann klappt eine Liste auf, welcher Turm wie viel Schaden macht. Noch ein Tipp, und sie ist wieder weg.'))], 6500); }
    this.keepAwake(S.auto);
  }
  rankUp(u) { audio.play('neu'); this.mel([h('span.zahl', { style: 'font:900 30px Londrina Solid' }, u.r), h('div', h('h3', 'Neuer Rang!'), h('p', [u.t.length ? `Neu im Laden: ${u.t.map(k => `${TOWERS[k].name} (${KATEGORIEN[TOWERS[k].kat].n})`).join(', ')}. ` : '', u.m.length ? `Neue ${u.m.length > 1 ? 'Karten' : 'Karte'}: ${u.m.map(k => MAPS[k].name).join(', ')}. ` : '', u.e ? 'Dazu 1 Goldeichel.' : u.t.length || u.m.length ? '' : `Du bist jetzt: ${rankTitle(u.r)}.`])), ...u.t.map(k => hero(k))], 5200); if (u.t.length) this.paintShop(); }
  /** Turmarten, die eine Klasse aufgestiegen sind */
  klassen(l) {
    if (!l.length) return; const neu = !store.p.seen.schule; store.p.seen.schule = 1; audio.play('neu', 0.6); const eine = l.length === 1;
    this.mel([ico('hut'), h('div', h('h3', eine ? `${TOWERS[l[0][0]].short}: Klasse ${l[0][1]}` : 'Neue Klassen'), h('p', [eine ? '' : l.map(([k, n]) => `${TOWERS[k].short}: Klasse ${n}`).join(', ') + '. ', neu ? 'Türme lernen durch Mitspielen dazu. Im Baumhaus in der Turmschule bestimmst du, was sie ab dem nächsten Spiel besser können.' : eine ? 'Ein Lernpunkt wartet in der Turmschule.' : 'In der Turmschule warten Lernpunkte.'])), ...l.slice(0, innerWidth < 360 ? 1 : 3).map(([k]) => hero(k, 0, 0, null, '', this.aus[this.me].sk[k]))], neu ? 7000 : 3200);
  }
  /** geschaffte Missionen, siehe missionen.js */
  missionen(l) {
    for (const r of l) {
      this.beute.mission(r); audio.play('neu'); const M = r.m && MISSIONEN[r.m.k];
      this.mel([ico('mission'), h('div', h('h3', M ? `${r.a === 'd' ? 'Tagesmission' : 'Wochenmission'} geschafft` : r.st === 2 ? 'Alle Missionen geschafft' : 'Halbzeit bei den Missionen'), h('p', [M ? `${M.n}: +${num(r.xp)} Erfahrung${r.ub ? `, +${r.ub} Übung für ${TOWERS[r.m.x].short}` : ''}${r.be ? `, +${beeren(r.be)}` : ''}.` : '', r.eich ? ` ${r.st === 2 ? 'Alle acht' : 'Schon vier'} ${r.a === 'd' ? 'von heute' : 'dieser Woche'}: +${eicheln(r.eich)}!` : '']))], r.eich ? 5600 : 4200);
      for (const u of r.up) this.rankUp(u); this.klassen(r.kl);
    }
  }
  /** erreichte Stufen im Picknick-Pass gutschreiben: nur eine kleine Meldung, kein Fenster */
  passlohn() { const l = this.beute.messe(() => auszahlen()); if (!l.length) return; this.beute.stufen(l); for (const r of l) { for (const u of r.up) this.rankUp(u); this.klassen(r.kl); } audio.play('geschenk'); const m = passMeldung(l); this.mel([m[0], h('div', h('h3', m[1]), h('p', m[2]))], 3600); }
  /** neue Kuchen und Skins in der Vitrine */
  kuchenDa() { const v = vitrineMeldung(l => this.beute.neu(l)); if (!v) return; audio.play('neu'); this.mel([v[0], h('div', h('h3', v[1]), h('p', v[2]))], 4600); }
  erfolge() { for (const [t, d] of erfolgText(this.beute.messe(checkAch))) { audio.play('neu'); this.mel([ico('cup'), h('div', h('h3', t), h('p', d))], 4600); } }
  /** neue Glibberarten beim ersten Auftauchen vorstellen */
  fresh(r) { const s = store.p.seen; for (const g of roundDef(r, grad(this.S))) { const E = ENEMIES[g.t]; if (!s[E.key]) { s[E.key] = 1; if (g.t > 0) this.mel([glib(g.t), h('div', h('h3', 'Neu: ' + E.name), h('p', E.desc))], 6200); } for (const [f, k, n, d] of [[CAMO, 'camo', 'Getarnte Glibber', 'Nur Türme mit Tarnblick können sie sehen.'], [REGEN, 'regen', 'Sprudel-Glibber', 'Sie wachsen nach, wenn man sie zu lange laufen lässt.'], [CRUST, 'crust', 'Verkrustete Glibber', 'Halten doppelt so viel aus.']]) if (g.f & f && !s['f' + f]) { s['f' + f] = 1; this.mel([ico(k), h('div', h('h3', n), h('p', d))], 6200); } } }

  // ---------- Aufbau der Anzeige ----------
  build() {
    const E = this.el = {}, r = this.root = h('.scr.spiel', { style: 'padding:0;pointer-events:none;animation:none' });
    E.lives = h('span'); E.gold = h('span'); E.round = h('span'); E.cake = h('.pill', { title: KUCHEN[this.view.kuchen].n }, kuchen(this.view.kuchen), E.lives);
    E.hl = h('.hud#hl', E.cake, h('.pill', { title: 'Gold' }, ico('coin'), E.gold), h('.pill', { title: 'Runde' }, ico('clock'), E.round, E.schub = h('.schub', { hidden: true })));
    E.speed = btn('gelb', ico('fast1'), () => this.tempo(), { title: 'Tempo', 'aria-label': 'Tempo ändern' }); E.auto = btn('grau', 'Auto', () => { const v = this.S.auto ? 0 : 1; this.cmd({ k: 'auto', v }); }, { title: 'Runden automatisch starten' }); E.auto.classList.add('mini'); E.pause = btn('blau', ico('pause'), () => this.pauseMenu(), { title: 'Pause', 'aria-label': 'Pause' }); for (const b of [E.speed, E.pause]) b.classList.add('rund');
    this.ana = new Analyse(this); E.hr = h('.hud#hr', this.ana.btn, E.lupe = btn('grau', ico('lupe'), () => this.lupe(), { title: 'Heranzoomen', 'aria-label': 'Heranzoomen' }), E.auto, E.speed, E.pause); E.lupe.classList.add('rund');
    E.waren = h('.roll.waren'); E.abil = h('.roll#abil'); E.katk = h('button.kat.katk', { onclick: () => { audio.play('klick'); E.shop.classList.toggle('kats'); } }); E.katl = h('.katl', { role: 'group', 'aria-label': 'Kategorien' }, ['', ...Object.keys(KATEGORIEN)].map(k => this.katTafel(k, h('button.kat', { title: k ? KATEGORIEN[k].d : 'Alle Türme, die günstigsten zuerst.', onclick: () => { audio.play('klick'); this.katWahl(k); } })))); E.shop = h('#shop', E.katk, E.katl, E.waren, E.abil); E.go = btn('gruen', '', () => this.start(), { id: 'go', ton: 'klick' });
    E.vor = h('#vor'); E.hin = h('#hin', { 'aria-live': 'polite' }); E.duo = h('#duo'); E.hl.append(E.duo); r.append(E.hl, E.hr, E.vor, E.shop, E.go, E.hin); for (const x of r.children) if (!['hin', 'vor', 'hl', 'hr'].includes(x.id)) x.style.pointerEvents = 'auto';
    document.getElementById('ui').append(r); this.paintShop(); this.duoBar(); this.refresh(1); if (this.tut) this.tutor(1);
  }
  /** Spielt dieser Turm hier mit? In der Geschichte helfen auch Tiere, die man sonst noch nicht hat, und manche Stufen erlauben nur bestimmte */
  darf(k) { const S = this.S; if (!S.kap) return hasTower(k); const n = grad(S).nur; return n ? n.includes(k) : hasTower(k) || freund(store.p.ge, k); }
  /** Stufe der Geschichte, die schon geschafft ist: Noch einmal gespielt bringt sie halb so viel Erfahrung */
  kennt() { const S = this.S; return !!S.kap && !!((store.p.ge.s[S.kap] | 0) & (S.kr ? 8 : 1)); }
  paintShop() {
    const E = this.el, da = k => this.darf(k); clear(E.waren); this.ware = {}; for (const k of sortiert('', da, store.p.set.ord === 'rang' ? k => TOWERS[k].rank : k => this.price(k))) { const T = TOWERS[k], ok = da(k), pr = h('span'); if (!ok && this.S.kap) continue; const b = h('button.ware' + (ok ? '' : '.zu'), { title: ok ? `${T.name}: ${T.desc}` : `Ab Rang ${T.rank}`, 'aria-label': ok ? T.name : 'Gesperrt bis Rang ' + T.rank }, heroBald(k, 0, 0, null, '', this.aus[this.me].sk[k]), ok ? h('.preis', ico('coin'), pr) : h('.ab', 'Rang ' + T.rank)); this.ware[k] = { b, pr, ok, c: -1 }; if (ok) this.dragFrom(b, k); else b.onclick = () => { audio.play('nein'); this.deny(`${T.name} gibt es ab Rang ${T.rank}.`); }; E.waren.append(b); } this.hud = 0; this.katBild(); this.sollK = ''; this.markiere();
  }
  /** Erlaubt ein offener Auftrag auf dieser Karte nur bestimmte Türme, tragen sie im Laden ein kleines Zeichen, bis man einen anderen aufstellt. Wurde das Spiel über den Auftrag gestartet, sind die anderen grau und stehen hinten */
  markiere() { const u = vorgabe(this.S, this.me) || [], grau = beschraenkt(this.S, this.me), n = u.join() + grau; if (n === this.sollK) return; this.sollK = n; this.nur = grau ? u : null; for (const k in this.ware) { const b = this.ware[k].b, z = b.querySelector('.soll'), an = u.includes(k); b.classList.toggle('tabu', this.tabu(k)); if (an && !z) b.append(h('span.soll', { title: 'Für deinen Auftrag erlaubt' }, ico('mission'))); else if (!an && z) z.remove(); } }
  /** gehört dieser Turm nicht zum Auftrag, über den das Spiel gestartet wurde? */
  tabu(k) { return !!this.nur && !this.nur.includes(k); }
  /** Auftrag für dieses Spiel sein lassen: alle Türme wieder frei */
  freigeben(k) { this.S.nur = null; this.markiere(); this.unplace(); this.pick(k); if (this.S.phase === 'build') this.keep(); }
  // ---------- Kategorien im Laden: auf großen Bildschirmen immer zu sehen, sonst klappt der Knopf mit der aktuellen sie auf ----------
  katTafel(k, b) { const K = KATEGORIEN[k]; b.dataset.k = k; clear(b).append(ico(K ? K.ico : 'alle'), h('span', K ? K.n : 'Alle')); return b; }
  /** k = '' zeigt alle Türme */
  katWahl(k) { const E = this.el, W = E.waren; E.shop.classList.remove('kats'); if (k !== this.kat) { this.kat = k; this.katBild(); W.scrollTop = W.scrollLeft = 0; } }
  katBild() {
    const E = this.el, k = this.kat; for (const j in this.ware) this.ware[j].b.hidden = !!k && TOWERS[j].kat !== k;
    this.katTafel(k, E.katk).setAttribute('aria-label', `Kategorie: ${k ? KATEGORIEN[k].n : 'Alle'}. Andere wählen`); for (const b of E.katl.children) { const an = b.dataset.k === k; b.classList.toggle('an', an); b.setAttribute('aria-pressed', an); }
  }
  layout() {
    const L = this.el.shop, auf = L.classList.contains('faeh'); L.classList.remove('faeh'); // gemessen wird der Laden, nicht die aufgeklappten Fähigkeiten
    const w = innerWidth, hh = innerHeight, sh = L.getBoundingClientRect(), port = hh > w, bar = this.el.cake.getBoundingClientRect().bottom; if (port !== this.port) this.view.stage.ganz(); this.port = port;
    this.view.stage.fit(port ? [0, bar + 2, 0, hh - sh.top + 2] : [2, Math.min(bar - 10, 34), w - sh.left + 2, 2]); L.classList.toggle('faeh', auf); this.weiten(); this.frei(); this.nahBild();
  }
  // ---------- Heranzoomen: ändert nur die eigene Ansicht ----------
  get nah() { const s = this.view.stage; return (s.ziel || s.nah).z > 1.001; }
  /** Knopf und Taste: hin zum gewählten Turm, sonst dorthin, wo die eigenen Türme am dichtesten stehen, und wieder zurück */
  lupe() {
    const st = this.view.stage, l = this.S.tw.filter(t => t.t !== 'mini' && t.t !== 'phoenix'); let q = this.sim.byT.get(this.sel); if (!this.nah && !q) { let b = -1; for (const t of l) { const n = l.filter(u => hypot(u.x - t.x, u.y - t.y) < 130).length + (t.p === this.me ? 0.5 : 0); if (n > b) { b = n; q = t; } } }
    if (this.nah) st.fliegen(1); else st.fliegen(2.2, q ? q.x : W / 2, q ? q.y : H / 2); this.nahBild();
  }
  /** nach jeder Änderung des Ausschnitts: flüssig zeichnen, Knopf umstellen */
  nahBild() { this.busy = max(this.busy || 0, this.t + 0.8); this.zeig = 4; const n = this.nah; if (n === !!this.nahAn) return; this.nahAn = n; const b = this.el.lupe, t = n ? 'Ganze Karte' : 'Heranzoomen'; b.replaceChildren(ico(n ? 'lupew' : 'lupe')); b.classList.toggle('gelb', n); b.classList.toggle('grau', !n); b.title = t; b.setAttribute('aria-label', t); if (n) store.p.seen.nah = 1; else this.neuFrei = 1; }
  /** Finger weg: Wer fast ganz herausgezoomt hat, sieht wieder die ganze Karte */
  nahEnde() { const st = this.view.stage; if (st.nah.z < 1.08 && !st.ziel) st.fliegen(1); this.nahBild(); }
  /** Tipp auf eine Stelle, an der sich Türme drängen: einmal auf das Heranzoomen hinweisen */
  nahTipp(x, y) { if (this.nah || store.p.seen.nah || this.tut) return; const st = this.view.stage; if (this.S.tw.filter(t => { const [a, b] = st.project(t.x, t.y, 24); return t.t !== 'mini' && t.t !== 'phoenix' && hypot(a - x, b - y) < 30; }).length < 2) return; store.p.seen.nah = 1; this.mel([ico('lupe'), h('div', h('h3', 'Zu eng zum Treffen?'), h('p', 'Zieh die Karte mit zwei Fingern größer oder tippe oben auf die Lupe.'))], 6000); }
  bind() {
    const cv = this.cv, st = this.view.stage, F = new Map(); let d = null, zwei = null; this.off = []; // F = Finger auf der Karte, zwei = laufende Zwei-Finger-Geste
    const griff = () => { const [a, b] = [...F.values()]; return { l: max(20, hypot(a[0] - b[0], a[1] - b[1])), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
    const on = (t, k, f, o) => { t.addEventListener(k, f, o); this.off.push(() => t.removeEventListener(k, f, o)); };
    on(cv, 'pointerdown', e => {
      if (e.button > 0) return; if (e.isPrimary) { F.clear(); zwei = null; } F.set(e.pointerId, [e.clientX, e.clientY]);
      if (F.size === 2) { try { cv.setPointerCapture(e.pointerId); } catch (x) { /* alte Browser */ } d = null; if (this.pl && !this.pl.drag) this.pl.show = 0; zwei = griff(); return; }
      if (d || F.size > 2) return; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* alte Browser */ } d = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, mv: 0 };
      if (this.pl) { this.pl.lift = 0; this.ghost(e.clientX, e.clientY); }
    });
    on(cv, 'pointermove', e => {
      if (e.pointerType === 'mouse') { this.view.parT[0] = e.clientX / innerWidth * 2 - 1; this.view.parT[1] = e.clientY / innerHeight * 2 - 1; }
      if (F.has(e.pointerId)) F.set(e.pointerId, [e.clientX, e.clientY]);
      if (zwei) { if (F.size === 2) { const n = griff(); st.zoomen(st.nah.z * n.l / zwei.l, zwei.m, n.m); zwei = n; this.nahBild(); } return; }
      if (d && d.id === e.pointerId) { if (hypot(e.clientX - d.x, e.clientY - d.y) > 9) d.mv = 1; if (d.mv && !this.pl) { if (st.nah.z > 1) { st.zoomen(st.nah.z, [d.lx, d.ly], [e.clientX, e.clientY]); this.nahBild(); } d.lx = e.clientX; d.ly = e.clientY; } }
      if (this.pl && !this.pl.drag && (e.pointerType === 'mouse' || (d && d.id === e.pointerId))) { this.pl.lift = e.pointerType === 'mouse' ? 0 : d && d.mv ? 58 : 0; this.ghost(e.clientX, e.clientY); }
    });
    on(cv, 'pointerup', e => {
      F.delete(e.pointerId); if (zwei) { if (F.size < 2) { zwei = null; this.nahEnde(); const [r] = F; if (r && !this.pl) d = { id: r[0], x: r[1][0], y: r[1][1], lx: r[1][0], ly: r[1][1], mv: 1 }; } return; } // der zweite Finger darf weiter schieben
      if (!d || d.id !== e.pointerId) return; const q = d; d = null; if (this.pl) { if (this.pl.arm && !q.mv && this.view.towerAt(this.sim, e.clientX, e.clientY, e.pointerType !== 'mouse')) this.unplace(); /* nur nachgeschaut: ein Tipp auf einen Turm wählt ihn aus */ else { this.drop(e.shiftKey); return; } } if (q.mv) return; const [x, y] = this.view.stage.pick(e.clientX, e.clientY, 4);
      if (this.pingM) { this.pingM = 0; this.duoBar(); if (x > 0 && y > 0 && x < W && y < H) this.cmd({ k: 'ping', x: Math.round(x), y: Math.round(y) }); return; }
      const id = this.view.towerAt(this.sim, e.clientX, e.clientY, e.pointerType !== 'mouse'); if (!id) { const g = geheimAt(this.view, e.clientX, e.clientY, e.pointerType !== 'mouse'); if (g >= 0) { if (this.sel) this.select(0); return this.geheimnis(g); } } audio.play('klick', 0.6); this.select(id === this.sel ? 0 : id); if (e.pointerType !== 'mouse') this.nahTipp(e.clientX, e.clientY);
    });
    on(cv, 'touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // sonst trifft derselbe Fingertipp noch einen Knopf, der gerade erst unter dem Finger erscheint
    on(cv, 'wheel', e => { e.preventDefault(); st.zoomen(st.nah.z * Math.exp(-max(-120, min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? 0.01 : 0.0025)), [e.clientX, e.clientY]); if (e.deltaY > 0 && st.nah.z < 1.08) st.fliegen(1); if (this.pl && !this.pl.drag) this.ghost(e.clientX, e.clientY); this.nahBild(); }, { passive: false });
    on(cv, 'pointercancel', e => { F.delete(e.pointerId); if (zwei) { zwei = null; this.nahEnde(); } if (d && d.id === e.pointerId) { d = null; if (this.pl && !this.pl.drag) this.pl.show = 0; } }); on(cv, 'contextmenu', e => { e.preventDefault(); if (this.pl) this.unplace(); else this.select(0); });
    on(window, 'keydown', e => this.key(e)); on(this.root, 'pointerdown', () => { this.hold = 1; }, true); for (const k of ['pointerup', 'pointercancel']) on(window, k, () => { this.hold = 0; }, true); // während eines Fingerdrucks nichts unter dem Finger austauschen
  }
  /** Eines der drei versteckten Dinge wurde angetippt. Reine Zier, der Spielstand der Partie erfährt nichts davon */
  geheimnis(i) {
    const p = store.p, g = this.view.geh[i], o = g.o, neu = !p.fund[g.k]; geheimTipp(this.view, i, neu); this.busy = max(this.busy || 0, this.t + GEHEIM_DAUER + 0.3); this.zeig = 4; audio.play(o.w, 1, this.port ? 0 : this.view.stage.project(...toField(g.x, g.y))[0] / innerWidth * 1.4 - 0.7);
    if (!neu) return; p.fund[g.k] = 1; const n = gefunden(p.fund, this.S.map); setTimeout(() => { if (!this.dead) audio.play('neu', 0.7); }, 420);
    this.mel([geheimBild(g.k), h('div', h('h3', 'Geheimnis gefunden!'), h('p', `${o.n}. ${n === 3 ? 'Damit hast du auf dieser Karte alle drei.' : `Das ${n === 1 ? 'erste' : 'zweite'} von dreien auf dieser Karte.`}`))], 4200); this.erfolge(); this.kuchenDa(); store.save();
  }
  key(e) {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (topDialog()) { if (k === 'Escape' && !topDialog().fest) topDialog().close(); return; } if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === ' ') { e.preventDefault(); if (this.S.phase === 'build') this.start(); else this.tempo(); } else if (k === 'Escape') { if (this.pl) this.unplace(); else if (this.sel) this.select(0); else this.pauseMenu(); } else if (k === 'p') this.pauseMenu(); else if (k === 's') this.ana.toggle();
    else if (/^[1-9]$/.test(k)) { const l = Object.keys(this.ware).filter(j => this.ware[j].ok && !this.ware[j].b.hidden && !this.tabu(j))[+k - 1]; if (l) this.pick(l); } else if (k === 'k') { const l = ['', ...Object.keys(KATEGORIEN)]; audio.play('klick'); this.katWahl(l[(l.indexOf(this.kat) + 1) % l.length]); } else if (this.sel && (k === 'q' || k === 'w')) this.upgrade(k === 'w' ? 1 : 0); else if (this.sel && (k === 'Delete' || k === 'x')) this.sell(); else if (this.sel && k === 'Tab') { e.preventDefault(); this.target(1); } else if (this.sel && k === 'f') this.fuseList(); else if (k === 'a') this.useAb(0); else if (k === 'e') this.faeh(); else if (k === 'z') this.lupe();
  }
  /** Turm aus dem Laden: antippen und Platz wählen, oder direkt aufs Feld ziehen */
  dragFrom(b, k) {
    let d = null; const out = e => { const r = this.el.shop.getBoundingClientRect(); return this.port ? e.clientY < r.top - 6 : e.clientX < r.left - 6; };
    b.addEventListener('pointerdown', e => { if (e.button > 0) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, on: 0 }; try { b.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } });
    b.addEventListener('pointermove', e => { if (!d || d.id !== e.pointerId) return; if (!d.on && hypot(e.clientX - d.x, e.clientY - d.y) > 12 && (out(e) || (Math.abs(e.clientX - d.x) > Math.abs(e.clientY - d.y)) !== this.port)) { if (!this.can(k)) { d = null; this.pick(k); return; } d.on = 1; this.pick(k, 1); } if (d && d.on) { if (!this.pl) { d = null; return; } this.pl.lift = e.pointerType === 'mouse' ? 0 : 58; if (out(e)) this.ghost(e.clientX, e.clientY); else this.pl.show = 0; } });
    b.addEventListener('pointerup', e => { if (!d || d.id !== e.pointerId) return; const q = d; d = null; if (!q.on) { this.pl && this.pl.t === k ? this.unplace() : this.pick(k); return; } if (this.pl && this.pl.show && out(e)) { this.pl.drag = 0; this.drop(0, 1); } else this.unplace(); });
    b.addEventListener('pointercancel', () => { if (d && d.on) this.unplace(); d = null; }); b.addEventListener('keydown', e => { if (e.key === 'Enter') this.pick(k); });
  }
  /** Reicht das Gold, vielleicht erst mit dem Rabatt neben einem Dachs? */
  can(k) { if (this.tabu(k)) return false; const g = this.mine.gold, c = this.price(k); return g >= c || (g >= c * 0.75 && this.S.tw.some(t => t.t === 'dachs')); }
  /** So viel Gold fehlt für den gewählten Turm, an der gezeigten Stelle */
  fehlt() { const p = this.pl; return max(0, Math.ceil((p.show ? this.price(p.t, p.x, p.y) : this.price(p.t)) - this.mine.gold)); }
  /** Zeile in der Tafel des gewählten Turms: was noch fehlt, und dass es jetzt reicht */
  setzGold() { const p = this.pl, e = this.setzG; if (!p || !e) return; if (this.tabu(p.t)) { p.arm = 1; if (e.__n === -1) return; e.__n = -1; e.hidden = false; clear(e).append(ico('mission'), 'Gehört nicht zu deinem Auftrag.', btn('grau', 'Trotzdem nutzen', () => this.freigeben(p.t), { title: 'Dann zählt dieses Spiel nicht für den Auftrag' })); return; } const n = p.arm = this.fehlt(); if (e.__n === n) return; const kam = e.__n > 0; e.__n = n; e.hidden = !n && !kam && !e.textContent; e.classList.toggle('da', !n); clear(e).append(ico('coin'), n ? `Dir fehlen noch ${num(n)} Gold.` : 'Jetzt reicht dein Gold!'); }
  pick(k, drag = 0) {
    if (this.over) return; audio.play('klick'); this.select(0); const T = TOWERS[k]; this.root.classList.add('setzt'); this.pl = { t: k, x: W / 2, y: H / 2, r: this.sim.reach(this.me, k), von: this.me, ok: false, show: 0, lift: 0, drag }; for (const j in this.ware) this.ware[j].b.classList.toggle('wahl', j === k);
    if (this.setz) this.setz.remove(); this.setz = drag ? null : h('#setz', { style: 'pointer-events:auto' }, h('div', h('h3', T.name), h('p', T.desc), this.setzG = h('p.fehlt', { hidden: true })), btn('rot', ico('x'), () => this.unplace(), { 'aria-label': 'Abbrechen' })); if (this.setz) { this.root.append(this.setz); if (this.fehlt() || this.tabu(k)) this.setzGold(); } this.el.vor.style.display = drag ? '' : 'none';
  }
  ghost(px, py) { const p = this.pl; if (!p) return; const [x, y] = this.view.stage.pick(px, py - (p.lift || 0), 6), r = TOWERS[p.t].r; p.x = Math.round(min(W - r, max(r, x))); p.y = Math.round(min(H - r, max(r + 4, y))); p.show = x > -60 && x < W + 60 && y > -60 && y < H + 60 ? 1 : 0; }
  drop(multi, drag) {
    const p = this.pl; if (!p || !p.show) return; if (!this.sim.canPlace(p.t, p.x, p.y)) { this.deny('Hier ist kein Platz.'); if (drag) this.unplace(); return; }
    if (this.tabu(p.t)) { this.deny('Gehört nicht zu deinem Auftrag.'); if (drag) this.unplace(); return; } const n = this.fehlt(); if (n) { this.deny(`Dir fehlen noch ${num(n)} Gold.`); if (drag) this.unplace(); return; } // die Tafel bleibt offen, der Turm bleibt zur Ansicht stehen
    this.cmd({ k: 'place', t: p.t, x: p.x, y: p.y }); if (this.link && this.me) this.pend = { ...p, ok: true, t1: this.t + 2 }; if (!multi) this.unplace(); else p.show = 0;
  }
  unplace() { this.pl = null; this.root.classList.remove('setzt'); if (this.setz) this.setz.remove(); this.setz = this.setzG = null; this.el.vor.style.display = ''; for (const j in this.ware) this.ware[j].b.classList.remove('wahl'); }
  deny(t) { audio.play('nein'); if (this.dn) this.dn.remove(); const m = this.dn = h('.mel.rotm', t); this.el.hin.prepend(m); clearTimeout(this.dnT); this.dnT = setTimeout(() => m.remove(), 1500); }
  mel(ch, ms = 3000, key) {
    const m = h('.mel', ch); if (key) { for (const x of this.msgs) if (x.key === key) x.m.remove(); this.msgs = this.msgs.filter(x => x.key !== key); } while (this.msgs.length > (min(innerHeight, innerWidth) < 520 ? 1 : 2)) this.msgs.shift().m.remove();
    const o = { m, key }; this.msgs.push(o); this.el.hin.append(m); setTimeout(() => { m.classList.add('weg'); setTimeout(() => m.remove(), 320); this.msgs = this.msgs.filter(x => x !== o); }, ms); m.style.pointerEvents = 'auto'; m.onclick = () => m.remove();
  }
  /** Eigenschaften einer finsteren Runde als Text, leer in gewöhnlichen Runden */
  finster(r) { const f = grad(this.S).duo ? finster(r) : 0; return [f & CAMO && 'getarnt', f & REGEN && 'sprudelnd', f & CRUST && 'verkrustet'].filter(Boolean).join(' und ').replace(/ und (?=.* und )/, ', '); }
  /** in finsteren Runden dämmert es über der Karte */
  dunkel() { this.root.classList.toggle('finster', !!grad(this.S).dunkel || (this.S.phase === 'run' && !!this.finster(this.S.round))); }
  wave(t, s) { const o = document.getElementById('welle'); if (o) o.remove(); const w = h('#welle', t, s && h('small', s)); this.root.append(w); setTimeout(() => w.remove(), 1750); }
  cut(k, id) { const t = this.sim.byT.get(id); if (!t || this.t < this.cutT) return; this.cutT = this.t + 1.2; this.busy = this.t + 1.2; const c = h('.schnitt', { style: `--c:${TOWERS[t.t].col}` }, hero(t.t, t.a, t.b, mixOf(t), '', this.skin(t)), h('b', ABILITIES[k].name)); this.root.append(c); setTimeout(() => c.remove(), 1080); }

  // ---------- laufend aktualisieren ----------
  refresh(all) {
    const S = this.S, P = this.mine, E = this.el, set = (el, v) => { if (el.__v !== v) { el.__v = v; el.textContent = v; } };
    set(E.lives, num(S.lives)); set(E.gold, num(P.gold)); set(E.round, S.free || S.round > grad(S).end ? num(S.round) : `${S.round}/${grad(S).end}`);
    for (const k in this.ware) { const w = this.ware[k]; if (!w.ok) continue; const c = this.price(k); if (c !== w.c) { w.c = c; w.pr.textContent = num(c); } const arm = P.gold < c; if (w.arm !== arm) { w.arm = arm; w.b.classList.toggle('arm', arm); } }
    if (this.pl && this.setzG && (this.pl.arm || this.setzG.__n !== undefined || this.fehlt())) this.setzGold();
    const tb = this.duo && !this.over ? S.tb : 0; if (tb !== this.tbS) { this.tbS = tb; this.tempoFrage(tb); } if (this.tbL && (this.t > this.tbL || S.speed !== 3 || tb)) this.tbL = 0;
    const w = this.tbL || tb === this.me + 1 ? 1 : 0, sp = w ? 5 : S.speed; if (this.sp !== sp + w * 10) { this.sp = sp + w * 10; clear(E.speed).append(ico('fast' + sp)); E.speed.classList.toggle('fragt', !!w); } if (this.au !== S.auto) { this.au = S.auto; E.auto.classList.toggle('an', !!S.auto); E.auto.setAttribute('aria-pressed', S.auto ? 'true' : 'false'); }
    if (this.over && (S.phase === 'build' || S.phase === 'run')) { this.over = 0; if (this.ed) this.ed.close(); } else if (!this.over && (S.phase === 'won' || S.phase === 'lost')) this.finish(S.phase === 'won'); // Netz mit doppeltem Boden: Ist das Spiel aus, kommt die Auswertung auf jeden Fall
    this.abil(); const g = S.phase + S.round + S.sb + this.abN + (this.pl ? 1 : 0) + P.ready + S.pl.map(p => p.ready + '' + p.gone).join() + S.auto + S.paused + this.rest(); if (g !== this.gs && !this.hold) { this.gs = g; this.goBtn(); this.preview(); if (this.duo) this.duoBar(); }
    if (this.duoG) for (const [i, g] of this.duoG) set(g, num(S.pl[i].gold));
    if (this.sel && !this.sim.byT.has(this.sel)) this.select(0); if (this.sel) this.panel(all); const pb = this.link && S.paused && !this.pm && !this.aw && !this.link.away && S.phase !== 'won' && S.phase !== 'lost'; if (pb && !this.pbn) { this.pbn = h('.mel#pausiert', ico('pause'), h('div', h('h3', S.paused === 2 ? 'Bereit?' : 'Pause'), h('p', S.paused === 2 ? 'Hier habt ihr aufgehört.' : `${this.pauser()} macht kurz Pause.`)), btn('gruen', 'Weiter', () => this.cmd({ k: 'pause', v: 0 }))); this.root.append(this.pbn); } else if (!pb && this.pbn) { this.pbn.remove(); this.pbn = null; }
    if (S.paused !== this.pz) { this.pz = S.paused; if (!S.paused && this.pm) { this.pm.close(); } }
  }
  goBtn() {
    const S = this.S, b = clear(this.el.go), P = this.mine; const pu = this.puls; this.puls = 0; b.disabled = false;
    const n = this.sim.lang && S.phase === 'run' ? waves(this.sim.def) : 0, E = this.el, auf = this.fz && !this.pl && S.phase === 'run' && this.abL.size > 0; E.schub.hidden = !n; if (n) { clear(E.schub); for (let i = 1; i <= n; i++) E.schub.append(h(i <= S.sb ? 'i.an' : 'i')); E.schub.title = `Schub ${S.sb} von ${n}`; }
    if (E.shop.classList.contains('faeh') !== !!auf) { E.shop.classList.toggle('faeh', !!auf); this.weiten(); } b.classList.toggle('lila', S.phase === 'run' && this.abL.size > 0); b.setAttribute('aria-pressed', auf ? 'true' : 'false');
    if (S.phase === 'run') { if (auf) b.append(ico('back'), h('span', 'Türme')); else if (this.abL.size) b.append(h('span.lang', 'Fähig\u00ADkeiten', h('small', ico('bolt'), this.abN ? this.abN + ' bereit' : 'laden auf'))); else { b.append(h('span', 'Runde ' + S.round, h('small', n ? `Schub ${S.sb} von ${n}` : 'läuft'))); b.disabled = true; } } else if (S.phase === 'build') { const an = this.andere, da = an.filter(i => S.pl[i].ready), nb = an.filter(i => !S.pl[i].ready); if (this.duo && P.ready) { b.append(h('span', 'Warte', h('small', this.rest() ? uhr(this.rest()) : 'auf ' + (nb.length > 1 ? nb.length + ' andere' : this.name(nb[0]))))); } else { b.append(ico('play'), h('span', 'Los!', this.duo && da.length ? this.rest() ? h('small', uhr(this.rest())) : h('small.da', { title: this.namen(da) + (da.length > 1 ? ' sind bereit' : ' ist bereit') }, ico('ok'), da.length > 1 ? da.length + ' bereit' : this.name(da[0])) : null)); this.puls = pu || this.t || 0.001; } } else { b.append(h('span', S.phase === 'won' ? 'Sieg!' : 'Vorbei')); b.disabled = !this.over; if (this.over) b.disabled = false; }
  }
  /** Spiel mit jemandem aus der Spielersuche: Sekunden, bis die Runde von selbst beginnt, weil eine Person schon wartet */
  rest() { const S = this.S; return S.fremd && S.rt && S.phase === 'build' && this.duo ? max(1, Math.ceil((warteZeit(S) - S.rt) / TPS / S.speed)) : 0; }
  start() { const S = this.S; if (S.phase === 'run') { if (this.t > (this.rt || 0) + 0.7) this.faeh(); return; } // zweimal schnell auf „Los!“ getippt schaltet nicht um
    if (S.phase === 'won' || S.phase === 'lost') { if (this.endD) this.endD(); return; } if (S.phase !== 'build') return; if (!this.link) this.keep(); this.cmd({ k: 'ready', v: this.duo && this.mine.ready ? 0 : 1 }); }
  /** Der Laden zeigt entweder Türme oder Fähigkeiten. Nur solange er offen ist, darf er über die Karte ragen, sonst kommt man an die Türme darunter nicht heran */
  faeh() { if (this.S.phase !== 'run' || !this.abL.size) return; this.fz = !this.fz; this.unplace(); this.gs = ''; this.refresh(); if (this.fz) this.el.abil.scrollTop = this.el.abil.scrollLeft = 0; }
  /** Aufgeklappt sind alle Fähigkeiten auf einmal zu sehen: hochkant wächst die Leiste nach oben (reines CSS), quer bekommt sie so viele Spalten, wie nötig sind. Ist dort die Tafel eines Turms im Weg, bleibt es bei einer Spalte zum Schieben */
  weiten() { const r = this.root, a = this.el.abil, passt = () => a.scrollHeight <= a.clientHeight + 1; r.classList.remove('viel'); if (this.port || !this.el.shop.classList.contains('faeh') || passt()) return; r.classList.add('viel'); for (let n = 2; n < 8; n++) { r.style.setProperty('--fn', n); if (passt()) break; } const p = this.pan; if (p && this.el.shop.offsetLeft < p.offsetLeft + p.offsetWidth) r.classList.remove('viel'); }
  preview() {
    const S = this.S, v = clear(this.el.vor); if (S.phase !== 'build') { v.hidden = true; v.style.visibility = 'hidden'; return; } v.style.visibility = ''; v.hidden = false; const m = new Map(); for (const g of this.sim.kommt()) { const k = g.t + '.' + g.f; m.set(k, (m.get(k) || 0) + g.n); }
    v.append(this.finster(S.round) ? ico('nacht', 'nz') : h('span.klein', 'Gleich:')); for (const [k, n] of [...m].slice(0, 7)) { const [t, f] = k.split('.').map(Number); v.append(h('.g', { title: ENEMIES[t].name }, h('.z', flagIcons(f)), glib(t, ENEMIES[t].boss ? 'boss' : ''), h('span', '×' + n))); } if (m.size > 7) v.append('…'); this.frei();
  }
  /** Läge die Vorschau auf einem Eingang, rückt sie auf die andere Seite */
  frei() { const v = this.el.vor; if (v.hidden || this.nah) return; v.classList.remove('um'); const r = v.getBoundingClientRect(); if (r.width && this.view.torOrte().some(q => { const [x, y] = this.view.stage.project(q[0], q[1]); return x > r.left - 12 && x < r.right + 12 && y > r.top - 6 && y < r.bottom + 30; })) v.classList.add('um'); }
  abil() {
    const S = this.S, l = new Map(); for (const t of S.tw) if (t.p === this.me && !TOWERS[t.t].hidden) { const s = this.sim.st.get(t.id); if (!s || !s.ab) continue; const o = l.get(s.ab) || { n: 0, min: 1e9, t, k: s.ab }; const r = max(0, t.ab - S.time, t.sn - S.time); if (r <= 0) o.n++; if (r < o.min) { o.min = r; o.t = t; } l.set(s.ab, o); }
    const sig = [...l].map(([k, o]) => k + o.t.t + mixOf(o.t)).join() + this.sim.mal(); if (sig !== this.abs) { this.abs = sig; clear(this.el.abil); this.ab = {}; for (const o of l.values()) { const cd = h('.cd'), rest = h('.rest'), anz = h('.anz'), b = h('button.fae', { title: ABILITIES[o.k].name + ': ' + this.geldText(ABILITIES[o.k].d), 'aria-label': ABILITIES[o.k].name, onclick: () => this.fire(o.k) }, hero(o.t.t, o.t.a, o.t.b, mixOf(o.t), '', this.skin(o.t)), cd, rest, anz, h('b', trenn(ABILITIES[o.k].name))); this.ab[o.k] = { b, cd, rest, anz }; this.el.abil.append(b); } this.weiten(); if (l.size && !this.tut && !store.p.seen.fae) { store.p.seen.fae = 1; this.mel([ico('bolt'), h('div', h('h3', 'Deine erste Fähigkeit'), h('p', 'Sobald eine Runde läuft, wird aus „Los!“ der Knopf „Fähigkeiten“. Er klappt sie alle auf, noch ein Tipp bringt die Türme zurück.'))], 7000); } } this.abL = l; this.abN = 0; for (const o of l.values()) this.abN += o.n;
    for (const [k, o] of l) { const q = this.ab[k], r = o.n ? 0 : o.min, f = min(1, r / ABILITIES[k].cd), ready = o.n > 0 && S.phase === 'run'; const s = Math.ceil(r / TPS); if (q.s !== s) { q.s = s; q.rest.textContent = s || ''; q.cd.style.background = r ? `conic-gradient(rgba(43,29,58,.62) ${f * 360}deg, transparent 0)` : ''; } q.b.classList.toggle('leer', !ready); q.anz.style.display = o.n > 1 ? '' : 'none'; if (q.n !== o.n) { q.n = o.n; q.anz.textContent = o.n; } }
  }
  fire(k) { const S = this.S; if (S.phase !== 'run') return this.deny('Fähigkeiten gehen nur in einer Runde.'); const t = S.tw.find(t => t.p === this.me && (this.sim.st.get(t.id) || {}).ab === k && t.ab <= S.time && t.sn <= S.time); if (t) this.cmd({ k: 'abil', id: t.id }); else audio.play('nein'); }
  useAb() { for (const [k, o] of this.abL || []) if (o.n) return this.fire(k); }

  // ---------- Turmtafel ----------
  select(id) { this.sel = id; this.fus = 0; this.psig = ''; this.sellT = 0; if (this.pan) { this.pan.remove(); this.pan = null; } this.root.classList.remove('tl', 'tr', 'to', 'tu'); this.seite = ''; if (id) this.panel(); else this.weiten(); const v = id && this.view.tv.get(id); if (v) v.sq += 0.25; this.busy = this.t + 0.5; }
  tname(t) { return t.es ? fusionName(t.t, mixOf(t), bitsOf(t)) : TOWERS[t.t].name; }
  /** was der Turm in der Turmschule gelernt hat, für die Turmtafel */
  schule(t) { const l = gelernt(t.t, this.sim.lern[t.p][t.t]); return l.length ? h('p.klein.zut', h('b', 'Turmschule: '), l.join(' ')) : null; }
  /** was die Zutaten bewirken, für die Turmtafel */
  kraft(t) { const s = this.sim.st.get(t.id), v = s && s.vor; return [s && s.nach ? h('p.klein.zut', h('b', 'Macht gerade nach: '), v && v.length ? v.map(k => TOWERS[k].name).join(', ') + '.' : 'niemanden. Stell andere Türme in ihre Nähe.') : null, ...this.zutat(t)]; }
  zutat(t) { return [[t.es, t.el, t.ev], [t.es2, t.el2, t.ev2]].filter(k => k[0]).map(([k, l, v]) => { const E = essenz(t.t, k, v), s = this.sim.st.get(t.id), ab = k === 'chamaeleon' && s && s.abg ? s.abv || [] : null; return h('p.klein.zut', this.wegIco(t.t, k, v), h('b', `${E.t}, Stufe ${l}: `), E.d, ab ? h('b', ab.length ? ` Guckt gerade ab: ${ab.map(q => TOWERS[q].name).join(', ')}.` : ' Gerade steht niemand zum Abgucken in der Nähe.') : null); }); }
  /** Blatt oder Beere: Aus welchem Weg der Zutat x stammt die Kraft v im Turm der Art k? */
  wegIco(k, x, v) { const r = kraftWeg(k, x, v); return ico(r ? 'berry' : 'leaf', 'wegi'); }
  /** Was käme heraus, wenn u jetzt in t aufgeht? */
  misch(t, u) { const v = kraftAus(t.t, u.t, u.a, u.b); return { v, mx: mixKey(t.es, u.t), n: mixBits(t.es, t.ev, u.t, v), E: essenz(t.t, u.t, v), A: essenz(t.t, u.t, v ? 0 : 1) }; }
  /** Goldbeträge in Beschreibungen so zeigen, wie sie in diesem Spiel ausgezahlt werden: zu zweit doppelt, bei „4 statt 3 Gold“ beide Zahlen */
  geldText(d) { const m = this.sim.mal(); return m > 1 ? d.replace(/(?:(\d+) statt )?(\d+) Gold/g, (_, v, n) => (v ? num(v * m) + ' statt ' : '') + num(n * m) + ' Gold') : d; }
  panel() {
    const S = this.S, t = this.sim.byT.get(this.sel); if (!t) return; const T = TOWERS[t.t], own = t.p === this.me, s = this.sim.st.get(t.id), gold = this.mine.gold, st = [0, 1].map(p => { const l = p ? T.B : T.A, i = p ? t.b : t.a, can = this.sim.canUp(t, p), c = can ? this.sim.upCost(t, p) : 0; return { l, i, can, c, arm: gold < c }; });
    const cands = this.fus ? S.tw.filter(u => this.sim.canFuse(t, u)).map(u => u.id + ':' + essLevel(u.a, u.b, u.p !== this.me) + (u.b > u.a ? 'r' : 'g') + (gold >= this.sim.fuseCost(this.me, essLevel(u.a, u.b, u.p !== this.me), t) ? 1 : 0)).join() : '';
    const sig = [t.id, t.a, t.b, mixOf(t), t.tm, st[0].arm, st[1].arm, st[0].c, st[1].c, this.fus, cands, this.sellT > this.t, own, s && s.supported, S.ask ? 1 : 0, this.sim.mal(), s && s.vor, s && s.abv].join('|');
    if (this.popEl) this.popTxt(t); if (this.pan && (sig === this.psig || this.hold)) return; const oldTop = this.pan && this.psig.split('|')[9] === '' + this.fus ? (this.pan.querySelector('.inh') || {}).scrollTop : 0; this.psig = sig;
    const at = this.view.stage.project(t.x, t.y), side = this.port ? (at[1] > innerHeight * 0.5 ? 'oben' : 'unten') : at[0] > (innerWidth - 100) / 2 ? 'links' : 'rechts', p = h(`#panel.${side}`, { style: 'pointer-events:auto' + (this.pan ? ';animation:none' : '') }); this.popEl = [h('span'), h('span')]; this.popTxt(t);
    const kop = h('.kop', hero(t.t, t.a, t.b, mixOf(t), '', this.skin(t)), h('.grow', h('h3', this.tname(t)), h('.klein', this.popEl[0], h('br'), this.popEl[1]), S.pl.length > 1 && !own ? h('.klein.leise', 'gehört ' + this.name(t.p)) : null)), zu = btn('grau', ico('x'), () => this.select(0), { 'aria-label': 'Schließen' }); zu.classList.add('rund', 'zu'); p.append(kop, zu);
    if (this.fus) p.append(this.fuseBody(t));
    else if (!own) p.append(h('.inh', h('p.klein', T.desc), this.kraft(t), this.schule(t)));
    else {
      const tm = s.air === 1 ? AIR_MODES : s.air ? null : TARGET_MODES, hasT = tm && s.atk.some(a => ['shot', 'hit', 'suck', 'jongl', 'bume', 'flip', 'brenn', 'dieb', 'gaehn', 'back', 'uhr', 'kratz', 'mecker'].includes(a.k)) || s.air === 1; const pf = (d, w) => { const b = btn('blau', d > 0 ? '›' : '‹', () => this.target(d), { 'aria-label': w }); return b; };
      const inh = h('.inh.wege'); if (hasT) inh.append(h('.ziel', pf(-1, 'voriges Ziel'), h('span', s.air === 1 ? tm[t.tm] : 'Ziel: ' + tm[t.tm]), pf(1, 'nächstes Ziel')));
      st.forEach((u, k) => { const U = u.l[u.i], pips = h('.stf', [0, 1, 2, 3].map(i => h('i' + (i < u.i ? '.an' : '')))); inh.append(h('button.ausb' + (k ? '.b' : '') + (u.can && u.arm ? '.arm' : ''), { disabled: !u.can, onclick: () => this.upgrade(k) }, h('.pf', ico(k ? 'berry' : 'leaf'), pips), h('b', u.can ? U.n : u.i >= 4 ? 'Voll ausgebaut' : u.i >= (this.sim.D.hoch || 4) ? 'Hier ist Schluss' : 'Weg versperrt'), u.can ? h('.geld', ico('coin'), num(u.c)) : h('span'), h('p', u.can ? this.geldText(U.d) : u.i >= 4 ? u.l[3].n + ' ist erreicht.' : u.i >= (this.sim.D.hoch || 4) ? `In dieser Stufe geht es nur bis Ausbau ${this.sim.D.hoch}.` : 'Nur ein Weg geht über Stufe 2 hinaus.'))); });
      if (s && s.nach) inh.append(this.kraft(t)[0]); if (t.es) inh.append(...this.zutat(t), h('p.klein.leise.zut', t.es2 ? 'Zwei Zutaten: Mehr passt nicht hinein.' : 'Eine zweite Zutat passt noch hinein.'));
      const sch = this.schule(t); if (sch) inh.append(sch);
      const val = this.sim.sellValue(t), sb = btn(this.sellT > this.t ? 'rot' : 'grau', this.sellT > this.t ? ['Sicher?'] : [ico('sell'), num(val)], () => this.sell(), { title: 'Verkaufen' }), fb = btn('lila', [ico('fuse'), t.es2 ? 'Voll' : t.es ? 'Nochmal' : 'Mischen'], () => this.fuseList(), { disabled: !!t.es2 || this.sim.D.mix === 0, title: this.sim.D.mix === 0 ? 'In dieser Stufe bleibt der Kessel kalt' : t.es2 ? 'Dieser Turm hat schon zwei Zutaten' : t.es ? 'Eine zweite Zutat dazumischen' : 'Mit einem anderen Turm verschmelzen' }); sb.classList.add('mini', 'grow'); fb.classList.add('mini', 'grow'); p.append(inh, h('.row', { style: 'margin-top:4px;gap:4px' }, sb, fb));
    }
    if (this.pan) this.pan.replaceWith(p); else this.root.append(p); this.pan = p; for (const [c, k] of [['tl', 'links'], ['tr', 'rechts'], ['to', 'oben'], ['tu', 'unten']]) this.root.classList.toggle(c, side === k); if (side !== this.seite) { this.seite = side; this.weiten(); } // Hinweise weichen der Tafel aus
    if (oldTop) { const i = p.querySelector('.inh'); if (i) i.scrollTop = oldTop; }
  }
  popTxt(t) { const S = this.S, r = dmgOf(t, 0), s = this.sim.st.get(t.id), [kn, , ku] = s && s.leben ? this.sim.katzen() : [0], a = ['Schaden: ' + short(t.pops) + (s && s.bauch ? ` · Bauch ${bauchStufe(s.bauch, t.pops)}/${s.bauch.n}` : '') + (ku ? ` · Leben ${max(0, kn - S.kl)}/${kn}` : ''), `Runde ${max(1, dmgRound(S))}: ${short(r)} (${share(r, S.pl.reduce((n, p) => n + dmgOf(p, 0), 0))})`]; a.forEach((v, i) => { const e = this.popEl[i]; if (e.__v !== v) { e.__v = v; e.textContent = v; } }); }
  upgrade(k) { const t = this.sim.byT.get(this.sel); if (!t || t.p !== this.me || !this.sim.canUp(t, k)) return; if (this.mine.gold < this.sim.upCost(t, k)) return this.deny('Dafür reicht das Gold noch nicht.'); this.cmd({ k: 'up', id: t.id, path: k }); this.busy = this.t + 1; }
  target(d) { const t = this.sim.byT.get(this.sel); if (t && t.p === this.me) { this.cmd({ k: 'tgt', id: t.id, m: (t.tm + d + 4) % 4 }); this.hud = 0.04; } }
  sell() { const t = this.sim.byT.get(this.sel); if (!t || t.p !== this.me) return; if (this.sellT > this.t) { this.cmd({ k: 'sell', id: t.id }); this.select(0); } else { this.sellT = this.t + 2.2; this.panel(); } }
  fuseList() { const t = this.sim.byT.get(this.sel); if (!t || t.es2 || t.p !== this.me) return; this.fus = this.fus ? 0 : 1; this.panel(); }
  fuseBody(t) {
    const S = this.S, l = S.tw.filter(u => this.sim.canFuse(t, u) && !(this.S.pl[u.p] || {}).gone), b = h('.inh', h('p.klein', !l.length ? (t.es ? `Jede Art passt nur einmal hinein, ${TOWERS[t.es].short} ist schon drin. Und die Zutat darf selbst noch nicht gemischt sein.` : 'Zum Mischen brauchst du einen zweiten Turm, der noch nicht gemischt ist. Er darf auch von derselben Art sein.') : t.es ? `Zweite und letzte Zutat für ${this.tname(t)}. Der andere Turm verschwindet.` : `${TOWERS[t.t].short} bekommt die Kraft des anderen Turms, der dabei verschwindet. Zwei Zutaten passen hinein.`), l.length ? h('p.klein', 'Welche Kraft, entscheidet sein weiter ausgebauter Weg: ', ico('leaf', 'wegi'), 'oder ', ico('berry', 'wegi')) : null);
    l.sort((x, y) => (x.p !== this.me) - (y.p !== this.me) || (y.a + y.b) - (x.a + x.b)); for (const u of l) { const fr = u.p !== this.me, lv = essLevel(u.a, u.b, fr), c = this.sim.fuseCost(this.me, lv, t), M = this.misch(t, u), known = store.p[t.es ? 'fus2' : 'fus'][t.t + '+' + M.mx] & 1 << M.n; b.append(h('button.paar' + (this.mine.gold < c ? '.arm' : ''), { onclick: () => { audio.play('klick'); this.fuseAsk(t.id, u.id); }, onpointerenter: () => this.mark(u.id) }, heroBald(u.t, u.a, u.b, null, '', this.skin(u)), h('.grow', h('h3', { style: 'font-size:16px' }, fusionName(t.t, M.mx, M.n), known ? '' : ' (neu)'), h('p', this.wegIco(t.t, u.t, M.v), `Stufe ${lv}: ${M.E.t}${fr ? `, Turm von ${this.name(u.p)}` : ''}`)), h('.geld', num(c)))); }
    b.append(h('.row', { style: 'margin-top:6px' }, (() => { const z = btn('grau', [ico('back'), 'Zurück'], () => { this.fus = 0; this.panel(); }); z.classList.add('mini'); return z; })())); return b;
  }
  /** Turm + Zutat = Mischung, als Bilder */
  formel(t, u, mx) { return h('.row.mitte.formel', hero(t.t, t.a, t.b, mixOf(t), 'fz', this.skin(t)), h('h1', '+'), hero(u.t, u.a, u.b, null, 'fz', this.skin(u)), h('h1', '='), hero(t.t, t.a, t.b, mx, 'fz', this.skin(t))); }
  mark(id) { const v = this.view.tv.get(id); if (v) { v.fl = 0.6; v.sq += 0.2; } }
  fuseAsk(a, b) {
    const t = this.sim.byT.get(a), u = this.sim.byT.get(b); if (!t || !u) return; const fr = u.p !== this.me, lv = essLevel(u.a, u.b, fr), c = this.sim.fuseCost(this.me, lv, t), M = this.misch(t, u), B = t.es && essenz(t.t, t.es, t.ev); this.mark(b);
    const d = dialog(fusionName(t.t, M.mx, M.n), [this.formel(t, u, M.mx), h('p', this.wegIco(t.t, u.t, M.v), h('b', `${t.es ? 'Neu dazu: ' : ''}${M.E.t}, Stufe ${lv}. `), M.E.d), B ? h('p', this.wegIco(t.t, t.es, t.ev), h('b', `Bleibt: ${B.t}, Stufe ${t.el}. `), B.d) : null, h('p.klein.anders', this.wegIco(t.t, u.t, M.v ? 0 : 1), h('b', `Auf dem ${u.b > u.a ? 'grünen' : 'roten'} Weg gäbe es: ${M.A.t}. `), M.A.d), h('p.klein', fr ? `${this.name(u.p)} bekommt den Verkaufswert des Turms. Türme aus der Hand einer anderen Person wirken eine Stufe stärker.` : `${TOWERS[u.t].name} verschwindet vom Feld. Je weiter er ausgebaut ist, desto stärker die Mischung.`)], [btn('grau', 'Abbrechen', () => d.close()), btn('lila', [ico('coin'), num(c), fr ? ' Fragen' : ' Mischen'], () => { d.close(); if (this.mine.gold < c) return this.deny('Dafür reicht das Gold noch nicht.'); this.fus = 0; this.cmd(fr ? { k: 'fuseAsk', a, b } : { k: 'fuse', a, b }); this.psig = ''; }, { disabled: this.mine.gold < c })]);
  }

  // ---------- zusammen ----------
  duoBar() {
    const E = clear(this.el.duo); this.duoG = null; if (!this.duo) { E.hidden = true; return; } E.hidden = false; const S = this.S, l = this.andere, viele = l.length > 1, G = this.duoG = new Map(l.map(i => [i, h('span', num(S.pl[i].gold))])), pk = i => h('i.punkt', { style: '--pc:' + PCOL[i] }), ok = i => (S.pl[i].ready && S.phase === 'build' ? ico('ok') : null); if (!l.includes(this.zu)) this.zu = l[0]; E.classList.toggle('viele', viele); E.classList.toggle('drei', l.length > 2);
    const b = btn('grau', viele ? l.map(i => h('span.wer', pk(i), h('span.nam', this.name(i)), ok(i))) : [pk(l[0]), h('span.nam', this.name(l[0])), ico('coin'), G.get(l[0]), ok(l[0])], () => { this.duoOpen = !this.duoOpen; this.duoBar(); }, { 'aria-expanded': this.duoOpen ? 'true' : 'false' }); E.append(b);
    if (this.duoOpen) { const g = (n, t) => btn('gelb', [ico('gift'), t], () => { const v = min(n || floor(this.mine.gold / 2), floor(this.mine.gold)); if (v > 0) this.cmd(viele ? { k: 'gift', g: v, z: this.zu } : { k: 'gift', g: v }); }); E.append(h('.duoauf', viele ? l.map(i => { const x = btn(i === this.zu ? 'gelb' : 'grau', [pk(i), h('span.nam', this.name(i)), ico('coin'), G.get(i), ok(i)], () => { this.zu = i; this.duoBar(); }, { 'aria-pressed': i === this.zu ? 'true' : 'false', title: 'Gold geht an ' + this.name(i) }); x.classList.add('zeil'); return x; }) : null, h('.row', { style: 'gap:3px' }, g(100, '100'), g(500, '500'), g(0, 'Hälfte')), h('.row', { style: 'gap:2px' }, EMO.map((k, i) => { const x = btn('blau', ico(k), () => this.cmd({ k: 'emo', i }), { 'aria-label': EMON[i], title: EMON[i] }); return x; })), h('.row', btn(this.pingM ? 'gelb' : 'gruen', [ico('ping'), this.pingM ? 'Stelle antippen' : 'Stelle zeigen'], () => { this.pingM = this.pingM ? 0 : 1; this.unplace(); this.duoBar(); })))); }
  }
  emote(p, i) { const el = h('.emo', ico(EMO[i] || EMO[0])); audio.play('ruf', 0.8); const l = this.S.tw.filter(t => t.p === p), t = l[l.length - 1], o = { el, x: t ? t.x : p % 3 ? W - 120 : 120, y: t ? t.y : p > 1 ? H - 60 : 90 }; this.root.append(el); (this.emos = this.emos || []).push(o); el.style.borderImageSource = p === this.me ? 'var(--f-karteg)' : 'var(--f-papier)'; el.style.setProperty('--fl', p === this.me ? 'var(--c-f-karteg)' : 'var(--c-f-papier)'); setTimeout(() => { el.remove(); this.emos = this.emos.filter(x => x !== o); }, 2400); }
  /** Tempo durchschalten: ein-, zwei-, dreifach. Zusammen folgt das Blitztempo, das erst läuft, wenn alle zustimmen */
  tempo() {
    const S = this.S, v = S.speed; if (this.duo && v === 3 && S.tb !== this.me + 1 && !this.tbL) {
      if (S.tb) return this.cmd({ k: 'turbo', v: 1 }); // jemand hat schon gefragt
      this.tbL = this.t + 5; this.hud = 0; setTimeout(() => { if (this.tbL && !this.dead && this.duo && this.S.speed === 3) this.cmd({ k: 'turbo', v: 1 }); }, 700); return; // kurz warten: Wer nur weiter auf einfach schalten will, soll niemanden fragen
    }
    this.tbL = 0; this.hud = 0; this.cmd({ k: 'speed', v: v > 2 ? 1 : v + 1 });
  }
  /** tb: wer das Blitztempo vorgeschlagen hat (Platz + 1), 0 = keine offene Frage */
  tempoFrage(tb) {
    if (this.tbB) { this.tbB.remove(); this.tbB = null; } if (!tb || this.S.tj >> this.me & 1 || tb === this.me + 1) return; const ans = v => { this.cmd({ k: 'turbo', v }); if (this.tbB) { this.tbB.remove(); this.tbB = null; } };
    this.tbB = h('.mel.frage', ico('fast5'), h('div', h('h3', 'Blitztempo?'), h('p', `${this.name(tb - 1)} schlägt es vor.`)), h('.row', btn('grau', 'Nein', () => ans(0)), btn('gruen', 'Ja', () => ans(1)))); this.el.hin.append(this.tbB);
  }
  asked() {
    const q = this.S.ask; if (q && q.z !== undefined && q.z !== this.me) return; const a = q && this.sim.byT.get(q.a), b = q && this.sim.byT.get(q.b); if (!a || !b) return; audio.play('ruf'); this.closeAsk(); const v = this.sim.sellValue(b), M = this.misch(a, b), ans = ok => { this.cmd({ k: 'fuseAns', ok }); this.closeAsk(); };
    this.askD = dialog(`${this.name(q.p)} möchte mischen`, [this.formel(a, b, M.mx), h('p', `Dein Turm „${TOWERS[b.t].name}“ geht in „${fusionName(a.t, M.mx, M.n)}“ auf. Du bekommst ${num(v)} Gold.`), h('p.klein', this.wegIco(a.t, b.t, M.v), h('b', M.E.t + ': '), M.E.d)], [btn('grau', 'Lieber nicht', () => ans(0)), btn('gruen', 'Einverstanden', () => ans(1))], { fest: 1 });
  }
  closeAsk() { if (this.askD) { this.askD.close(); this.askD = null; } }

  // ---------- Pause, Ende ----------
  pauseMenu() {
    if (this.over && this.endD) return this.endD(); if (this.pm) return; this.unplace(); this.cmd({ k: 'pause', v: 1 }); const S = this.S, M = MAPS[S.map];
    const d = this.pm = dialog('Pause', [h('p.mitte', S.kap ? `Geschichte ${S.kap} · ${eintrag(S.kap).n}${S.kr ? ' · Meisterlauf' : ''} · Runde ${S.round}` : `${M.name} · ${DIFFS[S.diff].name} · Runde ${S.round}`), h('.col.pm', btn('gruen', [ico('play'), 'Weiter'], () => d.close()), btn('blau', [ico('gear'), 'Einstellungen'], () => this.app.settings()), btn('lila', [ico('book'), 'Waldbuch'], () => this.app.book()), btn('blau', [ico('chart'), 'Schaden'], () => damageDialog(this, 0), { title: 'Schadensanalyse' }), btn('blau', [ico('save'), 'Speicherplätze'], () => saveDialog(this)), btn('gruen', [ico('mission'), 'Missionen'], () => missionsDialog()), this.link ? btn('rot', [ico('back'), 'Spiel verlassen'], () => { const q = dialog('Spiel verlassen?', [h('p', this.andere.length < 2 ? `${this.name(this.andere[0])} kann allein weiterspielen. Alle Türme bleiben stehen.` : this.me ? 'Die anderen spielen weiter. Deine Türme und dein Gold werden unter ihnen aufgeteilt.' : 'Damit schließt du den Raum. Die anderen können dann nur noch allein weiterspielen, jeder für sich.'), h('p.klein', S.fremd ? 'Willst du später allein weitermachen? Dann sichere das Spiel vorher auf einem Speicherplatz.' : 'Ihr wollt später zusammen weitermachen? Dann sichere das Spiel vorher auf einem Speicherplatz.')], [btn('grau', 'Abbrechen', () => q.close()), btn('blau', 'Erst speichern', () => { q.close(); saveDialog(this); }), btn('rot', 'Verlassen', () => { q.close(); d.stay = 1; d.close(); this.app.leaveGame(); })]); }) : btn('gelb', [ico('back'), 'Speichern und beenden'], () => { d.stay = 1; d.close(); this.app.quitGame(); }), this.link ? null : btn('rot', 'Neu starten', async () => { if (await ask('Neu starten?', 'Der aktuelle Stand geht verloren, Speicherplätze bleiben erhalten.', 'Neu starten')) { d.stay = 1; d.close(); this.app.restart(); } }))], [], { zu: () => { this.pm = null; if (!d.stay && !this.dead && this.S.paused) this.cmd({ k: 'pause', v: 0 }); } });
  }
  /** Spielende; wieder = nur anzeigen (nach Neuladen oder Wiedereinstieg), nichts noch einmal gutschreiben */
  finish(won, wieder) {
    if (this.S.kap) return this.stufeAus(won, wieder); const S = this.S, D = DIFFS[S.diff], st = store.p.st, zu = !hasHart(S.map); this.over = 1; this.overT = this.t; this.unplace(); this.select(0); this.keepAwake(0); if (!this.link) store.dropGame(); if (!wieder) audio.play(won ? 'gewonnen' : 'verloren'); let rw = null; const coop = S.coop; try { if (won && !wieder) { rw = this.beute.messe(() => win(S.map, S.diff, coop, S.seed)); if (!rw.again) { st.wins++; if (coop) { st.coopWins++; if (S.fremd) st.fremdWins++; if (this.bleche.length) st.blechWins++; } this.beute.messe(() => fuerSieg(S.diff)); this.tally.mis.sieg(S.map); } } this.passlohn(); this.erfolge(); this.kuchenDa(); } catch (e) { console.error(e); } this.markiere(); store.save(); this.beute.merke(); const r = won ? S.round - 1 : S.round, all = damage(S, 1), pops = all.by, best = all.rows[0], fehlt = STUFE3.filter(d => !store.p.medals[S.map + '.' + d]).map(d => DIFFS[d].name);
    let zaehlt = !wieder; this.endD = () => {
      if (this.ed && this.ed.isConnected) return; const go = f => () => { this.ed.close(); f(); }; let T = { el: null, los() {}, fertig() {} }; try { T = belohnung(this.beute, { verloren: !won }); } catch (e) { console.error(e); } // ohne Tafel geht es trotzdem weiter: An diesem Fenster hängen Freispiel, Weitermachen und der Weg ins Menü
      const body = [h('.row.endkopf', won ? h('img.medgross', { src: ico(MEDAL[S.diff]).src, alt: D.medal }) : glib(ENEMIES.findIndex(E => E.key === 'W'), 'medgross'), h('.grow', h('p', won ? `Der Kuchen ist gerettet! ${D.name} auf ${MAPS[S.map].name} geschafft.` : `Die Glibber haben den Kuchen in Runde ${r} verputzt.`), rw && rw.first ? h('b.frei', `Neue Medaille: ${D.medal}`) : null)), won && (wieder || (rw && rw.again)) ? h('p.mitte.klein', 'Die Belohnung für dieses Spiel hast du schon bekommen.') : null, T.el, rw && rw.first && zu ? h('p.mitte', fehlt.length ? `Auf dieser Karte ${fehlt.length > 1 ? 'fehlen' : 'fehlt'} noch ${fehlt.join(' und ')}, dann öffnet sich hier Albtraum.` : h('b.frei', ico('kristall'), 'Albtraum ist auf dieser Karte frei!')) : null, rw && rw.first && zu && !fehlt.length ? h('p.mitte.klein', 'Zusammen mit anderen wartet hier jetzt auch die Kuchendämmerung.') : null, h('.row.mitte.wrap.klein.endzahl', ...S.pl.map((p, i) => (p.gone && !pops[i] ? null : h('span', `Schaden${S.pl.length > 1 ? ' von ' + (p.name || 'Person ' + (i + 1)) : ''}: ${short(pops[i])}`))), best && best.d > 0 ? h('span', `Stärkster Turm: ${this.tname(best.t)} (${share(best.d, all.sum)})`) : null, (() => { const b = btn('blau', [ico('chart'), 'Schadensanalyse'], () => damageDialog(this, 1)); b.classList.add('mini'); return b; })())];
      const bs = [], raum = this.link && this.link.st === 'lobby', geh = k => go(() => { if (this.weg) { this.weg = 0; this.step(this.andere.map(p => ({ k: 'leave', p }))); } this.cmd({ k }); this.gs = ''; }); if (raum) body.push(h('p.mitte', `${this.name(this.me ? 0 : this.andere[0])} wartet schon im Raum.`)); if (won && !raum) bs.push(btn('gruen', [ico('play'), 'Freispiel'], geh('free')));
      if (!won && !raum) { const n = store.p.acorns, c = WEITER.eicheln, f = c - n, b = btn('gruen', [ico('acorn'), c, h('span', 'Weitermachen')], geh('weiter'), { disabled: f > 0, 'aria-label': `Weitermachen für ${c} Goldeicheln` }); body.splice(1, 0, h('.card.weiter', ico('acorn'), h('p.grow', h('b', 'Genau hier weitermachen? '), `Der Kuchen ist wieder ganz, die Glibber rutschen ein Stück zurück und ${this.duo ? 'ihr bekommt je' : 'du bekommst'} ${num(WEITER.gold)}\u00a0Gold. `, h('span.klein', f > 0 ? `Dir ${f === 1 ? 'fehlt' : 'fehlen'} noch ${eicheln(f)}.` : `Du hast ${eicheln(n)}.`)))); bs.push(b); }
      if (!won && !this.link && D.lives > 1 && this.cp) bs.push(btn('blau', 'Runde wiederholen', go(() => this.app.resume(JSON.parse(this.cp), this.me))));
      if (!this.link) bs.push(btn('gelb', 'Neues Spiel', go(() => this.app.restart()))); if (this.link) bs.push(btn('gelb', 'Zurück in den Raum', go(() => this.app.toLobby()))); bs.push(btn('grau', this.link ? 'Beenden' : 'Zum Menü', go(() => (this.link ? this.app.leaveGame() : this.app.quitGame())))); this.ed = dialog(won ? 'Gewonnen!' : 'Alles weggeglibbert!', body, bs, { fest: 1, cls: 'enddlg' }); if (zaehlt) { zaehlt = 0; this.ed.addEventListener('pointerdown', T.fertig, { capture: true, once: true }); T.los(); } // nur beim ersten Mal, danach steht das Ergebnis gleich da
    }; setTimeout(() => { if (!this.dead && this.over) this.endD(); }, wieder ? 200 : won ? 1500 : 1900); this.gs = '';
  }
  /** Ende einer Stufe der Geschichte. Ein Freispiel gibt es hier nicht, dafür Sterne */
  stufeAus(won, wieder) {
    const S = this.S, st = store.p.st, j = teil(S.kap)[1], B = this.beute; this.over = 1; this.overT = this.t; this.unplace(); this.select(0); this.keepAwake(0); store.dropGame(); let rw = null;
    if (!wieder) audio.play(won ? 'gewonnen' : 'verloren');
    try { if (won && !wieder) { const neu = !this.kennt(); rw = B.messe(() => winStufe(S)); if (!rw.again) { st.wins++; B.messe(() => fuerStufe(neu, j === BOSS1 || j === BOSS2)); this.tally.mis.sieg(S.map); } } this.passlohn(); this.erfolge(); this.kuchenDa(); } catch (e) { console.error(e); } store.save(); B.merke();
    let zaehlt = !wieder; this.endD = () => { if (this.ed && this.ed.isConnected) return; this.ed = stufenEnde(this, { won, wieder, rw, zaehlt }); zaehlt = false; }; setTimeout(() => { if (!this.dead && this.over) this.endD(); }, wieder ? 200 : won ? 1500 : 1900); this.gs = '';
  }
  /** der Gastgeber ist schon zurück im Raum: Freispiel geht dann nicht mehr */
  roomBack() { if (this.over && this.endD && this.ed && this.ed.isConnected) { this.ed.close(); this.endD(); } }
  // ---------- Einführung ----------
  tutor(n, nx = 0) {
    this.tut = n; if (nx) this.tutN = nx; if (this.tu) this.tu.remove(); this.tu = null; if (!n) return; const T = [0, 'Hallo, ich bin Pieks! Die Glibber wollen unseren Kuchen. Zieh mich aus dem Laden auf die Wiese, am besten an eine Kurve.', 'Hier stehe ich gut. Drück auf „Los!“, dann kommen die ersten Glibber. Sie starten bei den roten Pfeilen.', 'Für jeden geplatzten Glibber gibt es Gold. Tippe mich an und baue mich aus. Grün und Rot sind zwei verschiedene Wege.', 'Prima! Stell nach und nach andere Tiere dazu. Jedes kann etwas Eigenes.', 'Geheimtipp: Tippe einen Turm an und wähle „Mischen“. Zwei verschiedene Türme werden zu einer neuen, wilden Mischung! Danach passt noch eine dritte Art dazu.'][n];
    const zu = btn('gelb', n < 4 ? 'Überspringen' : 'Alles klar', () => { if (n >= 5 || n < 4) { store.p.tut = 1; store.save(); this.tut = 0; this.tutN = 0; } if (this.tu) this.tu.remove(); this.tu = null; }); zu.classList.add('mini'); zu.style.pointerEvents = 'auto'; this.tu = h('#tutor', hero('igel'), h('.pap', T, h('.row', { style: 'justify-content:flex-end' }, zu))); this.root.append(this.tu); if (n === 4) setTimeout(() => { if (this.tut === 4 && this.tu) { this.tu.remove(); this.tu = null; } }, 6000); if (n === 5) { store.p.tut = 1; store.save(); }
  }
  /** Bildschirm anlassen, solange gespielt wird, in der Pause nicht. Nie mehr als eine Sperre, auch wenn der Wunsch schnell wechselt */
  async keepAwake(on) {
    this.wlS = !!on && !this.dead; if (this.wlB || !navigator.wakeLock) return; this.wlB = 1;
    try {
      while (this.wlS !== !!this.wl && (this.wl || document.visibilityState === 'visible')) {
        if (this.wl) { const w = this.wl; this.wl = null; await w.release(); } else { const w = this.wl = await navigator.wakeLock.request('screen'); w.onrelease = () => { if (this.wl === w) this.wl = null; }; }
      }
    } catch (e) { /* nicht erlaubt: kein Problem */ } this.wlB = 0;
  }
  hidden() { if (this.over) return; if (this.link) { if (this.S.phase === 'run' && !this.S.paused) { this.pauseMenu(); this.drv.advance(0, this); if (this.drv.flush) this.drv.flush(1); } this.keep(); return; } if (this.S.phase === 'run' && !this.S.paused) { this.pauseMenu(); this.drv.acc = max(this.drv.acc, 1); this.drv.advance(0, this); } this.keep(); } // acc: die Pause muss noch vor dem Speichern greifen
  end() { this.dead = 1; this.tally.flush(); store.save(); this.keepAwake(0); closeDialogs(); this.drv.close(); for (const f of this.off) f(); this.root.remove(); this.view.place = null; this.view.sel = 0; this.view.parT = [0, 0]; this.view.tore = 0; this.view.stage.ganz(); }
}
