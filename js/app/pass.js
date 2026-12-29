// Beeren und Stufen des Picknick-Passes im Fortschritt. Reine Rechnung auf einem Fortschritt p: kein Speicher, kein Netz, damit auch der Geräteabgleich sie benutzen kann.
// p.pass[<Monat>] = { s, d, w, z }
//   s = Beeren aus Spielen, ein Zähler: Zwei Geräte zählen zusammen
//   d, w = Belege für Missionen: <Tag> oder <Montag> → welche davon geschafft sind, je ein Bit. So zählt dieselbe Mission auf zwei Geräten nur einmal
//   z = ausgezahlte Stufen: <Stufe> → was es dafür gab (siehe BELEG), damit nichts doppelt gutgeschrieben wird
// Alte Monate bleiben stehen: Was ein Gerät offline noch im alten Monat erspielt hat, kommt beim nächsten Abgleich dazu.
import { ANFANG, STUFEN, STUFE, MISSION, JE_TAG, VORAB, LOHN } from '../data/pass.js';
import { ANZAHL } from '../data/missionen.js';
import { jetzt, monat } from './kalender.js';

const MO = /^\d{4}-(0[1-9]|1[0-2])$/, TAG = /^\d{4}-\d\d-\d\d$/, OBJ = v => !!v && typeof v === 'object' && !Array.isArray(v), num = v => (Number.isFinite(v) ? v : 0), { min, max, floor } = Math;
/** Belege: e2 = 2 Goldeicheln, x252 = Erfahrung, u60.igel = Übung für einen Turm, g = etwas für die Vitrine, 1 = nicht mehr zu erkennen */
const BELEG = /^(e\d{1,2}|x\d{1,6}|u\d{1,4}\.[a-z]{2,14}|g|1)$/;
const bits = o => { let n = 0; for (const k in o || {}) for (let i = 0; i < ANZAHL; i++) n += o[k] >> i & 1; return n; }, ALLE = (1 << ANZAHL) - 1;

/** gibt es in diesem Monat schon einen Pass? */
export const laeuft = mo => mo >= ANFANG;
const leer = () => ({ s: 0, d: {}, w: {}, z: {} });
const seite = (p, mo) => { if (!OBJ(p.pass)) p.pass = {}; return p.pass[mo] || (p.pass[mo] = leer()); };
/** Beeren aus einem Spiel gutschreiben. Liefert, wie viele es waren: vor der ersten Saison keine */
export function pflueckt(p, n, t = jetzt()) { const mo = monat(t); if (!laeuft(mo) || !(n > 0)) return 0; seite(p, mo).s += n; return n; }
/** Beeren für eine geschaffte Mission. a = d oder w, tag = ihr Datum, i = die wievielte. Jede zählt einmal */
export function fuerMission(p, a, tag, i, t = jetzt()) { const mo = monat(t); if (!laeuft(mo) || !(i >= 0 && i < ANZAHL) || !TAG.test(tag)) return 0; const b = 1 << i; if (Object.values(p.pass || {}).some(q => q[a][tag] & b)) return 0; const o = seite(p, mo)[a]; o[tag] = (o[tag] || 0) | b; return MISSION[a]; }

/** So viele Beeren aus Spielen zählen heute höchstens. Ist der Monat vorbei, reift alles nach */
export function grenze(mo, t = jetzt()) { const h = monat(t); return h > mo ? Infinity : h < mo ? 0 : JE_TAG * (t.getDate() + VORAB); }
/** Stand eines Passes: { mo, spiel, mission, zaehlt, reift, st, rest, f, voll }. zaehlt = reife Beeren, reift = zählt erst an den nächsten Tagen, st = erreichte Stufe, rest = Beeren in der nächsten Stufe */
export function stand(p, mo = monat(), t = jetzt()) {
  const o = (OBJ(p.pass) && p.pass[mo]) || leer(), spiel = num(o.s), mission = MISSION.d * bits(o.d) + MISSION.w * bits(o.w), reif = min(spiel, grenze(mo, t)), zaehlt = reif + mission, st = min(STUFEN, floor(zaehlt / STUFE)), voll = st >= STUFEN;
  return { mo, spiel, mission, zaehlt, reift: spiel - reif, st, rest: voll ? STUFE : zaehlt - st * STUFE, f: voll ? 1 : (zaehlt - st * STUFE) / STUFE, voll };
}
/** Stufen, die erreicht, aber noch nicht ausgezahlt sind, aus allen Monaten bis heute: [[Monat, Stufe], …] */
export function faellig(p, t = jetzt()) {
  const h = monat(t), l = []; for (const mo of Object.keys(p.pass || {}).sort()) { if (mo > h || !laeuft(mo)) continue; const z = p.pass[mo].z, st = stand(p, mo, t).st; for (let k = 1; k <= st; k++) if (!z[k]) l.push([mo, k]); } return l;
}
export const bezahlt = (p, mo, k) => !!(p.pass && p.pass[mo] && p.pass[mo].z[k]);
/** Beleg schreiben, dazu den Stempel für einen fertigen Pass */
export function belege(p, mo, k, text) { seite(p, mo).z[k] = text; if (k === STUFEN) (p.stempel || (p.stempel = {}))[mo] = 1; }
/** Monate, in denen der Pass geschafft wurde */
export const stempel = p => Object.keys(p.stempel || {}).sort();

/** Fortschritt prüfen: Unsinn fliegt heraus. Ein unleserlicher Beleg gilt als bezahlt, das ist sicherer als zweimal auszuzahlen */
export function fixPass(p) {
  const alt = OBJ(p.pass) ? p.pass : {}, neu = {}, belegt = o => Object.fromEntries(Object.keys(OBJ(o) ? o : {}).filter(k => TAG.test(k) && (o[k] & ALLE)).map(k => [k, o[k] & ALLE]));
  for (const mo of Object.keys(alt).filter(k => MO.test(k) && laeuft(k) && OBJ(alt[k])).sort().slice(-60)) {
    const o = alt[mo], z = {}; for (const k in OBJ(o.z) ? o.z : {}) if (k >= 1 && k <= STUFEN && LOHN[+k] && String(+k) === k && o.z[k]) z[k] = BELEG.test(o.z[k]) ? String(o.z[k]) : '1';
    neu[mo] = { s: floor(min(1e6, max(0, num(+o.s)))), d: belegt(o.d), w: belegt(o.w), z };
  }
  p.pass = neu; p.stempel = OBJ(p.stempel) ? Object.fromEntries(Object.keys(p.stempel).filter(k => MO.test(k) && laeuft(k) && p.stempel[k]).sort().map(k => [k, 1])) : {}; for (const mo in neu) if (neu[mo].z[STUFEN]) p.stempel[mo] = 1;
}

// ---------- Geräteabgleich ----------
const teile = b => { const m = /^([exu])(\d+)(?:\.(\w+))?$/.exec(b || ''); return m ? { a: m[1], n: +m[2], t: m[3] || '' } : { a: '', n: 0, t: '' }; };
/** Zwei Belege für dieselbe Stufe: Es gilt der größere, bei verschiedenen Türmen der im Alphabet frühere. weg = was dafür zurückgenommen wird */
function einig(x, y) {
  const a = teile(x), b = teile(y); if (a.a !== b.a || !a.a) return { z: x > y ? x : y, weg: null }; const vorn = a.a === 'u' && a.t !== b.t ? a.t < b.t : a.n >= b.n; return { z: vorn ? x : y, weg: vorn ? b : a };
}
/** Was wurde seit dem gemeinsamen Stand o auf beiden Geräten ausgezahlt? { e: Goldeicheln, x: Erfahrung, u: { Turm: Übung } } muss einmal wieder weg */
export function doppelt(o, a, b) {
  const r = { e: 0, x: 0, u: {} }; if (!o || !a.pass || !b.pass) return r;
  for (const mo in a.pass) { const A = a.pass[mo].z || {}, B = (b.pass[mo] && b.pass[mo].z) || {}, O = (o.pass && o.pass[mo] && o.pass[mo].z) || {}; for (const k in A) if (B[k] && !O[k]) { const w = einig(A[k], B[k]).weg; if (!w) continue; if (w.a === 'e') r.e += w.n; else if (w.a === 'x') r.x += w.n; else r.u[w.t] = (r.u[w.t] || 0) + w.n; } }
  return r;
}
/** Pässe zusammenlegen: r = Ergebnis, o = letzter gemeinsamer Stand oder null */
export function legePass(r, o, a, b) {
  if (a.stempel || b.stempel) r.stempel = { ...(b.stempel || {}), ...(a.stempel || {}) }; if (!a.pass && !b.pass) return; r.pass = {};
  const oder = (x, y) => { const q = { ...(x || {}) }; for (const k in y || {}) q[k] = (q[k] || 0) | y[k]; return q; };
  for (const mo of new Set([...Object.keys(a.pass || {}), ...Object.keys(b.pass || {})])) {
    if (mo === '__proto__') continue; const A = (a.pass && a.pass[mo]) || leer(), B = (b.pass && b.pass[mo]) || leer(), O = o && ((o.pass && o.pass[mo]) || leer()), z = { ...B.z, ...A.z }; for (const k in A.z) if (B.z && B.z[k]) z[k] = einig(A.z[k], B.z[k]).z;
    r.pass[mo] = { s: O ? max(num(A.s), num(B.s), num(A.s) + num(B.s) - num(O.s)) : max(num(A.s), num(B.s)), d: oder(A.d, B.d), w: oder(A.w, B.w), z };
  }
  let vor = null; for (const mo of Object.keys(r.pass).sort()) { const w = r.pass[mo].w; if (vor) for (const t in vor) if (w[t]) { w[t] &= ~vor[t]; if (!w[t]) delete w[t]; } vor = w; } // dieselbe Wochenmission am Monatswechsel auf zwei Geräten: Sie zählt im früheren Monat
}
