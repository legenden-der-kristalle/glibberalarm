// Turmschule: dauerhafte Verbesserungen je Turmart, außerhalb des Spiels.
// Türme sammeln Übung, wenn sie mitspielen. Übung bringt Klassen, jede Klasse einen Lernpunkt.
// Drei Lektionen mit je drei Stufen, danach die Meisterprüfung: zusammen genau zehn Lernpunkte.
import { SP, KN, WU, ALL } from './enemies.js';

/** Übung, ab der Klasse 1 bis 10 erreicht ist */
export const KLASSEN = [15, 50, 110, 200, 330, 510, 750, 1060, 1470, 2000];
export const klasse = u => { let k = 0; while (k < KLASSEN.length && u >= KLASSEN[k]) k++; return k; };
export const STUFEN = [3, 3, 3, 1];

const a0 = s => s.atk[0], fx = a => a.fx || (a.fx = {});
// Bausteine für Lektionen, die mehrere Türme haben
const tempo = (p, w) => ({ d: l => w.replace('#', l * p + ' %'), f: (s, l) => { for (const a of s.atk) a.rate /= 1 + p * l / 100; } });
const weit = (p, w = 'mehr Reichweite') => ({ d: l => `${l * p} % ${w}.`, f: (s, l) => { const k = 1 + p * l / 100; if (s.range < 900) s.range *= k; for (const a of s.atk) if (a.rng && a.rng < 900) a.rng *= k; } });
const boss = p => ({ d: l => `Treffer machen ${l * p} % mehr Schaden an Bossen.`, f: (s, l) => { for (const a of s.atk) fx(a).bk = p * l / 100; } });
const durch = (n, w) => ({ d: l => `${w} ${n * l} Glibber mehr.`, f: (s, l) => { a0(s).pc += n * l; } });
const billig = p => ({ d: l => `Kauf und Ausbauten kosten ${l * p} % weniger.`, f: () => {}, off: l => p * l / 100 });

// Je Turm: drei Lektionen und die Meisterprüfung. n = Name, d(l) = Wirkung auf Stufe l, f(s, l) verändert die Werte
export const SCHULE = {
  igel: [
    { n: 'Lockeres Handgelenk', ...tempo(5, 'Wirft # schneller.') }, { n: 'Scharfer Blick', ...weit(4) }, { n: 'Bosskunde', ...boss(8) },
    { n: 'Adlerauge', d: () => 'Erkennt getarnte Glibber von Anfang an. Stacheln durchbohren 1 Glibber mehr.', f: s => { s.camo = 1; a0(s).pc += 1; } }],
  baer: [
    { n: 'Flinke Pranke', ...tempo(5, 'Wirft # schneller.') }, { n: 'Langer Arm', ...weit(4) },
    { n: 'Zäher Vorrat', d: l => `Honig klebt ${10 * l} % länger.`, f: (s, l) => { const o = fx(a0(s)); if (o.slowT) o.slowT = Math.round(o.slowT * (1 + 0.1 * l)); } },
    { n: 'Bärenhonig', d: () => 'Honig bremst Bosse von Anfang an und nach dem Ausbau noch stärker.', f: s => { const o = fx(a0(s)); o.bossSlow = (o.bossSlow || 0.92) * 0.9; } }],
  stinktier: [
    { n: 'Kurze Pausen', ...tempo(5, 'Stinkt # öfter.') }, { n: 'Rückenwind', ...weit(4) },
    { n: 'Dicke Luft', d: l => `Trifft ${3 * l} Glibber mehr auf einmal.`, f: (s, l) => { a0(s).max += 3 * l; } },
    { n: 'Edelmief', d: () => 'Der Gestank durchdringt jede Kruste und schadet Bossen 15 % mehr.', f: s => { a0(s).ty = ALL; fx(a0(s)).bk = 0.15; } }],
  hoernchen: [
    { n: 'Schnelle Backe', ...tempo(5, 'Wirft # schneller.') }, { n: 'Weiter Wurf', ...weit(4) },
    { n: 'Großer Knall', d: l => `Explosionen sind ${5 * l} % größer.`, f: (s, l) => { a0(s).splash *= 1 + 0.05 * l; } },
    { n: 'Harte Schale', d: () => 'Nüsse treffen auch Lakritz und Marmor. Das Nussbeben kann das schon und macht dafür 2 Schaden mehr.', f: s => { if (a0(s).ty === KN) a0(s).ty = WU; else a0(s).dmg += 2; } }],
  eule: [
    { n: 'Ruhige Kralle', ...tempo(5, 'Schießt # schneller.') }, { n: 'Großwildjagd', ...boss(8) }, { n: 'Nachtschicht', ...billig(3) },
    { n: 'Zweiter Streich', d: () => 'Jede Feder springt auf 1 weiteren Glibber über.', f: s => { a0(s).bounce = (a0(s).bounce || 0) + 1; } }],
  hase: [
    { n: 'Kalte Pfoten', ...tempo(5, 'Friert # öfter ein.') }, { n: 'Frostluft', ...weit(4) },
    { n: 'Dickes Eis', d: l => `Glibber bleiben ${8 * l} % länger gefroren.`, f: (s, l) => { const o = fx(a0(s)); o.freeze = Math.round((o.freeze || 0) * (1 + 0.08 * l)); } },
    { n: 'Bibbernde Bosse', d: () => 'Der Frost bremst Bosse von Anfang an und nach dem Ausbau noch stärker.', f: s => { const o = fx(a0(s)); o.bossSlow = (o.bossSlow || 0.95) * 0.9; } }],
  biber: [
    { n: 'Scharfe Zähne', ...tempo(5, 'Rollt # öfter neue Stämme.') }, { n: 'Guter Überblick', ...weit(4) }, { n: 'Rundes Holz', ...durch(2, 'Stämme überrollen') },
    { n: 'Mit Schwung', d: () => 'Stämme stoßen Glibber ein Stück zurück.', f: s => { const o = fx(a0(s)); o.kb = (o.kb || 0) + 14; } }],
  bienen: [
    { n: 'Süße Blüten', d: l => `Jedes Honigglas bringt ${5 * l} % mehr Gold.`, f: (s, l) => { s.farm.g = Math.round(s.farm.g * (1 + 0.05 * l)); } }, { n: 'Sparsame Waben', ...billig(3) },
    { n: 'Emsige Wache', d: l => `Wachbienen vom roten Weg stechen ${8 * l} % schneller.`, f: (s, l) => { for (const a of s.atk) a.rate /= 1 + 0.08 * l; } },
    { n: 'Ein Glas extra', d: () => 'Produziert jede Runde 1 Honigglas mehr.', f: s => { s.farm.n += 1; } }],
  maulwurf: [
    { n: 'Grabkrallen', ...tempo(5, 'Legt Haufen # schneller.') }, { n: 'Weite Gänge', ...weit(4) },
    { n: 'Spitze Steine', d: l => `Jeder Haufen hat ${l} ${l === 1 ? 'Spitze' : 'Spitzen'} mehr.`, f: (s, l) => { a0(s).ch += l; } },
    { n: 'Gut gelagert', d: () => 'Haufen halten länger und bleiben auch zwischen den Runden liegen.', f: s => { const a = a0(s); a.keep = 1; a.life = Math.round(a.life * 1.5); } }],
  fuchs: [
    { n: 'Flinker Schweif', ...tempo(5, 'Zaubert # schneller.') }, { n: 'Fernzauber', ...weit(4) }, { n: 'Heller Schein', ...durch(1, 'Lichtkugeln treffen') },
    { n: 'Funkenflug', d: () => 'Lichtkugeln setzen Glibber kurz in Brand.', f: s => { const o = fx(a0(s)); if (!o.dot) Object.assign(o, { dot: 1, dotE: 30, dotT: 60, fire: 1 }); } }],
  waschbaer: [
    { n: 'Geölter Abzug', ...tempo(5, 'Schießt und baut # schneller.') }, { n: 'Langes Rohr', ...weit(4) }, { n: 'Spitze Nägel', ...durch(1, 'Nägel durchbohren') },
    { n: 'Bastelkiste', d: () => 'Baut von Anfang an kleine Geschütze. Auf dem grünen Weg halten sie 4 Sekunden länger.', f: s => { const m = s.atk.find(a => a.k === 'mini'); if (m) m.life += 120; else s.atk.push({ k: 'mini', rate: 300, life: 450, lv: 1 }); } }],
  ente: [
    { n: 'Kräftige Flügel', ...tempo(5, 'Streut Federn # öfter.') }, { n: 'Spitze Kiele', ...durch(1, 'Federn durchbohren') }, { n: 'Sparflug', ...billig(3) },
    { n: 'Volles Gefieder', d: () => 'Streut jedes Mal 2 Federn mehr.', f: s => { a0(s).n += 2; } }],
  dachs: [
    { n: 'Fester Takt', d: l => `Türme in der Nähe schießen noch ${2 * l} % schneller.`, f: (s, l) => { s.sup.rate += 0.02 * l; } }, { n: 'Großer Kreis', ...weit(4, 'größerer Umkreis') }, { n: 'Geliehene Trommel', ...billig(3) },
    { n: 'Im Gleichschritt', d: () => 'Geschosse in der Nähe durchbohren 1 Glibber mehr.', f: s => { s.sup.pc = (s.sup.pc || 0) + 1; } }],
  hirsch: [
    { n: 'Pulsierendes Licht', ...tempo(4, 'Schießt # schneller.') }, { n: 'Weiter Glanz', ...weit(4) }, { n: 'Blendwerk', ...boss(8) },
    { n: 'Klarer Kristall', d: () => 'Das Licht durchdringt auch Kandis und 1 Glibber mehr.', f: s => { const a = a0(s); if (a.ty === SP) a.ty = WU; a.pc += 1; } }],
  hamster: [
    { n: 'Kräftige Lunge', ...tempo(5, 'Saugt # schneller.') }, { n: 'Langer Atem', ...weit(4) },
    { n: 'Feste Kugeln', d: l => `Glibberkugeln treffen ${8 * l} % härter.`, f: (s, l) => { a0(s).mul *= 1 + 0.08 * l; } },
    { n: 'Guter Appetit', d: () => 'Verschluckt von Anfang an Lakritz und Kokos. Kugeln treffen noch 10 % härter.', f: s => { a0(s).lim = Math.max(a0(s).lim, 11); a0(s).mul *= 1.1; } }],
  krake: [
    { n: 'Fingerfertig', ...tempo(5, 'Wirft # schneller.') }, { n: 'Lange Tentakel', ...weit(4) }, { n: 'Große Bühne', ...boss(8) },
    { n: 'Geistesblitz', d: () => 'Jongliert von Anfang an auch Blitze. Stacheln durchbohren 2 Glibber mehr.', f: s => { a0(s).els = Math.max(a0(s).els, 6); a0(s).pc += 2; } }],
  schaf: [
    { n: 'Schnelles Nachladen', ...tempo(5, 'Das Katapult lädt # schneller nach.') }, { n: 'Hoher Bogen', ...weit(4) },
    { n: 'Weiche Landung', d: l => `Der Aufprall ist ${5 * l} % größer.`, f: (s, l) => { a0(s).splash *= 1 + 0.05 * l; } },
    { n: 'Hüpflaune', d: () => 'Schafe hüpfen 2 Mal mehr.', f: s => { a0(s).hops += 2; } }],
  pilz: [
    { n: 'Schneller Schwindel', ...tempo(5, 'Hypnotisiert # öfter.') }, { n: 'Weite Sporen', ...weit(4) },
    { n: 'Tiefer Blick', d: l => `Glibber laufen ${8 * l} % länger rückwärts.`, f: (s, l) => { const o = fx(a0(s)); o.charm = Math.round((o.charm || 0) * (1 + 0.08 * l)); } },
    { n: 'Doppelt sehen', d: () => 'Verzaubert 1 Glibber mehr auf einmal.', f: s => { a0(s).bounce = (a0(s).bounce || 0) + 1; } }],
  kaenguru: [
    { n: 'Lockere Schulter', ...tempo(5, 'Wirft # schneller.') }, { n: 'Weites Feld', ...weit(4) }, { n: 'Sauberer Bogen', ...durch(2, 'Bumerangs treffen') },
    { n: 'Hartes Holz', d: () => 'Bumerangs knacken von Anfang an Kandis und treffen 4 Glibber mehr.', f: s => { const a = a0(s); if (a.ty === SP) a.ty = WU; a.pc += 4; } }],
  spinne: [
    { n: 'Flinke Maschen', ...tempo(5, 'Strickt # schneller.') }, { n: 'Langer Faden', ...weit(4) },
    { n: 'Dichtes Netz', d: l => `Jedes Netz fängt ${2 * l} Glibber mehr.`, f: (s, l) => { a0(s).ch += 2 * l; } },
    { n: 'Stopfgarn', d: () => 'Glibber hängen ein Viertel länger fest. Es passt 1 Netz mehr auf den Weg.', f: s => { const a = a0(s); a.halt = Math.round(a.halt * 1.25); a.max += 1; } }],
  guertel: [
    { n: 'Kurzer Schlaf', ...tempo(6, 'Ist nach dem Rollen # schneller wieder bereit.') }, { n: 'Langer Auslauf', ...weit(4) },
    { n: 'Kugelrund', d: l => `Prallt ${l} Mal öfter ab.`, f: (s, l) => { a0(s).fl += l; } },
    { n: 'Voller Schwung', d: () => 'Jeder Aufprall macht 1 Schaden mehr.', f: s => { a0(s).dmg += 1; } }],
  frosch: [
    { n: 'Kräftiger Quaker', ...tempo(5, 'Schickt # öfter Wolken los.') }, { n: 'Weitblick', ...weit(4) },
    { n: 'Volle Wolken', d: l => `Wolken regnen ${8 * l} % länger.`, f: (s, l) => { a0(s).life = Math.round(a0(s).life * (1 + 0.08 * l)); } },
    { n: 'Donnergrollen', d: () => 'Aus den Wolken schlagen von Anfang an Blitze. Sie treffen 2 Glibber mehr.', f: s => { const a = a0(s); a.bl += 2; a.bd = Math.max(a.bd, 3); } }],
  ameise: [
    { n: 'Ruhige Fühler', ...tempo(4, 'Der Strahl trifft # öfter.') }, { n: 'Freie Sicht', ...weit(4) }, { n: 'Heiße Bosse', ...boss(8) },
    { n: 'Restwärme', d: () => 'Beim Zielwechsel bleibt mehr Hitze erhalten: ein Drittel, mit Abendlicht drei Viertel.', f: s => { const a = a0(s); a.rest = a.rest ? 0.75 : 0.34; } }],
  chamaeleon: [
    { n: 'Schnelle Zunge', d: l => `Greift ${5 * l} % schneller an, egal wen sie nachmacht.`, f: (s, l) => { s.nach.v *= 1 + 0.05 * l; for (const a of s.atk) a.rate /= 1 + 0.05 * l; } }, { n: 'Weiter Blick', ...weit(4) },
    { n: 'Bossdarstellerin', d: l => `Treffer machen ${8 * l} % mehr Schaden an Bossen.`, f: (s, l) => { s.nach.bk = 0.08 * l; for (const a of s.atk) fx(a).bk = 0.08 * l; } },
    { n: 'Schauspielschule', d: () => 'Macht Nachbarn eine Ausbaustufe weiter nach. Kann sie das schon bis Stufe 4, greift sie 10 % schneller an.', f: s => { if (s.nach.lv < 4) s.nach.lv++; else { s.nach.v *= 1.1; for (const a of s.atk) a.rate /= 1.1; } } }],
  elster: [
    { n: 'Kurze Rast', ...tempo(6, 'Startet # schneller zum nächsten Flug.') }, { n: 'Weiter Horizont', ...weit(4) },
    { n: 'Schatzkammer', d: l => `Bringt je Runde ${2 * l} Beutestücke mehr nach Hause.`, f: (s, l) => { a0(s).cap += 2 * l; } },
    { n: 'Doppelpick', d: () => 'Pickt je Flug 1 Glibber mehr.', f: s => { a0(s).fl += 1; } }],
  elefant: [
    { n: 'Flinke Füße', d: l => `Dreht sich ${5 * l} % schneller.`, f: (s, l) => { a0(s).um /= 1 + 0.05 * l; } }, { n: 'Langer Atem', ...weit(4) },
    { n: 'Kräftiger Schubs', d: l => `Schubst ${10 * l} % weiter zurück.`, f: (s, l) => { fx(a0(s)).kb *= 1 + 0.1 * l; } },
    { n: 'Tiefer Tank', d: () => 'Jeder Strahl macht 1 Schaden mehr und trifft Bosse zusätzlich mit 3.', f: s => { const a = a0(s); a.dmg += 1; fx(a).boss = (fx(a).boss || 0) + 3; } }],
  faultier: [
    { n: 'Immer müde', ...tempo(5, 'Gähnt # öfter.') }, { n: 'Weites Gähnen', ...weit(4) },
    { n: 'Süße Träume', d: l => `Glibber schlafen ${8 * l} % länger.`, f: (s, l) => { const o = fx(a0(s)); o.schl = Math.round(o.schl * (1 + 0.08 * l)); } },
    { n: 'Weckdienst', d: () => 'Beim Wecken gibt es noch einmal den einfachen Schaden obendrauf.', f: s => { fx(a0(s)).wk += 1; } }],
  aal: [
    { n: 'Schneller Puls', ...tempo(5, 'Schlägt # öfter zu.') }, { n: 'Lange Leitung', ...weit(4) }, { n: 'Überspannung', ...boss(8) },
    { n: 'Verteilerdose', d: () => 'Spannt eine Leitung mehr.', f: s => { s.leit += 1; } }],
  garde: [
    { n: 'Frühsport', ...tempo(5, 'Greift # schneller an.') }, { n: 'Weite Runde', ...weit(4) },
    { n: 'Dickes Fell', d: l => `Hält ${8 * l} % länger durch.`, f: (s, l) => { a0(s).kr = Math.round(a0(s).kr * (1 + 0.08 * l)); } },
    { n: 'Verstärkung', d: () => 'Ein Gardist mehr steht auf dem Weg.', f: s => { a0(s).n += 1; } }],
};

/** Werte eines Turms um das Gelernte ergänzen. lk = [l1, l2, l3, Meister] */
export function lerne(s, art, lk) { const L = SCHULE[art]; if (L && lk) for (let i = 0; i < 4; i++) if (lk[i]) L[i].f(s, lk[i]); }
/** Rabatt auf Kauf und Ausbau */
export function rabatt(art, lk) { const L = SCHULE[art]; let r = 0; if (L && lk) for (let i = 0; i < 4; i++) if (lk[i] && L[i].off) r += L[i].off(lk[i]); return r; }

export const punkte = lk => (lk ? lk[0] + lk[1] + lk[2] + lk[3] : 0);
export const meister = lk => !!(lk && lk[3]);
/** auf erlaubte Werte bringen: höchstens k Lernpunkte, Meisterprüfung nur nach allen Lektionen. Kürzt immer gleich, damit alle Geräte dasselbe sehen */
export function stimmig(lk, k) {
  const r = STUFEN.map((m, i) => Math.min(m, Math.max(0, Math.floor(+(lk && lk[i])) || 0)));
  if (r[0] + r[1] + r[2] < 9) r[3] = 0;
  for (let i = 3; punkte(r) > k;) { if (r[i] > 0) r[i]--; i = i > 0 ? i - 1 : 3; }
  if (r[0] + r[1] + r[2] < 9) r[3] = 0;
  return r;
}
// Neue Türme in SCHULE nur hinten anfügen, sonst verrutscht diese Reihenfolge
const ARTEN = Object.keys(SCHULE);
/** Kurzform für Spielstand und Netz: vier Ziffern je Turm in fester Reihenfolge, '' = nichts gelernt */
export const packe = tw => { const s = ARTEN.map(k => stimmig(tw && tw[k], 10).join('')).join(''); return /[1-9]/.test(s) ? s : ''; };
export function entpacke(s) {
  const o = {}; if (typeof s !== 'string' || s.length % 4 || s.length > ARTEN.length * 4 || !/^[0-3]+$/.test(s)) return o;
  ARTEN.forEach((k, i) => { const l = stimmig(s.slice(i * 4, i * 4 + 4).split('').map(Number), 10); if (punkte(l)) o[k] = l; }); return o;
}
