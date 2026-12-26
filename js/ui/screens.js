// Alle Menüseiten: Titel, Karten, Baumhaus, Waldbuch, Erfolge, Einstellungen
import { h, clear, ico, hero, glib, pic, btn, num, short, dialog, ask, layer } from './dom.js';
import { logoURL } from './icons.js';
import { store, rankBar, rankTitle, rankOf, ACH, DORD, MEDAL, hasMap, hasTower, buyPerk, refund } from '../app/store.js';
import { PERKS } from '../data/perks.js';
import { MAPS, MAP_ORDER } from '../data/maps.js';
import { DIFFS } from '../data/rounds.js';
import { TOWERS, BUYABLE, ABILITIES } from '../data/towers.js';
import { ENEMIES, TYPE_NAMES, CAMO } from '../data/enemies.js';
import { ESS, REACTIONS, fusionName, mixKey } from '../data/fusion.js';
import { audio } from '../app/audio.js';

const ui = () => document.getElementById('ui');
let cur = null;
export function show(el) { if (cur) cur.remove(); cur = el; if (el) ui().append(el); return el; }
const LV = { 'Anfänger': 1, 'Fortgeschritten': 2, 'Schwierig': 3, 'Experte': 4 };
const head = (t, back, ...x) => h('.kopf', btn('grau', ico('back'), back, { 'aria-label': 'Zurück' }), h('h1.grow', t), x);
const acorns = () => h('.pill', { title: 'Goldeicheln' }, ico('acorn'), num(store.p.acorns));
export const mapPic = (k, c = 'bild') => h('img.' + c, { src: `img/karte-${k}.webp`, alt: MAPS[k].name, draggable: false, loading: 'lazy' });
const medals = k => h('.med', DORD.filter(d => store.p.medals[k + '.' + d]).map(d => ico(MEDAL[d])));

// ---------- Titel ----------
export function title(app) {
  const p = store.p, b = rankBar(p.xp), sv = store.loadGame(), big = (a, i, t, f, x) => { const q = btn(a, [ico(i), t], f, x); q.classList.add('gross'); return q; };
  const free = MAP_ORDER.some(() => p.acorns >= Math.min(...Object.keys(PERKS).filter(k => (p.perks[k] || 0) < PERKS[k].max).map(k => PERKS[k].cost[p.perks[k] || 0]).concat(99)));
  const open = [btn('holz', [ico('house'), 'Baumhaus'], () => perks(app)), btn('rot', [ico('book'), 'Waldbuch'], () => book(app)), btn('lila', [ico('cup'), 'Erfolge'], () => awards(app)), btn('grau', ico('gear'), () => settings(app), { 'aria-label': 'Einstellungen', title: 'Einstellungen' })];
  if (free && p.spent + p.acorns > 1) open[0].append(ico('star'));
  setTimeout(() => updateHint(app), 0); return show(h('.scr.titel', h('.oben', h('.card.rang', h('.zahl', b.r), h('.grow', h('h3', { style: 'margin:0' }, rankTitle(b.r)), h('.balken', { title: `${num(b.have)} von ${num(b.need)} Erfahrung` }, h('i', { style: `width:${b.f * 100}%` })))), h('.grow'), acorns()),
    h('img.logo', { src: logoURL(), alt: 'Glibberalarm' }), h('.unter', 'Rettet den Kuchen!'),
    h('.row.wrap.mitte', sv ? big('gruen', 'play', ['Weiter', h('span.klein', { style: 'font:700 13px Grandstander' }, `${MAPS[sv.S.map].name}, Runde ${sv.S.round}`)], () => app.resume(sv.S, sv.me || 0, sv.cp)) : null, big(sv ? 'gelb' : 'gruen', sv ? 'star' : 'play', sv ? 'Neues Spiel' : 'Spielen', () => maps(app)), big('blau', 'duo', 'Zu zweit', () => app.online())), h('.row.wrap.mitte', open)));
}

/** Hinweis auf eine neue Fassung, nur im Titelbild */
export function updateHint(app) { const t = document.querySelector('.titel .oben'); if (t && app.update && !t.querySelector('.neu')) { const b = btn('gruen', 'Neue Fassung laden', () => { b.disabled = true; app.update(); }); b.classList.add('mini', 'neu'); t.children[1].style.cssText = 'text-align:center'; t.children[1].append(b); } }

// ---------- Kartenwahl ----------
export function maps(app, o = {}) {
  const pick = o.pick || (k => diff(app, k)); return show(h('.scr.seite', head(o.title || 'Wohin geht es?', o.back || (() => app.home()), acorns()), h('.roll', h('.karten', MAP_ORDER.map(k => {
    const M = MAPS[k], ok = o.has ? o.has(k) : hasMap(k), b = store.p.best[k]; return h('button.card.karte' + (ok ? '' : '.aus.zu'), { onclick: () => { audio.play(ok ? 'klick' : 'nein'); if (ok) pick(k); }, 'aria-label': M.name }, mapPic(k), medals(k), ok ? null : h('.schloss', ico('lock'), 'Ab Rang ' + M.rank), h('.row.wrap', { style: 'margin-top:5px;justify-content:space-between;gap:2px 8px' }, h('h3', { style: 'margin:0' }, M.name), h('span.stufe.s' + LV[M.level], M.level)), h('.klein.leise', b ? `Beste Runde: ${b}` : M.desc));
  })))));
}
export function diff(app, k, o = {}) {
  const M = MAPS[k], go = o.go || (d => app.start(k, d)), d = dialog(M.name, [h('p.mitte', M.desc), h('.col', DORD.map(x => { const D = DIFFS[x], n = store.p.medals[k + '.' + x]; return h('button.card.row', { style: 'text-align:left', onclick: async () => { audio.play('klick'); if (!o.go && store.loadGame() && !(await ask('Neues Spiel beginnen?', 'Dein gespeichertes Spiel wird dabei ersetzt.', 'Neu beginnen', 'Zurück', 'gruen'))) return; d.close(); go(x); } }, h('.zf', { style: `width:14px;align-self:stretch;border-radius:7px;border:3px solid var(--ink);background:${D.col}` }), h('.grow', h('h3', D.name), h('.klein', D.d)), n ? ico(MEDAL[x]) : h('.row', { style: 'gap:2px' }, '+' + D.acorns, ico('acorn'))); }))], [btn('grau', 'Zurück', () => d.close())]); return d;
}

// ---------- Baumhaus ----------
export function perks(app) {
  const p = store.p, r = show(h('.scr.seite', head('Baumhaus', () => app.home(), acorns()), h('.roll', h('p', { style: 'color:#fff6df' }, 'Goldeicheln gibt es für Medaillen, neue Ränge und Erfolge. Tausche sie hier gegen dauerhafte Verbesserungen.'), h('.liste', Object.keys(PERKS).map(k => {
    const P = PERKS[k], l = p.perks[k] || 0, c = P.cost[l], full = l >= P.max; const b = btn(full ? 'grau' : 'gelb', full ? 'Fertig' : [ico('acorn'), c], () => { if (buyPerk(k)) { audio.play('ausbau'); app.awards(); const y = r.querySelector('.roll').scrollTop; perks(app).querySelector('.roll').scrollTop = y; } }, { disabled: full || p.acorns < c }); b.classList.add('mini'); b.style.minWidth = '78px';
    return h('.card.perk', h('.grow', h('h3', P.name), h('.stf', Array.from({ length: P.max }, (_, i) => h('i' + (i < l ? '.an' : '')))), h('.klein', { style: 'margin-top:4px' }, full ? P.d(l) : l ? [P.d(l), h('br'), h('span.leise', 'Als Nächstes: ' + P.d(l + 1))] : P.d(1))), b);
  })), p.spent ? h('.row.mitte', { style: 'margin:12px' }, btn('grau', 'Alles zurückgeben', async () => { if (await ask('Alles zurückgeben?', `Du bekommst alle ${p.spent} ausgegebenen Goldeicheln zurück und kannst sie neu verteilen.`, 'Zurückgeben', 'Abbrechen', 'gelb')) { refund(); perks(app); } })) : null))); return r;
}

// ---------- Waldbuch ----------
const TAB = [['anl', 'Anleitung'], ['tue', 'Türme'], ['gli', 'Glibber'], ['kom', 'Mischungen'], ['rea', 'Reaktionen']];
export function book(app, tab = 'anl', o = {}) {
  const body = h('.roll'), go = t => { tab = t; for (const b of tabs.children) b.classList.toggle('an', b.dataset.t === t); clear(body).append(PAGES[t](app)); body.scrollTop = 0; }; const tabs = h('.tabs', TAB.map(([k, n]) => { const b = btn('grau', n, () => go(k)); b.dataset.t = k; return b; }));
  const el = h('.scr.seite', o.over ? { style: 'z-index:60;background:rgba(43,29,58,.92)' } : null, head('Waldbuch', () => (o.over ? el.close() : app.home())), tabs, body); go(tab); if (o.over) { ui().append(el); layer(el); } else show(el); return el;
}
const line = (i, t, d) => h('.card', typeof i === 'string' ? pic(i) : i, h('.grow', h('h3', t), h('.klein', d)));
const PAGES = {
  anl: () => h('.liste', [
    line('i:cake', 'Worum geht es?', 'Die Glibber wollen den Picknickkuchen. Jeder Glibber, der ankommt, frisst so viele Stücke, wie er Schichten hat. Ist der Kuchen weg, ist das Spiel vorbei.'),
    line('h:igel', 'Aufstellen', 'Zieh ein Tier aus dem Laden auf die Karte. Oder tippe es an und dann auf den Platz. Kurven sind besonders gut, dort bleiben die Glibber lange in Reichweite.'),
    line('i:leaf', 'Ausbauen', 'Jeder Turm hat zwei Wege mit je vier Stufen. Ein Weg geht bis Stufe 4, der andere dann nur bis Stufe 2. Stufe 4 bringt oft eine Fähigkeit, die du unten links auslöst.'),
    line('i:fuse', 'Mischen', 'Zwei verschiedene Türme lassen sich verschmelzen. Der erste behält seine Angriffe und bekommt die Kraft des zweiten dazu. Je weiter der zweite ausgebaut war, desto stärker. Es gibt 306 Mischungen.'),
    line('f:hase.hirsch+ente', 'Zweimal mischen', 'In einen Turm passt noch eine zweite Zutat. Alle drei müssen verschiedene Arten sein, und eine Zutat darf selbst nicht gemischt sein. Die zweite kostet etwas mehr. Welche zuerst in den Kessel kommt, ist egal. So entstehen 2.448 Doppelmischungen.'),
    line('i:target', 'Ziel wählen', 'Türme können den ersten, letzten, nächsten oder stärksten Glibber angreifen. Fliegende Enten bekommen stattdessen eine Flugbahn.'),
    line('i:chart', 'Schadensanalyse', 'Die drei Balken oben klappen eine Liste auf und wieder zu: Welcher Turm macht wie viel Schaden, in dieser Runde oder im ganzen Spiel? Die Platznummer steht auch am Turm. Bremser und Helfer lohnen sich auch ohne eigenen Schaden.'),
    line('i:camo', 'Getarnte Glibber', 'Tragen eine Blättermaske. Nur Türme mit Tarnblick sehen sie. Der Igel lernt ihn auf dem roten Weg, die Eule kann es von Anfang an.'),
    line('i:regen', 'Sprudel-Glibber', 'Wachsen Schicht für Schicht nach, wenn du sie nicht schnell genug platzen lässt.'),
    line('i:crust', 'Verkrustete Glibber', 'Bosse und Krokant-Glibber mit Kruste halten doppelt so viel aus.'),
    line('i:duo', 'Zu zweit', 'Ihr verteidigt denselben Kuchen, jeder mit eigenem Gold und eigenen Türmen. Ihr könnt euch Gold schenken, Stellen zeigen und sogar eure Türme miteinander mischen. Solche Mischungen sind eine Stufe stärker.'),
    line('i:acorn', 'Goldeicheln', 'Gibt es für Medaillen, Ränge und Erfolge. Im Baumhaus tauschst du sie gegen dauerhafte Vorteile. Im ganzen Spiel gibt es nichts zu kaufen.'),
    line('i:play', 'Tasten am PC', 'Leertaste: Runde starten und Tempo. 1 bis 9: Turm wählen. Q und W: ausbauen. F: mischen. X: verkaufen. Tab: Ziel. A: Fähigkeit. S: Schadensanalyse. Umschalt beim Setzen: gleich noch einen.'),
  ]),
  tue: () => h('.liste', BUYABLE.map(k => { const T = TOWERS[k], ok = hasTower(k); return h('button.card' + (ok ? '' : '.aus'), { style: 'text-align:left', onclick: () => { audio.play('klick'); towerPage(k); } }, hero(k), h('.grow', h('h3', T.name), h('.klein', ok ? T.kind + ' · ' + num(T.cost) + ' Gold' : 'Ab Rang ' + T.rank), h('.klein.leise', T.desc))); })),
  gli: () => h('.liste', ENEMIES.map((E, i) => { const s = store.p.seen[E.key] || i === 0 || store.p.st.kinds[E.key], n = store.p.st.kinds[E.key] || 0, imm = Object.keys(TYPE_NAMES).filter(b => E.imm & b).map(b => TYPE_NAMES[b]); const f = glib(i); if (!s) f.style.filter = 'brightness(0) opacity(.45)'; return h('.card' + (E.boss ? '.gold' : ''), f, h('.grow', h('h3', s ? E.name : '???'), h('.klein', s ? E.desc : 'Noch nicht begegnet.'), s ? h('.klein.leise', `${E.hp > 1 ? num(E.hp) + ' Leben · ' : ''}frisst ${num(E.total)} ${E.total === 1 ? 'Stück' : 'Stücke'}${imm.length ? ' · immun: ' + imm.join(', ') : ''}${E.key === 'G' ? ' · getarnt' : ''} · geplatzt: ${short(n)}`) : null)); })),
  kom: () => {
    const { fus, fus2 } = store.p, n = Object.keys(fus).length, n2 = Object.keys(fus2).length, box = h('.liste'), oben = h('.row.wrap.wahlr'), dazu = h('.row.wrap.wahlr'); let a = 'igel', z = '';
    // a = der Turm, der bleibt; z = schon gewählte erste Zutat (leer: einfache Mischungen)
    const draw = () => {
      clear(box); if (z === a) z = '';
      for (const b of BUYABLE) if (b !== a && b !== z) { const mx = mixKey(z, b), known = (z ? fus2 : fus)[a + '+' + mx], im = hero(a, known ? 2 : 0, known ? 2 : 0, known ? mx : null); if (!known) im.style.filter = 'brightness(0) opacity(.4)'; box.append(h('.card' + (known ? '.gold' : ''), im, h('.grow', h('h3', known ? fusionName(a, mx) : '???'), h('.klein', [a, z, b].filter(Boolean).map(k => TOWERS[k].short).join(' + ')), h('.klein.leise', known ? [z, b].filter(Boolean).map(k => ESS[k].t + ': ' + ESS[k].d).join(' ') : 'Noch nicht gemischt.')))); }
      for (const x of oben.children) x.classList.toggle('an', x.dataset.k === a); for (const x of dazu.children) { x.classList.toggle('an', x.dataset.k === z); x.hidden = x.dataset.k === a; }
    };
    const knopf = (k, tu) => { const b = btn('grau', k ? hero(k) : ico('x'), () => { tu(k); draw(); }, { 'aria-label': k ? TOWERS[k].name : 'keine Zutat', title: k ? TOWERS[k].name : 'keine Zutat' }); b.classList.add('rund'); b.dataset.k = k; if (k) b.firstChild.style.cssText = 'width:42px;height:40px;margin:-6px'; return b; };
    oben.append(...BUYABLE.map(k => knopf(k, x => { a = x; }))); dazu.append(...['', ...BUYABLE].map(k => knopf(k, x => { z = x; }))); draw();
    const stand = (t, v, m) => h('.grow', h('p', { style: 'color:#fff6df;margin:0 0 4px' }, `${t}: ${num(v)} von ${num(m)}`), h('.balken', h('i', { style: `width:${v / m * 100}%` })));
    return h('div', h('.row', { style: 'gap:14px;margin-bottom:8px;align-items:flex-end' }, stand('Einfach', n, 306), stand('Doppelt', n2, 2448)), h('p.wahlt', 'Dieser Turm bleibt:'), oben, h('p.wahlt', 'Schon drin, für Doppelmischungen:'), dazu, box);
  },
  rea: () => h('div', h('p', { style: 'color:#fff6df' }, 'Treffen verschiedene Kräfte denselben Glibber, passiert mehr als die Summe. Diese Reaktionen kennt der Wald:'), h('.liste', Object.values(REACTIONS).map((R, i) => line(['b:honig', 'b:eis', 'b:stinki', 'b:sterne'][i] || 'i:star', R.name || R.n, R.d)))),
};
function towerPage(k) {
  const T = TOWERS[k], st = store.p.st, path = (l, i, n) => h('.card', { style: 'display:block' }, h('.row', ico(i), h('h3', { style: 'margin:0' }, n)), h('ol', { style: 'margin:4px 0 0;padding-left:20px' }, l.map(u => h('li.klein', { style: 'margin-bottom:3px' }, h('b', `${u.n} (${num(u.c)}): `), u.d))));
  const d = dialog(T.name, [h('.row', h('.col', hero(k, 0, 0, null, 'fz')), h('.grow', h('p', T.desc), h('p.klein.leise', `${T.kind} · ${num(T.cost)} Gold · aufgestellt: ${num(st.built[k] || 0)} · Schaden: ${short(st.tpops[k] || 0)}`))), h('.row.mitte', { style: 'align-items:flex-end' }, hero(k, 4, 2, null, 'fz'), hero(k, 2, 4, null, 'fz')), h('.col', path(T.A, 'leaf', 'Grüner Weg'), path(T.B, 'berry', 'Roter Weg'), h('.card', { style: 'display:block' }, h('.row', ico('fuse'), h('h3', { style: 'margin:0' }, ESS[k].t)), h('p.klein', { style: 'margin:4px 0 0' }, 'Als Zutat beim Mischen: ' + ESS[k].d)))], [btn('gelb', 'Schließen', () => d.close())]);
}

// ---------- Erfolge und Statistik ----------
export function awards(app, tab = 0) {
  const p = store.p, body = h('.roll'), done = ACH.filter(a => p.ach[a[0]]).length, go = t => { tabs.forEach((b, i) => b.classList.toggle('an', i === t)); clear(body).append(t ? stats() : h('.liste', [...ACH].sort((a, b) => !!p.ach[a[0]] - !!p.ach[b[0]]).map(a => { const ok = p.ach[a[0]], v = Math.min(a[5](p), a[4]); const im = pic(a[6]); if (!ok) im.style.filter = 'grayscale(1) opacity(.6)'; return h('.card' + (ok ? '.gold' : ''), im, h('.grow', h('h3', a[1]), h('.klein', a[2]), ok ? h('.klein.leise', 'Geschafft') : h('.balken', { style: 'margin-top:4px', title: `${num(v)} von ${num(a[4])}` }, h('i', { style: `width:${v / a[4] * 100}%` }))), h('.row', { style: 'gap:1px' }, '+' + a[3], ico('acorn'))); }))); };
  const tabs = ['Erfolge ' + done + '/' + ACH.length, 'Statistik'].map((t, i) => btn('grau', t, () => go(i))); const el = show(h('.scr.seite', head('Erfolge', () => app.home(), acorns()), h('.tabs', tabs), body)); go(tab); return el;
}
function stats() {
  const p = store.p, s = p.st, sum = o => Object.values(o).reduce((a, b) => a + b, 0), top = Object.entries(s.tpops).filter(([k]) => TOWERS[k] && !TOWERS[k].hidden).sort((a, b) => b[1] - a[1]).slice(0, 5), fav = Object.entries(s.built).sort((a, b) => b[1] - a[1])[0], t = Math.floor(s.time / 60);
  const z = [['i:star', 'Rang', `${rankOf(p.xp)} · ${rankTitle(rankOf(p.xp))}`], ['i:clock', 'Spielzeit', t < 60 ? `${t} Min.` : `${Math.floor(t / 60)} Std. ${t % 60} Min.`], ['i:play', 'Spiele', `${num(s.games)} gespielt, ${num(s.wins)} gewonnen`], ['i:duo', 'Zu zweit', `${num(s.coop)} gespielt, ${num(s.coopWins)} gewonnen`], ['g:0', 'Geplatzte Glibber', num(s.pops)], ['g:11', 'Besiegte Bosse', num(sum(s.boss))], ['i:cup', 'Runden überstanden', `${num(s.rounds)}, höchste: ${s.maxRound}`], ['i:cake', 'Verlorene Kuchenstücke', num(s.leaks)], ['i:ok', 'Runden ohne Verlust', num(s.clean)], ['h:biber', 'Türme aufgestellt', num(sum(s.built))], ['i:leaf', 'Ausbauten', `${num(s.ups)}, davon ${num(s.max)} auf Stufe 4`], s.topT.n && TOWERS[s.topT.t] ? ['i:chart', 'Stärkster Turm in einer Runde', `${s.topT.es ? fusionName(s.topT.t, s.topT.es) : TOWERS[s.topT.t].name}: ${num(s.topT.n)} Schaden in Runde ${s.topT.r}`] : null, ['i:fuse', 'Verschmelzungen', `${num(s.fuse)}, ${Object.keys(p.fus).length} verschiedene`], ['f:hase.hirsch+ente', 'Doppelmischungen', `${num(s.fuse2)}, ${num(Object.keys(p.fus2).length)} verschiedene`], ['i:bolt', 'Fähigkeiten', num(s.abil)], ['b:tropfen', 'Reaktionen', num(s.rx)], ['i:gift', 'Verschenktes Gold', num(s.gift)], fav ? ['h:' + fav[0], 'Lieblingsturm', `${TOWERS[fav[0]].name}, ${num(fav[1])} Mal`] : null].filter(Boolean);
  return h('div', h('.liste', z.map(([i, n, v]) => line(i, n, v))), top.length ? h('h2', { style: 'color:#fff6df;margin:14px 0 6px' }, 'Stärkste Türme nach Schaden') : null, h('.col', top.map(([k, n]) => h('.card.row', hero(k), h('.grow', h('h3', TOWERS[k] ? TOWERS[k].name : k), h('.balken', h('i', { style: `width:${n / top[0][1] * 100}%` }))), h('b', short(n))))));
}
export const statsPage = app => awards(app, 1);

// ---------- Einstellungen ----------
export function settings(app) {
  const s = store.p.set, sl = (k, i) => h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: s[k], 'aria-label': i, oninput: e => { s[k] = +e.target.value; audio.vol(s.sound, s.music); if (k === 'sound') audio.play('plopp'); store.save(); } }), sw = (k, f) => { const b = btn(s[k] ? 'gruen' : 'grau', s[k] ? 'An' : 'Aus', () => { s[k] = s[k] ? 0 : 1; b.textContent = s[k] ? 'An' : 'Aus'; b.classList.toggle('gruen', !!s[k]); b.classList.toggle('grau', !s[k]); store.save(); app.apply(); if (f) f(); }); b.classList.add('mini', 'schalter'); return b; };
  const Q = [['auto', 'Automatisch'], ['hoch', 'Schön'], ['spar', 'Sparsam']], qb = Q.map(([k, n]) => { const b = btn(s.q === k ? 'gelb' : 'grau', n, () => { s.q = k; qb.forEach((x, i) => { x.classList.toggle('gelb', Q[i][0] === k); x.classList.toggle('grau', Q[i][0] !== k); }); store.save(); app.apply(); }); b.classList.add('mini'); return b; });
  const name = h('input', { type: 'text', maxLength: 14, value: store.p.name, placeholder: 'Dein Name', 'aria-label': 'Dein Name', oninput: e => { store.p.name = e.target.value.trim(); store.save(); } });
  const f = (t, ...x) => h('.feld', h('span', t), h('.grow.row.wrap', x));
  const d = dialog('Einstellungen', [f('Name', name), f('Musik', sl('music', 'Musik')), f('Töne', sl('sound', 'Töne')), f('Grafik', qb), f('Wackeln', sw('shake')), f('Comicwörter', sw('words')), f('Kamera folgt', sw('sway')), h('.row.wrap.mitte', { style: 'margin-top:10px' }, app.installable && app.installable() ? btn('gruen', 'App installieren', () => app.install()) : null, btn('blau', [ico('save'), 'Spielstand'], () => backup(app, d)), btn('grau', 'Über das Spiel', about))], [btn('gelb', 'Fertig', () => d.close())]); return d;
}
function backup(app, par) {
  const ta = h('textarea', { rows: 4, 'aria-label': 'Spielstand als Text', style: 'font-size:12px;word-break:break-all' }), info = h('p.klein', 'Kopiere den Text auf ein anderes Gerät und füge ihn dort hier ein.');
  ta.value = store.export(); const d = dialog('Spielstand', [info, ta], [btn('blau', 'Kopieren', async () => { try { await navigator.clipboard.writeText(ta.value); info.textContent = 'Kopiert!'; } catch (e) { ta.select(); info.textContent = 'Bitte von Hand kopieren.'; } }), btn('gruen', 'Einfügen und laden', async () => { if (ta.value === store.export()) { info.textContent = 'Füge zuerst den Text vom anderen Gerät ein.'; return; } if (!(await ask('Spielstand ersetzen?', 'Der Fortschritt auf diesem Gerät wird überschrieben.', 'Ersetzen'))) return; if (store.import(ta.value)) { d.close(); par.close(); app.apply(); app.home(); } else info.textContent = 'Dieser Text ist kein gültiger Spielstand.'; }), btn('rot', 'Alles löschen', async () => { if (await ask('Wirklich alles löschen?', 'Rang, Goldeicheln, Medaillen und Erfolge gehen unwiderruflich verloren.', 'Alles löschen')) { store.reset(); d.close(); par.close(); app.home(); } }), btn('grau', 'Zurück', () => d.close())]);
}
function about() { const d = dialog('Glibberalarm', [h('p', 'Ein Turmverteidigungsspiel für eine oder zwei Personen. Ohne Werbung, ohne Käufe, ohne Tracking.'), h('p.klein', 'Figuren, Karten, Töne und Musik sind eigens für dieses Spiel entstanden. Schriften: Londrina Solid von Marcelo Magalhães und Grandstander von Tyler Finck, beide unter der SIL Open Font License. 3D-Darstellung: three.js, MIT-Lizenz. Mehrspieler: Firebase, Apache-Lizenz 2.0.')], [btn('gelb', 'Schließen', () => d.close())]); }
