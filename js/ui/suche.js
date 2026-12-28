// Oberfläche der Spielersuche: Suchseite, „Jemand ist da!“ über dem Einzelspiel und was passiert, wenn jemand wieder geht
import { h, clear, ico, hero, btn, dialog, topDialog, closeDialogs } from './dom.js';
import { show } from './screens.js';
import { Suche } from '../net/suche.js';
import { roomPage } from '../net/lobby.js';
import { store, HART, hartZahl, titel, hasTower } from '../app/store.js';
import { lies } from '../app/vitrine.js';
import { DIFFS } from '../data/rounds.js';
import { MAPS } from '../data/maps.js';
import { BUYABLE } from '../data/towers.js';
import { audio } from '../app/audio.js';

const TITEL = document.title; let seite = null, frage = null, schloss = null, wachT = 0;
/** Bildschirm höchstens fünf Minuten wach halten, solange die Suchseite offen ist */
async function wach(an) {
  clearTimeout(wachT); if (!an) { const s = schloss; schloss = null; if (s) s.release().catch(() => {}); return; } if (!navigator.wakeLock) return;
  wachT = setTimeout(() => wach(0), 3e5); try { const s = await navigator.wakeLock.request('screen'); if (seite && seite.isConnected) schloss = s; else s.release().catch(() => {}); } catch (e) { /* Akku schwach oder nicht erlaubt */ }
}
/** die eine Suche dieser Sitzung */
export function sucher(app) { if (!app.suche) { const s = app.suche = new Suche(app); s.sage = (was, r) => melde(app, s, was, r); } return app.suche; }

/** Knöpfe für die gewünschte Schwierigkeit */
function wunschWahl(app) {
  const s = sucher(app), l = ['egal', ...Object.keys(DIFFS).filter(d => !HART.includes(d) || hartZahl() > 0)];
  const bs = l.map(d => { const b = btn(s.wunsch === d ? 'gelb' : 'grau', d === 'egal' ? 'Egal' : DIFFS[d].name, () => { s.wunsch = d; bs.forEach((x, i) => { x.classList.toggle('gelb', l[i] === d); x.classList.toggle('grau', l[i] !== d); x.setAttribute('aria-pressed', l[i] === d); }); }, { 'aria-pressed': s.wunsch === d ? 'true' : 'false' }); b.classList.add('mini'); return b; });
  return h('.wunsch', { role: 'group', 'aria-label': 'Gewünschte Schwierigkeit' }, bs);
}

/** Seite, auf der man wartet. Die Suche läuft weiter, wenn man sie verlässt */
export function suchSeite(app) {
  const s = sucher(app); s.start(); const name = store.p.name, uhr = h('b'), text = h('p.klein', { 'aria-live': 'polite' }), wer = h('.werda'), frei = BUYABLE.filter(hasTower); let n = 0, tick = 0;
  const aus = () => { s.aus(); app.home(); }, allein = () => { app.home(); app.maps(); app.toast(ico('suche'), 'Die Suche läuft weiter. Ist jemand da, sagen wir Bescheid.', 4500); };
  const el = seite = show(h('.scr.seite.suchseite', h('.kopf', btn('grau', ico('back'), aus, { 'aria-label': 'Suche beenden' }), h('h1.grow', 'Spielersuche')), h('.roll', h('.pap.suchkarte', h('.suchl',
    h('.suchpaar', h('.sucher', hero('igel', 2, 2, null, 'fz'), h('b', name || 'Du')), ico('suche', 'lupe'), h('.sucher', wer, h('b', '???'))),
    h('p.suchuhr', 'Suche läuft ', uhr)), h('.suchr', text, h('p.wahlk', 'Am liebsten spiele ich:'), wunschWahl(app), h('.row.wrap.mitte', btn('grau', [ico('x'), 'Suche beenden'], aus), btn('gruen', [ico('play'), 'Solange allein spielen'], allein)),
    h('p.klein.leise', 'Die andere Person sieht deinen Namen, deinen Rang und deinen Titel, sonst nichts. Schreiben kann man sich nicht, nur Zeichen geben.'))))));
  const mal = () => {
    if (!el.isConnected) { clearInterval(tick); if (seite === el) { seite = null; wach(0); } return; } const t = Math.floor((Date.now() - s.seit) / 1000); uhr.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    text.textContent = !s.netz ? 'Der Online-Dienst antwortet gerade nicht. Wir versuchen es weiter.' : t < 40 ? 'Sobald noch jemand sucht, geht es los.' : 'Gerade sucht sonst niemand. Lass die Suche ruhig laufen und spiel solange allein, wir sagen Bescheid.';
    if (n++ % 2 === 0) { const f = hero(frei[Math.floor(Math.random() * frei.length)], 0, 0, null, 'fz'); f.style.filter = 'brightness(0) opacity(.42)'; clear(wer).append(f); } // jede zweite Sekunde ein anderer Schatten statt einer Dauerbewegung, das spart Strom
  };
  tick = setInterval(mal, 1000); mal(); wach(1); return el;
}

/** auch dann aufmerksam machen, wenn die Seite gerade in einem anderen Tab steckt */
function ruf(app) {
  if (app.wecken) app.wecken(); const weg = document.visibilityState !== 'visible'; if (weg) { audio.sleep(0); document.title = 'Jemand ist da!'; setTimeout(() => { if (document.visibilityState !== 'visible') audio.sleep(1); }, 2500); const da = () => { if (document.visibilityState !== 'visible') return; document.title = TITEL; document.removeEventListener('visibilitychange', da); }; document.addEventListener('visibilitychange', da); }
  setTimeout(() => audio.play('neu'), 300); if (navigator.vibrate) try { navigator.vibrate([90, 60, 90]); } catch (e) { /* egal */ }
}
/** Im Menü oder mitten im Einzelspiel: fragen, ob es losgehen soll */
function fragen(app, s, r) {
  const p = r.p[1 - r.me], ses = app.ses, halt = ses && !ses.over && !ses.S.paused; if (halt) ses.cmd({ k: 'pause', v: 1 }); let ja = 0;
  const zeit = h('b'), was = h('span'), d = frage = dialog('Jemand ist da!', [h('.row.mitte', hero(r.me ? 'igel' : 'eule', 2, 2, null, 'fz'), h('div', h('h3', p.n), h('.klein', `Rang ${p.r} · ${titel(lies(p.m).ti, p.r)}`), h('.klein', was))), h('p.klein.mitte', ses && !ses.over ? 'Dein Spiel wird gesichert, du kannst es danach fortsetzen. ' : null, 'Noch ', zeit)],
    [btn('grau', 'Lieber nicht', () => { s.aus(); d.close(); app.toast(ico('suche'), 'Die Suche ist beendet.'); }), btn('gruen', [ico('duo'), 'Mitspielen'], () => { ja = 1; app.net = r; if (app.ses) app.quitGame(); else app.home(); roomPage(app, r); })],
    { fest: 1, zu: () => { frage = null; r.zeige = r.uhr = null; if (!ja && halt && app.ses === ses && !ses.dead && !ses.pm && ses.S.paused) ses.cmd({ k: 'pause', v: 0 }); } });
  const mal = () => { const D = DIFFS[r.mode.d]; zeit.textContent = `${Math.max(0, Math.ceil((r.frist - Date.now()) / 1000))} Sekunden`; was.textContent = D ? `${MAPS[r.set.m].name}, ${D.name}` : ''; }; r.uhr = r.zeige = mal; mal();
}
function melde(app, s, was, r) {
  if (was === 'stand') return; const imRaum = !!(r && r.seite) || !!document.querySelector('.fremdraum'), zu = () => { if (frage) frage.close(); }, offen = seite && seite.isConnected;
  if (was === 'gefunden') { ruf(app); if (offen && !app.ses && !topDialog()) { app.net = r; roomPage(app, r); } else fragen(app, s, r); return; }
  if (r) { r.seite = 0; if (app.net === r) app.net = null; } if (imRaum && !app.ses) closeDialogs(); const n = r && r.p[1 - r.me] ? r.p[1 - r.me].n : 'Die andere Person';
  if (was === 'weiter') { const da = frage || imRaum; zu(); if (imRaum) suchSeite(app); if (da) app.toast(ico('suche'), 'Das hat nicht geklappt, die andere Person ist weg. Die Suche geht weiter.', 4500); }
  else if (was === 'spaet') { zu(); if (imRaum) app.home(); hinweis('Suche beendet', 'Du warst nicht rechtzeitig bereit. Damit niemand umsonst wartet, ist die Suche jetzt aus.'); }
  else if (was === 'fenster') { zu(); if (offen || imRaum) app.home(); hinweis('Suche beendet', 'Du suchst jetzt in einem anderen Fenster weiter. Zwei Fenster auf einmal finden sich nicht.'); }
  else if (was === 'vorbei' && imRaum && !app.ses) { const d = dialog(`${n} ist gegangen`, h('p', 'Möchtest du wieder jemanden suchen?'), [btn('grau', 'Zum Menü', () => { d.close(); app.home(); }), btn('gruen', [ico('suche'), 'Weitersuchen'], () => { d.close(); suchSeite(app); })], { fest: 1 }); }
}
function hinweis(t, x) { const d = dialog(t, h('p', x), [btn('gelb', 'Verstanden', () => d.close())]); }
