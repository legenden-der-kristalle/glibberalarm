// Die Bilder zum Vorspann (VORSPANN in js/data/geschichte.js), gemalt aus denselben Figuren und Kulissen wie das Spiel. Jedes entsteht erst, wenn es gezeigt wird.
import { Pen, canvas, addGrain, ell, rand, INK } from '../art/ink.js';
import { piece } from '../gfx/atlas.js';
import { paintSky, paintBack } from '../gfx/kulisse.js';
import { THEMES } from '../gfx/themen.js';
import { figur } from '../art/fusion-art.js';
import { GLIB, STIFT } from '../art/glibber.js';
import { torte, bee } from '../art/heroes.js';

const W = 960, H = 540, { PI, sin, cos } = Math;
/** Himmel, drei Hügelreihen und Wiese. hoch = wie weit der Horizont über dem unteren Rand liegt */
function grund(x, k, hoch, o = {}) {
  const th = { ...THEMES[k], ...o }, r = rand(o.saat || 7), HH = H - hoch + 70; x.fillStyle = th.sky[1]; x.fillRect(0, 0, W, H); x.drawImage(paintSky(th, r, W, HH), 0, 0, W, HH);
  for (let i = 0; i < 3; i++) { const q = paintBack(th, i, r, W, 210); x.drawImage(q, 0, H - hoch - 176 + i * 14, W, 210); }
  const g = new Pen(x, 5, { w: 3, off: 1, step: 6 }), y = H - hoch, p = [[-20, H + 20, 1], [-20, y + 8, 1]]; for (let a = 0; a <= W; a += 60) p.push([a, y + sin(a * 0.011 + 1) * 7]); p.push([W + 20, y + 6, 1], [W + 20, H + 20, 1]); g.shape(p, { fill: th.g[0], w: 3.4 });
  for (let i = 0; i < 70; i++) { const a = r() * W, b = y + 16 + r() * (hoch - 20), s = 5 + (b - y) / hoch * 9; if (r() < 0.72) for (const d of [-0.5, 0, 0.5]) g.stroke([[a + d * s, b], [a + d * s * 1.9, b - s * (1.3 - Math.abs(d) * 0.6)]], 2.4, th.g[r() < 0.5 ? 1 : 2], 1, 0.2); else { const c = th.flower[Math.floor(r() * th.flower.length)]; for (let j = 0; j < 5; j++) g.dot(a + cos(j * 1.257) * s * 0.42, b + sin(j * 1.257) * s * 0.36, s * 0.26, c); g.dot(a, b, s * 0.2, '#ffd34d'); } }
  return g;
}
/** Bild p so hinstellen, dass sein Ursprung bei x, y steht. um = gespiegelt, weg = weicher Schatten entfällt */
function stell(c, p, x, y, um = 0, rot = 0) { c.save(); c.translate(x, y); if (um) c.scale(-1, 1); c.rotate(rot); c.drawImage(p.cv, -p.w * p.ox * p.m, -p.h * (1 - p.oy) * p.m, p.w * p.m, p.h * p.m); c.restore(); }
const schatten = (c, x, y, b) => { c.save(); c.globalAlpha = 0.24; c.fillStyle = INK; c.beginPath(); c.ellipse(x, y, b, b * 0.24, 0, 0, 7); c.fill(); c.restore(); };
/** Tier k in Größe s (1 = wie im Laden) */
function tier(c, k, x, y, s, { um = 0, rot = 0, a = 0, b = 0, pose = null, ohne = 0 } = {}) { const p = piece(g => { if (pose) g.pose = pose; figur(g, k, a, b, null, 0, 0); }, [214, 196, 104, 172], s, 900, 900, 3, 2.4, { grow: 40 }); p.m = s; if (!ohne) schatten(c, x, y, 44 * s); stell(c, p, x, y, um, rot); }
function glibber(c, k, x, y, s, { um = 0, pose = null, ohne = 0, rot = 0 } = {}) { const p = piece(g => { if (pose) g.pose = pose; GLIB[k](g); }, [240, 230, 120, 140], s, 900, 900, 4, 2.2, STIFT); p.m = s; if (!ohne) schatten(c, x, y + 4 * s, 40 * s); stell(c, p, x, y, um, rot); }
/** alles, was nicht Figur ist, als Aufsteller mit hellem Rand */
function ding(c, f, x, y, s, box = [260, 260, 130, 200], o = {}) { const p = piece(f, box, s, 1400, 1100, 9, 2.4, STIFT); p.m = s; if (o.sch) schatten(c, x, y, o.sch * s); stell(c, p, x, y, o.um, o.rot || 0); }
const licht = (c, x, y, r, f, a = 0.5) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, f); q.addColorStop(1, f + '00'); c.save(); c.globalAlpha = a; c.fillStyle = q; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); };
/** Lichterkette von a nach b */
function kette(c, g, a, b, tief, n, s = 1) {
  const P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * tief * t * (1 - t)], l = []; for (let i = 0; i <= 16; i++) l.push(P(i / 16)); g.stroke(l, 3 * s, INK, 1, 1); const F = ['#ffb347', '#ff7f91', '#ffe06a', '#8fd0f8', '#b48cff'];
  for (let i = 1; i < n; i++) { const [X, Y] = P(i / n); licht(c, X, Y + 15 * s, 46 * s, '#ffdf8a', 0.55); g.shape(ell(X, Y + 15 * s, 11 * s, 12 * s), { fill: F[i % 5], hi: '#fff6d0', h: [3, 3], w: 2.4 * s }); for (const d of [-5, 5]) g.stroke([[X + d * s, Y + 5 * s], [X + d * 1.4 * s, Y + 15 * s], [X + d * s, Y + 25 * s]], 1.6 * s, 'rgba(34,21,46,.5)', 0.4, 0.4); g.shape([[X - 6 * s, Y + 1 * s, 1], [X + 6 * s, Y + 1 * s, 1], [X + 6 * s, Y + 5 * s, 1], [X - 6 * s, Y + 5 * s, 1]], { fill: INK, w: 1 }); }
}
const wort = (c, t, x, y, s, f, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.font = `900 ${s}px "Londrina Solid"`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#fbf1dc'; c.lineWidth = s * 0.34; c.strokeText(t, 0, 0); c.strokeStyle = INK; c.lineWidth = s * 0.19; c.strokeText(t, 0, 0); c.fillStyle = f; c.fillText(t, 0, 0); c.restore(); };
/** Holzschild mit Aufschrift */
function tafel(c, t, x, y, s, rot = 0) { ding(c, g => { g.stroke([[0, 0], [0, -60]], 11, INK, 1, 1); g.stroke([[0, 0], [0, -60]], 6, '#8a5a36', 1, 1); g.shape([[-52, -96, 1], [50, -100, 1], [54, -56, 1], [-50, -52, 1]], { fill: '#d9a05a', shade: '#a8703c', s: [-4, -5], w: 3.4 }); g.stroke([[-44, -76], [46, -80]], 1.6, '#a8703c', 0.3, 0.3); }, x, y, s, undefined, { rot }); c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.font = '900 32px "Londrina Solid"'; c.textAlign = 'center'; c.fillStyle = INK; c.translate(1, -67); c.rotate(-0.04); c.fillText(t, 0, 0); c.restore(); }
/** Zickzack für schlechte Laune */
const grummel = (c, g, x, y, s) => { for (const [a, b] of [[0, 0], [15, -7], [30, 0]]) g.stroke([[x + a * s, y + b * s], [x + (a + 7) * s, y + (b - 9) * s], [x + (a + 2) * s, y + (b - 14) * s], [x + (a + 10) * s, y + (b - 24) * s]], 5 * s, INK, 0.7, 0.3); };
const tisch = (g, b) => { g.shape([[-b, -62, 1], [b, -62, 1], [b + 10, -10], [b * 0.6, -2], [b * 0.2, -12], [-b * 0.2, -2], [-b * 0.6, -12], [-b - 10, -6]], { fill: '#fffaf0', shade: '#e4d4c8', s: [0, -6], w: 3 }); for (let a = -b + 14; a < b; a += 34) g.stroke([[a, -58], [a + (a / b) * 7, -12]], 11, 'rgba(232,112,95,.5)', 1, 1); g.stroke([[-b - 2, -42], [b + 2, -42]], 9, 'rgba(232,112,95,.42)', 1, 1); g.shape([[-b - 5, -68, 1], [b + 5, -68, 1], [b + 5, -58, 1], [-b - 5, -58, 1]], { fill: '#fffaf0', shade: '#e4d4c8', s: [0, -2], w: 2.8 }); };
/** Laub aus runden Polstern [[x, y, rx, ry], …]: erst alle Umrisse, dann die Flächen darüber */
const laub = (g, l, f, d) => { for (const [x, y, a, b] of l) g.shape(ell(x, y, a, b, 0, 18), { fill: f, w: 7 }); for (const [x, y, a, b] of l) g.shape(ell(x, y, a - 1, b - 1, 0, 18), { fill: f, shade: d, s: [-7, -8], line: 0 }); for (const [x, y, a, b] of l) for (const [u, v] of [[-0.42, -0.34], [0.12, -0.52], [0.34, 0.02], [-0.16, 0.16]]) g.stroke([[x + u * a - 6, y + v * b + 2], [x + u * a, y + v * b - 4], [x + u * a + 6, y + v * b + 2]], 2.4, d, 0.3, 0.3); };
const busch = (g, f, d, B, h, n = 6) => laub(g, Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, q = sin(t * PI); return [(t - 0.5) * 2 * B, -h * (0.18 + 0.34 * q) + sin(i * 2.3) * 5, B / n * 1.75, h * (0.42 + 0.3 * q)]; }), f, d);

const BILD = {
  frueher(c) { // jeder für sich
    const g = grund(c, 'herbst', 178, { saat: 3, show: ['wolken', 'baeume'] }); c.save(); c.globalAlpha = 0.22; c.fillStyle = '#3a2a5c'; c.fillRect(0, 0, W, H); c.restore();
    ding(c, g => { g.shape([[-17, 2, 1], [-11, -40], [-13, -96, 1], [13, -96, 1], [11, -40], [19, 2, 1]], { fill: '#96603a', shade: '#5d3822', s: [-5, 0], w: 3.4 }); for (const y of [-22, -50]) g.stroke([[-5, y], [3, y - 6], [7, y + 2]], 2.4, '#5d3822', 0.4, 0.4); laub(g, [[-46, -122, 40, 32], [46, -120, 40, 32], [-20, -156, 40, 32], [24, -158, 40, 32], [0, -118, 44, 34]], '#e8913f', '#bd6528'); }, 486, 462, 1.5, [260, 260, 130, 220], { sch: 40 });
    tier(c, 'fuchs', 166, 486, 1.95); tier(c, 'hase', 356, 428, 1.3, { rot: 0.1 }); tier(c, 'katze', 652, 432, 1.4); tier(c, 'maus', 826, 500, 1.55); tafel(c, 'Meins!', 552, 520, 1.1, -0.06); tafel(c, 'Nein!', 62, 420, 0.72, 0.07); grummel(c, g, 232, 226, 1.5); grummel(c, g, 700, 238, 1.3);
  },
  backen(c) { // Uroma Brumm rührt, der Mondhonig tropft
    const g = grund(c, 'mondteich', 170, { saat: 12, show: ['sterne', 'vollmond', 'baeume'], g: ['#6f9a86', '#5b8672', '#8ab49c'] }); licht(c, 590, 130, 300, '#fff2b8', 0.45);
    ding(c, g => tisch(g, 108), 610, 500, 1.55, [330, 180, 165, 120], { sch: 110 }); tier(c, 'baer', 300, 492, 2.3); uroma(c, 300, 492, 2.3);
    ding(c, schuessel, 560, 402, 1.5); ding(c, glas, 712, 404, 1.25); ding(c, g => { for (const [x, y] of [[-16, 0], [8, -5], [26, 2]]) g.shape(ell(x, y, 11, 14), { fill: '#fff6e4', shade: '#e0c9a4', s: [-3, -4], w: 2.4 }); }, 792, 396, 1.2);
    for (const [x, y, s] of [[520, 210, 1.5], [640, 170, 1.2], [760, 236, 1.7]]) { const q = new Pen(c, 3, { w: 2.6, off: 1 }); bee(q, x, y, s * 1.25, 0.3); q.stroke([[x - 24, y + 10], [x - 44, y + 20], [x - 58, y + 10]], 2.4, 'rgba(255,246,223,.8)', 0.2, 0.6); }
    const q = new Pen(c, 8, { w: 3 }); licht(c, 566, 288, 70, '#ffe06a', 0.8); q.shape([[566, 262, 1], [552, 290], [566, 304], [580, 290]], { fill: '#ffc83d', shade: '#e0931f', s: [-3, -3], hi: '#fff0b0', h: [4, 5], w: 3 });
  },
  frieden(c) { // alle um einen Kuchen
    const g = grund(c, 'wiese', 205, { saat: 21, sky: ['#3d3f86', '#f4a98a'], show: ['baeume', 'sterne'], back: ['#7f86b8', '#6a8f92', '#5f9a6c'] }); c.save(); c.globalAlpha = 0.14; c.fillStyle = '#ffb070'; c.fillRect(0, 0, W, H); c.restore(); licht(c, 480, 330, 430, '#ffdf9a', 0.6); kette(c, g, [-10, 70], [480, 52], 46, 8, 1.25); kette(c, g, [480, 52], [970, 78], 46, 8, 1.25);
    tier(c, 'eule', 350, 360, 1.2); tier(c, 'igel', 606, 362, 1.25); tier(c, 'baer', 196, 408, 1.66); tier(c, 'hirsch', 778, 412, 1.42, { um: 1 }); ding(c, g => tisch(g, 150), 480, 492, 1.5, [420, 190, 210, 130], { sch: 150 }); ding(c, g => torte(g, 0, 0, 2.3), 480, 402, 1.25, [200, 200, 100, 160]);
    for (const [x, y] of [[330, 402], [614, 404], [660, 398]]) { ding(c, g => { g.shape(ell(0, 0, 22, 6), { fill: '#ffffff', shade: '#d8d0e0', s: [0, -2], w: 2.2 }); g.shape([[-10, -3, 1], [12, -6, 1], [13, -17, 1], [-9, -14, 1]], { fill: '#f7d58c', shade: '#d09a45', s: [-2, -3], w: 2 }); g.shape([[-11, -13, 1], [14, -16, 1], [10, -22], [-4, -21]], { fill: '#f29bb5', w: 2 }); }, x, y, 1.15, [70, 50, 35, 36]); }
    tier(c, 'fuchs', 150, 528, 1.55); tier(c, 'hase', 300, 532, 1.36, { um: 1 }); tier(c, 'maus', 700, 532, 1.3); tier(c, 'katze', 856, 528, 1.5, { um: 1 }); for (const [x, y, s, r] of [[226, 322, 1.5, -0.15], [782, 356, 1.5, 0.15]]) herz(c, x, y, s, r);
  },
  blubb(c) { // der Pudding schlägt die Augen auf
    const g = grund(c, 'mondteich', 190, { saat: 5 }); const t = new Pen(c, 6, { w: 3.4, off: 1 }); t.shape(ell(720, 462, 290, 64, 0, 26), { fill: '#3f8fc8', shade: '#2c6ea6', s: [0, 8], w: 4 }); for (const [x, y, b] of [[640, 440, 70], [840, 478, 90], [740, 500, 60]]) t.stroke([[x - b, y], [x, y + 5], [x + b, y - 2]], 4, 'rgba(200,244,255,.75)', 0.1, 0.1); licht(c, 740, 448, 130, '#fff6d0', 0.5);
    for (const [x, y, s] of [[905, 452, 1.5], [60, 520, 1.3]]) ding(c, g => { for (let i = 0; i < 5; i++) { const X = -20 + i * 10; g.stroke([[X, 0], [X + 3, -40], [X + (i - 2) * 5, -74 - i % 2 * 14]], 6, INK, 1, 0.5); g.stroke([[X, 0], [X + 3, -40], [X + (i - 2) * 5, -74 - i % 2 * 14]], 3, '#5cb89a', 1, 0.5); } for (const [X, Y] of [[-29, -84], [3, -98], [22, -84]]) g.shape(ell(X, Y, 5, 14), { fill: '#a0703c', w: 2 }); }, x, y, s);
    licht(c, 320, 330, 280, '#b8ff9c', 0.75); ding(c, g => g.shape(ell(0, -62, 72, 15, 0, 24), { fill: '#cbbfe2', w: 3 }), 320, 512, 2, [200, 120, 100, 90], { sch: 50 }); c.save(); c.beginPath(); c.rect(0, 0, W, 408); c.clip(); glibber(c, 'w', 320, 404, 2.75, { ohne: 1 }); c.restore();
    ding(c, g => { g.shape([[-74, -64, 1], [-36, -52], [0, -49], [36, -52], [74, -64, 1], [64, -30], [30, -6], [26, 0, 1], [-26, 0, 1], [-30, -6], [-64, -30]], { fill: '#f4f0ff', shade: '#c4b8dc', s: [-8, -7], w: 3 }); for (const [x, y] of [[-44, -36], [-15, -29], [15, -29], [44, -36]]) g.shape(ell(x, y, 5.5, 5.5), { fill: '#8fa8e8', w: 1.8 }); }, 320, 512, 2, [200, 120, 100, 90]);
    const q = new Pen(c, 8, { w: 3 }); licht(c, 320, 84, 60, '#ffe06a', 0.9); q.shape([[320, 54, 1], [304, 88], [320, 104], [336, 88]], { fill: '#ffc83d', shade: '#e0931f', s: [-3, -3], hi: '#fff0b0', h: [4, 5], w: 3.2 }); q.stroke([[320, 14], [320, 42]], 5, '#ffe9a0', 0.1, 0.6); for (const [x, y, r] of [[176, 270, 13], [204, 206, 8], [470, 300, 15], [446, 236, 9], [494, 222, 6]]) { q.shape(ell(x, y, r, r), { fill: '#a4e87a', hi: '#f0ffe0', h: [4, 4], w: 2.6 }); } wort(c, 'Blubb!', 462, 160, 80, '#b8f07c', -0.1);
  },
  busch(c) { // die anderen feiern, einer schaut zu
    const g = grund(c, 'wiese', 250, { saat: 14, sky: ['#242a64', '#8a78c0'], show: ['baeume', 'sterne'], back: ['#56619c', '#4a6a86', '#456f62'], g: ['#5d9a62', '#4d8654', '#78b074'] }); licht(c, 690, 250, 300, '#ffd890', 0.85); kette(c, g, [420, 92], [700, 78], 26, 6, 0.9); kette(c, g, [700, 78], [975, 100], 26, 6, 0.9);
    tier(c, 'eule', 626, 294, 0.76); tier(c, 'igel', 754, 296, 0.8); tier(c, 'baer', 526, 322, 1.04); tier(c, 'hirsch', 860, 322, 0.94, { um: 1 }); ding(c, g => tisch(g, 110), 690, 360, 1.05, [320, 190, 160, 130], { sch: 110 }); ding(c, g => torte(g, 0, 0, 1.9), 690, 296, 0.95, [200, 200, 100, 160]); tier(c, 'fuchs', 506, 390, 0.94); tier(c, 'hase', 604, 396, 0.84, { um: 1 }); tier(c, 'maus', 776, 396, 0.8); tier(c, 'katze', 878, 392, 0.92, { um: 1 }); for (const [x, y] of [[556, 262], [826, 280]]) herz(c, x, y, 0.95);
    c.save(); const v = c.createLinearGradient(0, 60, 560, 300); v.addColorStop(0, 'rgba(24,18,58,.72)'); v.addColorStop(1, 'rgba(24,18,58,0)'); c.fillStyle = v; c.fillRect(0, 0, W, H); c.restore();
    glibber(c, 'K', 222, 400, 2, { ohne: 1 }); ding(c, g => busch(g, '#3f7a55', '#275240', 130, 66, 6), 210, 572, 1.75, [400, 220, 200, 180]); ding(c, g => busch(g, '#356a4e', '#1f4638', 90, 54, 5), 560, 580, 1.5, [300, 200, 150, 170]); ding(c, g => busch(g, '#356a4e', '#1f4638', 90, 48, 5), 860, 588, 1.4, [300, 200, 150, 170]);
    { const q = new Pen(c, 4, { w: 3 }); for (const [x, y, r] of [[344, 236, 6], [366, 212, 10], [412, 166, 34]]) q.shape(ell(x, y, r * 1.3, r), { fill: '#fffdf4', w: 2.8 }); q.shape([[388, 150, 1], [436, 150, 1], [436, 182, 1], [388, 182, 1]], { fill: '#fff6df', shade: '#e2cda4', s: [-2, -3], w: 2.8 }); q.stroke([[389, 152], [412, 169], [435, 152]], 2.8, INK, 0.9, 0.9); q.shape(ell(412, 168, 6, 6), { fill: '#e0525a', w: 2 }); q.stroke([[384, 190], [441, 143]], 8, INK, 0.9, 0.9); q.stroke([[385, 189], [440, 144]], 4, '#f0566a', 0.9, 0.9); }
  },
  wache(c) { // heute
    const g = grund(c, 'wiese', 215, { saat: 30 }); const q = new Pen(c, 11, { w: 3.4, off: 1 }); q.shape([[250, 456, 1], [520, 442, 1], [590, 520, 1], [196, 536, 1]], { fill: '#fffaf0', shade: '#e4d4c8', s: [0, -5], w: 3.6 }); c.save(); c.beginPath(); c.moveTo(250, 456); c.lineTo(520, 442); c.lineTo(590, 520); c.lineTo(196, 536); c.clip(); c.fillStyle = 'rgba(224,82,90,.5)'; for (let i = 0; i < 9; i += 2) { const a = i / 9, b = (i + 1) / 9; c.beginPath(); c.moveTo(250 + 270 * a, 456 - 14 * a); c.lineTo(250 + 270 * b, 456 - 14 * b); c.lineTo(196 + 394 * b, 536 - 16 * b); c.lineTo(196 + 394 * a, 536 - 16 * a); c.fill(); } for (const [y, h] of [[456, 15], [488, 20], [522, 24]]) c.fillRect(150, y, 480, h); c.restore();
    for (const [k, x, y, s] of [['w', 690, 352, 0.72], ['b', 782, 350, 0.82], ['k', 882, 362, 0.95], ['z', 716, 424, 1.05], ['h', 890, 446, 1.2]]) glibber(c, k, x, y, s, { um: 1 }); glibber(c, 'W', 794, 514, 0.86, { um: 1 });
    tier(c, 'baer', 118, 446, 1.5); tier(c, 'eule', 262, 408, 1.05); ding(c, g => torte(g, 0, 0, 2.5), 386, 496, 1.35, [220, 220, 110, 180], { sch: 62 }); tier(c, 'igel', 500, 424, 1.15); tier(c, 'fuchs', 168, 530, 1.62); tier(c, 'hase', 596, 530, 1.62); wort(c, 'Halt!', 560, 270, 64, '#ffc83d', -0.08);
  },
};
const herz = (c, x, y, s, rot = 0) => ding(c, g => g.shape([[0, 15, 1], [-16, -1], [-11, -14], [0, -6, 1], [11, -14], [16, -1]], { fill: '#f0566a', shade: '#b83a52', s: [-3, -4], hi: '#ffb0bc', h: [3, 4], w: 2.6 }), x, y, s, [50, 50, 25, 25], { rot });
function schuessel(g) { g.stroke([[10, -40], [44, -96]], 12, INK, 1, 1); g.stroke([[10, -40], [44, -96]], 7, '#d9a05a', 1, 1); g.shape(ell(0, -44, 54, 15), { fill: '#f7dfa4', shade: '#e0b66a', s: [-4, -4], w: 3 }); g.shape([[-56, -44], [0, -31], [56, -44], [44, -10], [22, 0, 1], [-22, 0, 1], [-44, -10]], { fill: '#8fd0f8', shade: '#5a9ed0', s: [-6, -5], hi: '#d8f2ff', h: [6, 5], w: 3 }); g.stroke([[-46, -24], [0, -13], [46, -24]], 4, '#ffffff', 0.5, 0.5); }
function glas(g) { g.shape([[-24, -58, 1], [24, -58, 1], [28, -46], [28, -8], [20, 0], [-20, 0], [-28, -8], [-28, -46]], { fill: '#ffc83d', shade: '#e0931f', s: [-5, -5], hi: '#fff0b0', h: [5, 5], w: 3 }); g.shape([[-26, -70, 1], [26, -70, 1], [26, -56, 1], [-26, -56, 1]], { fill: '#e0525a', shade: '#a92f45', s: [0, -3], w: 2.8 }); g.shape([[-19, -42, 1], [19, -42, 1], [19, -14, 1], [-19, -14, 1]], { fill: '#fffaf0', w: 2 }); g.shape([[3, -38], [-7, -35], [-11, -27], [-6, -19], [5, -18], [-2, -24], [-2, -32]], { fill: '#ffdf6a', w: 1.8 }); }
/** Brille, Häubchen und Schultertuch für Brumms Uroma */
function uroma(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); const g = new Pen(c, 3, { w: 2.4 }); g.shape(ell(1, -113, 10, 9, 0, 14), { fill: '#e8e2ee', shade: '#b4a8c4', s: [-3, -3], w: 2.4 }); for (const [a, b, r] of [[-13, -103, 7], [-3, -107, 8], [8, -107, 8], [17, -102, 6.5]]) g.shape(ell(a, b, r, r * 0.8, 0, 12), { fill: '#e8e2ee', shade: '#b4a8c4', s: [-2, -2], w: 2 }); g.stroke([[-6, -119], [9, -108]], 2.2, '#e0525a', 0.8, 0.8);
  for (const [a, b] of [[0, -84.5], [18.5, -82]]) { c.globalAlpha = 0.25; g.dot(a, b, 8, '#d9f1fb'); c.globalAlpha = 1; c.lineWidth = 4; c.strokeStyle = INK; c.beginPath(); c.arc(a, b, 8.6, 0, 7); c.stroke(); c.lineWidth = 1.7; c.strokeStyle = '#ffc83d'; c.stroke(); } g.stroke([[8.4, -85], [10.2, -84]], 3, INK, 1, 1); g.stroke([[-8.6, -86], [-24, -90]], 2.6, INK, 1, 0.5); c.restore();
}

const fertig = new Map();
/** Bild zum Vorspann als Leinwand; einmal gemalt, bleibt es für das Zurückblättern liegen */
export function szene(k) { let c = fertig.get(k); if (c) return c; c = canvas(W, H); const x = c.getContext('2d'); BILD[k](x); addGrain(x, W, H, 0.35); c.className = 'szbild'; fertig.set(k, c); return c; }
/** nach dem Lesen den Speicher wieder freigeben */
export const szenenWeg = () => fertig.clear();
