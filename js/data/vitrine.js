// Kuchen-Vitrine: was es zu sammeln gibt und wofür. Alles reine Optik, nichts davon kennt die Simulation.
// Reihenfolge nie ändern, Neues nur hinten anfügen: Zu zweit gehen Kuchen und Skins als Nummern zur anderen Person (siehe packe in js/app/vitrine.js).

/** rang = ab diesem Rang; med = [Schwierigkeit, auf so vielen Karten]; erf = Erfolg mit Zähler in js/app/vitrine.js, dazu Ziel, Text und Kurzform; preis = Goldeicheln */
export const KUCHEN = {
  picknick: { n: 'Picknicktorte', d: 'Rosa Guss, Kirsche obendrauf. Damit fing alles an.' },
  gugel: { n: 'Gugelhupf', d: 'Mit Puderzucker beschneit und einem Loch, durch das man schummeln kann.', rang: 3 },
  donut: { n: 'Donutturm', d: 'Bunte Ringe, wacklig gestapelt.', rang: 7 },
  erdbeer: { n: 'Erdbeertorte', d: 'Mehr Erdbeeren als Teig, genau richtig.', rang: 12 },
  kirsch: { n: 'Schwarzwälder Kirsch', d: 'Sahne, Schokospäne und eine Kirsche für jede Pfote.', rang: 18 },
  regen: { n: 'Regenbogentorte', d: 'Sechs Schichten in sechs Farben.', rang: 25 },
  baum: { n: 'Baumkuchen', d: 'Ring um Ring gebacken, der Biber ist entzückt.', rang: 33 },
  eis: { n: 'Eisbombe', d: 'Schmilzt nicht. Fragt nicht, warum.', rang: 36 },
  hochzeit: { n: 'Hochzeitstorte', d: 'Drei Stockwerke Sahne, ganz oben zwei verliebte Igel.', rang: 40 },
  biene: { n: 'Bienenstich', d: 'Knusprige Mandeln, und die Bienen sind stolz darauf.', med: ['leicht', 12] },
  marmor: { n: 'Marmorkuchen', d: 'Hell und dunkel, friedlich vereint.', med: ['mittel', 12] },
  gold: { n: 'Goldtorte', d: 'Glänzt so, dass sich der Glibber darin spiegelt.', med: ['schwer', 12] },
  kristall: { n: 'Kristalltorte', d: 'Zuckerkristalle aus einem überstandenen Albtraum.', med: ['albtraum', 1] },
  mond: { n: 'Mondtorte', d: 'Leuchtet in der Kuchendämmerung ein kleines bisschen.', med: ['daemmer', 1] },
  krone: { n: 'Kronentorte', d: 'König Wabbel vermisst seine Krone.', erf: ['koenig', 1, 'Besiege König Wabbel.', 'König Wabbel besiegen'] },
  kessel: { n: 'Hexenkesseltorte', d: 'Blubbert noch. Schmeckt nach Waldmeister.', erf: ['misch', 25, 'Entdecke 25 verschiedene Mischungen.', '25 Mischungen'] },
  herz: { n: 'Herztorte', d: 'Zu zweit gebacken, zu zweit verteidigt.', erf: ['duo', 5, 'Gewinnt 5 Spiele zu zweit.', '5 Siege zu zweit'] },
  rate: { n: 'Überraschungstorte', d: 'Niemand weiß, was drin ist. Auch der Bäcker nicht.', erf: ['funde', 36, 'Finde 36 Geheimnisse auf den Karten. Sie ziehen bald ein.', '36 Geheimnisse'] },
  pfann: { n: 'Pfannkuchenstapel', d: 'Mit Butter und viel zu viel Sirup.', preis: 8 },
  kaese: { n: 'Käsekuchen', d: 'Cremig, mit Heidelbeeren.', preis: 8 },
  wackel: { n: 'Wackelpuddingberg', d: 'Mit dem Glibber nicht verwandt. Sagt er.', preis: 10 },
  lebkuch: { n: 'Lebkuchenhaus', d: 'Mit Zuckerguss auf dem Dach.', preis: 12 },
  vulkan: { n: 'Schokovulkan', d: 'Warme Schokolade läuft an den Seiten herunter.', preis: 15 },
  sahne: { n: 'Sahnewolke', d: 'So leicht, dass sie beinahe davonschwebt.', preis: 15 },
};
export const KUCHENL = Object.keys(KUCHEN), START = 'picknick';
/** Skins: einer je Turm, Klasse 10 in der Turmschule oder Goldeicheln */
export const SKINKLASSE = 10, SKINPREIS = 10;
/** Geheimnisse je Karte */
export const FUNDE = 3;
