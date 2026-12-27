// Wer den Turm verlässt: Schafe, Gürteltierkugeln, Elster im Flug, Nashorn im Galopp, Meerschweinchen-Garde.
// Alle sind den gemalten Figuren in img/figuren nachgezeichnet, damit sie unterwegs genauso aussehen wie zu Hause.
// Elster, Nashorn und Meerschweinchen sind in Bildpunkten der großen Vorlagen angelegt (Figur etwa 450 breit) und werden dann verkleinert.
import { ell } from './ink.js';
const { cos, sin, PI } = Math, P2 = PI * 2;
/** Kranz aus Locken */
const locken = (cx, cy, rx, ry, n, d = 3, w = 0) => { const o = []; for (let i = 0; i < n; i++) for (const [t, k] of [[0, 0], [0.22, 0.8], [0.5, 1.12], [0.78, 0.8]]) { const a = w + (i + t) / n * P2, R = k * d; o.push([cx + cos(a) * (rx + R), cy + sin(a) * (ry + R), k ? 0 : 1]); } return o; };
/** Bild an Ort und Größe; die Kontur bleibt dabei l Einheiten der äußeren Zeichnung breit */
export const inMass = (g, x, y, s, l, fn) => { const c = g.c, w = g.w; c.save(); c.translate(x, y); c.scale(s, s); g.w = l / s; fn(); g.w = w; c.restore(); };

// ---------- Schaf ----------
/** Schaf in vollem Lauf, Mitte in (x,y): black = dunkle Wolle und helles Gesicht, helm = goldener Helm, lauf = 0 trabt, 1 landet, 2 springt */
export function sheep(g, x, y, s, black, helm, lauf = 0) {
  const c = g.c, w0 = g.w, wo = black ? '#4e495c' : '#faf2e3', sh = black ? '#262231' : '#bfaaa6', fc = black ? '#eecca4' : '#4a4556', fd = black ? '#b98a62' : '#29242f', bein = black ? '#332f3d' : '#3b3645';
  const H = helm ? ['#fdc02f', '#c68a12', '#b18316'] : black ? ['#df3a3c', '#8f1f2c', '#8f1f2c'] : ['#a9bcd8', '#6f82a6', '#75849f'];
  c.save(); c.translate(x, y); c.scale(s, s); g.w = Math.max(2.3, 2.1 / s);
  const B = [[[-13, -4, 0], [-4, 2, 0], [8, 4, 0], [15, -1, 0]], [[-15, -5, -4], [-4, -3, -3], [8, 3, -4], [15, 5, -3]], [[-14, -10, -3], [-5, -11, -1], [9, 9, -2], [15, 11, -4]]][lauf];
  for (const i of [1, 3]) { const [u, d, h] = B[i]; g.limb([[u, 9], [u + d * 0.5, 15 + h * 0.5], [u + d, 20.4 + h]], 5, '#2a2633'); }
  g.shape(locken(-13.5, 0.5, 9.4, 9.6, 8, 3.2, 0.3), { fill: wo, shade: sh });
  g.shape(locken(1, 1.4, 14.5, 11.4, 10, 3.2, 0.12), { fill: wo, shade: sh });
  for (const i of [0, 2]) { const [u, d, h] = B[i]; g.limb([[u, 8], [u + d * 0.5, 14.5 + h * 0.5], [u + d, 21.4 + h]], 5.4, bein); }
  g.shape([[5, -16], [14, -21], [26, -20], [34, -13], [36.6, -3], [33, 6], [23, 10], [12, 7], [6, -2]], { fill: fc, shade: fd, in: q => q.shape([[8, 14], [13, 2], [22, -1], [31, -4], [42, -8], [44, 14]], { fill: black ? '#f6dfc0' : '#5f5a69', line: 0 }) });
  g.wange(13.6, 3, 3.6, 2.5, black ? '#f2969c' : '#d97f92', 0.8);
  g.shape([[8, -7], [0, -10], [-9, -7], [-10, -1], [-3, 2], [5, 0]], { fill: fc, shade: fd, in: q => q.shape([[4, -4.6], [-1, -6.6], [-6.6, -4], [-5, -1], [1, -1.4]], { fill: '#f3939b', line: 0 }) });
  g.eye(31, -7.6, 3.9, { ry: 1.42, look: [0.3, 0.12], p: 0.6 }); g.eye(20, -6.6, 6.2, { look: [0.32, 0.08], p: 0.52 });
  g.shape([[22, 2.6, 1], [26.4, 4], [33, 2, 1], [31, 7], [26.8, 8.2]], { fill: '#7b1c2d', w: 1.8, in: q => q.shape(ell(27.6, 8.4, 3.4, 2.4), { fill: '#f3868c', line: 0 }) });
  g.shape(ell(35, -1.4, 3, 2.6), { fill: '#f392a2', shade: '#c45f78', w: 1.7 }); g.fleck(34.4, -2.4, 1.2, 0.7, 0, 0.8);
  g.stroke([[6.4, -12], [8.6, 0], [15, 8.4]], 1.7, H[2]); if (!black) for (const [u, v] of [[14.6, -11.4], [16.4, -13]]) g.stroke([[u, v], [u - 2.4, v - 2]], 1.6);
  g.shape([[2.4, -11.6, 1], [3.6, -21.5], [10, -29.5], [20, -33], [30.4, -29.6], [36.6, -21], [38, -10.6, 1], [29, -14.6], [20, -15.8], [10.6, -14.8]], { fill: H[0], shade: H[1], in: q => q.shape([[17, -38, 1], [23.4, -38, 1], [26.4, -10, 1], [19.6, -10, 1]], { fill: '#fbf5e2', line: 0 }) });
  c.restore(); g.w = w0;
}

// ---------- Gürteltier ----------
/** eingerolltes Gürteltier, Halbmesser r. brav = lächelt statt zu brüllen (die Kleinen) */
export function rolle(g, x, y, r, rot, A, B, li = '#f1cfa3', brav = 0) {
  const c = g.c, w0 = g.w, k = p => p.map(([u, v, e]) => [u * r, v * r, e]), L = Math.max(1.5, Math.min(2.9, r * 0.13)); c.save(); c.translate(x, y); c.rotate(rot); g.w = L;
  for (const [o, i] of [[[[-0.42, -0.84], [-0.43, -1.16], [-0.28, -1.43], [-0.1, -1.4], [0.08, -1.08], [0.1, -0.86]], [[-0.26, -0.9], [-0.28, -1.12], [-0.21, -1.27], [-0.08, -1.12], [-0.03, -0.9]]], [[[0.42, -0.84], [0.48, -1.14], [0.7, -1.34], [0.86, -1.2], [0.86, -0.86], [0.7, -0.58]], [[0.52, -0.84], [0.58, -1.06], [0.71, -1.18], [0.76, -1], [0.66, -0.7]]]]) g.shape(k(o), { fill: A, shade: B, in: q => q.shape(k(i), { fill: '#f6a099', line: 0 }) });
  g.shape(ell(0, 0, r, r, 0, 18), { fill: A, shade: B, in: q => {
    for (const p of [[[-0.5, -0.9], [-0.76, -0.05], [-0.54, 0.86]], [[-0.24, -1], [-0.46, 0], [-0.21, 1]], [[-0.03, -1], [-0.17, 0], [0.06, 1.02]]]) q.stroke(k(p), r * 0.07, B);
    q.fleck(-r * 0.5, -r * 0.6, r * 0.25, r * 0.13, -0.66, 0.5);
    q.shape(k([[0.12, -1.1], [-0.04, -0.4], [-0.03, 0.2], [0.27, 1.05], [0.8, 1], [1.2, 0.2], [1.2, -0.7], [0.7, -1.1]]), { fill: li, shade: '#c99a68', w: L * 0.92 });
    q.shape(k([[0.12, -1.1, 1], [-0.07, -0.37, 1], [0.24, -0.47], [0.6, -0.46], [1.06, -0.34, 1], [1.1, -1.1, 1]]), { fill: A, shade: B, w: L * 0.92, in: z => { for (const p of [[[0.34, -1.1], [0.31, -0.4]], [[0.62, -1.1], [0.62, -0.4]]]) z.stroke(k(p), r * 0.06, B); } });
  } });
  if (r > 13) g.wange(r * 0.2, r * 0.2, r * 0.09, r * 0.065, '#f29a8a');
  const bo = brav ? 0 : 1; g.eye(r * 0.95, -r * 0.18, r * 0.15, { ry: 1.42, look: [0.3, 0.1], p: 0.58 }); g.eye(r * 0.43, -r * 0.13, r * 0.25, { look: [0.32, 0.12], p: 0.52, boese: bo * 0.75, haut: li });
  if (bo) g.stroke(k([[0.8, -0.34], [1, -0.4], [1.16, -0.46]]), r * 0.09);
  if (brav) g.stroke(k([[0.34, 0.36], [0.56, 0.5], [0.8, 0.34]]), r * 0.085); else g.shape(k([[0.24, 0.3], [0.5, 0.29], [0.8, 0.25], [0.74, 0.5], [0.53, 0.66], [0.32, 0.55]]), { fill: '#7b1c2d', w: L * 0.86, in: q => q.shape(ell(r * 0.54, r * 0.64, r * 0.17, r * 0.12), { fill: '#f3868c', line: 0 }) });
  g.shape(ell(r * 0.86, r * 0.1, r * 0.16, r * 0.14), { fill: '#2b2833', w: L * 0.7 }); g.fleck(r * 0.84, r * 0.05, r * 0.07, r * 0.035, 0, 0.8);
  if (g.zub) g.zub('busch', r);
  c.restore(); g.w = w0;
}

// ---------- Elster ----------
const FED = '#3a405e', FEDD = '#20264a', GRUEN = '#22b299', BLAU = '#2f6fd6', GOLD = '#fdbd2e', GOLDD = '#b5790f';
const FLUEGEL = [[2, 12], [14, -18], [4, -85], [-28, -155], [-66, -208], [-98, -226], [-109, -214], [-101, -166], [-120, -150], [-85, -119], [-101, -97], [-71, -64], [-73, -40], [-40, 8]];
/** Schwinge an der Schulter (x,y): sy = Schlag (1 oben, −1 unten), dr = nach hinten gelegt */
export const schwinge = (g, x, y, sy, dr, fern) => { const co = cos(dr), si = sin(dr), k = p => p.map(([u, v, e]) => { const a = u + (1 - Math.abs(sy)) * v * 0.42, b = v * sy; return [x + a * co - b * si, y + a * si + b * co, e]; });
  g.shape(k(FLUEGEL), { fill: fern ? '#2f3555' : FED, shade: FEDD, in: q => { if (!fern) q.shape(k([[30, 30], [30, -60], [-2, -70], [-34, -30], [-30, 6], [0, 26]]), { fill: '#fdf9ef', line: 0 }); q.stroke(k([[-86, -200], [-44, -146], [-10, -72]]), 13, GRUEN); q.stroke(k([[-97, -147], [-60, -100], [-24, -40]]), 13, BLAU); if (!fern) q.stroke(k([[-79, -95], [-50, -58], [-24, -14]]), 12, GRUEN); } }); };
const perle = (g, x, y, r, f = '#fbfaf6') => g.shape(ell(x, y, r, r, 0, 10), { fill: f });
/** Beutestück: 0 Münze, 1 Edelstein */
const beutestueck = (g, x, y, r, i) => { if (i) { g.shape([[x - r, y - r * 0.5, 1], [x - r * 0.5, y - r, 1], [x + r * 0.5, y - r, 1], [x + r, y - r * 0.5, 1], [x, y + r * 1.1, 1]], { fill: '#e0383f', shade: '#8c1a2b', in: q => { q.shape([[x - r, y - r * 0.5, 1], [x - r * 0.4, y - r * 0.5, 1], [x, y + r, 1]], { fill: '#f26a6a', line: 0 }); } }); return; } g.shape(ell(x, y, r, r), { fill: '#fdc02f', shade: '#c98a14' }); g.stroke([[x, y - r * 0.46], [x, y + r * 0.46]], r * 0.3, '#b9790e'); };
/** Elster im Flug, Blick nach rechts, Körpermitte in (0,0): s = Flügelschlag −1 (unten) … 1 (oben), w = Ausbau wie im Nest (n, a, b), beute = 1 Münze, 2 Edelstein */
export function elsterflug(g, s, w, beute, sturz) {
  inMass(g, -4, 2, 0.335, 2.5, () => {
    const sy = sturz ? 0.9 : s > 0.6 || s < 0 ? s * (s < 0 ? 1.1 : 1) : 0.34, dr = sturz ? -1.12 : s < 0 ? 0.12 : s > 0.6 ? 0.1 : -0.28;
    schwinge(g, 42, -14, sy * 0.92, sturz ? -0.98 : dr + (s < 0 ? -0.3 : 0.34), 1);
    // Schwanz
    if (g.zub) g.zub('schwanz');
    g.shape([[-62, -14], [-130, -30], [-212, -34], [-232, -20], [-222, 0], [-140, 20], [-60, 42]], { fill: FED, shade: FEDD, in: q => { q.stroke([[-214, -20], [-140, -8], [-60, 10]], 14, GRUEN); q.stroke([[-214, 0], [-140, 14], [-70, 32]], 9, BLAU); } });
    // Füße angezogen oder mit Beute
    if (beute) { for (const x of [18, 50]) g.limb([[x, 78], [x + (34 - x) * 0.5, 112]], 7, '#8d93ad'); beutestueck(g, 34, 142, 33, beute - 1); } else for (const x of [-34, -6]) { g.limb([[x, 78], [x - 26, 96]], 6, '#8d93ad'); g.limb([[x - 26, 96], [x - 42, 92]], 5, '#8d93ad'); }
    g.shape([[-100, 8], [-74, -34], [-16, -50], [60, -44], [104, -6], [96, 50], [40, 84], [-30, 84], [-84, 54]], { fill: FED, shade: FEDD, in: q => q.shape([[-66, 74], [-20, 38], [50, 26], [116, 14], [120, 96], [-40, 104]], { fill: '#fdf9f0', shade: '#c9bfb4', line: 0 }) });
    // Perlen, Münze oder Rubin
    for (let i = 0; i < 6; i++) { const t = i / 5; perle(g, 12 + t * 134, 30 + sin(t * PI) * 32 + t * 6, 11, w === 'b' && i % 2 ? '#e0454b' : undefined); } beutestueck(g, 84, 84, w === 'b' ? 21 : 19, w === 'b' ? 1 : 0);
    // Kopf
    const X = 94, Y = -38, sb = w === 'a' ? GOLD : '#5d6277', sd = w === 'a' ? GOLDD : '#393d52';
    if (sturz) { g.shape([[X + 66, Y + 34], [X + 122, Y + 42], [X + 172, Y + 62, 1], [X + 64, Y + 64]], { fill: sb, shade: sd, in: q => q.shape([[X + 60, Y + 30], [X + 120, Y + 42], [X + 150, Y + 56], [X + 60, Y + 54]], { fill: '#a33c4a', line: 0 }) }); g.shape([[X + 74, Y - 26], [X + 118, Y - 16], [X + 176, Y + 18, 1], [X + 118, Y + 32], [X + 74, Y + 36]], { fill: sb, shade: sd }); }
    else g.shape([[X + 74, Y - 22], [X + 122, Y - 12], [X + 178, Y + 24, 1], [X + 126, Y + 28], [X + 74, Y + 38]], { fill: sb, shade: sd });
    if (g.zub) g.zub('schopf', X, Y);
    g.shape([[X - 91, Y + 2], [X - 78, Y - 48], [X - 40, Y - 82], [X + 6, Y - 89], [X + 52, Y - 74], [X + 84, Y - 36], [X + 90, Y + 14], [X + 68, Y + 54], [X + 20, Y + 76], [X - 34, Y + 74], [X - 74, Y + 46]], { fill: FED, shade: FEDD });
    g.fleck(X - 36, Y - 46, 30, 17, -0.6, 0.3);
    g.eye(X + 22, Y - 10, 38, { look: [0.32, 0.08], p: 0.5, boese: sturz ? 1 : 0, haut: '#2b3150' }); if (!sturz) g.stroke([[X - 10, Y - 60], [X + 20, Y - 67], [X + 50, Y - 60]], 9);
    if (w === 'a') { g.stroke([[X - 76, Y - 34], [X - 24, Y - 72]], 24); g.stroke([[X - 76, Y - 34], [X - 24, Y - 72]], 13, '#d8363c'); for (const [u, v, r] of [[8, -86, 28], [60, -80, 23]]) { g.shape(ell(X + u, Y + v, r, r), { fill: GOLD, shade: GOLDD }); g.shape(ell(X + u, Y + v, r * 0.62, r * 0.58), { fill: '#a6dcf2', shade: '#5ba9d0' }); } }
    if (w === 'b') { const p = ell(X + 22, Y - 10, 49, 51, 0, 24); g.stroke([...p, p[0]], 20); g.stroke([...p, p[0]], 10, GOLD); g.stroke([[X - 20, Y + 20], [X - 42, Y + 44], [X - 46, Y + 74]], 6, GOLD); g.shape([[X - 36, Y - 86, 1], [X - 42, Y - 128, 1], [X - 18, Y - 108, 1], [X, Y - 138, 1], [X + 18, Y - 108, 1], [X + 42, Y - 128, 1], [X + 36, Y - 86, 1]], { fill: GOLD, shade: GOLDD }); for (const [u, v] of [[-42, -130], [0, -142], [42, -130]]) perle(g, X + u, Y + v, 8, GOLD); perle(g, X, Y - 98, 8, '#e0383f'); }
    schwinge(g, -2, -2, sy, dr, 0);
  });
}

// ---------- Nashorn ----------
const NG = '#a2acbb', ND = '#69748c', TOR = '#fbf0da';
/** Nashorn im Galopp, Blick nach rechts, Körpermitte in (0,0): f = Bild 0–5, w = Ausbau wie am Startplatz (n, a, b), jung = Kleines aus der Mischung */
export function nashornlauf(g, f, w, jung) {
  const P = [[-30, -8, 22, 6], [-16, 4, 34, -4], [4, 6, 12, 6], [18, -6, -10, 4], [6, 4, -22, -10], [-18, 6, 2, -8]], p = P[f % 6], q = P[(f + 1) % 6], hoch = [0, -5, -3, 2, -2, -4][f % 6], dr = [0.05, -0.03, -0.07, -0.02, 0.04, 0.07][f % 6], c = g.c;
  const gold = w === 'a', tuch = jung ? ['#fdc02f', '#c68a12'] : w === 'b' ? ['#7d47c9', '#4a2590'] : ['#df3a3c', '#93202e'], horn = gold ? ['#fdc02f', '#c07f10', '#a8700f'] : [TOR, '#c9b18c', '#cdb084'], fuss = gold ? ['#fdc02f', '#c68a12'] : ['#d6dce5', '#98a2b6'];
  c.save(); c.translate(0, hoch + 32); c.rotate(dr); inMass(g, -4, 0, 0.272, 2.3, () => { c.translate(-256, -1000);
    const bein = (hx, dx, dy, fern) => { const X = hx + dx * 2.5, Y = 962 + dy * 2.4 - (dx > 20 || dx < -20 ? 6 : 0), k = dx * -0.012 + (dy < 0 ? 0.22 * Math.sign(-dx || 1) : 0); g.limb([[hx, 916], [(hx + X) / 2 - dx * 0.2, 936 + dy], [X, Y]], 56, fern ? '#8792a4' : NG, { shade: ND }); c.save(); c.translate(X + 8, Y + 20); c.rotate(-k); g.shape([[-45, 6], [-42, -14], [-20, -19], [22, -19], [42, -12], [47, 6], [38, 17], [-36, 17]], { fill: fuss[0], shade: fuss[1] }); for (const u of [-2, 20]) g.stroke([[u, -4], [u, 10]], 6, fuss[1]); c.restore(); };
    bein(148, q[0], q[1], 1); bein(300, q[2], q[3], 1);
    // Schwanz fliegt
    { const t = sin(f / 6 * P2) * 14; g.limb([[84, 850], [48, 838 + t * 0.5], [18, 812 + t]], 13, NG, { shade: ND }); g.shape(ell(8, 800 + t, 20, 15, 0.8), { fill: '#453f55' }); }
    g.shape([[68, 890], [78, 832], [118, 796], [184, 781], [260, 782], [330, 810], [350, 890], [318, 956], [240, 966], [130, 966], [82, 942]], { fill: NG, shade: ND, in: z => { z.shape([[60, 980], [110, 936], [300, 934], [360, 980]], { fill: '#b7bdca', line: 0 }); z.stroke([[116, 822], [106, 860], [107, 896]], 6, '#838da2'); z.stroke([[224, 776], [214, 850], [220, 920]], 6, '#838da2');
      if (gold) z.shape([[158, 770], [262, 770], [262, 948], [206, 946], [166, 932], [152, 860]], { fill: '#df3a3c', shade: '#93202e', in: u => u.shape([[222, 808, 1], [184, 866, 1], [206, 866, 1], [190, 918, 1], [236, 850, 1], [213, 850, 1], [232, 808, 1]], { fill: '#ffd23c' }) }); } });
    bein(118, p[0], p[1], 0); bein(262, p[2], p[3], 0);
    // Halstuch, die Zipfel wehen nach hinten
    if (!gold) for (const [u, v] of [[0, 0], [10, 26]]) { const t = ((f + (u ? 2 : 0)) % 3) * 9; g.shape([[262, 846], [214, 826 + v - t * 0.4], [176 + u, 838 + v - t], [186 + u, 860 + v - t], [224, 862 + v * 0.7], [262, 872]], { fill: tuch[0], shade: tuch[1] }); }
    g.shape([[238, 874], [262, 932], [288, 966], [312, 972], [336, 956], [350, 900], [300, 870]], { fill: tuch[0], shade: tuch[1], in: z => { z.dot(286, 920, 7, '#fff'); z.dot(312, 944, 7, '#fff'); } });
    // Kopf, gesenkt zum Stoß
    c.translate(300, 850); c.rotate(0.1 + (jung ? 0.02 : 0)); if (jung) c.scale(1.14, 1.14); c.translate(-300, -850); if (g.zub) g.zub('nacken', w);
    g.shape([[378, 744], [394, 716], [403, 710], [413, 734], [419, 782], [410, 802], [390, 796]], { fill: horn[0], shade: horn[1] });
    g.shape([[262, 750], [246, 716], [246, 690], [258, 684], [286, 696], [309, 738], [300, 760], [274, 764]], { fill: NG, shade: ND, in: z => z.shape([[262, 710], [276, 708], [298, 740], [280, 760], [266, 742]], { fill: '#f6a0a8', line: 0 }) });
    g.shape([[322, 748], [324, 716], [340, 688], [351, 682], [364, 692], [380, 724], [378, 756], [350, 766]], { fill: NG, shade: ND, in: z => z.shape([[338, 740], [344, 710], [351, 703], [360, 716], [364, 756], [344, 760]], { fill: '#f6a0a8', line: 0 }) });
    g.shape([[302, 914], [330, 948], [372, 964], [404, 966], [430, 952], [456, 916], [400, 896]], { fill: NG, shade: ND });
    g.shape([[231, 838], [240, 790], [270, 754], [312, 737], [356, 744], [396, 778], [418, 814], [452, 852], [474, 880], [470, 906], [452, 917], [400, 918], [346, 922], [292, 915], [252, 890]], { fill: NG, shade: ND, in: z => { z.shape([[312, 926], [340, 898], [392, 884], [490, 886], [490, 930]], { fill: '#b9c0cd', line: 0 }); } });
    g.wange(298, 878, 20, 14, '#ee9db4');
    g.shape([[340, 911, 1], [362, 908], [400, 914], [456, 916, 1], [440, 938], [412, 956], [380, 948], [354, 930]], { fill: '#6f1927', in: z => z.shape(ell(390, 956, 28, 14, 0.2), { fill: '#f3868c', line: 0 }) }); g.shape([[392, 914, 1], [409, 916, 1], [406, 934, 1], [390, 930, 1]], { fill: '#fbfaf6', w: g.w * 0.85 });
    g.eye(382, 832, 18.5, { ry: 1.42, look: [0.1, 0.05], p: 0.56, boese: 0.55, haut: '#8d98ab' }); g.eye(316, 826, 28, { look: [0.4, 0.14], p: 0.52, boese: 1, haut: '#8d98ab' });
    g.shape(ell(428, 877, 6.4, 4.6, 0.2), { fill: '#2b2833', line: 0 }); g.shape(ell(453, 888, 6.8, 5, 0.1), { fill: '#2b2833', line: 0 });
    g.shape([[422, 836], [430, 798], [458, 752], [488, 714], [499, 706], [500, 740], [492, 800], [478, 852], [466, 868], [440, 858]], { fill: horn[0], shade: horn[1], in: z => { z.stroke([[446, 780], [470, 790], [502, 790]], 6, horn[2]); z.stroke([[432, 814], [458, 826], [500, 826]], 6, horn[2]); } });
    if (w === 'b') { const r = ell(316, 826, 40, 42, 0, 22); g.stroke([...r, r[0]], 16); g.stroke([...r, r[0]], 8, GOLD); for (let i = 0; i < 7; i++) { const t = i / 6, a = -2.75 + t * 2.2, X = 322 + cos(a) * 92, Y = 832 + sin(a) * 92; c.save(); c.translate(X, Y); c.rotate(a + PI / 2 + (t - 0.5) * 0.3); g.shape([[0, 12], [-13, -4], [-9, -24], [0, -34], [9, -24], [13, -4]], { fill: '#f6b32c', shade: '#b5790f' }); g.stroke([[0, 6], [0, -18]], 4, '#a8700f'); c.restore(); } }
  }); c.restore();
}

// ---------- Meerschweinchen-Garde ----------
const FELL = [['#dd8240', '#a4582a', '#fdf3df', '#cdb59a'], ['#fdf3df', '#c2ab92', '#7a5140', '#4b2f27'], ['#80594a', '#4d322b', '#f3c286', '#b98548']];
/** ein Gardist, Füße in (0,0): k = Fellfarbe 0–2, arm −1 ausholen … 1 Stoß, o: gold = goldene Rüstung, helm (0 ohne, 2 mit Wangenschutz), lang = Goldspitze an der Möhre, schild (0–3, 3 = großer violetter), lauf = Schritt */
export function schwein(g, k, arm, o = {}) {
  const [f, dk, fl, fd] = FELL[k % 3], G = o.gold, me = G ? '#fdc02f' : '#d3dbe8', ms = G ? '#c0830f' : '#8f99b4', rand = G ? '#e2a322' : '#b4bcd1', M = (W, R, S) => g.m(W, R, S, arm), wild = Math.abs(arm) > 0.4, c = g.c;
  inMass(g, 0, 0, 0.234, o.strich || 2, () => { c.translate(-240, -1004);
    const lf = o.lauf || 0; for (const [x, dx, dy] of [[188, 18, -10], [282, -20, 0]]) { const X = x + dx * lf, Y = 988 + dy * lf; g.shape([[X - 32, Y + 6], [X - 28, Y - 12], [X - 6, Y - 17], [X + 22, Y - 14], [X + 33, Y], [X + 29, Y + 13], [X - 22, Y + 14]], { fill: '#f79aa3', shade: '#c9616f' }); for (const u of [0, 15]) g.stroke([[X + u, Y - 3], [X + u + 1, Y + 9]], 5); }
    g.o('kbody', 0, -4);
    g.shape([[131, 888], [136, 832], [160, 782], [206, 752], [300, 752], [342, 800], [356, 880], [348, 936], [316, 974], [250, 988], [184, 980], [142, 944]], { fill: G ? '#fdca45' : f, shade: G ? '#c98a14' : dk, in: q => { q.shape([[222, 1000], [214, 930], [226, 880], [290, 860], [380, 870], [380, 1000]], { fill: G ? '#fde08a' : fl, line: 0 }); if (o.panzer && !G) q.shape([[120, 905], [230, 925], [380, 905], [380, 1000], [120, 1000]], { fill: me, shade: ms }); } });
    g.shape(ell(160, 808, 24, 27), { fill: '#f79aa3', shade: '#c9616f' });
    g.shape([[168, 836], [170, 800], [190, 768], [250, 752], [330, 760], [356, 806], [374, 842], [382, 872], [356, 892], [306, 901], [244, 897], [196, 874]], { fill: f, shade: dk, in: q => { q.shape([[206, 892], [240, 864], [294, 847], [350, 838], [410, 830], [410, 910], [206, 912]], { fill: fl, shade: fd, line: 0 }); q.shape([[256, 756], [312, 756], [304, 806], [293, 838], [276, 834], [266, 800]], { fill: fl, line: 0 }); } });
    g.wange(222, 872, 19, 15, '#f58f96');
    if (wild) { g.shape([[268, 868], [286, 861], [342, 859], [354, 864], [346, 884], [326, 904], [294, 906], [278, 890]], { fill: '#6f1927' }); for (const x of [313, 329]) g.shape([[x, 863, 1], [x + 13, 863, 1], [x + 13, 879, 1], [x, 878, 1]], { fill: '#fbfaf6', w: g.w * 0.6 }); }
    else { g.stroke([[258, 862], [290, 872], [326, 869], [348, 858]], 8); for (const x of [301, 316]) g.shape([[x, 871, 1], [x + 13, 870, 1], [x + 13, 886, 1], [x, 886, 1]], { fill: '#fbfaf6', w: g.w * 0.6 }); }
    g.eye(314, 816, 17.5, { ry: 1.36, look: [0.24, 0.08], p: 0.6, boese: wild ? 0.6 : 0, haut: f }); g.eye(250, 814, 27, { look: [0.34, 0.1], p: 0.52, boese: wild ? 0.95 : 0, haut: f });
    g.shape([[352, 846], [362, 836], [382, 840], [390, 852], [380, 868], [366, 868]], { fill: '#f58c9c', shade: '#bf5a70' }); g.fleck(369, 845, 6, 3.6, 0, 0.9);
    if (o.helm !== 0) {
      g.o('busch', 0, -66); const B = G ? ['#7d47c9', '#4a2590'] : o.schild > 2 ? ['#2f6fd6', '#1c458f'] : ['#df3a3c', '#93202e']; g.shape([[163, 742], [164, 700], [184, 666], [214, 649], [250, 645], [286, 657], [306, 678], [280, 685], [242, 700], [206, 730], [186, 748], [172, 750]], { fill: B[0], shade: B[1], in: q => { q.stroke([[192, 726], [204, 690], [236, 668]], 7, B[1]); q.stroke([[222, 706], [240, 690], [258, 678]], 7, B[1]); } }); g.q();
      if (o.helm > 1) g.shape([[172, 794], [204, 786], [214, 850], [196, 874], [176, 846]], { fill: me, shade: ms });
      g.shape([[179, 786, 1], [186, 748], [210, 717], [250, 698], [292, 697], [330, 712], [354, 745], [363, 786, 1]], { fill: me, shade: ms });
      g.shape([[168, 790], [186, 778], [226, 768], [280, 766], [326, 771], [366, 784], [382, 795], [374, 806], [354, 802], [306, 789], [256, 785], [208, 793], [180, 805], [168, 800]], { fill: rand, shade: ms });
      if (g.zub) g.zub('hut', G);
    }
    g.stroke([[184, 796], [198, 852], [244, 914]], 15); g.stroke([[184, 796], [198, 852], [244, 914]], 8, G ? '#df3a3c' : '#fdb82c');
    g.q();
    // Möhrenlanze: Griff an der Pfote, Kraut hinten
    const H = M([262, 932], [334, 928], [322, 926]), R = M(-0.32, -1.4, -0.12), v = M(-26, 22, 40);
    c.save(); c.translate(H[0], H[1]); c.rotate(R); if (o.k) c.scale(o.k, o.k); c.translate(v, 0);
    for (const [u, l] of [[-0.62, 48], [0.6, 46], [0, 56]]) { c.save(); c.translate(-72, 0); c.rotate(u); g.shape([[6, 0], [-l * 0.4, -11], [-l * 0.9, -7], [-l, 2], [-l * 0.86, 9], [-l * 0.4, 10]], { fill: '#4bb04a', shade: '#2c7a34' }); c.restore(); }
    g.shape([[-78, 4], [-74, -20], [-56, -27], [20, -24], [110, -13], [166, -4], [172, 3], [164, 9], [110, 17], [20, 27], [-56, 28], [-74, 22]], { fill: '#f98d2b', shade: '#c5591a', in: q => { for (const [x, y] of [[-30, -24], [36, -20], [82, 4]]) q.stroke([[x, y], [x + 4, y + 17]], 7, '#c5591a'); } });
    if (o.lang) { g.shape([[104, -24, 1], [208, 2, 1], [104, 28, 1], [118, 2, 1]], { fill: '#fdc02f', shade: '#b5790f', in: q => q.shape([[100, 4, 1], [210, 2, 1], [100, 40, 1]], { fill: '#c98a14', line: 0 }) }); } c.restore();
    g.limb([[262, 908], [H[0] * 0.55 + 118, H[1] - 8], [H[0], H[1]]], 26, G ? '#fdc02f' : f, { shade: G ? '#c0830f' : dk });
    g.shape(ell(H[0], H[1], 18, 17), { fill: '#f79aa3', shade: '#c9616f' }); for (const y of [-4, 5]) g.stroke([[H[0] + 5, H[1] + y], [H[0] + 14, H[1] + y + 1]], 4);
    // Schild mit Pfote
    if (o.schild !== 0) { const p = M([172, 926], [178, 922], [190, 916]), s = o.schild > 1 ? 1.2 : 1, z = o.schild > 2 ? ['#7d47c9', '#4a2590'] : G ? ['#df3a3c', '#93202e'] : ['#3290e0', '#1f5fae'], [X, Y] = p; g.shape(ell(X, Y, 50 * s, 55 * s), { fill: me, shade: ms }); g.shape(ell(X, Y, 37 * s, 42 * s), { fill: z[0], shade: z[1] }); g.shape(ell(X, Y + 9 * s, 16 * s, 13.6 * s), { fill: '#fdf9ef', line: 0 }); for (const [u, w] of [[-16.6, -8], [-6, -17], [6, -17], [16.6, -8]]) g.shape(ell(X + u * s, Y + w * s, 5.6 * s, 7 * s), { fill: '#fdf9ef', line: 0 }); }
  });
}
