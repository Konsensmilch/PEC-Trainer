---
name: neuer-spielmodus
description: Ergänzt eine Disziplin in der PEC-App, zum Beispiel die vorgesehenen „Praktischen Aufgaben“, mit Spielablauf, Beamer- und Laptopansicht, Editor, KI-Hilfe, Druck und Tests. Benutzen für neue Spielmodi oder Varianten mit eigenem Ablauf.
argument-hint: '[Disziplin und Regeln]'
---

# Neuer Spielmodus

Auftrag: $ARGUMENTS

Das ist die größte Erweiterung, die es gibt. Zuerst einen Plan vorlegen, dann in Etappen bauen. Nach jeder Etappe läuft die App.

## 1. Regeln klären

- Offizieller Ablauf: Seite des Contests und `docs/Spielregeln.md`. Quelle und Stand aufschreiben.
- Offene Fragen auf einmal stellen, jede mit einem Vorschlag: Zeiten, Punkte, Abzug, Buzzer ja oder nein, wer beginnt, was passiert bei Zeitablauf, was der Beamer zeigt, was nur der Laptop.
- Geht es mit einem vorhandenen Modus und einer neuen Regel? Dann lieber das.

## 2. Datenmodell

In `src/03-format.js`, vorher `docs/Dateiformat.md` lesen:

- `MODES` und `MODEIC`. `praxis` ist schon da und mit `later: true` ausgegraut. Diese Kennung benutzen.
- `RULES.<id>` mit den Voreinstellungen. Sie gelten ab der ersten Veröffentlichung für immer.
- `normalizeCase` ergänzt fehlende Felder, `modeCount` und `modeInfo` sagen, ob etwas spielbar ist.
- Jede Aufgabe bekommt `id`, `note` und `slides`, wie in den anderen Modi.

Alte Apps zeigen den Modus weiter ausgegraut und behalten seine Daten beim Speichern.

## 3. Ablauf

`MODE.<id>` in `src/07-play.js`. Als Vorlage `MODE.mc` lesen, der kürzeste vollständige Modus.

| Teil                     | Aufgabe                                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------------ |
| `name`, `ids()`, `cur()` | Name, Kennungen aller spielbaren Aufgaben, laufende Aufgabe                                            |
| `begin()`                | setzt `P.st = { m, ph, … }` und die Zeit                                                               |
| `view()`                 | Bild für die Bühne: `{ key, title, sub, bar, timer, body }`. Hängt nur vom Zustand ab                  |
| `say()`                  | ein Satz für die Spielleitung: Was passiert gerade, was ist zu tun?                                    |
| `ctrl()`                 | Schaltflächen als Liste `{ l, on, kind, icon, dis, key }`, die wichtigste zuerst mit `kind: 'primary'` |
| `timeUp()`               | Folge des Zeitablaufs                                                                                  |
| `next()`                 | nächste Aufgabe, `half(…)` für den Zwischenstand, `finish('<id>')` am Ende                             |
| `buzz(i)`, `canBuzz(i)`  | nur mit Buzzern                                                                                        |
| `halt()`                 | nur mit Stopp-Buzzer. Dazu `canHalt` erweitern                                                         |

- Jeder Schritt läuft durch `act()`. Punkte vergibt `award(team, punkte, 'Begründung')`.
- Gespielte Aufgaben mit `markDone` merken. Unterbrechen, Weiterspielen und Wiederherstellen funktionieren dann von selbst.
- Folien nach der Auflösung: `slStart`, `slView`, `slCtrl`.

## 4. Laptop

- `SIDE.<id>` in `src/08-gm.js`: rechte Seite mit Lösung, Notizen und dem, was als Nächstes kommt. Bausteine sind `secret(…)`, `optTxt(…)`, `minis(…)` und `jumpRow(…)`.
- Im Spiegelmodus ist diese Seite ausgeblendet. Was verrät, darf deshalb nur dort stehen, nie in `say()` oder auf einer Schaltfläche.
- Tastenkürzel ergänzen, wenn nötig, und in der Hilfe in `src/13-main.js` nennen.

## 5. Editor und alles Übrige

| Datei                  | Stelle                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `src/09-editor.js`     | `PAGES.<id>()`, leere Aufgabe in `BLANK`, Startseite des Modus in `emptyPage()`, Abschnitt unter „Regeln“, Prüfungen in `checkCase()` |
| `src/10-slideed.js`    | `findOwner()`, damit Folien ihren Platz finden                                                                                        |
| `src/11-ai.js`         | Lücken in `aiGaps()`, `BLANKMODE`, Antwortformat in `AIFORM`, Einlesen in `aiRead()`                                                  |
| `src/12-print.js`      | `PRDOC.<id>` und Eintrag in `printParts()`                                                                                            |
| `src/12b-templates.js` | Beispiel in `TPL`, Eintrag in `TEMPLATES`, Liste in `newFromTemplate()`                                                               |
| `src/12c-docs.js`      | leerer Bogen, falls die Teams etwas ausfüllen                                                                                         |

Zum Finden aller Stellen: `rg "klinik" src`.

## 6. Testfall, Dokumente, Tests

- Aufgabe in `test/fall/inhalt.js`, dann `npm run testfall -- spielmaterial/faelle/PEC-Testfall.pec`. Der alte Testfall bleibt in `test/versionen/`.
- Durchspielen in `test/play.mjs`, Sonderfälle in `test/flow.mjs`: Zeitablauf, Rückgängig, Neuladen mitten im Modus.
- `test/compat.mjs`: Eine alte App behält die Daten des neuen Modus.
- `docs/Spielregeln.md`, `docs/Anleitung.md`, `docs/Dateiformat.md`, `docs/Anforderungen.md`, README und Hilfe in der App.

## Fertig

`npm run test:alle` ist grün. Bildschirmfotos aller Phasen auf Laptop und Beamer, hell und dunkel, sind angesehen. Der Beamer zeigt in keiner Phase mehr, als die Teams wissen dürfen.
