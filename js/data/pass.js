// Picknick-Pass: Beeren, Stufen und Belohnungen. Kostenlos, alles wird erspielt, und man sieht immer vorher, was es gibt.
// Ein Pass gilt für einen Kalendermonat. Gerechnet wird in js/app/pass.js, gutgeschrieben in js/app/passlohn.js.

/** Monat der ersten Saison */
export const ANFANG = '2027-01';
export const STUFEN = 30, STUFE = 120; // Beeren je Stufe
/** Beeren aus Spielen: je geschaffter Runde [kurz, lang zu zweit], im Picknickkorb nach diesen Runden, für den Sieg */
export const RUNDE = [1, 2], KORB = { 10: 3, 25: 5, 50: 10, 75: 15, 100: 20 }, SIEG = { leicht: 10, mittel: 15, schwer: 20, albtraum: 30, daemmer: 40 }, MAERCHEN = [2, 5, 10]; // MAERCHEN = Stufe der Geschichte: noch einmal, neu, neuer Boss
/** Beeren je Tages- und Wochenmission */
export const MISSION = { d: 10, w: 30 };
/** Bremse: Bis zum Tag T des Monats zählen aus Spielen höchstens JE_TAG · (T + VORAB) Beeren. Der Rest reift und zählt an den nächsten Tagen mit */
export const JE_TAG = 100, VORAB = 2;
/** Übung aus einem Übungsheft */
export const HEFT = 60;

/** Belohnung je Stufe als [Art, Menge]. eich = Goldeicheln, xp = Erfahrung wie für eine Tagesmission, ueb = Übungsheft, der Rest gehört zum Monat */
export const LOHN = (() => {
  const l = Array(STUFEN + 1).fill(null), an = (art, n, ...st) => { for (const s of st) l[s] = [art, n]; };
  an('eich', 1, 1, 4, 8, 11, 14, 18, 21, 24, 28); an('eich', 2, 15, 25); an('xp', 1, 2, 6, 9, 13, 16, 19, 23, 26, 29); an('ueb', HEFT, 3, 7, 12, 17, 22, 27);
  an('titel', 1, 5); an('decke', 1, 10); an('effekt', 1, 20); an('kuchen', 1, 30); return l;
})();
