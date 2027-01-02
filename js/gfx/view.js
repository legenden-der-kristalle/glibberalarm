// Zeichnet den Spielstand: Aufsteller, Angriffsabläufe, Geschosse, Spritzer, Pfützen.
// Liest nur aus der Simulation (S und Ereignisse), verändert sie nie – dadurch darf hier alles frei animiert werden.
import * as T from '../../vendor/three.js';
import { Stage } from './stage.js';
import { buildWorld } from './world.js';
import { Merkbild, BAU, ALLES } from './merkbild.js';
import { Atlas, Sprites, piece } from './atlas.js';
import { Build, mat, cyl, cone, ball, blob, toonMaterial, hullMaterial, TIME } from './props.js';
import { GLIB, STIFT } from '../art/glibber.js';
import { frame, idleN, ATK, ATK_MS, WIND } from '../art/pose.js';
import { verteile, statt } from './bilderplan.js';
import { figur, entenplatz } from '../art/fusion-art.js';
import { entenfluegel, rotor, ROTOR } from '../art/kostueme.js';
import { SHOT, splat, SPLAT_N, puddle, drop, BOOM_N, boom, maulbild, FX, BIT, DECAL } from '../art/fx-art.js';
import { nashornlauf } from '../art/laeufer.js';
import { weg } from '../art/bilder.js';
import { SKIN } from '../art/skins.js';
import { kleide } from '../art/skinlauf.js';
import { INK } from '../art/ink.js';
import { PUFF } from '../art/monate.js';
import { ENEMIES, CAMO, REGEN, CRUST } from '../data/enemies.js';
import { TOWERS, bauchStufe } from '../data/towers.js';
import { roundDef, WEITER } from '../data/rounds.js';
import { grad } from '../data/geschichte.js';
import { TPS, offen } from '../sim/sim.js';
import { mixOf, mixKey } from '../data/fusion.js';
import { punkte } from '../data/schule.js';
import { TURN, FW, FH, CX, CY, setTurn, toView, toField, paths, tower, seenSim, seenEvent, air as airPos } from './blick.js';
import { pathAt } from '../sim/path.js';
import { laune, jubel, schreck } from './laune.js';
import { orte, geheimDraw } from './geheim.js';

const NIX = [0, 0], HS = 0.88, MINI = 0.62 /* das Geschütz des Waschbären ist kleiner */, HBOX = [214, 196, 104, 172], GBOX = [150, 150, 75, 90], { sin, cos, abs, min, max, PI, random: rnd, hypot, floor, atan2 } = Math, P2 = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => 1 - (1 - t) * (1 - t), backOut = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
export const PCOL = ['#e0525a', '#3f8fd2', '#f2ac1c', '#8b57cc'];
const POST = ATK_MS.slice(WIND).reduce((a, b) => a + b, 0) / 1000, PRE = (ATK_MS[0] + ATK_MS[1]) / 1000;
// Ausgebaute Geschosse haben ein eigenes Bild und benehmen sich wie ihr Grundgeschoss (Mündung, Spur, Aufprall)
const FAM = { riese: 'dorn', bohrer: 'dorn', gnuss: 'nuss', sonne: 'licht', feuerstamm: 'stamm', mammut: 'stamm', schwarzschaf: 'schaf', mammutschaf: 'schaf', feuerstein: 'dornen', mine: 'dornen', nadel: 'dorn', eisenbumerang: 'bumerang', eisenkugel: 'rollkugel', giftnetz: 'netz', seife: 'strahl', saegezett: 'zett', kaktus: 'spucke', chilimuffin: 'muffin', jungnashorn: 'nashorn', gewitter: 'wolke', eiswolke: 'wolke' }, fam = s => FAM[s] || s;
const FLOTT = { flott: 1 }; // Spritzer und Knalle blitzen nur kurz auf
const LOB = { spucke: 20, kaktus: 20, muffin: 50, chilimuffin: 50, torte: 62, gnuss: 80, schaum: 34, topf: 58, kugel: 12, nuss: 74, honig: 46, schnee: 40, stinki: 60, ball: 44, feuerball: 14, gas: 10, magie: 8 }; // Wurfhöhe
const SPIN = { muffin: 9, chilimuffin: 11, torte: 8, zett: 5, saegezett: 13, gnuss: 11, schaum: 9, topf: 9, nuss: 14, splitter: 16, schnee: 10, stinki: 12, ball: 9, gas: 8 };
const BOOMS = { spucke: 'spucke', kaktus: 'spucke', muffin: 'muffin', chilimuffin: 'chili', torte: 'torte', saft: 'saft', beben: 'beben', nuss: 'nuss', gnuss: 'nuss', topf: 'topf', kugel: 'nuss', honig: 'honig', schnee: 'frost', frost: 'frost', feuerball: 'feuer', flamme: 'feuer', stinki: 'gas', gas: 'lila', schaf: 'wolle', schwarzschaf: 'wolle', mammutschaf: 'wolle', schaum: 'frost', ei: 'ei', ball: 'glibber', eisenkugel: 'stich', stampf: 'erde', farbe: 'bunt', stich: 'stich', mine: 'nuss', licht: 'licht', magie: 'licht', sporen: 'lila' };
// Austrittshöhe und Abstand der Waffe je Figur (Kunst-Einheiten)
const MUZ = { igel: [46, 28], baer: [66, 56], stinktier: [50, 36], hoernchen: [58, 40], eule: [52, 56], hase: [66, 43], biber: [62, 54], fuchs: [58, 96], waschbaer: [60, 43], hirsch: [33, 120], hamster: [11, 33], krake: [38, 104], schaf: [52, 90], pilz: [12, 25], mini: [41, 43], ente: [10, 0], phoenix: [20, 0], bienen: [20, 47], maulwurf: [44, 30], dachs: [0, 44], kaenguru: [57, 50], spinne: [60, 39], guertel: [6, 54], frosch: [69, 107], ameise: [68, 56], chamaeleon: [54, 48], elster: [50, 82], faultier: [29, 40], aal: [20, 120], garde: [95, 35], lama: [59, 65], maus: [63, 46], nashorn: [86, 38], kroete: [61, 27], schnappi: [54, 73], elefant: [73, 80], katze: [52, 44], ziege: [66, 74] };
// Schnappis Maul: Dauer der zehn Bilder in Sekunden
const MAULT = [0.05, 0.045, 0.06, 0.06, 0.07, 0.1, 0.12, 0.08, 0.055, 0.09], ZU = 0.215;
/** Regenbogen des Chamäleons */
const BUNT = [[0.93, 0.41, 0.63], [0.95, 0.77, 0.24], [0.37, 0.77, 0.42], [0.31, 0.57, 0.87]];

/** Zwischenspeicher für Punkte auf dem Weg */
const ZP = { x: 0, y: 0 };
const KREIS = Object.fromEntries([28, 44, 72].map(n => [n, Float32Array.from({ length: n * 2 + 2 }, (_, i) => (i & 1 ? sin : cos)((i >> 1) / n * P2))]));
/** Farbige, sich verjüngende Bänder: Blitze, Lichtstrahlen, Flugspuren */
class Ribbons {
  constructor(scene, n = 6000, flat = 0) {
    this.n = n; this.c = 0; const g = this.g = new T.BufferGeometry(); this.p = new T.BufferAttribute(new Float32Array(n * 3), 3); this.col = new T.BufferAttribute(new Float32Array(n * 4), 4); this.p.setUsage(T.DynamicDrawUsage); this.col.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.p); g.setAttribute('color', this.col);
    this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: !!flat, depthWrite: false, side: T.DoubleSide, vertexShader: 'attribute vec4 color; varying vec4 c; void main(){ c = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying vec4 c; void main(){ gl_FragColor = c; }' })); this.m.frustumCulled = false; this.m.renderOrder = flat ? 4 : 28; scene.add(this.m);
  }
  begin() { this.c = 0; }
  /** pts: [x,h,y] in Weltkoordinaten; wf(t) = halbe Breite */
  strip(pts, wf, r, g, b, a) {
    const n = pts.length, P = this.p.array; let px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0;
    for (let i = 0; i < n; i++) {
      const A = pts[max(0, i - 1)], B = pts[min(n - 1, i + 1)], dx = B[0] - A[0], dz = (B[2] - A[2]) * 0.8 - (B[1] - A[1]) * 0.6, l = hypot(dx, dz) || 1, w = wf(i / (n - 1)), nx = -dz / l * w, nz = dx / l * w, x = pts[i][0], y = pts[i][1], z = pts[i][2];
      const ax = x + nx, ay = y - nz * 0.6, az = z + nz * 0.8, bx = x - nx, by = y + nz * 0.6, bz = z - nz * 0.8;
      if (i) {
        if (this.c + 6 > this.n) return; let k = this.c * 3;
        P[k++] = px; P[k++] = py; P[k++] = pz; P[k++] = qx; P[k++] = qy; P[k++] = qz; P[k++] = ax; P[k++] = ay; P[k++] = az; P[k++] = ax; P[k++] = ay; P[k++] = az; P[k++] = qx; P[k++] = qy; P[k++] = qz; P[k++] = bx; P[k++] = by; P[k] = bz; this.tint(6, r, g, b, a);
      }
      px = ax; py = ay; pz = az; qx = bx; qy = by; qz = bz;
    }
  }
  tint(m, r, g, b, a) { const C = this.col.array; for (let k = this.c * 4, e = k + m * 4; k < e; k += 4) { C[k] = r; C[k + 1] = g; C[k + 2] = b; C[k + 3] = a; } this.c += m; }
  /** gewellter Reif auf dem Boden: Mitte, Radius, halbe Breite, Farbe */
  hoop(x, h, y, R, w, wav, ph, r, g, b, a) {
    const n = R > 90 ? 72 : R > 34 ? 44 : 28; if (this.c + n * 6 > this.n) return; const P = this.p.array, K = KREIS[n]; let j = this.c * 3, ax = 0, ay = 0, bx = 0, by = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n * P2, k = wav ? 1 + wav * sin(t * 9 + ph) + wav * 0.6 * sin(t * 4 - ph) : 1, q = w * (0.72 + 0.28 * sin(t * 3 + ph)), c = K[i * 2], s = K[i * 2 + 1], o = R * k + q, u = max(0, R * k - q), cx = x + c * o, cy = y + s * o, dx = x + c * u, dy = y + s * u;
      if (i) { P[j++] = ax; P[j++] = h; P[j++] = ay; P[j++] = bx; P[j++] = h; P[j++] = by; P[j++] = cx; P[j++] = h; P[j++] = cy; P[j++] = cx; P[j++] = h; P[j++] = cy; P[j++] = bx; P[j++] = h; P[j++] = by; P[j++] = dx; P[j++] = h; P[j++] = dy; }
      ax = cx; ay = cy; bx = dx; by = dy;
    }
    this.tint(n * 6, r, g, b, a);
  }
  end() { this.g.setDrawRange(0, this.c); this.m.visible = this.c > 0; this.p.clearUpdateRanges(); this.col.clearUpdateRanges(); this.p.addUpdateRange(0, this.c * 3); this.col.addUpdateRange(0, this.c * 4); this.p.needsUpdate = this.col.needsUpdate = true; }
}
const hex = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const [IR, IG, IB] = hex(INK);

/** Reifen am Boden (Reichweite) */
class RangeRing {
  constructor(scene) {
    const g = new T.PlaneGeometry(2, 2); g.rotateX(-PI / 2);
    this.u = { c: { value: new T.Color('#fffdf0') }, r: { value: 100 }, uT: TIME, a: { value: 1 } };
    this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'uniform float r; varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * vec3(r + 5., 1., r + 5.), 1.); }', fragmentShader: `uniform vec3 c; uniform float r; uniform float uT; uniform float a; varying vec2 q; void main(){ float d = length(q) * (r + 5.), f = fwidth(d), k = abs(d - r); float an = atan(q.y, q.x) * r / 13. + uT * 1.6; float dash = smoothstep(-.1, .1, sin(an * 3.14159) + .35);
      float ink = 1. - smoothstep(4., 4. + f, k), li = (1. - smoothstep(2.2, 2.2 + f, k)); vec4 o = vec4(c, d < r ? .17 : 0.); o = mix(o, vec4(.169,.114,.227,.85), ink * dash); o = mix(o, vec4(c, 1.), li * dash); o.a *= a; if (o.a < .01) discard; gl_FragColor = o; }` })); this.m.renderOrder = 6; this.m.visible = false; scene.add(this.m);
  }
  set(x, y, h, r, col, a = 1) { this.m.visible = true; this.m.position.set(x - CX, h + 1.2, y - CY); this.u.r.value = r; this.u.c.value.set(col); this.u.a.value = a; }
  off() { this.m.visible = false; }
}

/** viele gleiche 3D-Teile */
/** Bronze, Silber, Gold für Türme aus der Turmschule */
const ORDEN = ['#d98f55', '#dfe6f0', '#ffc83d'].map(c => new T.Color(c));
class Inst {
  constructor(scene, build, n, tm, hm, o = {}) { const g = this.g = build.geometry(); this.n = n; this.a = new T.InstancedMesh(g, tm, n); this.a.castShadow = !!o.cast; this.a.receiveShadow = true; this.a.frustumCulled = false; this.a.count = 0; scene.add(this.a); if (hm) { this.b = new T.InstancedMesh(g, hm, n); this.b.instanceMatrix = this.a.instanceMatrix; this.b.frustumCulled = false; this.b.count = 0; scene.add(this.b); } if (o.col) { this.a.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); } this.c = 0; }
  begin() { this.c = 0; }
  add(m, col) { if (this.c >= this.n) return; this.a.setMatrixAt(this.c, m); if (col) this.a.setColorAt(this.c, col); this.c++; }
  end() { this.a.count = this.c; this.a.visible = this.c > 0; for (const [x, k] of [[this.a.instanceMatrix, 16], [this.a.instanceColor, 3]]) if (x && this.c) { x.clearUpdateRanges(); x.addUpdateRange(0, this.c * k); x.needsUpdate = true; } if (this.b) { this.b.count = this.c; this.b.visible = this.c > 0; } }
}

/** wie viele Falter, Blätter, Flocken … je Karte unterwegs sind */
const LEBEN = { falter: 7, libelle: 5, laub: 11, bluete: 15, konfetti: 13, moewe: 3, flocke: 26, stern: 13, funke: 15, blase: 15, dampf: 9, papier: 4, note: 10 };
export class View {
  constructor(cv, o = {}) {
    this.q = { hi: 1, particles: 1, sway: 1, shake: 1, ...o };
    const st = this.stage = new Stage(cv), sc = st.scene, r = st.r, big = this.q.hi && min(r.capabilities.maxTextureSize, 4096) >= 4096, A = big ? 4096 : 2048;
    this.S1 = big ? 1.18 : 0.95; this.sw = big ? 160 : 136; this.sh = big ? 168 : 144;
    this.hero = new Atlas(r, A, big ? 4096 : 4096, this.sw, this.sh);
    this.fxa = new Atlas(r, A, big ? 2048 : 4096, 160, 160);
    this.boss = new Atlas(r, 1536, 1024, 512, 512);
    const sh = new T.Vector3(0.66, 0, -0.3);
    this.dec = new Sprites(sc, this.fxa, 420, { flat: 1, blend: 1, order: 3 });
    this.glib = new Sprites(sc, this.fxa, 3600, { shadow: 1, sh, bias: 0 });
    this.bosss = new Sprites(sc, this.boss, 24, { shadow: 1, sh, bias: 0 });
    this.shots = new Sprites(sc, this.fxa, 1800, { shadow: 1, sh, bias: 0.0004, order: 11 });
    this.heroes = new Sprites(sc, this.hero, 900, { shadow: 1, sh, bias: 0 });
    this.over = new Sprites(sc, this.fxa, 2400, { blend: 1, order: 20, bias: 0.0008 });
    this.top = new Sprites(sc, this.fxa, 1600, { blend: 1, order: 30, depthTest: false });
    this.air = new Sprites(sc, this.hero, 240, { shadow: 1, sh, order: 24, depthTest: false });
    this.rib = new Ribbons(sc, 13500); this.grd = new Ribbons(sc, 14000, 1); this.ring = new RangeRing(sc); this.ring2 = new RangeRing(sc);
    const tm = this.tm = toonMaterial(), hm = this.hm = hullMaterial(1.3);
    { const b = new Build(3); b.add(cyl(17, 21, 9, 18), mat(0, 4.5, 0), '#7a4a2e', { top: '#a06a3e' }); b.add(cyl(16.2, 16.2, 0.8, 18), mat(0, 9.2, 0), '#d8ab72', { hull: 0.2 }); for (const [r, c] of [[12, '#c08f58'], [7, '#c08f58']]) { const g = new T.RingGeometry(r - 0.7, r + 0.7, 20); g.rotateX(-PI / 2); b.add(g, mat(0, 9.75, 0), c, { hull: 0 }); } for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; b.add(cone(4.4, 10, 5), mat(cos(a) * 20, 1.6, sin(a) * 20, sin(a) * 0.9, 0, -cos(a) * 0.9), '#6d4128', { hull: 0.8 }); } this.stump = new Inst(sc, b, 520, tm, hm, { cast: 1 }); }
    { const b = new Build(3); const g = new T.TorusGeometry(18.6, 2, 6, 26); g.rotateX(PI / 2); b.add(g, mat(0, 6.6, 0), '#ffffff', { hull: 0.7 }); this.band = new Inst(sc, b, 520, tm, hm, { col: 1 }); }
    { const b = new Build(3); for (const s of [-1, 1]) b.add(cone(2.3, 7, 4), mat(s * 2.4, -4.6, -0.5, PI, 0, s * 0.3), '#b8b0c4', { hull: 0.6 }); b.add(cyl(5, 5, 1.8, 16), mat(0, 0, 0, PI / 2), '#ffffff', { hull: 0.9 }); b.add(cyl(3.1, 3.1, 0.7, 12), mat(0, 0, 1.1, PI / 2), '#d6cfdc', { hull: 0 }); b.add(ball(1), mat(0, 0, 1.5, 0, 0, 0, 1.5), '#ffffff', { hull: 0 }); this.orden = new Inst(sc, b, 520, tm, hm, { col: 1 }); } // Abzeichen der Turmschule
    { const b = new Build(3); const g = new T.CylinderGeometry(24, 24, 3, 24, 1, false, 0.3, 5.75); b.add(g, mat(0, 0, 0), '#3f8f4a', { top: '#6cc05a' }); b.add(cyl(15, 17, 5, 14), mat(0, 3, 0), '#9a6a3e', { top: '#cf9f60' }); this.pad = new Inst(sc, b, 200, tm, hm); }
    { const b = new Build(3); const ring = (r, d, y, c, top) => { const g = new T.TorusGeometry(r, d, 7, 22); g.rotateX(PI / 2); b.add(g, mat(0, y, 0), c, { top, hull: 0.8 }); }; ring(12.5, 4.6, 11.5, '#b67f38', '#eac069'); ring(12, 3.4, 15.5, '#cf9a48', '#ffe19a'); b.add(cyl(10, 9, 2, 16), mat(0, 12, 0), '#8a5a34', { top: '#a8733f', hull: 0 }); for (let i = 0; i < 11; i++) { const a = i * 0.571 * 1.9 + 0.2; b.add(cone(0.9, 13, 4), mat(cos(a) * 14, 13.5 + (i % 3), sin(a) * 14, sin(a) * 0.5 + 1.2, a, cos(a) * 0.4), i % 2 ? '#d9a852' : '#f6d88c', { hull: 0.5 }); } // Nest
      this.nest = new Inst(sc, b, 260, tm, hm, { cast: 1 }); }
    { const b = new Build(3); b.add(cyl(1.7, 2.1, 46, 8), mat(0, 31, -15), '#8a5a34', { top: '#b98350', hull: 0.9 }); b.add(cyl(22.5, 22.5, 2.6, 28), mat(0, 64, -15, PI / 2 - 0.85), '#8f5c38', { hull: 1.1 }); b.add(cyl(20, 20, 1, 28), mat(0, 65, -13.6, PI / 2 - 0.85), '#fff3d6', { hull: 0 }); this.schild = new Inst(sc, b, 260, tm, hm, { cast: 1 }); } // Landeplatz fliegender Türme: Nest und Schild, darauf malt towersDraw den Turm. Das Schild steht nur da, solange der Turm unterwegs ist
    { const b = new Build(3); b.add(ball(1), mat(0, 0, 0, 0.4, 0, 0, 3.8, 5, 1.7), '#4f9a34', { top: '#a5e06a', hull: 0.8 }); this.leaf = new Inst(sc, b, 2600, tm, hm); }
    { const b = new Build(3); b.add(ball(1), mat(0, 0, 0, 0, 0, 0, 3.4), '#c42f45', { top: '#ff7d84', hull: 0.8 }); this.berry = new Inst(sc, b, 2600, tm, hm); }
    { const b = new Build(3); b.add(blob(4, 0.12), mat(0, 1, 0, 0, 0, 0, 13, 4.6, 11), '#6b4030', { top: '#a06c46' }); for (let i = 0; i < 7; i++) { const a = i / 7 * P2 + 0.3, q = i % 2 ? 9 : 5; b.add(cone(2.5, 13, 5), mat(cos(a) * q, 6.5, sin(a) * q * 0.85, sin(a) * 0.5, 0, -cos(a) * 0.5), '#5b6b48', { top: '#e8f0c0', hull: 0.8 }); } this.trap = new Inst(sc, b, 320, tm, hm); }
    { const b = new Build(3); const g = new T.CylinderGeometry(10, 10, 46, 14); g.rotateX(PI / 2); b.add(g, mat(0, 0, 0), '#9a6236'); for (const e of [-1, 1]) { const c = new T.CylinderGeometry(8.2, 8.2, 1, 14); c.rotateX(PI / 2); b.add(c, mat(0, 0, e * 23.1), '#f0cf96', { hull: 0.3 }); const d = new T.TorusGeometry(4.4, 0.7, 4, 12); b.add(d, mat(0, 0, e * 23.7), '#a9713f', { hull: 0 }); } for (let i = 0; i < 5; i++) { const a = i * 1.256; b.add(new T.BoxGeometry(1.8, 1.8, 40), mat(cos(a) * 9.8, sin(a) * 9.8, 0, 0, 0, a), '#6b3f24', { hull: 0 }); } this.logs = new Inst(sc, b, 90, tm, hm); }
    { const b = new Build(3), rod = (A, B, r, c, hull) => { const a = new T.Vector3(...A), d = new T.Vector3(...B).sub(a), l = d.length(), m = new T.Matrix4().compose(a.addScaledVector(d, 0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)); b.add(new T.CylinderGeometry(r, r, l, r > 1 ? 7 : 4, 1, r <= 1), m, c, { hull }); }, sag = (z, y) => y - (1 - (z / 31) ** 2) * (3 + y * 0.13), P = (z, y) => [(1 - (z / 31) ** 2) * 3.5, sag(z, y), z], G = '#fff6e4'; // gestricktes Netz zwischen zwei Stricknadeln, quer über den Weg
      for (const [z, c] of [[-32, '#e0525a'], [32, '#4fa3a5']]) { rod([0, -4, z], [0, 45, z], 1.7, '#dfe6f2', 0.8); b.add(ball(1), mat(0, 47, z, 0, 0, 0, 4.4), c, { top: '#fff0e0', hull: 0.8 }); }
      for (const y of [6, 40]) for (let i = 0; i < 4; i++) rod(P(-31 + i * 15.5, y), P(-15.5 + i * 15.5, y), 1.5, G, 0.85); for (let i = 0; i < 6; i++) { const z = -31 + i * 10.33, m = z + 5.17, e = z + 10.33; for (const [p, q] of [[P(z, 40), P(e, 22)], [P(e, 40), P(z, 22)], [P(z, 22), P(e, 6)], [P(e, 22), P(z, 6)]]) rod(p, q, 1.15, G, 0.7); b.add(ball(0), mat(...P(m, 31), 0, 0, 0, 1.3), G, { hull: 0 }); }
      this.nets = new Inst(sc, b, 160, tm, hm, { col: 1 }); this.netzc = { netz: new T.Color('#ffffff'), giftnetz: new T.Color('#c4ea66') }; }
    this.tore = 0; this.torA = 1; this.tor = []; this.lage = new Float64Array(37); this.lage2 = new Float64Array(37); this.merkt = 0; this.merkP = 1; this.merkAus = 0; this.merkT = new T.Texture(); // Notweg: gemerkter Boden, siehe boden()
    this.land = new Merkbild(st); for (const b of [this.stump, this.band, this.leaf, this.berry, this.orden, this.nest, this.schild]) for (const m of [b.a, b.b]) m.layers.set(BAU);
    this.fx = []; this.part = []; this.pud = []; this.beam = []; this.txt = []; this.lat = []; this.ghosts = []; this.nv = new Map(); this.maul = []; this.blz = [-9, 0, 0];
    this.tv = new Map(); this.ev = new Map(); this.sv = new Map(); this.now = 0; this.budget = 6; this.sel = 0; this.place = null; this.cake = 0; this.kuchen = 'picknick'; this.decke = 'rot'; this.effekt = 'klecks'; this.skins = []; this.geh = []; this.gehAn = 0; this.gehNeu = [1, 1, 1]; this.dim = 0; this.flash = null; this.par = [0, 0]; this.parT = [0, 0]; this.tick = 0; this.bob = 0;
    this.m4 = new T.Matrix4(); this.qt = new T.Quaternion(); this.eu = new T.Euler(); this.v1 = new T.Vector3(); this.v2 = new T.Vector3(); this.cols = PCOL.map(c => new T.Color(c)); this.neutral = new T.Color('#e8c48c');
    this.warm = this.warmList(); this.rev = 0; this.built = -1; this.bauT = 0; this.gross = 0; this.o1 = { x: 0, y: 0 }; this.o2 = { x: 0, y: 0 }; this.moving = [this.dec, this.glib, this.bosss, this.shots, this.heroes, this.over, this.top, this.air, this.pad, this.trap, this.logs, this.nets, this.rib, this.grd]; this.looks = new Map(); this.todo = []; this.next = 0; this.pms = 5; this.fresh = 1;
  }
  // ---------- Bilder ----------
  paint(atlas, key, make, must) { // zeichnet nur, solange Zeit übrig ist – so ruckelt nichts
    const e = atlas.get(key); if (e) return e; if (!must && this.budget <= 0) return null;
    const t = performance.now(), n = atlas.get(key, make, must), d = performance.now() - t; this.budget -= d; if (n) this.pms += (min(d, 60) - this.pms) * 0.1; return n;
  }
  /** Trägt der Turm t von Platz p einen Skin? skins kommt je Platz aus der Sitzung und steht nie im Spielzustand */
  kleid(p, t) { const S = this.skins[p]; return S && S[t] && SKIN[t] ? 1 : 0; }
  /** Skin für das, was ein Turm losschickt (Läufer, Kugel, Maul): die Turmart oder '' */
  laufKleid(sim, id, k) { const t = sim.byT.get(id); return t && t.t === k && this.kleid(t.p, k) ? k : ''; }
  heroImg(t, a, b, es, f, must, sk) { return this.lookImg({ t, a, b, es, sk, key: t + a + b + (es || '') + (sk ? '*' : '') }, f, must); }
  lookImg(l, f, must) {
    return this.paint(this.hero, l.key + f, () => { const { t, a, b, es, sk } = l, [p, act] = frame(t, f); return piece(g => { g.pose = p; g.schlag = act; figur(g, t, a, b, es, act, sk, l.fl); }, HBOX, this.S1, this.sw, this.sh, 3, 2.6, { grow: 100 }); }, must);
  }
  /** Flügel (Ursprung an der Schulter) und Rotor der eingemischten Ente, für alle fliegenden Türme dieselben */
  flugImg(k) { return this.paint(this.hero, 'E' + k, () => piece(g => (k ? rotor : entenfluegel)(g), k ? [72, 26, 36, 13] : [84, 96, 12, 66], this.S1, this.sw, this.sh, 3, 2.6), 1); }
  /** Bild f. Fehlt es noch: das Ruhebild; kommen sehr viele neue Türme auf einmal (Spielstand geladen), kurz das Bild ohne Ausbau */
  lookBest(l, f) {
    const e = this.lookImg(l, f) || this.hero.get(l.key + 'i0'); if (e) return e;
    if (this.soon > 0) { const t = performance.now(), n = this.lookImg(l, 'i0', 1); this.soon -= performance.now() - t; return n; }
    return this.heroImg(l.t, 0, 0, null, 'i0', 1, l.sk);
  }
  /**
   * Der Bilderspeicher fasst nur einige hundert Figurenbilder. Stehen viele verschiedene Türme auf dem Feld, bekommt jede Sorte weniger Zwischenbilder,
   * statt dass laufend neu gemalt wird. Häufige Sorten zuerst; Schwung und Federn (towersDraw) füllen die Lücken.
   */
  plan(S, st) {
    const m = new Map(); for (const t of S.tw) { const vor = st.get(t.id)?.vor, es = mixOf(t) || (vor ? mixKey(vor[0], vor[1] || '') : ''), // das Chamäleon verkleidet sich als der Nachbar, den es nachmacht
      sk = this.kleid(t.p, t.t), fl = st.get(t.id)?.air === 2 ? 1 : 0, key = t.t + t.a + t.b + (es || '') + (sk ? '*' : '') + (fl ? '~' : ''); let l = m.get(key); if (!l) m.set(key, l = { t: t.t, a: t.a, b: t.b, es, sk, fl, key, n: 0 }); l.n++; const v = this.tv.get(t.id); if (v) v.look = l; }
    const L = verteile(m.values(), this.hero.n - 24), keep = new Set(); this.looks = m; this.todo = [];
    for (const l of L) for (const f of l.f) keep.add(l.key + f);
    for (let i = 0; i < 16; i++) for (const l of L) if (i < l.f.length && !this.hero.has(l.key + l.f[i])) this.todo.push([l, l.f[i]]);
    for (const [k, e] of this.hero.map) e.keep = keep.has(k) ? 1 : 0;
  }
  /** fehlende Figurenbilder in ruhigen Momenten vormalen, damit der erste Schuss der Runde nicht ruckelt */
  ahead(S) {
    if (S.phase === 'build' && this.next !== S.round) { this.next = S.round; for (const g of roundDef(S.round, grad(S))) if (ENEMIES[g.t].boss) for (const f of 'nhb') this.warm.unshift(() => this.glibImg(g.t, f)); } // große Bosse sind teuer zu malen
    const l = this.todo; while (l.length && this.budget > 0) { const [k, f] = l.shift(); if (this.looks.get(k.key) !== k) continue; const e = this.lookImg(k, f); if (e) e.keep = 1; }
  }
  glibImg(i, f) { const E = ENEMIES[i], B = E.boss; return this.paint(B ? this.boss : this.fxa, 'g' + E.key + f, () => piece(g => { g.pose = f === 'b' ? { blink: 1 } : f === 'h' ? { mood: -1 } : null; GLIB[E.key](g); }, B ? [240, 230, 120, 140] : GBOX, B ? 2.6 : 1.05, B ? 512 : 160, B ? 512 : 160, i + 2, B ? 2 : 2.8, STIFT), f === 'n'); }
  /** sk: Turmart, deren Skin der Läufer trägt */
  shotImg(k, f, sk) { const D = SHOT[k] || SHOT.dorn, z = sk ? D.w * 0.2 : 0; f %= D.n; return this.paint(this.fxa, 's' + k + f + (sk ? '*' : ''), () => piece(g => { if (sk) kleide(g, sk); D.d(g, f); }, [D.w + 12 + z * 2, D.h + 12 + z * 2, D.w / 2 + 6 + z, D.h / 2 + 6 + z], 2.1, 160, 160, 3, 1.5, { w: 2.2, saum: 0.6 }), 1); }
  fxImg(set, f, a) {
    return this.paint(this.fxa, set + '_' + f, () => {
      if (set[0] === '#') { const E = ENEMIES[+set.slice(1)]; return piece(g => splat(g, f, E.col, E.dark, E.i + 1), [150, 150, 75, 75], 1.1, 160, 160, 3, 0, FLOTT); }
      if (set[0] === '*') return piece(g => boom(g, f, set.slice(1)), [150, 150, 75, 75], 1.15, 160, 160, 3, 0, FLOTT);
      const D = FX[set]; return piece(g => D.d(g, f), [D.s + 8, D.s + 8, D.s / 2 + 4, D.s / 2 + 4], 1.6, 160, 160, 3, 0, FLOTT);
    });
  }
  /** große Bilder, die scharf bleiben müssen, wohnen bei den Figuren: rennendes Nashorn (a = Ausbau, 9 = der kleine Vetter) und Schnappis Maul */
  /** w: Ausbau wie am Startplatz (n, a, b), j = Kleines */
  rennImg(w, f, sk) { return this.paint(this.hero, 'R' + w + f + (sk ? '*' : ''), () => piece(g => { if (sk) kleide(g, sk); g.c.translate(0, -37); nashornlauf(g, f, w === 'j' ? 'n' : w, w === 'j'); }, [184, 150, 92, 122], this.S1, this.sw, this.sh, 3, 2.6, { saum: 0.9 }), 1); }
  maulImg(f, sk) { return this.paint(this.hero, 'H' + f + (sk ? '*' : ''), () => piece(g => { if (sk) kleide(g, sk); maulbild(g, f); }, [136, 184, 68, 162], this.S1, this.sw, this.sh, 3, 2.6), 1); }
  bitImg(k) { return this.paint(this.fxa, 'b' + k, () => { if (k[0] === '#') { const E = ENEMIES[+k.slice(1)]; return piece(g => drop(g, E.col, E.dark), [40, 40, 20, 20], 1.8, 160, 160, 3, 0, FLOTT); } return piece(g => BIT[k](g), [70, 70, 35, 35], 1.8, 160, 160, 3, 0, FLOTT); }); }
  decImg(k, must) { return this.paint(this.fxa, 'd' + k, () => { if (k[0] === '#') { const [i, v] = k.slice(1).split('.'), E = ENEMIES[+i]; return piece(g => puddle(g, +v, E.col, E.dark), [70, 60, 35, 30], 1.8, 160, 160, 3, 0, FLOTT); } return piece(g => DECAL[k](g), [146, 146, 73, 73], 1.05, 160, 160, 3, 0, FLOTT); }, must); }
  charImg(ch, col) { return this.paint(this.fxa, 'c' + ch + col, () => piece(g => { const c = g.c; c.font = '900 40px "Londrina Solid"'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = g.ink; c.strokeText(ch, 0, 14); c.fillStyle = col; c.fillText(ch, 0, 14); }, [70, 64, 35, 34], 1.7, 160, 160, 3, 0, { grain: 0 }), 1); }
  warmList() { const l = []; for (let i = 0; i < 11; i++) { l.push(() => this.glibImg(i, 'n')); for (let f = 0; f < SPLAT_N; f++) l.push(() => this.fxImg('#' + i, f)); l.push(() => this.bitImg('#' + i), () => this.decImg('#' + i + '.0'), () => this.decImg('#' + i + '.1'), () => this.glibImg(i, 'h'), () => this.glibImg(i, 'b')); } for (const k of ['hit', 'staub', 'poof', 'rauch', 'funkel', 'pling', 'muendung', 'schwung']) for (let f = 0; f < FX[k].n; f++) l.push(() => this.fxImg(k, f)); for (const k of ['nuss', 'honig', 'frost']) for (let f = 0; f < BOOM_N; f++) l.push(() => this.fxImg('*' + k, f)); for (const c of '+0123456789') l.push(() => this.charImg(c, '#ffd34d')); return l; }

  // ---------- Karte ----------
  /** leute = Zahl der Mitspielenden, danach richtet sich auf Karten für Gruppen, wie viele Eingänge offen sind */
  setMap(key, leute = 9) {
    const auf = this.auf = offen(key, leute); this.leute = leute; if (this.world && this.world.key === key && this.world.turn === TURN && this.world.auf === auf) return this.reset();
    if (this.world) { this.stage.scene.remove(this.world.group); this.world.dispose(); }
    this.world = buildWorld(key, { kuchen: this.kuchen, decke: this.decke, auf }); this.world.nr = this.wnr = (this.wnr || 0) + 1; this.tor = this.wege(key).map(p => { let k = 0; while (k < p.xs.length - 80 && (p.xs[k] < 4 || p.xs[k] > FW - 4 || p.ys[k] < 4 || p.ys[k] > FH - 4)) k++; return { k, xs: p.xs, ys: p.ys }; }); this.geh = orte(key); this.stage.scene.add(this.world.group); this.stage.mood(this.world.th.dark); this.amb0 = this.stage.amb.intensity; this.sun0 = this.stage.sun.intensity; this.reset();
  }
  /** Hochformat: Buch gedreht aufschlagen. Das Spiel läuft dabei weiter, nur die Welt wird neu gebaut */
  turn(on) { if (!!on === !!TURN) return; const { sel, place } = this; setTurn(on); this.stage.lamp(); if (this.world) { this.setMap(this.world.key, this.leute); this.sel = sel; this.place = place; } }
  reset() { for (const a of [this.fx, this.part, this.pud, this.beam, this.txt, this.lat, this.ghosts, this.maul]) a.length = 0; this.tv.clear(); this.ev.clear(); this.sv.clear(); this.nv.clear(); this.sel = 0; this.place = null; this.cake = 0; this.dim = 0; this.stage.shake = 0; this.schreckT = this.bossK = 0; this.rev++; this.tvn = -1; this.fresh = 1; this.world.setCake(1, this.kuchen); this.dirty = 1; if (PUFF[this.effekt]) for (const k of PUFF[this.effekt][0]) this.warm.unshift(() => this.bitImg(k)); }
  /** nur die offenen Wege */
  wege(key) { const l = paths(key); return this.auf < l.length ? l.slice(0, this.auf) : l; }
  hgt(x, y) { return this.world.height(x, y); }

  // ---------- Effekt-Bausteine ----------
  later(t, fn) { this.lat.push([this.now + t, fn]); }
  anim(set, x, y, h, s, o = {}) { if (this.fx.length > 260) return; this.fx.push({ set, x, y, h, s, n: set[0] === '#' ? SPLAT_N : set[0] === '*' ? BOOM_N : FX[set].n, t: -(o.d || 0), fps: o.fps || 18, rot: o.rot || 0, fl: o.fl || 1, top: o.top, vh: o.vh || 0, k: o.k || 0, vx: o.vx || 0, vy: o.vy || 0 }); }
  bit(k, x, y, h, o = {}) { if (this.part.length > (this.q.particles ? 620 : 200)) return; this.part.push({ k, x, y, h, vx: o.vx || 0, vy: o.vy || 0, vh: o.vh || 0, g: o.g === undefined ? 420 : o.g, r: o.r === undefined ? rnd() * P2 : o.r, vr: o.vr === undefined ? (rnd() - 0.5) * 14 : o.vr, s: o.s || 0.6, t: 0, l: o.l || 0.7, an: o.an || 0, dec: o.dec, drag: o.drag || 0, sway: o.sway || 0, top: o.top, along: o.along, gs: o.gs || 0 }); }
  spray(k, x, y, h, n, sp, up, o = {}) { if (!this.q.particles) n = Math.ceil(n * 0.4); for (let i = 0; i < n; i++) { const a = o.dir === undefined ? rnd() * P2 : o.dir + (rnd() - 0.5) * (o.arc || 1), v = sp * (0.4 + rnd() * 0.8); this.bit(typeof k === 'string' ? k : k[floor(rnd() * k.length)], x, y, h, { ...o, vx: cos(a) * v, vy: sin(a) * v, vh: up * (0.5 + rnd() * 0.7), s: (o.s || 0.6) * (0.75 + rnd() * 0.5), l: (o.l || 0.7) * (0.8 + rnd() * 0.4) }); } }
  decal(k, x, y, s, l, o = {}) { if (this.pud.length > 380) this.pud.shift(); this.pud.push({ k, x, y, s, t: -(o.d || 0), l, r: o.r === undefined ? rnd() * P2 : o.r, gr: o.gr || 0, a: o.a || 1, u: o.u || 0, c: o.c }); }
  text(s, x, y, h, col = '#ffd34d', k = 0.5, l = 0.9) { if (this.txt.length > 40) this.txt.shift(); this.txt.push({ s: '' + s, x, y, h, col, k, t: 0, l }); }
  shake(v) { if (this.q.shake) this.stage.shake = min(26, max(this.stage.shake, v)); }

  // ---------- Ereignisse der Simulation ----------
  event(sim, e) {
    sim = seenSim(sim, e[0] === 'abil' ? 2 : 0); e = seenEvent(e); const F = this;
    switch (e[0]) {
      case 'shoot': F.shoot(sim, e[1], e[2], e[3]); break;
      case 'nova': F.strike(sim, e[5], 0); F.nova(sim, e[1], e[2], e[3], e[4], e[5]); break;
      case 'beam': F.beamFx(sim, e[1], e[2], e[3]); break;
      case 'knab': { const t = sim.byT.get(e[3]), v = F.strike(sim, e[3], 0); if (!t || !v) break; if (abs(e[1] - v.x) > 8) v.dir = e[1] > v.x ? 1 : -1; const h = F.hgt(e[1], e[2]) + 26; if (F.ghosts.length < 60) for (let i = 0; i < 3; i++) F.ghosts.push({ bit: '#' + e[4], x: e[1] + (rnd() - 0.5) * 22, y: e[2] + (rnd() - 0.5) * 14, h0: h + rnd() * 14, x1: v.x + v.dir * 8, y1: v.y, h1: 34, t: -i * 0.035, l: 0.24, s: 0.8, spin: 1 }); F.anim('hit', e[1], e[2] + 2, h, 0.5, { fps: 24, rot: rnd() * 6 }); break; } // Hamster beißt ein Stück ab
      case 'flick': { const n = min(6, e[3]), [ex, ez] = F.world.end, X = ex + CX, Y = ez + CY; F.strike(sim, e[4], 0); F.anim('funkel', e[1], e[2], 70, 1.6, { top: 1 }); // Kuchenstücke segeln zum Kuchen
        for (let i = 0; i < n; i++) { F.ghosts.push({ bit: 'stueck', x: e[1], y: e[2], x1: X + (rnd() - 0.5) * 20, y1: Y, h0: 60, h1: 46, t: -i * 0.09, l: 0.8, arc: 110, s: 0.95 }); F.later(0.8 + i * 0.09, () => F.spray(['sahne', 'streusel0', 'streusel1', 'streusel2'], X, Y, 52, 3, 90, 150, { s: 0.6 })); }
        F.later(0.85, () => { F.cake = 1; F.text('+' + e[3], X, Y, 84, '#9cf08a', 0.8, 1.1); }); break; }
      case 'kratz': { // Krallen am Ziel. Beim neunten Hieb und in ihren wilden Minuten springt Minka selbst hin
        const x = e[1], y = e[2], t = sim.byT.get(e[3]), voll = e[4], v = t && F.towerView(t), s = v && sim.st.get(t.id), wild = s && s.ab === 'wild' && t.fin > sim.S.time, h = F.hgt(x, y) + 20; let d = 0;
        if (v && t.t === 'katze' && !s.air && (wild || voll && !v.sp && F.now > (v.spz || 0))) { v.spz = F.now + 1.4; /* bei Blitztempo sitzt der neunte Hieb mehrmals je Sekunde: dann nur die Krallen, sonst käme sie nie zu Hause an */ const X = v.x, Y = v.y, w = x > X ? 1 : -1; v.sp = { x0: X, y0: Y, x1: x - w * 20, y1: y + 6, t: F.now, l: wild ? 0.095 : 0.2, hh: wild ? 34 : 84, n: 0 }; if (abs(x - X) > 4) v.dir = w; d = wild ? 0.06 : 0.17; if (!wild || F.fx.length < 50) F.anim('staub', X, Y + 6, F.hgt(X, Y) + 6, wild ? 0.5 : 0.8, { fps: 18 }); }
        if (F.fx.length > 130 && !voll) break; const w = v && x < v.x ? -1 : 1; F.later(d, () => { F.anim('kralle', x, y, h, voll ? 0.6 + e[5] / 95 : 0.62, { fps: voll ? 15 : 21, fl: w, rot: (rnd() - 0.5) * 0.5 }); if (!voll) return; F.anim('hit', x, y, h, 0.9, { fps: 20, rot: rnd() * 6 }); F.decal('ring', x, y, 0.15, 0.36, { gr: e[5] / 36, u: 1, r: 0, c: [1, 0.72, 0.3] }); F.spray('sterne', x, y, h, F.fx.length > 100 ? 2 : 6, 150, 200, { s: 0.6 }); if (e[5] > 60) F.shake(3); }); break; }
      case 'neun': { const x = e[1], y = e[2], h = F.hgt(x, y) + 40; F.bit('katzengeist', x, y, h, { vh: 62, g: 0, vr: 0, r: 0, s: 1.25, l: 1.7, sway: 1 }); F.anim('funkel', x, y, h, 1.4, { top: 1, fps: 14 }); F.text('-' + e[3], x + 26, y, 92, '#bfe3ff', 0.7, 1.1); F.cake = 0.6; const v = F.tv.get(e[4]); if (v) { v.sq += 0.4; F.bit('herz', v.x, v.y, v.h + 76, { vh: 60, g: 0, vr: 0, r: 0, s: 0.9, l: 0.9 }); } break; }
      case 'mecker': { const t = sim.byT.get(e[5]); if (!t) break; const v = F.towerView(t), [, , mh] = F.muzzle(t, v); F.beam.push({ spr: 'mecker', w: atan2(e[8], e[7]), half: Math.acos(e[4]), R: e[3], x: e[1], y: e[2], h: mh, k: e[6], pts: [], t: 0, l: e[6] ? 0.6 : 0.5, s: 0 }); break; }
      case 'gipfel': { const n = e[4]; F.shake(13); if (!n) F.dim = 0.9; const v = F.strike(sim, e[3], 0), h = v ? v.h + 70 : 80; for (let i = 0; i < 2; i++) F.beam.push({ spr: 'mecker', w: 0, half: PI, R: 1250, x: e[1], y: e[2], h, k: 0, pts: [], t: -i * 0.1, l: 1.05, s: 1 }); F.decal('welle', e[1], e[2], 0.5, 0.8, { gr: 9, u: 1, r: 0 }); F.spray(['note1', 'note2'], e[1], e[2], 96, 5, 230, 250, { s: 0.85, l: 1 }); break; }
      case 'zurueck': { const v = F.ev.get(e[3]); if (!v) break; v.zu = { d0: e[5], t: F.now, l: clamp(0.22 + (e[5] - e[6]) * 0.0011, 0.25, 0.7) }; if (F.fx.length < 110) F.anim('funkel', e[1], e[2], F.hgt(e[1], e[2]) + 30, 1, { fps: 15 }); break; } // läuft in enemiesDraw rückwärts
      case 'uhr': { const x = e[1], y = e[2], h = F.hgt(x, y) + 16; F.beam.push({ spr: 'uhr', x, y, R: e[3], st: e[5], pts: [], t: 0, l: 0.8 + e[5] * 0.12, s: 0 }); if (e[5] > 1) F.shake(4); if (F.fx.length < 120) for (let i = 0; i < 4 + e[5] * 2; i++) { const w = i * P2 / (4 + e[5] * 2) + rnd(), q = e[3] * 0.7; F.bit(['rom0', 'rom1', 'rom2', 'rom3', 'zahnr'][floor(rnd() * 5)], x + cos(w) * q, y + sin(w) * q, h, { vx: sin(w) * 130, vy: -cos(w) * 130, vh: 90 + rnd() * 50, g: 90, vr: -5, r: 0, s: 0.62, l: 0.85, drag: 0.8 }); } break; }
      case 'ramm': { const v = F.sv.get(e[3]), x = e[1], y = e[2], h = F.hgt(x, y) + 20; if (v) v.st = F.now; if (F.fx.length > 130) break; F.anim('hit', x, y, h, 0.85, { fps: 20, rot: rnd() * 6 }); F.spray(['sterne', 'erde'], x, y, h, 2, 130, 200, { s: 0.6, l: 0.5 }); break; }
      case 'happs': { const x = e[1], y = e[2], t = sim.byT.get(e[3]), E = ENEMIES[e[4]], v = e[5] < 9 && t ? F.strike(sim, e[3], 0) : null, h = F.hgt(x, y); if (v) { if (abs(x - v.x) > 8) v.dir = x > v.x ? 1 : -1; for (let i = 1; i < 5; i++) { const u = i / 5; if (F.fx.length < 120) F.anim('staub', lerp(v.x, x, u), lerp(v.y, y, u) + 4, F.hgt(lerp(v.x, x, u), lerp(v.y, y, u)) + 3, 0.42, { d: u * 0.05, fps: 22 }); } } // die Wurzel gräbt sich hin
        if (F.maul.length > 26) F.maul.shift(); F.maul.push({ x, y, sk: F.laufKleid(sim, e[3], 'schnappi'), t: 0, fl: rnd() < 0.5 ? -1 : 1, s: E.boss ? 1.5 : 0.82 + E.r * 0.011 }); if (e[6]) F.ghosts.push({ g: e[4], x, y, x1: x, y1: y, h0: h + 18, h1: h + 62, t: 0, l: ZU + 0.03 });
        F.later(ZU, () => { if (F.fx.length > 130) return; F.anim('hit', x, y, h + 52, 0.7, { fps: 22, rot: rnd() * 6 }); F.spray(e[6] ? ['#' + e[4], 'erde'] : ['zahnm', 'sterne', '#' + e[4]], x, y, h + 48, 5, 120, 170, { s: 0.7 }); if (E.boss) F.shake(5); }); break; }
      case 'suck': { const t = sim.byT.get(e[3]), v = F.tv.get(e[3]); F.strike(sim, e[3], 0); if (t && v) F.ghosts.push({ g: e[4], x: e[1], y: e[2], x1: v.x + v.dir * 8, y1: v.y, h1: 34, t: 0, l: 0.26, spin: 1 }); break; }
      case 'egg': { const v = [...F.tv.values()].find(v => v.air && hypot(v.x - e[1], v.y - e[2]) < 40); F.bit('ei', e[1], e[2], v ? v.h : 80, { vh: -520, g: 0, l: 0.12, vr: 0, r: 0, s: 1 }); break; }
      case 'boom': F.boomFx(sim, e[1], e[2], e[3], e[4]); break;
      case 'pop': F.popFx(e[1], e[2], e[3]); break;
      case 'imm': F.anim('pling', e[1], e[2], 26, 0.7, { fps: 20 }); break;
      case 'gulp': F.anim('pling', e[1], e[2], 30, 1, {}); break;
      case 'rx': { F.anim(['*honig', '*frost', '*stich', '*licht', '*stich'][e[1]], e[2], e[3], 20, 0.62, { fps: 20 }); F.spray(['tropfen', 'eis', 'sterne', 'sterne', 'wasser'][e[1]], e[2], e[3], 20, 7, 120, 190, { s: 0.7 }); break; }
      case 'prall': { const n = min(12, e[3]), x = e[1], y = e[2], h = F.hgt(x, y) + 16; F.anim('hit', x, y, h, 0.62 + n * 0.05, { fps: 22, rot: rnd() * 6 }); if (F.fx.length < 120) { F.decal('ring', x, y, 0.12, 0.34, { gr: 0.55 + n * 0.05, u: 1, r: 0, c: n > 6 ? [1, 0.6, 0.25] : [1, 0.83, 0.3] }); F.spray('sterne', x, y, h, n > 5 ? 3 : 2, 130, 150, { s: 0.42 + n * 0.02, l: 0.45 }); } break; } // Flipper: Jeder Abpraller klingt und blitzt etwas stärker
      case 'pick': { const v = F.sv.get(e[3]), x = e[1], y = e[2], h = F.hgt(x, y) + 18; if (v) v.pk = F.now; F.anim('hit', x, y, h, 0.62, { fps: 24, rot: rnd() * 6 }); if (F.fx.length < 120) { F.spray('feder2', x, y, h + 12, 2, 60, 110, { s: 0.62, g: 120, l: 0.8, drag: 2 }); F.bit('glanz', x, y, h + 8, { vh: 130, g: 200, s: 0.6, l: 0.45 }); } break; } // Elster pickt zu
      case 'klau': { const n = e[3] ? 5 : 1, h = F.hgt(e[1], e[2]) + 84; for (let i = 0; i < n; i++) F.later(i * 0.05, () => F.bit(i % 2 ? 'muenze2' : 'muenze', e[1] + (rnd() - 0.5) * 22, e[2] + 4, h, { vh: 60 + rnd() * 60, vx: (rnd() - 0.5) * 46, s: 0.58, l: 0.5 })); if (e[3] >= 1) F.text('+' + floor(e[3]), e[1], e[2], 104, '#ffd34d', 0.46); F.anim('funkel', e[1], e[2] + 4, h - 26, 1.2, { top: 1, fps: 14 }); break; } // Beute fällt ins Nest
      case 'nass': { const n = F.fx.length; if (n > 130 || (n > 60 && rnd() < 0.5)) break; const x = e[1], y = e[2], h = F.hgt(x, y) + 16; F.anim('spritz', x, y, h, 0.62 + rnd() * 0.25, { fps: 17 }); F.spray(e[3] === 'seife' ? 'schaumb' : 'wasser', x, y, h, n > 60 ? 1 : 2, 100, 140, { s: 0.42, l: 0.45, vr: 0, r: 0 }); break; }
      case 'gaehn': { const t = sim.byT.get(e[5]); if (!t) break; const v = F.towerView(t), alle = e[4] <= -1, w = atan2(t.ay, t.ax), half = alle ? PI : Math.acos(e[4]), [mx, my, mh] = F.muzzle(t, v); F.beam.push({ spr: 'gaehn', w, half, R: e[3], x: t.x, y: t.y, h: mh, pts: [], t: 0, l: 0.95, s: 0 });
        for (let i = 0; i < (alle ? 9 : 5); i++) { const b = w + (i / (alle ? 9 : 4) - (alle ? 0 : 0.5)) * half * 1.7, q = e[3] * (0.75 + rnd() * 0.3); F.bit('zz', mx, my, mh, { d: 0, vx: cos(b) * q, vy: sin(b) * q, vh: 24, g: 0, vr: 0, r: (rnd() - 0.5) * 0.5, s: 0.5 + rnd() * 0.35, l: 0.95, sway: 1 }); } break; }
      case 'wach': { const n = F.fx.length; if (n > 130) break; const x = e[1], y = e[2], h = F.hgt(x, y) + 30; F.anim('hit', x, y, h, 0.55 + min(6, e[3]) * 0.09, { fps: 20, rot: rnd() * 6 }); F.bit('zipfel', x, y, h + 10, { vh: 230 + rnd() * 60, vx: (rnd() - 0.5) * 130, vr: 9, r: 0, g: 520, s: 0.62, l: 0.65 }); break; } // unsanft geweckt: Die Mütze fliegt davon
      case 'zaun': F.zaunFx(sim, e[1], e[2], e[3]); break;
      case 'raus': { const t = sim.byT.get(e[3]); if (t) { const v = F.strike(sim, e[3], 0); if (v && abs(e[1] - t.x) > 6) v.dir = e[1] > t.x ? 1 : -1; F.anim('staub', t.x, t.y + 12, 8, 0.9, { fps: 16 }); } break; }
      case 'hieb': { const v = F.nv.get(e[5]), x = e[3], y = e[4], h = F.hgt(x, y) + 20, tv = v && F.tv.get(v.o); if (v) { v.hi = F.now; v.rd = e[6]; } if (tv && tv.at < 0 && F.now - tv.lf > 1.1) { const d = e[1] - tv.x; F.strike(sim, v.o, 0); if (abs(d) > 6) tv.dir = d > 0 ? 1 : -1; } // der Hauptmann feuert sie an
        if (F.fx.length > 130) break; if (e[6]) { F.anim('schwung', e[1], e[2] + 4, F.hgt(e[1], e[2]) + 20, 0.95, { fps: 20 }); F.anim('schwung', e[1], e[2] + 4, F.hgt(e[1], e[2]) + 20, 0.95, { fps: 20, fl: -1, d: 0.06 }); } F.anim('hit', x, y, h, 0.62, { fps: 22, rot: rnd() * 6 }); F.spray('moehre', x, y, h, 1, 90, 140, { s: 0.5, l: 0.45 }); break; }
      case 'heim': { const v = F.nv.get(e[3]); if (v) { F.nv.delete(e[3]); F.heimlauf(sim, v, e[1], e[2]); } break; }
      case 'daheim': { const t = sim.byT.get(e[1]), v = t && F.tv.get(e[1]); if (v) { v.at = (ATK_MS[2] + ATK_MS[3] + ATK_MS[4]) / 1000; v.k = 1; v.vs += 3; v.lf = F.now; F.anim('staub', t.x, t.y + 10, 8, 0.9, { fps: 18 }); } break; }
      case 'poof': { const art = fam(e[3]); if (art === 'netz') { F.spray('faden', e[1], e[2], 18, 9, 90, 150, { s: 0.8, g: 260, l: 0.8 }); F.anim('staub', e[1], e[2] + 4, 6, 0.6); } else if (art === 'wolke') { for (let i = 0; i < 5; i++) F.anim('rauch', e[1] + (rnd() - 0.5) * 50, e[2] + (rnd() - 0.5) * 20, 88 + rnd() * 16, 0.9, { d: rnd() * 0.12, fps: 11, vh: 26 }); F.spray('wasser', e[1], e[2], 74, 5, 60, 30, { s: 0.6 }); } else if (e[3] === 'riesenkugel') { F.anim('*erde', e[1], e[2], 24, 1.1); F.spray('erde', e[1], e[2], 20, 14, 190, 240, { s: 1 }); F.shake(6); } else if (art === 'stamm') { F.spray('span', e[1], e[2], 12, 12, 130, 200, { s: 1 }); F.anim('staub', e[1], e[2], 10, 1); } else if (art === 'schaf') { F.anim('poof', e[1], e[2], 24, 0.8); F.spray('wolle', e[1], e[2], 20, 9, 90, 170, { s: 0.9, g: 200 }); } else { F.anim('poof', e[1], e[2], 10, 0.42, { fps: 20 }); F.spray('erde', e[1], e[2], 6, 4, 70, 130, { s: 0.6 }); } break; }
      case 'place': { const t = sim.byT.get(e[1]); if (t) { const v = F.towerView(t); v.born = F.now; F.anim('staub', t.x, t.y + 4, 8, 1.25, { d: 0.12, fps: 15 }); F.spray('blatt', t.x, t.y, 6, 7, 110, 150, { s: 0.7 }); F.dirty = 1; } break; }
      case 'up': { const t = sim.byT.get(e[1]); if (t) { const v = F.towerView(t); v.sq += 0.5; v.fl = 0.3; F.decal('welle', t.x, t.y, 0.25, 0.4, { gr: 2.2, u: 1, r: 0 }); for (let i = 0; i < 8; i++) F.bit(e[3] ? 'herz' : 'pfeil', t.x + (rnd() - 0.5) * 50, t.y + 8, 6 + rnd() * 20, { vh: 90 + rnd() * 70, g: 0, vr: 0, r: 0, s: 0.75, l: 0.7, drag: 1 }); for (let i = 0; i < 5; i++) F.anim('funkel', t.x + (rnd() - 0.5) * 60, t.y, 20 + rnd() * 60, 1, { d: rnd() * 0.25, fps: 12, top: 1 }); F.dirty = 1; } break; }
      case 'sell': F.anim('poof', e[1], e[2], 26, 1); for (let i = 0; i < 9; i++) F.bit(i % 2 ? 'muenze' : 'muenze2', e[1], e[2], 20, { vx: (rnd() - 0.5) * 160, vy: (rnd() - 0.5) * 90, vh: 180 + rnd() * 120, s: 0.75, l: 0.8 }); F.text('+' + e[4], e[1], e[2], 60, '#ffd34d', 0.7, 1.1); F.dirty = 1; break;
      case 'fuse': { const t = sim.byT.get(e[1]); if (t) { const v = F.towerView(t); const w = F.tv.get(e[7]); F.ghosts.push({ hero: e[3], sk: w ? F.kleid(w.p, e[3]) : 0, x: e[4], y: e[5], x1: t.x, y1: t.y, h1: 20, t: 0, l: 0.5, spin: 1, arc: 90 }); F.anim('poof', e[4], e[5], 14, 0.8); F.later(0.5, () => { v.sq += 0.8; v.fl = 0.6; F.decal('welle', t.x, t.y, 0.3, 0.6, { gr: 3.4, u: 1, r: 0 }); F.anim('*licht', t.x, t.y, 34, 1.25, { fps: 15 }); F.spray(['sterne', 'herz', 'sterne'], t.x, t.y, 34, 22, 190, 260, { s: 0.9, l: 1 }); F.shake(6); }); F.dirty = 1; } break; }
      case 'abil': F.abilityFx(sim, e[1], e[2], e[3], e[5]); break;
      case 'gold': F.text('+' + floor(e[3]), e[1], e[2], 88, '#ffd34d', 0.52); F.bit('muenze', e[1], e[2], 70, { vh: 150, vx: (rnd() - 0.5) * 40, s: 0.65, l: 0.6 }); { const v = F.near(e[1], e[2]); if (v) v.sq += 0.22; } break;
      case 'round': F.bossK = 0; break;
      case 'roundEnd': jubel(F, sim.S, F.bossK); F.bossK = 0; break;
      case 'won': jubel(F, sim.S, 1); break;
      case 'lost': for (const v of F.tv.values()) v.mo = null; break;
      case 'weiter': { // Weitermachen: Alle Glibber sausen auf ihrem Weg zurück, aus dem Nichts steht ein frischer Kuchen da
        for (const q of sim.S.en) { const v = F.ev.get(q.id); if (v) v.zu = { d0: q.d / WEITER.weg, t: F.now, l: 0.9 }; }
        const [ex, ez] = F.world.end, X = ex + CX, Y = ez + CY; F.anim('funkel', X, Y, 60, 2.4, { top: 1, fps: 14 }); F.decal('ring', X, Y, 0.3, 0.7, { gr: 2.2, u: 1, r: 0, c: [1, 0.86, 0.45] }); F.spray(['sahne', 'streusel0', 'streusel1', 'streusel2', 'sterne'], X, Y, 40, 18, 150, 260, { s: 0.8 }); break;
      }
      case 'leak': schreck(F, sim.S, e[2], e[3]); F.cake = 1; F.shake(min(14, 3 + e[1] * 0.4)); F.spray(['kruemel', 'sahne', 'kruemel'], e[2], e[3], 26, min(16, 5 + e[1]), 130, 210, { s: 0.9 }); F.text('-' + e[1], e[2], e[3], 84, '#ff6a6a', 0.85, 1.1); break;
      case 'drop': if (e[1] === 'torte') { const d = e[5] * 0.055; F.ghosts.push({ shot: 'torte', x: e[2], y: e[3], x1: e[2], y1: e[3], h0: 560, h1: 24, t: -d, l: 0.34, s: 1.5, fall: 1 }); F.tortd = d + 0.34; break; }
        if (e[1] === 'sprung') { const v = F.tv.get(e[4]); if (v) { const p = v.sp ? [v.sp.x1, v.sp.y1] : [v.x, v.y]; v.sp = { x0: p[0], y0: p[1], x1: e[2], y1: e[3], t: F.now, l: 0.3, n: 0, h0: v.air ? v.h : undefined }; if (abs(e[2] - p[0]) > 4) v.dir = e[2] > p[0] ? 1 : -1; F.anim('staub', p[0], p[1] + 6, F.hgt(p[0], p[1]) + 6, 0.8); } F.hold = F.now + 0.3; break; }
        F.ghosts.push({ shot: 'gnuss', x: e[2], y: e[3], x1: e[2], y1: e[3], h0: 620, h1: 20, t: 0, l: 0.24, s: 2.6, fall: 1 }); F.hold = F.now + 0.24; F.fall = 1; break;
      case 'mini': F.anim('staub', e[1], e[2], 6, 0.9); F.spray('span', e[1], e[2], 10, 5, 80, 140, { s: 0.6 }); break;
      case 'gone': F.anim('poof', e[1], e[2], 20, 0.8); break;
      case 'stun': { const t = sim.byT.get(e[1]); if (t) { F.ghosts.push({ bit: 'leim', x: e[2], y: e[3], x1: t.x, y1: t.y, h0: 60, h1: 30, t: 0, l: 0.35, arc: 110, s: 1.2 }); F.later(0.35, () => F.spray('sahne', t.x, t.y, 34, 8, 90, 140, { s: 0.8 })); } break; }
      case 'sauber': { const x = e[2], y = e[3], h = F.hgt(x, y) + 34, s = e[4] === 'seife', t = sim.byT.get(e[1]); if (t) F.towerView(t).sq += 0.35; for (let i = 0; i < 3; i++) F.bit('leim', x + (i - 1) * 14, y, h + 14 - i * 6, { vx: (i - 1) * 90 + (rnd() - 0.5) * 40, vy: 30 + rnd() * 50, vh: 130 + rnd() * 60, g: 420, s: 0.75, l: 0.7 }); // die Sahne fliegt weg, der Turm glänzt
        F.anim('spritz', x, y + 4, h - 14, 1.1, { fps: 16 }); F.spray(s ? ['schaumb', 'blase', 'schaumb'] : ['wasser', 'blase', 'wasser'], x, y, h, 9, 110, 190, { s: 0.6, l: 0.8, vr: 0, r: 0 }); F.later(0.18, () => F.anim('funkel', x, y + 3, h + 22, 1.7, { top: 1, fps: 14 })); break; }
      case 'rutsch': { const t = sim.byT.get(e[1]); if (t) { const x = t.x, y = t.y, h = F.hgt(x, y) + 34; F.ghosts.push({ bit: 'leim', x: e[2], y: e[3], x1: x, y1: y, h0: 60, h1: h + 6, t: 0, l: 0.35, arc: 110, s: 1.2 }); F.later(0.35, () => { F.bit('leim', x + 10, y + 4, h, { vx: 60, vy: 40, vh: 40, g: 300, s: 1, l: 0.8 }); F.spray(['schaumb', 'blase'], x, y, h, 7, 80, 120, { s: 0.55, l: 0.8, vr: 0, r: 0 }); }); } break; } // frisch geseift: Die Sahne rutscht ab
      case 'roar': F.shake(12); F.decal('welle', e[1], e[2], 0.6, 0.7, { gr: 6, u: 1, r: 0 }); F.decal('ring', e[1], e[2], 0.5, 0.9, { gr: 5, u: 1, d: 0.12, r: 0 }); break;
      case 'boss': F.shake(10); break;
      case 'bossDead': { F.bossK = 1; const E = ENEMIES[e[1]], R = E.r / 40; F.shake(20); for (let i = 0; i < 8; i++) F.later(i * 0.07, () => { const a = rnd() * P2, q = rnd() * E.r; F.anim(i % 2 ? '*glibber' : '#' + e[1], e[2] + cos(a) * q, e[3] + sin(a) * q, 20 + rnd() * E.r, 0.9 * R, { fps: 14 }); }); F.spray('#' + e[1], e[2], e[3], 40, 40, 260, 330, { s: 1.5, l: 1.2, dec: e[1] }); for (let i = 0; i < 10; i++) F.decal('#' + e[1] + '.' + i % 2, e[2] + (rnd() - 0.5) * E.r * 2.6, e[3] + (rnd() - 0.5) * E.r * 1.6, 1 + rnd() * R, 14, { d: rnd() * 0.4 }); break; }
      case 'wave': F.torA = 1.5; break;
      case 'ping': F.decal('ring', e[2], e[3], 0.2, 0.8, { gr: 1.4, u: 1, r: 0 }); F.decal('ring', e[2], e[3], 0.1, 0.9, { gr: 1.1, u: 1, d: 0.25, r: 0 }); F.ghosts.push({ bit: 'pfeil', x: e[2], y: e[3], x1: e[2], y1: e[3], h0: 90, h1: 34, t: 0, l: 1.6, s: 1.6, bounce: 1, flip: 1 }); break;
    }
  }
  near(x, y) { let b = null, q = 900; for (const v of this.tv.values()) { const d = (v.x - x) ** 2 + (v.y - y) ** 2; if (d < q) { q = d; b = v; } } return b; }
  towerView(t) { t = tower(t); let v = this.tv.get(t.id); if (!v) { const hg = this.hgt(t.x, t.y); v = { id: t.id, x: t.x, y: t.y, h: hg, hg, dir: t.x > CX ? -1 : 1, turn: 0, at: -1, k: 1, sq: 0, vs: 0, born: -9, fl: 0, ph: rnd() * 9, bl: 2 + rnd() * 5, lf: -9, lean: 0, air: 0, iv: 1, seen: 0 }; v.turn = v.dir; this.tv.set(t.id, v); } return v; }

  // ---------- Angriffe ----------
  strike(sim, id, idx) { // Schlagbild auslösen
    const t = sim.byT.get(id); if (!t) return null; const v = this.towerView(t), s = sim.st.get(id), a = s && s.atk[idx || 0], sp = (sim.S.wir > sim.S.time ? 1.8 : 1) * (t.bf > sim.S.time ? t.bm : 1);
    v.iv = a ? a.rate / sp / TPS : 1; v.k = clamp(v.iv / (POST + PRE), 0.36, 1); v.lf = this.now; v.idx = idx || 0;
    if (abs(t.ax) > 0.12) v.dir = t.ax > 0 ? 1 : -1; if (v.turn * v.dir < 0.5) v.turn = v.dir * 0.7; v.lean = clamp(t.ay, -1, 1) * v.dir * 0.1;
    if (v.at < 0 || v.at > 0.12 * v.k) { v.at = 0; v.vs += 2.6 * v.k; }
    return v;
  }
  muzzle(t, v) { const up = this.stage.up; const m = MUZ[t.t] || [30, 30], mini = t.t === 'mini', k = mini ? HS * MINI : HS; return [v.x + v.dir * m[0] * k, v.y + up.z * m[1] * k + 2, v.h + (v.air || mini ? 0 : TOWERS[t.t].r * 0.38) + up.y * m[1] * k]; }
  shoot(sim, id, spr, idx) {
    const t = sim.byT.get(id); if (!t) return; if (fam(spr) === 'strahl') return; // Wasserstrahlen zeichnet strahlDraw laufend
    const v = this.strike(sim, id, idx), F = this, [mx, my, mh] = F.muzzle(t, v), an = atan2(t.ay, t.ax), sr = atan2(-t.ay * 0.8, abs(t.ax)) * v.dir, few = F.part.length > 300;
    if (!F.warmed(3)) return;
    switch (fam(spr)) {
      case 'bumerang': F.anim('schwung', t.x, t.y, 52, 1.05, { fl: v.dir, fps: 18 }); if (!few) F.spray('blatt', t.x, t.y, 6, 2, 60, 90, { s: 0.5, l: 0.4 }); break;
      case 'spucke': F.spray(spr === 'kaktus' ? ['spucke', 'spucke', 'dornk'] : 'spucke', mx, my, mh, few ? 1 : 5, 130, 80, { dir: an, arc: 1, s: 0.55, l: 0.45 }); break;
      case 'muffin': case 'torte': F.anim('schwung', v.x, v.y, 60, 0.8, { fl: v.dir, fps: 22 }); F.anim('rauch', mx, my, mh, 0.5, { vh: 40, fps: 13 }); if (!few) F.spray('kruemel', mx, my, mh, 2, 70, 90, { s: 0.6, l: 0.45 }); break;
      case 'nashorn': if (spr !== 'nashorn') { F.anim('staub', t.x, t.y + 10, 8, 0.9, { fps: 16 }); break; } for (let i = 0; i < 4; i++) F.later(i * 0.075, () => { F.anim('staub', t.x - v.dir * (14 + i * 7), t.y + 9, v.hg + 8, 0.62 + i * 0.1, { fps: 15 }); F.spray('erde', t.x - v.dir * 10, t.y + 8, v.hg + 8, few ? 1 : 3, 130, 130, { dir: v.dir > 0 ? PI : 0, arc: 0.9, s: 0.6, l: 0.5 }); }); break; // scharrt mit den Hufen
      case 'uhr': F.anim('funkel', mx, my, mh, 1.9, { fps: 16, top: 1 }); break;
      case 'netz': F.anim('schwung', t.x, t.y, 34, 0.8, { fl: v.dir, fps: 22 }); F.spray('faden', mx, my, mh, few ? 2 : 6, 130, 120, { dir: an, arc: 1.3, s: 0.62, l: 0.5 }); break;
      case 'rollkugel': F.anim('staub', t.x, t.y + 10, 8, 1.1, { fps: 16 }); if (t.t === 'guertel') { F.decal('ring', t.x, t.y, 0.25, 0.4, { gr: 0.9, u: 1, r: 0, c: [1, 0.6, 0.4] }); F.anim('schwung', t.x, t.y, 40, 0.9, { fl: v.dir, fps: 24 }); } break;
      case 'wolke': for (let i = 0; i < 4; i++) F.anim('rauch', mx + (rnd() - 0.5) * 30, my, mh + 10 + rnd() * 20, 0.75, { d: i * 0.05, fps: 12, vh: 60 }); F.spray('wasser', mx, my, mh, 5, 80, 130, { s: 0.55 }); F.decal('ring', t.x, t.y, 0.3, 0.5, { gr: 1.3, u: 1, r: 0, c: [0.5, 0.76, 0.96] }); break;
      case 'lupe': case 'gaehn': case 'strom': case 'mecker': break;
      case 'kralle': F.anim('schwung', t.x, t.y, 36, 0.72, { fl: v.dir, fps: 26 }); break;
      case 'topf': F.anim('schwung', t.x, t.y, 44, 0.8, { fl: v.dir, fps: 24 }); F.spray('erde', mx, my, mh, few ? 1 : 3, 80, 90, { s: 0.5, l: 0.4 }); break;
      case 'elster': F.anim('staub', t.x, t.y + 8, 8, 0.8, { fps: 18 }); F.spray('feder2', t.x, t.y, 44, few ? 1 : 4, 80, 120, { s: 0.7, g: 130, l: 0.8, drag: 2 }); if (t.t === 'elster') F.anim('schwung', t.x, t.y, 60, 0.8, { fl: v.dir, fps: 24, rot: -0.6 }); break;
      case 'zett': F.anim('rauch', mx, my, mh, 0.34, { vh: 26 }); break;
      case 'farbe': { const c = floor(rnd() * 4); F.anim('schwung', t.x, t.y, 34, 0.6, { fl: v.dir, fps: 26 }); F.spray('farbe' + c, mx, my, mh, few ? 1 : 4, 110, 90, { dir: an, arc: 1.1, s: 0.6, l: 0.45 }); break; }
      case 'dorn': F.anim('muendung', mx, my, mh, spr === 'dorn' ? 0.42 : 0.7, { rot: sr, fl: v.dir, fps: 26 }); if (!few) F.spray('blatt', t.x, t.y, 10, 2, 60, 90, { dir: an + PI, s: 0.5, l: 0.4 }); break;
      case 'nagel': F.anim('muendung', mx, my, mh, 0.72, { rot: sr, fl: v.dir, fps: 26 }); F.bit('span', mx - v.dir * 24, my, mh, { vx: -v.dir * 60, vh: 130, s: 0.5, l: 0.45 }); break;
      case 'honig': F.spray('tropfen', mx, my, mh, few ? 1 : 4, 90, 90, { dir: an, arc: 1.4, s: 0.65, l: 0.5 }); break;
      case 'nuss': F.anim('rauch', t.x + v.dir * 14, t.y, mh + 40, 0.55, {}); F.spray('schale', t.x, t.y, 60, 2, 60, 90, { s: 0.5, l: 0.5 }); break;
      case 'feder': F.spray('feder1', mx, my, mh, few ? 1 : 3, 70, 60, { s: 0.8, g: 130, l: 0.8, drag: 2 }); break;
      case 'schnee': F.anim('frost', mx, my, mh, 0.9, {}); F.spray('eis', mx, my, mh, few ? 0 : 3, 80, 80, { dir: an, s: 0.5, l: 0.4 }); break;
      case 'schaum': F.spray('blase', mx, my, mh, few ? 1 : 4, 80, 70, { dir: an, arc: 1.4, s: 0.45, g: 60, l: 0.6 }); break;
      case 'kugel': F.anim('muendung', mx, my, mh, 0.6, { rot: sr, fl: v.dir, fps: 24 }); if (!few) F.anim('rauch', mx, my, mh + 4, 0.4, {}); break;
      case 'magie': F.anim('funkel', mx, my, mh, 1.9, { fps: 22, top: 1 }); F.spray('sterne', mx, my, mh, few ? 1 : 3, 70, 80, { s: 0.45, l: 0.45 }); break;
      case 'feuerball': case 'flamme': F.anim('flammchen', mx, my, mh, 1, { fps: 20 }); if (!few) F.anim('rauch', mx - v.dir * 8, my, mh + 6, 0.6, { d: 0.05, vh: 40 }); break;
      case 'gas': F.anim('schwung', t.x, t.y, 30, 0.8, { fl: v.dir, fps: 22 }); break;
      case 'biene': F.anim('rauch', mx, my, mh, 0.4, {}); break;
      case 'stamm': F.anim('staub', t.x, t.y + 12, 6, 0.8, {}); F.spray('span', mx, my, mh, 4, 70, 110, { s: 0.6 }); break;
      case 'schaf': F.anim('staub', t.x - v.dir * 16, t.y + 12, 6, 0.8, {}); F.anim('schwung', t.x, t.y, 44, 0.95, { fl: v.dir, fps: 18 }); break;
      case 'dornen': F.spray('erde', t.x, t.y, 10, 9, 110, 190, { s: 0.8 }); F.anim('staub', t.x, t.y + 8, 6, 1.2, {}); break;
      case 'daune': case 'licht': { if (spr !== 'daune') F.anim('funkel', mx, my, mh, spr === 'sonne' ? 2.2 : 1.6, { top: 1 }); else F.spray('feder1', v.x, v.y, v.h, 3, 60, 20, { s: 0.7, g: 90, l: 0.8, drag: 2 }); break; }
      case 'ball': F.spray('#0', mx, my, mh, 4, 90, 80, { dir: an, s: 0.7 }); break;
      case 'spuck': F.anim('muendung', mx, my, mh, 1.1, { rot: sr, fl: v.dir, fps: 20 }); F.spray(['#0', '#1', '#2'], mx, my, mh, 7, 130, 110, { dir: an, s: 0.8 }); v.vs += 3; break;
      case 'jongl': F.anim('funkel', v.x, v.y, 150, 1.3, { top: 1, fps: 20 }); break;
    }
    if (t.t === 'dachs') { F.decal('ring', t.x, t.y, 0.3, 0.45, { gr: 3.2, u: 1, r: 0 }); }
  }
  warmed(n) { return this.budget > -40; }
  nova(sim, x, y, r, spr, id) {
    const F = this, k = r / 56, t = sim.byT.get(id), v = F.tv.get(id);
    if (spr === 'frost') { F.decal('eisfleck', x, y, k * 0.96, 0.6, { gr: 0.001, u: 2, a: 0.92 }); F.decal('welle', x, y, 0.2, 0.42, { gr: k * 2.1, u: 1, r: 0 }); for (let i = 0; i < 10; i++) { const a = i / 10 * P2 + rnd() * 0.4, q = r * (0.45 + rnd() * 0.5); F.anim('frost', x + cos(a) * q, y + sin(a) * q, 16 + rnd() * 20, 1 + rnd() * 0.5, { d: q / r * 0.12, fps: 12 }); } F.spray('eis', x, y, 20, 8, 190, 150, { s: 0.7, l: 0.6 }); }
    else if (spr === 'gas' || spr === 'sporen') { // Wolken quellen von der Figur nach außen
      const gr = spr === 'gas' && t && t.a >= 3, c = gr ? 'dunstg' : 'dunst', n = min(12, 6 + floor(k * 2)); if (spr === 'gas') F.anim('schwung', x, y, 30, 0.8, { fl: v ? v.dir : 1, fps: 20 });
      for (let i = 0; i < n; i++) { const a = i / n * P2 + F.now * 3, q = r * (0.3 + 0.12 * (i % 2)); F.anim(c, x + cos(a) * q, y + sin(a) * q, 14 + rnd() * 10, (0.62 + rnd() * 0.3) * min(1.3, k * 0.75), { d: rnd() * 0.06, fps: 12 + rnd() * 3, vx: cos(a) * r * 1.7, vy: sin(a) * r * 1.7, vh: 10 }); }
      F.decal('ring', x, y, 0.3, 0.5, { gr: k * 0.8, u: 1, r: 0, c: gr ? [0.72, 0.82, 0.3] : [0.73, 0.58, 0.92] }); if (spr === 'sporen') F.spray('spore', x, y, 40, 10, 110, 120, { g: 90, s: 0.7, l: 1, drag: 1 }); }
    else if (spr === 'aurora') { for (let i = 0; i < 3; i++) F.decal(i % 2 ? 'ring' : 'welle', x, y, 0.2, 0.55, { gr: k * 2, u: 1, d: i * 0.09, r: 0 }); for (let i = 0; i < 9; i++) { const a = i / 9 * P2, q = r * 0.7; F.anim('*licht', x + cos(a) * q, y + sin(a) * q, 24, 0.36, { d: 0.05, fps: 18 }); } F.spray('sterne', x, y, 50, 10, 180, 180, { s: 0.7 }); }
    else { F.decal('welle', x, y, 0.2, 0.45, { gr: k * 2, u: 1, r: 0 }); F.anim(BOOMS[spr] ? '*' + BOOMS[spr] : 'poof', x, y, 20, 0.7); }
  }
  beamFx(sim, spr, p, id) {
    if (spr === 'lupe') return; // Brennstrahlen zeichnet glutDraw laufend aus dem Spielstand
    if (spr === 'wblitz') { const x = p[0], y = p[1], h = this.hgt(x, y) + 84; this.blz = [this.now, x, y]; for (let i = 2; i < p.length; i += 2) { const q = [p[i], this.hgt(p[i], p[i + 1]) + 16, p[i + 1]]; this.beam.push({ spr: 'blitz', pts: [[x + (rnd() - 0.5) * 34, h, y], q], t: 0, l: 0.2, s: rnd() * 99 }); if (i < 12) { this.anim('hit', q[0], q[2], q[1], 0.75, { fps: 20 }); this.spray('sterne', q[0], q[2], q[1], 2, 90, 110, { s: 0.45, l: 0.4 }); } } this.decal('ring', x, y, 0.2, 0.3, { gr: 0.9, u: 1, r: 0, c: [1, 0.9, 0.5] }); return; }
    if (spr === 'faust') { const t = sim.byT.get(id), v = t && this.towerView(t); if (!v) return; if (abs(p[2] - p[0]) > 6) v.dir = p[2] > p[0] ? 1 : -1; const [mx, my, mh] = this.muzzle(t, v); this.beam.push({ spr, pts: [[mx - v.dir * 26, mh, my], [p[2], this.hgt(p[2], p[3]) + 20, p[3]]], t: 0, l: 0.24, s: 0 }); for (let i = 2; i < p.length; i += 2) this.later(0.07 + i * 0.012, () => { this.anim('hit', p[i], p[i + 1], this.hgt(p[i], p[i + 1]) + 20, 1.05, { fps: 18 }); this.spray('sterne', p[i], p[i + 1], 24, 3, 130, 150, { s: 0.55, l: 0.5 }); this.anim('staub', p[i], p[i + 1] + 6, 6, 0.6); }); return; }
    const F = this, t = sim.byT.get(id); if (!t) return; const v = F.towerView(t); if (abs(p[2] - p[0]) > 6) v.dir = p[2] > p[0] ? 1 : -1;
    const [mx, my, mh] = F.muzzle(t, v), pts = [[mx, mh, my]]; for (let i = 2; i < p.length; i += 2) pts.push([p[i], this.hgt(p[i], p[i + 1]) + 18, p[i + 1]]);
    F.beam.push({ spr, pts, t: 0, l: spr === 'feder' ? 0.2 : spr === 'hypno' ? 0.34 : 0.2, s: rnd() * 99 });
    for (let i = 1; i < pts.length; i++) { const q = pts[i];
      if (spr === 'blitz') { F.anim('hit', q[0], q[2], q[1], 0.7, { fps: 20 }); F.spray('sterne', q[0], q[2], q[1], 2, 90, 90, { s: 0.45, l: 0.4 }); }
      else if (spr === 'feder') { F.anim('hit', q[0], q[2], q[1], 0.85, { fps: 18 }); F.spray('feder1', q[0], q[2], q[1], 3, 60, 70, { s: 0.75, g: 120, l: 0.8, drag: 2 }); }
      else if (spr === 'hypno') F.bit('spirale', q[0], q[2], q[1] + 16, { vh: 26, g: 0, vr: -9, s: 1, l: 0.6 });
      else F.anim('hit', q[0], q[2], q[1], 0.6); }
    if (spr === 'feder') F.spray('feder1', mx, my, mh, 2, 50, 50, { s: 0.7, g: 120, l: 0.7 });
  }
  boomFx(sim, x, y, r, spr) {
    if (spr === 'stampf' && this.hold > this.now) return this.later(this.hold - this.now, () => { this.boomFx(sim, x, y, r, spr); this.shake(7); });
    if (spr === 'saft' && !this.spaet) return this.later(ZU, () => { this.spaet = 1; this.boomFx(sim, x, y, r, spr); this.spaet = 0; }); // erst zubeißen, dann spritzt es
    if (spr === 'torte' && this.tortd) { const d = this.tortd; this.tortd = 0; return this.later(d, () => { this.boomFx(sim, x, y, r * 1.2, spr); this.shake(6); }); }
    if (spr === 'gnuss' && this.fall) { this.fall = 0; return this.later(max(0, this.hold - this.now), () => { this.boomFx(sim, x, y, r * 2, 'gnuss'); this.shake(22); this.spray('schale', x, y, 20, 26, 280, 330, { s: 1.2, l: 1.1 }); }); }
    const F = this, k = BOOMS[spr] || 'nuss', s = r / 58, h = F.hgt(x, y) + 14, busy = F.fx.length > 120; if (busy && rnd() < 0.5) return;
    if (k === 'spucke') F.anim('batz', x, y, h, s * 1.55, { fps: 17, rot: rnd() * 6 }); else F.anim('*' + k, x, y, h, k === 'beben' ? s * 0.8 : s, { fps: 19, rot: (rnd() - 0.5) * 0.8 });
    switch (k) {
      case 'nuss': F.decal('russ', x, y, s * 0.8, 2.2, { u: 3 }); F.spray('schale', x, y, h, busy ? 2 : 6, 170, 210, { s: 0.75 }); if (r > 70) F.shake(3); break;
      case 'topf': F.spray(['scherbe', 'erde', 'scherbe', 'blatt'], x, y, h, busy ? 3 : 10, 180, 230, { s: 0.75 }); F.decal('ring', x, y, 0.15, 0.32, { gr: s * 1.1, u: 1, r: 0, c: [0.85, 0.6, 0.4] }); if (r > 60 && !busy) F.anim('staub', x, y + 6, h - 6, s * 1.1, { fps: 16 }); break;
      case 'spucke': if (F.pud.length < 200) F.decal('sabber', x, y, s * 0.55, 1.5, { u: 2, a: 0.85 }); F.spray(spr === 'kaktus' ? ['spucke', 'dornk', 'dornk'] : 'spucke', x, y, h, busy ? 2 : 7, 150, 190, { s: 0.62, l: 0.6 }); break;
      case 'muffin': case 'chili': F.spray(['kruemel', 'kruemel', 'kirsche'], x, y, h, busy ? 2 : 7, 160, 210, { s: 0.7 }); if (k === 'chili') for (let i = 0; i < (busy ? 1 : 3); i++) F.anim('flammchen', x + (rnd() - 0.5) * r, y + (rnd() - 0.5) * r * 0.7, h - 8, 0.8, { d: 0.1 + rnd() * 0.2, fps: 9 }); break;
      case 'torte': F.decal('guss', x, y, s * 0.72, 2.2, { u: 2 }); F.spray(['sahne', 'streusel0', 'streusel1', 'streusel2', 'kirsche', 'kruemel'], x, y, h, busy ? 3 : 11, 180, 240, { s: 0.75 }); break;
      case 'saft': F.decal('saft', x, y, s * 0.6, 2, { u: 2, a: 0.9 }); F.spray('saft', x, y, h, busy ? 2 : 8, 150, 210, { s: 0.7 }); break;
      case 'beben': F.decal('ring', x, y, 0.2, 0.4, { gr: s * 1.2, u: 1, r: 0, c: [0.85, 0.66, 0.42] }); F.spray('erde', x, y, h, busy ? 2 : 6, 140, 210, { s: 0.75 }); F.shake(2.5); break;
      case 'honig': F.decal('honig', x, y, s * 0.72, 2.6, { u: 2 }); F.spray('tropfen', x, y, h, busy ? 2 : 6, 130, 190, { s: 0.8 }); break;
      case 'frost': if (spr === 'schaum') { F.decal('welle', x, y, 0.2, 0.4, { gr: s * 1.5, u: 1, r: 0 }); F.spray('blase', x, y, h, busy ? 2 : 7, 110, 150, { s: 0.55, g: 120, l: 0.8 }); break; } F.decal('eisfleck', x, y, s * 0.72, 1.6, { u: 2 }); F.spray('eis', x, y, h, busy ? 2 : 6, 160, 190, { s: 0.75 }); break;
      case 'bunt': { const c = floor(rnd() * 4); F.decal('farbe' + c, x, y, s * 0.7, 2, { u: 2 }); for (let i = 0; i < 4; i++) F.spray('farbe' + i, x, y, h, busy ? 1 : 2, 150, 200, { s: 0.7 }); break; }
      case 'erde': F.anim('staub', x, y + 6, h - 6, s * 1.7, { fps: 13 }); F.decal('welle', x, y, 0.3, 0.45, { gr: s * 1.8, u: 1, r: 0 }); F.spray('erde', x, y, h, 9, 170, 230, { s: 0.85 }); break;
      case 'feuer': F.decal('russ', x, y, s * 0.75, 2.4, { u: 3 }); for (let i = 0; i < (busy ? 1 : 4); i++) F.anim('flammchen', x + (rnd() - 0.5) * r, y + (rnd() - 0.5) * r * 0.7, h - 8, 0.9, { d: 0.1 + rnd() * 0.2, fps: 9 }); break;
      case 'gas': case 'lila': F.decal('gift', x, y, s * 0.7, 1.8, { u: 2, a: 0.7 }); break;
      case 'wolle': F.spray('wolle', x, y, h, busy ? 2 : 6, 120, 180, { s: 0.85, g: 260 }); F.anim('staub', x, y + 6, h - 8, s * 1.2); break;
      case 'ei': F.spray(['schaleE', 'feder1'][1], x, y, h, 3, 100, 140, { s: 0.7, g: 160 }); F.decal('honig', x, y, s * 0.4, 1.6, { u: 2 }); break;
      case 'glibber': F.spray(['#0', '#1', '#2', '#3'], x, y, h, busy ? 2 : 8, 170, 210, { s: 0.9 }); F.decal('#0.0', x, y, s * 1.6, 3, {}); break;
      case 'stich': F.spray('sterne', x, y, h, busy ? 2 : 6, 170, 200, { s: 0.7 }); break;
      case 'licht': F.spray('sterne', x, y, h, 3, 120, 150, { s: 0.6 }); break;
    }
    if (spr === 'mine') F.spray('erde', x, y, h, 8, 150, 240, { s: 0.9 });
  }
  popFx(x, y, i) {
    const F = this, E = ENEMIES[i], h = F.hgt(x, y) + 14, n = F.fx.length, s = 0.2 + E.r * 0.026;
    if (E.boss) return; if (n > 90 && rnd() < 0.6) return;
    const P = PUFF[F.effekt]; F.anim('#' + i, x, y, h, s * (0.9 + rnd() * 0.25) * (P ? 0.72 : 1), { fps: 22, rot: rnd() * 6 }); // mit Platzeffekt ein kleinerer Klecks, damit man ihn sieht
    if (n < 90) { if (P) F.spray(P[0], x, y, h, n > 45 ? min(2, P[1]) : P[1], P[2], P[3], P[4]); else F.spray('#' + i, x, y, h, n > 45 ? 2 : 4, 100, 170, { s: 0.62, l: 0.55, dec: i }); /* Platzeffekt aus der Vitrine: statt der Spritzer, nie zusätzlich */ if (rnd() < 0.5) F.decal('#' + i + '.' + (rnd() < 0.5 ? 0 : 1), x + (rnd() - 0.5) * 14, y + (rnd() - 0.5) * 10, 0.55 + rnd() * 0.3, 3 + rnd() * 2, {}); }
  }
  /** Strom fließt: Blitz die Leitung entlang, von dort Funken hinunter zu den Glibbern */
  zaunFx(sim, id, p, zu) {
    const F = this, t = sim.byT.get(id); if (!t) return; const v = F.towerView(t), voll = F.beam.length > 60;
    const schlag = (x, y, s) => { const h = F.hgt(x, y) + 18; if (F.fx.length < 110) { F.anim('strom', x, y, h, s, { fps: 20, rot: rnd() * 6 }); if (rnd() < 0.5) F.spray('sterne', x, y, h, 1, 90, 120, { s: 0.4, l: 0.4 }); } return h; };
    if (!zu) { const [mx, my, mh] = F.muzzle(t, v); if (abs(p[2] - p[0]) > 6) v.dir = p[2] > p[0] ? 1 : -1; F.beam.push({ spr: 'strom', pts: [[mx, mh, my], [p[2], schlag(p[2], p[3], 0.8), p[3]]], t: 0, l: 0.2, s: rnd() * 99 }); return; }
    (v.zp ||= new Map()).set(zu, F.now); const u = sim.byT.get(zu); if (!u) return; const [A, B] = F.kabelEnden(t, v, u), sag = min(26, hypot(B[0] - A[0], B[2] - A[2]) * 0.11), at = q => [lerp(A[0], B[0], q), lerp(A[1], B[1], q) - sag * 4 * q * (1 - q), lerp(A[2], B[2], q)];
    if (!voll) F.beam.push({ spr: 'strom', pts: [A, at(0.33), at(0.67), B], t: 0, l: 0.2, s: rnd() * 99, k: 0.72 });
    const vx = p[2] - p[0], vy = p[3] - p[1], L = vx * vx + vy * vy || 1; for (let i = 4; i < p.length; i += 2) { const x = p[i], y = p[i + 1], h = schlag(x, y, 0.62); if (!voll || i < 6) F.beam.push({ spr: 'strom', pts: [at(clamp(((x - p[0]) * vx + (y - p[1]) * vy) / L, 0.04, 0.96)), [x, h, y]], t: 0, l: 0.15, s: rnd() * 99, k: 0.8 }); }
  }
  /** Wo die Leitung festgemacht ist: beim Zitteraal am Schwanzstecker, sonst am Baumstumpf auf der zugewandten Seite */
  kabelEnden(t, v, u) {
    const up = this.stage.up, w = this.tv.get(u.id), aal = t.t === 'aal', f = t.t === 'elster' ? 0.7 : 1, mh = (aal ? 89 : 58 * f) * HS; return [[aal ? v.x - v.turn * 37 * HS : v.x, v.h + TOWERS[t.t].r * 0.38 + up.y * mh, v.y + up.z * mh + 2], [u.x + clamp((v.x - u.x) * 0.5, -0.85, 0.85) * TOWERS[u.t].r, (w ? w.hg : this.hgt(u.x, u.y)) + 15, u.y + TOWERS[u.t].r * 0.42]];
  }
  /** Ein Gardist trottet nach Hause */
  heimlauf(sim, v, x, y) { const t = sim.byT.get(v.o); if (t) this.ghosts.push({ lauf: v.spr, sk: this.laufKleid(sim, v.o, 'garde'), c: v.nr * 4, x, y, x1: t.x, y1: t.y + 10, t: 0, l: 0.75 }); else this.anim('poof', x, y, 20, 0.6); }
  /** läuft in Wellen über den ganzen Weg */
  sweep(key, x, y, step, sp, fn) { this.wege(key).forEach(p => { for (let i = 8; i < p.xs.length - 4; i += step) { const X = p.xs[i], Y = p.ys[i]; if (X < 0 || X > CX * 2 || Y < 0 || Y > CY * 2) continue; const d = hypot(X - x, Y - y) / sp; this.later(d, () => fn(X + (rnd() - 0.5) * 14, Y + (rnd() - 0.5) * 14)); } }); }
  abilityFx(sim, k, x, y, id) {
    const F = this, m = sim.S.map, v = F.near(x, y); if (v) { v.sq += 0.7; v.fl = 0.5; }
    F.decal('welle', x, y, 0.3, 0.7, { gr: 5, u: 1, r: 0 }); F.shake(6);
    switch (k) {
      case 'sturm': for (const t of sim.S.tw) if (t.t === 'igel') F.later(min(0.5, hypot(t.x - x, t.y - y) / 1100), () => { F.anim('*licht', t.x, t.y, 34, 1.05); F.spray('blatt', t.x, t.y, 34, 12, 190, 190, { s: 0.9 }); F.spray('sterne', t.x, t.y, 34, 8, 150, 200, { s: 0.8 }); F.decal('welle', t.x, t.y, 0.4, 0.5, { gr: 4, u: 1, r: 0 }); F.towerView(t).sq += 0.5; }); break;
      case 'honigflut': F.sweep(m, x, y, 11, 900, (X, Y) => { F.decal('honig', X, Y, 0.62 + rnd() * 0.25, 8, { u: 2 }); F.anim('*honig', X, Y, 10, 0.45); }); break;
      case 'stinkbombe': F.sweep(m, x, y, 14, 800, (X, Y) => { F.anim('dunstg', X, Y, 16, 1.1 + rnd() * 0.5, { fps: 8 }); F.decal('gift', X, Y, 0.6, 5, { u: 2, a: 0.7 }); }); break;
      case 'beute': for (let i = 0; i < 42; i++) F.later(i * 0.018, () => F.bit(i % 3 ? 'muenze' : 'muenze2', x, y, 40, { vx: (rnd() - 0.5) * 260, vy: (rnd() - 0.5) * 160, vh: 330 + rnd() * 190, s: 0.95, l: 1.5 })); break;
      case 'winter': F.sweep(m, x, y, 13, 1100, (X, Y) => { F.decal('eisfleck', X, Y, 0.7, 5.2, { u: 2 }); F.anim('frost', X, Y, 26, 1.4, { fps: 10 }); }); F.snow = F.now + 5; break;
      case 'flut': F.shake(14); F.wege(m).forEach(p => { const n = p.xs.length; for (let i = n - 6; i > 6; i -= 9) F.later((n - i) / n * 0.8, () => { F.anim('*frost', p.xs[i], p.ys[i], 14, 0.62, { fps: 15 }); F.spray('wasser', p.xs[i], p.ys[i], 12, 4, 120, 230, { s: 1 }); }); }); break;
      case 'phoenix': F.anim('*feuer', x, y, 40, 1.5, { fps: 13 }); for (let i = 0; i < 14; i++) F.anim('flammchen', x + (rnd() - 0.5) * 90, y + (rnd() - 0.5) * 60, 10 + rnd() * 80, 1.4, { d: rnd() * 0.4, fps: 10 }); break;
      case 'turbo': case 'wirbel': { const all = k === 'wirbel'; for (let i = 0; i < (all ? 5 : 2); i++) F.later(i * 0.2, () => { F.decal('welle', x, y, 0.5, 0.7, { gr: all ? 9 : 5, u: 1, r: 0 }); F.shake(5); }); // die Druckwelle läuft von Turm zu Turm
        for (const t of sim.S.tw) { const d = hypot(t.x - x, t.y - y); if (all || d < 260) F.later(d / 800, () => { F.anim('*licht', t.x, t.y, 34, 0.85); F.spray(all ? ['note1', 'note2'] : 'pfeil', t.x, t.y, 44, 9, 110, 190, { s: 1.15, g: 90, l: 1.2, vr: 1, r: 0 }); F.towerView(t).sq += 0.55; }); } break; }
      case 'teppich': for (let i = 0; i < 46; i++) { const ps = F.wege(m), p = ps[i % ps.length], q = floor(rnd() * p.xs.length), X = p.xs[q], Y = p.ys[q]; F.later(i * 0.022, () => { F.ghosts.push({ shot: 'ei', x: X, y: Y, x1: X, y1: Y, h0: 460, h1: 8, t: 0, l: 0.3, s: 1.5, fall: 1 }); F.later(0.3, () => { F.anim('*ei', X, Y, 12, 0.95, {}); F.decal('honig', X, Y, 0.55, 3, { u: 2 }); }); }); } break;
      case 'ruelps': F.shake(18); for (let i = 0; i < 4; i++) F.decal(i % 2 ? 'ring' : 'welle', x, y, 0.4, 0.9, { gr: 9, u: 1, d: i * 0.1, r: 0, c: [0.75, 0.84, 0.36] }); for (let i = 0; i < 26; i++) { const a = rnd() * P2, q = 40 + rnd() * 200; F.anim('dunstg', x + cos(a) * q, y + sin(a) * q, 20, 1 + rnd() * 0.5, { d: q / 700, fps: 10, vx: cos(a) * 160, vy: sin(a) * 160 }); } break;
      case 'verkehrt': F.sweep(m, x, y, 16, 900, (X, Y) => F.bit('spirale', X, Y, 24, { vh: 26, g: 0, vr: -10, s: 1.6, l: 1.4 })); break;
      case 'mond': F.dim = 1.6; F.ghosts.push({ moon: 1, x: x, y: y, x1: x, y1: y, h0: 300, h1: 330, t: 0, l: 1.5, s: 1 }); F.sweep(m, x, y, 12, 700, (X, Y) => F.anim('*lila', X, Y, 18, 0.6, { d: 0.35, fps: 13 })); F.shake(10); break;
      case 'sprung': F.spray('erde', x, y, 8, 12, 160, 230, { s: 0.9 }); F.anim('staub', x, y + 8, 8, 1.6, { fps: 13 }); break;
      case 'netzwerk': F.spray('faden', x, y, 40, 26, 260, 260, { s: 1, l: 1 }); F.sweep(m, x, y, 9, 1000, (X, Y) => F.bit('faden', X, Y, 30, { vh: 70, vx: (rnd() - 0.5) * 60, s: 0.9, l: 0.9, g: 240 })); break;
      case 'kegeln': F.shake(12); F.anim('staub', x, y + 8, 8, 1.8, { fps: 12 }); F.spray(['sterne', 'erde'], x, y, 30, 18, 210, 260, { s: 0.9, l: 0.9 }); break;
      case 'unwetter': F.dim = 1.5; F.shake(10); for (let i = 0; i < 7; i++) F.later(0.15 + i * 0.16, () => { const ps = F.wege(m), q = ps[i % ps.length], j = floor((0.12 + rnd() * 0.8) * q.xs.length), X = q.xs[j], Y = q.ys[j]; F.beam.push({ spr: 'blitz', pts: [[X + (rnd() - 0.5) * 120, 420, Y], [X, F.hgt(X, Y) + 4, Y]], t: 0, l: 0.22, s: rnd() * 99 }); F.anim('*stich', X, Y, 12, 0.7); F.decal('russ', X, Y, 0.5, 2, { u: 3 }); F.shake(7); }); break;
      case 'brennfleck': F.dim = 0.5; F.anim('funkel', x, y, 70, 3, { top: 1, fps: 9 }); F.spray('sterne', x, y, 60, 16, 180, 240, { s: 0.8 }); break;
      case 'farbrausch': for (let i = 0; i < 8; i++) F.decal('ring', x, y, 0.2, 0.8, { gr: 3.4, u: 1, d: i * 0.09, r: 0, c: BUNT[i % 4] }); F.spray(['farbe0', 'farbe1', 'farbe2', 'farbe3'], x, y, 50, 30, 230, 300, { s: 0.9, l: 1.1 }); for (let i = 0; i < 6; i++) F.decal('farbe' + i % 4, x + (rnd() - 0.5) * 120, y + (rnd() - 0.5) * 80, 0.3 + rnd() * 0.3, 7, { d: 0.3 + rnd() * 0.3 }); break;
      case 'finale': F.spray(['sterne', 'herz', 'note1'], x, y, 60, 26, 220, 330, { s: 1, l: 1.2 }); break;
      case 'raubzug': F.spray('feder2', x, y, 60, 26, 230, 300, { s: 0.95, g: 160, l: 1.2, drag: 1.4 }); F.spray(['muenze', 'muenze2', 'glanz'], x, y, 50, 16, 170, 280, { s: 0.75, l: 0.9 }); break;
      case 'vollepulle': F.shake(9); F.anim('spritz', x, y + 8, 30, 2.6, { fps: 11 }); for (let i = 0; i < 3; i++) F.decal('ring', x, y, 0.3, 0.7, { gr: 4.4, u: 1, d: i * 0.13, r: 0, c: [0.5, 0.84, 0.97] }); F.spray(['wasser', 'blase', 'wasser'], x, y, 90, 30, 240, 330, { s: 0.9, l: 1.1, vr: 0, r: 0 }); break;
      case 'schlaflied': F.dim = 1.9; F.ghosts.push({ moon: 0.72, x, y, x1: x, y1: y, h0: 214, h1: 256, t: 0, l: 1.8, s: 1 }); F.spray(['note1', 'note2', 'zz'], x, y, 70, 22, 210, 190, { s: 1.1, g: 60, l: 1.5, vr: 1, r: 0 }); for (let i = 0; i < 3; i++) F.decal('ring', x, y, 0.3, 1.1, { gr: 8, u: 1, d: i * 0.2, r: 0, c: [0.68, 0.78, 1] }); F.sweep(m, x, y, 13, 620, (X, Y) => F.bit(rnd() < 0.7 ? 'zz' : 'note1', X, Y, 22, { vh: 46, g: 0, vr: 0, r: (rnd() - 0.5) * 0.6, s: 0.6 + rnd() * 0.4, l: 1.2, sway: 1 })); break;
      case 'starkstrom': { F.dim = 0.8; F.shake(8); const t = v && sim.byT.get(v.id); F.anim('*stich', x, y, 90, 1.2); if (t) for (const u of sim.S.tw) if (u.id !== t.id && !TOWERS[u.t].hidden) F.later(hypot(u.x - x, u.y - y) / 1500, () => { const [A, B] = F.kabelEnden(t, v, u); F.beam.push({ spr: 'strom', pts: [A, B], t: 0, l: 0.4, s: rnd() * 99 }); F.anim('strom', u.x, u.y + 3, B[1] + 32, 0.95, { fps: 13 }); F.towerView(u).sq += 0.35; }); break; }
      case 'drama': F.dim = 1; F.anim('batz', x, y, 70, 2.4, { fps: 12, top: 1 }); F.spray('spucke', x, y, 80, 30, 260, 330, { s: 1, l: 1 }); for (let i = 0; i < 3; i++) F.decal('ring', x, y, 0.3, 0.9, { gr: 9, u: 1, d: i * 0.15, r: 0, c: [0.85, 0.94, 0.6] }); F.sweep(m, x, y, 12, 900, (X, Y) => { F.anim('batz', X, Y, F.hgt(X, Y) + 10, 0.55 + rnd() * 0.35, { fps: 15, rot: rnd() * 6 }); if (rnd() < 0.5) F.decal('sabber', X, Y, 0.26 + rnd() * 0.16, 2.4, { u: 2, a: 0.85 }); }); break;
      case 'backtag': F.dim = 0.7; F.spray(['streusel0', 'streusel1', 'streusel2', 'sahne', 'kirsche'], x, y, 80, 32, 230, 330, { s: 0.95, l: 1.1 }); F.decal('ring', x, y, 0.3, 0.8, { gr: 7, u: 1, r: 0, c: [1, 0.68, 0.8] }); break;
      case 'stampede': F.shake(12); for (let i = 1; i < 9; i++) F.later(i * 0.22, () => { F.shake(7); for (let j = 0; j < 3; j++) { const X = (TURN ? rnd() : min(1, i * 0.12 + rnd() * 0.1)) * FW, Y = (TURN ? min(1, i * 0.12 + rnd() * 0.1) : rnd()) * FH; F.spray('erde', X, Y, F.hgt(X, Y) + 6, 3, 90, 190, { s: 0.7 }); } }); F.spray(['erde', 'sterne'], x, y, 50, 16, 200, 260, { s: 0.85, l: 0.9 }); break;
      case 'nochmal': F.dim = 1; F.beam.push({ spr: 'uhr', x: CX, y: CY, R: 290, st: 2, pts: [], t: 0, l: 1.3, s: 1 }); F.beam.push({ spr: 'uhr', x, y, R: 90, st: 2, pts: [], t: 0, l: 1, s: 0 }); F.spray(['rom0', 'rom1', 'rom2', 'rom3', 'zahnr'], x, y, 80, 18, 230, 300, { s: 0.85, g: 200, l: 1.2, r: 0, vr: -4 }); for (const u of sim.S.tw) if (sim.st.get(u.id)?.ab && u.id !== id) F.later(0.25 + hypot(u.x - x, u.y - y) / 1600, () => { const w = F.towerView(u); w.sq += 0.4; w.fl = 0.4; F.anim('funkel', u.x, u.y, 80, 2.2, { top: 1, fps: 12 }); F.decal('ring', u.x, u.y, 0.2, 0.6, { gr: 1.4, u: 1, r: 0, c: [0.62, 0.82, 1] }); F.spray(['zahnr', 'rom3'], u.x, u.y, 60, 4, 90, 150, { s: 0.55, l: 0.8, r: 0 }); }); break;
      case 'garten': F.shake(9); F.spray(['blatt', 'erde', 'zahnm', 'blatt'], x, y, 50, 28, 210, 290, { s: 1, l: 1 }); F.sweep(m, x, y, 16, 760, (X, Y) => { F.anim('staub', X, Y + 4, F.hgt(X, Y) + 4, 0.6, { fps: 15 }); F.spray(['erde', 'blatt'], X, Y, F.hgt(X, Y) + 6, 2, 70, 150, { s: 0.6 }); }); break;
      case 'wild': F.shake(8); F.anim('kralle', x, y, 60, 1.7, { fps: 11 }); F.spray(['sterne', 'glanz'], x, y, 60, 18, 210, 280, { s: 0.85, l: 0.9 }); for (let i = 0; i < 2; i++) F.decal('ring', x, y, 0.3, 0.6, { gr: 5, u: 1, d: i * 0.12, r: 0, c: [1, 0.72, 0.3] }); break;
      case 'gipfel': F.shake(10); F.spray(['bluete', 'blatt'], x, y, 70, 5, 210, 290, { s: 0.95, l: 1.1 }); break;
      case 'schildwall': F.shake(9); F.spray(['moehre', 'sterne'], x, y, 60, 16, 200, 270, { s: 0.85, l: 0.9 }); for (const q of sim.S.tr) if (q.wl) for (let i = -2; i < 3; i++) F.later(abs(i) * 0.05 + 0.05, () => F.anim('staub', q.x - q.vy * i * 20, q.y + q.vx * i * 20 + 8, F.hgt(q.x, q.y) + 6, 1.1, { fps: 13 })); break;
      case 'schafsturm': F.spray('wolle', x, y, 60, 26, 230, 300, { s: 1, g: 260, l: 1.1 }); for (let i = 0; i < 3; i++) F.decal('welle', x, y, 0.4, 0.7, { gr: 6, u: 1, d: i * 0.14, r: 0 }); break;
    }
  }

  // ---------- Bild zusammensetzen ----------
  /** noch nicht fertig gemalte Figuren? */
  get offen() { return this.todo.length + this.warm.length > 0; }
  /** a = Anteil zwischen zwei Simulationsschritten, dt = vergangene Zeit in s, sp = Spieltempo (0 = verloren: nur die Landschaft bewegt sich noch, -1 = alles steht) */
  draw(sim, a, dt, sp = 1) {
    TIME.value += sp > 0 ? dt : sp < 0 ? 0 : dt * 0.3; sp = max(sp, 0); sim = seenSim(sim, 1); const S = sim.S, F = this, st = F.stage, g = dt * min(3, sp); F.now += g; F.tick++; F.bob = TIME.value;
    // Malzeit je Bild: im Kampf höchstens ein neues Bild und auf langsamen Geräten nicht in jedem Durchgang; nach dem Laden eines Spiels einmal mehr
    const ernst = sp && S.phase === 'run'; F.budget = !ernst ? 7 : F.tick % clamp(Math.ceil(F.pms / 6), 1, 4) ? 0 : 1; F.soon = F.fresh ? 220 : 14; F.fresh = 0;
    if (F.lat.length) { const due = F.lat.filter(l => l[0] <= F.now); if (due.length) { F.lat = F.lat.filter(l => l[0] > F.now); for (const l of due) l[1](); } }
    st.shake *= Math.pow(0.0016, dt); if (st.shake < 0.3) st.shake = 0;
    for (const i of [0, 1]) { const q = F.parT[i] - F.par[i]; F.par[i] = abs(q) < 0.002 ? F.parT[i] : F.par[i] + q * min(1, dt * 3); } st.sway[0] = F.q.sway ? F.par[0] * 0.035 : 0; st.sway[1] = F.q.sway ? F.par[1] * 0.02 : 0;
    st.flug(dt); F.dim = max(0, F.dim - g); const dm = 1 - min(1, F.dim * 3) * 0.55; st.amb.intensity = F.amb0 * dm; st.sun.intensity = F.sun0 * dm;
    if (F.world.setCake(S.maxLives > 1 ? S.lives / S.maxLives : S.lives > 0 ? 1 : 0, F.kuchen)) F.dirty = 1; if (F.world.setDecke(F.decke)) F.dirty = 1;
    const wechsel = F.moving; for (const b of wechsel) b.begin();
    F.towersDraw(sim, a, g, sp); F.enemiesDraw(sim, a, g); F.glutDraw(sim, a, g, sp); F.netzeDraw(sim, a, g, sp); F.shotsDraw(sim, a, g, sp); F.trapsDraw(sim, a, g); F.fxDraw(g, sp); F.lifeDraw(); if (F.gehAn) geheimDraw(F); F.torDraw(S, g); F.placeDraw(sim);
    for (const b of wechsel) b.end(); if (!ernst || !S.en.length) F.ahead(S);
    if (F.warm.length && F.budget > 0 && !F.todo.length) { const t = performance.now(); while (F.warm.length && performance.now() - t < 5) { F.budget = 9; F.warm.shift()(); } }
    F.hero.flush(); F.fxa.flush(); F.boss.flush();
    st.place(); F.world.tick(TIME.value); for (const b of [F.glib, F.bosss, F.shots, F.heroes, F.over, F.top, F.air]) b.u.uUp.value.copy(st.up);
    if (F.skip) return;
    if (F.dirty) { F.dirty = 0; st.shadows(); F.merkt = F.land.da = 0; }
    F.bauT += dt; const L = F.land, k = L.nutzen(F.world.nr, F.built, F.bauT > 0.3); F.world.merk(L.aus ? F.boden() : 0); F.world.flut(k); st.cam.layers.mask = k ? k === 2 ? 1 : 1 | 1 << BAU : ALLES; st.r.render(st.scene, st.cam); L.ruhen();
  }
  /**
   * Notweg für Grafikkarten, die das ganze Bild samt Tiefe nicht merken können (merkbild.js): Dann wird nur der Boden einmal gezeichnet und gemerkt.
   * Bei Wackeln, gedimmtem Licht oder neuem Schatten rechnet das nächste Bild ihn wieder frisch; das Ergebnis ist in beiden Fällen dasselbe.
   */
  boden() {
    const F = this, st = F.stage, r = st.r, L = F.lage, N = F.lage2, a = st.cam.matrixWorld.elements, b = st.cam.projectionMatrix.elements, cv = r.domElement; let ruhig = 1, gleich = F.merkt; if (F.merkAus) return 0;
    const v = (i, x) => { if (L[i] !== x) { L[i] = x; ruhig = 0; } if (N[i] !== x) gleich = 0; }; for (let i = 0; i < 16; i++) { v(i, a[i]); v(i + 16, b[i]); } v(32, cv.width); v(33, cv.height); v(34, st.amb.intensity); v(35, st.sun.intensity); v(36, F.world.nr);
    if (gleich) return 1; if (!ruhig || r.shadowMap.needsUpdate) return 0;
    const gl = r.getContext(), p = r.properties.get(F.merkT); F.world.merk(0); st.cam.layers.mask = 1 << 1; r.render(st.scene, st.cam);
    if (!p.__webglTexture) { p.__webglTexture = F.merkG = gl.createTexture(); p.__webglInit = true; }
    if (F.merkP) gl.getError(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F.merkG); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, cv.width, cv.height, 0); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    if (F.merkP) { F.merkP = 0; if (gl.getError()) F.merkAus = 1; } r.resetState(); if (F.merkAus) return 0;
    F.world.bild.value = F.merkT; N.set(L); F.merkt = 1; return 1;
  }
  inst(I, x, h, y, rx, ry, rz, s, col, sy) { this.qt.setFromEuler(this.eu.set(rx, ry, rz)); this.v1.set(x - CX, h, y - CY); this.v2.set(s, sy === undefined ? s : sy, s); I.add(this.m4.compose(this.v1, this.qt, this.v2), col); }

  /** Leben in der Landschaft: Schmetterlinge, Blütenblätter, Schnee … Rein aus der Uhrzeit berechnet, darum kostet es fast nichts */
  lifeDraw() {
    const F = this, k = F.world.th.life, N = LEBEN[k], T0 = TIME.value, n = F.q.particles ? N : Math.ceil(N / 3), sd = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); };
    const put = (img, x, y, h, s, sx, r, al, set) => { const o = F.bitImg(img); if (o) (set || F.over).put(o, x - CX, h, y - CY, s * sx, s, 1, r, al, 0); };
    for (let i = 0; i < n; i++) {
      const t = T0 + i * 7.3;
      if (k === 'falter' || k === 'libelle') {
        const hx = FW * (0.08 + 0.84 * sd(i, 1)), hy = FH * (0.1 + 0.8 * sd(i, 2)), q = k === 'libelle' ? 1.6 : 1, at = u => [hx + sin(u * 0.23 * q + i) * 105 + sin(u * 0.71 * q) * 34, hy + cos(u * 0.19 * q + i * 2) * 74 + sin(u * 0.83 * q + 1) * 22], [x, y] = at(t), [x1] = at(t + 0.2), lean = clamp((x1 - x) * 0.05, -0.5, 0.5);
        if (k === 'falter') put('falter' + i % 4, x, y, 40 + sin(t * 2.3) * 9, 0.62, 0.28 + 0.72 * abs(sin(t * 8.5)), lean, 1); else put('libelle' + (floor(t * 16) & 1), x, y, 34 + sin(t * 1.7) * 6, 0.62, 1, lean * 1.6 + 0.2, 1);
      } else if (k === 'moewe' || k === 'papier') {
        const u = (t * 0.035) % 1, c = floor(t * 0.035), d = sd(i, c) < 0.5 ? 1 : -1, x = FW / 2 + d * (u - 0.5) * (FW + 420), y = FH * (0.1 + 0.75 * sd(i + 9, c)) + sin(t * 0.5) * 26; if (k === 'papier') put('flieger', x, y, 96 + sin(t * 0.8) * 26, 0.95, d, d * (0.1 - cos(t * 0.8) * 0.22), 1, F.top); else put('moewe', x, y, 120 + sin(t * 0.9) * 10, 1.05 + 0.18 * sin(t * 4) * (sin(t * 0.7) > 0 ? 1 : 0.1), 1, d * 0.1, 0.95, F.top);
      } else if (k === 'stern' || k === 'funke') {
        const u = t * (k === 'stern' ? 0.22 : 0.13), c = floor(u), f = sin((u - c) * PI), x = FW * sd(i, c), y = FH * sd(i + 5, c); if (k === 'stern') put('glanz', x, y, 16 + 50 * sd(i + 3, c), 0.62 * f, 1, (u - c) * 1.2, 1); else put('funke', x + sin(t * 0.9) * 26, y + cos(t * 0.7) * 18, 22 + sin(t * 1.3) * 10, 0.6, 1, 0, f * (0.6 + 0.4 * sin(t * 5)));
      } else {
        const up = k === 'blase' || k === 'dampf' || k === 'note', sp = { flocke: 0.13, blase: 0.12, konfetti: 0.15 }[k] || 0.11, u = t * sp, c = floor(u), f = u - c, x = FW * (1.1 * sd(i, c) - 0.05) + sin(t * 1.2) * 20 + (up ? 0 : f * 46), y = FH * sd(i + 5, c), h = up ? 6 + f * 150 : 150 * (1 - f) + 2, al = min(1, f * 7, (1 - f) * 7), tw = up || k === 'flocke' ? 1 : 0.35 + 0.65 * abs(cos(t * 2.1));
        put(k === 'laub' ? 'herbst' + i % 3 : k === 'note' ? 'note' + i % 3 : k === 'konfetti' ? 'konf' + i % 4 : k, x, y, h, (0.42 + 0.28 * sd(i, 8)) * (up ? 0.9 : 1), tw, up ? 0 : t * (i % 2 ? 0.9 : -0.8), al);
      }
    }
  }
  towersDraw(sim, a, g, sp) {
    const F = this, S = sim.S, T0 = S.time + a, any = S.en.length > 0, mark = F.tick, out = F.o1, o2 = F.o2; let neu = 0, bau = 0, gross = 0; // bau: an einem Turm mit Sockel hat sich etwas geändert. Kleine Helfer kommen und gehen dauernd, haben aber keinen
    for (const t of S.tw) { const klein = t.t === 'mini' || t.t === 'phoenix', v = F.towerView(t), vk = sim.st.get(t.id)?.vor?.join() || ''; v.seen = mark; if (v.vk !== vk || v.a !== t.a || v.b !== t.b || v.es !== t.es || v.es2 !== t.es2 || v.p !== t.p || v.tx !== t.x || v.ty !== t.y) { v.vk = vk; v.a = t.a; v.b = t.b; v.es = t.es; v.es2 = t.es2; v.p = t.p; v.tx = t.x; v.ty = t.y; v.hg = F.hgt(t.x, t.y); neu = 1; if (!klein) bau = 1; } if (!klein) { gross++; if (F.now - v.born < 0.6) bau = 1; } }
    if (neu || F.tv.size !== F.tvn) { F.tvn = F.tv.size; F.plan(S, sim.st); } if (bau || gross !== F.gross) { F.gross = gross; F.rev++; }
    const fest = F.built !== F.rev, fixed = [F.stump, F.band, F.leaf, F.berry, F.orden, F.nest, F.schild]; if (fest) for (const b of fixed) b.begin(); // Sockel, Reifen und Blättchen ändern sich nur beim Bauen
    for (const t of S.tw) {
      const s = sim.st.get(t.id), v = F.tv.get(t.id); if (!s) continue;
      const D = TOWERS[t.t], stun = t.sn > S.time, buff = t.bf > S.time || S.wir > S.time;
      let x = t.x, y = t.y, h = v.hg, rot = 0; const fly = !!s.air, home = fly && t.t !== 'phoenix', bh = h; // home: hat einen Landeplatz, der zeigt, wo der Turm hingehört
      if (s.air === 2) { rot = F.flug(t, s, v, T0, S.phase === 'run', g); x = v.x; y = v.y; h = v.h; }
      else if (fly) { airPos(t, s, T0, out); airPos(t, s, T0 + 2, o2); x = out.x; y = out.y; const vx = o2.x - x, vy = o2.y - y; if (abs(vx) > 0.4) v.dir = vx > 0 ? 1 : -1; rot = -vy * 0.045; h = 74 + sin(F.now * 3 + v.ph) * 4; }
      else if (any && v.at < 0) { v.lk = (v.lk || rnd() * 0.2) - g; if (v.lk <= 0) { // schon vor dem Schuss zum nächsten Ziel drehen
        v.lk = 0.16; const R = (s.atk[0] && s.atk[0].rng || s.range) + 14, R2 = R * R; let b = null, bs = -1e12; for (const e of S.en) { const dx = e.x - x, dy = e.y - y, q = dx * dx + dy * dy; if (q > R2 || ((e.f & CAMO) && !s.camo)) continue; const sc = t.tm === 1 ? -e.d : t.tm === 2 ? -q : e.d - sim.paths[e.p].len; if (sc > bs) { bs = sc; b = e; } } v.tg = b ? 1 : 0; if (b && abs(b.x - x) > 9) v.dir = b.x > x ? 1 : -1; } }
      v.x = x; v.y = y; v.h = h; v.air = fly && (s.air !== 2 || v.fh > 0.05) ? 1 : 0; let sprung = 0;
      if (v.sp) { // Känguru auf Sprungtour: von Glibber zu Glibber, zum Schluss nach Hause
        const q = v.sp, u = min(1, (F.now - q.t) / q.l), h1 = q.n && fly ? h : F.hgt(q.x1, q.y1), h0 = q.h0 ?? F.hgt(q.x0, q.y0); if (q.n && fly) { q.x1 = x; q.y1 = y; } x = lerp(q.x0, q.x1, u); y = lerp(q.y0, q.y1, u); sprung = u < 1 ? (u < 0.18 ? 1 : u < 0.8 ? 2 : 3) : 4; h = lerp(h0, h1, u) + 4 * u * (1 - u) * (q.hh || 130); v.x = x; v.y = y; v.h = h;
        if (F.now - q.t > q.l + (q.hh ? 0.12 : 0.24)) { if (q.n) { v.sp = null; v.sq += 0.3; } else { v.sp = { x0: q.x1, y0: q.y1, x1: t.x, y1: t.y, t: F.now, l: q.hh ? 0.26 : 0.42, hh: q.hh, n: 1 }; v.dir = t.x > q.x1 ? 1 : -1; } }
      }
      // Umdrehen wie ein Blatt Pappe
      v.turn += (v.dir - v.turn) * min(1, g * (v.air && s.air === 2 ? 7 : 16)); let turn = v.turn; if (abs(turn) < 0.12) turn = 0.12 * v.dir;
      // Federung
      for (let r = min(g, 0.25); r > 0; r -= 1 / 60) { const d = min(r, 1 / 60); v.vs += (-v.sq * 260 - v.vs * 15) * d; v.sq = clamp(v.sq + v.vs * d, -0.35, 0.6); } // kleine Schritte, damit es auch bei wenigen Bildern nicht überschwingt
      // Ablauf: ausholen, Schlag, Überschwung, Nachfedern
      let f;
      if (t.wg > S.time && t.t === 'elster') { v.at = -1; const u = F.now - v.lf; f = u < 0.13 ? 'a2' : 'w' + min(4, floor((u - 0.13) / 0.24)); } // Elster unterwegs: Das Nest bleibt zurück
      else if (t.wg > S.time && t.t === 'nashorn') { v.at = -1; const u = F.now - v.lf; f = u < 0.14 ? 'a0' : u < 0.27 ? 'a1' : u < 0.3 ? 'a2' : 'w' + (floor(F.now * 6) & 3); } // Nashorn unterwegs: Der Vogel hüpft auf dem Startplatz und wartet
      else if (t.wg > S.time) { v.at = -1; f = 'w' + min(4, floor((F.now - v.lf) / 0.075)); } // Gürteltier unterwegs: Nur die Feder steht noch da und wippt aus
      else if (stun) { v.at = -1; f = 'i0'; }
      else if (v.gl > F.now && t.t === 'ameise') { v.at = -1; f = floor(F.now * 5) % 2 ? 'a2' : 'a3'; } // hält den Brennstrahl
      else if (v.gl > F.now && t.t === 'elefant') { v.at = -1; f = ['a2', 'a3', 'a4', 'a3'][floor(F.now * 8) & 3]; } // spritzt im Takt
      else if (v.at >= 0) { v.at += g; let ms = v.at * 1000 / v.k, i = WIND; while (i < ATK && ms > ATK_MS[i]) { ms -= ATK_MS[i]; i++; } if (i >= ATK) { v.at = -1; } else f = 'a' + i; }
      if (!f) {
        const atk = s.atk[v.idx || 0], vv = (S.wir > S.time ? 1.8 : 1) * (t.bf > S.time ? t.bm : 1), rem = atk ? ((t.cd[v.idx || 0] || 0) / vv - a) / TPS : 9;
        if (any && (v.tg || fly) && atk && rem > 0 && rem < PRE * v.k && F.now - v.lf < v.iv * 1.6 + 0.2) f = rem * 1000 > ATK_MS[1] * v.k ? 'a0' : 'a1';
        else { v.bl -= g; if (v.bl < 0) { f = 'b'; if (v.bl < -0.13) v.bl = 2 + rnd() * 5; } else { const n = idleN(t.t), rate = s.air === 1 ? 13 : n > 6 ? 8 : 6.4; f = 'i' + floor((F.bob * rate * (buff ? 1.8 : 1) + v.ph * 3) % n); } }
      }
      if (sprung) f = ['', 'a1', 'a2', 'a3', 'a1'][sprung];
      const mo = v.mo && !sprung && !(t.wg > S.time) ? laune(F, v) : null, mh = mo ? mo.h : 0; if (mo && mo.b && f[0] === 'i' && !stun) f = 'b'; // Jubel, Schreck, Gähnen: nur Versatz und Lider, kein eigenes Bild
      v.f = f; const L = v.look, e = F.lookBest(L, statt(t.t, L.s, f)), born = clamp((F.now - v.born) / 0.42, 0, 1), up = born < 1 ? backOut(born) : 1, mini = t.t === 'mini' ? MINI : 1, sc = HS * mini * (1 + min(8, t.a + t.b) * 0.012);
      if (v.fl > 0) v.fl -= g * 1.4; let q = v.sq; if (L.s > 2 && !stun) { // wenige Zwischenbilder: Atmen, Ausholen und Ausfallschritt kommen aus der Bewegung statt aus dem Bild
        if (f[0] !== 'a') { const u = F.bob * 5 + v.ph * 3; q -= sin(u) * 0.014; rot += sin(u * 0.5) * 0.018; } else if (L.s > 4) { const u = v.at < 0 ? -1 : 1 - min(1, v.at / (POST * v.k)); rot -= u < 0 ? -0.07 : 0.13 * u * u; } }
      if (mo) { q += mo.q; rot += mo.w; }
      if (t.t === 'maus' && S.phase === 'run' && !stun && (f[0] === 'i' || f === 'b')) F.ofenDraw(t, s, v, S, a, g);
      let bx = 1, by = 1; if (s.bauch) { const n = bauchStufe(s.bauch, t.pops), k = min(9, n); if (v.bs !== undefined && n > v.bs) { v.sq += 0.7; v.fl = 0.3; F.text('Satt!', x, y, 92, '#ffd34d', 0.55, 1.2); for (let i = 0; i < 5; i++) F.bit('herz', x + (rnd() - 0.5) * 56, y + 6, h + 24 + rnd() * 34, { vh: 80 + rnd() * 50, g: 0, vr: 0, r: 0, s: 0.7, l: 0.8, drag: 1 }); } v.bs = n; bx = 1 + k * 0.024; by = 1 + k * 0.012; } // je mehr sie verputzt, desto dicker
      const wf = max(0, v.fl), base = fly && !home ? 0 : D.water && F.world.field.at(F.world.field.water, t.x, t.y) < 0 ? 2 : 1;
      const hh = fly || sprung ? h : h + (base === 2 ? 7 : t.t === 'mini' ? 0 : D.r * 0.39);
      const ente = s.air === 2, luft = fly && (!ente || v.fh > 0) || sprung, B = luft ? F.air : F.heroes, zu = F.stage.zu, vz = ente && !luft ? 11 : 0, // auf dem Nest ein Stück nach vorn, damit nur der vordere Rand über die Füße ragt
        px = x - CX, ph = hh + mh + vz * zu.y, pz = y - CY + (base && !fly && !sprung ? 6 : 0) + vz * zu.z, sx = sc * (1 + q * 0.55) * (0.6 + 0.4 * up) * bx, sy = sc * (1 - q) * up * by, hoch = (fly ? (ente ? h - v.hg : h) : sprung ? hh - F.hgt(x, y) : hh - h) + mh + vz * zu.y;
      if (ente) F.schwingen(v, B, px, ph, pz, sx, sy, turn, rot, hoch, f, stun, 0);
      B.put(e, px, ph, pz, sx, sy, turn, rot + v.lean * (v.at >= 0 ? 1 : 0), 1, hoch, 1, stun ? 0.82 : 0.98, stun ? 0.88 : 0.86, stun ? 0.45 : wf);
      if (ente) F.schwingen(v, B, px, ph, pz, sx, sy, turn, rot, hoch, f, stun, 1);
      if (stun) { const l = F.bitImg('leim'); if (l) { F.over.put(l, x - CX, hh + 53, y - CY + 2, 1.7, 1.7, 1, 0.3, 1, 0); F.over.put(l, x - CX - 14, hh + 16, y - CY + 2, 1.25, 1.25, 1, 2, 1, 0); } }
      if (sp && t.se > S.time && !stun && rnd() < g * 1.6) F.bit(rnd() < 0.5 ? 'schaumb' : 'blase', x + (rnd() - 0.5) * 36, y + 2, hh + 14 + rnd() * 34, { vh: 26, g: -10, vr: 0, r: 0, s: 0.34 + rnd() * 0.16, l: 1, sway: 1 }); // noch voller Seife
      if (buff && !stun && !fly && (v.bp = (v.bp || 0) - g) < 0) { v.bp = 0.42; F.decal('welle', t.x, t.y, 0.22, 0.4, { gr: 1.2, u: 1, r: 0 }); } // im Takt pulsierender Boden
      if (buff && t.t === 'chamaeleon' && rnd() < g * 14) F.bit('farbe' + floor(rnd() * 4), x + (rnd() - 0.5) * 50, y, hh + 20 + rnd() * 50, { vh: 70, vx: (rnd() - 0.5) * 80, g: 160, s: 0.55, l: 0.7 });
      if (buff && !stun && rnd() < g * 3) F.bit(rnd() < 0.5 ? 'note1' : 'note2', x + (rnd() - 0.5) * 40, y, hh + 58, { vh: 50, g: 0, vr: 0, r: (rnd() - 0.5) * 0.6, s: 0.75, l: 0.9, sway: 1 });
      if (home && luft) { const nk = D.r / 27, k = 43 * nk / max(e.w, e.h) * (born < 1 ? min(1, born * 3) : 1), c = (0.5 - e.oy) * e.h * k, up = F.stage.up; F.heroes.put(e, t.x - CX - (0.5 - e.ox) * e.w * k, bh + 77 * nk - up.y * c, t.y - CY - 6 * nk - up.z * c, k, k, 1, 0, 1, 0, 1, stun ? 0.82 : 0.98, 0.9, 0); } // Bild auf dem Schild
      if (base === 2) F.inst(F.pad, t.x, bh + 1.5 + sin(F.bob * 1.4 + v.ph) * 0.8, t.y, 0, v.ph, 0, (born < 1 ? min(1, born * 3) : 1) * D.r / 27);
      if (base && fest) {
        const st = born < 1 ? min(1, born * 3) : 1;
        if (base !== 2 && t.t !== 'mini') F.inst(F.stump, t.x, bh - 0.6, t.y, 0, v.ph, 0, st * D.r / 24);
        if (t.t !== 'mini') { const k = D.r / 24, yy = base === 2 ? bh - 2 : bh; if (home) F.inst(F.nest, t.x, yy, t.y, 0, 0, 0, st * D.r / 27); if (home && luft) F.inst(F.schild, t.x, yy, t.y, 0, 0, 0, st * D.r / 27); if (S.pl.length > 1) F.inst(F.band, t.x, yy, t.y, 0, 0, 0, st * k, F.cols[t.p]); else F.inst(F.band, t.x, yy, t.y, 0, 0, 0, st * k, F.neutral);
          const lk = sim.lern && sim.lern[t.p][t.t], n = punkte(lk); if (n) F.inst(F.orden, t.x, yy + 6.2 * k, t.y + 21.4 * k, -0.25, 0, 0, st * (n > 9 ? 1.25 : 1), ORDEN[n > 9 ? 2 : n > 4 ? 1 : 0]);
          for (let i = 0; i < t.a; i++) { const an = PI / 2 + 0.62 + i * 0.27; F.inst(F.leaf, t.x + cos(an) * 20 * k, yy + 6.5 * k, t.y + sin(an) * 20 * k, 0, -an + PI / 2, 0.2, st); } for (let i = 0; i < t.b; i++) { const an = PI / 2 - 0.62 - i * 0.27; F.inst(F.berry, t.x + cos(an) * 20 * k, yy + 6.5 * k, t.y + sin(an) * 20 * k, 0, 0, 0, st); } }
      }
    }
    if (fest) { F.built = F.rev; F.bauT = 0; for (const b of fixed) b.end(); }
    if (F.tv.size > S.tw.length) for (const [k, v] of F.tv) if (v.seen !== mark) F.tv.delete(k);
    // Auswahl
    const sel = F.sel && sim.byT.get(F.sel); if (sel) { const s = sim.st.get(sel.id), R = s.range; if (R < 900) F.ring.set(sel.x, sel.y, F.hgt(sel.x, sel.y), R, '#fffdf0'); else F.ring.set(sel.x, sel.y, F.hgt(sel.x, sel.y), 36, '#ffd34d');
      const v = s.air && F.tv.get(sel.id); if (v && v.air && sel.t !== 'phoenix') { const x0 = sel.x - CX, y0 = sel.y - CY, h0 = v.hg + 22, x1 = v.x - CX, y1 = v.y - CY, h1 = v.h + 20, n = clamp(floor(hypot(x1 - x0, y1 - y0) / 34), 2, 24), o = (F.now * 0.9) % 1; for (let i = 0; i < n; i++) { const p = []; for (let j = 0; j < 3; j++) { const u = clamp((i + o + j * 0.24) / n, 0, 1); p.push([lerp(x0, x1, u), lerp(h0, h1, u) + sin(u * PI) * 26, lerp(y0, y1, u)]); } F.rib.strip(p, () => 4.2, IR, IG, IB, 0.9); F.rib.strip(p, () => 2.4, 1, 0.83, 0.3, 1); } } // gestrichelte Leine vom Landeplatz zum Turm in der Luft
    } else F.ring.off();
  }

  /**
   * Ente eingemischt: Solange die Runde läuft, zieht der Turm weite Schleifen, dazwischen sitzt er auf seinem Nest. Setzt v.x, v.y, v.h und liefert die Neigung.
   * v.fh = wie weit abgehoben (0 bis 1), v.fr = Neigung, v.fp = Takt der Flügel, v.fa = wie weit sie ausschlagen
   */
  flug(t, s, v, T0, los, g) {
    const F = this, o = F.o1, p = F.o2, H0 = v.hg + 13; if (v.fh === undefined) { v.fh = v.fr = 0; v.fp = v.ph; v.fa = 0; v.fz = 0; }
    if (los && !v.fz) { v.vs += 4; F.anim('staub', t.x, t.y + 8, H0, 1.1, { fps: 15 }); F.spray('feder1', t.x, t.y, H0 + 30, 5, 100, 120, { s: 0.8, g: 90, l: 1.1 }); } v.fz = los ? 1 : 0;
    const vor = v.fh; v.fh = clamp(vor + (los ? g / 1.1 : -g / 0.9), 0, 1); const u = v.fh * v.fh * (3 - 2 * v.fh); if (!vor !== !v.fh) F.rev++; /* Schild aufstellen oder wegnehmen */ if (vor > 0 && !v.fh) { v.sq += 0.26; F.anim('staub', t.x, t.y + 8, H0, 0.9, { fps: 16 }); }
    airPos(t, s, T0, o); airPos(t, s, T0 + 3, p); const vx = (p.x - o.x) / 3 * u, vy = (p.y - o.y) / 3 * u, x = lerp(t.x, o.x, u), y = lerp(t.y, o.y, u); if (v.fh > 0 && abs(vx) > 0.35) v.dir = vx > 0 ? 1 : -1;
    // Nase hoch, wenn es aufwärts geht, nach vorn gelehnt bei flotter Fahrt; alles mit etwas Verzug, das wirkt schwerer
    const auf = los && v.fh < 1 ? 1 : 0, ziel = clamp(-vy * 0.085, -0.24, 0.24) - min(0.13, abs(vx) * 0.045) + auf * 0.16; v.fr += (ziel * u - v.fr) * min(1, g * 5);
    const kraft = v.fh <= 0 ? 0 : auf || vy < -0.5 ? 1 : vy > 0.9 ? 0.42 : 0.74; v.fa += (kraft - v.fa) * min(1, g * 4); v.fp += g * (6.5 + 7.5 * v.fa); // steigen: kräftig schlagen, sinken: gleiten
    v.x = x; v.y = y; v.h = lerp(H0, 76 + sin(T0 * 0.041 + v.ph) * 9, u) - cos(v.fp) * 4.5 * v.fa * u;
    if (u > 0.9 && F.air.n < 90 && F.q.particles) { const L = []; for (let i = 7; i >= 0; i--) { airPos(t, s, T0 - 3 - i * 2.4, p); L.push([p.x - CX, v.h + 20, p.y - CY]); } F.rib.strip(L, k => k * 7, 1, 1, 1, 0.26); F.rib.strip(L, k => k * 2.6, 1, 1, 1, 0.42); if (rnd() < g * 0.22) F.bit('feder1', x, y, v.h + 26, { vh: 10, g: 34, vr: 2, r: rnd() * 6, s: 0.75, l: 1.6, sway: 1 }); }
    return v.fr;
  }
  /** Flügel (vorn = 0, hinter der Figur) und Rotor (vorn = 1) eines Turms mit eingemischter Ente. X, H, Z, sx, sy, turn, rot wie bei der Figur, f = ihr Bild */
  schwingen(v, B, X, H, Z, sx, sy, turn, rot, hoch, f, stun, vorn) {
    const F = this, L = v.look; if (!L.fl) return; const [b, k] = entenplatz(L.t, L.es), an = vorn ? k : b, act = f[0] === 'a' && f[1] > 1 && f[1] < 5, d = act && an.s || NIX; if (vorn && act && an.fort) return; // der Hut ist gerade mit unterwegs
    const e = F.flugImg(vorn); if (!e) return; const z = an[2], c = cos(rot), s = sin(rot), lx = (an[0] + d[0] + (vorn ? ROTOR[0] * z : 0)) * sx, ly = -(an[1] + d[1] + (vorn ? ROTOR[1] * z : 0)) * sy, wx = X + (lx * c - ly * s) * turn, q = lx * s + ly * c, up = F.stage.up, h = H + up.y * q, y = Z + up.z * q, D = stun ? 0.82 : 0.98, m = stun ? 0.45 : max(0, v.fl);
    if (vorn) { B.put(e, wx, h, y, sx * z, sy * z, turn * (v.fh > 0 ? cos(F.now * 23 + v.ph) : 1), rot, 1, hoch + q, 1, D, 0.88, m); return; }
    const o = min(1, v.fh * 3), w = lerp(0.16 + sin(F.bob * 1.6 + v.ph) * 0.05, 0.13 - sin(v.fp - 0.35 * cos(v.fp)) * 0.58 * v.fa, o), g = z * lerp(0.8, 1, o), zu = F.stage.zu, t = B === F.heroes ? q * (up.y * zu.y + up.z * zu.z) + 5 : 0, h2 = h - t * zu.y, y2 = y - t * zu.z; // auf dem Nest halb aufgestellt; der Aufhängepunkt liegt höher als die Füße, also näher an der Kamera: um so viel zurück, dann bleiben die Flügel hinter dem Turm
    B.put(e, wx, h2, y2, sx * g, sy * g, turn, rot - w, 1, hoch, 1, D, 0.88, m); B.put(e, wx, h2, y2, sx * g, sy * g, -turn, -rot - w, 1, hoch, 1, D, 0.88, m);
  }

  enemiesDraw(sim, a, g) {
    const F = this, S = sim.S, T = S.time, mark = F.tick, many = S.en.length > 500, ps = F.wege(S.map);
    for (const e of S.en) {
      if (e.dead) continue; const E = ENEMIES[e.t]; let v = F.ev.get(e.id); if (!v) { v = { hp: e.hp, t: e.t, dir: 1, turn: 1, hu: 0, sq: e.d > 60 ? 0.3 : 0, ph: rnd() * 9, seen: 0, st: 0 }; F.ev.set(e.id, v); }
      v.seen = mark; let x = lerp(e.ox, e.x, a), y = lerp(e.oy, e.y, a), ed = e.d; const zu = v.zu;
      if (zu) { const u = (F.now - zu.t) / zu.l; if (u >= 1 || u < 0) v.zu = 0; else { const p = ps[e.p], q = u * u * (3 - 2 * u), L = []; ed = lerp(zu.d0, e.d, q); pathAt(p, ed, ZP); x = ZP.x; y = ZP.y; for (let d = ed, n = 0; d < zu.d0 && n < 9; d += max(12, (zu.d0 - e.d) / 16), n++) { pathAt(p, d, ZP); L.push([ZP.x - CX, F.hgt(ZP.x, ZP.y) + 16, ZP.y - CY]); } if (L.length > 1 && !many) { F.rib.strip(L, t => (1 - t) * E.r * 0.75, 0.62, 0.8, 1, 0.5); F.rib.strip(L, t => (1 - t) * E.r * 0.3, 1, 1, 1, 0.6); } } } // Oma Tick spult ihn zurück
      const vx = e.x - e.ox, mv = abs(vx) + abs(e.y - e.oy) > 0.01; if (abs(vx) > 0.35) v.dir = vx > 0 ? 1 : -1; v.turn += (v.dir - v.turn) * min(1, g * 14);
      if (e.hp < v.hp || e.t !== v.t) { v.hu = 0.13; v.sq = max(v.sq, E.boss ? 0.07 : 0.24); v.hp = e.hp; v.t = e.t; } else if (e.hp > v.hp) v.hp = e.hp; v.hu -= g; v.sq *= Math.pow(0.002, g);
      const born = e.d < 78 ? clamp((e.d - 40) / 34, 0, 1) : 1; if (born <= 0) { v.X = x; v.Y = y; v.H = F.hgt(x, y) + 20; continue; } // noch unsichtbar, aber schon ein Ziel
      const frz = e.fz > T, fest = e.gt >= T, slf = e.sl > T && !frz, stn = e.st > T || slf, chm = e.ch > T, W1 = E.boss ? 0.055 : 0.13, ph = ed * W1 + v.ph, hop = frz || stn ? 0 : abs(sin(ph)), land = frz || stn ? 0 : max(0, 1 - hop * 3), amp = E.boss ? E.r * 0.12 : 9;
      if (E.boss === 2 && land > 0.6 && v.st > 0.4 && mv) { F.anim('staub', x + (rnd() - 0.5) * E.r, y + 8, -4, E.r / 40, { fps: 11 }); } v.st = 1 - land;
      const sq = v.sq + land * 0.13, gz = F.hgt(x, y), k = E.r * 2.45 / 80 * (0.3 + 0.7 * born), hh = gz + hop * amp;
      const f = v.hu > 0 ? 'h' : slf || (F.bob * 0.7 + v.ph) % 4 < 0.12 ? 'b' : 'n', img = F.glibImg(e.t, f) || F.glibImg(e.t, 'n'), sx = k * (1 + sq * 0.8), sy = k * (1 - sq) * (slf ? 0.93 + sin(F.bob * 2.2 + v.ph) * 0.05 : 1);
      let r = 1, gg = 1, b = 1, ta = v.hu > 0.05 ? 0.62 : 0; if (!ta) { if (v.zu) { r = 0.6; gg = 0.78; b = 1; ta = 0.42; } else if (frz) { r = 0.6; gg = 0.86; b = 1; ta = 0.35; } else if (chm) { r = 0.85; gg = 0.5; b = 1; ta = 0.3; } else if (e.hn > T) { r = 0.96; gg = 0.7; b = 0.18; ta = 0.24; } else if (e.pd) { r = 0.6; gg = 0.8; b = 0.2; ta = 0.24; } else if (e.ns > T) { r = 0.35; gg = 0.6; b = 1; ta = 0.2; } }
      v.X = x; v.Y = y; v.H = hh + 30 * k * (1 - sq);
      const camo = e.f & CAMO, lean = mv ? sin(ph) * 0.06 : slf ? sin(F.bob * 2.2 + v.ph) * 0.07 + 0.09 : fest ? sin(F.bob * 26 + v.ph) * 0.05 : 0, X = x - CX, Z = y - CY, oy = 30 * k * (1 - sq);
      // Ursprung der Zeichnung liegt in der Mitte: um den halben Körper anheben
      (E.boss ? F.bosss : F.glib).put(img, X, hh + oy, Z, sx, sy, v.turn, lean, camo ? 0.62 : 1, hh - gz + oy, r, gg, b, ta);
      if (many && !E.boss) continue;
      const oz = Z + 2, hd = hh + oy * 2;
      if (e.f & CRUST && !E.boss) { const o = F.bitImg('kruste'); if (o) F.over.put(o, X, hh + oy + 9 * k, oz, sx * 1.75, sy * 1.6, v.turn, lean, 1, 0); }
      if (camo && !E.boss) { const o = F.bitImg('laub'); if (o) F.over.put(o, X, hh + oy + 24 * k, oz, k * 1.6, k * 1.6, v.turn, lean, 1, 0); }
      if (e.f & REGEN) { if (rnd() < g * 1.6) F.bit('plus', x + (rnd() - 0.5) * E.r, y + 3, hd * 0.8, { vh: 34, g: 0, vr: 0, r: 0, s: 0.5, l: 0.6 }); }
      if (e.hn > T && !frz) { const o = F.bitImg('zuckerguss'); if (o) F.over.put(o, X, hh + oy + 14 * k, oz, sx * 1.7, sy * 1.7, v.turn, lean, 1, 0); }
      if (e.wu > T && !frz) { const o = F.bitImg('batzen'); if (o) F.over.put(o, X, hh + oy + 15 * k, oz, sx * 1.5, sy * 1.5, v.turn, lean, 1, 0); if (rnd() < g * 0.9) F.bit('spucke', x + (rnd() - 0.5) * E.r, y + 3, hd * 0.8, { vh: 0, g: 300, vr: 0, r: 1.57, s: 0.36, l: 0.5 }); } // angespuckt
      if (frz) { const o = F.bitImg('eisblock'); if (o) F.over.put(o, X, hh + oy, oz, k * 1.95, k * 1.85, 1, 0, 1, 0); }
      if (e.fd) { const o = F.fxImg('flammchen', floor(F.bob * 10 + v.ph) % 4); if (o) { F.over.put(o, X - 6 * k * 2, hh + oy + 18 * k, oz, 0.62 + E.r * 0.012, 0.62 + E.r * 0.012, 1, 0, 1, 0); F.over.put(o, X + 7 * k * 2, hh + oy + 10 * k, oz, 0.5 + E.r * 0.01, 0.5 + E.r * 0.01, -1, 0, 1, 0); } }
      if (e.pd && rnd() < g * 5) F.anim('gift', x + (rnd() - 0.5) * E.r * 1.4, y + 2, hd * 0.6, 0.55, { fps: 9, vh: 30 });
      if (chm) { const o = F.bitImg('spirale'); if (o) F.over.put(o, X, hd + 10, oz, 0.75, 0.75, 1, -F.bob * 7, 1, 0); }
      if (e.ns > T && rnd() < g * 2.2) F.bit('wasser', x + (rnd() - 0.5) * E.r * 1.5, y + 2, hd * 0.7, { vh: 20, s: 0.36, l: 0.4, vr: 0, r: 0 });
      if (stn && e.wz > T) { const o = F.bitImg('gespinst'); if (o) F.over.put(o, X, hh + oy, oz, k * 1.75, k * 1.65, 1, sin(F.bob * 22 + v.ph) * 0.08, 1, 0); }
      else if (slf) { const o = F.bitImg('zipfel'); if (o) F.over.put(o, X - 3 * k * v.turn, hh + oy + 25 * k, oz, k * 1.15, k * 1.15, v.turn, lean, 1, 0); if (rnd() < g * 1.7) F.bit('zz', x + v.dir * E.r * 0.6, y + 3, hd + 4, { vh: 34, vx: v.dir * 14, g: 0, vr: 0, r: 0.15, s: 0.34 + rnd() * 0.18, l: 1, sway: 1 }); } // schläft
      else if (stn && !fest && !E.boss) for (let i = 0; i < 2; i++) { const o = F.bitImg('sterne'), q = F.bob * 6 + i * PI; if (o) F.over.put(o, X + cos(q) * E.r, hd + 6 + sin(q) * 4, oz + sin(q), 0.5, 0.5, 1, q, 1, 0); }
    }
    if (F.ev.size > S.en.length + 40) for (const [k, v] of F.ev) if (v.seen !== mark) F.ev.delete(k);
  }

  shotsDraw(sim, a, g, sp) {
    const F = this, S = sim.S, mark = F.tick, few = S.sh.length > 260;
    for (const q of S.sh) {
      let v = F.sv.get(q.id); const x = q.fly ? q.x : lerp(q.ox, q.x, a), y = q.fly ? q.y : lerp(q.oy, q.y, a);
      if (!v) {
        const t = sim.byT.get(q.o), tv = t && F.tv.get(t.id), frag = !tv || hypot(q.ox - tv.x, q.oy - tv.y) > 60; let mh = 26, dist = 160;
        if (!frag && !q.roll) { mh = F.muzzle(t, tv)[2]; let best = 1e9; for (let i = 0; i < min(S.en.length, 150); i++) { const e = S.en[i], dx = e.x - q.ox, dy = e.y - q.oy, l = hypot(dx, dy), sv = hypot(q.vx, q.vy) || 1; if (l < 340 && (dx * q.vx + dy * q.vy) / sv > l * 0.93 && l < best) best = l; } if (best < 1e9) dist = max(40, best); }
        v = { x0: q.ox, y0: q.oy, h0: mh, dist, tr: 0, ph: rnd() * 9, frag, seen: 0, px: x, py: y, rr: 0 }; if (!frag && !q.roll && tv && !tv.air) { v.mx = F.muzzle(t, tv); } F.sv.set(q.id, v);
      }
      v.seen = mark; const gz = F.hgt(x, y);
      if (q.roll) { if (q.roll === 3) F.wolkeDraw(q, v, x, y, a, g, gz, sp); else F.rollDraw(sim, q, v, x, y, a, g, gz); continue; }
      if (q.rn !== undefined) { F.rennDraw(sim, q, v, x, y, g, gz, sp, few); continue; }
      if (q.bu) { F.bogenDraw(q, v, x, y, a, gz, sp); continue; }
      if (q.fl !== undefined && q.spr === 'elster') { F.vogelDraw(sim, q, v, x, y, g, gz, sp, few); continue; }
      if (q.fl !== undefined) { F.kugelDraw(sim, q, v, x, y, g, gz, sp, few); continue; }
      const l = hypot(x - v.x0, y - v.y0), u = clamp(l / v.dist, 0, 1), lob = v.frag ? 0 : (LOB[q.spr] || 0) * min(1, v.dist / 150), h = lerp(v.h0, gz + 16, u) + lob * 4 * u * (1 - u);
      // Start an der Waffe, dann weich auf die echte Flugbahn
      let X = x, Y = y; if (v.mx) { const w = 1 - clamp(l / min(v.dist, 150), 0, 1); X = x + (v.mx[0] - v.x0) * w; Y = y + (v.mx[1] - v.y0) * w; }
      const f = SPIN[q.spr] ? floor(F.now * SPIN[q.spr] + v.ph) : floor(F.now * 14 + v.ph), im = F.shotImg(q.spr, f), rot = SPIN[q.spr] ? 0 : atan2(-q.vy * 0.8 + (lob ? lob * 4 * (1 - 2 * u) / v.dist * 6 : 0), abs(q.vx)), fl = q.vx < 0 ? -1 : 1, sz = q.g !== undefined ? (q.spr === 'torte' ? 0.95 : 0.9) * (1 + q.g * 0.85) : q.spr === 'ball' ? 1.15 : q.r > 11 && !FAM[q.spr] ? 1.2 : 1;
      F.shots.put(im, X - CX, h, Y - CY + 1, sz, sz, fl, rot * 1, 1, h - gz);
      // Flugspuren
      v.tr -= g; if (v.tr <= 0 && sp && !few) { v.tr = 0.045; const bx = X - q.vx, by = Y - q.vy;
        switch (fam(q.spr)) {
          case 'schaum': F.bit('blase', bx, by, h, { g: 40, vr: 0, r: 0, s: 0.3, l: 0.4 }); v.tr = 0.07; break;
          case 'nuss': F.anim('rauch', bx, by, h + 8, q.spr === 'gnuss' ? 0.62 : 0.42, { fps: 13, vh: 14 }); break;
          case 'feuerball': F.anim('flammchen', bx, by, h, 0.55, { fps: 16 }); break;
          case 'schnee': F.bit('eis', bx, by, h, { vh: 10, g: 160, s: 0.35, l: 0.35 }); break;
          case 'magie': F.anim('funkel', bx + (rnd() - 0.5) * 10, by, h + (rnd() - 0.5) * 10, 0.65, { fps: 13 }); break;
          case 'honig': F.bit('tropfen', bx, by, h, { g: 380, vr: 0, r: 0, s: 0.42, l: 0.4 }); v.tr = 0.08; break;
          case 'stinki': F.anim('gift', bx, by, h, 0.5, { fps: 13, vh: 18 }); break;
          case 'biene': F.bit('punkt', bx, by, h, { g: 0, vr: 0, r: 0, s: 0.5, l: 0.45 }); v.tr = 0.06; break;
          case 'ball': F.bit('#0', bx, by, h, { g: 300, s: 0.6, l: 0.4 }); break;
          case 'farbe': F.bit('farbe' + f % 4, bx, by, h, { g: 300, s: 0.45, l: 0.35 }); v.tr = 0.06; break;
          case 'zett': F.bit('zz', bx, by, h, { g: -20, vr: 0, r: 0, s: q.spr === 'zett' ? 0.26 : 0.34, l: 0.45 }); v.tr = 0.13; break;
          case 'gas': F.bit('spore', bx, by, h, { g: 20, s: 0.5, l: 0.4 }); break;
        } }
      const art = fam(q.spr); if (!few && (art === 'dorn' || art === 'nagel' || art === 'feder' || art === 'licht' || art === 'daune')) { const vv = hypot(q.vx, q.vy) || 1, L = min(l, art === 'licht' ? 44 : q.spr === 'dorn' || art !== 'dorn' ? 26 : 38), dx = q.vx / vv, dy = q.vy / vv, A = [X - CX - dx * (L + 10), h, Y - CY - dy * (L + 10)], B = [X - CX - dx * 8, h, Y - CY - dy * 8]; if (L > 8) F.rib.strip([A, B], t => t * 2.4, 1, 0.99, 0.92, 0.62); }
      v.px = X; v.py = Y; v.hh = h; v.spr = q.spr; v.fl = fl; v.rot = rot;
    }
    if (F.sv.size > S.sh.length) for (const [k, v] of F.sv) if (v.seen !== mark) { F.sv.delete(k); if (v.fang) { const w = F.near(v.px, v.py); if (w) w.sq += 0.14; } else if (v.spr === 'farbe' && F.pud.length < 200) { const c = floor(rnd() * 4); F.decal('farbe' + c, v.px, v.py, 0.2 + rnd() * 0.1, 1.6, { u: 2 }); F.spray('farbe' + c, v.px, v.py, v.hh, few ? 1 : 3, 90, 120, { s: 0.5, l: 0.45 }); } else if (v.spr && !few && !LOB[v.spr] && F.fx.length < 90) { F.anim('hit', v.px, v.py, v.hh, 0.42, { fps: 22 }); if (v.spr === 'nagel' || fam(v.spr) === 'dorn') F.bit('span', v.px, v.py, v.hh, { vx: (rnd() - 0.5) * 120, vy: (rnd() - 0.5) * 90, vh: 120, s: 0.45, l: 0.4 }); } }
  }
  /** Bumerang: dreht sich, steigt in der Mitte des Bogens und landet wieder in der Hand */
  bogenDraw(q, v, x, y, a, gz, sp) {
    const F = this, u = clamp((q.bz + a) / q.bu[6], 0, 1), w = max(0, 1 - u * 6, (u - 0.86) * 7), X = v.mx ? lerp(x, v.mx[0], w) : x, Y = v.mx ? lerp(y, v.mx[1], w) : y, h = lerp(gz + 20 + sin(u * PI) * 24, v.mx ? v.mx[2] : gz + 20, w), im = F.shotImg(q.spr, 0), r = -F.now * 21 - v.ph, k = q.r / 14;
    F.shots.put(im, X - CX, h, Y - CY + 1, k, k, 1, r, 1, h - gz);
    const L = v.sp || (v.sp = []); if (sp) { L.push([X - CX, h, Y - CY]); if (L.length > 9) L.shift(); } if (L.length > 2) { F.rib.strip(L, t => t * 7 * k, 1, 0.99, 0.92, 0.3); F.rib.strip(L, t => t * 2.6 * k, 1, 0.99, 0.92, 0.6); }
    v.px = X; v.py = Y; v.fang = 1;
  }
  /** Flipperkugel: rollt, hüpft bei jedem Abpraller */
  kugelDraw(sim, q, v, x, y, g, gz, sp, few) {
    const F = this, d = hypot(x - v.px, y - v.py), k = q.r / 14, dx = x - v.px; if (abs(dx) > 0.4) v.fl = dx > 0 ? 1 : -1; v.rr += d / (15 * k); v.hop = q.sc !== v.sc ? 1 : max(0, (v.hop || 0) - g * 4.5); v.sc = q.sc;
    const h = gz + 18 * k + sin(v.hop * PI) * 26 + (q.hb ? abs(sin(v.rr * 0.7)) * 9 : 0), im = F.shotImg(q.spr, 0, F.laufKleid(sim, q.o, 'guertel')); F.shots.put(im, x - CX, h, y - CY + 1, k * 1.32, k * 1.32, v.fl || 1, -v.rr, 1, h - gz);
    const L = v.sp || (v.sp = []); if (sp) { L.push([x - CX, h, y - CY]); if (L.length > 7) L.shift(); } if (L.length > 2 && !few) F.rib.strip(L, t => t * 9 * k, 1, 0.94, 0.78, 0.36);
    v.tr -= g; if (v.tr <= 0 && sp && !few && d > 2) { v.tr = 0.1; F.anim('staub', x, y + 3, gz + 4, 0.42 * k, { fps: 17 }); }
    v.px = x; v.py = y; v.spr = 0;
  }
  /** Backmaus: Der Muffin auf dem Blech geht auf, solange sie wartet. Dampft er, ist er so groß wie möglich */
  ofenDraw(t, s, v, S, a, g) {
    const F = this, i = s.atk.findIndex(q => q.k === 'back'), A = s.atk[i], T0 = t.fk['back' + i]; if (!A || T0 === undefined || t.a >= 4) return; const q = clamp((S.time + a - T0 - A.rate - 6) / A.auf, 0, 1); if (q < 0.04) return;
    const up = F.stage.up, x = v.x + v.turn * 49 * HS, y = v.y + up.z * 58 * HS + 3, h = v.h + TOWERS.maus.r * 0.38 + up.y * 58 * HS, k = t.a > 2 ? 1.2 + q * 0.3 : 0.75 + q * 0.75 /* verdeckt den gemalten Muffin, ab Stufe 3 die Torte */, w = q >= 1 ? sin(F.now * 9) * 0.05 : 0, o = F.shotImg(A.spr, 0); if (o) F.over.put(o, x - CX, h + 6 + q * 5, y - CY, k * (1 + w), k * (1 - w), v.turn < 0 ? -1 : 1, 0, 1, 0);
    if (q >= 1 && rnd() < g * 1.8) F.anim('rauch', x + (rnd() - 0.5) * 8, y, h + 28, 0.32, { vh: 34, fps: 9 });
  }
  /** Nashorn: galoppiert mit Staubwolke und Hufspuren quer übers Feld, dreht um und trottet heim */
  rennDraw(sim, q, v, x, y, g, gz, sp, few) {
    const F = this, t = sim.byT.get(q.o), eig = q.ix >= 0, jung = q.spr === 'jungnashorn', lk = jung ? 'j' : t && t.t === 'nashorn' ? weg(t.a, t.b) : 'n', k = HS * (jung ? 0.5 + q.r * 0.004 : q.hd ? 1.02 : 0.98), wart = q.wt > 0; if (v.tn === undefined) { v.tn = v.fl = q.vx < 0 ? -1 : 1; v.nk = 0; v.weg = 0; v.pt = F.now; }
    v.px = x; v.py = y; v.spr = 0; if (eig && wart && !q.hb) { v.fl = v.tn = q.vx < 0 ? -1 : 1; return; } // scharrt noch: das zeigt der Turm selbst
    const heim = q.hb && !q.rk, l = hypot(q.x - q.ox, q.y - q.oy); if (abs(q.vx) > 0.15 && !wart) v.fl = q.vx > 0 ? 1 : -1; v.tn += (v.fl - v.tn) * min(1, g * 13); let tn = v.tn; if (abs(tn) < 0.12) tn = 0.12 * v.fl;
    const nk = wart ? 0 : clamp(atan2(-q.vy * 0.8, abs(q.vx)), -0.5, 0.5) * (heim ? 0.5 : 0.85); v.nk += (nk - v.nk) * min(1, g * 12); v.lf = (v.lf || 0) + g * (wart ? 7 : heim ? 9 : 17); const f = floor(v.lf + v.ph) % 6, sch = wart ? sin(F.now * 50) * 1.6 : 0, ruck = max(0, 1 - (F.now - (v.st || -9)) * 7) * 0.12, e = F.rennImg(lk, f, F.laufKleid(sim, q.o, 'nashorn')), hp = wart ? 0 : abs(sin((v.lf + v.ph) * PI / 3)) * (heim ? 3 : 7);
    if (e) F.heroes.put(e, x + sch - CX, gz + 9 + hp, y - CY + 6, k * (1 + ruck), k * (1 - ruck), tn, v.nk, 1, hp + 9, 1, 1, 1, 0);
    if (wart) { if (q.hb && !v.drh) { v.drh = 1; F.anim('staub', x + v.fl * 20, y + 8, gz + 6, 1.2, { fps: 14 }); } return; }
    if (!v.los) { v.los = 1; F.anim('poof', x, y + 6, gz + 14, 0.75, { fps: 17 }); F.decal('ring', x, y, 0.2, 0.45, { gr: 1.3, u: 1, r: 0 }); if (!jung) F.shake(3); }
    if (!sp) return; v.weg += l; if (v.weg > (heim ? 60 : 34)) { v.weg = 0; if (!few) F.anim('staub', x - q.vx * 30, y - q.vy * 30 + 6, gz + 5, (heim ? 0.5 : 0.95) * (jung ? 0.65 : 1), { fps: 15 }); if (!heim && F.pud.length < 260) F.decal('huf', x - q.vx * 26, y - q.vy * 26 + 6, jung ? 0.2 : 0.3, 1.5, { r: atan2(q.vy, q.vx), u: 2 }); if (!heim && !few) F.spray(F.world.th.dark ? 'erde' : ['erde', 'blatt'], x - q.vx * 20, y - q.vy * 20 + 4, gz + 6, 1, 90, 150, { s: 0.55, l: 0.5 }); }
    if (!heim) { const m = jung ? 0.6 : 1, nx = -q.vy, ny = q.vx; for (const [o, L, h] of [[16, 62, 44], [-14, 78, 24], [2, 50, 62]]) { const a0 = 34 * m, X = x - q.vx * a0 + nx * o * 0.4, Y = y - q.vy * a0 + ny * o * 0.4, j = 1 + 0.35 * sin(F.now * 31 + o); F.rib.strip([[X - q.vx * L * m * j - CX, gz + h * m, Y - q.vy * L * m * j - CY], [X - CX, gz + h * m, Y - CY]], u => u * 2.6 * m, 1, 0.99, 0.92, 0.6); } } // Fahrtwind
  }
  /** Die Elster fliegt mit dem Schmuck los, den sie im Nest trägt */
  vogelkleid(sim, q) { const t = q.ix >= 0 && sim.byT.get(q.o), w = t && t.t === 'elster' ? weg(t.a, t.b) : 'n'; return w === 'n' ? 'elster' : 'elster' + w; }
  /** Elster: fliegt hoch, stürzt sich auf ihr Ziel, pickt zu und trägt die Beute heim */
  vogelDraw(sim, q, v, x, y, g, gz, sp, few) {
    const F = this, z = q.hb ? 0 : F.ev.get(q.tg), X1 = z ? z.X : q.sx, Y1 = z ? z.Y : q.sy, d = hypot(X1 - x, Y1 - y), k = q.r / 13 * (q.ix < 0 ? 0.78 : 1) * 0.95; if (v.hg === undefined) { v.hg = F.hgt(q.sx, q.sy) + 62; v.nk = 0; v.fl = q.vx < 0 ? -1 : 1; }
    const ziel = z ? gz + 21 + min(1, max(0, d - 14) / 90) * 52 : q.hb ? gz + 54 + min(1, d / 110) * 24 : gz + 74, alt = v.hg, dx = x - v.px, l = hypot(dx, y - v.py); v.hg += (ziel - v.hg) * min(1, g * 12); if (abs(dx) > 0.8) v.fl = dx > 0 ? 1 : -1;
    if (l > 0.5) v.nk += (clamp((v.hg - alt) * 1.1 / l - (y - v.py) / l * 0.35, -0.75, 0.75) - v.nk) * min(1, g * 14);
    const pick = F.now - (v.pk || -9) < 0.2, stz = z && d < 95 && v.hg - alt < -0.4 && !pick, f = stz ? 4 : (q.be ? 5 : 0) + (floor(F.now * (pick ? 26 : 15) + v.ph) & 3), h = v.hg + (stz ? 0 : sin(F.now * 15 + v.ph) * 1.6);
    if (v.auf === undefined) v.auf = F.now; if (F.now - v.auf > 0.13) /* so lange hebt sie im Nest noch ab */ F.shots.put(F.shotImg(v.kl || (v.kl = F.vogelkleid(sim, q)), f, F.laufKleid(sim, q.o, 'elster')), x - CX, h, y - CY + 2, k, k, v.fl, v.nk, 1, h - gz);
    const L = v.sp || (v.sp = []); if (sp) { L.push([x - CX, h, y - CY]); if (L.length > 8) L.shift(); } if (L.length > 2 && !few) { F.rib.strip(L, t => t * 5 * k, 0.25, 0.31, 0.55, 0.3); F.rib.strip(L, t => t * 1.8 * k, 0.62, 0.9, 0.86, 0.75); } // schillernde Bahn
    if (q.be && sp && rnd() < g * 7) F.bit('glanz', x, y, h - 14, { vh: -10, g: 60, s: 0.34, l: 0.4 });
    v.px = x; v.py = y; v.spr = 0;
  }
  /** Rasensprenger und Stromleitungen: beides steht dauernd im Bild, darum wird es aus dem Spielstand gezeichnet */
  netzeDraw(sim, a, g, sp) {
    const F = this, S = sim.S;
    for (const t of S.tw) {
      const s = sim.st.get(t.id), v = F.tv.get(t.id); if (!s || !v) continue;
      if (s.netz) F.kabelDraw(sim, t, s, v, g, sp);
      if (S.phase === 'run' && s.atk.some(q => q.k === 'lupe')) F.lupeDraw(t, s, S);
      if (S.phase === 'run') for (let i = 0; i < s.atk.length; i++) if (s.atk[i].k === 'strahl' && t.fk['strahl' + i]) F.strahlDraw(t, s, s.atk[i], t.fk['strahl' + i], v, S, a, g, sp);
    }
  }
  /** Der Strahl hinkt außen nach wie bei einem echten Gartenschlauch, helle Schlieren laufen nach außen, am Ende platscht es */
  strahlDraw(t, s, A, K, v, S, a, g, sp) {
    const F = this, alt = S.time + a - K[1], voll = s.ab === 'vollepulle' && t.fin > S.time; if (alt > 14) return; v.gl = F.now + 0.1;
    const n = voll ? max(3, A.n) : A.n, R = voll ? 860 : A.rng || s.range, w = P2 / A.um * (voll ? 1.6 : 1), soll = K[0] - w * 3 + w * min(3, alt) + (TURN ? PI / 2 : 0); if (v.sw === undefined) v.sw = soll; { let d = (soll - v.sw) % P2; if (d > PI) d -= P2; if (d < -PI) d += P2; v.sw = abs(d) > 1.2 ? soll : v.sw + d * min(1, g * 30); }
    const eig = t.t === 'elefant', [mx, my, mh] = eig ? F.muzzle(t, v) : [v.x, v.y + 2, v.h + 92], aus = clamp((14 - alt) / 6, 0, 1), seife = A.spr === 'seife', lag = min(0.55, w * 7), N = voll ? 16 : 8, dick = (voll ? 1.45 : 1) * (0.85 + min(20, A.dmg) * 0.016), [r1, g1, b1] = seife ? [0.8, 0.93, 1] : [0.33, 0.74, 0.95];
    for (let i = 0; i < n; i++) {
      const P = [], b = v.sw + P2 * i / n, eh = F.hgt(t.x + cos(b) * R, t.y + sin(b) * R) + 5, at = u => { const q = b + (0.3 - u * 0.6) * lag, r = R * u; return [t.x + cos(q) * r + (mx - t.x) * (1 - u) - CX, lerp(mh, eh, u * u) + sin(u * PI) * (voll ? 40 : 15) + sin(F.now * 21 + u * 13 + i) * 2.4 * u, t.y + sin(q) * r + (my - t.y) * (1 - u) - CY]; };
      for (let j = 0; j <= N; j++) P.push(at(j / N));
      F.rib.strip(P, u => (3.6 + u * 5) * dick, IR, IG, IB, 0.85 * aus); F.rib.strip(P, u => (2.2 + u * 4) * dick, r1, g1, b1, 0.95 * aus); F.rib.strip(P, u => (0.8 + u * 1.5) * dick, 0.9, 0.98, 1, 0.9 * aus);
      for (let k = 0; k < (voll ? 5 : 2); k++) { const u0 = (F.now * (voll ? 1.3 : 2.1) + k / (voll ? 5 : 2) + i * 0.37) % 1, q = [0, 0.05, 0.1].map(z => at(min(1, u0 + z))); F.rib.strip(q, z => sin(0.3 + z * 2.6) * (1.6 + u0 * 1.9) * dick, 1, 1, 1, 0.95 * aus); }
      if (sp && !voll) { const e = P[N], x = e[0] + CX, y = e[2] + CY; if (rnd() < g * 9 && F.fx.length < 120) F.anim('spritz', x + (rnd() - 0.5) * 14, y + (rnd() - 0.5) * 10, eh + 3, 0.5 + rnd() * 0.25, { fps: 17 }); if (rnd() < g * 7) F.decal('ring', x, y, 0.06, 0.4, { gr: 0.34, u: 1, r: 0, c: [0.62, 0.88, 0.97] }); }
      if (sp && rnd() < g * (voll ? 26 : 9)) { const u = 0.3 + rnd() * 0.7, e = at(u); F.bit(seife && rnd() < 0.6 ? 'schaumb' : seife ? 'blase' : 'wasser', e[0] + CX, e[2] + CY, e[1], { vx: (rnd() - 0.5) * 70, vy: (rnd() - 0.5) * 70, vh: 30 + rnd() * 50, g: 340, vr: 0, r: 0, s: 0.3 + rnd() * 0.2, l: 0.5 }); }
    }
  }
  /** Leitungen des Zitteraals: hängen durch und wippen, unter Strom glimmen sie. Am anderen Ende steckt ein Stecker */
  kabelDraw(sim, t, s, v, g, sp) {
    const F = this, S = sim.S, alle = s.ab === 'starkstrom' && t.fin > S.time, st = F.bitImg('stecker'), L = alle ? S.tw.filter(u => u.id !== t.id && !TOWERS[u.t].hidden).slice(0, 40) : s.netz;
    for (const u0 of L) {
      const u = tower(u0), [A, B] = F.kabelEnden(t, v, u), d = hypot(B[0] - A[0], B[2] - A[2]), sag = min(26, d * 0.11) + sin(F.bob * 1.7 + u.id) * 1.4, N = alle ? 5 : 7, P = [], heiss = clamp(1 - (F.now - ((v.zp && v.zp.get(u.id)) || -9)) * 3, alle ? 0.55 : 0, 1);
      for (let j = 0; j <= N; j++) { const q = j / N; P.push([lerp(A[0], B[0], q) - CX, lerp(A[1], B[1], q) - sag * 4 * q * (1 - q), lerp(A[2], B[2], q) - CY]); }
      if (heiss > 0) F.rib.strip(P, () => 6.5, 1, 0.9, 0.35, 0.34 * heiss); F.rib.strip(P, () => 2.7, IR, IG, IB, 1); F.rib.strip(P, () => 1.25, lerp(0.94, 1, heiss), lerp(0.5, 0.95, heiss), lerp(0.23, 0.6, heiss), 1);
      if (st) { const e = P[N - 1], fl = P[N][0] < e[0] ? -1 : 1; F.over.put(st, P[N][0], P[N][1], P[N][2] + 2, 0.95, 0.95, fl, clamp(atan2(P[N][1] - e[1] - (P[N][2] - e[2]) * 0.8, abs(P[N][0] - e[0]) + 0.01), -1.4, 1.4), 1, 0); }
      if (sp && s.lad && S.phase === 'run' && rnd() < g * 0.9) F.anim('funkel', u.x + (rnd() - 0.5) * 34, u.y + 3, B[1] + 34 + (rnd() - 0.5) * 40, 0.9, { fps: 14, top: 1 });
    }
  }
  /** Gardist: marschiert vom Schilderhaus auf den Weg, stemmt sich gegen die Glibber und sticht mit der Möhre zu */
  gardeDraw(sim, q, age, mark, g) {
    const F = this, S = sim.S; let v = F.nv.get(q.id); if (!v) F.nv.set(q.id, v = { hi: -9, dir: q.x > q.sx ? 1 : -1, ph: rnd() * 9 }); v.seen = mark; v.nr = q.nr % 3; v.o = q.o; v.spr = q.spr; v.X = q.x; v.Y = q.y; F.wn = 1;
    let x = q.x, y = q.y, f = 0, hop = 0, sq = 0, dreh = 1; const dt = F.now - v.hi;
    if (age < 20) { const u = age / 20; x = lerp(q.sx, x, u); y = lerp(q.sy, y, u); hop = abs(sin(age * 0.78)) * 11; f = floor(age / 3.4) % 2 ? 3 : 0; }
    else {
      if (!v.da) { v.da = 1; F.anim('staub', x, y + 5, F.hgt(x, y) + 5, 0.7, { fps: 16 }); } if (abs(q.vx) > 0.15) v.dir = q.vx > 0 ? 1 : -1;
      const t = sim.byT.get(q.o), s = t && sim.st.get(t.id), A = s && s.atk[q.ix], rem = A ? (t.cd[q.ix] || 0) / ((S.wir > S.time ? 1.8 : 1) * (t.bf > S.time ? t.bm : 1)) : 99;
      if (dt < 0.16) { f = 2; const l = sin(dt / 0.16 * PI) * 10; x += q.vx * l; y += q.vy * l; sq = -0.08; } else if (dt < 0.25) { f = 3; sq = 0.06; } else if (dt < 1.3 && rem < 4) { f = 1; sq = 0.1; } else sq = sin(F.bob * 5 + v.ph) * 0.022;
      if (v.rd && dt < 0.3) { f = 2; dreh = cos(dt / 0.3 * PI * 3); if (abs(dreh) < 0.15) dreh = 0.15; } // Wirbelangriff
      if (q.kr < q.mx * 0.35 && rnd() < g * 5) F.bit('wasser', x - v.dir * 8, y + 2, F.hgt(x, y) + 40, { vh: 70, vx: -v.dir * 40, s: 0.3, l: 0.4, vr: 0, r: 0 });
    }
    const gz = F.hgt(x, y), k = q.spr === 'goldgarde' ? 1.08 : 1; F.shots.put(F.shotImg(q.spr, v.nr * 4 + f, F.laufKleid(sim, q.o, 'garde')), x - CX, gz + 25 * k * (1 - sq) + hop, y - CY + 3, k * (1 + sq * 0.8), k * (1 - sq), v.dir * dreh, 0, 1, hop + 25 * k);
    if (q.kr < q.mx && age > 20) { const h = gz + 52 * k, u = max(0, q.kr / q.mx), X = x - CX, Z = y - CY; F.rib.strip([[X - 14, h, Z], [X + 14, h, Z]], () => 3.4, IR, IG, IB, 1); if (u > 0.02) F.rib.strip([[X - 12.6, h, Z], [X - 12.6 + 25.2 * u, h, Z]], () => 1.9, u > 0.35 ? 0.55 : 0.94, u > 0.35 ? 0.82 : 0.4, 0.33, 1); } // wie lange er noch durchhält
  }
  /** Schildwall: fünf Schilde wachsen quer über den Weg aus dem Boden */
  wallDraw(q, age, ende) {
    const F = this, im = F.shotImg('schild', 0), gz = F.hgt(q.x, q.y); for (let i = -2; i < 3; i++) { const u = clamp(age / 9 - abs(i) * 0.16, 0, 1), k = max(0.02, (u < 1 ? backOut(u) : 1) * clamp(ende / 10, 0, 1)), x = q.x - q.vy * i * 20 + q.vx * (i % 2 ? 4 : 0), y = q.y + q.vx * i * 20 + q.vy * (i % 2 ? 4 : 0); F.shots.put(im, x - CX, gz + 27 * k + abs(sin(F.bob * 9 + i * 1.7)) * 1.6, y - CY + 2, 1, k, 1, sin(F.bob * 7 + i) * 0.03, 1, 27 * k); }
  }
  /** Regenwolke: schwebt über dem Weg, darunter fallen Tropfen oder Flocken */
  wolkeDraw(q, v, x, y, a, g, gz, sp) {
    const F = this, u = q.fly > 0 ? clamp(1 - (q.fly - a) / 14, 0, 1) : 1, X = lerp(q.sx, x, u), Y = lerp(q.sy, y, u), eis = q.spr === 'eiswolke' || (q.fx && q.fx.frz), aus = clamp(q.l / 22, 0, 1), k = q.r / 46, s = k * 1.12 * (0.3 + 0.7 * u) * (0.55 + 0.45 * aus), H = gz + lerp(66, 76 + k * 6, u) + sin(F.bob * 1.6 + v.ph) * 3, bl = F.now - F.blz[0] < 0.13 && hypot(F.blz[1] - x, F.blz[2] - y) < 24;
    if (u === 1) {
      const n = F.q.particles ? clamp(floor(9 * k), 6, 16) : 5, o = F.decImg(eis ? 'eisnass' : 'nass'), rg = F.decImg('ring'), fl = eis && F.bitImg('flocke'), T0 = F.now * (eis ? 1.25 : 2.3); if (o) F.dec.put(o, x - CX, gz + 0.8, y - CY, q.r / 60, q.r / 60, 1, v.ph, aus, 0);
      if (sp || F.now > 0) for (let i = 0; i < n; i++) {
        const p = T0 + i * 0.377 + v.ph, c = floor(p), f = p - c, z1 = sin(i * 127.1 + c * 311.7) * 43758.5453, z2 = sin(i * 269.5 + c * 183.3) * 43758.5453, an = (z1 - floor(z1)) * P2, R = Math.sqrt(z2 - floor(z2)) * q.r * 0.9, dx = x - CX + cos(an) * R, dy = y - CY + sin(an) * R * 0.85, h = lerp(H - 12, gz + 2, f);
        if (fl && i % 2) F.over.put(fl, dx + sin(p * 5) * 5, h, dy, 0.42, 0.42, 1, p * 2, aus, 0); else { F.rib.strip([[dx + 5 * (1 - f), h + 15, dy], [dx + 5 * (1 - f) - 2, h, dy]], () => 2.3, 0.1, 0.22, 0.45, 0.75 * aus); F.rib.strip([[dx + 5 * (1 - f), h + 14, dy], [dx + 5 * (1 - f) - 2, h + 1, dy]], () => 1.25, 0.62, 0.86, 1, aus); }
        if (rg && f < 0.3 && c > 0) { const y1 = sin(i * 127.1 + (c - 1) * 311.7) * 43758.5453, y2 = sin(i * 269.5 + (c - 1) * 183.3) * 43758.5453, b1 = (y1 - floor(y1)) * P2, R1 = Math.sqrt(y2 - floor(y2)) * q.r * 0.9; F.dec.put(rg, x - CX + cos(b1) * R1, gz + 1.2, y - CY + sin(b1) * R1 * 0.85, 0.04 + f * 0.4, 0.03 + f * 0.26, 1, 0, (0.3 - f) * 2.6 * aus, 0); }
      }
    }
    if ((v.pr = (v.pr || 0) - 1) < 0) { v.pr = 24; let n = 0; for (const t of F.tv.values()) if (abs(t.x - x) < 62 && t.y > y - 20 && t.y - y < 96) { n = 1; break; } v.nah = n; } // vor einem Turm durchscheinend, damit er sichtbar bleibt
    F.over.put(F.shotImg(q.spr, floor(F.now * 4 + v.ph)), X - CX, H, Y - CY, s, s, 1, 0, (v.nah ? 0.6 : 0.95) * min(1, aus * 2), 0, 1, 1, 0.8, bl ? 0.7 : 0); v.px = x; v.py = y; v.spr = 0;
  }
  /** Brennglas: gebündeltes Sonnenlicht vom Glas zum Ziel, je heißer, desto breiter und weißer. Dazu die Riesenlupe der Fähigkeit */
  glutDraw(sim, a, g, sp) {
    const F = this, S = sim.S, up = F.stage.up;
    for (const t of S.tw) {
      const s = sim.st.get(t.id), v = F.tv.get(t.id); if (!s || !v) continue;
      if (S.phase === 'run' && t.sn <= S.time) s.atk.forEach((A, idx) => {
        const K = A.k === 'brenn' && t.fk['brenn' + idx]; if (!K) return;
        for (let i = 0; i < K.length && i < A.n; i++) {
          const w = K[i][0] && F.ev.get(K[i][0]); if (!w || w.seen !== F.tick || hypot(w.X - v.x, w.Y - v.y) > (A.rng || s.range) + 70) continue;
          v.gl = F.now + 0.1; if (!i && abs(w.X - v.x) > 9) v.dir = w.X > v.x ? 1 : -1;
          const m = F.muzzle(t, v); if (i === 1 && t.t === 'ameise') { m[0] = v.x - v.dir * 41 * HS; m[1] = v.y + up.z * 76 * HS + 2; m[2] = v.h + TOWERS.ameise.r * 0.38 + up.y * 76 * HS; } else if (i > 1) { m[0] += (i - 2.5) * 16; m[2] -= 24; }
          const q = min(1, K[i][1] / A.hmax), fl = 0.86 + 0.14 * sin(F.now * 34 + i * 2 + t.id), P = [[m[0] - CX, m[2], m[1] - CY], [w.X - CX, w.H, w.Y - CY]], W = (4 + q * 5) * fl;
          F.rib.strip([[P[0][0] - 34, P[0][1] + 150, P[0][2]], P[0]], z => 15 - z * 5, 1, 0.93, 0.6, 0.12 + q * 0.1); // Sonnenlicht fällt ins Glas
          F.rib.strip(P, z => lerp(12.5, W * 0.62, z) + 1.6, IR, IG, IB, 0.34); F.rib.strip(P, z => lerp(12.5, W * 0.62, z), 1, 0.72 - q * 0.22, 0.2, 0.5); F.rib.strip(P, z => lerp(8, W * 0.4, z), 1, 0.9, 0.5, 0.8); F.rib.strip(P, z => lerp(3.6, W * 0.2, z), 1, 1, 0.94, 1);
          const o = F.fxImg('hit', 1); if (o) { const z = (0.3 + q * 0.42) * fl; F.top.put(o, w.X - CX, w.H, w.Y - CY + 2, z, z, 1, F.now * 3, 1, 0, 1, 0.8, 0.3, 0.25); }
          if (sp && rnd() < g * (4 + q * 9)) F.anim(rnd() < 0.35 + q * 0.4 ? 'flammchen' : 'rauch', w.X + (rnd() - 0.5) * 18, w.Y + 3, w.H + rnd() * 10, 0.42 + q * 0.4, { fps: 13, vh: 46 });
        }
      });
      if (s.ab === 'brennfleck' && t.fin > S.time) { const f = (t.fin - S.time - a) / 150, o = F.decImg('brand', 1), im = F.shotImg('riesenlupe', 0), e = min(1, (1 - f) * 12, f * 14); F.wege(S.map).forEach(p => {
        const j = clamp(p.len * f / 4, 0, p.xs.length - 1.01), j0 = floor(j), x = lerp(p.xs[j0], p.xs[j0 + 1], j - j0), y = lerp(p.ys[j0], p.ys[j0 + 1], j - j0), h = F.hgt(x, y), z = (0.96 + 0.06 * sin(F.now * 26)) * e, L = [x - CX + 26, h + 176 + sin(F.now * 3) * 5, y - CY]; F.dec.put(o, x - CX, h + 1.4, y - CY, z, z, 1, F.now * 0.9, 1, 0);
        F.rib.strip([[L[0] + 60, L[1] + 330, L[2]], L], () => 34 * e, 1, 0.94, 0.62, 0.2); F.rib.strip([L, [x - CX, h + 4, y - CY]], q => lerp(38, 44, q) * e, 1, 0.8, 0.3, 0.3); F.rib.strip([L, [x - CX, h + 4, y - CY]], q => lerp(26, 24, q) * e, 1, 0.94, 0.6, 0.34); F.rib.strip([L, [x - CX, h + 4, y - CY]], q => lerp(12, 9, q) * e, 1, 1, 0.94, 0.6);
        F.top.put(im, L[0], L[1], L[2], e, e * 0.72, 1, 0.1 * sin(F.now * 2), 1, 0); if (sp && rnd() < g * 34) { const b = rnd() * P2, R = rnd() * 56; F.anim(rnd() < 0.7 ? 'flammchen' : 'rauch', x + cos(b) * R, y + sin(b) * R * 0.8, h + 8, 0.9, { fps: 11, vh: 40 }); } if (sp && rnd() < g * 7) F.decal('russ', x, y, 0.5, 2.4, { u: 3 });
      }); }
    }
  }
  rollDraw(sim, q, v, x, y, a, g, gz) {
    const F = this; let X = x, Y = y, h = gz + 10, sheep = q.roll === 2;
    if (q.fly > 0) { const u = clamp(1 - (q.fly - a) / 9, 0, 1); X = lerp(q.sx, q.x, u); Y = lerp(q.sy, q.y, u); let h0 = sheep ? 70 : 44; if (sheep) { const o = sim.byT.get(q.o), w = F.tv.get(q.o); if (o && w && o.t === 'schaf') { const m = F.muzzle(o, w); X += (m[0] - w.x) * (1 - u); Y += (m[1] - w.y) * (1 - u); h0 = m[2] - 8; } } /* startet aus der Schleuder, nicht aus der Mitte des Turms */ h = lerp(h0, gz + 10, u) + 4 * u * (1 - u) * (sheep ? 90 : 46); v.rr += g * 14; }
    else if (!sheep) v.rr += hypot(X - v.px, Y - v.py) / (10 * clamp(q.r / 20, 1, 1.5));
    if (q.spr === 'riesenkugel') { const k = q.r / 48, d = X - v.px; if (abs(d) > 0.3) v.fl = d > 0 ? 1 : -1; v.rg = (v.rg || 0) + hypot(X - v.px, Y - v.py) / q.r; const u = abs(sin(v.rg * 1.3)) * 6; F.shots.put(F.shotImg('riesenkugel', 0, F.laufKleid(sim, q.o, 'guertel')), X - CX, h + q.r - 8 + u, Y - CY + 2, k, k, v.fl || 1, -v.rg, 1, h + q.r - 8 + u - gz); if (rnd() < g * 26) F.anim('staub', X + (rnd() - 0.5) * 50, Y + 12, gz + 5, 0.9 + rnd() * 0.5, { fps: 14 }); if (rnd() < g * 12) F.bit('erde', X, Y, gz + 8, { vx: (rnd() - 0.5) * 220, vy: (rnd() - 0.5) * 140, vh: 200, s: 0.8 }); if (q.fly <= 0 && F.stage.shake < 4) F.shake(4); }
    else if (sheep) { const c = q.fly > 0 ? 0 : clamp((q.hp + q.v * a) / 62, 0, 1), up = q.fly > 0 ? 0 : 4 * c * (1 - c) * 44, ld = q.fly > 0 ? 0 : max(0, 1 - up / 14) * 0.22; const f = q.fly > 0 ? floor(F.now * 10) : up > 26 ? 2 : up < 8 ? 1 : 0, gr = q.spr === 'mammutschaf' ? 1.18 : 0.86, o = sim.byT.get(q.o), im = F.shotImg(gr > 1 && o && o.t === 'schaf' && o.b >= 2 ? 'mammutschafs' : q.spr, f, F.laufKleid(sim, q.o, 'schaf')), d = X - v.px; if (abs(d) > 0.2) v.fl = d > 0 ? 1 : -1; F.shots.put(im, X - CX, h + up + 8 + (gr - 0.86) * 26, Y - CY, gr * (1 + ld), gr * (1 - ld), v.fl || 1, q.fly > 0 ? F.now * 9 : 0, 1, h + up + 8 - gz); if (ld > 0.17 && !v.la) { v.la = 1; F.anim('staub', X, Y + 5, gz + 5, 0.9, { fps: 16 }); } else if (up > 20) v.la = 0; }
    else { const dx = X - v.px, dy = Y - v.py; if (hypot(dx, dy) > 0.3 && q.fly <= 0) v.an = atan2(dy, dx); if (v.an === undefined) { const o1 = {}, o2 = {}, P = sim.paths[q.p]; pathAt(P, q.d, o1); pathAt(P, q.d - 6, o2); v.an = atan2(o2.y - o1.y, o2.x - o1.x); } const an = v.an; this.qt.setFromEuler(this.eu.set(0, -an, 0)); const q2 = new T.Quaternion().setFromAxisAngle(this.v2.set(0, 0, 1), -v.rr); this.qt.multiply(q2); const dick = clamp(q.r / 20, 1, 1.5); F.logs.add(this.m4.compose(this.v1.set(X - CX, h + (dick - 1) * 10, Y - CY), this.qt, this.v2.set(dick, dick, 0.6 + dick * 0.4))); if (q.fly <= 0 && rnd() < g * 9) F.anim('staub', X - cos(an) * 12, Y - sin(an) * 12 + 4, gz + 3, 0.5, { fps: 15 }); if (q.fx && q.fx.fire) for (let i = 0; i < 3; i++) { const o = F.fxImg('flammchen', (floor(F.bob * 11) + i) % 4); if (o) F.over.put(o, X - CX - sin(an) * (i - 1) * 15, h + 16, Y - CY + cos(an) * (i - 1) * 15 + 6, 0.95, 0.95, 1, 0, 1, 0); } }
    v.px = X; v.py = Y; v.spr = 0;
  }
  trapsDraw(sim, a, g) {
    const F = this, S = sim.S, mark = F.tick; if (F.nv.size > S.tr.length + 30) for (const [k, v] of F.nv) if (v.seen < mark - 2) F.nv.delete(k);
    for (const q of S.tr) { const age = S.time + a - q.bt; if (q.web) { F.netzDraw(q, age, mark); continue; } if (q.gd) { F.gardeDraw(sim, q, age, mark, g); continue; } if (q.wl) { F.wallDraw(q, age, q.end - S.time - a); continue; } let x = q.x, y = q.y, h = F.hgt(x, y), s = (0.72 + 0.28 * q.ch / q.mx) * (q.bo ? 1.2 : 1);
      if (age < 10) { const u = age / 10; x = lerp(q.sx, q.x, u); y = lerp(q.sy, q.y, u); h = lerp(20, h, u) + 4 * u * (1 - u) * 80; F.inst(F.trap, x, h, y, u * 6, u * 4, 0, 0.55); } else { const u = clamp((age - 10) / 7, 0, 1); F.inst(F.trap, x, h, y, 0, q.id % 7, 0, s, null, s * (u < 1 ? backOut(u) : 1)); } }
    if (F.wn) { F.wn = 0; for (const [k, v] of F.nv) if (v.o) { if (v.seen < mark) { F.nv.delete(k); F.heimlauf(sim, v, v.X, v.Y); } else F.wn = 1; } } // Runde vorbei: Alle Gardisten gehen heim
  }

  /** Netz: fliegt als Wollknäuel hin, spannt sich zwischen zwei Nadeln auf und sackt durch, je mehr Glibber es gefangen hat */
  netzDraw(q, age, mark) {
    const F = this; let v = F.nv.get(q.id); if (!v) F.nv.set(q.id, v = { ch: q.ch, w: 0, an: -atan2(q.vy, q.vx) }); v.seen = mark; if (v.ch !== q.ch) { if (v.ch - q.ch < 9 && F.part.length < 260) F.spray('faden', q.x, q.y, 26, 2, 70, 100, { s: 0.55, l: 0.5 }); v.ch = q.ch; v.w = F.now + 0.5; }
    const gz = F.hgt(q.x, q.y); if (age < 10) { const u = age / 10, x = lerp(q.sx, q.x, u), y = lerp(q.sy, q.y, u); F.shots.put(F.shotImg('knaeuel', floor(F.now * 16)), x - CX, lerp(44, gz + 10, u) + 4 * u * (1 - u) * 90, y - CY, 1.1, 1.1, 1, 0, 1, 60); return; }
    const u = clamp((age - 10) / 8, 0, 1), k = q.r / 27, wo = max(0, v.w - F.now); F.inst(F.nets, q.x, gz, q.y, 0, v.an, (q.vy < -0.3 ? -0.62 : 0.62) + sin(F.now * 38) * wo * 0.3 + sin(F.bob * 1.8 + q.id) * 0.03, k, F.netzc[q.spr] || F.netzc.netz, k * (0.95 + 0.35 * q.ch / q.mx) * (u < 1 ? max(0.05, backOut(u)) : 1) * (1 + sin(F.now * 30) * wo * 0.16));
  }

  /** Zeitlupe rund um Oma Tick: ein großes Zifferblatt am Boden, das langsam rückwärts läuft */
  lupeDraw(t, s, S) {
    const F = this, R = s.range, w = -F.now * 0.45, gz = F.hgt(t.x, t.y) + 2, x = t.x - CX, y = t.y - CY; F.grd.hoop(x, gz, y, R, 1.5, 0, w, 0.7, 0.85, 1, 0.5);
    for (let i = 0; i < 12; i++) { const q = w * 0.3 + i * P2 / 12, a = i % 3 ? R - 9 : R - 18, X = t.x + cos(q) * R, Y = t.y + sin(q) * R, h = F.hgt(X, Y) + 2; F.grd.strip([[t.x + cos(q) * a - CX, h, t.y + sin(q) * a - CY], [X - CX, h, Y - CY]], () => i % 3 ? 1.2 : 2.2, 0.8, 0.9, 1, 0.6); }
    for (const [q, l, b] of [[w, 0.82, 1.5], [w / 12, 0.5, 2.4]]) F.grd.strip([[x + cos(q) * 34, gz, y + sin(q) * 34], [x + cos(q) * R * l, gz, y + sin(q) * R * l]], u => b * (1.2 - u * 0.6), 0.8, 0.9, 1, 0.42);
  }
  fxDraw(g, sp) {
    const F = this, W2 = CX, H2 = CY;
    // Schnappis Mäuler
    if (F.maul.length) { for (const m of F.maul) { let u = m.t, i = 0; while (i < 10 && u >= MAULT[i]) u -= MAULT[i++]; m.t += g; if (i > 9) { m.x0 = 1; continue; } const o = F.maulImg(i, m.sk), q = i === 4 ? 1.08 : 1; if (o) F.heroes.put(o, m.x - W2, F.hgt(m.x, m.y) + 1, m.y - H2 + 5, m.s * HS * q, m.s * HS * (2 - q), m.fl, 0, 1, 0, 1, 1, 1, 0); } if (F.maul.some(m => m.x0)) F.maul = F.maul.filter(m => !m.x0); }
    // Bodenbilder. u: 1 = Schockwelle (wächst, verblasst), 2 = Lache (ploppt auf, trocknet), 3 = Ruß
    for (const d of F.pud) { d.t += g; if (d.t < 0) continue; if (d.u === 1 && (d.k === 'welle' || d.k === 'ring')) { const u = d.t / d.l; if (u >= 1) { d.x0 = 1; continue; } const R = (d.s + d.gr * ease(u)) * 60, w = (d.k === 'ring' ? 2.6 : 6.5) * (1 - u) * min(1.8, 0.6 + d.gr * 0.24), h = F.hgt(d.x, d.y) + 1.3; F.grd.hoop(d.x - W2, h, d.y - H2, R, w + 2.2 * (1 - u), d.k === 'ring' ? 0 : 0.03, d.r + d.x, IR, IG, IB, 0.9 * (1 - u * u)); F.grd.hoop(d.x - W2, h + 0.2, d.y - H2, R, w, d.k === 'ring' ? 0 : 0.03, d.r + d.x, d.c ? d.c[0] : 1, d.c ? d.c[1] : 0.99, d.c ? d.c[2] : 0.94, 1 - u * u * u); continue; } const o = F.decImg(d.k); if (!o) continue; const u = d.t / d.l; if (u >= 1) { d.x0 = 1; continue; } let s = d.s, al = d.a; if (d.u === 1) { s = d.s + d.gr * ease(u); al *= 1 - u * u; } else { const p = min(1, d.t / 0.16); s *= p < 1 ? backOut(p) : 1; al *= u > 0.7 ? (1 - u) / 0.3 : 1; } F.dec.put(o, d.x - W2, F.hgt(d.x, d.y) + 0.9, d.y - H2, s, s, 1, d.r, al, 0); }
    if (F.pud.some(d => d.x0)) F.pud = F.pud.filter(d => !d.x0);
    // Bildfolgen
    let dead = 0; for (const p of F.fx) { p.t += g; if (p.t < 0) continue; const f = floor(p.t * p.fps) + p.k; if (p.vx || p.vy) { p.x += p.vx * g; p.y += p.vy * g; const q = Math.pow(0.03, g); p.vx *= q; p.vy *= q; } if (f >= p.n) { p.x0 = dead = 1; continue; } p.h += p.vh * g; const o = F.fxImg(p.set, f); if (o) (p.top ? F.top : F.over).put(o, p.x - W2, p.h, p.y - H2 + 3, p.s, p.s, p.fl, p.rot, 1, 0); }
    if (dead) F.fx = F.fx.filter(p => !p.x0);
    // Teilchen mit Schwerkraft; Glibbertropfen hinterlassen kleine Pfützen
    dead = 0; for (const p of F.part) { p.t += g; if (p.t >= p.l) { p.x0 = dead = 1; continue; } if (p.drag) { const q = Math.pow(0.5, g * p.drag * 2); p.vx *= q; p.vy *= q; p.vh *= q; } p.vh -= p.g * g; p.x += p.vx * g; p.y += p.vy * g; p.h += p.vh * g; p.r += p.vr * g; if (p.sway) p.x += sin(p.t * 9) * 0.5;
      const gz = F.hgt(p.x, p.y); if (p.h < gz + 2 && p.g > 0) { if (p.dec !== undefined && rnd() < 0.5) { F.decal('#' + p.dec + '.' + (rnd() < 0.5 ? 0 : 1), p.x, p.y, 0.16 + rnd() * 0.2, 2 + rnd() * 2, {}); p.x0 = dead = 1; continue; } p.h = gz + 2; p.vh *= -0.42; p.vx *= 0.6; p.vy *= 0.6; p.vr *= 0.5; if (p.dec !== undefined) { p.x0 = dead = 1; continue; } }
      const o = p.k === 'ei' ? F.shotImg('ei', 0) : F.bitImg(p.k === 'punkt' ? 'spore' : p.k); if (!o) continue; const al = p.t > p.l * 0.7 ? (p.l - p.t) / (p.l * 0.3) : 1, s = p.s * (0.4 + 0.6 * al), r = p.k[0] === '#' ? atan2(p.vh * 0.8 - p.vy * 0.6, p.vx) : p.r; F.over.put(o, p.x - W2, p.h, p.y - H2 + 2, s, s, 1, r, 1, 0); }
    if (dead) F.part = F.part.filter(p => !p.x0);
    // eingesaugte Glibber, fallende Nüsse, fliegende Fusionspartner
    dead = 0; for (const q of F.ghosts) { q.t += g; const u = max(0, q.t / q.l); if (u >= 1) { q.x0 = dead = 1; continue; } const e = q.spin ? u * u : u, x = lerp(q.x, q.x1, e), y = lerp(q.y, q.y1, e); let h = lerp(q.h0 === undefined ? 16 : q.h0, q.h1, q.fall ? u * u : e) + (q.arc || 0) * 4 * u * (1 - u), s = q.s || 1, o;
      if (q.bounce) { h = q.h1 + abs(sin(q.t * 5)) * 26; s *= u > 0.85 ? (1 - u) / 0.15 : 1; }
      if (q.lauf) { const x = lerp(q.x, q.x1, u), y = lerp(q.y, q.y1, u), z = F.hgt(x, y), hp = abs(sin(u * 14)) * 10, k = u > 0.85 ? (1 - u) / 0.15 : 1; F.shots.put(F.shotImg(q.lauf, q.c + (floor(q.t * 9) & 1 ? 3 : 0), q.sk), x - W2, z + 25 * k + hp, y - H2 + 3, k, k, q.x1 > q.x ? 1 : -1, 0, 1, hp + 25); continue; }
      if (q.g !== undefined) { o = F.glibImg(q.g, 'h'); s = ENEMIES[q.g].r * 2.45 / 80 * (1 - e * 0.75); } else if (q.hero) { const im = F.heroImg(q.hero, 0, 0, null, 'i0', 1, q.sk); s = HS * (1 - e * 0.6); F.air.put(im, x - W2, h, y - H2, s, s, 1, u * 9, 1, h, 1, 1, 0.9, u * 0.7); continue; } else if (q.shot) o = F.shotImg(q.shot, floor(q.t * 12)); else if (q.bit) o = F.bitImg(q.bit); else if (q.moon) { o = F.decImg('mond', 1); s = q.moon < 1 ? q.moon : 1.7; F.top.put(o, x - W2, h, y - H2, s, s, 1, 0, min(1, u * 5, (1 - u) * 5), 0); continue; }
      if (o) F.top.put(o, x - W2, h, y - H2, s, s * (q.flip ? -1 : 1), 1, q.spin ? u * 8 : q.shot ? 0 : 0, 1, 0); if (q.fall) F.dec.put(F.decImg('russ') || o, x - W2, F.hgt(x, y) + 1, y - H2, s * 0.25 * u, s * 0.25 * u, 1, 0, 0.8, 0); }
    if (dead) F.ghosts = F.ghosts.filter(p => !p.x0);
    // Strahlen
    dead = 0; for (const b of F.beam) { b.t += g; if (b.t >= b.l) { b.x0 = dead = 1; continue; } F.beamDraw(b); } if (dead) F.beam = F.beam.filter(b => !b.x0);
    // Goldzahlen
    dead = 0; for (const t of F.txt) { t.t += g || 0.016 * (sp ? 0 : 1); if (t.t >= t.l) { t.x0 = dead = 1; continue; } const u = t.t / t.l, p = min(1, t.t / 0.14), s = t.k * (p < 1 ? backOut(p) : 1) * (u > 0.8 ? (1 - u) / 0.2 : 1), hh = t.h + ease(u) * 34, im = [...t.s].map(c => F.charImg(c, t.col)); let w = 0; for (const i of im) w += i.w - 11; let cx = -w / 2; 
      im.forEach((i, j) => { const x = (cx + (i.w - 11) / 2) * s; F.top.put(i, t.x - W2 + x, hh, t.y - H2 + 30, s, s, 1, 0, 1, 0); cx += i.w - 11; }); }
    if (dead) F.txt = F.txt.filter(t => !t.x0);
    if (F.snow > F.now) for (let i = 0; i < 3; i++) if (rnd() < 0.7) F.bit(rnd() < 0.5 ? 'wolle' : 'eis', rnd() * CX * 2, rnd() * CY * 2, 260, { vh: -90 - rnd() * 60, vx: 30, g: 0, s: 0.45, l: 2.4 });
  }
  beamDraw(b) {
    const F = this, u = b.t / b.l, W2 = CX, H2 = CY, P = b.pts;
    if (b.spr === 'uhr') { // Zifferblatt klappt auf, die Zeiger rasen rückwärts
      const e = u < 0.18 ? backOut(u / 0.18) : u > 0.8 ? (1 - u) / 0.2 : 1, R = b.R * max(0.02, e), h = max(0, F.hgt(b.x, b.y)) + 2.5, x = b.x - W2, y = b.y - H2, w = -1.57 - ease(min(1, u * 1.15)) * P2 * (1.2 + b.st * 0.6), o = F.decImg('ziffer', 1), al = min(1, (1 - u) * 5);
      if (!b.s) { if (o) F.dec.put(o, x, h, y, R / 61, R / 61, 1, -u * 0.5, 0.8 * al, 0); } else { // Zeitschleife: nur Ring und Striche, damit man weiter alles sieht
        F.rib.hoop(x, h, y, R, 11, 0, 0, IR, IG, IB, 0.8 * al); F.rib.hoop(x, h, y, R, 6.5, 0, 0, 1, 0.83, 0.3, al); F.rib.hoop(x, h, y, R * 0.86, 2.4, 0, 0, 0.62, 0.8, 1, 0.8 * al);
        for (let k = 0; k < 12; k++) { const q = k * P2 / 12 - u * 0.5, m = k % 3 ? 0.9 : 0.84, p = [[x + cos(q) * R * m, h, y + sin(q) * R * m], [x + cos(q) * R * 0.97, h, y + sin(q) * R * 0.97]], z = k % 3 ? 5 : 9; F.rib.strip(p, () => z + 3, IR, IG, IB, al); F.rib.strip(p, () => z, 1, 0.91, 0.6, al); } }
      for (const [q, l, d] of b.s ? [[w, 0.74, 0.022], [w / 6 - 0.6, 0.46, 0.032]] : [[w, 0.74, 0.042], [w / 6 - 0.6, 0.46, 0.06]]) { const p = [[x - cos(q) * R * 0.1, h + 2, y - sin(q) * R * 0.1], [x + cos(q) * R * l, h + 2, y + sin(q) * R * l]]; F.rib.strip(p, t => R * d * (1.25 - t * 0.7) + 1.4, IR, IG, IB, al); F.rib.strip(p, t => R * d * (1.25 - t * 0.7), ...(l > 0.6 ? [0.88, 0.32, 0.36] : [0.3, 0.42, 0.72]), al); }
      for (let k = 0; k < 3; k++) { const q = w + 0.35 + k * 0.5, p = []; for (let j = 0; j <= 9; j++) { const c = q + j * 0.09; p.push([x + cos(c) * R * 0.82, h + 2, y + sin(c) * R * 0.82]); } F.rib.strip(p, t => (1 - t) * 4 * (1 - k * 0.25), 1, 1, 1, 0.55 * al * (1 - u)); }
      return;
    }
    if (b.spr === 'mecker') { // kurze, zackige Schallwellen. Das Echo (k) kommt vom Rand zurück
      if (u < 0) return; for (let k = 0; k < 3; k++) { const e = u * 1.4 - k * 0.17; if (e <= 0.02 || e >= 1) continue; const R = b.R * (b.k ? 1 - e * 0.94 : ease(e)), al = (1 - e * e) * min(1, e * 7), rund = b.half > 3, m = rund ? 64 : max(5, floor(b.half * 8)) * 2, h = lerp(b.h, F.hgt(b.x, b.y) + 18, b.k ? 1 - e : min(1, e * 1.4)), p = []; for (let j = 0; j <= m; j++) { const w = b.w + (j / m * 2 - 1) * (rund ? PI : b.half * 0.96), r = R * (1 + (j & 1 ? 0.035 : -0.035) * (rund ? 0.5 : 1)); p.push([b.x + cos(w) * r - W2, h, b.y + sin(w) * r - H2]); }
        const q = (b.s ? 7 : 4.4) * (0.6 + e * 0.6), br = t => (rund ? 1 : 0.3 + 0.7 * sin(t * PI)) * q, zug = p => { F.rib.strip(p, t => br(t) + 1.5, IR, IG, IB, 0.75 * al); F.rib.strip(p, br, ...(b.k ? [0.62, 0.86, 1] : [1, 0.8, 0.32]), al); F.rib.strip(p, t => br(t) * 0.36, 1, 1, 0.94, al); };
        if (!rund) { zug(p); continue; } let z = []; for (const o of p) if (abs(o[0]) < W2 + 90 && abs(o[2]) < H2 + 90) z.push(o); else { if (z.length > 1) zug(z); z = []; } if (z.length > 1) zug(z); } // was über den Rand hinausläuft, läge sonst hinter der Kamera
      return;
    }
    if (b.spr === 'gaehn') { // drei weiche Bögen laufen vom Maul weg
      for (let k = 0; k < 3; k++) { const e = u * 1.45 - k * 0.2; if (e <= 0.02 || e >= 1) continue; const R = b.R * ease(e), al = (1 - e) * min(1, e * 6), m = b.half > 3 ? 52 : max(14, floor(b.half * 17)), h = lerp(b.h, F.hgt(b.x, b.y) + 16, min(1, e * 1.5)), p = []; for (let j = 0; j <= m; j++) { const w = b.w + (j / m * 2 - 1) * b.half, r = R * (1 + 0.03 * sin(j / m * 2 * b.half * 7 + k * 2 + b.t * 9)); p.push([b.x + cos(w) * r - W2, h, b.y + sin(w) * r - H2]); }
        const zu = b.half > 3 ? 1 : 0, q = 4.6 * (0.6 + e * 0.7), br = t => (zu ? 1 : 0.25 + 0.75 * sin(t * PI)) * q; F.rib.strip(p, t => br(t) + 1.3, 0.2, 0.27, 0.52, 0.6 * al); F.rib.strip(p, br, 0.7, 0.86, 1, al); F.rib.strip(p, t => br(t) * 0.4, 1, 1, 1, al); }
      return;
    }
    for (let i = 0; i + 1 < P.length; i++) {
      const A = P[i], B = P[i + 1], L = hypot(B[0] - A[0], B[2] - A[2]), n = max(3, floor(L / 17)), q = [];
      if (b.spr === 'blitz' || b.spr === 'strom') { // dreimal neu gezackt, dann weg
        const k = floor(b.t / 0.05), rr = j => { const s = sin((j + 1) * 12.9898 + k * 78.233 + i * 37.7 + b.s) * 43758.5453; return s - floor(s) - 0.5; };
        for (let j = 0; j <= n; j++) { const t = j / n, m = j && j < n ? 1 : 0; q.push([lerp(A[0], B[0], t) - W2 + rr(j) * 26 * m, lerp(A[1], B[1], t) + 26 * t * (1 - t) + rr(j + 50) * 18 * m, lerp(A[2], B[2], t) - H2 + rr(j + 20) * 22 * m]); }
        const w = (1 - u * 0.6) * (1 - i * 0.05) * (b.k || 1), bl = b.spr === 'strom'; F.rib.strip(q, t => (7.5 - t * 2) * w, IR, IG, IB, 1); if (bl) F.rib.strip(q, t => (5 - t * 1.6) * w, 0.35, 0.8, 1, 1); else F.rib.strip(q, t => (5 - t * 1.6) * w, 1, 0.83, 0.3, 1); F.rib.strip(q, t => (2.2 - t * 0.6) * w, 1, 1, 0.94, 1);
      } else if (b.spr === 'hypno') { // wandernde Schlangenlinie
        const m = 26, e = min(1, u * 2.4), s0 = max(0, u * 2 - 1); for (let j = 0; j <= m; j++) { const t = s0 + (e - s0) * j / m, w = sin(t * 16 - b.t * 40) * 11 * sin(t * PI); q.push([lerp(A[0], B[0], t) - W2, lerp(A[1], B[1], t) + w, lerp(A[2], B[2], t) - H2]); }
        F.rib.strip(q, t => 5.4, IR, IG, IB, 1); F.rib.strip(q, t => 3.2, 0.85, 0.6, 1, 1); F.rib.strip(q, t => 1.2, 1, 0.92, 0.66, 1);
      } else if (b.spr === 'faust') { // Arm schnellt vor und federt zurück
        const e = u < 0.3 ? backOut(u / 0.3) : u < 0.5 ? 1 : 1 - (u - 0.5) * 2, x = lerp(A[0], B[0], e), y = lerp(A[2], B[2], e), h = lerp(A[1], B[1], e), m = 12, dir = B[0] < A[0] ? -1 : 1; for (let j = 0; j <= m; j++) { const t = j / m; q.push([lerp(A[0], x, t) - W2, lerp(A[1], h, t) + (j && j < m ? (j % 2 ? 4 : -4) : 0), lerp(A[2], y, t) - H2]); }
        F.rib.strip(q, () => 5.6, IR, IG, IB, 1); F.rib.strip(q, () => 3.2, 0.8, 0.54, 0.36, 1); F.top.put(F.shotImg('faust', 0), x - W2, h, y - H2 + 2, 1.15, 1.15, dir, atan2(-(B[2] - A[2]) * 0.8 + (B[1] - A[1]) * 0.6, abs(B[0] - A[0])) * dir * dir, 1, 0);
      } else if (b.spr === 'feder') { // Pfeilstrich mit heller Spitze
        const e = min(1, u * 3.2), s0 = clamp(u * 2.2 - 0.7, 0, 1), a = [], m = 8; for (let j = 0; j <= m; j++) { const t = s0 + (e - s0) * j / m; a.push([lerp(A[0], B[0], t) - W2, lerp(A[1], B[1], t), lerp(A[2], B[2], t) - H2]); } F.rib.strip(a, t => 0.6 + t * 4.4, IR, IG, IB, 1); F.rib.strip(a, t => t * 2.7, 1, 0.97, 0.88, 1);
      } else { for (let j = 0; j <= 6; j++) { const t = j / 6; q.push([lerp(A[0], B[0], t) - W2, lerp(A[1], B[1], t), lerp(A[2], B[2], t) - H2]); } const w = 1 - u; F.rib.strip(q, t => (4 + sin(t * PI) * 5) * w, IR, IG, IB, 1); F.rib.strip(q, t => (2 + sin(t * PI) * 4) * w, 0.62, 0.9, 1, 1); F.rib.strip(q, t => (0.6 + sin(t * PI) * 1.8) * w, 1, 1, 1, 1); }
    }
  }
  /** Platzhalter beim Setzen eines Turms: place = {t, x, y, ok, r, es} */
  /** Eingänge in Feldkoordinaten, dazu das Wegstück, auf dem die Pfeile laufen */
  torOrte() { const l = []; for (const p of this.tor) for (const d of [0, 64, 140]) { const k = min(p.k + (d >> 2), p.xs.length - 1); l.push(toField(p.xs[k], p.ys[k])); } return l; }
  /** Wo kommen die Glibber heraus? In der Bauphase laufen rote Pfeile vom Eingang los, über dem Weg steckt eine Nadel. In der Runde verblasst beides, vor jedem Schub leuchtet es noch einmal auf */
  torDraw(S, g) {
    const F = this, bau = S.phase === 'build'; if (!F.tore) return; F.torA = bau ? min(1, F.torA + g * 3) : max(0, F.torA - g * 0.45); const A = min(1, F.torA); if (A < 0.02) return;
    const n = 5, u = F.bob % 1, o = F.decImg('lauf', 1), na = F.bitImg('nadel');
    F.tor.forEach((p, j) => {
      const at = d => min(p.k + floor(d / 4), p.xs.length - 4);
      for (let i = 0; i < n; i++) {
        const q = i + u, k = at(10 + q * 46), x = p.xs[k], y = p.ys[k]; let doppelt = 0; for (let z = 0; z < j; z++) { const w = F.tor[z], m = min(w.k + k - p.k, w.xs.length - 1); if (hypot(w.xs[m] - x, w.ys[m] - y) < 18) doppelt = 1; } if (doppelt) continue; // zwei Wege aus demselben Tor
        F.dec.put(o, x - CX, F.hgt(x, y) + 1.4, y - CY, 0.42, 0.42, 1, atan2(-(p.xs[k + 3] - p.xs[max(0, k - 3)]), -(p.ys[k + 3] - p.ys[max(0, k - 3)])), A * min(1, q * 1.6, (n - q) * 0.8), 0);
      }
      if (na && !F.tor.slice(0, j).some(w => hypot(w.xs[w.k] - p.xs[p.k], w.ys[w.k] - p.ys[p.k]) < 40)) { const k = at(58), x = p.xs[k], y = p.ys[k]; F.over.put(na, x - CX, F.hgt(x, y) + 42 + 7 * abs(sin(F.bob * 2.6)), y - CY, 1.15, 1.15, 1, 0, A, 0); }
    });
  }
  /** Zitteraal beim Setzen: wohin würden die Leitungen führen? Gelb kreuzt den Weg, grau nicht */
  kabelVorschau(sim, p) {
    const F = this, Z = sim.__o || sim, k = p.x + ',' + p.y + ',' + Z.S.tw.length; if (F.kvk !== k) { F.kvk = k; F.kv = Z.kabel(p.von || 0, p.x, p.y).map(z => [z[0], ...toView(z[1].x, z[1].y)]); }
    const [x, y] = toView(p.x, p.y), h = F.hgt(x, y) + 40; for (const [quer, u, w] of F.kv) { const h1 = F.hgt(u, w) + 26, q = []; for (let i = 0; i <= 8; i++) { const t = i / 8; q.push([lerp(x, u, t) - CX, lerp(h, h1, t) - 40 * t * (1 - t), lerp(y, w, t) - CY]); } F.rib.strip(q, () => 3.4, IR, IG, IB, 0.8); F.rib.strip(q, () => 1.8, quer ? 1 : 0.72, quer ? 0.84 : 0.72, quer ? 0.24 : 0.76, 1); }
  }
  placeDraw(sim) {
    const F = this; let p = F.place; if (!p) { F.ring2.off(); return; } if (p.t === 'aal') F.kabelVorschau(sim, p); if (TURN) { const [x, y] = toView(p.x, p.y); p = { ...p, x, y }; }
    const h = F.hgt(p.x, p.y), im = F.heroImg(p.t, p.a || 0, p.b || 0, p.es || null, 'i' + floor(F.bob * 6.4 % idleN(p.t)), 1, F.kleid(p.von || 0, p.t)), bob = abs(sin(F.bob * 5)) * 5; F.ring2.set(p.x, p.y, h, p.r > 900 ? 40 : p.r, p.ok ? '#c8f7a0' : p.bald ? '#ffe08a' : '#ff6a6a'); // gelb: Platz ist da, nur das Gold fehlt noch
    F.top.n < 0; F.air.put(im, p.x - CX, h + 8 + bob, p.y - CY, HS, HS, p.x > CX ? -1 : 1, 0, 0.92, 8 + bob, 1, 0.25, 0.25, p.ok || p.bald ? 0 : 0.5);
  }
  /** Turm unter dem Finger: sucht am Fuß und auf Körperhöhe, danach unter den fliegenden */
  towerAt(sim, px, py, touch) { let b = 0, q = touch ? 46 : 36; for (const h of [8, 38, 66]) { const [x, y] = this.stage.pick(px, py, h); for (const t of sim.S.tw) { if (t.t === 'mini' || t.t === 'phoenix') continue; const d = hypot((t.x - x), (t.y - y) * 1.15) + h * 0.12; if (d < q) { q = d; b = t.id; } } }
    if (!b) for (const t of sim.S.tw) { const v = this.tv.get(t.id); if (!v || !v.air || t.t === 'mini' || t.t === 'phoenix') continue; const [x, y] = this.stage.pick(px, py, v.h + 34), [fx, fy] = toField(v.x, v.y), d = hypot(fx - x, fy - y); if (d < q) { q = d; b = t.id; } } // in der Luft, aber nur wenn darunter kein Turm steht
    return b; }
}
