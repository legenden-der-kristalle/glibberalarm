// Kamera, Licht und Renderer – gemeinsam genutzt von Spiel, Titelbild und Kartenvorschau
import * as T from '../../vendor/three.js';
import { CX, CY, toView, toField } from './blick.js';
import { STILL } from './merkbild.js';

const GANZ = { z: 1, x: 0, y: 0 }; export const NAH = 3; // stärkste Vergrößerung

T.ColorManagement.enabled = false;
const FOV = 17; // lange Brennweite: Das Feld wird kaum trapezförmig, hinten bleibt es fast so breit wie vorn
export class Stage {
  constructor(cv) {
    this.cv = cv; this.v = new T.Vector3();
    const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, stencil: true, alpha: false, powerPreference: 'default' });
    r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.setClearColor(0x4a3346, 1); r.info.autoReset = true;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(FOV, 16 / 9, 300, 12000);
    const amb = this.amb = new T.HemisphereLight(0xffffff, 0xffffff, 1); this.scene.add(amb);
    const sun = this.sun = new T.DirectionalLight(0xffffff, 1); sun.position.set(-620, 900, 330); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0012; sun.shadow.normalBias = 1.6; sun.shadow.radius = 1.6; this.scene.add(sun, sun.target); for (const l of [amb, sun]) { l.layers.enable(1); l.layers.enable(STILL); } this.lamp(); // Ebenen siehe merkbild.js
    this.mood(false); this.tilt = 0.93; this.sky = 60; this.sway = [0, 0]; this.nah = { ...GANZ }; this.ziel = null; this.shake = 0; this.versatz = [0, 0]; this.w = this.h = 1;
    this.up = new T.Vector3(0, 1, 0); this.zu = new T.Vector3(0, 0, 1); this.ray = new T.Raycaster(); this.v2 = new T.Vector2(); this.plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  }
  mood(dark) { // Schatten sind violett statt grau – wie eine zweite Druckfarbe
    const k = Math.PI; if (dark) { this.amb.color.setRGB(0.70, 0.66, 0.84); this.amb.groundColor.setRGB(0.52, 0.46, 0.7); this.sun.color.setRGB(0.36, 0.36, 0.3); } else { this.amb.color.setRGB(0.70, 0.64, 0.76); this.amb.groundColor.setRGB(0.6, 0.5, 0.62); this.sun.color.setRGB(0.36, 0.39, 0.27); }
    this.amb.intensity = k; this.sun.intensity = k;
  }
  size(w, h, dpr) { if (w === this.w && h === this.h && dpr === this.dpr) return this.fit(); this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.fit(); }
  /** Ausschnitt des Schattens passend zum (gedrehten) Feld */
  lamp() {
    const c = this.sun.shadow.camera, m = new T.Matrix4().lookAt(this.sun.position, this.v.set(0, 0, 0), new T.Vector3(0, 1, 0)).invert(), b = [9e9, -9e9, 9e9, -9e9];
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [-20, 90]) { const q = this.v.set(x * (CX + 60), y, z * (CY + 60)).applyMatrix4(m); b[0] = Math.min(b[0], q.x); b[1] = Math.max(b[1], q.x); b[2] = Math.min(b[2], q.y); b[3] = Math.max(b[3], q.y); }
    c.left = b[0]; c.right = b[1]; c.bottom = b[2]; c.top = b[3]; c.near = 200; c.far = 2600; c.updateProjectionMatrix(); this.r.shadowMap.needsUpdate = true;
  }
  /** Feld so groß wie möglich ins Bild setzen; der Buchrand darf dabei angeschnitten werden. pad: Ränder in Pixeln [links, oben, rechts, unten] */
  fit(pad) {
    if (pad) this.pad = pad; this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix(); let best = null;
    // Je steiler der Blick, desto höher wirkt das Feld: die Neigung nehmen, bei der am meisten Fläche herauskommt
    for (const tilt of [0.9, 0.95, 1, 1.05, 1.1, 1.15]) { this.tilt = tilt; this.solve(); const c = [[-CX, -CY], [CX, -CY], [CX, CY], [-CX, CY]].map(q => { this.v.set(q[0], 0, q[1]).project(this.cam); return [this.v.x, this.v.y]; }); let A = 0; for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; A += p[0] * q[1] - q[0] * p[1]; } A = Math.abs(A) * (1 - Math.abs(tilt - 1) * 0.12); if (!best || A > best[0]) best = [A, tilt, this.D, this.cx, this.cz]; }
    [, this.tilt, this.D, this.cx, this.cz] = best; this.grenze(); this.place(2);
  }
  solve() {
    const p = this.pad || [0, 0, 0, 0], cam = this.cam, pts = [[-CX - 16, 0, -CY - 12], [CX + 16, 0, -CY - 12], [-CX - 4, 0, CY + 22], [CX + 4, 0, CY + 22], [0, this.sky, -CY - 44]];
    const x0 = p[0] / this.w * 2 - 1, x1 = 1 - p[2] / this.w * 2, y1 = 1 - p[1] / this.h * 2, y0 = p[3] / this.h * 2 - 1;
    let D = 3300, cz = 0, cx = 0;
    for (let it = 0; it < 24; it++) {
      this.D = D; this.cz = cz; this.cx = cx; this.place(true);
      let a = 9, b = -9, c = 9, d = -9; for (const q of pts) { this.v.set(...q).project(cam); a = Math.min(a, this.v.x); b = Math.max(b, this.v.x); c = Math.min(c, this.v.y); d = Math.max(d, this.v.y); }
      const k = Math.max((b - a) / (x1 - x0), (d - c) / (y1 - y0)); D *= 1 + (k - 1) * 0.9;
      const hh = Math.tan(cam.fov * Math.PI / 360) * D; cx += ((a + b) / 2 - (x0 + x1) / 2) * hh * cam.aspect * 0.9; cz -= ((c + d) / 2 - (y0 + y1) / 2) * hh / Math.sin(this.tilt) * 0.8;
    }
    this.D = D; this.cz = cz; this.cx = cx; this.place(true);
  }
  /** still: true = ganze Karte (zum Einpassen), 2 = aktueller Ausschnitt; beides ohne Wackeln und Schwenken */
  place(still) {
    const n = still === true ? GANZ : this.nah, t = this.tilt + (still ? 0 : this.sway[1]), a = still ? 0 : this.sway[0], D = this.D / n.z, s = still ? 0 : this.shake, cx = this.cx / n.z + n.x, cz = this.cz / n.z + n.y;
    const x = Math.sin(a) * Math.cos(t) * D, y = Math.sin(t) * D, z = Math.cos(a) * Math.cos(t) * D; this.cam.position.set(cx + x, y, cz + z); this.cam.lookAt(cx, 0, cz); this.cam.updateMatrixWorld();
    // Wackeln verschiebt das fertige Bild um ganze Bildpunkte. Die Kamera selbst steht still, so bleibt das gemerkte Bild der Landschaft gültig
    const cv = this.r.domElement, u = s ? cv.height / 2 / Math.tan(FOV * Math.PI / 360) / D * s : 0, q = this.versatz, P = this.cam.projectionMatrix.elements; q[0] = u ? Math.round((Math.random() - 0.5) * u) : 0; q[1] = u ? Math.round((Math.random() - 0.5) * u * Math.cos(t)) : 0; P[8] = -2 * q[0] / cv.width; P[9] = -2 * q[1] / cv.height;
    // Aufsteller lehnen sich leicht zur Kamera
    this.up.set(0, Math.cos(t) * 0.62 + 0.62, -Math.sin(t) * 0.55).normalize(); this.up.multiplyScalar(1.0); this.zu.set(0, Math.sin(t), Math.cos(t)); // zu = Richtung zur Kamera: daran entlang verschoben, bleibt ein Teil im Bild am selben Fleck und wechselt nur die Tiefe
  }
  // ---------- Heranzoomen: nah.z = Vergrößerung, nah.x/y = Punkt des Feldes in der Bildmitte ----------
  /** Punkt am Boden unter einem Bildpunkt, in Ansichtskoordinaten */
  grund(px, py) { this.v2.set(px / this.w * 2 - 1, 1 - py / this.h * 2); this.ray.setFromCamera(this.v2, this.cam); this.plane.constant = 0; const q = this.ray.ray.intersectPlane(this.plane, this.v); return q ? [q.x, q.z] : null; }
  /** nicht über den Rand des Feldes hinaus */
  grenze(n = this.nah) { const k = (1 - 1 / n.z) * 1.05; n.x = Math.max(-CX * k, Math.min(CX * k, n.x)); n.y = Math.max(-CY * k, Math.min(CY * k, n.y)); return n; }
  /** Was unter dem Bildpunkt von lag, liegt danach unter nach */
  zoomen(z, von, nach = von) {
    const n = this.nah; this.ziel = null; this.place(2); const a = this.grund(...von); n.z = Math.max(1, Math.min(NAH, z)); this.place(2); const b = this.grund(...nach);
    if (a && b) { n.x += a[0] - b[0]; n.y += a[1] - b[1]; } this.grenze(); this.place(2);
  }
  /** weich zu einer Stelle des Spielfelds fahren; z = 1 zeigt wieder die ganze Karte */
  fliegen(z, x, y) { const q = z > 1 ? toView(x, y) : [CX, CY]; this.ziel = this.grenze({ z, x: q[0] - CX, y: q[1] - CY }); }
  flug(dt) { const q = this.ziel, n = this.nah; if (!q) return; const k = Math.min(1, dt * 11); for (const i in q) n[i] += (q[i] - n[i]) * k; if (Math.abs(n.z - q.z) < 0.004 && Math.abs(n.x - q.x) + Math.abs(n.y - q.y) < 0.6) { Object.assign(n, q); this.ziel = null; } }
  ganz() { Object.assign(this.nah, GANZ); this.ziel = null; }
  /** Bildschirm (CSS-Pixel relativ zur Leinwand) → Spielfeld */
  pick(px, py, h = 0) { this.v2.set(px / this.w * 2 - 1, 1 - py / this.h * 2); this.ray.setFromCamera(this.v2, this.cam); this.plane.constant = -h; const q = this.ray.ray.intersectPlane(this.plane, this.v); return q ? toField(q.x + CX, q.z + CY) : [-999, -999]; }
  /** Spielfeld → Bildschirm */
  project(x, y, h = 0) { const q = toView(x, y); this.v.set(q[0] - CX, h, q[1] - CY).project(this.cam); return [(this.v.x + 1) / 2 * this.w, (1 - this.v.y) / 2 * this.h]; }
  scaleAt(x, y) { const a = this.project(x, y), b = this.project(x + 10, y); return Math.hypot(b[0] - a[0], b[1] - a[1]) / 10; }
  shadows() { this.r.shadowMap.needsUpdate = true; }
  render() { this.place(); this.r.render(this.scene, this.cam); }
}
