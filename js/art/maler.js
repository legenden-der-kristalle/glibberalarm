// Der Malstift für alles, was zu den gemalten Figuren gehört: Geschosse, Läufer, Verkleidungen, kleine Teile.
// Er versteht dieselben Befehle wie Pen aus ink.js, malt aber wie die Bilder in img/figuren:
//  - gleichmäßige, runde, fast schwarze Kontur; außen herum kräftiger als innen (das macht piece in atlas.js mit o.saum)
//  - satte Farbe, die nach unten rechts weich dunkler wird, ein schmaler Lichtsaum oben links, bei glanz ein weißer Fleck
//  - keine Pinselhaare, keine harten Schattenkanten; darüber eine ruhige, filzige Papierstruktur (filz)
import { Pen, INK, rand, rgb, misch, dense, canvas } from './ink.js';
export const TINTE = '#0b0b12';
const PI2 = 6.28319, RAND = 0.64; // RAND: Konturen der gezeichneten Vorlagen sind für den alten, an- und abschwellenden Strich angegeben

export class Maler extends Pen {
  constructor(ctx, seed, o = {}) { super(ctx, seed, { ...o, wob: 0, ink: o.ink || TINTE }); this.fein = (o.masz || 2) < 1.4; }
  /** tausch: andere Farben für Läufer mit Skin (skinlauf.js), [Farbe in der Vorlage] → neue Farbe */
  f(col) { return col === INK ? this.ink : (this.tausch && this.tausch[col]) || col; }
  trace(d) { const c = this.c; c.moveTo(d[0][0], d[0][1]); for (let i = 1; i < d.length; i++) c.lineTo(d[i][0], d[i][1]); c.closePath(); }
  /** o wie bei Pen.shape; dazu: glanz = weißer Fleck oben links (0..1), matt = ohne Licht und Schatten */
  shape(pts, o = {}) {
    const c = this.c, d = dense(pts, true, this.step), fill = o.fill && this.f(o.fill);
    if (fill) {
      const k = this.kasten(d), w = k[2] - k[0], h = k[3] - k[1], L = rgb(fill), kl = Math.min(w, h);
      c.beginPath(); this.trace(d); c.fillStyle = fill; c.fill();
      const malen = this.mal && o.mal !== 0 && !o.matt && L && fill !== this.ink && kl > 3 && !(this.flott && !o.shade);
      if (o.in || malen || o.glanz) {
        c.save(); c.clip();
        if (malen) this.verlauf(k, w, h, L, o);
        if (o.in) o.in(this);
        if (malen) this.kante(d, kl, L, o);
        if (o.glanz) this.fleck(k[0] + w * 0.3, k[1] + h * 0.2, w * 0.17, h * 0.085, -0.62, 0.5 * o.glanz);
        c.restore();
      }
    }
    if (o.line !== 0) this.contour(d, o.w || this.w, o.ink ? this.f(o.ink) : this.ink);
    return d;
  }
  /** Schattenfarbe: die der Vorlage, sonst die dunklere Farbe selbst */
  tief(L, o) { return (o.shade && rgb(this.f(o.shade))) || L.map((v, i) => Math.round(v * [0.6, 0.55, 0.64][i])); }
  verlauf(k, w, h, L, o) { // oben heller, unten dunkler
    const c = this.c, hell = (L[0] * 0.3 + L[1] * 0.59 + L[2] * 0.11) / 255, t = this.tief(L, o), g = c.createLinearGradient(k[0] + w * 0.36, k[1], k[0] + w * 0.6, k[3]), st = this.mal;
    g.addColorStop(0, `rgba(255,255,255,${(0.1 + (1 - hell) * 0.09) * st})`); g.addColorStop(0.42, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(${t.join()},0)`); g.addColorStop(1, `rgba(${t.join()},${0.42 * st})`);
    c.fillStyle = g; c.fillRect(k[0], k[1], w, h);
  }
  kante(d, kl, L, o) { // weicher Schatten am Rand unten rechts, schmaler Lichtsaum oben links
    const c = this.c, t = this.tief(L, o), e = Math.min(4.4, kl * 0.15), lw = o.line === 0 ? 0 : (o.w || this.w) * RAND * 0.5; if (o.line === 0 || e < 0.5) return;
    c.lineJoin = 'round'; c.strokeStyle = `rgba(${t.join()},.17)`;
    c.save(); c.translate(-e * 0.3, -e * 0.42); for (const q of this.flott || this.fein ? [1.7] : [2.7, 1.8, 0.95]) { c.lineWidth = e * q + lw * 2; if (this.flott) c.strokeStyle = `rgba(${t.join()},.34)`; c.beginPath(); this.trace(d); c.stroke(); } c.restore();
    if (kl < 5) return; const hell = (L[0] * 0.3 + L[1] * 0.59 + L[2] * 0.11) / 255, v = lw + Math.min(0.9, kl * 0.03);
    c.save(); c.translate(v * 0.62, v * 0.78); c.strokeStyle = `rgba(255,255,255,${0.3 + hell * 0.24})`; c.lineWidth = Math.min(1.5, 0.5 + kl * 0.03); c.beginPath(); this.trace(d); c.stroke(); c.restore();
  }
  /** weicher, weißer Fleck */
  fleck(x, y, rx, ry, rot, al) { const c = this.c; c.save(); c.translate(x, y); c.rotate(rot); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(255,255,255,${al})`); g.addColorStop(0.72, `rgba(255,255,255,${al * 0.82})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, PI2); c.fill(); c.restore(); }
  /** zarte, runde Wange */
  wange(x, y, rx, ry, col, al = 0.85) { const c = this.c, L = rgb(col) || [240, 150, 160]; c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${L.join()},${al})`); g.addColorStop(0.66, `rgba(${L.join()},${al * 0.92})`); g.addColorStop(1, `rgba(${L.join()},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, PI2); c.fill(); c.restore(); }
  contour(d, w, col) { const c = this.c; c.beginPath(); this.trace(d); c.lineJoin = 'round'; c.lineWidth = w * RAND; c.strokeStyle = col; c.stroke(); }
  /** gleichmäßiger Strich mit runden Enden; nur wer an einem Ende deutlich dünner wird, läuft spitz zu */
  stroke(pts, w, col = this.ink, t0 = 1, t1 = 1) {
    const c = this.c, d = dense(pts, false, this.step); if (d.length < 2) return; col = this.f(col);
    if (col === this.ink && w < 4.4) w *= 0.8;
    if (t0 > 0.6 && t1 <= 0.12 || t1 > 0.6 && t0 <= 0.12) { this.band(d, w, col, t0, t1); return; }
    c.beginPath(); c.moveTo(d[0][0], d[0][1]); for (let i = 1; i < d.length; i++) c.lineTo(d[i][0], d[i][1]); c.lineCap = c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = col; c.stroke();
  }
  /** Band, dessen Breite von t0 nach t1 läuft; Enden rund */
  band(d, w, col, t0, t1, dx = 0, dy = 0) {
    const c = this.c, n = d.length, A = [], B = [], K = i => w * 0.5 * (t0 + (t1 - t0) * i / (n - 1));
    for (let i = 0; i < n; i++) { const p = d[Math.max(0, i - 1)], q = d[Math.min(n - 1, i + 1)]; let nx = q[1] - p[1], ny = -(q[0] - p[0]); const l = Math.hypot(nx, ny) || 1, k = K(i); nx /= l; ny /= l; A.push([d[i][0] + dx + nx * k, d[i][1] + dy + ny * k]); B.push([d[i][0] + dx - nx * k, d[i][1] + dy - ny * k]); }
    c.fillStyle = col; c.beginPath(); c.moveTo(A[0][0], A[0][1]); for (const p of A) c.lineTo(p[0], p[1]); for (let i = n - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath(); c.fill();
    for (const i of [0, n - 1]) { c.beginPath(); c.arc(d[i][0] + dx, d[i][1] + dy, K(i), 0, PI2); c.fill(); }
  }
  limb(pts, w, fill, o = {}) {
    fill = this.f(fill);
    const k = o.k === undefined ? 1 : o.k, e = o.t1 === undefined ? k : o.t1, d = dense(pts, false, this.step), L = rgb(fill), lw = (o.w || this.w) * RAND;
    const W = w + lw * 2, a = (w * k + lw * 2) / W, b = (w * e + lw * 2) / W; this.band(d, W * 0.985, this.ink, a, b); // Kontur
    if (!L || !this.mal || w < 2.6) { this.band(d, w, fill, k, e); return; }
    const t = this.tief(L, o), m = x => `rgb(${L.map((v, i) => Math.round(v + (t[i] - v) * x)).join()})`;
    this.band(d, w, m(0.48), k, e); this.band(d, w * 0.9, m(0.22), k, e, -w * 0.035, -w * 0.05); this.band(d, w * 0.76, fill, k, e, -w * 0.07, -w * 0.1);
    if (w > 4) this.band(d, w * 0.14, 'rgba(255,255,255,.34)', k, e, -w * 0.24, -w * 0.27);
  }
  dot(x, y, r, col = this.ink) { const c = this.c; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fillStyle = this.f(col); c.fill(); }
  /** Auge wie auf den gemalten Figuren: großer Glanzpunkt links oben, blauer Widerschein rechts unten. boese = zusammengezogene Braue (haut = Farbe darüber) */
  eye(x, y, r, o = {}) {
    const c = this.c, ry = r * (o.ry || 1.13), lw = Math.max(0.9, Math.min(this.w * RAND * 0.86, r * 0.24)) * (o.lw ? o.lw / 0.55 : 1), mo = this.v('mood');
    if (this.v('blink')) { this.stroke([[x - r, y - r * 0.1], [x, y + r * 0.55], [x + r, y - r * 0.1]], lw * 1.3); return; }
    const p = r * (o.p || 0.56) * 0.98, lx = (o.look ? o.look[0] : 0.25) * r * 1.15, ly = (o.look ? o.look[1] : 0.1) * r, X = x + lx, Y = y + ly;
    c.save(); c.beginPath(); c.ellipse(x, y, r, ry, o.rot || 0, 0, PI2); c.fillStyle = o.white || '#fcfcfb'; c.fill(); c.clip();
    c.beginPath(); c.ellipse(X, Y, p, p * 1.22, 0, 0, PI2); c.fillStyle = this.ink; c.fill();
    if (o.iris) { c.beginPath(); c.ellipse(X, Y, p * 0.88, p * 1.08, 0, 0, PI2); c.fillStyle = o.iris; c.fill(); c.beginPath(); c.ellipse(X, Y, p * 0.52, p * 0.74, 0, 0, PI2); c.fillStyle = this.ink; c.fill(); }
    else if (r > 2.2) { c.beginPath(); c.ellipse(X + p * 0.3, Y + p * 0.6, p * 0.56, p * 0.34, 0, 0, PI2); c.fillStyle = '#1f3b6e'; c.fill(); if (r > 3.4) { c.beginPath(); c.arc(X + p * 0.42, Y + p * 0.44, p * 0.13, 0, PI2); c.fillStyle = '#f4f7ff'; c.fill(); } }
    c.beginPath(); c.arc(X - p * 0.3, Y - p * 0.42, Math.max(0.5, p * 0.36), 0, PI2); c.fillStyle = '#fff'; c.fill();
    const lid = o.lid || (mo < 0 ? 0.3 * -mo : 0); if (lid) { const T = (o.tilt || 0) * r, u = y - ry + 2 * ry * lid; c.fillStyle = o.lidCol && o.lidCol.length < 8 ? o.lidCol : 'rgba(40,24,40,.4)'; c.beginPath(); c.moveTo(x - r * 1.3, y - ry * 1.3); c.lineTo(x + r * 1.3, y - ry * 1.3); c.lineTo(x + r * 1.3, u + T); c.lineTo(x - r * 1.3, u - T); c.fill(); this.stroke([[x - r * 1.2, u - T], [x + r * 1.2, u + T]], lw * 1.35); }
    if (o.boese) { c.fillStyle = this.f(o.haut) || '#999'; c.beginPath(); c.moveTo(x - r * 1.5, y - ry * 1.4); c.lineTo(x + r * 1.5, y - ry * 1.4); c.lineTo(x + r * 1.5, y - ry * 0.12 + r * 0.32 * o.boese); c.lineTo(x - r * 1.5, y - ry * 0.52 - r * 0.42 * o.boese); c.fill(); }
    c.restore(); c.beginPath(); c.ellipse(x, y, r, ry, o.rot || 0, 0, PI2); c.lineWidth = lw; c.strokeStyle = this.ink; c.stroke();
    if (o.boese) { const s = o.boese; this.shape([[x - r * 1.42, y - ry * 0.98 * (0.6 + 0.4 * s), 1], [x - r * 0.4, y - ry * 0.82], [x + r * 0.86, y - ry * 0.34], [x + r * 1.16, y + ry * 0.02], [x + r * 0.8, y + ry * 0.16], [x - r * 0.4, y - ry * 0.44]], { fill: this.ink, line: 0 }); }
  }
}

let filzC = null;
/** Papierstruktur der gemalten Figuren: sanfte, wolkige Flecken und ein Hauch feines Korn, kachelbar */
export function filz() {
  if (filzC) return filzC; const n = 128, a = canvas(n, n), x = a.getContext('2d'), im = x.createImageData(n, n), r = rand(41), F = new Float32Array(n * n);
  for (const [z, st] of [[5, 0.62], [11, 0.5], [26, 0.3], [n, 0.2]]) { const T = Array.from({ length: z * z }, () => r() - 0.5), h = t => t * t * (3 - 2 * t); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n * z, v = j / n * z, U = u | 0, V = v | 0, p = h(u - U), q = h(v - V), g = (I, J) => T[(J % z) * z + I % z]; F[j * n + i] += st * ((g(U, V) * (1 - p) + g(U + 1, V) * p) * (1 - q) + (g(U, V + 1) * (1 - p) + g(U + 1, V + 1) * p) * q); } }
  for (let i = 0; i < n * n; i++) { const v = F[i], o = i * 4, w = v > 0 ? 255 : 0; im.data[o] = w || 34; im.data[o + 1] = w || 26; im.data[o + 2] = w || 44; im.data[o + 3] = Math.min(34, Math.abs(v) * 46); }
  x.putImageData(im, 0, 0); return filzC = a;
}
export { misch };
