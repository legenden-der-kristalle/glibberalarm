// Turmschule: dauerhafte Verbesserungen je Turmart, außerhalb des Spiels.
// Türme sammeln Übung, wenn sie mitspielen. Übung bringt Klassen, jede Klasse einen Lernpunkt.
// Grundschule: drei Lektionen mit je drei Stufen, danach die Meisterprüfung, zusammen zehn Lernpunkte.
// Oberstufe: zwei Lektionen mit je drei Stufen, danach der Großmeister, noch einmal sieben.
import { SP, KN, WU, ALL, PASST } from './enemies.js';

/** Übung, ab der Klasse 1 bis 17 erreicht ist */
export const KLASSEN = [15, 50, 110, 200, 330, 510, 750, 1060, 1470, 2000, 2650, 3400, 4250, 5200, 6300, 7500, 8800];
export const klasse = u => { let k = 0; while (k < KLASSEN.length && u >= KLASSEN[k]) k++; return k; };
export const STUFEN = [3, 3, 3, 1, 3, 3, 1], ALLES = 17; // ALLES = Lernpunkte für alle Lektionen

const a0 = s => s.atk[0], fx = a => a.fx || (a.fx = {});
// Bausteine für Lektionen, die mehrere Türme haben
const tempo = (p, w) => ({ d: l => w.replace('#', l * p + ' %'), f: (s, l) => { for (const a of s.atk) a.rate /= 1 + p * l / 100; } });
const weit = (p, w = 'mehr Reichweite') => ({ d: l => `${l * p} % ${w}.`, f: (s, l) => { const k = 1 + p * l / 100; if (s.range < 900) s.range *= k; for (const a of s.atk) if (a.rng && a.rng < 900) a.rng *= k; } });
const boss = p => ({ d: l => `Treffer machen ${l * p} % mehr Schaden an Bossen.`, f: (s, l) => { for (const a of s.atk) fx(a).bk = (a.fx.bk || 0) + p * l / 100; } });
const durch = (n, w) => ({ d: l => `${w} ${n * l} Glibber mehr.`, f: (s, l) => { a0(s).pc += n * l; } });
const kruste = p => ({ d: l => `Treffer machen ${l * p} % mehr Schaden an verkrusteten Glibbern.`, f: (s, l) => { for (const a of s.atk) fx(a).kk = p * l / 100; } });
const lampe = p => ({ d: l => `Die Fähigkeit vom Ende des Weges lädt ${l * p} % schneller.`, f: (s, l) => { s.abk = p * l / 100; } });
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
    { n: 'Harte Schale', d: () => 'Nüsse treffen auch Lakritz und Marmor. Ab der Königsnuss können sie das schon und machen dafür 1 Schaden mehr.', f: s => { if (a0(s).ty === KN) a0(s).ty = WU; else a0(s).dmg += 1; } }],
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
    { n: 'Guter Appetit', d: () => 'Verschluckt von Anfang an Lakritz und Kokos. Kugeln treffen noch 10 % härter.', f: s => { a0(s).lim = Math.max(a0(s).lim, PASST.l); a0(s).mul *= 1.1; } }],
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
  lama: [
    { n: 'Schnell gekränkt', ...tempo(5, 'Spuckt # schneller.') }, { n: 'Hoch erhobenes Haupt', ...weit(4) },
    { n: 'Nachtragend', d: l => `Glibber bleiben ${10 * l} % länger angespuckt.`, f: (s, l) => { const o = fx(a0(s)); o.wundT = Math.round(o.wundT * (1 + 0.1 * l)); } },
    { n: 'Unter der Gürtellinie', d: () => 'Angespuckte nehmen noch einmal 10 % mehr Schaden, Bosse 5 %.', f: s => { const o = fx(a0(s)); o.wundB = (o.wundB || o.wund * 0.5) + 0.05; o.wund += 0.1; } }],
  maus: [
    { n: 'Flinke Pfötchen', ...tempo(5, 'Wirft # schneller.') }, { n: 'Langer Löffel', ...weit(4) },
    { n: 'Frische Hefe', d: l => `Muffins gehen ${12 * l} % schneller auf.`, f: (s, l) => { a0(s).auf = Math.round(a0(s).auf / (1 + 0.12 * l)); } },
    { n: 'Ein Stück extra', d: () => 'Flickt nach jeder Runde 1 Kuchenstück mehr.', f: s => { s.heil += 1; } }],
  nashorn: [
    { n: 'Heiße Sohlen', d: l => `Rennt ${4 * l} % schneller und trabt ${10 * l} % schneller heim.`, f: (s, l) => { const a = a0(s); a.spd *= 1 + 0.04 * l; a.flott = 1 + 0.1 * l; } }, { n: 'Weiter Blick', ...weit(4) }, { n: 'Sturer Kopf', ...boss(8) },
    { n: 'Breite Schultern', d: () => 'Rempelt auf einem ein Fünftel breiteren Streifen.', f: s => { a0(s).r = Math.round(a0(s).r * 1.2); } }],
  kroete: [
    { n: 'Gut geölt', ...tempo(5, 'Dreht # öfter an der Uhr.') }, { n: 'Fernglas', ...weit(4) },
    { n: 'Weit zurück', d: l => `Glibber springen ${6 * l} % weiter in der Zeit zurück.`, f: (s, l) => { const o = fx(a0(s)); o.zurS = Math.round(o.zurS * (1 + 0.06 * l)); o.zurB = Math.round(o.zurB * (1 + 0.06 * l)); } },
    { n: 'Lebenserfahrung', d: () => 'Erwischt 6 Glibber mehr auf einmal.', f: s => { a0(s).max += 6; } }],
  schnappi: [
    { n: 'Guter Magen', ...tempo(5, 'Verdaut # schneller.') }, { n: 'Tiefe Wurzeln', ...weit(4) },
    { n: 'Scharfe Zähne', d: l => `Bisse machen ${8 * l} % mehr Schaden.`, f: (s, l) => { a0(s).biss *= 1 + 0.08 * l; } },
    { n: 'Extraportion', d: () => 'Verschlingt von Anfang an Krokant. Kann sie das schon, verdaut sie ein Zehntel schneller.', f: s => { const a = a0(s); if (a.lim < PASST.o) a.lim = PASST.o; else a.rate /= 1.1; } }],
  katze: [
    { n: 'Frisch gewetzt', ...tempo(5, 'Haut # schneller zu.') }, { n: 'Hoher Aussichtsplatz', ...weit(4) },
    { n: 'Volle Pranke', d: l => `Der neunte Hieb trifft ${10 * l} % härter.`, f: (s, l) => { a0(s).voll *= 1 + 0.1 * l; } },
    { n: 'Schnell erholt', d: () => 'Nach jeder Runde kommt 1 Leben mehr zurück. Hiebe treffen 1 Glibber mehr.', f: s => { s.leben.r += 1; a0(s).max += 1; } }],
  ziege: [
    { n: 'Langer Atem', ...tempo(5, 'Meckert # öfter.') }, { n: 'Freier Blick ins Tal', ...weit(4) },
    { n: 'Gute Verdauung', d: l => `Wird ${10 * l} % schneller dick.`, f: (s, l) => { s.bauch.f *= 1 + 0.1 * l; } },
    { n: 'Noch ein Nachtisch', d: () => 'Eine Bauchstufe mehr. Das Meckern trifft 4 Glibber mehr.', f: s => { s.bauch.n += 1; a0(s).max += 4; } }],
};

// Oberstufe je Turm: zwei Lektionen und der Großmeister
const OBER = {
  igel: [{ n: 'Lampenfieber', ...lampe(6) }, { n: 'Frisch gespitzt', ...durch(1, 'Stacheln durchbohren') }, { n: 'Dicke Haut, spitze Stacheln', d: () => 'Stacheln treffen Bosse zusätzlich mit 2 Schaden.', f: s => { const o = fx(a0(s)); o.boss = (o.boss || 0) + 2; } }],
  baer: [{ n: 'Volle Vorratskammer', ...lampe(6) }, { n: 'Honig in Großpackung', ...billig(3) }, { n: 'Beidhändig', d: () => 'Wirft einen Honigklecks mehr auf einmal.', f: s => { a0(s).n += 1; } }],
  stinktier: [{ n: 'Tief Luft holen', ...lampe(6) }, { n: 'Beißender Geruch', d: l => `Treffer machen noch einmal ${l * 5} % mehr Schaden an Bossen.`, f: boss(5).f }, { n: 'Zäher Dunst', d: () => 'Der Gestank bremst Glibber von Anfang an und nach dem Ausbau noch stärker.', f: s => { const o = fx(a0(s)); o.slow = (o.slow || 0.88) * 0.9; o.slowT = Math.max(o.slowT || 0, 36); } }],
  hoernchen: [{ n: 'Nussvorrat', ...lampe(6) }, { n: 'Knackpunkt', ...kruste(8) }, { n: 'Splitternde Schalen', d: () => 'Jede Nuss schickt beim Platzen 4 Splitter mehr los.', f: s => { const a = a0(s); if (a.frag) a.frag.n += 4; else a.frag = { n: 4, dmg: 1, pc: 1, ty: SP, spd: 13, life: 90, spr: 'splitter', r: 6 }; } }],
  eule: [{ n: 'Lautloser Start', ...lampe(6) }, { n: 'Harter Schnabel', ...kruste(8) }, { n: 'Meisterschützin', d: () => 'Jede Feder macht 1 Schaden mehr.', f: s => { a0(s).dmg += 1; } }],
  hase: [{ n: 'Eisige Ruhe', ...lampe(6) }, { n: 'Eigenes Eisfach', ...billig(3) }, { n: 'Kalte Füße', d: () => 'Wer auftaut, bleibt eine Weile langsam. Mit Eiswind bremst der Frost noch stärker.', f: s => { const o = fx(a0(s)); o.slow = (o.slow || 0.85) * 0.9; o.slowT = Math.max(o.slowT || 0, 60) + 15; } }],
  biber: [{ n: 'Volles Becken', ...lampe(6) }, { n: 'Dicke Brocken', ...boss(6) }, { n: 'Kein Halten mehr', d: () => 'Stämme rollen ein Viertel länger und überrollen 6 Glibber mehr.', f: s => { const a = a0(s); a.life = Math.round(a.life * 1.25); a.pc += 6; } }],
  bienen: [{ n: 'Zweite Blüte', d: l => `Jedes Honigglas bringt weitere ${3 * l} % mehr Gold.`, f: (s, l) => { s.farm.g = Math.round(s.farm.g * (1 + 0.03 * l) * 10) / 10; } }, { n: 'Großes Revier', ...weit(5, 'mehr Umkreis für die Wachbienen') }, { n: 'Königinnenhonig', d: () => 'Jedes Honigglas bringt noch einmal 8 % mehr Gold.', f: s => { s.farm.g = Math.round(s.farm.g * 1.08 * 10) / 10; } }],
  maulwurf: [{ n: 'Unterirdischer Vorrat', ...lampe(6) }, { n: 'Tief vergraben', d: l => `Haufen bleiben ${10 * l} % länger liegen.`, f: (s, l) => { a0(s).life = Math.round(a0(s).life * (1 + 0.1 * l)); } }, { n: 'Dornenkönig', d: () => 'Jeder Haufen hat 4 Spitzen mehr.', f: s => { a0(s).ch += 4; } }],
  fuchs: [{ n: 'Schnelle Formel', ...lampe(6) }, { n: 'Bannspruch', ...boss(6) }, { n: 'Irrlichter', d: () => 'Lichtkugeln fliegen ein Drittel länger und treffen 2 Glibber mehr.', f: s => { const a = a0(s); a.life = Math.round(a.life * 1.33); a.pc += 2; } }],
  waschbaer: [{ n: 'Griffbereit', ...lampe(6) }, { n: 'Gute Wartung', d: l => `Kleine Geschütze halten ${8 * l} % länger.`, f: (s, l) => { for (const a of s.atk) if (a.k === 'mini') a.life = Math.round(a.life * (1 + 0.08 * l)); } }, { n: 'Fließband', d: () => 'Baut kleine Geschütze ein Fünftel schneller.', f: s => { for (const a of s.atk) if (a.k === 'mini') a.rate /= 1.2; } }],
  ente: [{ n: 'Startklar', ...lampe(6) }, { n: 'Zielanflug', ...boss(6) }, { n: 'Rückenwind', d: () => 'Federn fliegen ein Drittel weiter und durchbohren 1 Glibber mehr.', f: s => { const a = a0(s); a.life = Math.round(a.life * 1.33); a.pc += 1; } }],
  dachs: [{ n: 'Trommelwirbel', ...lampe(6) }, { n: 'Mitreißend', d: l => `Türme in der Nähe schießen noch einmal ${l} % schneller.`, f: (s, l) => { s.sup.rate += 0.01 * l; } }, { n: 'Wacher Blick', d: () => 'Türme in der Nähe erkennen getarnte Glibber. Können sie das schon, schießen sie 2 % schneller.', f: s => { if (s.sup.camo) s.sup.rate += 0.02; else s.sup.camo = 1; } }],
  hirsch: [{ n: 'Zunehmender Mond', ...lampe(6) }, { n: 'Gebündeltes Licht', ...kruste(6) }, { n: 'Prisma', d: () => 'Das Licht durchdringt 2 Glibber mehr.', f: s => { a0(s).pc += 2; } }],
  hamster: [{ n: 'Tiefer Rülpser', ...lampe(6) }, { n: 'Dehnbare Backen', d: l => `In die Backen passt ${10 * l} % mehr hinein.`, f: (s, l) => { a0(s).cap = Math.round(a0(s).cap * (1 + 0.1 * l)); } }, { n: 'Riesenhunger', d: () => 'Verschluckt Glibber mit einem Viertel mehr Schichten.', f: s => { a0(s).lim = Math.round(a0(s).lim * 1.25); } }],
  krake: [{ n: 'Applaus', ...lampe(6) }, { n: 'Schwungvoll', ...durch(1, 'Alles Geworfene durchbohrt') }, { n: 'Volles Programm', d: () => 'Jongliert von Anfang an mit allem, was es gibt. Kann er das schon, macht jeder Wurf 1 Schaden mehr.', f: s => { const a = a0(s); if (a.els > 6) a.dmg += 1; else a.els = 7; } }],
  schaf: [{ n: 'Frisch geschoren', ...lampe(6) }, { n: 'Dichte Wolle', d: l => `Jede Landung trifft ${3 * l} Glibber mehr.`, f: (s, l) => { a0(s).smax += 3 * l; } }, { n: 'Wucht', d: () => 'Jede Landung schubst Glibber ein Stück zurück.', f: s => { const o = fx(a0(s)); o.kb = (o.kb || 0) + 14; } }],
  pilz: [{ n: 'Sporenwolke', ...lampe(6) }, { n: 'Gutes Moos', ...billig(3) }, { n: 'Rempelei', d: () => 'Verzauberte Glibber machen anderen beim Zusammenstoßen 2 Schaden.', f: s => { const o = fx(a0(s)); o.traitor = (o.traitor || 0) + 2; } }],
  kaenguru: [{ n: 'Federnde Knie', ...lampe(6) }, { n: 'Fester Schlag', ...boss(6) }, { n: 'Große Klappe', d: () => 'Bumerangs sind ein Viertel größer und treffen 6 Glibber mehr.', f: s => { a0(s).r *= 1.25; a0(s).pc += 6; } }],
  spinne: [{ n: 'Fadenspiel', ...lampe(6) }, { n: 'Große Maschen', d: l => `Netze sind ${5 * l} % breiter.`, f: (s, l) => { a0(s).r *= 1 + 0.05 * l; } }, { n: 'Kratzige Wolle', d: () => 'Netze zwicken mit 1 Schaden mehr und fangen 6 Glibber mehr.', f: s => { a0(s).dmg += 1; a0(s).ch += 6; } }],
  guertel: [{ n: 'Alle Neune', ...lampe(6) }, { n: 'Schwerer Brocken', ...boss(6) }, { n: 'Frisch poliert', d: () => 'Rollt ein Zehntel schneller und prallt 2 Mal öfter ab.', f: s => { a0(s).spd *= 1.1; a0(s).fl += 2; } }],
  frosch: [{ n: 'Wetterwechsel', ...lampe(6) }, { n: 'Dicke Wolken', d: l => `Wolken sind ${5 * l} % größer.`, f: (s, l) => { a0(s).r *= 1 + 0.05 * l; } }, { n: 'Platzregen', d: () => 'Es regnet dichter: Wolken treffen ein Sechstel öfter.', f: s => { a0(s).takt = Math.round(a0(s).takt * 0.86); } }],
  ameise: [{ n: 'Schnell geputzt', ...lampe(6) }, { n: 'Nachglühen', d: l => `Angesengte Glibber brennen ${10 * l} % länger.`, f: (s, l) => { const o = fx(a0(s)); o.dotT = Math.round((o.dotT || 0) * (1 + 0.1 * l)); } }, { n: 'Weißglut', d: () => 'Der Strahl heizt sich ein Viertel schneller auf und wird um 1 heißer.', f: s => { a0(s).ha *= 1.25; a0(s).hmax += 1; } }],
  chamaeleon: [{ n: 'Farbenrausch', ...lampe(6) }, { n: 'Gebrauchte Kostüme', ...billig(3) }, { n: 'Doppelrolle', d: () => 'Alles, was sie nachmacht, durchbohrt 2 Glibber mehr.', f: s => { s.nach.pc = 2; for (const a of s.atk) if (a.pc) a.pc += 2; } }],
  elster: [{ n: 'Auf zum Beutezug', ...lampe(6) }, { n: 'Schnabelhieb', ...kruste(8) }, { n: 'Blick für Wertvolles', d: () => 'Jedes Beutestück ist ein Fünftel mehr wert.', f: s => { a0(s).g = Math.round(a0(s).g * 1.2 * 10) / 10; } }],
  elefant: [{ n: 'Großer Schluck', ...lampe(6) }, { n: 'Harter Strahl', ...boss(6) }, { n: 'Feuerwehrschlauch', d: () => 'Jeder Strahl trifft 2 Glibber mehr.', f: s => { a0(s).max += 2; } }],
  faultier: [{ n: 'Noch ein Lied', ...lampe(6) }, { n: 'Ansteckend', d: l => `Jedes Gähnen erwischt ${2 * l} Glibber mehr.`, f: (s, l) => { a0(s).max += 2 * l; } }, { n: 'Bleierne Müdigkeit', d: () => 'Müde Bosse werden noch langsamer.', f: s => { const o = fx(a0(s)); o.bossSlow *= 0.9; } }],
  aal: [{ n: 'Voll aufgeladen', ...lampe(6) }, { n: 'Dicke Kabel', d: l => `Jede Leitung trifft ${2 * l} Glibber mehr.`, f: (s, l) => { a0(s).max += 2 * l; } }, { n: 'Muskelkater', d: () => 'Jeder Schlag lähmt Glibber für einen Moment.', f: s => { const o = fx(a0(s)); o.stun = (o.stun || 0) + 2; } }],
  garde: [{ n: 'Fahnenappell', ...lampe(6) }, { n: 'Kurze Pause', d: l => `Erschöpfte Gardisten sind ${7 * l} % schneller wieder da.`, f: (s, l) => { a0(s).ruh = Math.round(a0(s).ruh / (1 + 0.07 * l)); } }, { n: 'Fester Griff', d: () => 'Jeder Gardist hält einen Glibber mehr fest.', f: s => { a0(s).halt += 1; } }],
  lama: [{ n: 'Große Bühne', ...lampe(6) }, { n: 'Feuchte Aussprache', d: l => `Spucke spritzt ${5 * l} % weiter.`, f: (s, l) => { a0(s).splash *= 1 + 0.05 * l; } }, { n: 'Volltreffer', d: () => 'Jede Ladung macht 1 Schaden mehr und trifft 5 Glibber mehr.', f: s => { a0(s).dmg += 1; a0(s).smax += 5; } }],
  maus: [{ n: 'Vorgeheizt', ...lampe(6) }, { n: 'Süße Wucht', ...boss(6) }, { n: 'Volles Blech', d: () => 'Muffins treffen 8 Glibber mehr und machen 1 Schaden mehr.', f: s => { a0(s).smax += 8; a0(s).dmg += 1; } }],
  nashorn: [{ n: 'Lockruf', ...lampe(6) }, { n: 'Hartes Horn', ...kruste(8) }, { n: 'Nicht zu bremsen', d: () => 'Jeder Rempler macht ein Zehntel mehr Schaden und wirft Glibber weiter zurück.', f: s => { a0(s).dmg *= 1.1; fx(a0(s)).kb += 16; } }],
  kroete: [{ n: 'Aufgezogen', ...lampe(6) }, { n: 'Großes Zifferblatt', d: l => `Der Zeitkreis ist ${5 * l} % größer.`, f: (s, l) => { a0(s).r *= 1 + 0.05 * l; } }, { n: 'Zeitgefühl', d: () => 'Bosse springen doppelt so weit zurück.', f: s => { fx(a0(s)).zurB *= 2; } }],
  schnappi: [{ n: 'Guter Dünger', ...lampe(6) }, { n: 'Blumenerde', ...billig(3) }, { n: 'Nachschlag', d: () => 'Verdaut große Brocken um ein Drittel schneller.', f: s => { a0(s).je *= 0.67; } }],
  katze: [{ n: 'Abendliche Unruhe', ...lampe(6) }, { n: 'Harte Schale, scharfe Kralle', ...kruste(8) }, { n: 'Zehntes Leben', d: () => 'Minka hat zehn statt neun Leben. Jeder Hieb macht 1 Schaden mehr.', f: s => { s.leben.n += 1; a0(s).dmg += 1; } }],
  ziege: [{ n: 'Freier Gipfel', ...lampe(6) }, { n: 'Große Klappe', ...boss(6) }, { n: 'Stimmgewaltig', d: () => 'Meckern macht 1 Schaden mehr. Jede Bauchstufe bringt noch 3 % obendrauf.', f: s => { a0(s).dmg += 1; s.bauch.k += 0.03; } }],
};
for (const k in SCHULE) SCHULE[k].push(...OBER[k]);

/** Werte eines Turms um das Gelernte ergänzen. lk = [l1, l2, l3, Meister, l4, l5, Großmeister] */
export function lerne(s, art, lk) { const L = SCHULE[art]; if (L && lk) for (let i = 0; i < L.length; i++) if (lk[i]) L[i].f(s, lk[i]); }
/** Rabatt auf Kauf und Ausbau */
export function rabatt(art, lk) { const L = SCHULE[art]; let r = 0; if (L && lk) for (let i = 0; i < L.length; i++) if (lk[i] && L[i].off) r += L[i].off(lk[i]); return r; }

export const punkte = lk => (lk ? lk.reduce((a, b) => a + b, 0) : 0);
export const meister = lk => !!(lk && lk[3]), grossmeister = lk => !!(lk && lk[6]);
/** Ist Lektion i schon an der Reihe? Die Meisterprüfung kommt nach der Grundschule, dann die Oberstufe, zuletzt der Großmeister */
export const offen = (lk, i) => (i < 3 ? true : i === 3 ? lk[0] + lk[1] + lk[2] === 9 : i < 6 ? lk[3] > 0 : lk[4] + lk[5] === 6);
/** auf erlaubte Werte bringen: höchstens k Lernpunkte, jede Lektion nur, wenn sie an der Reihe war. Kürzt immer gleich und von oben her, damit alle Geräte dasselbe sehen */
export function stimmig(lk, k) {
  const r = STUFEN.map((m, i) => Math.min(m, Math.max(0, Math.floor(+(lk && lk[i])) || 0)));
  for (const i of [3, 4, 5, 6]) if (!offen(r, i)) r[i] = 0;
  for (let i = 2; punkte(r) > k;) { if (r[6]) r[6] = 0; else if (r[4] + r[5]) r[r[4] > r[5] ? 4 : 5]--; else if (r[3]) r[3] = 0; else { if (r[i] > 0) r[i]--; i = i > 0 ? i - 1 : 2; } }
  return r;
}
// Neue Türme in SCHULE nur hinten anfügen, sonst verrutscht diese Reihenfolge
const ARTEN = Object.keys(SCHULE), Z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', FAK = [1, 4, 16, 64, 128, 512, 2048]; // sieben Lektionen: 4·4·4·2·4·4·2 = 64 · 64 Möglichkeiten
/** Kurzform für Spielstand und Netz: ein Punkt, dann zwei Zeichen je Turm in fester Reihenfolge; '' = nichts gelernt */
export const packe = tw => { const s = ARTEN.map(k => { const v = stimmig(tw && tw[k], ALLES).reduce((a, n, i) => a + n * FAK[i], 0); return Z[v >> 6] + Z[v & 63]; }).join('').replace(/(AA)+$/, ''); return s ? '.' + s : ''; };
export function entpacke(s) {
  const o = {}; if (typeof s !== 'string') return o; const an = (k, l) => { const r = stimmig(l, ALLES); if (k && punkte(r)) o[k] = r; };
  if (/^\.([\w-]{2})+$/.test(s) && s.length <= ARTEN.length * 2 + 1) for (let i = 0; i < (s.length - 1) / 2; i++) { const v = Z.indexOf(s[i * 2 + 1]) * 64 + Z.indexOf(s[i * 2 + 2]); an(ARTEN[i], STUFEN.map((m, j) => Math.floor(v / FAK[j]) % (m + 1))); }
  else if (s.length % 4 === 0 && s.length <= ARTEN.length * 4 && /^[0-3]+$/.test(s)) for (let i = 0; i < s.length / 4; i++) an(ARTEN[i], s.slice(i * 4, i * 4 + 4).split('').map(Number)); // Spiele von früher: vier Ziffern je Turm
  return o;
}
