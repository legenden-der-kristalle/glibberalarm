// Baumhaus: dauerhafte kleine Vorteile. Bezahlt wird nur mit erspielten Goldeicheln.
export const PERKS = {
  gold: { name: 'Sparstrumpf', max: 5, cost: [2, 4, 7, 11, 16], d: l => `+${l * 40} Startgold` },
  life: { name: 'Zweiter Kuchen', max: 5, cost: [2, 4, 6, 9, 13], d: l => `+${l * 10} Leben (nicht, wenn es nur 1 Leben gibt)` },
  sell: { name: 'Flohmarkt', max: 4, cost: [2, 4, 7, 11], d: l => `Verkaufen bringt ${75 + l * 4} % zurück` },
  cost: { name: 'Mengenrabatt', max: 4, cost: [4, 8, 13, 20], d: l => `Türme und Ausbauten ${l * 2} % günstiger` },
  bonus: { name: 'Rundenlohn', max: 5, cost: [2, 4, 7, 11, 16], d: l => `+${l * 12} Gold nach jeder Runde, zusammen das Doppelte` },
  range: { name: 'Fernglas', max: 4, cost: [3, 6, 10, 16], d: l => `+${l * 3} % Reichweite` },
  boss: { name: 'Bosskunde', max: 5, cost: [3, 6, 10, 15, 22], d: l => `+${l * 6} % Schaden gegen Bosse` },
  cool: { name: 'Pfefferminztee', max: 4, cost: [3, 6, 10, 16], d: l => `Fähigkeiten laden ${l * 6} % schneller` },
  fuse: { name: 'Zauberkessel', max: 4, cost: [3, 6, 10, 16], d: l => `Verschmelzen kostet ${l * 10} % weniger` },
  back: { name: 'Backstube', max: 4, cost: [3, 6, 10, 15], d: l => `Nach jeder 10. Runde backst du ${l * 3} verlorene Kuchenstücke nach (nicht, wenn es nur 1 Leben gibt)` },
  erst: { name: 'Frühaufsteher', max: 4, cost: [2, 4, 7, 11], d: l => `Dein erster Turm in jedem Spiel kostet ${l * 10} % weniger` },
  beet: { name: 'Kräuterbeet', max: 4, cost: [3, 6, 10, 16], d: l => `Bremsen, Frost und Schlaf halten ${l * 4} % länger` },
  hilf: { name: 'Nachhilfe', max: 3, cost: [2, 5, 9], d: l => `Türme unter Klasse 8 üben ${l * 20} % schneller` },
  brett: { name: 'Schwarzes Brett', max: 3, cost: [2, 4, 7], d: l => `Tausche jeden Tag ${l === 1 ? 'eine Tagesmission' : l + ' Tagesmissionen'} gegen andere` },
  xp: { name: 'Abendschule', max: 4, cost: [3, 6, 10, 15], d: l => `+${l * 10} % Erfahrung und Übung für die Turmschule` },
};
