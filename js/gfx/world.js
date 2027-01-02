// Baut eine Karte als aufgeklapptes Bilderbuch: Buch auf dem Tisch, ausgeschnittener Weg, Pappschichten, Kulissen.
import * as T from '../../vendor/three.js';
import { canvas, addGrain, rand, INK, PAPER } from '../art/ink.js';
import { MAPS, PATH_R } from '../data/maps.js';
import { TURN, FW, FH, CX, CY, paths, blocks } from './blick.js';
import { THEMES } from './themen.js';
import { paintGround, paintPath } from './boden.js';
import { paintSky, paintBack, paintCloth } from './kulisse.js';
import { face } from './deko.js';
import './deko2.js'; import './deko3.js'; import './deko4.js'; import './deko5.js';
import { hashStr } from '../sim/math.js';
import { STILL, MERK } from './merkbild.js';
import { Build, PROPS, toonMaterial, hullMaterial, mat, TIME } from './props.js';
import { backe } from './kuchen.js';
import { malDecke } from '../art/monate.js';
import { START } from '../data/vitrine.js';

const MARGIN = 40, DEEP = 11, CLEAR = 54;
let BW = 0, BH = 0; // Buchgröße, richtet sich nach Hoch- oder Querformat

const tex = (c, o = {}) => { const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; if (o.rep) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; };

/** Abstandsfeld: < 0 bedeutet ausgeschnitten (Weg, Lichtung, Wasser) */
class Field {
  constructor(key) {
    const C = this.C = 5; this.w = Math.ceil(BW / C) + 1; this.h = Math.ceil(BH / C) + 1;
    const a = this.path = new Float32Array(this.w * this.h).fill(99), wa = this.water = new Float32Array(this.w * this.h).fill(99);
    const put = (px, py, R) => {
      const q = 60, x0 = Math.max(0, Math.floor((px + MARGIN - R - q) / C)), x1 = Math.min(this.w - 1, Math.ceil((px + MARGIN + R + q) / C)), y0 = Math.max(0, Math.floor((py + MARGIN - R - q) / C)), y1 = Math.min(this.h - 1, Math.ceil((py + MARGIN + R + q) / C));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const dx = i * C - MARGIN - px, dy = j * C - MARGIN - py, d = Math.sqrt(dx * dx + dy * dy) - R, k = j * this.w + i; if (d < a[k]) a[k] = d; }
    };
    for (const p of paths(key)) { for (let i = 0; i < p.xs.length; i += 2) put(p.xs[i], p.ys[i], PATH_R); const l = p.xs.length - 1; put(p.xs[l], p.ys[l], CLEAR); }
    for (const b of blocks(key)) if (b[0] === 'water' || b[0] === 'lava') {
      const rx = b[3], ry = b[4] || b[3] * 0.8;
      for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const dx = (i * C - MARGIN - b[1]) / rx, dy = (j * C - MARGIN - b[2]) / ry, an = Math.atan2(dy, dx), d = (Math.sqrt(dx * dx + dy * dy) - 1 - 0.035 * Math.sin(an * 5 + b[1]) - 0.02 * Math.sin(an * 9)) * Math.min(rx, ry), k = j * this.w + i; if (d < wa[k]) wa[k] = d; }
    }
    for (let k = 0; k < a.length; k++) wa[k] = Math.max(wa[k], 13 - a[k]);
  }
  at(a, x, y) {
    const fx = Math.max(0, Math.min(this.w - 1.001, (x + MARGIN) / this.C)), fy = Math.max(0, Math.min(this.h - 1.001, (y + MARGIN) / this.C)), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, k = j * this.w + i;
    return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + this.w] * (1 - u) + a[k + this.w + 1] * u) * v;
  }
  /** Schnittkanten (Marching Squares): ruft seg(x0,y0,x1,y1,nx,ny) */
  contour(a, seg, lv = 0) {
    const C = this.C, w = this.w;
    for (let j = 0; j < this.h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const v = [a[j * w + i] - lv, a[j * w + i + 1] - lv, a[(j + 1) * w + i + 1] - lv, a[(j + 1) * w + i] - lv], P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
      for (let e = 0; e < 4; e++) { const p = v[e], q = v[(e + 1) % 4]; if ((p < 0) !== (q < 0)) { const t = p / (p - q); pts.push([(P[e][0] + (P[(e + 1) % 4][0] - P[e][0]) * t) * C - MARGIN, (P[e][1] + (P[(e + 1) % 4][1] - P[e][1]) * t) * C - MARGIN]); } }
      for (let e = 0; e + 1 < pts.length; e += 2) { let gx = (v[1] + v[2]) - (v[0] + v[3]), gy = (v[3] + v[2]) - (v[0] + v[1]); const l = Math.hypot(gx, gy) || 1; seg(pts[e][0], pts[e][1], pts[e + 1][0], pts[e + 1][1], -gx / l, -gy / l); }
    }
  }
}

function pagesTex() { const c = canvas(512, 32), x = c.getContext('2d'); x.fillStyle = '#f3e6c8'; x.fillRect(0, 0, 512, 32); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#cbb48c' : '#dcc9a2'; x.fillRect(0, 2 + i * 3.4, 512, 1.1); } return c; }
// Kommt die Landschaft aus dem Speicher (an), zeichnet das Wasser nur dort, wo ringsum Wasser ist: Die Uferlinie bleibt so geglättet, wie sie gemerkt wurde
const WATER_FS = `uniform sampler2D tiefe; uniform vec2 v; uniform vec2 g; uniform float an; float ab(ivec2 q, float x, float y){ return abs(texelFetch(tiefe, clamp(q + ivec2(int(x), int(y)), ivec2(0), ivec2(g)), 0).r - (gl_FragCoord.z + dFdx(gl_FragCoord.z) * x + dFdy(gl_FragCoord.z) * y)); }
uniform vec3 a; uniform vec3 b; uniform float uT; uniform float hot; varying vec2 p; varying float vD;
float n(vec2 q){ return sin(q.x*.045+uT*.7+sin(q.y*.06-uT*.5)*1.4)+sin(q.y*.07-uT*.6+sin(q.x*.05+uT*.3)*1.5); }
void main(){ if (an > .5) { ivec2 q = ivec2(floor(gl_FragCoord.xy) - v); float e = (abs(dFdx(gl_FragCoord.z)) + abs(dFdy(gl_FragCoord.z))) * 1.5 + 2e-7; if (max(max(ab(q,0.,0.), ab(q,1.,0.)), max(ab(q,-1.,0.), max(ab(q,0.,1.), ab(q,0.,-1.)))) > e) discard; }
  float w = n(p) + .5*n(p*1.9+40.); vec3 c = a; c = mix(c, mix(a,b,.45), step(.15,w)); c = mix(c, b, step(1.25,w)*(hot>.5?1.:.9)); float r = abs(w-2.05); c = mix(c, vec3(1.,.99,.93), (1.-step(.09,r))*(hot>.5?.2:.85)); gl_FragColor = vec4(c,1.); }`;
const WATER_VS = 'varying vec2 p; varying float vD; void main(){ p = position.xz; vD = 0.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }';

/** kleine Teile fürs Umland: n = Name aus props.js oder deko.js */
const KLEIN = { huetchenS: ['huetchenS', 1.05], helmS: ['helmS', 0.95], schaufelS: ['schaufelS', 1], flaschenpostS: ['flaschenpostS', 1.05], piratflaggeS: ['piratflaggeS', 1.2], ballS: ['ballS', 0.9], hantelS: ['hantelS', 1.05], trinkS: ['trinkS', 1.05], shroomS: ['shroom', 0.8], pumpkinS: ['pumpkin', 0.62], firS: ['fir', 1], caneS: ['cane', 0.9], rock: ['rock', 0.42], crystal: ['crystal', 0.62], parasol: ['parasol', 1.35], fence: ['fence', 1.05], busch: ['busch', 1.15], huhn: ['huhn', 1.1], sonnenblume: ['sonnenblume', 1.35], ballonS: ['ballonS', 1.2], fahne: ['fahne', 1.1], schneemann: ['schneemann', 1.25], sandburg: ['sandburg', 1.2], cupcake: ['cupcake', 1.15], laterneS: ['laterneS', 1.2], koralleS: ['koralleS', 1.25], wolkeS: ['wolkeS', 1.35], tulpeS: ['tulpeS', 1.3], klotzS: ['klotzS', 1.15], autoS: ['autoS', 1.15], kaktusS: ['kaktusS', 1.2], fassS: ['fassS', 1.05], bambusS: ['bambusS', 1.3], farnS: ['farnS', 1.15], eiS: ['eiS', 1.05], zuckerS: ['zuckerS', 0.95], beereS: ['beereS', 1.05], stiftS: ['stiftS', 1.25], papierS: ['papierS', 1.2], schildS: ['schildS', 1.2], geschenkS: ['geschenkS', 1.1], geistS: ['geistS', 1.25], kerzeS: ['kerzeS', 1.05], vogelS: ['vogelS', 1.05], topfS: ['topfS', 1.1], radS: ['radS', 1.25], schraubeS: ['schraubeS', 1.1], alienS: ['alienS', 1.1], kolbenS: ['kolbenS', 1.2], tropfenS: ['tropfenS', 1.05], rucksackS: ['rucksackS', 1.45], oellampeS: ['oellampeS', 1.2], zapfenS: ['zapfenS', 1.15], grasS: ['grasS', 1.2], erdmannS: ['erdmannS', 1.55], entchenS: ['entchenS', 1.3], blasenS: ['blasenS', 1.25], buersteS: ['buersteS', 1.15], noteS: ['noteS', 1.25], rasselS: ['rasselS', 1.15], glockeS: ['glockeS', 1.2], goldS: ['goldS', 1.2], tukanS: ['tukanS', 1.2], blattS: ['blattS', 1.3], edelweissS: ['edelweissS', 1.2], nussS: ['nussS', 1.15], kakaoS: ['kakaoS', 1.25], macaronS: ['macaronS', 1.15], eiszapfenS: ['eiszapfenS', 1.25], buchS: ['buchS', 1.25], leuchterS: ['leuchterS', 1.15], honigS: ['honigS', 1.15], wabeS: ['wabeS', 1.15], blubberS: ['blubberS', 1.3] };
const ROT = { leaf: [['#e0504a', '#ff8a76'], ['#e88a3a', '#ffc46a'], ['#d8587c', '#ff9fb8']] };

export function buildWorld(key, o = {}) {
  BW = FW + 2 * MARGIN; BH = FH + 2 * MARGIN; const th = { moos: THEMES[MAPS[key].theme].leaf[0].length ? THEMES[MAPS[key].theme].leaf[0] : ['#5cbf45', '#a5ea74'], ...THEMES[MAPS[key].theme] }, B0 = blocks(key), F = new Field(key), r = rand(hashStr(key)), G = new T.Group(), disp = [];
  const own = x => { disp.push(x); return x; };
  const mesh = (g, m, op = {}) => { const q = new T.Mesh(own(g), own(m)); q.castShadow = !!op.cast; q.receiveShadow = op.receive !== false; q.renderOrder = op.order || 0; G.add(q); return q; };
  // Fester Boden, Schicht für Schicht von vorn nach hinten: So rechnet die Grafikkarte Licht und Schatten nur für das aus, was man sieht.
  // Alles Unbewegte liegt auf der Ebene STILL und kommt meist fertig aus dem Speicher (merkbild.js). m1 ist der Notweg für Grafikkarten,
  // die das nicht können: Der Boden holt seine Bildpunkte dann aus einem gemerkten Bild, statt sie neu zu beleuchten (m0).
  const still = q => { q.layers.set(STILL); return q; };
  const bild = { value: null }, fest = [], fix = (q, ord, map) => { q.renderOrder = ord; still(q).layers.enable(1); fest.push({ q, m0: q.material, m1: own(new T.ShaderMaterial({ side: q.material.side, uniforms: { bild, map: { value: map || null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; }', fragmentShader: `uniform sampler2D bild; ${map ? 'uniform sampler2D map; varying vec2 vUv; ' : ''}void main(){ ${map ? 'if (texture2D(map, vUv).a <= .5) discard; ' : ''}gl_FragColor = vec4(texelFetch(bild, ivec2(gl_FragCoord.xy), 0).rgb, 1.); }` })) }); return q; };
  const flat = (y, w = BW, h = BH) => { const g = new T.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };

  // Tischdecke, Buchdeckel, Seitenblock
  const ct = own(tex(paintCloth(th.tuch), { rep: 1 })); ct.repeat.set(34, 34); const tb = mesh(flat(-46, 7000, 7000), new T.MeshLambertMaterial({ map: ct })); tb.position.z = -200; fix(tb, 9);
  const bb = new Build(1);
  bb.add(new T.BoxGeometry(BW + 40, 9, BH + 44), mat(0, -41, 4), new T.Color(th.tuch).multiplyScalar(0.86).getStyle(), { hull: 1.4 }); fix(mesh(bb.geometry(), toonMaterial(), { cast: 1 }), 8); fix(mesh(bb.geometry(), hullMaterial(2.2), { receive: false }), 8.5);
  const pt = own(tex(pagesTex(), { rep: 1 })), pm = own(new T.MeshLambertMaterial({ map: pt })); { const h = 26, q = new T.Mesh(own(new T.BoxGeometry(BW + 10, h, BH + 10)), pm); q.position.set(0, -DEEP - h / 2 - 0.4, 0); q.castShadow = q.receiveShadow = true; G.add(q); fix(q, 7); }

  // Wegebene und Wiese mit Ausschnitt
  fix(mesh(flat(-DEEP), new T.MeshLambertMaterial({ map: own(tex(paintPath(key, th, BW, BH, MARGIN))) })), 4);
  const gt = own(tex(paintGround(key, th, F, BW, BH, MARGIN, CLEAR))); const gm = new T.MeshLambertMaterial({ map: gt, alphaTest: 0.5 }); gm.alphaToCoverage = true; gm.shadowSide = T.DoubleSide; fix(mesh(flat(0), gm, { cast: 1 }), 1, gt);
  // Schnittkanten der Pappe
  const wp = [], wn = [], wc = [], wi = []; const c0 = new T.Color(PAPER), c1 = new T.Color(th.path[1]).lerp(new T.Color('#c8a878'), 0.3), ci = new T.Color(INK);
  const wall = (x0, y0, x1, y1, nx, ny) => { const b = wp.length / 3; for (const [X, Y] of [[x0, y0], [x1, y1]]) for (const [h, c] of [[-0.15, ci], [-1.3, ci], [-1.3, c0], [-DEEP * 0.55, c0], [-DEEP * 0.55, c1], [-DEEP - 0.5, c1]]) { wp.push(X - CX, h, Y - CY); wn.push(nx, 0, ny); { const L = 0.72 + 0.28 * Math.max(0, nx * -0.6 + ny * 0.7); wc.push(c.r * L, c.g * L, c.b * L * 1.04); } } for (let k = 0; k < 6; k += 2) wi.push(b + k, b + k + 1, b + 6 + k, b + 6 + k, b + k + 1, b + 7 + k); };
  F.contour(F.path, wall, 0.9); F.contour(F.water, wall, 0.9);
  const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(new Float32Array(wp), 3)); wg.setAttribute('normal', new T.BufferAttribute(new Float32Array(wn), 3)); wg.setAttribute('color', new T.BufferAttribute(new Float32Array(wc), 3)); wg.setIndex(wi); fix(mesh(wg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), { receive: false }), 2);

  // Wasser / Lava
  const wet = B0.filter(b => b[0] === 'water' || b[0] === 'lava'); let wasser = null;
  if (wet.length) {
    const p = [], C = F.C, st = 2; for (let j = 0; j < F.h - 1; j += st) for (let i = 0; i < F.w - 1; i += st) { let q = 99, l = -99; for (const [a, c] of [[0, 0], [st, 0], [0, st], [st, st]]) { const k = Math.min(F.h - 1, j + c) * F.w + Math.min(F.w - 1, i + a); q = Math.min(q, F.water[k]); l = Math.max(l, F.path[k]); } if (q > 1 || l < 4) continue;
      const x0 = i * C - BW / 2, z0 = j * C - BH / 2, x1 = Math.min(BW / 2, x0 + C * st), z1 = Math.min(BH / 2, z0 + C * st), y = -DEEP * 0.62; p.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0); }
    const g = own(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3));
    const wa = new T.Mesh(g, own(wasser = new T.ShaderMaterial({ polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { tiefe: MERK.tiefe, v: MERK.v, g: MERK.g, an: MERK.an, a: { value: new T.Color(th.water[0]) }, b: { value: new T.Color(th.water[1]) }, uT: TIME, hot: { value: th.lava ? 1 : 0 } }, vertexShader: WATER_VS, fragmentShader: WATER_FS }))); wa.renderOrder = 3; wa.layers.enable(1); wa.layers.enable(STILL); G.add(wa); // auch im gemerkten Bild, damit die Uferkante mit Wasser verläuft
  }

  // Modelle
  const B = new Build(hashStr(key)), PR = PROPS; B.spins = [];
  const small = (n, x, y, z, s) => { const [m, k] = KLEIN[n] || [n, 1], up = n === 'wolkeS' ? s * 0.1 : 0; PR[m](B, x, y + up, z, s * k, n === 'shroomS' && !th.dark ? { ...th, ...ROT } : th); };
  // flacher Hügel unter Bäumen und Felsen
  const shade = (c, k) => new T.Color(c).multiplyScalar(k).getStyle();
  const mound = (cx, cy, R, h, seed) => { const q = rand(seed), sh = new T.Shape(), n = 26, f = [q() * 6, q() * 6], k = i => R * (1 + 0.07 * Math.sin(i / n * 18.85 + f[0]) + 0.04 * Math.sin(i / n * 31.4 + f[1])); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k(i % n), Math.sin(a) * k(i % n) * 0.82); } const g = new T.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); B.add(g, mat(cx, h, cy), th.g[2], { hull: 0 });
    const p = [], nn = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, X = Math.cos(a) * k(i % n), Z = -Math.sin(a) * k(i % n) * 0.82; p.push(X * 1.05, 0, Z * 1.05, X, h, Z); nn.push(Math.cos(a), 0, -Math.sin(a), Math.cos(a), 0, -Math.sin(a)); if (i < n) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); } const s = new T.BufferGeometry(); s.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); s.setAttribute('normal', new T.BufferAttribute(new Float32Array(nn), 3)); s.setIndex(ix); B.add(s, mat(cx, 0, cy), shade(th.g[1], 0.82), { top: shade(th.g[1], 0.96), hull: 0.7 }); };
  let trees = 0, rocks = 0;
  B0.forEach((b, i) => {
    const x = b[1] - CX, z = b[2] - CY, R = b[3], n = b[0];
    if (n === 'water' || n === 'lava') { if (th.lily) for (let k = 0; k < 11; k++) { const a = r() * 6.28, q = 0.35 + r() * 0.5, X = b[1] + Math.cos(a) * b[3] * q, Y = b[2] + Math.sin(a) * b[4] * q; if (F.at(F.path, X, Y) > 26) PR.lily(B, X - CX, -DEEP * 0.62 + 1, Y - CY, 9 + r() * 7); } return; }
    if (n === 'log') { PR.log(B, x, 0, z, R * 0.9); return; }
    if (n === 'krater') { PR.krater(B, x, 5, z, R); return; }
    if (n !== 'beet' && n !== 'karussell') mound(x, z, R * 1.04, 6, i + 3); const y = 6;
    if (n === 'rock') { PR.rock(B, x, y, z, R * 0.8, th); if (th.dark || th.lava) PR.crystal(B, x + R * 0.66, y - 2, z + R * 0.3, R * 0.42, th); if (rocks++ % 3 !== 2) face(B, x, y + R * 0.3, z, R * 0.74, { zu: rocks % 3 === 1 }); return; }
    if (n !== 'tree') { PR[n](B, x, y, z, R, th); return; }
    const t = th.tree[trees % th.tree.length], s = R * 1.5, big = trees++ % 2 === 0;
    if (t === 'pumpkin') { PR.pumpkin(B, x - 4, y, z, R * 0.82); if (big) face(B, x - 4, y + R * 0.44, z, R * 0.84, { wange: '#ffd06a' }); PR.pumpkin(B, x + R * 0.76, y - 4, z + R * 0.4, R * 0.4); }
    else if (t === 'shroom') { PR.shroom(B, x, y, z, s * 1.05, th); if (big) face(B, x, y + s * 0.86, z + s * 0.03, s * 0.64, { k: 0.86 }); PR.shroom(B, x + R * 0.74, y - 4, z + R * 0.4, s * 0.44, th); }
    else if (t === 'tree' || t === 'blueten') { PR[t](B, x, y, z, s * 0.86, th); if (big) face(B, x, y + s * 0.86 * 1.02, z + s * 0.05, s * 0.86 * 0.62, { k: 0.95, sway: 0.6 }); }
    else PR[t](B, x, y, z, s * ({ palm: 0.95, fir: 0.94, zuckertanne: 0.9, cane: 0.82, lutscher: 0.72, koralle: 0.86, fahne: 0.9, watte: 0.78, weide: 0.86, farnbaum: 0.94, bambusrohr: 0.8, spukbaum: 0.88, lichttanne: 0.94, bauklotz: 0.66, stift: 0.72, saft: 0.6, ei: 0.6, schornstein: 0.68, kuckuck: 0.7, planet: 0.66, radar: 0.72, kolben: 0.72, akazie: 0.86, shampoo: 0.62, trommel: 0.66, metronom: 0.66, urwald: 0.92, buchturm: 0.6, globus: 0.56, sonnenblume: 0.8 }[t] || 0.82), th);
  });
  // lose Dekoration in kleinen Grüppchen, mit Abstand zum Weg
  const spots = [], ok = (X, Y, d) => X > 14 && X < FW - 14 && Y > 24 && Y < FH - 14 && F.at(F.path, X, Y) > d && F.at(F.water, X, Y) > d - 2 && !B0.some(b => Math.hypot(X - b[1], (Y - b[2]) * 1.1) < b[3] + d + 2);
  for (let t = 0, made = 0; made < 27 && t < 900; t++) { const X = 24 + r() * (FW - 48), Y = 30 + r() * (FH - 54); if (!ok(X, Y, 18) || spots.some(s => Math.hypot(X - s[0], Y - s[1]) < 84)) continue; spots.push([X, Y]); made++; const a = Math.floor(r() * th.deco.length), n = 2 + Math.floor(r() * 2); for (let k = 0; k < n; k++) { const t2 = k * 2.3 + r(), q = k ? 22 + r() * 7 : 0, X1 = X + Math.cos(t2) * q, Y1 = Y + Math.sin(t2) * q * 0.8; const q2 = th.deco[(a + k) % th.deco.length]; if (ok(X1, Y1, q2 === 'parasol' ? 34 : q2 === 'ballonS' || q2 === 'laterneS' || q2 === 'fahne' ? 22 : 14)) small(q2, X1 - CX, 0, Y1 - CY, (k ? 12 : 16) + r() * 4); } }
  // Bepflanzung rund um das Feld, damit der Rand nicht kahl wirkt
  { const set = (X, Y, k, s) => { if (F.at(F.path, X, Y) > 34 && F.at(F.water, X, Y) > 12) small(th.hedge[k % th.hedge.length], X - CX, 0, Y - CY, s); }; let k = 0;
    for (let X = -20; X < FW + 24; X += 40 + r() * 10) set(X, -24 + r() * 8, k++, 20 + r() * 6);
    for (let Y = 26; Y < FH + 10; Y += 48 + r() * 14) { set(-23 + r() * 6, Y, k++, 17 + r() * 5); set(FW + 21 - r() * 6, Y + 14, k++, 17 + r() * 5); }
    for (let X = 10; X < FW; X += 58 + r() * 30) { const n = th.hedge[k++ % th.hedge.length]; if (F.at(F.path, X, FH + 24) > 30 && F.at(F.water, X, FH + 24) > 12) small(n === 'sonnenblume' || n === 'fence' || n === 'fahne' ? 'blumen' : n, X - CX, 0, FH + 24 - CY, 13 + r() * 4); } }
  // Höhlentore
  const gates = []; for (const p of paths(key)) { let k = 0; while (k < p.xs.length - 8 && (p.xs[k] < -14 || p.xs[k] > FW + 14 || p.ys[k] < -14 || p.ys[k] > FH + 14)) k++; if (gates.some(q => Math.hypot(q[0] - p.xs[k], q[1] - p.ys[k]) < 30)) continue; gates.push([p.xs[k], p.ys[k]]); const dx = p.xs[k + 6] - p.xs[k], dy = p.ys[k + 6] - p.ys[k], l = Math.hypot(dx, dy) || 1; PR.gate(B, p.xs[k] - CX, -DEEP, p.ys[k] - CY, dx / l, dy / l, th);
    if (paths(key).indexOf(p) >= (o.auf || 9)) { let i = k; while (i < p.xs.length - 9 && Math.hypot(p.xs[i] - p.xs[k], p.ys[i] - p.ys[k]) < 78) i++; const u = p.xs[i + 6] - p.xs[i], v = p.ys[i + 6] - p.ys[i], m = Math.hypot(u, v) || 1; PR.schranke(B, p.xs[i] - CX, -DEEP, p.ys[i] - CY, u / m, v / m); } } // gesperrter Eingang
  const tm = own(toonMaterial()), hm = own(hullMaterial(1.2)), geo = own(B.geometry()); // Laub und Gras wiegen sich und werden jedes Bild gezeichnet, der große Rest steht still
  for (const wind of [0, 1]) for (const k of [0, 1]) { const g = B.teil(geo, wind, k); if (!g) continue; const q = new T.Mesh(own(g), k ? hm : tm); if (!k) q.castShadow = q.receiveShadow = true; if (!wind) still(q); G.add(q); }
  // Drehendes: Windmühle, Karussell
  const spin = B.spins.map(q => { const b = new Build(4), w = new T.Group(); q.make(b); const g = own(b.geometry()), a = new T.Mesh(g, tm); a.receiveShadow = true; const n = new T.Group(); n.add(a, new T.Mesh(own(b.outline(g)), hm)); w.add(n); w.position.set(q.x, q.y, q.z); if (q.tilt) w.rotation.x = q.tilt; G.add(w); return [n, q.axis || 'z', q.v]; });

  // Picknickdecke und Kuchen
  const P0 = paths(key)[0], ex = P0.xs[P0.xs.length - 1] - CX, ez = P0.ys[P0.ys.length - 1] - CY;
  const bg = new T.PlaneGeometry(92, 92, 10, 10); bg.rotateX(-Math.PI / 2); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 1.2 + 1.3 * Math.sin(p.getX(i) * 0.14) * Math.cos(p.getZ(i) * 0.12)); bg.computeVertexNormals(); } const bl = mesh(bg, new T.MeshLambertMaterial()); bl.position.set(ex, -DEEP + 0.6, ez); bl.rotation.y = 0.5; fix(bl, 0.5); const blM = bl.material; let deN = '';
  /** k = welche Decke aus der Vitrine */
  const setDecke = (k = 'rot') => { if (k === deN) return false; deN = k; if (blM.map) blM.map.dispose(); blM.map = tex(malDecke(k)); blM.needsUpdate = true; return true; }; setDecke(o.decke);
  const ck = new T.Group(); G.add(ck); let ckN = '', ckG = null, ckU = null;
  /** f = Anteil, der vom Kuchen noch da ist, k = welcher Kuchen aus der Vitrine */
  const setCake = (f, k = START) => { const n = f >= 1 ? 8 : f <= 0 ? 0 : Math.max(1, Math.min(7, Math.ceil(f * 8))); if (n + k === ckN) return false; ckN = n + k; while (ck.children.length) ck.remove(ck.children[0]); if (ckG) { ckG.dispose(); ckU.dispose(); } const b = new Build(2); backe(b, k, ex, -DEEP + 2, ez, n); ckG = b.geometry(); const a = still(new T.Mesh(ckG, tm)); a.castShadow = true; a.receiveShadow = true; ck.add(a); ck.add(still(new T.Mesh(ckU = b.outline(ckG), hm))); return true; };
  setCake(1, o.kuchen);

  // Kulissen am hinteren Buchrand: erst der Himmel, davor drei Hügelreihen. Breiter als das Buch, damit oben kein Tisch zu sehen ist
  if (!o.noBack) {
    const w = BW + 620, gr = mesh(flat(-27, w, 190), new T.MeshLambertMaterial({ color: th.back[1] })); gr.position.z = -BH / 2 - 101; fix(gr, 5);
    const sky = mesh(new T.PlaneGeometry(w, 620), new T.MeshBasicMaterial({ map: own(tex(paintSky(th, r, w, 620))), side: T.DoubleSide }), { receive: false }); sky.position.set(0, 620 / 2 - 44, -BH / 2 - 150); fix(sky, 6);
    for (let i = 0; i < 3; i++) { const g = new T.PlaneGeometry(w, 210), m = new T.MeshBasicMaterial({ map: own(tex(paintBack(th, i, r, w, 210))), alphaTest: 0.5, side: T.DoubleSide }); m.alphaToCoverage = true; const q = mesh(g, m, { receive: false }); q.position.set(0, 210 / 2 - 30, -BH / 2 - 12 - (2 - i) * 46); fix(q, 4.8 - i * 0.2, m.map); }
  }

  const height = (x, y) => { const d = F.at(F.path, x, y); if (F.at(F.water, x, y) < 0) return -DEEP * 0.5; return d >= 1 ? 0 : d <= -4 ? -DEEP : -DEEP * (1 - (d + 4) / 5); };
  return { group: G, key, turn: TURN, auf: o.auf, th, wet, height, setCake, setDecke, bild, merk(an) { for (const f of fest) f.q.material = an ? f.m1 : f.m0; }, /** Wasser über der gemerkten Wasserfläche einen Hauch nach vorn */ flut(an) { if (wasser) wasser.polygonOffset = !!an; }, end: [ex, ez], field: F, tick(t) { for (const [n, a, v] of spin) n.rotation[a] = t * v; }, dispose() { for (const d of disp) d.dispose(); blM.map.dispose(); if (ckG) { ckG.dispose(); ckU.dispose(); } } };
}
