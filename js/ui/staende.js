// Seite „Spielstände“: Cloud und Anmeldung, laufendes Spiel, fünf Speicherplätze, weitere Spielstände auf diesem Gerät, Sicherung als Text
import { h, clear, ico, btn, num, dialog, ask, topDialog } from './dom.js';
import { show, mapPic } from './screens.js';
import { store, okGame, isDuo, mitBlech, rankOf, rankTitle } from '../app/store.js';
import { einsetzen, VORTEILE, BLECH, BLECHE } from '../app/mitspieler.js';
import { SLOTS, sameGame, parse, plaetze } from '../app/abgleich.js';
import { LEN, tidy, valid, pretty } from '../app/cloud.js';
import { passtName, passtWort, glatt, NAME, PASS } from '../app/konto.js';
import { MAPS } from '../data/maps.js';
import { DIFFS } from '../data/rounds.js';
import { eintrag } from '../data/geschichte.js';
import { TOWERS } from '../data/towers.js';
import { Sim } from '../sim/sim.js';
import { online } from '../net/transport.js';
import { audio } from '../app/audio.js';

const day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), copy = o => JSON.parse(JSON.stringify(o));
export function when(t) { if (!t) return ''; const d = new Date(t), n = new Date(), x = Math.round((day(n) - day(d)) / 864e5); return `${x <= 0 ? 'heute' : x === 1 ? 'gestern' : d.toLocaleDateString('de-DE', d.getFullYear() === n.getFullYear() ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' })}, ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`; }
export const label = o => o.S.kap ? `${o.S.kap} ${eintrag(o.S.kap).n}, Runde\u00a0${o.S.round}` : `${MAPS[o.S.map].name}, Runde\u00a0${o.S.round}`, place = k => (k === 's0' ? 'Sicherung' : 'Platz ' + k[1]), und = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0] || ''), names = S => und(S.pl.filter(p => !p.gone).map(p => p.name).filter(Boolean)), WIE = [0, 'allein', 'zu zweit', 'zu dritt', 'zu viert'];
const mini = (a, t, f, x) => { const b = btn(a, t, f, x); b.classList.add('mini'); return b; };

/** ein gespeichertes Spiel als Karte */
function card(o, top, knobs, note) {
  const S = o.S, n = S.tw.filter(t => !TOWERS[t.t].hidden).length;
  return h('.card.stand', mapPic(S.map, 'mini'), h('.grow', h('.klein.leise', [top, when(o.t)].filter(Boolean).join(' · ')), h('h3', label(o)), h('.klein', `${S.kap ? (S.kr ? 'Meisterlauf' : 'Geschichte') : DIFFS[S.diff].name} · ${n} ${n === 1 ? 'Turm' : 'Türme'}`), isDuo(o) ? h('.klein.zz', ico('duo'), names(S) || 'Zusammen') : mitBlech(o) ? h('.klein.zz', ico('blech'), 'mit ' + und(S.pl.filter(p => p.bot && !p.gone).map(p => p.name))) : null, note ? h('.klein.leise', note) : null), h('.knopfe', knobs));
}
const empty = (top, text, knobs) => h('.card.stand.aus', h('.leer', ico('save')), h('.grow', h('h3', top), h('.klein', text)), h('.knopfe', knobs));

// ---------- Laden ----------
/** gemeinsames Spiel ohne die anderen fortsetzen: Türme und Gold gehen an dich */
const andere = (S, me) => S.pl.map((_, i) => i).filter(i => i !== me && !S.pl[i].gone);
function solo(o) { const S = copy(o.S), me = o.me || 0; if (isDuo(o)) { S.paused = 0; new Sim(S).step([...andere(S, me).map(p => ({ k: 'leave', p })), { k: 'ready', v: 0, p: me }]); } return { S, me, cp: isDuo(o) ? null : o.cp || null }; }
/** gemeinsames Spiel mit dem Computer fortsetzen: Er und seine Geschwister übernehmen die Türme und das Gold der anderen */
function blechern(o) { const S = copy(o.S), me = o.me || 0; for (const p of andere(S, me)) { S.pl[p].pk = { ...VORTEILE }; einsetzen(S, p); } Object.assign(S, { paused: 0, ask: null, tb: 0, tj: 0, fremd: 0, rt: 0, speed: Math.min(3, S.speed || 1) }); S.pl[me].ready = 0; return { S, me }; }
const start = (app, o) => { const q = solo(o); app.resume(q.S, q.me, q.cp); };
/** laufendes Spiel würde ersetzt: vorher fragen und auf Wunsch sichern */
function clearWay(o, go) {
  const c = store.loadGame(); if (!c || (sameGame(c, o) && c.S.tick <= o.S.tick) || SLOTS.some(k => { const s = store.game(k); return s && sameGame(s, c) && s.S.tick === c.S.tick; })) return go();
  const f = store.free(), d = dialog('Laufendes Spiel ersetzen?', h('p', `Gerade läuft noch: ${label(c)}. Beim Laden wird es ersetzt.`), [btn('grau', 'Abbrechen', () => d.close()), f ? btn('blau', 'Erst sichern', () => { if (!store.put(f, c)) return full(); d.close(); go(); }) : null, btn(f ? 'rot' : 'gruen', 'Ersetzen', () => { d.close(); go(); })].filter(Boolean));
}
function load(app, k) {
  const o = store.game(k); if (!o) return; if (!isDuo(o)) return clearWay(o, () => start(app, o));
  const n = plaetze(o.S), d = dialog(label(o), [h('p', `Dieses Spiel habt ihr ${WIE[n]} gespielt${names(o.S) ? ': ' + names(o.S) : ''}. Du kannst dafür einen Raum eröffnen oder ohne ${n > 2 ? 'die anderen' : 'die andere Person'} weiterspielen: Allein gehören alle Türme dir, mit dem Computer ${n > 2 ? `übernehmen ${und(BLECHE.slice(0, n - 1))} die übrigen Plätze` : `übernimmt ${BLECH} den zweiten Platz`}.`)], [btn('grau', 'Abbrechen', () => d.close()), btn('gelb', [ico('solo'), 'Allein'], () => { d.close(); clearWay(o, () => start(app, o)); }), btn('blau', [ico('blech'), 'Computer'], () => { d.close(); clearWay(o, () => { const q = blechern(o); app.resume(q.S, q.me); }); }), btn('gruen', [ico('duo'), 'Zusammen'], () => { d.close(); app.online('', o); })]);
}
const full = () => { const d = dialog('Kein Platz mehr', h('p', 'Der Browser hat keinen Speicher mehr frei. Lösche einen Speicherplatz oder schließe andere Programme und versuche es noch einmal.'), [btn('gelb', 'Verstanden', () => d.close())]); };

/** gemeinsame Spiele, die der Gastgeber im Raum fortsetzen kann */
export const duoSaves = () => [...SLOTS, 's0'].map(k => [k, store.game(k)]).filter(([, o]) => o && isDuo(o));
export function pickDuo(f) { const d = dialog('Welches Spiel?', h('.liste.staende', duoSaves().map(([k, o]) => card(o, place(k), mini('gruen', 'Nehmen', () => { d.close(); f(o); })))), [btn('grau', 'Zurück', () => d.close())]); }

// ---------- Im Spiel sichern ----------
export function saveDialog(ses) {
  const box = h('.liste.staende'), d = dialog('Speicherplätze', [h('p.klein', ses.link ? 'Hier liegt euer Spiel sicher. Später könnt ihr es über „Zusammen“ oder „Spielstände“ gemeinsam fortsetzen.' : 'Das laufende Spiel sichert sich von selbst. Auf einem Speicherplatz bleibt genau dieser Stand liegen, auch wenn du weiterspielst.'), box], [btn('gelb', 'Fertig', () => d.close())]);
  const draw = () => { clear(box).append(...SLOTS.map(k => { const o = store.game(k), put = async () => { const n = ses.snapshot(); if (o && !sameGame(o, n) && !(await ask('Platz überschreiben?', `Auf ${place(k)} liegt: ${label(o)}.`, 'Überschreiben'))) return; if (!store.put(k, n)) return full(); audio.play('setzen'); draw(); ses.mel([ico('save'), h('p', `Gespeichert auf ${place(k)}.`)], 3000); }; return o ? card(o, place(k), mini('gelb', 'Überschreiben', put)) : empty(place(k), 'Noch frei', mini('gruen', 'Speichern', put)); })); }; draw(); return d;
}

// ---------- Seite ----------
export function saves(app) {
  const wolke = h('.pap.wolke'), list = h('.liste.staende'), weitere = h('div'), unten = h('.row.wrap.mitte', { style: 'margin:12px 0 4px' }, mini('grau', [ico('share'), 'Als Text sichern'], () => backup(app)));
  const el = show(h('.scr.seite', h('.kopf', btn('grau', ico('back'), () => app.home(), { 'aria-label': 'Zurück' }), h('h1.grow', 'Spielstände')), h('.roll', wolke, list, weitere, unten)));
  const weg = (k, o) => async () => { if (await ask('Gespeichertes Spiel löschen?', `${place(k)}: ${label(o)}. Nur dieses eine Spiel verschwindet, auf allen deinen Geräten. Rang, Goldeicheln und alles andere bleiben.`, 'Löschen')) { store.put(k, null); draw(); } };
  const draw = () => {
    const g = store.loadGame(), s0 = store.game('s0'); clear(list).append(
      g ? card(g, 'Laufendes Spiel', mini('gruen', [ico('play'), 'Weiter'], () => app.resume(copy(g.S), g.me || 0, g.cp || null))) : empty('Laufendes Spiel', 'Gerade ist keins offen.', mini('gruen', 'Neues Spiel', () => app.maps())),
      ...SLOTS.map(k => { const o = store.game(k); return o ? card(o, place(k), [mini('gruen', 'Laden', () => load(app, k)), mini('grau', ico('x'), weg(k, o), { 'aria-label': 'Löschen', title: 'Löschen' })], o.ab ? 'Vom Spiel hier abgelegt' : '') : empty(place(k), 'Noch frei', g ? mini('blau', 'Hier sichern', () => { if (!store.put(k, g)) return full(); audio.play('setzen'); draw(); }) : null); }),
      s0 ? card(s0, 'Sicherung', [mini('gruen', 'Laden', () => load(app, 's0')), mini('grau', ico('x'), weg('s0', s0), { 'aria-label': 'Löschen', title: 'Löschen' })], 'Es war kein Platz mehr frei') : ''); cloudCard(app, wolke); mehrStaende(app, weitere);
  };
  app.redraw = keys => { if (!el.isConnected) { app.redraw = null; return; } if (keys) draw(); else { cloudCard(app, wolke); mehrStaende(app, weitere); } }; draw(); app.cloud.check(5000); return el;
}

// ---------- Cloud ----------
const STATE = {
  laeuft: () => 'Wird abgeglichen …', neu: () => 'Wird abgeglichen …', netz: () => 'Gerade keine Verbindung. Sobald sie wieder da ist, wird gesichert.', voll: () => 'Der Speicher dieses Geräts ist voll.',
  nein: () => 'Die Datenbank nimmt gerade nichts an. Dein Stand ist auf diesem Gerät sicher, in der Cloud noch nicht.', ok: c => (c.dirty ? 'Wird gleich gesichert.' : `Alles gesichert${c.when ? ', zuletzt ' + when(c.when) : ''}.`),
};
const WHY = { netz: 'Keine Verbindung. Bist du mit dem Internet verbunden?', dienst: 'Der Online-Dienst antwortet nicht. Versuche es bitte später noch einmal.', nein: 'Der Cloud-Speicher ist noch nicht freigeschaltet. Dafür müssen in Firebase die neuen Regeln veröffentlicht werden.', voll: 'Der Speicher dieses Geräts ist voll.', weg: 'Diesen Spielstand gibt es nicht mehr.' };
const why = e => { console.warn('Cloud:', e.code || '', e.message); audio.play('nein'); return WHY[e.code] || 'Das hat nicht geklappt. Bitte versuche es noch einmal.'; };
const ONLINE = 'Dein Fortschritt und deine Spiele werden von selbst in der Cloud gesichert. Dafür musst du nichts tun.';
function cloudCard(app, box) {
  const c = app.cloud, k = store.p.konto; if (!online()) { clear(box).append(h('h3', 'Cloud-Spielstand'), h('p.klein', 'Der Online-Dienst ist nicht eingerichtet. Deine Spielstände liegen nur auf diesem Gerät.')); return; }
  const da = !!c.code, wart = !da && store.hat() && c.auto(), info = h('p.klein', { 'aria-live': 'polite' }, da || (wart && STATE[c.state]) ? (STATE[c.state] || STATE.ok)(c) : wart ? 'Wird gleich gesichert.' : ONLINE);
  clear(box).append(h('.row', ico(da && c.state === 'ok' ? 'wolkeok' : 'wolke'), h('.grow', h('h3', k ? `Angemeldet als ${k.n}` : 'Dein Spielstand sichert sich von selbst'), info, k ? null : h('p.klein', 'Leg noch Name und Passwort fest. Damit holst du ihn auf jedes Gerät, auch wenn dieses hier verloren geht.'))),
    h('.row.wrap.mitte', k ? [mini('blau', 'Jetzt sichern', () => c.sync({ pull: 1 }))] : [mini('gruen', 'Name und Passwort festlegen', () => kontoDialog(app)), mini('blau', 'Anmelden', () => loginDialog(app))], mini('grau', 'Mehr', () => more(app))));
}
/** Spielstände, zu denen dieses Gerät zurückwechseln kann */
function mehrStaende(app, box) {
  const l = app.cloud.andere; clear(box); if (!l.length || !online()) return;
  const hin = e => async ev => { const b = ev.currentTarget; b.disabled = true; try { const f = await app.cloud.look(e.code); if (!f) throw Object.assign(new Error('weg'), { code: 'weg' }); await app.konto.verbinden(f, 1); audio.play('neu'); app.home(); app.toast(ico('wolkeok'), `Gewechselt: Rang ${rankOf(store.p.xp)}`); } catch (x) { hinweis('Wechseln', why(x)); b.disabled = false; } };
  box.append(h('h2.zwi', 'Weitere Spielstände auf diesem Gerät'), h('.liste.staende', l.map(e => { const r = rankOf(+e.p.xp || 0), k = e.p.konto; return h('.card.stand', h('.leer', { style: 'opacity:1' }, ico('wolke')), h('.grow', h('h3', (k && k.n) || e.p.name || 'Ohne Namen'), h('.klein', `Rang ${r} · ${rankTitle(r)}`), h('.klein.leise', 'zuletzt ' + when(e.t))), h('.knopfe', mini('gruen', 'Wechseln', hin(e)), k ? mini('grau', 'Abmelden', () => abmelden(app, e)) : null)); })));
}
const hinweis = (t, x) => { const d = dialog(t, h('p', x), [btn('gelb', 'Verstanden', () => d.close())]); return d; };

// ---------- Anmelden ----------
/** Passwortfeld mit Knopf zum Zeigen */
function geheim(neu, label = 'Passwort') { const i = h('input', { type: 'password', name: 'password', maxLength: PASS[1], autocomplete: neu ? 'new-password' : 'current-password', 'aria-label': label }), z = mini('grau', 'Zeigen', () => { const v = i.type === 'password'; i.type = v ? 'text' : 'password'; z.textContent = v ? 'Verbergen' : 'Zeigen'; }); return [i, h('.feld', h('span', label), h('.grow', i), z)]; }
const nameFeld = v => { const i = h('input', { type: 'text', name: 'username', maxLength: NAME[1], value: v, autocomplete: 'username', autocapitalize: 'words', spellcheck: false, 'aria-label': 'Name' }); return [i, h('.feld', h('span', 'Name'), h('.grow', i))]; };
/** Fenster mit Eingabefeldern: tun(info) erledigt die Arbeit und liefert true, wenn das Fenster zugehen darf. Als Formular, damit der Browser anbieten kann, das Passwort zu merken */
function formular(titel, oben, felder, ja, tun, unten = null) {
  const info = h('p.klein', { 'aria-live': 'assertive', style: 'font-weight:700;min-height:1.35em' }); let busy = 0;
  const go = async () => { if (busy) return; busy = 1; los.disabled = true; try { if (await tun(t => { info.textContent = t; }) && d.isConnected) d.close(); } catch (e) { info.textContent = e.code === 'vergeben' ? 'Diesen Namen gibt es schon. Nimm bitte einen anderen.' : why(e); } finally { busy = 0; los.disabled = false; } };
  const los = btn('gruen', ja, go), d = dialog(titel, h('form.konto', { onsubmit: e => { e.preventDefault(); go(); } }, h('p.klein', oben), felder, info, unten ? h('p.klein', unten) : null, h('button', { type: 'submit', hidden: true })), [btn('grau', 'Abbrechen', () => d.close()), los]); return d;
}
const nein = (sag, t) => { sag(t); audio.play('nein'); return false; };
export function kontoDialog(app) {
  const [n, nf] = nameFeld(store.p.name), [p, pf] = geheim(1);
  const d = formular('Name und Passwort', 'Damit meldest du dich auf jedem Gerät an und spielst genau da weiter. Eine E-Mail-Adresse brauchst du nicht.', [nf, pf], 'Festlegen', async sag => {
    const x = passtName(n.value) || passtWort(p.value, n.value); if (x) return nein(sag, x); sag('Wird eingerichtet …'); await app.konto.anlegen(n.value, p.value); audio.play('neu'); app.toast(ico('wolkeok'), `Angemeldet als ${store.p.konto.n}`); return true;
  }, 'Merk dir beides gut oder schreib es auf. Vergessen? Auf einem angemeldeten Gerät kannst du jederzeit ein neues Passwort festlegen.'); (n.value ? p : n).focus(); return d;
}
export function loginDialog(app) {
  const [n, nf] = nameFeld(''), [p, pf] = geheim(0);
  const d = formular('Anmelden', 'Mit dem Namen und dem Passwort, die du auf deinem anderen Gerät festgelegt hast.', [nf, pf], 'Anmelden', async sag => {
    if (!glatt(n.value) || !p.value) return nein(sag, 'Bitte gib Name und Passwort ein.'); sag('Wird gesucht …'); const f = await app.konto.suchen(n.value, p.value); if (!f) return nein(sag, 'Name oder Passwort stimmt nicht.');
    if (f.code === app.cloud.code) { if (!store.p.konto) app.konto.merken(f.konto); app.toast(ico('wolkeok'), 'Dieses Gerät ist schon mit diesem Spielstand verbunden.'); return true; } d.close(); found(app, f); return true;
  }); n.focus(); return d;
}
function passDialog(app) {
  const k = store.p.konto, [p, pf] = geheim(1, 'Neu'), n = h('input', { type: 'text', name: 'username', autocomplete: 'username', value: k.n, hidden: true });
  const d = formular('Neues Passwort', `Für ${k.n}. Danach gilt nur noch das neue. Geräte, die schon angemeldet sind, bleiben es.`, [n, pf], 'Ändern', async sag => { const x = passtWort(p.value, k.n); if (x) return nein(sag, x); sag('Wird geändert …'); await app.konto.aendern(p.value); audio.play('neu'); app.toast(ico('wolkeok'), 'Das neue Passwort gilt.'); return true; }); p.focus(); return d;
}
/** Einen abgelegten Spielstand von diesem Gerät nehmen. Nur mit Passwort, damit sich niemand aussperrt */
function abmelden(app, e) {
  const k = e.p.konto, [p, pf] = geheim(0), n = h('input', { type: 'text', name: 'username', autocomplete: 'username', value: k.n, hidden: true });
  const d = formular(`${k.n} abmelden`, 'Der Spielstand bleibt in der Cloud, nur dieses Gerät vergisst ihn. Zur Sicherheit brauchst du dafür das Passwort: Ohne es kämst du nicht mehr zurück.', [n, pf], 'Abmelden', async sag => { const f = await app.konto.suchen(k.n, p.value); if (!f || f.code !== e.code) return nein(sag, 'Das Passwort stimmt nicht.'); app.cloud.vergiss(e.code); if (app.redraw) app.redraw(); return true; }); p.focus(); return d;
}
const ERINNERT = 'glibberalarm.erinnert';
/** im Menü ab Rang 5 einmal an Name und Passwort erinnern, danach alle zehn Ränge */
export function erinnern(app) {
  const r = rankOf(store.p.xp); if (store.p.konto || r < 5 || !online() || !app.cloud.auto()) return;
  setTimeout(() => {
    if (app.ses || app.net || topDialog() || store.p.konto || !document.querySelector('.scr.titel')) return; try { const v = +localStorage.getItem(ERINNERT) || 0; if (v && r < v + 10) return; localStorage.setItem(ERINNERT, r); } catch (e) { return; }
    const d = dialog('Schütze deinen Spielstand', [h('p', `Dein Stand mit Rang ${r} wird ab jetzt von selbst in der Cloud gesichert.`), h('p.klein', 'Leg noch Name und Passwort fest. Dann kommst du von jedem Gerät an deinen Spielstand, auch wenn dieses hier verloren geht.')], [btn('grau', 'Später', () => d.close()), btn('gruen', 'Festlegen', () => { d.close(); kontoDialog(app); })]);
  }, 1200);
}

/** Speichercode aus früheren Fassungen eingeben */
export function joinDialog(app, code = '') {
  const info = h('p.klein', { 'aria-live': 'polite' }, 'Für Spielstände von früher, als es statt Name und Passwort noch einen Code gab.'), inp = h('input', { type: 'text', maxLength: 20, value: pretty(code), placeholder: 'ABCD-EFGH-JKLM', 'aria-label': 'Speichercode', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, className: 'codefeld', oninput: () => { const p = pretty(tidy(inp.value).slice(0, LEN)); if (inp.selectionStart === inp.value.length) inp.value = p; }, onkeydown: e => { if (e.key === 'Enter') go(); } });
  let busy = 0; const go = async () => { if (busy) return; const c = tidy(inp.value); if (!valid(c)) { info.textContent = c.length === LEN ? 'Der Code enthält kein I, kein O, keine 0 und keine 1. Schau bitte noch einmal nach.' : 'Der Speichercode hat zwölf Zeichen.'; audio.play('nein'); return; } if (c === app.cloud.code) { info.textContent = 'Dieses Gerät ist schon mit dem Code verbunden.'; return; } busy = 1; info.textContent = 'Wird gesucht …'; try { const f = await app.cloud.look(c); if (!f) { info.textContent = 'Zu diesem Code gibt es keinen Spielstand.'; audio.play('nein'); return; } if (d.isConnected) { d.close(); found(app, f); } } catch (e) { info.textContent = why(e); } finally { busy = 0; } };
  const d = dialog('Speichercode eingeben', [info, inp], [btn('grau', 'Abbrechen', () => d.close()), btn('gruen', 'Suchen', go)]); if (!code) inp.focus(); return d;
}
function found(app, f) {
  const p = parse(f.parts.p) || {}, r = rankOf(+p.xp || 0), n = ['g', 's0', ...SLOTS].filter(k => okGame(parse(f.parts[k]))).length, me = store.p, own = store.hat(), info = h('p.klein', { 'aria-live': 'polite' }, own ? `Auf diesem Gerät gibt es schon einen Spielstand mit Rang ${rankOf(me.xp)}. „Zusammenführen“ nimmt von beiden das Beste. „Wechseln“ lässt beide getrennt, der hiesige bleibt gesichert und steht dann ganz unten bei „Spielstände“.` : 'Ab jetzt bleiben alle deine Geräte von selbst auf demselben Stand.');
  let busy = 0; const go = nur => async () => { if (busy) return; busy = 1; info.textContent = 'Wird geladen …'; try { await app.konto.verbinden(f, nur); audio.play('neu'); d.close(); app.home(); app.toast(ico('wolkeok'), `Spielstand geladen: Rang ${rankOf(store.p.xp)}`); } catch (e) { info.textContent = why(e); busy = 0; } };
  const d = dialog('Spielstand gefunden', [h('.card.row', ico('wolke'), h('.grow', h('h3', (p.konto && p.konto.n) || (f.konto && f.konto.n) || p.name || 'Ohne Namen'), h('.klein', `Rang ${r} · ${rankTitle(r)} · ${num(+p.acorns || 0)} ${+p.acorns === 1 ? 'Goldeichel' : 'Goldeicheln'}`), h('.klein.leise', [n ? `${n} ${n === 1 ? 'Spiel' : 'Spiele'}` : 'Keine offenen Spiele', f.t ? 'gesichert ' + when(f.t) : ''].filter(Boolean).join(' · ')))), info], own ? [btn('grau', 'Abbrechen', () => d.close()), btn('blau', 'Wechseln', go(1)), btn('gruen', 'Zusammenführen', go(0))] : [btn('grau', 'Abbrechen', () => d.close()), btn('gruen', 'Laden', go(1))]);
}
function more(app) {
  const k = store.p.konto, zu = f => () => { d.close(); f(app); };
  const d = dialog('Cloud-Spielstand', [h('.col.pm', k ? btn('blau', 'Neues Passwort', zu(passDialog)) : null, k ? btn('blau', 'Anderer Name', zu(loginDialog)) : null, btn('holz', 'Alter Speichercode', zu(() => joinDialog(app))), store.hat() ? btn('gelb', 'Neuer Spielstand', zu(neuerStand)) : null), h('p.klein', 'Gesichert sind dein Spielname, dein Fortschritt und deine Spiele. Löschen lässt sich das im Spiel nicht, auch nicht aus Versehen.')], [btn('grau', 'Zurück', () => d.close())]);
}
/** von vorn anfangen, ohne dass der jetzige Stand verloren geht */
async function neuerStand(app) {
  if (!store.p.konto) { const d = dialog('Neuer Spielstand', h('p', 'Leg zuerst Name und Passwort für deinen jetzigen Spielstand fest. So kommst du sicher zu ihm zurück.'), [btn('grau', 'Abbrechen', () => d.close()), btn('gruen', 'Festlegen', () => { d.close(); kontoDialog(app); })]); return; }
  if (!(await ask('Neuen Spielstand beginnen?', `Du fängst bei Rang 1 an. Dein jetziger Stand mit Rang ${rankOf(store.p.xp)} bleibt gesichert, unter „Spielstände“ wechselst du jederzeit zurück.`, 'Neu beginnen', 'Abbrechen', 'gelb'))) return;
  try { await app.cloud.frei(() => store.reset()); app.apply(); app.home(); app.toast(ico('star'), 'Ein neuer Spielstand beginnt.'); } catch (e) { hinweis('Neuer Spielstand', why(e) + ' Es bleibt alles, wie es ist.'); }
}

// ---------- Als Text ----------
function backup(app) {
  const ta = h('textarea', { rows: 4, 'aria-label': 'Fortschritt als Text', style: 'font-size:12px;word-break:break-all' }), info = h('p.klein', { 'aria-live': 'polite' }, 'Eine Sicherung ganz ohne Internet: Bewahre den Text auf oder füge ihn auf einem anderen Gerät hier ein. Er enthält Rang, Goldeicheln, Medaillen und Erfolge, aber keine offenen Spiele. Beim Einfügen bleibt immer das Beste aus beiden Ständen.');
  ta.value = store.export(); const d = dialog('Als Text sichern', [info, ta], [btn('grau', 'Zurück', () => d.close()), btn('blau', 'Kopieren', async () => { try { await navigator.clipboard.writeText(ta.value); info.textContent = 'Kopiert!'; } catch (e) { ta.select(); info.textContent = 'Bitte von Hand kopieren.'; } }), btn('gruen', 'Einfügen und laden', () => { if (ta.value === store.export()) { info.textContent = 'Füge zuerst den Text vom anderen Gerät ein.'; return; } if (store.import(ta.value)) { d.close(); app.apply(); app.home(); app.toast(ico('save'), `Übernommen: Rang ${rankOf(store.p.xp)}`); } else info.textContent = 'Dieser Text ist kein gültiger Spielstand.'; })]);
}
