// Gemalte Figuren mit mehreren Haltungen: Ente und Schaf. Welche Haltung ein Bild zeigt, hängt vom Namen des Bildes ab (siehe frame in pose.js):
// i0 … Ruhe, b Blinzeln, a0 … a6 Angriff, j Freude (frisch gebaut, ausgebaut, Runde geschafft), p Bild auf dem Schild und im Laden.
// t = Teile des Blatts [x, y, Breite, Höhe, links, oben] in Bildpunkten, gemessen vom gemeinsamen Nullpunkt der Haltungen. Vorsatz a oder b: Auflage in den
// Farben des linken oder rechten Ausbauwegs ab Stufe 3, Endung z: Auflage mit geschlossenen Augen.
// u = Kunst-Einheiten je Bildpunkt, x und y = Lage des Nullpunkts, sv = so weit rückt der Kopf in einer Haltung (Hut, Brille und Kragen gehen mit).
import { ANCHOR, WAHL } from './fusion-art.js';
import { ANIM, BODYP } from './pose.js';
import { HERO, sheep } from './heroes.js';

const GRAD = Math.PI / 180;
export const POSEN = {
  ente: {
    u: 0.42, x: 1, y: 1.3,
    t: { k: [634, 2, 180, 234, -91.4, -229.7], ak: [477, 478, 135, 153, -63.2, -219.4], bk: [538, 654, 150, 73, -88.5, -132.9], e: [436, 2, 195, 236, -117.5, -228.8], ae: [2, 478, 134, 173, -72.8, -219.9], be: [279, 654, 179, 92, -114.6, -123.0], w: [213, 2, 220, 240, -111.1, -229.7], aw: [732, 246, 125, 178, -60.3, -223.2], bw: [691, 654, 163, 63, -101.2, -126.3], s: [209, 246, 235, 225, -136.3, -230.2], as: [589, 246, 140, 180, -66.3, -222.2], bs: [615, 478, 182, 118, -132.5, -186.4], l: [2, 246, 204, 229, -122.8, -230.9], al: [319, 478, 155, 159, -77.2, -224.8], bl: [139, 478, 177, 172, -119.9, -202.7], p: [2, 2, 208, 241, -129.2, -229.6], ap: [447, 246, 139, 188, -72.3, -223.0], bp: [2, 654, 182, 105, -125.9, -139.4], kz: [2, 762, 84, 63, -19.0, -206.7], ez: [89, 762, 78, 55, -23.0, -187.9], fn: [187, 654, 89, 105, -75.2, -83.2], ff: [800, 478, 51, 113, -7.5, -94.0], ei: [461, 654, 74, 88, -38.1, -43.7], bei: [170, 762, 64, 46, -33.4, -18.8] },
    an: { h: [-3, -93, 0.9], e: [12, -73, 0.8], b: [-12, -44, 0.95], n: [9, -46, 0.75] },
    sv: {},
    /** k = fliegt frei, e = trägt ein Ei (auf dem Schild ohne Flügel), l = hält das Ei zum Abwurf, s = Sturzflug, w = Flügel weit, p = steht */
    wahl(f, a, b) {
      if (f === 'p') return b ? 'e' : 'p'; if (f === 'j') return 'w'; const n = f[0] === 'a' ? +f[1] : 9;
      if (n > 4) return b ? 'e' : 'k'; if (n < 2) return b ? 'l' : 'k'; return a >= 3 && !b ? 'w' : 's';
    },
    male(g, B, f, a, b) {
      const T = this, q = g.v('flap') * 80;
      if (B === 'k') { T.teil(g, 'ff', 63.7, -121.2, q); T.haut(g, 'k', a, b, f === 'b'); T.teil(g, 'fn', -29.3, -110.8, -q); return; }
      if (B === 'e' && f !== 'p') { T.teil(g, 'ff', -64, -103, -14 - q * 0.75, -0.9); T.teil(g, 'ff', 54, -112, 14 + q * 0.75, 0.92); }
      if (B === 's' && b && f === 'a2') for (const n of weg(a, b) === 'b' ? ['ei', 'bei'] : ['ei']) T.teil(g, n, -44, -30, 0, 0.95); // das Ei fällt gerade
      T.haut(g, B, a, b, f === 'b');
    },
  },
  schaf: {
    u: 0.44, x: 2, y: 5,
    t: { r: [2, 2, 212, 239, -106.2, -235.5], ar: [613, 480, 133, 137, -92.1, -226.1], br: [2, 637, 133, 137, -92.1, -226.1], l: [2, 244, 219, 233, -112.8, -229.8], al: [339, 480, 134, 147, -86.5, -212.0], bl: [476, 480, 134, 147, -86.5, -212.0], z: [493, 244, 229, 230, -132.1, -226.5], az: [725, 244, 102, 154, -108.1, -219.5], bz: [2, 480, 102, 154, -108.1, -219.5], s: [224, 244, 266, 233, -130.7, -229.8], as: [107, 480, 113, 149, -87.9, -219.0], bs: [223, 480, 113, 149, -87.9, -219.0], f: [469, 2, 213, 238, -107.2, -235.0], af: [398, 637, 130, 122, -94.9, -229.4], bf: [531, 637, 130, 122, -94.9, -229.4], j: [217, 2, 249, 239, -142.9, -235.9], aj: [138, 637, 127, 132, -126.4, -226.1], bj: [268, 637, 127, 132, -126.4, -226.1], rz: [664, 637, 47, 47, -33.4, -182.4] },
    an: { h: [-10, -96, 0.9], hb: [-12, -102, 0.8], e: [8, -68, 0.95], b: [-22, -36, 1], n: [-3, -46, 0.75] },
    sv: { l: [3.4, 3.7], z: [-18.8, 7.1], s: [-12.1, 2.1], f: [-10, 0.3], j: [-17.8, 0.7] },
    /** r = steht am Katapult, l = legt ein Schaf ein, z = zieht, s = Abschuss, f = jubelt, j = Daumen hoch */
    wahl(f) { return f === 'j' || f === 'p' ? (f === 'j' ? 'j' : 'r') : f[0] === 'a' ? ['l', 'z', 's', 's', 'f', 'f', 'r'][+f[1]] : 'r'; },
    male(g, B, f, a, b) {
      const T = this, c = g.c, k = b >= 2 ? 1 : 0, m = a >= 4 ? 1.16 : 1, lamm = (x, y, s, r = 0) => { c.save(); c.translate(x, y); c.rotate(r); sheep(g, 0, 0, s * m, k, a >= 4); c.restore(); };
      if (b >= 3) lamm(-50, 1, 0.42); // die Herde wartet schon
      T.haut(g, B, a, b, f === 'b');
      if (B === 'r') { // sitzt in der Lederschale: Was unter dem Rand läge, bleibt verdeckt
        c.save(); c.beginPath(); c.moveTo(-60, -110); c.lineTo(80, -110); c.lineTo(80, -23); c.lineTo(21.5, -23); c.quadraticCurveTo(12, -17.5, 2.5, -23); c.lineTo(-60, -23); c.clip(); g.o('ammo', 12, -20); lamm(11, -28, 0.55); g.q(); c.restore();
      }
      if (B === 'l') lamm(11.5, -31, 0.56);
      if (B === 'z') lamm(-23, -39, 0.56, -0.16);
      if (B === 's') lamm(-49, -82, 0.58, -0.12);
      if (b >= 3) lamm(53, 3, 0.42);
    },
    ANIM: {
      W: { body: { sx: 1.02, sy: 0.97, r: -0.03 } }, S: { body: { sx: 0.97, sy: 1.04, r: 0.03 } }, O: { body: { sx: 0.98, sy: 1.03, y: -3 } }, N: { body: { sx: 1.03, sy: 0.96 }, ammo: { sx: 0.2, sy: 0.2, y: -8 } },
      I: (s, c) => ({ ammo: { sy: 1 + s * 0.04, sx: 1 - s * 0.025, r: c * 0.05 } }),
    },
  },
};
/** ab Stufe 3 zeigt der Turm die Farben seines Wegs */
export const weg = (a, b) => (a >= 3 && a >= b ? 'a' : b >= 3 ? 'b' : '');

const Art = {
  bild(g, n) { const l = this.t[n]; if (l) g.c.drawImage(this.im, l[0], l[1], l[2], l[3], l[4], l[5], l[2], l[3]); },
  /** Haltung mit den Farben des Ausbauwegs, z = Augen zu */
  haut(g, n, a, b, z) { const c = g.c, w = weg(a, b); c.save(); c.translate(this.x, this.y); c.scale(this.u, this.u); this.bild(g, n); if (w) this.bild(g, w + n); if (z) this.bild(g, n + 'z'); c.restore(); },
  /** einzelnes Teil mit eigenem Drehpunkt (x, y in Bildpunkten); m < 0 spiegelt */
  teil(g, n, x, y, r = 0, m = 1) { const c = g.c; c.save(); c.translate(this.x + x * this.u, this.y + y * this.u); c.rotate(r * GRAD); c.scale(this.u * m, this.u * Math.abs(m)); this.bild(g, n); c.restore(); },
};
export function setzePosen(k, im) {
  const T = Object.assign(POSEN[k], Art, { im }), A = ANCHOR[k], [bx, by] = BODYP[k] || [0, 0];
  for (const n in T.an) { A[n] = Object.assign(A[n] || [], T.an[n], { j: null, j2: null, fort: 0, p: [bx, by], sv: {} }); const m = n === 'n' ? 0.9 : n === 'b' ? 0.6 : 1; for (const B in T.sv) A[n].sv[B] = T.sv[B].map(v => v * m); }
  Object.assign(ANIM[k], T.ANIM, { froh: 1, schild: k === 'ente' ? 1 : 0 });
  const art = (g, act) => (g.pose && g.pose.f) || (act ? 'a2' : 'p');
  WAHL[k] = (g, a, b, act) => T.wahl(art(g, act), a, b);
  HERO[k] = (g, a, b, act) => { const f = art(g, act); g.c.imageSmoothingQuality = 'high'; g.o('body', bx, by); T.male(g, T.wahl(f, a, b), f, a, b); g.q(); };
}
