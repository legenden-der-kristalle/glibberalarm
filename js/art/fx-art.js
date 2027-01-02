// Geschosse und Bild-für-Bild gezeichnete Effekte. Maßstab: 1 Einheit = 1 Spielfeld-Einheit, Mitte bei (0,0), Flugrichtung nach rechts.
import { ell, INK, PAPER, rand } from './ink.js';
import { star, flame, nut, bee, bumer, glove, wetter, lupe, bunt, stecker, kaktee, muffin, torte, klappmaul, taschenuhr } from './heroes.js';
import { sheep, rolle, schwein, elsterflug } from './laeufer.js';
const { cos, sin, abs, PI } = Math, P2 = PI * 2;
/** gezackter oder lappiger Kranz */
const burst = (n, R, r, jit, seed, sharp, sq = 1, off = 0) => {
  const q = rand(seed), p = [], st = P2 / n;
  for (let i = 0; i < n; i++) {
    const a = off + i * st, K = R * (1 + (q() - 0.5) * jit), k = r * (1 + (q() - 0.5) * jit * 0.6), at = (t, l) => p.push(sharp ? [cos(a + t * st) * l, sin(a + t * st) * l * sq, 1] : [cos(a + t * st) * l, sin(a + t * st) * l * sq]);
    if (sharp) { at(0, K); at(0.5, k); } else { const b = K - r > R * 0.3 ? 0.13 : 0.2; at(-b, K * 0.97); at(b, K * 0.97); at(0.5, k); } // runde Lappen statt Spitzen
  }
  return p;
};
const hole = (g, r, sq = 1, n = 12, seed = 1) => { const c = g.c, q = rand(seed), d = []; for (let i = 0; i < n; i++) { const a = i / n * P2, k = r * (0.88 + q() * 0.24); d.push([cos(a) * k, sin(a) * k * sq]); } c.save(); c.globalCompositeOperation = 'destination-out'; g.shape(d, { fill: '#000', line: 0, off: 0, wob: 0 }); c.restore(); g.shape(d, { w: 2.2, wob: 0 }); };
const blob = (g, x, y, r, col, sh, w = 1.8) => g.shape(ell(x, y, r, r * 0.94, 0, 9), { fill: col, shade: sh, s: [-r * 0.28, -r * 0.3], w });

/** bauschige Wolke aus Kreisen [x, y, r]: eine Kontur außen herum, innen weiche Wölbungen */
const cloud = (g, l, f, sh, w) => { for (const [x, y, r] of l) g.shape(ell(x, y, r + w * 0.62, r * 0.95 + w * 0.62, 0, 14), { fill: g.ink, line: 0, matt: 1 }); for (const [x, y, r] of l) g.shape(ell(x, y, r, r * 0.95, 0, 14), { fill: f, shade: sh, line: 0 }); };
/** Stinkwolke: quillt auf, reißt auf, löst sich in Kringel auf */
const dunst = (g, f, c, d) => { const q = rand(23), n = 7, l = [], z = [8, 14, 17, 16, 12, 7, 3.4][f], R = [3, 11, 17, 21, 26, 30, 33][f]; for (let i = 0; i < n; i++) { const a = i / n * P2 + f * 0.14, m = 0.7 + q() * 0.55; l.push([cos(a) * R, sin(a) * R * 0.72 - f * 1.4, z * m]); } if (f < 4) l.push([0, -f * 1.4, z * 1.1]); cloud(g, l, c, d, 2.7 - f * 0.26); if (f > 1 && f < 5) { const k = f * 0.5; g.stroke([[-9 + k, 4 - f], [-3, -5 - f], [5, 0 - f], [1, 5 - f]], 2.2, d, 0.3, 0.3); } };

// ---------- Geschosse ----------
const spucke = (g, f, k) => { const w = [0, 2.4, -2.2][f]; g.c.scale(k, k); g.shape([[22, 0], [16, -9 - w * 0.4], [4, -10], [-6, -6 + w], [-24, -7 + w, 1], [-13, -1], [-27, 3 - w, 1], [-10, 5], [2, 10], [15, 8 + w * 0.4]], { fill: '#d9f0a6', shade: '#9cc25e', s: [-3, -4], hi: '#f7ffe0', h: [3, 3], w: 2.5 }); g.shape(ell(8, -3, 4.4, 2.8, -0.3), { fill: '#ffffff', line: 0 }); g.shape(ell(-21, 10 + w, 3.4, 2.6), { fill: '#d9f0a6', w: 1.7 }); };
const wache = (g, f, gold) => { const h = f % 4; g.c.translate(-12, 25); g.c.scale(gold ? 0.52 : 0.48, gold ? 0.52 : 0.48); schwein(g, f >> 2, [0, -1, 1, -0.12][h], { gold, lang: gold, strich: 3.1, lauf: h === 3 ? 1 : 0 }); };
const maeh = (black, helm) => ({ n: 3, w: 62, h: 56, d: (g, f) => { const s = [[1, 1], [1.06, 0.93], [0.96, 1.05]][f]; g.c.rotate([0, 0.1, -0.16][f]); g.c.scale(s[0], s[1]); sheep(g, -5, 3, 0.86, black, helm, f); } });
const vogel = w => ({ n: 9, w: 92, h: 88, d: (g, f) => { g.c.scale(0.5, 0.5); const s = [1, 0.25, -0.75, 0.25][(f > 4 ? f - 5 : f) % 4]; elsterflug(g, s, w, f > 4 ? 1 + (f - 5) % 4 % 2 : 0, f === 4); } });
/** Blumentopf mit Pflänzchen, das Minka vom Tisch schubst */
const blumentopf = (g, x, y, k) => {
  const P = l => l.map(([a, b, c]) => [x + a * k, y + b * k, c]);
  for (const s of [-1, 1]) g.shape(P([[0, -6, 1], [s * 3, -15], [s * 12, -19, 1], [s * 10, -9]]), { fill: '#6cb443', shade: '#3d7f2b', s: [-1, -2], w: 1.9 * k });
  g.stroke(P([[0, -6], [0.6, -14]]), 3.4 * k, INK); g.stroke(P([[0, -6], [0.6, -14]]), 1.7 * k, '#5da53a');
  for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5 - 0.6; g.shape(ell(x + (0.6 + cos(a) * 4.2) * k, y + (-18 + sin(a) * 4.2) * k, 3.1 * k, 3.1 * k, 0, 8), { fill: '#f48fb8', w: 1.5 * k }); } g.shape(ell(x + 0.6 * k, y - 18 * k, 2.7 * k, 2.7 * k, 0, 8), { fill: '#ffd34d', w: 1.3 * k });
  g.shape(P([[-10, -4, 1], [10, -4, 1], [7, 14, 1], [-7, 14, 1]]), { fill: '#d9773f', shade: '#9a4a22', s: [-3, -2], w: 2.3 * k }); g.shape(P([[-12.4, -8, 1], [12.4, -8, 1], [11.6, -1.6, 1], [-11.6, -1.6, 1]]), { fill: '#e98b50', shade: '#b05a2c', s: [-1, -2], w: 2.3 * k }); g.stroke(P([[-6, 3], [-4.6, 10]]), 2 * k, '#f3ab78', 0.5, 0.3);
};
export const SHOT = {
  dorn: { n: 1, w: 34, h: 10, d: g => { g.shape([[-15, -2.6], [-14, 2.8], [-2, 3.6], [8, 2.2], [16, 0, 1], [8, -2.2], [-2, -3.4]], { fill: '#7f5032', shade: '#45281b', w: 2.1 }); g.stroke([[-10, -1], [5, -0.7]], 1.3, '#c98d58'); } },
  splitter: { n: 2, w: 18, h: 16, d: (g, f) => { g.c.rotate(f * 1.2); g.shape([[-7, -2], [-1, -6.4, 1], [7, -1, 1], [2, 5.4], [-5, 4]], { fill: '#d08a45', shade: '#80481f', w: 2, glanz: 0.8 }); } },
  honig: { n: 3, w: 46, h: 28, d: (g, f) => { const k = [0, 2, -2][f]; g.shape([[13, -1], [7, -9], [-3, -9 + k * 0.5], [-10, -4], [-17, -2 + k, 1], [-10, 3], [-3, 8 - k * 0.5], [7, 8]], { fill: '#f5b52e', shade: '#c97f14', s: [-3, -4], w: 2.3 }); g.stroke([[1, -5], [7, -4]], 2.6, '#ffe89a', 0.6, 0.3); g.shape(ell(-19, 3 - k, 2.4, 2.2, 0, 7), { fill: '#f5b52e', w: 1.4 }); } },
  gas: { n: 3, w: 40, h: 34, d: (g, f) => { g.c.rotate(f * 0.5); cloud(g, [[-7, 4, 8.4], [7, 5, 7.6], [-8, -5, 6.6], [2, -7, 7.8], [10, -3, 6]], '#b685e6', '#7443b0', 2.4); g.fleck(-4, -9, 3.4, 1.8, -0.4, 0.6); g.stroke([[-5, 4], [-1, 1], [3, 4], [1, 7]], 1.7, '#7443b0'); g.dot(8, -4, 1.7, '#dcc0f8'); } },
  nuss: { n: 4, w: 48, h: 50, d: (g, f) => { g.c.rotate(f * PI / 2); nut(g, -1, 2, 11.5); } },
  feder: { n: 1, w: 40, h: 14, d: g => { g.shape([[-13, -3], [-15, -5.4, 1], [-4, -6], [8, -4.4], [18, 0, 1], [8, 4.2], [-3, 5.6], [-14, 5, 1], [-12, 2]], { fill: '#fdf5e4', shade: '#c7a57c', w: 2.1, in: q => { for (const x of [-9, -2, 5]) { q.stroke([[x, 0], [x - 5, -5.4]], 1.2, '#b98a5e'); q.stroke([[x, 0], [x - 5, 5.4]], 1.2, '#b98a5e'); } } }); g.stroke([[-19, 0], [12, 0]], 1.9, '#7a4a30'); } },
  schnee: { n: 2, w: 28, h: 26, d: (g, f) => { g.c.rotate(f * 1.6); g.shape(ell(0, 0, 10.4, 10, 0, 12), { fill: '#eef7ff', shade: '#6fa8dc', w: 2.3, glanz: 1 }); for (const [x, y] of [[-1, 4], [4, -1], [2, 7]]) g.dot(x, y, 0.9, '#9cc4ea'); } },
  biene: { n: 2, w: 34, h: 30, d: (g, f) => { if (f) g.c.scale(1, 0.92); bee(g, -1, 4, f ? 1.02 : 1.08); } },
  magie: { n: 3, w: 46, h: 30, d: (g, f) => { const k = [0, 3, -3][f]; g.shape([[4, -8], [-10, -7 + k], [-22, -4 - k, 1], [-13, -1], [-21, 5 + k, 1], [-8, 7], [4, 8]], { fill: '#8b6cf0', shade: '#4a2fae', w: 2 }); g.shape([[2, -4], [-10, -3 + k], [-6, 1], [-12, 4 + k * 0.6, 1], [2, 4]], { fill: '#c9b6ff', line: 0 }); g.c.save(); g.c.translate(7, 0); g.c.rotate(f * 0.42); star(g, 0, 0, 13.4, '#ffd93b'); g.fleck(-3, -4, 3, 1.6, -0.7, 0.8); g.c.restore(); } },
  feuerball: { n: 3, w: 48, h: 30, d: (g, f) => { const k = [0, 4, -4][f]; g.shape([[13, 0], [8, -11], [-4, -12], [-12, -7], [-23, -9 + k, 1], [-15, -2], [-25, 3 - k, 1], [-13, 5], [-18, 11 + k * 0.4, 1], [-3, 12], [8, 10]], { fill: '#f0532d', w: 2.3 }); g.shape([[10, 0], [5, -7], [-5, -6], [-14, -1 + k * 0.4, 1], [-5, 6], [5, 7]], { fill: '#ffb02e', line: 0 }); g.shape(ell(4, 0, 4.4, 4), { fill: '#fff3b0', line: 0 }); } },
  flamme: { n: 4, w: 34, h: 32, d: (g, f) => { const r = [7, 9.6, 10.4, 8][f], k = [0, 2.4, -2.4, 1][f]; g.shape([[r, 0], [r * 0.6, -r * 0.86], [-r * 0.2, -r], [-r * 1.3, -r * 0.8 + k, 1], [-r * 0.84, -r * 0.24], [-r * 1.62, r * 0.16 - k * 0.5, 1], [-r * 0.86, r * 0.42], [-r * 1.1, r + k * 0.4, 1], [0, r * 0.94], [r * 0.7, r * 0.76]], { fill: f > 2 ? '#dd4426' : '#f36a24', shade: '#a81f1c', w: 2.1 }); if (f < 3) { g.shape([[r * 0.66, 0], [r * 0.2, -r * 0.56], [-r * 0.8, -r * 0.2 + k * 0.3, 1], [-r * 0.3, r * 0.1], [-r * 0.7, r * 0.5, 1], [r * 0.3, r * 0.5]], { fill: '#ffc733', line: 0 }); g.shape(ell(r * 0.26, 0, r * 0.28, r * 0.26), { fill: '#fff3b0', line: 0 }); } } },
  nagel: { n: 1, w: 28, h: 12, d: g => { g.shape([[-11, -2, 1], [7, -2, 1], [13, 0, 1], [7, 2, 1], [-11, 2, 1]], { fill: '#cfd8e2', shade: '#8a93a6', s: [0, -1.6], w: 1.8 }); g.shape([[-14, -4.6, 1], [-11, -4.6, 1], [-11, 4.6, 1], [-14, 4.6, 1]], { fill: '#8a93a6', w: 1.7 }); } },
  daune: { n: 2, w: 28, h: 20, d: (g, f) => { g.c.rotate(f ? 0.25 : -0.2); g.shape([[-11, 3, 1], [-6, -4], [3, -7], [11, -4, 1], [7, 1], [-2, 5]], { fill: '#fff8e6', shade: '#ffd97a', s: [0, -3], w: 1.9 }); g.stroke([[-13, 5], [6, -3]], 1.4, '#d99a1e', 0.8, 0.2); } },
  ei: { n: 1, w: 24, h: 28, d: g => { g.shape(ell(0, 0, 8, 10.5, 0.15), { fill: '#fff6e4', shade: '#d6c2a0', s: [-3, -3], w: 2.2, in: q => { q.dot(-2, -3, 2, '#e08a5a'); q.dot(3, 4, 1.7, '#e08a5a'); q.dot(-3, 5, 1.2, '#e08a5a'); } }); } },
  ball: { n: 3, w: 46, h: 38, d: (g, f) => { g.c.rotate(f * 2.1); g.shape(burst(7, 16, 13, 0.2, 31), { fill: '#8bd05a', shade: '#4c9238', s: [-5, -5], w: 2.6 }); blob(g, -5, -3, 5, '#f7509f', '#b51a63', 1.4); blob(g, 6, 3, 5.4, '#1f97f7', '#0a49bd', 1.4); blob(g, 2, -8, 3.6, '#fdd21a', '#d57f08', 1.4); g.dot(-6, 7, 2, '#fff'); g.dot(-6, 7, 1); } },
  licht: { n: 2, w: 46, h: 18, d: (g, f) => { g.shape([[-20, 0, 1], [-4, f ? -6 : -5, 1], [20, 0, 1], [-4, f ? 6 : 5, 1]], { fill: '#d8f8ff', shade: '#6fd0ee', s: [0, -3], w: 2 }); g.stroke([[-12, 0], [12, 0]], 2, '#fff', 0.2, 0.2); } },
  stinki: { n: 4, w: 30, h: 34, d: (g, f) => { g.c.rotate(f * PI / 2); g.shape([[-4, -8, 1], [4, -8, 1], [4, -3], [9, 3], [6, 11], [-6, 11], [-9, 3], [-4, -3]], { fill: '#9ccc3a', shade: '#5f8f24', s: [-3, -3], w: 2.2 }); g.shape([[-4.5, -13, 1], [4.5, -13, 1], [4.5, -8, 1], [-4.5, -8, 1]], { fill: '#a8703c', w: 1.8 }); g.dot(-3, 4, 1.8, '#e6f7a8'); } },
  schaf: maeh(0, 0), schwarzschaf: maeh(1, 0), mammutschaf: maeh(0, 1), mammutschafs: maeh(1, 1), // Fell und Helm wie auf dem Löffel des Katapults
  // Ausgebaute Geschosse in den Farben der ausgebauten Figur
  riese: { n: 1, w: 48, h: 17, d: g => { g.shape([[-22, -4], [-21, 4.4], [-4, 5.8], [10, 3.8], [23, 0, 1], [10, -3.8], [-4, -5.6]], { fill: '#df3a3c', shade: '#84182a', w: 2.4 }); g.stroke([[-15, -1.8], [6, -1.6]], 1.8, '#ff9f86'); } },
  bohrer: { n: 3, w: 58, h: 24, d: (g, f) => { const y = x => 9.4 * (1 - (x + 24) / 54); g.shape([[-24, -9.4, 1], [-20, 0, 1], [-24, 9.4, 1], [29, 0, 1]], { fill: '#f2b632', shade: '#b87a12', s: [0, -4], w: 2.4 }); for (let i = 0; i < 4; i++) { const x = -20 + i * 11 + f * 3.6; if (x < 20) g.stroke([[x, y(x) * 0.92], [x + 3, 0], [x + 8, -y(x + 8) * 0.92]], 2, '#7c4a12', 0.5, 0.5); } g.stroke([[-15, -4.6], [2, -3]], 1.9, '#fff0b0', 0.4, 0.2); } },
  topf: { n: 4, w: 48, h: 56, d: (g, f) => { g.c.rotate(f * PI / 2); blumentopf(g, 0, 5, 1); } },
  gnuss: { n: 4, w: 76, h: 78, d: (g, f) => { g.c.rotate(f * PI / 2); nut(g, -1, 5, 18, 1); g.shape([[-9, -8, 1], [-12, -20, 1], [-5.4, -14.5, 1], [0, -22.5, 1], [5.4, -14.5, 1], [12, -20, 1], [9, -8, 1]], { fill: '#fdc02f', shade: '#b97a10', w: 2.2 }); g.dot(0, -12, 2.1, '#df3a3c'); } },
  schaum: { n: 3, w: 38, h: 34, d: (g, f) => { g.c.rotate(f * 0.7); cloud(g, [[-7, 3, 8], [6, 4, 7.4], [1, -5, 8.4], [-9, -5, 4.6], [10, -4, 4.2]], '#f4fcff', '#a9d8ee', 2); g.dot(-3, -7, 2.2, '#ffffff'); for (const [x, y, r] of [[-7, 4, 2.6], [5, 3, 2.1], [3, -4, 1.7]]) g.stroke([[x - r, y], [x - r * 0.4, y - r], [x + r * 0.5, y - r * 0.8]], 1.3, '#5fa8cc', 0.4, 0.4); } },
  sonne: { n: 2, w: 58, h: 24, d: (g, f) => { g.shape([[-26, 0, 1], [-5, f ? -9 : -7.4, 1], [27, 0, 1], [-5, f ? 9 : 7.4, 1]], { fill: '#ffb52e', shade: '#ea6f1e', s: [0, -4], w: 2.2 }); g.shape([[-15, 0, 1], [-3, -3.6, 1], [17, 0, 1], [-3, 3.6, 1]], { fill: '#fff6c4', line: 0 }); } },
  bumerang: { n: 1, w: 50, h: 36, d: g => bumer(g, 0, 1, 21, 0, '#efc06a', '#b5783a', '#3f8fd2') },
  eisenbumerang: { n: 1, w: 56, h: 40, d: g => bumer(g, 0, 1, 24, 0, '#c9d5e6', '#7f8ea8', '#e0525a') },
  nadel: { n: 1, w: 46, h: 13, d: g => { g.shape([[-15, -1.8, 1], [10, -1.8, 1], [21, 0, 1], [10, 1.8, 1], [-15, 1.8, 1]], { fill: '#e4ecf6', shade: '#94a0b8', s: [0, -1.5], w: 1.9 }); g.shape(ell(-17, 0, 4.4, 4.4), { fill: '#e0525a', shade: '#a12d44', s: [-1, -1], w: 1.9 }); } },
  knaeuel: { n: 4, w: 32, h: 30, d: (g, f) => { g.c.rotate(f * PI / 2); g.stroke([[8, 8], [13, 9], [12, 13]], 3.6); g.stroke([[8, 8], [13, 9], [12, 13]], 1.7, '#f58a34'); g.shape(ell(0, 0, 11.6, 11.2), { fill: '#f58a34', shade: '#b8551a', w: 2.4, in: q => { for (let i = -2; i < 3; i++) q.stroke([[-13, i * 4.6 - 1], [0, i * 4.6 - 5], [13, i * 4.6 + 2]], 1.5, '#c4601c'); q.stroke([[-3, 13], [2, 2], [12, -3]], 1.5, '#c4601c'); q.fleck(-4, -6, 3.4, 1.8, -0.6, 0.45); } }); } },
  farbe: { n: 4, w: 38, h: 26, d: (g, f) => { const k = f % 2 ? 2 : -1; g.shape([[13, 0], [8, -9], [-2, -9], [-9, -5 + k], [-17, -3 - k, 1], [-10, 1], [-15, 6 + k, 1], [-3, 9], [8, 8]], { fill: bunt(f / 4 + 0.1), shade: bunt(f / 4 + 0.1, 0.62), s: [-3, -4], w: 2.2 }); g.stroke([[1, -5], [7, -4]], 2.6, '#ffffffcc', 0.6, 0.3); } },
  rollkugel: { n: 1, w: 48, h: 50, d: g => rolle(g, 0, 3, 16, 0, '#a87343', '#6d4524') }, rolljunges: { n: 1, w: 48, h: 50, d: g => rolle(g, 0, 3, 16, 0, '#c4905c', '#855a33', undefined, 1) },
  eisenkugel: { n: 1, w: 48, h: 50, d: g => rolle(g, 0, 3, 16, 0, '#88a5ca', '#4a6590') }, eisenjunges: { n: 1, w: 48, h: 50, d: g => rolle(g, 0, 3, 16, 0, '#a9c0de', '#647fa8', undefined, 1) },
  riesenkugel: { n: 1, w: 124, h: 130, d: g => rolle(g, 0, 6, 48, 0, '#e3a93c', '#996a1c') },
  wolke: { n: 3, w: 88, h: 62, d: (g, f) => { g.c.scale([1, 1.04, 0.97][f], [1, 0.96, 1.03][f]); wetter(g, 0, 5, 1.18, '#eef4fb', '#a9bcd6', 0); } },
  gewitter: { n: 3, w: 88, h: 62, d: (g, f) => { g.c.scale([1, 1.04, 0.97][f], [1, 0.96, 1.03][f]); wetter(g, 0, 5, 1.18, '#8088ae', '#4a4f7c', 0); } },
  eiswolke: { n: 3, w: 88, h: 62, d: (g, f) => { g.c.scale([1, 1.04, 0.97][f], [1, 0.96, 1.03][f]); wetter(g, 0, 5, 1.18, '#cfe6f7', '#86b4dc', 0); for (const [x, y] of [[-14, 0], [2, -8], [15, 0]]) for (let i = 0; i < 3; i++) { const a = i * PI / 3; g.stroke([[x + cos(a) * -4.6, y + sin(a) * -4.6], [x + cos(a) * 4.6, y + sin(a) * 4.6]], 1.8, '#ffffff', 1, 1); } } },
  faust: { n: 1, w: 44, h: 36, d: g => { g.shape([[-19, -8], [-9, -9], [-8, 9], [-19, 8]], { fill: '#fff6e4', shade: '#d9cbb5', s: [-2, -2], w: 2.2 }); g.stroke([[-14, -8], [-14, 8]], 2, '#d9483b', 1, 1); glove(g, 5, 0, 13, '#d9483b', '#8f2333'); } },
  riesenlupe: { n: 1, w: 136, h: 136, d: g => lupe(g, -8, -10, 38, 13, 16, '#ffd34d', 1, 1) },
  // Elster im Flug: 0–3 Flügelschlag, 4 Sturzflug, 5–8 mit Beute auf dem Heimweg; elstera und elsterb tragen dasselbe wie im Nest
  elster: vogel('n'), elstera: vogel('a'), elsterb: vogel('b'),
  zett: { n: 2, w: 30, h: 30, d: (g, f) => { g.c.rotate(f ? 0.16 : -0.12); g.shape([[-9, -10, 1], [10, -10, 1], [10, -5, 1], [-1, 5, 1], [10, 5, 1], [10, 11, 1], [-10, 11, 1], [-10, 6, 1], [1, -4, 1], [-9, -4, 1]], { fill: '#bcd9ff', shade: '#7aa2e6', s: [-2, -3], w: 2.2 }); } },
  saegezett: { n: 2, w: 46, h: 46, d: (g, f) => { g.c.rotate(f ? 0.2 : -0.16); const z = []; for (let i = 0; i < 5; i++) z.push([12 - i * 5, 14 + (i % 2 ? 0 : 5), 1]); g.shape([[-14, -14, 1], [-9, -18, 1], [-4, -14, 1], [1, -18, 1], [6, -14, 1], [11, -18, 1], [14, -14, 1], [14, -7, 1], [-1, 6, 1], [14, 6, 1], [14, 14, 1], ...z, [-14, 14, 1], [-14, 7, 1], [1, -6, 1], [-14, -6, 1]], { fill: '#e4ecf6', shade: '#94a0b8', s: [-2, -3], w: 2.4 }); g.stroke([[-10, -10], [9, -10]], 1.8, '#f2b632', 1, 1); g.stroke([[-10, 10], [9, 10]], 1.8, '#f2b632', 1, 1); } },
  // Spucke mit Schweif, stachelige Kaktuskugel in Spucke
  spucke: { n: 3, w: 56, h: 32, d: (g, f) => spucke(g, f, 1) },
  kaktus: { n: 6, w: 56, h: 44, d: (g, f) => { spucke(g, f % 3, 0.86); kaktee(g, 8, 0, 11.5, f * 1.05, 0); } },
  // Muffins trudeln, die Torte wackelt nur
  muffin: { n: 6, w: 38, h: 40, d: (g, f) => { g.c.rotate(f * PI / 3); muffin(g, 0, 3, 11, 0.55, 0); } }, chilimuffin: { n: 6, w: 42, h: 42, d: (g, f) => { g.c.rotate(f * PI / 3); muffin(g, 0, 3, 11, 0.6, 1); } },
  torte: { n: 4, w: 56, h: 66, d: (g, f) => { g.c.rotate([0, 0.16, 0, -0.16][f]); torte(g, 0, 23, 1); } },
  uhr: { n: 1, w: 60, h: 74, d: g => taschenuhr(g, 0, 6, 22, -0.9) },
  // Gardisten: drei Fellfarben mal vier Haltungen (stehen, ausholen, stechen, laufen); der goldene trägt Rüstung
  garde: { n: 12, w: 104, h: 62, d: (g, f) => wache(g, f, 0) }, goldgarde: { n: 12, w: 112, h: 66, d: (g, f) => wache(g, f, 1) },
  schild: { n: 1, w: 48, h: 60, d: g => { g.shape([[-20, -22, 1], [0, -27], [20, -22, 1], [20, 4], [12, 19], [0, 27, 1], [-12, 19], [-20, 4]], { fill: '#8d97b5', shade: '#5a6486', s: [-3, -4], hi: '#dfe6f2', h: [2, 3], w: 3 }); g.shape([[-15, -17, 1], [0, -21], [15, -17, 1], [15, 3], [9, 14], [0, 20, 1], [-9, 14], [-15, 3]], { fill: '#d9483b', shade: '#9a2a3c', s: [-3, -4], w: 2 }); g.shape(ell(0, 2, 6, 5.4), { fill: '#fff6e4', line: 0 }); for (const [x, y] of [[-8, -6], [-2.7, -10], [2.7, -10], [8, -6]]) g.dot(x, y, 2.5, '#fff6e4'); for (const [x, y] of [[-17, -20], [17, -20], [0, 23]]) g.dot(x, y, 1.7); } },
  kugel: { n: 1, w: 24, h: 24, d: g => { blob(g, 0, 0, 9.4, '#5b6172', '#2f3346', 2.2); g.dot(-3.2, -3.6, 2.3, '#c3ccda'); } },
};

// ---------- Platzer: jede Glibbersorte spritzt in ihrer Farbe ----------
export const SPLAT_N = 6;
export function splat(g, f, col, dk, seed) {
  const q = rand(seed * 31 + f), hi = '#ffffffcc';
  if (f === 0) { g.shape(burst(9, 25, 19, 0.22, seed), { fill: col, shade: dk, s: [-6, -6], w: 3 }); g.shape(burst(7, 12, 7, 0.3, seed + 3), { fill: '#fffdf0', line: 0 }); return; }
  if (f === 1) { g.shape(burst(10, 39, 20, 0.42, seed), { fill: col, shade: dk, s: [-7, -6], w: 3 }); g.shape(burst(9, 20, 9, 0.4, seed + 3, 1), { fill: '#fffdf0', line: 0 }); return; }
  if (f === 2) { g.shape(burst(10, 50, 27, 0.45, seed), { fill: col, shade: dk, s: [-6, -6], w: 2.8 }); hole(g, 21, 1, 11, seed); g.stroke([[-34, -16], [-25, -25]], 3, hi, 0.5, 0.2); return; }
  const R = [0, 0, 0, 51, 59, 63][f], z = [0, 0, 0, 8.6, 5.6, 2.8][f], n = f === 3 ? 10 : 9;
  for (let i = 0; i < n; i++) { const a = i / n * P2 + 0.3 * q(), r = R * (0.78 + q() * 0.28), x = cos(a) * r, y = sin(a) * r + (f - 2) * 2.5, s = z * (0.6 + q() * 0.7), t = f === 3 ? 1.7 : 1.15, c = cos(a), e = sin(a); g.shape([[1.0 * t, 0], [0.62 * t, 0.62], [-0.3, 0.62], [-1.1, 0.24], [-1.3 * t, 0], [-1.1, -0.24], [-0.3, -0.62], [0.62 * t, -0.62]].map(([u, v]) => [x + (u * c - v * e) * s, y + (u * e + v * c) * s]), { fill: col, shade: f < 5 ? dk : 0, s: [-s * 0.3, -s * 0.3], w: 2.2 - (f - 3) * 0.4 }); }
}
export function puddle(g, v, col, dk) { const q = rand(v * 7 + 3), p = burst(7, 21, 15, 0.5, v * 5 + 2, 0, 0.72); g.shape(p, { fill: col, shade: dk, s: [-3, -4], w: 1.8 }); g.stroke([[-9, -5], [-2, -8]], 2.6, '#ffffffbb', 0.5, 0.2); for (let i = 0; i < 3; i++) { const a = q() * P2; g.shape(ell(cos(a) * 25, sin(a) * 17, 2.6, 2, 0, 7), { fill: col, w: 1.3 }); } }
export const drop = (g, col, dk) => g.shape([[8, 0], [5, -4.6], [-1, -4.8], [-6, -2.4], [-10, 0, 1], [-6, 2.4], [-1, 4.8], [5, 4.6]], { fill: col, shade: dk, s: [-1, -2.4], w: 1.9 });

// ---------- Explosionen ----------
// [Kern, Zacken, Rand, Rauch, Rauchschatten, spitz?]
export const BOOM = {
  topf: ['#fffbe0', '#ffd9a8', '#d9773f', '#e8c3a0', '#a9764a', 1],
  spucke: ['#ffffff', '#f0ffc8', '#b7d97a', '#e4f5bd', '#a9cc6e', 0], muffin: ['#fffbe0', '#ffdf9a', '#e8954a', '#f7dcae', '#c99a62', 0], torte: ['#ffffff', '#ffd6e4', '#f0709a', '#fff3e0', '#f2a9c0', 0], chili: ['#fff3b0', '#ff9a3a', '#e0322a', '#f7b06a', '#b8503a', 1], saft: ['#fbffd0', '#d8ff6a', '#7fc020', '#b8f04a', '#6fae1c', 0], beben: ['#fffbe0', '#ffe0a8', '#a9764a', '#e8cfa8', '#a9825e', 1],
  nuss: ['#fffbe0', '#ffd34d', '#f0732d', '#f3dcc0', '#c9a489', 1], honig: ['#fff6c0', '#ffd873', '#f5b52e', '#f5b52e', '#c97f14', 0], frost: ['#ffffff', '#d8f3ff', '#6fb9ee', '#eaf6ff', '#a6c9ec', 1], feuer: ['#fff3b0', '#ffb02e', '#e8432a', '#7a5a68', '#4d3a4c', 1], gas: ['#efffb8', '#c9e65a', '#8fb52e', '#b7d64a', '#7f9f2c', 0], lila: ['#f7e8ff', '#d9b3f7', '#9a63d6', '#cfa7ee', '#9a6fc4', 0],
  stich: ['#ffffff', '#ffe27a', '#ff6a3a', '#ffd0a0', '#e08a5a', 1], wolle: ['#ffffff', '#fff3d6', '#e8d2b4', '#fff8e8', '#d8c6b0', 0], ei: ['#fffdf0', '#ffd34d', '#fff6e4', '#fff6e4', '#e0cfa8', 0], bunt: ['#fff6df', '#ffd34d', '#e8689f', '#8fd9a0', '#6fa8e8', 0], erde: ['#fffbe0', '#ffe0a8', '#c98a4e', '#f3dcc0', '#c9a489', 0], licht: ['#ffffff', '#e6fbff', '#7fd8f0', '#d8f8ff', '#8fd8ee', 1], glibber: ['#f7ffd8', '#b8ec7a', '#5cbf45', '#8bd05a', '#4c9238', 0],
};
export const BOOM_N = 7;
export function boom(g, f, k, seed = 4) {
  const [c, m, o, s, sd, sh] = BOOM[k];
  if (f === 0) { g.shape(burst(8, 22, 14, 0.2, seed, sh), { fill: c, w: 3 }); return; }
  if (f === 1) { g.shape(burst(11, 48, 24, 0.35, seed, sh), { fill: o, w: 3.4 }); g.shape(burst(11, 34, 18, 0.3, seed, sh), { fill: m, line: 0 }); g.shape(burst(9, 20, 12, 0.2, seed, sh), { fill: c, line: 0 }); return; }
  if (f === 2) { g.shape(burst(12, 60, 37, 0.32, seed, sh), { fill: o, w: 3.6 }); g.shape(burst(12, 46, 27, 0.3, seed, sh), { fill: m, line: 0 }); g.shape(burst(8, 27, 15, 0.3, seed, sh), { fill: c, line: 0 }); return; }
  const q = rand(seed + 9), n = 9, R = [0, 0, 0, 43, 50, 55, 59][f], z = [0, 0, 0, 19, 14.5, 9.5, 4.6][f];
  if (f === 3) { g.shape(burst(10, 46, 34, 0.25, seed), { fill: m, w: 2.8 }); }
  const l1 = [], l2 = []; for (let i = 0; i < n; i++) { const a = i / n * P2 + q() * 0.4, r = R * (0.82 + q() * 0.25), zz = z * (0.7 + q() * 0.55); (f === 3 && i % 3 === 0 ? l2 : l1).push([cos(a) * r, sin(a) * r - (f - 3) * 3, zz]); }
  cloud(g, l1, s, sd, 2.6 - (f - 3) * 0.35); if (l2.length) cloud(g, l2, o, m, 2.6);
  if (f === 3) hole(g, 25, 1, 10, seed);
}

/** Schnappis Maul schießt aus dem Boden, schnappt zu, schluckt und verschwindet wieder: f = Bild 0–9, Boden bei y = 0 */
export function maulbild(g, f) {
  const H = [0, 0.45, 1, 1.06, 0.92, 1, 0.97, 0.9, 0.5, 0][f], A = [0, 0.5, 1.25, 1.35, 0, 0.02, 0.1, 0, 0.05, 0][f], c = g.c, by = 0;
  const erd = (v, k) => { for (const [x, y, r, q] of [[-30, 2, 10, 0.2], [-15, 6, 11, 0], [3, 8, 12, 0.1], [20, 5, 11, 0], [33, 1, 9, -0.2]]) g.shape(ell(x * k, by - 4 + (v ? y : -y * 0.7) * k, r * k, r * 0.62 * k, q, 9), { fill: v ? '#a06a42' : '#7a4a34', shade: v ? '#6b4530' : '#54302a', s: [-2, -4], w: 2.4 }); };
  if (f === 0) { erd(0, 0.62); erd(1, 0.62); g.stroke([[-20, by - 8], [-8, by - 14], [0, by - 7], [9, by - 15], [20, by - 8]], 3, INK, 0.4, 0.4); return; }
  if (f === 9) { erd(0, 0.72); g.shape(ell(0, by - 3, 20, 8), { fill: '#3a2028', w: 2.4 }); erd(1, 0.72); return; }
  erd(0, 1); c.save(); c.beginPath(); c.rect(-90, -160, 180, 162); c.clip(); const top = by - 50 * H, sw = f === 4 ? 1.12 : 1;
  g.limb([[0, by + 20], [f === 3 ? 2 : -2, by - 10], [0, top + 6]], 15 * sw, '#6fbf5a', { k: 1 }); g.stroke([[-5, by], [-5, top + 12]], 3, '#b5e58a', 0.4, 0.4);
  c.translate(0, top); c.scale(0.9 * sw, f === 4 ? 0.8 : f === 5 ? 0.96 : 0.9); c.rotate(-PI / 2 + [0, 0.1, 0.06, -0.04, 0.04, 0.02, -0.03, 0.03, 0, 0][f]); const K = g.kopf || { f: '#6fbf5a', d: '#35804a', hi: '#b5e58a' }; if (g.zub) g.zub('kranz', A); klappmaul(g, A, { auge: 0, ...K }); if (f === 5 || f === 6) { const r = f === 5 ? 1 : 0.6; g.shape(ell(20, -26 * r, 12 * r, 10 * r), { fill: K.f, shade: K.d, s: [-3, -3], hi: K.hi, h: [2, 3], w: 2.6 }); g.shape(ell(18, 24 * r, 12 * r, 10 * r), { fill: K.f, shade: K.d, s: [-3, -3], w: 2.6 }); }
  c.restore(); erd(1, 1);
}

// ---------- kleine Bildfolgen ----------
export const FX = {
  hit: { n: 4, s: 64, d: (g, f) => { const R = [13, 26, 30, 0][f]; if (f < 2) { g.shape(burst(8, R, R * 0.42, 0.3, 3, 1), { fill: '#fffdf0', w: 2.6 }); if (f) g.shape(burst(8, R * 0.55, R * 0.26, 0.2, 3, 1), { fill: '#ffd34d', line: 0 }); } else for (let i = 0; i < 8; i++) { const a = i * PI / 4 + 0.2, r0 = f === 2 ? 17 : 26, r1 = f === 2 ? 30 : 31; g.stroke([[cos(a) * r0, sin(a) * r0], [cos(a) * r1, sin(a) * r1]], f === 2 ? 4 : 2.6, INK, 0.7, 0.1); } } },
  pling: { n: 4, s: 64, d: (g, f) => { const r = [10, 19, 25, 28][f]; if (f < 3) g.shape(burst(4, r, r * 0.28, 0.05, 2, 1, 1, f * 0.12), { fill: '#e9f4ff', shade: '#9fb7d6', s: [-2, -2], w: 2.4 }); else for (let i = 0; i < 4; i++) { const a = i * PI / 2; g.stroke([[cos(a) * 20, sin(a) * 20], [cos(a) * 28, sin(a) * 28]], 2.6, INK, 0.7, 0.1); } } },
  staub: { n: 6, s: 64, d: (g, f) => { const q = rand(8), z = [6, 9, 8.6, 6.6, 4.2, 2][f], R = [6, 14, 20, 25, 28, 30][f], l = []; for (let i = 0; i < 6; i++) { const a = PI + (i + 0.5) / 6 * PI, m = i === 0 || i === 5 ? 1.15 : 0.85; l.push([cos(a) * R, 6 + sin(a) * R * 0.34 - f * 0.8, z * m * (0.8 + q() * 0.3)]); } cloud(g, l, '#f4e4c4', '#d2b88e', 2 - f * 0.18); } },
  rauch: { n: 5, s: 44, d: (g, f) => { const r = [6, 9, 11, 9, 5][f]; g.shape(burst(5, r + 3, r, 0.3, 12 + f), { fill: '#f3e6d2', shade: '#c4ae98', s: [-r * 0.3, -r * 0.35], w: 2 }); if (f > 1) hole(g, r * (f === 2 ? 0.3 : 0.5), 1, 8, f); } },
  muendung: { n: 3, s: 64, d: (g, f) => { const L = [18, 27, 15][f]; g.shape([[-14, 0], [-8, -6 - f], [L * 0.3, -9, 1], [L * 0.2, -4], [L, -5, 1], [L * 0.6, 0], [L * 0.9, 6, 1], [L * 0.2, 4], [L * 0.25, 9, 1], [-8, 6 + f]], { fill: f === 2 ? '#f7a13c' : '#ffd34d', w: 2.6 }); if (f < 2) g.shape([[-9, 0], [-4, -4], [L * 0.45, 0, 1], [-4, 4]], { fill: '#fffdf0', line: 0 }); } },
  kralle: { n: 4, s: 96, d: (g, f) => { // drei Kratzer, schräg gezogen
    const [a, b, w] = [[-1, -0.1, 0.8], [-1, 0.75, 1], [-0.75, 1, 0.8], [0, 1, 0.35]][f]; for (const [o, L, c] of [[-15, 25, 5], [0, 33, 0], [15, 25, -5]]) { const O = [], U = []; for (let i = 0; i <= 8; i++) { const t = a + (b - a) * i / 8, q = sin(i / 8 * PI) * 4.4 * w + 0.5, x = o + t * 9 + (1 - t * t) * 3.5, y = t * L + c; O.push([x - q, y]); U.unshift([x + q, y]); } g.shape([...O, ...U], { fill: '#fffdf0', shade: '#f0b25c', s: [2, 1], w: 2.5 }); } } },
  schwung: { n: 4, s: 96, d: (g, f) => { const A = [[-2.1, -1.2, 0.5], [-1.9, 0.2, 1], [-0.9, 0.9, 0.85], [0.1, 1.1, 0.4]][f], p = [], u = []; for (let i = 0; i <= 10; i++) { const t = i / 10, a = A[0] + (A[1] - A[0]) * t, w = sin(t * PI) * 11 * A[2] + 0.6; p.push([cos(a) * (38 + w * 0.3), sin(a) * (38 + w * 0.3)]); u.unshift([cos(a) * (38 - w), sin(a) * (38 - w)]); } g.shape([...p, ...u], { fill: '#fffdf0', shade: '#d9cfe6', s: [3, 3], w: 2.2 }); } },
  funkel: { n: 4, s: 36, d: (g, f) => star(g, 0, 0, [5, 11, 8, 4][f], ['#fffdf0', '#ffe27a', '#ffd34d', '#ffd34d'][f], 4) },
  frost: { n: 4, s: 44, d: (g, f) => { const r = [7, 13, 13, 10][f]; for (let i = 0; i < 3; i++) { const a = i * PI / 3 + f * 0.12; g.stroke([[cos(a) * -r, sin(a) * -r], [cos(a) * r, sin(a) * r]], 5.2, INK, 0.7, 0.7); } for (let i = 0; i < 3; i++) { const a = i * PI / 3 + f * 0.12; g.stroke([[cos(a) * -r, sin(a) * -r], [cos(a) * r, sin(a) * r]], 2.4, f > 2 ? '#a6d6f7' : '#ffffff', 0.7, 0.7); } } },
  gift: { n: 4, s: 40, d: (g, f) => { const r = [5, 8, 9, 6][f]; g.shape(ell(0, 0, r, r), { fill: f < 3 ? '#b7d64a' : '#dcef9a', shade: '#7f9f2c', s: [-r * 0.3, -r * 0.35], w: 2 }); g.dot(-r * 0.35, -r * 0.35, r * 0.2, '#fff'); if (f === 3) for (let i = 0; i < 6; i++) g.stroke([[cos(i * 1.047) * 9, sin(i * 1.047) * 9], [cos(i * 1.047) * 13, sin(i * 1.047) * 13]], 2, INK, 0.7, 0.1); } },
  flammchen: { n: 4, s: 44, d: (g, f) => { g.c.scale([0.8, 1, 0.94, 0.7][f], [0.8, 1.08, 0.9, 0.62][f]); g.c.translate(0, 9); g.c.transform(1, 0, [0, 0.16, -0.18, 0.1][f], 1, 0, 0); flame(g, 0, 0, 11); } },
  dunst: { n: 7, s: 92, d: (g, f) => dunst(g, f, '#b993ea', '#8a5cc9') },
  dunstg: { n: 7, s: 92, d: (g, f) => dunst(g, f, '#b9cf4e', '#87a02c') },
  // Wasser platscht auf: kleine Krone, die zu Tropfen zerfällt
  spritz: { n: 5, s: 64, d: (g, f) => { const R = [8, 15, 21, 25, 27][f], H = [6, 17, 15, 0, 0][f]; if (f < 3) { const p = [[-R, 9]]; for (let i = -2; i < 3; i++) { const h = H * (1 - abs(i) * 0.16) * (i % 2 ? 0.72 : 1), x = i * R * 0.42, a = i * 0.32; p.push([x + a * h - 2.2, 7 - h], [x + a * h + 2.2, 7 - h]); if (i < 2) p.push([x + R * 0.21, 6 - H * 0.15]); } g.shape([...p, [R, 9], [R * 0.6, 14], [0, 16], [-R * 0.6, 14]], { fill: '#9be3f7', shade: '#4aa8d8', s: [-2, -4], w: 2.2 }); g.stroke([[-R * 0.5, 10], [0, 12], [R * 0.5, 10]], 2, '#ffffff', 0.3, 0.3); if (f) for (const i of [-1, 0, 1]) g.shape(ell(i * R * 0.75, -H - 1 - (i ? 0 : 5) - f, 2.6, 3.2), { fill: '#cdf3ff', w: 1.5 }); } else for (let i = 0; i < 7; i++) { const a = PI + (i + 0.5) / 7 * PI, r = [4.2, 2.6][f - 3]; g.shape(ell(cos(a) * R, 8 + sin(a) * R * 0.7 + (f - 3) * 7, r, r * 1.15), { fill: '#a9e6f6', w: 1.5 }); } } },
  // Spucke klatscht auf: flache Krone, die zu Fäden zerfließt
  batz: { n: 5, s: 72, d: (g, f) => { const R = [9, 20, 28, 31, 33][f], n = 7; if (f < 3) { const p = []; for (let i = 0; i < n * 2; i++) { const a = i / n * PI, r = i % 2 ? R * 0.62 : R * (0.86 + 0.2 * ((i * 5) % 3)); p.push([cos(a) * r, sin(a) * r * 0.86]); } g.shape(p, { fill: '#d9f0a6', shade: '#9cc25e', s: [-3, -4], hi: '#f7ffe0', h: [3, 3], w: 2.6 }); if (f === 2) hole(g, 11, 1, 8, 5); else g.shape(ell(-R * 0.2, -R * 0.25, R * 0.3, R * 0.18, -0.4), { fill: '#ffffff', line: 0 }); } else for (let i = 0; i < n; i++) { const a = i / n * P2 + 0.3, r = [5, 2.8][f - 3], x = cos(a) * R, y = sin(a) * R * 0.86 + (f - 3) * 4; g.shape([[x + cos(a) * r, y + sin(a) * r], [x - sin(a) * r * 0.7, y + cos(a) * r * 0.7], [x - cos(a) * r * 2, y - sin(a) * r * 2], [x + sin(a) * r * 0.7, y - cos(a) * r * 0.7]], { fill: '#d9f0a6', shade: '#9cc25e', s: [-1, -1], w: 1.6 }); } } },
  // Stromschlag: gezackter Stern, der flackert
  strom: { n: 4, s: 64, d: (g, f) => { const r = [15, 27, 22, 0][f]; if (f < 3) { g.shape(burst(7, r, r * 0.45, 0.6, 5 + f * 3, 1), { fill: '#fff6a8', shade: '#ffc72e', s: [-3, -3], w: 2.4 }); g.shape(burst(6, r * 0.5, r * 0.22, 0.4, 9 + f, 1), { fill: '#ffffff', line: 0 }); } else for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4, x = cos(a) * 21, y = sin(a) * 21; g.stroke([[x, y, 1], [x + cos(a + 0.8) * 5, y + sin(a + 0.8) * 5, 1], [x + cos(a) * 9, y + sin(a) * 9, 1]], 2.4, INK, 0.8, 0.3); } } },
  poof: { n: 6, s: 90, d: (g, f) => { const q = rand(15), R = [6, 18, 27, 33, 36, 38][f], z = [15, 15, 12.5, 9, 5.6, 2.6][f], l = []; for (let i = 0; i < 8; i++) { const a = i / 8 * P2 + 0.2; l.push([cos(a) * R, sin(a) * R * 0.85, z * (0.75 + q() * 0.4)]); } if (f < 2) l.push([0, 0, z]); cloud(g, l, PAPER, '#dcc79f', 2.6 - f * 0.25); } },
};

// ---------- einzelne Teilchen ----------
export const BIT = {
  spucke: g => { g.shape([[7, 0], [2, 5.4], [-5, 4], [-10, 0, 1], [-4, -4.6], [3, -5]], { fill: '#d9f0a6', shade: '#9cc25e', s: [-1.4, -2], w: 1.8 }); g.dot(1, -1.6, 1.5, '#ffffff'); },
  // angespuckt: Ein Batzen sitzt auf dem Kopf und läuft in Fäden herunter
  batzen: g => { g.shape([[-19, -3], [-13, -13], [0, -17], [13, -13], [20, -3], [19, 8], [15, 13], [11, 5], [6, 1], [4, 13], [0, 19], [-4, 12], [-7, 2], [-11, 7], [-15, 10]], { fill: '#d9f0a6', shade: '#9cc25e', s: [-3, -4], hi: '#f7ffe0', h: [2, 3], w: 2.2 }); g.shape(ell(-7, -8, 4, 2.4, -0.4), { fill: '#ffffff', line: 0 }); g.dot(9, -5, 1.8, '#ffffff'); },
  dornk: g => g.stroke([[-6, 0], [6, 0]], 3.4, '#f6fbdc', 1, 0.2),
  streusel0: g => { g.stroke([[-4, 0], [4, 0]], 6.4, INK, 1, 1); g.stroke([[-4, 0], [4, 0]], 3.4, '#f0709a', 1, 1); }, streusel1: g => { g.stroke([[-4, 0], [4, 0]], 6.4, INK, 1, 1); g.stroke([[-4, 0], [4, 0]], 3.4, '#4fb0e0', 1, 1); }, streusel2: g => { g.stroke([[-4, 0], [4, 0]], 6.4, INK, 1, 1); g.stroke([[-4, 0], [4, 0]], 3.4, '#ffd34d', 1, 1); },
  kirsche: g => { g.stroke([[0, -3], [4, -12]], 2, INK, 1, 0.5); g.shape(ell(0, 2, 6, 5.8), { fill: '#d9263f', shade: '#8f1730', s: [-1.6, -2], w: 1.9 }); g.dot(-2, 0, 1.4, '#ffffff'); },
  stueck: g => { g.shape([[-16, 2, 1], [14, -6, 1], [17, 0], [17, 11, 1], [-15, 14, 1]], { fill: '#f7d58c', shade: '#d09a45', s: [-2, -3], w: 2.4 }); g.stroke([[-14, 8], [16, 4]], 3, '#e8587c', 1, 1); g.shape([[-18, 2, 1], [-4, -8], [8, -12], [16, -7, 1], [17, -2], [10, 0], [2, 2], [-6, 4], [-15, 6]], { fill: '#fff3e0', shade: '#f7a3bc', s: [-1, -3], w: 2.2 }); g.shape(ell(8, -15, 5, 4.8), { fill: '#d9263f', w: 1.8 }); },
  // römische Ziffern fliegen aus dem Zeitkreis
  rom0: g => rom(g, [[[-9, -8], [3, 8]], [[3, -8], [-9, 8]], [[9, -8], [9, 8]]]), rom1: g => rom(g, [[[-8, -8], [-2, 8]], [[4, -8], [-2, 8]], [[9, -8], [9, 8]]]), rom2: g => rom(g, [[[-6, -8], [-6, 8]], [[0, -8], [0, 8]], [[6, -8], [6, 8]]]), rom3: g => rom(g, [[[-9, -8], [-9, 8]], [[-3, -8], [9, 8]], [[9, -8], [-3, 8]]]),
  scherbe: g => { g.shape([[-9, -5, 1], [6, -8, 1], [10, 2, 1], [-2, 8, 1]], { fill: '#d9773f', shade: '#9a4a22', s: [-2, -2], w: 2 }); g.stroke([[-5, -3], [4, -5]], 1.8, '#f3ab78', 0.4, 0.3); },
  katzengeist: g => { // ein Leben schwebt davon
    g.shape([[-15, 15], [-17, 0], [-15, -12], [-14, -24, 1], [-6, -18], [6, -18], [14, -24, 1], [15, -12], [17, 0], [13, 13], [20, 22, 1], [7, 20], [-3, 23], [-9, 18]], { fill: '#f6fbff', shade: '#bcd7ee', s: [-3, -3], w: 2.3 }); for (const s of [-1, 1]) { g.stroke([[s * 9.6, -6], [s * 6.4, -8.4], [s * 3.4, -6]], 1.8, INK); g.stroke([[s * 9, 0.6], [s * 18, -1.6]], 1.2, INK, 0.7, 0.3); }
    g.shape([[-2, -2.4], [2, -2.4], [0, 0.2, 1]], { fill: '#f48fb8', w: 1.1 }); g.stroke([[-3.6, 2.4], [-1.4, 3.4], [0, 1.6], [1.4, 3.4], [3.6, 2.4]], 1.3, INK); g.stroke(ell(0, -30, 10, 3.2, 0, 16), 4.4, INK); g.stroke(ell(0, -30, 10, 3.2, 0, 16), 2.2, '#ffd34d'); },
  zahnr: g => { const p = []; for (let i = 0; i < 8; i++) for (const [k, r] of [[0, 12], [0.4, 12], [0.5, 8.6], [0.9, 8.6]]) { const a = (i + k) / 8 * P2; p.push([cos(a) * r, sin(a) * r, 1]); } g.shape(p, { fill: '#ffd34d', shade: '#c98a16', s: [-2, -2], w: 2 }); g.shape(ell(0, 0, 3.6, 3.6), { fill: '#a86a10', w: 1.5 }); },
  zahnm: g => g.shape([[-5, -7, 1], [5, -7, 1], [1, 9, 1]], { fill: '#fffdf4', shade: '#d9d3c0', s: [-1, 0], w: 1.8 }),
  saft: g => { g.shape([[8, 0], [2, 6], [-5, 4.6], [-11, 0, 1], [-4, -5], [3, -5.6]], { fill: '#b8f04a', shade: '#6fae1c', s: [-1.4, -2], w: 1.8 }); g.dot(1.4, -1.8, 1.6, '#ffffff'); },

  feder1: g => g.shape([[-8, 2, 1], [-3, -4], [5, -4], [9, 0, 1], [2, 4]], { fill: '#fff6e4', shade: '#d6bfa0', s: [0, -2], w: 1.6 }),
  erde: g => g.shape([[-6, 1, 1], [-3, -5, 1], [4, -4, 1], [6, 2, 1], [0, 5, 1]], { fill: '#8a5a3a', shade: '#5b3526', s: [-2, -2], w: 1.7 }),
  feder2: g => { g.shape([[-11, 2, 1], [-3, -4], [6, -4], [12, 0, 1], [3, 4]], { fill: '#33407a', shade: '#171a38', s: [0, -2], w: 1.6 }); g.stroke([[-6, 0], [6, -1]], 1.6, '#3fae9a', 0.5, 0.2); },
  // schlafende Glibber: Zipfelmütze und kleine Zs
  zz: g => { const p = [[-6, -7, 1], [7, -7, 1], [-6, 7, 1], [7, 7, 1]]; g.stroke(p, 7, INK, 1, 1); g.stroke(p, 3.4, '#cfe4ff', 1, 1); },
  zipfel: g => { g.shape([[-2, -13], [14, -14], [25, -3], [28, 9], [21, 8], [14, 0], [4, -2]], { fill: '#3f8fd2', shade: '#245a94', s: [-2, -3], w: 2.2 }); g.shape(ell(26, 11, 5, 4.8), { fill: '#fff6e4', w: 1.9 }); g.shape([[-17, 7], [-13, -7], [0, -15], [13, -11], [19, 0], [19, 8], [2, 3]], { fill: '#3f8fd2', shade: '#245a94', s: [-3, -4], w: 2.4 }); g.shape([[-20, 9], [-18, 3], [0, -2], [19, 2], [22, 9], [17, 12], [0, 7], [-15, 12]], { fill: '#fff6e4', shade: '#d9cbb5', s: [-1, -2], w: 2.2 }); },
  schaumb: g => { cloud(g, [[-5, 2, 5.6], [5, 2, 5.2], [0, -4, 5.8]], '#ffffff', '#b9def0', 1.8); g.dot(-2, -5, 1.5, '#ffffff'); },
  moehre: g => g.shape([[-7, -3], [2, -3.4], [9, 0, 1], [2, 3.4], [-7, 3]], { fill: '#f0803a', shade: '#c2541c', s: [-1, -2], w: 1.7 }),
  stecker: g => stecker(g, -3, 0, 0, 0.62, '#f0803a'),
  blatt: g => { g.shape([[-9, 0, 1], [-2, -5], [6, -4], [10, 0, 1], [3, 4], [-4, 4]], { fill: '#6da544', shade: '#3f7a2c', s: [0, -2], w: 1.7 }); g.stroke([[-9, 0], [7, 0]], 1.1, '#2f5a22'); },
  span: g => g.shape([[-8, -2, 1], [7, -3, 1], [8, 2, 1], [-7, 3, 1]], { fill: '#e6c08e', shade: '#a9713f', s: [0, -2], w: 1.6 }),
  schale: g => g.shape([[-7, 2], [-4, -5], [4, -5], [7, 1, 1], [2, 0], [-2, 4]], { fill: '#b87a45', shade: '#7d4a28', s: [-1, -2], w: 1.7 }),
  eis: g => g.shape([[-3, -9, 1], [3, -7, 1], [5, 5, 1], [0, 9, 1], [-5, 4, 1]], { fill: '#d8f3ff', shade: '#8fc3ee', s: [-2, 0], w: 1.8 }),
  wolle: g => g.shape(burst(6, 7.5, 5.4, 0.2, 3), { fill: '#fff8e8', shade: '#d8c6b0', s: [-2, -2], w: 1.7 }),
  note1: g => { g.stroke([[4, 7], [4, -10]], 3, INK, 1, 1); g.stroke([[4, -10], [11, -6], [10, -1]], 3, INK, 1, 0.4); g.shape(ell(-0.5, 8, 5.6, 4.2, -0.4), { fill: '#d9483b', w: 2 }); },
  note2: g => { g.stroke([[-5, 7], [-5, -9], [9, -11], [9, 5]], 3, INK, 1, 1); g.stroke([[-5, -8], [9, -10]], 4, INK, 1, 1); g.shape(ell(-8.5, 8, 5, 3.9, -0.4), { fill: '#3f7fae', w: 2 }); g.shape(ell(5.5, 6, 5, 3.9, -0.4), { fill: '#3f7fae', w: 2 }); },
  muenze: g => { g.shape(ell(0, 0, 9, 9), { fill: '#ffcf4a', shade: '#d08f1c', s: [-3, -3], w: 2.4 }); g.stroke([[-3, -4], [3, -4], [3, 0], [-3, 1], [-3, 5], [4, 5]], 0.1); g.shape([[0, -5, 1], [4, 0, 1], [0, 5, 1], [-4, 0, 1]], { fill: '#fff3b0', w: 1.4 }); },
  muenze2: g => g.shape(ell(0, 0, 3.6, 9), { fill: '#f2b632', shade: '#b87a12', s: [-1, -2], w: 2.2 }),
  kruemel: g => g.shape([[-4, 2], [-2, -4], [4, -3], [4, 3]], { fill: '#e9b872', shade: '#b9803e', s: [-1, -1], w: 1.5 }),
  sahne: g => g.shape(burst(5, 7, 5, 0.2, 9), { fill: '#fff3e0', shade: '#f7a3bc', s: [-2, -2], w: 1.7 }),
  spirale: g => { const p = []; for (let i = 0; i < 26; i++) { const t = i * 0.5, r = 1 + i * 0.52; p.push([cos(t) * r, sin(t) * r]); } g.stroke(p, 5, INK, 0.5, 0.6); g.stroke(p, 2.6, '#ffe9a8', 0.5, 0.6); },
  herz: g => g.shape([[0, 9, 1], [-9, -1], [-6, -8], [0, -4, 1], [6, -8], [9, -1]], { fill: '#e0445a', shade: '#a12d44', s: [-2, -2], w: 2.1 }),
  schreck: g => { g.shape([[-6.4, -20], [0, -23], [6.4, -20], [3.4, 5, 1], [-3.4, 5, 1]], { fill: '#ff8a3c', shade: '#c94a22', s: [-2, 0], w: 2.4 }); g.shape(ell(0, 14, 5, 4.8), { fill: '#ff8a3c', shade: '#c94a22', s: [-2, 0], w: 2.4 }); },
  sterne: g => star(g, 0, 0, 9, '#ffd34d'),
  tropfen: g => g.shape([[0, -10, 1], [5, 0], [4, 6], [0, 8], [-4, 6], [-5, 0]], { fill: '#f5b52e', shade: '#c97f14', s: [-2, 0], w: 1.8 }),
  wasser: g => g.shape([[0, -9, 1], [5, 0], [4, 5], [0, 7], [-4, 5], [-5, 0]], { fill: '#8fdbe4', shade: '#3f9fc4', s: [-2, 0], w: 1.8 }),
  faden: g => { const p = [[-10, 2], [-5, -4], [0, 1], [5, 5], [10, -2]]; g.stroke(p, 4.4, INK, 1, 1); g.stroke(p, 2.2, '#fff3dc', 1, 1); },
  farbe0: g => klecks(g, 0.1), farbe1: g => klecks(g, 0.35), farbe2: g => klecks(g, 0.6), farbe3: g => klecks(g, 0.85),
  // eingesponnener Glibber
  gespinst: g => { const L = [[[-21, -12], [0, -17], [21, -11]], [[-23, 0], [0, -5], [23, 1]], [[-21, 12], [0, 8], [21, 13]], [[-13, -21], [-16, 0], [-12, 21]], [[1, -22], [0, 0], [1, 22]], [[14, -20], [16, 0], [12, 21]]]; for (const p of L) g.stroke(p, 4.6, INK, 0.7, 0.7); for (const p of L) g.stroke(p, 2.4, '#fff3dc', 0.8, 0.8); for (const [x, y] of [[-15, -14], [0, -5], [15, 0], [-15, 11], [14, 12]]) g.dot(x, y, 2.2, '#fff3dc'); },
  spore: g => { g.shape(ell(0, 0, 5, 5), { fill: '#d9b3f7', w: 1.6 }); g.dot(-1.4, -1.4, 1.3, '#fff'); },
  pfeil: g => g.shape([[-9, 2, 1], [0, -9, 1], [9, 2, 1], [4, 2, 1], [4, 9, 1], [-4, 9, 1], [-4, 2, 1]], { fill: '#8bd05a', shade: '#4c9238', s: [-2, 0], w: 2 }),
  eisblock: g => { g.shape([[-21, -17, 1], [-15, -24, 1], [12, -25, 1], [22, -18, 1], [24, 14, 1], [17, 23, 1], [-14, 24, 1], [-24, 17, 1]], { fill: '#bfe6fbb0', shade: '#7fb8e8b0', s: [-5, -5], w: 2.6 }); g.stroke([[-13, -15], [-8, 2]], 4, '#ffffffdd', 0.5, 0.2); g.stroke([[-5, -17], [-3, -9]], 3, '#ffffffdd', 0.5, 0.2); g.stroke([[10, 12], [16, 6]], 3, '#ffffffcc', 0.5, 0.2); },
  zuckerguss: g => { g.shape([[-20, 2], [-20, -9], [-9, -18], [4, -19], [16, -13], [21, -2], [20, 6], [15, 9], [12, 2], [7, 1], [5, 13], [0, 14], [-2, 2], [-8, 2], [-11, 9], [-16, 9]], { fill: '#f5b52ed8', hi: '#ffdf7c', h: [2, 3], w: 2.2 }); },
  kruste: g => { g.shape([[-20, 6, 1], [-22, -7], [-12, -19], [2, -22], [15, -17], [22, -5], [20, 7, 1], [12, 3, 1], [5, 8, 1], [-3, 3, 1], [-11, 8, 1]], { fill: '#d9a35f', shade: '#a06a34', s: [-4, -5], w: 2.6 }); for (const [x, y] of [[-12, -6], [-3, -13], [8, -8], [14, -2], [0, -2]]) g.dot(x, y, 2, '#8a5428'); },
  laub: g => { for (const [x, y, r, c] of [[-15, -5, -0.9, '#5a9a3c'], [14, -7, 0.8, '#4c8a34'], [-7, -14, -0.4, '#6da544'], [7, -15, 0.4, '#5a9a3c'], [0, -9, 0, '#7fb850']]) { g.c.save(); g.c.translate(x, y); g.c.rotate(r); g.shape([[0, 7, 1], [-6, 0], [-4, -8], [0, -13, 1], [4, -8], [6, 0]], { fill: c, shade: '#2f5a22', s: [-2, 0], w: 1.9 }); g.stroke([[0, 6], [0, -8]], 1.2, '#2f5a22'); g.c.restore(); } },
  plus: g => g.shape([[-3, -9, 1], [3, -9, 1], [3, -3, 1], [9, -3, 1], [9, 3, 1], [3, 3, 1], [3, 9, 1], [-3, 9, 1], [-3, 3, 1], [-9, 3, 1], [-9, -3, 1], [-3, -3, 1]], { fill: '#ff8fb0', shade: '#d04a78', s: [-2, -2], w: 2 }),
  leim: g => g.shape(burst(6, 13, 9, 0.3, 14, 0, 0.8), { fill: '#fff3e0', shade: '#f7a3bc', s: [-3, -3], w: 2.2 }),
  // Nadel über dem Eingang: Hier kommen die Glibber heraus
  nadel: g => { g.shape([[0, 31, 1], [-9, 14], [-20, 4], [-22, -10], [-14, -24], [0, -29], [14, -24], [22, -10], [20, 4], [9, 14]], { fill: '#f0473f', shade: '#b52a3c', s: [-3, -3], w: 2.8 }); g.shape(ell(0, -8, 15.5, 15), { fill: '#fff6df', w: 1.8 }); g.shape([[-11, 1], [-11, -8], [-6, -16], [2, -17], [9, -12], [11, -3], [10, 2], [3, 3.4], [-6, 3.4]], { fill: '#7ed04f', shade: '#4c9238', s: [-2, -2], w: 2 }); for (const x of [-4, 4]) { g.dot(x, -8, 3.4, '#fff'); g.dot(x + 0.7, -7.6, 1.7, INK); } g.stroke([[-3, -2], [0, -0.6], [3, -2]], 1.6, INK); },
  // ---------- Leben in der Landschaft ----------
  falter0: g => falter(g, '#ff9ab4', '#ffe0ea'), falter1: g => falter(g, '#ffc24a', '#fff2b8'), falter2: g => falter(g, '#7cb8ff', '#dcf0ff'), falter3: g => falter(g, '#ffffff', '#ffe9a0'),
  libelle0: g => libelle(g, 0), libelle1: g => libelle(g, 1),
  moewe: g => { g.shape([[-24, -5, 1], [-13, -11], [-3, -2], [0, 0], [3, -2], [13, -11], [24, -5, 1], [13, -5], [5, 4], [0, 7], [-5, 4], [-13, -5]], { fill: '#ffffff', shade: '#cfdcec', s: [0, -2], w: 2 }); g.dot(0, 2, 1.8, '#ffb03a'); },
  // Papierflieger, schaut nach rechts
  flieger: g => { g.shape([[26, -3, 1], [-20, -17, 1], [-10, -2, 1]], { fill: '#ffffff', w: 1.9, ink: '#5a6a94' }); g.shape([[26, -3, 1], [-10, -2, 1], [-15, 15, 1], [-3, 5, 1]], { fill: '#d4e2f8', w: 1.9, ink: '#5a6a94' }); g.shape([[26, -3, 1], [-3, 5, 1], [4, 15, 1]], { fill: '#f4f8ff', w: 1.9, ink: '#5a6a94' }); for (const y of [-10, -7]) g.stroke([[-12, y], [2, y + 2.6]], 1.4, '#f0566a', 0.6, 0.4); },
  // Noten in drei Farben und Formen
  ...Object.fromEntries([['#8a6cd8', '#c4aef8'], ['#f0566a', '#ffa4ac'], ['#f0a02e', '#ffdc84']].map(([c, l], i) => ['note' + i, g => { const kopf = (x, y) => g.shape(ell(x, y, 7.4, 5.6, -0.35), { fill: c, hi: l, h: [1.4, 1.6], w: 1.8 }); if (i === 1) { g.stroke([[-5, 8], [-5, -14]], 5, INK, 1, 1); g.stroke([[14, 5], [14, -17]], 5, INK, 1, 1); g.stroke([[-5, -14], [14, -17]], 9, INK, 1, 1); g.stroke([[-5, 8], [-5, -14]], 2.4, c, 1, 1); g.stroke([[14, 5], [14, -17]], 2.4, c, 1, 1); g.stroke([[-5, -14], [14, -17]], 5.6, c, 1, 1); kopf(-11, 10); kopf(8, 7); } else { g.stroke([[5, 9], [5, -17]], 5, INK, 1, 1); g.stroke([[5, -17], [13, -9], [i ? 16 : 14, 0]], 6, INK, 1, 0.4); g.stroke([[5, 9], [5, -17]], 2.4, c, 1, 1); g.stroke([[5, -17], [13, -9], [i ? 16 : 14, 0]], 3.2, c, 1, 0.3); kopf(-1, 10); } }])),
  // Dampfkringel
  dampf: g => { g.c.globalAlpha = 0.7; g.stroke([[-5, 17], [-10, 9], [-1, 1], [6, -7], [-3, -17]], 6.4, '#ffffff', 0.2, 0.1); g.c.globalAlpha = 0.5; g.stroke([[8, 15], [5, 8], [11, 1], [8, -7]], 4.4, '#ffffff', 0.2, 0.1); g.c.globalAlpha = 1; },
  bluete: g => g.shape([[0, -7], [5, -2], [4, 5], [0, 7, 1], [-4, 5], [-5, -2]], { fill: '#ffc4da', shade: '#f59ac0', s: [-2, -1], w: 1.4, ink: '#b85c88' }),
  herbst0: g => ahorn(g, '#f07a3c', '#c84a34'), herbst1: g => ahorn(g, '#ffc24a', '#e0903a'), herbst2: g => ahorn(g, '#e8564c', '#b03a40'),
  // Platzeffekte aus dem Picknick-Pass
  bluete1: g => g.shape([[0, -7], [5, -2], [4, 5], [0, 7, 1], [-4, 5], [-5, -2]], { fill: '#ffffff', shade: '#d4c8ee', s: [-2, -1], w: 1.4, ink: '#8a78b8' }), bluete2: g => g.shape([[0, -7], [5, -2], [4, 5], [0, 7, 1], [-4, 5], [-5, -2]], { fill: '#c49af0', shade: '#8a5ac8', s: [-2, -1], w: 1.4, ink: '#5b3a8a' }),
  feder3: g => feder(g, '#ffe27a', '#d8a83a'), feder4: g => feder(g, '#ffffff', '#c8d4e8'), feder5: g => feder(g, '#a8dcf8', '#5c9cc8'),
  kaefer: g => { for (const s of [-1, 1]) { g.stroke([[s * 3, -8], [s * 6, -14]], 2, INK, 1, 1); for (const y of [-1, 5]) g.stroke([[s * 8, y], [s * 13, y + 2]], 2, INK, 1, 1); } g.shape(ell(0, -7, 6, 5), { fill: '#33203c', w: 1.6 }); g.shape(ell(0, 2, 10.5, 10), { fill: '#f0434c', shade: '#b0243a', s: [-2, -2], w: 2.2 }); g.stroke([[0, -7], [0, 12]], 2, INK, 1, 1); for (const [x, y] of [[-5, -1], [5, -1], [-5, 6], [5, 6]]) g.dot(x, y, 2.3, INK); for (const s of [-1, 1]) g.dot(s * 2.6, -9, 1.5, '#ffffff'); },
  geist: g => { g.shape([[-9, 12], [-11, 0], [-8, -10], [0, -14], [8, -10], [11, 0], [9, 12], [5, 8], [0, 13], [-5, 8]], { fill: '#ffffff', shade: '#c4bce6', s: [-3, -2], w: 2.2 }); for (const s of [-1, 1]) { g.shape(ell(s * 3.6, -4, 2, 2.9), { fill: INK, line: 0 }); g.dot(s * 7, 1, 1.7, '#ffb0c4'); } g.shape(ell(0, 2, 2, 2.6), { fill: INK, line: 0 }); },
  leucht: g => { g.c.globalAlpha = 0.28; g.dot(0, 1, 13, '#e8ff7a'); g.c.globalAlpha = 0.45; g.dot(0, 2, 8.5, '#f4ffa0'); g.c.globalAlpha = 1; for (const s of [-1, 1]) g.shape(ell(s * 4.4, -4, 4, 2.4, s * 0.5), { fill: '#e6f4ff', w: 1.2 }); g.shape(ell(0, 3, 3.8, 5), { fill: '#f8ff8a', shade: '#c4dc2e', s: [-1, -1], w: 1.5 }); g.dot(0, -4.4, 2.7, INK); },
  funk0: g => { g.c.globalAlpha = 0.35; g.dot(0, 0, 11, '#ff9a2e'); g.c.globalAlpha = 1; g.dot(0, 0, 6, '#ffb02e'); g.dot(0, 0, 3.4, '#fff3b0'); }, funk1: g => g.shape([[0, -12, 1], [2.8, -2.8], [12, 0, 1], [2.8, 2.8], [0, 12, 1], [-2.8, 2.8], [-12, 0, 1], [-2.8, -2.8]], { fill: '#ffe07a', w: 1.6, ink: '#e0701e' }),
  stern1: g => star(g, 0, 0, 9, '#ffffff'),
  konf0: g => konf(g, '#ff6f91'), konf1: g => konf(g, '#5cc4e8'), konf2: g => konf(g, '#ffd34d'), konf3: g => konf(g, '#b48cff'),
  flocke: g => { for (let i = 0; i < 3; i++) { const a = i * PI / 3; g.stroke([[cos(a) * -9, sin(a) * -9], [cos(a) * 9, sin(a) * 9]], 4.6, '#8fb4e4', 1, 1); } for (let i = 0; i < 3; i++) { const a = i * PI / 3; g.stroke([[cos(a) * -9, sin(a) * -9], [cos(a) * 9, sin(a) * 9]], 2.6, '#ffffff', 1, 1); } g.dot(0, 0, 3, '#ffffff'); },
  glanz: g => g.shape([[0, -13, 1], [2.6, -2.6], [13, 0, 1], [2.6, 2.6], [0, 13, 1], [-2.6, 2.6], [-13, 0, 1], [-2.6, -2.6]], { fill: '#fffbe0', w: 1.5, ink: '#e8b84a' }),
  funke: g => { g.c.globalAlpha = 0.35; g.dot(0, 0, 11, '#fff0a0'); g.c.globalAlpha = 1; g.dot(0, 0, 5, '#fff3b0'); g.dot(-1, -1, 2.2, '#ffffff'); },
  bohne: g => { g.shape(ell(0, 0, 9.5, 6.4, 0.5), { fill: '#7a4526', shade: '#4c2814', s: [-2, -2], w: 1.8 }); g.stroke([[-7, -3], [-1, 1], [7, 4]], 1.8, '#3a1c0e', 0.7, 0.7); }, mallow: g => g.shape([[-7, -6], [0, -7.5], [7, -6], [7.5, 5], [0, 7], [-7.5, 5]], { fill: '#fffaf0', shade: '#e2ccd0', s: [-2, -2], w: 1.8 }), mallow1: g => g.shape([[-7, -6], [0, -7.5], [7, -6], [7.5, 5], [0, 7], [-7.5, 5]], { fill: '#ffc4d4', shade: '#e08aa8', s: [-2, -2], w: 1.8 }),
  gold0: g => { g.c.globalAlpha = 0.35; g.dot(0, 1, 12, '#fff2a0'); g.c.globalAlpha = 1; g.shape([[0, -10, 1], [5.4, 0], [4.4, 6], [0, 8.4], [-4.4, 6], [-5.4, 0]], { fill: '#ffc83d', shade: '#e0901a', s: [-2, 0], w: 1.8 }); g.dot(-1.8, 2, 1.5, '#fff8d0'); }, gold1: g => { g.c.globalAlpha = 0.3; g.dot(0, 0, 12, '#fff2a0'); g.c.globalAlpha = 1; g.shape(Array.from({ length: 6 }, (_, i) => [cos(i * PI / 3) * 9, sin(i * PI / 3) * 9, 1]), { fill: '#ffb62e', shade: '#d8861a', s: [-2, -2], w: 1.8 }); g.shape(Array.from({ length: 6 }, (_, i) => [cos(i * PI / 3) * 4.4, sin(i * PI / 3) * 4.4, 1]), { fill: '#fff0a8', line: 0 }); },
  blase: g => { const c = g.c; c.globalAlpha = 0.35; g.dot(0, 0, 11, '#ffffff'); c.globalAlpha = 1; c.lineWidth = 2.2; c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.stroke(); g.dot(-4, -4, 2.6, '#ffffff'); },
};
const klecks = (g, t) => g.shape([[7, 0], [4, -5], [-2, -5], [-8, -2, 1], [-4, 1], [-6, 5, 1], [3, 5]], { fill: bunt(t), shade: bunt(t, 0.62), s: [-1, -2], w: 1.7 });
const feder = (g, c, d) => { g.shape([[-12, 3, 1], [-5, -4], [4, -6], [12, -2, 1], [6, 4], [-3, 5]], { fill: c, shade: d, s: [0, -2], w: 1.6 }); g.stroke([[-14, 4], [8, -1]], 1.4, d, 1, 0.4); };
const konf = (g, c) => g.shape([[-5, -3, 1], [5, -4, 1], [5, 3, 1], [-5, 4, 1]], { fill: c, line: 0 });
function falter(g, a, b) { for (const e of [-1, 1]) { g.shape([[e * 1, 0], [e * 5, -12], [e * 15, -14], [e * 17, -5], [e * 9, 1]], { fill: a, w: 1.8 }); g.shape([[e * 1, 1], [e * 10, 1], [e * 13, 8], [e * 7, 13], [e * 2, 6]], { fill: a, w: 1.8 }); g.dot(e * 11, -8, 2.8, b); g.dot(e * 8, 6, 2, b); g.stroke([[0, -8], [e * 4, -15]], 1.3, INK, 0.7, 0.7); } g.stroke([[0, -8], [0, 9]], 4, INK, 0.7, 0.5); }
function libelle(g, f) { for (const e of [-1, 1]) for (const y of [-5, 0]) { const a = f ? -0.5 : 0.25; g.shape([[0, y], [e * 9, y - 5 + a * 9], [e * 19, y - 5 + a * 15], [e * 19, y + a * 15], [e * 9, y + 1 + a * 6]], { fill: '#e4faffd0', w: 1.4, ink: '#5a98b8' }); } g.stroke([[0, -8], [0, 17]], 5, INK, 0.8, 0.5); g.stroke([[0, -7], [0, 15]], 2.8, '#46b8c8', 0.8, 0.5); g.dot(0, -10, 4, INK); g.dot(0, -10, 2.7, '#7ae0d8'); }
function ahorn(g, a, b) { g.shape([[0, 9, 1], [-7, 6, 1], [-5, 2], [-10, -2, 1], [-4, -4], [0, -11, 1], [4, -4], [10, -2, 1], [5, 2], [7, 6, 1]], { fill: a, shade: b, s: [-2, -2], w: 1.6 }); g.stroke([[0, -6], [0, 13]], 1.4, '#7c3a2c', 1, 1); }
/** flach auf dem Boden liegende Bilder */
const rom = (g, L) => { for (const l of L) g.stroke(l, 7, INK, 1, 1); for (const l of L) g.stroke(l, 3.6, '#ffe89a', 1, 1); };
export const DECAL = {
  // Zifferblatt des Zeitkreises, die Zeiger malt die Anzeige selbst
  ziffer: g => { const c = g.c; c.globalAlpha = 0.5; g.shape(ell(0, 0, 58, 58, 0, 20), { fill: '#bfe0ff', line: 0 }); c.globalAlpha = 0.95; for (const [r, w, k] of [[60, 9, INK], [60, 5, '#ffd34d'], [48, 2.4, '#6d9fe0']]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = w; c.strokeStyle = k; c.stroke(); } for (let i = 0; i < 12; i++) { const a = i * PI / 6, q = i % 3 ? 45 : 38; g.stroke([[cos(a) * q, sin(a) * q], [cos(a) * 53, sin(a) * 53]], i % 3 ? 4 : 7.5, INK, 1, 1); } c.globalAlpha = 1; },
  huf: g => { g.c.globalAlpha = 0.42; for (const [x, y] of [[-24, -20], [18, -14], [-10, 20], [32, 24]]) g.shape([[x - 13, y - 9], [x + 4, y - 11], [x + 13, y], [x + 4, y + 11], [x - 13, y + 9]], { fill: '#5b3526', line: 0 }); g.c.globalAlpha = 1; },
  sabber: g => { g.shape(burst(8, 56, 38, 0.36, 21, 0, 0.9), { fill: '#d3ec9c', shade: '#9cc25e', s: [-4, -6], w: 2.6 }); g.stroke([[-24, -14], [-8, -22]], 7, '#fbffe8', 0.5, 0.2); g.shape(ell(18, 12, 8, 6), { fill: '#eaf9c4', w: 1.6 }); },
  saft: g => { g.shape(burst(10, 58, 38, 0.36, 26, 0, 0.94), { fill: '#a8e23c', shade: '#6fae1c', s: [-4, -6], w: 2.7 }); for (const [x, y, r] of [[-20, -12, 8], [16, -16, 5], [14, 14, 9], [-14, 18, 5]]) g.shape(ell(x, y, r, r), { fill: '#dcff8a', w: 1.8 }); },
  guss: g => { g.shape(burst(9, 56, 40, 0.34, 31, 0, 0.92), { fill: '#fbc3d6', shade: '#e08cab', s: [-4, -6], w: 2.6 }); g.stroke([[-24, -14], [-8, -22]], 7, '#fff0f5', 0.5, 0.2); for (const [x, y, k] of [[14, -10, '#4fb0e0'], [-10, 12, '#ffd34d'], [22, 14, '#6fce6a'], [-28, 4, '#ffffff']]) g.stroke([[x - 4, y], [x + 4, y - 2]], 4, k, 1, 1); },
  // Laufpfeil am Eingang, Spitze nach oben
  lauf: g => { g.shape([[0, -50, 1], [54, 4, 1], [54, 48, 1], [0, 8, 1], [-54, 48, 1], [-54, 4, 1]], { fill: '#fff6df', w: 5 }); g.shape([[0, -39, 1], [46, 7, 1], [46, 33, 1], [0, -3, 1], [-46, 33, 1], [-46, 7, 1]], { fill: '#f0372f', line: 0 }); },
  ring: g => { const c = g.c; c.lineWidth = 9; c.strokeStyle = g.ink; c.beginPath(); c.arc(0, 0, 56, 0, 7); c.stroke(); c.lineWidth = 5; c.strokeStyle = '#fffdf0'; c.stroke(); },
  welle: g => { g.shape(burst(18, 62, 54, 0.1, 6), { fill: '#fffdf0', w: 3 }); hole(g, 46, 1, 26, 3); },
  honig: g => { g.shape(burst(8, 58, 42, 0.35, 4, 0, 0.92), { fill: '#f5b52e', shade: '#d18a18', s: [-4, -6], w: 2.8 }); g.stroke([[-26, -16], [-8, -24]], 7, '#ffe89a', 0.5, 0.2); g.stroke([[10, 8], [22, 4]], 5, '#ffe89a', 0.5, 0.2); },
  russ: g => { g.c.globalAlpha = 0.5; g.shape(burst(13, 52, 26, 0.5, 8, 1), { fill: INK, line: 0 }); g.c.globalAlpha = 1; },
  eisfleck: g => { g.shape(burst(9, 58, 36, 0.4, 5, 1), { fill: '#cfeaff', shade: '#9cc9ef', s: [-4, -4], w: 2.4 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; g.stroke([[0, 0], [cos(a) * 32, sin(a) * 32]], 2.2, '#fff', 0.7, 0.1); } },
  gift: g => { g.shape(burst(9, 58, 42, 0.3, 15), { fill: '#a9cc4a', shade: '#7f9f2c', s: [-4, -5], w: 2.4 }); for (const [x, y, r] of [[-20, -10, 6], [14, -18, 4], [18, 14, 7], [-10, 20, 4]]) g.shape(ell(x, y, r, r), { fill: '#dcef9a', w: 1.8 }); },
  loch: g => { g.shape(burst(8, 34, 28, 0.2, 9), { fill: '#6b4030', w: 2.4 }); g.shape(burst(8, 24, 19, 0.2, 9), { fill: '#3a2028', line: 0 }); },
};
/** nasser, dunkler Fleck unter einer Regenwolke */
DECAL.nass = g => { g.c.globalAlpha = 0.34; g.shape(burst(9, 60, 50, 0.16, 12), { fill: '#2d5f9e', line: 0 }); g.c.globalAlpha = 0.3; g.shape(burst(8, 40, 30, 0.2, 5), { fill: '#7fc0ee', line: 0 }); g.c.globalAlpha = 1; };
DECAL.eisnass = g => { g.c.globalAlpha = 0.42; g.shape(burst(9, 60, 50, 0.16, 12), { fill: '#a9d4f4', line: 0 }); g.c.globalAlpha = 0.5; g.shape(burst(8, 38, 26, 0.3, 5, 1), { fill: '#eefaff', line: 0 }); g.c.globalAlpha = 1; };
/** Brennfleck unter der großen Lupe */
DECAL.brand = g => { g.shape(burst(16, 66, 50, 0.12, 7, 1), { fill: '#f0732d', w: 3.4 }); g.shape(burst(13, 52, 42, 0.14, 9), { fill: '#ffb52e', line: 0 }); g.shape(ell(0, 0, 36, 36, 0, 16), { fill: '#ffe98a', line: 0 }); g.shape(ell(0, 0, 21, 21, 0, 14), { fill: '#fffdf0', line: 0 }); };
for (let i = 0; i < 4; i++) DECAL['farbe' + i] = g => { const t = 0.1 + i * 0.25; g.shape(burst(8, 54, 34, 0.45, 11 + i), { fill: bunt(t), shade: bunt(t, 0.72), s: [-5, -6], w: 2.6 }); g.stroke([[-22, -14], [-6, -22]], 6, '#ffffff99', 0.5, 0.2); };
DECAL.mond = g => { g.shape(ell(0, 0, 58, 58, 0, 18), { fill: '#fff6cf', shade: '#e6c98a', s: [-9, -9], w: 4 }); for (const [x, y, r] of [[-22, -16, 11], [16, 14, 15], [22, -24, 7], [-14, 26, 8]]) g.shape(ell(x, y, r, r * 0.9), { fill: '#e6c98a', shade: '#c9a765', s: [3, 3], w: 2 }); };
