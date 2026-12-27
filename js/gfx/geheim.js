// Die versteckten Dinge auf der Karte: wo sie sitzen, wie sie sich beim Antippen bewegen und wie sie gezeichnet werden.
// Drei Aufsteller je Karte, alles rein aus der Uhrzeit berechnet: Die gemerkte Landschaft bleibt, wie sie ist, und nichts davon hält das Gerät wach.
import { GEHEIM } from '../art/geheim.js';
import { GEHEIMES } from '../data/geheim.js';
import { piece } from './atlas.js';
import { TIME } from './props.js';
import { CX, CY, blocks, toField } from './blick.js';

const { sin, cos, abs, max, min, PI, hypot, floor } = Math, P2 = PI * 2, BOX = [84, 78, 42, 68], HOCH = 26; // HOCH = Mitte des Bildes über dem Fuß
export const GEHEIM_DAUER = 1.5;
/** Plätze in Bildkoordinaten: am Hindernis verankert, damit sie quer wie hoch am selben Ding sitzen */
export function orte(key) {
  const B = blocks(key); return (GEHEIMES[key] || []).map((o, i) => { const b = B[o.b], flach = b[0] === 'water' || b[0] === 'lava'; return { k: key + '.' + i, o, x: b[1] + (flach ? b[3] * o.x : o.x), y: b[2] + (flach ? b[4] * o.y : o.y), t: -99, sf: 1 }; });
}
/** Bewegung nach dem Antippen, u = 0..1. Ergebnis in r: dx, dh, Drehung, Breite, Höhe, gewendet, zweites Bild */
const r = { x: 0, h: 0, w: 0, sx: 1, sy: 1, d: 1, a: 1 }, stoss = (u, n) => abs(sin(u * PI * n)) * (1 - u), auf = u => u < 0.18 ? sin(u / 0.18 * PI / 2) : u > 0.8 ? cos((u - 0.8) / 0.2 * PI / 2) : 1;
const BEWEG = {
  huepf: u => { const q = stoss(u, 3); r.h = q * 30; r.sy = 1 + (q > 0.12 ? 0.06 : -0.14 * (1 - u)); r.sx = 2 - r.sy; r.w = sin(u * P2 * 1.5) * 0.12 * (1 - u); },
  sprung: u => { const v = min(1, u * 1.25); r.h = 4 * v * (1 - v) * 58; r.x = sin(v * P2) * 9; r.w = v < 1 ? (0.5 - v) * 1.5 : 0; },
  wackel: u => { r.w = sin(u * P2 * 3) * 0.24 * (1 - u); r.sy = 1 + 0.06 * sin(u * P2 * 3); },
  auf: u => { const q = auf(u); r.h = q * 9; r.sy = 1 + 0.08 * sin(min(1, u / 0.35) * PI) * (1 - u); r.w = sin(u * P2 * 2) * 0.09 * q; },
  flug: u => { const q = sin(u * PI); r.h = q * 62 + abs(sin(u * PI * 9)) * 7 * q; r.x = sin(u * P2) * 46; r.d = cos(u * P2) < 0 ? -1 : 1; r.w = -0.16 * sin(u * P2); },
  picken: u => { const n = floor(u * 9), f = u * 9 - n; r.w = u < 0.8 && f < 0.5 ? 0.24 : 0; r.a = r.w ? 1 : 0; },
  kippen: u => { r.w = sin(min(1, u / 0.3) * PI / 2) * (u > 0.7 ? cos((u - 0.7) / 0.3 * PI / 2) : 1) * -0.42 + sin(u * P2 * 3) * 0.05 * (1 - u); r.h = 5 * sin(u * PI); },
  roll: u => { const q = sin(u * P2); r.x = q * 26; r.w = -q * 26 / 18; r.h = 1; },
  gross: u => { const q = u < 0.35 ? sin(u / 0.35 * PI / 2) : max(0, 1 - (u - 0.35) / 0.5); r.sx = r.sy = 1 + 0.42 * q; r.w = sin(u * P2 * 4) * 0.06 * q; if (u > 0.85) r.a = 0; },
  zitter: u => { r.x = sin(u * 96) * 2.6 * (1 - u); r.w = sin(u * 71) * 0.1 * (1 - u); r.h = stoss(u, 5) * 7; },
  lauf: u => { r.x = sin(u * P2) * 34; r.d = cos(u * P2) < 0 ? -1 : 1; r.h = abs(sin(u * PI * 10)) * 5; r.w = sin(u * PI * 10) * 0.07; },
  rutschen: u => { r.x = sin(u * P2) * 40; r.d = cos(u * P2) < 0 ? -1 : 1; r.w = -0.35 * sin(u * PI) * r.d; r.h = 2; },
  winken: u => { r.a = floor(u * 8) & 1 ? 0 : 1; r.w = sin(u * P2 * 4) * 0.05 * (1 - u); },
  druck: u => { const q = u < 0.5 ? sin(u / 0.5 * PI) : sin((u - 0.5) / 0.5 * PI) * 0.45; r.sy = 1 - 0.24 * q; r.sx = 1 + 0.12 * q; },
  pendel: u => { r.w = sin(u * P2 * 2.5) * 0.34 * (1 - u); r.x = sin(r.w) * 50; r.h = 50 * (1 - cos(r.w)); },
  dreh: u => { r.d = cos(u * P2 * 3 * (1 - u * 0.33)); if (abs(r.d) < 0.08) r.d = 0.08; if (u > 0.96) r.d = 1; },
};
export const BEWEGUNGEN = Object.keys(BEWEG);

/** F = Ansicht (view.js). F.geh = Plätze, F.gehNeu = noch nicht gefunden (je Platz 1 oder 0) */
export function geheimImg(F, k, a) { const f = GEHEIM[k]; if (a && f.length < 2) a = 0; return F.paint(F.fxa, 'G' + k + a, () => piece(g => f(g, a), BOX, 1.85, 160, 160, 3, 0, { saum: 0.9 }), a); }
export function geheimDraw(F) {
  const T = TIME.value; for (let i = 0; i < F.geh.length; i++) {
    const g = F.geh[i], o = g.o, u = (T - g.t) / GEHEIM_DAUER, tief = o.m === 'auf' ? -6 : 0; r.x = r.h = r.w = r.a = 0; r.sx = r.sy = r.d = 1; let h = g.hg === undefined ? g.hg = F.hgt(g.x, g.y) + o.h : g.hg;
    if (u >= 0 && u < 1) { r.a = 1; BEWEG[o.m](u); }
    else { const p = (T + i * 3.7) % 11; if (p < 0.9 && F.q.sway) { const q = p / 0.9; r.w = sin(q * P2 * 2) * 0.09 * (1 - q); r.h = sin(q * PI) * 2.5; } } // rührt sich ab und zu ein wenig, das ist der Hinweis für aufmerksame Augen
    const e = geheimImg(F, g.k, r.a) || (r.a ? geheimImg(F, g.k, 0) : null); if (!e) continue;
    F.shots.put(e, g.x + r.x * o.s - CX, h + tief * o.s + r.h * o.s, g.y - CY, o.s * r.sx, o.s * r.sy, r.d * o.v, r.w * o.v, 1, max(0, r.h * o.s));
    if (F.gehNeu[i]) { const p = (T + i * 5.3) % 16; if (p < 0.8) { const b = F.bitImg('glanz'), q = sin(p / 0.8 * PI); if (b) F.over.put(b, g.x + 13 * o.s - CX, h + 44 * o.s, g.y + 3 - CY, 0.5 * q, 0.5 * q, 1, p * 1.6, 1, 0); } }
  }
}
/** Welches Geheimnis liegt unter dem Finger? Gerechnet wird auf dem Bildschirm, damit die Fläche auf jedem Gerät groß genug ist. -1 = keins */
export function geheimAt(F, px, py, touch) {
  let b = -1, q = 1; const st = F.stage; for (let i = 0; i < F.geh.length; i++) { const g = F.geh[i], [x, y] = toField(g.x, g.y), s = st.scaleAt(x, y) * g.o.s, [X, Y] = st.project(x, y, F.hgt(g.x, g.y) + g.o.h + HOCH * g.o.s * 0.8), R = max(touch ? 23 : 13, s * 30); const d = hypot(px - X, py - Y) / R; if (d < q) { q = d; b = i; } } return b;
}
/** Antwort aufs Antippen: Bewegung und Teilchen. Der Klang kommt aus der Partie */
export function geheimTipp(F, i, neu) {
  const g = F.geh[i], o = g.o, h = F.hgt(g.x, g.y) + o.h + 24 * o.s; g.t = TIME.value; F.gehNeu[i] = 0; geheimImg(F, g.k, 1);
  F.spray(o.t, g.x, g.y, h, neu ? 9 : 5, 75, 150, { s: 0.55, l: 0.8 }); if (neu) { F.anim('funkel', g.x, g.y, h, 0.9, { fps: 15 }); F.spray(['sterne', 'glanz', 'konf0', 'konf2', 'konf3'], g.x, g.y, h, 16, 120, 230, { s: 0.6, l: 1.1 }); F.decal('ring', g.x, g.y, 0.14, 0.5, { gr: 4, u: 1, r: 0 }); }
}
