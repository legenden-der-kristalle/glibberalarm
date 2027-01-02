// Alle Türme mit je zwei Ausbaupfaden (A/B, je 4 Stufen). Wie im Genre üblich: ein Pfad darf bis Stufe 4, der andere bis Stufe 2. Das gilt auch für gemischte Türme.
// Zeiten in Ticks (30 pro Sekunde), Tempo in Pixel pro Tick. f(s) verändert die Werte s des Turms.
import { SP, KN, FR, MA, GI, WU, ALL, PASST } from './enemies.js';

const a0 = s => s.atk[0];
const shot = o => ({ k: 'shot', rate: 30, n: 1, spread: 0.2, dmg: 1, ty: SP, pc: 1, spd: 16, life: 0, r: 7, spr: 'dorn', ...o });

export const TOWERS = {
  igel: {
    name: 'Igel Pieks', short: 'Igel', cost: 200, rank: 1, r: 28, kind: 'Schütze', kat: 'schuss', col: '#c98b4e',
    desc: 'Wirft flink seine Stacheln. Günstig, treu und am Anfang unverzichtbar.',
    base: () => ({ range: 130, atk: [shot({ rate: 25, pc: 2 })] }),
    A: [
      { n: 'Scharfe Stacheln', c: 140, d: 'Jeder Stachel durchbohrt 2 Glibber mehr.', f: s => { a0(s).pc += 2; } },
      { n: 'Harte Stacheln', c: 220, d: 'Noch 2 Glibber mehr pro Stachel und schnellerer Wurf.', f: s => { a0(s).pc += 2; a0(s).rate = 23; } },
      { n: 'Dreifachwurf', c: 480, d: 'Wirft drei Stacheln auf einmal.', f: s => { a0(s).n = 3; } },
      { n: 'Stachelsturm', c: 3200, d: 'Wirft fünf Stacheln mit je 2 Schaden doppelt so schnell. Fähigkeit: Alle deine Igel werfen 6 Sekunden lang dreimal so schnell.', f: s => { a0(s).n = 5; a0(s).dmg += 1; a0(s).rate = 12; s.ab = 'sturm'; } },
    ],
    B: [
      { n: 'Weitsicht', c: 100, d: 'Deutlich mehr Reichweite.', f: s => { s.range += 28; } },
      { n: 'Falkenblick', c: 180, d: 'Mehr Reichweite und erkennt getarnte Glibber.', f: s => { s.range += 18; s.camo = 1; } },
      { n: 'Riesenstachel', c: 650, d: 'Schwere Stacheln: 3 Schaden, durchbohren 12, knacken auch Kandis.', f: s => { const a = a0(s); a.dmg = 3; a.pc += 10; a.ty = WU; a.spr = 'riese'; a.r = 13; a.rate += 5; } },
      { n: 'Bohrstachel', c: 2900, d: '7 Schaden, durchbohrt fast alles und trifft Bosse doppelt hart.', f: s => { const a = a0(s); a.dmg = 7; a.pc += 40; a.fx = { boss: 8 }; a.r = 17; a.spr = 'bohrer'; } },
    ],
  },
  baer: {
    name: 'Honigbär Brumm', short: 'Honigbär', cost: 280, rank: 1, r: 32, kind: 'Bremser', kat: 'bremse', col: '#a8703c',
    desc: 'Wirft klebrigen Honig, der Glibber stark verlangsamt. Macht am Anfang keinen Schaden.',
    base: () => ({ range: 145, atk: [shot({ rate: 28, dmg: 0, ty: ALL, spr: 'honig', r: 10, spd: 12, fx: { slow: 0.5, slowT: 180, honey: 1 } })] }),
    A: [
      { n: 'Zäher Honig', c: 150, d: 'Bremst stärker und klebt länger.', f: s => { const f = a0(s).fx; f.slow = 0.38; f.slowT = 270; } },
      { n: 'Tiefenhonig', c: 300, d: 'Der Honig bleibt durch alle Schichten kleben.', f: s => { a0(s).fx.deep = 1; } },
      { n: 'Beißender Honig', c: 1100, d: 'Honig verursacht jede halbe Sekunde 2 Schaden.', f: s => { Object.assign(a0(s).fx, { dot: 2, dotE: 15, dotT: 270 }); } },
      { n: 'Säurehonig', c: 5200, d: 'Zersetzt alles: 6 Schaden dreimal pro Sekunde, auch bei Bossen.', f: s => { Object.assign(a0(s).fx, { dot: 6, dotE: 10, dotT: 300, slow: 0.3, bossSlow: 0.75 }); a0(s).rate = 22; } },
    ],
    B: [
      { n: 'Große Pranke', c: 220, d: 'Honig spritzt auf Glibber in der Nähe.', f: s => { const a = a0(s); a.splash = 42; a.smax = 6; } },
      { n: 'Schnelle Tatzen', c: 340, d: 'Wirft fast doppelt so schnell.', f: s => { a0(s).rate = 16; } },
      { n: 'Honigschwall', c: 1500, d: 'Riesige Honigpfützen, die auch Bosse bremsen.', f: s => { const a = a0(s); a.splash = 78; a.smax = 25; a.fx.bossSlow = 0.65; s.range += 20; } },
      { n: 'Honigflut', c: 4200, d: '2 Schaden pro Treffer. Fähigkeit: Überflutet die ganze Karte 10 Sekunden lang mit Honig.', f: s => { a0(s).dmg = 2; a0(s).rate = 13; s.ab = 'honigflut'; } },
    ],
  },
  stinktier: {
    name: 'Stinktier Müffi', short: 'Stinktier', cost: 360, rank: 1, r: 29, kind: 'Nahkampf', kat: 'flaeche', col: '#4b4560',
    desc: 'Verpestet alles in seiner Nähe. Am stärksten an Kurven, wo viele Glibber vorbeikommen.',
    base: () => ({ range: 98, atk: [{ k: 'nova', rate: 30, dmg: 1, ty: GI, max: 18, spr: 'gas' }] }),
    A: [
      { n: 'Stärkerer Mief', c: 220, d: 'Stinkt öfter.', f: s => { a0(s).rate = 22; } },
      { n: 'Große Wolke', c: 340, d: 'Größere Wolke, trifft bis zu 30 Glibber.', f: s => { s.range += 18; a0(s).max = 30; } },
      { n: 'Ätzender Dunst', c: 1250, d: '2 Schaden und zersetzt sogar Kandis.', f: s => { a0(s).dmg = 2; a0(s).ty = ALL; a0(s).max = 40; } },
      { n: 'Giftorkan', c: 6200, d: '6 Schaden in rasendem Tempo.', f: s => { a0(s).dmg = 6; a0(s).rate = 16; a0(s).max = 60; s.range += 18; } },
    ],
    B: [
      { n: 'Zäher Duft', c: 180, d: 'Getroffene Glibber werden kurz langsamer.', f: s => { a0(s).fx = { slow: 0.75, slowT: 36 }; } },
      { n: 'Spürnase', c: 260, d: 'Riecht auch getarnte Glibber.', f: s => { s.camo = 1; } },
      { n: 'Nachgeruch', c: 1300, d: 'Der Gestank haftet: 1 Schaden pro Sekunde, 5 Sekunden lang.', f: s => { Object.assign(a0(s).fx, { dot: 1, dotE: 30, dotT: 150 }); } },
      { n: 'Stinkbombe', c: 5400, d: 'Nachgeruch wirkt dreimal so stark. Fähigkeit: Vergiftet alle Glibber auf der Karte.', f: s => { Object.assign(a0(s).fx, { dot: 3, dotE: 30, dotT: 180 }); s.ab = 'stinkbombe'; } },
    ],
  },
  hoernchen: {
    name: 'Eichhörnchen Knack', short: 'Eichhörnchen', cost: 520, rank: 3, r: 28, kind: 'Flächenschaden', kat: 'flaeche', col: '#d8622a',
    desc: 'Schleudert explosive Walnüsse mitten in die Menge. Lakritz lässt das kalt.',
    base: () => ({ range: 140, atk: [shot({ rate: 36, dmg: 1, ty: KN, spr: 'nuss', r: 11, spd: 12, splash: 50, smax: 18 })] }),
    A: [
      { n: 'Dicke Nüsse', c: 350, d: 'Größere Explosionen.', f: s => { a0(s).splash = 64; a0(s).smax = 28; } },
      { n: 'Splitternüsse', c: 480, d: 'Bei der Explosion fliegen 8 Schalensplitter umher.', f: s => { a0(s).frag = { n: 8, dmg: 1, pc: 2, ty: SP, spd: 13, life: 90, spr: 'splitter', r: 6 }; } },
      { n: 'Königsnuss', c: 1500, d: '3 Schaden und eine gewaltige Druckwelle. So ein Rums lässt auch Lakritz und Marmor nicht mehr kalt.', f: s => { const a = a0(s); a.dmg = 3; a.ty = WU; a.splash = 84; a.smax = 45; a.spr = 'gnuss'; a.r = 14; if (a.frag) a.frag.dmg = 2; } },
      { n: 'Nussbeben', c: 5800, d: '9 Schaden, betäubt Glibber kurz.', f: s => { const a = a0(s); a.dmg = 9; a.splash = 104; a.smax = 80; a.fx = { stun: 24 }; a.rate = 32; } },
    ],
    B: [
      { n: 'Kräftiger Arm', c: 220, d: 'Mehr Reichweite und schnellere Nüsse.', f: s => { s.range += 26; a0(s).spd = 16; } },
      { n: 'Nussvorrat', c: 420, d: 'Wirft ein Drittel schneller.', f: s => { a0(s).rate -= 14; } },
      { n: 'Bossknacker', c: 1300, d: '2 Schaden, gegen Bosse und Krokant zusätzlich 18.', f: s => { a0(s).dmg += 1; a0(s).fx = { ...(a0(s).fx || {}), boss: 18, krok: 1 }; s.range += 12; } },
      { n: 'Nussgewitter', c: 4800, d: '4 Schaden, gegen Bosse zusätzlich 40. Fähigkeit: Eine Riesennuss trifft den stärksten Glibber mit 1200 Schaden.', f: s => { a0(s).dmg += 2; a0(s).fx.boss = 40; a0(s).rate = 20; s.ab = 'nuss'; } },
    ],
  },
  eule: {
    name: 'Eule Huberta', short: 'Eule', cost: 400, rank: 2, r: 28, kind: 'Scharfschützin', kat: 'schuss', col: '#8a6a52', global: 1,
    desc: 'Trifft punktgenau auf der ganzen Karte und sieht auch getarnte Glibber.',
    base: () => ({ range: 9999, camo: 1, atk: [{ k: 'hit', rate: 62, dmg: 2, ty: SP, spr: 'feder' }] }),
    A: [
      { n: 'Eisenfeder', c: 350, d: '4 Schaden, durchschlägt auch Kandis.', f: s => { a0(s).dmg = 4; a0(s).ty = WU; } },
      { n: 'Schwere Feder', c: 900, d: '8 Schaden pro Treffer.', f: s => { a0(s).dmg = 8; } },
      { n: 'Donnerfeder', c: 2600, d: '20 Schaden pro Treffer – knackt Krokant mit einem Schuss.', f: s => { a0(s).dmg = 20; } },
      { n: 'Bossjägerin', c: 6500, d: '45 Schaden, gegen Bosse zusätzlich 60. Bosse geraten ins Stolpern.', f: s => { a0(s).dmg = 45; a0(s).fx = { boss: 60, bossStun: 10 }; } },
    ],
    B: [
      { n: 'Schneller Flügel', c: 320, d: 'Schießt ein Viertel schneller.', f: s => { a0(s).rate -= 15; } },
      { n: 'Querschläger', c: 550, d: 'Jede Feder springt auf 2 weitere Glibber über.', f: s => { a0(s).bounce = 2; } },
      { n: 'Dauerfeuer', c: 2500, d: 'Schießt fast dreimal so schnell.', f: s => { a0(s).rate = 17; } },
      { n: 'Beutezug', c: 6800, d: 'Noch schneller, 4 Querschläger. Fähigkeit: Bringt 900 Gold.', f: s => { a0(s).rate = 11; a0(s).bounce = 4; s.ab = 'beute'; } },
    ],
  },
  hase: {
    name: 'Schneehase Flocke', short: 'Schneehase', cost: 380, rank: 4, r: 28, kind: 'Frost', kat: 'bremse', col: '#e9f3ff',
    desc: 'Friert alle Glibber in der Nähe kurz ein. Kokos bleibt cool.',
    base: () => ({ range: 92, atk: [{ k: 'nova', rate: 58, dmg: 1, ty: FR, max: 36, spr: 'frost', fx: { freeze: 40 } }] }),
    A: [
      { n: 'Längerer Frost', c: 220, d: 'Friert anderthalbmal so lange ein.', f: s => { a0(s).fx.freeze = 62; } },
      { n: 'Eisiger Wind', c: 380, d: 'Nach dem Auftauen bleiben Glibber eine Weile langsam.', f: s => { Object.assign(a0(s).fx, { slow: 0.6, slowT: 120 }); } },
      { n: 'Frostbiss', c: 1150, d: '3 Schaden, auch an Kokos und Marmor. Eingefrorene Glibber erleiden von allen Türmen +1 Schaden.', f: s => { const a = a0(s); a.dmg = 3; a.ty = ALL; a.fx.bite = 1; a.rate = 50; } },
      { n: 'Ewiger Winter', c: 4600, d: 'Größerer Umkreis, bremst auch Bosse. Fähigkeit: Friert die ganze Karte 5 Sekunden ein.', f: s => { a0(s).fx.bossSlow = 0.6; a0(s).max = 90; s.range += 34; s.ab = 'winter'; } },
    ],
    B: [
      { n: 'Große Pfoten', c: 180, d: 'Größerer Frostkreis.', f: s => { s.range += 20; } },
      { n: 'Schnelles Bibbern', c: 350, d: 'Friert öfter ein.', f: s => { a0(s).rate -= 18; } },
      { n: 'Schneebälle', c: 1200, d: 'Wirft zusätzlich eisige Schneebälle auf Entfernung. Trifft mit ihnen auch Kokos und Marmor.', f: s => { s.atk.push(shot({ rate: 28, dmg: 2, ty: WU, spr: 'schnee', r: 11, spd: 14, splash: 46, smax: 16, fx: { slow: 0.55, slowT: 75 }, rng: 180 })); } },
      { n: 'Schneekanone', c: 5000, d: 'Schneebälle machen 8 Schaden und bremsen Bosse.', f: s => { const a = s.atk[1]; a.dmg = 8; a.rate = 16; a.splash = 64; a.smax = 30; a.fx.bossSlow = 0.55; s.camo = 1; } },
    ],
  },
  biber: {
    name: 'Biber Bodo', short: 'Biber', cost: 480, rank: 5, r: 30, kind: 'Roller', kat: 'weg', col: '#8d5a34', water: 1,
    desc: 'Rollt Baumstämme den Weg entlang, den Glibbern entgegen. Darf auch im Wasser stehen.',
    base: () => ({ range: 150, atk: [{ k: 'log', rate: 54, dmg: 1, ty: WU, pc: 14, spd: 6.5, life: 300, r: 20, n: 1, spr: 'stamm' }] }),
    A: [
      { n: 'Dicke Stämme', c: 300, d: 'Überrollt 10 Glibber mehr.', f: s => { a0(s).pc += 10; a0(s).r = 24; } },
      { n: 'Eichenholz', c: 600, d: '2 Schaden pro Treffer.', f: s => { a0(s).dmg = 2; } },
      { n: 'Mammutstamm', c: 1900, d: '4 Schaden, überrollt 50 Glibber.', f: s => { a0(s).dmg = 4; a0(s).pc = 50; a0(s).r = 30; a0(s).spr = 'mammut'; } },
      { n: 'Stammlawine', c: 6500, d: 'Drei Stämme hintereinander mit je 7 Schaden, werfen Glibber zurück.', f: s => { a0(s).n = 3; a0(s).dmg = 7; a0(s).fx = { kb: 26 }; } },
    ],
    B: [
      { n: 'Langer Anlauf', c: 240, d: 'Stämme rollen viel weiter.', f: s => { a0(s).life = 520; } },
      { n: 'Fleißiger Biber', c: 450, d: 'Rollt schneller neue Stämme.', f: s => { a0(s).rate -= 18; } },
      { n: 'Brennende Stämme', c: 1700, d: 'Getroffene Glibber brennen: 2 Schaden pro Sekunde für 4 Sekunden.', f: s => { a0(s).fx = { ...(a0(s).fx || {}), dot: 1, dotE: 15, dotT: 120, fire: 1 }; a0(s).spr = 'feuerstamm'; a0(s).dmg += 1; } },
      { n: 'Dammbruch', c: 5400, d: 'Feuer brennt dreimal so stark. Fähigkeit: Eine Flutwelle spült alle Glibber weit zurück.', f: s => { a0(s).fx.dot = 3; a0(s).rate = 28; s.ab = 'flut'; } },
    ],
  },
  bienen: {
    name: 'Bienenstock', short: 'Bienenstock', cost: 1000, rank: 10, r: 30, kind: 'Wirtschaft', kat: 'hilfe', col: '#f2b632',
    desc: 'Produziert während jeder Runde Honig, der sich in Gold verwandelt. Lohnt sich, wenn er früh steht.',
    base: () => ({ range: 120, farm: { n: 4, g: 15 }, atk: [] }),
    A: [
      { n: 'Mehr Waben', c: 450, d: '6 statt 4 Honiggläser pro Runde.', f: s => { s.farm.n = 6; } },
      { n: 'Blütenmeer', c: 950, d: '10 Honiggläser pro Runde.', f: s => { s.farm.n = 10; } },
      { n: 'Honigmanufaktur', c: 3400, d: 'Edelhonig: jedes Glas bringt 38 Gold.', f: s => { s.farm.g = 38; } },
      { n: 'Königinnenreich', c: 13000, d: 'Königshonig: 10 Gläser zu je 150 Gold.', f: s => { s.farm.g = 150; } },
    ],
    B: [
      { n: 'Wachbienen', c: 350, d: 'Bienen greifen Glibber in der Nähe an.', f: s => { s.atk.push(shot({ rate: 26, pc: 2, spr: 'biene', hm: 0.25, spd: 9, r: 9, life: 420 })); s.range = 150; } },
      { n: 'Nachtschwärmer', c: 450, d: 'Bienen sind schneller und erkennen getarnte Glibber.', f: s => { s.atk[0].rate = 18; s.camo = 1; } },
      { n: 'Bienenschwarm', c: 1900, d: 'Drei Bienen auf einmal mit je 2 Schaden, stechen auch durch Kandis.', f: s => { const a = s.atk[0]; a.n = 3; a.spread = 0.6; a.dmg = 2; a.pc = 4; a.ty = ALL; s.range = 175; } },
      { n: 'Königinnengarde', c: 6800, d: 'Fünf Elitebienen mit 5 Schaden und starkem Stachel gegen Bosse.', f: s => { const a = s.atk[0]; a.n = 5; a.dmg = 5; a.pc = 5; a.rate = 15; a.fx = { boss: 6 }; } },
    ],
  },
  maulwurf: {
    name: 'Maulwurf Buddel', short: 'Maulwurf', cost: 700, rank: 9, r: 29, kind: 'Fallen', kat: 'weg', col: '#5c5470',
    desc: 'Legt spitze Steinhaufen auf den Weg. Die perfekte letzte Verteidigung vor dem Picknick.',
    base: () => ({ range: 115, atk: [{ k: 'trap', rate: 58, ch: 8, dmg: 1, ty: SP, life: 1500, max: 40, spr: 'dornen' }] }),
    A: [
      { n: 'Größere Haufen', c: 450, d: 'Jeder Haufen hat 15 statt 8 Spitzen.', f: s => { a0(s).ch = 15; } },
      { n: 'Feuersteine', c: 650, d: 'Zerschlagen auch Kandis.', f: s => { a0(s).ty = WU; a0(s).ch += 2; a0(s).spr = 'feuerstein'; } },
      { n: 'Sprenghaufen', c: 1700, d: 'Verbrauchte Haufen explodieren mit 4 Schaden.', f: s => { a0(s).boom = { r: 74, dmg: 4, max: 40, ty: WU }; } },
      { n: 'Minenfeld', c: 8200, d: '30 Spitzen mit 3 Schaden und Explosionen mit 16 Schaden.', f: s => { a0(s).ch = 30; a0(s).dmg = 3; a0(s).boom.dmg = 16; a0(s).boom.r = 92; a0(s).spr = 'mine'; } },
    ],
    B: [
      { n: 'Flinkes Graben', c: 350, d: 'Legt schneller Haufen.', f: s => { a0(s).rate = 48; } },
      { n: 'Tunnelnetz', c: 550, d: 'Noch schneller und mit mehr Reichweite.', f: s => { a0(s).rate = 34; s.range += 25; } },
      { n: 'Vorratskeller', c: 1600, d: 'Haufen bleiben zwischen den Runden liegen, 3 Schaden.', f: s => { a0(s).keep = 1; a0(s).max = 70; a0(s).dmg += 2; a0(s).life = 3600; } },
      { n: 'Dornenteppich', c: 5600, d: 'Gräbt rasend schnell, 3 Schaden mehr. Fähigkeit: Bedeckt den ganzen Weg mit Haufen.', f: s => { a0(s).rate = 18; a0(s).max = 90; a0(s).dmg += 3; s.ab = 'dornen'; } },
    ],
  },
  fuchs: {
    name: 'Fuchs Funkel', short: 'Fuchs', cost: 540, rank: 11, r: 28, kind: 'Magie', kat: 'schuss', col: '#f07a2c',
    desc: 'Zaubert Lichtkugeln, die ihr Ziel von selbst finden. Wahlweise Meister des Feuers oder des Blitzes.',
    base: () => ({ range: 145, atk: [shot({ rate: 31, ty: MA, pc: 3, spr: 'magie', hm: 0.16, spd: 11, r: 10, life: 330 })] }),
    A: [
      { n: 'Starke Magie', c: 300, d: 'Lichtkugeln treffen 4 Glibber mehr.', f: s => { a0(s).pc += 4; } },
      { n: 'Feuerball', c: 450, d: 'Wirft zusätzlich explodierende Feuerbälle.', f: s => { s.atk.push(shot({ rate: 56, ty: KN, dmg: 1, spr: 'feuerball', r: 12, spd: 12, splash: 56, smax: 20, fx: { dot: 1, dotE: 30, dotT: 90, fire: 1 } })); } },
      { n: 'Drachenatem', c: 2300, d: 'Speit einen Feuerstrahl auf alles, was nahe kommt.', f: s => { s.atk.push(shot({ rate: 4, ty: MA, dmg: 1, pc: 5, spr: 'flamme', r: 16, spd: 9, life: 130, rng: 130, spread: 0, fx: { dot: 1, dotE: 20, dotT: 60, fire: 1 } })); } },
      { n: 'Phönixrufer', c: 6600, d: 'Drachenatem macht 3 Schaden. Fähigkeit: Ein Phönix kreist 18 Sekunden lang über der Karte.', f: s => { s.atk[2].dmg = 3; s.atk[2].life = 160; s.atk[2].rng = 160; s.ab = 'phoenix'; } },
    ],
    B: [
      { n: 'Flinke Pfoten', c: 260, d: 'Zaubert ein Drittel schneller.', f: s => { a0(s).rate = 22; } },
      { n: 'Geisterblick', c: 280, d: 'Sieht getarnte Glibber.', f: s => { s.camo = 1; s.range += 10; } },
      { n: 'Kettenblitz', c: 1900, d: 'Blitze springen über 8 Glibber mit je 2 Schaden.', f: s => { s.atk.push({ k: 'hit', rate: 40, dmg: 2, ty: MA, bounce: 8, spr: 'blitz' }); } },
      { n: 'Sturmzauber', c: 6400, d: 'Blitze springen über 24 Glibber mit 8 Schaden und wirbeln sie zurück. Bosse trifft es mit 20 mehr.', f: s => { const a = s.atk[s.atk.length - 1]; a.bounce = 24; a.dmg = 8; a.rate = 28; a.fx = { kb: 30, boss: 20 }; } },
    ],
  },
  waschbaer: {
    name: 'Waschbär Tüftel', short: 'Waschbär', cost: 450, rank: 14, r: 28, kind: 'Erfinder', kat: 'schuss', col: '#7d8794',
    desc: 'Schießt mit der Nagelpistole und baut kleine Geschütze auf, die eine Weile helfen.',
    base: () => ({ range: 125, atk: [shot({ rate: 24, pc: 3, spr: 'nagel', spd: 18, r: 6 })] }),
    A: [
      { n: 'Kleine Geschütze', c: 420, d: 'Baut alle 7 Sekunden ein Geschütz, das 20 Sekunden hält.', f: s => { s.atk.push({ k: 'mini', rate: 210, life: 600, lv: 1 }); } },
      { n: 'Fließband', c: 550, d: 'Baut Geschütze anderthalbmal so schnell.', f: s => { s.atk[1].rate = 140; } },
      { n: 'Bessere Bauteile', c: 1700, d: 'Geschütze schießen Doppelsalven mit 2 Schaden durch jede Kruste.', f: s => { s.atk[1].lv = 2; } },
      { n: 'Riesengeschütze', c: 9600, d: 'Gewaltige Geschütze mit 6 Schaden und Explosionen.', f: s => { s.atk[1].lv = 3; s.atk[1].life = 690; } },
    ],
    B: [
      { n: 'Lange Nägel', c: 240, d: 'Durchbohrt 4 Glibber mehr.', f: s => { a0(s).pc += 4; } },
      { n: 'Schmierfett', c: 380, d: 'Schießt schneller und erkennt Getarnte.', f: s => { a0(s).rate = 16; s.camo = 1; } },
      { n: 'Schaumwerfer', c: 1500, d: 'Putzschaum entfernt Tarnung und Sprudel, 2 Schaden durch jede Kruste.', f: s => { const a = a0(s); a.dmg = 2; a.ty = ALL; a.splash = 40; a.smax = 14; a.spr = 'schaum'; a.r = 10; a.fx = { strip: 1 }; } },
      { n: 'Überdrehen', c: 5600, d: 'Schaum macht 4 Schaden. Fähigkeit: Alle Türme in Reichweite arbeiten 12 Sekunden doppelt so schnell.', f: s => { a0(s).dmg = 4; a0(s).rate = 12; s.range += 20; s.ab = 'turbo'; } },
    ],
  },
  ente: {
    name: 'Entenstaffel Quack', short: 'Ente', cost: 1050, rank: 17, r: 32, kind: 'Luftangriff', kat: 'schuss', col: '#ffd95a', water: 1, global: 1,
    desc: 'Fliegt ihre Runden über der Karte und streut Federn in alle Richtungen. Darf auch auf Wasser landen. Ihr Nest bleibt stehen, dort findest du sie wieder.',
    base: () => ({ range: 9999, air: 1, atk: [{ k: 'ring', rate: 50, n: 8, dmg: 1, ty: SP, pc: 4, spd: 13, life: 520, r: 8, spr: 'daune' }] }),
    A: [
      { n: 'Rasche Flügel', c: 550, d: 'Streut Federn viel öfter.', f: s => { a0(s).rate = 36; } },
      { n: 'Scharfe Federn', c: 500, d: 'Jede Feder durchbohrt doppelt so viele Glibber.', f: s => { a0(s).pc = 9; } },
      { n: 'Federhagel', c: 2700, d: '14 Federn mit je 2 Schaden durch jede Kruste.', f: s => { a0(s).n = 14; a0(s).dmg = 2; a0(s).ty = ALL; } },
      { n: 'Gewitterstaffel', c: 9800, d: 'Rasender Federhagel mit 5 Schaden.', f: s => { a0(s).dmg = 5; a0(s).rate = 17; } },
    ],
    B: [
      { n: 'Eierbomben', c: 420, d: 'Lässt Eier auf Glibber direkt unter ihr fallen.', f: s => { s.atk.push({ k: 'bomb', rate: 34, dmg: 2, ty: KN, splash: 62, smax: 24, spr: 'ei' }); } },
      { n: 'Nachtflug', c: 380, d: 'Entdeckt getarnte Glibber.', f: s => { s.camo = 1; } },
      { n: 'Lenkfedern', c: 3400, d: 'Alle Federn fliegen von selbst zum nächsten Glibber, egal wo er auf der Karte ist, und machen 1 Schaden mehr.', f: s => { s.lenk = 1; a0(s).dmg += 1; } },
      { n: 'Rührei-Teppich', c: 8800, d: 'Eier machen 14 Schaden. Fähigkeit: 350 Schaden an allem, was auf der Karte ist.', f: s => { s.atk[1].dmg = 14; s.atk[1].rate = 16; s.atk[1].splash = 84; s.atk[1].smax = 50; s.atk[1].ty = WU; s.ab = 'teppich'; } },
    ],
  },
  dachs: {
    name: 'Dachs Bumm', short: 'Dachs', cost: 1000, rank: 20, r: 33, kind: 'Unterstützung', kat: 'hilfe', col: '#6b6f7a',
    desc: 'Trommelt im Dorf den Takt: Türme in der Nähe schießen schneller und weiter.',
    base: () => ({ range: 160, sup: { rate: 0.1, range: 0.08 }, atk: [] }),
    A: [
      { n: 'Flotter Takt', c: 520, d: 'Türme in der Nähe schießen 20 % schneller.', f: s => { s.sup.rate = 0.2; } },
      { n: 'Kampftrommel', c: 1500, d: 'Geschosse durchbohren 2 Glibber mehr, der Umkreis wächst.', f: s => { s.sup.pc = 2; s.range += 20; } },
      { n: 'Marschmusik', c: 3800, d: 'Alle Angriffe in der Nähe machen 1 Schaden mehr.', f: s => { s.sup.dmg = 1; } },
      { n: 'Trommelwirbel', c: 12500, d: '35 % schneller. Fähigkeit: Alle Türme auf der Karte schießen 10 Sekunden lang fast doppelt so schnell.', f: s => { s.sup.rate = 0.35; s.ab = 'wirbel'; } },
    ],
    B: [
      { n: 'Ausguck', c: 400, d: 'Größerer Umkreis und mehr Reichweite für alle.', f: s => { s.range += 25; s.sup.range = 0.16; } },
      { n: 'Nachtlaterne', c: 900, d: 'Alle Türme in der Nähe erkennen Getarnte.', f: s => { s.sup.camo = 1; } },
      { n: 'Werkzeugschuppen', c: 2300, d: 'Türme und Ausbauten in der Nähe kosten 12 % weniger.', f: s => { s.sup.off = 0.12; } },
      { n: 'Waldfest', c: 8800, d: 'Türme in der Nähe durchdringen jede Kruste. Jede Runde gibt es 800 Gold extra.', f: s => { s.sup.all = 1; s.bonus = 800; } },
    ],
  },
  hirsch: {
    name: 'Kristallhirsch Aurelio', short: 'Kristallhirsch', cost: 3000, rank: 25, r: 35, kind: 'Legende', kat: 'schuss', col: '#7fd8e8',
    desc: 'Eine lebende Legende. Verschießt pausenlos gleißendes Licht – teuer, aber überwältigend.',
    base: () => ({ range: 165, atk: [shot({ rate: 3, pc: 3, spr: 'licht', spd: 20, r: 8, dmg: 1, ty: SP })] }),
    A: [
      { n: 'Reines Licht', c: 2100, d: 'Durchdringt jede Kruste und 3 Glibber mehr.', f: s => { a0(s).ty = ALL; a0(s).pc += 3; } },
      { n: 'Doppelstrahl', c: 3300, d: 'Zwei Lichtstrahlen gleichzeitig.', f: s => { a0(s).n = 2; a0(s).spread = 0.12; } },
      { n: 'Sonnengeweih', c: 11000, d: 'Drei Sonnenstrahlen mit 6 Schaden.', f: s => { a0(s).n = 3; a0(s).dmg = 6; a0(s).pc += 4; a0(s).spr = 'sonne'; a0(s).r = 12; } },
      { n: 'Sternenlicht', c: 34000, d: 'Das Licht der Sterne: 24 Schaden pro Strahl.', f: s => { a0(s).dmg = 24; a0(s).pc += 10; s.range += 40; } },
    ],
    B: [
      { n: 'Weites Auge', c: 1000, d: 'Deutlich mehr Reichweite.', f: s => { s.range += 45; } },
      { n: 'Waldgeist', c: 1600, d: 'Noch mehr Reichweite und erkennt Getarnte.', f: s => { s.range += 25; s.camo = 1; } },
      { n: 'Nordlicht', c: 7200, d: 'Zusätzliche Lichtwellen mit 5 Schaden, die Glibber zurückdrängen.', f: s => { s.atk.push({ k: 'nova', rate: 30, dmg: 5, ty: ALL, max: 60, spr: 'aurora', fx: { kb: 22 } }); } },
      { n: 'Mondfinsternis', c: 20000, d: 'Lichtwellen mit 16 Schaden. Fähigkeit: Löscht alle kleinen Glibber aus und trifft Bosse mit 4000 Schaden.', f: s => { s.atk[1].dmg = 16; s.atk[1].rate = 20; a0(s).dmg += 2; s.ab = 'mond'; } },
    ],
  },
  hamster: {
    name: 'Hamster Hugo', short: 'Hamster', cost: 650, rank: 8, r: 29, kind: 'Verrückt', kat: 'flaeche', col: '#e8a95c',
    desc: 'Saugt kleine Glibber in seine Backentaschen und spuckt sie als Glibberkugel wieder aus. Je voller, desto wuchtiger. Große knabbert er nur an.',
    base: () => ({ range: 135, atk: [{ k: 'suck', rate: 30, lim: PASST.h, cap: 24, mul: 0.4, ty: WU, splash: 58, smax: 18, spd: 12, r: 14, spr: 'ball' }] }),
    A: [
      { n: 'Größere Backen', c: 420, d: 'Verschluckt auch Lakritz- und Kokos-Glibber am Stück.', f: s => { a0(s).lim = PASST.l; a0(s).cap = 40; } },
      { n: 'Tiefes Luftholen', c: 650, d: 'Saugt fast doppelt so schnell.', f: s => { a0(s).rate = 17; } },
      { n: 'Nimmersatt', c: 2100, d: 'Verschluckt sogar ganze Regenbogen-Glibber und saugt noch schneller.', f: s => { a0(s).lim = PASST.r; a0(s).cap = 110; a0(s).rate = 12; } },
      { n: 'Schwarzes Loch', c: 8400, d: 'In diese Backen passt alles außer Bossen – auch Krokant. Saugt rasend schnell.', f: s => { a0(s).lim = PASST.o; a0(s).cap = 320; a0(s).rate = 6; s.range += 25; } },
    ],
    B: [
      { n: 'Weitspucker', c: 250, d: 'Mehr Reichweite beim Saugen und Spucken.', f: s => { s.range += 28; a0(s).spd = 15; } },
      { n: 'Kernige Ladung', c: 480, d: 'Glibberkugeln treffen doppelt so hart und spritzen weiter.', f: s => { a0(s).mul = 0.8; a0(s).splash = 74; a0(s).smax = 26; } },
      { n: 'Klebekugel', c: 1800, d: 'Kugeln treffen sechsmal so hart und verkleben alles in der Nähe.', f: s => { a0(s).mul = 2.4; a0(s).splash = 88; a0(s).smax = 40; a0(s).fx = { slow: 0.45, slowT: 120, honey: 1, deep: 1 }; s.camo = 1; } },
      { n: 'Riesenrülpser', c: 6200, d: 'Kugeln zwölfmal so hart, dazu beißt er viel kräftiger zu. Fähigkeit: Ein gewaltiger Rülpser wirft alles zurück und macht 12 Schaden.', f: s => { a0(s).mul = 4.8; a0(s).biss = 10; s.ab = 'ruelps'; } },
    ],
  },
  krake: {
    name: 'Jonglierkrake Kuddel', short: 'Krake', cost: 720, rank: 13, r: 32, kind: 'Verrückt', kat: 'schuss', col: '#e0567c', water: 1,
    desc: 'Zirkusreif! Jongliert Stacheln, Nüsse, Honig, Schnee und Feuer durcheinander und wirft, was gerade in der Hand liegt.',
    base: () => ({ range: 145, atk: [{ k: 'jongl', rate: 27, n: 1, dmg: 1, pc: 5, els: 5, spd: 13 }] }),
    A: [
      { n: 'Mehr Übung', c: 380, d: 'Wirft ein Drittel schneller.', f: s => { a0(s).rate = 19; } },
      { n: 'Beidhändig', c: 700, d: 'Wirft zwei Dinge gleichzeitig.', f: s => { a0(s).n = 2; } },
      { n: 'Chaosnummer', c: 2500, d: 'Drei Dinge gleichzeitig mit je 2 Schaden.', f: s => { a0(s).n = 3; a0(s).dmg += 1; } },
      { n: 'Achtarm-Artist', c: 9600, d: 'Sechs Dinge auf einmal mit je 5 Schaden.', f: s => { a0(s).n = 6; a0(s).dmg += 3; a0(s).pc = 9; } },
    ],
    B: [
      { n: 'Lange Arme', c: 260, d: 'Größere Reichweite.', f: s => { s.range += 30; } },
      { n: 'Scheinwerfer', c: 350, d: 'Erkennt getarnte Glibber.', f: s => { s.camo = 1; } },
      { n: 'Neue Requisiten', c: 2000, d: 'Jongliert zusätzlich Blitze und Stinkbomben, 1 Schaden mehr.', f: s => { a0(s).els = 7; a0(s).dmg += 1; } },
      { n: 'Großes Finale', c: 7000, d: '3 Schaden mehr. Fähigkeit: 5 Sekunden lang fliegt alles in alle Richtungen.', f: s => { a0(s).dmg += 3; a0(s).rate -= 5; s.ab = 'finale'; } },
    ],
  },
  schaf: {
    name: 'Schafskatapult Mähtilda', short: 'Katapult', cost: 880, rank: 18, r: 33, kind: 'Verrückt', kat: 'flaeche', col: '#f2ead8',
    desc: 'Schleudert freiwillige Schafe auf den Weg. Die hüpfen den Glibbern entgegen, und bei jedem Hüpfer kracht es. (Den Schafen geht es gut.)',
    base: () => ({ range: 170, atk: [{ k: 'sheep', rate: 96, n: 1, hops: 4, dmg: 1, ty: KN, splash: 56, smax: 20, spr: 'schaf' }] }),
    A: [
      { n: 'Dickere Wolle', c: 400, d: 'Größerer Aufprall.', f: s => { a0(s).splash = 72; a0(s).smax = 32; } },
      { n: 'Hüpftraining', c: 550, d: 'Schafe hüpfen 7 statt 4 Mal.', f: s => { a0(s).hops = 7; } },
      { n: 'Bumsfidel', c: 2200, d: '4 Schaden bei jedem Hüpfer.', f: s => { a0(s).dmg = 4; a0(s).splash = 88; a0(s).smax = 45; } },
      { n: 'Mammutschaf', c: 9200, d: '13 Schaden und kurz betäubte Glibber. Ein sehr, sehr großes Schaf.', f: s => { a0(s).dmg = 13; a0(s).splash = 118; a0(s).smax = 90; a0(s).fx = { stun: 18 }; a0(s).spr = 'mammutschaf'; } },
    ],
    B: [
      { n: 'Gut geölt', c: 350, d: 'Das Katapult lädt schneller nach.', f: s => { a0(s).rate = 72; } },
      { n: 'Schwarzes Schaf', c: 480, d: 'Trifft auch Lakritz und Marmor und sieht Getarnte.', f: s => { a0(s).ty = WU; s.camo = 1; if (a0(s).spr === 'schaf') a0(s).spr = 'schwarzschaf'; } },
      { n: 'Ganze Herde', c: 2700, d: 'Schleudert drei Schafe auf einmal.', f: s => { a0(s).n = 3; a0(s).dmg += 1; } },
      { n: 'Schafsturm', c: 8600, d: '3 Schaden mehr. Fähigkeit: 16 Schafe hüpfen über die ganze Karte.', f: s => { a0(s).dmg += 3; a0(s).rate = 52; s.ab = 'schafsturm'; } },
    ],
  },
  pilz: {
    name: 'Hypnopilz Schwurbel', short: 'Hypnopilz', cost: 640, rank: 23, r: 29, kind: 'Verrückt', kat: 'bremse', col: '#8e5bd0',
    desc: 'Verdreht Glibbern den Kopf: Sie laufen eine Weile rückwärts. Bosse lassen sich davon nicht beirren.',
    base: () => ({ range: 140, atk: [{ k: 'hit', rate: 36, dmg: 2, ty: MA, spr: 'hypno', fx: { charm: 55 } }] }),
    A: [
      { n: 'Tiefe Trance', c: 350, d: 'Glibber laufen doppelt so lange rückwärts.', f: s => { a0(s).fx.charm = 95; } },
      { n: 'Schwindelwelle', c: 700, d: 'Verzaubert 3 Glibber gleichzeitig.', f: s => { a0(s).bounce = 2; } },
      { n: 'Verräter', c: 2400, d: 'Verzauberte Glibber rempeln andere an und machen dabei 2 Schaden.', f: s => { a0(s).fx.traitor = 2; a0(s).bounce = 4; a0(s).dmg = 3; } },
      { n: 'Massenhypnose', c: 9000, d: 'Verzaubert 14 Glibber gleichzeitig, Verräter machen 7 Schaden.', f: s => { a0(s).fx.traitor = 7; a0(s).bounce = 13; a0(s).dmg = 6; a0(s).rate = 28; } },
    ],
    B: [
      { n: 'Sporenwolke', c: 380, d: 'Verströmt zusätzlich giftige Sporen in der Nähe.', f: s => { s.atk.push({ k: 'nova', rate: 45, dmg: 1, ty: GI, max: 16, spr: 'sporen', rng: 105, fx: { dot: 1, dotE: 30, dotT: 90 } }); } },
      { n: 'Rundumblick', c: 380, d: 'Mehr Reichweite, erkennt getarnte Glibber.', f: s => { s.range += 26; s.camo = 1; } },
      { n: 'Traumsporen', c: 1900, d: 'Sporen machen 3 Schaden durch jede Kruste und machen auch Bosse müde.', f: s => { const a = s.atk[1]; a.dmg = 3; a.ty = ALL; a.max = 36; a.rng = 130; Object.assign(a.fx, { slow: 0.6, slowT: 60, bossSlow: 0.7 }); } },
      { n: 'Verkehrte Welt', c: 7200, d: 'Sporen machen 8 Schaden. Fähigkeit: Alle Glibber laufen 5 Sekunden rückwärts.', f: s => { const a = s.atk[1]; a.dmg = 8; a.rate = 28; a.max = 60; s.ab = 'verkehrt'; } },
    ],
  },
  kaenguru: {
    name: 'Känguru Kalle', short: 'Känguru', cost: 360, rank: 6, r: 30, kind: 'Bumerang', kat: 'schuss', col: '#c8875a',
    desc: 'Wirft Bumerangs in weitem Bogen. Sie treffen auf dem Hinweg und auf dem Rückweg noch einmal.',
    base: () => ({ range: 135, atk: [{ k: 'bume', rate: 44, n: 1, dmg: 1, ty: SP, pc: 10, r: 14, dauer: 30, spr: 'bumerang' }] }),
    A: [
      { n: 'Gut geschnitzt', c: 260, d: 'Jeder Bumerang trifft 8 Glibber mehr.', f: s => { a0(s).pc += 8; } },
      { n: 'Links und rechts', c: 520, d: 'Wirft zwei Bumerangs, einen in jeden Bogen.', f: s => { a0(s).n = 2; } },
      { n: 'Eisenholz', c: 1900, d: '3 Schaden, knackt auch Kandis und trifft doppelt so viele Glibber.', f: s => { const a = a0(s); a.dmg = 3; a.ty = WU; a.pc *= 2; a.spr = 'eisenbumerang'; a.r = 16; } },
      { n: 'Bumerangzirkus', c: 7000, d: 'Vier Bumerangs gleichzeitig mit je 8 Schaden.', f: s => { const a = a0(s); a.n = 4; a.dmg = 8; a.pc += 20; a.rate -= 8; } },
    ],
    B: [
      { n: 'Langer Anlauf', c: 200, d: 'Wirft weiter und schneller.', f: s => { s.range += 24; a0(s).rate -= 8; } },
      { n: 'Gespitzte Ohren', c: 340, d: 'Hört auch getarnte Glibber.', f: s => { s.camo = 1; s.range += 8; } },
      { n: 'Linke Gerade', c: 1400, d: 'Boxt nahe Glibber zusätzlich mit 5 Schaden ein Stück zurück.', f: s => { s.atk.push({ k: 'hit', rate: 22, dmg: 5, ty: WU, bounce: 2, spr: 'faust', rng: 112, fx: { kb: 34 } }); } },
      { n: 'Meisterboxer', c: 5600, d: 'Boxt mit 18 Schaden, gegen Bosse zusätzlich 30. Fähigkeit: Kalle springt achtmal auf den stärksten Glibber.', f: s => { const a = s.atk[1]; a.dmg = 18; a.rate = 15; a.bounce = 4; a.fx = { kb: 42, boss: 30 }; s.ab = 'sprung'; } },
    ],
  },
  spinne: {
    name: 'Spinne Strickliesel', short: 'Spinne', cost: 540, rank: 12, r: 30, kind: 'Netze', kat: 'bremse', col: '#7a4f8f',
    desc: 'Strickt Netze quer über den Weg. Wer hineinläuft, zappelt erst einmal fest. Bosse werden nur langsamer.',
    base: () => ({ range: 135, atk: [{ k: 'web', rate: 84, ch: 12, dmg: 1, ty: WU, halt: 40, r: 26, max: 3, life: 2400, spr: 'netz' }] }),
    A: [
      { n: 'Doppelter Faden', c: 320, d: 'Jedes Netz fängt 20 statt 12 Glibber.', f: s => { a0(s).ch = 20; } },
      { n: 'Fester Knoten', c: 480, d: 'Glibber zappeln fast doppelt so lange.', f: s => { a0(s).halt = 74; } },
      { n: 'Giftwolle', c: 1900, d: 'Das Netz fängt 34 Glibber und vergiftet sie: 4 Schaden pro Sekunde.', f: s => { const a = a0(s); a.ch = 34; a.dmg = 2; a.spr = 'giftnetz'; a.fx = { dot: 2, dotE: 15, dotT: 150 }; } },
      { n: 'Seidengefängnis', c: 7200, d: 'Riesige Netze für 90 Glibber, 24 Schaden pro Sekunde. Bremst Bosse sehr stark.', f: s => { const a = a0(s); a.ch = 90; a.dmg = 8; a.halt = 96; a.r = 34; a.fx = { dot: 12, dotE: 15, dotT: 180 }; a.zieh = 0.35; } },
    ],
    B: [
      { n: 'Flinke Beine', c: 260, d: 'Strickt viel schneller.', f: s => { a0(s).rate = 58; } },
      { n: 'Große Maschen', c: 420, d: 'Mehr Reichweite und bis zu 5 Netze gleichzeitig.', f: s => { s.range += 26; a0(s).max = 5; } },
      { n: 'Stricknadeln', c: 1700, d: 'Wirft zusätzlich Nadeln mit 2 Schaden. Wer festhängt, bekommt 5 Schaden mehr. Erkennt Getarnte.', f: s => { s.camo = 1; s.atk.push(shot({ rate: 18, dmg: 2, pc: 5, ty: WU, spr: 'nadel', spd: 19, r: 8, fx: { fest: 5 } })); } },
      { n: 'Maschinenstrick', c: 6300, d: 'Drei Nadeln mit 6 Schaden, 16 mehr für Festhängende. Fähigkeit: Spannt Netze über den ganzen Weg.', f: s => { const a = s.atk[1]; a.n = 3; a.dmg = 6; a.pc = 8; a.rate = 13; a.fx = { fest: 16 }; s.ab = 'netzwerk'; } },
    ],
  },
  guertel: {
    name: 'Gürteltier Rollo', short: 'Gürteltier', cost: 720, rank: 16, r: 30, kind: 'Flipper', kat: 'weg', col: '#b08a6a',
    desc: 'Rollt sich ein und saust als Flipperkugel los: von Glibber zu Glibber, und dann wieder nach Hause.',
    base: () => ({ range: 145, atk: [{ k: 'flip', rate: 22, fl: 7, dmg: 2, up: 0, ty: WU, spd: 13, r: 14, eig: 1, kind: 0, spr: 'rollkugel' }] }),
    A: [
      { n: 'Harter Panzer', c: 420, d: '3 Schaden bei jedem Aufprall.', f: s => { a0(s).dmg = 3; } },
      { n: 'Mehr Schwung', c: 600, d: 'Prallt 13 statt 7 Mal ab.', f: s => { a0(s).fl = 13; } },
      { n: 'Flipperkönig', c: 2300, d: '7 Schaden, und mit jedem Abpraller 1 mehr.', f: s => { a0(s).dmg = 7; a0(s).up = 1; a0(s).fl = 16; } },
      { n: 'Kanonenkugel', c: 7800, d: '10 Schaden, jeder Abpraller 2 mehr. Jeder Aufprall trifft alles in der Nähe.', f: s => { const a = a0(s); a.dmg = 10; a.up = 2; a.splash = 58; a.smax = 14; a.spr = 'eisenkugel'; } },
    ],
    B: [
      { n: 'Geölte Schuppen', c: 300, d: 'Rollt schneller und ist früher wieder bereit.', f: s => { a0(s).spd = 16; a0(s).rate = 12; } },
      { n: 'Feine Nase', c: 380, d: 'Mehr Reichweite, wittert getarnte Glibber.', f: s => { s.range += 26; s.camo = 1; } },
      { n: 'Familienausflug', c: 1700, d: 'Drei Junge rollen mit, und jeder Aufprall macht 2 Schaden mehr.', f: s => { a0(s).kind = 3; a0(s).dmg += 2; } },
      { n: 'Kegelabend', c: 6600, d: 'Fünf Junge und 5 Schaden mehr. Fähigkeit: Eine riesige Kugel rollt den ganzen Weg entlang.', f: s => { a0(s).kind = 5; a0(s).dmg += 5; s.ab = 'kegeln'; } },
    ],
  },
  frosch: {
    name: 'Wetterfrosch Niesel', short: 'Wetterfrosch', cost: 1040, rank: 24, r: 31, kind: 'Wetter', kat: 'flaeche', col: '#6fae4a', water: 1,
    desc: 'Schickt Regenwolken über den Weg. Nasse Glibber leiten Blitze: Die treffen dann doppelt. Darf auch im Wasser stehen.',
    base: () => ({ range: 165, atk: [{ k: 'wolke', rate: 150, dmg: 1, ty: ALL, r: 46, max: 14, takt: 14, spd: 1.1, life: 190, bl: 0, bd: 0, spr: 'wolke', fx: { nass: 60 } }] }),
    A: [
      { n: 'Dicke Tropfen', c: 520, d: '2 Schaden bei jedem Guss.', f: s => { a0(s).dmg = 2; } },
      { n: 'Regenfront', c: 780, d: 'Viel breitere Wolken, die länger regnen.', f: s => { a0(s).r = 60; a0(s).max = 26; a0(s).life = 250; } },
      { n: 'Gewitter', c: 3200, d: 'Aus den Wolken schlagen Blitze in 4 Glibber, je 6 Schaden.', f: s => { const a = a0(s); a.bl = 4; a.bd = 6; a.spr = 'gewitter'; } },
      { n: 'Jahrhundertsturm', c: 9200, d: '6 Schaden bei jedem Guss, Blitze treffen 9 Glibber mit 20 Schaden.', f: s => { const a = a0(s); a.dmg = 6; a.bl = 9; a.bd = 20; a.r = 72; a.max = 45; a.life = 300; } },
    ],
    B: [
      { n: 'Frischer Wind', c: 420, d: 'Schickt viel öfter Wolken los.', f: s => { a0(s).rate = 104; } },
      { n: 'Wetterkarte', c: 520, d: 'Mehr Reichweite, erkennt getarnte Glibber.', f: s => { s.range += 32; s.camo = 1; } },
      { n: 'Eisregen', c: 2700, d: '3 Schaden mehr, bremst auch Bosse und friert Glibber manchmal ein.', f: s => { const a = a0(s); a.dmg += 3; Object.assign(a.fx, { slow: 0.7, slowT: 45, bossSlow: 0.8, frz: 0.1, frzT: 26 }); if (a.spr === 'wolke') a.spr = 'eiswolke'; } },
      { n: 'Sauwetter', c: 8400, d: '4 Schaden mehr und noch öfter Wolken. Fähigkeit: Ein Unwetter zieht über den ganzen Weg.', f: s => { const a = a0(s); a.dmg += 4; a.rate = 76; a.fx.frz = 0.16; s.ab = 'unwetter'; } },
    ],
  },
  ameise: {
    name: 'Ameise Zündel', short: 'Ameise', cost: 1350, rank: 28, r: 29, kind: 'Brennglas', kat: 'schuss', col: '#a8402c',
    desc: 'Bündelt Sonnenlicht mit der Lupe. Je länger ihr Strahl auf demselben Glibber bleibt, desto heißer wird er. Stark gegen Bosse.',
    base: () => ({ range: 160, atk: [{ k: 'brenn', rate: 7, n: 1, dmg: 1, ty: MA, hmax: 4, ha: 0.2, rest: 0, spr: 'lupe', fx: { dot: 1, dotE: 30, dotT: 60, fire: 1 } }] }),
    A: [
      { n: 'Saubere Linse', c: 750, d: 'Heizt doppelt so schnell auf.', f: s => { a0(s).ha = 0.4; } },
      { n: 'Breiter Brennfleck', c: 1500, d: 'Trifft auch 4 Glibber direkt daneben.', f: s => { a0(s).splash = 38; a0(s).smax = 5; } },
      { n: 'Sonnenlupe', c: 4600, d: '3 Schaden, wird bis zu achtmal so heiß.', f: s => { a0(s).dmg = 3; a0(s).hmax = 7; } },
      { n: 'Tausend Sonnen', c: 13500, d: '9 Schaden, wird bis zu zwölfmal so heiß und heizt rasend schnell auf.', f: s => { const a = a0(s); a.dmg = 9; a.hmax = 11; a.ha = 1; a.splash = 46; a.smax = 9; } },
    ],
    B: [
      { n: 'Hoher Halm', c: 450, d: 'Klettert höher und trifft viel weiter.', f: s => { s.range += 34; } },
      { n: 'Abendlicht', c: 700, d: 'Erkennt Getarnte. Beim Zielwechsel bleibt die halbe Hitze erhalten.', f: s => { s.camo = 1; a0(s).rest = 0.5; } },
      { n: 'Zweite Lupe', c: 3000, d: 'Zwei Strahlen mit 1 Schaden mehr, jeder sucht sich ein eigenes Ziel.', f: s => { a0(s).n = 2; a0(s).dmg += 1; } },
      { n: 'Ameisenstaat', c: 9800, d: 'Vier Strahlen mit 3 Schaden mehr. Fähigkeit: Ein riesiger Brennfleck wandert über den ganzen Weg.', f: s => { a0(s).n = 4; a0(s).dmg += 3; s.ab = 'brennfleck'; } },
    ],
  },
  chamaeleon: {
    name: 'Chamäleon Mimi', short: 'Chamäleon', cost: 980, rank: 30, r: 31, kind: 'Nachahmerin', kat: 'hilfe', col: '#5fc46a',
    desc: 'Macht den nächsten Nachbarturm nach, bis zu dessen Ausbaustufe 2. Nur den Kristallhirsch kann sie nicht nachmachen. Ganz allein spuckt sie Farbe.',
    base: () => ({ range: 150, nach: { n: 1, lv: 2, v: 0.85 }, atk: [shot({ rate: 26, dmg: 1, pc: 3, ty: ALL, spr: 'farbe', r: 10, spd: 14 })] }),
    A: [
      { n: 'Gut geübt', c: 420, d: 'Greift so schnell an wie das Vorbild.', f: s => { s.nach.v = 1; } },
      { n: 'Genau hingeschaut', c: 1300, d: 'Macht Nachbarn bis zur Ausbaustufe 3 nach.', f: s => { s.nach.lv = 3; } },
      { n: 'Zum Verwechseln', c: 3900, d: 'Macht Nachbarn bis zur Ausbaustufe 4 nach.', f: s => { s.nach.lv = 4; } },
      { n: 'Besser als das Original', c: 8800, d: 'Greift doppelt so schnell an wie das Vorbild.', f: s => { s.nach.v = 2; } },
    ],
    B: [
      { n: 'Rollende Augen', c: 420, d: 'Mehr Reichweite, findet auch entferntere Vorbilder.', f: s => { s.range += 30; } },
      { n: 'Tarnkennerin', c: 550, d: 'Erkennt getarnte Glibber. Beim Tarnen macht ihr keiner etwas vor.', f: s => { s.camo = 1; } },
      { n: 'Zwei Gesichter', c: 2100, d: 'Macht zwei verschiedene Nachbarn gleichzeitig nach.', f: s => { s.nach.n = 2; } },
      { n: 'Alle auf einmal', c: 6400, d: 'Macht vier verschiedene Nachbarn gleichzeitig nach. Fähigkeit: 8 Sekunden lang viermal so schnell.', f: s => { s.nach.n = 4; s.ab = 'farbrausch'; } },
    ],
  },
  elster: {
    name: 'Elster Klunker', short: 'Elster', cost: 520, rank: 7, r: 28, kind: 'Diebin', kat: 'hilfe', col: '#3d4f8c',
    desc: 'Stürzt sich auf Glibber, pickt zu und klaut ihnen etwas Glänzendes. Jedes Beutestück bringt Gold, bis zu 14 Stück je Runde.',
    base: () => ({ range: 160, atk: [{ k: 'dieb', rate: 18, fl: 1, dmg: 3, up: 0, ty: WU, spd: 13, r: 13, eig: 1, kind: 0, g: 3, cap: 14, spr: 'elster' }] }),
    A: [
      { n: 'Spitzer Schnabel', c: 320, d: '6 Schaden bei jedem Picken.', f: s => { a0(s).dmg = 6; } },
      { n: 'Sturzflug', c: 480, d: 'Fliegt viel schneller und startet sofort wieder.', f: s => { a0(s).spd = 18; a0(s).rate = 6; } },
      { n: 'Elsterntrio', c: 2000, d: '10 Schaden, zwei Freundinnen fliegen mit.', f: s => { a0(s).dmg = 10; a0(s).kind = 2; } },
      { n: 'Diebesbande', c: 7400, d: 'Fünf Freundinnen und 28 Schaden. Gegen Bosse zusätzlich 25.', f: s => { const a = a0(s); a.dmg = 28; a.kind = 5; a.fx = { ...(a.fx || {}), boss: 25 }; } },
    ],
    B: [
      { n: 'Glitzerblick', c: 260, d: 'Mehr Reichweite, erkennt getarnte Glibber.', f: s => { s.range += 26; s.camo = 1; } },
      { n: 'Volle Krallen', c: 460, d: '4 statt 3 Gold je Beutestück, bis zu 20 Stück je Runde.', f: s => { a0(s).g = 4; a0(s).cap = 20; } },
      { n: 'Krustenklau', c: 1700, d: 'Pickt drei Glibber je Flug und klaut ihnen dabei Kruste, Tarnung und Sprudel. 6 Gold je Stück, bis zu 28 Stück.', f: s => { const a = a0(s); a.fl = 3; a.g = 6; a.cap = 28; a.dmg += 2; a.fx = { ...(a.fx || {}), knack: 1, strip: 1 }; } },
      { n: 'Meisterdiebin', c: 6200, d: '10 Gold je Stück, 8 Schaden mehr. Fähigkeit: Zwölf Elstern plündern die ganze Karte.', f: s => { const a = a0(s); a.g = 10; a.dmg += 8; a.fl = 4; s.ab = 'raubzug'; } },
    ],
  },
  elefant: {
    name: 'Elefant Planscher', short: 'Elefant', cost: 920, rank: 15, r: 34, kind: 'Rasensprenger', kat: 'bremse', col: '#8ea6c8',
    desc: 'Dreht sich im Planschbecken und spritzt im Kreis: schubst Glibber zurück, macht sie nass (Blitze treffen dann doppelt) und wäscht verklebte Türme sauber.',
    base: () => ({ range: 145, atk: [{ k: 'strahl', rate: 3, n: 1, um: 96, dmg: 2, max: 5, ty: WU, spr: 'strahl', fx: { kb: 20, nass: 90 } }] }),
    A: [
      { n: 'Mehr Druck', c: 460, d: '3 Schaden und schubst weiter zurück.', f: s => { a0(s).dmg = 3; a0(s).fx.kb = 28; } },
      { n: 'Gartenschlauch', c: 880, d: 'Ein zweiter Strahl zur anderen Seite.', f: s => { a0(s).n = 2; } },
      { n: 'Feuerwehrschlauch', c: 3000, d: '8 Schaden, gegen Bosse zusätzlich 10.', f: s => { const a = a0(s); a.dmg = 8; a.max = 8; a.fx.boss = 10; } },
      { n: 'Springbrunnen', c: 9200, d: 'Vier Strahlen mit je 18 Schaden.', f: s => { const a = a0(s); a.n = 4; a.dmg = 18; a.max = 12; a.fx.boss = 25; } },
    ],
    B: [
      { n: 'Flotte Pirouette', c: 380, d: 'Dreht sich anderthalbmal so schnell.', f: s => { a0(s).um = 64; } },
      { n: 'Langer Rüssel', c: 520, d: 'Spritzt viel weiter und erwischt auch getarnte Glibber.', f: s => { s.range += 34; s.camo = 1; } },
      { n: 'Seifenlauge', c: 2200, d: '4 Schaden mehr. Bremst, wäscht Tarnung und Sprudel ab und hält gewaschene Türme 8 Sekunden sauber.', f: s => { const a = a0(s); a.dmg += 4; a.spr = 'seife'; Object.assign(a.fx, { slow: 0.6, slowT: 75, bossSlow: 0.8, strip: 1 }); } },
      { n: 'Volle Pulle', c: 8200, d: '8 Schaden mehr und noch schneller. Fähigkeit: 7 Sekunden lang reichen die Strahlen über die ganze Karte.', f: s => { const a = a0(s); a.dmg += 8; a.um = 46; s.ab = 'vollepulle'; } },
    ],
  },
  faultier: {
    name: 'Faultier Schnarchi', short: 'Faultier', cost: 640, rank: 19, r: 30, kind: 'Schlafmütze', kat: 'bremse', col: '#a58c66',
    desc: 'Gähnt so ansteckend, dass Glibber einschlafen. Der nächste Treffer weckt sie und macht dabei doppelten Schaden. Bosse werden nur müde.',
    base: () => ({ range: 140, atk: [{ k: 'gaehn', rate: 96, dmg: 1, ty: ALL, max: 12, keg: 0.6, spr: 'gaehn', fx: { schl: 70, wk: 2, bossSlow: 0.75, slowT: 70 } }] }),
    A: [
      { n: 'Tiefer Schlaf', c: 320, d: 'Glibber schlafen anderthalbmal so lange.', f: s => { a0(s).fx.schl = 108; a0(s).fx.slowT = 100; } },
      { n: 'Ansteckend', c: 620, d: 'Gähnt viel breiter und schläfert bis zu 26 Glibber ein.', f: s => { a0(s).max = 26; a0(s).keg = 0.1; } },
      { n: 'Böses Erwachen', c: 2300, d: '4 Schaden. Wer geweckt wird, nimmt vierfachen Schaden.', f: s => { const a = a0(s); a.dmg = 4; a.fx.wk = 4; } },
      { n: 'Murmeltiertag', c: 8000, d: 'Gähnt in alle Richtungen: 15 Schaden, bis zu 70 Glibber, sechsfacher Schaden beim Wecken.', f: s => { const a = a0(s); a.keg = -2; a.max = 70; a.dmg = 15; a.fx.wk = 6; a.rate -= 20; a.fx.bossSlow = 0.6; } },
    ],
    B: [
      { n: 'Schnarchen', c: 340, d: 'Schnarcht nebenbei kleine Zs, die sich ihr Ziel selbst suchen.', f: s => { s.atk.push(shot({ rate: 30, dmg: 1, pc: 2, ty: WU, spr: 'zett', hm: 0.13, spd: 7, r: 11, life: 330 })); } },
      { n: 'Ein Auge offen', c: 420, d: 'Mehr Reichweite, erkennt getarnte Glibber.', f: s => { s.range += 28; s.camo = 1; } },
      { n: 'Sägewerk', c: 1900, d: 'Schnarcht drei Zs auf einmal mit je 4 Schaden. Sie sägen durch jede Kruste.', f: s => { const a = s.atk[1]; a.n = 3; a.spread = 0.5; a.dmg = 4; a.pc = 4; a.ty = ALL; a.spr = 'saegezett'; } },
      { n: 'Schlaflied', c: 7000, d: 'Zs mit 12 Schaden, doppelt so oft. Fähigkeit: Die ganze Karte schläft 6 Sekunden lang ein.', f: s => { const a = s.atk[1]; a.dmg = 12; a.rate = 15; s.ab = 'schlaflied'; } },
    ],
  },
  aal: {
    name: 'Zitteraal Volti', short: 'Zitteraal', cost: 1150, rank: 22, r: 30, kind: 'Starkstrom', kat: 'flaeche', col: '#3f78b0', water: 1,
    desc: 'Spannt Stromleitungen zu nahen Türmen, am liebsten quer über den Weg. Wer darunter durchläuft, bekommt einen Schlag. Ohne passenden Nachbarn zappt er nur den nächsten Glibber. Darf auch im Wasser stehen.',
    base: () => ({ range: 180, leit: 2, atk: [{ k: 'zaun', rate: 9, dmg: 2, ty: MA, br: 12, max: 10, spr: 'strom' }] }),
    A: [
      { n: 'Dickes Kabel', c: 580, d: '4 Schaden bei jedem Schlag.', f: s => { a0(s).dmg = 4; } },
      { n: 'Mehrfachstecker', c: 1000, d: 'Vier statt zwei Leitungen.', f: s => { s.leit = 4; } },
      { n: 'Hochspannung', c: 3700, d: '10 Schaden. Unter der Leitung kommt man kaum noch voran.', f: s => { const a = a0(s); a.dmg = 10; a.fx = { stun: 5 }; } },
      { n: 'Kraftwerk', c: 11500, d: 'Sechs Leitungen mit je 34 Schaden.', f: s => { const a = a0(s); s.leit = 6; a.dmg = 34; a.max = 24; a.br = 15; } },
    ],
    B: [
      { n: 'Verlängerungskabel', c: 420, d: 'Leitungen zu viel weiter entfernten Türmen.', f: s => { s.range += 50; } },
      { n: 'Kribbeln im Bauch', c: 520, d: 'Schlägt öfter zu und spürt auch getarnte Glibber.', f: s => { s.camo = 1; a0(s).rate = 7; } },
      { n: 'Ladestation', c: 2800, d: '2 Schaden mehr. Türme an der Leitung greifen 15 % schneller an.', f: s => { a0(s).dmg += 2; s.lad = 0.15; } },
      { n: 'Unter Strom', c: 8400, d: '6 Schaden mehr, Türme an der Leitung greifen 25 % schneller an. Fähigkeit: 8 Sekunden lang hängt die ganze Karte am Netz.', f: s => { a0(s).dmg += 6; s.lad = 0.25; s.ab = 'starkstrom'; } },
    ],
  },
  garde: {
    name: 'Meerschweinchen-Garde', short: 'Garde', cost: 1400, rank: 31, r: 32, kind: 'Leibgarde', kat: 'weg', col: '#d2703c',
    desc: 'Drei tapfere Meerschweinchen stellen sich auf den Weg, halten Glibber auf und piksen mit Möhren. Sind sie erschöpft, ruhen sie sich kurz aus. An Bossen beißen sie sich die Zähne aus.',
    base: () => ({ range: 135, atk: [{ k: 'garde', rate: 20, n: 3, halt: 3, dmg: 3, ty: WU, kr: 60, ruh: 210, r: 26, spr: 'garde' }] }),
    A: [
      { n: 'Dicke Helme', c: 700, d: 'Halten doppelt so lange durch.', f: s => { a0(s).kr = 120; } },
      { n: 'Möhrenlanzen', c: 1300, d: '7 Schaden und größere Reichweite auf dem Weg.', f: s => { a0(s).dmg = 7; a0(s).r = 33; } },
      { n: 'Wirbelangriff', c: 4600, d: '14 Schaden an allem in der Nähe, nicht nur an Festgehaltenen.', f: s => { const a = a0(s); a.dmg = 14; a.rund = 14; } },
      { n: 'Königsgarde', c: 11500, d: 'Fünf Gardisten in goldener Rüstung mit 34 Schaden, gegen Bosse zusätzlich 60.', f: s => { const a = a0(s); a.n = 5; a.dmg = 34; a.kr += 120; a.spr = 'goldgarde'; a.fx = { boss: 60 }; } },
    ],
    B: [
      { n: 'Kurzes Nickerchen', c: 480, d: 'Sind doppelt so schnell wieder auf den Beinen.', f: s => { a0(s).ruh = 105; } },
      { n: 'Schnuppernasen', c: 680, d: 'Mehr Reichweite, halten auch getarnte Glibber auf.', f: s => { s.range += 26; s.camo = 1; } },
      { n: 'Schulterschluss', c: 2700, d: 'Jeder hält sechs statt drei Glibber auf und macht 3 Schaden mehr.', f: s => { const a = a0(s); a.halt = 6; a.dmg += 3; a.kr += 60; } },
      { n: 'Schildwall', c: 8000, d: 'Greifen viel schneller an. Fähigkeit: Vor dem Picknick steht 8 Sekunden lang eine Mauer aus Schilden.', f: s => { a0(s).rate = 11; a0(s).dmg += 4; s.ab = 'schildwall'; } },
    ],
  },
  lama: {
    name: 'Lama Spucki', short: 'Lama', cost: 480, rank: 21, r: 30, kind: 'Lästermaul', kat: 'hilfe', col: '#d9b48a',
    desc: 'Schnell beleidigt! Spuckt Glibber an, und wer angespuckt ist, nimmt von allen Türmen 20 % mehr Schaden. Bei Bossen wirkt es halb so stark.',
    base: () => ({ range: 150, atk: [shot({ rate: 42, dmg: 1, ty: WU, spr: 'spucke', r: 10, spd: 13, splash: 38, smax: 5, fx: { wund: 0.2, wundT: 120 } })] }),
    A: [
      { n: 'Dicke Backe', c: 260, d: 'Mehr Spucke: trifft bis zu 12 Glibber und spritzt viel weiter.', f: s => { a0(s).splash = 60; a0(s).smax = 12; } },
      { n: 'Leicht reizbar', c: 480, d: 'Spuckt anderthalbmal so schnell mit 2 Schaden.', f: s => { a0(s).rate = 28; a0(s).dmg = 2; } },
      { n: 'Kaktusfrühstück', c: 2000, d: 'Spuckt drei stachelige Ladungen auf einmal mit je 6 Schaden.', f: s => { const a = a0(s); a.n = 3; a.spread = 0.3; a.dmg = 6; a.ty = ALL; a.spr = 'kaktus'; } },
      { n: 'Spuckgewitter', c: 7600, d: 'Fünf Ladungen mit je 16 Schaden, gegen Bosse zusätzlich 25.', f: s => { const a = a0(s); a.n = 5; a.dmg = 16; a.splash = 74; a.smax = 20; a.fx.boss = 25; } },
    ],
    B: [
      { n: 'Langer Hals', c: 260, d: 'Mehr Reichweite, erkennt getarnte Glibber.', f: s => { s.range += 30; s.camo = 1; } },
      { n: 'Klebt wie Pech', c: 520, d: 'Angespuckte nehmen 30 % mehr Schaden, und das doppelt so lange.', f: s => { a0(s).fx.wund = 0.3; a0(s).fx.wundT = 240; } },
      { n: 'Tödlich beleidigt', c: 2000, d: 'Angespuckte nehmen 50 % mehr Schaden, Bosse genauso. Spritzt weiter und trifft 8 Glibber mehr.', f: s => { const a = a0(s); a.fx.wund = a.fx.wundB = 0.5; a.splash += 16; a.smax += 8; } },
      { n: 'Drama-Lama', c: 7200, d: '75 % mehr Schaden für Angespuckte. Fähigkeit: Spuckt die ganze Karte an, 8 Sekunden lang wirkt jeder Treffer doppelt.', f: s => { const o = a0(s).fx; o.wund = o.wundB = 0.75; a0(s).smax += 8; s.ab = 'drama'; } },
    ],
  },
  maus: {
    name: 'Backmaus Krümel', short: 'Backmaus', cost: 760, rank: 27, r: 30, kind: 'Konditorin', kat: 'flaeche', col: '#e6a8b8',
    desc: 'Wirft heiße Muffins. Je länger niemand in der Nähe ist, desto größer gehen sie im Ofen auf. Nach jeder Runde flickt sie den Kuchen um 1 Stück. Von mehreren Backmäusen zählt dafür nur die beste.',
    base: () => ({ range: 150, heil: 1, atk: [{ k: 'back', rate: 40, n: 1, spread: 0.34, dmg: 2, ty: KN, spd: 12, r: 11, splash: 52, smax: 16, auf: 210, spr: 'muffin' }] }),
    A: [
      { n: 'Backpulver', c: 360, d: 'Muffins zerplatzen viel größer und gehen schneller auf.', f: s => { const a = a0(s); a.splash = 68; a.smax = 26; a.auf = 140; } },
      { n: 'Zweites Blech', c: 680, d: 'Wirft zwei Muffins auf einmal.', f: s => { a0(s).n = 2; } },
      { n: 'Chilischote', c: 2600, d: '7 Schaden durch jede Kruste. Wer davon abbekommt, brennt noch eine Weile.', f: s => { const a = a0(s); a.dmg = 7; a.ty = ALL; a.spr = 'chilimuffin'; a.fx = { ...(a.fx || {}), dot: 3, dotE: 20, dotT: 120, fire: 1 }; } },
      { n: 'Hochzeitstorte', c: 9200, d: 'Wirft dreistöckige Torten: 26 Schaden, gegen Bosse zusätzlich 40.', f: s => { const a = a0(s); a.dmg = 26; a.splash = 92; a.smax = 60; a.r = 16; a.spr = 'torte'; a.fx = { ...(a.fx || {}), boss: 40 }; } },
    ],
    B: [
      { n: 'Früh aufgestanden', c: 320, d: 'Flickt nach jeder Runde 2 Stücke und backt schneller.', f: s => { s.heil = 2; a0(s).rate = 32; } },
      { n: 'Duftspur', c: 460, d: 'Mehr Reichweite, erkennt getarnte Glibber.', f: s => { s.range += 30; s.camo = 1; } },
      { n: 'Zuckerguss', c: 2000, d: 'Der Guss klebt und bremst, auch Bosse. Flickt nach jeder Runde 4 Stücke.', f: s => { const a = a0(s); s.heil = 4; a.dmg += 2; a.fx = { ...(a.fx || {}), slow: 0.6, slowT: 90, bossSlow: 0.8 }; } },
      { n: 'Meisterkonditorin', c: 7200, d: '8 Schaden mehr durch jede Kruste, flickt nach jeder Runde 7 Stücke. Fähigkeit: Großer Backtag, 25 Kuchenstücke und ein Dutzend heiße Torten von oben.', f: s => { s.heil = 7; a0(s).dmg += 8; a0(s).ty = ALL; s.ab = 'backtag'; } },
    ],
  },
  nashorn: {
    name: 'Nashorn Rumpel', short: 'Nashorn', cost: 1020, rank: 26, r: 34, kind: 'Dampfwalze', kat: 'weg', col: '#9aa3b4',
    desc: 'Nimmt Anlauf und donnert geradeaus quer über die Karte, dorthin, wo die meisten Glibber im Weg stehen. Wen es erwischt, der fliegt ein Stück zurück. Danach trottet es gemütlich heim.',
    base: () => ({ range: 185, atk: [{ k: 'ramm', rate: 30, dmg: 6, ty: WU, r: 30, spd: 12, weg: 430, eig: 1, spr: 'nashorn', fx: { kb: 46 } }] }),
    A: [
      { n: 'Dickes Horn', c: 480, d: '11 Schaden bei jedem Rempler.', f: s => { a0(s).dmg = 11; } },
      { n: 'Langer Anlauf', c: 820, d: 'Rennt doppelt so weit und schneller.', f: s => { a0(s).weg = 860; a0(s).spd = 15; } },
      { n: 'Donnerhufe', c: 3400, d: '24 Schaden. Unter den Hufen bebt der Boden und trifft alles in der Nähe.', f: s => { const a = a0(s); a.dmg = 24; a.beb = 78; } },
      { n: 'Naturgewalt', c: 11000, d: '60 Schaden, gegen Bosse zusätzlich 55. Rennt quer über die ganze Karte und rempelt auch auf dem Heimweg.', f: s => { const a = a0(s); a.dmg = 60; a.weg = 1500; a.r = 36; a.retour = 1; a.fx.boss = 55; } },
    ],
    B: [
      { n: 'Kurze Pause', c: 420, d: 'Trabt schneller heim und rennt gleich wieder los.', f: s => { a0(s).heim = 1; a0(s).rate = 8; } },
      { n: 'Gute Nase', c: 520, d: 'Mehr Reichweite, wittert auch getarnte Glibber.', f: s => { s.range += 34; s.camo = 1; } },
      { n: 'Auf die Hörner', c: 2600, d: '6 Schaden mehr. Schleudert Glibber weit zurück, und sie bleiben benommen liegen.', f: s => { const a = a0(s); a.dmg += 6; Object.assign(a.fx, { kb: 110, stun: 30, bossStun: 8 }); } },
      { n: 'Leittier', c: 9400, d: '16 Schaden mehr. Fähigkeit: Eine ganze Herde donnert über die Karte.', f: s => { a0(s).dmg += 16; s.ab = 'stampede'; } },
    ],
  },
  kroete: {
    name: 'Schildkröte Oma Tick', short: 'Oma Tick', cost: 1050, rank: 29, r: 32, kind: 'Zeitmeisterin', kat: 'bremse', col: '#7fa66a',
    desc: 'Dreht an ihrer Taschenuhr, und eine ganze Gruppe Glibber ist wieder dort, wo sie vor drei Sekunden war. Bosse springen nur ein kleines Stück zurück.',
    base: () => ({ range: 160, atk: [{ k: 'uhr', rate: 120, dmg: 2, ty: ALL, r: 74, max: 10, spr: 'uhr', fx: { zur: 1, zurS: 90, zurB: 18 } }] }),
    A: [
      { n: 'Großer Zeiger', c: 560, d: '6 Schaden, erwischt bis zu 18 Glibber.', f: s => { const a = a0(s); a.dmg = 6; a.max = 18; a.r = 86; } },
      { n: 'Zahn der Zeit', c: 900, d: 'Der Zahn der Zeit nagt: 4 Sekunden lang jede halbe Sekunde 2 Schaden.', f: s => { Object.assign(a0(s).fx, { dot: 2, dotE: 15, dotT: 120 }); } },
      { n: 'Zeitsprung', c: 3000, d: '22 Schaden, springt sechs Sekunden zurück und nagt dreimal so stark.', f: s => { const a = a0(s); a.dmg = 22; a.max = 26; Object.assign(a.fx, { zurS: 180, zurB: 36, dot: 6 }); } },
      { n: 'Zurück auf Anfang', c: 9400, d: '60 Schaden, gegen Bosse zusätzlich 60. Bis zu 40 Glibber müssen noch einmal ganz von vorn anfangen.', f: s => { const a = a0(s); a.dmg = 60; a.max = 40; a.r = 104; a.rate -= 30; Object.assign(a.fx, { zurA: 1, zurB: 60, dot: 14, boss: 60 }); } },
    ],
    B: [
      { n: 'Lesebrille', c: 380, d: 'Mehr Reichweite, erkennt getarnte Glibber.', f: s => { s.range += 26; s.camo = 1; } },
      { n: 'Zeitlupe', c: 780, d: 'Rund um Oma Tick läuft alles ein Viertel langsamer.', f: s => { s.atk.push({ k: 'lupe', rate: 10, sl: 0.75, bs: 0.88 }); } },
      { n: 'Überstunden', c: 2200, d: 'Zeitlupe wirkt stärker. Fähigkeiten von Türmen in der Nähe laden anderthalbmal so schnell.', f: s => { const l = s.atk[1]; l.sl = 0.62; l.bs = 0.8; s.lade = 0.5; } },
      { n: 'Zeitschleife', c: 7200, d: 'Dreht viel öfter an der Uhr. Fähigkeit: Alle anderen Fähigkeiten auf deiner Seite sind sofort wieder bereit, nur Waldfeste nicht.', f: s => { a0(s).rate -= 45; s.lade = 0.8; s.ab = 'nochmal'; } },
    ],
  },
  schnappi: {
    name: 'Fliegenfalle Schnappi', short: 'Schnappi', cost: 1450, rank: 32, r: 32, kind: 'Feinschmeckerin', kat: 'weg', col: '#5fae52',
    desc: 'Ihre Wurzeln reichen bis unter den Weg. Plötzlich schießt ein Maul aus dem Boden und verschlingt den dicksten Glibber samt Inhalt. Dann muss sie erst verdauen. Bosse und Krokant sind ihr zu groß, die beißt sie nur.',
    base: () => ({ range: 170, atk: [{ k: 'happs', rate: 46, n: 1, lim: PASST.r, je: 0.03, biss: 6, ty: ALL, spr: 'happs' }] }),
    A: [
      { n: 'Großes Maul', c: 700, d: 'Verschlingt auch Krokant-Glibber. Bisse machen 12 Schaden.', f: s => { a0(s).lim = PASST.o; a0(s).biss = 12; } },
      { n: 'Schnelle Verdauung', c: 1100, d: 'Hat doppelt so schnell wieder Hunger.', f: s => { a0(s).rate = 23; a0(s).je = 0.018; } },
      { n: 'Drei Köpfe', c: 4600, d: 'Drei Mäuler schnappen unabhängig voneinander zu, Bisse machen 15 Schaden.', f: s => { a0(s).n = 3; a0(s).biss = 15; a0(s).je = 0.012; } },
      { n: 'Königin des Dschungels', c: 13500, d: 'Fünf Mäuler, die sofort wieder hungrig sind. Bisse machen 38 Schaden.', f: s => { const a = a0(s); a.n = 5; a.biss = 38; a.rate -= 7; a.je = 0.004; } },
    ],
    B: [
      { n: 'Lange Wurzeln', c: 460, d: 'Viel mehr Reichweite.', f: s => { s.range += 40; } },
      { n: 'Fühlhaare', c: 560, d: 'Spürt getarnte Glibber und schnappt schneller zu.', f: s => { s.camo = 1; a0(s).rate -= 6; } },
      { n: 'Verdauungssaft', c: 2900, d: 'Beim Schnappen spritzt ätzender Saft: 8 Schaden ringsum, und es brennt noch lange nach.', f: s => { a0(s).saft = { r: 72, max: 26, dmg: 8, fx: { dot: 4, dotE: 15, dotT: 120 } }; } },
      { n: 'Wilder Garten', c: 9000, d: 'Der Saft macht 20 Schaden. Fähigkeit: 6 Sekunden lang schießen überall auf dem Weg Mäuler aus dem Boden.', f: s => { const q = a0(s).saft; q.dmg = 20; q.r = 86; q.fx.dot = 8; a0(s).biss += 10; s.ab = 'garten'; } },
    ],
  },
  katze: {
    name: 'Katze Minka', short: 'Katze', cost: 860, rank: 33, r: 30, kind: 'Samtpfote', kat: 'schuss', col: '#f0a24e',
    desc: 'Tut verschlafen, ist aber blitzschnell: Jeder neunte Hieb trifft neunmal so hart. Kommt ein Glibber bis zum Kuchen, opfert sie eins ihrer neun Leben statt eines Kuchenstücks. Eins davon kommt nach jeder Runde zurück.',
    base: () => ({ range: 140, leben: { n: 9, r: 1 }, atk: [{ k: 'kratz', rate: 21, dmg: 2, ty: SP, r: 34, max: 3, voll: 9, spr: 'kralle' }] }),
    A: [
      { n: 'Gewetzte Krallen', c: 380, d: '3 Schaden, erwischt bis zu 5 Glibber auf einmal.', f: s => { a0(s).dmg = 3; a0(s).max = 5; } },
      { n: 'Flinke Pfoten', c: 680, d: 'Haut anderthalbmal so schnell zu.', f: s => { a0(s).rate = 14; } },
      { n: 'Großer Satz', c: 2700, d: '9 Schaden durch jede Kruste. Beim neunten Hieb springt sie mitten hinein und trifft alles ringsum.', f: s => { const a = a0(s); a.dmg = 9; a.ty = ALL; a.satz = 88; a.smax = 30; } },
      { n: 'Fünf wilde Minuten', c: 9800, d: '22 Schaden. Fähigkeit: Minka flitzt 8 Sekunden lang wie von der Tarantel gestochen über die ganze Karte.', f: s => { a0(s).dmg = 22; s.ab = 'wild'; } },
    ],
    B: [
      { n: 'Katzenaugen', c: 400, d: 'Sieht im Dunkeln: mehr Reichweite, erkennt getarnte Glibber.', f: s => { s.range += 30; s.camo = 1; } },
      { n: 'Zähes Biest', c: 580, d: 'Drei Leben kommen nach jeder Runde zurück. Gekratzte Glibber erschrecken und bleiben kurz stehen.', f: s => { s.leben.r = 3; a0(s).fx = { stun: 9 }; } },
      { n: 'Ups!', c: 2300, d: 'Schubst dazu Blumentöpfe vom Tisch: 12 Schaden, und alle ringsum sehen Sternchen.', f: s => { s.atk.push(shot({ rate: 54, dmg: 12, ty: WU, spr: 'topf', r: 12, spd: 11, splash: 62, smax: 22, fx: { stun: 26 } })); } },
      { n: 'Alles muss runter', c: 8600, d: 'Drei Töpfe auf einmal mit je 30 Schaden, die auch Bosse benommen machen. Nach jeder Runde sind alle neun Leben wieder da.', f: s => { const q = s.atk[1]; s.leben.r = 9; q.n = 3; q.spread = 0.42; q.dmg = 30; q.splash = 74; q.smax = 34; q.fx = { stun: 34, bossStun: 6 }; } },
    ],
  },
  ziege: {
    name: 'Bergziege Zenzi', short: 'Ziege', cost: 1180, rank: 34, r: 33, kind: 'Allesfresserin', kat: 'flaeche', col: '#c9b79a',
    desc: 'Meckert so laut, dass alles vor ihr zerspringt. Was übrig bleibt, frisst sie auf: Je mehr sie verputzt, desto dicker und lauter wird sie, und das für das ganze Spiel. Jede ihrer fünf Bauchstufen bringt 15 % mehr Schaden.',
    base: () => ({ range: 145, bauch: { n: 5, k: 0.15, f: 1 }, atk: [{ k: 'mecker', rate: 36, dmg: 3, ty: WU, max: 14, keg: 0.74, spr: 'mecker' }] }),
    A: [
      { n: 'Kräftige Lunge', c: 520, d: '5 Schaden und mehr Reichweite.', f: s => { a0(s).dmg = 5; s.range += 24; } },
      { n: 'Großes Mundwerk', c: 980, d: 'Meckert viel breiter und trifft bis zu 30 Glibber.', f: s => { a0(s).keg = 0.36; a0(s).max = 30; } },
      { n: 'Echo vom Berg', c: 3500, d: '10 Schaden, und jedes Meckern kommt als Echo zurück und trifft noch einmal.', f: s => { a0(s).dmg = 10; a0(s).echo = 1; } },
      { n: 'Gipfelschrei', c: 11500, d: '24 Schaden, gegen Bosse zusätzlich 30. Fähigkeit: Drei gewaltige Echos rollen über die ganze Karte.', f: s => { const a = a0(s); a.dmg = 24; a.fx = { ...(a.fx || {}), boss: 30 }; s.ab = 'gipfel'; } },
    ],
    B: [
      { n: 'Guter Appetit', c: 480, d: 'Wird doppelt so schnell dick.', f: s => { s.bauch.f = 2; } },
      { n: 'Frisst einfach alles', c: 720, d: 'Erkennt getarnte Glibber und knabbert ihnen beim Meckern Tarnung und Krusten weg.', f: s => { s.camo = 1; a0(s).fx = { ...(a0(s).fx || {}), strip: 1, knack: 1 }; } },
      { n: 'Vier Mägen', c: 3000, d: '3 Schaden mehr. Neun statt fünf Bauchstufen, und jede bringt 25 % mehr Schaden.', f: s => { a0(s).dmg += 3; s.bauch.n = 9; s.bauch.k = 0.25; } },
      { n: 'Kugelrund', c: 9900, d: '7 Schaden mehr durch jede Kruste, jede Bauchstufe bringt 40 %. Kleine Glibber verputzt sie manchmal im Ganzen.', f: s => { const a = a0(s); a.dmg += 7; a.ty = ALL; s.bauch.k = 0.4; a.fx = { ...(a.fx || {}), gulp: 0.3, gulpL: PASST.r }; } },
    ],
  },
  // Von anderen Türmen erzeugt, nicht kaufbar
  mini: {
    name: 'Kleines Geschütz', short: 'Geschütz', cost: 0, r: 14, hidden: 1, kind: 'Geschütz', col: '#b9c2cc', desc: 'Von Tüftel gebaut.',
    base: () => ({ range: 130, atk: [shot({ rate: 22, pc: 3, spr: 'nagel', spd: 18, r: 6 })] }),
    A: [{ n: '', c: 0, d: '', f: () => {} }, { n: '', c: 0, d: '', f: s => { const a = a0(s); a.dmg = 2; a.n = 2; a.ty = WU; a.rate = 18; s.range = 145; } },
      { n: '', c: 0, d: '', f: s => { const a = a0(s); a.dmg = 6; a.splash = 40; a.smax = 14; a.spr = 'kugel'; a.r = 9; a.rate = 14; s.range = 160; } }, { n: '', c: 0, d: '', f: () => {} }],
    B: [],
  },
  phoenix: {
    name: 'Phönix', short: 'Phönix', cost: 0, r: 0, hidden: 1, kind: 'Beschwörung', col: '#ff8a2a', desc: 'Von Funkel gerufen.',
    base: () => ({ range: 260, air: 1, camo: 1, atk: [shot({ rate: 3, dmg: 6, pc: 8, ty: MA, spr: 'flamme', r: 18, spd: 14, life: 280, fx: { dot: 3, dotE: 15, dotT: 90, fire: 1 } })] }),
    A: [], B: [],
  },
};

// Alle Türme, die es zu kaufen gibt, nach Freischalt-Rang: drei zum Anfang, danach einer je Rang. Ein neuer Turm bekommt den nächsten freien Rang. Angezeigt werden sie überall mit sortiert()
export const BUYABLE = Object.keys(TOWERS).filter(k => !TOWERS[k].hidden)
  .sort((x, y) => TOWERS[x].rank - TOWERS[y].rank || TOWERS[x].cost - TOWERS[y].cost);
/** Kategorien für Laden, Waldbuch und Turmschule. Jeder Turm nennt seine mit „kat“, alles andere ergibt sich daraus von selbst, auch bei neuen Türmen */
export const KATEGORIEN = {
  schuss: { n: 'Schuss', ico: 'target', d: 'Zielen auf einzelne Glibber, oft über weite Strecken.' },
  flaeche: { n: 'Fläche', ico: 'knall', d: 'Treffen viele Glibber auf einmal.' },
  weg: { n: 'Weg', ico: 'weg', d: 'Kämpfen direkt auf dem Weg: Fallen, Walzen und Wachen.' },
  bremse: { n: 'Bremse', ico: 'schnecke', d: 'Halten die Glibber auf, damit die anderen mehr Zeit haben.' },
  hilfe: { n: 'Hilfe', ico: 'e_herz', d: 'Bringen Gold oder machen andere Türme stärker.' },
};
/** Reihenfolge in allen Turmlisten: das Günstigste zuerst. Gesperrte Türme stehen dahinter, der nächste Rang zuerst */
export const sortiert = (kat = '', frei = () => true, preis = k => TOWERS[k].cost) => BUYABLE.filter(k => !kat || TOWERS[k].kat === kat).map(k => ({ k, T: TOWERS[k], f: frei(k), p: preis(k) }))
  .sort((x, y) => y.f - x.f || (x.f ? x.p - y.p || x.T.cost - y.T.cost : x.T.rank - y.T.rank || x.T.cost - y.T.cost) || x.T.rank - y.T.rank).map(x => x.k);
/** Anzahl der einfachen und der doppelten Mischungen */
export const PAARE = BUYABLE.length * BUYABLE.length, DREIER = PAARE * (BUYABLE.length - 1) / 2;

// Aktive Fähigkeiten der Stufe-4-Ausbauten
export const ABILITIES = {
  sturm: { name: 'Stachelsturm', cd: 1350, d: 'Alle deine Igel werfen 6 Sekunden dreimal so schnell.' },
  honigflut: { name: 'Honigflut', cd: 1350, d: 'Alle Glibber kleben 10 Sekunden im Honig.' },
  stinkbombe: { name: 'Stinkbombe', cd: 1350, d: 'Vergiftet alle Glibber auf der Karte.' },
  nuss: { name: 'Nussgewitter', cd: 1050, d: '1200 Schaden am stärksten Glibber.' },
  beute: { name: 'Beutezug', cd: 1950, d: 'Bringt 900 Gold. Lädt zu zweit langsamer, weil die Runden länger sind.' },
  winter: { name: 'Ewiger Winter', cd: 1500, d: 'Friert alle Glibber 5 Sekunden ein.' },
  flut: { name: 'Dammbruch', cd: 1500, d: 'Spült alle Glibber weit zurück.' },
  dornen: { name: 'Dornenteppich', cd: 1350, d: 'Bedeckt den Weg mit Steinhaufen.' },
  phoenix: { name: 'Phönix', cd: 1800, d: 'Ein Phönix hilft 18 Sekunden lang.' },
  turbo: { name: 'Überdrehen', cd: 1350, d: 'Türme in Reichweite arbeiten 12 Sekunden doppelt so schnell.' },
  teppich: { name: 'Rührei-Teppich', cd: 1800, d: '350 Schaden an allem auf der Karte.' },
  wirbel: { name: 'Trommelwirbel', cd: 1800, d: 'Alle Türme schießen 10 Sekunden fast doppelt so schnell.' },
  ruelps: { name: 'Riesenrülpser', cd: 1350, d: 'Wirft alle Glibber zurück und macht 12 Schaden.' },
  finale: { name: 'Großes Finale', cd: 1500, d: 'Die Krake wirft 5 Sekunden alles in alle Richtungen.' },
  schafsturm: { name: 'Schafsturm', cd: 1500, d: '16 Schafe hüpfen über die ganze Karte.' },
  verkehrt: { name: 'Verkehrte Welt', cd: 1650, d: 'Alle Glibber laufen 5 Sekunden rückwärts.' },
  sprung: { name: 'Känguru-Sprung', cd: 1350, d: 'Kalle springt achtmal auf den stärksten Glibber, je 160 Schaden.' },
  netzwerk: { name: 'Netzwerk', cd: 1500, d: 'Spannt Netze über den ganzen Weg.' },
  kegeln: { name: 'Kegelabend', cd: 1500, d: 'Eine riesige Kugel rollt den ganzen Weg entlang.' },
  unwetter: { name: 'Unwetter', cd: 1650, d: 'Zehn Gewitterwolken ziehen über den Weg.' },
  brennfleck: { name: 'Brennfleck', cd: 1650, d: 'Ein riesiger Brennfleck wandert über den ganzen Weg.' },
  farbrausch: { name: 'Farbrausch', cd: 1500, d: 'Mimi greift 8 Sekunden viermal so schnell an.' },
  raubzug: { name: 'Raubzug', cd: 1500, d: 'Zwölf Elstern stürzen sich auf die Glibber: je 120 Schaden und 30 Gold.' },
  vollepulle: { name: 'Volle Pulle', cd: 1500, d: 'Die Wasserstrahlen reichen 7 Sekunden lang über die ganze Karte und waschen jeden Turm.' },
  schlaflied: { name: 'Schlaflied', cd: 1650, d: 'Alle Glibber schlafen 6 Sekunden. Beim Wecken nehmen sie mindestens dreifachen Schaden.' },
  starkstrom: { name: 'Starkstrom', cd: 1500, d: 'Volti spannt 8 Sekunden lang Leitungen zu allen Türmen auf der Karte.' },
  schildwall: { name: 'Schildwall', cd: 1800, d: 'Vor dem Picknick hält 8 Sekunden lang eine Mauer alle kleinen Glibber auf. Bosse werden langsamer.' },
  drama: { name: 'Drama!', cd: 1650, d: 'Alle Glibber werden angespuckt: 12 Schaden, und 8 Sekunden lang wirkt jeder Treffer doppelt.' },
  backtag: { name: 'Großer Backtag', cd: 1800, d: 'Flickt den Kuchen um 25 Stücke. Zwölf heiße Torten fallen vom Himmel, je 150 Schaden.' },
  stampede: { name: 'Stampede', cd: 1500, d: 'Acht Nashörner donnern quer über die Karte, je 140 Schaden.' },
  nochmal: { name: 'Zeitschleife', cd: 2700, d: 'Alle anderen Fähigkeiten auf deiner Seite sind sofort wieder bereit, nur Waldfeste nicht. Alle Glibber springen drei Sekunden zurück.' },
  garten: { name: 'Wilder Garten', cd: 1650, d: 'Dreißig Mäuler verschlingen, was ihnen vor die Zähne kommt. Bosse beißen sie mit je 120 Schaden.' },
  wild: { name: 'Fünf wilde Minuten', cd: 1500, d: 'Minka flitzt 8 Sekunden lang über die ganze Karte: 80 Hiebe mit je 28 Schaden, jeder neunte trifft neunmal so hart.' },
  gipfel: { name: 'Gipfelschrei', cd: 1650, d: 'Drei Echos rollen über die ganze Karte: je 90 Schaden, und alle Glibber purzeln ein Stück zurück.' },
  mond: { name: 'Mondfinsternis', cd: 2700, d: 'Löscht kleine Glibber aus, 4000 Schaden an Bossen.' },
};
/** So viel muss Zenzi verputzt haben, bis ihr Bauch eine Stufe dicker wird */
export const BAUCH = [120, 500, 1500, 4000, 10000, 22000, 45000, 85000, 150000, 250000, 400000, 620000, 950000, 1400000];
/** Bauchstufe: b = {n: höchstens, k: mehr Schaden je Stufe, f: so viel schneller wird sie dick}, pops = alles, was der Turm bisher geschafft hat */
export const bauchStufe = (b, pops) => { let i = 0; while (i < b.n && i < BAUCH.length && pops * b.f >= BAUCH[i]) i++; return i; };
export const TARGET_MODES = ['erster', 'letzter', 'nächster', 'stärkster'];
