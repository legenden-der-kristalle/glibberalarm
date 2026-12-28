// Picknick-Pass: Anzeigen
import { h, ico, num } from './dom.js';
import { STUFE, STUFEN } from '../data/pass.js';
import { store } from '../app/store.js';
import { stand } from '../app/pass.js';
import { monatsName } from '../app/kalender.js';

export const beeren = n => `${num(n)} ${n === 1 ? 'Beere' : 'Beeren'}`;
/** was die Bremse gerade zurückhält, freundlich gesagt */
export const reift = s => (s.reift > 0 ? `${beeren(s.reift)} ${s.reift === 1 ? 'reift' : 'reifen'} noch` : '');
/** Balken der laufenden Stufe: reife Beeren kräftig, reifende dahinter blass */
export const passbalken = s => h('.balken.beer', { role: 'progressbar', 'aria-valuenow': s.rest, 'aria-valuemax': STUFE, 'aria-label': `Stufe ${s.st + 1}` }, h('i', { style: `width:${s.f * 100}%` }), s.reift && !s.voll ? h('i.reift', { style: `width:${Math.min(1 - s.f, s.reift / STUFE) * 100}%` }) : null);
/** eine Zeile mit dem Stand des laufenden Passes */
export function passzeile() {
  const s = stand(store.p), r = reift(s);
  return h('.card.passz', ico('korb'), h('.grow', h('h3', `Picknick-Pass ${monatsName(s.mo)}`), passbalken(s), h('.klein', s.voll ? 'Geschafft!' : `${num(s.rest)} von ${STUFE} Beeren bis Stufe ${s.st + 1}`, r && !s.voll ? ` · ${r}` : '')), h('b.frei', { title: `Stufe ${s.st} von ${STUFEN}` }, `${s.st}/${STUFEN}`));
}
