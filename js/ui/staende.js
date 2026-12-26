// Seite „Spielstände“: Cloud, laufendes Spiel, fünf Speicherplätze, Sicherung als Text
import { h, clear, ico, btn, num, dialog, ask } from './dom.js';
import { show, mapPic } from './screens.js';
import { store, okGame, isDuo, rankOf, rankTitle } from '../app/store.js';
import { SLOTS, sameGame, parse } from '../app/abgleich.js';
import { LEN, tidy, valid, pretty } from '../app/cloud.js';
import { MAPS } from '../data/maps.js';
import { DIFFS } from '../data/rounds.js';
import { TOWERS } from '../data/towers.js';
import { Sim } from '../sim/sim.js';
import { online } from '../net/transport.js';
import { audio } from '../app/audio.js';

const day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), copy = o => JSON.parse(JSON.stringify(o));
export function when(t) { if (!t) return ''; const d = new Date(t), n = new Date(), x = Math.round((day(n) - day(d)) / 864e5); return `${x <= 0 ? 'heute' : x === 1 ? 'gestern' : d.toLocaleDateString('de-DE', d.getFullYear() === n.getFullYear() ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' })}, ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`; }
const label = o => `${MAPS[o.S.map].name}, Runde\u00a0${o.S.round}`, place = k => (k === 's0' ? 'Sicherung' : 'Platz ' + k[1]), names = S => S.pl.map(p => p.name).filter(Boolean).join(' und ');
const mini = (a, t, f, x) => { const b = btn(a, t, f, x); b.classList.add('mini'); return b; };

/** ein gespeichertes Spiel als Karte */
function card(o, top, knobs, note) {
  const S = o.S, n = S.tw.filter(t => !TOWERS[t.t].hidden).length;
  return h('.card.stand', mapPic(S.map, 'mini'), h('.grow', h('.klein.leise', [top, when(o.t)].filter(Boolean).join(' · ')), h('h3', label(o)), h('.klein', `${DIFFS[S.diff].name} · ${n} ${n === 1 ? 'Turm' : 'Türme'}`), isDuo(o) ? h('.klein.zz', ico('duo'), names(S) || 'Zu zweit') : null, note ? h('.klein.leise', note) : null), h('.knopfe', knobs));
}
const empty = (top, text, knobs) => h('.card.stand.aus', h('.leer', ico('save')), h('.grow', h('h3', top), h('.klein', text)), h('.knopfe', knobs));

// ---------- Laden ----------
/** Spiel zu zweit ohne die andere Person fortsetzen: Türme und Gold gehen an dich */
function solo(o) { const S = copy(o.S), me = o.me || 0; if (isDuo(o)) { S.paused = 0; new Sim(S).step([{ k: 'leave', p: 1 - me }, { k: 'ready', v: 0, p: me }]); } return { S, me, cp: isDuo(o) ? null : o.cp || null }; }
const start = (app, o) => { const q = solo(o); app.resume(q.S, q.me, q.cp); };
/** laufendes Spiel würde ersetzt: vorher fragen und auf Wunsch sichern */
function clearWay(o, go) {
  const c = store.loadGame(); if (!c || (sameGame(c, o) && c.S.tick <= o.S.tick) || SLOTS.some(k => { const s = store.game(k); return s && sameGame(s, c) && s.S.tick === c.S.tick; })) return go();
  const f = store.free(), d = dialog('Laufendes Spiel ersetzen?', h('p', `Gerade läuft noch: ${label(c)}. Beim Laden wird es ersetzt.`), [btn('grau', 'Abbrechen', () => d.close()), f ? btn('blau', 'Erst sichern', () => { if (!store.put(f, c)) return full(); d.close(); go(); }) : null, btn(f ? 'rot' : 'gruen', 'Ersetzen', () => { d.close(); go(); })].filter(Boolean));
}
function load(app, k) {
  const o = store.game(k); if (!o) return; if (!isDuo(o)) return clearWay(o, () => start(app, o));
  const d = dialog(label(o), [h('p', `Dieses Spiel habt ihr zu zweit gespielt${names(o.S) ? ': ' + names(o.S) : ''}. Du kannst dafür einen Raum eröffnen oder allein weiterspielen. Dann gehören alle Türme dir.`)], [btn('grau', 'Abbrechen', () => d.close()), btn('gelb', [ico('solo'), 'Allein'], () => { d.close(); clearWay(o, () => start(app, o)); }), btn('gruen', [ico('duo'), 'Zu zweit'], () => { d.close(); app.online('', o); })]);
}
const full = () => { const d = dialog('Kein Platz mehr', h('p', 'Der Browser hat keinen Speicher mehr frei. Lösche einen Speicherplatz oder schließe andere Programme und versuche es noch einmal.'), [btn('gelb', 'Verstanden', () => d.close())]); };

/** Spiele zu zweit, die der Gastgeber im Raum fortsetzen kann */
export const duoSaves = () => [...SLOTS, 's0'].map(k => [k, store.game(k)]).filter(([, o]) => o && isDuo(o));
export function pickDuo(f) { const d = dialog('Welches Spiel?', h('.liste.staende', duoSaves().map(([k, o]) => card(o, place(k), mini('gruen', 'Nehmen', () => { d.close(); f(o); })))), [btn('grau', 'Zurück', () => d.close())]); }

// ---------- Im Spiel sichern ----------
export function saveDialog(ses) {
  const box = h('.liste.staende'), d = dialog('Speicherplätze', [h('p.klein', ses.link ? 'Hier liegt euer Spiel sicher. Später könnt ihr es über „Zu zweit“ oder „Spielstände“ gemeinsam fortsetzen.' : 'Das laufende Spiel sichert sich von selbst. Auf einem Speicherplatz bleibt genau dieser Stand liegen, auch wenn du weiterspielst.'), box], [btn('gelb', 'Fertig', () => d.close())]);
  const draw = () => { clear(box).append(...SLOTS.map(k => { const o = store.game(k), put = async () => { const n = ses.snapshot(); if (o && !sameGame(o, n) && !(await ask('Platz überschreiben?', `Auf ${place(k)} liegt: ${label(o)}.`, 'Überschreiben'))) return; if (!store.put(k, n)) return full(); audio.play('setzen'); draw(); ses.mel([ico('save'), h('p', `Gespeichert auf ${place(k)}.`)], 3000); }; return o ? card(o, place(k), mini('gelb', 'Überschreiben', put)) : empty(place(k), 'Noch frei', mini('gruen', 'Speichern', put)); })); }; draw(); return d;
}

// ---------- Seite ----------
export function saves(app) {
  const wolke = h('.pap.wolke'), list = h('.liste.staende'), unten = h('.row.wrap.mitte', { style: 'margin:12px 0 4px' }, mini('grau', [ico('share'), 'Als Text sichern'], () => backup(app)), mini('rot', 'Alles löschen', () => wipe(app)));
  const el = show(h('.scr.seite', h('.kopf', btn('grau', ico('back'), () => app.home(), { 'aria-label': 'Zurück' }), h('h1.grow', 'Spielstände')), h('.roll', wolke, list, unten)));
  const weg = (k, o) => async () => { if (await ask('Spielstand löschen?', `${place(k)}: ${label(o)}.${app.cloud.code ? ' Er verschwindet auch auf deinen anderen Geräten.' : ''}`, 'Löschen')) { store.put(k, null); draw(); } };
  const draw = () => {
    const g = store.loadGame(), s0 = store.game('s0'); clear(list).append(
      g ? card(g, 'Laufendes Spiel', mini('gruen', [ico('play'), 'Weiter'], () => app.resume(copy(g.S), g.me || 0, g.cp || null))) : empty('Laufendes Spiel', 'Gerade ist keins offen.', mini('gruen', 'Neues Spiel', () => app.maps())),
      ...SLOTS.map(k => { const o = store.game(k); return o ? card(o, place(k), [mini('gruen', 'Laden', () => load(app, k)), mini('grau', ico('x'), weg(k, o), { 'aria-label': 'Löschen', title: 'Löschen' })], o.ab ? 'Vom Spiel hier abgelegt' : '') : empty(place(k), 'Noch frei', g ? mini('blau', 'Hier sichern', () => { if (!store.put(k, g)) return full(); audio.play('setzen'); draw(); }) : null); }),
      s0 ? card(s0, 'Sicherung', [mini('gruen', 'Laden', () => load(app, 's0')), mini('grau', ico('x'), weg('s0', s0), { 'aria-label': 'Löschen', title: 'Löschen' })], 'Es war kein Platz mehr frei') : ''); cloudCard(app, wolke);
  };
  app.redraw = keys => { if (!el.isConnected) { app.redraw = null; return; } if (keys) draw(); else cloudCard(app, wolke); }; draw(); app.cloud.check(5000); return el;
}

// ---------- Cloud ----------
const STATE = {
  laeuft: () => 'Wird abgeglichen …', neu: () => 'Wird abgeglichen …', netz: () => 'Gerade keine Verbindung. Sobald sie wieder da ist, wird gesichert.', voll: () => 'Der Speicher dieses Geräts ist voll.',
  nein: () => 'Die Datenbank nimmt gerade nichts an. Dein Stand ist auf diesem Gerät sicher, in der Cloud noch nicht.', ok: c => (c.dirty ? 'Wird gleich gesichert.' : `Alles gesichert${c.when ? ', zuletzt ' + when(c.when) : ''}.`),
};
const WHY = { netz: 'Keine Verbindung. Bist du mit dem Internet verbunden?', dienst: 'Der Online-Dienst antwortet nicht. Versuche es bitte später noch einmal.', nein: 'Der Cloud-Speicher ist noch nicht freigeschaltet. Dafür müssen in Firebase die neuen Regeln veröffentlicht werden.', voll: 'Der Speicher dieses Geräts ist voll.', weg: 'Diesen Spielstand gibt es nicht mehr.' };
const why = e => { console.warn('Cloud:', e.code || '', e.message); audio.play('nein'); return WHY[e.code] || 'Das hat nicht geklappt. Bitte versuche es noch einmal.'; };
function cloudCard(app, box) {
  const c = app.cloud; if (!online()) { clear(box).append(h('h3', 'Cloud-Spielstand'), h('p.klein', 'Der Online-Dienst ist nicht eingerichtet. Deine Spielstände liegen nur auf diesem Gerät.')); return; }
  const an = !!c.code, info = h('p.klein', { 'aria-live': 'polite' }, an ? (STATE[c.state] || STATE.ok)(c) : c.state === 'weg' ? 'Der Stand in der Cloud wurde auf einem anderen Gerät gelöscht. Hier ist noch alles da.' : 'Sichert Rang, Goldeicheln, Erfolge und Spiele von selbst in der Cloud. Mit deinem Speichercode spielst du auf jedem Gerät genau da weiter. Ohne Anmeldung, ohne E-Mail.');
  const make = async e => { const b = e.currentTarget; b.disabled = true; info.textContent = 'Wird eingerichtet …'; try { await c.create(); audio.play('neu'); codeDialog(app, 1); } catch (x) { const t = why(x); cloudCard(app, box); box.querySelector('p').textContent = t; } };
  clear(box).append(h('.row', ico(an && c.state === 'ok' ? 'wolkeok' : 'wolke'), h('.grow', h('h3', an ? 'Cloud-Spielstand ist an' : 'Cloud-Spielstand'), info)), h('.row.wrap.mitte', an ? [mini('blau', 'Speichercode zeigen', () => codeDialog(app)), mini('gruen', 'Jetzt abgleichen', () => c.sync({ pull: 1 })), mini('grau', 'Mehr', () => more(app))] : [mini('gruen', 'Einschalten', make), mini('blau', 'Ich habe einen Code', () => joinDialog(app))]));
}
function codeDialog(app, neu) {
  const c = pretty(app.cloud.code), info = h('p.klein.mitte', { 'aria-live': 'polite' }, 'Gib ihn auf dem anderen Gerät unter „Spielstände“ ein, bei „Ich habe einen Code“.'), link = `${location.origin}${location.pathname}#stand=${app.cloud.code}`;
  const d = dialog(neu ? 'Cloud-Spielstand ist an' : 'Dein Speichercode', [h('p.mitte', { style: 'margin:0' }, 'Dein Speichercode:'), h('.code.lang', c), info, h('p.klein', 'Schreib ihn dir auf: Geht dieses Gerät verloren, kommst du nur mit dem Code wieder an deinen Spielstand. Gib ihn nicht weiter. Wer ihn hat, kann deinen Spielstand laden, ändern und löschen.')], [btn('blau', 'Code kopieren', async () => { try { await navigator.clipboard.writeText(c); info.textContent = 'Kopiert!'; } catch (e) { info.textContent = 'Kopieren geht hier nicht. Bitte schreib den Code ab.'; } }), navigator.share ? btn('lila', [ico('share'), 'An mich schicken'], async () => { try { await navigator.share({ title: 'Glibberalarm: mein Spielstand', text: `Mein Speichercode: ${c}`, url: link }); } catch (e) { if (e.name !== 'AbortError') info.textContent = 'Teilen geht hier nicht. Kopiere den Code stattdessen.'; } }) : null, btn('gelb', 'Fertig', () => d.close())].filter(Boolean)); return d;
}
/** Code von einem anderen Gerät eingeben */
export function joinDialog(app, code = '') {
  const info = h('p.klein', { 'aria-live': 'polite' }, 'Du findest den Code auf dem anderen Gerät unter „Spielstände“, bei „Speichercode zeigen“.'), inp = h('input', { type: 'text', maxLength: 20, value: pretty(code), placeholder: 'ABCD-EFGH-JKLM', 'aria-label': 'Speichercode', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, className: 'codefeld', oninput: () => { const p = pretty(tidy(inp.value).slice(0, LEN)); if (inp.selectionStart === inp.value.length) inp.value = p; }, onkeydown: e => { if (e.key === 'Enter') go(); } });
  let busy = 0; const go = async () => { if (busy) return; const c = tidy(inp.value); if (!valid(c)) { info.textContent = c.length === LEN ? 'Der Code enthält kein I, kein O, keine 0 und keine 1. Schau bitte noch einmal nach.' : 'Der Speichercode hat zwölf Zeichen.'; audio.play('nein'); return; } if (c === app.cloud.code) { info.textContent = 'Dieses Gerät ist schon mit dem Code verbunden.'; return; } busy = 1; info.textContent = 'Wird gesucht …'; try { const f = await app.cloud.look(c); if (!f) { info.textContent = 'Zu diesem Code gibt es keinen Spielstand.'; audio.play('nein'); return; } if (d.isConnected) { d.close(); found(app, f); } } catch (e) { info.textContent = why(e); } finally { busy = 0; } };
  const d = dialog('Spielstand laden', [info, inp], [btn('grau', 'Abbrechen', () => d.close()), btn('gruen', 'Suchen', go)]); if (!code) inp.focus(); return d;
}
function found(app, f) {
  const p = parse(f.parts.p) || {}, r = rankOf(+p.xp || 0), n = ['g', 's0', ...SLOTS].filter(k => okGame(parse(f.parts[k]))).length, me = store.p, own = me.xp > 0 || ['g', 's0', ...SLOTS].some(k => store.game(k)), info = h('p.klein', { 'aria-live': 'polite' }, own ? 'Auf diesem Gerät gibt es schon Fortschritt. Beim Zusammenführen bleibt von beiden das Beste, nichts zählt doppelt.' : 'Ab jetzt bleiben beide Geräte von selbst auf demselben Stand.');
  let busy = 0; const go = nur => async () => { if (busy) return; if (nur && own && !(await ask('Stand hier ersetzen?', `Rang ${rankOf(me.xp)} und alle Spiele auf diesem Gerät gehen dabei verloren.`, 'Ersetzen'))) return; busy = 1; info.textContent = 'Wird geladen …'; try { await app.cloud.join(f, nur); audio.play('neu'); d.close(); app.home(); app.toast(ico('wolkeok'), `Spielstand geladen: Rang ${rankOf(store.p.xp)}`); } catch (e) { info.textContent = why(e); busy = 0; } };
  const d = dialog('Spielstand gefunden', [h('.card.row', ico('wolke'), h('.grow', h('h3', p.name || 'Ohne Namen'), h('.klein', `Rang ${r} · ${rankTitle(r)} · ${num(+p.acorns || 0)} ${+p.acorns === 1 ? 'Goldeichel' : 'Goldeicheln'}`), h('.klein.leise', [n ? `${n} ${n === 1 ? 'Spiel' : 'Spiele'}` : 'Keine offenen Spiele', f.t ? 'gesichert ' + when(f.t) : ''].filter(Boolean).join(' · ')))), info], own ? [btn('grau', 'Abbrechen', () => d.close()), btn('blau', 'Nur Cloud-Stand', go(1)), btn('gruen', 'Zusammenführen', go(0))] : [btn('grau', 'Abbrechen', () => d.close()), btn('gruen', 'Laden', go(1))]);
}
function more(app) {
  const c = app.cloud, d = dialog('Cloud-Spielstand', h('.col.pm', btn('blau', 'Anderen Code eingeben', () => { d.close(); joinDialog(app); }), btn('gelb', 'Dieses Gerät trennen', async () => { if (!(await ask('Gerät trennen?', `Der Stand bleibt hier und in der Cloud, wird aber nicht mehr abgeglichen. Zum Wiederverbinden brauchst du den Code ${pretty(c.code)}.`, 'Trennen', 'Abbrechen', 'gelb'))) return; c.leave(); d.close(); }), btn('rot', 'In der Cloud löschen', async () => { if (!(await ask('In der Cloud löschen?', 'Der Stand verschwindet aus der Cloud, der Code gilt dann nicht mehr. Auf deinen Geräten bleibt alles erhalten.', 'Löschen'))) return; try { await c.erase(); d.close(); } catch (e) { info.textContent = why(e); } })), [btn('grau', 'Zurück', () => d.close())]), info = h('p.klein', { 'aria-live': 'polite' }, 'Gespeichert sind dein Spielname, dein Fortschritt und deine Spiele, sonst nichts.'); d.querySelector('.dlg-in').append(info);
}

// ---------- Text und Löschen ----------
function backup(app) {
  const ta = h('textarea', { rows: 4, 'aria-label': 'Fortschritt als Text', style: 'font-size:12px;word-break:break-all' }), info = h('p.klein', 'Eine Sicherung ganz ohne Internet: Bewahre den Text auf oder füge ihn auf einem anderen Gerät hier ein. Er enthält Rang, Goldeicheln, Medaillen und Erfolge, aber keine offenen Spiele.');
  ta.value = store.export(); const d = dialog('Als Text sichern', [info, ta], [btn('grau', 'Zurück', () => d.close()), btn('blau', 'Kopieren', async () => { try { await navigator.clipboard.writeText(ta.value); info.textContent = 'Kopiert!'; } catch (e) { ta.select(); info.textContent = 'Bitte von Hand kopieren.'; } }), btn('gruen', 'Einfügen und laden', async () => { if (ta.value === store.export()) { info.textContent = 'Füge zuerst den Text vom anderen Gerät ein.'; return; } if (!(await ask('Fortschritt ersetzen?', `Der Fortschritt auf diesem Gerät wird überschrieben.${app.cloud.code ? ' Das gilt dann auch in der Cloud.' : ''}`, 'Ersetzen'))) return; if (store.import(ta.value)) { d.close(); app.apply(); app.home(); } else info.textContent = 'Dieser Text ist kein gültiger Spielstand.'; })]);
}
function wipe(app) {
  const c = app.cloud, info = h('p.klein', { 'aria-live': 'polite' }, c.code ? `Löschst du nur hier, holst du alles mit dem Code ${pretty(c.code)} zurück.` : ''), end = () => { store.reset(); d.close(); app.home(); };
  const d = dialog('Wirklich alles löschen?', [h('p', 'Rang, Goldeicheln, Medaillen, Erfolge und alle gespeicherten Spiele gehen verloren.'), info], c.code ? [btn('grau', 'Abbrechen', () => d.close()), btn('gelb', 'Nur auf diesem Gerät', () => { c.leave(); end(); }), btn('rot', 'Auch in der Cloud', async () => { info.textContent = 'Wird gelöscht …'; try { await c.erase(); end(); } catch (e) { info.textContent = why(e) + ' Es wurde nichts gelöscht.'; } })] : [btn('grau', 'Abbrechen', () => d.close()), btn('rot', 'Alles löschen', end)]);
}
