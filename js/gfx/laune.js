// Launen der Türme: Jubel nach der Runde, Schreck beim verlorenen Kuchen, Gähnen in langen Pausen, Nicken beim Reden.
// Es bleibt bei den vorhandenen Figurenbildern: Hüpfen, Neigen, Stauchen, geschlossene Lider und ein paar kleine Zeichen machen die Stimmung.
// Alles läuft nach der Uhrzeit der Ansicht (TIME) und nur in Bildern, die ohnehin gezeichnet werden. Die Simulation weiß nichts davon.
import { TIME } from './props.js';
const { sin, cos, abs, min, max, PI, floor, hypot, random } = Math, P2 = PI * 2;
/** Wer im System weniger Bewegung eingestellt hat, sieht keine Hüpfer und kein Zittern, nur Lider und Zeichen */
const still = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
export const DAUER = { jubel: 0.44, schreck: 0.7, gaehn: 2.7, nick: 0.8 };
/** Abweichung von der Ruhelage: Höhe, Stauchung, Neigung, Augen zu */
const R = { h: 0, q: 0, w: 0, b: 0 };
const glocke = (u, a, b) => (u <= 0 || u >= 1 ? 0 : u < a ? sin(u / a * PI / 2) : u > b ? cos((u - b) / (1 - b) * PI / 2) : 1);
const ART = {
  // kreis: Wer gerade fliegt, dreht nach einem Boss einen Überschlag. Sonst n Hüpfer, jeder etwas niedriger, in der Luft gestreckt, bei der Landung gestaucht; oben lachen die Augen
  jubel(m, u) { if (m.kreis) { const k = u * u * (3 - 2 * u); R.w = P2 * k * m.kreis; R.h = sin(u * PI) * 34; return; } const p = u * m.n, i = floor(p), f = p - i, k = 1 - 0.55 * i / m.n; R.h = 4 * f * (1 - f) * m.s * k; const boden = max(0, 1 - min(f, 1 - f) * 7); R.q = (boden * 0.17 - (1 - boden) * 0.06) * k; R.w = sin(f * PI) * 0.15 * (i & 1 ? -1 : 1) * m.d * k; R.b = (i & 1) === 0 && f > 0.2 && f < 0.86 ? 1 : 0; },
  // hoch, starr, zittern, dann zusammensinken
  schreck(m, u) { const v = min(1, u / 0.45); R.h = 4 * v * (1 - v) * 13; R.q = u < 0.45 ? -0.17 * sin(v * PI) : 0.13 * sin((u - 0.45) / 0.55 * PI); R.w = u > 0.3 ? sin(u * 58) * 0.055 * (1 - u) : 0; R.b = u > 0.5 && u < 0.64 ? 1 : 0; },
  // strecken, Augen zu, nach hinten lehnen, ausatmen
  gaehn(m, u) { const g = glocke(u, 0.3, 0.62); R.q = -0.12 * g + (u > 0.8 ? 0.06 * sin((u - 0.8) / 0.2 * PI) : 0); R.w = -0.13 * m.d * g; R.b = u > 0.14 && u < 0.84 ? 1 : 0; },
  // beim Reden im Takt der Silben wippen
  rede(m, u) { const t = u * m.l, k = min(1, (1 - u) * m.l * 5, t * 6); R.q = sin(t * 13) * 0.028 * k; R.w = sin(t * 5.4) * 0.045 * k; R.h = abs(sin(t * 6.5)) * 2.4 * k; },
  nick(m, u) { R.q = max(0, sin(u * P2 * 1.5)) * 0.09; R.b = u > 0.1 && u < 0.4 ? 1 : 0; },
};
/** Versatz für diesen Turm oder null. Wird je Bild und Turm gerufen, darum kostet er ohne Laune nur einen Vergleich */
export function laune(F, v) {
  const m = v.mo; if (!m) return null; const u = (TIME.value - m.t) / m.l; if (u < 0) return null; if (u >= 1) { v.mo = null; return null; }
  R.h = R.q = R.w = R.b = 0; ART[m.k](m, u); if (still.matches) { R.h = R.w = 0; R.q *= m.k === 'schreck' ? 0 : 0.35; }
  if (!m.z) { m.z = 1; if (m.zz) m.zz(); } return R;
}
const echt = t => t.t !== 'mini' && t.t !== 'phoenix';
const kopf = v => v.h + 136, setze = (v, k, wann, l, o = {}) => { v.mo = { k, t: TIME.value + wann, l, d: random() < 0.5 ? -1 : 1, z: 0, ...o }; };
const FREUDE = [['herz', 'herz'], ['sterne', 'glanz'], ['note1', 'note2'], ['konf0', 'konf2', 'konf3'], ['sterne', 'konf1']];
/** Runde geschafft. gross = es war ein Boss dabei oder das Spiel ist gewonnen. Jeder fängt ein wenig später an als sein Nachbar */
export function jubel(F, S, gross) {
  const l = S.tw.filter(echt), viele = l.length > 26; for (const t of l) {
    const v = F.tv.get(t.id); if (!v || v.sp) continue; const n = gross ? 3 + floor(random() * 2) : 2, zeichen = !viele || random() < 26 / l.length, w = FREUDE[floor(random() * FREUDE.length)];
    setze(v, 'jubel', 0.12 + random() * (gross ? 1.1 : 0.75), n * DAUER.jubel, { n, kreis: v.air && gross ? v.dir || 1 : 0, s: (gross ? 27 : 17) * (0.8 + random() * 0.4), zz: zeichen ? () => F.spray(w, v.x, v.y + 2, kopf(v) - 12, gross ? 6 : 3, gross ? 90 : 60, gross ? 190 : 130, { s: gross ? 0.75 : 0.64, g: gross ? 260 : 190, l: gross ? 1.1 : 0.85, vr: 2, r: 0 }) : null });
  }
}
/** Kuchen verloren: Der Schreck läuft vom Kuchen aus durch die Reihen, höchstens alle paar Sekunden. Nur die Nächsten bekommen ein Zeichen */
export function schreck(F, S, x, y) {
  const T = TIME.value; if (T < F.schreckT) return; F.schreckT = T + 3.2; const l = S.tw.filter(echt).map(t => [hypot(t.x - x, t.y - y), t]).sort((a, b) => a[0] - b[0]);
  l.forEach(([d, t], i) => { const v = F.tv.get(t.id); if (!v || v.sp || (i > 9 && d > 420)) return; setze(v, 'schreck', d / 1100 + random() * 0.09, DAUER.schreck, { zz: i < 7 ? () => { F.bit('schreck', v.x + 9 * (v.dir || 1), v.y + 3, kopf(v) + 20, { vh: 44, g: 70, vr: 0, r: 0.12 * (v.dir || 1), s: 0.95, l: 0.85 }); F.bit('wasser', v.x - 24 * (v.dir || 1), v.y + 3, kopf(v) - 26, { vx: -34 * (v.dir || 1), vh: 70, vr: 0, r: 0, s: 0.6, l: 0.6 }); } : null }); });
}
/** Einer gähnt. Liefert false, wenn gerade niemand kann */
export function gaehne(F, S) {
  const l = S.tw.filter(t => echt(t) && F.tv.get(t.id) && !F.tv.get(t.id).mo && !F.tv.get(t.id).air); if (!l.length) return false; const v = F.tv.get(l[floor(random() * l.length)].id);
  setze(v, 'gaehn', 0, DAUER.gaehn, { zz: () => { for (let i = 0; i < 3; i++) F.later(0.75 + i * 0.42, () => F.bit('zz', v.x + 15 * (v.dir || 1), v.y + 3, kopf(v) - 10 + i * 3, { vh: 28, vx: 12 * (v.dir || 1), g: 0, vr: 0, r: 0.15, s: 0.42 + i * 0.1, l: 1.15, sway: 1 })); } }); return true;
}
/** Turm redet l Sekunden lang */
export const rede = (F, id, l) => { const v = F.tv.get(id); if (v) setze(v, 'rede', 0, l); };
export const nicke = (F, id) => { const v = F.tv.get(id); if (v) setze(v, 'nick', 0, DAUER.nick); };
/** Zwei drehen sich einander zu */
export const schauAn = (F, a, b) => { const v = F.tv.get(a), w = F.tv.get(b); if (!v || !w || abs(v.x - w.x) < 12) return; if (!v.air) v.dir = w.x > v.x ? 1 : -1; if (!w.air) w.dir = v.x > w.x ? 1 : -1; };
