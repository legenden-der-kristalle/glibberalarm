// Belohnungstafel am Spielende: Was hat das Spiel eingebracht? Die Zahlen zählen kurz hoch, Antippen überspringt das.
import { h, ico, hero, pic, num } from './dom.js';
import { store, rankBar, rankTitle } from '../app/store.js';
import { KLASSEN, klasse } from '../data/schule.js';
import { STUFE, STUFEN } from '../data/pass.js';
import { TOWERS } from '../data/towers.js';
import { MISSIONEN } from '../data/missionen.js';
import { MAPS } from '../data/maps.js';
import { stand, laeuft } from '../app/pass.js';
import { monat } from '../app/kalender.js';
import { missionsBild } from '../app/missionen.js';
import { audio } from '../app/audio.js';
import { fachBild, fachName } from './vitrine.js';
import { klassenName } from './schule.js';
import { reift, lohnChips } from './pass.js';

const DAUER = 1150, VERSATZ = 130, { min, max } = Math;
/** Fortschritt in der Turmschule: [Klasse, Anteil bis zur nächsten] */
const lern = u => { const k = klasse(u); if (k >= KLASSEN.length) return [k, 1]; const a = k ? KLASSEN[k - 1] : 0; return [k, (u - a) / (KLASSEN[k] - a)]; };

/** B = Beute des Spiels. Liefert { el, los(), fertig() }: los() zählt hoch, fertig() zeigt sofort das Ergebnis */
export function belohnung(B, { verloren = 0 } = {}) {
  const p = store.p, lauf = []; let raf = 0, aus = 1; // lauf = Schritte f(0 bis 1), der Reihe nach leicht versetzt
  const bal = (c = '') => { const i = h('i'); return [h('.balken' + c, i), f => { i.style.width = f * 100 + '%'; }]; }, hops = e => { e.classList.remove('hopp'); void e.offsetWidth; e.classList.add('hopp'); };
  const teile = [];
  { // Erfahrung und Rang
    const x1 = p.xp, x0 = max(0, x1 - B.xp), [b, setz] = bal(), z = h('.zahl'), n = h('b.plus'), t = h('.klein'), a = rankBar(x0).r, e = rankBar(x1).r; let r = -1;
    lauf.push(f => { const q = rankBar(x0 + (x1 - x0) * f); setz(q.f); n.textContent = `+${num(B.xp * f)}`; if (q.r !== r) { if (r >= 0 && f > 0) hops(z); r = q.r; z.textContent = r; t.textContent = `${rankTitle(r)} · noch ${num(q.need - q.have)} bis Rang\u00a0${r + 1}`; } if (f === 1) t.textContent = `${rankTitle(r)} · noch ${num(q.need - q.have)} bis Rang\u00a0${r + 1}`; });
    teile.push(h('.card.bz', z, h('.grow', h('h3', n, ' Erfahrung', e > a ? h('b.frei', e - a > 1 ? `${e - a} neue Ränge!` : 'Neuer Rang!') : null), b, t)));
  }
  if (laeuft(monat())) { // Beeren und Pass
    const s = stand(p), v = max(0, s.zaehlt - B.be), [b, setz] = bal('.beer'), n = h('b.plus'), t = h('.klein'), st = h('b.frei'), r = reift(s); let alt = -1;
    lauf.push(f => { const w = v + (s.zaehlt - v) * f, k = min(STUFEN, Math.floor(w / STUFE)), rest = w - k * STUFE; setz(k >= STUFEN ? 1 : rest / STUFE); n.textContent = '+' + num(B.be * f); if (k !== alt) { if (alt >= 0 && f > 0) hops(st); alt = k; st.textContent = `${k}/${STUFEN}`; } t.textContent = k >= STUFEN ? 'Der Picknick-Pass ist geschafft!' : `noch ${num(Math.ceil(STUFE - rest))} bis Stufe\u00a0${k + 1}${r ? ` · ${r}` : ''}`; });
    teile.push(h('.card.bz', ico('beere'), h('.grow', h('h3', n, B.be === 1 ? ' Beere' : ' Beeren'), b, t, B.l.length ? h('.chips', lohnChips(B.l.slice(-6))) : null), st));
  }
  const l = B.fleissig(); if (l.length) teile.push(h('.card.bueb', h('h3', 'Fleißig geübt'), h('.bliste', l.map(([k, u]) => {
    const u1 = p.ueb[k] || 0, u0 = max(0, u1 - u), [b, setz] = bal(), n = h('b.plus'), t = h('.klein.leise'), fig = hero(k, 0, 0, null, '', p.sk[k] ? 1 : 0); let alt = -1;
    lauf.push(f => { const [q, w] = lern(u0 + (u1 - u0) * f); setz(w); n.textContent = '+' + num(u * f); if (q !== alt) { if (alt >= 0 && f > 0) hops(fig); alt = q; t.textContent = klassenName(q); } });
    return h('.bm', fig, h('.grow', h('.row', h('.klein.grow', TOWERS[k].short), t), b), n);
  }))));
  const alle = B.missionen(), m = alle.slice(0, 8), mehr = alle.length - m.length; if (m.length) teile.push(h('.card.bmis', h('h3', 'Missionen'), h('.bliste', m.map(({ m, vor, n }) => {
    const M = MISSIONEN[m.k], [b, setz] = bal(), t = h('b'); lauf.push(f => { const w = vor + (n - vor) * f; setz(w / m.z); t.textContent = f === 1 && m.f ? 'Geschafft!' : `${num(w)}/${num(m.z)}`; });
    return h('.bm' + (m.f ? '.gut' : ''), pic(missionsBild(m)), h('.grow', h('.klein', M.n + (M.x === 'karte' ? ` (${MAPS[m.x].name})` : '')), h('.row', b, t)));
  })), mehr ? h('.klein', mehr === 1 ? 'und eine weitere ist vorangekommen' : `und ${mehr} weitere sind vorangekommen`) : null));
  if (B.v.length) { const v = B.v.slice(-6); teile.push(h('.card.bvit', h('h3', 'Neu in der Vitrine'), h('.bfach', v.map(id => h('.bf', fachBild(id), h('.klein', fachName(id))))), B.v.length > 6 ? h('.klein', `und ${B.v.length - 6} weitere`) : null)); }
  if (B.ei) { const n = h('b.plus'); lauf.push(f => { n.textContent = '+' + num(B.ei * f); }); teile.push(h('.card.bz.beich', ico('acorn'), h('h3.grow', n, B.ei === 1 ? ' Goldeichel' : ' Goldeicheln'))); }
  const el = h('.beute', verloren ? h('.behalt', ico('ok'), h('span', h('b', 'Alles Erspielte behältst du.'), ' Auch ein verlorenes Spiel bringt dich weiter.')) : null, teile);
  const zeig = t => { let offen = 0; lauf.forEach((f, i) => { const x = min(1, max(0, (t - i * VERSATZ) / DAUER)); f(1 - (1 - x) ** 3); if (x < 1) offen = 1; }); return offen; }, fertig = () => { if (aus) return; aus = 1; cancelAnimationFrame(raf); for (const f of lauf) f(1); };
  for (const f of lauf) f(1);
  return { el, fertig, los() { if (!lauf.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return; aus = 0; const t0 = performance.now(), schritt = () => { if (aus) return; if (!el.isConnected) { aus = 1; return; } if (zeig(performance.now() - t0)) raf = requestAnimationFrame(schritt); else aus = 1; }; for (const f of lauf) f(0); audio.play('muenzen', 0.35); raf = requestAnimationFrame(schritt); } };
}
