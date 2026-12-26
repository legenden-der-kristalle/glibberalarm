# Glibberalarm – Rettet den Kuchen!

Ein Turmverteidigungsspiel für eine oder zwei Personen, komplett auf Deutsch. Waldtiere verteidigen ihren Picknickkuchen gegen Glibber. Läuft im Browser auf Handy, Tablet und Computer und lässt sich als App installieren.

- 18 Türme mit je zwei Ausbauwegen, 17 Fähigkeiten
- 306 Mischungen: zwei verschiedene Türme verschmelzen zu einem neuen, dazu 2.448 Doppelmischungen aus drei verschiedenen Arten
- 16 Karten, 4 Schwierigkeiten, Bosse und Freispiel ohne Ende
- Aufklappbare Schadensanalyse: welcher Turm macht wie viel Schaden, in der Runde und im ganzen Spiel
- Zu zweit online über einen Raumcode mit vier Buchstaben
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

## Neue Fassung veröffentlichen

Nach jeder Änderung `node werkzeug/bauen.mjs` ausführen und alles zusammen hochladen. Das schreibt die Fassungskennung (`js/version.js`) und die Dateiliste für den Offline-Betrieb (`sw.js`). Ohne diesen Schritt sehen installierte Apps die Änderung nicht. Zu zweit spielen geht nur, wenn beide dieselbe Fassung haben.

`npm test` prüft Dateiliste, Spielablauf, Gleichlauf, alle Doppelmischungen, Schadensanalyse und unsinnige Befehle.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `js/sim` | Spielregeln. Rechnen auf jedem Gerät bitgenau gleich, kennen weder Bildschirm noch Netz. |
| `js/data` | Türme, Glibber, Karten, Runden, Mischungen, Baumhaus |
| `js/gfx`, `js/art` | 3D-Bühne und alle gezeichneten Figuren (werden beim Start im Gerät gezeichnet) |
| `js/app` | Spielablauf, Fortschritt, Ton |
| `js/ui` | Menüs und Symbole |
| `js/net` | Räume und Gleichlauf zu zweit |
| `tests` | Prüfungen und Ansichtsseiten für Figuren, Effekte und Töne |

Zum Ausprobieren ohne Firebase: `http://localhost:8123/?lokal` in zwei Fenstern desselben Browsers öffnen.

In `js/sim` und `js/data` dürfen nur `+ - * /` und `Math.sqrt` rechnen. Andere Rechenfunktionen liefern je nach Browser leicht verschiedene Werte, und dann laufen zwei Geräte auseinander.

## Lizenzen

Figuren, Karten, Töne und Musik sind eigens für dieses Spiel entstanden. Enthalten sind außerdem:

- [three.js](https://threejs.org), MIT-Lizenz (`vendor/LICENSE-three.txt`)
- [Firebase JavaScript SDK](https://github.com/firebase/firebase-js-sdk), Apache-Lizenz 2.0 (`vendor/LICENSE-firebase.txt`)
- Schriften Londrina Solid und Grandstander, SIL Open Font License 1.1 (`fonts/LICENSE-*.txt`)
