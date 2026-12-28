// Eigene Symbole, Porträts und Rahmen – alles aus derselben Feder wie die Figuren.
import { canvas, addGrain, ell, INK, PAPER, rand } from '../art/ink.js';
import { cutout, piece } from '../gfx/atlas.js';
import { star } from '../art/heroes.js';
import { GLIB, STIFT } from '../art/glibber.js';
import { BIT, SHOT, drop } from '../art/fx-art.js';
import { malDecke, malEffekt, malTitel } from '../art/monate.js';
import { GEHEIM } from '../art/geheim.js';
import { figur } from '../art/fusion-art.js';
import { ENEMIES } from '../data/enemies.js';

const { PI, cos, sin } = Math, P2 = PI * 2;
const G = '#ffc83d', GD = '#d98a1c', RD = '#e0525a', RDD = '#a92f45', BL = '#4aa3d8', BLD = '#2a6fa8', GR = '#7cc04e', GRD = '#4a8a34', LI = '#a988dd', LID = '#6d4ea6', CR = '#fff6df', CRD = '#e2cda4', BR = '#a06a3e', BRD = '#6d4128', GY = '#b9b2c4', GYD = '#857c98';
const rot = (p, a) => p.map(([x, y, s]) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), s]);
const box = (x, y, w, h, k = 1) => [[x, y, k], [x + w, y, k], [x + w, y + h, k], [x, y + h, k]];
const medal = (c, d, l) => g => { g.shape([[-15, -24, 1], [-3, -24, 1], [3, -4, 1], [-7, -2, 1]], { fill: '#e0525a', shade: '#a92f45', s: [4, 0], w: 2.4 }); g.shape([[15, -24, 1], [3, -24, 1], [-3, -4, 1], [7, -2, 1]], { fill: '#4aa3d8', shade: '#2a6fa8', s: [-4, 0], w: 2.4 }); g.shape(ell(0, 8, 16, 16, 0, 16), { fill: c, shade: d, s: [-4, -5], w: 2.8 }); star(g, 0, 8.5, 8, l); };
/** Mondsichel mit Radius R, offen nach rechts */
const sichel = (x, y, R) => { const p = []; for (let i = 0; i <= 10; i++) { const a = -0.95 - i / 10 * (P2 - 1.9); p.push([x + cos(a) * R, y + sin(a) * R, i % 10 ? 0 : 1]); } for (let i = 1; i < 6; i++) { const w = Math.PI - 1.15 + i / 6 * 2.3; p.push([x + (0.86 + cos(w) * 0.78) * R, y + sin(w) * 0.78 * R, 0]); } return p; };
const face = (g, col, dk, f) => { g.shape([[-20, 14, 1], [-21, 0], [-14, -17], [0, -21], [14, -17], [21, 0], [20, 14, 1], [10, 18], [0, 15], [-10, 18]], { fill: col, shade: dk, s: [-5, -6], w: 2.8 }); f(g); };

const lupe = g => { g.stroke([[8, 8], [20, 20]], 11, INK, 1, 1); g.stroke([[9, 9], [19.5, 19.5]], 5.4, BR, 1, 1); g.shape(ell(-5, -5, 17, 17, 0, 16), { fill: GY, shade: GYD, s: [-3, -4], w: 2.8 }); g.shape(ell(-5, -5, 12, 12, 0, 14), { fill: '#d9f1fb', w: 2 }); };

export const ICO = {
  coin: g => { g.shape(ell(0, 0, 20, 21, 0.1, 16), { fill: G, shade: GD, s: [-5, -5], w: 3 }); g.shape(ell(-1, -1, 13, 14, 0.1, 14), { fill: '#ffe07a', w: 1.8 }); g.stroke([[4, -7], [-3, -8], [-7, -1], [-4, 6], [4, 6], [5, 0], [0, 0]], 3, '#a8651a', 0.5, 0.4); },
  refresh: g => { for (const s of [1, -1]) { const P = Array.from({ length: 9 }, (_, i) => { const w = -2.75 + i * 0.29; return [cos(w) * 16 * s, sin(w) * 16 * s + 1]; }), e = [cos(-0.26) * 16 * s, sin(-0.26) * 16 * s + 1]; g.limb(P, 7.6, BL, { k: 0.8, t1: 1 }); g.shape([[e[0] - 10 * s, e[1] - 3 * s, 1], [e[0] + 9.5 * s, e[1] - 4 * s, 1], [e[0] + 1 * s, e[1] + 10 * s, 1]], { fill: BL, shade: BLD, s: [-2, -2], w: 2.8 }); } },
  mission: g => { g.shape([[-18, -19, 1], [18, -19, 1], [18, 22, 1], [-18, 22, 1]], { fill: BR, shade: BRD, s: [-4, -3], w: 2.8 }); g.shape([[-13, -14, 1], [13, -14, 1], [13, 17, 1], [-13, 17, 1]], { fill: CR, shade: CRD, s: [-3, -3], w: 2 }); g.shape([[-9, -23, 1], [9, -23, 1], [9, -14, 1], [-9, -14, 1]], { fill: G, shade: GD, s: [-2, -2], w: 2.4 }); for (const [y, f] of [[-7, 1], [3, 1], [12, 0]]) { if (f) { g.stroke([[-9, y], [-6, y + 3.4], [-1, y - 4]], 2.6, GRD, 0.7, 0.7); } else g.dot(-5.5, y, 2.2, GYD); g.stroke([[3, y], [10, y]], 2, GYD, 0.5, 0.5); } },
  acorn: g => { g.shape([[-14, -4], [-11, 10], [0, 23, 1], [11, 10], [14, -4], [0, -8]], { fill: G, shade: GD, s: [-5, -5], hi: '#ffe99a', h: [5, 3], w: 2.8 }); g.shape([[-17, -3], [-15, -13], [0, -18], [15, -13], [17, -3], [0, 0]], { fill: BR, shade: BRD, s: [-4, -4], w: 2.8 }); g.stroke([[0, -17], [3, -25]], 4.4, INK, 0.9, 0.7); for (const x of [-8, 0, 8]) g.stroke([[x - 2, -11], [x + 2, -5]], 1.6, BRD, 0.4, 0.4); },
  cake: g => { g.shape([[-22, 2, 1], [20, -7, 1], [22, 13, 1], [-20, 20, 1]], { fill: '#f0c07a', shade: '#c98f4a', s: [-3, -6], w: 2.8 }); g.shape([[-23, 3], [-8, -15], [8, -17], [21, -7], [18, 0], [12, -2], [7, 4], [0, 1], [-6, 7], [-12, 4], [-18, 9]], { fill: '#ff9db4', shade: '#d9607f', s: [-2, -5], w: 2.6 }); g.shape(ell(2, -19, 6.5, 6.5), { fill: RD, shade: RDD, s: [-2, -2], w: 2.2 }); g.stroke([[3, -24], [8, -28]], 2, INK, 0.7, 0.3); },
  vitrine: g => { g.shape([[-6, 14, 1], [6, 14, 1], [9, 23, 1], [-9, 23, 1]], { fill: BR, shade: BRD, s: [-3, 0], w: 2.4 }); g.shape(ell(0, 13, 24, 5), { fill: CR, shade: CRD, s: [-3, -3], w: 2.6 }); g.shape([[-19, 11, 1], [-19, -4], [-12, -17], [0, -21], [12, -17], [19, -4], [19, 11, 1]], { fill: '#cfeefb', shade: '#96cbe6', s: [-4, -3], w: 2.8 }); g.shape([[-11, 10, 1], [-11, 0, 1], [11, 0, 1], [11, 10, 1]], { fill: '#f0c07a', shade: '#c98f4a', s: [-3, -3], w: 2 }); g.shape([[-13, 2], [-10, -5], [0, -7], [10, -5], [13, 2], [7, 5], [3, 2], [-3, 5], [-8, 2]], { fill: '#ff9db4', shade: '#d9607f', s: [-2, -2], w: 2 }); g.shape(ell(0, -9.5, 3.6, 3.6), { fill: RD, shade: RDD, s: [-1, -1], w: 1.8 }); g.stroke([[-13.5, 0], [-12, -9], [-7, -14]], 2.6, '#ffffff', 0.8, 0.5); g.shape(ell(0, -23.5, 4, 3.6), { fill: G, shade: GD, s: [-1, -1], w: 2.2 }); },
  play: g => g.shape([[-13, -19, 1], [18, 0, 1], [-13, 19, 1]], { fill: CR, shade: CRD, s: [-4, -5], w: 3.2 }),
  pause: g => { g.shape(box(-15, -17, 11, 34), { fill: CR, shade: CRD, s: [-3, -4], w: 3 }); g.shape(box(5, -17, 11, 34), { fill: CR, shade: CRD, s: [-3, -4], w: 3 }); },
  fast1: g => g.shape([[-9, -16, 1], [16, 0, 1], [-9, 16, 1]], { fill: CR, shade: CRD, s: [-3, -4], w: 3 }),
  fast2: g => { for (const x of [-16, 3]) g.shape([[x, -15, 1], [x + 17, 0, 1], [x, 15, 1]], { fill: G, shade: GD, s: [-3, -4], w: 2.8 }); },
  fast5: g => { for (const x of [-25, -13]) g.shape([[x, -12, 1], [x + 12, 0, 1], [x, 12, 1]], { fill: '#c9a6ff', shade: LID, s: [-2, -3], w: 2.4 }); g.shape([[8, -23, 1], [22, -23, 1], [14, -7, 1], [25, -7, 1], [1, 23, 1], [7, 2, 1], [-3, 2, 1]], { fill: G, shade: GD, s: [-3, -4], w: 2.8 }); },
  fast3: g => { for (const x of [-22, -7, 8]) g.shape([[x, -14, 1], [x + 14, 0, 1], [x, 14, 1]], { fill: '#ff8a5a', shade: '#cf4f2c', s: [-3, -4], w: 2.6 }); },
  gear: g => { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * P2; for (const [d, r] of [[-0.24, 14], [-0.17, 21], [0.17, 21], [0.24, 14]]) p.push([cos(a + d) * r, sin(a + d) * r, 1]); } g.shape(p, { fill: GY, shade: GYD, s: [-4, -5], w: 2.6 }); g.shape(ell(0, 0, 6.5, 6.5), { fill: INK, w: 1 }); },
  book: g => { g.shape([[-23, -13, 1], [0, -8, 1], [23, -13, 1], [23, 14, 1], [0, 19, 1], [-23, 14, 1]], { fill: RD, shade: RDD, s: [0, -4], w: 2.8 }); g.shape([[-19, -16, 1], [-8, -17], [0, -10, 1], [0, 14, 1], [-9, 9], [-19, 10, 1]], { fill: CR, shade: CRD, s: [4, 0], w: 2 }); g.shape([[19, -16, 1], [8, -17], [0, -10, 1], [0, 14, 1], [9, 9], [19, 10, 1]], { fill: CR, shade: CRD, s: [4, 0], w: 2 }); for (const y of [-9, -3, 3]) { g.stroke([[-15, y], [-5, y + 2]], 1.8, GYD, 0.4, 0.4); g.stroke([[5, y + 2], [15, y]], 1.8, GYD, 0.4, 0.4); } },
  cup: g => { g.stroke([[-13, -14], [-24, -13], [-20, 1], [-9, 4]], 4.6, INK, 0.8, 0.8); g.stroke([[13, -14], [24, -13], [20, 1], [9, 4]], 4.6, INK, 0.8, 0.8); g.shape([[-15, -20, 1], [15, -20, 1], [13, -2], [4, 8], [4, 13, 1], [11, 20, 1], [-11, 20, 1], [-4, 13, 1], [-4, 8], [-13, -2]], { fill: G, shade: GD, s: [-5, -3], w: 2.8 }); star(g, 0, -8, 7, '#fff6df'); },
  house: g => { g.shape([[-3, 24, 1], [-6, 2, 1], [6, 2, 1], [4, 24, 1]], { fill: BR, shade: BRD, s: [-3, 0], w: 2.4 }); g.shape(ell(-12, -4, 14, 11), { fill: GR, shade: GRD, s: [-3, -5], w: 2.4 }); g.shape(ell(12, -5, 14, 12), { fill: GR, shade: GRD, s: [-3, -5], w: 2.4 }); g.shape(box(-12, -12, 24, 18), { fill: '#e8b06a', shade: '#b97a3e', s: [-4, -4], w: 2.6 }); g.shape([[-17, -10, 1], [0, -26, 1], [17, -10, 1]], { fill: RD, shade: RDD, s: [-3, -4], w: 2.8 }); g.shape([[-4, 6, 1], [-4, -4], [0, -7], [4, -4], [4, 6, 1]], { fill: INK, w: 1 }); },
  hut: g => { g.shape([[-13, 0, 1], [13, 0, 1], [13, 12], [0, 18], [-13, 12]], { fill: BLD, shade: '#1d4a78', s: [-4, -3], w: 2.6 }); g.shape([[-25, -5, 1], [0, -17, 1], [25, -5, 1], [0, 8, 1]], { fill: BL, shade: BLD, s: [-3, -3], hi: '#8fd0f2', h: [4, 3], w: 2.8 }); g.stroke([[0, -5], [16, -1], [19, 6], [19, 14]], 4.4, INK, 0.8, 0.8); g.stroke([[0, -5], [16, -1], [19, 6], [19, 14]], 1.9, G, 0.8, 0.8); g.shape([[16, 12], [22, 12], [23, 22, 1], [15, 22, 1]], { fill: G, shade: GD, s: [-2, -2], w: 2 }); g.shape(ell(0, -5, 2.8, 2.2), { fill: G, w: 1.4 }); },
  duo: g => { for (const [x, c, d] of [[8, BL, BLD], [-8, RD, RDD]]) { g.shape([[x - 14, 22, 1], [x - 12, 6], [x, 1], [x + 12, 6], [x + 14, 22, 1]], { fill: c, shade: d, s: [-4, -3], w: 2.8 }); g.shape(ell(x, -9, 9.5, 10), { fill: '#f3c79a', shade: '#c98f5e', s: [-3, -3], w: 2.6 }); } },
  solo: g => { g.shape([[-18, 22, 1], [-15, 6], [0, 0], [15, 6], [18, 22, 1]], { fill: GR, shade: GRD, s: [-5, -3], w: 2.8 }); g.shape(ell(0, -10, 11, 11.5), { fill: '#f3c79a', shade: '#c98f5e', s: [-3, -3], w: 2.8 }); },
  back: g => g.shape([[-20, 0, 1], [0, -18, 1], [0, -7, 1], [19, -7, 1], [19, 7, 1], [0, 7, 1], [0, 18, 1]], { fill: CR, shade: CRD, s: [-3, -4], w: 3 }),
  x: g => g.shape(rot([[-5, -19, 1], [5, -19, 1], [5, -5, 1], [19, -5, 1], [19, 5, 1], [5, 5, 1], [5, 19, 1], [-5, 19, 1], [-5, 5, 1], [-19, 5, 1], [-19, -5, 1], [-5, -5, 1]], PI / 4), { fill: CR, shade: CRD, s: [-3, -3], w: 2.8 }),
  ok: g => g.shape([[-19, 1, 1], [-11, -7, 1], [-4, 1, 1], [12, -17, 1], [20, -9, 1], [-4, 17, 1]], { fill: CR, shade: CRD, s: [-2, -4], w: 3 }),
  lock: g => { g.stroke([[-9, 0], [-9, -13], [0, -20], [9, -13], [9, 0]], 6.4, INK, 1, 1); g.stroke([[-9, 0], [-9, -13], [0, -20], [9, -13], [9, 0]], 2.6, GY, 1, 1); g.shape(box(-16, -4, 32, 25), { fill: G, shade: GD, s: [-4, -5], w: 2.8 }); g.shape(ell(0, 6, 4, 4), { fill: INK, w: 1 }); g.stroke([[0, 7], [0, 14]], 4, INK, 1, 0.8); },
  star: g => star(g, 0, 1, 21, G),
  lupe: g => { lupe(g); g.stroke([[-5, -13], [-5, 3]], 4.6, INK, 1, 1); g.stroke([[-13, -5], [3, -5]], 4.6, INK, 1, 1); },
  lupew: g => { lupe(g); g.stroke([[-13, -5], [3, -5]], 4.6, INK, 1, 1); },
  sound: g => { g.shape([[-21, -7, 1], [-11, -7, 1], [1, -18, 1], [1, 18, 1], [-11, 7, 1], [-21, 7, 1]], { fill: CR, shade: CRD, s: [-3, -4], w: 2.8 }); g.stroke([[8, -8], [12, 0], [8, 8]], 4, INK, 0.7, 0.7); g.stroke([[15, -14], [21, 0], [15, 14]], 4, INK, 0.7, 0.7); },
  music: g => { g.stroke([[-8, 12], [-8, -16], [14, -21], [14, 7]], 5, INK, 1, 1); g.stroke([[-8, -12], [14, -17]], 6, INK, 1, 1); g.shape(ell(-13, 13, 8, 6.4, -0.3), { fill: LI, shade: LID, s: [-2, -2], w: 2.6 }); g.shape(ell(9, 8, 8, 6.4, -0.3), { fill: LI, shade: LID, s: [-2, -2], w: 2.6 }); },
  ping: g => { g.shape([[-7, -22, 1], [7, -22, 1], [7, -2, 1], [16, -2, 1], [0, 17, 1], [-16, -2, 1], [-7, -2, 1]], { fill: G, shade: GD, s: [-4, -3], w: 2.8 }); g.stroke([[-18, 14], [-10, 21], [10, 21], [18, 14]], 3, INK, 0.3, 0.3); },
  gift: g => { g.shape(box(-17, -4, 34, 25), { fill: RD, shade: RDD, s: [-4, -5], w: 2.8 }); g.shape(box(-20, -12, 40, 10), { fill: '#ff7d84', shade: RDD, s: [-3, -4], w: 2.6 }); g.shape(box(-4, -12, 8, 33), { fill: G, shade: GD, s: [-2, 0], w: 2 }); g.shape(ell(-8, -18, 8, 5, 0.5), { fill: G, shade: GD, s: [-2, -2], w: 2.2 }); g.shape(ell(8, -18, 8, 5, -0.5), { fill: G, shade: GD, s: [-2, -2], w: 2.2 }); },
  sell: g => { g.shape([[-20, -4, 1], [2, -20, 1], [20, -18, 1], [21, 1, 1], [3, 19, 1]], { fill: G, shade: GD, s: [-3, -5], w: 2.8 }); g.shape(ell(12, -10, 4, 4), { fill: PAPER, w: 2.4 }); g.stroke([[-6, 2], [5, 9]], 2.6, INK, 0.5, 0.5); g.stroke([[-1, -5], [10, 3]], 2.6, INK, 0.5, 0.5); },
  fuse: g => { g.shape([[-20, -6], [-17, 12], [0, 21], [17, 12], [20, -6], [0, -2]], { fill: '#574a6e', shade: '#382c4d', s: [-5, -5], w: 2.8 }); g.shape(ell(0, -6, 20, 6), { fill: LI, shade: '#d7c2ff', s: [0, 4], w: 2.6 }); g.shape(ell(-7, -14, 5, 5), { fill: LI, shade: LID, s: [-1, -2], w: 2 }); g.shape(ell(5, -20, 4, 4), { fill: LI, shade: LID, s: [-1, -1], w: 2 }); star(g, 12, -13, 5.5, G); },
  target: g => { g.shape(ell(0, 0, 21, 21, 0, 16), { fill: RD, shade: RDD, s: [-4, -4], w: 2.8 }); g.shape(ell(0, 0, 14, 14, 0, 14), { fill: CR, w: 2 }); g.shape(ell(0, 0, 7, 7), { fill: RD, w: 2 }); },
  leaf: g => BIT.blatt && g.shape([[-18, 14, 1], [-15, -8], [2, -19], [19, -17, 1], [18, 2], [5, 14]], { fill: GR, shade: GRD, s: [-4, -5], w: 2.8 }) && g.stroke([[-17, 13], [-2, 0], [12, -11]], 2.4, GRD, 0.6, 0.2),
  berry: g => { g.stroke([[2, -10], [4, -20], [10, -23]], 3.4, INK, 0.7, 0.4); g.shape(ell(0, 4, 15, 15, 0, 14), { fill: RD, shade: RDD, s: [-4, -5], hi: '#ff8c92', h: [6, 6], w: 2.8 }); g.shape([[1, -11], [-9, -16], [-13, -9], [-4, -7]], { fill: GR, shade: GRD, s: [-2, -2], w: 2.2 }); },
  // Picknick-Pass: Beeren und Picknickkorb
  beere: g => { g.shape([[-3, -13], [-16, -21], [-22, -12], [-9, -6]], { fill: GR, shade: GRD, s: [-2, -3], w: 2.4 }); for (const [x, y, r] of [[9, -6, 11.5], [-9, 5, 12.5], [9, 11, 11.5]]) { g.shape(ell(x, y, r, r, 0, 14), { fill: '#7a5fd0', shade: '#4a3594', s: [-3, -4], hi: '#b9a2f5', h: [4, 4], w: 2.6 }); g.shape(ell(x + 1, y - 1, 3.4, 3.2), { fill: '#3c2a7d', line: 0 }); } },
  korb: g => { g.stroke([[-17, -2], [-14, -17], [0, -23], [14, -17], [17, -2]], 7.6, INK, 1, 1); g.stroke([[-17, -2], [-14, -17], [0, -23], [14, -17], [17, -2]], 3.2, '#c98a4a', 1, 1); g.shape([[-20, -1, 1], [20, -1, 1], [16, 21, 1], [-16, 21, 1]], { fill: '#d9a05a', shade: '#a06a3e', s: [-4, -4], w: 2.8 }); for (const x of [-9, 1, 11]) g.stroke([[x, 5], [x - 1, 19]], 2, BRD, 0.4, 0.4); g.stroke([[-17, 12], [16, 12]], 2, BRD, 0.4, 0.4); g.shape([[-23, -6, 1], [23, -6, 1], [23, 2, 1], [13, 8, 1], [4, 2, 1], [-5, 8, 1], [-14, 2, 1], [-23, 5, 1]], { fill: RD, shade: RDD, s: [-2, -3], w: 2.6 }); for (const x of [-15, -1, 13]) g.shape(box(x - 2.5, -4, 5, 5), { fill: CR, line: 0 }); },
  // Belohnung im Pass: Übungsheft
  heft: g => { g.shape([[-15, -21, 1], [16, -21, 1], [16, 21, 1], [-15, 21, 1]], { fill: '#58b6a8', shade: '#2f7d74', s: [-4, -4], w: 2.8 }); g.shape(box(-7, -14, 19, 12), { fill: CR, shade: CRD, s: [-2, -2], w: 2 }); g.stroke([[-3, -10], [8, -10]], 2, INK, 0.4, 0.4); g.stroke([[-3, -6], [5, -6]], 2, INK, 0.4, 0.4); for (const y of [-14, -5, 4, 13]) { g.stroke([[-20, y], [-11, y]], 4.4, INK, 1, 1); g.stroke([[-19, y], [-12, y]], 1.8, GY, 1, 1); } star(g, 3, 10, 7, G); },
  camo: g => { g.shape([[-20, 8, 1], [-21, -4], [-10, -17], [10, -17], [21, -4], [20, 8, 1], [10, 12], [0, 6], [-10, 12]], { fill: '#6d8f4a', shade: '#46632f', s: [-4, -5], w: 2.8 }); for (const x of [-9, 9]) { g.shape(ell(x, -1, 6, 5), { fill: CR, w: 2 }); g.dot(x, -1, 2.4); } },
  regen: g => g.shape([[-6, -18, 1], [6, -18, 1], [6, -6, 1], [18, -6, 1], [18, 6, 1], [6, 6, 1], [6, 18, 1], [-6, 18, 1], [-6, 6, 1], [-18, 6, 1], [-18, -6, 1], [-6, -6, 1]], { fill: '#ff8fc0', shade: '#c94f8a', s: [-3, -4], w: 2.8 }),
  crust: g => { g.shape([[-18, 12, 1], [-19, -8, 1], [-6, -19, 1], [12, -17, 1], [20, -3, 1], [15, 15, 1], [-2, 20, 1]], { fill: '#e8a44a', shade: '#a9641e', s: [-5, -5], hi: '#ffd694', h: [5, 5], w: 2.8 }); g.stroke([[-8, -8], [0, 0], [-3, 10]], 2.2, '#8a4a14', 0.3, 0.3); },
  clock: g => { g.shape(ell(0, 2, 19, 19, 0, 16), { fill: CR, shade: CRD, s: [-4, -4], w: 3 }); g.stroke([[0, 2], [0, -9]], 3.4, INK, 0.9, 0.6); g.stroke([[0, 2], [8, 6]], 3.4, INK, 0.9, 0.6); },
  share: g => { g.stroke([[-12, 0], [12, -13]], 4, INK, 1, 1); g.stroke([[-12, 0], [12, 13]], 4, INK, 1, 1); for (const [x, y] of [[-13, 0], [13, -13], [13, 13]]) g.shape(ell(x, y, 8, 8), { fill: BL, shade: BLD, s: [-2, -3], w: 2.6 }); },
  skull: g => { g.shape([[-17, 2], [-15, -14], [0, -21], [15, -14], [17, 2], [9, 8, 1], [9, 18, 1], [-9, 18, 1], [-9, 8, 1]], { fill: CR, shade: CRD, s: [-4, -5], w: 2.8 }); g.shape(ell(-7, -3, 4.6, 5.4), { fill: INK, w: 1 }); g.shape(ell(7, -3, 4.6, 5.4), { fill: INK, w: 1 }); g.stroke([[-3, 12], [-3, 18]], 2, INK, 0.8, 0.8); g.stroke([[3, 12], [3, 18]], 2, INK, 0.8, 0.8); },
  chart: g => { for (const [x, h, c, d] of [[-18, 16, GR, GRD], [-5, 28, G, GD], [8, 38, RD, RDD]]) g.shape(box(x, 20 - h, 11, h), { fill: c, shade: d, s: [-3, -3], w: 2.6 }); },
  bolt: g => g.shape([[4, -23, 1], [-14, 3, 1], [-3, 4, 1], [-7, 22, 1], [14, -6, 1], [3, -7, 1]], { fill: G, shade: GD, s: [-3, -3], w: 2.8 }),
  wolke: g => { g.shape([[-15, 15], [-23, 8], [-20, -2], [-12, -5], [-6, -16], [6, -17], [13, -7], [21, -3], [23, 8], [15, 15], [0, 16]], { fill: '#eef6fb', shade: '#b7d3e6', s: [-4, -5], w: 2.8 }); g.stroke([[0, 11], [0, -5]], 5.5, BLD, 1, 1); g.stroke([[-7, 1], [0, -6], [7, 1]], 5.5, BLD, 1, 1); },
  wolkeok: g => { g.shape([[-15, 15], [-23, 8], [-20, -2], [-12, -5], [-6, -16], [6, -17], [13, -7], [21, -3], [23, 8], [15, 15], [0, 16]], { fill: '#eef6fb', shade: '#b7d3e6', s: [-4, -5], w: 2.8 }); g.stroke([[-9, 2], [-2, 9], [10, -5]], 6, GRD, 1, 1); },
  save: g => { g.shape([[-18, -18, 1], [12, -18, 1], [19, -11, 1], [19, 18, 1], [-18, 18, 1]], { fill: BL, shade: BLD, s: [-4, -4], w: 2.8 }); g.shape(box(-9, -18, 18, 12), { fill: CR, w: 2 }); g.shape(box(-11, 1, 22, 17), { fill: CR, shade: CRD, s: [-2, -3], w: 2 }); },
  bronze: medal('#d98f55', '#9c5a2c', '#ffd9b0'), silber: medal('#d5dbe6', '#98a2b8', '#ffffff'), gold: medal('#ffc83d', '#d98a1c', '#fff3c0'), kristall: medal('#b8a0ff', '#6d4ea6', '#eafcff'),
  mondstein: g => { medal('#5f78f0', '#2e3a9c', '#c9d6ff')(g); g.shape(ell(0, 8, 11.5, 11.5, 0, 14), { fill: '#33409f', line: 0 }); g.shape(sichel(-1, 8, 9.5), { fill: '#ffeeb0', shade: '#e8b95a', s: [-1.5, -2], w: 1.8 }); star(g, 6, 4, 3.6, CR); },
  // finstere Runde der Kuchendämmerung
  nacht: g => { g.shape(sichel(-2, 0, 21), { fill: '#c9c4ff', shade: '#8a7be0', s: [-4, -5], hi: '#f1efff', h: [4, 4], w: 3 }); star(g, 13, -9, 7, G); star(g, 16, 9, 4.6, CR); },
  // Geheimnisse: Zwei Augen lugen aus dem Busch
  geheim: g => { const l = [[-13, -5, 9], [-2, -13, 10], [11, -8, 9.5], [-18, 8, 8], [18, 6, 8]]; for (const [x, y, r] of l) g.shape(ell(x, y, r, r, 0, 12), { fill: '#6fb545', shade: '#3c7a30', s: [-2, -3], w: 2.8 }); g.shape([[-24, 20, 1], [-24, 9], [-13, 3], [0, 0], [13, 3], [24, 9], [24, 20, 1]], { fill: '#6fb545', shade: '#3c7a30', s: [0, -4], w: 0 }); g.stroke([[-24, 20], [24, 20]], 2.8, INK); g.shape(ell(0, 5, 15, 7.6, 0, 16), { fill: '#1f3320', w: 1.6 }); for (const x of [-6.6, 6.6]) { g.shape(ell(x, 5, 5.2, 5.8, 0, 12), { fill: '#fffdf2', w: 1.4 }); g.dot(x + 1.2, 5.8, 2.6, INK); g.dot(x + 0.2, 4.2, 0.9, '#fff'); } for (const [x, y] of [[-13, -8], [10, -12], [19, 14]]) { g.dot(x, y, 3.3, INK); g.dot(x, y, 2.1, RD); } },
  // Spielersuche: Fernglas
  suche: g => { for (const x of [-1, 1]) { g.shape([[x * 3, -15, 1], [x * 13, -15, 1], [x * 19, 6, 1], [x * 3, 6, 1]], { fill: BL, shade: BLD, s: [-3, -4], w: 2.8 }); g.shape(box(Math.min(x * 4, x * 12), -21, 8, 7), { fill: G, shade: GD, s: [-2, -2], w: 2.4 }); g.shape(ell(x * 11.5, 10, 10.5, 10.5, 0, 14), { fill: BLD, w: 2.8 }); g.shape(ell(x * 11.5, 10, 6.4, 6.4, 0, 12), { fill: '#d9f2fb', shade: '#9cc8e0', s: [-2, -2], w: 2 }); } g.shape(box(-4, -7, 8, 9), { fill: G, shade: GD, s: [-2, -2], w: 2.4 }); },
  keine: g => { g.c.globalAlpha = 0.32; g.shape(ell(0, 8, 16, 16, 0, 16), { fill: '#b9a98c', line: 0 }); g.c.globalAlpha = 1; },
  // Kategorien der Türme
  alle: g => { for (const [x, y, c, d] of [[-20, -20, RD, RDD], [2, -21, G, GD], [-21, 2, GR, GRD], [1, 1, BL, BLD]]) g.shape(box(x, y, 19, 19), { fill: c, shade: d, s: [-3, -4], w: 2.8 }); },
  knall: g => { const z = (n, a, b, w) => Array.from({ length: n * 2 }, (_, i) => { const t = (i + w) / (n * 2) * P2, r = (i % 2 ? b : a) * (1 + 0.09 * sin(i * 2.7)); return [cos(t) * r, sin(t) * r, 1]; }); g.shape(z(9, 23, 13.5, 0.3), { fill: '#ff8a5a', shade: '#cf4f2c', s: [-4, -5], w: 2.8 }); g.shape(z(8, 13.5, 7.5, 0.8), { fill: G, w: 1.8 }); g.shape(ell(0, 0, 4.6, 4.6), { fill: CR, line: 0 }); },
  weg: g => { g.shape(ell(0, 1, 23, 22, 0, 18), { fill: GR, shade: GRD, s: [-4, -5], w: 2.8 }); g.shape([[-15, 17, 1], [-13, 8], [2, 3], [3, -2], [-7, -7], [-5, -20, 1], [3, -20, 1], [3, -12], [14, -5], [13, 7], [1, 12], [1, 22, 1], [-8, 21, 1]], { fill: '#f6dca6', shade: '#cfa35c', s: [-2, -3], w: 2.4 }); },
  schnecke: g => { g.shape([[-24, 19, 1], [-23, 10], [-15, 9], [-18, -4], [-14, -12], [-8, -9], [-7, 4], [2, 11], [20, 12], [26, 19, 1]], { fill: '#f3d79a', shade: '#cfa35c', s: [-2, -4], w: 2.8 }); g.stroke([[-16, -10], [-21, -20]], 3, INK, 0.8, 0.9); g.stroke([[-12, -11], [-10, -21]], 3, INK, 0.8, 0.9); g.shape(ell(8, -1, 15.5, 14.5, 0, 16), { fill: LI, shade: LID, s: [-4, -5], w: 2.8 }); g.stroke([[18, 5], [8, 8], [0, 0], [7, -8], [14, -2], [9, 2], [7, -1]], 3, LID, 0.7, 0.4); },
  // Computer-Mitspieler: Blechkopf mit Antenne
  blech: g => { g.stroke([[0, -12], [1, -20]], 4.6, INK, 1, 1); g.shape(ell(1, -21, 4.6, 4.6), { fill: RD, shade: RDD, s: [-1, -2], w: 2.2 }); for (const x of [-1, 1]) g.shape([[x * 17, -3, 1], [x * 24, -5, 1], [x * 24, 9, 1], [x * 17, 8, 1]], { fill: G, shade: GD, s: [-2, -3], w: 2.4 }); g.shape([[-15, -12], [0, -14], [15, -12], [19, -7], [19, 13], [14, 20], [0, 22], [-14, 20], [-19, 13], [-19, -7]], { fill: '#bcd0dc', shade: '#7f9bb0', s: [-4, -5], hi: '#e9f4fa', h: [5, 5], w: 3 }); for (const x of [-7.5, 7.5]) { g.shape(ell(x, 0, 5.8, 6.2), { fill: '#fff6df', w: 2.2 }); g.dot(x + 1, 0.5, 2.6); } g.stroke([[-8, 12], [-2, 15], [8, 11]], 2.8, INK, 0.5, 0.5); },
  // Zeichen für den Mitspieler
  e_gut: g => { g.shape([[-20, -2, 1], [-10, -3, 1], [-9, 19, 1], [-20, 19, 1]], { fill: BL, shade: BLD, s: [-3, -3], w: 2.6 }); g.shape([[-8, -1], [1, -10], [3, -22], [10, -20], [9, -6], [19, -6], [21, 0], [19, 6], [18, 12], [14, 18], [-8, 17]], { fill: '#f3c79a', shade: '#c98f5e', s: [-4, -4], w: 2.8 }); for (const y of [0, 7]) g.stroke([[11, y], [18, y]], 2, INK, 0.3, 0.3); },
  e_herz: g => g.shape([[0, 19, 1], [-19, 0], [-17, -15], [-6, -17], [0, -8, 1], [6, -17], [17, -15], [19, 0]], { fill: RD, shade: RDD, s: [-4, -5], hi: '#ff9aa0', h: [6, 5], w: 3 }),
  e_hilfe: g => { g.shape([[-6, -23, 1], [6, -23, 1], [4, 5, 1], [-4, 5, 1]], { fill: '#ff8a5a', shade: '#cf4f2c', s: [-3, -2], w: 3 }); g.shape(ell(0, 15, 6, 6), { fill: '#ff8a5a', shade: '#cf4f2c', s: [-2, -2], w: 3 }); },
  plausch: g => { g.shape([[-2, -20], [14, -21], [23, -13], [21, -2], [12, 3], [15, 11, 1], [4, 4], [-6, 1], [-9, -11]], { fill: '#ffd34d', shade: '#d99a22', s: [-3, -3], w: 2.8 }); g.shape([[-15, -9], [0, -9], [8, -1], [5, 10], [-5, 13], [-14, 13], [-20, 21, 1], [-19, 11], [-24, 4], [-22, -5]], { fill: '#fffaf0', shade: '#d9c9ae', s: [-3, -3], w: 2.8 }); for (const x of [-15, -8, -1]) g.dot(x, 2, 2.1, INK); },
  e_haha: g => face(g, '#5fd34a', '#2f8f2a', q => { q.stroke([[-13, -5], [-8, -9], [-4, -5]], 3, INK, 0.6, 0.6); q.stroke([[4, -5], [8, -9], [13, -5]], 3, INK, 0.6, 0.6); q.shape([[-10, 0, 1], [10, 0, 1], [6, 11], [-6, 11]], { fill: '#8a2140', w: 2.2 }); }),
  e_wow: g => face(g, '#ff7fc8', '#c93a8c', q => { for (const x of [-7, 7]) { q.shape(ell(x, -5, 5.6, 6.6), { fill: '#fff', w: 2 }); q.dot(x, -5, 2.6); } q.shape(ell(0, 8, 4.5, 5.5), { fill: '#8a2140', w: 2.2 }); }),
  e_warte: g => { for (const y of [-21, 17]) g.shape(box(-15, y, 30, 5), { fill: BR, shade: BRD, s: [-2, -2], w: 2.4 }); g.shape([[-11, -16, 1], [11, -16, 1], [2, 0, 1], [11, 17, 1], [-11, 17, 1], [-2, 0, 1]], { fill: '#d9f2fb', shade: '#9cc8e0', s: [-3, 0], w: 2.6 }); g.shape([[-7, 15, 1], [0, 6], [7, 15, 1]], { fill: G, w: 1.6 }); },
};
const cache = new Map();
const url = (k, fn) => { let u = cache.get(k); if (!u) cache.set(k, u = fn().toDataURL('image/png')); return u; };
export const icoURL = k => url('i' + k, () => cutout(60, 60, 30, 30, 2, ICO[k] || ICO.star, 5, 0, { grain: 0.6, w: 2.6 }));

const fit = (fn, bx, s, seed, bd, o) => { const p = piece(fn, bx, s, 400, 400, seed, bd, o); const m = Math.max(p.cv.width, p.cv.height), c = canvas(m, m); c.getContext('2d').drawImage(p.cv, (m - p.cv.width) / 2, m - p.cv.height); return c; };
/** sk = 1: im Skin */
export const heroURL = (k, a = 0, b = 0, es = null, s = 1.5, sk = 0) => url(['h', k, a, b, es, s, sk ? 1 : 0].join(), () => fit(g => figur(g, k, a, b, es, 0, sk), [214, 196, 104, 172], s, 3, 2.8, { grow: es || (a > 3 && b > 3) ? 40 : 0 }));
/** ist das Bild schon gemalt? */
export const heroDa = (k, a = 0, b = 0, es = null, s = 1.5, sk = 0) => cache.has(['h', k, a, b, es, s, sk ? 1 : 0].join());
export const glibURL = (i, s = 1.3) => { const E = ENEMIES[i]; return url('g' + i + s, () => fit(g => GLIB[E.key](g), E.boss ? [240, 230, 120, 140] : [150, 150, 75, 90], E.boss ? s : s * 1.3, i + 2, 2.4, STIFT)); };
/** ein Geheimnis fürs Album, a = 1: die Antwort aufs Antippen */
export const geheimURL = (k, a = 0) => url('G' + k + a, () => fit(g => GEHEIM[k](g, a), [88, 82, 44, 71], 1.9, 3, 0, { saum: 0.9 }));
export const geheimDa = (k, a = 0) => cache.has('G' + k + a);
/** Schildchen für Decken, Platzeffekte und Titel (js/art/monate.js) */
const deckeURL = k => url('D' + k, () => malDecke(k));
const effektURL = k => url('E' + k, () => fit(g => malEffekt(g, k, q => drop(q, '#7ed04f', '#4c9238')), [130, 130, 65, 65], 1.7, 4, 0));
const titelURL = k => url('T' + k, () => fit(g => malTitel(g, k), [100, 110, 50, 56], 2, 4, 0));
const SCHILD = { d: deckeURL, e: effektURL, t: titelURL };
/** id = Kennung aus der Vitrine: d.<Decke>, e.<Platzeffekt> oder t.<Titel> */
export const schildURL = id => SCHILD[id[0]](id.slice(2)), schildDa = id => cache.has(id[0].toUpperCase() + id.slice(2));
export const bitURL = k => url('b' + k, () => fit(g => (BIT[k] ? BIT[k](g) : SHOT[k].d(g, 0)), [80, 80, 40, 40], 2, 3, 0));
/** Titelschriftzug: handgesetzte Buchstaben, aus denen Glibber tropft */
export function logo() {
  const c = canvas(1120, 420), x = c.getContext('2d'), word = 'GLIBBERALARM', r = rand(12), cols = [['#63cf4d', '#2f8f2a'], ['#ff5d62', '#b8283f'], ['#ffd23f', '#d18a12'], ['#4aa9f2', '#2162b8'], ['#ff86c6', '#c23f88']];
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; let px = 0; const L = [...word].map((ch, i) => { const big = i === 0 || i === 7, fs = big ? 236 : 200; x.font = `900 ${fs}px "Londrina Solid"`; const w = x.measureText(ch).width - 9; const o = { ch, fs, x: px + w / 2, w, a: (r() - 0.5) * 0.13, y: (r() - 0.5) * 16 + (big ? 8 : 0), c: cols[(i * 2 + (i > 6 ? 1 : 0)) % 5] }; px += w; return o; });
  const s = Math.min(1, 1060 / px), draw = (o, fn) => { x.save(); x.translate(560 + (o.x - px / 2) * s, 258 + o.y); x.scale(s, 1); x.rotate(o.a); x.font = `900 ${o.fs}px "Londrina Solid"`; fn(o); x.restore(); };
  const drips = L.map(o => [0, 1].map(() => ({ x: (r() - 0.5) * o.w * 0.5, l: 18 + r() * 44, w: 8 + r() * 7 })));
  const drip = (o, i, g) => drips[i].forEach(d => { x.beginPath(); x.moveTo(d.x - d.w - g, -14); x.lineTo(d.x - d.w * 0.6 - g, d.l - d.w * 0.4); x.arc(d.x, d.l, d.w * 0.86 + g, PI, 0, true); x.lineTo(d.x + d.w + g, -14); x.closePath(); x.fill(); });
  for (const [col, w, dx, dy] of [[INK, 44, 7, 12], [PAPER, 38, 0, 0], [INK, 22, 0, 0]]) L.forEach((o, i) => draw(o, () => { x.strokeStyle = x.fillStyle = col; x.lineWidth = w; x.translate(dx, dy); x.strokeText(o.ch, 0, 0); drip(o, i, w / 2 - (w === 22 ? 3 : 1)); }));
  L.forEach((o, i) => draw(o, () => { x.fillStyle = o.c[0]; x.fillText(o.ch, 0, 0); drip(o, i, 0); x.save(); x.globalCompositeOperation = 'source-atop'; x.restore(); }));
  // Schatten- und Lichtkante je Buchstabe
  L.forEach((o, i) => { const t = canvas(300, 360), y = t.getContext('2d'); y.translate(150, 250); y.font = `900 ${o.fs}px "Londrina Solid"`; y.textAlign = 'center'; y.fillStyle = o.c[1]; y.fillText(o.ch, 0, 0); y.globalCompositeOperation = 'destination-out'; y.fillText(o.ch, -7, -8); draw(o, () => x.drawImage(t, -150, -250)); const u = canvas(300, 360), z = u.getContext('2d'); z.translate(150, 250); z.font = y.font; z.textAlign = 'center'; z.fillStyle = 'rgba(255,255,255,.75)'; z.fillText(o.ch, 0, 0); z.globalCompositeOperation = 'destination-out'; z.fillStyle = '#000'; z.fillText(o.ch, 4, 6); draw(o, () => x.drawImage(u, -150, -250)); });
  addGrain(x, 1120, 420, 0.7); return c;
}
export const logoURL = () => url('logo', logo);

// ---------- Rahmen: 9-teilige Papierschilder mit wackliger Tuschekante ----------
function wob(w, h, m, r, seed, amp) { // Rechteck mit leicht unruhiger Kante, an den Kachelgrenzen nahtlos
  const p = [], q = rand(seed), k = () => (q() - 0.5) * 2 * amp, edge = (x0, y0, x1, y1, nx, ny) => { const n = 9; for (let i = 0; i <= n; i++) { const t = i / n, a = i === 0 || i === n || i === 1 || i === n - 1 ? 0 : k(); p.push([x0 + (x1 - x0) * t + nx * a, y0 + (y1 - y0) * t + ny * a]); } }, arc = (cx, cy, a) => { for (let i = 1; i < 6; i++) { const t = a + i / 6 * PI / 2, z = r + k() * 0.6; p.push([cx + cos(t) * z, cy + sin(t) * z]); } };
  edge(m + r, m, w - m - r, m, 0, 1); arc(w - m - r, m + r, -PI / 2); edge(w - m, m + r, w - m, h - m - r, 1, 0); arc(w - m - r, h - m - r, 0); edge(w - m - r, h - m, m + r, h - m, 0, 1); arc(m + r, h - m - r, PI / 2); edge(m, h - m - r, m, m + r, 1, 0); arc(m + r, m + r, PI); return p;
}
const poly = (x, p, dx = 0, dy = 0) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0] + dx, q[1] + dy) : x.moveTo(q[0] + dx, q[1] + dy)); x.closePath(); };
/** o: fill, shade (untere Kante), hi (obere Kante), r, line, drop (Schlagschatten), rand (heller Papierrand) */
export function panel(o) {
  const N = 192, c = canvas(N, N), x = c.getContext('2d'), m = o.m || 9, p = wob(N, N, m, o.r || 20, o.seed || 3, o.amp === undefined ? 1.5 : o.amp), ln = o.line === undefined ? 5 : o.line;
  if (o.drop) { x.fillStyle = 'rgba(43,29,58,.34)'; poly(x, p, o.drop * 0.6, o.drop); x.fill(); }
  if (o.rand) { x.lineJoin = 'round'; x.strokeStyle = PAPER; x.lineWidth = ln + o.rand * 2; poly(x, p); x.stroke(); }
  x.save(); poly(x, p); x.fillStyle = o.fill; x.fill(); x.clip();
  if (o.shade) { x.fillStyle = o.shade; x.beginPath(); x.rect(0, 0, N, N); p.forEach((q, i) => i ? x.lineTo(q[0] - 1, q[1] - (o.sh || 9)) : x.moveTo(q[0] - 1, q[1] - (o.sh || 9))); x.closePath(); x.fill('evenodd'); }
  if (o.hi) { x.strokeStyle = o.hi; x.lineWidth = 7; poly(x, p, 2, 4.5); x.save(); x.globalAlpha = 0.9; x.beginPath(); x.rect(0, 0, N, m + 22); x.clip(); poly(x, p, 0, 5); x.stroke(); x.restore(); }
  x.restore(); addGrain(x, N, N, o.grain || 0.55);
  if (ln) { x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = ln; poly(x, p); x.stroke(); x.lineWidth = ln * 0.55; poly(x, p.map((q, i) => [q[0] + (q[0] > N / 2 ? 0.8 : 0.2), q[1] + (q[1] > N / 2 ? 1.1 : 0)])); x.stroke(); }
  return c;
}
const BTN = { gelb: ['#ffc93f', '#e0931f', '#ffe797'], gruen: ['#7ccc52', '#4c9636', '#b9ec8e'], rot: ['#ea5f63', '#b43a4d', '#ffa3a0'], blau: ['#52aee0', '#2d7ab4', '#a5dcf7'], lila: ['#a583dc', '#7350ae', '#d4bdf8'], grau: ['#cbbfae', '#a19280', '#e8dfd0'], holz: ['#b97b48', '#875230', '#dba671'] };
/** legt alle Rahmenbilder als CSS-Variablen ab */
export function frames() {
  const st = document.documentElement.style, set = (n, o) => { st.setProperty('--' + n, `url(${panel(o).toDataURL('image/png')})`); st.setProperty('--c-' + n, o.fill); };
  set('f-papier', { fill: '#fbf0d8', shade: '#ead6ac', r: 22, drop: 6, seed: 4, m: 10, sh: 7 });
  set('f-karte', { fill: '#fffaf0', shade: '#ecdcb8', r: 16, seed: 9, m: 7, line: 4, sh: 6 });
  set('f-karteg', { fill: '#ffe9a6', shade: '#ecc45c', r: 16, seed: 9, m: 7, line: 4, sh: 6 });
  set('f-kartex', { fill: '#d9cdb8', shade: '#bfb097', r: 16, seed: 11, m: 7, line: 4, sh: 6 });
  set('f-dunkel', { fill: '#3b2a4c', shade: '#2b1d3a', r: 18, seed: 5, m: 7, line: 4, sh: 5, grain: 0.35 });
  set('f-feld', { fill: '#f1e2c0', shade: '#dcc79b', r: 12, seed: 6, m: 6, line: 3.4, sh: -6, amp: 0.8 });
  set('f-tafel', { fill: '#c98a52', shade: '#8d5833', hi: '#e6b27a', r: 18, seed: 13, m: 8, line: 5, sh: 10, drop: 5 });
  for (const k in BTN) { const [f, s, h] = BTN[k]; set('b-' + k, { fill: f, shade: s, hi: h, r: 24, seed: 21, m: 9, line: 5, sh: 13, drop: 5 }); }
}
