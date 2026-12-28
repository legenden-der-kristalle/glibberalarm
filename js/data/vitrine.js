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
  rate: { n: 'Überraschungstorte', d: 'Niemand weiß, was drin ist. Auch der Bäcker nicht.', erf: ['funde', 36, 'Finde 36 Geheimnisse auf den Karten.', '36 Geheimnisse'] },
  pfann: { n: 'Pfannkuchenstapel', d: 'Mit Butter und viel zu viel Sirup.', preis: 8 },
  kaese: { n: 'Käsekuchen', d: 'Cremig, mit Heidelbeeren.', preis: 8 },
  wackel: { n: 'Wackelpuddingberg', d: 'Mit dem Glibber nicht verwandt. Sagt er.', preis: 10 },
  lebkuch: { n: 'Lebkuchenhaus', d: 'Mit Zuckerguss auf dem Dach.', preis: 12 },
  vulkan: { n: 'Schokovulkan', d: 'Warme Schokolade läuft an den Seiten herunter.', preis: 15 },
  sahne: { n: 'Sahnewolke', d: 'So leicht, dass sie beinahe davonschwebt.', preis: 15 },
};
export const KUCHENL = Object.keys(KUCHEN), START = 'picknick';
/** Skins: einer je Turm, Klasse 10 in der Turmschule oder Goldeicheln. Gemalt werden sie in js/art/skins.js */
export const SKINS = {
  igel: { n: 'Kaktus', d: 'Sticht wie immer, blüht aber dabei.' },
  baer: { n: 'Eisbär', d: 'Den Schal hat er selbst gestrickt. Sagt er.' },
  stinktier: { n: 'Rosenduft', d: 'Riecht jetzt nach Rosen. Und ein bisschen nach Stinktier.' },
  hoernchen: { n: 'Nussknacker', d: 'In Uniform knackt es sich gleich viel feierlicher.' },
  eule: { n: 'Schneeeule', d: 'Lautlos, scharfsichtig und endlich warm eingepackt.' },
  hase: { n: 'Sommerhase', d: 'Mit Strohhut. Die Schneebälle sind trotzdem kalt.' },
  biber: { n: 'Kapitän', d: 'Jeder Baumstamm ist ein Schiff, man muss nur wollen.' },
  bienen: { n: 'Knusperhaus', d: 'Zuckerguss auf dem Dach, Honig im Keller.' },
  maulwurf: { n: 'Astronaut', d: 'Auf dem Mond gibt es die besten Löcher.' },
  fuchs: { n: 'Polarfuchs', d: 'Im Sternenmantel zaubert es sich wie von selbst.' },
  waschbaer: { n: 'Zeit\u00adreisender', d: 'Kommt aus dem Jahr 1888 und hat alles selbst gelötet.' },
  ente: { n: 'Badeente', d: 'Quietscht nur ganz leise. Die Haube sitzt.' },
  dachs: { n: 'Pirat', d: 'Bumm sagt jetzt Arrr.' },
  hirsch: { n: 'Rubinhirsch', d: 'Funkelt rot wie der Himmel kurz vor der Nacht.' },
  hamster: { n: 'Superheld', d: 'Rettet jeden Tag die Welt. Oder wenigstens den Kuchen.' },
  krake: { n: 'Tiefsee', d: 'Leuchtet da, wo sonst nichts mehr leuchtet.' },
  schaf: { n: 'Zuckerwatte', d: 'Bitte nicht ablecken. Mähtilda merkt das.' },
  pilz: { n: 'Mitternacht', d: 'Um zwölf leuchten seine Punkte wie Sterne.' },
  kaenguru: { n: 'Boxchampion', d: 'Der goldene Gürtel ist echt. Der Rest der Geschichte auch.' },
  spinne: { n: 'Discokugel', d: 'Acht Beine und alle im Takt.' },
  guertel: { n: 'Ritter', d: 'Die Rüstung hatte er schon, jetzt glänzt sie auch.' },
  frosch: { n: 'Pfeilgift\u00adfrosch', d: 'Bunt heißt: Finger weg! Das Wetter bleibt schlecht.' },
  ameise: { n: 'Feuerwehr', d: 'Wer so gerne zündelt, sollte auch löschen können.' },
  chamaeleon: { n: 'Galaxie', d: 'Mimi macht gerade den Sternenhimmel nach.' },
  elster: { n: 'Paradies\u00advogel', d: 'Klunker trägt jetzt selbst, was glitzert.' },
  elefant: { n: 'Rosa Elefant', d: 'Den gibt es wirklich. Und er duscht mit Badekappe.' },
  faultier: { n: 'Schlafanzug', d: 'Mit kleinen Monden drauf. Aufstehen war nie geplant.' },
  aal: { n: 'Neonlicht', d: 'Leuchtet in Pink und Türkis. Die Stromrechnung auch.' },
  garde: { n: 'Musketiere', d: 'Eine für alle, alle für eine Möhre.' },
  lama: { n: 'Regenbogen', d: 'Spuckt immer noch, sieht dabei aber fröhlich aus.' },
  maus: { n: 'Sterneküche', d: 'Drei Sterne am Hut und kein Krümel daneben.' },
  nashorn: { n: 'Dino', d: 'Vor 70 Millionen Jahren war das der letzte Schrei.' },
  kroete: { n: 'Blumenbeet', d: 'Oma Tick gießt jeden Morgen ihren Panzer.' },
  schnappi: { n: 'Sonnenblume', d: 'Dreht sich zur Sonne und schnappt trotzdem zu.' },
};
export const SKINKLASSE = 10, SKINPREIS = 10;
/**
 * Was der Picknick-Pass in welchem Monat bringt, Januar zuerst: Kuchen, Decke, Platzeffekt und Titel als Kennungen (ohne k., d., e. und t. davor).
 * Jedes Jahr kommen dieselben zwölf wieder.
 */
export const MONATE = [
  ['schneekugel', 'flocken', 'flocken', 'frostnase'], ['krapfen', 'schlangen', 'konfetti', 'pappnase'], ['blumentopf', 'krokus', 'blueten', 'gruenepfote'], ['eiernest', 'ostern', 'federn', 'goldei'],
  ['rhabarber', 'klee', 'kaefer', 'gluecksp'], ['melone', 'melone', 'tropfen', 'sonnenpfote'], ['sandburg', 'strand', 'blasen', 'wasserratte'], ['lagerfeuer', 'sterne', 'leuchten', 'nachteule'],
  ['apfel', 'karo', 'laub', 'baeckchen'], ['kuerbis', 'spinnweb', 'geister', 'gespenst'], ['laterne', 'laternen', 'funken', 'licht'], ['tanne', 'tannen', 'sterne', 'zimtstern'],
];
const ARTEN = { kuchen: ['k.', 0], decke: ['d.', 1], effekt: ['e.', 2], titel: ['t.', 3] };
/** Kennung dessen, was es in diesem Monat (2027-01) gibt. art = kuchen, decke, effekt oder titel */
export const ding = (mo, art) => ARTEN[art][0] + MONATE[+mo.slice(5) - 1][ARTEN[art][1]];
/** Geheimnisse je Karte */
export const FUNDE = 3;
