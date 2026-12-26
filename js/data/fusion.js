// Verschmelzen: Ein Turm (Träger) nimmt die Essenz eines anderen Turms (Spender) in sich auf.
// Der Spender verschwindet vom Feld, der Träger bekommt neue Angriffe oder Eigenschaften – je weiter der Spender ausgebaut war, desto stärker.
// 29 Träger × 29 Spender = 841 Mischungen, auch mit der eigenen Art. Ein Träger darf zweimal gemischt werden, jede Art passt nur einmal hinein:
// 29 Träger × 406 Paare = 11.774 Doppelmischungen. In welcher Reihenfolge die Zutaten in den Kessel kommen, ist egal.
import { SP, KN, MA, GI, WU, ALL } from './enemies.js';
import { bremsSumme, RESTTEMPO, RESTBOSS } from '../sim/math.js';

const L = (l, a, b, c, d) => (l <= 1 ? a : l === 2 ? b : l === 3 ? c : d);
const shot = o => ({ k: 'shot', rate: 30, n: 1, spread: 0.2, dmg: 1, ty: SP, pc: 1, spd: 16, life: 0, r: 7, spr: 'dorn', es: 1, ...o });
const DEALS = { shot: 1, hit: 1, nova: 1, log: 1, trap: 1, ring: 1, bomb: 1, suck: 1, jongl: 1, sheep: 1, bume: 1, web: 1, flip: 1, wolke: 1, brenn: 1, dieb: 1, strahl: 1, gaehn: 1, zaun: 1, garde: 1 };

/** Trägt Zusatzeffekte in alle Angriffe ein; der jeweils stärkere Wert gewinnt, nur Bremsen addieren sich. */
function addFx(s, fx) {
  let any = false;
  for (const a of s.atk) {
    if (!DEALS[a.k]) continue;
    any = true;
    const o = { ...(a.fx || {}) };
    for (const k in fx) {
      if (k === 'slow' || k === 'bossSlow') o[k] = bremsSumme(o[k], fx[k], k === 'slow' ? RESTTEMPO : RESTBOSS);
      else if (k === 'dotE') { if (!o.dotE || fx.dot >= (a.fx && a.fx.dot || 0)) o.dotE = fx.dotE; }
      else o[k] = o[k] ? Math.max(o[k], fx[k]) : fx[k];
    }
    a.fx = o;
  }
  return any;
}
const slowRange = s => Math.min(s.range, 220);

export const ESS = {
  igel: { pre: 'Stachel', suf: 'igel', t: 'Stachelkranz', d: 'Schießt zusätzlich Stacheln in alle Richtungen, Geschosse durchbohren mehr.',
    f: (s, l) => { s.atk.forEach(a => { if (a.pc) a.pc += 2 * l; }); s.atk.push({ k: 'ring', rate: L(l, 44, 38, 30, 24), n: 6 + 2 * l, dmg: L(l, 1, 2, 5, 9), ty: SP, pc: 2 + l, spd: 14, life: 150, r: 7, spr: 'dorn', near: slowRange(s), es: 1 }); } },
  baer: { pre: 'Honig', suf: 'bär', t: 'Honigpfoten', d: 'Alle Treffer verkleben Glibber mit Honig, stark ausgebaut auch Bosse.',
    f: (s, l) => { const fx = { slow: 0.5, slowT: 120 + 30 * l, honey: 1, deep: 1 }; if (l >= 2) fx.bossSlow = 0.8; if (l >= 3) { fx.dot = L(l, 0, 0, 2, 5); fx.dotE = 15; fx.dotT = 150; } if (!addFx(s, fx)) s.atk.push(shot({ rate: 26, dmg: 0, ty: ALL, spr: 'honig', r: 10, spd: 12, splash: 50, smax: 10, fx, rng: 150 })); } },
  stinktier: { pre: 'Stink', suf: 'tier', t: 'Stinkdrüse', d: 'Treffer vergiften, dazu eine Giftwolke rundherum.',
    f: (s, l) => { const fx = { dot: L(l, 1, 2, 5, 9), dotE: 15, dotT: 120 }; addFx(s, fx); s.atk.push({ k: 'nova', rate: 34, dmg: L(l, 1, 2, 4, 7), ty: l >= 3 ? ALL : GI, max: 10 + 8 * l, spr: 'gas', rng: 80 + 8 * l, fx: { ...fx }, es: 1 }); } },
  hoernchen: { pre: 'Nuss', suf: 'hörnchen', t: 'Knallnüsse', d: 'Geschosse explodieren beim Aufprall. Andere Angriffe bekommen Bombennüsse dazu.',
    f: (s, l) => { let any = false; for (const a of s.atk) if ((a.k === 'shot' || a.k === 'bume' || a.k === 'flip' || a.k === 'dieb') && !a.splash && a.rate > 5) { a.splash = 36 + 8 * l; a.smax = 6 + 5 * l; a.dmg += L(l, 0, 1, 3, 5); any = true; } if (!any) s.atk.push(shot({ rate: L(l, 44, 38, 30, 24), dmg: L(l, 1, 2, 5, 9), ty: KN, spr: 'nuss', r: 11, spd: 13, splash: 46 + 10 * l, smax: 14 + 8 * l, rng: slowRange(s) })); } },
  eule: { pre: 'Nacht', suf: 'eule', t: 'Nachtaugen', d: 'Viel mehr Reichweite, erkennt Getarnte und trifft Bosse härter.',
    f: (s, l) => { s.camo = 1; if (s.range < 900) s.range = Math.round(s.range * (1.15 + 0.1 * l)); for (const a of s.atk) if (l >= 2 && (a.ty === SP || a.ty === GI)) a.ty = WU; if (!addFx(s, { boss: L(l, 2, 6, 18, 32) }) || s.sup) s.atk.push({ k: 'hit', rate: 40, dmg: L(l, 2, 5, 14, 26), ty: WU, spr: 'feder', rng: 9999, es: 1 }); } },
  hase: { pre: 'Frost', suf: 'hase', t: 'Frostpelz', d: 'Treffer kühlen ab und frieren manchmal komplett ein.',
    f: (s, l) => { const fx = { slow: 0.62, slowT: 60, frz: 0.1 * l, frzT: 24 + 6 * l }; if (l >= 3) fx.bossSlow = 0.8; if (!addFx(s, fx) || s.sup) s.atk.push({ k: 'nova', rate: 60, dmg: l, ty: WU, max: 24, spr: 'frost', rng: 100, fx: { freeze: 30 + 6 * l }, es: 1 }); } },
  biber: { pre: 'Stamm', suf: 'biber', t: 'Holzlieferung', d: 'Rollt zusätzlich Baumstämme den Weg entlang.',
    f: (s, l) => { s.atk.push({ k: 'log', rate: L(l, 66, 56, 46, 36), dmg: L(l, 1, 2, 6, 11), ty: WU, pc: L(l, 12, 22, 40, 65), spd: 6.5, life: 300 + 60 * l, r: 20 + 3 * l, n: 1, spr: l >= 3 ? 'mammut' : 'stamm', rng: 170, es: 1 }); } },
  bienen: { pre: 'Summ', suf: 'schwarm', t: 'Untermieter', d: 'Ein Bienenvolk zieht ein: Geschosse suchen ihr Ziel, und jede Runde gibt es Honiggold.',
    f: (s, l) => { s.bonus = (s.bonus || 0) + L(l, 45, 130, 420, 900); for (const a of s.atk) if (a.k === 'shot' || a.k === 'ring') { a.hm = Math.max(a.hm || 0, 0.18); } s.atk.push(shot({ rate: L(l, 34, 26, 20, 15), dmg: L(l, 1, 2, 4, 7), n: l >= 3 ? 2 : 1, pc: 2 + l, ty: l >= 2 ? ALL : SP, spr: 'biene', hm: 0.25, spd: 9, r: 9, life: 420, spread: 0.6, rng: 150 })); } },
  maulwurf: { pre: 'Buddel', suf: 'wurf', t: 'Grabekrallen', d: 'Legt nebenbei spitze Steinhaufen auf den Weg.',
    f: (s, l) => { s.atk.push({ k: 'trap', rate: L(l, 70, 54, 40, 30), ch: L(l, 6, 11, 18, 28), dmg: L(l, 1, 1, 3, 5), ty: l >= 2 ? WU : SP, life: 1500, max: 40, spr: l >= 2 ? 'feuerstein' : 'dornen', rng: 130, es: 1, ...(l >= 3 ? { boom: { r: 74, dmg: L(l, 0, 0, 6, 12), max: 40, ty: WU } } : {}) }); } },
  fuchs: { pre: 'Zauber', suf: 'fuchs', t: 'Funkelschweif', d: 'Schleudert zusätzlich Kettenblitze.',
    f: (s, l) => { s.atk.push({ k: 'hit', rate: L(l, 46, 40, 34, 28), dmg: L(l, 1, 2, 5, 8), ty: MA, bounce: L(l, 4, 7, 13, 20), spr: 'blitz', rng: Math.max(150, slowRange(s)), es: 1 }); } },
  waschbaer: { pre: 'Schrauben', suf: 'waschbär', t: 'Tüftelwerkstatt', d: 'Greift schneller an und baut kleine Geschütze.',
    f: (s, l) => { s.atk.forEach(a => { a.rate = Math.max(2, a.rate * L(l, 0.9, 0.84, 0.76, 0.7)); }); s.atk.push({ k: 'mini', rate: L(l, 260, 200, 170, 140), life: 600, lv: Math.min(3, l), es: 1 }); } },
  ente: { pre: 'Flug', suf: 'ente', t: 'Flugschein', d: 'Der Turm hebt ab! Er fliegt um seinen Platz und streut Federn.',
    f: (s, l) => { if (!s.sup && !s.farm) s.air = s.air || 2; s.atk.push({ k: 'ring', rate: L(l, 50, 42, 32, 24), n: 6 + l * 2, dmg: L(l, 1, 2, 4, 7), ty: l >= 3 ? ALL : SP, pc: 3 + l, spd: 13, life: 460, r: 8, spr: 'daune', es: 1 }); } },
  dachs: { pre: 'Trommel', suf: 'dachs', t: 'Taktgefühl', d: 'Greift schneller an und feuert auch Türme in der Nähe an.',
    f: (s, l) => { s.atk.forEach(a => { a.rate = Math.max(2, a.rate * L(l, 0.88, 0.8, 0.7, 0.62)); }); if (s.sup) { s.sup.rate += 0.06 * l; s.range += 12 * l; } else { s.sup = { rate: L(l, 0.06, 0.1, 0.16, 0.22), range: 0.05, rng: 140 }; if (l >= 3) s.sup.pc = 1; } } },
  hirsch: { pre: 'Kristall', suf: 'hirsch', t: 'Kristallgeweih', d: 'Ein zweiter Angriff aus gleißendem Licht.',
    f: (s, l) => { s.atk.push(shot({ rate: L(l, 9, 7, 5, 4), dmg: L(l, 1, 2, 4, 8), pc: 2 + l, spr: 'licht', spd: 20, r: 8, ty: l >= 2 ? ALL : SP, rng: Math.max(160, slowRange(s)) })); } },
  hamster: { pre: 'Schluck', suf: 'hamster', t: 'Backentaschen', d: 'Treffer können kleine Glibber im Ganzen verschlucken.',
    f: (s, l) => { if (!addFx(s, { gulp: 0.05 + 0.04 * l, gulpL: L(l, 5, 23, 47, 114) }) || s.sup) s.atk.push({ k: 'suck', rate: L(l, 36, 28, 20, 14), lim: L(l, 5, 11, 47, 114), cap: L(l, 24, 40, 110, 260), mul: 0.5, ty: WU, splash: 64, smax: 20, spd: 12, r: 14, spr: 'ball', rng: 140, es: 1 }); } },
  krake: { pre: 'Chaos', suf: 'krake', t: 'Zirkusblut', d: 'Jongliert nebenbei und wirft zufällige Elemente.',
    f: (s, l) => { s.atk.push({ k: 'jongl', rate: L(l, 32, 25, 20, 16), n: l >= 3 ? 2 : 1, dmg: L(l, 1, 2, 4, 7), pc: 4 + l, els: l >= 2 ? 7 : 5, spd: 13, rng: Math.max(145, slowRange(s)), es: 1 }); } },
  schaf: { pre: 'Woll', suf: 'schaf', t: 'Schaf im Gepäck', d: 'Wirft ab und zu ein hüpfendes Schaf auf den Weg.',
    f: (s, l) => { s.atk.push({ k: 'sheep', rate: L(l, 120, 100, 80, 64), n: 1, hops: 3 + l, dmg: L(l, 2, 4, 10, 18), ty: l >= 2 ? WU : KN, splash: 56 + 10 * l, smax: 16 + 12 * l, spr: 'schaf', rng: 180, es: 1 }); } },
  pilz: { pre: 'Schwurbel', suf: 'pilz', t: 'Schwurbelblick', d: 'Treffer verdrehen manchmal den Kopf: Glibber laufen rückwärts.',
    f: (s, l) => { if (!addFx(s, { chc: 0.05 + 0.04 * l, chT: 36 + 14 * l, ...(l >= 3 ? { traitor: 2 } : {}) }) || s.sup) s.atk.push({ k: 'hit', rate: 44, dmg: l, ty: MA, spr: 'hypno', bounce: l - 1, fx: { charm: 50 + 15 * l }, rng: 150, es: 1 }); } },
  kaenguru: { pre: 'Box', suf: 'känguru', t: 'Wiederkehrer', d: 'Wirft zusätzlich Bumerangs, die auf dem Rückweg noch einmal treffen.',
    f: (s, l) => { s.atk.push({ k: 'bume', rate: L(l, 50, 44, 38, 32), n: l >= 3 ? 2 : 1, dmg: L(l, 1, 2, 5, 9), ty: l >= 2 ? WU : SP, pc: 6 + 6 * l, r: 14, dauer: 30, spr: l >= 3 ? 'eisenbumerang' : 'bumerang', rng: Math.max(135, slowRange(s)), es: 1 }); } },
  spinne: { pre: 'Netz', suf: 'spinne', t: 'Fangnetze', d: 'Spannt nebenbei Netze über den Weg, in denen Glibber hängen bleiben.',
    f: (s, l) => { s.atk.push({ k: 'web', rate: L(l, 100, 84, 70, 56), ch: L(l, 9, 14, 24, 40), dmg: L(l, 1, 1, 3, 6), ty: WU, halt: 34 + 10 * l, r: 26, max: l >= 3 ? 3 : 2, life: 2400, spr: l >= 3 ? 'giftnetz' : 'netz', rng: 140, es: 1, ...(l >= 3 ? { fx: { dot: L(l, 0, 0, 2, 5), dotE: 15, dotT: 120 } } : {}) }); } },
  guertel: { pre: 'Kugel', suf: 'gürteltier', t: 'Flipperkugel', d: 'Schickt eine Kugel los, die von Glibber zu Glibber springt.',
    f: (s, l) => { s.atk.push({ k: 'flip', rate: L(l, 92, 80, 68, 56), fl: L(l, 5, 7, 11, 15), dmg: L(l, 2, 3, 7, 13), up: l >= 3 ? 1 : 0, ty: WU, spd: 14, r: 13, eig: 0, spr: 'rollkugel', rng: Math.max(150, slowRange(s)), es: 1 }); } },
  frosch: { pre: 'Regen', suf: 'frosch', t: 'Regenwolke', d: 'Lässt ab und zu eine Regenwolke über den Weg ziehen. Nasse Glibber leiten Blitze.',
    f: (s, l) => { s.atk.push({ k: 'wolke', rate: L(l, 170, 150, 130, 110), dmg: L(l, 1, 1, 3, 6), ty: ALL, r: 42 + 5 * l, max: 10 + 6 * l, takt: 15, spd: 1.1, life: 150 + 20 * l, bl: l >= 3 ? 2 * l - 3 : 0, bd: L(l, 0, 0, 6, 14), spr: l >= 3 ? 'gewitter' : 'wolke', fx: { nass: 60 }, rng: 165, es: 1 }); } },
  ameise: { pre: 'Glut', suf: 'ameise', t: 'Brennglas', d: 'Bündelt Sonnenlicht zu einem Strahl, der immer heißer wird, je länger er dasselbe Ziel trifft.',
    f: (s, l) => { s.atk.push({ k: 'brenn', rate: L(l, 9, 8, 7, 6), n: 1, dmg: L(l, 1, 1, 2, 4), ty: MA, hmax: L(l, 3, 5, 7, 9), ha: L(l, 0.25, 0.3, 0.4, 0.6), rest: l >= 2 ? 0.4 : 0, spr: 'lupe', fx: { dot: l >= 3 ? 2 : 1, dotE: 30, dotT: 60, fire: 1 }, rng: Math.max(150, slowRange(s)), es: 1 }); } },
  chamaeleon: { pre: 'Bunt', suf: 'chamäleon', t: 'Doppelgänger', d: 'Ein buntes Abbild macht den Hauptangriff noch einmal, nur etwas langsamer.',
    f: (s, l) => { const a = s.atk[0], m = L(l, 3, 2.3, 1.7, 1.3); if (!a || a.k === 'mini') s.atk.push(shot({ rate: L(l, 30, 26, 20, 15), dmg: L(l, 1, 3, 7, 13), pc: 3 + l, ty: ALL, spr: 'farbe', r: 10, spd: 14, splash: 34 + 6 * l, smax: 6 + 4 * l, rng: Math.max(150, slowRange(s)) })); else s.atk.push({ ...a, rate: (a.rate + (a.eig ? 60 : 0)) * m, eig: 0, es: 1, ...(a.fx ? { fx: { ...a.fx } } : {}) }); } },
  elster: { pre: 'Diebes', suf: 'elster', t: 'Diebische Elster', d: 'Eine Elster zieht mit ein: Sie pickt Glibber und bringt Gold nach Hause.',
    f: (s, l) => { s.atk.push({ k: 'dieb', rate: L(l, 84, 72, 60, 48), fl: l >= 3 ? 2 : 1, dmg: L(l, 3, 6, 13, 24), up: 0, ty: WU, spd: 14, r: 13, eig: 0, kind: l >= 4 ? 1 : 0, g: L(l, 3, 4, 7, 10), cap: L(l, 10, 14, 20, 28), spr: 'elster', rng: Math.max(150, slowRange(s)), es: 1 }); } },
  elefant: { pre: 'Plansch', suf: 'elefant', t: 'Rasensprenger', d: 'Ein Wasserstrahl kreist um den Turm, schubst Glibber zurück und macht sie nass.',
    f: (s, l) => { s.atk.push({ k: 'strahl', rate: 3, n: l >= 3 ? 2 : 1, um: L(l, 100, 90, 84, 72), dmg: L(l, 1, 2, 6, 11), max: 3 + 2 * l, ty: WU, spr: 'strahl', fx: { kb: 12 + 6 * l, nass: 90 }, rng: Math.max(135, slowRange(s) * 0.9), es: 1 }); } },
  faultier: { pre: 'Schnarch', suf: 'faultier', t: 'Gähnattacke', d: 'Treffer machen manchmal müde: Glibber schlafen ein, und der nächste Treffer wirkt mindestens doppelt.',
    f: (s, l) => { if (!addFx(s, { mde: 0.05 + 0.04 * l, mdT: 40 + 14 * l, wk: l >= 3 ? 3 : 2 }) || s.sup) s.atk.push({ k: 'gaehn', rate: 100, dmg: l, ty: ALL, max: 8 + 6 * l, keg: 0.4, spr: 'gaehn', rng: 140, fx: { schl: 50 + 15 * l, wk: l >= 3 ? 3 : 2 }, es: 1 }); } },
  aal: { pre: 'Zapp', suf: 'aal', t: 'Stromleitung', d: 'Spannt Stromleitungen zu Türmen in der Nähe. Wer darunter durchläuft, bekommt einen Schlag.',
    f: (s, l) => { s.leit = (s.leit || 0) + L(l, 1, 2, 2, 3); s.atk.push({ k: 'zaun', rate: 9, dmg: L(l, 2, 3, 7, 13), ty: MA, br: 12, max: 8 + 2 * l, spr: 'strom', rng: Math.max(170, slowRange(s)), es: 1, ...(l >= 3 ? { fx: { stun: 4 } } : {}) }); } },
  garde: { pre: 'Ritter', suf: 'garde', t: 'Leibgarde', d: 'Ein Meerschweinchen stellt sich auf den Weg, hält Glibber auf und pikst sie.',
    f: (s, l) => { s.atk.push({ k: 'garde', rate: 20, n: l >= 3 ? 2 : 1, halt: 2 + l, dmg: L(l, 3, 6, 14, 26), ty: WU, kr: L(l, 60, 100, 170, 260), ruh: 180, r: 28, spr: l >= 3 ? 'goldgarde' : 'garde', rng: Math.max(135, slowRange(s)), es: 1 }); } },
};

/** Zwei Türme derselben Art: keine neue Kraft, dafür mehr von der eigenen. Die Ausbaustufen beider Wege führt sim.doFuse zusammen */
const ZWILLING = { pre: 'Doppel', t: 'Zwillingskraft', d: 'Zwei Gleiche: Der Turm greift schneller an und schaut weiter. Auf jedem Weg zählt die höhere Stufe, über Stufe 2 geht aber nur einer.',
  f: (s, l) => { const v = L(l, 1.08, 1.12, 1.18, 1.24); s.atk.forEach(a => { a.rate = Math.max(2, a.rate / v); if (a.rng && a.rng < 900) a.rng = Math.round(a.rng * (1 + 0.03 * l)); }); if (s.range < 900) s.range = Math.round(s.range * (1 + 0.03 * l)); if (s.sup) s.sup.rate += 0.03 * l; if (s.farm) s.farm.n += l; if (s.nach) s.nach.v *= v; if (s.leit) s.leit += 1; for (const a of s.atk) if (a.um) a.um /= v; } };
/** Kraft der Zutat x in einem Turm der Art k */
export const essenz = (k, x) => (k === x ? ZWILLING : ESS[x]);
const DOPPEL = { igel: 'Doppelstachel', baer: 'Bärendienst', stinktier: 'Doppelmief', hoernchen: 'Doppelnuss', eule: 'Doppelkauz', kaenguru: 'Doppelhopser', hase: 'Hasenpärchen', biber: 'Doppelbiber', hamster: 'Hamsterpärchen', bienen: 'Doppelstock', maulwurf: 'Doppelhügel', krake: 'Sechzehnarm', spinne: 'Doppelmasche', fuchs: 'Fuchs hoch zwei', waschbaer: 'Doppelschrauber', guertel: 'Doppelkugel', schaf: 'Klonschaf', ente: 'Doppeldecker', pilz: 'Glückspilz', dachs: 'Doppelschlag', frosch: 'Quakduett', ameise: 'Doppellupe', hirsch: 'Doppelgeweih', chamaeleon: 'Spiegelbild', elster: 'Elsternpaar', elefant: 'Doppelrüssel', faultier: 'Siebenschläfer', aal: 'Wechselstrom', garde: 'Doppelwache' };

// Handverlesene Namen für besonders schöne Mischungen, alle anderen werden zusammengesetzt (Träger liefert das Ende)
const SPECIAL = {
  'igel+baer': 'Honigstachler', 'igel+eule': 'Nachtstachler', 'igel+ente': 'Fliegenigel', 'igel+hirsch': 'Diamantigel', 'igel+schaf': 'Kratzewolle',
  'baer+bienen': 'Imkerbär', 'baer+hase': 'Eisbär', 'baer+pilz': 'Schlummerbär', 'baer+waschbaer': 'Brummschrauber', 'baer+ente': 'Bruchpilot Brumm',
  'stinktier+fuchs': 'Stinkwirbel', 'stinktier+hase': 'Mieffrost', 'stinktier+ente': 'Luftverpester',
  'hoernchen+ente': 'Flughörnchen', 'hoernchen+hirsch': 'Diamantknacker', 'hoernchen+hase': 'Eishörnchen', 'hoernchen+bienen': 'Hummelhörnchen',
  'eule+hase': 'Schneeeule', 'eule+fuchs': 'Blitzkauz', 'eule+pilz': 'Traumkauz', 'eule+dachs': 'Uhuhuuu',
  'hase+hirsch': 'Wolpertinger', 'hirsch+hase': 'Rasselbock', 'hase+hoernchen': 'Schneeballschlacht', 'hase+igel': 'Hase und Igel', 'igel+hase': 'Igel und Hase',
  'biber+ente': 'Schnabeltier', 'ente+biber': 'Schnabeltier Deluxe', 'biber+fuchs': 'Kaminbiber', 'biber+hamster': 'Holzwurm',
  'fuchs+hase': 'Polarfuchs', 'fuchs+ente': 'Flugfuchs', 'fuchs+baer': 'Karamellfuchs', 'fuchs+hirsch': 'Sternenfuchs',
  'ente+hase': 'Pinguin', 'ente+fuchs': 'Donnervogel', 'ente+hirsch': 'Paradiesvogel', 'ente+bienen': 'Kolibri', 'ente+hoernchen': 'Eierlei',
  'maulwurf+hamster': 'Hamsterbunker', 'maulwurf+hirsch': 'Edelsteingräber', 'maulwurf+pilz': 'Trüffelsucher',
  'waschbaer+eule': 'Nachtschicht', 'waschbaer+hirsch': 'Kristalltüftler', 'waschbaer+krake': 'Achtarmschrauber',
  'dachs+bienen': 'Summbumm', 'dachs+krake': 'Schlagzeuger', 'dachs+fuchs': 'Donnerdachs', 'dachs+pilz': 'Trancetrommler',
  'hamster+pilz': 'Hamster im Drehrad', 'hamster+ente': 'Hamsterballon', 'hamster+bienen': 'Brummbacke',
  'krake+hase': 'Eiskrake', 'krake+fuchs': 'Hexenkrake', 'krake+waschbaer': 'Krakenwerkstatt',
  'schaf+ente': 'Schäfchenwolke', 'schaf+hase': 'Eisschaf', 'schaf+igel': 'Stahlwolle', 'schaf+eule': 'Schäfchenzähler', 'schaf+pilz': 'Traumschaf', 'schaf+bienen': 'Zuckerwatte',
  'pilz+hirsch': 'Kristallpilz', 'pilz+baer': 'Honigpilz', 'pilz+hoernchen': 'Bovist', 'pilz+stinktier': 'Stinkmorchel', 'pilz+hase': 'Winterling', 'pilz+fuchs': 'Hexenröhrling',
  'bienen+ente': 'Luftschloss', 'bienen+hirsch': 'Bernsteinpalast', 'bienen+fuchs': 'Glühwürmchenhaus', 'bienen+baer': 'Schlaraffenland',
  'hirsch+pilz': 'Waldorakel', 'hirsch+ente': 'Flugrentier', 'hirsch+fuchs': 'Sternenhirsch', 'hirsch+schaf': 'Mufflon', 'hirsch+dachs': 'Röhrender Hirsch',
  'igel+kaenguru': 'Schnabeligel', 'igel+ameise': 'Ameisenigel', 'igel+guertel': 'Kugelfisch', 'igel+chamaeleon': 'Buntstift', 'baer+kaenguru': 'Koala', 'baer+ameise': 'Ameisenbär', 'baer+guertel': 'Purzelbär',
  'stinktier+kaenguru': 'Beutelteufel', 'stinktier+chamaeleon': 'Duftkerze', 'hoernchen+kaenguru': 'Beutelhörnchen', 'hoernchen+ameise': 'Röstkastanie', 'eule+ameise': 'Fernglas', 'hase+chamaeleon': 'Falscher Hase', 'hase+frosch': 'Schneeregen',
  'biber+spinne': 'Webstuhl', 'biber+chamaeleon': 'Buntspecht', 'biber+guertel': 'Kegelbahn', 'fuchs+spinne': 'Traumfänger', 'maulwurf+kaenguru': 'Beutelmull', 'maulwurf+guertel': 'Murmelbahn', 'waschbaer+kaenguru': 'Werkzeugbeutel', 'waschbaer+spinne': 'Nähmaschine', 'waschbaer+guertel': 'Flipperautomat',
  'ente+kaenguru': 'Emu', 'ente+spinne': 'Webervogel', 'ente+frosch': 'Sturmvogel', 'ente+chamaeleon': 'Papagei', 'dachs+frosch': 'Regentanz', 'dachs+chamaeleon': 'Karneval', 'hamster+kaenguru': 'Springmaus', 'hamster+ameise': 'Sodbrennen', 'hamster+spinne': 'Hamsternetz',
  'krake+chamaeleon': 'Farbenspiel', 'krake+kaenguru': 'Boxbude', 'schaf+spinne': 'Strickpulli', 'schaf+kaenguru': 'Hüpfburg', 'schaf+ameise': 'Heizdecke', 'schaf+chamaeleon': 'Falsches Schaf', 'pilz+ameise': 'Bratpilz', 'bienen+ameise': 'Kerzenlicht', 'hirsch+chamaeleon': 'Regenbogenhirsch',
  'kaenguru+hase': 'Hasenkänguru', 'kaenguru+ente': 'Luftsprung', 'kaenguru+dachs': 'Boxring', 'kaenguru+guertel': 'Gummiball', 'kaenguru+baer': 'Honigbeutel', 'kaenguru+hoernchen': 'Knallbeutel', 'kaenguru+eule': 'Nachtboxer', 'kaenguru+hirsch': 'Champion',
  'spinne+kaenguru': 'Springspinne', 'spinne+ente': 'Altweibersommer', 'spinne+hase': 'Eisblume', 'spinne+hirsch': 'Kronleuchter', 'spinne+schaf': 'Wollknäuel', 'spinne+frosch': 'Morgentau', 'spinne+krake': 'Weberknecht', 'spinne+maulwurf': 'Falltürspinne', 'spinne+chamaeleon': 'Flickenteppich', 'spinne+baer': 'Honigfalle', 'spinne+fuchs': 'Hexenspinne',
  'guertel+hirsch': 'Diskokugel', 'guertel+hase': 'Schneeball', 'guertel+fuchs': 'Kugelblitz', 'guertel+pilz': 'Glaskugel', 'guertel+ente': 'Federball', 'guertel+schaf': 'Wollmaus', 'guertel+spinne': 'Fadenspule', 'guertel+ameise': 'Meteorit', 'guertel+waschbaer': 'Kugellager', 'guertel+hoernchen': 'Knallkugel', 'guertel+chamaeleon': 'Murmel',
  'frosch+hirsch': 'Froschkönig', 'frosch+hoernchen': 'Knallfrosch', 'frosch+kaenguru': 'Springfrosch', 'frosch+ameise': 'Aprilwetter', 'frosch+chamaeleon': 'Regenbogenfrosch', 'frosch+stinktier': 'Saurer Regen', 'frosch+schaf': 'Schäfchenhimmel', 'frosch+hase': 'Eisheiliger', 'frosch+baer': 'Laubfrosch', 'frosch+ente': 'Wasserflugzeug', 'frosch+fuchs': 'Gewitterfrosch',
  'ameise+fuchs': 'Feuerameise', 'ameise+hirsch': 'Leuchtturm', 'ameise+krake': 'Flohzirkus', 'ameise+biber': 'Holzkohle', 'ameise+bienen': 'Ameisenkönigin', 'ameise+waschbaer': 'Laserpointer', 'ameise+hase': 'Gletscherbrand', 'ameise+maulwurf': 'Ameisenbau', 'ameise+baer': 'Zuckerameise', 'ameise+frosch': 'Regenbogen',
  'chamaeleon+igel': 'Dornteufel', 'chamaeleon+ente': 'Flugdrache', 'chamaeleon+fuchs': 'Feuersalamander', 'chamaeleon+pilz': 'Fata Morgana', 'chamaeleon+krake': 'Tintenklecks', 'chamaeleon+guertel': 'Kullerauge', 'chamaeleon+schaf': 'Ringelsocke', 'chamaeleon+hirsch': 'Regenbogenechse',
  'elster+ente': 'Luftpiratin', 'elster+hase': 'Schneekrähe', 'elster+hirsch': 'Juwelendiebin', 'elster+hoernchen': 'Nussräuberin', 'elster+waschbaer': 'Tresorknackerin', 'elster+hamster': 'Raffzahn', 'elster+pilz': 'Traumdiebin', 'elster+schaf': 'Schlafräuberin', 'elster+kaenguru': 'Beuteldiebin', 'elster+eule': 'Nachträuberin', 'elster+bienen': 'Honigdiebin', 'elster+faultier': 'Tagediebin', 'elster+garde': 'Schatzwache', 'elster+aal': 'Stromdiebin', 'elster+chamaeleon': 'Paradiesvögelchen',
  'elefant+hase': 'Mammut', 'elefant+frosch': 'Platzregen', 'elefant+ente': 'Löschflugzeug', 'elefant+fuchs': 'Thermalbad', 'elefant+baer': 'Honigpumpe', 'elefant+aal': 'Wasserkraftwerk', 'elefant+garde': 'Feuerwehr', 'elefant+chamaeleon': 'Malkasten', 'elefant+maulwurf': 'Rohrbruch', 'elefant+schaf': 'Waschtag', 'elefant+hoernchen': 'Wasserbombe', 'elefant+waschbaer': 'Waschanlage', 'elefant+krake': 'Wasserorgel', 'elefant+hirsch': 'Kristallbrunnen', 'elefant+stinktier': 'Güllefass', 'elefant+igel': 'Wasserspeier', 'elefant+biber': 'Stauwerk',
  'faultier+schaf': 'Federbett', 'faultier+hase': 'Winterruhe', 'faultier+pilz': 'Traumtänzer', 'faultier+eule': 'Nachtmütze', 'faultier+ente': 'Luftmatratze', 'faultier+fuchs': 'Kaminabend', 'faultier+kaenguru': 'Boxsack', 'faultier+spinne': 'Hängematte', 'faultier+bienen': 'Mittagsschlaf', 'faultier+dachs': 'Schnarchkonzert', 'faultier+hamster': 'Mitternachtssnack', 'faultier+waschbaer': 'Wecker', 'faultier+aal': 'Heizkissen', 'faultier+garde': 'Dornröschenschlaf', 'faultier+baer': 'Winterschläfer', 'faultier+elefant': 'Wasserbett', 'faultier+maulwurf': 'Murmeltier', 'faultier+guertel': 'Rollbett', 'faultier+frosch': 'Regentag',
  'aal+fuchs': 'Donnerkeil', 'aal+hase': 'Kühltruhe', 'aal+hirsch': 'Lichterkette', 'aal+dachs': 'Verstärker', 'aal+krake': 'Kabelsalat', 'aal+spinne': 'Stromnetz', 'aal+igel': 'Stacheldraht', 'aal+schaf': 'Weidezaun', 'aal+ente': 'Überlandleitung', 'aal+waschbaer': 'Sicherungskasten', 'aal+frosch': 'Gewitterfront', 'aal+ameise': 'Lötkolben', 'aal+baer': 'Waffeleisen', 'aal+chamaeleon': 'Neonreklame', 'aal+kaenguru': 'Autoskooter', 'aal+hamster': 'Dynamo', 'aal+elefant': 'Wasserkocher', 'aal+garde': 'Stromsperre', 'aal+eule': 'Straßenlaterne', 'aal+hoernchen': 'Überspannung',
  'garde+hirsch': 'Tafelrunde', 'garde+hase': 'Eisritter', 'garde+fuchs': 'Musketiere', 'garde+ente': 'Fallschirmspringer', 'garde+igel': 'Stachelritter', 'garde+biber': 'Burgwache', 'garde+maulwurf': 'Burggraben', 'garde+waschbaer': 'Blechritter', 'garde+eule': 'Nachtwache', 'garde+dachs': 'Spielmannszug', 'garde+kaenguru': 'Boxstaffel', 'garde+chamaeleon': 'Karnevalsgarde', 'garde+elefant': 'Löschzug', 'garde+faultier': 'Schlafwandler', 'garde+aal': 'Funkenritter', 'garde+elster': 'Raubritter', 'garde+ameise': 'Wachfeuer', 'garde+guertel': 'Rammbock', 'garde+spinne': 'Kettenhemd', 'garde+stinktier': 'Stinkstiefel', 'garde+krake': 'Gauklertruppe', 'garde+hoernchen': 'Böllerschützen',
  'igel+aal': 'Elektrozahnbürste', 'igel+garde': 'Ritter Piks', 'igel+faultier': 'Nadelkissen', 'igel+elefant': 'Rasensprenger', 'baer+elefant': 'Badebär', 'baer+garde': 'Berserker', 'stinktier+elefant': 'Kläranlage', 'stinktier+faultier': 'Mundgeruch', 'stinktier+elster': 'Müllsammler', 'hoernchen+aal': 'Zündkerze', 'hoernchen+garde': 'Nussknacker', 'hoernchen+faultier': 'Zeitzünder', 'eule+faultier': 'Nachteule', 'eule+elster': 'Nachtdiebin', 'hase+aal': 'Klimaanlage', 'hase+elefant': 'Wasserrutsche', 'biber+elefant': 'Wasserwerk', 'biber+aal': 'Strommast', 'biber+garde': 'Zugbrücke',
  'fuchs+aal': 'Blitzableiter', 'fuchs+elster': 'Taschenspieler', 'fuchs+elefant': 'Dampfkessel', 'fuchs+garde': 'Zauberlehrling', 'ente+elefant': 'Badeente', 'maulwurf+aal': 'Erdkabel', 'maulwurf+elster': 'Schatzgräber', 'maulwurf+elefant': 'Brunnenbauer', 'maulwurf+garde': 'Burgverlies', 'waschbaer+aal': 'Elektriker', 'waschbaer+elster': 'Langfinger', 'waschbaer+elefant': 'Waschmaschine', 'waschbaer+garde': 'Rüstungsschmied', 'waschbaer+faultier': 'Radiowecker',
  'dachs+elefant': 'Regentonne', 'dachs+aal': 'Lautsprecher', 'dachs+garde': 'Fanfarenzug', 'dachs+faultier': 'Wiegenlied', 'hamster+elster': 'Sparschwein', 'hamster+elefant': 'Wasserbauch', 'hamster+faultier': 'Verdauungsschlaf', 'krake+aal': 'Zitterrochen', 'krake+elefant': 'Springflut', 'krake+garde': 'Schwertschlucker', 'krake+elster': 'Hütchenspieler', 'schaf+elefant': 'Wollwaschgang', 'schaf+aal': 'Wackelkontakt', 'schaf+garde': 'Leithammel', 'schaf+elster': 'Goldenes Vlies',
  'pilz+elster': 'Goldröhrling', 'pilz+elefant': 'Regenschirm', 'pilz+garde': 'Ritterling', 'pilz+aal': 'Leuchtpilz', 'bienen+elefant': 'Honigbrunnen', 'bienen+aal': 'Umspannwerk', 'bienen+garde': 'Wabenburg', 'bienen+elster': 'Honigschatz', 'hirsch+elster': 'Schatzhüter', 'hirsch+aal': 'Neonhirsch', 'hirsch+garde': 'Königshirsch', 'hirsch+elefant': 'Kristallfontäne', 'kaenguru+garde': 'Ritterturnier', 'kaenguru+elster': 'Taschendieb', 'kaenguru+elefant': 'Rüsselboxer',
  'spinne+aal': 'Elektrozaun', 'spinne+elefant': 'Duschvorhang', 'spinne+elster': 'Schmuckspinne', 'guertel+garde': 'Rollende Festung', 'guertel+aal': 'Plasmakugel', 'guertel+elefant': 'Wasserball', 'guertel+elster': 'Goldkugel', 'guertel+faultier': 'Ruhige Kugel', 'frosch+elefant': 'Sintflut', 'frosch+aal': 'Sturmtief', 'frosch+faultier': 'Nieselregen', 'frosch+elster': 'Goldregen',
  'ameise+elefant': 'Dampfbad', 'ameise+aal': 'Glühbirne', 'ameise+garde': 'Sonnenritterin', 'ameise+elster': 'Goldschmiedin', 'ameise+faultier': 'Sonnenbad', 'chamaeleon+elefant': 'Wasserfarbe', 'chamaeleon+elster': 'Bunter Vogel', 'chamaeleon+faultier': 'Tagtraum', 'chamaeleon+aal': 'Leuchtreklame',
};
// Dasselbe für drei Arten: Träger + zwei Zutaten in beliebiger Reihenfolge
const SPECIAL2 = {
  'igel+hase+hirsch': 'Eiszapfenigel', 'igel+ente+hoernchen': 'Stachelbomber', 'igel+baer+bienen': 'Wabenigel', 'igel+fuchs+krake': 'Magier Piks', 'igel+biber+maulwurf': 'Straßensperre', 'igel+ente+hase': 'Nordpolflieger',
  'baer+ente+hase': 'Polarflieger', 'baer+dachs+krake': 'Tanzbär', 'baer+bienen+hamster': 'Nimmersatt', 'baer+pilz+schaf': 'Kuschelbär', 'baer+eule+hirsch': 'Großer Bär', 'baer+biber+waschbaer': 'Baubär',
  'stinktier+fuchs+hoernchen': 'Zauberstinkbombe', 'stinktier+ente+hoernchen': 'Stinkbomber', 'stinktier+hase+pilz': 'Blauschimmel', 'stinktier+baer+hamster': 'Müllschlucker',
  'hoernchen+ente+fuchs': 'Gewitterhörnchen', 'hoernchen+ente+hase': 'Schneegleiter', 'hoernchen+fuchs+hirsch': 'Sternschnuppe', 'hoernchen+biber+maulwurf': 'Sprengplatz', 'hoernchen+baer+hamster': 'Nussnougat',
  'eule+fuchs+hirsch': 'Sternwarte', 'eule+fuchs+hase': 'Nordlicht', 'eule+pilz+schaf': 'Sandmännchen', 'eule+dachs+krake': 'Nachtclub',
  'hase+ente+hirsch': 'Echter Wolpertinger', 'hase+fuchs+krake': 'Hase aus dem Hut', 'hase+ente+hoernchen': 'Osterhase', 'hase+ente+fuchs': 'Schneegestöber', 'hase+baer+hamster': 'Eisdiele', 'hase+pilz+schaf': 'Winterschlaf',
  'biber+ente+stinktier': 'Giftschnabeltier', 'biber+maulwurf+waschbaer': 'Großbaustelle', 'biber+dachs+fuchs': 'Poltergeist', 'biber+hase+hirsch': 'Eispalast',
  'bienen+baer+hamster': 'Honigmanufaktur', 'bienen+ente+schaf': 'Wolkenkuckucksheim', 'bienen+dachs+krake': 'Hummelflug', 'bienen+baer+hirsch': 'Goldgrube',
  'maulwurf+hirsch+waschbaer': 'Edelsteinmine', 'maulwurf+biber+hoernchen': 'Tiefbauamt', 'maulwurf+hamster+pilz': 'Trüffelschwein', 'maulwurf+eule+fuchs': 'Grubenlampe',
  'fuchs+hase+hirsch': 'Polarstern', 'fuchs+ente+hase': 'Schneesturm', 'fuchs+krake+pilz': 'Hokuspokus', 'fuchs+eule+stinktier': 'Hexenküche',
  'waschbaer+dachs+krake': 'Drehorgel', 'waschbaer+ente+hoernchen': 'Raketenwerkstatt', 'waschbaer+fuchs+hirsch': 'Laserlabor', 'waschbaer+hamster+hase': 'Kühlschrank', 'waschbaer+hamster+stinktier': 'Kompostanlage',
  'ente+hase+hirsch': 'Eisvogel', 'ente+dachs+hase': 'Tanzpinguin', 'ente+fuchs+hirsch': 'Feuerwerk', 'ente+hoernchen+igel': 'Bombenstimmung', 'ente+biber+stinktier': 'Giftschnabel', 'ente+baer+bienen': 'Honigkuckuck', 'ente+hase+schaf': 'Daunenjacke',
  'dachs+bienen+krake': 'Blaskapelle', 'dachs+fuchs+hoernchen': 'Donnerwetter', 'dachs+krake+pilz': 'Discofieber', 'dachs+fuchs+hirsch': 'Rockkonzert', 'dachs+eule+pilz': 'Schlaflied',
  'hirsch+fuchs+hase': 'Polarlicht', 'hirsch+ente+hase': 'Weihnachtsrentier', 'hirsch+eule+fuchs': 'Sternbild', 'hirsch+fuchs+pilz': 'Waldgeist', 'hirsch+dachs+hoernchen': 'Platzhirsch',
  'hamster+ente+hoernchen': 'Hamsterkanone', 'hamster+dachs+waschbaer': 'Hamsterrad', 'hamster+baer+bienen': 'Naschkatze', 'hamster+hase+schaf': 'Wattebausch', 'hamster+biber+maulwurf': 'Hamsterbau',
  'krake+hase+hirsch': 'Eisrevue', 'krake+dachs+ente': 'Trapeznummer', 'krake+fuchs+hirsch': 'Zaubershow', 'krake+hoernchen+igel': 'Knallbonbon', 'krake+pilz+stinktier': 'Tintenfass', 'krake+biber+waschbaer': 'Karussell',
  'schaf+ente+fuchs': 'Gewitterwolke', 'schaf+ente+hase': 'Schneewolke', 'schaf+eule+pilz': 'Tiefschlaf', 'schaf+hase+igel': 'Norwegerpulli', 'schaf+fuchs+hoernchen': 'Funkenwolle', 'schaf+bienen+ente': 'Zuckerwattewolke',
  'pilz+eule+fuchs': 'Geisterstunde', 'pilz+hoernchen+stinktier': 'Stinkbovist', 'pilz+hase+hirsch': 'Schneekugel', 'pilz+dachs+krake': 'Zauberwald', 'pilz+baer+bienen': 'Honigtopf',
  'kaenguru+fuchs+hase': 'Handschuhwetter', 'kaenguru+dachs+krake': 'Boxkampf', 'kaenguru+baer+bienen': 'Beutel voll Honig', 'kaenguru+ente+hoernchen': 'Luftpost', 'kaenguru+guertel+schaf': 'Hüpfball',
  'spinne+ente+hase': 'Schneeflocke', 'spinne+fuchs+hirsch': 'Sternennetz', 'spinne+hase+schaf': 'Winterpullover', 'spinne+eule+pilz': 'Traumweberin', 'spinne+baer+stinktier': 'Fliegenfalle',
  'guertel+ameise+fuchs': 'Komet', 'guertel+dachs+krake': 'Flipperkönigin', 'guertel+hase+hirsch': 'Christbaumkugel', 'guertel+biber+maulwurf': 'Kugelmühle', 'guertel+eule+hirsch': 'Vollmond',
  'frosch+fuchs+hase': 'Hagelsturm', 'frosch+ameise+chamaeleon': 'Topf voll Gold', 'frosch+dachs+fuchs': 'Donnergott', 'frosch+hirsch+kaenguru': 'Froschprinz', 'frosch+ente+schaf': 'Wolkenreiter',
  'ameise+eule+hirsch': 'Observatorium', 'ameise+fuchs+hirsch': 'Sonnenkönigin', 'ameise+baer+bienen': 'Karamellküche', 'ameise+biber+maulwurf': 'Kohlenbergwerk', 'ameise+hoernchen+igel': 'Wunderkerze',
  'chamaeleon+ente+fuchs': 'Feuerdrache', 'chamaeleon+igel+kaenguru': 'Leguan', 'chamaeleon+eule+pilz': 'Nachtgespenst', 'chamaeleon+dachs+krake': 'Maskenball', 'chamaeleon+hase+hirsch': 'Eisdrache',
  'elster+ente+hirsch': 'Königin der Lüfte', 'elster+fuchs+krake': 'Zauberkünstlerin', 'elster+faultier+schaf': 'Kissendiebin', 'elster+hamster+waschbaer': 'Räuberhöhle', 'elster+garde+hirsch': 'Kronjuwelen',
  'elefant+ente+frosch': 'Wolkenbruch', 'elefant+hase+hirsch': 'Eisskulptur', 'elefant+ameise+frosch': 'Dschungel', 'elefant+garde+waschbaer': 'Feuerwache', 'elefant+chamaeleon+krake': 'Farbfontäne', 'elefant+aal+frosch': 'Gewitterguss',
  'faultier+pilz+schaf': 'Tausendundeine Nacht', 'faultier+eule+schaf': 'Nachtruhe', 'faultier+dachs+krake': 'Schlafsaal', 'faultier+hase+schaf': 'Daunendecke', 'faultier+baer+hamster': 'Mittagspause',
  'aal+frosch+fuchs': 'Jahrhundertgewitter', 'aal+ameise+hirsch': 'Lichtorgel', 'aal+dachs+krake': 'Rockband', 'aal+maulwurf+waschbaer': 'Elektrizitätswerk', 'aal+elefant+hase': 'Eismaschine',
  'garde+biber+maulwurf': 'Festung', 'garde+elster+hirsch': 'Schatzkammer', 'garde+hase+hirsch': 'Winterkönigreich', 'garde+dachs+krake': 'Hofkapelle', 'garde+fuchs+krake': 'Hofzauberer', 'garde+faultier+pilz': 'Dornröschenschloss',
};
/** Reihenfolge, in der zwei Essenzen wirken: erst neue Angriffe, dann Zusatzwirkungen für alle Angriffe, zuletzt das Tempo */
export const ESS_ORDER = ['hirsch', 'fuchs', 'biber', 'maulwurf', 'krake', 'schaf', 'kaenguru', 'spinne', 'guertel', 'frosch', 'ameise', 'chamaeleon', 'elster', 'elefant', 'aal', 'garde', 'ente', 'igel', 'bienen', 'stinktier', 'hoernchen', 'baer', 'hase', 'pilz', 'faultier', 'hamster', 'eule', 'dachs', 'waschbaer'];
/** Schlüssel für eine oder zwei Essenzen, unabhängig von der Reihenfolge: '' | 'hase' | 'hirsch+hase' */
export const mixKey = (x, y) => (!x ? y || '' : !y ? x : ESS_ORDER.indexOf(x) < ESS_ORDER.indexOf(y) ? x + '+' + y : y + '+' + x);
export const mixOf = t => (t.es2 ? mixKey(t.es, t.es2) : t.es || '');
for (const k in SPECIAL2) { const [c, x, y] = k.split('+'), k2 = c + '+' + mixKey(x, y); if (k2 !== k) { SPECIAL2[k2] = SPECIAL2[k]; delete SPECIAL2[k]; } }
/** Name einer Mischung: Träger und Schlüssel aus mixKey */
export function fusionName(carrier, mix) {
  const k = carrier + '+' + mix, sp = SPECIAL[k] || SPECIAL2[k]; if (sp) return sp;
  const [x, y] = mix.split('+'); if (mix === carrier) return DOPPEL[carrier]; if (y && (x === carrier || y === carrier)) return 'Doppel-' + fusionName(carrier, x === carrier ? y : x);
  if (!y) return ESS[x].pre + ESS[carrier].suf;
  // zwei Zutaten: möglichst auf einem schönen Namen aufbauen, die andere Zutat kommt davor
  let best = null; for (const [p, q] of [[x, y], [y, x]]) { const b = SPECIAL[carrier + '+' + q]; if (b && !b.includes(' ') && (!best || b.length < best[1].length)) best = [ESS[p].pre, b]; }
  return best ? best.join('-') : ESS[x].pre + '-' + ESS[y].pre + ESS[carrier].suf;
}
/** wendet eine oder zwei Essenzen auf die Turmwerte an */
export function applyMix(s, es, el, es2, el2, art) {
  if (!es) return;
  if (es === art || es2 === art) { const z = es === art ? el : el2, x = es === art ? es2 : es; if (x) ESS[x].f(s, es === art ? el2 : el); return ZWILLING.f(s, z); } // Zwillingskraft wirkt zuletzt, auch auf Zugemischtes
  if (!es2) return ESS[es].f(s, el);
  if (ESS_ORDER.indexOf(es) < ESS_ORDER.indexOf(es2)) { ESS[es].f(s, el); ESS[es2].f(s, el2); } else { ESS[es2].f(s, el2); ESS[es].f(s, el); }
}
/** Kraft der Essenz: abhängig davon, wie weit der Spender ausgebaut war (1–3), +1 wenn er vom Mitspieler kommt */
export const essLevel = (a, b, partner) => (a + b >= 5 ? 3 : a + b >= 3 ? 2 : 1) + (partner ? 1 : 0);
export const FUSE_COST = [0, 250, 900, 2800, 2800], FUSE_COST2 = [0, 400, 1400, 4200, 4200]; // erste und zweite Zutat

// Elementreaktionen: entstehen, wenn verschiedene Türme denselben Glibber treffen
export const REACTIONS = {
  karamell: { name: 'Karamell', of: 'Honig + Feuer', d: 'Der Honig wird hart: Glibber erstarren kurz und nehmen Schaden.', col: '#e08a1e' },
  eisbruch: { name: 'Eisbruch', of: 'Frost + Knall oder Wucht', d: 'Gefrorene Glibber zersplittern: doppelter Schaden.', col: '#7cc7f2' },
  stichflamme: { name: 'Stichflamme', of: 'Gift + Feuer', d: 'Das Gas entzündet sich und explodiert.', col: '#f0532d' },
  blitzeis: { name: 'Blitzeis', of: 'Frost + Blitz', d: 'Der Blitz schlägt in gefrorene Glibber dreifach ein.', col: '#8a7bf0' },
  kurzschluss: { name: 'Kurzschluss', of: 'Wasser + Strom', d: 'Nasse Glibber leiten: Blitz und Strom treffen doppelt.', col: '#4aa3ff' },
};
export const RX_KEYS = Object.keys(REACTIONS);
