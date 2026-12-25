// Kamera, Licht und Renderer – gemeinsam genutzt von Spiel, Titelbild und Kartenvorschau
import * as T from '../../vendor/three.js';
import { BW, BH } from './world.js';
import { W, H } from '../data/maps.js';

T.ColorManagement.enabled = false;
export class Stage {
  constructor(cv) {
    this.cv = cv;
    const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, stencil: true, alpha: false, powerPreference: 'default' });
    r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.setClearColor(0x4a3346, 1); r.info.autoReset = true;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(24, 16 / 9, 100, 9000);
    const amb = this.amb = new T.HemisphereLight(0xffffff, 0xffffff, 1); this.scene.add(amb);
    const sun = this.sun = new T.DirectionalLight(0xffffff, 1); sun.position.set(-620, 900, 330); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera; c.left = -780; c.right = 780; c.top = 560; c.bottom = -560; c.near = 200; c.far = 2200; sun.shadow.bias = -0.0012; sun.shadow.normalBias = 1.6; sun.shadow.radius = 1.6; this.scene.add(sun, sun.target);
    this.mood(false); this.tilt = 0.93; this.sway = [0, 0]; this.zoom = 1; this.shake = 0; this.w = this.h = 1;
    this.up = new T.Vector3(0, 1, 0); this.ray = new T.Raycaster(); this.v = new T.Vector3(); this.v2 = new T.Vector2(); this.plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  }
  mood(dark) { // Schatten sind violett statt grau – wie eine zweite Druckfarbe
    const k = Math.PI; if (dark) { this.amb.color.setRGB(0.70, 0.66, 0.84); this.amb.groundColor.setRGB(0.52, 0.46, 0.7); this.sun.color.setRGB(0.36, 0.36, 0.3); } else { this.amb.color.setRGB(0.70, 0.64, 0.76); this.amb.groundColor.setRGB(0.6, 0.5, 0.62); this.sun.color.setRGB(0.36, 0.39, 0.27); }
    this.amb.intensity = k; this.sun.intensity = k;
  }
  size(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.fit(); }
  /** Abstand so wählen, dass das ganze Buch ins Bild passt. pad: Ränder in Pixeln [links, oben, rechts, unten] */
  fit(pad) {
    if (pad) this.pad = pad; const p = this.pad || [0, 0, 0, 0], cam = this.cam; cam.aspect = this.w / this.h; cam.updateProjectionMatrix();
    const pts = [[-BW / 2, 0, -BH / 2 + 24], [BW / 2, 0, -BH / 2 + 24], [-BW / 2 + 14, -8, BH / 2 - 22], [BW / 2 - 14, -8, BH / 2 - 22], [0, 92, -BH / 2 - 30]];
    const x0 = p[0] / this.w * 2 - 1, x1 = 1 - p[2] / this.w * 2, y1 = 1 - p[1] / this.h * 2, y0 = p[3] / this.h * 2 - 1;
    let D = 2400, cz = 0, cx = 0;
    for (let it = 0; it < 24; it++) {
      this.D = D; this.cz = cz; this.cx = cx; this.place(true);
      let a = 9, b = -9, c = 9, d = -9; for (const q of pts) { this.v.set(...q).project(cam); a = Math.min(a, this.v.x); b = Math.max(b, this.v.x); c = Math.min(c, this.v.y); d = Math.max(d, this.v.y); }
      const k = Math.max((b - a) / (x1 - x0), (d - c) / (y1 - y0)); D *= 1 + (k - 1) * 0.9;
      const hh = Math.tan(cam.fov * Math.PI / 360) * D; cx += ((a + b) / 2 - (x0 + x1) / 2) * hh * cam.aspect * 0.9; cz -= ((c + d) / 2 - (y0 + y1) / 2) * hh / Math.sin(this.tilt) * 0.8;
    }
    this.D = D; this.cz = cz; this.cx = cx; this.place(true);
  }
  place(still) {
    const t = this.tilt + (still ? 0 : this.sway[1]), a = still ? 0 : this.sway[0], D = this.D / this.zoom, s = still ? 0 : this.shake;
    const x = Math.sin(a) * Math.cos(t) * D, y = Math.sin(t) * D, z = Math.cos(a) * Math.cos(t) * D; const jx = s ? (Math.random() - 0.5) * s : 0, jy = s ? (Math.random() - 0.5) * s : 0;
    this.cam.position.set(this.cx + x + jx, y + jy, this.cz + z); this.cam.lookAt(this.cx + jx, jy, this.cz); this.cam.updateMatrixWorld();
    // Aufsteller lehnen sich leicht zur Kamera
    this.up.set(0, Math.cos(t) * 0.62 + 0.62, -Math.sin(t) * 0.55).normalize(); this.up.multiplyScalar(1.0);
  }
  /** Bildschirm (CSS-Pixel relativ zur Leinwand) → Spielfeld */
  pick(px, py, h = 0) { this.v2.set(px / this.w * 2 - 1, 1 - py / this.h * 2); this.ray.setFromCamera(this.v2, this.cam); this.plane.constant = -h; const q = this.ray.ray.intersectPlane(this.plane, this.v); return q ? [q.x + W / 2, q.z + H / 2] : [-999, -999]; }
  /** Spielfeld → Bildschirm */
  project(x, y, h = 0) { this.v.set(x - W / 2, h, y - H / 2).project(this.cam); return [(this.v.x + 1) / 2 * this.w, (1 - this.v.y) / 2 * this.h]; }
  scaleAt(x, y) { const a = this.project(x, y), b = this.project(x + 10, y); return (b[0] - a[0]) / 10; }
  shadows() { this.r.shadowMap.needsUpdate = true; }
  render() { this.place(); this.r.render(this.scene, this.cam); }
}
