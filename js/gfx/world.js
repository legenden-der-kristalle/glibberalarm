// Baut eine Karte als aufgeklapptes Bilderbuch: Buch auf dem Tisch, ausgeschnittener Weg, Pappschichten, Kulissen.
import * as T from '../../vendor/three.js';
import { Pen, canvas, addGrain, rand, ell, INK, PAPER } from '../art/ink.js';
import { MAPS, W, H, PATH_R } from '../data/maps.js';
import { mapPaths } from '../sim/sim.js';
import { hashStr } from '../sim/math.js';
import { Build, PROPS, toonMaterial, hullMaterial, mat, cake, TIME } from './props.js';

export const MARGIN = 40, BW = W + 2 * MARGIN, BH = H + 2 * MARGIN, DEEP = 11, CLEAR = 54;
const LAMP = ['#fff6ec'];

export const THEMES = {
  wiese: { g: ['#94c95a', '#83bb4e', '#a9d86a'], path: ['#eccf96', '#d6b174', '#f7e2b4'], tree: 'tree', trunk: '#7c4a2c', leaf: [['#3c8a3c', '#79c454'], ['#4a9440', '#94d05c'], ['#357f45', '#62b85a']], fruit: '#e0445a', tuft: ['#4c9238', '#b5e07a'], flower: ['#ff7f9c', '#fff6e4', '#8e7cf0', '#ffb03a'], deco: ['tuft', 'tuft', 'flower', 'flower', 'fence'], back: ['#7fb7a0', '#5a9a72', '#3f7d56'], sky: '#cfe9dc', water: ['#3f9fc4', '#8fdbe4'] },
  teich: { g: ['#7fc48a', '#6cb47b', '#98d69b'], path: ['#e6d3a4', '#cdb47f', '#f6e8c2'], tree: 'tree', trunk: '#6e4a34', leaf: [['#2f8262', '#68c08c'], ['#3b8f5a', '#8bd083']], tuft: ['#3c8a5a', '#a5e0a0'], flower: ['#ffb3d0', '#fff6e4', '#ffd34d'], deco: ['tuft', 'reed', 'flower', 'tuft', 'rock'], back: ['#8cc4c9', '#5d9fa8', '#3e7f86'], sky: '#cfeaf0', water: ['#2e8fb5', '#7fd6df'], lily: 1 },
  herbst: { g: ['#e0b45a', '#d3a148', '#ecc673'], path: ['#c08a5c', '#a87048', '#d9a878'], tree: 'tree', trunk: '#5e3a2c', leaf: [['#c2452a', '#f08040'], ['#d3782a', '#f9b648'], ['#a83232', '#e8624a']], tuft: ['#b07a2c', '#f0cc70'], flower: ['#e0525a', '#f7a13c', '#fff0c4'], deco: ['tuft', 'shroomS', 'flower', 'tuft', 'rock', 'fence'], back: ['#e0a070', '#c4694a', '#8f4038'], sky: '#f7e0b8', water: ['#4a8fa8', '#a3d3d2'] },
  kuerbis: { g: ['#a9b85a', '#97a84c', '#bcc870'], path: ['#9c6f4c', '#84593b', '#b98a63'], tree: 'pumpkin', trunk: '#5e3a2c', leaf: [['#6e8a34', '#a8bf52']], tuft: ['#7a8f34', '#cfd87a'], flower: ['#ffd34d', '#fff0c4'], deco: ['pumpkinS', 'tuft', 'pumpkinS', 'fence', 'tuft', 'pumpkinS'], back: ['#b58ab0', '#7f5c94', '#54407a'], sky: '#f2cfc0', water: ['#4f7fa0', '#9cc7d0'] },
  strand: { g: ['#f5dc9c', '#e9ca82', '#fdebb8'], path: ['#dcae74', '#c4935a', '#edc994'], tree: 'palm', trunk: '#a06c40', leaf: [['#2f8f5a', '#7dcf6a'], ['#3c9a4c', '#a3d95f']], tuft: ['#8fae4a', '#d6e08a'], flower: ['#ff8a7a', '#fff6e4', '#5cc0d0'], deco: ['shell', 'tuft', 'shell', 'parasol', 'rock', 'tuft'], back: ['#a6dfe6', '#6cc3d4', '#3fa3bf'], sky: '#d8f3f0', water: ['#1fa3bd', '#8fe8df'], sea: 1 },
  schnee: { g: ['#e9f1fa', '#d6e2f2', '#f8fbff'], path: ['#a9c0dc', '#8fa9cb', '#c6d8ec'], tree: 'fir', snow: 1, trunk: '#6e4a3a', leaf: [['#2a6a62', '#4f9a80'], ['#2f7268', '#5fa88a']], rock: ['#8794b0', '#e6eef9'], tuft: ['#9db6d6', '#f4f9ff'], flower: ['#d6455a', '#fff'], deco: ['tuft', 'firS', 'rock', 'firS', 'tuft'], back: ['#b9cbe8', '#8aa3d0', '#6079b3'], sky: '#e2ecfa', water: ['#6fb7dc', '#dff5ff'], ice: 1 },
  grotte: { g: ['#5b5a94', '#4e4c84', '#6c6ba8'], path: ['#9d8fc2', '#8375ac', '#b8acd8'], tree: 'shroom', trunk: '#efe0c6', leaf: [['#c2408a', '#ff86b8'], ['#2f9f98', '#7af0d4'], ['#c4702a', '#ffc65c']], rock: ['#4a4678', '#8f8bc8'], crystal: ['#4a7fd0', '#a8f0ff'], tuft: ['#3f8f98', '#8ff0e0'], flower: ['#7af0d4', '#ff86b8', '#ffe27a'], deco: ['shroomS', 'crystal', 'shroomS', 'tuft', 'flower', 'crystal'], back: ['#5a4f96', '#43397a', '#2f2760'], sky: '#7d74b8', water: ['#2f9fb0', '#8ff5e4'], dark: 1 },
  vulkan: { g: ['#8a4a5c', '#7a3d50', '#9e5c6c'], path: ['#f0b8a0', '#d9957f', '#ffd6c0'], tree: 'cane', trunk: '#fff', leaf: [['#e0445a', '#ff8a8a']], rock: ['#5a3448', '#a8687c'], crystal: ['#f07a2a', '#ffe27a'], tuft: ['#c2506a', '#ff9fae'], flower: ['#ffd34d', '#fff0e4'], deco: ['caneS', 'crystal', 'rock', 'caneS', 'tuft'], back: ['#c46a5a', '#8f3f4a', '#5c2438'], sky: '#f0a080', water: ['#e0501c', '#ffd34d'], lava: 1 },
};

const tex = (c, o = {}) => { const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; if (o.rep) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; };

/** Abstandsfeld: < 0 bedeutet ausgeschnitten (Weg, Lichtung, Wasser) */
class Field {
  constructor(key) {
    const C = this.C = 5; this.w = Math.ceil(BW / C) + 1; this.h = Math.ceil(BH / C) + 1;
    const a = this.path = new Float32Array(this.w * this.h).fill(99), wa = this.water = new Float32Array(this.w * this.h).fill(99);
    const put = (px, py, R) => {
      const q = 60, x0 = Math.max(0, Math.floor((px + MARGIN - R - q) / C)), x1 = Math.min(this.w - 1, Math.ceil((px + MARGIN + R + q) / C)), y0 = Math.max(0, Math.floor((py + MARGIN - R - q) / C)), y1 = Math.min(this.h - 1, Math.ceil((py + MARGIN + R + q) / C));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const dx = i * C - MARGIN - px, dy = j * C - MARGIN - py, d = Math.sqrt(dx * dx + dy * dy) - R, k = j * this.w + i; if (d < a[k]) a[k] = d; }
    };
    for (const p of mapPaths(key)) { for (let i = 0; i < p.xs.length; i += 2) put(p.xs[i], p.ys[i], PATH_R); const l = p.xs.length - 1; put(p.xs[l], p.ys[l], CLEAR); }
    for (const b of MAPS[key].block) if (b[0] === 'water' || b[0] === 'lava') {
      const rx = b[3], ry = b[4] || b[3] * 0.8;
      for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const dx = (i * C - MARGIN - b[1]) / rx, dy = (j * C - MARGIN - b[2]) / ry, an = Math.atan2(dy, dx), d = (Math.sqrt(dx * dx + dy * dy) - 1 - 0.035 * Math.sin(an * 5 + b[1]) - 0.02 * Math.sin(an * 9)) * Math.min(rx, ry), k = j * this.w + i; if (d < wa[k]) wa[k] = d; }
    }
    for (let k = 0; k < a.length; k++) wa[k] = Math.max(wa[k], 13 - a[k]);
  }
  at(a, x, y) {
    const fx = Math.max(0, Math.min(this.w - 1.001, (x + MARGIN) / this.C)), fy = Math.max(0, Math.min(this.h - 1.001, (y + MARGIN) / this.C)), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, k = j * this.w + i;
    return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + this.w] * (1 - u) + a[k + this.w + 1] * u) * v;
  }
  /** Schnittkanten (Marching Squares): ruft seg(x0,y0,x1,y1,nx,ny) */
  contour(a, seg, lv = 0) {
    const C = this.C, w = this.w;
    for (let j = 0; j < this.h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const v = [a[j * w + i] - lv, a[j * w + i + 1] - lv, a[(j + 1) * w + i + 1] - lv, a[(j + 1) * w + i] - lv], P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
      for (let e = 0; e < 4; e++) { const p = v[e], q = v[(e + 1) % 4]; if ((p < 0) !== (q < 0)) { const t = p / (p - q); pts.push([(P[e][0] + (P[(e + 1) % 4][0] - P[e][0]) * t) * C - MARGIN, (P[e][1] + (P[(e + 1) % 4][1] - P[e][1]) * t) * C - MARGIN]); } }
      for (let e = 0; e + 1 < pts.length; e += 2) { let gx = (v[1] + v[2]) - (v[0] + v[3]), gy = (v[3] + v[2]) - (v[0] + v[1]); const l = Math.hypot(gx, gy) || 1; seg(pts[e][0], pts[e][1], pts[e + 1][0], pts[e + 1][1], -gx / l, -gy / l); }
    }
  }
}

// ---------- gemalte Flächen ----------
const TX = 1.5;
function paintGround(key, th, F, r) {
  const c = canvas(BW * TX, BH * TX), x = c.getContext('2d'); x.scale(TX, TX);
  x.fillStyle = th.g[0]; x.fillRect(0, 0, BW, BH);
  const g = new Pen(x, 3, { off: 0, w: 1.6, step: 5 });
  // große unregelmäßige Farbflächen wie mit der Walze aufgetragen
  for (let i = 0; i < 26; i++) { const cx = r() * BW, cy = r() * BH, R = 50 + r() * 130; g.shape(ell(cx, cy, R, R * (0.4 + r() * 0.3), r() * 0.8 - 0.4, 11), { fill: th.g[1 + i % 2], line: 0, wob: R * 0.14 }); }
  // trockene Pinselspuren
  x.globalAlpha = 0.5; for (let i = 0; i < 240; i++) { const a = r() * BW, b = r() * BH, l = 14 + r() * 40; g.stroke([[a, b], [a + l * 0.5, b + r() * 4 - 2], [a + l, b + r() * 6 - 3]], 1 + r() * 2.4, th.g[r() < 0.5 ? 1 : 2], 0.1, 0.1); } x.globalAlpha = 1;
  // gedruckte Grasbüschel
  for (let i = 0; i < 330; i++) { const a = r() * BW, b = r() * BH, s = 3 + r() * 4, col = r() < 0.6 ? th.tuft[0] : th.g[2]; for (const k of [-0.5, 0, 0.5]) g.stroke([[a + k * 3, b], [a + k * s * 1.6, b - s * (1.5 - Math.abs(k))]], 1.5, col, 1, 0.1); }
  if (key !== 'vulkan') for (let i = 0; i < 90; i++) { const a = r() * BW, b = r() * BH, col = th.flower[Math.floor(r() * th.flower.length)]; for (let k = 0; k < 5; k++) g.dot(a + Math.cos(k * 1.257) * 2.3, b + Math.sin(k * 1.257) * 2.3, 1.5, col); g.dot(a, b, 1.1, INK); }
  if (key === 'kuerbis') { x.globalAlpha = 0.35; for (let i = 0; i < 24; i++) { const a = r() * BW, b = r() * BH; for (let k = 0; k < 5; k++) g.stroke([[a, b + k * 9], [a + 60, b + k * 9 - 4], [a + 120, b + k * 9 + 2]], 3, '#7a6a34', 0.2, 0.2); } x.globalAlpha = 1; }
  // Falz in der Buchmitte
  const fold = x.createLinearGradient(BW / 2 - 26, 0, BW / 2 + 26, 0); fold.addColorStop(0, 'rgba(43,29,58,0)'); fold.addColorStop(0.48, 'rgba(43,29,58,.16)'); fold.addColorStop(0.5, 'rgba(43,29,58,.3)'); fold.addColorStop(0.52, 'rgba(255,250,230,.18)'); fold.addColorStop(1, 'rgba(255,250,230,0)'); x.fillStyle = fold; x.fillRect(BW / 2 - 26, 0, 52, BH);
  // Schatten zur Schnittkante, Tuschelinie, heller Pappschnitt, Loch
  x.lineJoin = x.lineCap = 'round';
  const line = (w, col, comp) => { x.globalCompositeOperation = comp || 'source-over'; x.strokeStyle = x.fillStyle = col; x.lineWidth = w; for (const p of mapPaths(key)) { x.beginPath(); for (let i = 0; i < p.xs.length; i += 2) x[i ? 'lineTo' : 'moveTo'](p.xs[i] + MARGIN, p.ys[i] + MARGIN); x.stroke(); const l = p.xs.length - 1; x.beginPath(); x.arc(p.xs[l] + MARGIN, p.ys[l] + MARGIN, CLEAR + (w - PATH_R * 2) / 2, 0, 7); x.fill(); } };
  const wet = MAPS[key].block.filter(b => b[0] === 'water' || b[0] === 'lava');
  const pondPath = grow => { const q = new Path2D(); for (const b of wet) { const rx = b[3], ry = b[4] || b[3] * 0.8, m = Math.min(rx, ry); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.2832, k = 1 + 0.035 * Math.sin(a * 5 + b[1]) + 0.02 * Math.sin(a * 9) + grow / m; q[i ? 'lineTo' : 'moveTo'](b[1] + MARGIN + Math.cos(a) * rx * k, b[2] + MARGIN + Math.sin(a) * ry * k); } q.closePath(); } return q; };
  const pond = (grow, col, comp) => { x.globalCompositeOperation = comp || 'source-over'; x.fillStyle = col; x.fill(pondPath(grow)); };
  pond(14, th.lava ? '#5c2438' : th.g[2]); pond(4.5, PAPER); pond(1.7, INK); pond(0, '#000', 'destination-out');
  if (wet.length) { x.save(); x.clip(pondPath(3)); line(PATH_R * 2 + 35, PAPER); line(PATH_R * 2 + 29.6, INK); x.restore(); } // Ufer, wo der Weg ans Wasser stößt
  line(PATH_R * 2 + 26, th.g[1]); line(PATH_R * 2 + 8, PAPER); line(PATH_R * 2 + 3.4, INK);
  addGrain(x, c.width, c.height, 0.55);
  line(PATH_R * 2, '#000', 'destination-out');
  return c;
}
function paintPath(key, th, r) {
  const c = canvas(BW * TX, BH * TX), x = c.getContext('2d'); x.scale(TX, TX); x.fillStyle = th.path[0]; x.fillRect(0, 0, BW, BH);
  const g = new Pen(x, 9, { off: 0, w: 1.3, step: 5 });
  for (const p of mapPaths(key)) {
    const n = p.xs.length;
    for (let i = 0; i < n * 0.55; i++) { const k = 6 + Math.floor(r() * (n - 20)), o = (r() - 0.5) * 50, dx = p.xs[k + 6] - p.xs[k], dy = p.ys[k + 6] - p.ys[k], l = Math.hypot(dx, dy) || 1, X = p.xs[k] - dy / l * o + MARGIN, Y = p.ys[k] + dx / l * o + MARGIN, L = 10 + r() * 26; g.stroke([[X, Y], [X + dx / l * L * 0.5 + r() * 2, Y + dy / l * L * 0.5], [X + dx / l * L, Y + dy / l * L]], 1 + r() * 3.4, th.path[r() < 0.55 ? 1 : 2], 0.1, 0.1); }
    for (let i = 0; i < n * 0.09; i++) { const k = 6 + Math.floor(r() * (n - 20)), o = (r() < 0.5 ? -1 : 1) * (12 + r() * 14), dx = p.xs[k + 6] - p.xs[k], dy = p.ys[k + 6] - p.ys[k], l = Math.hypot(dx, dy) || 1; g.shape(ell(p.xs[k] - dy / l * o + MARGIN, p.ys[k] + dx / l * o + MARGIN, 2 + r() * 3.4, 1.6 + r() * 2, r() * 3, 7), { fill: th.path[2], shade: th.path[1], s: [-1, -1], w: 1.1 }); }
    // kleine Glibberspuren
    for (let i = 20; i < n - 30; i += 26 + Math.floor(r() * 30)) { const o = (r() - 0.5) * 26; x.globalAlpha = 0.3; g.shape(ell(p.xs[i] + MARGIN + o * 0.4, p.ys[i] + MARGIN + o, 4 + r() * 5, 2.4 + r() * 2.4, 0, 8), { fill: th.path[1], line: 0, wob: 1 }); x.globalAlpha = 1; }
  }
  addGrain(x, c.width, c.height, 0.6);
  return c;
}
function paintBack(th, i, r, key) {
  const w = 1700, h = 210, c = canvas(w, h), x = c.getContext('2d'), g = new Pen(x, 20 + i, { w: 3, off: 1.2, step: 6 }), col = th.back[i], base = h - 10;
  const pts = [[-30, h + 20, 1], [-30, base - 50 + i * 22, 1]];
  if (key === 'schnee' || key === 'vulkan' || (i === 0 && key !== 'strand')) { for (let a = 0; a <= w; a += 70 + r() * 70) pts.push([a, base - (i === 0 ? 60 : 30) - r() * (i === 0 ? 105 : 80), key === 'schnee' || key === 'vulkan' ? 1 : 0]); }
  else for (let a = 0; a <= w; a += 44 + r() * 40) pts.push([a, base - 34 - (2 - i) * 22 - r() * 46]);
  pts.push([w + 30, base - 40, 1], [w + 30, h + 20, 1]);
  g.shape(pts, { fill: col, shade: '#00000020', s: [-14, -10], w: 3.4 });
  if (key === 'schnee') for (const p of pts) if (p[1] < base - 90) g.shape([[p[0], p[1] + 2, 1], [p[0] - 24, p[1] + 34, 1], [p[0] - 8, p[1] + 26, 1], [p[0] + 4, p[1] + 38, 1], [p[0] + 24, p[1] + 32, 1]], { fill: '#fff', line: 0 });
  if (i > 0) for (let a = 20; a < w; a += 34 + r() * 60) { const s = 26 + r() * 34, y = base + 6 - r() * 26; // Bäume als Scherenschnitt
    const cc = i === 1 ? th.back[2] : new T.Color(th.back[2]).multiplyScalar(0.8).getStyle();
    if (key === 'strand') { g.stroke([[a, y + 20], [a + 6, y - s]], 5, cc, 1, 0.6); for (let k = 0; k < 6; k++) { const t = k * 1.05; g.stroke([[a + 6, y - s], [a + 6 + Math.cos(t) * s * 0.4, y - s - 8 + Math.sin(t) * 6], [a + 6 + Math.cos(t) * s * 0.7, y - s + 10]], 6, cc, 0.8, 0.1); } }
    else if (key === 'schnee' || key === 'teich') g.shape([[a, y - s * 1.7, 1], [a + s * 0.45, y + 20, 1], [a - s * 0.45, y + 20, 1]], { fill: cc, w: 2 });
    else if (key === 'grotte') { g.stroke([[a, y + 20], [a, y - s * 0.6]], 7, cc, 1, 1); g.shape([[a - s * 0.6, y - s * 0.5], [a, y - s * 1.2], [a + s * 0.6, y - s * 0.5]], { fill: cc, w: 2 }); }
    else if (key === 'vulkan') g.shape([[a - s * 0.3, y + 20, 1], [a, y - s * 1.5, 1], [a + s * 0.35, y + 20, 1]], { fill: cc, w: 2 });
    else { g.stroke([[a, y + 20], [a, y - s * 0.4]], 6, cc, 1, 1); g.shape(ell(a, y - s * 0.8, s * 0.55, s * 0.68, 0, 9), { fill: cc, w: 2, wob: 3 }); } }
  addGrain(x, w, h, 0.7);
  // Pappschnitt
  const m = canvas(w, h), y = m.getContext('2d'); for (let k = 0; k < 12; k++) y.drawImage(c, Math.cos(k / 12 * 6.283) * 4, Math.sin(k / 12 * 6.283) * 4); y.globalCompositeOperation = 'source-in'; y.fillStyle = PAPER; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'source-over'; y.drawImage(c, 0, 0);
  return m;
}
let woodC = null;
function wood() {
  if (woodC) return woodC; const c = canvas(1024, 1024), x = c.getContext('2d'), g = new Pen(x, 4, { off: 0, step: 8 }), r = rand(5); x.fillStyle = '#6a4a5c'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 6; i++) { const y = i * 171; x.fillStyle = ['#6b4959', '#735062', '#644253', '#6f4c5d', '#674656', '#755266'][i]; x.fillRect(0, y, 1024, 171); for (let k = 0; k < 26; k++) { const a = r() * 1024, b = y + r() * 165, l = 80 + r() * 260; g.stroke([[a, b], [a + l / 2, b + r() * 10 - 5], [a + l, b]], 1 + r() * 2.6, r() < 0.5 ? '#5a3b4c' : '#7d596c', 0.1, 0.1); } g.stroke([[0, y], [500, y + 2], [1024, y]], 5, '#3a2438', 1, 1); }
  addGrain(x, 1024, 1024, 0.5); return woodC = c;
}
function pagesTex() { const c = canvas(512, 32), x = c.getContext('2d'); x.fillStyle = '#f3e6c8'; x.fillRect(0, 0, 512, 32); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#cbb48c' : '#dcc9a2'; x.fillRect(0, 2 + i * 3.4, 512, 1.1); } return c; }
function blanketTex() {
  const c = canvas(256, 256), x = c.getContext('2d'), g = new Pen(x, 2, { off: 0 }); x.fillStyle = '#fff3e0'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i += 2) { x.fillStyle = 'rgba(214,58,74,.62)'; x.fillRect(i * 32, 0, 32, 256); x.fillRect(0, i * 32, 256, 32); }
  x.strokeStyle = INK; x.lineWidth = 7; x.strokeRect(3, 3, 250, 250); addGrain(x, 256, 256, 0.7); return c;
}

const WATER_FS = `uniform vec3 a; uniform vec3 b; uniform float uT; uniform float hot; varying vec2 p; varying float vD;
float n(vec2 q){ return sin(q.x*.045+uT*.7+sin(q.y*.06-uT*.5)*1.4)+sin(q.y*.07-uT*.6+sin(q.x*.05+uT*.3)*1.5); }
void main(){ float v = n(p) + .5*n(p*1.9+40.); vec3 c = a; c = mix(c, mix(a,b,.45), step(.15,v)); c = mix(c, b, step(1.25,v)*(hot>.5?1.:.9)); float r = abs(v-2.05); c = mix(c, vec3(1.,.99,.93), (1.-step(.09,r))*(hot>.5?.2:.85)); gl_FragColor = vec4(c,1.); }`;
const WATER_VS = 'varying vec2 p; varying float vD; void main(){ p = position.xz; vD = 0.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }';

export function buildWorld(key, o = {}) {
  const th = THEMES[MAPS[key].theme], map = MAPS[key], F = new Field(key), r = rand(hashStr(key)), G = new T.Group(), disp = [];
  const own = x => { disp.push(x); return x; };
  const mesh = (g, m, op = {}) => { const q = new T.Mesh(own(g), own(m)); q.castShadow = !!op.cast; q.receiveShadow = op.receive !== false; q.renderOrder = op.order || 0; G.add(q); return q; };
  const flat = (y, w = BW, h = BH) => { const g = new T.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };

  // Tisch, Buchdeckel, Seitenblock
  const wt = tex(wood(), { rep: 1 }); wt.repeat.set(4, 4); own(wt); const tb = mesh(flat(-46, 5200, 5200), new T.MeshLambertMaterial({ map: wt })); tb.position.z = -200;
  const bb = new Build(1);
  bb.add(new T.BoxGeometry(BW + 64, 9, BH + 56), mat(0, -41, 4), th.dark ? '#7a3a5c' : '#b3423f', { hull: 1.4 }); mesh(bb.geometry(), toonMaterial(), { cast: 1 }); mesh(bb.geometry(), hullMaterial(2.2), { receive: false });
  const pt = own(tex(pagesTex(), { rep: 1 })), pm = own(new T.MeshLambertMaterial({ map: pt })); for (const [w, h, d, x, z] of [[BW + 10, 26 - 0, BH + 10, 0, 0]]) { const q = new T.Mesh(own(new T.BoxGeometry(w, h, d)), pm); q.position.set(x, -DEEP - h / 2 - 0.4, z); q.castShadow = q.receiveShadow = true; G.add(q); }

  // Wegebene und Wiese mit Ausschnitt
  mesh(flat(-DEEP), new T.MeshLambertMaterial({ map: own(tex(paintPath(key, th, r))) }));
  const gt = own(tex(paintGround(key, th, F, r))); const gm = new T.MeshLambertMaterial({ map: gt, alphaTest: 0.5 }); gm.alphaToCoverage = true; gm.shadowSide = T.DoubleSide; mesh(flat(0), gm, { cast: 1 });
  // Schnittkanten der Pappe
  const wp = [], wn = [], wc = [], wi = []; const c0 = new T.Color(PAPER), c1 = new T.Color('#cdb48a'), ci = new T.Color(INK);
  const wall = (x0, y0, x1, y1, nx, ny) => { const b = wp.length / 3; for (const [X, Y] of [[x0, y0], [x1, y1]]) for (const [h, c] of [[-0.15, ci], [-1.3, ci], [-1.3, c0], [-DEEP * 0.55, c0], [-DEEP * 0.55, c1], [-DEEP - 0.5, c1]]) { wp.push(X - W / 2, h, Y - H / 2); wn.push(nx, 0, ny); { const L = 0.66 + 0.34 * Math.max(0, nx * -0.6 + ny * 0.7); wc.push(c.r * L, c.g * L, c.b * L * 1.04); } } for (let k = 0; k < 6; k += 2) wi.push(b + k, b + k + 1, b + 6 + k, b + 6 + k, b + k + 1, b + 7 + k); };
  F.contour(F.path, wall, 0.9); F.contour(F.water, wall, 0.9);
  const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(new Float32Array(wp), 3)); wg.setAttribute('normal', new T.BufferAttribute(new Float32Array(wn), 3)); wg.setAttribute('color', new T.BufferAttribute(new Float32Array(wc), 3)); wg.setIndex(wi); mesh(wg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), { receive: false });

  // Wasser / Lava
  const hasW = map.block.some(b => b[0] === 'water' || b[0] === 'lava');
  if (hasW) {
    const p = [], C = F.C, st = 2; for (let j = 0; j < F.h - 1; j += st) for (let i = 0; i < F.w - 1; i += st) { let q = 99, l = -99; for (const [a, c] of [[0, 0], [st, 0], [0, st], [st, st]]) { const k = Math.min(F.h - 1, j + c) * F.w + Math.min(F.w - 1, i + a); q = Math.min(q, F.water[k]); l = Math.max(l, F.path[k]); } if (q > 1 || l < 4) continue;
      const x0 = i * C - BW / 2, z0 = j * C - BH / 2, x1 = Math.min(BW / 2, x0 + C * st), z1 = Math.min(BH / 2, z0 + C * st), y = -DEEP * 0.62; p.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0); }
    const g = own(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3));
    G.add(new T.Mesh(g, own(new T.ShaderMaterial({ uniforms: { a: { value: new T.Color(th.water[0]) }, b: { value: new T.Color(th.water[1]) }, uT: TIME, hot: { value: th.lava ? 1 : 0 } }, vertexShader: WATER_VS, fragmentShader: WATER_FS }))));
  }

  // Modelle
  const B = new Build(hashStr(key)); const PR = PROPS;
  const small = (n, x, y, z, s) => { if (n === 'shroomS') PR.shroom(B, x, y, z, s * 0.75, { ...th, leaf: th.dark ? th.leaf : [['#c23a34', '#f0604a'], ['#b8642a', '#f0a050']] }); else if (n === 'pumpkinS') PR.pumpkin(B, x, y, z, s * 0.62); else if (n === 'firS') PR.fir(B, x, y, z, s * 1.0, th); else if (n === 'caneS') PR.cane(B, x, y, z, s * 0.9); else if (n === 'rock') PR.rock(B, x, y, z, s * 0.42, th); else if (n === 'crystal') PR.crystal(B, x, y, z, s * 0.62, th); else if (n === 'parasol') PR.parasol(B, x, y, z, s * 1.4); else if (n === 'fence') PR.fence(B, x, y, z, s * 0.95); else PR[n](B, x, y, z, s, th); };
  // Pappschichten unter Bäumen und Felsen
  const board = (cx, cy, R, y0, h, col, seed) => { const q = rand(seed), sh = new T.Shape(), n = 26, f = [q() * 6, q() * 6]; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, k = R * (1 + 0.08 * Math.sin(a * 3 + f[0]) + 0.05 * Math.sin(a * 5 + f[1])); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k * 0.82); } const g = new T.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); B.add(g, mat(cx, y0 + h, cy), col, { hull: 0 });
    const p = [], nn = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, k = R * (1 + 0.08 * Math.sin(a * 3 + f[0]) + 0.05 * Math.sin(a * 5 + f[1])), X = Math.cos(a) * k, Z = -Math.sin(a) * k * 0.82; p.push(X, 0, Z, X, h, Z); nn.push(Math.cos(a), 0, -Math.sin(a), Math.cos(a), 0, -Math.sin(a)); if (i < n) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); } const s = new T.BufferGeometry(); s.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); s.setAttribute('normal', new T.BufferAttribute(new Float32Array(nn), 3)); s.setIndex(ix); B.add(s, mat(cx, y0, cy), '#d9c39a', { top: PAPER, hull: 0.8 }); };
  const shade = (c, k) => new T.Color(c).multiplyScalar(k).getStyle();
  map.block.forEach((b, i) => {
    const x = b[1] - W / 2, z = b[2] - H / 2, R = b[3];
    if (b[0] === 'water' || b[0] === 'lava') { if (th.lily) for (let k = 0; k < 9; k++) { const a = r() * 6.28, q = 0.35 + r() * 0.5, X = b[1] + Math.cos(a) * b[3] * q, Y = b[2] + Math.sin(a) * b[4] * q; if (F.at(F.path, X, Y) > 26) PR.lily(B, X - W / 2, -DEEP * 0.62 + 1, Y - H / 2, 9 + r() * 7); } return; }
    if (b[0] === 'log') { PR.log(B, x, 0, z, R * 0.86); return; }
    board(x, z, R * 1.12, 0, 6, shade(th.g[2], 0.9), i + 3); board(x + 2, z - 3, R * 0.72, 6, 6, shade(th.g[0], 0.92), i + 9);
    if (b[0] === 'rock') { PR.rock(B, x, 12, z, R * 0.74, th); if (th.dark || th.lava) PR.crystal(B, x + R * 0.4, 10, z + R * 0.45, R * 0.42, th); }
    else { const s = R * 1.5; if (th.tree === 'pumpkin') { PR.pumpkin(B, x - 4, 12, z, R * 0.74); PR.pumpkin(B, x + R * 0.72, 5, z + R * 0.35, R * 0.38); } else if (th.tree === 'shroom') { PR.shroom(B, x, 12, z, s * 1.05, th); PR.shroom(B, x + R * 0.7, 6, z + R * 0.35, s * 0.42, th); } else PR[th.tree](B, x, 12, z, th.tree === 'palm' ? s * 0.95 : th.tree === 'fir' ? s * 0.92 : th.tree === 'cane' ? s * 0.8 : s * 0.82, th); }
  });
  // lose Dekoration, mit Abstand zum Weg
  let tries = 0, made = 0; const spots = [];
  while (made < 46 && tries++ < 700) { const X = 24 + r() * (W - 48), Y = 30 + r() * (H - 54); if (F.at(F.path, X, Y) < 16 || F.at(F.water, X, Y) < 14) continue; if (map.block.some(b => Math.hypot(X - b[1], Y - b[2]) < b[3] + 16)) continue; if (spots.some(s => Math.hypot(X - s[0], Y - s[1]) < 42)) continue; spots.push([X, Y]); small(th.deco[Math.floor(r() * th.deco.length)], X - W / 2, 0, Y - H / 2, 13 + r() * 7); made++; }
  // Rand: etwas dichteres Gebüsch hinten
  for (let i = 0; i < 16; i++) { const X = -20 + i * 88 + r() * 30, Y = -26 + r() * 10; if (F.at(F.path, X, Y) > 30 && F.at(F.water, X, Y) > 10) small(th.deco[Math.floor(r() * 2)], X - W / 2, 0, Y - H / 2, 20 + r() * 8); }
  // Höhlentore
  for (const p of mapPaths(key)) { let k = 0; while (k < p.xs.length - 8 && (p.xs[k] < -14 || p.xs[k] > W + 14 || p.ys[k] < -14 || p.ys[k] > H + 14)) k++; const dx = p.xs[k + 6] - p.xs[k], dy = p.ys[k + 6] - p.ys[k], l = Math.hypot(dx, dy) || 1; PR.gate(B, p.xs[k] - W / 2, -DEEP, p.ys[k] - H / 2, dx / l, dy / l, th); }
  const tm = own(toonMaterial()), hm = own(hullMaterial(1.35)), geo = own(B.geometry()); const m1 = new T.Mesh(geo, tm); m1.castShadow = m1.receiveShadow = true; G.add(m1); const m2 = new T.Mesh(geo, hm); G.add(m2);

  // Picknickdecke und Kuchen
  const P0 = mapPaths(key)[0], ex = P0.xs[P0.xs.length - 1] - W / 2, ez = P0.ys[P0.ys.length - 1] - H / 2;
  const bg = new T.PlaneGeometry(92, 92, 10, 10); bg.rotateX(-Math.PI / 2); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 1.2 + 1.3 * Math.sin(p.getX(i) * 0.14) * Math.cos(p.getZ(i) * 0.12)); bg.computeVertexNormals(); } const bl = mesh(bg, new T.MeshLambertMaterial({ map: own(tex(blanketTex())) })); bl.position.set(ex, -DEEP + 0.6, ez); bl.rotation.y = 0.5;
  const ck = new T.Group(); G.add(ck); let ckN = -1, ckG = null;
  const setCake = f => { const n = f >= 1 ? 8 : f <= 0 ? 0 : Math.max(1, Math.min(7, Math.ceil(f * 8))); if (n === ckN) return false; ckN = n; while (ck.children.length) ck.remove(ck.children[0]); if (ckG) ckG.dispose(); const b = new Build(2); cake(b, ex, -DEEP + 2, ez, n); ckG = b.geometry(); const a = new T.Mesh(ckG, tm); a.castShadow = true; a.receiveShadow = true; ck.add(a); ck.add(new T.Mesh(ckG, hm)); return true; };
  setCake(1);

  // aufgestellte Kulissen am hinteren Buchrand
  if (!o.noBack) for (let i = 0; i < 3; i++) { const g = new T.PlaneGeometry(1500, 185), m = new T.MeshBasicMaterial({ map: own(tex(paintBack(th, i, r, MAPS[key].theme))), alphaTest: 0.5, side: T.DoubleSide }); m.alphaToCoverage = true; const q = mesh(g, m, { cast: 0 }); q.position.set(0, 185 / 2 - 30 + (2 - i) * 16, -BH / 2 - 8 - (2 - i) * 34); }

  const height = (x, y) => { const d = F.at(F.path, x, y); if (F.at(F.water, x, y) < 0) return -DEEP * 0.5; return d >= 1 ? 0 : d <= -4 ? -DEEP : -DEEP * (1 - (d + 4) / 5); };
  return { group: G, key, th, height, setCake, end: [ex, ez], field: F, dispose() { for (const d of disp) d.dispose(); if (ckG) ckG.dispose(); } };
}
