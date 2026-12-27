// Die Vitrine: Kuchen für die Picknickdecke. Alles wird erspielt oder mit Goldeicheln gekauft und ist reine Optik.
import { h, ico, btn, num, dialog, kuchen } from './dom.js';
import { store, MEDAL } from '../app/store.js';
import { audio } from '../app/audio.js';
import { KUCHEN, KUCHENL } from '../data/vitrine.js';
import { DIFFS } from '../data/rounds.js';
import { ziel, hat, preis, kaufe, waehle, neues } from '../app/vitrine.js';
import { show, head, acorns } from './screens.js';

const OFFEN = KUCHENL.map(k => 'k.' + k);
const eicheln = n => `${num(n)} ${n === 1 ? 'Goldeichel' : 'Goldeicheln'}`;
const nenn = id => KUCHEN[id.slice(2)].n, bild = (id, c) => kuchen(id.slice(2), c);
/** Bedingung in einem Satz */
function wofuer(id) { const K = KUCHEN[id.slice(2)]; if (K.preis) return `Kostet ${eicheln(K.preis)}.`; if (K.med) return K.med[1] > 1 ? `Hol dir ${DIFFS[K.med[0]].medal} auf ${K.med[1]} Karten.` : `Hol dir zum ersten Mal ${DIFFS[K.med[0]].medal}.`; const z = ziel(store.p, id); return z[2] || 'Von Anfang an dabei.'; }

/** freigeschaltet oder gekauft, aber noch nicht angesehen */
const frisch = id => !store.p.seen['v.' + id] && hat(store.p, id) && id !== 'k.picknick';
export const vitrineNeu = () => OFFEN.some(frisch);
/** Was gibt es Neues? Liefert [Bild, Überschrift, Text] für eine einzige Meldung oder null */
export function vitrineMeldung() {
  const { erst, l } = neues(store.p, OFFEN); if (!l.length) return null; const n = l.length; if (erst) return [ico('vitrine'), 'Neu: die Vitrine', n > 1 ? `${n} Kuchen hast du dir schon verdient. Such dir im Menü einen aus.` : `Den Kuchen „${nenn(l[0])}“ hast du dir schon verdient. Du findest ihn im Menü.`];
  return n > 1 ? [ico('vitrine'), `${n} neue Kuchen`, l.map(nenn).join(', ').replace(/, ([^,]*)$/, ' und $1') + '. Sie stehen in der Vitrine.'] : [bild(l[0]), 'Neuer Kuchen', `${nenn(l[0])}. Du findest ihn in der Vitrine.`];
}

const GRUPPEN = [['star', 'Ränge', 'Steigt dein Rang, kommen neue Kuchen dazu.', K => !K.med && !K.erf && !K.preis], ['bronze', 'Medaillen', 'Für Medaillen auf verschiedenen Karten.', K => K.med], ['cup', 'Erfolge', 'Für besondere Taten.', K => K.erf], ['acorn', 'Goldeicheln', 'Zum Eintauschen. Wer kauft, hat keinen Vorteil im Spiel, nur einen schöneren Kuchen.', K => K.preis]];
export function vitrine(app) {
  const p = store.p, neu = () => { const y = roll.scrollTop; vitrine(app).querySelector('.roll').scrollTop = y; };
  const nimm = id => { if (!waehle(p, id)) return; audio.play('setzen', 0.8); app.view.kuchen = p.ku; store.save(); neu(); const b = document.querySelector('.kschau .ku'); if (b) b.classList.add('hopp'); };
  const fach = id => {
    const da = hat(p, id), an = p.ku === id.slice(2), c = preis(p, id), z = da ? null : ziel(p, id), n = frisch(id), med = KUCHEN[id.slice(2)].med;
    return h('button.card.fach' + (an ? '.an' : da ? '' : c ? '.kauf' : '.zu'), { 'aria-label': `${nenn(id)}. ${an ? 'Steht auf der Decke.' : da ? 'Gehört dir.' : wofuer(id)}`, onclick: () => { if (da && !an) nimm(id); else { audio.play('klick'); zeig(id, nimm, neu); } } },
      h('.brett', bild(id, da || c ? '' : '.schatten')), n ? ico('star', 'merk') : null, h('h3', nenn(id)),
      an ? h('.stat', ico('ok'), 'Auf der Decke') : da ? h('.stat', 'Aufstellen') : c ? h('.stat' + (p.acorns < c ? '.leise' : ''), ico('acorn'), num(c)) : [h('.klein', med ? ico(MEDAL[med[0]]) : null, med ? (med[1] > 1 ? `${DIFFS[med[0]].medal} auf ${med[1]} Karten` : `Erstes Mal ${DIFFS[med[0]].medal}`) : KUCHEN[id.slice(2)].rang ? `Rang ${z[1]}` : KUCHEN[id.slice(2)].erf[3]), z[1] > 1 ? h('.fort', h('.balken', h('i', { style: `width:${Math.min(1, z[0] / z[1]) * 100}%` })), h('b', `${num(Math.min(z[0], z[1]))}/${z[1]}`)) : null]);
  };
  const zahl = OFFEN.filter(id => hat(p, id)).length, roll = h('.roll', h('.card.kschau', h('.decke', kuchen(p.ku)), h('.grow', h('.klein.leise', 'Auf deiner Picknickdecke'), h('h2', KUCHEN[p.ku].n), h('p', KUCHEN[p.ku].d), h('.klein.leise', `${zahl} von ${OFFEN.length} Kuchen gehören dir. Zu zweit steht der Kuchen der Person auf der Decke, die den Raum eröffnet hat.`))),
    GRUPPEN.map(([i, t, d, f]) => [h('.katt', ico(i), h('.grow', h('h3', t), h('.klein', d))), h('.faecher', OFFEN.filter(id => f(KUCHEN[id.slice(2)])).map(fach))]));
  const el = show(h('.scr.seite.vitrine', head('Vitrine', () => app.home(), acorns()), roll)); let m = 0; for (const id of OFFEN) if (frisch(id)) { p.seen['v.' + id] = 1; m = 1; } if (m) store.save(); return el;
}
/** Einzelnes Fach groß: Beschreibung, Weg dorthin oder Kauf */
function zeig(id, nimm, neu) {
  const p = store.p, da = hat(p, id), c = preis(p, id), z = da ? null : ziel(p, id), fehlt = c - p.acorns, K = KUCHEN[id.slice(2)];
  const d = dialog(K.n, [h('.kgross', bild(id, da || c ? '' : '.schatten')), h('p.mitte', da || c ? K.d : wofuer(id)), z && z[1] > 1 ? h('.fort', h('.balken', h('i', { style: `width:${Math.min(1, z[0] / z[1]) * 100}%` })), h('b', `${num(Math.min(z[0], z[1]))} von ${num(z[1])}`)) : null, c && fehlt > 0 ? h('p.mitte.klein', `Dir ${fehlt === 1 ? 'fehlt' : 'fehlen'} noch ${eicheln(fehlt)}. Es gibt sie für Medaillen, Ränge, Erfolge und Missionen.`) : null],
    [btn('grau', 'Zurück', () => d.close()), c ? btn('gelb', ['Kaufen', ico('acorn'), num(c)], () => { d.close(); if (!kaufe(p, id)) return; p.seen['v.' + id] = 1; audio.play('ausbau'); nimm(id); neu(); }, { disabled: fehlt > 0 }) : null].filter(Boolean), { cls: 'kdlg' });
}
