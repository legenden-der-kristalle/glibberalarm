// Gemalte Figuren: ganze Bilder statt gezeichneter Teile. Die Bewegung (Ausholen, Zuschlagen, Atmen) kommt weiter aus pose.js.
// Je Turm ein Blatt img/figuren/<turm>.webp mit sechs Figuren: n = Grundform, a und b = linker und rechter Ausbauweg; r = Ruhe, s = Schlag.
// Ein neuer Turm braucht hier einen Eintrag und sein Blatt. Fehlt das Blatt, bleibt die gezeichnete Figur aus heroes.js.
import { HERO } from './heroes.js';
import { ANCHOR } from './fusion-art.js';
import { ANIM, BODYP } from './pose.js';
import { INK } from './ink.js';

const BLATT = {
  igel: {
    u: 0.2933, // Kunst-Einheiten je Bildpunkt
    t: { nr: [3, 3, 274, 300, 0.595], ar: [283, 3, 291, 306, 0.63], br: [580, 3, 311, 302, 0.532], ns: [3, 315, 302, 306, 0.543], as: [311, 315, 307, 311, 0.498], bs: [624, 315, 364, 315, 0.422] }, // x, y, Breite, Höhe, Fußmitte als Anteil der Breite
    lid: { haut: '#fddcae', n: [[193.6, 132.4, 21.5, 23.5], [241, 128, 11, 14.5]], a: [[488.5, 138.5, 21.5, 23.5], [536.4, 132.6, 11, 14.5]], b: [[762, 130.6, 21.5, 23.5], [808, 126.4, 11, 14.5]] }, // Augen im Ruhebild, zum Blinzeln
    neig: { W: -0.13, S: 0.08, O: 0.12 }, // Neigung beim Ausholen, Schlag, Überschwung: im Schlagbild lehnt er sich schon selbst vor
    an: { h: [14, -63, 0.95], hb: [8, -77, 0.85], e: [21, -46, 0.72], b: [-8, -40, 1.3], n: [9, -24, 0.8] }, // Ankerpunkte für Verkleidungen, siehe fusion-art.js
  },
};
const FUSS = [5, 4]; // hier steht die Fußmitte
/** ab Stufe 3 zeigt der Turm seinen Weg */
const weg = (a, b) => (a >= 3 && a >= b ? 'a' : b >= 3 ? 'b' : 'n');
const lade = k => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/figuren/${k}.webp`; });

function setze(k, im) {
  const S = BLATT[k], A = ANCHOR[k], [bx, by] = BODYP[k] || [0, 0], u = S.u;
  for (const n in S.an) { S.an[n].forEach((v, i) => { A[n][i] = v; }); if (n !== 'b' && n !== 'n') A[n].j = null; } // ein ganzes Bild hat kein eigenes Kopfgelenk, Hüte bewegen sich mit dem Körper
  for (const n in S.neig) ANIM[k][n].body.r = S.neig[n];
  HERO[k] = (g, a, b, act) => {
    const w = weg(a, b), [x, y, bw, bh, f] = S.t[w + (act ? 's' : 'r')], X = FUSS[0] - bw * f * u, Y = FUSS[1] - bh * u, c = g.c; g.o('body', bx, by);
    c.imageSmoothingQuality = 'high'; c.drawImage(im, x, y, bw, bh, X, Y, bw * u, bh * u);
    if (!act && g.v('blink')) for (const [ex, ey, rx, ry] of S.lid[w]) {
      const px = X + (ex - x) * u, py = Y + (ey - y) * u; c.beginPath(); c.ellipse(px, py, rx * u, ry * u, 0, 0, 7); c.fillStyle = S.lid.haut; c.fill();
      c.beginPath(); c.ellipse(px, py - ry * u * 0.1, rx * u * 0.9, ry * u * 0.55, 0, 0.25, Math.PI - 0.25); c.lineWidth = 1.7; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke();
    }
    g.q();
  };
}
/** lädt alle Blätter, bevor die erste Figur gemalt wird */
export const gemalte = () => Promise.all(Object.keys(BLATT).map(async k => { const im = await lade(k); if (im) setze(k, im); }));
