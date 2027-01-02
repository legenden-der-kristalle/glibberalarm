// Übersetzt zwischen Spielfeld (immer 1280 × 720) und Bild. Im Hochformat liegt das Buch um eine Vierteldrehung
// gedreht: Der linke Feldrand zeigt nach oben, die Glibber laufen von oben nach unten und das Feld füllt den Bildschirm.
// Die Simulation merkt davon nichts, sie kennt nur Spielfeld-Koordinaten.
import { W, H, MAPS } from '../data/maps.js';
import { airPos, mapPaths } from '../sim/sim.js';

/** 1 = gedreht; FW × FH = Feldgröße im Bild, CX/CY = Mitte */
export let TURN = 0, FW = W, FH = H, CX = W / 2, CY = H / 2;
export function setTurn(t) { TURN = t ? 1 : 0; FW = t ? H : W; FH = t ? W : H; CX = FW / 2; CY = FH / 2; }
export const toView = (x, y) => TURN ? [H - y, x] : [x, y];
export const toField = (x, y) => TURN ? [y, H - x] : [x, y];

const pc = {};
/** Wege in Bildkoordinaten */
export function paths(key) { const l = mapPaths(key); return !TURN ? l : pc[key] ||= l.map(p => ({ xs: p.ys.map(y => H - y), ys: p.xs, len: p.len })); }
/** Hindernisse in Bildkoordinaten; bei Flächen (Wasser, Lava) tauschen die Halbachsen */
export function blocks(key) { return MAPS[key].block.map(b => { const [x, y] = toView(b[1], b[2]), ry = b[4] || b[3] * 0.8, flat = b[0] === 'water' || b[0] === 'lava'; return flat ? [b[0], x, y, TURN ? ry : b[3], TURN ? b[3] : ry] : [b[0], x, y, b[3]]; }); }

// ---------- gedrehte Sicht auf den Spielstand ----------
const seen = new WeakMap();
/** Kopie, die alles vom Original liest und nur die Lage übersetzt */
function view(o) {
  let v = seen.get(o); if (!v) { v = Object.create(o); v.__o = o; seen.set(o, v); }
  v.x = H - o.y; v.y = o.x; if (o.ox !== undefined) { v.ox = H - o.oy; v.oy = o.ox; } if (o.sx !== undefined) { v.sx = H - o.sy; v.sy = o.sx; } if (o.vx !== undefined) { v.vx = -o.vy; v.vy = o.vx; } if (o.ax !== undefined) { v.ax = -o.ay; v.ay = o.ax; }
  return v;
}
export const tower = t => TURN && t && !t.__o ? view(t) : t;
const list = (a, b) => { b.length = a.length; for (let i = 0; i < a.length; i++) b[i] = view(a[i]); return b; };
const sims = new WeakMap(), byT = { get(id) { const t = this.m.get(id); return t && view(t); }, has(id) { return this.m.has(id); } };
/** Spiel, wie die Ansicht es sehen soll. all: 1 = alle Listen erneuern (einmal je Bild), 2 = nur die Türme */
export function seenSim(sim, all) {
  if (!TURN) return sim; let r = sims.get(sim); const S = sim.S;
  if (!r || r.S.__o !== S) { const Z = Object.create(S); Z.__o = S; Z.tw = []; Z.en = []; Z.sh = []; Z.tr = []; r = { __o: sim, S: Z, st: sim.st, byT: Object.assign(Object.create(byT), { m: sim.byT }) }; sims.set(sim, r); }
  r.st = sim.st; r.lern = sim.lern; r.byT.m = sim.byT; r.paths = paths(S.map); if (all) list(S.tw, r.S.tw); if (all === 1) { list(S.en, r.S.en); list(S.sh, r.S.sh); list(S.tr, r.S.tr); } return r;
}
export function air(t, s, time, out) { airPos(t.__o || t, s, time, out); if (TURN) { const x = out.x; out.x = H - out.y; out.y = x; } return out; }

// an welcher Stelle im Ereignis x und y stehen. Fehlt hier eines, landet seine Wirkung im Hochformat an der falschen Stelle (tests/blick.mjs passt auf)
const AT = { nova: 1, suck: 1, egg: 1, boom: 1, pop: 1, imm: 1, gulp: 1, rx: 2, poof: 1, sell: 1, fuse: 4, abil: 2, gold: 1, leak: 2, drop: 2, mini: 1, gone: 1, stun: 2, sauber: 2, rutsch: 2, roar: 1, bossDead: 2, ping: 2, prall: 1, pick: 1, klau: 1, nass: 1, gaehn: 1, wach: 1, raus: 1, hieb: 1, heim: 1, knab: 1, flick: 1, zurueck: 1, uhr: 1, ramm: 1, happs: 1, kratz: 1, neun: 1, mecker: 1, gipfel: 1 };
export function seenEvent(e) {
  if (!TURN) return e; const i = AT[e[0]];
  if (i) { const r = e.slice(); r[i] = H - e[i + 1]; r[i + 1] = e[i]; if (e[0] === 'hieb') { r[3] = H - e[4]; r[4] = e[3]; } else if (e[0] === 'mecker') { r[7] = -e[8]; r[8] = e[7]; } return r; } // mecker: auch die Richtung
  if (e[0] === 'beam' || e[0] === 'zaun') { const r = e.slice(), p = e[2], q = r[2] = new Array(p.length); for (let k = 0; k + 1 < p.length; k += 2) { q[k] = H - p[k + 1]; q[k + 1] = p[k]; } return r; }
  return e;
}
