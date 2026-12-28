// Töne und Musik – alles im Gerät erzeugt, keine Dateien. Klänge und Stücke werden einmal vorab berechnet und danach nur noch abgespielt (spart Strom).
const { PI, sin, exp, random: rnd, min, max, floor, pow } = Math, P2 = PI * 2, R = 32000;
let ctx = null, out = null, bus = null, mus = null, cur = null, want = '', vs = 0.8, vm = 0.5, live = 0, off = false, wach = 1, reg = 0, auf = 0, ruhT = 0; const STILLE = 6000, last = {}, buf = {}, tunes = {};

// ---------- Klänge: f(t, s) liefert die Welle; s = Speicher für Filter ----------
const tone = (f, t) => sin(P2 * f * t), nz = () => rnd() * 2 - 1, tri = x => { x -= floor(x); return x < 0.5 ? x * 4 - 1 : 3 - x * 4; };
const lp = (s, k, x, c) => (s[k] = (s[k] || 0) + (x - (s[k] || 0)) * min(1, c * 6.28 / R)); // einfacher Tiefpass
const ph = (s, k, f) => (s[k] = (s[k] || 0) + f / R); // laufende Phase für gleitende Töne
const SFX = {
  plopp: [0.16, 4, (t, s, v) => tri(ph(s, 'p', 300 + v * 60 + 900 * t * 6)) * exp(-t * 26) * 0.55 + lp(s, 'n', nz(), 2400) * exp(-t * 60) * 0.7],
  platsch: [0.45, 2, (t, s, v) => lp(s, 'n', nz(), 1900 * exp(-t * 7) + 200) * exp(-t * 9) * 1.7 + tone(120 - v * 12 - t * 90, t) * exp(-t * 12) * 0.6],
  wurf: [0.13, 3, (t, s, v) => (lp(s, 'a', nz(), 2600 + v * 500) - lp(s, 'b', nz(), 900)) * sin(min(1, t / 0.12) * PI) * 0.42],
  feder: [0.2, 2, (t, s, v) => (lp(s, 'a', nz(), 5200) * exp(-t * 30) + tri(ph(s, 'p', 1500 - t * 5200 + v * 120)) * exp(-t * 34) * 0.35) * 0.8],
  tacker: [0.09, 3, (t, s, v) => (tri(ph(s, 'p', 720 + v * 90 - t * 5000)) * 0.4 + nz() * 0.3) * exp(-t * 52)],
  honig: [0.26, 2, (t, s, v) => lp(s, 'q', tri(ph(s, 'p', 210 + v * 26 + 90 * sin(t * 48))), 900) * exp(-t * 13) * 0.9],
  schnee: [0.4, 2, (t, s, v) => (tone(1760 + v * 220, t) * 0.24 + tone(2637, t) * 0.18 + tone(3520, t) * 0.12) * exp(-t * 11) + (nz() - lp(s, 'n', nz(), 3000)) * exp(-t * 16) * 0.16],
  dunst: [0.34, 2, (t, s, v) => lp(s, 'a', nz(), 1300 + 700 * sin(t * 21 + v)) * sin(min(1, t / 0.33) * PI) * 0.75],
  bumm: [0.6, 3, (t, s, v) => lp(s, 'n', nz(), 2600 * exp(-t * 10) + 130) * exp(-t * 7) * 1.5 + sin(P2 * ph(s, 'p', 110 * exp(-t * 9) + 36 + v * 5)) * exp(-t * 8) * 0.95],
  blitz: [0.24, 3, (t, s, v) => (tri(ph(s, 'p', 900 + 700 * (floor(t * 90 + v) % 3) - t * 2100)) * 0.4 + nz() * 0.32) * exp(-t * 15)],
  magie: [0.3, 3, (t, s, v) => tone([660, 740, 880][v] * (1 + t * 0.9), t) * exp(-t * 12) * 0.36 + tone([1320, 1480, 1760][v], t) * exp(-t * 18) * 0.2],
  feuer: [0.35, 2, (t, s) => lp(s, 'n', nz(), 900 + 1500 * exp(-t * 14)) * exp(-t * 9) * 1.35],
  maeh: [0.55, 2, (t, s, v) => lp(s, 'l', tri(ph(s, 'p', (340 + v * 44) * (1 - t * 0.22))) * (0.72 + 0.28 * sin(t * 78)) + (ph(s, 'q', 340 + v * 44) % 1 - 0.5) * 0.4, 1500) * sin(min(1, t / 0.54) * PI) * 0.62],
  summ: [0.18, 2, (t, s, v) => lp(s, 'l', (ph(s, 'p', 208 + v * 20 + 10 * sin(t * 60)) % 1) - 0.5, 1800) * sin(min(1, t / 0.17) * PI) * 0.55],
  schluck: [0.34, 2, (t, s, v) => tri(ph(s, 'p', 200 + v * 20 + (t < 0.14 ? t * 1700 : 440 - (t - 0.14) * 1900))) * exp(-t * 6) * 0.6],
  stamm: [0.42, 2, (t, s, v) => (tone(168 + v * 14, t) * exp(-t * 17) + tone(100, t - 0.11) * (t > 0.11 ? exp(-(t - 0.11) * 15) : 0) + lp(s, 'n', nz(), 700) * exp(-t * 12) * 0.6) * 0.85],
  graben: [0.3, 2, (t, s) => lp(s, 'n', nz(), 1200) * (t % 0.09 < 0.05 ? 1 : 0.2) * exp(-t * 8) * 1.2],
  trommel: [0.4, 2, (t, s, v) => sin(P2 * ph(s, 'p', 90 + 100 * exp(-t * 22) + v * 14)) * exp(-t * 9) * 0.95 + lp(s, 'n', nz(), 1800) * exp(-t * 42) * 0.6],
  hypno: [0.5, 1, (t, s) => tone(480 + 130 * sin(t * 26), t) * exp(-t * 5) * 0.2 + tone(723, t) * exp(-t * 7) * 0.12],
  bumerang: [0.46, 2, (t, s, v) => (lp(s, 'a', nz(), 2300 + v * 300) - lp(s, 'b', nz(), 700)) * pow(0.5 + 0.5 * sin(P2 * (9 + v) * t), 2) * sin(min(1, t / 0.45) * PI) * 0.62],
  masche: [0.3, 2, (t, s, v) => [0, 0.07, 0.13, 0.2].reduce((a, d, i) => a + (t > d ? tri((1250 + v * 160 + (i % 2) * 420) * t) * exp(-(t - d) * 95) * 0.34 : 0), 0) + lp(s, 'n', nz(), 1500) * sin(min(1, t / 0.28) * PI) * 0.2],
  sprungfeder: [0.42, 2, (t, s, v) => tri(ph(s, 'p', 150 + v * 18 + 640 * exp(-t * 11) + 70 * sin(t * 105) * exp(-t * 7))) * exp(-t * 8) * 0.55 + lp(s, 'n', nz(), 1400) * exp(-t * 45) * 0.7],
  prall: [0.2, 3, (t, s, v) => (tone([1046, 1318, 1568][v], t) + tone([2093, 2637, 3136][v], t) * 0.5) * exp(-t * 24) * 0.26 + tone(170, t) * exp(-t * 42) * 0.7],
  quak: [0.36, 2, (t, s, v) => lp(s, 'l', ((ph(s, 'p', (165 + v * 24) * (t < 0.15 ? 1 : 1.22)) % 1) - 0.5) * (0.4 + 0.6 * tri(t * 38)), 1300) * (t < 0.13 ? sin(t / 0.13 * PI) : t > 0.16 ? sin(min(1, (t - 0.16) / 0.19) * PI) : 0) * 1.5],
  brutzel: [0.42, 2, (t, s) => (nz() - lp(s, 'n', nz(), 2600)) * (0.35 + 0.65 * (rnd() > 0.9 ? 1 : 0.25)) * sin(min(1, t / 0.41) * PI) * 0.42 + tone(2350, t) * exp(-t * 16) * 0.05],
  donner: [1.1, 2, (t, s, v) => (tri(ph(s, 'p', 760 - t * 1900)) * 0.3 + nz() * 0.5) * exp(-t * 26) + lp(s, 'n', nz(), 420 * exp(-t * 2.4) + 90) * (0.7 + 0.3 * sin(t * 31 + v)) * exp(-t * 3.1) * 2.1],
  faust: [0.2, 2, (t, s, v) => sin(P2 * ph(s, 'p', 60 + 150 * exp(-t * 34) + v * 8)) * exp(-t * 19) * 0.9 + lp(s, 'n', nz(), 2400) * exp(-t * 58) * 0.8],
  klecks: [0.2, 3, (t, s, v) => tri(ph(s, 'p', 420 + v * 90 - t * 1500)) * exp(-t * 27) * 0.42 + lp(s, 'n', nz(), 1700) * exp(-t * 36) * 0.7],
  // Elster schackert, Wasser rauscht, das Faultier gähnt und schnarcht, Leitungen knistern, Meerschweinchen quieken
  schack: [0.34, 3, (t, s, v) => (tri(ph(s, 'p', 1500 + v * 130 + 500 * tri(t * 13))) * 0.5 + (nz() - lp(s, 'n', nz(), 2600)) * 0.5) * pow(max(0, sin(P2 * (17 + v) * t)), 1.4) * sin(min(1, t / 0.33) * PI) * 0.6],
  spritz: [0.5, 3, (t, s, v) => (lp(s, 'a', nz(), 4300 + 900 * sin(t * 23 + v)) - lp(s, 'b', nz(), 900)) * sin(min(1, t / 0.49) * PI) * 0.8 + (rnd() > 0.996 ? 1 : 0) * 0.3],
  gaehn: [1.1, 2, (t, s, v) => lp(s, 'm', lp(s, 'l', (ph(s, 'p', (150 + v * 18) * (t < 0.35 ? 1 + t * 1.5 : max(0.62, 1.525 - (t - 0.35) * 1.25))) % 1 - 0.5) * 1.5 + nz() * 0.16, 520 + 900 * sin(min(1, t / 0.9) * PI)), 2400) * sin(min(1, t / 1.08) * PI) * 1.2],
  schnarch: [0.55, 2, (t, s, v) => lp(s, 'l', ((ph(s, 'p', 62 + v * 8) % 1) - 0.5) * 1.5 + nz() * 0.6, 420 + 500 * t) * (0.55 + 0.45 * tri(t * 27)) * sin(min(1, t / 0.54) * PI) * 1.25],
  knister: [0.24, 3, (t, s, v) => ((ph(s, 'p', 100) % 1 - 0.5) * 0.7 + tri(ph(s, 'q', 2100 + v * 300 + 900 * (floor(t * 70 + v) % 3))) * 0.3 * (rnd() > 0.35 ? 1 : 0) + (rnd() > 0.93 ? nz() : 0) * 1.2) * exp(-t * 13) * 0.62],
  quiek: [0.26, 3, (t, s, v) => tri(ph(s, 'p', 1050 + v * 140 + 3300 * min(t, 0.17) - (t > 0.17 ? (t - 0.17) * 4200 : 0))) * sin(min(1, t / 0.25) * PI) * 0.4],
  // Lama spuckt, der Ofen klingelt, Hufe donnern, die Uhr läuft rückwärts, ein Maul schnappt zu
  spuck: [0.24, 3, (t, s, v) => (t < 0.05 ? (nz() - lp(s, 'h', nz(), 3200)) * sin(t / 0.05 * PI) * 0.8 : 0) + (t > 0.045 ? tri(ph(s, 'p', 260 + v * 55 + 1500 * (t - 0.045))) * exp(-(t - 0.045) * 26) * 0.42 + lp(s, 'n', nz(), 2100) * exp(-(t - 0.045) * 30) * 0.75 : 0)],
  ofen: [0.42, 2, (t, s, v) => (tone(1980 + v * 220, t) * 0.26 + tone((1980 + v * 220) * 2.76, t) * 0.09) * exp(-t * 11) + (lp(s, 'a', nz(), 2500) - lp(s, 'b', nz(), 800)) * (t < 0.14 ? sin(t / 0.14 * PI) : 0) * 0.5],
  galopp: [0.72, 2, (t, s, v) => [0, 0.09, 0.17, 0.33, 0.42, 0.5].reduce((a, d, i) => a + (t > d ? (tone((i % 3 === 2 ? 74 : 96) + v * 7, t - d) * 0.75 + (i % 2 ? 0.25 : 0.4) * lp(s, 'n' + i, nz(), 1100)) * exp(-(t - d) * 32) : 0), 0) * 0.85],
  herde: [2.4, 1, (t, s) => { let a = lp(s, 'g', nz(), 150) * 1.5 * sin(min(1, t / 2.38) * PI); for (let i = 0; i < 26; i++) { const d = 0.05 + i * 0.082 + (i * 7 % 5) * 0.009; if (t > d && t < d + 0.25) a += (tone(66 + (i * 13 % 5) * 9, t - d) * 0.6 + lp(s, 'n' + i % 4, nz(), 900) * 0.4) * exp(-(t - d) * 26) * sin(min(1, d / 2.3) * PI); } return a * 0.85; }],
  ticken: [0.5, 2, (t, s, v) => [0, 0.1, 0.19, 0.27, 0.34, 0.4].reduce((a, d, i) => a + (t > d ? (tri((1900 - i * 130 + v * 140) * t) * 0.34 + (nz() - lp(s, 'n' + i, nz(), 3600)) * 0.2) * exp(-(t - d) * 105) : 0), 0) + tone(420 + 760 * t * t * 4, t) * sin(min(1, t / 0.49) * PI) * 0.1],
  zurueck: [1.3, 1, (t, s) => { let a = tri(ph(s, 'p', 760 - 430 * t)) * 0.1 * sin(min(1, t / 1.28) * PI) + tone(523, t) * 0.16 * pow(min(1, t / 1.1), 3) * (t < 1.12 ? 1 : exp(-(t - 1.12) * 30)) + tone(784, t) * 0.12 * pow(min(1, t / 1.1), 3) * (t < 1.12 ? 1 : exp(-(t - 1.12) * 30)); for (let i = 0; i < 15; i++) { const d = 1.1 * pow(i / 15, 0.6); if (t > d) a += tri((1500 + i % 2 * 420) * t) * exp(-(t - d) * 100) * 0.26; } return a; }],
  kratz: [0.17, 3, (t, s, v) => (lp(s, 'a', nz(), 6200) - lp(s, 'b', nz(), 2300 + v * 300)) * (0.35 + 0.65 * tri(t * (52 + v * 6))) * sin(min(1, t / 0.16) * PI) * 0.75],
  mecker: [0.52, 3, (t, s, v) => { const z = 0.55 + 0.45 * sin(t * 88 + 3 * sin(t * 9)); return lp(s, 'l', ((ph(s, 'p', (455 + v * 46) * (1 + 0.07 * sin(t * 88)) * (1 - t * 0.3)) % 1) - 0.5) * z * 1.1 + nz() * 0.08, 2500) * sin(pow(min(1, t / 0.51), 0.6) * PI) * 0.62; }],
  jodel: [1.5, 1, (t, s) => { const N = [[0, 392], [0.17, 523], [0.32, 784], [0.52, 523], [0.68, 784], [0.86, 1047]]; let a = 0; N.forEach(([d, f], i) => { for (const [e, g] of [[0, 1], [0.24, 0.3]]) { const u = t - d - e, l = i > 4 ? 0.42 : 0.17; if (u > 0 && u < l) a += tri((f + 7 * sin(u * 36)) * u) * sin(min(1, u / l) * PI) * 0.36 * g; } }); return a; }],
  klirr: [0.42, 3, (t, s, v) => (lp(s, 'n', nz(), 3200) * exp(-t * 34) * 0.9 + [1180, 1730, 2390, 3120].reduce((a, f, i) => a + (t > i * 0.022 ? tone(f * (1 + v * 0.06), t) * exp(-(t - i * 0.022) * (24 + i * 9)) * 0.2 : 0), 0) + tone(150, t) * exp(-t * 30) * 0.5)],
  schnapp: [0.56, 3, (t, s, v) => (t > 0.02 && t < 0.2 ? lp(s, 'e', nz(), 900) * sin((t - 0.02) / 0.18 * PI) * 0.6 : 0) + (t > 0.215 ? (nz() * 0.5 + tone(150 + v * 22, t)) * exp(-(t - 0.215) * 62) : 0) + (t > 0.36 ? tri(ph(s, 'p', 170 + v * 18 + (t < 0.43 ? (t - 0.36) * 1500 : 105 - (t - 0.43) * 900))) * exp(-(t - 0.36) * 14) * 0.5 : 0)],
  schlaflied: [2.3, 1, (t, s) => { let a = 0; [[0, 659], [0.24, 659], [0.48, 784], [0.96, 659], [1.2, 659], [1.44, 784]].forEach(([d, f]) => { if (t > d) a += (tone(f, t) + tone(f * 2, t) * 0.4 + tone(f * 4.02, t) * 0.12) * exp(-(t - d) * 4.2) * 0.2; }); return a; }],
  pling: [0.2, 2, (t, s, v) => (tone(1900 + v * 240, t) + tone(3130, t) * 0.5) * exp(-t * 26) * 0.26],
  klick: [0.07, 1, (t, s) => (tone(520, t) * 0.6 + lp(s, 'n', nz(), 3000) * 0.6) * exp(-t * 75)],
  setzen: [0.34, 1, (t, s) => tone(150 - t * 160, t) * exp(-t * 15) * 0.9 + lp(s, 'n', nz(), 1600) * exp(-t * 28) + tri(ph(s, 'p', t > 0.07 ? 500 + (t - 0.07) * 2200 : 0)) * (t > 0.07 ? exp(-(t - 0.07) * 24) * 0.4 : 0)],
  ausbau: [0.62, 1, t => [523, 659, 784, 1047].reduce((a, f, i) => a + (t > i * 0.07 ? (tone(f, t) + tone(f * 2, t) * 0.4 + tone(f * 4, t) * 0.1) * exp(-(t - i * 0.07) * 8) * 0.24 : 0), 0)],
  muenzen: [0.6, 1, t => [0, 0.06, 0.11, 0.19, 0.27].reduce((a, d, i) => a + (t > d ? (tone(2100 + (i * 397) % 900, t) + tone(3300 + (i * 211) % 700, t) * 0.5) * exp(-(t - d) * 22) * 0.17 : 0), 0)],
  muenze: [0.3, 1, t => (tone(t < 0.06 ? 1318 : 1760, t) + tone(t < 0.06 ? 2637 : 3520, t) * 0.3) * exp(-t * 11) * 0.22],
  kessel: [1.3, 1, (t, s) => { let a = 0; for (let i = 0; i < 9; i++) { const d = i * 0.085; if (t > d) a += tone(392 * pow(2, [0, 4, 7, 11, 12, 16, 19, 23, 24][i] / 12), t) * exp(-(t - d) * 6) * 0.13; } return a + lp(s, 'n', nz(), 500 + 3500 * min(1, t)) * sin(min(1, t / 1.2) * PI) * 0.24 + tri(ph(s, 'p', 130 + 60 * sin(t * 31))) * exp(-t * 4) * 0.14; }],
  nein: [0.22, 1, (t, s) => lp(s, 'l', tri(ph(s, 'p', t < 0.09 ? 220 : 165)), 1400) * exp(-(t % 0.09) * 9) * exp(-t * 5) * 0.6],
  start: [0.75, 1, (t, s) => { const n = t < 0.13 ? 392 : t < 0.26 ? 523 : 659, u = t < 0.13 ? t : t < 0.26 ? t - 0.13 : t - 0.26; return lp(s, 'l', (ph(s, 'p', n) % 1 - 0.5) + (ph(s, 'q', n * 1.004) % 1 - 0.5), 1500 + 1200 * exp(-u * 9)) * min(1, u * 70) * exp(-max(0, t - 0.3) * 6) * 0.42; }],
  fertig: [0.9, 1, t => [659, 784, 988, 1319].reduce((a, f, i) => a + (t > i * 0.1 ? (tone(f, t) + tone(f * 3, t) * 0.12) * exp(-(t - i * 0.1) * 5) * 0.2 : 0), 0)],
  mampf: [0.42, 2, (t, s, v) => lp(s, 'n', nz(), 1500 - v * 200) * ((t < 0.1 ? exp(-t * 26) : 0) + (t > 0.15 ? exp(-(t - 0.15) * 22) : 0)) * 1.5 + tone(92, t) * exp(-t * 11) * 0.5],
  bruellen: [1.4, 1, (t, s) => lp(s, 'l', ((ph(s, 'p', 74 + 34 * sin(t * 3.6) + 8 * sin(t * 57)) % 1) - 0.5) * 1.6 + nz() * 0.7, 500 + 600 * sin(min(1, t / 1.3) * PI)) * sin(min(1, t / 1.35) * PI) * 1.35],
  bossweg: [1.5, 1, (t, s) => { let a = lp(s, 'n', nz(), 2200 * exp(-t * 4) + 120) * exp(-t * 3) * 1.4; for (let i = 0; i < 7; i++) { const d = i * 0.09; if (t > d) a += tri(ph(s, 'p' + i, 320 - i * 22 + (t - d) * 1300)) * exp(-(t - d) * 24) * 0.35; } return a + sin(P2 * ph(s, 'z', 80 * exp(-t * 3) + 30)) * exp(-t * 3) * 0.8; }],
  zauber: [1.1, 1, (t, s) => { let a = 0; for (let i = 0; i < 6; i++) { const d = i * 0.06; if (t > d) a += tone([523, 784, 1047, 1319, 1568, 2093][i], t) * exp(-(t - d) * 4.5) * 0.13; } return a + sin(P2 * ph(s, 'p', 60 + 260 * exp(-t * 5))) * exp(-t * 5) * 0.5 + lp(s, 'n', nz(), 3000 * min(1, t * 3)) * exp(-t * 4) * 0.3; }],
  gewonnen: [2.6, 1, (t, s) => { const N = [[0, 523], [0.16, 523], [0.32, 523], [0.48, 784], [0.86, 659], [1.06, 784], [1.24, 1047]]; let a = 0; N.forEach(([d, f], i) => { const e = i < 6 ? N[i + 1][0] : 2.6; if (t >= d && t < e + 0.06) for (const m of [1, 1.26, 1.5]) a += (tri(f * m * t) * 0.6 + tone(f * m * 2, t) * 0.2) * min(1, (t - d) * 60) * exp(-(t - d) * (i < 6 ? 4 : 1.7)) * 0.17; }); return a; }],
  verloren: [1.9, 1, (t, s) => { const n = [392, 370, 349, 262][min(3, floor(t / 0.34))], u = t < 1.02 ? t % 0.34 : t - 1.02; return lp(s, 'l', tri(ph(s, 'p', n * (t > 1.02 ? 1 + 0.02 * sin(t * 40) : 1))), 1300) * min(1, u * 40) * exp(-u * (t < 1.02 ? 3 : 2)) * 0.6; }],
  korb: [1.05, 1, (t, s) => (lp(s, 'l', (ph(s, 'p', 150 + 60 * t) % 1) - 0.5, 700) * (0.5 + 0.5 * tri(t * 60)) * (t < 0.16 ? sin(t / 0.16 * PI) : 0) * 0.5) + [523, 659, 784, 659, 1047].reduce((a, f, i) => { const u = t - 0.13 - i * 0.095; return a + (u > 0 ? (tone(f, u) + tone(f * 3.95, u) * 0.25 * exp(-u * 30)) * exp(-u * (i > 3 ? 5 : 10)) * 0.24 : 0); }, 0)], // Picknickkorb: Henkel knarzt, fünf Töne wie auf Holzstäben
  neu: [1.2, 1, t => [784, 988, 1175, 1568, 1976].reduce((a, f, i) => a + (t > i * 0.08 ? (tone(f, t) + tone(f * 2.01, t) * 0.3) * exp(-(t - i * 0.08) * 4.5) * 0.15 : 0), 0)],
  gong: [2.4, 1, t => (tone(98, t) + tone(147.4, t) * 0.5 + tone(233, t) * 0.32 + tone(311, t) * 0.16) * exp(-t * 1.7) * Math.min(1, t * 90) * 0.26],
  ruf: [0.3, 1, t => (tone(t < 0.12 ? 880 : 1175, t) + tone(t < 0.12 ? 1760 : 2350, t) * 0.25) * exp(-(t % 0.12) * 8) * exp(-t * 4) * 0.28],
  geschenk: [0.7, 1, t => [659, 880, 1109, 1319].reduce((a, f, i) => a + (t > i * 0.06 ? tone(f, t) * exp(-(t - i * 0.06) * 7) * 0.2 : 0), 0)],
};
// Klänge der Geheimnisse (js/data/geheim.js). Sie kommen selten vor, darum werden sie erst beim ersten Antippen berechnet
const huell = (t, a, l) => t < 0 || t > l ? 0 : sin(min(1, t / l) * PI) ** a; // weich an und aus
const zupf = (f, t, d) => t < d ? 0 : (tri(f * (t - d)) * 0.5 + tone(f * 2, t - d) * 0.3 + tone(f * 3, t - d) * 0.12) * exp(-(t - d) * 5.5);
const GEH = {
  klopf: [0.62, 1, (t, s) => [0, 0.09, 0.17, 0.25, 0.32, 0.39].reduce((a, d, i) => a + (t > d ? (tone(430 + i % 2 * 40, t - d) * 0.6 + tone(1130, t - d) * 0.25 + lp(s, 'n' + i, nz(), 2600) * 0.4) * exp(-(t - d) * 60) : 0), 0) * 0.9],
  zwitscher: [0.72, 1, (t, s) => { let a = 0; [[0, 3000, 1500], [0.13, 3600, -1400], [0.26, 2900, 1900], [0.42, 3900, -900], [0.54, 3300, 1500]].forEach(([d, f, g], i) => { const u = t - d; a += tone(1, ph(s, 'p' + i, u > 0 && u < 0.1 ? f + g * u * 10 + 160 * sin(u * 260) : 0)) * huell(u, 0.8, 0.1); }); return a * 0.34; }],
  piep: [0.5, 1, (t, s) => [0, 0.17, 0.3].reduce((a, d, i) => { const u = t - d; return a + sin(P2 * ph(s, 'p' + i, u > 0 && u < 0.11 ? 2300 + 1900 * sin(u / 0.11 * PI) : 0)) * huell(u, 0.7, 0.11); }, 0) * 0.32],
  muh: [1.05, 1, (t, s) => { const f = 118 + 46 * huell(t - 0.1, 1, 0.8) - 26 * t; return lp(s, 'm', lp(s, 'l', (ph(s, 'p', f) % 1 - 0.5) * 1.6 + tri(ph(s, 'q', f * 1.005)) * 0.5, 340 + 620 * huell(t - 0.12, 1, 0.9)), 1700) * huell(t, 0.7, 1.04) * 1.35; }],
  grunz: [0.5, 1, (t, s) => { const u = t % 0.25; return lp(s, 'l', ((ph(s, 'p', 96 + 30 * sin(u * 22)) % 1) - 0.5) * 1.2 + nz() * 0.9, 900) * (0.5 + 0.5 * tri(t * 34)) * huell(u, 0.8, 0.2) * 1.5; }],
  kicher: [0.72, 1, (t, s) => { let a = 0; for (let i = 0; i < 6; i++) { const u = t - i * 0.11, f = 620 + [60, 160, 110, 40, -30, -90][i]; if (u > 0 && u < 0.1) a += (tri(ph(s, 'p' + i, f + 240 * u / 0.1)) * 0.6 + lp(s, 'n', nz(), 2400) * 0.35) * huell(u, 0.8, 0.095); } return a * 0.6; }],
  klapper: [0.6, 1, (t, s) => [0, 0.055, 0.11, 0.165, 0.23, 0.3, 0.38, 0.47].reduce((a, d, i) => a + (t > d ? (tone(980 + i % 3 * 170, t - d) * 0.4 + tone(2150, t - d) * 0.2 + nz() * 0.16) * exp(-(t - d) * 95) : 0), 0) * 0.95],
  saite: [1.1, 1, t => [196, 247, 294, 392, 494].reduce((a, f, i) => a + zupf(f, t, i * 0.035), 0) * 0.34],
  xylo: [0.95, 1, t => [523, 659, 784, 880, 1047, 1319].reduce((a, f, i) => { const u = t - i * 0.085; return a + (u > 0 ? (tone(f, u) + tone(f * 3.9, u) * 0.3 * exp(-u * 40)) * exp(-u * 11) * 0.3 : 0); }, 0)],
  klavier: [1.7, 1, t => [1, 2, 3, 4, 5, 6].reduce((a, n) => a + tone(261.63 * n * (1 + n * n * 0.0004), t) * exp(-t * (1.6 + n * 0.9)) / (n * n * 0.7 + 0.3), 0) * 0.42 * min(1, t * 260)],
  triangel: [1.8, 1, t => (tone(3520, t) + tone(5274, t) * 0.55 + tone(7040 * 1.013, t) * 0.3) * exp(-t * 2.6) * 0.2 * min(1, t * 400)],
  huhu: [1.15, 1, (t, s) => { const f = 330 + 190 * huell(t - 0.05, 1, 0.7) - 60 * t + 11 * sin(t * 40); return (sin(P2 * ph(s, 'p', f)) * 0.62 + lp(s, 'n', nz(), f * 2.4) * 0.35) * huell(t, 0.8, 1.13) * 0.62; }],
  pfiff: [0.62, 1, (t, s) => (sin(P2 * ph(s, 'p', t < 0.22 ? 1500 + 3200 * t : 1150 + 3800 * (t - 0.22))) * 0.42 + (lp(s, 'a', nz(), 5200) - lp(s, 'b', nz(), 1900)) * 0.12) * (t < 0.2 ? huell(t, 0.5, 0.2) : huell(t - 0.24, 0.5, 0.36))],
  gurr: [0.85, 1, (t, s) => lp(s, 'l', tri(ph(s, 'p', t < 0.2 ? 330 + 300 * t : 420 - 130 * (t - 0.2))) * (0.62 + 0.38 * sin(t * 165)), 900) * (t < 0.2 ? huell(t, 0.7, 0.19) : huell(t - 0.22, 0.6, 0.6)) * 0.95],
  kraeh: [0.7, 1, (t, s) => { const u = t % 0.35; return lp(s, 'l', ((ph(s, 'p', 560 - u * 500) % 1) - 0.5) * (0.55 + 0.45 * tri(t * 92)) + nz() * 0.42, 2500) * huell(u, 0.6, 0.27) * 0.95; }],
  kikeriki: [1.35, 1, (t, s) => { const N = [[0, 0.14, 620], [0.17, 0.14, 700], [0.34, 0.2, 860], [0.56, 0.72, 980]]; let a = 0; N.forEach(([d, l, f], i) => { const u = t - d; if (u > 0 && u < l) a += lp(s, 'l', ((ph(s, 'p' + i, f * (1 - (i > 2 ? u * 0.34 : -u * 0.3)) + 14 * sin(t * 62)) % 1) - 0.5) * (0.75 + 0.25 * tri(t * 74)), 2900) * huell(u, 0.5, l); }); return a * 1.1; }],
  hupe: [0.55, 1, (t, s) => { const u = t < 0.2 ? t : t - 0.24, f = t < 0.2 ? 350 : 262; return u < 0 ? 0 : lp(s, 'l', (ph(s, 'p', f) % 1 - 0.5) + (ph(s, 'q', f * 1.5) % 1 - 0.5) * 0.5, 1500) * huell(u, 0.35, t < 0.2 ? 0.2 : 0.3) * 0.95; }],
  blubb: [0.72, 1, (t, s) => [[0, 250], [0.13, 340], [0.24, 290], [0.38, 430], [0.5, 380]].reduce((a, [d, f], i) => { const u = t - d; return a + (u > 0 ? sin(P2 * ph(s, 'p' + i, f + 1500 * u)) * exp(-u * 19) * min(1, u * 160) : 0); }, 0) * 0.42],
  hatschi: [0.95, 1, (t, s) => t < 0.42 ? lp(s, 'l', nz() * 0.7 + tri(ph(s, 'p', 300 + 420 * t)) * 0.5, 1100 + 1500 * t) * huell(t, 0.8, 0.42) * 0.55 : t < 0.5 ? 0 : (nz() - lp(s, 'n', nz(), 1500)) * exp(-(t - 0.5) * 11) * 0.75 + tri(ph(s, 'q', 420 - (t - 0.5) * 700)) * exp(-(t - 0.5) * 13) * 0.45],
  pieps: [0.75, 1, t => [0, 0.16, 0.32, 0.52].reduce((a, d, i) => a + (t > d && t < d + (i > 2 ? 0.2 : 0.09) ? tone(i > 2 ? 1568 : 1175, t) * huell(t - d, 0.3, i > 2 ? 0.2 : 0.09) : 0), 0) * 0.3],
  miau: [0.8, 1, (t, s) => { const f = 480 + 380 * huell(t, 1, 0.55) - 120 * t; return lp(s, 'l', ((ph(s, 'p', f) % 1) - 0.5) * 0.7 + tri(ph(s, 'q', f)) * 0.5, 700 + 2300 * huell(t - 0.08, 1, 0.6)) * huell(t, 0.6, 0.78) * 0.85; }],
  kuckuck: [1.05, 1, t => [[0, 740], [0.42, 587]].reduce((a, [d, f]) => { const u = t - d; return a + (u > 0 ? (tone(f, u) + tone(f * 2, u) * 0.16) * min(1, u * 60) * exp(-max(0, u - 0.18) * 11) * 0.36 : 0); }, 0)],
  wuff: [0.6, 1, (t, s) => { const u = t % 0.3; return (((ph(s, 'p', 300 + 420 * huell(u, 1, 0.13)) % 1) > 0.5 ? 0.42 : -0.42) + lp(s, 'n', nz(), 1800) * 0.4) * huell(u, 0.7, 0.16); }],
  affe: [0.85, 1, (t, s) => { let a = 0; for (let i = 0; i < 5; i++) { const u = t - i * 0.15, l = 0.12; if (u > 0 && u < l) a += lp(s, 'l', tri(ph(s, 'p' + i, (i % 2 ? 900 : 480) + (i % 2 ? 500 : 260) * u / l)) + nz() * 0.18, 2400) * huell(u, 0.7, l); } return a * 0.7; }],
};
Object.assign(SFX, GEH);
// Mindestabstand in s, Lautstärke, Tonhöhenstreuung
const MIX = { plopp: [0.03, 0.42, 0.22], platsch: [0.1, 0.6, 0.1], wurf: [0.05, 0.34, 0.15], feder: [0.05, 0.4, 0.08], tacker: [0.06, 0.32, 0.1], honig: [0.07, 0.42, 0.15], schnee: [0.08, 0.5, 0.08], dunst: [0.12, 0.3, 0.12], bumm: [0.07, 0.5, 0.16], blitz: [0.07, 0.4, 0.12], magie: [0.06, 0.42, 0.06], feuer: [0.09, 0.42, 0.1], maeh: [0.3, 0.55, 0.12], summ: [0.1, 0.35, 0.15], schluck: [0.12, 0.6, 0.1], stamm: [0.15, 0.6, 0.08], graben: [0.15, 0.5, 0.1], trommel: [0.12, 0.6, 0.06], hypno: [0.2, 0.5, 0.05], pling: [0.09, 0.3, 0.1], bumerang: [0.12, 0.42, 0.1], masche: [0.12, 0.42, 0.1], sprungfeder: [0.12, 0.5, 0.1], prall: [0.06, 0.34, 0.1], quak: [0.3, 0.5, 0.12], brutzel: [0.34, 0.26, 0.12], donner: [0.14, 0.6, 0.12], faust: [0.07, 0.5, 0.1], klecks: [0.07, 0.34, 0.14], schack: [0.35, 0.34, 0.12], spritz: [0.4, 0.2, 0.1], gaehn: [1.1, 0.42, 0.08], schnarch: [0.9, 0.3, 0.1], knister: [0.12, 0.3, 0.12], quiek: [0.16, 0.34, 0.16], mampf: [0.12, 0.8, 0.08], spuck: [0.09, 0.42, 0.12], ofen: [0.14, 0.4, 0.08], galopp: [0.35, 0.6, 0.08], herde: [1, 0.9, 0.04], ticken: [0.3, 0.42, 0.06], zurueck: [0.8, 0.6, 0.02], schnapp: [0.11, 0.5, 0.12], kratz: [0.08, 0.36, 0.14], mecker: [0.26, 0.44, 0.12], jodel: [1, 0.6, 0.02], klirr: [0.08, 0.42, 0.14], miau: [0.4, 0.6, 0.1] };
function render(k) { const [len, n, f] = SFX[k], l = []; for (let v = 0; v < n; v++) { const N = floor(len * R), b = ctx.createBuffer(1, N, R), d = b.getChannelData(0), s = {}; for (let i = 0; i < N; i++) { const e = min(1, i / 24, (N - i) / 300); d[i] = Math.tanh(f(i / R, s, v) * 1.05) * e; } l.push(b); } return buf[k] = l; }

export const audio = {
  /** erst nach einer Berührung erlaubt der Browser Ton */
  unlock() {
    if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ctx = new A({ latencyHint: 'balanced' }); } catch (e) { return; } out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(ctx.destination); bus = ctx.createGain(); bus.connect(out); mus = ctx.createGain(); mus.connect(out); this.vol(vs, vm); const ks = Object.keys(SFX).filter(k => !GEH[k]); const go = () => { if (ks.length && ctx) { render(ks.shift()); setTimeout(go, 12); } }; setTimeout(go, 60); }
    this.rege(); if (want) this.music(want);
  },
  vol(s, m) { vs = s; vm = m; if (!ctx) return; bus.gain.setTargetAtTime(s * s * 1.1, ctx.currentTime, 0.03); mus.gain.setTargetAtTime(m * m * 0.62, ctx.currentTime, 0.1); if (m > 0 && want) this.music(want); if (m <= 0) this.halt(); this.rege(); },
  /** Es gibt gleich etwas zu hören. Ohne Musik schläft der Tonteil nach ein paar stillen Sekunden, jede Berührung weckt ihn, bevor der Klang kommt */
  rege() { reg = performance.now(); if (!wach) { wach = 1; auf = reg; } this.stand(); if (!ruhT && ctx && vm <= 0) ruhT = setTimeout(() => this.lausche(), STILLE); },
  lausche() { ruhT = 0; if (vm > 0 || off || !ctx) return; const r = STILLE - (performance.now() - reg); if (r > 0 || live) ruhT = setTimeout(() => this.lausche(), max(r, 500)); else { wach = 0; this.stand(); } },
  /** Der Tonteil des Geräts läuft nur, wenn es etwas zu hören gibt */
  stand() { if (!ctx) return; if (off || (vs <= 0 && vm <= 0) || (vm <= 0 && !wach)) ctx.suspend().catch(() => {}); else if (ctx.state !== 'running') ctx.resume().catch(() => {}); },
  play(k, v = 1, pan = 0) {
    if (!ctx || vs <= 0 || off || live > 26) return; if (vm <= 0) this.rege(); if (ctx.state !== 'running' && performance.now() - auf > 400) return; const t = ctx.currentTime, M = MIX[k] || [0.02, 0.7, 0]; if (t - (last[k] || -9) < M[0]) return; last[k] = t;
    const l = buf[k] || render(k), s = ctx.createBufferSource(); s.buffer = l[floor(rnd() * l.length)]; s.playbackRate.value = 1 + (rnd() - 0.5) * 2 * M[2]; const g = ctx.createGain(); g.gain.value = M[1] * v; s.connect(g); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan * 0.6; g.connect(p); p.connect(bus); } else g.connect(bus);
    live++; s.onended = () => { live--; s.disconnect(); g.disconnect(); }; s.start();
  },
  sleep(o) { off = o; this.stand(); },
  halt() { if (!cur) return; const c = cur; cur = null; c.g.gain.setTargetAtTime(0, ctx.currentTime, 0.35); setTimeout(() => { try { c.s.stop(); c.s.disconnect(); c.g.disconnect(); } catch (e) { /* schon weg */ } }, 1800); },
  music(k) {
    want = k; if (!ctx || vm <= 0 || (cur && cur.k === k)) return; const b = tunes[k];
    if (!b) { if (b === undefined) { tunes[k] = 0; compose(k).then(x => { tunes[k] = x; if (want === k) this.music(k); }).catch(() => {}); } return; }
    this.halt(); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, 0.5); s.connect(g); g.connect(mus); s.start(); cur = { k, s, g };
  },
};

// ---------- Musik: kleine Waldkapelle (Tuba, Zupfer, Klarinette, Holzstäbe, Besen) ----------
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, hz = n => 440 * pow(2, (n - 69) / 12), num = s => { const m = /^([a-g])(#?)(\d)$/.exec(s); return NOTE[m[1]] + (m[2] ? 1 : 0) + (+m[3] + 1) * 12; };
const CH = { C: [36, 60, 64, 67], Am: [33, 60, 64, 69], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Dm: [38, 62, 65, 69], D7: [38, 60, 62, 66], E7: [40, 59, 62, 68], Em: [40, 59, 64, 67], A7: [33, 61, 64, 67], D: [38, 62, 66, 69], Cm: [36, 60, 63, 67], B7: [35, 59, 63, 69], Fm: [41, 60, 65, 68] };
const TUNE = {
  menue: { bpm: 104, swing: 0.33, ch: 'C|Am|F|G|C|Am|Dm G|C|F|C|D7|G|C|E7 Am|F G|C', m: 'g4 1 c5 1 e5 2 d5 1 c5 1 e5 2|a4 1 c5 1 e5 2 d5 1 c5 1 a4 2|f4 1 a4 1 c5 2 d5 1 c5 1 a4 2|g4 1 b4 1 d5 2 f5 1 e5 1 d5 2|e5 1 d5 1 c5 1 d5 1 e5 2 g5 2|e5 1 c5 1 a4 1 c5 1 e5 3 - 1|f5 1 e5 1 d5 2 b4 1 a4 1 g4 2|c5 3 - 1 g4 1 a4 1 b4 2|a4 1 c5 1 f5 2 e5 1 d5 1 c5 2|g4 1 c5 1 e5 2 d5 1 c5 1 g4 2|f#4 1 a4 1 d5 2 e5 1 f#5 1 e5 1 d5 1|g5 2 d5 1 b4 1 g4 2 - 2|g4 1 c5 1 e5 2 d5 1 c5 1 e5 2|g#4 1 b4 1 e5 2 c5 1 b4 1 a4 2|a4 1 c5 1 f5 1 e5 1 d5 1 b4 1 a4 1 b4 1|c5 2 e5 1 g5 1 c6 2 - 2' },
  spiel: { bpm: 118, swing: 0.12, ch: 'G|G|C|G|Em|A7|D|D|G|G|C|Cm|G|D|G|G', m: 'd5 1 b4 1 g4 1 b4 1 d5 1 e5 1 d5 2|d5 1 b4 1 g4 1 b4 1 d5 2 g5 2|e5 1 c5 1 g4 1 c5 1 e5 1 f#5 1 g5 2|f#5 1 e5 1 d5 1 c5 1 b4 3 - 1|g5 1 f#5 1 e5 1 b4 1 e5 1 f#5 1 g5 2|a5 1 g5 1 e5 1 c#5 1 a4 2 c#5 2|d5 1 f#5 1 a5 2 g5 1 f#5 1 e5 2|d5 3 - 1 d5 1 c5 1 b4 1 a4 1|d5 1 b4 1 g4 1 b4 1 d5 1 e5 1 d5 2|d5 1 b4 1 g4 1 b4 1 d5 2 g5 2|e5 1 c5 1 g4 1 c5 1 e5 1 f#5 1 g5 2|d#5 1 c5 1 g4 1 c5 1 d#5 1 f5 1 g5 2|d5 1 g5 1 b5 2 a5 1 g5 1 d5 2|c5 1 b4 1 a4 1 c5 1 f#5 2 e5 1 f#5 1|g5 2 d5 1 b4 1 g4 2 b4 1 d5 1|g5 2 - 2 g5 2 - 2' },
  boss: { bpm: 138, swing: 0, ch: 'Em|Em|C|B7|Em|G|Am|B7|Am|Em|F|B7|Em|C|Am B7|Em', m: 'e5 1 - 1 b4 1 e5 1 g5 1 f#5 1 e5 2|e5 1 - 1 b4 1 e5 1 b5 2 a5 1 g5 1|e5 1 - 1 c5 1 e5 1 g5 1 f#5 1 e5 2|d#5 1 e5 1 f#5 1 a5 1 b5 2 - 2|e5 1 - 1 b4 1 e5 1 g5 1 f#5 1 e5 2|d5 1 g5 1 b5 2 a5 1 g5 1 d5 2|c5 1 e5 1 a5 2 g5 1 e5 1 c5 2|b4 1 d#5 1 f#5 1 a5 1 b5 2 - 2|a5 1 a5 1 e5 2 c5 1 e5 1 a5 2|g5 1 g5 1 e5 2 b4 1 e5 1 g5 2|f5 1 f5 1 c5 2 a4 1 c5 1 f5 2|f#5 1 d#5 1 b4 2 d#5 1 f#5 1 b5 2|e5 1 - 1 b4 1 e5 1 g5 1 f#5 1 e5 2|g5 1 e5 1 c5 1 e5 1 g5 1 a5 1 b5 2|c6 1 b5 1 a5 1 g5 1 f#5 1 d#5 1 b4 1 d#5 1|e5 2 b4 1 g4 1 e4 2 - 2' },
};
export async function compose(k, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext) {
  const T = TUNE[k], e = 30 / T.bpm, bars = T.m.split('|'), chs = T.ch.split('|'), N = bars.length, tot = N * 2 * 8 * e, sr = 24000, tail = 1.6, L = floor(tot * sr), PB = 2;
  const o = ctx ? ctx.createBuffer(1, L, sr) : { d: new Float32Array(L), getChannelData() { return this.d; } }, X = o.getChannelData(0);
  // in kleinen Abschnitten berechnen: geht viel schneller und lässt dem Spiel Luft
  for (let part = 0; part < N * 2; part += PB) {
  const c = new OC(1, floor((PB * 8 * e + tail) * sr), sr), t0 = part * 8;
  const mast = c.createGain(); mast.gain.value = 0.8; mast.connect(c.destination); const at = j => { const i = j - t0; return (floor(i / 2) * 2 + (i % 2 ? 1 + T.swing : 0)) * e + 0.02; };
  const wet = c.createGain(); wet.gain.value = 0.2; const dl = c.createDelay(1), fb = c.createGain(), fl = c.createBiquadFilter(); dl.delayTime.value = e * 1.5; fb.gain.value = 0.3; fl.frequency.value = 1700; wet.connect(dl); dl.connect(fl); fl.connect(fb); fb.connect(dl); fl.connect(mast);
  const nb = c.createBuffer(1, sr, sr), nd = nb.getChannelData(0); for (let i = 0; i < sr; i++) nd[i] = rnd() * 2 - 1;
  const osc = (type, f, t, len, v, a, d, dst, cut) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + max(a, len), d); let x = o; if (cut) { const q = c.createBiquadFilter(); q.frequency.value = cut; q.Q.value = 0.6; o.connect(q); x = q; } x.connect(g); g.connect(dst || mast); o.start(t); o.stop(t + len + d * 6); return o; };
  const noise = (t, v, d, f, ty) => { const s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); s.buffer = nb; q.type = ty || 'highpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + 0.004, d); s.connect(q); q.connect(g); g.connect(mast); s.start(t, rnd() * 0.5); s.stop(t + d * 7); };
  const holz = (f, t, v) => { osc('sine', f, t, 0.004, v, 0.003, 0.13, mast); osc('sine', f, t, 0.004, v * 0.5, 0.003, 0.13, wet); osc('sine', f * 3.93, t, 0.002, v * 0.32, 0.002, 0.035, mast); };
  const flute = (f, t, len, v) => { const o = osc('triangle', f, t, len * 0.82, v, 0.022, 0.045, mast, 2600); osc('triangle', f, t, len * 0.82, v * 0.55, 0.022, 0.06, wet, 2000); osc('square', f, t, len * 0.8, v * 0.13, 0.03, 0.04, mast, 1800); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.007, t + 0.25); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + len + 0.2); };
  for (let q = part; q < part + PB; q++) {
    const pass = floor(q / N), b = q % N, B = (pass * N + b) * 8, cs = chs[b].split(' '), ch = i => CH[cs[cs.length > 1 && i >= 4 ? 1 : 0]], h = () => 0.9 + rnd() * 0.2;
    for (let i = 0; i < 8; i += 4) { const q = ch(i); osc('triangle', hz(q[0] + 12), at(B + i), 0.16, 0.34 * h(), 0.012, 0.07, mast, 620); osc('sine', hz(q[0]), at(B + i), 0.16, 0.3, 0.012, 0.08); if (k === 'boss' || (pass && b % 4 === 3)) osc('triangle', hz(q[0] + (i ? 19 : 24)), at(B + i + 3), 0.07, 0.2, 0.01, 0.05, mast, 620); for (const j of [2]) for (const n of q.slice(1)) osc('sawtooth', hz(n), at(B + i + j), 0.05, 0.05 * h(), 0.005, 0.05, mast, 1500); if (k === 'boss') for (const n of q.slice(1)) osc('sawtooth', hz(n), at(B + i + 3), 0.03, 0.03, 0.004, 0.03, mast, 1300); }
    for (let i = 0; i < 8; i++) { if (i % 4 === 0) { const t = at(B + i), o = osc('sine', 120, t, 0.02, 0.42, 0.003, 0.06); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.09); } if (i % 4 === 2) noise(at(B + i), 0.13 * h(), 0.045, 1700, 'bandpass'); noise(at(B + i), (i % 2 ? 0.026 : 0.042) * h(), 0.017, 6500); if (pass && i % 8 === 7 && b % 2) holz(1244, at(B + i), 0.05); }
    let i = 0; const m = bars[b].split(' '); for (let j = 0; j < m.length; j += 2) { const l = +m[j + 1]; if (m[j] !== '-') { const n = num(m[j]), t = at(B + i), v = 0.2 * h(); if (pass ^ (k === 'boss' ? 1 : 0)) { holz(hz(n + 12), t, v * 0.72); flute(hz(n), t, l * e, v * 0.62); } else if (b < 8) { holz(hz(n), t, v * 1.25); holz(hz(n + 12), t, v * 0.35); } else flute(hz(n), t, l * e, v * 0.95); } i += l; }
    if (pass) { const q = ch(0), q2 = ch(4); for (let j = 0; j < 8; j++) { const c1 = j < 4 ? q : q2; holz(hz(c1[1 + [0, 1, 2, 1][j % 4]] + 12), at(B + j), 0.045); } }
  }
  const d = (await c.startRendering()).getChannelData(0), s0 = floor(part * 8 * e * sr); for (let i = 0; i < d.length; i++) X[(s0 + i) % L] += d[i]; // Ausklang läuft in den nächsten Abschnitt, am Ende in den Anfang: nahtlose Schleife
  await new Promise(f => setTimeout(f, 20));
  }
  return o;
}
export const SFX_KEYS = Object.keys(SFX);
