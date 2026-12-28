// Hält die Seite in Originalgröße. Manche Handys übergehen „user-scalable=no“ (Bedienungshilfe „Zoom erzwingen“, große Systemschrift, iPhone).
// Dann vergrößern zwei Finger auf Kopfzeile, Turmtafel oder Menü die ganze Seite: Rechts und unten fehlt ein Streifen, im Laden verschwinden die Preise, und zurück kommt man kaum, weil die Karte keine Seitengesten annimmt.
// Die Karte selbst wird im Spiel vergrößert (stage.js), davon ist hier nichts betroffen.
const V = globalThis.visualViewport, WARTE = 140;
/** ist die ganze Seite vergrößert? */
export const verzoomt = () => !!V && Math.abs(V.scale - 1) > 0.004;
/** Inhalt des Meta-Elements, der jeden Browser zur Originalgröße zurückholt: Eine geänderte Anfangsgröße setzt den Zoom neu, die Grenzen klemmen ihn ein */
export const zurueckMeta = t => t.replace(/initial-scale=[\d.]+/, 'initial-scale=1.001') + ', minimum-scale=1, maximum-scale=1';
/** sichtbarer Ausschnitt [links, oben, breit, hoch] bei einem Zoom, der sich nicht zurücksetzen lässt. Die Höhe kommt aus dem Zoom, nicht vom Browser: Der zieht sonst die Tastatur ab */
export const ausschnitt = (v, w, h) => [v.offsetLeft, v.offsetTop, w / v.scale, h / v.scale];

/** neu() wird gerufen, wenn sich der nutzbare Platz geändert hat */
export function halteAnsicht(neu) {
  const meta = document.querySelector('meta[name=viewport]'), ui = document.getElementById('ui'), soll = meta.content; let finger = 0, uhr = 0, eng = '';
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false }); // zwei Finger gehören dem Spiel, nie der Seite. Erst die Bewegung wird abgefangen, damit gleichzeitiges Antippen zweier Knöpfe weiter geht
  for (const k of ['gesturestart', 'gesturechange']) document.addEventListener(k, e => e.preventDefault(), { passive: false }); // iPhone
  if (!V) return;
  /** letzte Möglichkeit: Die Bedienung rückt in den Teil, der zu sehen ist */
  const rahmen = () => { const a = verzoomt() && V.scale > 1 && V.scale < 1.6 ? ausschnitt(V, innerWidth, innerHeight).map(x => Math.round(x * 10) / 10 + 'px') : null, t = a ? a.join() : ''; if (t === eng) return; eng = t; Object.assign(ui.style, a ? { left: a[0], top: a[1], right: 'auto', bottom: 'auto', width: a[2], height: a[3] } : { left: '', top: '', right: '', bottom: '', width: '', height: '' }); neu(); };
  /** Meta-Element ändern und die Seite neu ausmessen lassen: Ohne neues Ausmessen übernimmt der Browser die Änderung irgendwann oder gar nicht */
  const setze = t => { const e = document.documentElement; meta.content = t; e.style.paddingBottom = '1px'; void e.offsetHeight; e.style.paddingBottom = ''; void e.offsetHeight; };
  /** zurück zur Originalgröße, notfalls in drei Anläufen. Nie, solange ein Finger liegt oder jemand tippt */
  const heile = (versuch = 0) => {
    uhr = 0; if (!verzoomt()) return rahmen(); if (finger || /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) return;
    setze(zurueckMeta(soll)); uhr = setTimeout(() => { setze(soll); uhr = setTimeout(() => { if (verzoomt() && versuch < 2) return heile(versuch + 1); uhr = 0; rahmen(); }, WARTE); }, 60);
  };
  const pruefe = () => { if (!uhr && (verzoomt() || eng)) uhr = setTimeout(heile, WARTE); };
  for (const k of ['touchstart', 'touchend', 'touchcancel']) document.addEventListener(k, e => { finger = e.touches.length; if (!finger) pruefe(); }, { passive: true, capture: true });
  V.addEventListener('resize', pruefe); document.addEventListener('focusout', pruefe); document.addEventListener('visibilitychange', pruefe); pruefe();
}
