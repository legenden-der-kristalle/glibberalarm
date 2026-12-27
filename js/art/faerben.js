// Umfärben für Skins: Aus dem gemalten Blatt werden einzelne Farbbereiche ausgesucht und auf eine neue Farbtreppe gelegt (Schatten, Farbe, Licht).
// Die Helligkeit jedes Bildpunkts bleibt der Maßstab, deshalb bleiben Fellstriche, Schatten und die dunkle Kontur stehen und nichts sieht nach Farbfilter aus.
// Gerechnet wird in OKLab: Dort liegen Farben gleichen Tons auf einer Geraden durch Schwarz, ein Fell ist also mit einer einzigen Farbe beschrieben.
//  Regel   [von, zu, {…}]   von = Farbe im Blatt oder mehrere von dunkel nach hell (die zweite ist der Maßstab, sonst m), zu = Farbe oder [Schatten, Farbe, Licht]; zu = null: bleibt, wie es ist; r = wie weit der Farbton abweichen darf, u/o = nur zwischen diesen Helligkeiten (0 bis 1), k = Härte der Schatten
//  Zone    {wo, f}          zusätzliche Regeln nur in diesen Formen; f leer = dort bleibt das Original (Augen, Zähne)
//  Malen   {auf, k, m}      Muster, das nur dort haftet, wo das Blatt eine der Farben auf[] hat (je Eintrag [von, {…}]), und die Schatten von dort übernimmt. zub = gehört zum Zubehör, nur = nur in diesen Bildern (nr, as …) oder auf diesem Weg (n, a, b)
import { rgb, canvas } from './ink.js';
const N = 33, INK = 0.155, { min, max, abs, pow, cbrt, hypot, cos, sin, atan2 } = Math, kl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), weich = (a, b, v) => { const t = kl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lin = v => (v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4)), gam = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * pow(v, 1 / 2.4) - 0.055);
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i / 255));
function lab(R, G, B) { const l = cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; }
function farbe(L, a, b) { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; }
const hex = c => { const q = rgb(c); return lab(LIN[q[0]], LIN[q[1]], LIN[q[2]]); };
const dreh = ([L, a, b], ziel, w, c) => { const r = hypot(a, b) * c, h = atan2(b, a); let d = ziel - h; while (d > Math.PI) d -= 6.28319; while (d < -Math.PI) d += 6.28319; const q = h + kl(d, -w, w); return [L, r * cos(q), r * sin(q)]; };
/** Farbtreppe zu einer Farbe: Schatten etwas kühler und satter, Licht etwas wärmer und heller */
const treppe = zu => { if (Array.isArray(zu)) return zu.map(hex); const m = hex(zu), s = dreh(m, -1.2, 0.2, 0.94), l = dreh(m, 1.5, 0.14, 0.86); s[0] = INK + (m[0] - INK) * 0.72; l[0] = m[0] + (1 - m[0]) * 0.42; return [s, m, l]; };
/** Wie gut passt ein Bildpunkt zu einer Farbe? Verglichen wird der Farbton im Verhältnis zur Helligkeit */
const passt = (R, q) => {
  const L = q[0], d = max(L, 0.2), P = R.P; let i = 0; while (i < P.length - 2 && L > P[i + 1][0]) i++; const A = P[i], B = P[i + 1] || A, t = B === A ? 0 : kl((L - A[0]) / max(0.01, B[0] - A[0])), r = R.r * (L < 0.36 ? 1 + (0.36 - L) * 3.5 : 1);
  let w = 1 - weich(r * 0.72, r * 1.28, hypot(q[1] / d - A[1] - (B[1] - A[1]) * t, q[2] / d - A[2] - (B[2] - A[2]) * t)); if (w && R.u) w *= weich(R.u - 0.035, R.u + 0.035, q[0]); if (w && R.o < 1) w *= 1 - weich(R.o - 0.035, R.o + 0.035, q[0]); return w;
};
const quelle = (von, o = {}) => { const V = (Array.isArray(von) ? von : [von]).map(hex), P = V.map(q => { const d = max(q[0], 0.2); return [q[0], q[1] / d, q[2] / d]; }), m = o.m === undefined ? min(1, P.length - 1) : o.m; return { L: P[m][0], P, r: o.r || 0.08, u: o.u || 0, o: o.o || 1, k: o.k || 1 }; };
const regel = ([von, zu, o]) => { const R = quelle(von, o), T = zu && treppe(zu); return Object.assign(R, { T, h: (1 - INK) / max(0.05, R.L - INK) }); };
function lege(R, q) { // Helligkeit im Blatt → Farbe auf der neuen Treppe
  if (!R.T) return q; const L = q[0]; let t = max(0, (L - INK) / max(0.05, R.L - INK)); t = t < 1 ? pow(t, R.k) : t; const [s, m, l] = R.T, mix = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];
  if (t < 0.7) { const q = t / 0.7; return [INK + (s[0] - INK) * q, s[1] * q, s[2] * q]; } if (t < 1) return mix(s, m, (t - 0.7) / 0.3); const lt = min(1.32, 1 + (R.h - 1) * 0.6), A = min(1, (R.h - 1) / 0.2); if (t < lt) return mix(m, l, (t - 1) / (lt - 1) * A); return mix(mix(m, l, A), [max(l[0], 0.985), 0, 0], kl((t - lt) / max(0.05, R.h - lt)) * 0.9 * A); // A: ist die Farbe im Blatt schon fast weiß, bleibt nach oben kein Platz für Licht, sonst würde aus Papierkorn ein Muster
}
/** Alle Farben des Würfels 33 × 33 × 33 in OKLab, einmal für alle Tabellen */
let GITTER = null; const gitter = () => { if (GITTER) return GITTER; const G = GITTER = new Float32Array(N * N * N * 3), V = Array.from({ length: N }, (_, i) => lin(i / 32)); let i = 0; for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { const q = lab(V[r], V[g], V[b]); G[i++] = q[0]; G[i++] = q[1]; G[i++] = q[2]; } return G; };
/** Tabelle Farbe → neue Farbe */
function tafel(f) {
  const Q = f.map(regel), T = new Uint8ClampedArray(N * N * N * 3), G = gitter(), q = [0, 0, 0]; let i = 0;
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++, i += 3) {
    let L = q[0] = G[i], x = q[1] = G[i + 1], y = q[2] = G[i + 2], neu = 0; for (const R of Q) { const w = passt(R, q); if (w > 0.004) { const z = lege(R, q); L += (z[0] - L) * w; x += (z[1] - x) * w; y += (z[2] - y) * w; neu = 1; } }
    if (!neu) { T[i] = r * 255 / 32; T[i + 1] = g * 255 / 32; T[i + 2] = b * 255 / 32; continue; } const c = farbe(L, x, y); T[i] = gam(kl(c[0])) * 255; T[i + 1] = gam(kl(c[1])) * 255; T[i + 2] = gam(kl(c[2])) * 255;
  }
  return T;
}
/** Tabelle Farbe → [wie sehr haftet Gemaltes hier, wie hell ist es] */
function haft(auf, k) {
  const Q = auf.map(q => quelle(q[0], q[1])), n = N * N * N * 3, T = new Uint8ClampedArray(n), G = gitter(), q = [0, 0, 0];
  for (let i = 0; i < n; i += 3) { q[0] = G[i]; q[1] = G[i + 1]; q[2] = G[i + 2]; let W = 0, s = 1; for (const R of Q) { const w = passt(R, q); if (w > W - 0.05 && w > 0) { const z = pow(max(0, (q[0] - INK) / max(0.05, R.L - INK)), k); if (w > W + 0.05 || abs(z - 1) < abs(s - 1)) s = z; W = max(w, W); } } T[i] = W * 255; T[i + 1] = min(1.5, s) * 170; }
  return T;
}
const D1 = 3, D2 = N * 3, D3 = N * N * 3;
/** Farbe r, g, b in der Tabelle nachschlagen, dazwischen gemittelt; Ergebnis in E */
const E = [0, 0, 0];
function hole(T, r, g, b) {
  const x = r / 8, y = g / 8, z = b / 8, X = x | 0, Y = y | 0, Z = z | 0, u = x - X, v = y - Y, w = z - Z, i = Z * D3 + Y * D2 + X * D1; // r/8 geht bis 31,9: das obere Nachbarfach gibt es immer
  const a0 = (1 - u) * (1 - v), a1 = u * (1 - v), a2 = (1 - u) * v, a3 = u * v, w0 = 1 - w;
  for (let c = 0; c < 3; c++) { const j = i + c; E[c] = (T[j] * a0 + T[j + D1] * a1 + T[j + D2] * a2 + T[j + D2 + D1] * a3) * w0 + (T[j + D3] * a0 + T[j + D3 + D1] * a1 + T[j + D3 + D2] * a2 + T[j + D3 + D2 + D1] * a3) * w; }
}
const merk = new WeakMap(), tab = (o, n, fn) => { let m = merk.get(o); if (!m) merk.set(o, m = {}); return m[n] || (m[n] = fn()); };
/** eine einzelne Farbe (Augenlid) umfärben */
export function farbeVon(S, col) { const q = rgb(col); hole(tab(S, 'f', () => tafel(S.f)), q[0], q[1], q[2]); return `rgb(${E.map(v => Math.round(v)).join()})`; }
/** alles auf einer Leinwand umfärben (Läufer, die nicht aus einem Blatt kommen) */
export function faerbeAlles(S, x, w, h) { const im = x.getImageData(0, 0, w, h), d = im.data, T = tab(S, 'f', () => tafel(S.f)); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { hole(T, d[i], d[i + 1], d[i + 2]); d[i] = E[0]; d[i + 1] = E[1]; d[i + 2] = E[2]; } x.putImageData(im, 0, 0); }
const stempel = (w, h, stell, fn) => { const c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); stell(x); fn(x); return x.getImageData(0, 0, w, h).data; };
/** Ausschnitt eines Blatts umfärben. teil = [x, y, Breite, Höhe], stell(ctx) legt das Maß der Figur an (Fußmitte = 0,0), bild = welches Bild (nr, as …), stift(ctx) = Malstift für Muster */
export function faerbe(S, im, teil, stell, bild, stift, zub) {
  const [sx, sy, w, h] = teil, c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, sx, sy, w, h, 0, 0, w, h); const I = x.getImageData(0, 0, w, h), d = I.data, T = tab(S, 'f', () => tafel(S.f)), n = d.length;
  const Z = (S.zonen || []).map(z => { const F = z.wo[bild] || z.wo[bild[1]] || z.wo.alle; return F && [z.f.length ? tab(z, 'f', () => tafel([...S.f, ...z.f])) : null, stempel(w, h, stell, q => formen(q, F))]; }).filter(Boolean);
  const M = (S.malen || []).filter(m => (!m.nur || m.nur.includes(bild) || m.nur.includes(bild[0])) && (zub || !m.zub)).map(m => [tab(m, 'h', () => haft(m.auf, m.k || 1)), stempel(w, h, stell, q => m.m(stift(q), bild))]);
  for (let i = 0; i < n; i += 4) {
    if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], b = d[i + 2]; hole(T, r, g, b); let R = E[0], G = E[1], B = E[2];
    for (const [t, m] of Z) if (m[i + 3]) { const a = m[i + 3] / 255; if (t) hole(t, r, g, b); else { E[0] = r; E[1] = g; E[2] = b; } R += (E[0] - R) * a; G += (E[1] - G) * a; B += (E[2] - B) * a; }
    for (const [t, m] of M) if (m[i + 3]) { hole(t, r, g, b); const a = m[i + 3] / 255 * E[0] / 255, s = E[1] / 170; if (a > 0.004) { const v = j => { const q = m[i + j]; return s <= 1 ? 14 + (q - 14) * s : q + (255 - q) * (s - 1) * 0.5; }; R += (v(0) - R) * a; G += (v(1) - G) * a; B += (v(2) - B) * a; } }
    d[i] = R; d[i + 1] = G; d[i + 2] = B;
  }
  x.putImageData(I, 0, 0); return c;
}
/** Formen in Figurenmaß: 4 Zahlen = Ellipse (x, y, halbe Breite, halbe Höhe), 5 = Ellipse mit weichem Rand (0 bis 1), mehr = Vieleck */
function formen(x, L) { x.fillStyle = '#fff'; for (const f of L) { x.beginPath(); if (f.length === 5) { x.save(); x.translate(f[0], f[1]); x.scale(f[2], f[3]); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#fff'); g.addColorStop(1 - f[4], '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); continue; } if (f.length < 6) x.ellipse(f[0], f[1], f[2], f[3], 0, 0, 7); else { for (let i = 0; i < f.length; i += 2) x.lineTo(f[i], f[i + 1]); x.closePath(); } x.fill(); } }
/** dieselben Formen als Pfad zum Ausschneiden */
export function flaechen(x, L) { for (const f of L) { if (f.length < 6) { x.moveTo(f[0] + f[2], f[1]); x.ellipse(f[0], f[1], f[2], f[3], 0, 0, 7); } else { x.moveTo(f[0], f[1]); for (let i = 2; i < f.length; i += 2) x.lineTo(f[i], f[i + 1]); x.closePath(); } } }
