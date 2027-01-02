// Geheimnisse: auf jeder Karte drei versteckte Dinge zum Antippen. Reine Zier, die Simulation weiß nichts davon.
// Jedes sitzt an einem Hindernis der Karte (b = Nummer in MAPS[k].block), darum steht dort nie ein Turm:
//   x, y = Abstand vom Hindernis im Bild (nach rechts, zur Kamera hin); bei Wasser und Lava als Anteil der Halbachsen. h = Höhe über dem Boden, s = Größe
//   v = -1 spiegelt das Bild. w = Klang, m = Bewegung (js/gfx/geheim.js), t = Teilchen (BIT in js/art/fx-art.js)
// Bilder: js/art/geheim.js unter <Karte>.<0 bis 2>. Kennung im Fortschritt (p.fund) ebenso.
import { MAP_ORDER } from './maps.js';

const G = (n, d, b, x, y, m, w, t, o) => ({ n, d, b, x, y, m, w, t, h: 0, s: 0.84, v: 1, ...o });
export const GEHEIMES = {
  wiese: [
    G('Schnecke Schneckerl', 'Hat es nicht eilig und ihr Haus immer dabei.', 2, 20, 12, 'wackel', 'schluck', 'blatt'),
    G('Goldfisch Goldie', 'Da blitzt etwas im kleinen Teich.', 3, 0.1, 0.25, 'sprung', 'schluck', 'wasser'),
    G('Specht Klopfi', 'Klopft an, macht aber nie die Tür auf.', 4, -38, 38, 'picken', 'klopf', 'span', { h: 14 }),
  ],
  garten: [
    G('Regenwurm Ringel', 'Lockert die Erde zwischen dem Gemüse.', 0, 30, 34, 'auf', 'schluck', 'erde'),
    G('Marien­käfer Pünktchen', 'Rot mit Punkten, gleich neben der größten Blüte.', 9, -26, 14, 'flug', 'summ', 'herz', { s: 0.7 }),
    G('Gieß­kanne', 'Hier hat jemand sein Werkzeug vergessen. Die Blumen freut es.', 1, 42, 20, 'kippen', 'spritz', 'wasser'),
  ],
  teich: [
    G('Frosch Quakfred', 'Sitzt auf dem Blatt und singt für sein Leben gern.', 0, 0.42, 0.45, 'huepf', 'quak', 'wasser'),
    G('Gummi­stiefel', 'Ganz links im Teich hat jemand nasse Füße bekommen.', 0, -0.62, 0.2, 'kippen', 'spritz', 'wasser'),
    G('Eisvogel Azur', 'Blau und blitzschnell. Ruht sich auf einem Stein aus.', 3, 6, 4, 'flug', 'zwitscher', 'feder2', { h: 24 }),
  ],
  hof: [
    G('Küken Piepsi', 'Etwas Gelbes im Gelben: Schau im Heu nach.', 3, -28, 20, 'huepf', 'piep', 'feder1', { s: 0.72 }),
    G('Kälbchen Liesl', 'Lugt hinter der Scheune hervor.', 0, -64, 8, 'huepf', 'muh', 'herz'),
    G('Ferkel Suhli', 'Baden macht erst richtig Spaß, wenn man danach schmutziger ist.', 4, 0.35, 0.3, 'wackel', 'grunz', 'erde'),
  ],
  tulpe: [
    G('Tulpen­elfe Fee', 'Eine Tulpe hat heute Morgen gegähnt.', 1, 24, 10, 'auf', 'kicher', 'sterne'),
    G('Käselaib', 'Rund, gelb und neben der Mühle abgestellt.', 0, 34, 20, 'roll', 'stamm', 'kruemel', { s: 0.8 }),
    G('Storch Adebar', 'Steht auf langen Beinen im Wasser und wartet aufs Mittagessen.', 3, -0.35, -0.2, 'wackel', 'klapper', 'feder1'),
  ],
  lager: [
    G('Marsh­mallow', 'Am Feuer wird es ihm warm ums Herz.', 1, 40, 26, 'wackel', 'brutzel', 'funke'),
    G('Gitarre', 'Ohne sie wäre es am Wohnwagen viel zu still.', 3, 58, 22, 'wackel', 'saite', 'note1'),
    G('Glas voll Glüh­würmchen', 'Leuchtet, wenn man es anstupst. Steht unter einem Baum.', 10, 32, 26, 'zitter', 'magie', 'funke', { s: 0.72 }),
  ],
  herbst: [
    G('Kastanien­männchen Kasimir', 'Zahnstocher, zwei Kastanien und ein bisschen Glück.', 5, -32, 20, 'huepf', 'klopf', 'herbst0', { s: 0.76 }),
    G('Papier­drachen', 'Der Wind hat ihn an einen Baum gesetzt.', 1, -42, 16, 'flug', 'wurf', 'herbst1', { h: 16, s: 0.72 }),
    G('Regen­schirm', 'Es sieht nach Regen aus. Zum Glück lehnt hier etwas.', 2, 30, 12, 'gross', 'wurf', 'wasser'),
  ],
  spiel: [
    G('Spring­teufel', 'In dieser Kiste wartet jemand auf seinen großen Auftritt.', 1, -44, 26, 'huepf', 'sprungfeder', 'konf1', { s: 0.74 }),
    G('Aufzieh­krokodil', 'Der Schlüssel steckt noch in seinem Rücken.', 0, 36, 20, 'lauf', 'ticken', 'zahnr', { s: 0.76 }),
    G('Xylophon', 'Sechs Farben, sechs Töne.', 3, -34, 16, 'zitter', 'xylo', 'note0', { s: 0.74 }),
  ],
  oase: [
    G('Wunder­lampe', 'Einmal reiben, bitte. Liegt unter einer Palme.', 3, -32, 16, 'zitter', 'zauber', 'sterne', { s: 0.8 }),
    G('Mumie Wickelheim', 'Wohnt seit viertausend Jahren in der Pyramide.', 1, 52, 26, 'auf', 'huhu', 'faden'),
    G('Eidechse Siesta', 'Ein Stein, die Sonne und eine sehr coole Brille.', 8, 2, 26, 'lauf', 'pfiff', 'erde', { h: 14, s: 0.7 }),
  ],
  kirsch: [
    G('Koi Kohaku', 'Weiß und rot unter den Seerosen.', 0, -0.2, 0.35, 'sprung', 'schluck', 'wasser'),
    G('Papier­kranich', 'Tausend davon bringen Glück. Einer sitzt im Baum.', 1, 40, 22, 'flug', 'wurf', 'bluete', { h: 12, s: 0.72 }),
    G('Winke­katze', 'Winkt den ganzen Tag, gleich neben der Laterne.', 2, 21, 8, 'winken', 'pling', 'muenze', { s: 0.74 }),
  ],
  bahn: [
    G('Vergessener Koffer', 'Sein Zug ist längst weg. Er wartet noch am Bahnhof.', 0, 60, 26, 'zitter', 'klapper', 'konf0', { s: 0.76 }),
    G('Taube Schaffner', 'Kontrolliert am Signal die Fahrkarten.', 2, 20, 8, 'flug', 'gurr', 'feder1', { h: 0, s: 0.74 }),
    G('Kohlenkobold Ruß', 'Zwischen all der Kohle hat eine zwei Augen.', 4, 44, 20, 'huepf', 'kicher', 'funke', { s: 0.7 }),
  ],
  kuerbis: [
    G('Krähe Krax', 'Eigentlich soll die Vogelscheuche sie vertreiben.', 4, 0, 12, 'flug', 'kraeh', 'feder2', { h: 52, s: 0.76 }),
    G('Maiskolben Knister', 'Wird es ihm zu heiß, gibt es Kinosnacks.', 0, -30, 14, 'huepf', 'plopp', 'sahne', { s: 0.76 }),
    G('Apfelwurm Kasper', 'In diesem Apfel ist noch eine Wohnung belegt.', 7, 24, 22, 'wackel', 'schluck', 'blatt', { s: 0.7 }),
  ],
  heft: [
    G('Strich­männchen Krakel', 'Sein Erfinder war vier und sehr stolz auf ihn.', 2, 36, 16, 'huepf', 'kicher', 'konf0', { s: 0.8 }),
    G('Bleistift­stummel Stummel', 'Klein geworden vom vielen Malen.', 1, -52, 24, 'kippen', 'graben', 'herz', { s: 0.78 }),
    G('Tinten­klecks Blaubert', 'Ein Missgeschick mit Augen, gleich neben dem Farbtopf.', 0, 46, 24, 'gross', 'klecks', 'farbe2', { s: 0.78 }),
  ],
  savanne: [
    G('Erd­männchen Wachsam', 'Einer passt immer auf. Heute am Termitenhügel.', 10, 25, 10, 'auf', 'quiek', 'erde', { s: 0.76 }),
    G('Fluss­pferd Hippolyt', 'Zwei Ohren im Wasserloch gehören zu sehr viel mehr.', 6, 0.15, 0.1, 'auf', 'schnarch', 'wasser'),
    G('Vogel Strauß Emil', 'Wenn ich euch nicht sehe, seht ihr mich auch nicht.', 13, 24, 14, 'huepf', 'klapper', 'feder1', { s: 0.8 }),
  ],
  rummel: [
    G('Zucker­watte', 'Rosa, klebrig und am Zelt vergessen.', 0, 46, 24, 'gross', 'plopp', 'herz', { s: 0.78 }),
    G('Clown Pippo', 'Hinter dem blauen Zelt wird noch geschminkt.', 1, -46, 24, 'huepf', 'hupe', 'konf2', { s: 0.78 }),
    G('Dosen­pyramide', 'Drei Würfe frei. Oder ein Finger.', 3, -34, 34, 'zitter', 'klapper', 'sterne', { s: 0.76 }),
  ],
  dino: [
    G('Dino-Baby Rexi', 'Eines der Eier hat Hunger.', 2, 34, 22, 'huepf', 'quiek', 'schale', { s: 0.76 }),
    G('Höhlen­malerei', 'Das Mammut ist seit zehntausend Jahren nicht gealtert.', 11, 24, 14, 'wackel', 'trommel', 'erde', { s: 0.8 }),
    G('See­ungeheuer Nessi', 'Alle haben sie gesehen, keiner hat ein scharfes Foto.', 1, -0.3, 0.1, 'auf', 'blubb', 'wasser'),
  ],
  strand: [
    G('Krebs Kneif', 'Geht grundsätzlich nur seitwärts, am liebsten um den Stein herum.', 2, 26, 12, 'lauf', 'klapper', 'wasser', { s: 0.76 }),
    G('Flaschen­post', 'Post von weit her treibt im großen Meer.', 0, 0.5, -0.2, 'kippen', 'blubb', 'wasser'),
    G('Sandburg', 'Hält genau bis zur nächsten Flut. Sie steht unter einer Palme.', 6, -34, 14, 'zitter', 'geschenk', 'erde', { s: 0.8 }),
  ],
  tisch: [
    G('Pfeffer­streuer Hatschi', 'Er selbst hat am meisten darunter zu leiden.', 1, -42, 18, 'zitter', 'hatschi', 'erde', { s: 0.8 }),
    G('Marmeladen­glas', 'Erdbeere. Der Deckel klemmt, bis er es nicht mehr tut.', 2, 38, 18, 'huepf', 'plopp', 'kirsche', { s: 0.76 }),
    G('Drei Zucker­würfel', 'Drei Freunde neben dem Kakao, einer davon ganz oben.', 0, 48, 20, 'zitter', 'xylo', 'sterne', { s: 0.76 }),
  ],
  bad: [
    G('U-Boot Käpt’n Blubb', 'Alle Mann auf Sehrohrtiefe! Irgendwo vor der Wanne.', 0, 62, 34, 'auf', 'pieps', 'schaumb', { s: 0.8 }),
    G('Seifen­blase', 'Bitte nicht … Na gut, ein Mal.', 4, -42, 16, 'gross', 'plopp', 'blase', { h: 16, s: 0.7 }),
    G('Zahnpasta­tube', 'Zweimal täglich, drei Minuten. Sie liegt am Zahnputzbecher.', 6, 38, 22, 'kippen', 'schluck', 'schaumb', { s: 0.74 }),
  ],
  keks: [
    G('Lebkuchen­mann Knusper', 'Läuft weg, bevor er geknabbert wird.', 0, 34, 16, 'lauf', 'kicher', 'kruemel', { s: 0.76 }),
    G('Gummi­bärchen', 'Rot, weich und kaum zu übersehen, wenn man am Lolli nachschaut.', 5, 20, 8, 'gross', 'sprungfeder', 'herz', { s: 0.68 }),
    G('Lakritz­schnecke Lakra', 'Eine Schnecke, die man rollen kann. Wohnt an der großen Zuckertanne.', 9, 34, 16, 'wackel', 'schluck', 'streusel1', { s: 0.78 }),
  ],
  bambus: [
    G('Tanzdrache', 'Übt hinter der Pagode für das Neujahrsfest.', 0, 50, 14, 'huepf', 'trommel', 'konf1', { s: 0.84 }),
    G('Teekanne Oolong', 'Pfeift, sobald sie fertig ist. Der Panda hört es zuerst.', 1, -32, 16, 'zitter', 'pfiff', 'dampf', { s: 0.74 }),
    G('Glückskeks', 'Darin steht: Du wirst heute etwas finden.', 3, 27, 16, 'huepf', 'geschenk', 'sterne', { s: 0.7 }),
  ],
  schnee: [
    G('Pinguin Frackl', 'Hat sich vom Südpol verlaufen und rutscht am Eis entlang.', 3, 0.35, 0.35, 'rutschen', 'quak', 'flocke', { s: 0.8 }),
    G('Yeti Zottel', 'Gibt es nicht. Steht aber hinter einer Tanne.', 4, -38, 2, 'huepf', 'bruellen', 'flocke', { s: 0.9 }),
    G('Murmel­tier Dösbert', 'Hält Winterschlaf. Bitte leise antippen.', 9, -36, 20, 'auf', 'pfiff', 'flocke', { s: 0.74 }),
  ],
  burg: [
    G('Frosch­könig Ferdinand', 'Wartet am Brunnen auf eine goldene Kugel.', 2, 30, 16, 'huepf', 'quak', 'herz', { s: 0.74 }),
    G('Drachen­kind Glut', 'Die Ritter suchen es überall, nur nicht hinter dem Turm.', 1, 44, 10, 'huepf', 'feuer', 'funke', { s: 0.82 }),
    G('Schwert im Stein', 'Steckt schon ewig fest. Vielleicht bist du es ja.', 12, 22, 10, 'zitter', 'zauber', 'sterne', { s: 0.8 }),
  ],
  wolken: [
    G('Topf voll Gold', 'Er steht, wo er immer steht: am Regenbogen. Der ist hier nur besonders lang.', 3, 28, 12, 'zitter', 'muenzen', 'muenze', { s: 0.76 }),
    G('Regen­wölkchen Grummel', 'Hat heute schlechte Laune und eine sehr große Schwester.', 1, 50, 24, 'zitter', 'donner', 'wasser', { h: 6, s: 0.78 }),
    G('Morgen­sonne Sonja', 'Fünf Minuten noch. Schläft hinter einer Wolke.', 0, -48, 18, 'gross', 'gaehn', 'sterne', { h: 8, s: 0.78 }),
  ],
  markt: [
    G('Nuss­knacker Karl', 'Steht stramm neben der Bude und kaut auf harten Nüssen.', 3, 32, 14, 'zitter', 'klapper', 'schale', { s: 0.8 }),
    G('Wichtel Tuschel', 'Eine rote Mütze lugt hinter dem großen Baum hervor.', 0, -46, 12, 'auf', 'kicher', 'sterne', { s: 0.78 }),
    G('Geschenk', 'Vom Schlitten gefallen. Nur mal kurz hineinschauen!', 4, -36, 16, 'huepf', 'geschenk', 'konf3', { s: 0.74 }),
  ],
  musik: [
    G('Klavier­taste C', 'Im großen Flügel fehlt eine. Sie macht gerade Pause.', 0, -76, 34, 'druck', 'klavier', 'note0', { s: 0.82 }),
    G('Triangel', 'Drei Ecken, ein Ton. Lehnt an einer Trommel.', 5, -46, 22, 'pendel', 'triangel', 'note1', { s: 0.76 }),
    G('Noten­männchen Achtel', 'Springt bei jedem Takt aus der Reihe, am liebsten neben der Geige.', 2, 36, 14, 'huepf', 'saite', 'note2', { s: 0.78 }),
  ],
  grotte: [
    G('Grotten­olm Olga', 'Rosa, scheu und immer im Wasser.', 0, -0.25, 0.3, 'wackel', 'blubb', 'wasser', { s: 0.8 }),
    G('Fleder­maus Flatter', 'Hängt gern ab, am liebsten kopfüber unter einem Pilzhut.', 3, -38, 16, 'flug', 'quiek', 'spore', { h: 16, s: 0.74 }),
    G('Leucht­kristall', 'Dunkel, bis man ihn berührt. Wächst an einem Stein.', 1, 32, 16, 'zitter', 'magie', 'glanz', { s: 0.8 }),
  ],
  spuk: [
    G('Gespenst Buhu', 'Hat mehr Angst vor dir als du vor ihm. Wohnt im Spukhaus.', 0, 56, 14, 'auf', 'huhu', 'glanz', { s: 0.84 }),
    G('Hexen­hut', 'Darunter schnurrt etwas.', 11, -24, 10, 'huepf', 'miau', 'sterne', { s: 0.78 }),
    G('Gerippe Klapperklaus', 'Nur Haut und Knochen, und die Haut ist auch schon weg.', 6, 30, 8, 'zitter', 'klapper', 'glanz', { s: 0.8 }),
  ],
  riff: [
    G('Kugel­fisch Pummel', 'Macht sich gern wichtig. Schwimmt vor einer Koralle.', 2, -26, 18, 'gross', 'blubb', 'blase', { h: 8, s: 0.76 }),
    G('Seepferd­chen Galopp', 'Das einzige Pferd, das keine Hufe braucht.', 8, 28, 10, 'huepf', 'pling', 'blase', { h: 6, s: 0.76 }),
    G('Schatz­truhe', 'Kapitän Blubbers Rente. Sie liegt bei einem Stein.', 6, 30, 12, 'zitter', 'muenzen', 'muenze', { s: 0.76 }),
  ],
  dach: [
    G('Schwalben­nest', 'Zwei hungrige Mäuler unter der Dachgaube.', 0, 44, 20, 'huepf', 'piep', 'feder1', { s: 0.74 }),
    G('Schornstein­feger Ruprecht', 'Wer ihn antippt, hat den ganzen Tag Glück.', 5, 34, 12, 'auf', 'pfiff', 'glanz', { s: 0.82 }),
    G('Wetter­hahn Bö', 'Weiß immer, woher der Wind weht. Kräht trotzdem.', 3, -4, 22, 'dreh', 'kikeriki', 'feder1', { h: 64, s: 0.72 }),
  ],
  vulkan: [
    G('Feuer­salamander Funke', 'Sonnt sich auf dem Stein, wo es am heißesten ist.', 2, 6, 36, 'lauf', 'feuer', 'funke', { h: 10, s: 0.78 }),
    G('Karamell­bonbon Heinz', 'Schwimmring, Sonnenbrille, fünfhundert Grad: Urlaub.', 1, 0.25, 0.2, 'kippen', 'blubb', 'tropfen', { s: 0.84 }),
    G('Brause­stein', 'Innen bunt, und auf der Zunge prickelt er.', 6, -42, 22, 'zitter', 'knister', 'konf0', { s: 0.78 }),
  ],
  uhr: [
    G('Kuckuck Pünktlich', 'Kommt immer zur vollen Stunde. Und wenn man anklopft.', 0, 52, 18, 'zitter', 'kuckuck', 'feder1', { s: 0.82 }),
    G('Aufzieh­schlüssel', 'Ohne ihn bliebe hier alles stehen.', 1, 48, 20, 'dreh', 'ticken', 'zahnr', { s: 0.76 }),
    G('Öl­kännchen Tropf', 'Gegen das Quietschen. Steht neben einem Zahnrad.', 4, -40, 18, 'kippen', 'blubb', 'tropfen', { s: 0.76 }),
  ],
  mond: [
    G('Mond­kalb Selene', 'Muh im Weltraum hört man nicht. Fast nicht.', 0, 0, 8, 'auf', 'muh', 'sterne', { s: 0.8 }),
    G('Käse­flagge', 'Ein kleiner Schritt für eine Maus. Sie weht neben einem Stein.', 9, -26, 6, 'wackel', 'wurf', 'sterne', { s: 0.8 }),
    G('Mondauto', 'Parkt seit Jahren an der Rakete. Ohne Parkschein.', 2, 42, 18, 'lauf', 'pieps', 'glanz', { s: 0.8 }),
  ],
  ufo: [
    G('Außer­irdischer Zork', 'Kommt in Frieden und versteckt sich hinter einem Planeten.', 1, -50, 8, 'auf', 'hypno', 'glanz', { s: 0.82 }),
    G('Satellit Sputnikolaus', 'Piep, piep, piep. Schwebt neben der großen Schüssel.', 4, 42, 10, 'pendel', 'pieps', 'glanz', { h: 14, s: 0.74 }),
    G('Roboter­hund Bello 3000', 'Apportiert Schrauben, wenn man ihn lässt.', 9, 38, 14, 'huepf', 'wuff', 'zahnr', { s: 0.78 }),
  ],
  tempel: [
    G('Äffchen Coco', 'Turnt an einem Baumstamm und klaut Bananen.', 7, 34, 10, 'huepf', 'affe', 'blatt', { s: 0.8 }),
    G('Goldene Götter­figur', 'Die Säule daneben ist nur halb so wertvoll. Bitte nicht mitnehmen.', 17, 22, 10, 'zitter', 'gong', 'glanz', { s: 0.76 }),
    G('Tukan Tuck', 'Der Schnabel ist größer als sein Mut. Sitzt auf einem Totempfahl.', 11, 0, 24, 'flug', 'kraeh', 'feder2', { h: 66, s: 0.72 }),
  ],
  labor: [
    G('Glibber­chen im Glas', 'Versuch Nummer 7 möchte mitspielen.', 0, 52, 26, 'huepf', 'schluck', 'saft', { s: 0.78 }),
    G('Plasma­kugel', 'Nicht anfassen! Außer heute.', 7, 40, 16, 'zitter', 'knister', 'glanz', { s: 0.76 }),
    G('Drei Reagenz­gläser', 'Rot, blau, gelb. Nur zusammen gefährlich.', 5, -46, 18, 'zitter', 'bumm', 'konf1', { s: 0.78 }),
  ],
  baustelle: [
    G('Maulwurf Buddel', 'Der Chef hier. Hat unter dem Kran die besten Tunnel gegraben.', 0, 42, 34, 'auf', 'quiek', 'erde', { s: 0.8 }),
    G('Pausen­brot', 'Neben dem Büro ist gerade Mittag. Bitte einmal abbeißen.', 3, -52, 30, 'huepf', 'plopp', 'kruemel', { s: 0.76 }),
    G('Biene mit Bauhelm', 'Sicherheit geht vor, auch beim Rohrestapeln.', 6, -4, 30, 'flug', 'summ', 'sterne', { h: 14, s: 0.74 }),
  ],
  pirat: [
    G('Papagei Rumkugel', 'Hält vom hohen Fels aus Ausschau und plappert alles nach.', 1, 46, 34, 'flug', 'kraeh', 'feder2', { h: 12, s: 0.8 }),
    G('Krabbe Klaus', 'Bewacht den Anker und zwickt nur aus Versehen.', 6, 34, 20, 'wackel', 'klapper', 'wasser', { s: 0.78 }),
    G('Kleine Seejungfrau', 'In der rechten Bucht singt jemand. Hörst du es?', 5, -0.3, 0.1, 'sprung', 'triangel', 'note1', { s: 0.82 }),
  ],
  stadion: [
    G('Schnecke mit Startnummer', 'Übt für den großen Lauf. Seit Montag. Schau bei den Hürden.', 3, 40, 26, 'huepf', 'kicher', 'konf0', { s: 0.8 }),
    G('Goldene Medaille', 'Die hat jemand hinter dem linken Tor verloren.', 5, -44, 22, 'zitter', 'pling', 'glanz', { s: 0.76 }),
    G('Tröte', 'Unter der Anzeigetafel wird gejubelt. Einmal kräftig pusten!', 1, 50, 18, 'kippen', 'pfiff', 'konf1', { s: 0.78 }),
  ],
  muehle: [
    G('Müller­maus Mehlinda', 'Zählt die Säcke unter der großen Mühle. Einer fehlt immer.', 0, 62, 42, 'huepf', 'piep', 'sahne'),
    G('Vogel­scheuche Strohbert', 'Hat Angst vor Vögeln und hofft, dass es keiner merkt.', 5, 44, 24, 'winken', 'kraeh', 'span'),
    G('Feldhase Löffel', 'Aus dem rechten Strohballen gucken zwei Ohren.', 4, -46, 26, 'auf', 'schluck', 'kruemel', { s: 0.78 }),
  ],
  alm: [
    G('Hütehund Bella', 'Passt auf die Kühe auf. Und auf die Wurst an der Hütte.', 0, -70, 34, 'huepf', 'wuff', 'herz'),
    G('Alphorn', 'Neben der oberen Hütte. Man hört es drei Täler weit.', 4, 52, 20, 'gross', 'hupe', 'note0', { s: 0.8 }),
    G('Steinbock Gipfelfritz', 'Steht auf dem Felsen ganz rechts und sieht alles.', 6, 2, 2, 'huepf', 'klopf', 'span', { h: 26, s: 0.8 }),
  ],
  nuss: [
    G('Nuss­schalen­boot', 'Ein kleines Schiff auf dem kleinsten Teich im Wald.', 4, 0.2, 0.3, 'wackel', 'spritz', 'wasser', { s: 0.76 }),
    G('Siebenschläfer Sieben', 'Schläft neben der rechten Riesennuss. Bitte nicht wecken.', 2, -34, 26, 'auf', 'schnarch', 'herbst0', { s: 0.8 }),
    G('Verges­sene Nuss', 'Unten rechts steht ein Schild. Wer hat hier gegraben?', 8, -38, 24, 'zitter', 'graben', 'erde', { s: 0.8 }),
  ],
  leucht: [
    G('Seehund Robbi', 'Im linken Wasser übt einer Kunststücke.', 1, 0.5, 0.42, 'sprung', 'gurr', 'wasser'),
    G('Möwe Kreischa', 'Wartet auf dem Stein, dass jemand Pommes fallen lässt.', 6, 2, 2, 'flug', 'zwitscher', 'feder2', { h: 28 }),
    G('Laterne des Wärters', 'Steht am Fuß des Turms, falls das große Licht ausgeht.', 0, -60, 34, 'zitter', 'pling', 'funke', { s: 0.78 }),
  ],
  kakao: [
    G('Kolibri Flirri', 'Schwirrt um den Kakaobaum unten rechts.', 7, -46, 22, 'flug', 'summ', 'bluete', { h: 8, s: 0.8 }),
    G('Tasse mit Schnurr­bart', 'Da hat jemand zu hastig getrunken. Schau links unten.', 3, 46, 22, 'kippen', 'schluck', 'dampf', { s: 0.8 }),
    G('Goldene Kakao­bohne', 'Die erste von allen. Sie liegt beim Felsen links unten.', 6, 42, 22, 'dreh', 'muenzen', 'glanz', { s: 0.8 }),
  ],
  konditor: [
    G('Spritz­beutel Sahni', 'Macht Tupfen, wo er geht und steht.', 4, -46, 26, 'druck', 'klecks', 'sahne', { s: 0.8 }),
    G('Ameise Emsi', 'Trägt ein Stück Torte, das viel größer ist als sie.', 1, 58, 30, 'lauf', 'kicher', 'kruemel', { s: 0.8 }),
    G('Schnee­besen Quirli', 'Beim rechten Tortenhaus wird noch gerührt.', 3, 50, 28, 'dreh', 'klapper', 'sahne', { s: 0.82 }),
  ],
  eissee: [
    G('Schlitt­schuhe', 'Zwei rote Stiefel warten unter einer Tanne in der Mitte.', 10, 42, 16, 'rutschen', 'triangel', 'flocke', { s: 0.82 }),
    G('Fisch im Eiswürfel', 'Neben dem Iglu. Ihm ist gar nicht kalt, sagt er.', 0, 76, 40, 'zitter', 'pling', 'flocke', { s: 0.78 }),
    G('Eisbärchen Flöckchen', 'Winkt von ganz links unten. Der Schal ist selbst gestrickt.', 13, 42, 10, 'winken', 'quiek', 'herz', { s: 0.82 }),
  ],
  buch: [
    G('Bücherwurm Balduin', 'Hat sich durch alle Bände gelesen. Und gefressen.', 6, 66, 24, 'auf', 'kicher', 'span'),
    G('Leise-Schild', 'Psst! Steht beim rechten Regal und wird oft übersehen.', 1, -52, 44, 'wackel', 'hatschi', 'note1', { s: 0.82 }),
    G('Tinten­fass Klecksel', 'Neben dem rechten Bücherturm wird noch geschrieben.', 3, 46, 26, 'druck', 'klecks', 'farbe2', { s: 0.82 }),
  ],
  wabe: [
    G('Leucht­käfer Lumi', 'Das kleine Licht rechts unten ist kein Stern.', 11, -52, 20, 'flug', 'zauber', 'spore', { h: 6, s: 0.82 }),
    G('Mondhase Silber', 'Rührt den Honig, damit er nicht einschläft. Der Honig.', 7, 54, 30, 'huepf', 'magie', 'sterne', { s: 0.82 }),
    G('Fernrohr', 'Links unten kann man den Mond zählen. Es ist einer.', 6, 58, 28, 'gross', 'stamm', 'sterne', { s: 0.82 }),
  ],
  mondteich: [
    G('Kaulquappe Blubbine', 'Möchte später einmal Königin werden. Oder Frosch.', 0, 0.62, 0.36, 'sprung', 'blubb', 'wasser', { s: 0.82 }),
    G('Wabbels Papierkrone', 'Die alte. Die neue trägt er, sie ist genauso schief.', 11, -38, 24, 'dreh', 'gong', 'glanz', { s: 0.8 }),
    G('Die Karte mit Goldrand', 'Liegt neben dem Stuhl und wird jeden Abend gelesen.', 3, 42, 26, 'auf', 'geschenk', 'herz', { s: 0.82 }),
  ],
};
/** alle Kennungen in der Reihenfolge der Karten */
export const GEHEIM_IDS = MAP_ORDER.flatMap(k => GEHEIMES[k].map((_, i) => k + '.' + i));
export const GEHEIM_ZAHL = GEHEIM_IDS.length;
export const geheim = id => { const [k, i] = String(id).split('.'); return (GEHEIMES[k] && GEHEIMES[k][i]) || null; };
/** wie viele auf dieser Karte schon gefunden sind */
export const gefunden = (fund, k) => [0, 1, 2].filter(i => fund && fund[k + '.' + i]).length;
