// Seite „Zu zweit“: Raum eröffnen, beitreten, Karte wählen, bereit melden
import { h, clear, ico, hero, btn, dialog } from '../ui/dom.js';
import { show, mapPic, maps, diff } from '../ui/screens.js';
import { MAPS } from '../data/maps.js';
import { DIFFS } from '../data/rounds.js';
import { rankTitle, store } from '../app/store.js';
import { audio } from '../app/audio.js';
import { online, connect } from './transport.js';
import { Room, remembered, forget } from './room.js';

const WHY = { weg: 'Diesen Raum gibt es nicht (mehr). Stimmt der Code?', voll: 'In diesem Raum sind schon zwei.', fassung: 'Ihr habt verschiedene Fassungen des Spiels. Schließt es beide ganz und öffnet es neu.', zeit: 'Der Online-Dienst antwortet nicht. Bist du mit dem Internet verbunden?' };
const head = (t, back) => h('.kopf', btn('grau', ico('back'), back, { 'aria-label': 'Zurück' }), h('h1.grow', t));
export async function lobby(app, code) {
  if (!online()) { const d = dialog('Zu zweit', h('p', 'Der Online-Dienst ist noch nicht eingerichtet. Sobald die Zugangsdaten in „js/net/config.js“ stehen, könnt ihr hier zusammen spielen.'), [btn('gelb', 'Verstanden', () => d.close())]); return; }
  if (app.net && !app.net.closed) return roomPage(app, app.net);
  const info = h('p.mitte', { 'aria-live': 'polite', style: 'min-height:1.4em;color:#fff6df;font-weight:700' }), name = h('input', { type: 'text', maxLength: 14, value: store.p.name, placeholder: 'Dein Name', 'aria-label': 'Dein Name' }), inp = h('input', { type: 'text', maxLength: 4, placeholder: 'ABCD', 'aria-label': 'Raumcode', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, style: 'font:900 34px Londrina Solid;letter-spacing:.2em;text-align:center;text-transform:uppercase', value: code || '', onkeydown: e => { if (e.key === 'Enter') join(); } });
  let busy = 0; const run = async f => { if (busy) return; busy = 1; store.p.name = name.value.trim(); store.save(); info.textContent = 'Verbinde …'; try { const r = await f(await connect()); busy = 0; if (!r.ses && !el.isConnected) { r.leave(); return; } app.net = r; if (!r.ses) roomPage(app, r); } catch (e) { busy = 0; info.textContent = WHY[e.code] || (/network|offline/i.test(e.message) ? WHY.zeit : 'Das hat nicht geklappt. Bitte versuche es noch einmal.'); audio.play('nein'); console.warn(e); } };
  const join = () => { const c = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) { info.textContent = 'Der Raumcode hat vier Buchstaben.'; audio.play('nein'); return; } run(n => Room.join(app, n, c)); }, old = remembered();
  const el = show(h('.scr.seite', head('Zu zweit', () => app.home()), h('.roll', { style: 'display:grid;align-content:center;gap:10px;justify-items:center' },
    h('.pap', { style: 'width:min(430px,100%)' }, h('.feld', h('span', { style: 'flex-basis:70px' }, 'Name'), name)),
    h('.row.wrap.mitte', { style: 'align-items:stretch;gap:10px' }, h('.pap.col', { style: 'width:min(330px,100%)' }, h('h2', 'Raum eröffnen'), h('p.klein.grow', 'Du bekommst einen Code und schickst ihn deinem Mitspieler oder deiner Mitspielerin.'), btn('gruen', [ico('duo'), 'Eröffnen'], () => run(n => Room.create(app, n)))), h('.pap.col', { style: 'width:min(330px,100%)' }, h('h2', 'Beitreten'), inp, btn('blau', [ico('ok'), 'Beitreten'], join))),
    old && old.code !== code ? btn('gelb', `Zurück in Raum ${old.code}`, () => run(n => Room.join(app, n, old.code).catch(e => { if (e.code !== 'zeit') { forget(); store.dropCoop(); } throw e; }))) : null, info)));
  if (code) { if (store.p.name) join(); else { info.textContent = `Wie heißt du? Dann tippe auf „Beitreten“.`; name.focus(); } } return el;
}
export function roomPage(app, r) {
  const box = h('.roll'), quit = () => { r.leave(); app.home(); }; const el = show(h('.scr.seite', head('Raum ' + r.code, quit), box)); let seen = 0;
  const link = `${location.origin}${location.pathname}?raum=${r.code}`; const draw = () => {
    const [a, b] = r.p, both = a && b, me = r.p[r.me] || {}, M = MAPS[r.set.m], D = DIFFS[r.set.d]; if (both && !seen) { seen = 1; audio.play('neu'); }
    const card = (p, i) => h('.card' + (p && p.rdy ? '.gold' : ''), { style: 'flex:1 1 210px;display:flex;gap:9px;align-items:center;min-height:86px' }, p ? hero(i ? 'eule' : 'igel', 2, 2, null, 'fz') : ico('duo'), h('.grow', h('h3', p ? p.n : 'Noch frei'), h('.klein', p ? `Rang ${p.r} · ${rankTitle(p.r)}` : 'Schick den Code weiter!'), p ? h('b.klein', p.on === false ? 'Verbindung weg …' : p.rdy ? 'Bereit!' : 'Wählt noch …') : null)); const F = [...clearFig(card(a, 0)), ...clearFig(card(b, 1))];
    clear(box).append(h('.col', { style: 'max-width:900px;margin:auto;gap:10px' }, both ? null : h('.pap', { style: 'text-align:center' }, h('p', { style: 'margin:0' }, 'Euer Raumcode:'), h('.code', r.code), h('.row.mitte', btn('blau', [ico('share'), 'Einladung teilen'], async e => { const t = `Hilf mir, den Kuchen zu retten! Raum ${r.code}`; try { if (navigator.share) await navigator.share({ title: 'Glibberalarm', text: t, url: link }); else { await navigator.clipboard.writeText(link); app.toast(ico('ok'), 'Link kopiert!'); } } catch (x) { if (x.name !== 'AbortError') app.toast(ico('share'), link, 9000); } void e; }))), h('.row.wrap', { style: 'align-items:stretch' }, F),
      h('.card.row.wrap', mapPic(r.set.m, 'mini'), h('.grow', h('h3', M.name), h('.klein', `${D.name}: ${D.d}`), h('.klein.leise', M.desc)), r.me === 0 ? btn('gelb', 'Ändern', () => maps(app, { title: 'Karte für euch zwei', back: () => roomPage(app, r), pick: k => { if (!r.maps().has(k)) { audio.play('nein'); app.toast(ico('lock'), 'Diese Karte habt ihr beide noch nicht.'); return; } diff(app, k, { go: d => { r.choose(k, d); roomPage(app, r); } }); }, has: k => r.maps().has(k) })) : h('span.klein', `${a ? a.n : 'Dein Gegenüber'} wählt die Karte.`)),
      h('.row.mitte', both ? btn(me.rdy ? 'grau' : 'gruen', me.rdy ? 'Doch nicht' : [ico('ok'), 'Bereit!'], () => r.ready(me.rdy ? 0 : 1), { className: 'btn gross ' + (me.rdy ? 'grau' : 'gruen') }) : h('p', { style: 'color:#fff6df' }, 'Warte auf die zweite Person …')))); };
  const clearFig = x => [x]; r.onLobby = () => { if (el.isConnected) draw(); }; r.onGone = () => { if (r.app.ses) return; const d = dialog('Raum geschlossen', h('p', 'Der Raum wurde geschlossen.'), [btn('gelb', 'Zum Menü', () => { d.close(); app.home(); })], { fest: 1 }); }; draw(); return el;
}
