// Skins unterwegs: Elster im Flug, Nashorn im Galopp, rollendes Gürteltier, laufende Schafe, die Garde und Schnappis Maul sind gezeichnet und nicht gemalt.
// Darum wird hier nichts umgefärbt, sondern der Malstift bekommt andere Farben (tausch) und an den Haken g.zub(Ort, …) in laeufer.js das passende Zubehör.
import { bei, feder, nackenschild, federhut } from './skins.js';
const { cos, sin, PI } = Math;
/** Gefieder und Zubehör in Figureneinheiten: Die Läufer rechnen in den Bildpunkten ihrer Vorlage, mal = Bildpunkte je Einheit */
const inMasz = (g, x, y, r, mal, l, fn) => { const c = g.c, w = g.w; c.save(); c.translate(x, y); c.rotate(r); c.scale(mal, mal); g.w = l; fn(); g.w = w; c.restore(); };
export const LAUF = {
  elster: { tausch: { '#3a405e': '#0c9a9c', '#2f3555': '#0a7f88', '#20264a': '#04444f', '#22b299': '#ff9a2e', '#2f6fd6': '#f7489e', '#5d6277': '#ff9e36', '#393d52': '#a8480a', '#2b3150': '#087478', '#fdf9f0': '#ffd640', '#c9bfb4': '#d98a10' },
    zub: (g, ort, x, y) => { if (ort === 'schwanz') for (const [r, f, d, h] of [[-1.3, '#ff8a2e', '#a8400a', '#ffe27a'], [-1.72, '#f7489e', '#8a0f5a', '#7ff0e0']]) inMasz(g, -70, 4, r, 3.4, 2.5, () => feder(g, 0, 0, 56, 17, 0, f, d, h)); else if (ort === 'schopf') for (const [r, l, f, d, h] of [[-1.15, 27, '#f7489e', '#8a0f5a', '#ffe27a'], [-0.72, 30, '#ff8a2e', '#a8400a', '#7ff0e0'], [-0.3, 26, '#ffd640', '#b0780a', '#f7489e']]) inMasz(g, x - 14, y - 74, r, 3, 2.5, () => feder(g, 0, 0, l, 11, 0, f, d, h)); } },
  guertel: { tausch: { '#a87343': '#b4bdd0', '#6d4524': '#4a5168', '#c4905c': '#cdd5e4', '#855a33': '#68708a', '#88a5ca': '#5f92e8', '#4a6590': '#24407c', '#a9c0de': '#8db2f2', '#647fa8': '#3a5fae', '#e3a93c': '#ffcf3f', '#996a1c': '#a86a0a' },
    zub: (g, ort, r) => inMasz(g, r * 0.12, -r * 0.92, 0.1, r / 29, 2.4, () => { const f = '#e2354f', d = '#8a1226'; g.shape([[-2, 3], [-3, -10], [-10, -19], [-22, -22], [-34, -15], [-38, -4, 1], [-28, -6], [-27, 0, 1], [-19, -5], [-14, 2, 1], [-9, -3], [-5, 4]], { fill: f, shade: d, w: 58 / r + 1, in: q => q.stroke([[-2, 0], [-7, -11], [-17, -16], [-30, -12]], 2.4, '#ff9aa4') }); }) },
  schaf: { tausch: { '#faf2e3': '#ffbfe0', '#bfaaa6': '#d877b4', '#4e495c': '#8fdcf2', '#262231': '#3a8fb8', '#fbf5e2': '#ffb6dc' } },
  nashorn: { tausch: { '#a2acbb': '#5cc072', '#69748c': '#1f5f45', '#8792a4': '#46a05e', '#b7bdca': '#a8dc8c', '#838da2': '#2f8f5c', '#b9c0cd': '#a4dc8a', '#8d98ab': '#4aa862', '#d6dce5': '#f3e6b4', '#98a2b6': '#a8925c' },
    zub: (g, ort, w) => { const F = w === 'a' ? ['#ffc93f', '#a8620a', '#e2354f'] : w === 'b' ? ['#a06ae0', '#4a2590', '#ffd34d'] : ['#ff9348', '#a8400e', '#ffd34d']; inMasz(g, 292, 836, -0.3, 3.4, 2.6, () => nackenschild(g, 44, 46, F[0], F[1], F[2])); } },
  garde: { tausch: { '#d3dbe8': '#5a6fc8', '#8f99b4': '#151c44', '#b4bcd1': '#33458e' },
    zub: (g, ort, gold) => inMasz(g, 262, 778, 0.02, 3.9, 2.4, () => (gold ? federhut(g, '#a82a3e', '#4d0c1a', '#ffcf45') : federhut(g, '#33458e', '#151c44', '#ffcf45'))) },
  schnappi: { kopf: { f: '#85522a', d: '#3a1f0c', hi: '#c99360' },
    zub: g => { for (const [n, k, f, d, o] of [[13, 1.04, '#ff9f1c', '#a8500a', 0.1], [13, 0.96, '#ffd12e', '#c97f0a', 0.34]]) for (let i = 0; i < n; i++) { const a = o + i / n * PI * 2; bei(g, 20 + cos(a) * 36 * k, -6 + sin(a) * 30 * k, a + PI / 2, 1, () => g.shape([[-6, 8], [-8.6, -3], [-5.4, -13], [0, -19, 1], [5.4, -13], [8.6, -3], [6, 8]], { fill: f, shade: d, w: 2.6 })); } } },
};
/** Malstift für einen Läufer im Skin seines Turms k einrichten */
export function kleide(g, k) { const L = LAUF[k]; if (!L) return; g.tausch = L.tausch; g.kopf = L.kopf; if (L.zub) g.zub = (...a) => { const t = g.tausch; g.tausch = null; L.zub(g, ...a); g.tausch = t; }; }
