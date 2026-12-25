// Tusche & Siebdruck: Alle Bilder im Spiel entstehen aus diesen wenigen Werkzeugen.
//  - Konturen sind Pinselstriche: auf der Schattenseite dick, zum Licht hin dünn
//  - Farbflächen sitzen absichtlich minimal versetzt unter der Kontur (wie beim Siebdruck)
//  - Schatten sind eigene, harte Farbflächen, keine Verläufe
export const INK = '#2b1d3a';
export const PAPER = '#fbf1dc';

export function rand(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Punkte einer Ellipse */
export function ell(cx, cy, rx, ry = rx, rot = 0, n = 14) {
  const o = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) { const a = i / n * 6.28319, x = Math.cos(a) * rx, y = Math.sin(a) * ry; o.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return o;
}
/** weiche Kurve durch Punkte; ein Punkt mit drittem Wert 1 ist eine Ecke */
function dense(pts, closed, step) {
  const n = pts.length, out = [], m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const g = k => closed ? pts[(k + n) % n] : pts[Math.max(0, Math.min(n - 1, k))];
    let a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    if (b[2]) a = b; if (c[2]) d = c;
    const L = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.max(2, Math.ceil(L / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3),
        0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3)]);
    }
  }
  if (!closed) out.push([pts[n - 1][0], pts[n - 1][1]]);
  return out;
}

export class Pen {
  constructor(ctx, seed = 1, o = {}) {
    this.c = ctx; this.r = rand(seed * 9973 + 17); this.w = o.w || 2.6; this.ink = o.ink || INK;
    this.off = o.off === undefined ? 0.9 : o.off; this.wob = o.wob === undefined ? 0.35 : o.wob; this.step = o.step || 2.2;
  }
  // ---------- Gelenke: Figuren sind Hampelmänner aus Pappe ----------
  /** Körperteil n mit Drehpunkt x,y beginnen; die Haltung steht in this.pose[n] = {r,x,y,sx,sy} */
  o(n, x, y) { const c = this.c, k = this.pose && this.pose[n]; c.save(); if (k) { c.translate(x + (k.x || 0), y + (k.y || 0)); if (k.r) c.rotate(k.r); if (k.sx || k.sy) c.scale(k.sx || 1, k.sy || 1); c.translate(-x, -y); } }
  q() { this.c.restore(); }
  /** Zwischenbild: ausholen (W) – Ruhe (R) – Schlag (S), gesteuert über pose.arm von -1 bis 1 (darüber hinaus = Überschwung) */
  m(W, R, S, k = this.v('arm')) { const B = k < 0 ? W : S, t = Math.abs(k); return typeof R === 'number' ? R + (B - R) * t : typeof R[0] === 'number' ? R.map((v, i) => i < 2 ? v + (B[i] - v) * t : v) : R.map((p, i) => [p[0] + (B[i][0] - p[0]) * t, p[1] + (B[i][1] - p[1]) * t, p[2]]); }
  /** Zahlenwert aus der Haltung */
  v(n, d = 0) { const k = this.pose && this.pose[n]; return k === undefined || k === null ? d : k; }
  /** Punkte leicht verwackeln, damit nichts wie mit dem Lineal gezogen aussieht */
  hand(pts, amp) { const a = amp === undefined ? this.wob : amp; return pts.map(p => [p[0] + (this.r() - 0.5) * 2 * a, p[1] + (this.r() - 0.5) * 2 * a, p[2]]); }
  trace(d) { const c = this.c; c.moveTo(d[0][0], d[0][1]); for (let i = 1; i < d.length; i++) c.lineTo(d[i][0], d[i][1]); c.closePath(); }

  /** Geschlossene Form. o: fill, shade (Schattenfarbe), s:[dx,dy] Schattenversatz, hi (Lichtfarbe), line (0 = keine Kontur), w */
  shape(pts, o = {}) {
    const c = this.c, d = dense(this.hand(pts, o.wob), true, this.step), off = o.off === undefined ? this.off : o.off;
    if (o.fill) {
      c.save(); c.translate(off, -off * 0.7);
      c.beginPath(); this.trace(d); c.fillStyle = o.fill; c.fill();
      if (o.shade || o.hi || o.in) {
        c.clip();
        if (o.shade) this.cut(d, o.s || [-5, -6], o.shade);
        if (o.hi) this.cut(d, o.h || [4, 5], o.hi);
        if (o.in) { c.translate(-off, off * 0.7); o.in(this); }
      }
      c.restore();
    }
    if (o.line !== 0) this.contour(d, o.w || this.w, o.ink || this.ink);
    return d;
  }
  /** Fläche der Form, die NICHT von der verschobenen Form bedeckt ist (= Schattenkante) */
  cut(d, s, col) {
    const c = this.c; c.beginPath(); c.rect(-400, -400, 800, 800);
    c.moveTo(d[0][0] + s[0], d[0][1] + s[1]); for (let i = 1; i < d.length; i++) c.lineTo(d[i][0] + s[0], d[i][1] + s[1]); c.closePath();
    c.fillStyle = col; c.fill('evenodd');
  }
  contour(d, w, col) {
    const c = this.c, n = d.length, A = [], B = [];
    let area = 0; for (let i = 0; i < n; i++) { const p = d[i], q = d[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
    const sg = area > 0 ? 1 : -1, ph = this.r() * 6;
    for (let i = 0; i < n; i++) {
      const p = d[(i - 1 + n) % n], q = d[(i + 1) % n]; let nx = (q[1] - p[1]) * sg, ny = -(q[0] - p[0]) * sg; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const sh = nx * 0.42 + ny * 0.9; // unten rechts liegt der Schatten
      const k = w * (0.62 + 0.55 * Math.max(-0.45, sh) + 0.1 * Math.sin(i * 0.21 + ph));
      A.push([d[i][0] + nx * k * 0.62, d[i][1] + ny * k * 0.62]); B.push([d[i][0] - nx * k * 0.38, d[i][1] - ny * k * 0.38]);
    }
    c.beginPath(); this.trace(A); this.trace(B); c.fillStyle = col; c.fill('evenodd');
  }
  /** Pinselstrich mit an- und abschwellender Breite. t0/t1 = Breite am Anfang/Ende (0..1) */
  stroke(pts, w, col = this.ink, t0 = 0.15, t1 = 0.15) {
    const c = this.c, d = dense(this.hand(pts), false, this.step), n = d.length; if (n < 2) return;
    const A = [], B = [];
    for (let i = 0; i < n; i++) {
      const p = d[Math.max(0, i - 1)], q = d[Math.min(n - 1, i + 1)]; let nx = q[1] - p[1], ny = -(q[0] - p[0]); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const t = i / (n - 1), k = w * 0.5 * Math.min(1, t0 + (1 - t0) * Math.min(1, t * 3.2), t1 + (1 - t1) * Math.min(1, (1 - t) * 3.2));
      A.push([d[i][0] + nx * k, d[i][1] + ny * k]); B.push([d[i][0] - nx * k, d[i][1] - ny * k]);
    }
    c.beginPath(); c.moveTo(A[0][0], A[0][1]); for (const p of A) c.lineTo(p[0], p[1]); for (let i = n - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath(); c.fillStyle = col; c.fill();
    if (t0 > 0.7) { c.beginPath(); c.arc(d[0][0], d[0][1], w * 0.5 * t0, 0, 7); c.fill(); }
    if (t1 > 0.7) { c.beginPath(); c.arc(d[n - 1][0], d[n - 1][1], w * 0.5 * t1, 0, 7); c.fill(); }
  }
  /** farbiger Strich mit Tuschekontur: für Arme, Schwänze, Stiele */
  limb(pts, w, fill, o = {}) {
    const k = o.k === undefined ? 1 : o.k;
    this.stroke(pts, w + this.w * 1.7, this.ink, k, o.t1 === undefined ? k : o.t1);
    this.c.save(); this.c.translate(-0.3, -0.5); this.stroke(pts, w, fill, k, o.t1 === undefined ? k : o.t1); this.c.restore();
  }
  dot(x, y, r, col = this.ink) { const c = this.c; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); }
  /** Auge: Augapfel mit Pupille; look = Blickrichtung, lid = Lid von oben (0..1), low = Lid von unten */
  eye(x, y, r, o = {}) {
    const bl = this.v('blink'), mo = this.v('mood'); // mood: -1 zusammengekniffen, 1 weit aufgerissen
    if (bl) { this.stroke([[x - r, y - r * 0.1], [x, y + r * 0.55], [x + r, y - r * 0.1]], this.w * 1.05, this.ink, 0.5, 0.5); return; }
    if (mo > 0) { r *= 1 + 0.14 * mo; o = { ...o, lid: o.lid ? o.lid * (1 - mo * 0.7) : 0, p: (o.p || 0.52) * (1 - 0.2 * mo) }; } else if (mo < 0) o = { ...o, lid: Math.min(0.55, (o.lid || 0) + 0.3 * -mo), lidCol: o.lidCol || '#00000055' };
    const c = this.c, ry = r * (o.ry || 1.12);
    c.save(); c.beginPath(); c.ellipse(x, y, r, ry, o.rot || 0, 0, 7); c.fillStyle = o.white || '#fffdf4'; c.fill(); c.clip();
    const lx = (o.look ? o.look[0] : 0.25) * r, ly = (o.look ? o.look[1] : 0.1) * r;
    c.beginPath(); c.arc(x + lx, y + ly, r * (o.p || 0.52), 0, 7); c.fillStyle = o.iris || this.ink; c.fill();
    if (o.iris) { c.beginPath(); c.arc(x + lx, y + ly, r * (o.p || 0.52) * 0.55, 0, 7); c.fillStyle = this.ink; c.fill(); }
    c.beginPath(); c.arc(x + lx - r * 0.2, y + ly - r * 0.24, r * 0.17, 0, 7); c.fillStyle = '#fff'; c.fill();
    if (o.lid) { c.fillStyle = o.lidCol || '#c98b4e'; c.beginPath(); c.moveTo(x - r * 1.3, y - ry * 1.3); c.lineTo(x + r * 1.3, y - ry * 1.3); c.lineTo(x + r * 1.3, y - ry + 2 * ry * o.lid + (o.tilt || 0) * r); c.lineTo(x - r * 1.3, y - ry + 2 * ry * o.lid - (o.tilt || 0) * r); c.fill(); this.stroke([[x - r * 1.2, y - ry + 2 * ry * o.lid - (o.tilt || 0) * r], [x + r * 1.2, y - ry + 2 * ry * o.lid + (o.tilt || 0) * r]], this.w * 0.75, this.ink, 1, 1); }
    c.restore();
    c.beginPath(); c.ellipse(x, y, r, ry, o.rot || 0, 0, 7); c.lineWidth = this.w * (o.lw || 0.62); c.strokeStyle = this.ink; c.stroke();
  }
  /** Schraffur innerhalb einer Form – wie Kratzer im Druckstock */
  hatch(d, col, ang, gap, w = 1, from = -60, to = 60) {
    const c = this.c; c.save(); c.beginPath(); this.trace(d); c.clip(); c.rotate(ang);
    for (let y = from; y < to; y += gap * (0.8 + this.r() * 0.4)) this.stroke([[-60 + this.r() * 8, y], [0, y + (this.r() - 0.5) * 2], [60, y]], w * (0.7 + this.r() * 0.5), col, 0.4, 0.4);
    c.restore();
  }
}

// ---------- Papierkorn ----------
let grainC = null;
export function grain() {
  if (grainC) return grainC;
  const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s;
  const x = cv.getContext('2d'), im = x.createImageData(s, s), r = rand(77);
  for (let i = 0; i < s * s; i++) {
    const v = r(), o = i * 4;
    if (v < 0.10) { im.data[o] = 43; im.data[o + 1] = 29; im.data[o + 2] = 58; im.data[o + 3] = 20 + r() * 26; }
    else if (v > 0.9) { im.data[o] = 255; im.data[o + 1] = 248; im.data[o + 2] = 225; im.data[o + 3] = 24 + r() * 40; }
  }
  x.putImageData(im, 0, 0);
  // ein paar Fasern
  x.globalAlpha = 0.10; x.strokeStyle = '#fff8e1'; for (let i = 0; i < 60; i++) { const a = r() * 256, b = r() * 256; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + r() * 8, b + r() * 8, a + r() * 14 - 7, b + r() * 14 - 7); x.stroke(); }
  return grainC = cv;
}
/** legt Korn über alles bereits Gezeichnete */
export function addGrain(ctx, w, h, a = 1) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = a; ctx.fillStyle = ctx.createPattern(grain(), 'repeat'); ctx.fillRect(0, 0, w, h); ctx.restore();
}
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
