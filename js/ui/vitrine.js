// Die Vitrine: Kuchen für die Picknickdecke und Skins für die Türme. Alles wird erspielt oder mit Goldeicheln gekauft und ist reine Optik.
import { h, ico, btn, num, ask, dialog, hero, heroBald, kuchen } from './dom.js';
import { store, MEDAL, hasTower, stand } from '../app/store.js';
import { audio } from '../app/audio.js';
import { KUCHEN, KUCHENL, SKINS, SKINKLASSE, SKINPREIS } from '../data/vitrine.js';
import { TOWERS } from '../data/towers.js';
import { DIFFS } from '../data/rounds.js';
import { ALLE, TUERME, istSkin, ziel, hat, preis, kaufe, waehle, neues, liste } from '../app/vitrine.js';
import { show, head, acorns } from './screens.js';

const IDK = KUCHENL.map(k => 'k.' + k), IDS = TUERME.map(k => 's.' + k), kurz = id => id.slice(2);
const eicheln = n => `${num(n)} ${n === 1 ? 'Goldeichel' : 'Goldeicheln'}`;
const von = id => (istSkin(id) ? SKINS : KUCHEN)[kurz(id)], nenn = id => von(id).n;
/** Bild eines Fachs. Skins werden erst gemalt, wenn sie zu sehen sind */
const bild = (id, c = '') => (istSkin(id) ? heroBald(kurz(id), 0, 0, null, c.slice(1), 1) : kuchen(kurz(id), c));
export const fachBild = bild, fachName = nenn;
/** Bedingung in einem Satz */
function wofuer(id) {
  if (istSkin(id)) return hasTower(kurz(id)) ? `Klasse ${SKINKLASSE} in der Turmschule oder ${eicheln(SKINPREIS)}.` : `${TOWERS[kurz(id)].name} kommt ab Rang ${TOWERS[kurz(id)].rank} dazu. Danach gibt es den Skin mit Klasse ${SKINKLASSE} in der Turmschule oder für ${eicheln(SKINPREIS)}.`;
  const K = KUCHEN[kurz(id)]; if (K.preis) return `Kostet ${eicheln(K.preis)}.`; if (K.med) return K.med[1] > 1 ? `Hol dir ${DIFFS[K.med[0]].medal} auf ${K.med[1]} Karten.` : `Hol dir zum ersten Mal ${DIFFS[K.med[0]].medal}.`; const z = ziel(store.p, id); return z[2] || 'Von Anfang an dabei.';
}

/** freigeschaltet oder gekauft, aber noch nicht angesehen */
const frisch = id => !store.p.seen['v.' + id] && hat(store.p, id) && id !== 'k.picknick';
export const vitrineNeu = () => ALLE.some(frisch);
const gesehen = l => { let m = 0; for (const id of l) if (frisch(id)) { store.p.seen['v.' + id] = 1; m = 1; } if (m) store.save(); };
/** Was gibt es Neues? Liefert [Bild, Überschrift, Text, erstes Mal] für eine einzige Meldung oder null. merk(Kennungen) erfährt, was es ist */
export function vitrineMeldung(merk) {
  const { erst, l } = neues(store.p), n = l.length; if (!n) return null; if (merk) merk(l); const s = l.filter(istSkin).length, k = n - s, was = [k ? `${k} Kuchen` : '', s ? `${s} ${s > 1 ? 'Skins' : 'Skin'}` : ''].filter(Boolean).join(' und ');
  if (erst) return [ico('vitrine'), 'Neu: die Vitrine', n > 1 ? `${was} hast du dir schon verdient. Such dir im Menü etwas aus.` : istSkin(l[0]) ? `Den Skin „${nenn(l[0])}“ für ${TOWERS[kurz(l[0])].name} hast du dir schon verdient. Du findest ihn im Menü.` : `Den Kuchen „${nenn(l[0])}“ hast du dir schon verdient. Du findest ihn im Menü.`, 1];
  if (n > 1) { const t = liste(l.map(id => (istSkin(id) ? `${nenn(id)} (${TOWERS[kurz(id)].short})` : nenn(id)))); return [ico('vitrine'), k && s ? 'Neues in der Vitrine' : `${n} neue ${s ? 'Skins' : 'Kuchen'}`, `${t}. ${k && s ? 'Alles wartet in der Vitrine.' : s ? 'Anziehen kannst du sie in der Vitrine.' : 'Sie stehen in der Vitrine.'}`]; }
  return istSkin(l[0]) ? [hero(kurz(l[0]), 0, 0, null, '', 1), 'Neuer Skin', `${nenn(l[0])} für ${TOWERS[kurz(l[0])].name}. Anziehen kannst du ihn in der Vitrine oder in der Turmschule.`] : [bild(l[0]), 'Neuer Kuchen', `${nenn(l[0])}. Du findest ihn in der Vitrine.`];
}

/** auswählen und überall sofort zeigen */
function nimm(app, id, an = 1) { const p = store.p; if (!waehle(p, id, an)) return false; audio.play(an ? 'setzen' : 'klick', 0.8); app.view.kuchen = p.ku; app.kleider(); store.save(); return true; }
function kauf(app, id) { const p = store.p; if (!kaufe(p, id)) return false; p.seen['v.' + id] = 1; audio.play('ausbau'); nimm(app, id); app.awards(); return true; }
const balken = z => h('.fort', h('.balken', h('i', { style: `width:${Math.min(1, z[0] / z[1]) * 100}%` })), h('b', `${num(Math.min(z[0], z[1]))}/${z[1]}`));

const GRUPPEN = [['star', 'Ränge', 'Steigt dein Rang, kommen neue Kuchen dazu.', K => !K.med && !K.erf && !K.preis], ['bronze', 'Medaillen', 'Für Medaillen auf verschiedenen Karten.', K => K.med], ['cup', 'Erfolge', 'Für besondere Taten.', K => K.erf], ['acorn', 'Goldeicheln', 'Zum Eintauschen. Wer kauft, hat keinen Vorteil im Spiel, nur einen schöneren Kuchen.', K => K.preis]];
export function vitrine(app, tab = 0) {
  const p = store.p, neu = () => { const y = roll.scrollTop; vitrine(app, tab).querySelector('.roll').scrollTop = y; };
  const fach = id => {
    const sk = istSkin(id), k = kurz(id), da = hat(p, id), an = sk ? !!(da && p.sk[k]) : p.ku === k, c = preis(p, id), z = da ? null : ziel(p, id), n = frisch(id), med = !sk && KUCHEN[k].med, ruht = sk && !hasTower(k);
    const tu = () => { if (da && (sk || !an)) { if (nimm(app, id, sk && an ? 0 : 1)) { neu(); const b = document.querySelector(sk ? `.fach[data-k="${k}"] .fig` : '.kschau .ku'); if (b) b.classList.add('hopp'); } } else { audio.play('klick'); zeig(app, id, neu); } };
    return h('button.card.fach' + (an ? '.an' : da ? '' : c ? '.kauf' : '.zu'), { 'data-k': k, 'aria-label': `${nenn(id)}${sk ? ' für ' + TOWERS[k].name : ''}. ${an ? (sk ? 'Angezogen, antippen zum Ausziehen.' : 'Steht auf der Decke.') : da ? 'Gehört dir.' : wofuer(id)}`, onclick: tu },
      h('.brett', bild(id, da || c ? '' : '.schatten')), n ? ico('star', 'merk') : null, h('h3', nenn(id)), sk ? h('.klein.wer', TOWERS[k].short) : null,
      an ? h('.stat', ico('ok'), sk ? 'Angezogen' : 'Auf der Decke') : da ? h('.stat', sk ? 'Anziehen' : 'Aufstellen') : sk ? (ruht ? h('.klein', `Ab Rang\u00a0${TOWERS[k].rank}`) : [h('.stat' + (p.acorns < c ? '.leise' : ''), ico('acorn'), num(c)), h('.klein', `oder Klasse ${SKINKLASSE}`), balken(z)])
        : c ? h('.stat' + (p.acorns < c ? '.leise' : ''), ico('acorn'), num(c)) : [h('.klein', med ? ico(MEDAL[med[0]]) : null, med ? (med[1] > 1 ? `${DIFFS[med[0]].medal} auf ${med[1]} Karten` : `Erstes Mal ${DIFFS[med[0]].medal}`) : KUCHEN[k].rang ? `Rang ${z[1]}` : KUCHEN[k].erf[3]), z[1] > 1 ? balken(z) : null]);
  };
  const zahl = l => l.filter(id => hat(p, id)).length, gruppe = (i, t, d, l) => (l.length ? [h('.katt', ico(i), h('.grow', h('h3', t), h('.klein', d))), h('.faecher', l.map(fach))] : null);
  const kuchenSeite = () => [h('.card.kschau', h('.decke', kuchen(p.ku)), h('.grow', h('.klein.leise', 'Auf deiner Picknickdecke'), h('h2', KUCHEN[p.ku].n), h('p', KUCHEN[p.ku].d), h('.klein.leise', `${zahl(IDK)} von ${IDK.length} Kuchen gehören dir. Zu zweit steht der Kuchen der Person auf der Decke, die den Raum eröffnet hat.`))), GRUPPEN.map(([i, t, d, f]) => gruppe(i, t, d, IDK.filter(id => f(KUCHEN[kurz(id)]))))];
  const skinSeite = () => {
    const mein = IDS.filter(id => hat(p, id)), frei = IDS.filter(id => !hat(p, id) && hasTower(kurz(id))), rest = IDS.filter(id => !hat(p, id) && !hasTower(kurz(id))), rang = (a, b) => TOWERS[kurz(a)].rank - TOWERS[kurz(b)].rank, an = mein.filter(id => p.sk[kurz(id)]).length;
    mein.sort(rang); frei.sort((a, b) => ziel(p, b)[0] - ziel(p, a)[0] || rang(a, b)); rest.sort(rang); const alle = v => { for (const id of mein) waehle(p, id, v); audio.play(v ? 'setzen' : 'klick', 0.8); app.kleider(); store.save(); neu(); };
    const knopf = mein.length ? btn(an < mein.length ? 'gelb' : 'grau', an < mein.length ? 'Alle anziehen' : 'Alle ausziehen', () => alle(an < mein.length ? 1 : 0)) : null; if (knopf) knopf.classList.add('mini');
    return [h('.card.kschau.sschau', h('.grow', h('h2', `${mein.length} von ${IDS.length} Skins`), h('p', `Jeder Turm hat einen. Du bekommst ihn mit Klasse ${SKINKLASSE} in der Turmschule oder für ${eicheln(SKINPREIS)}.`), h('.klein.leise', 'Skins sehen nur anders aus, am Spiel ändern sie nichts. Zu zweit sieht jede Person auch die Skins der anderen.')), knopf),
      gruppe('ok', 'Deine Skins', 'Antippen zum An- und Ausziehen.', mein), gruppe('acorn', 'Zum Holen', 'Wer viel übt, bekommt sie von selbst.', frei), gruppe('lock', 'Noch im Schrank', 'Erst muss der Turm bei dir mitspielen.', rest)];
  };
  const L = [['Kuchen', IDK], ['Skins', IDS]], tabs = L.map(([t, l], i) => { const b = btn('grau', [t, i !== tab && l.some(frisch) ? ico('star') : null], () => { audio.play('klick'); vitrine(app, i); }); b.classList.toggle('an', i === tab); return b; });
  const roll = h('.roll', tab ? skinSeite() : kuchenSeite()), el = show(h('.scr.seite.vitrine', head('Vitrine', () => app.home(), acorns()), h('.tabs', tabs), roll)); gesehen(L[tab][1]); return el;
}
/** Einzelnes Fach groß: Beschreibung, Weg dorthin oder Kauf */
function zeig(app, id, neu) {
  const p = store.p, da = hat(p, id), c = preis(p, id), z = da ? null : ziel(p, id), fehlt = c - p.acorns, sk = istSkin(id), V = von(id);
  const d = dialog(V.n, [h('.kgross', bild(id, da || c ? '' : '.schatten')), sk ? h('p.mitte.klein.leise', TOWERS[kurz(id)].name) : null, h('p.mitte', da || c ? V.d : wofuer(id)), sk && c ? h('p.mitte.klein', wofuer(id)) : null, z && z[1] > 1 && !(sk && !c) ? h('.fort', sk ? h('b', 'Klasse') : null, h('.balken', h('i', { style: `width:${Math.min(1, z[0] / z[1]) * 100}%` })), h('b', `${num(Math.min(z[0], z[1]))} von ${num(z[1])}`)) : null, c && fehlt > 0 ? h('p.mitte.klein', `Dir ${fehlt === 1 ? 'fehlt' : 'fehlen'} noch ${eicheln(fehlt)}. Es gibt sie für Medaillen, Ränge, Erfolge und Missionen.`) : null],
    [btn('grau', 'Zurück', () => d.close()), c ? btn('gelb', ['Kaufen', ico('acorn'), num(c)], () => { d.close(); if (kauf(app, id)) neu(); }, { disabled: fehlt > 0 }) : null].filter(Boolean), { cls: 'kdlg' });
}
/** Zeile für die Lerntafel eines Turms: Skin an- und ausziehen oder holen. neu() zeichnet die Tafel neu */
export function skinZeile(app, k, neu) {
  const p = store.p, id = 's.' + k, da = hat(p, id), an = !!(da && p.sk[k]), c = preis(p, id), n = stand(k).k;
  const b = da ? btn(an ? 'grau' : 'gelb', an ? 'Ausziehen' : 'Anziehen', () => { if (nimm(app, id, an ? 0 : 1)) neu(); }) : btn('gelb', [ico('acorn'), num(c)], async () => { if (await ask(`Skin „${SKINS[k].n}“ kaufen?`, `${TOWERS[k].name} bekommt ein neues Aussehen für ${eicheln(c)}. Mit Klasse ${SKINKLASSE} gibt es ihn auch so.`, 'Kaufen', 'Abbrechen', 'gelb') && kauf(app, id)) neu(); }, { disabled: p.acorns < c, 'aria-label': `Skin ${SKINS[k].n} für ${eicheln(c)} kaufen` });
  if (da) gesehen([id]); b.classList.add('mini'); return h('.card.skinz' + (an ? '.gold' : ''), hero(k, 0, 0, null, '', 1), h('.grow', h('h3', `Skin: ${SKINS[k].n}`), h('.klein', da ? SKINS[k].d : `Ab Klasse ${SKINKLASSE} geschenkt, jetzt Klasse ${n}. Oder für ${eicheln(c)}.`)), b);
}
