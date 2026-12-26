import { ell, INK } from './ink.js';
import { HERO, star, bee, bumer, glove, lupe, wetter, bunt, klunker, stecker } from './heroes.js';
import { HEADJ, BODYP } from './pose.js';
// Verkleidungen fürs Verschmelzen: jede Essenz bringt ein Teil hinter und eines vor der Figur mit.
// Ankerpunkte je Träger: h = Oberkopf [x,y,Größe], e = Augenhöhe [x,y,Größe], b = Rücken [x,y,Größe], n = Hals/Brust [x,y,Größe]
export const ANCHOR = {
  igel: { h: [2, -50, 0.85], hb: [0, -66, 0.85], e: [20, -32, 0.72], b: [-8, -36, 1.25], n: [8, -12, 0.8] },
  baer: { h: [1, -94, 1.1], e: [8, -78, 1.15], b: [0, -44, 1.25], n: [3, -54, 1.2] },
  stinktier: { h: [2, -77, 0.9], e: [7, -59, 1], b: [0, -30, 1], n: [3, -40, 0.85] },
  hoernchen: { h: [3, -76, 0.95], e: [7, -61, 1], b: [0, -28, 1], n: [3, -39, 0.85] },
  eule: { h: [0, -84, 1.1], e: [1, -65, 1.2], b: [0, -40, 1.2], n: [0, -46, 1.1] },
  hase: { h: [2, -78, 0.95], e: [5, -60, 1], b: [0, -26, 1], n: [3, -38, 0.95] },
  biber: { h: [1, -84, 1.1], e: [8, -68, 1.15], b: [0, -34, 1.15], n: [2, -44, 1.1] },
  bienen: { h: [0, -88, 0.9], e: [0, -55, 1.05], b: [0, -46, 1.3], n: [0, -16, 1.3] },
  maulwurf: { h: [0, -82, 1.1], e: [6, -51, 1.1], b: [0, -34, 1.2], n: [2, -22, 1.15] },
  fuchs: { h: [2, -86, 1.1], e: [8, -66, 1], b: [0, -30, 1], n: [2, -44, 0.9] },
  waschbaer: { h: [2, -80, 1.05], e: [5, -58, 1.1], b: [0, -28, 1], n: [3, -40, 0.95] },
  ente: { h: [24, -86, 0.8], e: [36, -70, 0.8], b: [-10, -46, 0.9], n: [14, -48, 0.8] },
  dachs: { h: [2, -90, 1.05], e: [3, -67, 1.05], b: [0, -40, 1.25], n: [2, -44, 1.05] },
  hirsch: { h: [2, -94, 0.85], e: [3, -72, 0.95], b: [2, -40, 1.2], n: [2, -46, 1.05] },
  hamster: { h: [2, -78, 1.1], e: [1, -58, 1.1], b: [0, -40, 1.25], n: [2, -30, 1.3] },
  krake: { h: [2, -92, 1.05], e: [2, -56, 1.2], b: [2, -50, 1.25], n: [2, -26, 1.15] },
  schaf: { h: [-22, -88, 0.8], e: [-17, -71, 0.6], b: [0, -30, 1], n: [2, -46, 0.7] },
  pilz: { h: [2, -99, 1.1], e: [3, -28, 1], b: [2, -50, 1.2], n: [2, -14, 0.9] },
  kaenguru: { h: [4, -100, 0.95], e: [12, -83, 0.95], b: [-2, -40, 1.1], n: [4, -58, 0.8] },
  spinne: { h: [6, -72, 1], e: [8, -43, 1.05], b: [0, -44, 1.15], n: [6, -20, 1] },
  guertel: { h: [2, -92, 1], e: [12, -71, 0.9], b: [-4, -40, 1.15], n: [4, -50, 0.9] },
  frosch: { h: [2, -102, 1.1], e: [3, -105, 1.3], b: [0, -58, 1.05], n: [2, -68, 1] },
  ameise: { h: [3, -94, 1], e: [5, -75, 1.15], b: [-4, -40, 1.1], n: [2, -46, 0.85] },
  chamaeleon: { h: [10, -98, 0.95], e: [31, -78, 0.95], b: [-6, -42, 1.1], n: [20, -44, 0.85] },
  elster: { h: [4, -97, 0.85], e: [15, -86, 0.85], b: [-4, -42, 1.1], n: [6, -52, 0.8] },
  elefant: { h: [2, -98, 1.15], e: [6, -77, 1.15], b: [0, -44, 1.3], n: [2, -46, 1.15] },
  faultier: { h: [10, -92, 1.05], e: [15, -70, 1.1], b: [0, -46, 1.2], n: [14, -42, 0.95] },
  aal: { h: [16, -106, 0.9], e: [18, -96, 1], b: [0, -52, 1.15], n: [4, -58, 0.8] },
  garde: { h: [19, -76, 1.05], e: [29, -48, 0.95], b: [-6, -46, 1.2], n: [18, -20, 1.1] },
};
for (const k in ANCHOR) { const A = ANCHOR[k]; for (const n of ['h', 'hb', 'e', 'b', 'n']) if (A[n]) { A[n].j = n !== 'b' && n !== 'n' ? HEADJ[k] : null; A[n].p = BODYP[k] || [0, 0]; } }
/** g.schlag: gemalte Figuren rücken im Schlagbild vor (an.s), Hut, Brille und Kragen gehen mit */
const T = (g, an, fn) => { const c = g.c, v = (g.schlag && an.s) || [0, 0]; g.o('body', an.p[0], an.p[1]); if (an.j) g.o(...an.j); c.save(); c.translate(an[0] + v[0], an[1] + v[1]); c.scale(an[2] * (an[3] || 1), an[2]); fn(); c.restore(); if (an.j) g.q(); g.q(); };

const BACK = {
  igel: (g, A) => T(g, A.b, () => { const p = []; for (let i = 0; i < 22; i++) { const a = Math.PI * (0.92 + i / 21 * 1.16), r = i % 2 ? 58 : 42; p.push([Math.cos(a) * r, Math.sin(a) * r * 0.98 + 6, 1]); } g.shape(p, { fill: '#6d4630', shade: '#4a2b26', s: [5, -8], w: 3 }); }),
  stinktier: (g, A) => T(g, A.b, () => { g.shape([[8, 26], [-18, 26], [-40, 8], [-46, -22], [-36, -50], [-14, -60], [-6, -46], [-20, -34], [-24, -8], [-8, 8], [10, 12]], { fill: '#3d3550', shade: '#231b36', s: [6, -4], w: 3 }); g.stroke([[-6, 18], [-28, 4], [-33, -20], [-24, -44]], 8, '#fff6e4', 0.3, 0.3); }),
  hoernchen: (g, A) => T(g, A.b, () => { g.shape([[6, 28], [-18, 28], [-42, 10], [-50, -20], [-40, -50], [-18, -60], [-2, -50], [-6, -36], [-18, -42], [-22, -30], [-16, -8], [4, 10]], { fill: '#d9632b', shade: '#9a3a20', s: [6, -5], w: 3 }); g.stroke([[-34, 4], [-38, -20], [-26, -46]], 3, '#ffd9a0', 0.2, 0.1); }),
  eule: (g, A) => T(g, A.b, () => { for (const m of [-1, 1]) g.shape([[8 * m, -10], [34 * m, -36], [62 * m, -44, 1], [54 * m, -30], [64 * m, -22, 1], [50 * m, -14], [56 * m, -2, 1], [36 * m, 4], [12 * m, 14]], { fill: '#8c6547', shade: '#57372f', s: [-4, -6], w: 3 }); }),
  biber: (g, A) => T(g, A.b, () => { g.shape([[0, 20], [-24, 8], [-50, 12], [-60, 24], [-48, 34], [-24, 34], [0, 32]], { fill: '#5d3a30', w: 3 }); for (let i = 0; i < 4; i++) g.stroke([[-52 + i * 9, 12], [-46 + i * 9, 32]], 1.8, '#3a2220', 0.5, 0.5); }),
  bienen: (g, A) => T(g, A.b, () => { for (const m of [-1, 1]) { g.shape(ell(34 * m, -26, 24, 12, -0.5 * m), { fill: '#e2f4ff', w: 2.6 }); g.shape(ell(32 * m, -2, 17, 9, 0.3 * m), { fill: '#e2f4ff', w: 2.6 }); } }),
  ente: (g, A) => T(g, A.b, () => { for (const m of [-1, 1]) g.shape([[8 * m, 0], [28 * m, -32], [44 * m, -56, 1], [46 * m, -40], [60 * m, -44, 1], [52 * m, -24], [62 * m, -18, 1], [40 * m, 2], [12 * m, 14]], { fill: '#ffdc5e', shade: '#d99a1e', s: [-4, -6], w: 3 }); }),
  krake: (g, A) => T(g, A.b, () => { for (const m of [-1, 1]) { g.limb([[12 * m, 16], [40 * m, 20], [56 * m, 4], [50 * m, -14]], 10, '#e4597d', { k: 1, t1: 0.35 }); g.limb([[12 * m, 0], [38 * m, -8], [52 * m, -30], [40 * m, -44]], 9, '#e4597d', { k: 1, t1: 0.35 }); } }),
  hirsch: (g, A) => T(g, A.hb || A.h, () => { for (const m of [-1, 1]) { const k = p => g.shape(p.map(([x, y]) => [x * m, y, 1]), { fill: '#b9f2ff', shade: '#5cc0e0', s: [-3, 0], w: 2.4 }); k([[8, 6], [18, -12], [32, -22], [42, -40], [40, -18], [28, -8], [16, 10]]); k([[24, -18], [22, -36], [29, -48], [33, -28], [31, -16]]); k([[36, -22], [50, -28], [60, -22], [48, -14]]); } }),
  kaenguru: (g, A) => T(g, A.b, () => { bumer(g, -34, -30, 25, -0.95, '#efc06a', '#b5783a', '#3f8fd2'); bumer(g, 36, -28, 25, 0.95, '#efc06a', '#b5783a', '#d9483b'); }),
  spinne: (g, A) => T(g, A.b, () => { const SO = ['#e0525a', '#4fa3a5']; for (const m of [-1, 1]) for (const [kx, ky, fx, fy, i] of [[44, -44, 64, -4, 0], [48, -18, 58, 26, 1]]) { const e = [fx * m, fy], q = t => [(kx + (fx - kx) * t) * m, ky + (fy - ky) * t]; g.limb([[10 * m, -4], [kx * m * 0.7, ky * 0.8], [kx * m, ky], q(0.5), e], 7, '#7d5499', { k: 1, t1: 0.7 }); g.limb([q(0.55), q(0.8), e], 6.4, SO[(i + (m > 0 ? 1 : 0)) % 2], { k: 1 }); for (const t of [0.64, 0.82]) { const p = q(t); g.stroke([[p[0] - 4, p[1]], [p[0] + 4, p[1]]], 2.2, '#fff6e4', 1, 1); } } }),
  guertel: (g, A) => T(g, A.b, () => { g.shape([[-34, 30], [-50, 8], [-52, -20], [-36, -46], [0, -58], [36, -46], [52, -20], [50, 8], [34, 30]], { fill: '#b88a5e', shade: '#74482f', s: [-5, -7], w: 3.2, in: q => { for (const y of [-40, -26, -11, 5, 20]) q.stroke([[-60, y + 12], [-30, y], [0, y - 5], [30, y], [60, y + 12]], 3, '#74482f', 1, 1); } }); }),
  chamaeleon: (g, A) => T(g, A.b, () => { const p = [[-8, 26], [-26, 24]]; for (let i = 0; i < 15; i++) { const t = 1.9 + i * 0.5, r = 21 - i * 1.3; p.push([-42 + Math.cos(t) * r, 4 + Math.sin(t) * r]); } g.limb(p, 10, '#5fc46a', { k: 1, t1: 0.35 }); for (let i = 2; i < 13; i++) g.dot(p[i][0], p[i][1], 2.6, bunt(i * 0.13)); }),
  dachs: (g, A) => T(g, A.b, () => { for (const [x, y, r] of [[-40, -30, -0.4], [42, -34, 0.4]]) { g.stroke([[x, y], [x + Math.sin(r) * 6, y - 18]], 4, INK, 1, 1); g.shape([[x + r * 20 - 2, y - 40, 1], [x + 20 * (r > 0 ? 1 : -1), y - 28], [x + r * 6, y - 18, 1]], { fill: r > 0 ? '#d9483b' : '#3f7fae', w: 2.2 }); } }),
  elster: (g, A) => T(g, A.b, () => { for (const [x, y, w, c] of [[-60, 24, 11, '#2b3358'], [-54, 36, 9, '#33407a']]) { g.shape([[-10, 10], [x * 0.6, y * 0.5 + 4 - w], [x - 14, y + 4], [x - 8, y + w], [x * 0.5, y * 0.8 + w], [-8, 24]], { fill: c, shade: '#171a38', s: [2, -4], w: 2.8 }); } g.stroke([[-20, 16], [-44, 22], [-66, 29]], 4, '#3fae9a', 0.4, 0.2); for (const m of [-1, 1]) { g.shape([[10 * m, -14], [30 * m, -34], [56 * m, -46], [58 * m, -26], [48 * m, -6], [24 * m, 10]], { fill: '#33407a', shade: '#171a38', s: [-3 * m, -5], w: 3 }); g.shape([[16 * m, -16], [30 * m, -28], [36 * m, -16], [24 * m, 0]], { fill: '#fff8ea', line: 0 }); g.stroke([[40 * m, -30], [52 * m, -36]], 4, '#3f7fc4', 0.5, 0.2); } }),
  elefant: (g, A) => T(g, A.h, () => { for (const m of [-1, 1]) { g.shape([[8 * m, -4], [26 * m, -16], [48 * m, -10], [57 * m, 10], [50 * m, 30], [34 * m, 36], [16 * m, 26]], { fill: '#93aad0', shade: '#5a6fa3', s: [-4, -5], w: 3 }); g.shape([[20 * m, 0], [32 * m, -6], [45 * m, 0], [49 * m, 12], [42 * m, 24], [28 * m, 24]], { fill: '#f2b3c4', shade: '#cf7f9c', s: [-3, -3], line: 0 }); } }),
  faultier: (g, A) => T(g, A.b, () => { g.shape([[-40, 24], [-46, -14], [-34, -34], [0, -38], [35, -33], [46, -12], [40, 24], [0, 30]], { fill: '#fff6e4', shade: '#d9cbb5', s: [-5, -6], w: 3 }); g.stroke([[-34, -24], [-20, -29], [-6, -30]], 2.4, '#4fa3a5', 0.4, 0.4); for (const [x, y] of [[-46, -34], [44, -34], [46, 24], [-46, 24]]) g.shape(ell(x, y, 6, 5.4), { fill: '#4fa3a5', w: 2.2 }); }),
  aal: (g, A) => T(g, A.b, () => { g.limb([[6, 26], [-26, 30], [-48, 16], [-46, -8], [-54, -26]], 11, '#3f86c4', { k: 1, t1: 0.6 }); for (const [x, y] of [[-30, 28], [-47, 12], [-48, -8]]) g.dot(x, y, 2.6, '#ffe14d'); stecker(g, -57, -34, -1.9, 1.05, '#f0803a'); }),
  garde: (g, A) => T(g, A.b, () => { const c = g.c; for (const [m, r] of [[-1, -2.02], [1, -1.12]]) { c.save(); c.translate(22 * m, -14); c.rotate(r); g.shape([[-34, -6], [18, -8], [44, 0], [18, 8], [-34, 6]], { fill: '#f0803a', shade: '#c2541c', s: [-2, -4], w: 2.8 }); for (const x of [-4, 10, 24]) g.stroke([[x, -5], [x + 3, 0]], 2, '#c2541c', 0.8, 0.3); c.restore(); } }),
};
const FRONT = {
  igel: (g, A) => T(g, A.h, () => { for (const [x, r, l] of [[-14, -0.5, 14], [-6, -0.2, 19], [3, 0.05, 21], [12, 0.35, 17]]) g.shape([[x - 5, 3, 1], [x + Math.sin(r) * l, 2 - Math.cos(r) * l, 1], [x + 5, 3, 1]], { fill: '#6d4630', w: 2.2 }); }),
  baer: (g, A) => T(g, A.h, () => { g.shape([[-24, 2], [-18, -10], [0, -15], [18, -10], [25, 1], [22, 14], [17, 12], [14, 3], [8, 3], [6, 19], [0, 20], [-3, 5], [-9, 4], [-12, 13], [-18, 13]], { fill: '#f5b52e', hi: '#ffdf7c', h: [3, 4], w: 2.6 }); }),
  stinktier: (g, A) => T(g, A.h, () => { g.shape([[-4, 4], [-5, -13], [0, -19], [5, -13], [5, 4]], { fill: '#fff6e4', w: 2.2 }); g.c.globalAlpha = 0.85; for (const [x, y, r] of [[-24, -14, 6], [-30, -24, 4], [26, -18, 5], [22, -28, 3.6]]) g.shape(ell(x, y, r, r), { fill: '#b9d94a', w: 1.8 }); g.c.globalAlpha = 1; }),
  hoernchen: (g, A) => T(g, A.h, () => { g.shape([[-15, 5], [-17, -5], [0, -13], [17, -5], [15, 5], [0, 1]], { fill: '#8d5a34', shade: '#5a351f', s: [-3, -3], w: 2.4 }); g.stroke([[0, -12], [2, -20]], 4, INK, 1, 0.7); for (const x of [-9, -2, 6]) g.stroke([[x, -8], [x + 3, 0]], 1.5, '#5a351f', 0.4, 0.4); }),
  eule: (g, A) => T(g, A.e, () => { for (const x of [-11, 12]) { const c = g.c; c.beginPath(); c.arc(x, 0, 11, 0, 7); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.4; c.strokeStyle = '#f2b632'; c.stroke(); } g.stroke([[-2, -2], [3, -2]], 3.4, INK, 1, 1); }),
  hase: (g, A) => T(g, A.h, () => { for (const [x, r] of [[-11, -0.25], [11, 0.3]]) { const c = g.c; c.save(); c.translate(x, 2); c.rotate(r); g.shape([[-6, 2], [-9, -20], [-3, -38], [4, -37], [9, -18], [6, 2]], { fill: '#f4f7ff', shade: '#aebfe3', s: [-3, -2], w: 2.6 }); g.shape([[-3, -4], [-4, -20], [0, -30], [4, -18], [3, -4]], { fill: '#f5a3b4', line: 0 }); c.restore(); } }),
  biber: (g, A) => T(g, A.h, () => { g.shape([[-25, 6], [-20, -10], [0, -17], [20, -11], [25, 4], [33, 9, 1], [0, 5]], { fill: '#f5c431', shade: '#c48a12', s: [-4, -4], w: 2.6 }); g.stroke([[-4, -16], [-4, 2]], 2.2, INK, 0.6, 0.6); g.stroke([[5, -16], [6, 2]], 2.2, INK, 0.6, 0.6); }),
  bienen: (g, A) => T(g, A.h, () => { for (const m of [-1, 1]) { g.stroke([[7 * m, 0], [11 * m, -14], [20 * m, -20]], 3, INK, 1, 0.8); g.shape(ell(21 * m, -21, 4.6, 4.6), { fill: '#ffd34d', w: 2 }); } bee(g, 30, -36, 0.8); bee(g, -32, -30, 0.7); }),
  maulwurf: (g, A) => T(g, A.h, () => { g.shape([[-24, 5], [-19, -10], [0, -17], [19, -11], [24, 4], [0, 1]], { fill: '#f28a2e', shade: '#b5541a', s: [-4, -4], w: 2.6 }); g.shape(ell(6, -8, 6.4, 6.4), { fill: '#fff6c9', w: 2.4 }); g.c.globalAlpha = 0.35; g.shape([[11, -11, 1], [52, -26, 1], [52, 8, 1], [11, -5, 1]], { fill: '#fff2a0', line: 0 }); g.c.globalAlpha = 1; }),
  fuchs: (g, A) => T(g, A.h, () => { g.shape([[-28, 6], [-8, 0], [18, -2], [30, 2], [12, 8], [-12, 11]], { fill: '#3e4bb0', shade: '#272c78', s: [-2, -4], w: 2.6 }); g.shape([[-15, 3], [-10, -16], [-14, -32], [-24, -40, 1], [-6, -38], [6, -22], [15, 0], [0, 4]], { fill: '#3e4bb0', shade: '#272c78', s: [-5, -2], w: 2.6 }); star(g, -2, -12, 5.4, '#ffe27a'); }),
  waschbaer: (g, A) => { T(g, A.e, () => { g.stroke([[-26, 0], [26, -1]], 5, INK, 1, 1); g.shape(ell(-11, 0, 11, 10), { fill: '#ffb03acc', w: 3.2, hi: '#ffffff88', h: [3, 4] }); g.shape(ell(12, -1, 11, 10), { fill: '#ffb03acc', w: 3.2, hi: '#ffffff88', h: [3, 4] }); }); T(g, A.h, () => { g.stroke([[18, -4], [30, -26]], 7, INK, 1, 1); g.stroke([[18, -4], [30, -26]], 3.4, '#cfd8e2', 1, 1); g.shape(ell(32, -30, 7, 7), { fill: '#cfd8e2', w: 2.4 }); g.shape([[31, -40, 1], [39, -35, 1], [33, -29, 1]], { fill: INK, line: 0 }); }); },
  ente: (g, A) => T(g, A.h, () => { g.stroke([[0, 0], [0, -12]], 4, INK, 1, 1); g.shape(ell(-14, -14, 15, 4.6, 0.12), { fill: '#e0525a', w: 2.4 }); g.shape(ell(15, -15, 15, 4.6, -0.12), { fill: '#e0525a', w: 2.4 }); g.shape(ell(0, -14, 4, 4), { fill: '#f2b632', w: 2 }); g.shape([[-16, 4], [-12, -4], [0, -7], [12, -4], [16, 4], [0, 1]], { fill: '#7b4a2b', w: 2.4 }); }),
  dachs: (g, A) => T(g, A.n, () => { g.stroke([[-20, -6], [0, 6], [20, -6]], 4.4, INK, 0.7, 0.7); g.shape([[-13, 6, 1], [-11, 24], [0, 28], [12, 24], [14, 6, 1]], { fill: '#d9483b', shade: '#8f2333', s: [-4, -3], w: 2.6, in: q => { for (let i = -2; i < 3; i++) { q.stroke([[i * 9, 6], [i * 9 + 4, 28]], 1.8, '#fff6e4', 1, 1); q.stroke([[i * 9 + 8, 6], [i * 9 + 4, 28]], 1.8, '#fff6e4', 1, 1); } } }); g.shape(ell(0.5, 6, 14, 4.6), { fill: '#fbe9c6', w: 2.4 }); }),
  hirsch: (g, A) => T(g, A.h, () => { g.shape([[0, -10, 1], [6, 0, 1], [0, 12, 1], [-6, 0, 1]], { fill: '#b9f2ff', shade: '#5cc0e0', s: [-2, 0], w: 2.2 }); star(g, 20, -6, 5, '#fff6c9', 4); star(g, -22, 2, 4, '#fff6c9', 4); }),
  hamster: (g, A) => T(g, A.e, () => { for (const m of [-1, 1]) { g.shape(ell(29 * m, 15, 14, 12), { fill: '#fff3dc', shade: '#e3bd8c', s: [3 * m, -4], w: 2.6 }); g.dot(30 * m, 15, 4.4, '#f5a994'); } }),
  krake: (g, A) => T(g, A.h, () => { g.shape([[-20, 4], [0, -2], [22, 3], [26, 8], [2, 6], [-24, 9]], { fill: INK, w: 1.6 }); g.shape([[-13, 2, 1], [-15, -24, 1], [3, -28], [19, -25, 1], [16, 1, 1], [2, -2]], { fill: '#3a2a55', shade: INK, s: [-5, 0], w: 2.6 }); g.stroke([[-13, -2], [2, -6], [16, -3]], 5, '#f2b632', 1, 1); }),
  schaf: (g, A) => { T(g, A.h, () => { const p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 1 : 0.8; p.push([Math.cos(a) * 25 * r, -5 + Math.sin(a) * 13 * r]); } g.shape(p, { fill: '#fff8e8', shade: '#d8c6b0', s: [-3, -4], w: 2.6 }); }); T(g, A.n, () => { const p = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = i % 2 ? 1 : 0.78; p.push([Math.cos(a) * 25 * r, 4 + Math.sin(a) * 10 * r]); } g.shape(p, { fill: '#fff8e8', shade: '#d8c6b0', s: [-3, -4], w: 2.4 }); }); },
  kaenguru: (g, A) => T(g, A.n, () => { g.stroke([[-20, -8], [-8, 8], [4, 12]], 3, INK, 1, 1); g.stroke([[22, -8], [16, 8], [8, 12]], 3, INK, 1, 1); g.stroke([[-20, -8], [-8, 8], [4, 12]], 1.2, '#fff6e4', 1, 1); g.stroke([[22, -8], [16, 8], [8, 12]], 1.2, '#fff6e4', 1, 1); for (const [x, y] of [[-9, 21], [17, 23]]) { g.shape([[x - 8, y - 17], [x + 7, y - 17], [x + 8, y - 6], [x - 9, y - 6]], { fill: '#fff6e4', shade: '#d9cbb5', s: [-2, -2], w: 2.4 }); g.stroke([[x - 5, y - 11], [x + 5, y - 11]], 1.8, '#d9483b', 1, 1); glove(g, x, y, 12.5, '#d9483b', '#8f2333'); } }),
  spinne: (g, A) => T(g, A.h, () => { for (const [x, y, u, v, c] of [[-20, -28, 18, -2, '#e0525a'], [24, -28, -14, -2, '#4fa3a5']]) { g.stroke([[x, y], [u, v]], 4, INK, 1, 0.6); g.stroke([[x, y], [u, v]], 1.7, '#dfe6f2', 1, 1); g.dot(x, y, 3.6, INK); g.dot(x, y, 2.4, c); } g.shape(ell(1, -13, 15, 12.5), { fill: '#f08a4a', shade: '#b5541a', s: [-4, -5], w: 2.8, in: q => { for (let i = -2; i < 4; i++) q.stroke([[-16, -16 + i * 6], [1, -20 + i * 6], [18, -12 + i * 6]], 1.8, '#b5541a', 1, 1); } }); g.stroke([[13, -8], [24, -2], [22, 10], [28, 18]], 3.6, INK, 1, 0.8); g.stroke([[13, -8], [24, -2], [22, 10], [28, 18]], 1.7, '#f08a4a', 1, 1); }),
  guertel: (g, A) => T(g, A.h, () => { g.shape([[-24, 8], [-21, -7], [0, -16], [21, -8], [25, 7], [12, 4], [2, 12], [-10, 4]], { fill: '#b88a5e', shade: '#74482f', s: [-4, -4], w: 2.8 }); g.stroke([[-20, -3], [0, -9], [22, -4]], 2.6, '#74482f', 0.7, 0.7); g.stroke([[-22, 4], [-2, -1], [23, 3]], 2.6, '#74482f', 0.7, 0.7); for (const x of [-9, 1, 11]) g.dot(x, -11.5 + Math.abs(x) * 0.12, 1.5, '#74482f'); }),
  frosch: (g, A) => T(g, A.h, () => { g.shape([[-25, 7], [-22, -6], [0, -13], [22, -7], [26, 6], [0, 2]], { fill: '#76b84e', shade: '#3f7a33', s: [-4, -4], w: 2.8 }); for (const x of [-12, 13]) { g.shape(ell(x, -15, 9, 9), { fill: '#76b84e', shade: '#3f7a33', s: [-3, -3], w: 2.6 }); g.eye(x + 1, -16, 5.8, { look: [0.3, 0], p: 0.58, iris: '#f2a92e' }); } wetter(g, 30, -40, 0.62, '#eef4fb', '#a9bcd6', 0.3, { regen: 1 }); }),
  ameise: (g, A) => { T(g, A.h, () => { for (const m of [-1, 1]) { g.stroke([[8 * m, 2], [13 * m, -17], [26 * m, -21]], 5.2, INK, 1, 0.8); g.stroke([[8 * m, 2], [13 * m, -17], [26 * m, -21]], 2.2, '#b8472f', 1, 0.8); g.shape(ell(28 * m, -21, 5.2, 4.6), { fill: '#e07a52', w: 2.2 }); } }); T(g, A.e, () => { lupe(g, 13, 0, 14, 7, 13, '#f2b632', 0); g.eye(13, 0, 9.6, { look: [0.3, 0.1], p: 0.5 }); }); },
  chamaeleon: (g, A) => { T(g, A.h, () => { g.shape([[-20, 8], [-21, -8], [-26, -28, 1], [-6, -23], [14, -11], [23, 6], [2, 2]], { fill: '#5fc46a', shade: '#2f7d4a', s: [-4, -4], w: 2.8, in: q => { for (let i = 0; i < 4; i++) q.stroke([[-24 + i * 11, -30], [-20 + i * 11, 10]], 5, bunt(0.35 + i * 0.16), 1, 1); } }); }); T(g, A.n, () => { for (let i = 0; i < 6; i++) { const x = -20 + i * 8; g.shape([[x, -5 + Math.abs(i - 2.5) * -1.6 + 6, 1], [x + 9, -5 + Math.abs(i - 1.5) * -1.6 + 6, 1], [x + 5, 13 - Math.abs(i - 2.5) * 2, 1]], { fill: bunt(0.3 + i * 0.13), w: 2 }); } }); },
  pilz: (g, A) => T(g, A.h, () => { g.shape([[-32, 8], [-27, -9], [-12, -22], [2, -25], [17, -21], [31, -8], [34, 8], [14, 10], [0, 7], [-16, 11]], { fill: '#7e52c4', shade: '#4b2b8c', s: [-5, -5], w: 3, in: q => { const p = []; for (let i = 0; i < 22; i++) { const t = i * 0.5, r = 1 + i * 0.95; p.push([2 + Math.cos(t) * r * 1.1, -8 + Math.sin(t) * r * 0.7]); } q.stroke(p, 3.6, '#ffe9a8', 0.5, 1); } }); }),
  elster: (g, A) => T(g, A.n, () => { for (let i = 0; i < 9; i++) { const t = i / 8, x = -24 + t * 48, y = -8 + Math.sin(t * 3.14) * 15; g.dot(x, y, 5); g.dot(x - 0.4, y - 0.4, 3.3, '#fff6e4'); } klunker(g, 0, 16, 9, 1, '#e0525a'); klunker(g, -15, 11, 5.4, 0); klunker(g, 15, 11, 5.4, 0); }),
  elefant: (g, A) => T(g, A.n, () => { const y0 = 10; g.shape([[-37, y0 - 6], [-39, y0 + 5], [-22, y0 + 14], [0, y0 + 17], [23, y0 + 14], [39, y0 + 4], [37, y0 - 7], [22, y0 + 1], [0, y0 + 4], [-22, y0 + 1]], { fill: '#fff6e4', shade: '#d9cbb5', s: [-2, -4], w: 3, in: q => { for (const [x, y] of [[-30, y0 + 4], [-3, y0 + 11], [24, y0 + 8]]) q.stroke([[x - 4, y - 12], [x + 4, y + 12]], 10, '#5cc3ea', 1, 1); } }); g.shape([[25, y0 - 2], [28, y0 - 14], [36, y0 - 19], [44, y0 - 14], [43, y0 - 6], [36, y0 - 1]], { fill: '#ffd34d', shade: '#d99a1c', s: [-2, -3], w: 2.4 }); g.shape([[43, y0 - 14], [51, y0 - 11], [43, y0 - 8]], { fill: '#f0803a', w: 1.6 }); g.dot(38, y0 - 13, 1.8); }),
  faultier: (g, A) => T(g, A.h, () => { g.shape([[6, -18], [24, -22], [38, -12], [50, 0], [54, 14], [46, 12], [38, 4], [24, -2]], { fill: '#3f8fd2', shade: '#245a94', s: [-3, -4], w: 2.8 }); g.shape(ell(51, 17, 7.4, 7), { fill: '#fff6e4', shade: '#d9cbb5', s: [-2, -3], w: 2.4 }); g.shape([[-22, 4], [-17, -12], [0, -23], [18, -20], [28, -8], [27, 5], [2, -2]], { fill: '#3f8fd2', shade: '#245a94', s: [-4, -5], w: 3 }); for (const [x, y] of [[-8, -10], [6, -15], [18, -9]]) g.dot(x, y, 2.4, '#fff6e4'); g.shape([[-26, 6], [-24, -2], [0, -8], [25, -3], [29, 5], [24, 10], [0, 3], [-20, 9]], { fill: '#fff6e4', shade: '#d9cbb5', s: [-1, -3], w: 2.6 }); }),
  aal: (g, A) => T(g, A.h, () => { g.stroke([[-22, 6], [0, -3], [23, 6]], 7.4, INK, 1, 1); g.stroke([[-22, 6], [0, -3], [23, 6]], 4, '#3f86c4', 1, 1); for (const m of [-1, 1]) { const p = [[13 * m, 0], [19 * m, -7], [12 * m, -13], [21 * m, -20], [17 * m, -26]]; g.stroke(p, 4.6, INK, 1, 1); g.stroke(p, 2, '#dfe6f2', 1, 1); g.shape(ell(17 * m, -30, 6, 6), { fill: '#ffe14d', shade: '#e0a92e', s: [-2, -2], w: 2.2 }); } g.stroke([[-10, -31], [-4, -27], [2, -34], [8, -28], [11, -31]].map(p => [p[0], p[1], 1]), 4.6, INK, 0.7, 0.7); g.stroke([[-10, -31], [-4, -27], [2, -34], [8, -28], [11, -31]].map(p => [p[0], p[1], 1]), 2.2, '#fff3a8', 0.7, 0.7); }),
  garde: (g, A) => T(g, A.h, () => { g.shape([[0, -18], [-6, -34], [-22, -42], [-38, -34], [-44, -16], [-34, -20], [-18, -20]], { fill: '#e0525a', shade: '#9a2a3c', s: [-3, -4], w: 2.8 }); g.shape([[-25, 6], [-22, -10], [-4, -20], [14, -18], [27, -6], [27, 6], [10, 0], [-8, 1]], { fill: '#dfe6f2', shade: '#8d97b5', s: [-4, -5], hi: '#ffffff', h: [3, 4], w: 3 }); g.stroke([[-25, 6], [-8, 1], [10, 0], [27, 6]], 5, INK, 0.9, 0.9); g.stroke([[-25, 6], [-8, 1], [10, 0], [27, 6]], 2.3, '#8d97b5', 1, 1); for (const x of [-15, 1, 17]) g.dot(x, 1 + Math.abs(x) * 0.12, 1.6); }),
};

// ---------- Zwei Zutaten auf einmal ----------
// Kopfschmuck stapelt sich: r = Rang von unten nach oben, t = wo das nächste Stück sitzt [x, y, Größe]. Ohne t überdeckt das nächste Stück nur den Ansatz.
const HAT = {
  hase: { r: 0 }, bienen: { r: 1 }, ameise: { r: 1.5 }, igel: { r: 2 }, stinktier: { r: 3 }, baer: { r: 4, t: [0, -7, 0.94] }, schaf: { r: 5, t: [0, -13, 0.86] }, pilz: { r: 6, t: [2, -20, 0.8] }, frosch: { r: 6.4, t: [0, -20, 0.8] }, guertel: { r: 6.7, t: [0, -10, 0.88] },
  biber: { r: 7, t: [0, -13, 0.84] }, maulwurf: { r: 8, t: [-3, -13, 0.84] }, hoernchen: { r: 9, t: [0, -10, 0.85] }, chamaeleon: { r: 9.5, t: [3, -10, 0.8] }, krake: { r: 10, t: [2, -23, 0.74] }, fuchs: { r: 11, t: [-18, -34, 0.62] }, ente: { r: 12 }, spinne: { r: 13 },
  garde: { r: 6.8, t: [0, -12, 0.86] }, aal: { r: 9.8, t: [0, -9, 0.85] }, faultier: { r: 7.5, t: [0, -14, 0.84] },
};
const BACKR = { igel: 0, ente: 1, eule: 2, guertel: 2.5, bienen: 3, spinne: 3.5, kaenguru: 4.5, chamaeleon: 7.5, krake: 4, dachs: 5, hirsch: 6, biber: 7, hoernchen: 8, stinktier: 9, garde: 1.5, elster: 3.2, faultier: 0.5, aal: 7.2, elefant: 9.5 }, FACE = { hamster: 0, waschbaer: 1, eule: 2, ameise: 3 };
const move = (a, x, y, s, m) => Object.assign([a[0] + x * a[2], a[1] + y * a[2], a[2] * s, m || 1], { j: a.j, p: a.p, s: a.s });
const pairs = new Map();
/** Ankerpunkte und Zeichenreihenfolge für ein Paar */
function pair(k, mix) {
  const key = k + mix; let P = pairs.get(key); if (P) return P; const [x, y] = mix.split('+'), A = ANCHOR[k], a = { [x]: { ...A }, [y]: { ...A } }, has = (...l) => l.every(q => q === x || q === y), rank = (R, q) => (R[q] === undefined ? 99 : R[q]);
  const hats = [x, y].filter(q => HAT[q]).sort((p, q) => HAT[p].r - HAT[q].r); if (hats.length === 2 && HAT[hats[0]].t) a[hats[1]].h = move(A.h, ...HAT[hats[0]].t);
  if (has('eule', 'waschbaer')) a.waschbaer.e = move(A.e, 0, -21, 0.95); // Schutzbrille auf die Stirn geschoben
  if (has('eule', 'ente')) { a.ente.b = move(A.b, 0, -14, 1.05); a.eule.b = move(A.b, 0, 16, 0.95); }
  if (has('bienen', 'ente') || has('bienen', 'eule')) a.bienen.b = move(A.b, 0, 20, 0.95);
  if (has('hoernchen', 'stinktier')) a.stinktier.b = move(A.b, 0, 0, 1, -1);
  if (has('hoernchen', 'biber')) a.hoernchen.b = move(A.b, 0, 0, 1, -1); if (has('stinktier', 'biber')) a.stinktier.b = move(A.b, 0, 0, 1, -1); // zwei Schwänze: einer nach links, einer nach rechts
  for (const q of ['hoernchen', 'stinktier', 'biber']) if (has('chamaeleon', q)) a.chamaeleon.b = move(A.b, 0, 0, 1, -1);
  if (has('ameise', 'bienen')) a.ameise.h = move(A.h, 0, -2, 1.25);
  if (has('kaenguru', 'dachs')) a.kaenguru.n = move(A.n, 0, 14, 0.85); if (has('kaenguru', 'schaf')) a.kaenguru.n = move(A.n, 0, 7, 0.95);
  if (has('dachs', 'schaf')) a.dachs.n = move(A.n, 0, 7, 0.95);
  P = { a, back: [x, y].sort((p, q) => rank(BACKR, p) - rank(BACKR, q)), front: [x, y].sort((p, q) => rank(FACE, p) - rank(FACE, q) || (HAT[p] ? HAT[p].r : 50) - (HAT[q] ? HAT[q].r : 50)) }; if (x === 'hirsch' || y === 'hirsch') P.front.sort((p, q) => (p === 'hirsch') - (q === 'hirsch'));
  pairs.set(key, P); return P;
}
/** es: Schlüssel aus mixKey, also eine Zutat oder zwei */
const drawBack = (g, k, es) => { if (es.includes('+')) { const P = pair(k, es); for (const q of P.back) if (BACK[q]) BACK[q](g, P.a[q]); } else if (BACK[es]) BACK[es](g, ANCHOR[k]); };
const drawFront = (g, k, es) => { if (es.includes('+')) { const P = pair(k, es); for (const q of P.front) if (FRONT[q]) FRONT[q](g, P.a[q]); } else if (FRONT[es]) FRONT[es](g, ANCHOR[k]); };
/** Zwei Gleiche gemischt: Der Kleine steht daneben und macht alles mit. Er zeigt den Ausbauweg, den man am Großen nicht sieht */
const NEBEN = { ente: [-44, -14, 0.46], schaf: [-46, 8, 0.4] };
function zwilling(g, k, a, b, act) {
  const c = g.c, [x, y, m] = NEBEN[k] || [-45, 7, 0.46]; c.save(); c.translate(x, y); c.scale(m, m); HERO[k](g, a >= b ? 0 : a, a >= b ? b : 0, act); c.restore();
}
/** Beide Wege voll: goldener Lorbeer zu Füßen */
function lorbeer(g, k) {
  const B = [[25, 10, 0.05], [38, 8.5, -0.2], [50, 2.5, -0.65], [58, -8, -1.05], [62.5, -20.5, -1.35], [64, -33, -1.57]], c = g.c; c.save(); if (k === 'ente') c.translate(8, -20); // die Ente fliegt, ihr Kranz auch
  for (const s of [-1, 1]) {
    g.stroke(B.map(([x, y]) => [s * x, y]), 2.6, '#a9701c', 1, 0.7);
    B.forEach(([x, y, r], i) => { const q = 8.2 - i * 0.45; for (const o of i < 5 ? [1, -1] : [0]) { const w = r + o * 0.72; g.shape(ell(s * (x + Math.cos(w) * q * 0.8), y + Math.sin(w) * q * 0.8, q, 3.6, s * w, 9), { fill: o < 0 ? '#ffdc6e' : '#f4b832', shade: '#cf8c1c', s: [0, -2], w: 1.5 }); } });
  }
  c.restore();
}
/** Die ganze Figur: Ausbau, Verkleidung (es: Schlüssel aus mixKey, also eine Zutat oder zwei) und act = Schlag */
export function figur(g, k, a, b, es, act) {
  const l = es ? es.split('+') : [], ich = l.includes(k), z = ich ? l.filter(q => q !== k).join() : es, weg = g.v('weg');
  if (a > 3 && b > 3) lorbeer(g, k);
  if (z && !weg) drawBack(g, k, z);
  HERO[k](g, a, b, act);
  if (z && weg) { const c = g.c; c.save(); c.translate(0, 38); c.scale(0.72, 0.72); drawFront(g, k, z); c.restore(); } else if (z) drawFront(g, k, z); // unterwegs: Hut und Kette bleiben auf der Feder oder im Nest liegen
  if (ich) zwilling(g, k, a, b, act);
}
