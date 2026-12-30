// Schadensanalyse im Spiel: Liste der Türme nach Schaden, dazu Platznummern an den Türmen auf dem Feld
import { h, ico, heroBald, btn, num, short, dialog } from './dom.js';
import { TOWERS } from '../data/towers.js';
import { damage, dmgRound, share } from '../app/schaden.js';
import { PCOL } from '../gfx/view.js';
import { mixOf } from '../data/fusion.js';

/** Türme ohne eigenen Schaden: was sie stattdessen tun */
const HELP = { Bremser: 'bremst', Wirtschaft: 'bringt Gold', Unterstützung: 'hilft mit' };
const put = (el, v) => { if (el.__v !== v) { el.__v = v; el.textContent = v; } };

/** Die Liste selbst. tap(id): Antippen einer Zeile */
export class DamageList {
  constructor(ses, tap) {
    this.ses = ses; this.tap = tap; this.ganz = 0; this.z = new Map(); this.order = [];
    this.tabs = [0, 1].map(g => { const b = btn('grau', g ? 'Gesamt' : 'Runde', () => { this.ganz = g; this.draw(); this.box.scrollTop = 0; }, { 'aria-pressed': 'false' }); b.classList.add('mini', 'grow'); return b; });
    this.sum = h('b'); this.duo = h('.sduo'); this.zl = h('.szl'); this.leer = h('p.klein.mitte.leise'); this.box = h('.roll', { onscroll: () => this.rand() }, this.zl, this.leer);
    this.el = h('.sliste', h('.row.stabs', this.tabs), h('.ssum', h('span', 'Schaden'), this.sum), this.duo, this.box);
  }
  row(key) {
    const z = { rg: h('b.srg'), im: h('span.sim'), na: h('span.sna'), i: h('i'), n: h('b.swe'), p: h('span.spr'), sig: null };
    z.el = h(this.tap && key !== 'rest' ? 'button.sz' : '.sz', z.rg, z.im, h('.smi', h('.sz1', z.na, z.n), h('.sz2', h('.sbk', z.i), z.p))); if (this.tap && key !== 'rest') { z.el.onclick = () => this.tap(key); z.el.onpointerenter = e => { if (e.pointerType === 'mouse') this.ses.mark(key); }; }
    this.zl.append(z.el); this.z.set(key, z); return z;
  }
  draw() {
    const s = this.ses, S = s.S, r = dmgRound(S), { rows, by, sum, rest } = damage(S, this.ganz), top = rows.length ? Math.max(rows[0].d, rest) : rest, seen = new Set(), duo = S.pl.length > 1;
    put(this.tabs[0], 'Runde ' + Math.max(1, r)); this.tabs.forEach((b, i) => { b.classList.toggle('an', i === this.ganz); b.setAttribute('aria-pressed', i === this.ganz ? 'true' : 'false'); }); put(this.sum, num(sum));
    const both = s.duo || !!s.weg, ds = both ? by.map(d => share(d, sum)).join() + S.pl.map((_, i) => s.name(i)).join() : ''; if (this.duo.__v !== ds) { this.duo.__v = ds; this.duo.hidden = !both; this.duo.replaceChildren(...(both ? by.map((d, i) => S.pl[i].gone && !d ? null : h('span', { style: `--pc:${PCOL[i]};flex:${Math.max(0.001, sum ? d / sum : 0.5)} 1 0` }, h('i'), h('em', `${s.name(i)} ${share(d, sum)}`))).filter(Boolean) : [])); }
    let y = 0; const set = (key, d, rg, sig, name, im, note) => {
      const z = this.z.get(key) || this.row(key); seen.add(key); if (z.sig !== sig) { z.sig = sig; z.im.replaceChildren(im()); put(z.na, name); z.el.title = name; }
      put(z.rg, rg); if (z.g !== rg) { z.g = rg; z.rg.dataset.g = rg; } put(z.n, note || short(d)); put(z.p, note ? '' : share(d, sum)); z.el.classList.toggle('null', !d); const w = top > 0 ? Math.round(d / top * 200) / 2 : 0; if (z.w !== w) { z.w = w; z.i.style.width = w + '%'; } if (z.y !== y) { z.y = y; z.el.style.transform = `translateY(${y * 100}%)`; } y++;
    };
    this.order = []; for (const { t, d } of rows) { const own = duo ? PCOL[t.p] : ''; if (d > 0) this.order.push(t); set(t.id, d, d > 0 ? this.order.length : '', [t.t, t.a, t.b, t.es, t.es2, t.p].join(), s.tname(t), () => heroBald(t.t, t.a, t.b, mixOf(t), '', s.skin(t)), d > 0 ? '' : HELP[TOWERS[t.t].kind]); const z = this.z.get(t.id); if (z.own !== own) { z.own = own; z.im.style.setProperty('--pc', own || 'transparent'); z.im.classList.toggle('wer', !!own); z.i.style.background = own; } }
    if (rest >= 1) set('rest', rest, '', 'rest', 'Verkaufte Türme', () => ico('sell'));
    for (const [k, z] of this.z) if (!seen.has(k)) { z.el.remove(); this.z.delete(k); }
    if (this.y !== y) { this.y = y; this.zl.style.setProperty('--n', y); } const l = !y ? 'Stell zuerst einen Turm auf.' : !sum ? (r < 1 && S.phase === 'build' ? 'Hier siehst du ab der ersten Runde, welcher Turm wie viel schafft.' : 'Noch kein Schaden.') : ''; put(this.leer, l); this.leer.hidden = !l; this.rand();
  }
  /** weicher Rand, solange unten noch Türme kommen */
  rand() { const b = this.box, m = b.scrollHeight - b.scrollTop - b.clientHeight > 6; if (this.m !== m) { this.m = m; b.classList.toggle('mehr', m); } }
}

/** Klapptafel über dem Spielfeld, am Anfang immer zu. Zu: kostet nichts. Auf: Liste drei Mal je Sekunde, Nummern wandern mit der Kamera */
export class Analyse {
  constructor(ses) {
    this.ses = ses; this.on = 0; this.t = 0; this.tags = new Map();
    this.btn = btn('lila', ico('chart'), () => this.toggle(), { title: 'Schadensanalyse', 'aria-label': 'Schadensanalyse', 'aria-pressed': 'false' }); this.btn.classList.add('rund');
  }
  toggle(on = !this.on) {
    this.on = on ? 1 : 0; this.btn.classList.toggle('an', !!on); this.btn.setAttribute('aria-pressed', on ? 'true' : 'false'); this.ses.root.classList.toggle('sa', !!on);
    if (this.el) { this.el.remove(); this.lay.remove(); this.el = null; this.tags.clear(); } if (!on) return;
    this.list = new DamageList(this.ses, id => this.ses.select(id)); const zu = btn('grau', ico('x'), () => this.toggle(0), { 'aria-label': 'Schadensanalyse schließen' }); zu.classList.add('rund', 'zu');
    this.el = h('#sa', { role: 'region', 'aria-label': 'Schadensanalyse' }, this.list.el, zu); this.lay = h('#sab', { 'aria-hidden': 'true' }); this.ses.root.append(this.lay, this.el); this.t = 0;
  }
  /** neuer Spielstand: Zeilen gehören zu anderen Türmen */
  reset() { if (this.on) this.toggle(1); }
  tick(dt) {
    if (!this.on || this.ses.pl || !this.el.offsetWidth) return; const s = this.ses;
    if ((this.t -= dt) <= 0 && !s.hold) { this.t = 0.33; this.list.draw(); const seen = new Set(); this.list.order.forEach((t, i) => { let g = this.tags.get(t.id); seen.add(t.id); if (!g) { g = { el: h('b.srg'), x: -1, y: -1 }; this.lay.append(g.el); this.tags.set(t.id, g); } g.t = t; put(g.el, i + 1); g.el.dataset.g = i + 1; }); for (const [k, g] of this.tags) if (!seen.has(k)) { g.el.remove(); this.tags.delete(k); } }
    const st = s.view.stage; for (const g of this.tags.values()) { const [x, y] = st.project(g.t.x, g.t.y, 75); if (Math.abs(x - g.x) + Math.abs(y - g.y) > 0.6) { g.x = x; g.y = y; g.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } }
  }
}
/** dieselbe Liste groß, für Pause und Spielende */
export function damageDialog(ses, ganz) { const l = new DamageList(ses, null); l.ganz = ganz ? 1 : 0; l.draw(); l.el.classList.add('gross'); const d = dialog('Schadensanalyse', l.el, [btn('gelb', 'Schließen', () => d.close())], { cls: 'sdlg' }); l.rand(); return d; }
