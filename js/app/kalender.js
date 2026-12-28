// Der Kalender für den Picknick-Pass. Alles richtet sich nach der Uhr des Geräts, wie bei den Missionen.
// Beim Entwickeln lässt sich der Tag verstellen (stelle), im veröffentlichten Spiel nie.
let versatz = 0;
export const jetzt = () => new Date(Date.now() + versatz);
const zwei = n => String(n).padStart(2, '0');
/** Tag einstellen: 2027-03 oder 2027-03-15, leer = wieder heute. Die Uhrzeit läuft normal weiter. Liefert, ob es geklappt hat */
export function stelle(text) {
  if (!text) { versatz = 0; return true; } const m = /^(\d{4})-(0[1-9]|1[0-2])(?:-(\d\d))?$/.exec(text); if (!m) return false;
  const d = new Date(), z = new Date(+m[1], +m[2] - 1, +(m[3] || 1), d.getHours(), d.getMinutes(), d.getSeconds()); versatz = z - d; return true;
}
/** Monat als Text, 2027-01 */
export const monat = (d = jetzt()) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}`;
/** Tage in diesem Monat */
export const tageIm = mo => { const [j, m] = mo.split('-').map(Number); return new Date(j, m, 0).getDate(); };
/** erster Augenblick des Monats, plus = so viele Monate später */
export const beginn = (mo, plus = 0) => { const [j, m] = mo.split('-').map(Number); return new Date(j, m - 1 + plus, 1); };
/** Zeit bis zu einem Zeitpunkt in Worten */
export function bis(e, d = jetzt()) {
  const m = Math.max(1, Math.ceil((e - d) / 6e4)), st = Math.floor(m / 60), t = Math.round(st / 24);
  return st >= 36 ? `${t}\u00a0Tage` : st > 1 ? `${st}\u00a0Stunden` : st === 1 ? '1\u00a0Stunde' : m === 1 ? '1\u00a0Minute' : `${m}\u00a0Minuten`;
}
export const MONATSNAMEN = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
/** Nummer des Monats im Jahr, 0 = Januar */
export const nummer = mo => +mo.slice(5) - 1;
export const monatsName = (mo, jahr) => MONATSNAMEN[nummer(mo)] + (jahr ? ' ' + mo.slice(0, 4) : '');
