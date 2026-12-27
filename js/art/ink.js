// Pinsel & Tusche: Glibber, Kulissen und Menüzeichen entstehen aus diesen wenigen Werkzeugen. Alles, was zu den gemalten Figuren gehört, malt der Maler aus maler.js, der darauf aufbaut.
//  - Konturen sind kräftige, dunkle Pinselstriche: auf der Schattenseite etwas dicker als zum Licht hin
//  - Das Licht kommt immer von oben links. Jede Fläche bekommt einen weichen Kernschatten, einen Lichtfleck und feine Pinselhaare
//  - Körper werden dadurch rund statt flach, ohne dass die Figuren selbst etwas davon wissen müssen
export const INK = '#22152e';
export const PAPER = '#fbf1dc';

export function rand(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const farben = new Map();
/** Hex-Farbe als [r, g, b] oder null */
export function rgb(c) { let v = farben.get(c); if (v === undefined) { const m = /^#([0-9a-f]{6})$/i.exec(c), k = /^#([0-9a-f]{3})$/i.exec(c), n = m ? parseInt(m[1], 16) : k ? parseInt(k[1].replace(/./g, '$&$&'), 16) : -1; v = n < 0 ? null : [n >> 16, n >> 8 & 255, n & 255]; farben.set(c, v); } return v; }
/** Farbe a zu b mischen (t 0..1), alpha */
export function misch(a, b, t, al = 1) { const p = rgb(a) || [128, 128, 128], q = rgb(b); return `rgba(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join()},${al})`; }
const LICHT = '#fff3cf', DUNKEL = '#2a1440';

/** Punkte einer Ellipse */
export function ell(cx, cy, rx, ry = rx, rot = 0, n = 14) {
  const o = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) { const a = i / n * 6.28319, x = Math.cos(a) * rx, y = Math.sin(a) * ry; o.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return o;
}
/** weiche Kurve durch Punkte; ein Punkt mit drittem Wert 1 ist eine Ecke */
export function dense(pts, closed, step) {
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
    this.c = ctx; this.r = rand(seed * 9973 + 17); this.w = o.w || 2.9; this.ink = o.ink || INK;
    this.off = o.off === undefined ? 0 : o.off; this.wob = o.wob === undefined ? 0.3 : o.wob; this.step = o.step || 2.2;
    this.mal = o.mal === undefined ? 1 : o.mal; this.haar = new Map(); this.flott = o.flott; this.winzig = Math.max(this.flott ? 18 : 8, 15 / (o.masz || 2)); this.dicht = Math.max(0.55, Math.min(1, (o.masz || 2) / 1.8)); // mal = Stärke von Licht, Schatten und Pinselhaaren; flott = einfacher gemalt, für alles, was nur kurz aufblitzt; masz = Bildpunkte je Einheit, kleine Bilder bekommen weniger Haare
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

  /** Geschlossene Form. o: fill, shade (Schattenfarbe), s:[dx,dy] Schattenversatz, hi (Lichtfarbe), h:[dx,dy], line (0 = keine Kontur), w,
   *  in = Muster innerhalb der Form, mal = Stärke der Malerei (0 = glatte Fläche), fell = Dichte der Pinselhaare, glanz = heller Glanzfleck (0..1),
   *  gel = durchscheinend wie Wackelpudding (0..1): das Licht fällt hindurch und leuchtet unten rechts wieder heraus */
  shape(pts, o = {}) {
    const c = this.c, d = dense(this.hand(pts, o.wob), true, this.step), off = o.off === undefined ? this.off : o.off, mal = o.mal !== undefined ? o.mal : this.flott && !o.shade ? 0 : this.mal;
    if (o.fill) {
      const k = this.kasten(d), R = Math.max(k[2] - k[0], k[3] - k[1]);
      c.save(); if (off) c.translate(off, -off * 0.7);
      c.beginPath(); this.trace(d); c.fillStyle = o.fill; c.fill();
      if (o.shade || o.hi || o.in || mal || o.glanz) {
        c.clip();
        if (o.shade) this.cut(d, o.s || [-5, -6], o.shade, mal, k, R);
        if (o.hi) this.cut(d, o.h || [4, 5], o.hi, mal, k, R);
        if (o.in) { if (off) c.translate(-off, off * 0.7); o.in(this); }
        if (mal && R > this.winzig) this.malen(d, o, mal, k, R);
      }
      c.restore();
    }
    if (o.line !== 0) this.contour(d, o.w || this.w, o.ink || this.ink);
    return d;
  }
  /** umgebendes Rechteck [links, oben, rechts, unten] */
  kasten(d) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of d) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } return [x0, y0, x1, y1]; }
  /** Rand der Form, den die verschobene Form nicht bedeckt (= Schattenkante). weich: in Stufen auslaufend; an kleinen Teilen (Größe R) sieht man die Stufen nicht, da reicht eine Kante */
  cut(d, s, col, weich, k0, R) {
    const c = this.c, n = !weich || R < 15 ? 1 : R < 34 || this.flott ? 2 : 4; c.save(); c.fillStyle = col; const g = c.globalAlpha;
    for (let k = 1; k <= n; k++) {
      const f = n === 4 ? 0.45 + k * 0.29 : n === 2 ? 0.4 + k * 0.5 : 1, dx = s[0] * f, dy = s[1] * f; if (n > 1) c.globalAlpha = g * (n === 4 ? [0.55, 0.42, 0.34, 0.26] : [0.62, 0.5])[k - 1]; else if (weich) c.globalAlpha = g * 0.8;
      c.beginPath(); c.rect(k0[0] - 1, k0[1] - 1, k0[2] - k0[0] + 2, k0[3] - k0[1] + 2); c.moveTo(d[0][0] + dx, d[0][1] + dy); for (let i = 1; i < d.length; i++) c.lineTo(d[i][0] + dx, d[i][1] + dy); c.closePath(); c.fill('evenodd');
    }
    c.restore();
  }
  /** Licht von oben links, Dunkel unten rechts und feine Pinselhaare; die Form ist schon als Ausschnitt gesetzt */
  malen(d, o, mal, [x0, y0, x1, y1], R) {
    const w = x1 - x0, h = y1 - y0, c = this.c; if (!rgb(o.fill)) return;
    const X = x0 + w * 0.3, Y = y0 + h * 0.2, st = mal * Math.min(1, R / 26), L = rgb(o.fill), hell = (L[0] * 0.3 + L[1] * 0.59 + L[2] * 0.11) / 255; // helle Flächen brauchen mehr Schatten, dunkle mehr Licht
    let g = c.createRadialGradient(X, Y, 0, X, Y, R * 1.12); const li = [255, 243, 207], du = [58, 22, 84], S = (t, f, al) => g.addColorStop(t, `rgba(${f.join()},${al * st})`); // ein Verlauf für beides: Lichtfleck, dann nichts, dann Schatten
    S(0, li, 0.36 - hell * 0.1); S(0.32, li, 0.12); S(0.51, li, 0.03); S(0.52, du, 0.02); S(1, du, 0.16 + hell * 0.18); c.fillStyle = g; c.fillRect(x0, y0, w, h);
    if (o.gel) {
      const gx = x0 + w * 0.64, gy = y0 + h * 0.84, m = t => misch(o.fill, '#fffce0', 0.62, t * o.gel);
      g = c.createRadialGradient(gx, gy, 0, gx, gy, R * 0.5); g.addColorStop(0, m(0.85)); g.addColorStop(0.45, m(0.42)); g.addColorStop(1, m(0)); c.fillStyle = g; c.fillRect(x0, y0, w, h);
      c.beginPath(); this.trace(d); c.lineWidth = R * 0.13; c.strokeStyle = misch(o.fill, '#fffce0', 0.5, 0.2 * o.gel); c.stroke(); c.lineWidth = R * 0.075; c.strokeStyle = misch(o.fill, '#fffce0', 0.62, 0.34 * o.gel); c.stroke(); // heller, dünner Rand
      const b = rand(L[0] * 5 + L[1] * 11 + L[2]); for (let i = 0; i < 7; i++) { const u = x0 + w * (0.16 + b() * 0.68), v = y0 + h * (0.5 + b() * 0.4), q = R * (0.012 + b() * 0.022); c.beginPath(); c.arc(u, v, q, 0, 7); c.fillStyle = m(0.5); c.fill(); c.beginPath(); c.arc(u - q * 0.35, v - q * 0.35, q * 0.4, 0, 7); c.fillStyle = 'rgba(255,255,250,.9)'; c.fill(); } // Luftbläschen
    }
    if (o.glanz) { g = c.createRadialGradient(X, Y, 0, X, Y, R * 0.26); g.addColorStop(0, `rgba(255,255,250,${0.85 * o.glanz})`); g.addColorStop(0.55, `rgba(255,255,250,${0.35 * o.glanz})`); g.addColorStop(1, 'rgba(255,255,250,0)'); c.fillStyle = g; c.fillRect(x0, y0, w, h); }
    const fell = o.fell === undefined ? (o.gel || this.flott ? 0 : 0.5) : o.fell; if (!fell || R < 14) return;
    // Pinselhaare: hell auf der Lichtseite, dunkel im Schatten. Der Zufall hängt an der Form, damit in der Bewegung nichts flimmert
    const nr = (this.haar.get(o.fill) || 0) + 1; this.haar.set(o.fill, nr);
    const z = rand(nr * 131 + L[0] * 7 + L[1] * 3 + L[2]), n = Math.min(90, Math.round(w * h / 26 * fell * this.dicht)), cx = x0 + w * 0.45, cy = y0 + h * 0.3; c.lineCap = 'round';
    for (const hl of [1, 0]) {
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const u = z(), v = z(), px = x0 + u * w, py = y0 + v * h, lt = u * 0.6 + v * 0.8 + (z() - 0.5) * 0.5; if ((lt < 0.62 ? 1 : 0) !== hl) continue;
        let ax = (px - cx) / w, ay = (py - cy) / h + 0.45; const l = Math.hypot(ax, ay) || 1, q = (1.4 + z() * 1.9) * (0.7 + R / 110); ax *= q / l; ay *= q / l;
        c.moveTo(px, py); c.quadraticCurveTo(px + ax * 0.5 - ay * 0.12, py + ay * 0.5 + ax * 0.12, px + ax, py + ay);
      }
      c.lineWidth = 0.75 / this.dicht ** 0.5; c.strokeStyle = hl ? `rgba(255,244,214,${0.34 * mal})` : `rgba(48,18,66,${0.2 * mal})`; c.stroke();
    }
  }
  contour(d, w, col) {
    const c = this.c, n = d.length, A = [], B = [];
    let area = 0; for (let i = 0; i < n; i++) { const p = d[i], q = d[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
    const sg = area > 0 ? 1 : -1, ph = this.r() * 6;
    for (let i = 0; i < n; i++) {
      const p = d[(i - 1 + n) % n], q = d[(i + 1) % n]; let nx = (q[1] - p[1]) * sg, ny = -(q[0] - p[0]) * sg; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const sh = nx * 0.42 + ny * 0.9; // unten rechts liegt der Schatten
      const k = w * (0.78 + 0.36 * Math.max(-0.5, sh) + 0.07 * Math.sin(i * 0.21 + ph));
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
  /** farbiger Strich mit Tuschekontur: für Arme, Schwänze, Stiele. Unten liegt Schatten, oben ein Lichtstreif */
  limb(pts, w, fill, o = {}) {
    const k = o.k === undefined ? 1 : o.k, e = o.t1 === undefined ? k : o.t1, c = this.c, mal = o.mal === undefined ? this.mal : o.mal;
    this.stroke(pts, w + this.w * 1.75, this.ink, k, e); const st = this.r; // Licht und Farbe folgen genau derselben Linie
    if (!mal || w < 3 || !rgb(fill)) { this.stroke(pts, w, fill, k, e); return; }
    this.stroke(pts, w, misch(fill, DUNKEL, 0.26), k, e); this.r = st;
    c.save(); c.translate(-w * 0.07, -w * 0.1); this.stroke(pts, w * 0.84, fill, k, e); c.translate(-w * 0.1, -w * 0.13); this.stroke(pts, w * 0.36, misch(fill, LICHT, 0.42, 0.75), k * 0.4, e * 0.4); c.restore();
  }
  dot(x, y, r, col = this.ink) { const c = this.c; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); }
  /** Auge: Augapfel mit Pupille; look = Blickrichtung, lid = Lid von oben (0..1), low = Lid von unten, iris = Farbe */
  eye(x, y, r, o = {}) {
    const bl = this.v('blink'), mo = this.v('mood'); // mood: -1 zusammengekniffen, 1 weit aufgerissen
    if (bl) { this.stroke([[x - r, y - r * 0.1], [x, y + r * 0.55], [x + r, y - r * 0.1]], this.w * 1.05, this.ink, 0.5, 0.5); return; }
    if (mo > 0) { r *= 1 + 0.14 * mo; o = { ...o, lid: o.lid ? o.lid * (1 - mo * 0.7) : 0, p: (o.p || 0.56) * (1 - 0.2 * mo) }; } else if (mo < 0) o = { ...o, lid: Math.min(0.55, (o.lid || 0) + 0.3 * -mo), lidCol: o.lidCol || '#00000055' };
    const c = this.c, ry = r * (o.ry || 1.18), rot = o.rot || 0;
    c.save(); c.beginPath(); c.ellipse(x, y, r, ry, rot, 0, 7); c.fillStyle = o.white || '#fffdf4'; c.fill(); c.clip();
    if (this.mal) { const g = c.createLinearGradient(x, y - ry, x, y + ry * 0.5); g.addColorStop(0, 'rgba(70,40,110,.42)'); g.addColorStop(0.55, 'rgba(70,40,110,.08)'); g.addColorStop(1, 'rgba(70,40,110,0)'); c.fillStyle = g; c.fillRect(x - r, y - ry, r * 2, ry * 2); }
    const lx = (o.look ? o.look[0] : 0.25) * r, ly = (o.look ? o.look[1] : 0.1) * r, p = r * (o.p || 0.56), X = x + lx, Y = y + ly;
    c.beginPath(); c.ellipse(X, Y, p, p * 1.14, 0, 0, 7); c.fillStyle = this.ink; c.fill();
    if (o.iris) { c.beginPath(); c.ellipse(X, Y, p * 0.86, p, 0, 0, 7); c.fillStyle = o.iris; c.fill(); c.beginPath(); c.ellipse(X, Y - p * 0.05, p * 0.55, p * 0.7, 0, 0, 7); c.fillStyle = this.ink; c.fill(); }
    else if (r > 3) { c.beginPath(); c.ellipse(X + p * 0.12, Y + p * 0.62, p * 0.5, p * 0.3, 0, 0, 7); c.fillStyle = 'rgba(150,112,190,.55)'; c.fill(); } // Widerschein unten in der Pupille
    c.fillStyle = '#fff'; c.beginPath(); c.arc(X - p * 0.36, Y - p * 0.46, Math.max(0.55, p * 0.36), 0, 7); c.fill(); if (r > 3) { c.beginPath(); c.arc(X + p * 0.4, Y + p * 0.34, p * 0.15, 0, 7); c.fill(); }
    if (o.lid) { c.fillStyle = o.lidCol || '#c98b4e'; c.beginPath(); c.moveTo(x - r * 1.3, y - ry * 1.3); c.lineTo(x + r * 1.3, y - ry * 1.3); c.lineTo(x + r * 1.3, y - ry + 2 * ry * o.lid + (o.tilt || 0) * r); c.lineTo(x - r * 1.3, y - ry + 2 * ry * o.lid - (o.tilt || 0) * r); c.fill(); this.stroke([[x - r * 1.2, y - ry + 2 * ry * o.lid - (o.tilt || 0) * r], [x + r * 1.2, y - ry + 2 * ry * o.lid + (o.tilt || 0) * r]], this.w * 0.75, this.ink, 1, 1); }
    c.restore();
    c.beginPath(); c.ellipse(x, y, r, ry, rot, 0, 7); c.lineWidth = this.w * (o.lw || 0.55); c.strokeStyle = this.ink; c.stroke();
    if (r > 3 && !o.lid) { c.beginPath(); c.ellipse(x, y, r, ry, rot, 3.5, 5.93); c.lineWidth = this.w * (o.lw || 0.55) * 1.75; c.lineCap = 'round'; c.stroke(); } // Oberlid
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
export function addGrain(ctx, w, h, a = 1, x = 0, y = 0) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = a; ctx.fillStyle = ctx.createPattern(grain(), 'repeat'); ctx.fillRect(x, y, w, h); ctx.restore();
}
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
