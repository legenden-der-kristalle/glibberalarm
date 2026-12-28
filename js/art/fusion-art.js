import { HERO } from './heroes.js';
import { BACK, FRONT } from './kostueme.js';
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
  ente: { h: [28, -99, 0.78], e: [38, -79, 0.8], b: [-10, -46, 0.9], n: [16, -54, 0.8] },
  dachs: { h: [2, -99, 1], e: [7, -76, 1], b: [0, -42, 1.2], n: [2, -48, 1.05] },
  hirsch: { h: [18, -108, 0.8], e: [30, -88, 0.85], b: [-6, -48, 1.1], n: [12, -62, 1] },
  hamster: { h: [2, -78, 1.1], e: [1, -58, 1.1], b: [0, -40, 1.25], n: [2, -30, 1.3] },
  krake: { h: [2, -92, 1.05], e: [2, -56, 1.2], b: [2, -50, 1.25], n: [2, -26, 1.15] },
  schaf: { h: [-20, -90, 0.8], e: [-15, -79.5, 0.78], b: [0, -30, 1], n: [2, -46, 0.7] },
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
  lama: { h: [14, -110, 0.95], e: [21, -93, 1], b: [-8, -42, 1.2], n: [15, -46, 0.9] },
  maus: { h: [6, -92, 1.05], e: [14, -71, 1.05], b: [4, -34, 1.1], n: [8, -42, 0.95] },
  nashorn: { h: [27, -84, 1], e: [40, -61, 1], b: [-12, -48, 1.2], n: [20, -38, 0.95] },
  kroete: { h: [8, -106, 0.95], e: [13, -88, 0.95], b: [-6, -48, 1.2], n: [8, -54, 0.9] },
  schnappi: { h: [0, -127, 0.88], e: [2, -115, 0.88], b: [0, -46, 1.1], n: [0, -62, 0.9] },
  katze: { h: [9, -101, 1], e: [16, -83, 0.95], b: [-2, -34, 1.15], n: [12, -47, 0.95] },
  ziege: { h: [22, -109, 0.92], e: [28, -95, 0.84], b: [-4, -56, 1.1], n: [23, -57, 0.85] },
};
for (const k in ANCHOR) { const A = ANCHOR[k]; for (const n of ['h', 'hb', 'e', 'b', 'n']) if (A[n]) { A[n].j = n !== 'b' && n !== 'n' ? HEADJ[k] : null; A[n].p = BODYP[k] || [0, 0]; } }
for (const n of ['h', 'e']) { const A = ANCHOR.schaf[n]; A.j = ['sling', 2, -41]; A.j2 = ['ammo', -38, -46]; A.fort = 1; } // Hut und Brille sitzen auf dem Schaf im Korb und fliegen mit ihm davon
// ---------- Zwei Zutaten auf einmal ----------
// Kopfschmuck stapelt sich: r = Rang von unten nach oben, t = wo das nächste Stück sitzt [x, y, Größe]. Ohne t überdeckt das nächste Stück nur den Ansatz.
const HAT = {
  hase: { r: 0 }, bienen: { r: 1 }, ameise: { r: 1.5 }, igel: { r: 2 }, stinktier: { r: 3 }, baer: { r: 4, t: [0, -7, 0.94] }, schaf: { r: 5, t: [0, -13, 0.86] }, pilz: { r: 6, t: [2, -20, 0.8] }, frosch: { r: 6.4, t: [0, -20, 0.8] }, guertel: { r: 6.7, t: [0, -10, 0.88] },
  biber: { r: 7, t: [0, -13, 0.84] }, maulwurf: { r: 8, t: [-3, -13, 0.84] }, hoernchen: { r: 9, t: [0, -10, 0.85] }, chamaeleon: { r: 9.5, t: [3, -10, 0.8] }, krake: { r: 10, t: [2, -23, 0.74] }, fuchs: { r: 11, t: [-18, -34, 0.62] }, ente: { r: 12 }, spinne: { r: 13 },
  garde: { r: 6.8, t: [0, -12, 0.86] }, lama: { r: 0.5, t: [0, -5, 0.92] }, maus: { r: 7.8, t: [0, -30, 0.7] }, nashorn: { r: 3.5, t: [-4, -3, 0.9] }, aal: { r: 9.8, t: [0, -9, 0.85] }, faultier: { r: 7.5, t: [0, -14, 0.84] }, katze: { r: 0.3, t: [0, -4, 0.94] }, ziege: { r: 2.6, t: [0, -5, 0.9] },
};
const BACKR = { igel: 0, ente: 1, eule: 2, guertel: 2.5, bienen: 3, spinne: 3.5, kaenguru: 4.5, chamaeleon: 7.5, krake: 4, dachs: 5, hirsch: 6, biber: 7, hoernchen: 8, stinktier: 9, garde: 1.5, elster: 3.2, faultier: 0.5, aal: 7.2, elefant: 9.5, lama: 7.6, maus: 8.5, nashorn: 6.5, kroete: 6.2, schnappi: 5.5, katze: 8.2, ziege: 0.8 }, FACE = { hamster: 0, waschbaer: 1, eule: 2, ameise: 3 };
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
  if (has('katze', 'ziege')) a.katze.n = move(A.n, 0, -5, 0.96);
  if (has('dachs', 'schaf')) a.dachs.n = move(A.n, 0, 7, 0.95);
  P = { a, back: [x, y].sort((p, q) => rank(BACKR, p) - rank(BACKR, q)), front: [x, y].sort((p, q) => rank(FACE, p) - rank(FACE, q) || (HAT[p] ? HAT[p].r : 50) - (HAT[q] ? HAT[q].r : 50)) }; if (x === 'hirsch' || y === 'hirsch') P.front.sort((p, q) => (p === 'hirsch') - (q === 'hirsch'));
  pairs.set(key, P); return P;
}
/** es: Schlüssel aus mixKey, also eine Zutat oder zwei */
const drawBack = (g, k, es) => { if (es.includes('+')) { const P = pair(k, es); for (const q of P.back) if (BACK[q]) BACK[q](g, P.a[q]); } else if (BACK[es]) BACK[es](g, ANCHOR[k]); };
const drawFront = (g, k, es) => { if (es.includes('+')) { const P = pair(k, es); for (const q of P.front) if (FRONT[q]) FRONT[q](g, P.a[q]); } else if (FRONT[es]) FRONT[es](g, ANCHOR[k]); };
/** Haltepunkte der eingemischten Ente: [Rücken, Oberkopf], je [x, y, Größe] */
export const entenplatz = (k, es) => { const l = es.split('+').filter(q => q !== k), A = l.length > 1 ? pair(k, es).a.ente : ANCHOR[k]; return [A.b, A.h]; };
/** Zwei Gleiche gemischt: Der Kleine steht daneben und macht alles mit. Er zeigt den Ausbauweg, den man am Großen nicht sieht */
const NEBEN = { ente: [-44, -14, 0.46], schaf: [-46, 8, 0.4] };
function zwilling(g, k, a, b, act) {
  const c = g.c, [x, y, m] = NEBEN[k] || [-45, 7, 0.46]; c.save(); c.translate(x, y); c.scale(m, m); HERO[k](g, a >= b ? 0 : a, a >= b ? b : 0, act); c.restore();
}
/** Die ganze Figur: Ausbau, Verkleidung (es: Schlüssel aus mixKey, also eine Zutat oder zwei) und act = Schlag */
/** skin: Farben und, solange keine Verkleidung im Weg ist, das Zubehör. frei: Flügel und Rotor der eingemischten Ente fehlen, view.js bewegt sie einzeln */
export function figur(g, k, a, b, es, act, skin, frei) {
  g.frei = frei ? 1 : 0;
  const l = es ? es.split('+') : [], ich = l.includes(k), z = ich ? l.filter(q => q !== k).join() : es, weg = g.v('weg');
  if (z && !weg) drawBack(g, k, z);
  g.skin = skin ? (z ? 1 : 2) : 0; HERO[k](g, a, b, act);
  if (z && weg) { const c = g.c; c.save(); c.translate(0, 38); c.scale(0.72, 0.72); drawFront(g, k, z); c.restore(); } else if (z) drawFront(g, k, z); // unterwegs: Hut und Kette bleiben auf der Feder oder im Nest liegen
  if (ich) zwilling(g, k, a, b, act);
}
