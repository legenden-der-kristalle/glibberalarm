// Ränge und was sie freischalten. Reine Rechnung, damit auch der Geräteabgleich sie benutzen kann.
import { TOWERS } from '../data/towers.js';

export const needXP = r => Math.round(150 * Math.pow(r - 1, 1.9)); // gesamte Erfahrung für Rang r
export function rankOf(xp) { let r = 1; while (r < 999 && xp >= needXP(r + 1)) r++; return r; }

/** So waren die Türme freigeschaltet, als es noch zwei je Rang gab. Wer sie damals schon hatte, behält sie */
const FRUEHER = { eule: 2, hoernchen: 2, kaenguru: 3, hase: 3, biber: 4, hamster: 4, elster: 5, bienen: 5, maulwurf: 6, krake: 6, spinne: 7, fuchs: 7, waschbaer: 8, elefant: 8, guertel: 9, schaf: 9, faultier: 10, ente: 10, lama: 11, pilz: 11, aal: 12, dachs: 12, maus: 13, frosch: 13, nashorn: 14, ameise: 14, kroete: 15, hirsch: 15, chamaeleon: 16, garde: 17, schnappi: 18 };
/** Türme, die ein Spielstand schon vor ihrem heutigen Rang hat: { art: 1 }. Fehlt die Angabe (da), stammt der Stand von früher und bekommt sie nach den alten Rängen */
export function behalten(p) {
  if (p.da && typeof p.da === 'object') return Object.fromEntries(Object.keys(p.da).filter(k => TOWERS[k] && p.da[k]).map(k => [k, 1]));
  const r = rankOf(Number.isFinite(p.xp) ? p.xp : 0); return Object.fromEntries(Object.keys(FRUEHER).filter(k => FRUEHER[k] <= r && TOWERS[k].rank > r).map(k => [k, 1]));
}
