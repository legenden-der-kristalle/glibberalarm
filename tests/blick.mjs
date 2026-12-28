// Hochformat: Jedes Ereignis des Spielkerns mit einer Stelle auf dem Feld muss mitgedreht werden, sonst erscheint seine Wirkung am falschen Ort. node tests/blick.mjs
import { readFileSync } from 'node:fs';
import { seenEvent, setTurn, toView } from '../js/gfx/blick.js';
import { H } from '../js/data/maps.js';
let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 20) console.log('FEHLER', ...a); };
const q = readFileSync(new URL('../js/sim/sim.js', import.meta.url), 'utf8'), arten = new Map();
for (let i = q.indexOf("emit('"); i >= 0; i = q.indexOf("emit('", i + 1)) { // Argumente bis zur schließenden Klammer, an den Kommas der obersten Ebene getrennt
  const l = ['']; let t = 0; for (let k = i + 5; k < q.length; k++) { const c = q[k]; if (c === ')' && !t) break; if ('([{'.includes(c)) t++; if (')]}'.includes(c)) t--; if (c === ',' && !t) l.push(''); else l[l.length - 1] += c; }
  const a = l.map(s => s.trim()), name = a[0].slice(1, -1), x = a.findIndex((s, k) => k && /(^|\.|\()([em]?x)\b/.test(s) && k + 1 < a.length && /(^|\.|\()([em]?y)\b/.test(a[k + 1])); if (x > 0) (arten.get(name) || arten.set(name, new Set()).get(name)).add(x);
}
ok(arten.size > 30 && arten.has('kratz') && arten.has('pop'), 'zu wenige Ereignisse gefunden', arten.size);
for (const [name, l] of arten) { ok(l.size === 1, 'die Stelle steht nicht immer am selben Platz', name, [...l]); for (const i of l) { const e = [name, ...Array.from({ length: 12 }, (_, k) => 100 + k * 7)], vor = e.slice(); setTurn(0); ok(seenEvent(e) === e, 'Querformat bleibt, wie es ist', name); setTurn(1); const r = seenEvent(e), [x, y] = toView(e[i], e[i + 1]); ok(r !== e && r[i] === x && r[i + 1] === y, 'wird im Hochformat nicht gedreht', name, i); ok(e.every((v, k) => v === vor[k]), 'Ereignis selbst verändert', name); } }
{ const r = seenEvent(['mecker', 10, 20, 90, 0.5, 3, 0, 0.6, 0.8]); ok(r[1] === H - 20 && r[2] === 10 && r[7] === -0.8 && r[8] === 0.6, 'Richtung des Meckerns', r); const b = seenEvent(['beam', 'blitz', [1, 2, 3, 4], 5]); ok(b[2].join() === [H - 2, 1, H - 4, 3].join(), 'Strahl'); ok(seenEvent(['round', 3, 1])[1] === 3, 'ohne Stelle'); }
console.log(`Hochformat: ${arten.size} Ereignisse mit Stelle, ${n} Prüfungen, ${bad} Fehler`); if (bad) process.exitCode = 1;
