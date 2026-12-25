// Wege: Catmull-Rom-Kurve durch die Kontrollpunkte, danach gleichmäßig alle STEP Pixel abgetastet.
export const STEP = 4;

export function buildPath(pts) {
  const raw = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i > 0 ? i - 1 : 0], b = pts[i], c = pts[i + 1], d = pts[i + 2 < n ? i + 2 : n - 1];
    for (let k = 0; k < 24; k++) {
      const t = k / 24, t2 = t * t, t3 = t2 * t;
      raw.push([
        0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3),
        0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3),
      ]);
    }
  }
  raw.push(pts[n - 1].slice());
  const xs = [raw[0][0]], ys = [raw[0][1]];
  let need = STEP, px = raw[0][0], py = raw[0][1];
  for (let i = 1; i < raw.length; i++) {
    let dx = raw[i][0] - px, dy = raw[i][1] - py, len = Math.sqrt(dx * dx + dy * dy);
    while (len >= need) {
      const f = need / len;
      px += dx * f; py += dy * f;
      xs.push(px); ys.push(py);
      dx = raw[i][0] - px; dy = raw[i][1] - py; len = Math.sqrt(dx * dx + dy * dy);
      need = STEP;
    }
    need -= len;
    px = raw[i][0]; py = raw[i][1];
  }
  return { xs, ys, len: (xs.length - 1) * STEP };
}

export function pathAt(p, d, out) {
  if (d <= 0) { out.x = p.xs[0]; out.y = p.ys[0]; return out; }
  if (d >= p.len) { const l = p.xs.length - 1; out.x = p.xs[l]; out.y = p.ys[l]; return out; }
  const i = Math.floor(d / STEP), f = d / STEP - i;
  out.x = p.xs[i] + (p.xs[i + 1] - p.xs[i]) * f;
  out.y = p.ys[i] + (p.ys[i + 1] - p.ys[i]) * f;
  return out;
}

/** Quadrat des Abstands zum nächsten Wegpunkt */
export function distToPath2(paths, x, y) {
  let best = 1e12;
  for (const p of paths) for (let i = 0; i < p.xs.length; i += 2) {
    const dx = p.xs[i] - x, dy = p.ys[i] - y, q = dx * dx + dy * dy;
    if (q < best) best = q;
  }
  return best;
}
