// Kleine Helfer für die Oberfläche
import { icoURL, heroURL, heroDa, glibURL, bitURL, geheimURL, geheimDa, schildURL, schildDa } from './icons.js';
import { KATEGORIEN, sortiert } from '../data/towers.js';
import { audio } from '../app/audio.js';
import { KUCHEN, KUCHENL } from '../data/vitrine.js';
import { MAPS } from '../data/maps.js';
/** h('div.klasse#id', {onclick, ...}, Kinder...) */
export function h(sel, at, ...ch) {
  const m = sel.split(/(?=[.#])/), el = document.createElement(/^[.#]/.test(m[0]) ? 'div' : m[0]);
  for (const p of m) if (p[0] === '.') el.classList.add(p.slice(1)); else if (p[0] === '#') el.id = p.slice(1);
  if (at && (typeof at !== 'object' || at.nodeType || Array.isArray(at))) { ch.unshift(at); at = null; }
  for (const k in at) { const v = at[k]; if (v === null || v === undefined || v === false) continue; if (k === 'style') el.style.cssText = v; else if (k.startsWith('on')) el[k] = v; else if (k in el && k !== 'list' && k !== 'role') el[k] = v; else el.setAttribute(k, v === true ? '' : v); }
  add(el, ch); if (el.tagName === 'BUTTON' && !el.hasAttribute('type')) el.type = 'button'; return el;
}
const add = (el, c) => { for (const x of c) if (Array.isArray(x)) add(el, x); else if (x !== null && x !== undefined && x !== false) el.append(x.nodeType ? x : document.createTextNode(typeof x === 'string' ? x.replace(/ %/g, '\u00a0%') : x)); }; // Zahl und Prozentzeichen bleiben in einer Zeile
export const clear = el => { el.replaceChildren(); return el; };
const img = (u, c, alt = '') => { const i = new Image(); i.src = u; i.alt = alt; i.className = c; i.draggable = false; return i; };
export const ico = (k, c = '') => img(icoURL(k), 'ico ' + c);
/** sk = 1: im Skin */
export const hero = (k, a = 0, b = 0, es = null, c = '', sk = 0) => img(heroURL(k, a, b, es, undefined, sk), 'fig ' + c);
/** für lange Listen: sofort die Grundfigur, das genaue Bild wird Stück für Stück nachgemalt, damit nichts stockt */
export function heroBald(k, a = 0, b = 0, es = null, c = '', sk = 0) { if (heroDa(k, a, b, es, undefined, sk)) return hero(k, a, b, es, c, sk); const i = hero(k, 0, 0, null, c, sk && heroDa(k, 0, 0, null, undefined, 1)); warte.push([i, k, a, b, es, undefined, sk]); if (warte.length === 1) requestAnimationFrame(malen); return i; }
const warte = [];
function malen() { const t = performance.now(); while (warte.length && performance.now() - t < 5) { const [i, ...a] = warte.shift(); if (i.isConnected) i.src = heroURL(...a); } if (warte.length) requestAnimationFrame(malen); }
/** ein Geheimnis: geheimBild sofort, geheimBald erst, wenn es in die Nähe des sichtbaren Bereichs kommt (108 Bilder auf einmal würden stocken) */
export const geheimBild = (k, a = 0, c = '') => img(geheimURL(k, a), 'fig ' + c);
const LEERBILD = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; let blicke = null; const reihe = [];
function album() { const t = performance.now(); while (reihe.length && performance.now() - t < 6) { const i = reihe.shift(); if (i.isConnected) i.src = i.malt(); } if (reihe.length) requestAnimationFrame(album); }
export const geheimBald = (k, c = '') => bald(geheimDa(k), () => geheimURL(k, 0), 'fig ' + c);
/** Decke, Platzeffekt oder Titel aus der Vitrine: id = d.…, e.… oder t.… */
export const schild = (id, c = '') => bald(schildDa(id), () => schildURL(id), 'fig schild ' + id[0] + ' ' + c);
function bald(da, malt, c) {
  if (da || !window.IntersectionObserver) return img(malt(), c); const i = img(LEERBILD, c); i.malt = malt;
  blicke ||= new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { blicke.unobserve(e.target); reihe.push(e.target); if (reihe.length === 1) requestAnimationFrame(album); } }, { rootMargin: '260px' }); blicke.observe(i); return i;
}
/** getragene Skins im Menü in Ruhe vormalen, dann ist der Laden im Spiel sofort richtig angezogen */
let vorT = 0; export function vormalen(l) { clearTimeout(vorT); const weiter = () => { const k = l.find(k => !heroDa(k, 0, 0, null, undefined, 1)); if (!k) return; heroURL(k, 0, 0, null, undefined, 1); vorT = setTimeout(weiter, 160); }; vorT = setTimeout(weiter, 1200); }
/** Bild eines Kuchens aus dem Blatt img/kuchen.webp, sechs nebeneinander in der Reihenfolge von KUCHEN */
export const kuchen = (k, c = '') => { const i = Math.max(0, KUCHENL.indexOf(k)); return h('span.ku' + c, { role: 'img', 'aria-label': KUCHEN[KUCHENL[i]].n, style: `background-position:${i % 6 * 20}% ${Math.floor(i / 6) * 100 / (Math.ceil(KUCHENL.length / 6) - 1)}%` }); };
export const glib = (i, c = '') => img(glibURL(i), 'fig ' + c);
/** s = Sorte:Kennung, z. B. h:igel (Turm), k:gugel (Kuchen), d:karo (Decke), m:wiese (Karte), i:star (Symbol) */
export const pic = (s, c = '') => { const [t, k] = s.split(':'); if (t === 'h') return hero(k, 0, 0, null, c); if (t === 'g') return glib(+k, c); if (t === 'k') return kuchen(k, c ? '.' + c : ''); if (t === 'm') return h('img.misk', { src: `img/karte-${k}.webp`, alt: MAPS[k].name, draggable: false }); if (t === 's') return hero(k, 0, 0, null, c, 1); if (t === 'd' || t === 'e' || t === 't') return schild(t + '.' + k, c); if (t === 'b') return img(bitURL(k), 'fig ' + c); if (t === 'f') { const [x, y] = k.split('.'); return hero(x, 2, 2, y, c); } return ico(k, c); };
/** Turmliste nach Kategorien: je eine Überschrift, darunter die Türme nach Preis, gesperrte zuletzt */
export const nachArt = (frei, karte) => Object.entries(KATEGORIEN).map(([k, K]) => [h('.katt', ico(K.ico), h('.grow', h('h3', K.n), h('.klein', K.d))), h('.liste', sortiert(k, frei).map(karte))]);
export const num = n => Math.floor(n).toLocaleString('de-DE');
export const short = n => (n < 1e4 ? num(n) : n < 1e6 ? (n / 1e3).toLocaleString('de-DE', { maximumFractionDigits: n < 1e5 ? 1 : 0 }) + ' Tsd.' : (n / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Mio.');
/** Knopf mit Ton. art = Farbe */
export const btn = (art, inner, fn, at = {}) => h('button.btn.' + art, { ...at, onclick: e => { if (e.currentTarget.disabled) return; audio.play(at.ton || 'klick'); fn(e); } }, inner);
export const wait = ms => new Promise(f => setTimeout(f, ms));
/** Dialog über allem. Liefert das Element; close() schließt */
let stack = [];
export function dialog(title, body, buttons = [], o = {}) {
  const box = h('.dlg', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Hinweis' }, title && h('h2', title), h('.dlg-in', body), buttons.length ? h('.row.dlg-b', buttons) : null), bg = h('.dlg-bg' + (o.cls ? '.' + o.cls : ''), box);
  bg.onclick = e => { if (e.target === bg && !o.fest) bg.close(); }; bg.fest = o.fest; bg.close = () => { if (!bg.isConnected) return; stack = stack.filter(x => x !== bg); bg.remove(); if (o.zu) o.zu(); }; document.getElementById('ui').append(bg); stack.push(bg); return bg;
}
export const layer = el => { stack.push(el); el.close = () => { stack = stack.filter(x => x !== el); el.remove(); }; return el; };
export const topDialog = () => stack[stack.length - 1];
export const closeDialogs = () => { for (const d of [...stack]) d.close(); };
export const ask = (t, txt, ja, nein = 'Abbrechen', art = 'rot') => new Promise(f => { let r = false; const d = dialog(t, h('p', txt), [btn('grau', nein, () => d.close()), btn(art, ja, () => { r = true; d.close(); })], { zu: () => f(r) }); });
