// Gemalte Flächen einer Karte: Boden mit Wegausschnitt und Wegbelag, je nach Thema.
import { Pen, canvas, addGrain, rand, ell, INK, PAPER } from '../art/ink.js';
import { PATH_R } from '../data/maps.js';
import { TURN, paths, blocks } from './blick.js';

const TX = 1.5, { cos, sin, hypot, floor, PI } = Math, P2 = PI * 2;
const mix = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
/** läuft den Weg in gleichen Schritten ab: fn(x, y, Richtung dx, dy, Nummer) */
function along(p, step, fn, M, from = 4) { let k = 0; for (let i = from; i < p.xs.length - 3; i += step / 4) { const a = floor(i), b = Math.min(p.xs.length - 1, a + 2), dx = p.xs[b] - p.xs[Math.max(0, a - 2)], dy = p.ys[b] - p.ys[Math.max(0, a - 2)], l = hypot(dx, dy) || 1; fn(p.xs[a] + M, p.ys[a] + M, dx / l, dy / l, k++); } }

export function flower(g, x, y, s, col, mid = '#ffd34d') { for (let k = 0; k < 5; k++) g.dot(x + cos(k * 1.257 - 1.57) * s, y + sin(k * 1.257 - 1.57) * s, s * 0.72, col); g.dot(x, y, s * 0.62, mid); }
function leaf(g, x, y, s, a, col, dark) { const c = g.c; c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); g.shape([[-7, 0, 1], [0, -3.6], [7, 0, 1], [0, 3.6]], { fill: col, w: 0.9, ink: dark, wob: 0 }); g.stroke([[-5, 0], [5, 0]], 0.7, dark); c.restore(); }

export function paintGround(key, th, F, BW, BH, M, CLEAR) {
  const c = canvas(BW * TX, BH * TX), x = c.getContext('2d'), r = rand(key.length * 977 + key.charCodeAt(0) * 31 + key.charCodeAt(1)); x.scale(TX, TX);
  const g = new Pen(x, 3, { off: 0, w: 1.6, step: 5 }), free = (X, Y, a = 8, b = 6) => F.at(F.path, X - M, Y - M) > a && F.at(F.water, X - M, Y - M) > b, B0 = blocks(key), bl = B0.filter(b => b[0] !== 'water' && b[0] !== 'lava');
  x.fillStyle = th.g[0]; x.fillRect(0, 0, BW, BH);
  // Lichtinseln: aufeinandergelegte Papierflächen mit weicher Kante
  for (let i = 0; i < 15; i++) { const cx = r() * BW, cy = r() * BH, R = 80 + r() * 130, q = 0.5 + r() * 0.3, a = r() * 0.8 - 0.4, col = i % 3 ? th.g[2] : th.g[1]; x.globalAlpha = 0.5; g.shape(ell(cx, cy, R, R * q, a, 11), { fill: mix(th.g[0], col, 0.5), line: 0, wob: R * 0.12 }); x.globalAlpha = 0.75; g.shape(ell(cx - 6, cy - 5, R * 0.72, R * q * 0.7, a, 10), { fill: col, line: 0, wob: R * 0.09 }); } x.globalAlpha = 1;
  if (th.streifen) { x.save(); x.translate(BW / 2, BH / 2); x.rotate(-0.5); x.globalAlpha = 0.16; x.fillStyle = '#ffffff'; for (let i = -14; i < 14; i++) if (i % 2) x.fillRect(i * 62, -1100, 62, 2200); x.restore(); x.globalAlpha = 1; }
  if (th.felder) for (let i = 0; i < 11; i++) { const X = r() * BW, Y = r() * BH, n = 4 + floor(r() * 3), a = r() < 0.5 ? 0 : 0.5; x.save(); x.translate(X, Y); x.rotate(a); x.globalAlpha = 0.55; for (let k = 0; k < n; k++) { const L = 46 + r() * 16; g.stroke([[-L, k * 13], [0, k * 13 - 3], [L, k * 13]], 7, mix(th.g[1], '#b98a4a', 0.32), 0.6, 0.6); for (let q = -L + 8; q < L - 4; q += 15) { g.stroke([[q, k * 13 - 1], [q - 3, k * 13 - 7]], 2, th.tuft[0], 1, 0.3); g.stroke([[q, k * 13 - 1], [q + 3, k * 13 - 7]], 2, th.tuft[0], 1, 0.3); } } x.restore(); } x.globalAlpha = 1;
  if (th.loecher) for (let i = 0; i < 62; i++) { const X = r() * BW, Y = r() * BH, R = 6 + r() * 20; g.shape(ell(X, Y, R, R * 0.78, 0, 12), { fill: mix(th.g[1], '#d9982e', 0.55), line: 0, wob: 1 }); g.shape(ell(X + R * 0.1, Y + R * 0.16, R * 0.84, R * 0.6, 0, 12), { fill: th.g[1], line: 0, wob: 1 }); }
  if (th.wolkig) for (let i = 0; i < 26; i++) { const X = r() * BW, Y = r() * BH, s = 16 + r() * 26; for (const [u, v, q] of [[-1, 0.1, 0.7], [0, -0.2, 1], [1, 0.12, 0.75], [0.3, 0.2, 0.9]]) g.dot(X + u * s, Y + v * s, q * s * 0.8, '#ffffff'); }
  // trockene Pinselspuren
  x.globalAlpha = 0.45; for (let i = 0; i < 190; i++) { const a = r() * BW, b = r() * BH, l = 14 + r() * 40; g.stroke([[a, b], [a + l * 0.5, b + r() * 4 - 2], [a + l, b + r() * 6 - 3]], 1 + r() * 2.4, th.g[r() < 0.4 ? 1 : 2], 0.1, 0.1); } x.globalAlpha = 1;
  // Büschel in kleinen Gruppen statt gleichmäßig verstreut
  if (!th.wolkig && !th.loecher) for (let i = 0; i < 95; i++) { const X = r() * BW, Y = r() * BH; for (let j = 0; j < 1 + r() * 3; j++) { const a = X + (r() - 0.5) * 44, b = Y + (r() - 0.5) * 24, s = 4 + r() * 5, col = r() < 0.5 ? th.tuft[0] : th.tuft[1]; for (const k of [-0.6, 0, 0.6]) g.stroke([[a + k * 3, b], [a + k * s * 1.5, b - s * (1.6 - Math.abs(k))]], 1.9, col, 1, 0.1); } }
  // Blumenwiesen
  const cols = th.flower; for (let i = 0; i < 34; i++) { const X = r() * BW, Y = r() * BH, col = cols[floor(r() * cols.length)], mid = col === '#ffd34d' || col === '#ffcf4a' || col === '#ffc24d' ? '#ff9a4a' : '#ffd34d', n = 3 + r() * 7; for (let k = 0; k < n; k++) { const a = r() * P2, q = 6 + r() * 36; flower(g, X + cos(a) * q, Y + sin(a) * q * 0.7, 1.9 + r() * 1.4, col, mid); } }
  if (th.fallen) for (let i = 0; i < 420; i++) { const b = bl[floor(r() * bl.length)], a = r() * P2, q = b[3] * (0.8 + r() * 1.6); x.save(); x.translate(b[1] + M + cos(a) * q, b[2] + M + sin(a) * q * 0.8); x.rotate(r() * 6); x.beginPath(); x.ellipse(0, 0, 3.4, 1.9, 0, 0, 7); x.fillStyle = r() < 0.5 ? th.fallen : '#ffffff'; x.fill(); x.restore(); }
  // Beet unter jedem Baum und Stein
  for (const b of bl) { const X = b[1] + M, Y = b[2] + M, R = b[3] * 1.2; g.shape(ell(X + 3, Y + 5, R * 1.06, R * 0.9, 0, 13), { fill: mix(th.g[1], INK, 0.12), line: 0, wob: R * 0.05 }); g.shape(ell(X, Y, R * 1.02, R * 0.86, 0, 13), { fill: th.g[2], line: 0, wob: R * 0.05 }); const n = floor(R / 4.4); for (let i = 0; i < n; i++) { const a = i / n * P2 + r() * 0.2, X1 = X + cos(a) * R * 1.03, Y1 = Y + sin(a) * R * 0.87; if (th.rim === 'kiesel' || th.ice) g.shape(ell(X1, Y1, 3.4, 2.7, 0, 7), { fill: i % 2 ? '#ffffff' : th.g[1], w: 0.9, wob: 0.4 }); else flower(g, X1, Y1, 2.1, cols[i % cols.length], '#fff2b0'); } }
  // Falz in der Buchmitte
  { const f = TURN ? x.createLinearGradient(0, BH / 2 - 22, 0, BH / 2 + 22) : x.createLinearGradient(BW / 2 - 22, 0, BW / 2 + 22, 0); f.addColorStop(0, 'rgba(43,29,58,0)'); f.addColorStop(0.48, 'rgba(43,29,58,.08)'); f.addColorStop(0.5, 'rgba(43,29,58,.17)'); f.addColorStop(0.52, 'rgba(255,250,230,.2)'); f.addColorStop(1, 'rgba(255,250,230,0)'); x.fillStyle = f; if (TURN) x.fillRect(0, BH / 2 - 22, BW, 44); else x.fillRect(BW / 2 - 22, 0, 44, BH); }
  // Schmuck am Wegrand
  for (const p of paths(key)) { const st = { sahne: 11.5, kiesel: 19, konfetti: 9, bluete: 13, leucht: 22, loch: 26, laub: 20 }[th.rim] || 24; along(p, st, (X, Y, dx, dy, k) => { for (const e of [-1, 1]) { const j = th.rim === 'sahne' ? 0 : r() * 7, d = (PATH_R + 11.5 + j) * e, a = X - dy * d + (th.rim === 'sahne' ? 0 : (r() - 0.5) * 9), b = Y + dx * d; if (F.at(F.path, a - M, b - M) < 7.5 || F.at(F.water, a - M, b - M) < 9) continue;
    switch (th.rim) {
      case 'sahne': g.shape(ell(a, b, 6.4, 6.4, 0, 9), { fill: '#ffffff', shade: '#f3cfdc', s: [-2, -2], w: 1.1, ink: '#c99ab0', wob: 0.3 }); if (k % 5 === 0) g.dot(a, b - 1, 2.4, cols[(k / 5) % cols.length | 0]); break;
      case 'kiesel': g.shape(ell(a, b, 3.4 + r() * 3, 2.8 + r() * 2, r(), 8), { fill: r() < 0.5 ? '#f4eee6' : mix(th.path[1], '#ffffff', 0.3), shade: '#00000018', s: [-1.5, -1.5], w: 1.1, ink: mix(th.path[1], INK, 0.5), wob: 0.3 }); break;
      case 'konfetti': g.dot(a, b, 1.6 + r() * 1.4, ['#ff6f91', '#5cc4e8', '#ffd34d', '#b48cff', '#7ad07a', '#ffffff'][floor(r() * 6)]); break;
      case 'laub': leaf(g, a, b, 0.7 + r() * 0.5, r() * 6, ['#e0633a', '#f5a03c', '#ffd05a', '#c84a4a'][floor(r() * 4)], '#7c3a2c'); break;
      case 'bluete': x.save(); x.translate(a, b); x.rotate(r() * 6); x.beginPath(); x.ellipse(0, 0, 3.8, 2.2, 0, 0, 7); x.fillStyle = r() < 0.6 ? th.fallen || '#ffb3cc' : '#ffffff'; x.fill(); x.restore(); break;
      case 'muschel': if (r() < 0.45) { g.shape([[a - 5, b + 1], [a - 3, b - 4], [a, b - 5.4], [a + 3, b - 4], [a + 5, b + 1], [a, b + 4.4, 1]], { fill: ['#ffb8a4', '#ffe0b0', '#ffc4dc'][floor(r() * 3)], w: 1.1, ink: '#a8604e', wob: 0.2 }); g.stroke([[a, b + 3], [a, b - 4]], 0.8, '#a8604e88'); } else g.dot(a, b, 1.4 + r(), '#ffffff'); break;
      case 'leucht': x.globalAlpha = 0.3; g.dot(a, b, 7, cols[k % cols.length]); x.globalAlpha = 1; g.dot(a, b, 2.8, cols[k % cols.length]); g.dot(a - 0.6, b - 0.6, 1.2, '#ffffff'); break;
      case 'loch': g.shape(ell(a, b, 4 + r() * 4, 3 + r() * 3, 0, 9), { fill: mix(th.g[1], '#d9982e', 0.6), line: 0 }); break;
      default: if (r() < 0.62) flower(g, a, b, 2.3 + r() * 0.9, cols[floor(r() * cols.length)]); else { const s = 4 + r() * 3; for (const q of [-0.6, 0, 0.6]) g.stroke([[a + q * 3, b + 2], [a + q * s * 1.4, b + 2 - s * (1.5 - Math.abs(q))]], 1.8, th.tuft[0], 1, 0.1); }
    } } }, M); }
  // Schatten zur Schnittkante, Tuschelinie, heller Pappschnitt, Loch
  x.lineJoin = x.lineCap = 'round';
  const line = (w, col, comp) => { x.globalCompositeOperation = comp || 'source-over'; x.strokeStyle = x.fillStyle = col; x.lineWidth = w; for (const p of paths(key)) { x.beginPath(); for (let i = 0; i < p.xs.length; i += 2) x[i ? 'lineTo' : 'moveTo'](p.xs[i] + M, p.ys[i] + M); x.stroke(); const l = p.xs.length - 1; x.beginPath(); x.arc(p.xs[l] + M, p.ys[l] + M, CLEAR + (w - PATH_R * 2) / 2, 0, 7); x.fill(); } };
  const wet = B0.filter(b => b[0] === 'water' || b[0] === 'lava');
  const pondPath = grow => { const q = new Path2D(); for (const b of wet) { const rx = b[3], ry = b[4], m = Math.min(rx, ry); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.2832, k = 1 + 0.035 * sin(a * 5 + b[1]) + 0.02 * sin(a * 9) + grow / m; q[i ? 'lineTo' : 'moveTo'](b[1] + M + cos(a) * rx * k, b[2] + M + sin(a) * ry * k); } q.closePath(); } return q; };
  const pond = (grow, col, comp) => { x.globalCompositeOperation = comp || 'source-over'; x.fillStyle = col; x.fill(pondPath(grow)); };
  // Ufer: helle Sandkante, dann Steinchen
  if (wet.length) { pond(17, mix(th.g[1], th.path[1], 0.35)); pond(12, th.lava ? '#ffe0b0' : mix(th.path[0], '#ffffff', 0.35)); for (const b of wet) { const n = floor((b[3] + b[4]) / 5); for (let i = 0; i < n; i++) { const a = i / n * P2 + r() * 0.1, m = Math.min(b[3], b[4]), k = 1 + 0.035 * sin(a * 5 + b[1]) + 0.02 * sin(a * 9) + (12 + r() * 5) / m, X = b[1] + M + cos(a) * b[3] * k, Y = b[2] + M + sin(a) * b[4] * k; if (!free(X, Y, 8, -99)) continue; if (r() < 0.55) g.shape(ell(X, Y, 3 + r() * 3.4, 2.4 + r() * 2.2, r(), 8), { fill: r() < 0.5 ? '#f4f0ea' : '#d5d4dc', shade: '#00000018', s: [-1.5, -1.5], w: 1.1, ink: '#7a7288', wob: 0.3 }); else if (!th.lava && !th.ice) flower(g, X, Y, 2.2, cols[floor(r() * cols.length)]); } } }
  pond(4.5, PAPER); pond(1.7, INK); pond(0, '#000', 'destination-out');
  if (wet.length) { x.save(); x.clip(pondPath(3)); line(PATH_R * 2 + 35, PAPER); line(PATH_R * 2 + 29.6, INK); line(PATH_R * 2 + 26, th.g[2]); x.restore(); } // Ufer, wo der Weg ans Wasser stößt
  if (th.rim !== 'sahne') line(PATH_R * 2 + 13, mix(th.g[1], th.tuft[0], 0.35)); line(PATH_R * 2 + 8, PAPER); line(PATH_R * 2 + 3.4, INK);
  addGrain(x, c.width, c.height, 0.42);
  line(PATH_R * 2, '#000', 'destination-out');
  return c;
}

export function paintPath(key, th, BW, BH, M) {
  const c = canvas(BW * TX, BH * TX), x = c.getContext('2d'), r = rand(77 + key.length); x.scale(TX, TX); x.fillStyle = th.path[0]; x.fillRect(0, 0, BW, BH);
  const g = new Pen(x, 9, { off: 0, w: 1.2, step: 4 }), ink = mix(th.path[1], INK, 0.42), [A, D, L] = th.path, R = PATH_R + 4;
  const quad = (X, Y, dx, dy, a0, a1, o0, o1, col, w = 1.1) => { const q = (a, o) => [X + dx * a - dy * o + (r() - 0.5) * 1.4, Y + dy * a + dx * o + (r() - 0.5) * 1.4, 1]; x.beginPath(); [q(a0, o0), q(a1, o0), q(a1, o1), q(a0, o1)].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fillStyle = col; x.fill(); if (w) { x.lineWidth = w; x.strokeStyle = ink; x.lineJoin = 'round'; x.stroke(); } };
  for (const p of paths(key)) {
    const n = p.xs.length, any = (cnt, fn) => { for (let i = 0; i < cnt; i++) { const k = 6 + floor(r() * (n - 20)), dx = p.xs[k + 6] - p.xs[k], dy = p.ys[k + 6] - p.ys[k], l = hypot(dx, dy) || 1, o = (r() - 0.5) * 50; fn(p.xs[k] - dy / l * o + M, p.ys[k] + dx / l * o + M, dx / l, dy / l, o); } };
    const dabs = (f, a) => { x.globalAlpha = a; any(n * f, (X, Y, dx, dy) => { const l = 10 + r() * 26; g.stroke([[X, Y], [X + dx * l * 0.5 + r() * 2, Y + dy * l * 0.5], [X + dx * l, Y + dy * l]], 1 + r() * 3.2, r() < 0.5 ? D : L, 0.1, 0.1); }); x.globalAlpha = 1; };
    switch (th.way) {
      case 'stein': x.fillStyle = D; along(p, 8, (X, Y) => { x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); }, M); along(p, 21, (X, Y, dx, dy, k) => { for (const o of k % 2 ? [-20, 0, 20] : [-11, 11]) { const a = X - dy * o + (r() - 0.5) * 3, b = Y + dx * o + (r() - 0.5) * 3; g.shape(ell(a, b, 9.6 + r() * 1.6, (k % 2 ? 8.4 : 10) + r(), Math.atan2(dy, dx) + (r() - 0.5) * 0.4, 9), { fill: [A, L, mix(A, D, 0.3), mix(A, '#ffffff', 0.4)][floor(r() * 4)], shade: '#0000000f', s: [-2, -2], w: 1.15, ink, wob: 0.9 }); if (r() < 0.05) flower(g, a + 9, b + 6, 1.6, th.flower[0]); } }, M, 0); break;
      case 'platten': along(p, 18, (X, Y, dx, dy, k) => { for (let i = 0; i < 4; i++) quad(X, Y, dx, dy, -9.4, 9.4, -32 + i * 16, -16 + i * 16, (k + i) % 2 ? A : (k >> 1) % 3 ? D : '#bfe3f2'); }, M, 0); break;
      case 'holz': along(p, 13.5, (X, Y, dx, dy, k) => { const col = [A, mix(A, D, 0.45), L, mix(A, D, 0.2)][floor(r() * 4)]; quad(X, Y, dx, dy, -6.6, 6.6, -R, R, col, 1.3); for (const o of [-20, 20]) g.dot(X - dy * o, Y + dx * o, 1.3, ink); if (r() < 0.7) { const o = (r() - 0.5) * 34, l = 5 + r() * 9; g.stroke([[X - dy * o, Y + dx * o], [X - dy * (o + l), Y + dx * (o + l)]], 0.9, D); } }, M, 0); break;
      case 'keks': dabs(0.35, 0.5); any(n * 0.12, (X, Y) => { x.globalAlpha = 0.5; g.shape(ell(X, Y, 5 + r() * 8, 4 + r() * 5, r() * 3, 9), { fill: r() < 0.5 ? L : D, line: 0, wob: 1 }); x.globalAlpha = 1; }); any(n * 0.075, (X, Y, dx, dy, o) => { if (Math.abs(o) > 22) return; const s = 2.6 + r() * 2.6; g.shape(ell(X, Y, s * 1.15, s, r() * 3, 8), { fill: '#8a4f32', hi: '#b87650', h: [1.2, 1.5], w: 1, ink: '#5a2f24', wob: 0.5 }); }); break;
      case 'regenbogen': { const C = ['#ff9aa6', '#ffc68a', '#fff0a0', '#aeeaac', '#9fd4fa', '#cdb4f8'], w = 60 / C.length; x.lineCap = 'butt'; C.forEach((q, j) => { const o = -30 + w * (j + 0.5); x.strokeStyle = x.fillStyle = q; x.lineWidth = w + 1.2; x.beginPath(); let k = 0; along(p, 6, (X, Y, dx, dy) => x[k++ ? 'lineTo' : 'moveTo'](X - dy * o, Y + dx * o), M, 0); x.stroke(); }); any(n * 0.05, (X, Y) => { const s = 1.6 + r() * 2.2; g.stroke([[X - s * 1.7, Y], [X + s * 1.7, Y]], s * 0.8, '#ffffff', 0.1, 0.1); g.stroke([[X, Y - s * 1.7], [X, Y + s * 1.7]], s * 0.8, '#ffffff', 0.1, 0.1); }); break; }
      case 'eis': dabs(0.3, 0.6); any(n * 0.05, (X, Y) => { g.stroke([[X - 8, Y + 5], [X + 7, Y - 6]], 2.4, '#ffffff', 0.1, 0.1); g.stroke([[X - 2, Y + 7], [X + 7, Y]], 1.6, '#ffffff', 0.1, 0.1); }); along(p, 30, (X, Y, dx, dy, k) => { const o = k % 2 ? 8 : -8; x.save(); x.translate(X - dy * o, Y + dx * o); x.rotate(Math.atan2(dy, dx)); x.globalAlpha = 0.55; x.fillStyle = D; x.beginPath(); x.ellipse(0, 0, 5, 3.2, 0, 0, 7); x.fill(); x.restore(); }, M, 12); break;
      case 'sand': dabs(0.18, 0.5); along(p, 17, (X, Y, dx, dy, k) => { const o = (k % 3 - 1) * 15, a = X - dy * o, b = Y + dx * o; g.stroke([[a - dy * -9, b + dx * -9], [a + dx * 5, b + dy * 5], [a - dy * 9, b + dx * 9]], 2, D, 0.1, 0.1); }, M, 4); any(n * 0.08, (X, Y) => g.dot(X, Y, 0.8 + r() * 1.3, r() < 0.5 ? '#ffffff' : D)); break;
      case 'kaese': dabs(0.2, 0.4); any(n * 0.085, (X, Y, dx, dy, o) => { const s = 3 + r() * 6; if (Math.abs(o) > 21) return; g.shape(ell(X, Y, s * 1.1, s * 0.86, 0, 10), { fill: D, line: 0, wob: 0.5 }); g.shape(ell(X + s * 0.12, Y + s * 0.2, s * 0.9, s * 0.64, 0, 10), { fill: mix(D, A, 0.45), line: 0, wob: 0.4 }); }); break;
      default: dabs(0.5, 0.75); any(n * 0.075, (X, Y, dx, dy, o) => { if (Math.abs(o) < 9) return; g.shape(ell(X, Y, 2.2 + r() * 3.2, 1.8 + r() * 2, r() * 3, 8), { fill: L, shade: D, s: [-1, -1], w: 1, ink, wob: 0.3 }); }); if (th.dark) any(n * 0.05, (X, Y) => { x.globalAlpha = 0.35; g.dot(X, Y, 4.6, th.flower[0]); x.globalAlpha = 1; g.dot(X, Y, 1.7, th.flower[0]); });
    }
  }
  addGrain(x, c.width, c.height, 0.45);
  return c;
}
