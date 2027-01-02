// Beeren und Belohnungen des Picknick-Passes gutschreiben. Die Rechnung dazu steht in pass.js, die Tafel in js/data/pass.js.
// Niemand muss etwas abholen: auszahlen() bringt alles, was reif ist, von selbst in den Fortschritt.
import { LOHN, RUNDE, KORB, SIEG, MAERCHEN } from '../data/pass.js';
import { BUYABLE, TOWERS } from '../data/towers.js';
import { ding } from '../data/vitrine.js';
import { store, addXP, uebeZu, hasTower } from './store.js';
import { erfahrung } from './missionen.js';
import { pflueckt, faellig, belege } from './pass.js';
import { hat } from './vitrine.js';
import { jetzt } from './kalender.js';

const dazu = n => { store.p.st.beeren += n; return n; };
/** geschaffte Runde: { n: Beeren, korb: davon aus dem Picknickkorb }. Vor der ersten Saison gibt es keine */
export function fuerRunde(r, lang, t = jetzt()) { const korb = KORB[r] || 0, n = dazu(pflueckt(store.p, RUNDE[lang ? 1 : 0] + korb, t)); if (n && korb) store.p.st.koerbe++; return { n, korb: n ? korb : 0 }; }
/** gewonnenes Spiel. Dass jedes nur einmal zählt, prüft win() in store.js */
export const fuerSieg = (diff, t = jetzt()) => dazu(pflueckt(store.p, SIEG[diff] || 0, t));
/** gewonnene Stufe der Geschichte: beim ersten Mal und für die erste Krone mehr, für einen Boss doppelt */
export const fuerStufe = (neu, boss, t = jetzt()) => dazu(pflueckt(store.p, MAERCHEN[neu ? (boss ? 2 : 1) : 0], t));

/** freigeschalteter Turm mit der wenigsten Übung, bei Gleichstand der mit dem kleineren Rang */
export const heftTurm = () => BUYABLE.filter(hasTower).sort((a, b) => (store.p.ueb[a] || 0) - (store.p.ueb[b] || 0) || TOWERS[a].rank - TOWERS[b].rank)[0];
function zahle(mo, k) {
  const p = store.p, [art, n] = LOHN[k], r = { mo, k, art, n, turm: '', id: '', xp: 0, eich: 0, up: [], kl: [] };
  const xp = () => { r.xp = erfahrung('d'); r.up = addXP(r.xp); belege(p, mo, k, 'x' + r.xp); };
  if (art === 'eich') { r.eich = n; p.acorns += n; belege(p, mo, k, 'e' + n); } else if (art === 'xp') xp();
  else if (art === 'ueb') { const t = r.turm = heftTurm(), v = p.ueb[t] || 0; r.kl = uebeZu(t, n); r.n = p.ueb[t] - v; belege(p, mo, k, `u${r.n}.${t}`); }
  else { r.id = ding(mo, art); if (hat(p, r.id)) xp(); else { (p.frei || (p.frei = {}))[r.id] = 1; belege(p, mo, k, 'g'); } } // schon in der Vitrine: dafür Erfahrung
  return r;
}
/** alles Fällige gutschreiben, auch aus vergangenen Monaten. Liefert die Liste der Belohnungen */
export const auszahlen = (t = jetzt()) => faellig(store.p, t).map(([mo, k]) => zahle(mo, k));
