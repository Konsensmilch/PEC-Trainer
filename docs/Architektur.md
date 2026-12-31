<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Architektur

## Überblick

```text
src/*.js, src/style.css ─┐
assets/ (Schrift,        ├─ build.mjs ─▶ spielmaterial/PEC-App.html ─▶ skripte/seite.mjs ─▶ GitHub Pages
        Symbole, Bilder) │              (eine Datei, ohne Netz)
projekt.json ────────────┘              LIZENZEN.txt
```

Die App ist reines HTML, CSS und JavaScript. Es gibt kein Framework, keinen Bundler und zur Laufzeit keine fremden Pakete. Node.js, Playwright und Prettier braucht nur, wer entwickelt.

`build.mjs` fügt `src/*.js` in alphabetischer Reihenfolge zusammen und bettet Schrift, Symbole und Bilder ein. Gleicher Quellcode ergibt immer dieselbe Datei, Byte für Byte. Deshalb kann die automatische Prüfung feststellen, ob die mitgelieferte App zum Quellcode passt.

## Dateien in `src/`

Alle Module teilen sich einen Namensraum. Die Nummern legen die Reihenfolge fest.

| Datei              | Aufgabe                                                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| `01-core.js`       | Grundfunktionen: DOM-Helfer `h`, Schaltflächen, Fragen, Töne, Einstellungen `S`, `APP_VERSION` |
| `01b-theme.js`     | Farbthemen, alle Farben abgeleitet aus einem Hex-Code                                          |
| `02-zip.js`        | ZIP lesen und schreiben                                                                        |
| `03-format.js`     | Falldatei laden, ergänzen, speichern. `RULES`, `normalizeCase`, `MIGRATE`                      |
| `04-catalog.js`    | Preisliste `CATALOG`, Laborwerte `PARAMS`, Normalbefunde                                       |
| `05-stage.js`      | Bühne mit 1600 × 900 Punkten, Beamer-Fenster, Zeichnen                                         |
| `05b-season.js`    | Szenen der Jahreszeiten                                                                        |
| `06-slides.js`     | Folien anzeigen                                                                                |
| `07-play.js`       | Spielzustand `P` und die Spielmodi `MODE`                                                      |
| `08-gm.js`         | Ansicht der Spielleitung, Tasten, Buzzer, freie Diagnostik                                     |
| `09-editor.js`     | Editor für alle Inhalte                                                                        |
| `10-slideed.js`    | Folieneditor                                                                                   |
| `11-ai.js`         | KI-Hilfe                                                                                       |
| `11b-pdf.js`       | eigener PDF-Export, unabhängig vom Druckdialog                                                 |
| `12-print.js`      | Inhalt der Ausdrucke                                                                           |
| `12b-templates.js` | Vorlagen für neue Fälle                                                                        |
| `12c-docs.js`      | Druckvorlagen unter „Dokumente“                                                                |
| `13-main.js`       | Startseite, Einstellungen, Hilfe, Start der App                                                |
| `style.css`        | Aussehen, auch dunkel und auf dem Beamer                                                       |

## Spielzustand

- `C` ist der geöffnete Fall. Seinen Inhalt ändert nur der Editor. Auch freie Diagnostik steht nicht im Fall, sondern im Spielstand.
- `P` ist der Spielstand: Teams, Punkte, Fortschritt und `P.st`, der Zustand des laufenden Modus. `P` ist reines JSON. So lässt er sich speichern, nach einem Absturz laden und mit `Z` zurücknehmen.
- Jede Änderung läuft durch `act(() => …)`. Diese Funktion merkt sich den alten Stand, führt die Änderung aus, zeichnet Laptop und Beamer neu und sichert den Spielstand.
- Nach dem Zurücknehmen ist `P` ein neues Objekt. Klickfunktionen lesen `P.st` deshalb erst beim Klick.
- Neu gezeichnet wird auch ohne Klick, etwa wenn eine Punktemeldung verschwindet. `refill` tauscht dabei nur aus, was anders aussieht. Eine Schaltfläche, die gerade gedrückt wird, bleibt so dieselbe.

Ein Spielmodus ist ein Eintrag in `MODE` mit diesen Teilen:

| Teil                | Aufgabe                                             |
| ------------------- | --------------------------------------------------- |
| `begin()` / `go(i)` | Disziplin beginnen, zum Bild oder Fall `i` springen |
| `view()`            | was der Beamer zeigt                                |
| `say()`             | ein Satz für die Spielleitung, was gerade passiert  |
| `ctrl()`            | Schaltflächen des nächsten Schritts                 |
| `timeUp()`          | was nach Ablauf der Zeit geschieht                  |

Die rechte Seite des Laptops mit Lösung und Notizen steht für jeden Modus in `SIDE` (`08-gm.js`). Im Spiegelmodus ist sie ausgeblendet.

`P.st.ph` hält die Phase fest, zum Beispiel `ready`, `show`, `buzz`, `solved`. `view`, `say` und `ctrl` lesen sie nur.

## Laptop und Beamer

„Beamer öffnen“ öffnet ein leeres zweites Fenster ohne eigenen Programmcode. Die App auf dem Laptop zeichnet die Bühne in beide Fenster. In das Beamer-Fenster gelangt deshalb nur, was gerade gezeigt werden soll, und beide laufen nie auseinander.

Die Bühne rechnet immer mit 1600 × 900 Punkten und wird auf die Fenstergröße skaliert. Folien sehen deshalb auf jedem Beamer gleich aus.

## Was wo gespeichert wird

| Ort                               | Inhalt                                                  |
| --------------------------------- | ------------------------------------------------------- |
| `.pec`-Datei                      | der komplette Fall, siehe [Dateiformat](Dateiformat.md) |
| `localStorage`, Schlüssel `pec.*` | Einstellungen, auf Wunsch der API-Schlüssel             |
| `IndexedDB`, Datenbank `pec-app`  | Entwürfe mit Medien, laufendes Spiel                    |

Nichts davon verlässt den Browser.

## Netz

Zwei Funktionen verbinden sich mit dem Internet, beide nur nach einem Klick:

- die KI-Hilfe, direkt mit dem Anbieter, den die Nutzerin oder der Nutzer einträgt
- die Links zu Google in der freien Diagnostik, sie öffnen einen neuen Tab

Als Live-Version bietet die Startseite zusätzlich den Testfall vom eigenen Server an. Der Test `online` prüft, dass sonst keine Adresse aufgerufen wird.

## Browser

Getestet werden die Browserkerne von Chrome und Edge (Chromium), Firefox und Safari (WebKit). Zwei Funktionen gibt es nur in Chrome und Edge, für die anderen ist ein Ersatz eingebaut:

| Funktion                                                                        | Ersatz                     |
| ------------------------------------------------------------------------------- | -------------------------- |
| in die geöffnete Datei speichern (File System Access API)                       | Download einer neuen Datei |
| Beamer-Fenster direkt auf dem zweiten Bildschirm öffnen (Window Management API) | Fenster hinüberziehen      |
