// Kuchen der Vitrine: Jeder muss in acht Stücken verschwinden, sauber gebaut sein und auf die Decke passen. Dazu passt das Bilderblatt zur Liste.
import { readFileSync } from 'node:fs';
import { Build } from '../js/gfx/props.js';
import { backe, GEBACKEN } from '../js/gfx/kuchen.js';
import { KUCHEN, KUCHENL } from '../js/data/vitrine.js';
let n = 0, fehler = 0; const ok = (b, ...t) => { n++; if (!b) { fehler++; if (fehler < 30) console.log('FEHLER', ...t); } };
const maß = (k, s) => {
  const b = new Build(2); backe(b, k, 0, 0, 0, s); const g = b.geometry(), a = g.attributes, m = a.position.count, p = a.position.array; let r = 0, h = 0, heil = 1;
  for (const q of ['position', 'normal', 'hn', 'color', 'sw']) { ok(a[q].count === m, k, s, q, 'Anzahl'); for (const v of a[q].array) if (!Number.isFinite(v)) heil = 0; } ok(heil, k, s, 'kaputte Zahl');
  for (const i of g.index.array) if (i >= m) heil = 0; ok(heil, k, s, 'Index'); ok(g.index.count % 3 === 0, k, s, 'Dreiecke'); let nl = 1; for (let i = 0; i < m; i++) { const l = Math.hypot(a.normal.array[i * 3], a.normal.array[i * 3 + 1], a.normal.array[i * 3 + 2]); if (Math.abs(l - 1) > 0.02) nl = 0; } ok(nl, k, s, 'Normalen');
  for (let i = 0; i < p.length; i += 3) { r = Math.max(r, Math.hypot(p[i], p[i + 2])); h = Math.max(h, p[i + 1]); } ok(b.outline(g).index.count > 0, k, s, 'Kontur'); let V = 0; const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const [A, B, C] = [I[i], I[i + 1], I[i + 2]].map(j => [p[j * 3], p[j * 3 + 1] - 3, p[j * 3 + 2]]); if (Math.min(A[1], B[1], C[1]) < 0.2) continue; V += Math.hypot((B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) / 2; }
  return { r, h, V, t: g.index.count / 3 };
};
ok(GEBACKEN.length === KUCHENL.length - 1 && GEBACKEN.every(k => KUCHEN[k]), 'Modelle und Liste passen nicht zusammen'); ok(KUCHENL.length === 24, 'es sind 24');
for (const k of KUCHENL) {
  const l = Array.from({ length: 9 }, (_, i) => maß(k, i)); ok(l[8].t < 16000, k, 'zu viele Dreiecke', l[8].t); ok(l[8].r < 47, k, 'zu breit', l[8].r); ok(l[8].h > 24 && l[8].h < 78, k, 'Höhe', l[8].h); ok(l[0].h < 9, k, 'leerer Teller', l[0].h);
  for (let i = 1; i < 8; i++) ok(l[i + 1].V > l[i].V * (i === 7 ? 0.95 : 1.005), /* ganz ohne Schnittflächen hat der volle Kuchen manchmal etwas weniger Oberfläche */ k, `Stück ${i + 1} verschwindet nicht`, l[i].V | 0, l[i + 1].V | 0); ok(l[1].V < l[8].V * 0.5, k, 'ein Stück ist zu viel', (l[1].V / l[8].V).toFixed(2));
  ok(KUCHEN[k].n && KUCHEN[k].d.length < 90, k, 'Text');
}
const w = readFileSync(new URL('../img/kuchen.webp', import.meta.url)), F = w.toString('latin1', 12, 16), [B, H] = F === 'VP8X' ? [1 + w.readUIntLE(24, 3), 1 + w.readUIntLE(27, 3)] : [0, 0]; ok(B === 6 * 224 && H === Math.ceil(KUCHENL.length / 6) * 224, 'Bilderblatt', F, B, H);
console.log(`Kuchen: ${n} Prüfungen, ${fehler} Fehler`); process.exit(fehler ? 1 : 0);
