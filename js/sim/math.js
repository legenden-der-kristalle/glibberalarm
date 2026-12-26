// Deterministische Mathematik: Nur +,-,*,/ und sqrt sind auf allen Geräten bitgenau gleich.
// Math.sin/cos/pow/hypot dürfen in der Simulation deshalb nicht verwendet werden.
export const TAU = 6.283185307179586;
const PI = 3.141592653589793;

export function dsin(a) {
  a -= TAU * Math.round(a / TAU);
  if (a > PI / 2) a = PI - a; else if (a < -PI / 2) a = -PI - a;
  const q = a * a;
  return a * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156))))));
}
export const dcos = a => dsin(a + PI / 2);

/** Zufallszahl [0,1) – der Zustand liegt im Spielstand, damit beide Spieler dieselben Zahlen sehen. */
export function rnd(S) {
  S.rng = (S.rng + 0x6D2B79F5) | 0;
  let t = Math.imul(S.rng ^ (S.rng >>> 15), 1 | S.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Bremsen addieren sich: 40 % und 25 % langsamer ergeben 65 %. Ganz stehen bleibt dabei niemand, deshalb die Grenzen.
 * a und b sind Reste vom Tempo (0,6 = 40 % langsamer), a darf fehlen. Gerundet, damit die Reihenfolge nichts ausmacht.
 */
export const RESTTEMPO = 0.2, RESTBOSS = 0.4;
export const bremsSumme = (a, b, rest) => Math.max(rest, a ? Math.round((a + b - 1) * 1000) / 1000 : b);
