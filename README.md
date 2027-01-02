# Glibberalarm – Rettet den Kuchen!

Ein Turmverteidigungsspiel für eine bis vier Personen, komplett auf Deutsch. Waldtiere verteidigen ihren Picknickkuchen gegen Glibber. Läuft im Browser auf Handy, Tablet und Computer und lässt sich als App installieren.

- 36 Türme mit je zwei Ausbauwegen, 35 Fähigkeiten
- Bremsen verschiedener Türme addieren sich, bis zu 80 % (Bosse 60 %)
- 1.296 Mischungen: zwei Türme verschmelzen zu einem neuen, auch zwei derselben Art. Dazu 22.680 Doppelmischungen mit zwei Zutaten. Jede Zutat hat zwei Kräfte, eine für den grünen und eine für den roten Weg: Welche in den Kessel kommt, entscheidet ihr weiter ausgebauter Weg. So gibt es jede Mischung in zwei und jede Doppelmischung in vier Fassungen
- Kuchen weg? Für 15 Goldeicheln geht es genau dort weiter, mit frischem Kuchen und 15.000 Gold extra. „Runde wiederholen“ bleibt kostenlos
- Tempo einfach bis dreifach, zusammen dazu das Blitztempo (fünffach), wenn alle zustimmen
- Geschichte „Das große Mondfest“: zehn Kapitel mit 110 kurzen Stufen, eigenen Regeln, Bossen, Sternen, Truhen und Meisterläufen. Der Vorspann erzählt vor dem ersten Spiel, woher die Glibber kommen und warum alle den Kuchen beschützen
- 49 Karten, zehn davon aus der Geschichte, drei für Gruppen mit bis zu vier Eingängen, 4 Schwierigkeiten, Bosse und Freispiel ohne Ende. Die vierte, Albtraum, öffnet sich auf jeder Karte, sobald dort Leicht, Mittel und Schwer geschafft sind
- Nur zusammen gibt es die fünfte und härteste, die Kuchendämmerung (auch mit dem Computer): 120 Runden, 1 Leben, jede fünfte Runde ist finster
- 50 bis 120 Runden je nach Schwierigkeit
- Jeden Tag acht Missionen, jede Woche acht größere, mit Erfahrung, Übung und Goldeicheln als Lohn. Eine davon gibt Karte, Schwierigkeit und die erlaubten Türme vor. Wer eine auslässt, verliert nichts
- Jeden Monat ein kostenloser Picknick-Pass mit 30 Stufen: Beeren aus Runden, Siegen und Missionen bringen Kuchen, Decke, Platzeffekt und Titel des Monats. Man sieht vorher, was man bekommt, und kann alles nachholen
- Baumhaus mit 15 Vorteilen und einer Turmschule mit 17 Klassen je Turm
- Heranzoomen mit zwei Fingern, Mausrad oder Lupe, um in dichten Gruppen den richtigen Turm zu treffen
- Aufklappbare Schadensanalyse: welcher Turm macht wie viel Schaden, in der Runde und im ganzen Spiel
- Zu zweit, zu dritt oder zu viert online über einen Raumcode mit vier Buchstaben, zu zweit auch über die Spielersuche, die zwei Unbekannte zusammenbringt. Jede Person bringt ihr eigenes Gold mit, dafür sind die Runden länger, kommen in mehreren Schüben und die Bosse sind zäher
- Mit einem, zwei oder drei Computern, auch ohne Internet: Blechbert, Blechlinde und Rostrud spielen immer gleich stark, sagen Ja zum Mischen und zum Blitztempo, helfen mit Gold aus und bauen dort, wo man hinzeigt
- Rote Pfeile zeigen vor jeder Runde, aus welchen Eingängen die Glibber kommen
- Schont den Akku: Gezeichnet wird nur, was sich bewegt und zu sehen ist; die Landschaft kommt samt Tiefe aus dem Speicher. Unter 20 % Akku läuft bei „Automatisch“ auch die Runde mit 30 statt 60 Bildern je Sekunde
- Fünf Speicherplätze, auch für Spiele zusammen. Der Spielstand sichert sich von selbst in der Cloud und lässt sich im Spiel nicht löschen; mit Name und Passwort spielt man auf jedem Gerät weiter
- Keine Käufe, keine Werbung, kein Tracking. Alles wird erspielt.

## Spielen

**<https://legenden-der-kristalle.github.io/glibberalarm/>**

Die Seite kommt direkt aus diesem Repository: *Settings → Pages → Deploy from a branch → `main` / `(root)`*. Jede hochgeladene Änderung ist nach ein, zwei Minuten online.

Auf dem eigenen Rechner: `npm start`, dann `http://localhost:8123` öffnen. Es gibt keinen Bauschritt und keine Abhängigkeiten.

## Zusammen spielen einrichten (Firebase, kostenloser Spark-Tarif)

Für dieses Spiel ist das Projekt `glibberalarm` bereits in [`js/net/config.js`](js/net/config.js) eingetragen. Wer eine eigene Kopie betreibt, legt dafür einmalig ein eigenes Firebase-Projekt an:

1. Auf <https://console.firebase.google.com> ein **Projekt erstellen**. Google Analytics wird nicht gebraucht.
2. **Authentication** öffnen, *Jetzt starten*, bei den Anmeldemethoden **Anonym** aktivieren.
3. **Realtime Database** öffnen, *Datenbank erstellen*, Standort **Belgien (europe-west1)**, im **gesperrten Modus** starten.
4. Dort im Reiter **Regeln** alles durch den Inhalt von [`database.rules.json`](database.rules.json) ersetzen und **Veröffentlichen**.
5. In den **Projekteinstellungen** unter *Meine Apps* eine **Web-App** (`</>`) anlegen. Firebase zeigt danach einen Block `firebaseConfig = { … }`.
6. Diesen Block in [`js/net/config.js`](js/net/config.js) eintragen: `export const FIREBASE = { … };` Wichtig ist, dass `databaseURL` dabei ist.
7. `node werkzeug/bauen.mjs` ausführen und die Änderungen hochladen.

Die Werte aus Schritt 5 sind keine Geheimnisse. Den Zugriff schützen die Regeln aus Schritt 4.

**Achtung, wenn sich `database.rules.json` ändert:** Die Regeln kommen nicht mit dem Hochladen in die Datenbank. Schritt 4 muss dann wiederholt werden. Der Cloud-Spielstand braucht den Abschnitt `saves`, ohne ihn meldet das Spiel: „Der Cloud-Speicher ist noch nicht freigeschaltet.“

## Zu dritt und zu viert

Ein Raum hat vier Plätze (`js/net/room.js`), die Datenbankregeln sind dieselben wie zu zweit.

- Alle reden nur mit dem Gerät, das den Raum eröffnet hat. Die zweite Person sitzt im Raum selbst, die dritte und vierte je in einem Nebenraum, dessen Code sich aus dem ersten ergibt (`platz`). Das eröffnende Gerät macht den nächsten Nebenraum erst auf, wenn der vorige Platz besetzt ist. Zu zweit fließt also genau so viel wie vorher.
- Wer mitspielt, was offen ist und wer bereit ist, verteilt das eröffnende Gerät als Liste (`snap/l`). Man gibt trotzdem nur den einen Code weiter.
- Im Spiel rechnet jedes Gerät selbst. Das eröffnende sammelt die Befehle und schickt sie an alle, alle 150 Schritte vergleichen die Geräte ihren Stand (`js/app/abgleich.js`).
- Fehlt jemand, wartet das Spiel. Kommt die Person nicht wieder, geht es mit „Ohne … weiter“ ohne sie voran, ihre Türme bleiben stehen und gehen an die übrigen.
- Mischen darf man mit jeder Person am Tisch, beim Schenken wählt man aus, an wen. Blitztempo und Weiter gelten, wenn alle zustimmen, die noch da sind.
- `node tests/vier.mjs` spielt Räume zu dritt und zu viert samt Abrissen, Neuladen und Gleichlauf mit gerechneter Uhr durch (Datenbank dafür: `tests/bank.mjs`).

## Spielersuche

*Zusammen → Spielersuche* bringt zwei Personen zusammen, die gleichzeitig suchen (`js/net/suche.js`, Oberfläche in `js/ui/suche.js`).

- Treffpunkte sind gewöhnliche Räume, deren Code mit `QX` beginnt. Wer sucht, schaut sie der Reihe nach durch und setzt sich zur ersten wartenden Person, sonst eröffnet das Gerät selbst einen und wartet. Die vorhandenen Datenbankregeln genügen dafür.
- Die Karte wird aus denen ausgelost, die beide offen haben, die Schwierigkeit richtet sich nach den Wünschen, bei verschiedenen nach der leichteren. Danach dürfen beide noch umstellen.
- Wer 90 Sekunden lang nicht „Bereit!“ drückt, fliegt aus der Suche, die andere Person sucht von selbst weiter. „Jemand anderes“ führt drei Minuten lang nicht zur selben Person zurück.
- Reißt die Verbindung ab, gibt die Datenbank Raum oder Platz sofort frei. Den Auftrag dafür hinterlegt `wache()` in `js/net/room.js` im selben Augenblick, in dem man eröffnet oder sich setzt, und er bleibt bis zum Spielbeginn stehen. `tests/suche.mjs` prüft das mit gerechneter Uhr für Abrisse in jedem Augenblick, jede Saat läuft immer gleich ab.
- Man sieht voneinander nur Name, Rang und Titel. Titel kommen immer aus der festen Liste in `js/data/vitrine.js`, nie als freier Text. Chat gibt es keinen. Aus Namen werden Zeichen entfernt, die nichts darin verloren haben.
- Das Feld `m` im Raum trägt je Karte ein Zeichen, dahinter Kuchen und Skins (`,v…`), Decke und Titel als Nummern (`,d…`), bei der Spielersuche den Wunsch (`,w…`) und zuletzt einen Vorschlag (`,k…`). Mehr Felder erlauben die Datenbankregeln nicht, zusammen müssen es unter 200 Zeichen bleiben.
- Im Spiel mit Unbekannten beginnt die nächste Runde nach 25 Sekunden von selbst (die erste nach 60), sobald eine Person bereit ist.

## Spielstände und Cloud

Ein Einzelspiel sichert sich nach jeder Runde und beim Schließen selbst. Zusätzlich gibt es fünf Speicherplätze. Alles liegt zuerst im Browser (`localStorage`).

Sobald es etwas zu sichern gibt, legt das Spiel von selbst einen Eintrag unter `saves/<Speicherplatz>` an, mit Fortschritt, laufendem Spiel und Speicherplätzen. Der Speicherplatz ist zufällig (32¹² Möglichkeiten), im Spiel unsichtbar, und die Datenbank listet keine auf.

- Anmelden: Unter *Spielstände* legt man Name und Passwort fest, ohne E-Mail (`js/app/konto.js`). Das Gerät rechnet aus beidem einen Schlüssel aus (PBKDF2), unter `saves/<Schlüssel>` liegt ein Wegweiser zum Speicherplatz. Das Passwort selbst verlässt das Gerät nie. Ein vergessenes Passwort lässt sich auf jedem angemeldeten Gerät neu festlegen, sonst nirgends.
- Nicht löschbar: Weder im Spiel noch durch die Datenbankregeln lässt sich ein Eintrag entfernen. Fehlt er doch einmal, legt ihn das nächste verbundene Gerät wieder an. Fortschritt kann nicht sinken: Wird ein kleinerer Stand gemeldet als schon bekannt, gilt das Beste aus beiden.
- Mehrere Spielstände auf einem Gerät: *Mehr → Neuer Spielstand* legt den jetzigen ab, *Wechseln* führt zurück.
- Speichercodes aus früheren Fassungen gelten weiter: *Mehr → Alter Speichercode*.
- Mehrere Geräte: Jede Sicherung trägt eine laufende Nummer. War ein anderes Gerät schneller, lehnt die Datenbank ab, das Spiel holt den neuen Stand und führt beide zusammen (`js/app/abgleich.js`). Fortschritt addiert sich, nichts zählt doppelt.
- Zwei verschiedene Spiele auf zwei Geräten: Das ältere wandert auf einen freien Speicherplatz.
- Ohne Internet läuft alles weiter und wird später nachgeholt.
- Kuchen, Skins und Funde stehen als `frei`, `kauf`, `ku`, `sk` und `fund` im Fortschritt, gewählte Decke, Platzeffekt und Titel als `de`, `ef` und `ti` (`js/app/vitrine.js`). `spent` enthält Vorteile, Käufe und Goldeicheln fürs Weitermachen (`st.weg`). Kaufen zwei Geräte dasselbe, wird einmal bezahlt. Reicht es nach dem Zusammenführen nicht für alles, bleiben ältere Käufe und Vorteile, neue kommen dazu, solange es geht, Günstiges zuerst. Was nicht mehr passt, gilt als nicht gekauft, die Goldeicheln sind dann noch da.
- Einstellungen wie Lautstärke und Grafik bleiben auf dem Gerät.
- Möchte jemand seine Daten entfernt haben, geht das nur in der Firebase-Konsole: *Realtime Database → Daten → saves*, dort den Eintrag löschen. Vorher muss die Person die Browserdaten des Spiels auf ihren Geräten löschen, sonst wird er neu angelegt.
- Beim Entwickeln auf `localhost` wird nichts von selbst in die echte Datenbank geschrieben.

## Laden und Kategorien

Türme stehen im Laden, im Waldbuch und in der Turmschule nach Preis sortiert, gesperrte dahinter nach Rang. Jeder Turm in `js/data/towers.js` nennt mit `kat` seine Kategorie, die Kategorien selbst stehen dort in `KATEGORIEN` (Name, Symbol, Beschreibung). Reihenfolge, Tafeln und Überschriften entstehen daraus von selbst. In den Einstellungen lässt sich der Laden auf die Reihenfolge nach Rang umstellen.

Zum Anfang gibt es drei Türme, danach mit jedem Rang einen. Ein neuer Turm bekommt als `rank` den nächsten freien Rang. Wird ein Rang nachträglich erhöht, verliert niemand etwas: Türme aus älteren Spielständen stehen unter `da` im Fortschritt (`js/app/raenge.js`). Fehlt eine Kategorie oder ist ein Rang doppelt vergeben, meldet das `tests/laden.mjs`.

## Turmschule

Im Baumhaus gibt es neben den Vorteilen für Goldeicheln die Turmschule. Jede Turmart, die eine Runde lang auf der Karte steht, sammelt Übung, je weiter ausgebaut, desto mehr. Siebzehn Klassen bringen siebzehn Lernpunkte. Zehn davon gehen in die Grundschule: drei Lektionen mit je drei Stufen und die Meisterprüfung. Danach öffnet sich die Oberstufe mit zwei weiteren Lektionen und dem Großmeister. Alles steht in `js/data/schule.js`.

- Übung und Lektionen liegen im Fortschritt (`ueb`, `tw`) und wandern mit in die Cloud.
- Ein Spiel merkt sich beim Start als kurze Zeichenfolge, was beide Personen gelernt haben. Später Gelerntes gilt erst im nächsten Spiel, so rechnen beide Geräte gleich.
- Neue Türme in `SCHULE` nur hinten anfügen, sonst passt die Zeichenfolge in alten Spielständen nicht mehr. Die ältere Form mit vier Ziffern je Turm wird weiter gelesen.

## Zeichnen

- Gezeichnet wird mit zwei Stiften: `Maler` (`js/art/maler.js`) malt Geschosse, Effekte, Läufer und Verkleidungen im Stil der gemalten Figuren, `Pen` (`js/art/ink.js`) die Glibber, Kulissen und Menüzeichen. Beide verstehen dieselben Befehle. Licht kommt immer von oben links; `shape` malt Schatten, Lichtfleck und Pinselhaare von selbst. `gel` macht eine Form durchscheinend wie Wackelpudding, `glanz` setzt einen Glanzfleck, `fell: 0` lässt die Haare weg.
- `HERO` in `js/art/heroes.js` sind die Türme, `GLIB` in `js/art/glibber.js` die Gegner, Haltungen stehen in `js/art/pose.js`. Wer seinen Turm verlässt (Elster, Nashorn, Gürteltier, Schafe, Meerschweinchen), steht in `js/art/laeufer.js`. Verkleidungen für Mischungen stehen in `js/art/kostueme.js` und hängen an den Punkten in `ANCHOR` (`js/art/fusion-art.js`): nach einer Änderung am Kopf dort nachziehen.
- `tests/art.html` zeigt alle Figuren, `?m=f` die Mischungen, `?m=g` die Glibber.
- `tests/figur.html?k=katze` malt das Blatt einer Figur aus ihrer Zeichnung in `js/art/heroes.js`: Bild und Maße für `js/art/bilder.js` liegen danach in `window.blatt`. Katze und Ziege sind so entstanden.

### Seite in Originalgröße

Manche Handys übergehen `user-scalable=no` (Bedienungshilfe „Zoom erzwingen“, iPhone). Dann vergrößern zwei Finger neben der Karte die ganze Seite, und rechts und unten fehlt ein Streifen samt Turmpreisen. `js/app/ansicht.js` fängt die Geste ab, holt eine vergrößerte Seite zurück und rückt die Bedienung notfalls in den sichtbaren Teil. Im Vollbild bleibt auf schmalen Handys oben immer Platz für das Kameraloch (`--t` in `css/style.css`).

## Geschichte

Im Menü unter *Geschichte*: zehn Kapitel, je Kapitel zehn Stufen und eine Zugabe, die sich mit 20 Sternen öffnet. Gespielt wird allein. Hintergrund, Szenen und „Fragen an Huberta“ stehen im Waldbuch.

- Alle Texte und Stufen stehen in `js/data/stufen.js`, die Schreibweise erklärt der Kopf der Datei. Vorspann, Fragen, Sterne, Truhen und die Regeln stehen in `js/data/geschichte.js`.
- Eine Stufe ist ein gewöhnliches Spiel mit `S.diff = 'geschichte'`, `S.kap = '3.7'` und im Meisterlauf `S.kr = 1`. `grad(S)` liefert die Angaben, die sonst aus `DIFFS` kommen. Wer irgendwo die Schwierigkeit braucht, nimmt `grad(S)`.
- Runden sind ein Ausschnitt aus der gewöhnlichen Liste (`r`) oder eigene (`x`, `f`). Das Startgold richtet sich danach, was man bis dahin im freien Spiel verdient hätte, mal dem Anteil `g`.
- Türme: In einer Stufe hilft mit, wer im freien Spiel freigeschaltet oder in der Geschichte schon dazugekommen ist (`neu`). So ist jede Stufe auch ohne hohen Rang zu schaffen.
- Sterne: geschafft, höchstens die Hälfte des Kuchens verloren, Aufgabe der Stufe (`s`). Der Meisterlauf bringt eine Krone. Goldeicheln gibt es für volle Sterne, Kronen, Bosse und Truhen, zusammen 350 (`wert`). Der Betrag hängt nur vom Fortschritt ab, deshalb zählt beim Abgleich zweier Geräte nichts doppelt.
- Am Ende jedes Kapitels liegen ein Fundstück für die Vitrine (`kap` in `js/data/vitrine.js`) und eine neue Karte fürs freie Spiel. Die Karte öffnet sich auch über den Rang.
- Der Vorspann kommt einmal vor dem allerersten Spiel, also noch vor dem Einstieg mit Pieks. Seine Bilder malt `js/ui/szenen.js`, Weg, Stufenfenster und Erzählseiten stehen in `js/ui/geschichte.js`.
- Direkt in eine Stufe: `#stufe=3.7` an die Adresse hängen, für den Meisterlauf `#stufe=3.7m`. `tests/geschichte.mjs` prüft Angaben, Belohnungen, Abgleich und Regeln.

## Schwierigkeit und Balance

- `DIFFS` in `js/data/rounds.js` legt die fünf Schwierigkeiten fest, `druck` lässt sie ab Runde 16 langsam anziehen, zusammen dreimal so stark. `mehr` vergrößert zusammen den letzten Schub auf bis zu das Anderthalbfache. Im Freispiel macht `zaeher` Bosse mit jeder Runde nach dem Ziel zäher, ohne Obergrenze.
- Zu dritt und zu viert kommen in jedem Schub mehr Glibber (`KOPF`), und Bosse halten mehr aus (`KOPF_BOSS`). Zu zweit stehen beide auf 1. Geht jemand, richtet sich die nächste Runde nach denen, die noch da sind.
- `duo` kennzeichnet, was es nur zusammen gibt (Kuchendämmerung). `finster` bestimmt, was die Glibber dort in jeder fünften Runde zusätzlich haben. Wer allein weiterspielt, weil die anderen gehen, behält die volle Härte.
- Albtraum und Kuchendämmerung öffnen sich je Karte (`hasHart` in `js/app/store.js`), zusammen müssen alle dort Leicht, Mittel und Schwer geschafft haben. Wer Albtraum nach der alten Regel schon überall hatte (Gold auf allen Karten vor dem 28.12.2026), behält beides.
- Leben, Tempo und Inhalt jeder Glibberart stehen in `js/data/enemies.js`. Wie viel Kuchen einer frisst, ergibt sich daraus. Türme, die Glibber verschlucken, richten sich nach `PASST`: Wird eine Art dicker, passt sie trotzdem noch in dieselben Mäuler.
- Karten können in `js/data/maps.js` ein eigenes `tempo` haben (1 = normal). Damit laufen Glibber auf leichten Karten etwas schneller und auf schweren etwas langsamer.
- `viele` kennzeichnet die Karten für Gruppen (Großbaustelle, Piratenbucht, Waldstadion). Dort öffnen sich mit der Zahl der Mitspielenden mehr Eingänge, zu viert alle, vor den übrigen steht eine Schranke (`offen` in `js/sim/sim.js`). Benachbarte Wege stehen in `paths` vorn, damit man sich zu zweit gegenseitig helfen kann.
- Weitermachen nach dem Verlieren: Preis, Gold und wie weit die Glibber zurückrutschen, stehen als `WEITER` in `js/data/rounds.js`, der Befehl `weiter` in `js/sim/sim.js`. Es geht beliebig oft und auf jeder Schwierigkeit. Zusammen zahlt, wer zuerst drückt, das Gold bekommen alle. Abgebucht wird erst, wenn der Spielkern es bestätigt (`zahleWeiter` in `js/app/store.js`). `st.weg` merkt sich die verbrauchten Goldeicheln: Das Baumhaus gibt sie nicht zurück, und der Geräteabgleich bringt sie nicht wieder.
- `node tests/balance.mjs` lässt den Automaten spielen und zeigt, wie weit er kommt.

## Missionen

Acht Aufgaben für den Tag und acht für die Woche (ab Montag, `ANZAHL`), aus jeder Gruppe in `GRUPPEN` eine. Welche es sind, ergibt sich aus dem Datum, bei gleichem Fortschritt sind es für alle dieselben. Aufgaben und Ziele stehen in `js/data/missionen.js`, Auswahl, Zählen und Belohnung in `js/app/missionen.js`.

- Es gibt drei Härtestufen, ab Rang 1, 8 und 20 (`HAERTE`). Eine Tagesmission entspricht auf ihrer Stufe etwa einer ganzen gewonnenen Partie, eine Wochenmission sechs bis acht.
- Goldeicheln (`EICHELN`) gibt es nach der Hälfte (`HALB`) und noch einmal, wenn alle geschafft sind.
- Herausforderungen (`sie`, `kle`, `eig`, `ohn`, `hei`, `han`, `gro`, `spa`, `kwi`, `nur`, `url`, `gas`) zählen nur gewonnene Spiele. Der Spielkern merkt sich dafür je Person die meisten Türme zugleich (`mt`) und alle aufgestellten Arten (`ar`). Eine gewonnene Stufe der Geschichte zählt, wenn der Auftrag weder Schwierigkeit noch Karte verlangt.
- „Auserwählt“ (`nur`) steht ab Rang 6 jedes Mal da (`fest`): eine Karte, eine Schwierigkeit und vier Türme, für die Woche fünf oder sechs. `riege` in `js/app/missionen.js` stellt sie so zusammen, dass einer für den Anfang (`ANFANG`) und genug für die Bosse (`ZUGPFERDE`) dabei sind. Im Laden sind sie markiert, bis man einen anderen aufstellt (`vorgabe`). Wer das Spiel über den Pfeil am Auftrag startet, sieht alle anderen Türme grau und hinten einsortiert (`S.nur`, `beschraenkt`). Aufstellen lassen sie sich erst nach „Trotzdem nutzen“.
- „Wohlverdiente Pause“ (`url`) gibt den Türmen frei, die bisher den meisten Schaden gemacht haben.
- Werden Ziele geändert, gelten sie auch für laufende Missionen sofort (`pruefe`). Gezähltes und Geschafftes bleibt. Hat ein zweites Gerät noch die ältere Fassung, gilt beim Abgleich das größere Ziel.
- „Aufstellung“ und „Bunte Truppe“ zählen einen Turm erst, wenn er am Ende der Runde noch steht oder eingemischt wurde.
- Der Stand liegt im Fortschritt (`mis`) und wandert mit in die Cloud. Zwei Geräte am selben Tag zählen zusammen.
- `mb` merkt sich, für welche Tage und Wochen es schon Goldeicheln gab (1 = Hälfte, 2 = alle), damit nichts doppelt ausgezahlt wird.
- Listen aus der Zeit mit drei Missionen werden aufgefüllt, was gezählt oder geschafft ist, bleibt.
- Mit dem Vorteil „Schwarzes Brett“ lassen sich Tagesmissionen tauschen.

## Picknick-Pass

Jeder Kalendermonat ab Januar 2027 (`ANFANG`) ist ein Pass mit 30 Stufen zu je 120 Beeren. Er kostet nichts, es gibt keine Bezahlspur und keine Zufallskisten. Beeren kann man nicht ausgeben, sie füllen nur den Pass. Zahlen und Belohnungen je Stufe stehen in `js/data/pass.js`, was es in welchem Monat gibt, in `MONATE` (`js/data/vitrine.js`). Nach zwölf Monaten geht es von vorn los, ohne Update.

- `js/app/pass.js` rechnet nur auf dem Fortschritt (Stand, Fälliges, Bremse, Abgleich), `js/app/passlohn.js` schreibt gut, `js/app/beute.js` merkt sich für die Tafel am Spielende, was ein Spiel gebracht hat, `js/ui/pass.js` ist die Seite im Menü, `js/ui/tafel.js` die Tafel.
- Beeren gibt es immer dann, wenn es auch Erfahrung für die Runde gibt (`roundXP`), für den Sieg nur einmal je Spiel und für Missionen.
- Bremse: Von den Beeren aus Spielen zählen am Tag T höchstens 100 × (T + 2). Der Rest „reift“ und zählt an den nächsten Tagen von selbst mit. Beeren aus Missionen zählen immer.
- Wer sehr viel spielt, ist frühestens etwa am 17. fertig, mit einer mittleren Partie und der Hälfte der Missionen etwa am 23., nur am Wochenende gegen Monatsende. `tests/pass.mjs` rechnet das nach.
- Im Fortschritt liegt je Monat unter `pass`, was gesammelt (`s`, `d`, `w`) und welche Stufe schon ausgezahlt wurde (`z`). So wird auf zwei Geräten nichts doppelt gutgeschrieben, und was offline noch im alten Monat erspielt wurde, zählt nachträglich für diesen. `stempel` merkt sich die geschafften Pässe.
- Ausgezahlt wird von selbst: im Menü, nach jeder Runde und am Spielende.
- Verpasstes gibt es ab dem Folgemonat in der Vitrine für Goldeicheln (`PASSPREIS`). Wer etwas aus dem Pass schon hat, bekommt dafür Erfahrung.
- Nichts davon steht im Spielzustand, keine Belohnung hilft im laufenden Spiel.
- Zum Testen lässt sich der Tag einstellen, nur auf `localhost`: `?monat=2027-03` oder `?monat=2027-03-15`.

## Computer-Mitspieler

Blechbert (`js/app/mitspieler.js`) sitzt als weitere Person im Spielstand (`bot` bei der Person) und gibt dieselben Befehle wie ein Mensch. `js/sim` weiß nichts von ihm. Zu dritt und zu viert kommen Blechlinde und Rostrud dazu, jede mit einer anderen Mannschaft.

- Seine Stärke ist fest: immer dieselben Vorteile (`VORTEILE`), dieselben Bauregeln und eine von sieben Mannschaften (`TEAMS`), die sich aus dem Zufallswert des Spiels ergibt. Schwierigkeit, Rang und Tempo ändern daran nichts.
- Auf den Karten für Gruppen baut er zuerst dort, wo ein Weg am schlechtesten bewacht ist (`luecke`).
- Er merkt sich nichts Wichtiges außerhalb des Spielstands. Nach dem Laden spielt er weiter, als wäre nichts gewesen.
- Allein gewinnt er Leicht und Mittel und kommt auf Schwer bis kurz vor Schluss. Wer an Mannschaften oder Werten dreht, prüft das mit `node tests/blech.mjs lang`.

## Vitrine

39 Kuchen (zwölf davon aus dem Picknick-Pass), 15 Decken, 15 Platzeffekte, 16 Titel und ein Skin für jeden der 36 Türme, reine Optik. Nichts davon steht im Spielzustand.

- Liste, Bedingungen und Preise: `js/data/vitrine.js`. Neues nur hinten anfügen, im Raum reisen Kuchen, Decken und Titel als Nummern. Kennungen beginnen mit `k.` (Kuchen), `s.` (Skin), `d.` (Decke), `e.` (Platzeffekt) oder `t.` (Titel). Regeln (freischalten, kaufen, wählen): `js/app/vitrine.js`, Seite im Menü: `js/ui/vitrine.js`.
- Die Modelle stehen in `js/gfx/kuchen.js`. `backe(b, kuchen, x, y, z, n)` baut den Kuchen mit n von 8 Stücken. `teig` wird angeschnitten und zeigt sein Innenleben, `zier` verschwindet mit dem Stück, auf dem es sitzt, `fest` bleibt.
- Die Bilder in Menü und Lebensanzeige sind Aufnahmen dieser Modelle: `tests/kuchen.html` zeigt alle (`?n=5` angeschnitten), mit `?blatt` entsteht `img/kuchen.webp` (steht danach in `window.BLATT`).
- Muster der Decken, Platzeffekte (`PUFF`) und Titelschildchen stehen in `js/art/monate.js`, ansehen: `tests/monate.html`. Ein Platzeffekt ersetzt die Glibberspritzer (`popFx` in `js/gfx/view.js`), es fliegen nie mehr Teilchen als ohne, bei sparsamer Grafik entsprechend weniger.
- Zusammen gelten Kuchen und Decke der Person, die den Raum eröffnet hat (`Session.aus`). Den Platzeffekt sieht nur, wer ihn gewählt hat.

### Skins

- Namen und Texte stehen in `js/data/vitrine.js` (`SKINS`), das Aussehen in `js/art/skins.js` (`SKIN`). Ein neuer Turm braucht beides, `tests/skins.mjs` merkt, wenn etwas fehlt.
- Es gibt keine eigenen Bildblätter. `js/art/faerben.js` legt einzelne Farbbereiche des gemalten Blatts auf eine neue Farbtreppe (`f`, in Teilen des Bilds `zonen`) und lässt Muster darauf haften (`malen`). Helligkeit, Kontur, Augen und Schatten bleiben. `hinten` und `vorn` malen Zubehör mit dem Malstift dazu.
- `g.skin`: 1 = nur die Farben (gemischte Türme, damit die Verkleidung erkennbar bleibt), 2 = mit Zubehör.
- Was unterwegs gezeichnet wird (Elster, Nashorn, Gürteltier, Schafe, Garde, Schnappis Maul), bekommt in `js/art/skinlauf.js` andere Stiftfarben und eigenes Zubehör.
- Wer was trägt, steht in `View.skins` (je Person). Bilder im Skin haben in allen Bildspeichern ein `*` im Schlüssel, in `icons.js` den Zusatz `sk`.
- Ansehen: `tests/skins.html?t=igel,baer&z=3` (`&alt` daneben das Original, `&es=fuchs` gemischt, `&blink`, `&gitter` mit Maßen) und `tests/laeufer.html`.

## Geheimnisse

Auf jeder Karte sitzen drei versteckte Dinge zum Antippen, zusammen 117. Reine Zier: Weder die Simulation noch das andere Gerät weiß davon, jede Person sucht für sich.

- Namen, Hinweise, Platz, Bewegung, Klang und Teilchen: `js/data/geheim.js`. Der Platz hängt an einem Hindernis der Karte (`b`), darum steht dort nie ein Turm, und er stimmt quer wie hoch. Wer Hindernisse umsortiert, muss die Nummern mitziehen.
- Bilder: `js/art/geheim.js`, je eines in Ruhe und eines als Antwort. Ansehen: `tests/geheim.html?k=wiese,garten&z=2.6`.
- Zeichnen, Bewegen, Treffer: `js/gfx/geheim.js`. Alles rechnet sich aus der Uhrzeit, die gemerkte Landschaft bleibt unberührt.
- Beim Tippen gilt: Turm setzen, Turm antippen, erst dann Geheimnis (`js/app/session.js`).
- Funde stehen als `fund` im Fortschritt, das Album ist ein Reiter im Waldbuch. `tests/geheim.mjs` prüft Tafel, Lage und Zählung.

## Lebendige Türme

- Jubel nach der Runde (größer nach einem Boss), Schreck beim verlorenen Kuchen, Gähnen in langen Baupausen: `js/gfx/laune.js`. Es gibt dafür keine eigenen Figurenbilder, nur Hüpfen, Neigen, Stauchen, geschlossene Lider und kleine Zeichen. Bei reduzierter Bewegung im System fallen Hüpfer und Zittern weg.
- Sprechblasen: Texte in `js/data/plausch.js` (eigene Gespräche je Turmpaar, drei Sprüche je Turm), Ablauf und Platz in `js/app/plausch.js`. Höchstens ein Gespräch gleichzeitig, frühestens alle 30 Sekunden, nur in der Bauphase und nie über Knöpfen. Ein neuer Turm braucht drei Sprüche und mindestens zwei Gespräche, `tests/plausch.mjs` merkt, wenn etwas fehlt.
- Erfolge und Statistik zählen Gespräche, die bis zum Ende gelaufen sind (`st.plausch`).
- Lenkfedern (Ente, roter Weg, dritte Stufe, `s.lenk`): Alles, was die Ente rundherum verstreut, bekommt `zu` und sucht sich auf der ganzen Karte ein Ziel, siehe `steer` in `js/sim/sim.js`. Ist gerade kein Glibber im Bild, kreisen die Federn. Haben sie schon alle getroffen, fliegen sie davon, sonst sammeln sie sich bei einem Boss an. `tests/federn.mjs` prüft beides.
- Waschen (Elefant): Wirft ein Boss Sahne, steht der Turm bis `t.sn` still. Jeder Wasserstrahl (`strahl`, auch eingemischt) wäscht ihn beim Vorbeidrehen sauber, auch Türme der anderen, und dreht sich dafür auch ohne Glibber in der Nähe. Mit Seifenlauge klebt danach acht Sekunden nichts mehr (`t.se`), am Elefanten selbst nie. Klebende Bosse kommen ab Runde 60. `tests/waschen.mjs` prüft das.
- Türme mit eingemischter Ente (`s.air === 2`) fliegen in der Runde weite Schleifen und sitzen in der Bauphase in ihrem Nest: `flug` und `schwingen` in `js/gfx/view.js`. Flügel und Rotor sind zwei eigene kleine Bilder, die für alle Türme gelten und sich in jedem Bild drehen. Die Figur selbst wird dafür ohne sie gemalt (`g.frei` in `js/art/kostueme.js`), es kommen also keine Figurenbilder dazu. Die Bahn steht in `airPos` in `js/sim/sim.js`, weil von dort auch geschossen wird.
- Alles läuft nur in Bildern, die ohnehin gezeichnet werden, und steht nicht im Spielzustand.

## Ladebildschirm

Steht mit Aufbau, Farben und Sprüchen komplett in `index.html`, damit er vor allem anderen da ist. Das Bild dazu ist `img/laden.webp` (Schriftzug, zwei Torten, sechs Glibber grinsend und lachend). Es bewegen sich nur `transform` und `opacity`, so hüpft es weiter, während das Spiel rechnet, und danach ist er ganz weg.

- `zeig(1)` stellt die Überraschungstorte auf den Tisch: Eine neue Fassung wird geladen (`decke` in `js/app/fassung.js`). `zeig(0)` ist der normale Start.
- `stand(v)` füllt den Balken. Beim Start zählen die geladenen Bilder, bei einer neuen Fassung die Dateien, die schon im Offline-Speicher liegen.
- `hakt()` kommt von selbst, wenn eine Programmdatei fehlt oder etwa 30 Sekunden lang nichts vorangeht: Alles hält still, damit der Akku nicht leerläuft, und es gibt einen Knopf zum Neuladen. Geht es doch weiter, verschwindet er wieder.
- Klassennamen fangen dort mit `l-` an, damit nichts aus `css/style.css` hineinfunkt.

## Neue Fassung veröffentlichen

Nach jeder Änderung `node werkzeug/bauen.mjs` ausführen und alles zusammen hochladen. Das schreibt die Fassungskennung (`js/version.js`) und die Dateiliste für den Offline-Betrieb (`sw.js`). Ohne diesen Schritt sehen installierte Apps die Änderung nicht. Danach geht alles von selbst: Jedes Gerät sucht beim Start, beim Zurückkehren in die App, im Menü und vor „Zusammen“ nach einer neuen Fassung und lädt sie sofort, nur nie mitten im Spiel (`js/app/fassung.js`). Zusammen spielen geht nur, wenn alle dieselbe Fassung haben.

`npm test` prüft Dateiliste, Spielablauf, Gleichlauf, lange Runden zu zweit, alle Karten mit Wegen, Bauplatz und Eingängen (`tests/karten.mjs`), alle Doppelmischungen, addierte Bremsen, Turmschule, Laden, Missionen, den Picknick-Pass samt Monats- und Jahreswechsel (`tests/pass.mjs`), Schadensanalyse, Speichern, Geräteabgleich, die Vitrine mit Kuchen, Decken, Platzeffekten und Titeln (`tests/vitrine.mjs`), alle Kuchenmodelle (`tests/kuchen.mjs`), alle Skins (`tests/skins.mjs`), die Geheimnisse (`tests/geheim.mjs`), Launen und Gespräche der Türme (`tests/plausch.mjs`), Anmeldung, Schwierigkeit und Fortschritt, die Geschichte (`tests/geschichte.mjs`), das Weitermachen nach dem Verlieren (`tests/weiter.mjs`), die Spielersuche mit bis zu 24 Geräten gleichzeitig samt Abrissen (`tests/suche.mjs`), Räume und Spiele zu dritt und zu viert (`tests/vier.mjs`), den Computer-Mitspieler (`tests/blech.mjs`), unsinnige Befehle und wilde Zufallsspiele (`tests/wild.mjs`), dazu alle Fähigkeiten samt Gold, Gift und Feuer und ob jedes Geschoss Bild und Ton hat.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `js/sim` | Spielregeln. Rechnen auf jedem Gerät bitgenau gleich, kennen weder Bildschirm noch Netz. |
| `js/data` | Türme, Glibber, Karten, Runden, Geschichte, Mischungen, Baumhaus, Turmschule |
| `js/gfx`, `js/art` | 3D-Bühne, Glibber, Geschosse, Verkleidungen und Kulissen (werden beim Start im Gerät gezeichnet) |
| `img/figuren` | Fertig gemalte Figuren: alle 36 Türme, dazu Tüftels Geschütz und Funkels Phönix. Wie sie sitzen, steht in `js/art/bilder.js`. Fehlt ein Blatt, zeigt das Spiel die gezeichnete Figur aus `js/art/heroes.js` |
| `js/app` | Spielablauf, Fortschritt, Speichern und Abgleich, Ton |
| `js/ui` | Menüs und Symbole |
| `js/net` | Räume, Spielersuche und Gleichlauf für bis zu vier, Cloud-Speicher |
| `tests` | Prüfungen und Ansichtsseiten für Figuren, Effekte und Töne |

Zum Ausprobieren ohne Firebase: `http://localhost:8123/?lokal` in zwei bis vier Fenstern desselben Browsers öffnen.

In `js/sim` und `js/data` dürfen nur `+ - * /` und `Math.sqrt` rechnen. Andere Rechenfunktionen liefern je nach Browser leicht verschiedene Werte, und dann laufen zwei Geräte auseinander.

## Lizenzen

Figuren, Karten, Töne und Musik sind eigens für dieses Spiel entstanden. Enthalten sind außerdem:

- [three.js](https://threejs.org), MIT-Lizenz (`vendor/LICENSE-three.txt`)
- [Firebase JavaScript SDK](https://github.com/firebase/firebase-js-sdk), Apache-Lizenz 2.0 (`vendor/LICENSE-firebase.txt`)
- Schriften Londrina Solid und Grandstander, SIL Open Font License 1.1 (`fonts/LICENSE-*.txt`)
