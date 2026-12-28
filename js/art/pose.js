// Haltungen und Bewegungsabläufe der Figuren.
// Jeder Angriff besteht aus: ausholen (W) – Schlag (S) – Überschwung (O) – Nachfedern (N) – zurück in die Ruhe.
// r > 0 dreht im Uhrzeigersinn, x/y verschieben, sx/sy stauchen oder strecken das Pappteil um seinen Drehpunkt.
const { sin, PI } = Math, P2 = PI * 2;
const SC = { sx: 1, sy: 1 };
/** mischt zwei Haltungen */
export function mix(a, b, t) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const p = a[k], q = b[k];
    if (typeof (p === undefined ? q : p) === 'number') o[k] = (p || 0) + ((q || 0) - (p || 0)) * t;
    else { const m = o[k] = {}, u = p || {}, v = q || {}; for (const j of new Set([...Object.keys(u), ...Object.keys(v)])) { const d = SC[j] || 0, x = u[j] === undefined ? d : u[j], y = v[j] === undefined ? d : v[j]; m[j] = x + (y - x) * t; } }
  }
  return o;
}

export const ANIM = {
  igel: {
    W: { body: { r: -0.17, sx: 1.06, sy: 0.92, x: -5 }, arm: -1, flare: -5, mood: -0.5, band: { r: -0.35 } },
    S: { body: { r: 0.2, sx: 1.03, sy: 0.99, x: 8 }, arm: 1, flare: 11, mood: 1, band: { r: 0.7 } },
    O: { body: { r: 0.27, sx: 1.06, sy: 0.93, x: 9 }, arm: 1.12, flare: 6, mood: 0.6, band: { r: 0.3 } },
    N: { body: { r: -0.05, sx: 0.98, sy: 1.03 }, arm: -0.25, flare: 1, band: { r: -0.25 } },
    I: s => ({ flare: s * 1.4, band: { r: s * 0.1 }, arm: s * 0.04 }),
  },
  baer: {
    W: { body: { r: -0.09, sx: 1.05, sy: 0.94 }, head: { r: -0.12, y: 3 }, arm: -1, mood: -0.5 },
    S: { body: { r: 0.12, sx: 0.96, sy: 1.06, x: 5 }, head: { r: 0.16, x: 4, y: -2 }, arm: 1, mood: 0.9 },
    O: { body: { r: 0.17, sx: 1.05, sy: 0.95, x: 7 }, head: { r: 0.06, x: 2, y: 2 }, arm: 1.14, mood: 0.6 },
    N: { body: { r: -0.03, sx: 0.99, sy: 1.02 }, head: { r: -0.05, y: -1 }, arm: 0.3 },
    I: (s, c) => ({ head: { r: c * 0.035, y: -s }, arm: s * 0.05 }),
  },
  fuchs: {
    W: { body: { r: -0.12, sx: 1.03, sy: 0.96, x: -3 }, head: { r: -0.09 }, hat: { r: -0.12 }, cape: { sx: 0.93 }, tail: { r: 0.22 }, arm: -1, mood: -0.4 },
    S: { body: { r: 0.17, sx: 0.98, sy: 1.04, x: 7 }, head: { r: 0.08 }, hat: { r: -0.2, y: -3 }, cape: { sx: 1.18, r: 0.08 }, tail: { r: -0.35 }, arm: 1, mood: 1 },
    O: { body: { r: 0.21, sx: 1.03, sy: 0.96, x: 8 }, head: { r: 0.13 }, hat: { r: 0.12 }, cape: { sx: 1.26, r: 0.12 }, tail: { r: -0.5 }, arm: 1.1, mood: 1 },
    N: { body: { r: -0.03, sy: 1.02 }, head: { r: -0.04 }, hat: { r: 0.07 }, cape: { sx: 0.95 }, tail: { r: 0.1 }, arm: 0.35 },
    I: (s, c) => ({ head: { r: c * 0.025, y: -s * 0.8 }, hat: { r: -c * 0.04 }, tail: { r: c * 0.09 }, cape: { sx: 1 + s * 0.025 }, arm: s * 0.03 }),
  },
  stinktier: {
    W: { body: { r: -0.08, sx: 1.08, sy: 0.89 }, tail: { r: 0.24, sy: 0.93 }, head: { r: -0.1, y: 3 }, arm: -1, mood: -0.8 },
    S: { body: { r: 0.13, sx: 0.94, sy: 1.08, x: 6 }, tail: { r: -0.4, sy: 1.1, sx: 1.05 }, head: { r: 0.12, x: 2 }, arm: 1, mood: 1 },
    O: { body: { r: 0.17, sx: 1.05, sy: 0.95, x: 7 }, tail: { r: -0.62, sy: 1.04 }, head: { r: 0.05, y: 2 }, arm: 1.08, mood: 0.5 },
    N: { body: { r: -0.04, sy: 1.02 }, tail: { r: 0.14 }, head: { r: -0.05 }, arm: 0.2 },
    I: (s, c) => ({ tail: { r: c * 0.08, sy: 1 + s * 0.02 }, head: { r: c * 0.03, y: -s * 0.8 }, arm: s * 0.06 }),
  },
  hoernchen: {
    W: { body: { r: -0.24, sx: 1.04, sy: 0.95, x: -4 }, head: { r: -0.08 }, tail: { r: 0.2 }, arm: -1, mood: 0.6 },
    S: { body: { r: 0.28, sx: 0.97, sy: 1.05, x: 10 }, head: { r: 0.08, x: 2 }, tail: { r: -0.38 }, arm: 1, mood: 1 },
    O: { body: { r: 0.38, sx: 1.06, sy: 0.92, x: 12 }, head: { r: 0.14, y: 3 }, tail: { r: -0.15, sy: 1.06 }, arm: 1.12, mood: 0.4 },
    N: { body: { r: -0.08, sx: 0.98, sy: 1.03 }, head: { r: -0.05 }, tail: { r: 0.16 }, arm: 0.45 },
    I: (s, c) => ({ tail: { r: c * 0.08 }, head: { r: s * 0.03, y: -Math.abs(s) }, arm: s * 0.09 }),
  },
  eule: {
    W: { body: { r: -0.11, sx: 1.05, sy: 0.94 }, head: { r: -0.14, y: 3 }, wing: { r: 0.3 }, arm: -1, mood: -0.9 },
    S: { body: { r: 0.12, sx: 0.96, sy: 1.06, x: 5 }, head: { r: 0.1, x: 3, y: -2 }, wing: { r: 1.15 }, arm: 1, mood: 1 },
    O: { body: { r: 0.17, sx: 1.04, sy: 0.96, x: 6 }, head: { r: 0.05, x: 2, y: 2 }, wing: { r: 0.85 }, arm: 1.12, mood: 0.5 },
    N: { body: { r: -0.03, sy: 1.02 }, head: { r: -0.06 }, wing: { r: 0.12 }, arm: 0.2 },
    I: (s, c) => ({ head: { r: c * 0.05, y: -s * 0.7 }, wing: { r: s * 0.05 }, arm: s * 0.03 }),
  },
  hase: {
    W: { body: { r: -0.2, sx: 1.03, sy: 0.97, x: -4 }, head: { r: 0.02 }, earL: { r: 0.2 }, earR: { r: 0.25 }, band: { r: 0.25 }, arm: -1, mood: -0.4 },
    S: { body: { r: 0.26, sx: 1.02, sy: 0.99, x: 9 }, head: { r: 0.04 }, earL: { r: -0.6 }, earR: { r: -0.55 }, band: { r: 0.8 }, arm: 1, mood: 1 },
    O: { body: { r: 0.34, sx: 1.07, sy: 0.9, x: 11 }, head: { r: 0.12, y: 2 }, earL: { r: 0.18 }, earR: { r: 0.28 }, band: { r: 0.4 }, arm: 1.1, mood: 0.4 },
    N: { body: { r: -0.06, sy: 1.03 }, head: { r: -0.05 }, earL: { r: -0.2 }, earR: { r: -0.16 }, band: { r: -0.15 }, arm: -0.1 },
    I: (s, c) => ({ earL: { r: c * 0.06 }, earR: { r: -c * 0.05 }, head: { r: c * 0.02, y: -s * 0.8 }, band: { r: c * 0.09 }, arm: s * 0.03 }),
  },
  biber: {
    W: { body: { r: -0.16, sx: 1.06, sy: 0.92, x: -3 }, head: { r: -0.1, y: 2 }, hat: { y: 1 }, log: { r: -0.3, y: -16, x: -8 }, tail: { r: 0.45 }, arm: -1, mood: -0.7 },
    S: { body: { r: 0.24, sx: 0.98, sy: 1.04, x: 7 }, head: { r: 0.08 }, hat: { y: -8, r: 0.14 }, tail: { r: -0.08, sx: 1.06 }, arm: 1, mood: 1 },
    O: { body: { r: 0.3, sx: 1.07, sy: 0.92, x: 9 }, head: { r: 0.14, y: 3 }, hat: { y: -11, r: 0.2 }, tail: { r: 0.1 }, arm: 1.1, mood: 0.5 },
    N: { body: { r: -0.05, sy: 1.03 }, head: { r: -0.04 }, hat: { y: 1 }, log: { y: 10, sx: 0.8, sy: 0.8 }, tail: { r: 0.12 }, arm: -0.4 },
    I: (s, c) => ({ head: { r: c * 0.025, y: -s * 0.8 }, log: { r: c * 0.02, y: -s * 0.6 }, tail: { r: Math.max(0, c) * 0.12 }, arm: 0 }),
  },
  bienen: {
    W: { body: { sx: 1.1, sy: 0.88 }, hat: { y: 2 }, arm: -1, mood: -0.8, t: 0.12 },
    S: { body: { sx: 0.9, sy: 1.14 }, hat: { y: -12, r: 0.16 }, arm: 1, mood: 1, t: 0.25 },
    O: { body: { sx: 1.06, sy: 0.95, r: 0.05 }, hat: { y: -5, r: -0.12 }, arm: 0.7, mood: 0.5, t: 0.37 },
    N: { body: { sx: 0.97, sy: 1.04, r: -0.03 }, hat: { y: 0 }, arm: 0.2, t: 0.6 },
    I: (s, c, t) => ({ t, hat: { r: c * 0.03 } }), n: 8,
  },
  maulwurf: {
    W: { body: { y: 6, sx: 1.07, sy: 0.82 }, hat: { y: 2, r: -0.05 }, arm: -1 },
    S: { body: { y: -8, sx: 0.93, sy: 1.12 }, hat: { y: -9, r: 0.12 }, arm: 1 },
    O: { body: { y: -2, sx: 1.03, sy: 0.98 }, hat: { y: -16, r: 0.26 }, arm: 1.15 },
    N: { body: { y: 0, sx: 1.02, sy: 0.96 }, hat: { y: 1 }, arm: -0.2 },
    I: (s, c) => ({ hat: { r: c * 0.025, y: -s * 0.6 }, arm: s * 0.08 }),
  },
  waschbaer: {
    W: { body: { sx: 1.05, sy: 0.93, r: 0.05 }, head: { r: 0.08, y: 2 }, gun: { x: 4, r: 0.03 }, tail: { r: -0.1 }, arm: -1, mood: -0.9 },
    S: { body: { r: -0.13, x: -5 }, head: { r: -0.05 }, hat: { y: -6, r: -0.08 }, gun: { x: -9, y: -2, r: -0.3 }, tail: { r: 0.24 }, arm: 1, mood: 0.7 },
    O: { body: { r: -0.17, x: -6, sy: 0.98 }, head: { r: 0.02 }, hat: { y: -9, r: -0.14 }, gun: { x: -7, y: -4, r: -0.46 }, tail: { r: 0.34 }, arm: 0.6, mood: 0.4 },
    N: { body: { r: 0.03 }, head: { r: 0.03 }, hat: { y: 1 }, gun: { x: 2, r: 0.09 }, tail: { r: -0.08 }, arm: 0 },
    I: (s, c) => ({ tail: { r: c * 0.09 }, head: { r: c * 0.03, y: -s * 0.8 }, gun: { r: s * 0.04 } }),
  },
  ente: {
    W: { body: { r: 0.12 }, head: { r: 0.1 }, flap: 0.05, mood: -0.4, t: 0.1 }, S: { body: { r: -0.2, y: -6 }, head: { r: 0.14 }, flap: 1, mood: 1, t: 0.3 }, O: { body: { r: -0.12, y: -9 }, head: { r: 0.06 }, flap: 0.8, t: 0.45 }, N: { body: { r: 0.05, y: -2 }, flap: 0.15, t: 0.7 },
    I: (s, c, t) => ({ t, flap: 0.5 - 0.5 * c, body: { y: c * 2.5, r: s * 0.03, sx: 1, sy: 1 }, head: { r: -s * 0.04 } }), n: 6, fly: 1,
  },
  dachs: {
    W: { body: { r: -0.05, sy: 1.05, sx: 0.98 }, head: { r: -0.1, y: -4 }, uL: -25, uR: -30, mood: 0.5 },
    S: { body: { sx: 1.05, sy: 0.93 }, head: { r: 0.1, y: 6 }, drum: { sx: 1.06, sy: 0.92 }, uL: 2, uR: 2, mood: -0.8 },
    O: { body: { sx: 0.98, sy: 1.03 }, head: { r: -0.03, y: -2 }, drum: { sx: 0.97, sy: 1.05 }, uL: -14, uR: -17, mood: 0.3 },
    N: { head: { y: 1 }, drum: { sx: 1.01, sy: 0.98 }, uL: -4, uR: -8 },
    I: (s, c) => ({ uL: -8 - s * 3, uR: -11 + s * 3, head: { r: s * 0.05, y: -Math.abs(c) } }),
  },
  hirsch: {
    W: { body: { r: 0.03, sx: 1.03, sy: 0.95 }, head: { r: 0.2, y: 7, x: 2 }, mood: -0.5 },
    S: { body: { r: -0.05, sx: 0.98, sy: 1.05 }, head: { r: -0.16, y: -6 } },
    O: { body: { r: -0.07, sy: 1.02 }, head: { r: -0.24, y: -4 } },
    N: { body: { sy: 0.99 }, head: { r: 0.05, y: 1 } },
    I: (s, c) => ({ head: { r: c * 0.03, y: -s * 0.9 } }),
  },
  hamster: {
    W: { body: { sx: 1.07, sy: 0.94, r: -0.05 }, backeL: { sx: 1.28, sy: 1.25 }, backeR: { sx: 1.28, sy: 1.25 }, mood: -1 },
    S: { body: { sx: 1, sy: 1.07, r: 0.05 }, maul: { sx: 1.12, sy: 1.12 } },
    O: { body: { sx: 1.12, sy: 0.98 }, maul: { sx: 1.38, sy: 1.34 } },
    N: { body: { sx: 1.1, sy: 0.9 }, backeL: { sx: 1.35, sy: 1.2 }, backeR: { sx: 1.35, sy: 1.2 }, blink: 1 },
    I: (s, c) => ({ backeL: { sx: 1 + s * 0.05, sy: 1 - s * 0.03 }, backeR: { sx: 1 - s * 0.05, sy: 1 + s * 0.03 } }),
  },
  krake: {
    W: { body: { sx: 1.08, sy: 0.88, y: 4 }, hat: { y: 2 }, arm: -1, mood: -0.5, t: 0.1 },
    S: { body: { sx: 0.93, sy: 1.12, y: -4 }, hat: { y: -16, r: 0.2 }, arm: 1, mood: 1, t: 0.24 },
    O: { body: { sx: 1.03, sy: 0.98 }, hat: { y: -20, r: 0.42 }, arm: 1.25, mood: 0.6, t: 0.34 },
    N: { body: { sx: 0.99, sy: 1.02 }, hat: { y: -3, r: 0.05 }, arm: 0.2, t: 0.6 },
    I: (s, c, t) => ({ t, hat: { r: c * 0.04, y: -Math.abs(s) } }), n: 8,
  },
  schaf: {
    W: { sling: { r: -0.12 }, body: { x: 3 }, ammo: { sy: 0.88, sx: 1.06 }, flag: 0.6 },
    S: { sling: { r: 1.55 }, body: { x: -7, r: -0.06 }, roll: -0.6, flag: -2 },
    O: { sling: { r: 1.98 }, body: { x: -9, r: -0.03 }, roll: -0.8, flag: -1 },
    N: { sling: { r: 0.12 }, body: { x: 1 }, ammo: { sx: 0.7, sy: 0.7, y: -9 }, roll: 0.1, flag: 1 },
    I: (s, c) => ({ flag: c, ammo: { sy: 1 + s * 0.035, sx: 1 - s * 0.02 }, sling: { r: 0 } }),
  },
  pilz: {
    W: { body: { sy: 0.92, sx: 1.05 }, hat: { sx: 1.09, sy: 0.84 }, arm: -1, t: 0.2 },
    S: { body: { sy: 1.09, sx: 0.96 }, hat: { sx: 0.96, sy: 1.12, y: -6, r: 0.06 }, arm: 1, t: 0.4 },
    O: { body: { sy: 1.02 }, hat: { sx: 1.1, sy: 0.95, y: -3, r: -0.08 }, arm: 1.2, t: 0.6 },
    N: { body: { sy: 0.98 }, hat: { sx: 0.98, sy: 1.03, r: 0.03 }, arm: 0.1, t: 0.85 },
    I: (s, c, t) => ({ t, hat: { r: c * 0.035, sy: 1 + s * 0.02 }, arm: s * 0.08 }), n: 8,
  },
  kaenguru: {
    W: { body: { r: -0.2, sx: 1.05, sy: 0.93, x: -4 }, head: { r: 0.06, y: 2 }, earL: { r: 0.16 }, earR: { r: 0.18 }, tail: { r: -0.12 }, joey: { y: 5 }, band: { r: -0.3 }, arm: -1, mood: -0.6 },
    S: { body: { r: 0.22, sx: 0.96, sy: 1.07, x: 9, y: -6 }, head: { r: 0.02 }, earL: { r: -0.4 }, earR: { r: -0.36 }, tail: { r: 0.3 }, joey: { y: -5 }, band: { r: 0.7 }, arm: 1, mood: 1 },
    O: { body: { r: 0.3, sx: 1.06, sy: 0.92, x: 11 }, head: { r: 0.1, y: 2 }, earL: { r: 0.2 }, earR: { r: 0.24 }, tail: { r: 0.1 }, joey: { y: 3 }, band: { r: 0.3 }, arm: 1.12, mood: 0.5 },
    N: { body: { r: -0.05, sy: 1.03 }, head: { r: -0.04 }, earL: { r: -0.14 }, earR: { r: -0.1 }, tail: { r: -0.05 }, joey: { y: -1 }, band: { r: -0.2 }, arm: -0.2 },
    I: (s, c) => ({ head: { r: c * 0.025, y: -s }, earL: { r: c * 0.06 }, earR: { r: -c * 0.05 }, joey: { y: s * 1.6 }, tail: { r: c * 0.05 }, band: { r: s * 0.1 }, arm: s * 0.05 }),
  },
  spinne: {
    W: { body: { y: 5, sx: 1.05, sy: 0.92 }, po: { r: -0.1, sx: 1.05 }, head: { r: -0.08, y: 2 }, hat: { y: 1 }, arm: -1, nd: -1, mood: -0.6 },
    S: { body: { y: -5, x: 6, r: 0.1, sy: 1.05, sx: 0.98 }, po: { r: 0.1, sx: 0.95, sy: 1.05 }, head: { r: 0.08 }, hat: { y: -4, r: 0.1 }, arm: 1, nd: 1, mood: 1 },
    O: { body: { y: 2, x: 7, r: 0.12, sx: 1.03, sy: 0.96 }, po: { r: 0.05 }, head: { r: 0.12 }, hat: { y: -6, r: -0.08 }, arm: 1.1, nd: 0.4, mood: 0.5 },
    N: { body: { y: -1, sy: 1.02 }, head: { r: -0.04 }, hat: { y: 1 }, arm: 0.2, nd: -0.6 },
    I: (s, c) => ({ body: { y: s * 1.4, sx: 1 + s * 0.01, sy: 1 - s * 0.015 }, po: { r: c * 0.03, sx: 1 + s * 0.02, sy: 1 + s * 0.02 }, head: { r: c * 0.02 }, nd: Math.sin(Math.atan2(s, c) * 2), arm: s * 0.04 }),
  },
  guertel: {
    W: { body: { y: 3, sx: 1.12, sy: 0.8, r: 0.08 }, head: { r: 0.4, y: 10, x: -4 }, tail: { r: 0.3 }, arm: -1, mood: -1 },
    S: { arm: 0.6 }, O: { arm: 1.1 },
    N: { body: { y: 2, sx: 1.1, sy: 0.88 }, head: { r: -0.14, y: 3 }, tail: { r: -0.3 }, arm: 0.9, mood: 1 },
    I: (s, c) => ({ head: { r: c * 0.035, y: -s }, tail: { r: c * 0.1 }, arm: s * 0.08 }),
  },
  frosch: {
    W: { body: { y: 5, sx: 1.1, sy: 0.84 }, head: { y: 3 }, cloud: { sx: 0.9, sy: 0.9 }, arm: -1, mood: -0.8, t: 0.1 },
    S: { body: { y: -8, sx: 0.93, sy: 1.12 }, head: { r: -0.05, y: -3 }, arm: 1, mood: 1, t: 0.25 },
    O: { body: { y: -3, sx: 1.03, sy: 0.98 }, head: { r: 0.05 }, arm: 1.12, mood: 0.6, t: 0.4 },
    N: { body: { y: 1, sx: 1.03, sy: 0.96 }, cloud: { sx: 0.55, sy: 0.55, y: 6 }, arm: 0.2, t: 0.7 },
    I: (s, c, t) => ({ t, head: { y: -s * 0.8 }, cloud: { x: c * 3, y: s * 2 }, arm: s * 0.05 }), n: 8,
  },
  ameise: {
    W: { body: { r: -0.08, sx: 1.04, sy: 0.95 }, head: { r: -0.08, y: 2 }, earL: { r: 0.2 }, earR: { r: 0.2 }, glas: { r: -0.16 }, arm: -1, mood: -0.7 },
    S: { body: { r: 0.05, x: 3 }, head: { r: 0.05, x: 2 }, earL: { r: -0.24 }, earR: { r: -0.2 }, po: { r: -0.08 }, glas: { r: 0.05, sx: 1.04, sy: 1.04 }, arm: 1, mood: 0.6 },
    O: { body: { r: 0.06, x: 3, sy: 0.985 }, head: { r: 0.06, x: 2, y: 1 }, earL: { r: 0.1 }, earR: { r: 0.12 }, po: { r: 0.03 }, glas: { r: 0.02 }, arm: 0.9, mood: 0.5 },
    N: { body: { r: -0.02 }, head: { r: -0.03 }, earL: { r: -0.06 }, earR: { r: -0.05 }, glas: { r: -0.05 }, arm: 0.1 },
    I: (s, c) => ({ head: { r: c * 0.025, y: -s * 0.8 }, earL: { r: c * 0.1 }, earR: { r: s * 0.1 }, po: { sx: 1 + s * 0.02, sy: 1 + s * 0.02 }, glas: { r: c * 0.025 }, arm: s * 0.03 }),
  },
  chamaeleon: {
    W: { body: { x: -5, sx: 1.06, sy: 0.93 }, head: { r: -0.1, x: -3 }, tail: { r: 0.12, sx: 0.92, sy: 0.92 }, arm: -1, mood: -0.4, t: 0.1 },
    S: { body: { x: 7, r: 0.06, sx: 1.04 }, head: { r: 0.07, x: 4 }, tail: { r: -0.2, sx: 1.08, sy: 1.08 }, arm: 1, mood: 1, t: 0.2 },
    O: { body: { x: 8, r: 0.07, sy: 0.97 }, head: { r: 0.1, x: 4, y: 2 }, tail: { r: -0.1 }, arm: 0.8, mood: 0.5, t: 0.35 },
    N: { body: { x: -1, sy: 1.02 }, head: { r: -0.04 }, tail: { r: 0.06 }, arm: 0, t: 0.6 },
    I: (s, c, t) => ({ t, body: { y: s * 0.8, x: c * 1.2, sx: 1, sy: 1 }, head: { r: c * 0.02 }, tail: { r: c * 0.04 }, arm: s * 0.03 }), n: 8,
  },
  elster: {
    W: { body: { y: 7, sx: 1.1, sy: 0.84, r: 0.05 }, head: { y: 3, r: 0.12 }, tail: { r: 0.3 }, wing: { r: 0.12 }, arm: -1, mood: -0.7 },
    S: { body: { y: -24, x: 14, r: 0.3, sx: 0.92, sy: 1.12 }, head: { r: -0.1 }, tail: { r: -0.45 }, wing: { r: -0.1 }, arm: 1, mood: 1 },
    O: { weg: 1, t: 0.1 },
    N: { body: { y: 3, sx: 1.07, sy: 0.92 }, head: { y: 2 }, tail: { r: -0.35 }, wing: { r: -0.15 }, arm: 0.35, mood: 0.6 },
    I: (s, c) => ({ head: { r: c * 0.07, y: -s * 0.8 }, tail: { r: c * 0.07 }, wing: { r: s * 0.03 }, arm: s * 0.05 }),
  },
  elefant: {
    W: { body: { y: 4, sx: 1.07, sy: 0.93 }, head: { r: -0.06, y: 3 }, earL: { r: 0.2, sx: 0.88 }, earR: { r: -0.2, sx: 0.88 }, trunk: { sy: 0.93 }, ente: { y: 3 }, arm: -1, mood: -0.7 },
    S: { body: { y: -5, sx: 0.96, sy: 1.05 }, head: { r: 0.05, y: -2 }, earL: { r: -0.2, sx: 1.08 }, earR: { r: 0.2, sx: 1.08 }, trunk: { sx: 1.05, sy: 1.05 }, ente: { y: -6, r: -0.2 }, arm: 1, mood: 0.9, w: -2 },
    O: { body: { y: -2, sx: 1.02, sy: 0.99 }, head: { r: -0.04 }, earL: { r: -0.08 }, earR: { r: 0.08 }, trunk: { sx: 0.97, sy: 1.03 }, ente: { y: 2, r: 0.14 }, arm: 0.7, mood: 0.7, w: 2 },
    N: { body: { y: 1 }, head: { r: 0.03 }, earL: { r: 0.08 }, earR: { r: -0.08 }, trunk: { sy: 0.98 }, ente: { r: -0.08 }, arm: 0.35, w: 1 },
    I: (s, c) => ({ head: { r: c * 0.025 }, earL: { r: s * 0.09 }, earR: { r: -s * 0.09 }, trunk: { r: c * 0.03 }, ente: { y: s * 1.6, r: c * 0.08 }, arm: s * 0.08, w: s * 1.2 }),
  },
  faultier: {
    W: { matte: { r: -0.05, y: 2 }, body: { sy: 1.05 }, head: { r: -0.12, y: -2 }, zipfel: { r: -0.2 }, arm: -0.4, kuschel: { r: 0.1 }, gaehn: 0.4, mobile: { r: 0.1 } },
    S: { matte: { r: 0.04, y: -1 }, body: { sy: 0.97 }, head: { r: -0.2, y: -5, sx: 1.04, sy: 1.05 }, zipfel: { r: 0.3 }, arm: 1, kuschel: { r: -0.14 }, gaehn: 1.15, mobile: { r: -0.16 } },
    O: { matte: { r: 0.05 }, head: { r: -0.13, y: -3 }, zipfel: { r: 0.16 }, arm: 0.8, kuschel: { r: -0.05 }, gaehn: 0.95, mobile: { r: -0.05 } },
    N: { matte: { r: -0.02 }, head: { r: 0.08, y: 3 }, zipfel: { r: -0.1 }, arm: 0.1, gaehn: 0.12, mobile: { r: 0.08 } },
    I: (s, c) => ({ matte: { r: c * 0.022 }, body: { sx: 1 - s * 0.01, sy: 1 + s * 0.035 }, head: { r: 0.05 + s * 0.02, y: 1 - s }, zipfel: { r: c * 0.06 }, mobile: { r: c * 0.07 }, saege: { r: c * 0.04 }, blase: s, arm: s * 0.05 }), n: 8,
  },
  aal: {
    W: { body: { y: 4, sx: 1.06, sy: 0.92 }, head: { r: -0.1, y: 2 }, tail: { r: 0.14 }, hat: { sy: 0.9 }, arm: -1, mood: -0.7 },
    S: { body: { y: -3, sx: 0.96, sy: 1.05 }, head: { r: 0.1 }, tail: { r: -0.25 }, hat: { sx: 1.14, sy: 1.14 }, arm: 1, mood: 1 },
    O: { body: { sx: 1.02, sy: 0.99 }, head: { r: -0.05 }, tail: { r: 0.12 }, hat: { sx: 1.05, sy: 1.05 }, arm: 0.6, mood: 0.8 },
    N: { head: { r: 0.04 }, tail: { r: -0.06 }, arm: 0.2 },
    I: (s, c) => ({ body: { sx: 1 - s * 0.012, sy: 1 + s * 0.02 }, head: { r: c * 0.04 }, tail: { r: s * 0.07 }, arm: s * 0.09 }), n: 8,
  },
  garde: {
    W: { body: { r: -0.1, x: -4, sx: 1.05, sy: 0.94 }, busch: { r: -0.16 }, fahne: { sx: 0.9 }, arm: -1, mood: -0.5 },
    S: { body: { r: 0.09, x: 6, sy: 1.05, sx: 0.97 }, busch: { r: 0.3 }, fahne: { sx: 1.08, r: 0.05 }, arm: 1, mood: 1 },
    O: { body: { r: 0.12, x: 8, sx: 1.03, sy: 0.97 }, busch: { r: 0.1 }, fahne: { sx: 1.02, r: -0.05 }, arm: 0.9, mood: 0.5 },
    N: { body: { r: -0.03, sy: 1.02 }, busch: { r: -0.12 }, arm: 0.1 },
    I: (s, c) => ({ busch: { r: c * 0.07 }, fahne: { sx: 1 + c * 0.05, r: s * 0.035 }, arm: s * 0.05 }),
  },
  lama: {
    W: { body: { r: -0.05, sx: 1.03, sy: 0.96, x: -3 }, head: { r: -0.24, y: 2 }, earL: { r: 0.3 }, earR: { r: 0.3 }, hat: { r: -0.08 }, tail: { r: 0.3 }, arm: -1, mood: -0.6 },
    S: { body: { r: 0.04, x: 5, sx: 1.03 }, head: { r: 0.3, x: 4, y: 3 }, earL: { r: -0.5 }, earR: { r: -0.45 }, hat: { r: 0.12, y: -3 }, tail: { r: -0.5 }, arm: 1, mood: 0.9 },
    O: { body: { r: 0.05, x: 5, sy: 0.98 }, head: { r: 0.22, x: 3, y: 4 }, earL: { r: -0.2 }, earR: { r: -0.2 }, hat: { r: -0.06 }, tail: { r: -0.2 }, arm: 0.7, mood: 0.3 },
    N: { body: { r: -0.01 }, head: { r: -0.07, y: -1 }, earL: { r: 0.12 }, earR: { r: 0.1 }, tail: { r: 0.2 }, arm: 0 },
    I: (s, c) => ({ head: { r: c * 0.025, y: -s * 0.8 }, earL: { r: s * 0.07 }, earR: { r: -c * 0.07 }, tail: { r: c * 0.12 }, arm: s * 0.05 - 0.05 }),
  },
  maus: {
    W: { body: { r: -0.14, sx: 1.04, sy: 0.95, x: -3 }, head: { r: -0.07, y: 2 }, earL: { r: 0.12 }, earR: { r: 0.1 }, hat: { r: -0.1, sy: 0.92 }, tail: { r: 0.2 }, ofen: { sy: 0.97 }, arm: -1, mood: 0.4 },
    S: { body: { r: 0.16, x: 7, sx: 0.97, sy: 1.05 }, head: { r: 0.08, x: 2 }, earL: { r: -0.28 }, earR: { r: -0.2 }, hat: { r: 0.16, sy: 1.1 }, tail: { r: -0.3 }, ofen: { sy: 1.03 }, arm: 1, mood: 1 },
    O: { body: { r: 0.2, x: 8, sx: 1.03, sy: 0.96 }, head: { r: 0.1, x: 2, y: 2 }, earL: { r: 0.12 }, earR: { r: 0.12 }, hat: { r: 0.06, sy: 0.96 }, tail: { r: -0.12 }, arm: 1.1, mood: 0.5 },
    N: { body: { r: -0.03, sy: 1.02 }, head: { r: -0.04 }, earL: { r: -0.05 }, hat: { r: -0.06 }, tail: { r: 0.1 }, arm: 0.2 },
    I: (s, c) => ({ head: { r: c * 0.03, y: -s * 0.8 }, earL: { r: s * 0.05 }, earR: { r: -s * 0.05 }, hat: { r: c * 0.04, sy: 1 + s * 0.02 }, tail: { r: c * 0.1 }, ofen: { sx: 1 + c * 0.008, sy: 1 - c * 0.012 }, arm: s * 0.06 }),
  },
  nashorn: {
    W: { body: { x: -7, r: -0.07, sx: 1.05, sy: 0.95 }, head: { r: 0.3, y: 6 }, tail: { r: 0.5 }, earL: { r: -0.4 }, earR: { r: -0.35 }, fahne: { r: -0.12 }, vogel: { y: -5 }, arm: -1, mood: -0.8 },
    S: { body: { x: 16, r: 0.05, sx: 1.08, sy: 0.96 }, head: { r: 0.18, x: 4, y: 3 }, tail: { r: -0.6 }, earL: { r: -0.6 }, earR: { r: -0.5 }, fahne: { r: 0.2 }, vogel: { y: -22, x: -10 }, arm: 1, mood: 1 },
    O: { weg: 1, t: 0.1 },
    N: { body: { sx: 1.03, sy: 0.96 }, head: { r: 0.06, y: 3 }, tail: { r: 0.2 }, vogel: { y: -3 }, fahne: { r: -0.05 }, arm: 0, mood: 0.4 },
    I: (s, c) => ({ head: { r: c * 0.03, y: -s }, tail: { r: c * 0.25 }, earL: { r: s * 0.1 }, earR: { r: c * 0.09 }, fahne: { r: c * 0.03 }, vogel: { y: -Math.max(0, s) * 2.5, r: c * 0.05 }, arm: -Math.max(0, s) * 0.12 }),
  },
  kroete: {
    W: { body: { r: -0.09 }, head: { r: -0.08, y: 2 }, hat: { r: -0.05 }, beinL: { r: -0.2 }, beinR: { r: -0.25 }, rad1: { r: 0.35 }, rad2: { r: -0.5 }, pendel: 0.5, zeit: -1.4, arm: -1, mood: -0.5 },
    S: { body: { r: 0.1 }, head: { r: 0.1, x: 2 }, hat: { r: 0.08 }, beinL: { r: 0.35 }, beinR: { r: 0.3 }, rad1: { r: -0.35 }, rad2: { r: 0.45 }, pendel: -0.6, zeit: -3.6, arm: 1, mood: 1 },
    O: { body: { r: 0.06 }, head: { r: 0.05, x: 1, y: 1 }, hat: { r: -0.05 }, beinL: { r: 0.1 }, beinR: { r: 0.05 }, rad1: { r: -0.7 }, rad2: { r: 0.9 }, pendel: 0.35, zeit: -5.8, arm: 0.9, mood: 0.7 },
    N: { body: { r: -0.05 }, head: { r: -0.03 }, beinL: { r: -0.1 }, beinR: { r: -0.08 }, pendel: -0.2, zeit: -7, arm: 0.2 },
    I: (s, c) => ({ body: { r: s * 0.035 }, head: { r: -s * 0.02 }, beinL: { r: c * 0.06 }, beinR: { r: c * 0.06 }, pendel: s * 0.24, zeit: -0.9, arm: s * 0.03 }), n: 8,
  },
  schnappi: {
    W: { body: { y: 2, sx: 1.05, sy: 0.94 }, head: { r: -0.18, y: 3 }, blattL: { r: 0.3 }, blattR: { r: -0.3 }, kopfL: { r: 0.12 }, kopfR: { r: -0.1 }, maul: 1.25, kipp: -0.1, arm: -1, mood: 0.8 },
    S: { body: { sx: 0.97, sy: 1.04 }, head: { r: 0.3, x: 4, y: 4 }, blattL: { r: -0.25 }, blattR: { r: 0.25 }, kopfL: { r: -0.14 }, kopfR: { r: 0.16 }, maul: 0, kipp: 0.2, arm: 1, mood: -0.7, voll: 1 },
    O: { body: { sx: 1.03, sy: 0.97 }, head: { r: 0.05, y: 2 }, blattL: { r: 0.08 }, blattR: { r: -0.06 }, kopfL: { r: 0.06 }, kopfR: { r: -0.05 }, maul: 0.02, kipp: -0.12, arm: 0.5, mood: 0.5, voll: 0.72 },
    N: { body: { sy: 1.02 }, head: { r: -0.05 }, blattL: { r: -0.04 }, maul: 0.1, kipp: -0.05, arm: 0.1, voll: 0.3 },
    I: (s, c) => ({ head: { r: c * 0.045, y: -s }, blattL: { r: s * 0.06 }, blattR: { r: -s * 0.06 }, kopfL: { r: c * 0.05 }, kopfR: { r: -c * 0.05 }, maul: 0.42 + s * 0.12, arm: s * 0.06 }), n: 8,
  },
  katze: {
    W: { body: { r: -0.1, sx: 1.06, sy: 0.9, x: -4 }, head: { r: -0.08, y: 3 }, earL: { r: -0.2 }, earR: { r: 0.2 }, tail: { r: 0.22 }, hat: { r: -0.05 }, arm: -1, mood: -0.5 },
    S: { body: { r: 0.12, sx: 0.97, sy: 1.05, x: 8 }, head: { r: 0.08, x: 3 }, earL: { r: -0.4 }, earR: { r: 0.36 }, tail: { r: -0.3 }, hat: { r: 0.05 }, arm: 1, mood: 1 },
    O: { body: { r: 0.16, sx: 1.04, sy: 0.96, x: 9 }, head: { r: 0.1, x: 3, y: 2 }, earL: { r: -0.2 }, earR: { r: 0.2 }, tail: { r: -0.4 }, arm: 1.1, mood: 0.7 },
    N: { body: { r: -0.03, sy: 1.02 }, head: { r: -0.04 }, earL: { r: 0.06 }, tail: { r: 0.12 }, arm: 0.2 },
    I: (s, c) => ({ head: { r: c * 0.03, y: -s * 0.7 }, earL: { r: s * 0.05 }, earR: { r: -c * 0.05 }, tail: { r: c * 0.1 }, arm: s * 0.04 }),
  },
  ziege: {
    W: { body: { r: -0.05, sx: 1.04, sy: 0.95 }, head: { r: -0.2, y: 2 }, bauch: { sx: 1.06, sy: 1.04 }, earL: { r: 0.2 }, earR: { r: -0.2 }, hat: { r: -0.08 }, tail: { r: 0.2 }, arm: -1, mood: -0.5 },
    S: { body: { r: 0.05, sx: 0.98, sy: 1.03 }, head: { r: 0.12, x: 4 }, bauch: { sx: 0.96, sy: 0.97 }, earL: { r: 0.5 }, earR: { r: -0.4 }, hat: { r: 0.1, y: -3 }, tail: { r: -0.5 }, arm: 1, mood: 1 },
    O: { body: { r: 0.04 }, head: { r: 0.08, x: 3, y: 2 }, earL: { r: 0.3 }, earR: { r: -0.2 }, tail: { r: -0.2 }, arm: 0.7, mood: 0.6 },
    N: { body: { sy: 1.02 }, head: { r: -0.05 }, earL: { r: -0.1 }, tail: { r: 0.12 }, arm: 0.1 },
    I: (s, c) => ({ head: { r: c * 0.028, y: -s * 0.8 }, bauch: { sx: 1 + s * 0.012 }, earL: { r: s * 0.08 }, earR: { r: c * 0.07 }, tail: { r: c * 0.2 }, arm: s * 0.04 }),
  },
  mini: { W: { rec: -3 }, S: { rec: 13, body: { x: -3, r: -0.05 }, mood: 1 }, O: { rec: 8, body: { x: -2 } }, N: { rec: -1 }, I: s => ({ body: { y: s * 0.7 } }) },
  phoenix: { W: { flap: 0 }, S: { flap: 1 }, O: { flap: 0.8 }, N: { flap: 0.2 }, I: (s, c) => ({ flap: 0.5 - 0.5 * c }), n: 6, fly: 1 },
};

/** Drehpunkte, damit Fusions-Verkleidungen an Kopf und Rumpf mitwandern */
export const HEADJ = { baer: ['head', 0, -58], fuchs: ['head', 2, -46], stinktier: ['head', 2, -40], hoernchen: ['head', 3, -40], eule: ['head', 0, -48], hase: ['head', 4, -40], biber: ['head', 2, -44], waschbaer: ['head', 4, -40], ente: ['head', 18, -52], dachs: ['head', 2, -42], hirsch: ['head', 2, -46], pilz: ['hat', 2, -44], maulwurf: ['hat', 0, -64], kaenguru: ['head', 4, -64], spinne: ['head', 6, -34], guertel: ['head', 4, -56], frosch: ['head', 2, -74], ameise: ['head', 2, -50], chamaeleon: ['head', 24, -48], elster: ['head', 4, -72], elefant: ['head', 0, -58], faultier: ['head', 14, -58], aal: ['head', 10, -84], lama: ['head', 12, -44], maus: ['head', 6, -48], nashorn: ['head', 16, -44], kroete: ['head', 8, -62], schnappi: ['head', 0, -44], katze: ['head', 8, -58], ziege: ['head', 18, -82] };
export const BODYP = { bienen: [0, -16], ente: [0, -46], krake: [0, -20], frosch: [0, -34], chamaeleon: [0, -14], elster: [0, -14], elefant: [0, -8], aal: [0, -26], garde: [14, 0], lama: [0, 0], maus: [6, 0], nashorn: [-8, 0], kroete: [4, 4], schnappi: [0, -4], katze: [0, 0], ziege: [0, -28] };

export const WIND = 2, ATK = 7; // Bilder 0,1 = ausholen, ab 2 = Schlag
export const ATK_MS = [75, 95, 45, 75, 80, 85, 90];
export const idleN = k => (ANIM[k] && ANIM[k].n) || 6;
/** Bild f: 'i0'..'iN' Ruhe, 'b' Blinzeln, 'a0'..'a6' Angriff → [Haltung, act] */
export function frame(k, f) {
  const A = ANIM[k]; if (!A) return [null, 0];
  if (f[0] === 'w' && (k === 'elster' || k === 'nashorn')) return [{ weg: 1, t: +f[1] / 4 }, 0]; // unterwegs: das leere Nest, der leere Startplatz
  if (f[0] === 'w') return [{ weg: [1, -0.9, 0.6, -0.35][+f[1]] || 0.01, band: { r: [0.16, -0.12, 0.07, -0.03][+f[1]] || 0 } }, 0]; // unterwegs (Gürteltier): die Feder wippt aus
  if (f[0] === 'i' || f === 'b') {
    const t = f === 'b' ? 0 : +f.slice(1) / idleN(k), s = sin(t * P2), c = sin(t * P2 - 1.2), p = A.I(s, A.fly || A.n ? Math.cos(t * P2) : c, t);
    if (!p.body) p.body = { sx: 1 - s * 0.012, sy: 1 + s * 0.02 };
    if (f === 'b') p.blink = 1; return [p, 0];
  }
  const rest = { ...A.I(0, 0, 0) }, i = +f.slice(1);
  switch (i) {
    case 0: return [mix(rest, A.W, 0.62), 0];
    case 1: return [A.W, 0];
    case 2: return [A.S, 1];
    case 3: return [A.O, 1];
    case 4: return [mix(A.O, A.N, 0.5), 1];
    case 5: return [A.N, 0];
    default: return [mix(A.N, rest, 0.6), 0];
  }
}
