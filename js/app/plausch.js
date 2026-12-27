// Lebendige Bauphase: Nachbarn wechseln ab und zu ein paar Worte, und wenn lange nichts passiert, wird gegähnt.
// Nur auf diesem Gerät, der Spielstand der Partie weiß nichts davon. Alles zählt in Bildern, die ohnehin gezeichnet werden: Nichts davon weckt das Gerät.
import { PAARE, SPRUCH, ANTWORT, ZWILLING } from '../data/plausch.js';
import { h, topDialog } from '../ui/dom.js';
import { store } from './store.js';
import { toField } from '../gfx/blick.js';
import { gaehne, rede, nicke, schauAn } from '../gfx/laune.js';

const { min, max, hypot, random, floor, round } = Math;
export const PAUSE = 30, NAH = 170; // Sekunden zwischen zwei Gesprächen, Abstand von Nachbarn auf dem Feld
const NACH = {}; PAARE.forEach(([a, b], i) => { for (const k of [a + '+' + b, b + '+' + a]) (NACH[k] = NACH[k] || []).push(i); });
const mische = l => { for (let i = l.length - 1; i > 0; i--) { const j = floor(random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/** Lesezeit eines Satzes in Sekunden */
export const lesen = t => 1.5 + t.length * 0.058;

/**
 * Mögliche Gespräche der Türme tw, die besten zuerst: eigene Gespräche zweier Nachbarn, Zwillinge, Sprüche mit Antwort.
 * alt = Kennungen der zuletzt gehörten. Ergebnis: [{ id, wer: [Turm, Turm], text: [...] }], die Sätze gehen reihum
 */
export function auswahl(tw, alt = []) {
  const l = tw.filter(t => SPRUCH[t.t]), eigen = [], gleich = [], rest = [], allein = new Set(l), neu = k => !alt.includes(k.id);
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j]; if (hypot(a.x - b.x, a.y - b.y) > NAH) continue; allein.delete(a); allein.delete(b);
    for (const n of NACH[a.t + '+' + b.t] || []) { const [x, , ...text] = PAARE[n]; eigen.push({ id: 'p' + n, wer: x === a.t ? [a, b] : [b, a], text }); }
    if (a.t === b.t) { const n = floor(random() * ZWILLING.length); gleich.push({ id: 'z' + n, wer: random() < 0.5 ? [a, b] : [b, a], text: ZWILLING[n] }); }
    const [x, y] = random() < 0.5 ? [a, b] : [b, a], n = floor(random() * SPRUCH[x.t].length); rest.push({ id: x.t + n, wer: [x, y], text: random() < 0.7 ? [SPRUCH[x.t][n], ANTWORT[floor(random() * ANTWORT.length)]] : [SPRUCH[x.t][n]] });
  }
  for (const a of allein) { const n = floor(random() * SPRUCH[a.t].length); rest.push({ id: a.t + n, wer: [a, a], text: [SPRUCH[a.t][n]] }); }
  const q = [mische(eigen.filter(neu)), mische(gleich.filter(neu)), mische(rest.filter(neu))]; if (random() < 0.25) q.reverse(); // meist ein eigenes Gespräch, ab und zu ein Spruch
  return [...q.flatMap(x => x.slice(0, 4)), ...mische([...eigen, ...gleich, ...rest].filter(k => !neu(k))).slice(0, 3)];
}
/** Platz für eine Blase der Größe b × t über (oder, wenn nurOben nicht gesetzt ist, unter) dem Punkt X, Y0..Y1, ohne eines der Rechtecke zu berühren. Ergebnis [x, y, unten] oder null */
export function platz(X, Y0, Y1, b, t, frei, hind, nurOben) {
  for (const unten of nurOben ? [0] : [0, 1]) for (const v of [0, -0.22, 0.22, -0.36, 0.36]) {
    const x = min(max(X - b / 2 + v * b, frei[0]), frei[2] - b), y = unten ? Y1 : Y0 - t; if (X < x + 17 || X > x + b - 17 || y < frei[1] || y + t > frei[3]) continue;
    if (!hind.some(r => x < r.right + 5 && x + b > r.left - 5 && y < r.bottom + 5 && y + t > r.top - 5)) return [x, y, unten];
  } return null;
}
const ZIPFEL = '<svg viewBox="0 0 24 17" width="24" height="17"><path d="M3 0C6 6 6 11 3.5 15.5C12 14 18 8 21 0" fill="var(--fl)" stroke="#2b1d3a" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';

export class Plausch {
  constructor(ses) { this.s = ses; this.next = 9 + random() * 8; this.pr = 0; this.alt = []; this.g = null; this.ga = 0; this.bau = 0; }
  /** Darf gerade geredet werden? */
  get ruhig() { const s = this.s, S = s.S; return S.phase === 'build' && !S.paused && !s.over && !s.pl && !s.tut && !topDialog(); }
  tick(dt) {
    const s = this.s; if (!this.ruhig) { this.bau = 0; if (this.g) this.ende(); return; } this.bau += dt; const r = s.app.ruhe;
    if (this.g) { if (!store.p.set.blasen) return this.ende(); return this.weiter(dt); }
    if ((this.pr -= dt) > 0) return; this.pr = 1; // einmal je Sekunde nachsehen genügt
    if (r > 24 && r < 240 && this.bau > 20 && s.t > this.ga) { this.ga = s.t + 6 + random() * 7; gaehne(s.view, s.S); }
    if (store.p.set.blasen && !s.S.auto && this.bau > 4 && s.t > this.next && r < 150 && !s.view.offen) { if (!this.beginne()) this.next = s.t + 5; }
  }
  /** Wo steckt der Kopf des Turms auf dem Bildschirm? [X, Oberkante, Unterkante] */
  ort(t) { const V = this.s.view, v = V.tv.get(t.id); if (!v || v.h === undefined) return null; const [x, y] = toField(v.x, v.y), st = V.stage, [X, Y] = st.project(x, y, v.h + 118), U = st.project(x, y, v.h)[1]; return [X, Y - 15, U + 24, st.scaleAt(x, y) * 44]; }
  hind() { return [...this.s.root.querySelectorAll('button,.pill,#shop,#panel,#vor,.mel,#setz,#duo,#sa,.emo')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0); }
  /** Platz für die Blase el am Turm t. Den Gesprächspartner u verdeckt sie nur, wenn es nicht anders geht */
  lege(t, el, u) {
    const o = this.ort(t), q = u !== t && this.ort(u); if (!o) return null; const H = this.hind(), sx = o[0] - 9, sy = o[2] - 16, davor = this.s.S.tw.some(a => { const w = a.id !== t.id && this.ort(a); return w && Math.abs(w[0] - sx) < w[3] && w[1] + 11 < sy && w[2] - 18 > sy; }); // Steht jemand davor, zeigte der Zipfel von unten auf den Falschen
    const G = l => platz(o[0], o[1], o[2], el.offsetWidth, el.offsetHeight, [6, 6, innerWidth - 6, innerHeight - 6], l, davor);
    return (q && G([...H, { left: q[0] - 12, right: q[0] + 12, top: q[1] + 22, bottom: q[2] - 30 }])) || G(H);
  }
  beginne() {
    const s = this.s; for (const k of auswahl(s.S.tw.filter(t => !(t.sn > s.S.time)), this.alt)) {
      const els = k.text.map(t => { const e = h('.blase', { style: 'visibility:hidden' }, h('span', t)), z = h('i'); z.innerHTML = ZIPFEL; e.append(z); s.root.append(e); e.style.width = e.firstChild.offsetWidth + 30 + 'px'; return e; }); // so breit wie die längste Zeile, nicht breiter
      if (!k.text.every((t, i) => this.lege(k.wer[i & 1], els[i], k.wer[1 - (i & 1)]))) { for (const e of els) e.remove(); continue; }
      for (const e of els) { e.style.visibility = ''; e.hidden = true; } this.g = { ...k, els, i: -1, t: 0, pr: 0 }; if (k.wer[0] !== k.wer[1]) schauAn(s.view, k.wer[0].id, k.wer[1].id); this.satz(); return true;
    } return false;
  }
  satz() {
    const g = this.g, V = this.s.view; if (g.i >= 0) g.els[g.i].hidden = true; if (++g.i >= g.els.length) { store.p.st.plausch++; if (g.els.length === 1 && g.wer[0] !== g.wer[1]) nicke(V, g.wer[1].id); return this.ende(); }
    const t = g.text[g.i], w = g.wer[g.i & 1]; g.t = lesen(t); g.pr = 0; g.X = null; g.els[g.i].hidden = false; rede(V, w.id, min(2.6, t.length * 0.055 + 0.3)); this.setze(1);
  }
  /** Blase an ihren Turm setzen. neu = Platz neu suchen */
  setze(neu) {
    const g = this.g, w = g.wer[g.i & 1], e = g.els[g.i], o = this.ort(w); if (!o) return this.ende(); if (neu) { const p = this.lege(w, e, g.wer[1 - (g.i & 1)]); if (!p) return this.ende(); g.d = [p[0] - o[0], p[1] - (p[2] ? o[2] : o[1])]; if (!!p[2] !== e.classList.contains('unten')) e.classList.toggle('unten', !!p[2]); g.u = p[2]; e.lastChild.style.left = round(-g.d[0] - 22) + 'px'; }
    const X = round(o[0] + g.d[0]), Y = round((g.u ? o[2] : o[1]) + g.d[1]); if (X !== g.X || Y !== g.Y) { g.X = X; g.Y = Y; e.style.left = X + 'px'; e.style.top = Y + 'px'; }
  }
  weiter(dt) { const g = this.g, S = this.s.sim; if (!g.wer.every(t => S.byT.has(t.id))) return this.ende(); if ((g.t -= dt) <= 0) return this.satz(); const neu = (g.pr += dt) > 0.3; if (neu) g.pr = 0; this.setze(neu); }
  ende() { const g = this.g; if (!g) return; for (const e of g.els) e.remove(); this.g = null; this.alt.push(g.id); if (this.alt.length > 40) this.alt.shift(); this.next = this.s.t + PAUSE + random() * 25; }
}
