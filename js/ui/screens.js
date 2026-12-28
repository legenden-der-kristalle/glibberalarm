// Alle Menüseiten: Titel, Karten, Baumhaus, Waldbuch, Erfolge, Einstellungen
import { STAND } from '../version.js';
import { h, clear, ico, hero, glib, pic, geheimBald, nachArt, btn, num, short, dialog, ask, layer } from './dom.js';
import { logoURL, geheimURL } from './icons.js';
import { store, rankBar, titel, rankOf, ACH, DORD, MEDAL, hasMap, hasTower, hasDiff, hartZahl, STUFE3, buyPerk, refund, zurueck, stand, lernt, lektionen, meisterZahl } from '../app/store.js';
import { PERKS } from '../data/perks.js';
import { listen, punkte as mispunkte } from './missionen.js';
import { passKnopf, passSeite } from './pass.js';
import { missionen } from '../app/missionen.js';
import { MAPS, MAP_ORDER } from '../data/maps.js';
import { DIFFS } from '../data/rounds.js';
import { TOWERS, BUYABLE, KATEGORIEN, sortiert, PAARE, DREIER } from '../data/towers.js';
import { ENEMIES, TYPE_NAMES } from '../data/enemies.js';
import { ESS, REACTIONS, fusionName, essenz, mixKey } from '../data/fusion.js';
import { audio } from '../app/audio.js';
import { saves } from './staende.js';
import { vitrine, vitrineNeu } from './vitrine.js';
import { KUCHEN, KUCHENL, SKINKLASSE, SKINPREIS } from '../data/vitrine.js';
import { schulSeite, gelernt, klassenName } from './schule.js';
import { klasse } from '../data/schule.js';
import { BLECH } from '../app/mitspieler.js';
import { GEHEIMES, GEHEIM_ZAHL, gefunden } from '../data/geheim.js';
import { funde, kuchenZahl, skinZahl } from '../app/vitrine.js';

const ui = () => document.getElementById('ui');
let cur = null;
export function show(el) { if (cur) cur.remove(); cur = el; if (el) ui().append(el); return el; }
/** liegt eine Menüseite über dem Bild? Dann steht die Szene dahinter still */
export const verdeckt = () => !!cur && cur.isConnected && cur.classList.contains('seite');
const LV = { 'Anfänger': 1, 'Fortgeschritten': 2, 'Schwierig': 3, 'Experte': 4 };
export const head = (t, back, ...x) => h('.kopf', btn('grau', ico('back'), back, { 'aria-label': 'Zurück' }), h('h1.grow', t), x);
export const acorns = () => h('.pill', { title: 'Goldeicheln' }, ico('acorn'), num(store.p.acorns));
export const mapPic = (k, c = 'bild') => h('img.' + c, { src: `img/karte-${k}.webp`, alt: MAPS[k].name, draggable: false, loading: 'lazy' });
const medals = k => h('.med', DORD.filter(d => store.p.medals[k + '.' + d]).map(d => ico(MEDAL[d])));

// ---------- Titel ----------
export function title(app) {
  const p = store.p, b = rankBar(p.xp), sv = store.loadGame(), big = (a, i, t, f, x) => { const q = btn(a, [ico(i), t], f, x); q.classList.add('gross'); return q; };
  const free = kaufbar() && p.spent + p.acorns > 1, lern = lernt().length > 0;
  const open = [btn('holz', [ico('house'), 'Baumhaus'], () => perks(app, !free && lern ? 1 : 0)), btn('rot', [ico('book'), 'Waldbuch'], () => book(app)), btn('lila', [ico('cup'), 'Erfolge'], () => awards(app)), btn('gelb', [ico('vitrine'), 'Vitrine'], () => vitrine(app)), btn('blau', [ico('save'), 'Spielstände'], () => saves(app))];
  const mis = btn('gruen', [ico('mission'), 'Missionen', mispunkte(missionen().d)], () => missionsSeite(app)); mis.classList.add('mis'); open.unshift(mis);
  if (free || lern) open[1].append(ico('star', 'merk')); if (vitrineNeu()) open[4].append(ico('star', 'merk')); if (!p.konto && b.r >= 5 && app.cloud.auto()) open[5].append(ico('star', 'merk')); open.unshift(passKnopf(app));
  return show(h('.scr.titel', h('.oben', h('.card.rang', h('.zahl', b.r), h('.grow', h('h3', { style: 'margin:0' }, titel(store.p.ti, b.r)), h('.balken', { title: `${num(b.have)} von ${num(b.need)} Erfahrung` }, h('i', { style: `width:${b.f * 100}%` })))), h('.grow'), acorns(), btn('grau', ico('gear'), () => settings(app), { 'aria-label': 'Einstellungen', title: 'Einstellungen', className: 'btn grau mini zahn' })),
    app.wipp = h('img.logo', { src: logoURL(), alt: 'Glibberalarm' }), h('.unter', 'Rettet den Kuchen!'),
    h('.row.wrap.mitte.grosse' + (sv ? '.drei' : ''), sv ? big('gruen', 'play', ['Weiter', h('span.klein', { style: 'font:700 13px Grandstander' }, `${MAPS[sv.S.map].name}, Runde\u00a0${sv.S.round}`)], () => app.resume(sv.S, sv.me || 0, sv.cp)) : null, big(sv ? 'gelb' : 'gruen', sv ? 'star' : 'play', sv ? 'Neues Spiel' : 'Spielen', () => maps(app)), big('blau', app.suche && app.suche.an ? 'suche' : 'duo', app.suche && app.suche.an ? ['Zu zweit', h('span.klein', { style: 'font:700 13px Grandstander' }, 'Suche läuft')] : 'Zu zweit', () => app.online())), h('.neben', open)));
}


// ---------- Kartenwahl ----------
let zuletzt = ''; // zuletzt gewählte Karte: Dorthin rollt die Liste beim nächsten Mal
export function maps(app, o = {}) {
  const pick = k => { zuletzt = k; (o.pick || (m => diff(app, m)))(k); }, karte = {}, sprung = {};
  const eine = k => { const M = MAPS[k], ok = o.has ? o.has(k) : hasMap(k), b = store.p.best[k]; return karte[k] = h('button.card.karte' + (ok ? '' : '.aus.zu'), { onclick: () => { audio.play(ok ? 'klick' : 'nein'); if (ok) pick(k); }, 'aria-label': M.name }, h('.kbild', mapPic(k), medals(k), ok ? h('.kfund' + (gefunden(store.p.fund, k) > 2 ? '.voll' : ''), { title: 'gefundene Geheimnisse' }, ico('geheim'), gefunden(store.p.fund, k) + '/3') : h('.schloss', ico('lock'), 'Ab Rang ' + M.rank)), h('.ktext', h('h3', M.name), h('.klein.leise', b ? `Beste Runde: ${b}` : M.desc))); };
  const teile = Object.keys(LV).map(l => { const t = h('.kstufe', h('span.stufe.s' + LV[l], l)); sprung[l] = t; return [t, h('.karten', MAP_ORDER.filter(k => MAPS[k].level === l).map(eine))]; });
  const roll = h('.roll', teile), zu = (e, q) => { roll.scrollTop += e.getBoundingClientRect().top - roll.getBoundingClientRect().top - q; };
  const el = show(h('.scr.seite', head(o.title || 'Wohin geht es?', o.back || (() => app.home()), h('.kwahl', Object.keys(LV).map(l => h('button.stufe.s' + LV[l], { onclick: () => { audio.play('klick'); zu(sprung[l], 0); } }, l))), acorns()), roll));
  if (karte[zuletzt]) zu(karte[zuletzt], 40); return el;
}
export function diff(app, k, o = {}) {
  const M = MAPS[k], r = o.duo, go = o.go || (d => app.start(k, d, o.blech)); // duo = Raum, blech = zu zweit mit dem Computer
  const zeile = (D, t, x, zu, f) => h('button.card.row' + (zu ? '.aus.gesperrt' : ''), { style: 'text-align:left', onclick: f }, h('.zf', { style: `width:14px;align-self:stretch;border-radius:7px;border:3px solid var(--ink);background:${zu ? '#8d7a90' : D.col}` }), h('.grow', h('h3', D.name), t), x);
  /** gesperrt: zeigt je Person, welche der drei Medaillen auf dieser Karte noch fehlen */
  const gesperrt = (x, D) => {
    const l = r ? [0, 1].filter(i => r.p[i]).map(i => [r.p[i].n, r.geschafft(i, k), r.stand(i, k) & 16]) : [['', STUFE3.map(d => store.p.medals[k + '.' + d])]];
    const text = x === 'albtraum' ? (r ? 'Öffnet sich, wenn ihr beide hier Leicht, Mittel und Schwer geschafft habt.' : 'Öffnet sich, wenn du hier Leicht, Mittel und Schwer geschafft hast.') : 'Öffnet sich zusammen mit Albtraum. ' + D.d;
    return zeile(D, [h('.klein', text), x === 'albtraum' ? h('.goldst' + (r ? '' : '.oben'), l.map(([n, g, auf]) => h('span.goldp', n ? h('b.klein', n + ':') : null, auf ? ico('ok') : STUFE3.map((d, i) => ico(MEDAL[d], g[i] ? '' : 'fehlt'))))) : null], ico('lock'), 1, () => audio.play('nein'));
  };
  /** Kuchendämmerung im Einzelspiel: Hinweis und Weg zum Spiel zu zweit */
  const nurDuo = (x, D, n) => zeile(D, h('.klein', 'Nur zu zweit: ' + D.d), n ? ico(MEDAL[x]) : ico('duo'), 1, async () => { audio.play('klick'); if (await ask(D.name, 'Diese Schwierigkeit gibt es nur zu zweit. Such dir jemanden zum Mitspielen, lade jemanden ein oder nimm den Computer dazu. Auf dieser Karte musst du Leicht, Mittel und Schwer geschafft haben, eine Person, die mitspielt, ebenfalls.', 'Zu zweit', 'Zurück', 'blau')) { d.close(); app.online(); } });
  const d = dialog(M.name, [h('p.mitte', M.desc), h('.col.stufen', DORD.map(x => {
    const D = DIFFS[x], n = store.p.medals[k + '.' + x]; if (D.duo && !r && !o.blech) return nurDuo(x, D, n); if (!(r ? r.darf(k, x) : hasDiff(x, k, o.blech))) return gesperrt(x, D);
    return zeile(D, h('.klein', D.d), n ? ico(MEDAL[x]) : h('.row', { style: 'gap:2px' }, '+' + D.acorns, ico('acorn')), 0, async () => { audio.play('klick'); if (!o.go && store.loadGame() && !(await ask('Neues Spiel beginnen?', 'Dein laufendes Spiel wird dabei ersetzt. Unter „Spielstände“ kannst du es vorher sichern.', 'Neu beginnen', 'Zurück', 'gruen'))) return; d.close(); go(x); });
  }))], [btn('grau', 'Zurück', () => d.close())], { cls: 'stufdlg' }); return d;
}

// ---------- Missionen ----------
export function missionsSeite(app) {
  const o = { hin: k => diff(app, k), neu: () => { const y = roll.scrollTop; missionsSeite(app).querySelector('.roll').scrollTop = y; }, pass: () => passSeite(app) }, roll = h('.roll', listen(o), h('p.klein.mishilf', 'Missionen zählen im Einzelspiel und zu zweit. Um Mitternacht gibt es drei neue für den Tag, jeden Montag drei für die Woche. Wer eine auslässt, verliert nichts. Ab Rang 8 und noch einmal ab Rang 20 werden die Ziele schwerer.'));
  return show(h('.scr.seite', head('Missionen', () => app.home(), acorns()), roll));
}

// ---------- Baumhaus ----------
/** reichen die Eicheln für irgendeinen Vorteil? */
const kaufbar = () => Object.keys(PERKS).some(k => { const l = store.p.perks[k] || 0; return l < PERKS[k].max && store.p.acorns >= PERKS[k].cost[l]; });
export function perks(app, tab = 0) {
  const p = store.p, neu = () => { const y = r.querySelector('.roll').scrollTop; perks(app, tab).querySelector('.roll').scrollTop = y; }, tabs = [['Vorteile', kaufbar()], ['Turmschule', lernt().length]].map(([t, x], i) => { const b = btn('grau', [t, x ? ico('star') : null], () => perks(app, i)); b.classList.toggle('an', i === tab); return b; });
  const r = show(h('.scr.seite', head('Baumhaus', () => app.home(), acorns()), h('.tabs', tabs), h('.roll', tab ? schulSeite(app, neu) : [h('p', { style: 'color:#fff6df' }, 'Goldeicheln gibt es für neue Medaillen, jeden zweiten Rang, Erfolge und Missionen. Tausche sie hier gegen dauerhafte Verbesserungen.'), h('.liste', Object.keys(PERKS).map(k => {
    const P = PERKS[k], l = p.perks[k] || 0, c = P.cost[l], full = l >= P.max; const b = btn(full ? 'grau' : 'gelb', full ? 'Fertig' : [ico('acorn'), c], () => { if (buyPerk(k)) { audio.play('ausbau'); app.awards(); neu(); } }, { disabled: full || p.acorns < c }); b.classList.add('mini'); b.style.minWidth = '78px';
    return h('.card.perk', h('.grow', h('h3', P.name), h('.stf', Array.from({ length: P.max }, (_, i) => h('i' + (i < l ? '.an' : '')))), h('.klein', { style: 'margin-top:4px' }, full ? P.d(l) : l ? [P.d(l), h('br'), h('span.leise', 'Als Nächstes: ' + P.d(l + 1))] : P.d(1))), b);
  })), zurueck() ? h('.row.mitte', { style: 'margin:12px' }, btn('grau', 'Alles zurückgeben', async () => { if (await ask('Alles zurückgeben?', `Du bekommst alle ${zurueck()} Goldeicheln zurück, die in deinen Vorteilen stecken, und kannst sie neu verteilen.`, 'Zurückgeben', 'Abbrechen', 'gelb')) { refund(); perks(app); } })) : null]))); return r;
}

// ---------- Waldbuch ----------
const TAB = [['anl', 'Anleitung'], ['alb', 'Album'], ['tue', 'Türme'], ['gli', 'Glibber'], ['kom', 'Mischungen'], ['rea', 'Reaktionen']];
export function book(app, tab = 'anl', o = {}) {
  const body = h('.roll'), go = t => { tab = t; for (const b of tabs.children) b.classList.toggle('an', b.dataset.t === t); clear(body).append(PAGES[t](app)); body.scrollTop = 0; }; const tabs = h('.tabs', TAB.map(([k, n]) => { const b = btn('grau', n, () => go(k)); b.dataset.t = k; return b; }));
  const el = h('.scr.seite', o.over ? { style: 'z-index:60;background:rgba(43,29,58,.92)' } : null, head('Waldbuch', () => (o.over ? el.close() : app.home())), tabs, body); go(tab); if (o.over) { ui().append(el); layer(el); } else show(el); return el;
}
const line = (i, t, d) => h('.card', typeof i === 'string' ? pic(i) : i, h('.grow', h('h3', t), h('.klein', d)));
const PAGES = {
  anl: () => h('.liste', [
    line('i:cake', 'Worum geht es?', 'Die Glibber wollen den Picknickkuchen. Jeder Glibber, der ankommt, frisst so viele Stücke, wie er Schichten hat. Ist der Kuchen weg, ist das Spiel vorbei.'),
    line('b:nadel', 'Woher kommen sie?', 'Vor jeder Runde laufen rote Pfeile von jedem Eingang los, darüber steckt eine rote Nadel. Manche Karten haben zwei oder drei Eingänge, dann kommen die Glibber abwechselnd aus allen.'),
    line('h:igel', 'Aufstellen', 'Zieh ein Tier aus dem Laden auf die Karte. Oder tippe es an und dann auf den Platz. Kurven sind besonders gut, dort bleiben die Glibber lange in Reichweite.'),
    line('i:alle', 'Laden', 'Die Türme stehen nach Preis sortiert, die günstigsten zuerst, gesperrte am Ende. Mit jedem Rang kommt ein neuer Turm dazu. Oben im Laden wählst du eine Kategorie: ' + Object.values(KATEGORIEN).map(K => K.n).join(', ').replace(/, ([^,]*)$/, ' oder $1') + '. Dann siehst du nur diese Türme, „Alle“ zeigt wieder sämtliche in einer Liste. Auf kleinen Bildschirmen klappt der oberste Knopf die Kategorien auf. In den Einstellungen lässt sich der Laden auch nach Rang ordnen.'),
    line('i:leaf', 'Ausbauen', 'Jeder Turm hat zwei Wege mit je vier Stufen. Ein Weg geht bis Stufe 4, der andere dann nur bis Stufe 2. Das bleibt auch nach dem Mischen so. Stufe 4 bringt oft eine Fähigkeit.'),
    line('i:bolt', 'Fähigkeiten', 'Sie wirken nur, solange eine Runde läuft. Dann wird aus „Los!“ der Knopf „Fähigkeiten“: Er klappt die Leiste auf und zeigt alle auf einmal, noch ein Tipp klappt sie wieder zu und bringt die Türme zurück.'),
    line('i:fuse', 'Mischen', 'Zwei Türme lassen sich verschmelzen. Der erste behält seine Angriffe und bekommt die Kraft des zweiten dazu. Je weiter der zweite ausgebaut war, desto stärker. Es gibt ' + num(PAARE) + ' Mischungen.'),
    line('f:igel.igel', 'Zwei Gleiche mischen', 'Auch zwei Türme derselben Art passen zusammen. Der Turm greift dann schneller an und schaut weiter. Auf jedem Weg zählt die höhere Stufe, über Stufe 2 geht aber nur der Hauptweg des Turms, der stehen bleibt.'),
    line('f:hase.hirsch+ente', 'Zweimal mischen', 'In einen Turm passt noch eine zweite Zutat. Jede Art geht nur einmal hinein, und eine Zutat darf selbst nicht gemischt sein. Die zweite kostet etwas mehr. Welche zuerst in den Kessel kommt, ist egal. So entstehen ' + num(DREIER) + ' Doppelmischungen.'),
    line('i:target', 'Ziel wählen', 'Türme können den ersten, letzten, nächsten oder stärksten Glibber angreifen. Fliegende Enten bekommen stattdessen eine Flugbahn.'),
    line('h:baer', 'Bremsen addieren sich', 'Honig, Frost, Duft und Sporen bremsen gemeinsam: 40 % und 25 % machen zusammen 65 % langsamer. Trifft derselbe Turm mit derselben Wirkung noch einmal, hält sie nur länger. Ganz stehen bleibt niemand: Bei 80 % ist Schluss, bei Bossen bei 60 %.'),
    line('h:ente', 'Fliegende Türme', 'Die Ente und alle Türme mit ihrem Flugschein haben einen festen Landeplatz: ein Nest mit Schild, auf dem der Turm zu sehen ist. Tippe auf das Nest oder auf den Turm in der Luft, um ihn auszubauen. Eine Leine zeigt dir, was zusammengehört.'),
    line('i:lupe', 'Heranzoomen', 'Stehen Türme sehr eng, zieh die Karte mit zwei Fingern größer oder tippe oben auf die Lupe. Mit einem Finger schiebst du den Ausschnitt, noch ein Tipp auf die Lupe zeigt wieder die ganze Karte. Am PC geht das mit dem Mausrad. Zu zweit sieht jede Person ihren eigenen Ausschnitt.'),
    line('h:faultier', 'Schlafende Glibber', 'Wen das Gähnen erwischt, der bleibt mit Schlafmütze stehen. Der nächste Treffer weckt ihn und macht dabei viel mehr Schaden als sonst. Danach ist er eine Weile hellwach. Bosse schlafen nicht ein, sie werden nur langsamer.'),
    line('h:aal', 'Stromleitungen', 'Der Zitteraal verkabelt sich mit Türmen in seiner Nähe, am liebsten quer über den Weg. Schon beim Aufstellen siehst du, wohin die Leitungen führen: Gelbe kreuzen den Weg, graue nicht. Führt keine hinüber, zappt er nur den nächsten Glibber. Nasse Glibber trifft Strom doppelt.'),
    line('h:garde', 'Wachen auf dem Weg', 'Die Meerschweinchen halten Glibber fest, bis ihnen die Puste ausgeht. Der grüne Balken zeigt, wie lange sie noch durchhalten. Danach ruhen sie sich im Schilderhaus aus und kommen wieder. Bosse laufen langsamer an ihnen vorbei.'),
    line('h:lama', 'Angespuckte Glibber', 'Klebt Lamaspucke auf einem Glibber, nimmt er von allen Türmen mehr Schaden, zu zweit auch von denen deines Gegenübers. Mehrere Lamas zählen nicht zusammen, es gilt die stärkste Ladung.'),
    line('h:maus', 'Kuchen nachbacken', 'Die Backmaus flickt den Kuchen nach jeder Runde. Von mehreren zählt nur die beste. Ihr Muffin geht auf, solange kein Glibber in Reichweite ist: Den größten bekommt also immer der Erste ab.'),
    line('h:nashorn', 'Anlauf nehmen', 'Das Nashorn rennt schnurgerade und dreht nicht ab. Stell es ans Ende eines geraden Wegstücks, dann erwischt es die ganze Reihe der Länge nach. Solange es unterwegs ist, bleibt sein Platz leer.'),
    line('h:kroete', 'Zeit zurückdrehen', 'Oma Tick schickt Glibber dorthin zurück, wo sie eben noch waren. Danach sind sie ein paar Sekunden lang sicher vor ihrer Uhr. Am meisten bringt sie dort, wo vor ihr viele Türme stehen: An denen müssen alle noch einmal vorbei.'),
    line('h:schnappi', 'Verschlungen', 'Schnappi schluckt Glibber im Ganzen, mit allem, was in ihnen steckt. Je dicker der Happen, desto länger verdaut sie. Gold gibt es dafür genauso viel.'),
    line('i:chart', 'Schadensanalyse', 'Die drei Balken oben klappen eine Liste auf und wieder zu: Welcher Turm macht wie viel Schaden, in dieser Runde oder im ganzen Spiel? Die Platznummer steht auch am Turm. Bremser und Helfer lohnen sich auch ohne eigenen Schaden.'),
    line('k:erdbeer', 'Vitrine', 'Hier suchst du dir aus, welcher Kuchen auf der Picknickdecke steht. Neue gibt es für Ränge, Medaillen und Erfolge, einige kosten Goldeicheln. Am Spiel ändern sie nichts, sie sehen nur anders aus. Zu zweit gilt der Kuchen der Person, die den Raum eröffnet hat.'),
    line(hero('igel', 0, 0, null, '', 1), 'Skins', `Jeder Turm hat ein zweites Aussehen. Du bekommst es mit Klasse ${SKINKLASSE} in der Turmschule oder für ${SKINPREIS} Goldeicheln, sobald der Turm bei dir mitspielt. An- und ausziehen kannst du es in der Vitrine und in der Turmschule. Bei gemischten Türmen bleiben die Farben, das Zubehör macht Platz für die Verkleidung. Zu zweit seht ihr auch die Skins der anderen Person.`),
    line('i:geheim', 'Geheimnisse', 'Auf jeder Karte haben sich drei Dinge versteckt, die nicht zum Spiel gehören. Ab und zu rühren sie sich oder blitzen kurz auf. Tippe sie an, dann landen sie im Album hier im Waldbuch. Dort steht auch zu jedem ein Hinweis. In der Kartenwahl siehst du, wie viele dir noch fehlen. Zu zweit sucht jede Person für sich.'),
    line('i:plausch', 'Lebendige Türme', 'Nach einer geschafften Runde jubeln deine Türme, nach einem Boss noch ausgelassener. Geht Kuchen verloren, erschrecken sie. Und wenn beim Bauen lange nichts passiert, wird gegähnt. Zwischen den Runden plaudern Nachbarn ab und zu miteinander, viele Paare haben ein eigenes Gespräch. Im Auto-Modus bleibt dafür keine Zeit. Die Sprechblasen kannst du in den Einstellungen ausschalten.'),
    line('i:save', 'Speichern', 'Ein Einzelspiel sichert sich nach jeder Runde und beim Schließen von selbst. Dazu gibt es fünf Speicherplätze: im Spiel über die Pause, im Menü unter „Spielstände“. Auch ein Spiel zu zweit lässt sich dort ablegen und später gemeinsam fortsetzen.'),
    line('i:wolke', 'Cloud-Spielstand', 'Dein Fortschritt und deine Spiele sichern sich von selbst in der Cloud und lassen sich dort nicht löschen. Leg unter „Spielstände“ Name und Passwort fest, dann meldest du dich auf jedem Gerät an und hast überall denselben Stand. Das klappt auch, wenn du zwischendurch ohne Internet spielst.'),
    line('i:duo', 'Mehrere auf einem Gerät', 'Unter „Spielstände“, bei „Mehr“, kann eine zweite Person einen neuen Spielstand beginnen. Der erste bleibt erhalten, gewechselt wird auf derselben Seite.'),
    line('i:gift', 'Neue Fassungen', 'Das Spiel bleibt von selbst auf dem neuesten Stand. Beim Öffnen, im Menü und vor „Zu zweit“ schaut es nach und lädt eine neue Fassung sofort. Läuft gerade ein Spiel, wartet es, bis du wieder im Menü bist. Dein Fortschritt und deine Spielstände bleiben erhalten.'),
    line('i:camo', 'Getarnte Glibber', 'Tragen eine Blättermaske. Nur Türme mit Tarnblick sehen sie. Der Igel lernt ihn auf dem roten Weg, die Eule kann es von Anfang an.'),
    line('i:regen', 'Sprudel-Glibber', 'Wachsen Schicht für Schicht nach, wenn du sie nicht schnell genug platzen lässt.'),
    line('i:crust', 'Verkrustete Glibber', 'Bosse und Krokant-Glibber mit Kruste halten doppelt so viel aus.'),
    line('i:duo', 'Zu zweit', 'Ihr verteidigt denselben Kuchen, jeder mit eigenem Gold und eigenen Türmen. Alles Gold, das ihr verdient, gibt es doppelt: fürs Platzen, nach jeder Runde, aus Honig, Elsternbeute, Waldfest und Beutezug. Ihr könnt euch Gold schenken, Stellen zeigen und sogar eure Türme miteinander mischen. Solche Mischungen sind eine Stufe stärker. Die Runden sind länger als allein: Die Glibber kommen in zwei bis vier Schüben mit kurzen Pausen, und der letzte Schub ist der größte. Erst dort tauchen Getarnte und die meisten Bosse auf. Ab Runde 16 wird dieser Schub nach und nach größer und dichter als allein. Dafür gibt es mehr Erfahrung und mehr Übung für die Turmschule.'),
    line('i:blech', 'Mit dem Computer', `Ist gerade niemand da, spielt ${BLECH} mit: „Zu zweit“ antippen, dann „Mit dem Computer“. Das geht auch ohne Internet. Er spielt immer gleich stark, egal welche Karte und Schwierigkeit du nimmst, und baut jedes Mal eine andere Mannschaft. Auf Leicht und Mittel hält er lange allein durch, auf Schwer und darüber braucht er deine Hilfe. Er sagt Ja zum Mischen und zum Blitztempo. Bittest du ihn mit der Hilfe-Geste, schickt er dir einmal je Runde die Hälfte seines Goldes. Zeigst du ihm eine Stelle, baut er seinen nächsten Turm in ihre Nähe. Alles zählt wie ein Spiel zu zweit, und deine Seite sichert sich von selbst, du kannst also jederzeit unterbrechen.`),
    line('i:fast5', 'Tempo', 'Der gelbe Knopf oben schaltet zwischen einfach, doppelt und dreifach um. „Auto“ daneben startet jede Runde von selbst und ist in jedem neuen Spiel erst einmal aus. Zu zweit folgt danach das Blitztempo: fünfmal so schnell. Es läuft erst, wenn beide zugestimmt haben; der Computer tut das immer. Mit einem Tipp auf den Knopf wird es für beide wieder langsamer.'),
    line('i:gold', 'Schwierigkeit und Medaillen', 'Jede Karte gibt es in Leicht, Mittel, Schwer und Albtraum, zu zweit dazu als Kuchendämmerung. Für jede geschaffte bekommst du eine Medaille: Bronze, Silber, Gold, Kristall oder Mondstein. Ab Runde 16 werden die Glibber nach und nach schneller und die Bosse zäher, zu zweit deutlich mehr als allein. Albtraum öffnet sich auf jeder Karte einzeln, sobald du dort Leicht, Mittel und Schwer geschafft hast. Zu zweit müsst ihr das beide, mit dem Computer genügst du.'),
    line('i:nacht', 'Kuchendämmerung', 'Die schwerste Schwierigkeit, nur für zwei. Auch der Computer spielt sie mit. Ihr habt ein einziges Leben und müsst 120 Runden überstehen, in der letzten kommt König Wabbel dreimal. Jede fünfte Runde ist finster: Dann haben alle Glibber etwas zusätzlich, erst eine Eigenschaft, ab Runde 55 zwei, ab Runde 110 alle drei: getarnt, sprudelnd und verkrustet. Was als Nächstes kommt, seht ihr wie immer vor der Runde. Sorgt früh für Tarnblick.'),
    line('i:suche', 'Spielersuche', 'Unter „Zu zweit“ findest du jemanden, der auch gerade spielen will. Während die Suche läuft, kannst du allein spielen, wir sagen Bescheid. Beide sehen Namen und Rang der anderen Person und dürfen Karte und Schwierigkeit ändern. Seid ihr beide bereit, geht es los. Trödelt im Spiel jemand mit „Los!“, beginnt die Runde nach 25 Sekunden von selbst.'),
    line('i:acorn', 'Goldeicheln', 'Gibt es für jede neue Medaille, jeden zweiten Rang, für Erfolge und für Missionen. Schaffst du Schwer, Albtraum oder die Kuchendämmerung noch einmal, kommt eine dazu. Im Baumhaus tauschst du sie gegen dauerhafte Vorteile. Im ganzen Spiel gibt es nichts zu kaufen.'),
    line('i:mission', 'Missionen', 'Jeden Tag warten drei neue Aufgaben, jeden Montag drei größere für die Woche. Manche verlangen ein besonderes Spiel, etwa mit wenigen Türmen oder ohne ein verlorenes Kuchenstück. Mit Rang 8 und Rang 20 werden die Ziele schwerer. Missionen bringen Erfahrung und Übung. Sind alle drei geschafft, gibt es Goldeicheln dazu. Den Stand siehst du auch in der Pause.'),
    line('i:hut', 'Turmschule', 'Auch im Baumhaus. Türme, die mitspielen, sammeln mit jeder geschafften Runde Übung und steigen in Klassen auf. Je Klasse darf eine Turmart etwas lernen: schneller werden, weiter treffen und einiges mehr. Nach neun Lektionen folgt die Meisterprüfung, danach öffnet sich die Oberstufe, und ganz am Ende steht der Großmeister. Beim Mischen zählt, was der Turm gelernt hat, der bleibt. Zu zweit bringen beide ihre eigenen Lektionen mit.'),
    line('i:play', 'Tasten am PC', 'Leertaste: Runde starten und Tempo. 1 bis 9: Turm wählen, in der Reihenfolge im Laden. K: nächste Kategorie. Q und W: ausbauen. F: mischen. X: verkaufen. Tab: Ziel. A: nächste Fähigkeit. E: Fähigkeiten zeigen. Z: heranzoomen und zurück. S: Schadensanalyse. Umschalt beim Setzen: gleich noch einen.'),
  ]),
  alb: () => {
    const p = store.p, n = funde(p), nx = [10, 36, 72, GEHEIM_ZAHL].find(z => z > n);
    const feld = (k, i, offen) => {
      const id = k + '.' + i, o = GEHEIMES[k][i], da = p.fund[id]; if (!da) return h('.afeld', h('.abild', geheimBald(id, 'schatten')), h('.klein', offen ? o.d : '???'));
      const im = geheimBald(id); let zu = 0; return h('button.afeld.da', { 'aria-label': o.n, onclick: e => { audio.play(o.w); im.src = geheimURL(id, 1); const b = e.currentTarget; b.classList.remove('regt'); void b.offsetWidth; b.classList.add('regt'); clearTimeout(zu); zu = setTimeout(() => { im.src = geheimURL(id); b.classList.remove('regt'); }, 1300); } }, h('.abild', im), h('b', o.n));
    };
    return h('div', h('.card.albkopf', ico('geheim'), h('.grow', h('h3', `${n} von ${GEHEIM_ZAHL} Geheimnissen gefunden`), h('.balken', h('i', { style: `width:${n / GEHEIM_ZAHL * 100}%` })), h('.klein', n >= GEHEIM_ZAHL ? 'Mehr gibt es nicht zu finden. Tippe sie an, sie freuen sich.' : `Auf jeder Karte verstecken sich drei Dinge. Tippe sie im Spiel an. Beim ${nx}. wartet ein Erfolg.`))),
      h('.album', MAP_ORDER.map(k => { const offen = hasMap(k), g = gefunden(p.fund, k); return h('.card.alb' + (g > 2 ? '.gold' : '') + (offen ? '' : '.aus'), h('.row', h('h3.grow', MAPS[k].name), h('b.klein', offen ? `${g} von 3` : 'Ab Rang ' + MAPS[k].rank)), h('.afelder', [0, 1, 2].map(i => feld(k, i, offen)))); })));
  },
  tue: () => h('div', nachArt(hasTower, k => { const T = TOWERS[k], ok = hasTower(k); return h('button.card' + (ok ? '' : '.aus'), { style: 'text-align:left', onclick: () => { audio.play('klick'); towerPage(k); } }, hero(k), h('.grow', h('h3', T.name), h('.klein', ok ? T.kind + ' · ' + num(T.cost) + ' Gold' : 'Ab Rang ' + T.rank), h('.klein.leise', T.desc))); })),
  gli: () => h('.liste', ENEMIES.map((E, i) => { const s = store.p.seen[E.key] || i === 0 || store.p.st.kinds[E.key], n = store.p.st.kinds[E.key] || 0, imm = Object.keys(TYPE_NAMES).filter(b => E.imm & b).map(b => TYPE_NAMES[b]); const f = glib(i); if (!s) f.style.filter = 'brightness(0) opacity(.45)'; return h('.card' + (E.boss ? '.gold' : ''), f, h('.grow', h('h3', s ? E.name : '???'), h('.klein', s ? E.desc : 'Noch nicht begegnet.'), s ? h('.klein.leise', `${E.hp > 1 ? num(E.hp) + ' Leben · ' : ''}frisst ${num(E.total)} ${E.total === 1 ? 'Stück' : 'Stücke'}${imm.length ? ' · immun: ' + imm.join(', ') : ''}${E.key === 'G' ? ' · getarnt' : ''} · geplatzt: ${short(n)}`) : null)); })),
  kom: () => {
    const { fus, fus2 } = store.p, n = Object.keys(fus).length, n2 = Object.keys(fus2).length, box = h('.liste'), oben = h('.row.wrap.wahlr'), dazu = h('.row.wrap.wahlr'), alle = sortiert('', hasTower); let a = 'igel', z = '';
    // a = der Turm, der bleibt; z = schon gewählte erste Zutat (leer: einfache Mischungen)
    const draw = () => {
      clear(box); 
      for (const b of alle) if (b !== z) { const mx = mixKey(z, b), known = (z ? fus2 : fus)[a + '+' + mx], im = hero(a, known ? 2 : 0, known ? 2 : 0, known ? mx : null); if (!known) im.style.filter = 'brightness(0) opacity(.4)'; box.append(h('.card' + (known ? '.gold' : ''), im, h('.grow', h('h3', known ? fusionName(a, mx) : '???'), h('.klein', [a, z, b].filter(Boolean).map(k => TOWERS[k].short).join(' + ')), h('.klein.leise', known ? [z, b].filter(Boolean).map(k => essenz(a, k).t + ': ' + essenz(a, k).d).join(' ') : 'Noch nicht gemischt.')))); }
      for (const x of oben.children) x.classList.toggle('an', x.dataset.k === a); for (const x of dazu.children) { x.classList.toggle('an', x.dataset.k === z); }
    };
    const knopf = (k, tu) => { const b = btn('grau', k ? hero(k) : ico('x'), () => { tu(k); draw(); }, { 'aria-label': k ? TOWERS[k].name : 'keine Zutat', title: k ? TOWERS[k].name : 'keine Zutat' }); b.classList.add('rund'); b.dataset.k = k; if (k) b.firstChild.style.cssText = 'width:42px;height:40px;margin:-6px'; return b; };
    oben.append(...alle.map(k => knopf(k, x => { a = x; }))); dazu.append(...['', ...alle].map(k => knopf(k, x => { z = x; }))); draw();
    const stand = (t, v, m) => h('.grow', h('p', { style: 'color:#fff6df;margin:0 0 4px' }, `${t}: ${num(v)} von ${num(m)}`), h('.balken', h('i', { style: `width:${v / m * 100}%` })));
    return h('div', h('.row', { style: 'gap:14px;margin-bottom:8px;align-items:flex-end' }, stand('Einfach', n, PAARE), stand('Doppelt', n2, DREIER)), h('p.wahlt', 'Dieser Turm bleibt:'), oben, h('p.wahlt', 'Schon drin, für Doppelmischungen:'), dazu, box);
  },
  rea: () => h('div', h('p', { style: 'color:#fff6df' }, 'Treffen verschiedene Kräfte denselben Glibber, passiert mehr als die Summe. Diese Reaktionen kennt der Wald:'), h('.liste', Object.values(REACTIONS).map((R, i) => line(['b:honig', 'b:eis', 'b:stinki', 'b:sterne', 'b:wasser'][i] || 'i:star', R.name || R.n, R.d)))),
};
function towerPage(k) {
  const T = TOWERS[k], st = store.p.st, path = (l, i, n) => h('.card', { style: 'display:block' }, h('.row', ico(i), h('h3', { style: 'margin:0' }, n)), h('ol', { style: 'margin:4px 0 0;padding-left:20px' }, l.map(u => h('li.klein', { style: 'margin-bottom:3px' }, h('b', `${u.n} (${num(u.c)}): `), u.d))));
  const d = dialog(T.name, [h('.row', h('.col', hero(k, 0, 0, null, 'fz')), h('.grow', h('p', T.desc), h('p.klein.leise', `${KATEGORIEN[T.kat].n} · ${T.kind} · ${num(T.cost)} Gold · aufgestellt: ${num(st.built[k] || 0)} · Schaden: ${short(st.tpops[k] || 0)}`))), h('.row.mitte', { style: 'align-items:flex-end' }, hero(k, 4, 2, null, 'fz'), hero(k, 2, 4, null, 'fz')), h('.col', path(T.A, 'leaf', 'Grüner Weg'), path(T.B, 'berry', 'Roter Weg'), h('.card', { style: 'display:block' }, h('.row', ico('hut'), h('h3', { style: 'margin:0' }, `Turmschule: ${klassenName(stand(k).k)}`)), h('p.klein', { style: 'margin:4px 0 0' }, gelernt(k, stand(k).lk).join(' ') || 'Noch nichts gelernt. Lektionen gibt es im Baumhaus.')), h('.card', { style: 'display:block' }, h('.row', ico('fuse'), h('h3', { style: 'margin:0' }, ESS[k].t)), h('p.klein', { style: 'margin:4px 0 0' }, 'Als Zutat beim Mischen: ' + ESS[k].d)))], [btn('gelb', 'Schließen', () => d.close())]);
}

// ---------- Erfolge und Statistik ----------
export function awards(app, tab = 0) {
  const p = store.p, body = h('.roll'), done = ACH.filter(a => p.ach[a[0]]).length, go = t => { tabs.forEach((b, i) => b.classList.toggle('an', i === t)); clear(body).append(t ? stats() : h('.liste', [...ACH].sort((a, b) => !!p.ach[a[0]] - !!p.ach[b[0]]).map(a => { const ok = p.ach[a[0]], v = Math.min(a[5](p), a[4]); const im = pic(a[6]); if (!ok) im.style.filter = 'grayscale(1) opacity(.6)'; return h('.card' + (ok ? '.gold' : ''), im, h('.grow', h('h3', a[1]), h('.klein', a[2]), ok ? h('.klein.leise', 'Geschafft') : h('.balken', { style: 'margin-top:4px', title: `${num(v)} von ${num(a[4])}` }, h('i', { style: `width:${v / a[4] * 100}%` }))), h('.row', { style: 'gap:1px' }, '+' + a[3], ico('acorn'))); }))); };
  const tabs = ['Erfolge ' + done + '/' + ACH.length, 'Statistik'].map((t, i) => btn('grau', t, () => go(i))); const el = show(h('.scr.seite', head('Erfolge', () => app.home(), acorns()), h('.tabs', tabs), body)); go(tab); return el;
}
function stats() {
  const p = store.p, s = p.st, sum = o => Object.values(o).reduce((a, b) => a + b, 0), top = Object.entries(s.tpops).filter(([k]) => TOWERS[k] && !TOWERS[k].hidden).sort((a, b) => b[1] - a[1]).slice(0, 5), fav = Object.entries(s.built).sort((a, b) => b[1] - a[1])[0], t = Math.floor(s.time / 60);
  const z = [['i:star', 'Rang', `${rankOf(p.xp)} · ${titel(p.ti, rankOf(p.xp))}`], ['i:clock', 'Spielzeit', t < 60 ? `${t} Min.` : `${Math.floor(t / 60)} Std. ${t % 60} Min.`], ['i:play', 'Spiele', `${num(s.games)} gespielt, ${num(s.wins)} gewonnen`], ['i:duo', 'Zu zweit', `${num(s.coop)} gespielt, ${num(s.coopWins)} gewonnen`], ['i:blech', 'Davon mit dem Computer', `${num(s.blech)} gespielt, ${num(s.blechWins)} gewonnen`], ['i:clock', 'Schübe zu zweit überstanden', num(s.schub)], ['i:fast5', 'Runden im Blitztempo', num(s.blitz)], ['g:0', 'Geplatzte Glibber', num(s.pops)], ['g:11', 'Besiegte Bosse', num(sum(s.boss))], ['i:cup', 'Runden überstanden', `${num(s.rounds)}, höchste: ${s.maxRound}`], ['i:suche', 'Über die Spielersuche', `${num(s.fremd)} gespielt, ${num(s.fremdWins)} gewonnen`], ...DORD.map(d => ['i:' + MEDAL[d], 'Karten mit ' + DIFFS[d].medal, `${MAP_ORDER.filter(m => p.medals[m + '.' + d]).length} von ${MAP_ORDER.length}`]), ['i:lock', 'Albtraum freigeschaltet', `auf ${hartZahl()} von ${MAP_ORDER.length} Karten`], ['i:nacht', 'Finstere Runden überstanden', num(s.finster)], ['i:cake', 'Verlorene Kuchenstücke', num(s.leaks)], ['i:ok', 'Runden ohne Verlust', num(s.clean)], ['h:biber', 'Türme aufgestellt', num(sum(s.built))], ['i:leaf', 'Ausbauten', `${num(s.ups)}, davon ${num(s.max)} auf Stufe 4`], s.topT.n && TOWERS[s.topT.t] ? ['i:chart', 'Stärkster Turm in einer Runde', `${s.topT.es ? fusionName(s.topT.t, s.topT.es) : TOWERS[s.topT.t].name}: ${num(s.topT.n)} Schaden in Runde ${s.topT.r}`] : null, ['i:fuse', 'Verschmelzungen', `${num(s.fuse)}, ${Object.keys(p.fus).length} verschiedene`], ['f:hase.hirsch+ente', 'Doppelmischungen', `${num(s.fuse2)}, ${num(Object.keys(p.fus2).length)} verschiedene`], ['i:hut', 'Turmschule', `${num(BUYABLE.reduce((a, k) => a + klasse(p.ueb[k] || 0), 0))} Klassen erreicht, ${num(lektionen(p))} Lernpunkte verteilt, ${num(meisterZahl(p))} Meisterprüfungen bestanden`], ['i:geheim', 'Geheimnisse gefunden', `${num(funde(p))} von ${GEHEIM_ZAHL}`], ['i:plausch', 'Belauschte Gespräche', num(s.plausch)], ['k:' + p.ku, 'Kuchen in der Vitrine', `${kuchenZahl(p)} von ${KUCHENL.length}, auf der Decke steht: ${KUCHEN[p.ku].n}`], ['i:vitrine', 'Skins', `${skinZahl(p)} von ${BUYABLE.length}, angezogen: ${Object.keys(p.sk).length}`], ['i:mission', 'Missionen geschafft', `${num(s.mis)} am Tag, ${num(s.misw)} in der Woche`], ['i:bolt', 'Fähigkeiten', num(s.abil)], ['b:tropfen', 'Reaktionen', num(s.rx)], ['h:elster', 'Gold aus Elsternbeute', num(s.klau)], ['h:faultier', 'Geweckte Glibber', num(s.wach)], ['h:maus', 'Nachgebackene Kuchenstücke', num(s.flick)], ['h:schnappi', 'Verschlungene Glibber', num(s.happs)], ['h:kroete', 'In der Zeit zurückgeschickt', num(s.zur)], ['i:gift', 'Verschenktes Gold', num(s.gift)], fav ? ['h:' + fav[0], 'Lieblingsturm', `${TOWERS[fav[0]].name}, ${num(fav[1])} Mal`] : null].filter(Boolean);
  return h('div', h('.liste', z.map(([i, n, v]) => line(i, n, v))), top.length ? h('h2', { style: 'color:#fff6df;margin:14px 0 6px' }, 'Stärkste Türme nach Schaden') : null, h('.col', top.map(([k, n]) => h('.card.row', hero(k), h('.grow', h('h3', TOWERS[k] ? TOWERS[k].name : k), h('.balken', h('i', { style: `width:${n / top[0][1] * 100}%` }))), h('b', short(n))))));
}
export const statsPage = app => awards(app, 1);

// ---------- Einstellungen ----------
export function settings(app) {
  const s = store.p.set, sl = (k, i) => h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: s[k], 'aria-label': i, oninput: e => { s[k] = +e.target.value; audio.vol(s.sound, s.music); if (k === 'sound') audio.play('plopp'); store.save(); } }), sw = (k, f) => { const b = btn(s[k] ? 'gruen' : 'grau', s[k] ? 'An' : 'Aus', () => { s[k] = s[k] ? 0 : 1; b.textContent = s[k] ? 'An' : 'Aus'; b.classList.toggle('gruen', !!s[k]); b.classList.toggle('grau', !s[k]); store.save(); app.apply(); if (f) f(); }); b.classList.add('mini', 'schalter'); return b; };
  const Q = [['auto', 'Automatisch'], ['hoch', 'Schön'], ['spar', 'Sparsam']], qb = Q.map(([k, n]) => { const b = btn(s.q === k ? 'gelb' : 'grau', n, () => { s.q = k; qb.forEach((x, i) => { x.classList.toggle('gelb', Q[i][0] === k); x.classList.toggle('grau', Q[i][0] !== k); }); store.save(); app.apply(); }); b.classList.add('mini'); return b; });
  const O = [['preis', 'Nach Preis'], ['rang', 'Nach Rang']], ob = O.map(([k, n]) => { const b = btn(s.ord === k ? 'gelb' : 'grau', n, () => { s.ord = k; ob.forEach((x, i) => { x.classList.toggle('gelb', O[i][0] === k); x.classList.toggle('grau', O[i][0] !== k); }); store.save(); if (app.ses) app.ses.paintShop(); }); b.classList.add('mini'); return b; });
  const name = h('input', { type: 'text', maxLength: 14, value: store.p.name, placeholder: 'Dein Name', 'aria-label': 'Dein Name', oninput: e => { store.p.name = e.target.value.trim(); store.save(); } });
  const f = (t, ...x) => h('.feld', h('span', t), h('.grow.row.wrap', x));
  const d = dialog('Einstellungen', [f('Name', name), f('Musik', sl('music', 'Musik')), f('Töne', sl('sound', 'Töne')), h('.feld.ganz', h('span', 'Grafik'), h('.grow.row.wrap', qb)), f('Laden', ob), f('Wackeln', sw('shake')), f('Kamera folgt', sw('sway')), f('Sprechblasen', sw('blasen')), h('.row.wrap.mitte', { style: 'margin-top:10px' }, app.installable && app.installable() ? btn('gruen', 'App installieren', () => app.install()) : null, app.ses ? null : btn('blau', [ico('save'), 'Spielstände'], () => { d.close(); saves(app); }), btn('grau', 'Über das Spiel', about))], [btn('gelb', 'Fertig', () => d.close())], { cls: 'einst' }); return d;
}
function about() { const d = dialog('Glibberalarm', [h('p', 'Ein Turmverteidigungsspiel für eine oder zwei Personen. Ohne Werbung, ohne Käufe, ohne Tracking.'), h('p.klein', 'In der Cloud gesichert werden dein Spielname, dein Fortschritt und deine Spiele, sonst nichts. Dein Passwort verlässt das Gerät nie. Bei der Spielersuche sieht die andere Person deinen Namen und deinen Rang.'), h('p.klein', `Fassung ${STAND}. Eine neue lädt das Spiel von selbst, sobald du online und im Menü bist, nie mitten im Spiel.`), h('p.klein', 'Figuren, Karten, Töne und Musik sind eigens für dieses Spiel entstanden. Schriften: Londrina Solid von Marcelo Magalhães und Grandstander von Tyler Finck, beide unter der SIL Open Font License. 3D-Darstellung: three.js, MIT-Lizenz. Mehrspieler: Firebase, Apache-Lizenz 2.0.')], [btn('gelb', 'Schließen', () => d.close())]); }
