// Gemalte Glibber: ein Blatt für alle Sorten statt gezeichneter Formen. Hüpfen, Quetschen und Kippen macht weiter view.js.
// n = ganze Figur [x, y, Breite, Höhe] im Blatt; b (Blinzeln) und h (getroffen) = nur die Augenpartie [x, y, Breite, Höhe, links, oben in der Figur], sie wird darübergelegt.
// u = Kunst-Einheiten je Bildpunkt, o = linke obere Ecke der Figur in Kunst-Einheiten (Mitte bei 0,0; Boden wie bei den gezeichneten Glibbern).
// Fehlt das Blatt, bleiben die gezeichneten Glibber aus glibber.js.
import { GLIB, STIFT } from './glibber.js';

const BLATT = {
  w: { u: 0.3622, o: [-46.0, -46.2], n: [3, 908, 254, 220], b: [1063, 1233, 145, 91, 69, 61], h: [1211, 1233, 145, 91, 69, 61] },
  b: { u: 0.3605, o: [-42.0, -54.3], n: [242, 659, 233, 245], b: [3, 1330, 141, 91, 54, 91], h: [147, 1330, 141, 91, 54, 91] },
  k: { u: 0.3784, o: [-42.0, -74.0], n: [673, 3, 222, 284], b: [301, 1233, 137, 93, 60, 125], h: [441, 1233, 137, 93, 60, 125] },
  z: { u: 0.3837, o: [-48.9, -45.0], n: [260, 908, 245, 198], b: [291, 1330, 124, 86, 94, 44], h: [418, 1330, 124, 86, 94, 44] },
  h: { u: 0.3644, o: [-43.0, -52.6], n: [3, 659, 236, 246], b: [545, 1330, 135, 84, 67, 86], h: [683, 1330, 135, 84, 67, 86] },
  l: { u: 0.3710, o: [-42.3, -48.8], n: [766, 659, 248, 230], b: [3, 1233, 146, 94, 50, 46], h: [152, 1233, 146, 94, 50, 46] },
  c: { u: 0.3309, o: [-45.0, -52.8], n: [294, 380, 272, 270], b: [1146, 908, 155, 99, 79, 86], h: [3, 1131, 155, 99, 79, 86] },
  a: { u: 0.3321, o: [-44.0, -50.3], n: [1094, 380, 265, 260], b: [161, 1131, 134, 98, 86, 81], h: [298, 1131, 134, 98, 86, 81] },
  m: { u: 0.3311, o: [-49.0, -39.7], n: [1017, 659, 296, 221], b: [820, 908, 160, 109, 94, 50], h: [983, 908, 160, 109, 94, 50] },
  r: { u: 0.3368, o: [-48.0, -43.6], n: [478, 659, 285, 232], b: [508, 908, 153, 112, 83, 52], h: [664, 908, 153, 112, 83, 52] },
  o: { u: 0.3403, o: [-49.0, -56.4], n: [3, 380, 288, 276], b: [435, 1131, 162, 95, 78, 83], h: [600, 1131, 162, 95, 78, 83] },
  W: { u: 0.4257, o: [-53.0, -69.9], n: [569, 380, 249, 270], b: [765, 1131, 141, 95, 79, 95], h: [909, 1131, 141, 95, 79, 95] },
  P: { u: 0.4444, o: [-60.0, -75.7], n: [821, 380, 270, 267], b: [1053, 1131, 128, 95, 82, 124], h: [1184, 1131, 128, 95, 82, 124] },
  G: { u: 0.4519, o: [-54.0, -70.5], n: [1164, 3, 239, 249], b: [581, 1233, 129, 92, 67, 68], h: [713, 1233, 129, 92, 67, 68] },
  T: { u: 0.3538, o: [-69.0, -83.3], n: [3, 3, 390, 374], b: [1055, 1330, 108, 52, 166, 97], h: [1166, 1330, 108, 52, 166, 97] },
  D: { u: 0.4943, o: [-68.9, -91.9], n: [898, 3, 263, 277], b: [845, 1233, 106, 92, 114, 68], h: [954, 1233, 106, 92, 114, 68] },
  K: { u: 0.4745, o: [-65.0, -97.9], n: [396, 3, 274, 316], b: [821, 1330, 114, 79, 87, 132], h: [938, 1330, 114, 79, 87, 132] },
};
const lade = () => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = new URL('../../img/figuren/glibber.webp', import.meta.url).href; });

/** lädt das Blatt und tauscht die gezeichneten Glibber aus */
export const gemalteGlibber = async () => {
  const im = await lade(); if (!im) return; STIFT.alt = 0; // Papierstruktur wie bei den gemalten Türmen
  for (const k in BLATT) {
    const { u, o: [X, Y], n, b, h } = BLATT[k];
    GLIB[k] = g => {
      const c = g.c, t = g.v('blink') ? b : g.v('mood') < 0 ? h : 0; c.imageSmoothingQuality = 'high';
      c.drawImage(im, n[0], n[1], n[2], n[3], X, Y, n[2] * u, n[3] * u);
      if (t) c.drawImage(im, t[0], t[1], t[2], t[3], X + t[4] * u, Y + t[5] * u, t[2] * u, t[3] * u);
    };
  }
};
