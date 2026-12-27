// Turmschule: Seite im Baumhaus, Lerntafel je Turm und die Anzeige des Gelernten an anderen Stellen
import { h, clear, ico, hero, heroBald, nachArt, btn, num, dialog, ask } from './dom.js';
import { store, hasTower, stand, lernbar, lernen, verlernen } from '../app/store.js';
import { TOWERS } from '../data/towers.js';
import { SCHULE, STUFEN, ALLES, punkte, meister, grossmeister, offen } from '../data/schule.js';
import { audio } from '../app/audio.js';
import { skinZeile } from './vitrine.js';

const pips = (l, m) => h('.stf', Array.from({ length: m }, (_, i) => h('i' + (i < l ? '.an' : ''))));
/** Name der Klasse; ganz am Anfang noch keine */
export const klassenName = n => (n ? 'Klasse ' + n : 'Vorschule');
const lp = n => `${n} ${n === 1 ? 'Lernpunkt' : 'Lernpunkte'} frei`;
const leiste = s => h('.balken', { title: s.need > 0 ? `Übung: ${num(s.have)} von ${num(s.need)}` : 'Höchste Klasse' }, h('i', { style: `width:${s.f * 100}%` }));
/** was eine Turmart gelernt hat, als ein Satz je Lektion; leer, wenn nichts */
export const gelernt = (k, lk) => (lk && SCHULE[k] ? SCHULE[k].map((L, i) => (lk[i] ? L.d(lk[i]) : '')).filter(Boolean) : []);

/** Inhalt des Reiters; neu() zeichnet die ganze Seite neu */
export function schulSeite(app, neu) {
  const karte = k => {
    const T = TOWERS[k], ok = hasTower(k), s = stand(k), m = meister(s.lk), P = SCHULE[k];
    return h('button.card.schul' + (ok ? m ? '.gold' : '' : '.aus'), { 'aria-label': T.name, onclick: () => { audio.play(ok ? 'klick' : 'nein'); if (ok) tafel(app, k, neu); } }, heroBald(k, 0, 0, null, '', store.p.sk[k]),
      h('.grow', h('.row', { style: 'gap:6px' }, h('h3.grow', { style: 'margin:0' }, T.name), ok && s.frei > 0 ? h('b.frei', { title: lp(s.frei) }, '+' + s.frei) : null),
        ok ? [h('.klein', [grossmeister(s.lk) ? 'Großmeister' : m ? 'Meister' : '', klassenName(s.k), s.need > 0 ? `Übung ${num(s.have)} von ${num(s.need)}` : ''].filter(Boolean).join(' · ')), leiste(s), h('.row.lekt', P.map((L, i) => (i < 4 || m ? pips(s.lk[i], STUFEN[i]) : null)))] : h('.klein', 'Ab Rang ' + T.rank)));
  };
  return h('div', h('p', { style: 'color:#fff6df' }, 'Türme üben, wenn sie mitspielen: Jede geschaffte Runde zählt, und je besser ausgebaut, desto mehr. Jede neue Klasse bringt einen Lernpunkt. Nach der Meisterprüfung geht es in der Oberstufe weiter bis zum Großmeister. Was ein Turm hier lernt, kann er ab dem nächsten Spiel für immer.'), nachArt(hasTower, karte));
}

/** Lerntafel eines Turms */
export function tafel(app, k, neu) {
  const T = TOWERS[k], P = SCHULE[k], box = h('.schultafel'); let anders = 0;
  const draw = () => {
    const s = stand(k), voll = punkte(s.lk) === ALLES;
    clear(box).append(
      h('.row.kopfz', hero(k, meister(s.lk) ? 4 : 0, 0, null, 'fz', store.p.sk[k]), h('.grow', h('.row.namez', h('h2.grow', T.name), h('b' + (s.frei > 0 ? '.frei' : '.nix'), voll ? 'Alles gelernt!' : s.frei > 0 ? lp(s.frei) : 'Kein Lernpunkt frei')), leiste(s), h('.klein', klassenName(s.k) + (s.need > 0 ? `, noch ${num(s.need - s.have)} ${s.need - s.have === 1 ? 'Übungspunkt' : 'Übungspunkte'} bis Klasse ${s.k + 1}` : ', höher geht es nicht')))),
      skinZeile(app, k, () => { anders = 1; draw(); }),
      ...[[0, 4, 'Grundschule'], [4, 7, meister(s.lk) ? 'Oberstufe' : 'Oberstufe: ab der Meisterprüfung']].map(([von, bis, teil]) => [h('h3.stufent', teil), h('.lektionen', P.slice(von, bis).map((L, j) => {
        const i = von + j, l = s.lk[i], max = STUFEN[i], fertig = l >= max, zu = !fertig && !offen(s.lk, i), pr = i === 3 ? ['Meisterprüfung', 'Erst alle drei Lektionen ganz lernen'] : i === 6 ? ['Großmeister', 'Erst beide Lektionen der Oberstufe ganz lernen'] : ['', 'Die Oberstufe öffnet sich nach der Meisterprüfung'], b = btn(fertig ? 'grau' : 'gelb', fertig ? ico('ok') : zu ? ico('lock') : 'Lernen', () => { if (lernen(k, i)) { anders = 1; audio.play('ausbau'); app.awards(); draw(); } }, { disabled: !lernbar(k, i), 'aria-label': `${L.n} lernen`, title: zu ? pr[1] : null });
        b.classList.add('mini'); return h('.card.perk' + (fertig ? '.gold' : zu ? '.zu' : ''), h('.grow', h('.row.wrap', { style: 'gap:0 7px' }, h('h3', { style: 'margin:0' }, pr[0] ? ico(i === 3 ? 'hut' : 'cup') : null, L.n), pips(l, max)), h('.klein', { style: 'margin-top:2px' }, pr[0] ? [h('b', pr[0] + ': '), L.d(1)] : l ? [L.d(l), fertig ? null : [h('br'), h('span.leise', 'Danach: ' + L.d(l + 1))]] : L.d(1))), b);
      }))]).flat());
    weg.disabled = !punkte(s.lk);
  };
  const weg = btn('grau', 'Neu verteilen', async () => { if (await ask('Neu verteilen?', `${T.name} vergisst alle Lektionen und bekommt die Lernpunkte zurück. Klasse und Übung bleiben.`, 'Neu verteilen', 'Abbrechen', 'gelb')) { verlernen(k); anders = 1; draw(); } });
  draw(); const d = dialog('', box, [weg, btn('gelb', 'Fertig', () => d.close())], { cls: 'schuldlg', zu: () => { if (anders && neu) neu(); } }); d.querySelector('.dlg').setAttribute('aria-label', T.name); return d;
}
