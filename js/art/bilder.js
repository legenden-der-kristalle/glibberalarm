// Gemalte Figuren: ganze Bilder statt gezeichneter Teile. Die Bewegung (Ausholen, Zuschlagen, Atmen) kommt weiter aus pose.js.
// Je Turm ein Blatt img/figuren/<turm>.webp mit sechs Figuren: n = Grundform, a und b = linker und rechter Ausbauweg; r = Ruhe, s = Schlag.
// u = Kunst-Einheiten je Bildpunkt, t = [x, y, Breite, Höhe, Fußmitte als Anteil der Breite], lid = Augen im Ruhebild zum Blinzeln [x, y, halbe Breite, halbe Höhe],
// neig = Neigung beim Ausholen, Schlag, Überschwung (im Schlagbild lehnt die Figur sich schon selbst vor), vor = so weit rückt der Kopf im Schlagbild vor,
// an = Haltepunkte für Verkleidungen (siehe fusion-art.js), fest = Füße (oder Erdhügel) bleiben am Boden, los = freies Teil in der Luft (Ball, Biene) [x, y, Breite, Höhe, links, oben im Bild]
// Ein neuer Turm braucht hier einen Eintrag und sein Blatt. Figuren mit mehr als zwei Haltungen stehen in posen.js. Fehlt das Blatt, bleibt die gezeichnete Figur aus heroes.js.
import { HERO } from './heroes.js';
import { ANCHOR } from './fusion-art.js';
import { ANIM, BODYP } from './pose.js';
import { INK } from './ink.js';
import { POSEN, setzePosen } from './posen.js';

const BLATT = {
  igel: {
    u: 0.2933,
    t: { nr: [3, 3, 274, 300, 0.595], ar: [283, 3, 291, 306, 0.63], br: [580, 3, 311, 302, 0.532], ns: [3, 315, 302, 306, 0.543], as: [311, 315, 307, 311, 0.498], bs: [624, 315, 364, 315, 0.422] },
    lid: { haut: '#fddcae', n: [[193.6, 132.4, 21.5, 23.5], [241, 128, 11, 14.5]], a: [[488.5, 138.5, 21.5, 23.5], [536.4, 132.6, 11, 14.5]], b: [[762, 130.6, 21.5, 23.5], [808, 126.4, 11, 14.5]] },
    neig: { W: -0.13, S: 0.08, O: 0.12 },
    an: { h: [14, -63, 0.95], hb: [8, -77, 0.85], e: [21, -46, 0.72], b: [-8, -40, 1.3], n: [9, -24, 0.8] },
  },
  baer: {
    u: 0.4461, vor: [15, 9],
    t: { nr: [3, 3, 182, 243, 0.496], ar: [188, 3, 183, 243, 0.511], br: [374, 3, 188, 269, 0.467], ns: [3, 275, 251, 222, 0.435], as: [257, 275, 225, 223, 0.447], bs: [485, 275, 253, 248, 0.397] },
    lid: { haut: '#bc6037', n: [[92.6, 57.1, 17.0, 18.7], [134.7, 51.6, 10.3, 12.0]], a: [[279.8, 57.1, 17.0, 18.7], [322.0, 51.6, 10.3, 12.0]], b: [[463.6, 90.6, 17.0, 18.7], [505.7, 85.0, 10.3, 12.0]] },
    an: { h: [8, -97, 1.1], e: [14, -80, 0.9], b: [0, -46, 1.25], n: [10, -48, 1.1] },
  },
  stinktier: {
    u: 0.446, vor: [8, 8],
    t: { nr: [3, 3, 220, 243, 0.657], ar: [226, 3, 219, 244, 0.63], br: [448, 3, 219, 245, 0.626], ns: [3, 251, 219, 216, 0.54], as: [225, 251, 204, 219, 0.545], bs: [432, 251, 217, 219, 0.55] },
    lid: { haut: '#915c9a', n: [[153.1, 97.8, 18.7, 21.9], [193.7, 91.8, 6.8, 8.7]], a: [[375.0, 97.8, 18.7, 21.9], [415.6, 91.8, 6.8, 8.7]], b: [[597.0, 98.3, 18.7, 21.9], [637.6, 92.4, 6.8, 8.7]] },
    an: { h: [8, -83, 0.95], e: [14, -63, 0.8], b: [0, -34, 1.05], n: [9, -38, 0.8] },
  },
  eule: {
    u: 0.4347, vor: [3, 1],
    t: { nr: [3, 3, 181, 243, 0.502], ar: [187, 3, 181, 243, 0.518], br: [371, 3, 184, 248, 0.476], ns: [3, 254, 261, 234, 0.491], as: [267, 254, 274, 235, 0.479], bs: [544, 254, 263, 236, 0.498] },
    lid: { haut: '#e4c993', n: [[100.8, 98.4, 20.8, 18.6], [151.9, 100.3, 10.3, 15.1]], a: [[281.6, 97.9, 20.8, 18.6], [332.7, 99.8, 10.3, 15.1]], b: [[465.6, 100.6, 20.8, 18.6], [516.7, 102.5, 10.3, 15.1]] },
    an: { h: [6, -84, 1.2], e: [15, -60, 0.95], b: [0, -40, 1.2], n: [9, -38, 1] },
  },
  hoernchen: {
    u: 0.4241, vor: [13, 8],
    t: { nr: [3, 3, 212, 243, 0.629], ar: [218, 3, 212, 243, 0.626], br: [433, 3, 220, 245, 0.607], ns: [3, 251, 258, 219, 0.503], as: [264, 251, 256, 217, 0.505], bs: [523, 251, 252, 221, 0.508] },
    lid: { haut: '#fb7029', n: [[151.1, 87.9, 17.9, 19.7], [192.3, 83.9, 7.9, 12.8]], a: [[367.2, 87.9, 17.9, 19.7], [408.4, 83.9, 7.9, 12.8]], b: [[585.8, 88.5, 17.9, 19.7], [626.9, 84.4, 7.9, 12.8]] },
    an: { h: [15, -80, 0.9], e: [20, -63, 0.78], b: [2, -34, 1], n: [11, -40, 0.75] },
  },
  hase: {
    u: 0.526, vor: [16, 6],
    t: { nr: [3, 3, 139, 243, 0.535], ar: [145, 3, 144, 244, 0.588], br: [292, 3, 174, 245, 0.542], ns: [3, 251, 209, 221, 0.407], as: [215, 251, 210, 220, 0.45], bs: [428, 251, 210, 220, 0.445] },
    lid: { haut: '#fbf9f9', n: [[91.3, 107.5, 15.5, 15.5], [123.0, 104.6, 6.8, 12.1]], a: [[236.2, 109.9, 15.5, 15.5], [267.9, 107.0, 6.8, 12.1]], b: [[385.4, 110, 15.5, 15.5], [416, 103.6, 6.8, 12.1]] },
    an: { h: [13, -83, 0.9], e: [20, -69, 0.72], b: [0, -32, 1], n: [8, -40, 0.85] },
  },
  biber: {
    u: 0.4088, vor: [11, 9],
    t: { nr: [3, 3, 220, 243, 0.55], ar: [226, 3, 205, 267, 0.562], br: [434, 3, 236, 258, 0.484], ns: [3, 273, 294, 224, 0.407], as: [300, 273, 240, 253, 0.434], bs: [543, 273, 255, 254, 0.475] },
    lid: { haut: '#c2673f', n: [[136.4, 54.5, 18.4, 17.5], [175.6, 50.1, 7.4, 12.1]], a: [[338.1, 81.4, 18.4, 17.5], [377.2, 77.0, 7.4, 12.1]], b: [[544.2, 76, 18.4, 17.5], [581.6, 73, 7.4, 12.1]] },
    an: { h: [9, -91, 1.05], e: [18, -74, 0.76], b: [0, -38, 1.15], n: [8, -44, 1] },
  },
  waschbaer: {
    u: 0.4338, vor: [10, -2],
    t: { nr: [3, 3, 244, 243, 0.527], ar: [250, 3, 235, 244, 0.511], br: [488, 3, 240, 248, 0.544], ns: [3, 254, 251, 247, 0.482], as: [257, 254, 260, 239, 0.398], bs: [520, 254, 238, 248, 0.477] },
    lid: { haut: '#6d5a62', n: [[134.5, 85.9, 20.2, 20.2], [184.7, 78.2, 10.2, 14.8]], a: [[375.9, 86.9, 20.2, 20.2], [426.0, 79.2, 10.2, 14.8]], b: [[615.4, 89.0, 20.2, 20.2], [663.6, 81.3, 10.2, 14.8]] },
    an: { h: [10, -91, 1.05], e: [17, -67, 0.93], b: [-5, -32, 1.15], n: [12, -42, 0.9] },
  },
  fuchs: {
    u: 0.4677, vor: [3, -10],
    t: { nr: [3, 3, 228, 243, 0.465], ar: [234, 3, 229, 244, 0.441], br: [466, 3, 219, 243, 0.441], ns: [3, 250, 235, 266, 0.451], as: [241, 250, 252, 265, 0.421], bs: [496, 250, 257, 268, 0.442] },
    lid: { haut: '#f98533', n: [[121.7, 107.0, 21.6, 20.6], [169.2, 100.3, 10.7, 15.0]], a: [[346.8, 108.6, 21.6, 20.6], [394.4, 101.9, 10.7, 15.0]], b: [[569.7, 109.1, 21.6, 20.6], [617.3, 102.4, 10.7, 15.0]] },
    an: { h: [7, -90, 0.9], e: [22, -63, 0.97], b: [-1, -31, 1.1], n: [21, -37, 0.9] },
  },
  maulwurf: {
    u: 0.4255, vor: [11, 1], fest: 1,
    t: { nr: [3, 3, 217, 243, 0.498], ar: [223, 3, 217, 243, 0.498], br: [443, 3, 217, 243, 0.498], ns: [3, 249, 244, 241, 0.391], as: [250, 249, 240, 244, 0.4], bs: [493, 249, 233, 243, 0.391] },
    lid: { haut: '#645469', n: [[126.9, 95.9, 22.2, 22.2], [173.1, 87.0, 7.6, 11.5]], a: [[346.9, 95.9, 22.2, 22.2], [393.1, 87.0, 7.6, 11.5]], b: [[566.9, 95.9, 22.2, 22.2], [613.1, 87.0, 7.6, 11.5]] },
    an: { h: [3, -90, 1.15], e: [22, -61, 0.87], b: [4, -33, 1.2], n: [14, -33, 1] },
  },
  krake: {
    u: 0.4553, vor: [-1, -1],
    t: { nr: [3, 3, 223, 243, 0.493], ar: [229, 3, 217, 243, 0.472], br: [449, 3, 229, 243, 0.452], ns: [3, 249, 253, 251, 0.512], as: [259, 249, 228, 251, 0.482], bs: [490, 249, 237, 254, 0.595] },
    lid: { haut: '#fa5376', n: [[125.4, 107.1, 24.8, 25.0], [178.2, 100.4, 10.5, 19.6]], a: [[339.6, 107.1, 24.8, 25.0], [392.3, 100.4, 10.5, 19.6]], b: [[559.6, 107.1, 24.8, 25.0], [612.3, 100.4, 10.5, 19.6]] },
    an: { h: [-1, -100, 0.85], e: [22, -60, 1.04], b: [8, -37, 1.2], n: [15, -37, 0.9] },
    los: { nr: [3, 506, 44, 44, 154.4, -8.1], ar: [50, 506, 43, 43, 144.2, -7.0], br: [96, 506, 43, 43, 143.1, -7.0], ns: [233, 506, 46, 43, 176.0, 1.1], as: [186, 506, 44, 43, 156.6, -4.3], bs: [142, 506, 41, 41, 161.4, -8.1] },
  },
  bienen: {
    u: 0.4458, vor: [-1, 6],
    t: { nr: [3, 3, 203, 243, 0.539], ar: [209, 3, 218, 257, 0.573], br: [430, 3, 210, 271, 0.517], ns: [3, 277, 215, 236, 0.556], as: [221, 277, 227, 251, 0.586], bs: [451, 277, 224, 270, 0.527] },
    lid: { haut: '#f9ac17', n: [[114.0, 94.7, 24.4, 23.6], [171.2, 86.8, 14.6, 19.6]], a: [[334.0, 110.4, 24.4, 23.6], [391.2, 102.5, 14.6, 19.6]], b: [[540.5, 118.8, 24.4, 23.6], [598.4, 113, 14.6, 19.6]] },
    an: { h: [2, -96, 1], e: [18, -65, 1.1], b: [5, -47, 1.35], n: [5, -30, 1.3] },
    los: { nr: [122, 550, 56, 59, 166.0, -16.3], ar: [3, 550, 60, 63, 185.6, -7.9], br: [66, 550, 53, 59, 176.6, 9.5], ns: [237, 550, 55, 67, 183.9, -2.2], as: [181, 550, 53, 59, 212.0, 9.0], bs: [295, 550, 50, 61, 196.8, 32.0] },
  },
};
const FUSS = [5, 4]; // hier steht die Fußmitte
const NEIG = { W: -0.07, S: 0.05, O: 0.09, N: -0.02 }, ZUG = { W: -3, S: 6, O: 7 }; // Haltung und Schritt nach vorn, gleich für alle ohne eigene Angabe
/** ab Stufe 3 zeigt der Turm seinen Weg */
const weg = (a, b) => (a >= 3 && a >= b ? 'a' : b >= 3 ? 'b' : 'n');
const lade = k => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = new URL(`../../img/figuren/${k}.webp`, import.meta.url).href; });

function setze(k, im) {
  const S = BLATT[k], A = ANCHOR[k], [bx, by] = BODYP[k] || [0, 0], u = S.u;
  for (const n in S.an) { S.an[n].forEach((v, i) => { A[n][i] = v; }); if (n !== 'b' && n !== 'n') A[n].j = null; } // ein ganzes Bild hat kein eigenes Kopfgelenk, Hüte bewegen sich mit dem Körper
  if (S.vor) for (const [n, m] of [['h', 1], ['e', 1], ['n', 0.8], ['b', 0.5]]) A[n].s = [S.vor[0] * m, S.vor[1] * m];
  if (S.neig) for (const n in S.neig) ANIM[k][n].body.r = S.neig[n]; else { for (const n in NEIG) ANIM[k][n].body.r = NEIG[n]; for (const n in ZUG) ANIM[k][n].body.x = ZUG[n]; }
  if (S.fest) for (const n of 'WSON') Object.assign(ANIM[k][n].body, { y: 0, sx: n === 'S' ? 0.97 : 1.03, sy: n === 'S' ? 1.05 : n === 'W' ? 0.9 : 0.98, r: 0, x: 0 });
  HERO[k] = (g, a, b, act) => {
    const w = weg(a, b), bild = w + (act ? 's' : 'r'), [x, y, bw, bh, f] = S.t[bild], X = FUSS[0] - bw * f * u, Y = FUSS[1] - bh * u, c = g.c; c.imageSmoothingQuality = 'high';
    if (S.los) { const [lx, ly, lw, lh, dx, dy] = S.los[bild], q = g.v('t') * 6.283; c.drawImage(im, lx, ly, lw, lh, X + dx * u + Math.sin(q) * 2.5, Y + dy * u + Math.cos(q) * 4, lw * u, lh * u); }
    g.o('body', bx, by); c.drawImage(im, x, y, bw, bh, X, Y, bw * u, bh * u);
    if (!act && g.v('blink')) for (const [ex, ey, rx, ry] of S.lid[w]) {
      const px = X + (ex - x) * u, py = Y + (ey - y) * u; c.beginPath(); c.ellipse(px, py, rx * u, ry * u, 0, 0, 7); c.fillStyle = S.lid.haut; c.fill();
      c.beginPath(); c.ellipse(px, py - ry * u * 0.1, rx * u * 0.9, ry * u * 0.55, 0, 0.25, Math.PI - 0.25); c.lineWidth = 1.7; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke();
    }
    g.q();
  };
}
/** lädt alle Blätter, bevor die erste Figur gemalt wird */
export const gemalte = () => Promise.all([[BLATT, setze], [POSEN, setzePosen]].flatMap(([B, fn]) => Object.keys(B).map(async k => { const im = await lade(k); if (im) fn(k, im); })));
