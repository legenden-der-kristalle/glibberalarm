// Picknick-Pass: Seite im Menü, Zeilen und Meldungen. Gerechnet wird in js/app/pass.js, gutgeschrieben in js/app/passlohn.js
import { h, ico, btn, num, dialog, hero, pic } from './dom.js';
import { STUFE, STUFEN, LOHN, ANFANG, RUNDE, KORB, SIEG, MISSION, JE_TAG, VORAB } from '../data/pass.js';
import { ding, KUCHEN } from '../data/vitrine.js';
import { TOWERS } from '../data/towers.js';
import { DIFFS } from '../data/rounds.js';
import { store } from '../app/store.js';
import { stand, laeuft, bezahlt, stempel } from '../app/pass.js';
import { heftTurm } from '../app/passlohn.js';
import { hat, liste } from '../app/vitrine.js';
import { erfahrung } from '../app/missionen.js';
import { jetzt, monat, monatsName, beginn, bis, MONATSNAMEN } from '../app/kalender.js';
import { audio } from '../app/audio.js';
import { show, head, acorns } from './screens.js';

export const beeren = n => `${num(n)} ${n === 1 ? 'Beere' : 'Beeren'}`;
const eicheln = n => `${num(n)} ${n === 1 ? 'Goldeichel' : 'Goldeicheln'}`;
/** was die Bremse gerade zurückhält, freundlich gesagt */
export const reift = s => (s.reift > 0 ? `${beeren(s.reift)} ${s.reift === 1 ? 'reift' : 'reifen'} noch` : '');
/** Monat, um den es gerade geht: der laufende, vor der ersten Saison deren Monat als Vorschau */
const aktuell = () => (laeuft(monat()) ? monat() : ANFANG);
/** Balken der laufenden Stufe: reife Beeren kräftig, reifende dahinter blass */
export const passbalken = s => h('.balken.beer', { role: 'progressbar', 'aria-valuenow': s.rest, 'aria-valuemax': STUFE, 'aria-label': `Beeren bis Stufe ${Math.min(STUFEN, s.st + 1)}` }, h('i', { style: `width:${s.f * 100}%` }), s.reift && !s.voll ? h('i.reift', { style: `width:${Math.min(1 - s.f, s.reift / STUFE) * 100}%` }) : null);
/** eine Zeile mit dem Stand des Passes, hin = was beim Antippen geschieht */
export function passzeile(hin = null) {
  const mo = aktuell(), an = laeuft(monat()), s = stand(store.p, mo), r = reift(s), at = hin ? { onclick: () => { audio.play('klick'); hin(); } } : null;
  return h((hin ? 'button' : 'div') + '.card.passz', at, ico('korb'), h('.grow', h('h3', `Picknick-Pass ${monatsName(mo)}`), an ? passbalken(s) : null, h('.klein', !an ? `Der erste Pass startet in ${bis(beginn(ANFANG))}.` : s.voll ? 'Geschafft!' : `${num(s.rest)} von ${STUFE} Beeren bis Stufe ${s.st + 1}`, r && !s.voll ? ` · ${r}` : '')), an ? h('b.frei', { title: `Stufe ${s.st} von ${STUFEN}` }, `${s.st}/${STUFEN}`) : null);
}

// ---------- Belohnungen in Bild und Wort ----------
const ART = { titel: 'Titel', decke: 'Picknickdecke', effekt: 'Platzeffekt', kuchen: 'Kuchen' }, BILD = { titel: 'schleife', decke: 'decke', effekt: 'puff', kuchen: 'cake' };
/** Name eines Dings aus der Vitrine */
const dingName = (art, id) => (art === 'kuchen' && KUCHEN[id.slice(2)] ? KUCHEN[id.slice(2)].n : '');
const dingBild = (art, id, c = '') => (art === 'kuchen' && KUCHEN[id.slice(2)] ? pic('k:' + id.slice(2), c) : ico(BILD[art], c));
/** Was gibt es auf Stufe k im Monat mo? { b: Bild, kurz, titel, text } */
function lohnVon(mo, k) {
  const [art, n] = LOHN[k], p = store.p; if (art === 'eich') return { b: () => ico('acorn'), n: n > 1 ? n : '', kurz: eicheln(n), titel: eicheln(n), text: 'Für das Baumhaus oder die Vitrine.' };
  if (art === 'xp') { const x = num(erfahrung('d')); return { b: () => ico('star'), kurz: `+${x} Erfahrung`, titel: `+${x} Erfahrung`, text: 'So viel wie für eine Tagesmission. Mit deinem Rang wird es mehr.' }; }
  if (art === 'ueb') { const t = heftTurm(); return { b: () => ico('heft'), kurz: 'Übungsheft', titel: 'Übungsheft', text: `${n} Übung für den Turm, der bei dir am wenigsten geübt hat. Gerade wäre das ${TOWERS[t].name}.`, turm: t }; }
  const id = ding(mo, art), name = dingName(art, id), da = hat(p, id) && !bezahlt(p, mo, k); return { b: c => dingBild(art, id, c), kurz: name || ART[art], titel: name || ART[art] + ' des Monats', art: ART[art] + ' des Monats', text: da ? `Hast du schon. Dafür gibt es +${num(erfahrung('d'))} Erfahrung.` : 'Kommt in deine Vitrine und bleibt für immer.', gross: 1 };
}
/** Meldung für alles, was gerade gutgeschrieben wurde: [Bild, Überschrift, Text]. l kommt aus passlohn.js */
export function passMeldung(l) {
  const eich = l.reduce((s, r) => s + r.eich, 0), xp = l.reduce((s, r) => s + r.xp, 0), hefte = [...new Set(l.filter(r => r.turm).map(r => r.turm))], ding = l.filter(r => r.id && !r.xp), rang = l.flatMap(r => r.up), mos = [...new Set(l.map(r => r.mo))], a = l[0].k, b = l[l.length - 1].k;
  const teile = [...ding.map(r => (dingName(r.art, r.id) ? `${ART[r.art]} „${dingName(r.art, r.id)}“` : ART[r.art] + ' des Monats')), eich ? '+' + eicheln(eich) : '', xp ? `+${num(xp)} Erfahrung` : '', hefte.length ? `Übung für ${liste(hefte.map(t => TOWERS[t].short))}` : '', rang.length ? `neuer Rang ${rang[rang.length - 1].r}` : ''].filter(Boolean), alt = mos.length === 1 && mos[0] !== monat() ? ` ${monatsName(mos[0])}` : '';
  return [ding.length ? dingBild(ding[ding.length - 1].art, ding[ding.length - 1].id) : ico('korb'), b === STUFEN && mos.length === 1 ? `Picknick-Pass${alt} geschafft!` : `Picknick-Pass${alt}: ${mos.length > 1 ? 'neue Stufen' : l.length > 1 ? `Stufen ${a} bis ${b}` : `Stufe ${a}`}`, teile.join(', ').replace(/, ([^,]*)$/, ' und $1') + '.'];
}
/** kleine Bilder der Belohnungen für die Tafel am Spielende */
export const lohnChips = l => l.map(r => h('.chip', r.turm ? hero(r.turm) : r.id && !r.xp ? dingBild(r.art, r.id) : ico(r.eich ? 'acorn' : 'star'), h('span', r.turm ? '+' + num(r.n) : r.id && !r.xp ? dingName(r.art, r.id) || ART[r.art] : '+' + num(r.eich || r.xp))));

// ---------- Neues und Feier ----------
/** laufende Nummer für „schon gesehen“: Monat und ausgezahlte Stufe */
const nr = (mo, st) => (+mo.slice(0, 4) * 12 + +mo.slice(5)) * 100 + st, hoechste = mo => { let k = 0; while (k < STUFEN && bezahlt(store.p, mo, k + 1)) k++; return k; };
export const passNeu = () => (laeuft(monat()) ? nr(monat(), hoechste(monat())) : 1) > (store.p.seen.pass || 0);
const gesehen = () => { if (!passNeu()) return; store.p.seen.pass = laeuft(monat()) ? nr(monat(), hoechste(monat())) : 1; store.save(); };
/** Knopf im Hauptmenü */
export function passKnopf(app) {
  const an = laeuft(monat()), b = btn('gelb', [ico('korb'), h('span', h('span.lang', 'Picknick-'), 'Pass'), h('span.pstand' + (an ? '' : '.vor'), an ? `${stand(store.p).st}/${STUFEN}` : `in ${bis(beginn(ANFANG))}`)], () => passSeite(app)); b.classList.add('passk'); if (passNeu()) b.append(ico('star', 'merk')); return b;
}
const bildStempel = (mo, c = '') => h('.stempel' + c, { title: `Picknick-Pass ${monatsName(mo, 1)} geschafft` }, ico('korb'), h('b', MONATSNAMEN[+mo.slice(5) - 1].slice(0, 3)), h('i', mo.slice(0, 4)));
/** wartet eine Feier? */
export const feierOffen = () => stempel(store.p).some(m => !store.p.seen['st.' + m]);
/** Pass geschafft: eine kleine Feier im Menü, einmal je Monat. Liefert, ob gefeiert wird */
export function feiern(app, text = '') {
  const p = store.p, mo = stempel(p).find(m => !p.seen['st.' + m]); if (!mo) return false; for (const m of stempel(p)) p.seen['st.' + m] = 1; store.save(); audio.play('gewonnen', 0.8); const id = ding(mo, 'kuchen'), L = lohnVon(mo, STUFEN);
  const d = dialog('Pass geschafft!', [h('.feier', Array.from({ length: 18 }, (_, i) => h('i.konf', { style: `left:${(i * 37 + 9) % 100}%;background:${['#e0525a', '#ffc83d', '#7cc04e', '#4aa3d8', '#a988dd'][i % 5]};animation-delay:${(i * 7 % 10) / 14}s` })), h('.kgross', dingBild('kuchen', id)), bildStempel(mo, '.drauf')), h('p.mitte', `Alle ${STUFEN} Stufen im ${monatsName(mo)}, das war ein Picknick! ${dingName('kuchen', id) ? `Der Kuchen „${L.titel}“ steht` : 'Der Kuchen des Monats steht'} in deiner Vitrine, und der Stempel klebt in deinem Pass.`), text ? h('p.mitte.klein', 'Eben dazugekommen: ' + text) : null], [btn('grau', 'Weiter', () => d.close()), btn('gelb', 'Zum Pass', () => { d.close(); passSeite(app); })], { cls: 'kdlg' }); return true;
}

// ---------- So bekommst du Beeren ----------
export function beerenDialog() {
  const z = (i, t, n) => h('.bwoher', ico(i), h('span.grow', t), h('b.bplus', n, ico('beere'))), t = jetzt(), an = laeuft(monat());
  const d = dialog('So bekommst du Beeren', [h('.col.bwege', z('clock', 'Jede geschaffte Runde. In langen Runden zu zweit sind es ' + RUNDE[1] + '.', '+' + RUNDE[0]), h('.bwoher', ico('korb'), h('.grow', 'Picknickkorb nach diesen Runden:', h('.btab', Object.entries(KORB).map(([r, n]) => h('span', 'Runde ' + r, h('b', '+' + n)))))), h('.bwoher', ico('cake'), h('.grow', 'Ein gewonnenes Spiel:', h('.btab', Object.entries(SIEG).map(([k, n]) => h('span', DIFFS[k].name, h('b', '+' + n)))))), z('mission', 'Tagesmission', '+' + MISSION.d), z('mission', 'Wochenmission', '+' + MISSION.w)),
    h('p.klein', `Damit der Pass den ganzen Monat Spaß macht, zählen aus Spielen am 1. bis zu ${num(JE_TAG * (1 + VORAB))} Beeren und jeden Tag ${JE_TAG} mehr${an ? `, heute sind es ${num(JE_TAG * (t.getDate() + VORAB))}` : ''}. Sammelst du mehr, reifen die übrigen und zählen an den nächsten Tagen von selbst. Beeren aus Missionen zählen immer sofort.`)], [btn('gelb', 'Alles klar', () => d.close())], { cls: 'schuldlg' });
}

// ---------- Die Seite ----------
/** Verlauf des Weges: Mittelpunkte der Felder, in jeder zweiten Reihe rückwärts, an den Rändern eine Kehre. Einheit = ein Feld */
function weg(spalten) {
  const ort = k => { const r = Math.floor((k - 1) / spalten), c = (k - 1) % spalten; return [(r % 2 ? spalten - 1 - c : c) + 0.5, r + 0.5]; }, seg = [];
  for (let k = 1; k < STUFEN; k++) { const [x, y] = ort(k), [X, Y] = ort(k + 1); if (y === Y) seg.push([[x, y], [X, Y]]); else { const s = x > spalten / 2 ? 0.52 : -0.52, l = []; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t; l.push([x + 3 * u * t * s, y + 3 * u * t * t + t * t * t]); } seg.push(l); } } return { ort, seg };
}
const linie = l => 'M' + l.map(q => `${(q[0] * 100).toFixed(1)} ${(q[1] * 100).toFixed(1)}`).join('L');
/** Punkte bis Stufe w (mit Bruchteil) */
const bisStufe = (seg, w) => { const l = [seg[0][0]]; seg.forEach((g, i) => { const f = w - 1 - i; if (f <= 0) return; if (f >= 1) { l.push(...g.slice(1)); return; } const n = f * (g.length - 1), a = Math.floor(n); l.push(...g.slice(1, a + 1)); const p = g[a], q = g[a + 1]; l.push([p[0] + (q[0] - p[0]) * (n - a), p[1] + (q[1] - p[1]) * (n - a)]); }); return l; };
let zuletzt = null; // offene Seite, damit sie beim Drehen des Handys neu gelegt wird
export function passSeite(app) {
  const p = store.p, mo = aktuell(), an = laeuft(monat()), s = stand(p, mo), da = k => an && s.st >= k, ziel = Math.min(STUFEN, s.st + 1), r = reift(s), feld = h('.pweg'), roll = h('.roll.prolle'), fertig = stempel(p), jahr = (an ? mo : ANFANG).slice(0, 4);
  const lege = () => {
    const w = roll.clientWidth || innerWidth - 40, spalten = Math.max(3, Math.min(6, Math.floor(w / 116))), { ort, seg } = weg(spalten), reihen = Math.ceil(STUFEN / spalten), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); if (+feld.dataset.n === spalten) return; feld.dataset.n = spalten;
    svg.setAttribute('viewBox', `0 0 ${spalten * 100} ${reihen * 100}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    for (const [k, l] of [['rand', seg.flat()], ['sand', seg.flat()], ['geh', an && s.st ? bisStufe(seg, s.st + (s.voll ? 0 : s.f)) : null]]) if (l) { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', linie(l)); e.setAttribute('class', k); svg.append(e); }
    feld.replaceChildren(svg, ...Array.from({ length: STUFEN }, (_, i) => { const k = i + 1, L = lohnVon(mo, k), [x, y] = ort(k); return h('button.pst' + (da(k) ? '.da' : '') + (an && k === ziel && !s.voll ? '.jetzt' : '') + (L.gross ? '.gross' : ''), { 'data-k': k, style: `left:${(x - 0.5) / spalten * 100}%;width:${100 / spalten}%;top:${(y - 0.5) / reihen * 100}%;height:${100 / reihen}%`, 'aria-label': `Stufe ${k}: ${L.titel}${da(k) ? ', erhalten' : ''}`, onclick: () => { audio.play('klick'); zeig(k); } }, h('.teller', L.b(), L.n ? h('b.mal', L.n) : null, da(k) ? ico('ok', 'hak') : null), h('.pnr', k), h('.pwas', L.kurz)); }));
    feld.style.setProperty('--reihen', reihen);
  };
  const zeig = k => { const L = lohnVon(mo, k), d = dialog(`Stufe ${k}`, [h('.kgross.pgross', L.turm ? hero(L.turm) : L.b()), L.art ? h('p.mitte.klein.leise', L.art) : null, h('h3.mitte', L.titel), h('p.mitte', da(k) ? 'Hast du bekommen.' : L.text), da(k) || !an ? null : h('p.mitte.klein.leise', `Noch ${beeren(Math.max(1, k * STUFE - s.zaehlt))}${s.reift ? `, ${r}` : ''}.`)], [btn('grau', 'Zurück', () => d.close())], { cls: 'kdlg' }); };
  const kopf = h('.card.pkopf', h('.pkbild', dingBild('kuchen', ding(mo, 'kuchen'))), h('.grow', h('.row.pkz', h('h2.grow', monatsName(mo, 1)), an ? h('b.frei', `Stufe ${s.st}`) : null), an ? passbalken(s) : null,
    h('.klein', !an ? h('b', `Der erste Pass startet in ${bis(beginn(ANFANG))}.`) : s.voll ? 'Geschafft! Der Kuchen gehört dir.' : [`${num(s.rest)} von ${STUFE} Beeren bis Stufe ${ziel}`, r ? h('b.preift', r) : null]), h('.klein.leise', an ? `noch ${bis(beginn(mo, 1))} · alles kostenlos` : 'Alles kostenlos. Sieh dir schon an, was es gibt.')), (() => { const b = btn('blau', [ico('beere'), h('span', 'So bekommst du Beeren')], beerenDialog); b.classList.add('mini', 'pwie'); return b; })());
  const fuss = h('.pfuss', h('.card', h('h3', 'Kein Druck'), h('.klein', `Belohnungen kommen von selbst zu dir. Was du verpasst, gibt es ab ${monatsName(`${mo.slice(0, 5)}${String(+mo.slice(5) % 12 + 1).padStart(2, '0')}`)} in der Vitrine für Goldeicheln, und jedes Jahr kommen die Monate wieder.`)), h('.card', h('h3', `Stempel ${jahr}`), h('.stempelkarte', MONATSNAMEN.map((m, i) => { const q = `${jahr}-${String(i + 1).padStart(2, '0')}`; return fertig.includes(q) ? bildStempel(q) : h('.stempel.leer', h('b', m.slice(0, 3))); }))));
  roll.append(h('.pstart', ico('korb'), 'Los geht’s!'), feld, fuss); const el = show(h('.scr.seite.passs', head('Picknick-Pass', () => app.home(), acorns()), h('.pseite', kopf, roll))); lege();
  const hin = feld.querySelector(`.pst[data-k="${ziel}"]`); if (hin && ziel > 1) { const q = hin.getBoundingClientRect(), R = roll.getBoundingClientRect(); roll.scrollTop += q.top - R.top - (R.height - q.height) / 2; } // öffnet bei der aktuellen Stufe
  if (zuletzt) removeEventListener('resize', zuletzt); zuletzt = () => { if (!el.isConnected) { removeEventListener('resize', zuletzt); zuletzt = null; return; } lege(); }; addEventListener('resize', zuletzt); gesehen(); return el;
}
