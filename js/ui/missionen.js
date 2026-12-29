// Missionen: Seite im Menü und Liste in der Pause
import { h, clear, ico, pic, btn, num, dialog } from './dom.js';
import { MISSIONEN, EICHELN, HALB } from '../data/missionen.js';
import { TOWERS } from '../data/towers.js';
import { MAPS } from '../data/maps.js';
import { missionen, missionsBild, lohn, rest, tausche, tauschFrei } from '../app/missionen.js';
import { audio } from '../app/audio.js';
import { MISSION } from '../data/pass.js';
import { laeuft } from '../app/pass.js';
import { monat } from '../app/kalender.js';
import { beeren, passzeile } from './pass.js';

export const eicheln = n => `${n} ${n === 1 ? 'Goldeichel' : 'Goldeicheln'}`;
/** wie viele Missionen eines Zeitraums geschafft sind */
export const stand = l => h('b.mispkt', `${l.filter(m => m.f).length}/${l.length}`);
/** Weg zu den Goldeicheln: erste Hälfte, Belohnung, zweite Hälfte, Belohnung */
const weg = (a, l) => { const n = l.filter(m => m.f).length, w = l.length; return h('.row.misweg', [[0, HALB, `${HALB} Missionen schaffen`], [HALB, w, `Alle ${w} schaffen`]].map(([von, bis, t], i) => [h('.balken', h('i', { style: `width:${Math.min(1, Math.max(0, (n - von) / (bis - von))) * 100}%` })), h('b.frei' + (n < bis ? '.aus' : ''), { title: `${t}: ${eicheln(EICHELN[a][i])}` }, '+' + EICHELN[a][i], ico(n < bis ? 'acorn' : 'ok'))])); };
function karte(a, m, i, o) {
  const M = MISSIONEN[m.k], L = lohn(a, m), knopf = (art, was, tu, name) => { const b = btn(art, was, tu, { 'aria-label': name, title: name }); b.classList.add('mini'); return b; };
  return h('.card.mission' + (m.f ? '.gold' : '') + (m.u ? '.riege' : ''), pic(missionsBild(m)), h('.grow', h('h3', M.n), h('.klein', M.t(m)), m.u && !m.f ? h('.misu', m.u.map(k => pic('h:' + k))) : null,
    m.f ? h('.klein.leise', 'Geschafft') : [h('.row.misz', h('.balken', { role: 'progressbar', 'aria-valuenow': Math.floor(m.n), 'aria-valuemax': m.z, 'aria-label': M.n }, h('i', { style: `width:${Math.min(1, m.n / m.z) * 100}%` })), h('b', `${num(m.n)}/${num(m.z)}`)),
      h('.klein.leise', `+${num(L.xp)} Erfahrung${L.ub ? `, +${L.ub} Übung für ${TOWERS[m.x].short}` : ''}${laeuft(monat()) ? `, +${beeren(MISSION[a])}` : ''}`)]),
    m.f || !o ? null : h('.col.misb', M.x === 'karte' ? knopf('gelb', ico('play'), () => o.hin(m.x, m), `${MAPS[m.x].name} spielen`) : null, a === 'd' && tauschFrei() ? knopf('grau', ico('refresh'), () => { if (tausche(i)) { audio.play('neu', 0.6); o.neu(); } }, `„${M.n}“ tauschen`) : null));
}
/** beide Listen; o = { hin(karte), neu(), pass() } nur im Menü, im Spiel null */
export function listen(o) {
  const M = missionen(), teil = (a, t, l) => [h('.row.mistitel', h('h2', t), h('span.grow', rest(a)), stand(l)), weg(a, l), h('.liste.misliste', l.map((m, i) => [m.f, karte(a, m, i, o)]).sort((x, y) => x[0] - y[0]).map(x => x[1]))]; /* Geschafftes nach hinten */
  return h('.missionen', o || laeuft(monat()) ? passzeile(o && o.pass) : null, teil('d', 'Heute', M.d), teil('w', 'Diese Woche', M.s));
}
export const missionsDialog = () => { const d = dialog('Missionen', listen(null), [btn('gelb', 'Weiter', () => d.close())], { cls: 'schuldlg' }); return d; };
export const erneuern = (box, o) => clear(box).append(listen(o));
