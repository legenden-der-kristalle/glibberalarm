// Missionen: Seite im Menü und Liste in der Pause
import { h, clear, ico, hero, pic, btn, num, dialog } from './dom.js';
import { MISSIONEN, EICHELN } from '../data/missionen.js';
import { TOWERS } from '../data/towers.js';
import { MAPS } from '../data/maps.js';
import { missionen, lohn, rest, tausche, tauschFrei } from '../app/missionen.js';
import { audio } from '../app/audio.js';
import { MISSION } from '../data/pass.js';
import { laeuft } from '../app/pass.js';
import { monat } from '../app/kalender.js';
import { beeren, passzeile } from './pass.js';

export const eicheln = n => `${n} ${n === 1 ? 'Goldeichel' : 'Goldeicheln'}`;
const bild = m => { const M = MISSIONEN[m.k]; return M.x === 'turm' ? hero(m.x) : M.x === 'karte' ? h('img.misk', { src: `img/karte-${m.x}.webp`, alt: MAPS[m.x].name, draggable: false }) : pic(M.i); };
/** Punkte für die drei Missionen eines Zeitraums */
export const punkte = l => h('.stf.mispkt', l.map(m => h('i' + (m.f ? '.an' : ''))));
function karte(a, m, i, o) {
  const M = MISSIONEN[m.k], L = lohn(a, m), knopf = (art, was, tu, name) => { const b = btn(art, was, tu, { 'aria-label': name, title: name }); b.classList.add('mini'); return b; };
  return h('.card.mission' + (m.f ? '.gold' : ''), bild(m), h('.grow', h('h3', M.n), h('.klein', M.t(m)),
    m.f ? h('.klein.leise', 'Geschafft') : [h('.row.misz', h('.balken', { role: 'progressbar', 'aria-valuenow': Math.floor(m.n), 'aria-valuemax': m.z, 'aria-label': M.n }, h('i', { style: `width:${Math.min(1, m.n / m.z) * 100}%` })), h('b', `${num(m.n)}/${num(m.z)}`)),
      h('.klein.leise', `+${num(L.xp)} Erfahrung${L.ub ? `, +${L.ub} Übung für ${TOWERS[m.x].short}` : ''}${laeuft(monat()) ? `, +${beeren(MISSION[a])}` : ''}`)]),
    m.f || !o ? null : h('.col.misb', M.x === 'karte' ? knopf('gelb', ico('play'), () => o.hin(m.x), `${MAPS[m.x].name} spielen`) : null, a === 'd' && tauschFrei() ? knopf('grau', ico('refresh'), () => { if (tausche(i)) { audio.play('neu', 0.6); o.neu(); } }, `„${M.n}“ tauschen`) : null));
}
/** beide Listen; o = { hin(karte), neu(), pass() } nur im Menü, im Spiel null */
export function listen(o) {
  const M = missionen(), teil = (a, t, l) => { const n = l.filter(m => m.f).length; return [h('.row.mistitel', h('h2', t), h('span.grow', rest(a)), punkte(l), h('b.frei' + (n === 3 ? '' : '.aus'), { title: `Alle drei schaffen: ${eicheln(EICHELN[a])}` }, '+' + EICHELN[a], ico('acorn'))), h('.liste.misliste', l.map((m, i) => karte(a, m, i, o)))]; };
  return h('.missionen', o || laeuft(monat()) ? passzeile(o && o.pass) : null, teil('d', 'Heute', M.d), teil('w', 'Diese Woche', M.s));
}
export const missionsDialog = () => { const d = dialog('Missionen', listen(null), [btn('gelb', 'Weiter', () => d.close())], { cls: 'schuldlg' }); return d; };
export const erneuern = (box, o) => clear(box).append(listen(o));
