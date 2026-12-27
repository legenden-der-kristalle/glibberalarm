// 3D-Modelle der Bilderbuchwelt. Alles wird zu einem einzigen Netz zusammengefasst (wenige Zeichenaufrufe = akkuschonend).
import * as T from '../../vendor/three.js';
import { rand } from '../art/ink.js';

const M = new T.Matrix4(), Q = new T.Quaternion(), E3 = new T.Euler(), V = new T.Vector3(), S3 = new T.Vector3(), C1 = new T.Color(), C2 = new T.Color();
export const mat = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E3.set(rx, ry, rz)), S3.set(sx, sy, sz));

export class Build {
  constructor(seed = 1) { this.p = []; this.nm = []; this.hn = []; this.c = []; this.sw = []; this.ix = []; this.ih = []; this.r = rand(seed); }
  /** o.top: Farbe oben (Verlauf in y), o.sway: Windstärke, o.hull: Konturbreite (0 = keine) */
  add(geo, m, col, o = {}) {
    const g = geo, pa = g.attributes.position, na = g.attributes.normal, n = pa.count, base = this.p.length / 3;
    const nmx = M.copy(m).invert().transpose(), acc = new Map(), P = [], N = [];
    let y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) {
      V.fromBufferAttribute(pa, i).applyMatrix4(m); P.push([V.x, V.y, V.z]); if (V.y < y0) y0 = V.y; if (V.y > y1) y1 = V.y;
      V.fromBufferAttribute(na, i).transformDirection(nmx); N.push([V.x, V.y, V.z]);
      const k = P[i].map(v => Math.round(v * 8)).join(), a = acc.get(k) || [0, 0, 0]; a[0] += V.x; a[1] += V.y; a[2] += V.z; acc.set(k, a);
    }
    C1.set(col); C2.set(o.top || col); const hull = o.hull === undefined ? 1 : o.hull;
    for (let i = 0; i < n; i++) {
      const a = acc.get(P[i].map(v => Math.round(v * 8)).join()), l = Math.hypot(...a) || 1, t = y1 > y0 ? (P[i][1] - y0) / (y1 - y0) : 0;
      this.p.push(...P[i]); this.nm.push(...N[i]); this.hn.push(a[0] / l * hull, a[1] / l * hull, a[2] / l * hull);
      this.c.push(C1.r + (C2.r - C1.r) * t, C1.g + (C2.g - C1.g) * t, C1.b + (C2.b - C1.b) * t); this.sw.push((o.sway || 0) * (o.swayTop ? t : 1));
    }
    const from = this.ix.length; if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(base + g.index.getX(i)); else for (let i = 0; i < n; i++) this.ix.push(base + i);
    if (hull) for (let i = from; i < this.ix.length; i++) this.ih.push(this.ix[i]);
  }
  /** wie add, aber für viele Wiederholungen derselben Form: Die gemittelten Normalen der Kontur merkt sich die Form. o.y: Verlauf von y[0] bis y[1] statt über das Teil */
  rasch(g, m, col, o = {}) {
    const pa = g.attributes.position.array, na = g.attributes.normal.array, ha = kante(g), n = pa.length / 3, base = this.p.length / 3, e = m.elements, q = M.copy(m).invert().transpose().elements, { p, nm, hn, c, sw } = this, von = p.length;
    let y0 = 1e9, y1 = -1e9; for (let i = 0; i < pa.length; i += 3) { const x = pa[i], y = pa[i + 1], z = pa[i + 2], Y = e[1] * x + e[5] * y + e[9] * z + e[13]; p.push(e[0] * x + e[4] * y + e[8] * z + e[12], Y, e[2] * x + e[6] * y + e[10] * z + e[14]); if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
    if (o.y) [y0, y1] = o.y; const hull = o.hull === undefined ? 1 : o.hull, dreh = (a, ziel, f) => { for (let i = 0; i < a.length; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2], X = q[0] * x + q[4] * y + q[8] * z, Y = q[1] * x + q[5] * y + q[9] * z, Z = q[2] * x + q[6] * y + q[10] * z, l = f / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); ziel.push(X * l, Y * l, Z * l); } }; dreh(na, nm, 1); dreh(ha, hn, hull);
    C1.set(col); C2.set(o.top || col); const d = y1 - y0; for (let i = 0; i < n; i++) { const t = d > 0 ? (p[von + i * 3 + 1] - y0) / d : 0; c.push(C1.r + (C2.r - C1.r) * t, C1.g + (C2.g - C1.g) * t, C1.b + (C2.b - C1.b) * t); sw.push(0); }
    const I = g.index ? g.index.array : null, k = I ? I.length : n; for (let i = 0; i < k; i++) { const v = base + (I ? I[i] : i); this.ix.push(v); if (hull) this.ih.push(v); }
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.nm), 3));
    g.setAttribute('hn', new T.BufferAttribute(new Float32Array(this.hn), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('sw', new T.BufferAttribute(new Float32Array(this.sw), 1));
    const ix = l => new T.BufferAttribute(this.p.length / 3 > 65000 ? new Uint32Array(l) : new Uint16Array(l), 1); g.setIndex(ix(this.ix)); this.hullIndex = ix(this.ih);
    return g;
  }
  /** nur die Teile mit Tuschekontur, teilt sich die Punkte mit dem Hauptnetz */
  outline(g) { const h = new T.BufferGeometry(); for (const k of ['position', 'normal', 'hn', 'sw']) h.setAttribute(k, g.attributes[k]); h.setIndex(this.hullIndex); return h; }
  /** nur die Dreiecke, die stillstehen (wind = 0) oder sich im Wind wiegen (1), wahlweise von der Kontur; null = keine da. Teilt sich die Punkte mit g */
  teil(g, wind, kontur) {
    const l = kontur ? this.ih : this.ix, s = this.sw, x = []; for (let i = 0; i < l.length; i += 3) if ((s[l[i]] || s[l[i + 1]] || s[l[i + 2]] ? 1 : 0) === wind) x.push(l[i], l[i + 1], l[i + 2]);
    if (!x.length) return null; const h = new T.BufferGeometry(); for (const k in g.attributes) if (!kontur || k !== 'color') h.setAttribute(k, g.attributes[k]); h.setIndex(new T.BufferAttribute(this.p.length / 3 > 65000 ? new Uint32Array(x) : new Uint16Array(x), 1)); return h;
  }
}

const kanten = new WeakMap();
/** Normalen, über alle Punkte an derselben Stelle gemittelt: damit die Kontur an harten Kanten nicht aufreißt */
function kante(g) {
  let r = kanten.get(g); if (r) return r; const p = g.attributes.position.array, n = g.attributes.normal.array, m = new Map(); r = new Float32Array(n.length); let w = 0; for (let i = 0; i < p.length; i++) w = Math.max(w, Math.abs(p[i])); const f = 400 / (w || 1), I = new Array(p.length / 3);
  for (let i = 0; i < p.length; i += 3) { const k = (Math.round(p[i] * f) + 512) * 1048576 + (Math.round(p[i + 1] * f) + 512) * 1024 + Math.round(p[i + 2] * f) + 512; let a = m.get(k); if (!a) m.set(k, a = [0, 0, 0]); a[0] += n[i]; a[1] += n[i + 1]; a[2] += n[i + 2]; I[i / 3] = a; }
  for (let i = 0; i < I.length; i++) { const a = I[i], l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; r[i * 3] = a[0] / l; r[i * 3 + 1] = a[1] / l; r[i * 3 + 2] = a[2] / l; } kanten.set(g, r); return r;
}

// ---------- Materialien ----------
let grad = null;
function gradient() { if (grad) return grad; grad = new T.DataTexture(new Uint8Array([70, 150, 255, 255]), 4, 1, T.RedFormat); grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true; return grad; }
export const TIME = { value: 0 };
const SWAY = `#include <begin_vertex>
  transformed.x += sw * sin(uT * 1.3 + position.x * .02 + position.z * .03) * position.y * .035; transformed.z += sw * cos(uT * 1.1 + position.x * .03) * position.y * .014;`;
export function toonMaterial() {
  const m = new T.MeshToonMaterial({ vertexColors: true, gradientMap: gradient() });
  m.onBeforeCompile = s => { s.uniforms.uT = TIME; s.vertexShader = 'attribute float sw; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', SWAY); };
  return m;
}
export function hullMaterial(w = 1.5) {
  return new T.ShaderMaterial({ side: T.BackSide, uniforms: { uT: TIME, w: { value: w } }, vertexShader: 'attribute vec3 hn; attribute float sw; uniform float uT; uniform float w; void main(){ vec3 transformed = position + hn * w; transformed.x += sw * sin(uT * 1.3 + position.x * .02 + position.z * .03) * position.y * .035; transformed.z += sw * cos(uT * 1.1 + position.x * .03) * position.y * .014; vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n gl_Position = projectionMatrix * modelViewMatrix * q; }', fragmentShader: 'void main(){ gl_FragColor = vec4(.169,.114,.227,1.); }' });
}

// ---------- Grundformen ----------
const cache = {};
const cyl = (rt, rb, h, n = 10, open = false) => cache['c' + [rt, rb, h, n, open]] ||= new T.CylinderGeometry(rt, rb, h, n, 1, open);
const cone = (r, h, n = 10) => cache['k' + [r, h, n]] ||= new T.ConeGeometry(r, h, n);
const ball = (d = 1) => cache['b' + d] ||= new T.IcosahedronGeometry(1, d);
/** verbeulte Kugel */
function blob(seed, amp, detail = 2) {
  const k = 'bl' + seed + amp + detail; if (cache[k]) return cache[k];
  const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, r = rand(seed), f = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = 1 + amp * (Math.sin(x * 4 + f[0]) * Math.cos(y * 4.4 + f[1]) + 0.6 * Math.sin(z * 5 + f[2])); p.setXYZ(i, x * s, y * s, z * s); }
  smooth(g); return cache[k] = g;
}
function smooth(g) { // Normalen über gleiche Positionen mitteln
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map();
  const key = i => Math.round(p.getX(i) * 200) + ',' + Math.round(p.getY(i) * 200) + ',' + Math.round(p.getZ(i) * 200);
  for (let i = 0; i < p.count; i++) { const k = key(i), a = m.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); m.set(k, a); }
  for (let i = 0; i < p.count; i++) { const a = m.get(key(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
}
const pick = (b, l) => l[Math.floor(b.r() * l.length)];

export const PROPS = {
  tree(b, x, y, z, s, pal) {
    const r = b.r, h = s * (0.75 + r() * 0.25), k = Math.floor(r() * 1e4), c = pick(b, pal.leaf);
    b.add(cyl(0.13, 0.2, 1, 8), mat(x, y + h * 0.42, z, 0, 0, (r() - 0.5) * 0.12, s, h * 0.9, s), pal.trunk);
    const L = [[0, h * 1.18, 0, 0.62], [-0.42, h * 0.9, 0.12, 0.44], [0.42, h * 0.86, 0.18, 0.46], [0.05, h * 1.55, -0.06, 0.4]];
    L.forEach(([dx, dy, dz, q], i) => b.add(blob(k % 5 + i, 0.09), mat(x + dx * s, y + dy, z + dz * s, 0, r() * 6, 0, q * s, q * s * 0.88, q * s), c[0], { top: c[1], sway: 0.6 }));
    if (pal.fruit) for (let i = 0; i < 5; i++) { const a = r() * 6.28, q = L[i % 3]; b.add(ball(), mat(x + q[0] * s + Math.cos(a) * q[3] * s * 0.8, y + q[1] + (r() - 0.4) * q[3] * s * 0.8, z + q[2] * s + q[3] * s * 0.72, 0, 0, 0, s * 0.075), pal.fruit, { sway: 0.6 }); }
  },
  fir(b, x, y, z, s, pal) {
    const r = b.r, c = pick(b, pal.leaf); b.add(cyl(0.12, 0.16, 0.5, 7), mat(x, y + s * 0.2, z, 0, 0, 0, s), pal.trunk);
    for (let i = 0; i < 4; i++) { const q = 0.62 - i * 0.13, yy = y + s * (0.42 + i * 0.4); b.add(cone(1, 1, 11), mat(x, yy + s * 0.16, z, 0, r() * 3, 0, s * q, s * 0.66, s * q), c[0], { top: c[1], sway: 0.35 }); if (pal.snow) b.add(cone(1, 1, 11), mat(x, yy + s * 0.3, z, 0, r() * 3, 0, s * q * 0.66, s * 0.42, s * q * 0.66), '#dfeaf8', { top: '#ffffff', sway: 0.35 }); }
  },
  palm(b, x, y, z, s, pal) {
    const r = b.r, lean = (r() - 0.5) * 0.9; let px = x, py = y, a = 0;
    for (let i = 0; i < 6; i++) { a += lean * 0.12; const h = s * 0.34; b.add(cyl(0.085, 0.12, 1, 7), mat(px + Math.sin(a) * h / 2, py + h / 2, z, 0, 0, -a, s, h * 1.12, s), i % 2 ? '#b98350' : '#a06c40'); px += Math.sin(a) * h; py += Math.cos(a) * h; }
    const c = pick(b, pal.leaf);
    for (let i = 0; i < 8; i++) { const t = i / 8 * 6.28 + r() * 0.3; for (let k = 0; k < 3; k++) { const d = s * (0.18 + k * 0.27); b.add(cone(1, 1, 5), mat(px + Math.cos(t) * d, py + s * (0.1 - k * k * 0.075), z + Math.sin(t) * d, 0, -t, -1.35 - k * 0.42, s * 0.05, s * 0.42, s * (0.16 - k * 0.035)), c[0], { top: c[1], sway: 0.5 }); } }
    for (let i = 0; i < 3; i++) b.add(ball(), mat(px + (i - 1) * s * 0.1, py - s * 0.04, z + s * 0.1, 0, 0, 0, s * 0.085), '#7c4a2a');
  },
  shroom(b, x, y, z, s, pal) {
    const r = b.r, c = pick(b, pal.leaf), t = (r() - 0.5) * 0.25;
    b.add(cyl(0.13, 0.2, 1, 9), mat(x, y + s * 0.5, z, 0, 0, t, s, s, s), '#efe0c6', { top: '#fff6e0' });
    const g = cache.cap ||= (() => { const p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 1.57; p.push(new T.Vector2(Math.cos(a) * 1, Math.sin(a) * 0.72)); } p.unshift(new T.Vector2(0.72, -0.12), new T.Vector2(0.96, -0.1)); return new T.LatheGeometry(p, 16); })();
    b.add(g, mat(x - t * s, y + s * 0.95, z, 0, 0, t, s * 0.62), c[0], { top: c[1] });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + r(), q = 0.3 + (i % 2) * 0.35, h = Math.sqrt(1 - q * q) * 0.72; b.add(ball(), mat(x - t * s + Math.cos(a) * q * s * 0.62, y + s * (0.95 + h * 0.62), z + Math.sin(a) * q * s * 0.62, 0, 0, 0, s * 0.075, s * 0.035, s * 0.075), pal.dot || '#fff6e0', { hull: 0 }); }
  },
  pumpkin(b, x, y, z, s) {
    const g = cache.pk ||= (() => { const q = new T.SphereGeometry(1, 28, 12), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), a = Math.atan2(Z, X), k = 0.88 + 0.13 * Math.abs(Math.cos(a * 4)); p.setXYZ(i, X * k, p.getY(i) * 0.76, Z * k); } smooth(q); return q; })();
    const c = pick(b, [['#c9541c', '#f58a2e'], ['#d06a1e', '#f7a13c'], ['#b8451c', '#ef7430']]);
    b.add(g, mat(x, y + s * 0.7, z, 0, b.r() * 6, (b.r() - 0.5) * 0.2, s), c[0], { top: c[1] }); b.add(cyl(0.1, 0.17, 0.5, 6), mat(x, y + s * 1.52, z, 0.2, 0, 0.3, s), '#5c7a34');
  },
  cane(b, x, y, z, s) {
    const n = 9, a = b.r() * 6; for (let i = 0; i < n; i++) b.add(cyl(0.13, 0.13, 1, 9), mat(x, y + s * (0.08 + i * 0.16), z, 0, 0, 0, s, s * 0.165, s), i % 2 ? '#e0445a' : '#fff6ec');
    for (let i = 0; i < 7; i++) { const t = i / 6 * 3.3, r = s * 0.3, cx = r - Math.cos(t) * r, cy = Math.sin(t) * r; b.add(cyl(0.13, 0.13, 1, 9), mat(x + Math.cos(a) * cx, y + s * 1.46 + cy, z + Math.sin(a) * cx, 0, -a, -t, s, s * 0.19, s), i % 2 ? '#fff6ec' : '#e0445a'); }
  },
  rock(b, x, y, z, s, pal) {
    const c = pal.rock || ['#a2a6bc', '#e0e4ee'], n = 1 + Math.floor(b.r() * 2);
    for (let i = 0; i <= n; i++) { const q = i ? 0.45 : 1, a = b.r() * 6.28; b.add(blob(40 + Math.floor(b.r() * 6), 0.13, 1), mat(x + (i ? Math.cos(a) * s * 0.9 : 0), y + s * q * 0.42, z + (i ? Math.sin(a) * s * 0.6 : 0), b.r(), a, 0, s * q, s * q * 0.78, s * q * 0.86), c[0], { top: c[1] }); }
  },
  crystal(b, x, y, z, s, pal) {
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + b.r(), t = i ? 0.4 : 0, h = s * (i ? 0.7 + b.r() * 0.4 : 1.5); b.add(cone(0.24, 1, 5), mat(x + Math.cos(a) * s * t, y + h * 0.42, z + Math.sin(a) * s * t, Math.sin(a) * t * 0.8, 0, -Math.cos(a) * t * 0.8, s, h, s), pal.crystal[0], { top: pal.crystal[1] }); }
  },
  log(b, x, y, z, s) {
    const a = b.r() * 1.2 - 0.6, m = mat(x, y + s * 0.42, z, 0, a, 1.5708, s * 0.9, s * 2.3, s * 0.9); b.add(cyl(0.42, 0.42, 1, 12), m, '#8d5a34');
    for (const k of [-1, 1]) b.add(cyl(0.36, 0.36, 0.02, 12), mat(x + k * Math.cos(a) * s * 1.16, y + s * 0.42, z - k * Math.sin(a) * s * 1.16, 0, a, 1.5708, s * 0.9), '#e6c08e', { hull: 0 });
    b.add(blob(7, 0.1), mat(x + s * 0.3, y + s * 0.8, z, 0, 0, 0, s * 0.42, s * 0.16, s * 0.3), '#6da544');
  },
  tuft(b, x, y, z, s, pal) { const n = 3 + Math.floor(b.r() * 2); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.35; b.add(cone(0.12, 1, 4), mat(x + Math.sin(a) * s * 0.35, y + s * 0.42, z, 0, 0, -a, s, s, s), pal.tuft[0], { top: pal.tuft[1], sway: 3, swayTop: 1, hull: 0.6 }); } },
  flower(b, x, y, z, s, pal) {
    const c = pick(b, pal.flower); b.add(cyl(0.05, 0.05, 1, 5), mat(x, y + s * 0.45, z, 0, 0, 0, s, s * 0.9, s), '#4f8a3a', { hull: 0.5 });
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.add(ball(), mat(x + Math.cos(a) * s * 0.2, y + s * 0.92 + Math.sin(a) * s * 0.2, z + s * 0.03, 0, 0, 0, s * 0.15, s * 0.15, s * 0.07), c, { hull: 0.6 }); } b.add(ball(), mat(x, y + s * 0.92, z + s * 0.1, 0, 0, 0, s * 0.11), '#ffd34d', { hull: 0 });
  },
  lily(b, x, y, z, s) {
    const g = cache.lp ||= new T.CylinderGeometry(1, 1, 0.12, 18, 1, false, 0.3, 5.7); b.add(g, mat(x, y, z, 0, b.r() * 6, 0, s, s, s * 0.9), '#3f8f4a', { top: '#6cc05a' });
    if (b.r() < 0.45) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; b.add(cone(0.16, 0.6, 5), mat(x + Math.cos(a) * s * 0.22, y + s * 0.3, z + Math.sin(a) * s * 0.22, Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6, s), '#f58ab4', { top: '#ffe0ee', hull: 0.7 }); }
  },
  reed(b, x, y, z, s) { for (let i = 0; i < 4; i++) { const a = b.r() * 0.3 - 0.15, dx = (i - 1.5) * s * 0.18; b.add(cyl(0.03, 0.04, 1, 5), mat(x + dx, y + s * 0.6, z + b.r() * 4, 0, 0, a, s, s * 1.2, s), '#5fb04a', { top: '#a8dc6a', sway: 1, hull: 0.4 }); if (i % 2) b.add(cyl(0.08, 0.08, 0.34, 7), mat(x + dx - a * s, y + s * 1.2, z + 2, 0, 0, a, s), '#b0683a', { top: '#dc9660', sway: 1, hull: 0.7 }); } },
  shell(b, x, y, z, s) { b.add(blob(3, 0.05, 1), mat(x, y + s * 0.2, z, 0.5, b.r() * 6, 0, s, s * 0.35, s * 0.8), pick(b, ['#f7a48f', '#ffd9a8', '#f2b8d2']), { hull: 0.8 }); },
  parasol(b, x, y, z, s) { b.add(cyl(0.04, 0.04, 2, 6), mat(x, y + s, z, 0, 0, 0.12, s), '#f3e2c0'); const g = k => cache['ps' + k] ||= new T.ConeGeometry(1, 0.5, 4, 1, false, k * 0.785, 0.785); for (let k = 0; k < 8; k++) b.add(g(k), mat(x - s * 0.24, y + s * 2.1, z, 0, 0, 0.12, s), k % 2 ? '#fff6e4' : '#e0525a', { hull: k ? 1 : 1 }); },
  fence(b, x, y, z, s) { for (let i = -1; i < 2; i++) { b.add(cyl(0.09, 0.09, 1, 5), mat(x + i * s * 0.7, y + s * 0.42, z, 0, 0, (b.r() - 0.5) * 0.12, s), '#b98350'); } for (const h of [0.35, 0.68]) b.add(new T.BoxGeometry(1, 1, 1), mat(x, y + s * h, z, 0, 0, (b.r() - 0.5) * 0.06, s * 1.9, s * 0.13, s * 0.08), '#cf9a62'); },
  /** Höhlentor, aus dem die Glibber kommen. dx,dz = Laufrichtung */
  gate(b, x, y, z, dx, dz, pal) {
    { const k = Math.max(0, 0.62 - dz), l = Math.hypot(dx, dz + k) || 1; dx /= l; dz = (dz + k) / l; }
    const ry = Math.atan2(dx, dz), R = 38, col = pal.rock || ['#7a7f95', '#b9bfd0'];
    for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI, X = Math.cos(t) * R, Y = Math.sin(t) * R * 1.12, s = 13.5 + (i % 3) * 2.2; b.add(blob(50 + i % 5, 0.12, 1), mat(x + Math.cos(ry) * X, y + Y + 4, z - Math.sin(ry) * X, 0.3 * i, i, 0, s, s, s * 1.15), col[0], { top: col[1] }); }
    const g = cache.gd ||= new T.CircleGeometry(1, 20, 0, Math.PI); for (const e of [0, Math.PI]) b.add(g, mat(x - dx * 6, y, z - dz * 6, 0, ry + e, 0, R - 3, R * 1.1, 1), '#1d1430', { hull: 0 });
    for (const [q, l, w] of [[-0.62, 17, 5], [-0.2, 27, 6.5], [0.24, 14, 5], [0.6, 22, 5.6]]) { const X = q * R, Y = Math.sqrt(1 - q * q) * R * 1.12 - 5; for (const f of [1]) { b.add(ball(), mat(x + Math.cos(ry) * X + dx * 9 * f, y + Y - l * 0.25, z - Math.sin(ry) * X + dz * 9 * f, 0, ry, 0, w, l * 0.62, w * 0.8), pal.moos[0], { top: pal.moos[1] }); } }
    b.add(blob(9, 0.08), mat(x, y + R * 1.22 + 9, z, 0, 0, 0, 25, 8, 17), pal.moos[0], { top: pal.moos[1] });
  },
};

/** Kuchen auf der Picknickdecke: n von 8 Stücken sind noch da */
export function cake(b, x, y, z, n) {
  const tiers = [[31, 15, 0, '#e9b872', '#fff3e0'], [22, 13, 15, '#e9b872', '#f79ab8'], [13, 11, 28, '#e9b872', '#fff3e0']];
  b.add(cyl(37, 35, 3, 28), mat(x, y + 1.5, z), '#dfe6f0', { top: '#ffffff' });
  const w = Math.PI / 4;
  for (let i = 0; i < n; i++) for (const [r, h, y0, sp, ic] of tiers) {
    const t0 = i * w + 0.6; // CylinderGeometry: Winkel ab +z
    const g = cache['ck' + r + i] ||= new T.CylinderGeometry(r, r, 1, 5, 1, false, t0, w), y1 = y + 3 + y0;
    b.add(g, mat(x, y1 + h * 0.34, z, 0, 0, 0, 1, h * 0.68, 1), '#c98a4c', { top: sp, hull: 0.9 });
    const g2 = cache['cj' + r + i] ||= new T.CylinderGeometry(r + 1.2, r + 1.2, 1, 5, 1, false, t0, w); b.add(g2, mat(x, y1 + h * 0.84, z, 0, 0, 0, 1, h * 0.34, 1), ic, { hull: 0.9 });
    for (const e of [0, 1]) if ((i === 0 && !e) || (i === n - 1 && e)) if (n < 8) { // Schnittflächen
      const a = t0 + e * w, p = new T.BufferGeometry(), X = Math.sin(a) * r, Z = Math.cos(a) * r, H = h * 0.68, nx = e ? Math.cos(a) : -Math.cos(a), nz = e ? -Math.sin(a) : Math.sin(a);
      for (const [q0, q1, c] of [[0, H * 0.42, '#f3cf94'], [H * 0.42, H * 0.58, '#e0445a'], [H * 0.58, H, '#f3cf94'], [H, h, ic]]) {
        const v = e ? [0, q0, 0, X, q0, Z, X, q1, Z, 0, q1, 0] : [X, q0, Z, 0, q0, 0, 0, q1, 0, X, q1, Z];
        const k = p.clone(); k.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); k.setAttribute('normal', new T.BufferAttribute(new Float32Array([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz]), 3)); k.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]); b.add(k, mat(x, y1, z), c, { hull: 0 });
      }
    }
    const a = t0 + w / 2; if (r !== 13) b.add(ball(), mat(x + Math.sin(a) * (r - 4), y1 + h + 2.4, z + Math.cos(a) * (r - 4), 0, 0, 0, r > 25 ? 3.4 : 2.6), r > 25 ? '#d42f45' : '#fff3e0', { top: r > 25 ? '#ff7d84' : '#ffffff', hull: 0.8 });
  }
  if (n > 0) { b.add(ball(2), mat(x, y + 47, z, 0, 0, 0, 5.6), '#d42f45', { top: '#ff7d84' }); b.add(cyl(0.5, 0.5, 9, 5), mat(x + 1.6, y + 54, z, 0, 0, -0.35), '#4f7a34', { hull: 0.6 }); }
  else for (let i = 0; i < 9; i++) b.add(ball(), mat(x + Math.cos(i * 2.4) * (6 + i * 2.4), y + 4, z + Math.sin(i * 2.4) * (6 + i * 2.2), 0, 0, 0, 1.6 + i % 3), '#d9a35f', { hull: 0.7 });
}
export { cyl, cone, ball, blob };
