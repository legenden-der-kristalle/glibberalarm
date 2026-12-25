// Zeichnet Figuren einmalig als "Pappaufsteller" (mit hellem Schnittrand) in eine Textur.
import * as T from '../../vendor/three.js';
import { Pen, canvas, addGrain, PAPER } from '../art/ink.js';

/** Zeichnet fn in eine Leinwand w×h (Kunst-Einheiten) bei Maßstab s und legt einen Papierrand an */
export function cutout(w, h, ox, oy, s, fn, seed = 1, border = 2.6, o = {}) {
  const W = Math.ceil(w * s), H = Math.ceil(h * s), a = canvas(W, H), x = a.getContext('2d');
  x.setTransform(s, 0, 0, s, ox * s, oy * s);
  fn(new Pen(x, seed, o));
  x.setTransform(1, 0, 0, 1, 0, 0);
  if (o.grain !== 0) addGrain(x, W, H, o.grain || 0.7);
  if (!border) return a;
  const m = canvas(W, H), y = m.getContext('2d'), b = border * s;
  for (let i = 0; i < 14; i++) y.drawImage(a, Math.cos(i / 14 * 6.283) * b, Math.sin(i / 14 * 6.283) * b);
  y.globalCompositeOperation = 'source-in'; y.fillStyle = o.border || PAPER; y.fillRect(0, 0, W, H);
  y.globalCompositeOperation = 'source-over'; y.drawImage(a, 0, 0);
  return m;
}

export class Atlas {
  constructor(renderer, w, h, sw, sh) {
    this.r = renderer; this.w = w; this.h = h; this.sw = sw; this.sh = sh;
    this.cols = Math.floor(w / sw); this.n = this.cols * Math.floor(h / sh);
    this.map = new Map(); this.used = new Array(this.n).fill(null); this.tick = 0;
    const cv = canvas(4, 4);
    this.tex = new T.Texture(cv); this.tex.generateMipmaps = true; this.tex.minFilter = T.LinearMipmapLinearFilter; this.tex.magFilter = T.LinearFilter; this.tex.premultiplyAlpha = true; this.tex.flipY = false; this.tex.anisotropy = 2;
    // leere Textur in voller Größe anlegen, danach nur noch Ausschnitte hochladen
    const gl = renderer.getContext(), t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const p = renderer.properties.get(this.tex); p.__webglTexture = t; p.__webglInit = true; p.__version = this.tex.version;
    this.gl = gl; this.glt = t; this.dirty = false; renderer.resetState();
  }
  /** Liefert [u,v,w,h] in 0..1; make() zeichnet das Bild, falls es noch fehlt */
  get(key, make) {
    let e = this.map.get(key);
    if (e) { e.t = this.tick; return e.uv; }
    let i = this.used.indexOf(null);
    if (i < 0) { // am längsten nicht benutztes Bild ersetzen
      let o = null; for (const [k, v] of this.map) if (!v.keep && (!o || v.t < o[1].t)) o = [k, v];
      if (!o) return [0, 0, 0, 0];
      i = o[1].i; this.map.delete(o[0]);
    }
    const x = (i % this.cols) * this.sw, y = Math.floor(i / this.cols) * this.sh;
    const src = make(), cv = canvas(this.sw, this.sh); cv.getContext('2d').drawImage(src, 0, 0, Math.min(src.width, this.sw), Math.min(src.height, this.sh));
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.glt);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    this.dirty = true;
    e = { i, t: this.tick, uv: [x / this.w, y / this.h, Math.min(src.width, this.sw) / this.w, Math.min(src.height, this.sh) / this.h] };
    this.map.set(key, e); this.used[i] = key;
    return e.uv;
  }
  flush() { this.tick++; if (!this.dirty) return; this.dirty = false; const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.glt); gl.generateMipmap(gl.TEXTURE_2D); this.r.resetState(); }
}

const VS = `
attribute vec3 iPos; attribute vec2 iSize; attribute vec4 iUv; attribute vec4 iMisc; attribute vec4 iCol; attribute vec2 iOrg;
uniform vec3 uUp; uniform float uBias; varying vec2 vUv; varying vec4 vCol; varying float vA;
void main(){
  vec2 q = position.xy - iOrg; // 0..1, Ursprung im Aufsteller
  vec2 p = vec2(q.x * iSize.x, q.y * iSize.y);
  float c = cos(iMisc.y), s = sin(iMisc.y); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  p.x *= iMisc.x;
  vec3 w = iPos + vec3(1.,0.,0.) * p.x + uUp * p.y;
  vec4 cp = projectionMatrix * viewMatrix * vec4(w, 1.);
  vec4 b = projectionMatrix * viewMatrix * vec4(iPos + vec3(0., 4., 2. + iMisc.w), 1.);
  cp.z = (b.z / b.w - uBias) * cp.w;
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
    const u = this.u = { map: { value: atlas.tex }, uUp: { value: new T.Vector3(0, 1, 0) }, uBias: { value: o.bias || 0 }, uBlend: { value: o.blend ? 1 : 0 }, uSh: { value: o.sh || new T.Vector3(0.62, 0, -0.22) } };
    const m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, transparent: !!o.blend, side: T.DoubleSide, depthWrite: !o.blend, depthTest: o.depthTest !== false });
    if (!o.blend) m.alphaToCoverage = true;
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = o.order || 10; scene.add(this.mesh);
    if (o.shadow) {
      const s = new T.ShaderMaterial({ vertexShader: SVS, fragmentShader: SFS, uniforms: u, transparent: true, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp });
      this.shm = new T.Mesh(g, s); this.shm.frustumCulled = false; this.shm.renderOrder = 5; scene.add(this.shm);
    }
  }
  begin() { this.n = 0; }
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
