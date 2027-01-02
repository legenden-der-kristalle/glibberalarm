// Kuchen-Vitrine: was es zu sammeln gibt und wofür. Alles reine Optik, nichts davon kennt die Simulation.
// Reihenfolge nie ändern, Neues nur hinten anfügen: Zu zweit gehen Kuchen und Skins als Nummern zur anderen Person (siehe packe in js/app/vitrine.js).

/** rang = ab diesem Rang; med = [Schwierigkeit, auf so vielen Karten]; erf = Erfolg mit Zähler in js/app/vitrine.js, dazu Ziel, Text und Kurzform; preis = Goldeicheln; mo = Monat (1 bis 12), in dem es ihn im Picknick-Pass gibt, danach für PASSPREIS; kap = Fundstück am Ende dieses Kapitels der Geschichte */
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
  herz: { n: 'Herztorte', d: 'Zusammen gebacken, zusammen verteidigt.', erf: ['duo', 5, 'Gewinnt 5 Spiele zusammen.', '5 Siege zusammen'] },
  rate: { n: 'Überraschungstorte', d: 'Niemand weiß, was drin ist. Auch der Bäcker nicht.', erf: ['funde', 36, 'Finde 36 Geheimnisse auf den Karten.', '36 Geheimnisse'] },
  pfann: { n: 'Pfannkuchenstapel', d: 'Mit Butter und viel zu viel Sirup.', preis: 8 },
  kaese: { n: 'Käsekuchen', d: 'Cremig, mit Heidelbeeren.', preis: 8 },
  wackel: { n: 'Wackelpuddingberg', d: 'Mit dem Glibber nicht verwandt. Sagt er.', preis: 10 },
  lebkuch: { n: 'Lebkuchenhaus', d: 'Mit Zuckerguss auf dem Dach.', preis: 12 },
  vulkan: { n: 'Schokovulkan', d: 'Warme Schokolade läuft an den Seiten herunter.', preis: 15 },
  sahne: { n: 'Sahnewolke', d: 'So leicht, dass sie beinahe davonschwebt.', preis: 15 },
  // Kuchen des Monats aus dem Picknick-Pass
  schneekugel: { n: 'Schneekugeltorte', d: 'Einmal schütteln, und im Marzipanwald schneit es.', mo: 1 },
  krapfen: { n: 'Krapfenberg', d: 'In einem davon steckt Senf. Viel Glück.', mo: 2 },
  blumentopf: { n: 'Blumentopf\u00adkuchen', d: 'Die Erde ist aus Schokolade. Bitte nicht gießen.', mo: 3 },
  eiernest: { n: 'Eiernest', d: 'Eines der Eier ist schon geschlüpft.', mo: 4 },
  rhabarber: { n: 'Rhabarber\u00adkuchen', d: 'Sauer macht lustig, Baiser macht glücklich.', mo: 5 },
  melone: { n: 'Melonentorte', d: 'Die Kerne sind aus Schokolade. Spucken ist trotzdem erlaubt.', mo: 6 },
  sandburg: { n: 'Sandburgkuchen', d: 'Hält jeder Welle stand, aber keiner Gabel.', mo: 7 },
  lagerfeuer: { n: 'Lagerfeuertorte', d: 'Die Marshmallows sind gleich so weit.', mo: 8 },
  apfel: { n: 'Apfelkuchen', d: 'Nach Oma Ticks Rezept, mit einer Prise zu viel Zimt.', mo: 9 },
  kuerbis: { n: 'Kürbistorte', d: 'Grinst auch dann noch, wenn die Gabel kommt.', mo: 10 },
  laterne: { n: 'Laternentorte', d: 'Ich geh mit meiner Torte, und meine Torte mit mir.', mo: 11 },
  tanne: { n: 'Tannenbaumtorte', d: 'Nadelt nicht, krümelt nur.', mo: 12 },
  // Fundstücke aus der Geschichte
  karamell: { n: 'Salzkaramell\u00adtorte', d: 'Mit einer Prise Meer. Kuddel hat heimlich acht Prisen genommen.', kap: 4 },
  zuckerstadt: { n: 'Zuckerstadttorte', d: 'Jedes Haus ist bewohnt, bis jemand hineinbeißt.', kap: 6 },
  mondfest: { n: 'Mondfesttorte', d: 'Zehn Zutaten, und die letzte heißt: alle.', kap: 10 },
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
  katze: { n: 'Stiefelkatze', d: 'Rote Stiefel, großer Hut und keine Lust auf Märchen.' },
  ziege: { n: 'Almkönigin', d: 'Den Blumenkranz hat sie noch nicht aufgegessen. Noch nicht.' },
};
export const SKINKLASSE = 10, SKINPREIS = 10;
/** Picknickdecken, Platzeffekte und Titel: die erste Sorte gehört allen, die übrigen gibt es im Picknick-Pass (mo = Monat). Decken und Titel gehen zu zweit als Nummern zur anderen Person, also auch hier: nur hinten anfügen */
export const DECKEN = {
  rot: { n: 'Rot-weiß kariert', d: 'Der Klassiker. Passt zu jedem Kuchen.' },
  flocken: { n: 'Schneeflocken', d: 'Kühlt den Kuchen von unten.', mo: 1 },
  schlangen: { n: 'Luftschlangen', d: 'Räumt nach der Feier niemand weg.', mo: 2 },
  krokus: { n: 'Krokuswiese', d: 'Hier hat der Frühling schon angefangen.', mo: 3 },
  ostern: { n: 'Ostereier', d: 'Endlich ein Versteck, das jeder findet.', mo: 4 },
  klee: { n: 'Kleeblätter', d: 'Irgendwo ist ein vierblättriges dabei.', mo: 5 },
  melone: { n: 'Melonen\u00adscheiben', d: 'Sieht saftig aus, ist aber nur Stoff.', mo: 6 },
  strand: { n: 'Strandtuch', d: 'Der Sand ist schon drin.', mo: 7 },
  sterne: { n: 'Sternenhimmel', d: 'Zum Draufliegen und Hochschauen zugleich.', mo: 8 },
  karo: { n: 'Karo mit Äpfeln', d: 'Fällt nicht weit vom Stamm.', mo: 9 },
  spinnweb: { n: 'Spinnweben', d: 'Gehäkelt von jemandem mit acht Händen.', mo: 10 },
  laternen: { n: 'Laternen', d: 'Leuchtet dem Kuchen heim.', mo: 11 },
  tannen: { n: 'Tannen und Sterne', d: 'Ein ganzer Winterwald zum Zusammenfalten.', mo: 12 },
  alm: { n: 'Almwiese', d: 'Die Kühe darauf sind gestickt. Zenzi hat trotzdem schon probiert.', kap: 2 },
  eisblumen: { n: 'Eisblumen', d: 'Am Gletscher gepflückt, sie welken nie.', kap: 7 },
};
export const EFFEKTE = {
  klecks: { n: 'Glibberspritzer', d: 'So platzt ein Glibber von Natur aus.' },
  flocken: { n: 'Flocken', d: 'Bei jedem Platzen schneit es ein bisschen.', mo: 1 },
  konfetti: { n: 'Konfetti', d: 'Jeder Treffer eine kleine Feier.', mo: 2 },
  blueten: { n: 'Blütenblätter', d: 'Aus Glibber wird Frühling.', mo: 3 },
  federn: { n: 'Federn', d: 'Wie eine Kissenschlacht, nur klebriger.', mo: 4 },
  kaefer: { n: 'Marienkäfer', d: 'Kleine Glücksbringer krabbeln davon.', mo: 5 },
  tropfen: { n: 'Wassertropfen', d: 'Erfrischt die ganze Wiese.', mo: 6 },
  blasen: { n: 'Seifenblasen', d: 'Steigen auf und lassen nur Glanz zurück.', mo: 7 },
  leuchten: { n: 'Glühwürmchen', d: 'Für einen Augenblick wird es hell.', mo: 8 },
  laub: { n: 'Buntes Laub', d: 'Raschelt, wenn man genau hinhört.', mo: 9 },
  geister: { n: 'Kleine Geister', d: 'Buh! Und schon sind sie weg.', mo: 10 },
  funken: { n: 'Funken', d: 'Knistert und verglimmt.', mo: 11 },
  sterne: { n: 'Sterne', d: 'Bei jedem darf man sich etwas wünschen.', mo: 12 },
  kakao: { n: 'Marshmallow-Kakao', d: 'Erst die Bohnen, dann die weichen Würfel. Warm wird einem auch.', kap: 5 },
  honig: { n: 'Mondhonig', d: 'Goldene Tropfen, die im Dunkeln nachleuchten.', kap: 9 },
};
export const TITEL = {
  rang: { n: 'Titel nach Rang', d: 'Wächst mit deinem Rang mit.' },
  frostnase: { n: 'Frostnase', d: 'Für alle, die auch bei Schnee picknicken.', mo: 1 },
  pappnase: { n: 'Pappnase', d: 'Mit Stolz getragen und mit Gummiband.', mo: 2 },
  gruenepfote: { n: 'Grüne Pfote', d: 'Bei dir wächst einfach alles.', mo: 3 },
  goldei: { n: 'Goldenes Ei', d: 'Das hat niemand sonst gefunden.', mo: 4 },
  gluecksp: { n: 'Glückspfote', d: 'Wo du hintrittst, wächst Klee.', mo: 5 },
  sonnenpfote: { n: 'Sonnenpfote', d: 'Immer auf der hellen Seite der Decke.', mo: 6 },
  wasserratte: { n: 'Wasserratte', d: 'Als Erste drin, als Letzte draußen.', mo: 7 },
  nachteule: { n: 'Nachteule', d: 'Nur noch eine Runde. Wirklich.', mo: 8 },
  baeckchen: { n: 'Apfelbäckchen', d: 'Frische Luft und ganz viel Apfelkuchen.', mo: 9 },
  gespenst: { n: 'Schreckgespenst', d: 'Buh. Hat es geklappt?', mo: 10 },
  licht: { n: 'Laternenlicht', d: 'Du leuchtest den anderen voran.', mo: 11 },
  zimtstern: { n: 'Zimtstern', d: 'Süß, würzig und immer zu früh aufgegessen.', mo: 12 },
  mehl: { n: 'Mehlnase', d: 'Zehn Säcke getragen, einen davon im Gesicht.', kap: 1 },
  nuss: { n: 'Nusswächter', d: 'Die geheime Nuss ist immer noch geheim. Dank dir.', kap: 3 },
  leser: { n: 'Leseratte', d: 'Kennt die fehlende Seite und alle anderen auch.', kap: 8 },
};
/** Was man im Pass verpasst hat, kostet ab dem Folgemonat so viele Goldeicheln. Nach dem ersten Buchstaben der Kennung */
export const PASSPREIS = { k: 20, d: 10, e: 10, t: 5 };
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
