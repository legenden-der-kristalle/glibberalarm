// 1) Speichern/Laden mitten in der Partie ändert nichts  2) V8 und QuickJS rechnen bitgenau gleich
import { play, Bot } from './bot.mjs';
import { Sim, newGame } from '../js/sim/sim.js';
import { createRequire } from 'node:module';
const TOOLS = process.env.TOOLS || new URL('../../tools/', import.meta.url).pathname;
const require = createRequire(TOOLS + 'x.js');

export function trace(map, seed, ticks, reloadAt) {
  let sim = new Sim(newGame({ map, diff: 'leicht', seed, players: [{ name: 'A', pk: { boss: 2, range: 1 } }, { name: 'B', pk: {} }] }));
  sim.S.pl[0].gold = sim.S.pl[1].gold = 30000;
  let bots = [new Bot(sim, 0, seed, { fuse: 0.6 }), new Bot(sim, 1, seed + 9, { fuse: 0.6 })];
  const out = [];
  for (let i = 0; i < ticks; i++) {
    if (reloadAt && i % reloadAt === reloadAt - 1) { sim.load(JSON.parse(sim.serialize())); }
    sim.step(i % 15 === 0 ? bots.flatMap(b => b.act()) : null); sim.ev.length = 0;
    if (i % 300 === 299) out.push(sim.hash());
  }
  return out.join(',') + ' R' + sim.S.round + ' T' + sim.S.tw.length + ' F' + sim.S.tw.filter(t => t.es).length;
}
globalThis.trace = trace;
if (process.argv[2] !== 'lib') {
  let bad = 0;
  for (const [m, s] of [['wiese', 3], ['grotte', 8], ['schnee', 21], ['vulkan', 5], ['wolken', 4], ['riff', 9], ['mond', 2], ['rummel', 6]]) {
    const a = trace(m, s, 14000), b = trace(m, s, 14000, 777);
    const ok = a === b; if (!ok) bad++;
    console.log('Laden', m, ok ? 'ok' : 'ABWEICHUNG', a.slice(-14));
    if (!ok) { const x = a.split(','), y = b.split(','); console.log('  ab Eintrag', x.findIndex((v, i) => v !== y[i])); }
  }
  // zweite JavaScript-Maschine nur, wenn die Hilfspakete da sind (TOOLS=Ordner mit quickjs-emscripten und esbuild)
  let getQuickJS, esb; try { ({ getQuickJS } = require('quickjs-emscripten')); esb = require('esbuild'); } catch { console.log('QuickJS-Vergleich übersprungen (Pakete fehlen)'); console.log(bad ? 'FEHLER' : 'alles gleich'); process.exit(bad ? 1 : 0); }
  const js = esb.buildSync({ stdin: { contents: "import {Bot} from './tests/bot.mjs'; import {Sim,newGame} from './js/sim/sim.js';" + trace.toString() + ';globalThis.trace=trace;', resolveDir: new URL('..', import.meta.url).pathname }, bundle: true, format: 'iife', write: false }).outputFiles[0].text;
  const Q = await getQuickJS(), vm = Q.newContext();
  let r = vm.evalCode(js); if (r.error) { console.log(vm.dump(r.error)); process.exit(1); }
  for (const [m, s, n] of [['wiese', 3, 9000], ['schnee', 21, 7500], ['mond', 2, 6000]]) {
    const a = trace(m, s, n); r = vm.evalCode(`trace('${m}',${s},${n})`);
    const b = r.error ? JSON.stringify(vm.dump(r.error)) : vm.dump(r.value);
    const ok = a === b; if (!ok) bad++;
    console.log('QuickJS', m, ok ? 'identisch' : 'ABWEICHUNG ' + b.slice(0, 200), a.slice(-14));
  }
  console.log(bad ? 'FEHLER' : 'alles gleich'); process.exit(bad ? 1 : 0);
}
