// Schadensanalyse: wie viel Schaden jeder Turm macht, in einer Runde oder im ganzen Spiel. Rechnet nur, zeigt nichts an.
import { TOWERS } from '../data/towers.js';

/** Runde, zu der die Rundenwerte gehören: die laufende, zwischen den Runden die gerade beendete */
export const dmgRound = S => (S.phase === 'build' || S.phase === 'won' ? S.round - 1 : S.round);
export const dmgOf = (x, ganz) => (ganz ? x.pops : Math.max(0, x.pops - (x.r0 || 0)));
/**
 * rows: Türme nach Schaden sortiert, by: Schaden je Person, sum: alles zusammen, rest: von Türmen, die nicht mehr stehen.
 * Was Geschütze und Phönix schaffen, zählt schon beim Turm, der sie gebaut oder gerufen hat.
 */
export function damage(S, ganz) {
  const rows = []; let own = 0, sum = 0;
  for (const t of S.tw) { if (TOWERS[t.t].hidden) continue; const d = dmgOf(t, ganz); own += d; rows.push({ t, d }); }
  rows.sort((a, b) => b.d - a.d || a.t.id - b.t.id);
  const by = S.pl.map(p => { const d = dmgOf(p, ganz); sum += d; return d; });
  return { rows, by, sum: Math.max(sum, own), rest: Math.max(0, sum - own) };
}
export const share = (d, sum) => { const v = sum > 0 ? d / sum * 100 : 0; return v > 0 && v < 1 ? '<1 %' : Math.round(v) + ' %'; };
