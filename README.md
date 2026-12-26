# Glibberalarm – Rettet den Kuchen!

Ein Turmverteidigungsspiel für eine oder zwei Personen, komplett auf Deutsch. Waldtiere verteidigen ihren Picknickkuchen gegen Glibber. Läuft im Browser auf Handy, Tablet und Computer und lässt sich als App installieren.

- 18 Türme mit je zwei Ausbauwegen, 17 Fähigkeiten
- Bremsen verschiedener Türme addieren sich, bis zu 80 % (Bosse 60 %)
- 306 Mischungen: zwei verschiedene Türme verschmelzen zu einem neuen, dazu 2.448 Doppelmischungen aus drei verschiedenen Arten
- 16 Karten, 4 Schwierigkeiten, Bosse und Freispiel ohne Ende. Die vierte, Albtraum, öffnet sich erst mit Gold auf allen Karten
- 50, 70, 90 oder 110 Runden je nach Schwierigkeit
- Heranzoomen mit zwei Fingern, Mausrad oder Lupe, um in dichten Gruppen den richtigen Turm zu treffen
- Aufklappbare Schadensanalyse: welcher Turm macht wie viel Schaden, in der Runde und im ganzen Spiel
- Zu zweit online über einen Raumcode mit vier Buchstaben, mit längeren Runden in mehreren Schüben
- Rote Pfeile zeigen vor jeder Runde, aus welchen Eingängen die Glibber kommen
- Schont den Akku: Gezeichnet wird nur, was sich bewegt und zu sehen ist
- Fünf Speicherplätze, auch für Spiele zu zweit, und auf Wunsch ein Cloud-Spielstand für mehrere Geräte
- Keine Käufe, keine Werbung, kein Tracking. Alles wird erspielt.

## Spielen

**<https://legenden-der-kristalle.github.io/glibberalarm/>**

Die Seite kommt direkt aus diesem Repository: *Settings → Pages → Deploy from a branch → `main` / `(root)`*. Jede hochgeladene Änderung ist nach ein, zwei Minuten online.

Auf dem eigenen Rechner: `npm start`, dann `http://localhost:8123` öffnen. Es gibt keinen Bauschritt und keine Abhängigkeiten.

## Zu zweit spielen einrichten (Firebase, kostenloser Spark-Tarif)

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

## Spielstände und Cloud

Ein Einzelspiel sichert sich nach jeder Runde und beim Schließen selbst. Zusätzlich gibt es fünf Speicherplätze. Alles liegt zuerst im Browser (`localStorage`).

Wer unter *Spielstände* den Cloud-Spielstand einschaltet, bekommt einen **Speichercode** mit zwölf Zeichen. Unter `saves/<Code>` liegen dann Fortschritt, laufendes Spiel und Speicherplätze. Der Code ist der Schlüssel: Er ist zufällig (32¹² Möglichkeiten), die Datenbank listet keine Codes auf, und ohne ihn kommt niemand an den Stand. Es gibt keine Anmeldung und keine E-Mail-Adresse, ein verlorener Code lässt sich deshalb nicht wiederherstellen.

- Mehrere Geräte: Jede Sicherung trägt eine laufende Nummer. War ein anderes Gerät schneller, lehnt die Datenbank ab, das Spiel holt den neuen Stand und führt beide zusammen (`js/app/abgleich.js`). Fortschritt addiert sich, nichts zählt doppelt.
- Zwei verschiedene Spiele auf zwei Geräten: Das ältere wandert auf einen freien Speicherplatz.
- Ohne Internet läuft alles weiter und wird später nachgeholt.
- Einstellungen wie Lautstärke und Grafik bleiben auf dem Gerät.
- Löschen: *Spielstände → Mehr → In der Cloud löschen*.

## Turmschule

Im Baumhaus gibt es neben den Vorteilen für Goldeicheln die Turmschule. Jede Turmart, die eine Runde lang auf der Karte steht, sammelt Übung, je weiter ausgebaut, desto mehr. Zehn Klassen bringen zehn Lernpunkte für drei Lektionen mit je drei Stufen und eine Meisterprüfung. Alles steht in `js/data/schule.js`.

- Übung und Lektionen liegen im Fortschritt (`ueb`, `tw`) und wandern mit in die Cloud.
- Ein Spiel merkt sich beim Start als kurze Ziffernfolge, was beide Personen gelernt haben. Später Gelerntes gilt erst im nächsten Spiel, so rechnen beide Geräte gleich.
- Neue Türme in `SCHULE` nur hinten anfügen, sonst passt die Ziffernfolge in alten Spielständen nicht mehr.

## Neue Fassung veröffentlichen

Nach jeder Änderung `node werkzeug/bauen.mjs` ausführen und alles zusammen hochladen. Das schreibt die Fassungskennung (`js/version.js`) und die Dateiliste für den Offline-Betrieb (`sw.js`). Ohne diesen Schritt sehen installierte Apps die Änderung nicht. Danach geht alles von selbst: Jedes Gerät sucht beim Start, beim Zurückkehren in die App, im Menü und vor „Zu zweit“ nach einer neuen Fassung und lädt sie sofort, nur nie mitten im Spiel (`js/app/fassung.js`). Zu zweit spielen geht nur, wenn beide dieselbe Fassung haben.

`npm test` prüft Dateiliste, Spielablauf, Gleichlauf, lange Runden zu zweit, alle Doppelmischungen, addierte Bremsen, Turmschule, Schadensanalyse, Speichern, Geräteabgleich, Schwierigkeit und Fortschritt und unsinnige Befehle, dazu alle Fähigkeiten samt Gold, Gift und Feuer und ob jedes Geschoss Bild und Ton hat.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `js/sim` | Spielregeln. Rechnen auf jedem Gerät bitgenau gleich, kennen weder Bildschirm noch Netz. |
| `js/data` | Türme, Glibber, Karten, Runden, Mischungen, Baumhaus, Turmschule |
| `js/gfx`, `js/art` | 3D-Bühne und alle gezeichneten Figuren (werden beim Start im Gerät gezeichnet) |
| `img/figuren` | Fertig gemalte Figuren: 13 der 18 Türme. Dachs, Ente, Hirsch, Pilz und Schaf sind noch gezeichnet. Welche es gibt und wie sie sitzen, steht in `js/art/bilder.js` |
| `js/app` | Spielablauf, Fortschritt, Speichern und Abgleich, Ton |
| `js/ui` | Menüs und Symbole |
| `js/net` | Räume und Gleichlauf zu zweit, Cloud-Speicher |
| `tests` | Prüfungen und Ansichtsseiten für Figuren, Effekte und Töne |

Zum Ausprobieren ohne Firebase: `http://localhost:8123/?lokal` in zwei Fenstern desselben Browsers öffnen.

In `js/sim` und `js/data` dürfen nur `+ - * /` und `Math.sqrt` rechnen. Andere Rechenfunktionen liefern je nach Browser leicht verschiedene Werte, und dann laufen zwei Geräte auseinander.

## Lizenzen

Figuren, Karten, Töne und Musik sind eigens für dieses Spiel entstanden. Enthalten sind außerdem:

- [three.js](https://threejs.org), MIT-Lizenz (`vendor/LICENSE-three.txt`)
- [Firebase JavaScript SDK](https://github.com/firebase/firebase-js-sdk), Apache-Lizenz 2.0 (`vendor/LICENSE-firebase.txt`)
- Schriften Londrina Solid und Grandstander, SIL Open Font License 1.1 (`fonts/LICENSE-*.txt`)
