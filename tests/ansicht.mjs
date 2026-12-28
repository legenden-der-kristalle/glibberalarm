// Seite in Originalgröße halten: ein nachgebauter Browser, der vergrößert, sich zurücksetzen lässt oder nicht darauf hört
import { readFileSync } from 'node:fs';
let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 20) console.log('FEHLER', ...a.map(x => (typeof x === 'string' ? x : JSON.stringify(x)))); };
const lies = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), META = lies('index.html').match(/name="viewport" content="([^"]+)"/)[1];
const bus = () => { const l = {}; return { addEventListener: (k, f, o) => { (l[k] = l[k] || []).push([f, o]); }, ruf: (k, e = {}) => { for (const [f] of l[k] || []) f(e); }, l }; };
const V = Object.assign(bus(), { scale: 1, offsetLeft: 0, offsetTop: 0 }), D = bus(), ui = { style: {} }; let hoert = 1, aktiv = null, neu = 0, inhalt = META, gesetzt = 0;
const meta = { get content() { return inhalt; }, set content(t) { inhalt = t; gesetzt++; } }, stil = {}; Object.assign(globalThis, { visualViewport: V, innerWidth: 412, innerHeight: 915 });
globalThis.document = Object.assign(D, { querySelector: () => meta, getElementById: () => ui, documentElement: { style: stil, get offsetHeight() { if (hoert && /initial-scale=1\.001/.test(inhalt)) V.scale = 1; return 915; } } }); Object.defineProperty(D, 'activeElement', { get: () => aktiv });
const { halteAnsicht, zurueckMeta, ausschnitt } = await import('../js/app/ansicht.js'), warte = ms => new Promise(r => setTimeout(r, ms)), zoom = z => { V.scale = z; V.ruf('resize'); };

// 1. Bausteine
ok(/initial-scale=1(,|$)/.test(META) && /user-scalable=no/.test(META) && /viewport-fit=cover/.test(META), 'Meta-Element', META); ok(/initial-scale=1\.001/.test(zurueckMeta(META)) && /maximum-scale=1$/.test(zurueckMeta(META)) && zurueckMeta(META).includes('viewport-fit=cover'), 'zurück', zurueckMeta(META));
{ const a = ausschnitt({ scale: 1.25, offsetLeft: 10, offsetTop: 20 }, 400, 900); ok(a.join() === '10,20,320,720', 'Ausschnitt', a); } ok(/html, body \{[^}]*touch-action: pan-x pan-y/.test(lies('css/style.css')), 'zwei Finger vergrößern die Seite nicht');
halteAnsicht(() => { neu++; }); await warte(250); ok(!gesetzt && !neu, 'ohne Zoom passiert nichts');

// 2. zwei Finger: Bewegung wird abgefangen, Antippen und ein Finger nicht
{ let weg = 0; const e = (z, c = true) => ({ touches: Array(z).fill(0), cancelable: c, preventDefault: () => { weg++; } }); D.ruf('touchmove', e(1)); D.ruf('touchstart', e(2)); D.ruf('touchmove', e(2, false)); ok(!weg, 'zu viel abgefangen', weg); D.ruf('touchmove', e(2)); ok(weg === 1, 'zwei Finger'); D.ruf('gesturestart', e(2)); ok(weg === 2, 'iPhone'); ok(D.l.touchmove[0][1].passive === false, 'nicht passiv'); D.ruf('touchend', { touches: [] }); }

// 3. vergrößert: heilt von selbst und lässt das Meta-Element unverändert zurück
for (const z of [1.01, 1.035, 1.5, 4]) { zoom(z); await warte(600); ok(V.scale === 1 && inhalt === META && !ui.style.width && !stil.paddingBottom, 'heilt', z, V.scale, inhalt); }
// 4. nicht, solange ein Finger liegt oder jemand tippt; danach schon
D.ruf('touchstart', { touches: [0] }); zoom(1.3); await warte(300); ok(V.scale === 1.3, 'Finger liegt'); D.ruf('touchend', { touches: [] }); await warte(600); ok(V.scale === 1, 'Finger weg');
aktiv = { tagName: 'INPUT' }; zoom(1.3); await warte(300); ok(V.scale === 1.3, 'tippt'); aktiv = null; D.ruf('focusout'); await warte(600); ok(V.scale === 1, 'fertig getippt');
// 5. Browser hört nicht: Die Bedienung rückt in den sichtbaren Teil, und wieder zurück
hoert = 0; neu = 0; V.offsetLeft = 4; V.offsetTop = 9; zoom(1.03); await warte(1000); ok(ui.style.left === '4px' && ui.style.top === '9px' && ui.style.width === '400px' && ui.style.height === '888.3px' && neu === 1 && inhalt === META, 'Rahmen', ui.style, neu); { const g = gesetzt; await warte(500); ok(g === gesetzt, 'versucht es nicht endlos'); }
V.offsetLeft = V.offsetTop = 0; zoom(1); await warte(400); ok(!ui.style.width && !ui.style.left && neu === 2, 'Rahmen weg', ui.style, neu); zoom(3); await warte(1000); ok(!ui.style.width, 'bei starkem Zoom kein winziger Rahmen');
console.log(`Ansicht: ${n} Prüfungen, ${bad} Fehler`); process.exit(bad ? 1 : 0);
