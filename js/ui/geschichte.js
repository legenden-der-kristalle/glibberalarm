// Oberfläche der Geschichte „Das große Mondfest“: Erzählfenster, Kapitelweg, Stufenfenster und der Abschluss einer Stufe. Texte und Regeln stehen in js/data/geschichte.js und js/data/stufen.js
import { h, ico, hero, glib, btn, num, dialog, ask, layer } from './dom.js';
import { show, head, acorns, mapPic } from './screens.js';
import { szene, szenenWeg } from './szenen.js';
import { weg, linie, bisStufe } from './pass.js';
import { fachBild, fachName } from './vitrine.js';
import { belohnung } from './tafel.js';
import { damageDialog } from './schaden.js';
import { eicheln } from './missionen.js';
import { store, hasTower } from '../app/store.js';
import { audio } from '../app/audio.js';
import { KAPITEL, VORSPANN, FRAGEN, ANZAHL, STUFENL, BOSS1, BOSS2, ZUGABE, ZUGABE_AB, TRUHEN, angaben, grad, aufgabe, eintrag, teil, sterne, zahl, kapSterne, alleSterne, kapFertig, offen, naechste, eichelnStufe, truhen } from '../data/geschichte.js';
import { TOWERS } from '../data/towers.js';
import { ENEMIES } from '../data/enemies.js';
import { MAPS } from '../data/maps.js';

/** Zeichen der zehn Zutaten, je Kapitel eine */
export const ZUTAT = ['mehl', 'milch', 'nuesse', 'salz', 'kakao', 'zucker', 'eis', 'zimt', 'mhonig', 'gaeste'];
const bits = id => store.p.ge.s[id] | 0, turm = k => TOWERS[k].name, istGlib = k => /^g\d+$/.test(k);
/** 'igel: Hallo|baer: Na?' → [['igel', 'Hallo'], …] */
const zerlege = t => t.split('|').map(p => { const i = p.indexOf(':'); return [p.slice(0, i), p.slice(i + 1).trim()]; });
const name = k => (k === 'brief' ? 'Ein Zettel' : istGlib(k) ? ENEMIES[+k.slice(1)].name : turm(k)), bild = (k, c = '') => (k === 'brief' ? ico('brief', c) : istGlib(k) ? glib(+k.slice(1), c) : hero(k, 0, 0, null, c));
const rede = ([k, t], klein) => (k === 'erz' ? h('p.erz', t) : h('.rede' + (k === 'brief' ? '.zettel' : istGlib(k) ? '.gl' : ''), klein ? bild(k) : null, h('.blase2', h('b', name(k)), t)));

// ---------- Erzählen ----------
/** Blättert durch Seiten: [{ bild(), titel, text: [Elemente] }]. Das Versprechen geht auf, wenn alles gelesen oder übersprungen ist */
export function erzaehlen(seiten, { ende = 'Weiter', zu = 'Überspringen' } = {}) {
  return new Promise(f => {
    let n = 0; const B = h('.erzbild'), T = h('.erztext', { 'aria-live': 'polite' }), P = h('.erzp', seiten.length > 1 ? seiten.map(() => h('i')) : null);
    const geh = d => { if (n + d < 0) return; if (n + d >= seiten.length) return el.close(); n += d; mal(); }, zur = btn('grau', ico('back'), () => geh(-1), { 'aria-label': 'Zurück' }), wei = btn('gruen', '', () => geh(1)), ueb = btn('grau', zu, () => el.close()); ueb.classList.add('mini', 'erzzu'); zur.classList.add('erzzur'); wei.classList.add('grow');
    const mal = () => { const s = seiten[n]; B.replaceChildren(s.bild()); T.replaceChildren(...[s.titel ? h('h2', s.titel) : null, ...s.text()].filter(Boolean)); T.scrollTop = 0; [...P.children].forEach((e, i) => e.classList.toggle('an', i <= n)); zur.style.visibility = n ? '' : 'hidden'; wei.textContent = n === seiten.length - 1 ? ende : 'Weiter'; ueb.style.visibility = n === seiten.length - 1 ? 'hidden' : ''; };
    const el = h('.erzaehl', { role: 'dialog', 'aria-modal': 'true' }, h('.erzk', P, ueb), B, h('.pap.erzrede', T, h('.row.erzb', zur, wei))); document.getElementById('ui').append(el); layer(el); const weg = el.close; el.close = () => { if (!el.isConnected) return; weg(); szenenWeg(); f(); }; B.onclick = () => { audio.play('klick'); geh(1); }; mal(); wei.focus({ preventScroll: true });
  });
}
const mitfrage = (app, t, ja) => (store.loadGame() ? ask(t, 'Dein laufendes Spiel wird dabei ersetzt. Unter „Spielstände“ kannst du es vorher sichern.', ja, 'Zurück', 'gruen') : Promise.resolve(true));
/** Der Vorspann: Woher kommen die Glibber, was wollen sie mit dem Kuchen und warum passen alle darauf auf? */
export async function vorspann(ende = 'Los geht’s!') { await erzaehlen(VORSPANN.map(V => ({ bild: () => szene(V.b), titel: V.n, text: () => [h('p', V.t)] })), { ende }); if (!store.p.ge.v['0']) { store.p.ge.v['0'] = 1; store.save(); } }
/** Szene am Anfang (v) oder Ende (n) eines Kapitels: die Karte als Bühne, davor alle, die auf der Seite sprechen */
export async function szeneVon(k, art) {
  const K = KAPITEL[k - 1], l = art === 'v' ? K.vor : K.nach;
  await erzaehlen(l.map((t, i) => { const r = zerlege(t), w = [...new Set(r.map(q => q[0]))].filter(q => q !== 'erz'); return { bild: () => h('.buehne', mapPic(K.m, 'bhg'), h('.bfig.n' + Math.min(4, w.length), w.map(q => bild(q, istGlib(q) ? 'gl' : q === 'brief' ? 'zettel' : '')))), titel: i ? '' : art === 'v' ? `Kapitel ${k}: ${K.n}` : `${K.z}: eingesammelt!`, text: () => r.map(q => rede(q)) }; }), { ende: art === 'v' ? 'Auf geht’s!' : 'Weiter' });
  if (!store.p.ge.v[k + art]) { store.p.ge.v[k + art] = 1; store.save(); }
}

// ---------- Kapitelweg ----------
const kAuf = k => k === 1 || kapFertig(store.p.ge, k - 1), kJetzt = () => { const n = naechste(store.p.ge); return n ? teil(n)[0] : KAPITEL.length; };
const fund = id => `${{ k: 'Kuchen', d: 'Decke', e: 'Platzeffekt', t: 'Titel' }[id[0]]} „${fachName(id)}“`;
const drei = (b, c = '') => h('.st3' + c, [1, 2, 4].map(q => ico(b & q ? 'star' : 'sternleer')));
/** Stand der Geschichte für den Knopf im Menü: [Text, Gibt es etwas Neues?] */
export const reiseStand = () => { const ge = store.p.ge, n = naechste(ge); return n ? (n === '1.1' ? 'Das große Mondfest' : `Kapitel ${teil(n)[0]}, Stufe ${teil(n)[1]}`) : `${alleSterne(ge)} von ${ANZAHL * 3} Sternen`; };
let alt = null, zuletzt = 0; // Aufpasser fürs Drehen des Handys; zuletzt angesehenes Kapitel
/** k = Kapitel (0 = das aktuelle), auf = Stufe, deren Fenster gleich aufgeht */
export function geschichte(app, k = 0, auf = '') {
  const ge = store.p.ge; k = k || (zuletzt && kAuf(zuletzt) ? zuletzt : kJetzt()); if (!kAuf(k)) k = kJetzt(); zuletzt = k; const K = KAPITEL[k - 1], n = kapSterne(ge, k), fertig = kapFertig(ge, k), L = K.stufen.map((s, i) => ({ s, j: i + 1, id: `${k}.${i + 1}` })), ziel = L.find(l => l.j !== ZUGABE && !(bits(l.id) & 1)), N = L.length;
  const rezept = h('.grezept', { role: 'tablist' }, KAPITEL.map((Q, i) => { const a = kAuf(i + 1), f = kapFertig(ge, i + 1); return h('button.gzut' + (f ? '.da' : '') + (a ? '' : '.zu') + (i + 1 === k ? '.an' : ''), { role: 'tab', 'aria-selected': i + 1 === k ? 'true' : 'false', title: a ? `Kapitel ${i + 1}: ${Q.n}` : 'Noch zu', 'aria-label': `Kapitel ${i + 1}: ${a ? Q.n : 'noch zu'}${f ? ', geschafft' : ''}`, onclick: () => { audio.play(a ? 'klick' : 'nein'); if (a) geschichte(app, i + 1); else app.toast(ico('lock'), `Kapitel ${i + 1} öffnet sich nach Kapitel ${i}.`, 2200); } }, ico(ZUTAT[i]), h('b', i + 1), f ? ico('ok', 'hak') : null); }));
  const truhe = TRUHEN.map(([z, e]) => h('span.gtr' + (n >= z ? '.auf' : ''), { style: `left:${z / (N * 3) * 100}%`, title: `${z} Sterne: ${eicheln(e)}` }, ico('truhe'), h('b', z))), mini = (a, t, f, i) => { const b = btn(a, [i ? ico(i) : null, t], f); b.classList.add('mini'); return b; };
  const seh = mini('blau', fertig ? 'Szenen' : 'Szene', async () => { await szeneVon(k, 'v'); if (fertig) await szeneVon(k, 'n'); }, 'play'), kopf = h('.card.pkopf.gkopf', h('.pkbild', ico(ZUTAT[k - 1])), h('.grow', h('.klein.leise', `Kapitel ${k} von ${KAPITEL.length} · Zutat: ${K.z}`), h('h2', K.n)), seh, h('.gbalken', h('.balken', h('i', { style: `width:${n / (N * 3) * 100}%` })), truhe), h('.klein.gst', h('b', `${n} von ${N * 3} Sternen`), ` · Truhen mit ${TRUHEN.map(q => q[1]).join(', ')} Goldeicheln`),
    h('.glohn', h('span.fb', fachBild(K.lohn)), h('.klein.grow', fertig ? ['Gefunden: ', h('b', fund(K.lohn)), `. Die Karte „${MAPS[K.m].name}“ ist offen.`] : ['Am Ende: ', h('b', fund(K.lohn)), ` für die Vitrine und die Karte „${MAPS[K.m].name}“ fürs freie Spiel.`])));
  const feld = h('.pweg.gweg'), roll = h('.roll.prolle.groll'), knoten = ({ s, j, id }, ort, spalten, reihen) => {
    const b = bits(id), o = offen(ge, id), [x, y] = ort(j), boss = j === BOSS1 || j === BOSS2, f = s.neu && !(b & 1) ? s.neu : '', zg = j === ZUGABE, inhalt = zg ? ico('zugabe') : boss ? glib(bossVon(id), 'boss') : h('b.gnr', j);
    return h('button.pst.gstn' + (b & 1 ? '.da' : '') + (ziel && ziel.id === id ? '.jetzt' : '') + (boss || zg ? '.gross' : '') + (o ? '' : '.zu'), { 'data-id': id, style: `left:${(x - 0.5) / spalten * 100}%;width:${100 / spalten}%;top:${(y - 0.5) / reihen * 100}%;height:${100 / reihen}%`, 'aria-label': `Stufe ${id}: ${s.n}${o ? `, ${zahl(b)} von 3 Sternen` : ', noch zu'}`, onclick: () => { audio.play(o ? 'klick' : 'nein'); if (o) stufe(app, id); else app.toast(ico('lock'), zg ? `Die Zugabe öffnet sich, wenn das Kapitel geschafft ist und du hier ${ZUGABE_AB} Sterne hast.` : 'Schaffe zuerst die Stufe davor.', 2600); } },
      h('.teller', inhalt, o ? null : ico('lock', 'schl'), f ? hero(f, 0, 0, null, 'neuf') : null, b & 8 ? ico('krone', 'kro') : null), o ? drei(b) : null, h('.pwas', s.n));
  };
  const lege = () => {
    const w = roll.clientWidth || innerWidth - 40, spalten = Math.max(3, Math.min(6, Math.floor(w / 112))); if (+feld.dataset.n === spalten) return; feld.dataset.n = spalten; const { ort, seg } = weg(spalten, N), reihen = Math.ceil(N / spalten), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${spalten * 100} ${reihen * 100}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    const bis = ziel ? ziel.j : N - 1 + (bits(`${k}.${ZUGABE}`) & 1); for (const [c, l] of [['rand', seg.flat()], ['sand', seg.flat()], ['geh', bis > 1 ? bisStufe(seg, bis) : null]]) if (l) { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', linie(l)); e.setAttribute('class', c); svg.append(e); } feld.replaceChildren(svg, ...L.map(l => knoten(l, ort, spalten, reihen))); feld.style.setProperty('--reihen', reihen);
  };
  roll.append(feld, ...(fertig ? [h('.card.gkr', ico('krone'), h('.grow.klein', h('b', 'Meisterlauf: '), 'Jede geschaffte Stufe gibt es noch einmal in knapp. Tippe sie an und hol dir die Krone.'), h('b.frei', `${L.filter(l => bits(l.id) & 8).length}/${N}`))] : []));
  const el = show(h('.scr.seite.passs.gesch', head('Geschichte', () => app.home(), h('.pill', { title: `${alleSterne(ge)} von ${STUFENL.length * 3} Sternen` }, ico('star'), alleSterne(ge)), acorns()), rezept, h('.pseite', kopf, roll))); el.style.setProperty('--gbild', `url(${new URL(`img/karte-${K.m}.webp`, document.baseURI).href})`); lege();
  { const q = ziel && feld.querySelector('.jetzt'); if (q && ziel.j > 3) { const a = q.getBoundingClientRect(), R = roll.getBoundingClientRect(); roll.scrollTop += a.top - R.top - (R.height - a.height) / 2; } }
  if (alt) removeEventListener('resize', alt); alt = () => { if (!el.isConnected) { removeEventListener('resize', alt); alt = null; return; } lege(); }; addEventListener('resize', alt);
  (async () => { const da = () => el.isConnected; if (!store.p.ge.v['0']) await vorspann('Weiter'); if (da() && fertig && !store.p.ge.v[k + 'n']) await szeneVon(k, 'n'); if (da() && !store.p.ge.v[k + 'v']) await szeneVon(k, 'v'); if (da() && auf) stufe(app, auf); })(); return el; // da: Wer die Seite inzwischen verlassen hat, soll nicht von der nächsten Szene eingeholt werden
}
/** der stärkste Glibber einer Stufe, für das Bild auf dem Weg */
const bossVon = id => { let m = 11; for (const l of angaben(id).runden) for (const g of l) if (g.t > m && g.t <= 16) m = g.t; return m; };

// ---------- Stufenfenster ----------
/** Was gilt in dieser Stufe? Zeichen und Text je Regel */
function regeln(D) {
  const l = [['cake', `${D.lives} Kuchenstücke`], ['coin', `${num(D.gold)} Gold`], ['clock', `${D.end} Runden`]];
  if (D.max) l.push(['house', `Höchstens ${D.max} Türme`]); if (D.hoch) l.push(['leaf', `Ausbau nur bis Stufe ${D.hoch}`]); if (D.mix === 0) l.push(['fuse', 'Ohne Mischen']); if (D.eilig) l.push(['fast2', 'Keine Pause zwischen den Runden']); if (D.gk > 1) l.push(['coin', 'Mehr Gold je Glibber']); if (D.gk < 1) l.push(['coin', 'Weniger Gold je Glibber']); if (D.speed > 1.02) l.push(['fast1', 'Schnellere Glibber']); if (D.dunkel) l.push(['nacht', 'Es ist dunkel']); if (D.vor.length) l.push(['gift', D.vor.length > 1 ? `${D.vor.length} Türme stehen schon da` : 'Ein Turm steht schon da']); return l;
}
const ziele = (D, b, neu = 0) => h('.ziele', [[1, 'Stufe gewinnen'], [2, `Höchstens ${Math.floor(D.lives / 2)} Stücke verloren`], [4, aufgabe(D.s, turm)]].map(([q, t], i) => h('.zst' + (b & q ? '.da' : ''), { style: neu ? `--i:${i}` : null }, ico(b & q ? 'star' : 'sternleer'), h('span', t))));
/** Fenster vor dem Start: Gespräch, Regeln, Ziele */
export function stufe(app, id) {
  const e = eintrag(id), [k, j] = teil(id), b = bits(id), D = angaben(id), rest = eichelnStufe(id, 7) - eichelnStufe(id, b & 7), meister = (b & 1) && kapFertig(store.p.ge, k), f = e.neu;
  const los = async kr => { if (!(await mitfrage(app, 'Stufe beginnen?', 'Los'))) return; if (!d.isConnected) return; d.close(); app.stufe(id, kr); };
  const d = dialog(`${j === ZUGABE ? '' : id + ' '}${e.n}`, [h('.stoben', h('.stkarte', mapPic(e.m, 'mini'), h('.klein', MAPS[e.m].name)), h('.reden', zerlege(e.t).map(q => rede(q, 1)))),
    h('.chips.regeln', regeln(D).map(([i, t]) => h('span.chip', ico(i), t)), D.nur ? h('span.chip.nur', 'Nur diese Türme:', D.nur.map(q => hero(q))) : null),
    f && !(b & 1) ? h('.card.freund', hero(f), h('.klein', h('b', `${turm(f)} hilft ab jetzt mit.`), hasTower(f) ? '' : ` Im freien Spiel gibt es diesen Turm ab Rang ${TOWERS[f].rank}.`)) : null, ziele(D, b),
    rest || !(b & 1) ? h('p.mitte.klein.lohnz', rest ? ['Mit allen drei Sternen: ', h('b', `+${eicheln(rest)}`), ico('acorn')] : 'Jede neue Stufe bringt Erfahrung und Beeren.') : null, b & 8 ? h('p.mitte.klein', ico('krone', 'klk'), ' Meisterlauf geschafft') : null],
  [btn('grau', ico('back'), () => d.close(), { 'aria-label': 'Zurück' }), meister ? btn('gelb', [ico('krone'), 'Meisterlauf'], async () => { const M = angaben(id, 1); if (await ask('Meisterlauf', `Dieselbe Stufe, nur knapp: ${M.lives} statt ${D.lives} Kuchenstücke, ${num(M.gold)} statt ${num(D.gold)} Gold, teurere Türme, schnellere Glibber und zähere Bosse.${b & 8 ? '' : ' Dafür gibt es eine Krone und eine Goldeichel.'}`, 'Wagen', 'Zurück', 'gelb')) los(1); }) : null, btn('gruen', [ico('play'), 'Los!'], () => los(0))].filter(Boolean), { cls: 'stdlg' }); return d;
}

// ---------- Abschluss ----------
/** Fenster am Ende einer Stufe. rw = was winStufe() gutgeschrieben hat, wieder = nur noch einmal zeigen */
export function stufenEnde(ses, { won, wieder, rw, zaehlt }) {
  const S = ses.S, D = grad(S), id = S.kap, [k, j] = teil(id), K = KAPITEL[k - 1], e = eintrag(id), app = ses.app, ge = store.p.ge, b = won ? sterne(S) : 0, go = f => () => { d.close(); f(); }; let T = { el: null, los() {}, fertig() {} }; try { T = belohnung(ses.beute, { verloren: !won }); } catch (x) { console.error(x); }
  const nach = naechste(ge), weiter = won && j !== ZUGABE && j < BOSS2 ? `${k}.${j + 1}` : '', kap = rw && rw.kap, f = weiter && eintrag(weiter).neu, n1 = kapSterne(ge, k), n0 = rw && !rw.again ? n1 - zahl(rw.neu) + zahl(rw.alt) : n1, auf = TRUHEN.filter(([z]) => n0 < z && n1 >= z), zg = kapFertig(ge, k) && n1 >= ZUGABE_AB && !(kap ? 0 : kapFertig(ge, k) && n0 >= ZUGABE_AB);
  const body = [won ? [h('.stgross' + (zaehlt ? '.neu' : ''), [1, 2, 4].map((q, i) => h('span', { style: `--i:${i}` }, ico(b & q ? 'star' : 'sternleer'))), S.kr ? h('span', { style: '--i:3' }, ico('krone')) : null), ziele(D, b)] : h('.row.endkopf', glib(ENEMIES.findIndex(E => E.key === 'W'), 'medgross'), h('.grow', h('p', `Die Glibber haben den Kuchen in Runde ${S.round} von ${D.end} verputzt.`), h('p.klein', tipp(id, ses)))),
    won && (wieder || (rw && rw.again)) ? h('p.mitte.klein', 'Die Belohnung für dieses Spiel hast du schon bekommen.') : null,
    kap ? h('.card.glohn.gfertig', ico(ZUTAT[k - 1]), h('.grow', h('h3', `Kapitel ${k} geschafft!`), h('.klein', `${K.z} eingesammelt. Dazu ${fund(K.lohn)} für die Vitrine und die Karte „${MAPS[K.m].name}“ fürs freie Spiel.`))) : null,
    auf.length || zg ? h('.chips.mittig', auf.map(([z, a]) => h('span.chip', ico('truhe'), `Truhe für ${z} Sterne: +${a}`)), zg ? h('span.chip', ico('zugabe'), 'Die Zugabe ist offen!') : null) : null,
    f && rw && !(rw.alt & 1) ? h('.card.freund', hero(f), h('.klein', h('b', `${turm(f)} wartet schon.`), ' Ab der nächsten Stufe gehört dieser Turm zur Mannschaft.')) : null, T.el,
    (() => { const q = btn('blau', [ico('chart'), 'Schadensanalyse'], () => damageDialog(ses, 1)); q.classList.add('mini'); return h('.row.mitte.endzahl', q); })()];
  const bs = [btn('grau', ico('back'), go(() => app.geschichte(k)), { 'aria-label': 'Zurück zum Weg' })]; if (!won && ses.cp && D.lives > 1) bs.push(btn('blau', 'Runde wiederholen', go(() => app.resume(JSON.parse(ses.cp), ses.me)))); bs.push(btn(won ? 'gelb' : 'gruen', 'Noch einmal', go(() => app.stufe(id, S.kr))));
  if (won && !S.kr) { if (kap) bs.push(btn('gruen', [ico('play'), 'Wie geht es weiter?'], go(async () => { await szeneVon(k, 'n'); app.geschichte(Math.min(KAPITEL.length, k + 1)); }))); else if (weiter) bs.push(btn('gruen', [ico('play'), 'Nächste Stufe'], go(() => app.geschichte(k, weiter)))); else if (nach) bs.push(btn('gruen', [ico('play'), 'Weiter'], go(() => app.geschichte(teil(nach)[0], nach)))); }
  const d = dialog(won ? (S.kr ? 'Meisterlauf geschafft!' : `${id} geschafft!`) : e.n + ' – verglibbert!', body, bs, { fest: 1, cls: 'enddlg' }); if (zaehlt) { d.addEventListener('pointerdown', T.fertig, { capture: true, once: true }); T.los(); } return d;
}
/** ein Hinweis nach dem Verlieren */
function tipp(id, ses) {
  const S = ses.S, D = grad(S), e = eintrag(id), P = S.pl[0]; if (e.neu && !P.ar.includes(e.neu)) return `Tipp: Nimm ${turm(e.neu)} dazu. Diese Stufe ist wie dafür gemacht.`; if (P.gold > D.gold * 0.4 && P.gold > 400) return `Tipp: Du hattest noch ${num(P.gold)} Gold. Gib es vor der nächsten Runde aus.`;
  if (D.mix !== 0 && !P.fus && teil(id)[0] > 2) return 'Tipp: Misch zwei Türme. Zusammen sind sie viel stärker als jeder für sich.'; if (ses.cp) return 'Tipp: „Runde wiederholen“ bringt dich an den Anfang der letzten Runde zurück, mit allen Türmen.'; return 'Tipp: Wenige, gut ausgebaute Türme an einer Kurve schaffen oft mehr als viele kleine.';
}

// ---------- Waldbuch ----------
export function buchSeite(app) {
  const ge = store.p.ge, z = (i, t, d, f) => h('button.card.row.gszene', { onclick: () => { audio.play('klick'); f(); } }, ico(i), h('.grow', h('h3', t), h('.klein', d)), ico('play', 'pf')), da = KAPITEL.map((K, i) => i + 1).filter(k => ge.v[k + 'v']);
  return h('div', h('.liste', z('cake', 'Wie alles begann', 'Woher die Glibber kommen, was sie mit dem Kuchen wollen und warum ihn alle beschützen.', () => vorspann('Zurück zum Waldbuch')), da.map(k => { const K = KAPITEL[k - 1]; return z(ZUTAT[k - 1], `Kapitel ${k}: ${K.n}`, ge.v[k + 'n'] ? 'Geschafft! Anfang und Ende noch einmal ansehen.' : 'Den Anfang noch einmal ansehen.', async () => { await szeneVon(k, 'v'); if (ge.v[k + 'n']) await szeneVon(k, 'n'); }); })),
    h('h2.zwi', 'Fragen an Huberta'), h('.liste', FRAGEN.map(([t, a, p, ab]) => { const zu = ab && !(bits(ab) & 1); return h('.card.frage', p[0] === 'i' ? ico(p.slice(2)) : p[0] === 'g' ? glib(+p.slice(2)) : hero(p.slice(2)), h('.grow', h('h3', t), h('.klein', zu ? `Das verrät Huberta erst, wenn du Stufe ${ab} der Geschichte geschafft hast.` : a))); })),
    h('h2.zwi', 'Die Geschichte spielen'), h('.liste', [['brief', 'Das große Mondfest', `Zehn Kapitel mit je zehn Stufen und einer Zugabe, zusammen ${ANZAHL}. Jede Stufe ist ein kurzes Spiel mit eigenen Regeln. Neue Türme helfen hier schon mit, bevor du den Rang dafür hast.`], ['stern3', 'Drei Sterne je Stufe', `Einen fürs Gewinnen, einen, wenn mindestens der halbe Kuchen heil bleibt, und einen für die Aufgabe. Alle drei bringen eine Goldeichel, Bosse geben mehr.`], ['truhe', 'Truhen', `In jedem Kapitel öffnen sich Truhen bei ${TRUHEN.map(q => q[0]).join(', ')} Sternen. Darin sind zusammen ${truhen(33)} Goldeicheln.`], ['zugabe', 'Zugabe', `Die elfte Stufe öffnet sich, wenn das Kapitel geschafft ist und du darin ${ZUGABE_AB} Sterne hast.`], ['krone', 'Meisterlauf', 'Ist ein Kapitel geschafft, kannst du jede Stufe daraus noch einmal in knapp spielen: wenig Kuchen, weniger Gold, schnellere Glibber. Dafür gibt es eine Krone.'], ['vitrine', 'Fundstücke und Karten', 'Am Ende jedes Kapitels liegt ein Fundstück für die Vitrine, das es nur hier gibt. Außerdem öffnet sich eine neue Karte fürs freie Spiel, auch wenn dein Rang dafür noch nicht reicht.'], ['mission', 'Missionen', 'Runden, Glibber und Mischungen aus der Geschichte zählen für deine Aufträge mit. Nur Aufträge, in denen du ein Spiel gewinnen sollst, brauchen ein freies Spiel.']].map(([i, t, d]) => h('.card', ico(i), h('.grow', h('h3', t), h('.klein', d))))),
    h('.row.mitte', { style: 'margin:12px 0' }, btn('gruen', [ico('wagen'), 'Zur Geschichte'], () => app.geschichte())));
}
