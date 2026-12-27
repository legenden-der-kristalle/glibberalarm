// Wie viele Zwischenbilder bekommt welcher Turm? Der Bilderspeicher fasst nur einige hundert Figurenbilder.
// Stehen sehr viele verschiedene Türme auf dem Feld, teilt dieser Plan den Platz auf, statt dass laufend neu gemalt wird.
import { ANIM, idleN, ATK } from '../art/pose.js';

const RUHE = -1; // im Angriff das Ruhebild zeigen
/** Je Stufe: Ruhebilder als Bruchteil (0 = genau eins), Blinzeln, dann das Bild, das für a0 … a6 steht */
const STUFE = [
  [1, 1, [0, 1, 2, 3, 4, 5, 6]],
  [1 / 2, 1, [0, 1, 2, 3, 4, 5, 6]],
  [1 / 2, 1, [1, 1, 2, 3, 3, 5, RUHE]],
  [1 / 3, 1, [1, 1, 2, 3, 3, RUHE, RUHE]],
  [1 / 3, 0, [1, 1, 2, 3, 3, RUHE, RUHE]],
  [0, 0, [1, 1, 2, 2, 2, RUHE, RUHE]],
  [0, 0, [RUHE, RUHE, 2, 2, 2, RUHE, RUHE]],
  [0, 0, [RUHE, RUHE, RUHE, RUHE, RUHE, RUHE, RUHE]],
];
export const LETZTE = STUFE.length - 1;

/** Anzahl der Ruhebilder der Figur t auf Stufe s */
export function ruhe(t, s) {
  const n = idleN(t), A = ANIM[t] || {}, m = Math.round(n * STUFE[s][0]); if (s === LETZTE) return 1;
  if (A.fly) return Math.max(2, n % m ? 2 : m); // Flügelschlag braucht mindestens oben und unten
  if (A.n) return s < 5 ? Math.max(4, m) : 1; // kreisende Bienen und Blasen: lieber still als springend
  return Math.max(1, m);
}
/** welches Bild auf Stufe s für das gewünschte Bild f gezeigt wird */
export function statt(t, s, f) {
  if (f[0] === 'w') return s < 3 ? f : 'w4'; // Gürteltier, Elster und Nashorn unterwegs
  if (f === 'p') return f; if (f === 'j') return s < 3 ? f : 'i0'; // Schild am Landeplatz, Freude
  if (f === 'b') return STUFE[s][1] ? 'b' : 'i0';
  const k = +f.slice(1); if (f[0] === 'a') { const i = STUFE[s][2][k]; return i === RUHE ? 'i0' : 'a' + i; }
  const n = idleN(t), m = ruhe(t, s); return 'i' + Math.floor(k * m / n) * (n / m);
}
/** alle Bilder der Figur t auf Stufe s, die wichtigsten zuerst */
const merk = {};
export function bilder(t, s) {
  if (merk[t + s]) return merk[t + s]; const l = ['i0'], add = f => { const g = statt(t, s, f); if (!l.includes(g)) l.push(g); };
  const weg = t === 'guertel' || t === 'elster' || t === 'nashorn'; if (weg) add('w4');
  for (const i of [2, 1, 3, 5, 0, 4, 6]) if (i < ATK) add('a' + i); for (let i = 0; i < idleN(t); i++) add('i' + i); add('b'); if (weg) for (let i = 0; i < 4; i++) add('w' + i); if (ANIM[t] && ANIM[t].schild) l.splice(1, 0, 'p'); if (ANIM[t] && ANIM[t].froh) add('j'); return merk[t + s] = l;
}
/** Verteilt platz Bilder auf die Sorten [{t, n, key}]: alle fangen unten an, dann rücken die häufigen zuerst auf. Setzt l.s und l.f */
export function verteile(sorten, platz) {
  const L = [...sorten].sort((x, y) => y.n - x.n || (x.key < y.key ? -1 : 1)); let sum = 0; for (const l of L) { l.s = LETZTE; sum += bilder(l.t, LETZTE).length; }
  for (let q = LETZTE - 1; q >= 0; q--) for (const l of L) if (l.s === q + 1) { const d = bilder(l.t, q).length - bilder(l.t, q + 1).length; if (sum + d <= platz) { sum += d; l.s = q; } }
  for (const l of L) l.f = bilder(l.t, l.s); return L;
}
