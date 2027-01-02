// Die Vitrine: Kuchen, Decken, Platzeffekte und Titel, dazu Skins für die Türme. Alles wird erspielt oder mit Goldeicheln gekauft und ist reine Optik.
import { h, ico, btn, num, ask, dialog, hero, heroBald, kuchen, schild } from './dom.js';
import { store, MEDAL, hasTower, stand, rankOf, titel } from '../app/store.js';
import { audio } from '../app/audio.js';
import { KUCHEN, SKINS, SKINKLASSE, SKINPREIS, PASSPREIS, ding } from '../data/vitrine.js';
import { LOHN, ANFANG } from '../data/pass.js';
import { TOWERS } from '../data/towers.js';
import { DIFFS } from '../data/rounds.js';
import { ALLE, TUERME, SORTEN, istSkin, istStart, kennungen, eintrag, ziel, hat, preis, kaufe, waehle, neues, liste } from '../app/vitrine.js';
import { monat, MONATSNAMEN } from '../app/kalender.js';
import { show, head, acorns } from './screens.js';
import { passSeite } from './pass.js';

const IDK = kennungen('k'), IDS = TUERME.map(k => 's.' + k), kurz = id => id.slice(2);
const eicheln = n => `${num(n)} ${n === 1 ? 'Goldeichel' : 'Goldeicheln'}`;
const von = id => (istSkin(id) ? SKINS[kurz(id)] : eintrag(id)), nenn = id => von(id).n;
/** Wörter je Sorte: Einzahl, Mehrzahl, wenn es gewählt ist, wenn man es wählen kann, was die Tafel oben sagt */
const WORT = {
  k: ['Kuchen', 'Kuchen', 'Auf der Decke', 'Aufstellen', 'Auf deiner Picknickdecke', 'Spielt ihr zusammen, steht der Kuchen der Person auf der Decke, die den Raum eröffnet hat.'], d: ['Decke', 'Decken', 'Liegt aus', 'Ausbreiten', 'Unter deinem Kuchen', 'Spielt ihr zusammen, liegt die Decke der Person aus, die den Raum eröffnet hat.'],
  e: ['Platzeffekt', 'Platzeffekte', 'Ausgewählt', 'Auswählen', 'Wenn ein Glibber platzt', 'Den Platzeffekt siehst nur du auf deinem Gerät.'], t: ['Titel', 'Titel', 'Trägst du', 'Tragen', 'Dein Titel', 'Du siehst ihn im Menü, andere sehen ihn im Raum und in der Spielersuche.'],
};
const ARTEN = { k: 'kuchen', d: 'decke', e: 'effekt', t: 'titel' }, stufe = a => LOHN.findIndex(l => l && l[0] === ARTEN[a]), M = id => MONATSNAMEN[eintrag(id).mo - 1], gewaehlt = id => !istSkin(id) && store.p[SORTEN[id[0]][1]] === kurz(id);
/** gibt es das gerade im Picknick-Pass? */
const imPass = id => !istSkin(id) && !!eintrag(id).mo && monat() >= ANFANG && ding(monat(), ARTEN[id[0]]) === id;
/** Bild eines Fachs. Skins werden erst gemalt, wenn sie zu sehen sind */
const bild = (id, c = '') => (istSkin(id) ? heroBald(kurz(id), 0, 0, null, c.slice(1), 1) : id[0] === 'k' ? kuchen(kurz(id), c) : schild(id, c.slice(1)));
export const fachBild = bild, fachName = nenn;
/** Bedingung in einem Satz */
function wofuer(id) {
  if (istSkin(id)) return hasTower(kurz(id)) ? `Klasse ${SKINKLASSE} in der Turmschule oder ${eicheln(SKINPREIS)}.` : `${TOWERS[kurz(id)].name} kommt ab Rang ${TOWERS[kurz(id)].rank} dazu. Danach gibt es den Skin mit Klasse ${SKINKLASSE} in der Turmschule oder für ${eicheln(SKINPREIS)}.`;
  const K = eintrag(id), a = id[0], w = `auf Stufe ${stufe(a)} im Picknick-Pass`; if (istStart(id)) return 'Von Anfang an dabei.';
  if (K.mo) return imPass(id) ? `Gerade ${w}.${preis(store.p, id) ? ` Oder für ${eicheln(PASSPREIS[a])}.` : ` Ab ${MONATSNAMEN[K.mo % 12]} auch für ${eicheln(PASSPREIS[a])}.`}` : preis(store.p, id) ? `Kostet ${eicheln(PASSPREIS[a])}. Im ${M(id)} gibt es das auch wieder ${w}.` : `Kommt im ${M(id)} ${w}. Danach gibt es das auch für ${eicheln(PASSPREIS[a])}.`;
  if (K.preis) return `Kostet ${eicheln(K.preis)}.`; if (K.med) return K.med[1] > 1 ? `Hol dir ${DIFFS[K.med[0]].medal} auf ${K.med[1]} Karten.` : `Hol dir zum ersten Mal ${DIFFS[K.med[0]].medal}.`; const z = ziel(store.p, id); return z[2] || 'Von Anfang an dabei.';
}

/** freigeschaltet oder gekauft, aber noch nicht angesehen */
const frisch = id => !store.p.seen['v.' + id] && !istStart(id) && hat(store.p, id);
export const vitrineNeu = () => ALLE.some(frisch);
const gesehen = l => { let m = 0; for (const id of l) if (frisch(id)) { store.p.seen['v.' + id] = 1; m = 1; } if (m) store.save(); };
/** Was gibt es Neues? Liefert [Bild, Überschrift, Text, erstes Mal] für eine einzige Meldung oder null. merk(Kennungen) erfährt, was es ist */
export function vitrineMeldung(merk) {
  const { erst, l } = neues(store.p), n = l.length; if (!n) return null; if (merk) merk(l); const s = l.filter(istSkin).length, k = n - s, was = [k ? `${k} Kuchen` : '', s ? `${s} ${s > 1 ? 'Skins' : 'Skin'}` : ''].filter(Boolean).join(' und ');
  if (erst) return [ico('vitrine'), 'Neu: die Vitrine', n > 1 ? `${was} hast du dir schon verdient. Such dir im Menü etwas aus.` : istSkin(l[0]) ? `Den Skin „${nenn(l[0])}“ für ${TOWERS[kurz(l[0])].name} hast du dir schon verdient. Du findest ihn im Menü.` : `Den Kuchen „${nenn(l[0])}“ hast du dir schon verdient. Du findest ihn im Menü.`, 1];
  const art = { k: ['Neuer Kuchen', 'Neue Kuchen'], d: ['Neue Decke', 'Neue Decken'], e: ['Neuer Platzeffekt', 'Neue Platzeffekte'], t: ['Neuer Titel', 'Neue Titel'], s: ['Neuer Skin', 'Neue Skins'] }, bunt = new Set(l.map(id => id[0])).size > 1;
  if (n > 1) { const t = liste(l.map(id => (istSkin(id) ? `${nenn(id)} (${TOWERS[kurz(id)].short})` : nenn(id)))); return [ico('vitrine'), bunt ? 'Neues in der Vitrine' : `${n} ${art[l[0][0]][1].replace('Neue', 'neue')}`, `${t}. ${bunt ? 'Alles wartet in der Vitrine.' : s ? 'Anziehen kannst du sie in der Vitrine.' : 'Sie warten in der Vitrine.'}`]; }
  return istSkin(l[0]) ? [hero(kurz(l[0]), 0, 0, null, '', 1), 'Neuer Skin', `${nenn(l[0])} für ${TOWERS[kurz(l[0])].name}. Anziehen kannst du ihn in der Vitrine oder in der Turmschule.`] : [bild(l[0]), art[l[0][0]][0], `${nenn(l[0])}. Du findest ${l[0][0] === 'd' ? 'sie' : 'ihn'} in der Vitrine.`];
}

/** auswählen und überall sofort zeigen */
function nimm(app, id, an = 1) { const p = store.p; if (!waehle(p, id, an)) return false; audio.play(an ? 'setzen' : 'klick', 0.8); app.kleider(); store.save(); return true; }
function kauf(app, id) { const p = store.p; if (!kaufe(p, id)) return false; p.seen['v.' + id] = 1; audio.play('ausbau'); nimm(app, id); app.awards(); return true; }
const balken = z => h('.fort', h('.balken', h('i', { style: `width:${Math.min(1, z[0] / z[1]) * 100}%` })), h('b', `${num(Math.min(z[0], z[1]))}/${z[1]}`));

const GRUPPEN = [['korb', 'Picknick-Pass', `Jeden Monat einer, auf Stufe ${stufe('k')}. Verpasst? Danach gibt es ihn hier für ${eicheln(PASSPREIS.k)}.`, K => K.mo], ['star', 'Ränge', 'Steigt dein Rang, kommen neue Kuchen dazu.', K => !K.med && !K.erf && !K.preis && !K.mo && !K.kap], ['brief', 'Geschichte', 'Am Ende mancher Kapitel liegt ein Kuchen.', K => K.kap], ['bronze', 'Medaillen', 'Für Medaillen auf verschiedenen Karten.', K => K.med], ['cup', 'Erfolge', 'Für besondere Taten.', K => K.erf], ['acorn', 'Goldeicheln', 'Zum Eintauschen. Wer kauft, hat keinen Vorteil im Spiel, nur einen schöneren Kuchen.', K => K.preis]];
export function vitrine(app, tab = 0) {
  const p = store.p, neu = () => { const y = roll.scrollTop; vitrine(app, tab).querySelector('.roll').scrollTop = y; };
  const fach = id => {
    const sk = istSkin(id), k = kurz(id), K = von(id), W = WORT[id[0]], da = hat(p, id), an = sk ? !!(da && p.sk[k]) : gewaehlt(id), c = preis(p, id), z = da ? null : ziel(p, id), n = frisch(id), med = !sk && K.med, ruht = sk && !hasTower(k), pass = !da && imPass(id);
    const tu = () => { if (da && (sk || !an)) { if (nimm(app, id, sk && an ? 0 : 1)) { neu(); const b = document.querySelector(sk ? `.fach[data-k="${k}"] .fig` : '.kschau .ku, .kschau .fig'); if (b) b.classList.add('hopp'); } } else { audio.play('klick'); zeig(app, id, neu); } };
    const gold = () => h('.stat' + (p.acorns < c ? '.leise' : ''), ico('acorn'), num(c)), weg = () => (sk ? (ruht ? h('.klein', `Ab Rang\u00a0${TOWERS[k].rank}`) : [gold(), h('.klein', `oder Klasse ${SKINKLASSE}`), balken(z)]) : pass ? [c ? gold() : null, h('.klein.impass', ico('korb'), 'Jetzt im Pass')] : c ? gold() : K.mo ? h('.klein', `Im ${M(id)} im\u00a0Pass`)
      : [h('.klein', med ? ico(MEDAL[med[0]]) : null, med ? (med[1] > 1 ? `${DIFFS[med[0]].medal} auf ${med[1]} Karten` : `Erstes Mal ${DIFFS[med[0]].medal}`) : K.rang ? `Rang ${z[1]}` : K.kap ? `Geschichte, Kapitel\u00a0${K.kap}` : K.erf[3]), z[1] > 1 ? balken(z) : null]);
    return h('button.card.fach' + (an ? '.an' : da ? '' : c || pass ? '.kauf' : '.zu'), { 'data-k': k, 'aria-label': `${nenn(id)}${sk ? ' für ' + TOWERS[k].name : ''}. ${an ? (sk ? 'Angezogen, antippen zum Ausziehen.' : W[2] + '.') : da ? 'Gehört dir.' : wofuer(id)}`, onclick: tu },
      h('.brett', bild(id, da || c || K.mo || K.kap ? '' : '.schatten')), n ? ico('star', 'merk') : null, h('h3', nenn(id)), sk ? h('.klein.wer', TOWERS[k].short) : null, an ? h('.stat', ico('ok'), sk ? 'Angezogen' : W[2]) : da ? h('.stat', sk ? 'Anziehen' : W[3]) : weg());
  };
  const zahl = l => l.filter(id => hat(p, id)).length, gruppe = (i, t, d, l) => (l.length ? [h('.katt', ico(i), h('.grow', h('h3', t), h('.klein', d))), h('.faecher', l.map(fach))] : null);
  /** oben: was gerade gewählt ist. Kuchen und Decke sieht man zusammen */
  const schau = (a, l) => { const id = a + '.' + p[SORTEN[a][1]], V = eintrag(id), W = WORT[a]; return h('.card.kschau', a === 'k' || a === 'd' ? h('.decke', schild('d.' + p.de), kuchen(p.ku)) : h('.schildb', bild(id)), h('.grow', h('.klein.leise', W[4]), h('h2', id === 't.rang' ? titel('rang', rankOf(p.xp)) : V.n), h('p', V.d), h('.klein.leise', `${zahl(l)} von ${l.length} ${a === 'e' ? 'Platzeffekten' : W[1]} gehören dir. ${W[5]}`))); };
  /** Decken, Platzeffekte und Titel: erst das Eigene, dann der laufende Monat, Verpasstes und was noch kommt (vom nächsten Monat an) */
  const monatsSeite = (a, l) => { const m = +monat().slice(5), folgt = id => (eintrag(id).mo - m + 12) % 12, aus = l.filter(id => !hat(p, id) && eintrag(id).kap), r = l.filter(id => !hat(p, id) && !eintrag(id).kap).sort((x, y) => folgt(x) - folgt(y)), W = WORT[a];
    return [schau(a, l), gruppe('ok', `Deine ${W[1]}`, 'Antippen zum Auswählen.', l.filter(id => hat(p, id))), gruppe('brief', 'Aus der Geschichte', 'Am Ende eines Kapitels wartet ein Fundstück.', aus), gruppe('korb', 'Diesen Monat', `Auf Stufe ${stufe(a)} im Picknick-Pass.`, r.filter(imPass)), gruppe('acorn', 'Zum Nachholen', `Verpasst? Hier gibt es sie für je ${eicheln(PASSPREIS[a])}.`, r.filter(id => !imPass(id) && preis(p, id))), gruppe('clock', 'Kommt noch', `Jeden Monat etwas Neues, auf Stufe ${stufe(a)} im Picknick-Pass.`, r.filter(id => !imPass(id) && !preis(p, id)))]; };
  const kuchenSeite = () => [schau('k', IDK), GRUPPEN.map(([i, t, d, f]) => gruppe(i, t, d, IDK.filter(id => f(KUCHEN[kurz(id)]))))];
  const skinSeite = () => {
    const mein = IDS.filter(id => hat(p, id)), frei = IDS.filter(id => !hat(p, id) && hasTower(kurz(id))), rest = IDS.filter(id => !hat(p, id) && !hasTower(kurz(id))), rang = (a, b) => TOWERS[kurz(a)].rank - TOWERS[kurz(b)].rank, an = mein.filter(id => p.sk[kurz(id)]).length;
    mein.sort(rang); frei.sort((a, b) => ziel(p, b)[0] - ziel(p, a)[0] || rang(a, b)); rest.sort(rang); const alle = v => { for (const id of mein) waehle(p, id, v); audio.play(v ? 'setzen' : 'klick', 0.8); app.kleider(); store.save(); neu(); };
    const knopf = mein.length ? btn(an < mein.length ? 'gelb' : 'grau', an < mein.length ? 'Alle anziehen' : 'Alle ausziehen', () => alle(an < mein.length ? 1 : 0)) : null; if (knopf) knopf.classList.add('mini');
    return [h('.card.kschau.sschau', h('.grow', h('h2', `${mein.length} von ${IDS.length} Skins`), h('p', `Jeder Turm hat einen. Du bekommst ihn mit Klasse ${SKINKLASSE} in der Turmschule oder für ${eicheln(SKINPREIS)}.`), h('.klein.leise', 'Skins sehen nur anders aus, am Spiel ändern sie nichts. Spielt ihr zusammen, sieht jede Person auch die Skins der anderen.')), knopf),
      gruppe('ok', 'Deine Skins', 'Antippen zum An- und Ausziehen.', mein), gruppe('acorn', 'Zum Holen', 'Wer viel übt, bekommt sie von selbst.', frei), gruppe('lock', 'Noch im Schrank', 'Erst muss der Turm bei dir mitspielen.', rest)];
  };
  const L = [['Kuchen', IDK, kuchenSeite], ['Skins', IDS, skinSeite], ...[['Decken', 'd'], ['Effekte', 'e'], ['Titel', 't']].map(([t, a]) => [t, kennungen(a), () => monatsSeite(a, kennungen(a))])], tabs = L.map(([t, l], i) => { const b = btn('grau', [t, i !== tab && l.some(frisch) ? ico('star') : null], () => { audio.play('klick'); vitrine(app, i); }); b.classList.toggle('an', i === tab); return b; });
  const roll = h('.roll', L[tab][2]()), el = show(h('.scr.seite.vitrine', head('Vitrine', () => app.home(), acorns()), h('.tabs.viele', tabs), roll)); gesehen(L[tab][1]); return el;
}
/** Einzelnes Fach groß: Beschreibung, Weg dorthin oder Kauf */
function zeig(app, id, neu) {
  const p = store.p, da = hat(p, id), c = preis(p, id), z = da ? null : ziel(p, id), fehlt = c - p.acorns, sk = istSkin(id), V = von(id), pass = !da && imPass(id);
  const d = dialog(V.n, [h('.kgross', bild(id, da || c || V.mo || V.kap ? '' : '.schatten')), sk ? h('p.mitte.klein.leise', TOWERS[kurz(id)].name) : null, h('p.mitte', da || c || V.mo || V.kap ? V.d : wofuer(id)), !da && (sk && c || V.mo || V.kap) ? h('p.mitte.klein', wofuer(id)) : null, z && z[1] > 1 && !(sk && !c) ? h('.fort', sk ? h('b', 'Klasse') : null, h('.balken', h('i', { style: `width:${Math.min(1, z[0] / z[1]) * 100}%` })), h('b', `${num(Math.min(z[0], z[1]))} von ${num(z[1])}`)) : null, c && fehlt > 0 ? h('p.mitte.klein', `Dir ${fehlt === 1 ? 'fehlt' : 'fehlen'} noch ${eicheln(fehlt)}. Es gibt sie für Medaillen, Ränge, Erfolge und Missionen.`) : null],
    [btn('grau', 'Zurück', () => d.close()), pass ? btn('gruen', [ico('korb'), 'Zum Pass'], () => { d.close(); passSeite(app); }) : null, c ? btn('gelb', ['Kaufen', ico('acorn'), num(c)], () => { d.close(); if (kauf(app, id)) neu(); }, { disabled: fehlt > 0 }) : null].filter(Boolean), { cls: 'kdlg' });
}
/** Zeile für die Lerntafel eines Turms: Skin an- und ausziehen oder holen. neu() zeichnet die Tafel neu */
export function skinZeile(app, k, neu) {
  const p = store.p, id = 's.' + k, da = hat(p, id), an = !!(da && p.sk[k]), c = preis(p, id), n = stand(k).k;
  const b = da ? btn(an ? 'grau' : 'gelb', an ? 'Ausziehen' : 'Anziehen', () => { if (nimm(app, id, an ? 0 : 1)) neu(); }) : btn('gelb', [ico('acorn'), num(c)], async () => { if (await ask(`Skin „${SKINS[k].n}“ kaufen?`, `${TOWERS[k].name} bekommt ein neues Aussehen für ${eicheln(c)}. Mit Klasse ${SKINKLASSE} gibt es ihn auch so.`, 'Kaufen', 'Abbrechen', 'gelb') && kauf(app, id)) neu(); }, { disabled: p.acorns < c, 'aria-label': `Skin ${SKINS[k].n} für ${eicheln(c)} kaufen` });
  if (da) gesehen([id]); b.classList.add('mini'); return h('.card.skinz' + (an ? '.gold' : ''), hero(k, 0, 0, null, '', 1), h('.grow', h('h3', `Skin: ${SKINS[k].n}`), h('.klein', da ? SKINS[k].d : `Ab Klasse ${SKINKLASSE} geschenkt, jetzt Klasse ${n}. Oder für ${eicheln(c)}.`)), b);
}
