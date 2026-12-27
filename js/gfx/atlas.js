// Zeichnet Figuren einmalig als "Pappaufsteller" (mit hellem Schnittrand) in eine Textur.
import * as T from '../../vendor/three.js';
import { Pen, canvas, addGrain, PAPER } from '../art/ink.js';
import { Maler, filz, TINTE } from '../art/maler.js';
/** Papierstruktur über das Gezeichnete; s = Bildpunkte je Einheit, damit die Flecken auf jeder Größe gleich groß wirken */
const addFilz = (x, w, h, s, a, X, Y) => { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; const p = x.createPattern(filz(), 'repeat'), k = Math.max(0.5, s / 3); p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0])); x.fillStyle = p; x.fillRect(X, Y, w, h); x.restore(); };
const stift = (x, seed, o) => new (o && o.alt ? Pen : Maler)(x, seed, o);

/** Zeichnet fn in eine Leinwand w×h (Kunst-Einheiten) bei Maßstab s und legt einen Papierrand an */
export function cutout(w, h, ox, oy, s, fn, seed = 1, border = 2.6, o = {}) {
  const W = Math.ceil(w * s), H = Math.ceil(h * s), rd = o.read ? { willReadFrequently: true } : undefined, a = canvas(W, H), x = a.getContext('2d', rd);
  x.setTransform(s, 0, 0, s, ox * s, oy * s);
  fn(new Pen(x, seed, o));
  x.setTransform(1, 0, 0, 1, 0, 0);
  if (o.grain !== 0) addGrain(x, W, H, o.grain || 0.7);
  if (!border) return a;
  const m = canvas(W, H), y = m.getContext('2d', rd), b = border * s;
  for (let i = 0; i < 14; i++) y.drawImage(a, Math.cos(i / 14 * 6.283) * b, Math.sin(i / 14 * 6.283) * b);
  y.globalCompositeOperation = 'source-in'; y.fillStyle = o.border || PAPER; y.fillRect(0, 0, W, H);
  y.globalCompositeOperation = 'source-over'; y.drawImage(a, 0, 0);
  return m;
}

/** Zeichnet fn auf eine große Fläche, schneidet den leeren Rand weg und passt das Ergebnis in ein Fach sw×sh ein.
 *  o.grow: stößt die Figur an den Rand (hohe Hüte, ausgestreckte Arme), wird sie mit so viel mehr Platz auf dieser Seite noch einmal gezeichnet.
 *  o.saum: so viel kräftiger ist die Kontur außen herum (wie bei den gemalten Figuren); o.alt: mit dem alten Pinsel (Glibber)
 *  Ergebnis: {cv, w, h} Größe in Kunst-Einheiten, {ox, oy} Ursprung als Anteil (von links / von unten) */
export function piece(fn, box, s, sw, sh, seed, border, o) {
  const [w, h, X, Y] = box, W = Math.ceil(w * s), H = Math.ceil(h * s), a = canvas(W, H), x = a.getContext('2d', { willReadFrequently: true });
  x.setTransform(s, 0, 0, s, X * s, Y * s); fn(stift(x, seed, { masz: s, ...o })); x.setTransform(1, 0, 0, 1, 0, 0);
  const d = x.getImageData(0, 0, W, H).data, S = ((o && o.saum) || 0) * s, b = border * s + S, B = Math.ceil(b); let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0; y < H; y++) for (let q = 0, i = y * W * 4 + 3; q < W; q++, i += 4) if (d[i] > 8) { if (q < x0) x0 = q; if (q > x1) x1 = q; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (o && o.grow && x1 >= x0) { const q = o.grow, l = x0 > B ? 0 : q, t = y0 > B ? 0 : q, r = x1 < W - 1 - B ? 0 : q, u = y1 < H - 1 - B ? 0 : q; if (l + t + r + u) return piece(fn, [w + l + r, h + t + u, X + l, Y + t], s, sw, sh, seed, border, { ...o, grow: 0 }); }
  if (x1 < x0) { x0 = y0 = 0; x1 = y1 = 1; }
  x0 = Math.max(0, x0 - 1 - B); y0 = Math.max(0, y0 - 1 - B); x1 = Math.min(W, x1 + 2 + B); y1 = Math.min(H, y1 + 2 + B);
  // Körnung und Papierrand nur noch auf dem Ausschnitt, der auch gebraucht wird: das spart den größten Teil der Arbeit
  const bw = x1 - x0, bh = y1 - y0, P = 2, k = Math.min(1, (sw - P * 2) / bw, (sh - P * 2) / bh), cw = Math.ceil(bw * k), ch = Math.ceil(bh * k), cv = canvas(cw + P * 2, ch + P * 2), y = cv.getContext('2d', { willReadFrequently: true });
  const leg = (dx, dy) => y.drawImage(a, x0, y0, bw, bh, P + dx * k, P + dy * k, cw, ch);
  if (border) { const n = b < 4 ? 8 : 12; for (let i = 0; i < n; i++) leg(Math.cos(i / n * 6.283) * b, Math.sin(i / n * 6.283) * b); y.globalCompositeOperation = 'source-in'; y.fillStyle = (o && o.border) || PAPER; y.fillRect(0, 0, cv.width, cv.height); y.globalCompositeOperation = 'source-over'; }
  if (!o || o.grain !== 0) { if (o && o.alt) addGrain(x, bw, bh, o.grain || 0.7, x0, y0); else addFilz(x, bw, bh, s, (o && o.grain) || 1, x0, y0); }
  if (S) { const q = canvas(cv.width, cv.height), z = q.getContext('2d'); for (let i = 0; i < 8; i++) z.drawImage(a, x0, y0, bw, bh, P + Math.cos(i / 8 * 6.283) * S * k, P + Math.sin(i / 8 * 6.283) * S * k, cw, ch); z.globalCompositeOperation = 'source-in'; z.fillStyle = TINTE; z.fillRect(0, 0, q.width, q.height); y.drawImage(q, 0, 0); }
  leg(0, 0);
  const e = P / k; // durchsichtiger Rand zählt mit
  return { cv, w: (bw + e * 2) / s, h: (bh + e * 2) / s, ox: (X * s - x0 + e) / (bw + e * 2), oy: 1 - (Y * s - y0 + e) / (bh + e * 2) };
}

const STUFEN = 4; // Bild in voller Größe und drei Verkleinerungen; kleiner wird nie gezeichnet
const HALTEN = 90; // so viele Bilder lang bleibt ein eben gezeigtes Bild sicher im Speicher
export class Atlas {
  /** sw, sh: Fachgröße, durch 8 teilbar, damit jedes Fach auch verkleinert auf ganzen Pixeln liegt */
  constructor(renderer, w, h, sw, sh) {
    this.r = renderer; this.w = w; this.h = h; this.sw = sw; this.sh = sh;
    this.cols = Math.floor(w / sw); this.n = this.cols * Math.floor(h / sh);
    this.map = new Map(); this.free = Array.from({ length: this.n }, (_, i) => this.n - 1 - i); this.tick = 0;
    this.cv = Array.from({ length: STUFEN }, (_, i) => { const c = canvas(sw >> i, sh >> i), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'medium'; x.globalCompositeOperation = 'copy'; return [c, x]; });
    const cv = canvas(4, 4);
    this.tex = new T.Texture(cv); this.tex.generateMipmaps = false; this.tex.minFilter = T.LinearMipmapLinearFilter; this.tex.magFilter = T.LinearFilter; this.tex.premultiplyAlpha = true; this.tex.flipY = false; this.tex.anisotropy = 2;
    // leere Textur in voller Größe anlegen, danach nur noch Ausschnitte hochladen
    const gl = renderer.getContext(), t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, STUFEN, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, STUFEN - 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const p = renderer.properties.get(this.tex); p.__webglTexture = t; p.__webglInit = true; p.__version = this.tex.version;
    this.gl = gl; this.glt = t; this.dirty = false; renderer.resetState();
  }
  has(key) { return this.map.has(key); }
  /** Fach für ein neues Bild; must = notfalls auch ein gerade gezeigtes ersetzen. Sonst -1, wenn alles in Gebrauch ist */
  slot(must) {
    if (this.free.length) return this.free.pop();
    let k0 = null, o = null; for (const [k, v] of this.map) if (!o || v.keep < o.keep || (v.keep === o.keep && v.t < o.t)) { o = v; k0 = k; }
    if (!must && (o.keep || o.t > this.tick - HALTEN)) return -1;
    this.map.delete(k0); return o.i;
  }
  /** Liefert {uv, w, h, ox, oy}; make() zeichnet das Bild, falls es noch fehlt. Ohne make: nur nachsehen. null: kein Platz */
  get(key, make, must = 1) {
    let e = this.map.get(key);
    if (e) { e.t = this.tick; return e; }
    if (!make) return null;
    const i = this.slot(must); if (i < 0) return null;
    const { sw, sh, gl } = this, x = (i % this.cols) * sw, y = Math.floor(i / this.cols) * sh, p = make(), src = p.cv;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.glt);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    // Verkleinerungen nur für dieses Fach, nicht für die ganze Textur
    for (let l = 0; l < STUFEN; l++) { const [c, g] = this.cv[l]; if (l) g.drawImage(this.cv[l - 1][0], 0, 0, c.width, c.height); else g.drawImage(src, 0, 0); gl.texSubImage2D(gl.TEXTURE_2D, l, x >> l, y >> l, gl.RGBA, gl.UNSIGNED_BYTE, c); }
    this.dirty = true; this.made = (this.made || 0) + 1;
    e = { i, t: this.tick, keep: 0, uv: [x / this.w, y / this.h, Math.min(src.width, sw) / this.w, Math.min(src.height, sh) / this.h], w: p.w, h: p.h, ox: p.ox, oy: p.oy };
    this.map.set(key, e);
    return e;
  }
  flush() { this.tick++; if (this.dirty) { this.dirty = false; this.r.resetState(); } }
}

const VS = `
attribute vec3 iPos; attribute vec2 iSize; attribute vec4 iUv; attribute vec4 iMisc; attribute vec4 iCol; attribute vec2 iOrg;
uniform vec3 uUp; uniform float uBias; uniform float uFlat; varying vec2 vUv; varying vec4 vCol; varying float vA;
void main(){
  vec2 q = position.xy - iOrg; // 0..1, Ursprung im Aufsteller
  vec2 p = vec2(q.x * iSize.x, q.y * iSize.y);
  float c = cos(iMisc.y), s = sin(iMisc.y); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  p.x *= iMisc.x;
  vec3 w = iPos + vec3(1.,0.,0.) * p.x + uUp * p.y;
  vec4 cp = projectionMatrix * viewMatrix * vec4(w, 1.);
  if (uFlat < .5) { vec4 b = projectionMatrix * viewMatrix * vec4(iPos + vec3(0., 4., 2.), 1.); cp.z = (b.z / b.w - uBias) * cp.w; }
  gl_Position = cp;
  vUv = vec2(iUv.x + position.x * iUv.z, iUv.y + (1. - position.y) * iUv.w); vCol = iCol; vA = iMisc.z;
}`;
const FS = `
uniform sampler2D map; uniform float uBlend; varying vec2 vUv; varying vec4 vCol; varying float vA;
void main(){
  vec4 t = texture2D(map, vUv);
  float a = t.a * vA;
  if (uBlend < .5) { a = clamp((t.a - .5) / max(fwidth(t.a), .0001) + .5, 0., 1.) * vA; }
  if (a < .02) discard;
  vec3 c = t.rgb / max(t.a, .001);
  c = mix(c, vCol.rgb, vCol.a);
  gl_FragColor = vec4(c, a);
}`;
const SVS = `
attribute vec3 iPos; attribute vec2 iSize; attribute vec4 iUv; attribute vec4 iMisc; attribute vec2 iOrg;
uniform vec3 uSh; varying vec2 vUv; varying float vA;
void main(){
  vec2 q = position.xy - iOrg; vec2 p = q * iSize;
  float c = cos(iMisc.y), s = sin(iMisc.y); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c); p.x *= iMisc.x;
  float g = iMisc.w; // Höhe über dem Boden
  vec3 w = vec3(iPos.x, iPos.y - g + .7, iPos.z) + vec3(p.x, 0., 0.) + uSh * (p.y + g);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
  vUv = vec2(iUv.x + position.x * iUv.z, iUv.y + (1. - position.y) * iUv.w); vA = iMisc.z;
}`;
const SFS = `uniform sampler2D map; varying vec2 vUv; varying float vA; void main(){ float a = texture2D(map, vUv).a; if (a * vA < .45) discard; gl_FragColor = vec4(.17,.10,.25,.30); }`;

/** Viele Aufsteller in einem Zeichenaufruf, dazu optional ihre flach liegenden Schatten */
export class Sprites {
  constructor(scene, atlas, max, o = {}) {
    this.max = max; this.n = 0; this.atlas = atlas;
    const g = this.g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.pos = at('iPos', 3); this.size = at('iSize', 2); this.uv = at('iUv', 4); this.misc = at('iMisc', 4); this.col = at('iCol', 4); this.org = at('iOrg', 2);
    g.instanceCount = 0;
    const u = this.u = { map: { value: atlas.tex }, uUp: { value: new T.Vector3(0, 1, 0) }, uBias: { value: o.bias || 0 }, uBlend: { value: o.blend ? 1 : 0 }, uSh: { value: o.sh || new T.Vector3(0.62, 0, -0.22) }, uFlat: { value: o.flat ? 1 : 0 } };
    const m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, transparent: !!o.blend, side: T.DoubleSide, depthWrite: !o.blend, depthTest: o.depthTest !== false });
    if (o.flat) { u.uUp.value.set(0, 0, -1); m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1; }
    if (!o.blend) m.alphaToCoverage = true;
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = o.order || 10; scene.add(this.mesh);
    if (o.shadow) {
      const s = new T.ShaderMaterial({ vertexShader: SVS, fragmentShader: SFS, uniforms: u, transparent: true, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp });
      this.shm = new T.Mesh(g, s); this.shm.frustumCulled = false; this.shm.renderOrder = 5; scene.add(this.shm);
    }
  }
  begin() { this.n = 0; }
  /** e = Atlaseintrag; Skalierung sx/sy in Welt je Kunst-Einheit; ox/oy aus dem Bild */
  put(e, x, y, z, sx, sy, turn, rot, alpha, g, r, gr, b, ta) { this.add(e.uv, x, y, z, e.w * sx, e.h * sy, e.ox, e.oy, turn, rot, alpha, g, r, gr, b, ta); }
  /** x,y,z Weltposition des Ursprungs; w,h Größe; ox,oy Ursprung im Bild (0..1); turn -1..1 (gewendet); g Höhe über Boden */
  add(uv, x, y, z, w, h, ox, oy, turn = 1, rot = 0, alpha = 1, g = 0, r = 0, gr = 0, b = 0, ta = 0) {
    const i = this.n; if (i >= this.max) return; this.n++;
    const P = this.pos.array, S = this.size.array, U = this.uv.array, M = this.misc.array, C = this.col.array, O = this.org.array;
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; S[i * 2] = w; S[i * 2 + 1] = h; O[i * 2] = ox; O[i * 2 + 1] = oy;
    const k = i * 4; U[k] = uv[0]; U[k + 1] = uv[1]; U[k + 2] = uv[2]; U[k + 3] = uv[3]; M[k] = turn; M[k + 1] = rot; M[k + 2] = alpha; M[k + 3] = g; C[k] = r; C[k + 1] = gr; C[k + 2] = b; C[k + 3] = ta;
  }
  end() {
    this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.shm) this.shm.visible = this.n > 0;
    for (const a of [this.pos, this.size, this.uv, this.misc, this.col, this.org]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; }
  }
}
