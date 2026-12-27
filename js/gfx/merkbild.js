// Das gemerkte Bild der Landschaft. Bäume, Felsen, Boden und Turmsockel bewegen sich nicht, waren aber drei Viertel der Arbeit je Bild.
// Sie werden darum einmal mit Licht und Schatten gezeichnet und samt Tiefe aufgehoben. Danach genügt je Bild eine einzige Fläche, vor und
// hinter der sich alles Bewegte wie gewohnt einordnet. Neu gezeichnet wird, sobald sich Kamera, Licht, Schatten oder Bauten ändern.
import * as T from '../../vendor/three.js';

/** Ebenen der Kamera: 0 = bewegt sich, 1 = Boden (nur Notweg, siehe view.js), 3 = unbewegte Landschaft, 4 = Bauten, die sich nur beim Bauen ändern */
export const STILL = 3, BAU = 4, ALLES = 1 | 1 << STILL | 1 << BAU;
/** gemeinsame Werte für die Fläche und das Wasser: v = Versatz beim Wackeln in Bildpunkten, g = letzter Bildpunkt, an = 1, wenn das gemerkte Bild gilt */
export const MERK = { bild: { value: null }, tiefe: { value: null }, v: { value: new T.Vector2() }, g: { value: new T.Vector2() }, an: { value: 0 } };
const HOLEN = 'uniform sampler2D bild; uniform sampler2D tiefe; uniform vec2 v; uniform vec2 g; ivec2 ort(){ return ivec2(clamp(floor(gl_FragCoord.xy) - v, vec2(0.), g)); }\n', VS = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }';
const dreieck = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g; };
const PX = 12, PY = 8, SPAETER = 4000; // Messpunkte der Probe; ms, nach denen der große Zwischenspeicher wieder frei wird

export class Merkbild {
  constructor(stage) {
    this.st = stage; this.r = stage.r; this.L = new Float64Array(37); this.N = new Float64Array(37); this.da = 0; this.mit = -1; this.aus = 0; this.w = this.h = 0; this.ms = null; this.zuletzt = 0; this.geprueft = 0; this.zahl = 0;
    const q = this.flaeche = new T.Mesh(dreieck(), new T.ShaderMaterial({ depthFunc: T.AlwaysDepth, uniforms: MERK, vertexShader: VS, fragmentShader: HOLEN + 'void main(){ ivec2 q = ort(); gl_FragColor = vec4(texelFetch(bild, q, 0).rgb, 1.); gl_FragDepth = texelFetch(tiefe, q, 0).r; }' }));
    q.frustumCulled = false; q.renderOrder = -99; q.visible = false; stage.scene.add(q);
  }
  /**
   * Kann dieses Bild aus dem Speicher kommen? 0 = nein, 1 = Landschaft ja, Bauten einzeln zeichnen, 2 = beides.
   * nr = Nummer der Welt, rev = Stand der Bauten, ruht = an den Bauten hat sich gerade nichts geändert
   */
  nutzen(nr, rev, ruht) {
    const st = this.st, r = this.r, L = this.L, N = this.N, a = st.cam.matrixWorld.elements, b = st.cam.projectionMatrix.elements, cv = r.domElement; let ruhig = 1, gleich = this.da;
    const v = (i, x) => { if (L[i] !== x) { L[i] = x; ruhig = 0; } if (N[i] !== x) gleich = 0; }; for (let i = 0; i < 16; i++) { v(i, a[i]); if (i !== 8 && i !== 9) v(i + 16, b[i]); } v(32, cv.width); v(33, cv.height); v(34, st.amb.intensity); v(35, st.sun.intensity); v(36, nr); // 8 und 9 sind das Wackeln
    this.flaeche.visible = false; MERK.an.value = 0; if (this.aus || (!gleich && (!ruhig || r.shadowMap.needsUpdate))) return 0;
    const [x, y] = st.versatz, weit = 7 * (st.dpr || 1); if (Math.abs(x) > weit || Math.abs(y) > weit) return 0; // heftiges Wackeln: Am Rand würde ein Streifen fehlen
    if (!gleich || (this.mit !== -1 && this.mit !== rev) || (this.mit === -1 && ruht)) { if (!this.nehmen(ruht ? rev : -1)) return 0; N.set(L); this.da = 1; }
    MERK.v.value.set(x, y); MERK.an.value = 1; this.flaeche.visible = true; return this.mit === -1 ? 1 : 2;
  }
  nehmen(mit) {
    const { st, r } = this, gl = r.getContext(), cv = r.domElement, w = cv.width, h = cv.height, cam = st.cam, P = cam.projectionMatrix.elements, p8 = P[8], p9 = P[9]; if (gl.isContextLost()) return 0;
    if (w !== this.w || h !== this.h || !this.fbo) this.anlegen(w, h); if (!this.ms) this.puffer(); if (this.aus) return 0;
    P[8] = P[9] = 0; cam.layers.mask = 1 << STILL | (mit === -1 ? 0 : 1 << BAU); r.setRenderTarget(this.rt); r.render(st.scene, cam); P[8] = p8; P[9] = p9;
    gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fbo); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.setRenderTarget(null); r.resetState(); this.mit = mit; this.zuletzt = performance.now(); this.zahl++;
    if (!this.geprueft) { this.geprueft = 1; if (gl.getError() || !this.probe()) { console.warn('Gemerkte Landschaft nicht möglich'); this.aus = 1; this.frei(); return 0; } } return 1;
  }
  anlegen(w, h) {
    this.frei(); const gl = this.r.getContext(), tex = (innen, form, art) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, innen, w, h, 0, form, art, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    gl.activeTexture(gl.TEXTURE0); gl.getError(); this.farbe = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); this.tief = tex(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.farbe, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tief, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) this.aus = 1; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (const [k, t] of [['bild', this.farbe], ['tiefe', this.tief]]) { const q = new T.Texture(), p = this.r.properties.get(q); p.__webglTexture = t; p.__webglInit = true; MERK[k].value = q; } MERK.g.value.set(w - 1, h - 1);
    this.w = w; this.h = h; this.rt = new T.WebGLRenderTarget(w, h, { stencilBuffer: false }); this.geprueft = 0; this.r.resetState();
  }
  /** Zwischenspeicher mit Kantenglättung wie auf dem Bildschirm. Er ist groß und wird nur kurz gebraucht, siehe ruhen() */
  puffer() {
    const gl = this.r.getContext(), F = gl.FRAMEBUFFER, R = gl.RENDERBUFFER, viel = f => (gl.getInternalformatParameter(R, f, gl.SAMPLES) || [0])[0] || 0; gl.bindFramebuffer(F, null);
    const n = Math.min(gl.getParameter(gl.SAMPLES), viel(gl.RGBA8), viel(gl.DEPTH_COMPONENT24)), f = gl.createFramebuffer(), b = [gl.RGBA8, gl.DEPTH_COMPONENT24].map(k => { const q = gl.createRenderbuffer(); gl.bindRenderbuffer(R, q); gl.renderbufferStorageMultisample(R, n, k, this.w, this.h); return q; });
    gl.bindFramebuffer(F, f); gl.framebufferRenderbuffer(F, gl.COLOR_ATTACHMENT0, R, b[0]); gl.framebufferRenderbuffer(F, gl.DEPTH_ATTACHMENT, R, b[1]); if (gl.checkFramebufferStatus(F) !== gl.FRAMEBUFFER_COMPLETE) this.aus = 1;
    gl.bindRenderbuffer(R, null); gl.bindFramebuffer(F, null); this.ms = { f, b }; this.r.setRenderTargetFramebuffer(this.rt, f); this.r.resetState();
  }
  /** nach ein paar ruhigen Sekunden den Zwischenspeicher zurückgeben */
  ruhen() { if (!this.ms || performance.now() - this.zuletzt < SPAETER) return; const gl = this.r.getContext(); gl.deleteFramebuffer(this.ms.f); for (const b of this.ms.b) gl.deleteRenderbuffer(b); this.ms = null; }
  frei() {
    const gl = this.r.getContext(); this.zuletzt = -SPAETER; this.ruhen(); if (this.fbo) { gl.deleteFramebuffer(this.fbo); gl.deleteTexture(this.farbe); gl.deleteTexture(this.tief); this.fbo = null; for (const k of ['bild', 'tiefe']) { this.r.properties.remove(MERK[k].value); MERK[k].value = null; } }
    this.da = 0; this.w = this.h = 0; this.flaeche.visible = false; MERK.an.value = 0;
  }
  /** Nicht jeder Grafiktreiber gibt die Tiefe richtig heraus. Darum einmal je Größe nachmessen: Liegt jeder Messpunkt dort, wo die Landschaft ist? */
  probe() {
    const { r, st } = this, z = new T.WebGLRenderTarget(PX, PY * 2), s = new T.Scene(), c = new T.PerspectiveCamera(), m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...MERK, n: { value: new T.Vector2(PX, PY) } }, vertexShader: VS, fragmentShader: HOLEN + 'uniform vec2 n; void main(){ vec2 p = floor(gl_FragCoord.xy); bool f = p.y >= n.y; p.y = mod(p.y, n.y); ivec2 q = ivec2((p + .5) / n * (g + 1.)); if (f) { gl_FragColor = vec4(texelFetch(bild, q, 0).rgb, 1.); return; } float d = texelFetch(tiefe, q, 0).r * 255.; float a = floor(d), e = floor((d - a) * 255.), k = floor(((d - a) * 255. - e) * 255.); gl_FragColor = vec4(a / 255., e / 255., k / 255., 1.); }' }), q = new T.Mesh(dreieck(), m), B = new Uint8Array(PX * PY * 8);
    q.frustumCulled = false; s.add(q); r.setRenderTarget(z); r.render(s, c); r.readRenderTargetPixels(z, 0, 0, PX, PY * 2, B); r.setRenderTarget(null); z.dispose(); m.dispose(); q.geometry.dispose();
    let gut = 0, bunt = new Set(); const p = new T.Vector3(); for (let j = 0; j < PY; j++) for (let i = 0; i < PX; i++) { const k = (j * PX + i) * 4, d = B[k] / 255 + B[k + 1] / 65025 + B[k + 2] / 16581375, f = k + PX * PY * 4; const X = (Math.floor((i + 0.5) / PX * this.w) + 0.5) / this.w, Y = (Math.floor((j + 0.5) / PY * this.h) + 0.5) / this.h; p.set(X * 2 - 1, Y * 2 - 1, d * 2 - 1).unproject(st.cam); if (p.y > -90 && p.y < 760) gut++; bunt.add(B[f] >> 3 << 12 | B[f + 1] >> 3 << 6 | B[f + 2] >> 3); }
    r.resetState(); return gut === PX * PY && bunt.size > 4;
  }
}
