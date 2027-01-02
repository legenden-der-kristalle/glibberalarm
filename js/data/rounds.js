import { EI, ENEMIES, CAMO, REGEN, CRUST } from './enemies.js';

// Kurzschrift: <Typ><Anzahl><Flags>/<Abstand in Ticks>[+Startversatz]
// Flags: * getarnt, ~ sprudelnd (wächst nach), # doppelte Kruste
const TABLE = `
w16/24
w28/18
w18/16 b6/26+180
w12/14 b18/20+90
b30/16
w20/8 k7/30+60
b22/14 k10/24+120
w24/7 b16/12+120 k14/18+220
k30/15
b40/9 k18/14+200
k22/12 z6/34+90
z14/24 b30/9+60
k36/9 z10/26+150
w60/4 z16/18+120
z26/15 k20/10+200
h8/36 z18/15+90
k18~/16 z16/16+200
h18/22 k40/7+60
z40/9 h10/20+220
W1/1+60 h10/24+200
k30*/12 h12/20+90
l6/40 h20/16+60
h36/11 z30~/9+180
c7/36 l5/40+120 z40/7+60
h30~/12 l8/28+120
a4/70 h28/14+60
c12/28 l10/28+160 k30/8+60
z24*/12 h26/13+200
a9/36 l12/20+90 c12/20+240
W2/220+30 l10/24+90 h24/11+260
h30*/12 c14/20+160
m5/60 l22/13+60 z60/5+160
a14/24 h50~/7+90
m12/30 c26/12+80
l34/9 c34/9+180 h30*/9+60
m18/22 a16/20+120
r4/80 h90/5+60
m24/17 l30*/11+140
r9/42 c40/8+100 a14/22+200
P1/1+60 m12/22+260
r14/28 h90*/5+80
m36/12 l50~/8+100
r18~/24 a26/14+140
o3/110 r12/30+120 m24*/15+200
W5/60 r18/22+120
o6/64 m46/10+80
r30*/16 c70/6+120
o9/44 r24~/18+100
a50/8 m50/9+90 r16/24+200
P3/170+30 o8/44+200
o14/32 r30/14+60
r40~/14 l60*/8+120
W9/34 o14/30+150
o20/24 m70*/7+90
r30/15+30 G1/1+500
P3/150 o14/28+120
o28~/19 r40*/13+140
W12/28 P2/200+100
G2/200+40 o28/18+120
T1/1+60 o24/20+200
o40/14 r70/8+80
P7/80 m120*/4+120
G4/110 o36~/14+140
o56#/12 r60~/9+90
P10/56 G3/120+160
T2/300 o44/12+90
r150*/4 o50/11+120
P14/40 o50~/11+100
G9/50 o60*/10+90
T4/170 P8/70+160
o110/7 G6/70+100
P20/30 r160~/4+90
T5/140 G9/50+120
o120#/6 P14/40+100
G18/28 P16/36+110
T8/100 o110*/6+90
P32/20 G14/34+100
T9/90 o150~#/5+110
G30/18 T6/120+90
D1/1+60 P20/36+260
T13/64 G22/22+120
o220*#/4 P32/20+100
D2/360 T8/80+180
G48/12 T12/64+90
P64#/11 o200/4+120
D3/260 G30/18+140
T24/38 P50/13+90
D4/200 o260*#/3+90
G70#/9 T18/46+120
D6/140 T16/50+160
T34#/28 G60/10+100
D8/110 P80#/9+90
G110#/6 D5/140+120
T44#/24 D6/130+160
D12/80 G80#/8+100
P160#/5 D10/90+120
D15/70 T36#/28+140
G160#/5 D12/80+100
D18#/68 T42#/26+180
K1/1+90 D8/170+200 G40#/18+400
P190#/4 T30#/30+90
G170#/5 D14/78+100
T60#/18 D10/90+140
P240~#/4 G120#/7+90
D14#/64 T40/26+150
G220#/4 T50#/22+100
D20/62 P200#/5+90
T90#/13 G90#/9+120
D18#/52 T36#/26+150
K2/300+90 D10/160+240 G60#/14+420`.trim().split('\n');

/** eine Runde aus der Kurzschrift */
export function parse(line) {
  return line.trim().split(/\s+/).map(tok => {
    const m = /^([a-zA-Z])(\d+)([*~#]*)\/(\d+)(?:\+(\d+))?$/.exec(tok);
    if (!m) throw new Error('Rundenfehler: ' + tok);
    const f = (m[3].includes('*') ? CAMO : 0) | (m[3].includes('~') ? REGEN : 0) | (m[3].includes('#') ? CRUST : 0);
    return { t: EI[m[1]], f, n: +m[2], gap: +m[4], at: +(m[5] || 0) };
  });
}
export const ROUNDS = TABLE.map(parse);

// ---------- Kuchendämmerung: nur zu zweit ----------
/** eigene Schlussrunden 111 bis 120 */
const NACHT = `
G240~#/4 D16#/60+120
T80#/16+30 P220#/4+120
D26/50 G110#/8+100
r300*#/2 T60#/20+120 D12#/70+200
P280~#/3 D20#/54+120
K1/1+60 T70#/18+240 G80#/10+500
G300#/3 D24#/46+140
T110#/12 P240#/4+100
D34#/40 G140#/7+120
K3/420+90 D14#/120+260 G90#/12+520`.trim().split('\n').map(parse);
const EINE = [CAMO, REGEN, CAMO, CRUST, CAMO, REGEN, CRUST], ZWEI = [CAMO | REGEN, CRUST | REGEN, CAMO | CRUST];
/** Finstere Runden: In jeder fünften Runde haben alle Glibber etwas zusätzlich. Erst eine Eigenschaft, ab Runde 55 zwei, ab Runde 110 alle drei. 0 = gewöhnliche Runde */
export const finster = r => r % 5 || r < 1 ? 0 : r < 20 ? REGEN : r < 55 ? EINE[(r - 20) / 5] : r < 110 ? ZWEI[(r - 55) / 5 % 3] : CAMO | REGEN | CRUST;
const nacht = new Map(); // fertige Runden merken, sie werden oft gebraucht
function nachtDef(r) {
  let l = nacht.get(r); if (l) return l; const f = finster(r); l = r > ROUNDS.length && r <= ROUNDS.length + NACHT.length ? NACHT[r - ROUNDS.length - 1] : roundDef(r);
  if (f) l = l.map(g => ({ ...g, f: g.f | (ENEMIES[g.t].boss ? f & ~CAMO : f) })); // Bosse tarnen sich nicht
  if (nacht.size > 40) nacht.clear(); nacht.set(r, l); return l;
}

/** Was in Runde r kommt. Nach der letzten Runde der Liste beginnt das Freispiel und wächst gleichmäßig weiter. D = Schwierigkeit (Eintrag aus DIFFS) oder Stufe der Geschichte */
export function roundDef(r, D) {
  if (D && D.runden) return D.runden[Math.min(r, D.runden.length) - 1]; // Stufe der Geschichte, siehe geschichte.js
  if (D && D.duo) return nachtDef(r);
  if (r <= ROUNDS.length) return ROUNDS[r - 1];
  const x = r - ROUNDS.length, k = 2 + x * 0.35;
  const c = n => Math.max(1, Math.floor(n * k));
  if (r % 10 === 0) return [{ t: EI.K, f: 0, n: 2 + Math.floor(x / 10), gap: 240, at: 60 }, { t: EI.D, f: CRUST, n: c(10), gap: 60, at: 200 }];
  switch (r % 4) {
    case 0: return [{ t: EI.D, f: CRUST, n: c(12), gap: 60, at: 30 }, { t: EI.G, f: CRUST, n: c(60), gap: 9, at: 90 }];
    case 1: return [{ t: EI.G, f: CRUST | REGEN, n: c(110), gap: 6, at: 30 }, { t: EI.T, f: CRUST, n: c(24), gap: 34, at: 90 }];
    case 2: return [{ t: EI.T, f: CRUST, n: c(44), gap: 20, at: 30 }, { t: EI.D, f: 0, n: c(8), gap: 80, at: 90 }];
    default: return [{ t: EI.P, f: CRUST, n: c(130), gap: 5, at: 30 }, { t: EI.D, f: CRUST, n: c(9), gap: 80, at: 90 }];
  }
}
const layers = l => l.reduce((s, g) => s + g.n * ENEMIES[g.t].total, 0);
export function roundTotal(r, D) { return layers(roundDef(r, D)); }

// ---------- Gemeinsam: dieselbe Runde in mehreren Schüben ----------
/** So viele können höchstens zusammen spielen */
export const PLAETZE = 4;
/** Zu dritt und zu viert: um wie viel mehr Glibber kommen als zu zweit und um wie viel mehr Bosse aushalten. Stelle = Zahl der Personen */
export const KOPF = [1, 1, 1, 1.4, 1.8], KOPF_BOSS = [1, 1, 1, 1.5, 2];
const TEILE = [[0.5, 1], [0.65, 0.8, 1], [0.6, 0.7, 0.8, 1]], BOSSE = 0.3, PAUSE = 150; // Größe der Schübe (der letzte ist die ganze Runde), Anteil der Bosse vor dem letzten Schub, Atempause in Ticks
/** lange Runde: Liste wie bei roundDef, dazu w = Schub (ab 1). Bosse kommen fast alle und Getarnte ausschließlich im letzten Schub. Weil es zu zweit doppeltes Gold gibt, wächst dieser Schub von Runde 16 bis 40 auf bis zu 1,5-mal so viele Glibber an und kommt dichter; einzelne Bosse bleiben einzeln. Das Freispiel wächst von selbst schnell genug */
export const mehr = (r, D) => r > (D && D.duo ? D.end : ROUNDS.length) ? 1 : 1 + 0.5 * Math.min(1, Math.max(0, r - 15) / 25);
export function langDef(r, D, n = 2) {
  const base = roundDef(r, D), out = [], z = KOPF[n] || 1, m = mehr(r, D) * z, teile = TEILE[r > 10 ? 2 : r > 3 ? 1 : 0]; let start = 0, w = 0;
  teile.forEach((q, k) => {
    const last = k === teile.length - 1, l = [];
    base.forEach((g, i) => { const n = last ? (g.n > 2 ? Math.round(g.n * m) : g.n) : ENEMIES[g.t].boss ? Math.floor(g.n * BOSSE * z) : Math.max(1, Math.round(g.n * q * z)); if (n) l.push({ ...g, n, gap: last ? Math.max(1, Math.round(g.gap / (m * m / z))) : z > 1 ? Math.max(1, Math.round(g.gap / z)) : g.gap, f: last ? g.f : g.f & ~CAMO, at: (last ? g : base[(i + k) % base.length]).at }); }); // andere Reihenfolge in jedem Schub
    if (!l.length) return; w++; let end = 0; const los = Math.min(...l.map(g => g.at)); for (const g of l) { g.w = w; g.at += start - los; end = Math.max(end, g.at + (g.n - 1) * g.gap); } out.push(...l); start = end + PAUSE;
  });
  return out;
}
export const waves = def => (def[def.length - 1].w || 1);
/** Gold je Schicht im Vergleich zur kurzen Runde: Mehr Glibber bringen insgesamt etwas mehr, aber nicht ein Vielfaches. Jede Person bekommt gleich viel, egal zu wievielt man ist */
export const langGold = (r, D, n) => LOHN * roundTotal(r, D) / layers(langDef(r, D, n));
const LOHN = 1.1;

/** Die Schwierigkeit zieht erst nach dem Anfang an: Zahl der Runden seit Runde 15, höchstens 85, zu zweit deutlich steiler. Je Runde werden Glibber um eile schneller und Bosse um boss zäher */
export const druck = (r, lang) => Math.max(0, Math.min(r, 100) - 15) * (lang ? 3 : 1);

/** Freispiel: Mit jeder Runde nach dem Ziel haben Bosse 2 % mehr Leben, ohne Obergrenze */
export const zaeher = (r, D) => 1 + 0.02 * Math.max(0, r - D.end);

/** Weitermachen nach dem Verlieren: Preis in Goldeicheln, Gold obendrauf für alle, die mitspielen, und der Teil ihres Weges, den die Glibber auf dem Feld behalten */
export const WEITER = { eicheln: 15, gold: 15000, weg: 0.25 };
/** duo = gibt es nur zu zweit, noch = Goldeicheln, wenn man die Karte noch einmal schafft */
export const DIFFS = {
  leicht: { name: 'Leicht', lives: 175, gold: 650, boss: 0.003, eile: 0.0015, cost: 0.87, speed: 0.94, end: 50, xp: 1, medal: 'Bronze', col: '#7ed957', acorns: 1, d: '50 Runden · 175 Leben · günstige Türme' },
  mittel: { name: 'Mittel', lives: 150, gold: 650, boss: 0.005, eile: 0.0025, cost: 1.02, speed: 1, end: 70, xp: 1.2, medal: 'Silber', col: '#ffc83d', acorns: 1, d: '70 Runden · 150 Leben · zähere Bosse' },
  schwer: { name: 'Schwer', lives: 80, gold: 650, boss: 0.006, eile: 0.0025, cost: 1.08, speed: 1.07, end: 90, xp: 1.4, medal: 'Gold', col: '#ff7a3d', acorns: 2, noch: 1, d: '90 Runden · 80 Leben · teurere Türme, schnellere Glibber, viel zähere Bosse' },
  albtraum: { name: 'Albtraum', lives: 1, gold: 650, boss: 0.007, eile: 0.0025, cost: 1.12, speed: 1.12, end: 110, xp: 1.8, medal: 'Kristall', col: '#c04dff', acorns: 4, noch: 1, d: '110 Runden · nur 1 Leben · am Ende kommt König Wabbel zweimal' },
  daemmer: { name: 'Kuchendämmerung', duo: 1, lives: 1, gold: 600, boss: 0.015, eile: 0.004, cost: 1.22, speed: 1.25, end: 120, xp: 2.4, medal: 'Mondstein', col: '#3f56d6', acorns: 6, noch: 1, d: '120 Runden · nur 1 Leben · jede fünfte Runde ist finster · am Ende kommen drei Könige' },
};
