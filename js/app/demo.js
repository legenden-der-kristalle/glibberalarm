// Spielszene hinter dem Titelbild: Ein Waldtier-Automat verteidigt den Kuchen, ganz ohne Ton.
import { Sim, newGame } from '../sim/sim.js';
import { Bot } from './bot.js';
export class Demo {
  constructor(view, map) { this.v = view; this.map = map; this.acc = 0; this.t = 0; this.make(); }
  make() { const S = newGame({ map: this.map, diff: 'leicht', seed: (Math.random() * 1e9) | 0, players: [{ name: '' }] }); S.auto = 1; S.round = 9 + Math.floor(Math.random() * 14); S.pl[0].gold = 9000 + S.round * 400; this.sim = new Sim(S); this.bot = new Bot(this.sim, 0, S.seed & 1023, {}); for (let i = 0; i < 90; i++) this.sim.step(i % 3 ? null : this.bot.act()); this.sim.ev.length = 0; this.v.gehAn = 0; this.v.setMap(this.map); for (const t of S.tw) this.v.towerView(t); this.end = S.round + 9; }
  /** ruht: Seit einer Weile hat niemand das Gerät berührt. Dann bleibt die Kamera stehen, das spart fast die ganze Grafikarbeit */
  frame(dt, ruht) { if (!ruht) this.t += dt; this.acc += dt * 30; const S = this.sim.S; while (this.acc >= 1) { this.acc--; this.sim.step(S.tick % 20 === 0 && S.tw.length < 26 ? this.bot.act() : null); for (const e of this.sim.ev) this.v.event(this.sim, e); this.sim.ev.length = 0; } if (S.phase === 'lost' || S.round >= this.end) return this.make(); this.v.parT[0] = Math.sin(this.t * 0.13) * 1.1; this.v.parT[1] = Math.sin(this.t * 0.09) * 0.8; this.v.draw(this.sim, this.acc, dt, 1); }
}
