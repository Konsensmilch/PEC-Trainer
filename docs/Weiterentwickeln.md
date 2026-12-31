<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Weiterentwickeln

Für alle, die an der App weiterbauen, allein oder mit einem KI-Agenten wie Claude.

- [Einrichten](#einrichten)
- [Befehle](#befehle)
- [Eine Änderung von Anfang bis Ende](#eine-änderung-von-anfang-bis-ende)
- [Mit Claude weiterbauen](#mit-claude-weiterbauen)
- [So wird geplant](#so-wird-geplant)
- [Vorlagen für Aufträge](#vorlagen-für-aufträge)
- [Worauf Menschen achten müssen](#worauf-menschen-achten-müssen)

## Einrichten

Nötig sind [Node.js](https://nodejs.org/) ab Version 20.15 und [Git](https://git-scm.com/).

```sh
git clone https://github.com/Konsensmilch/PEC-Trainer.git
cd PEC-Trainer
npm ci
npx playwright install chromium
npm run build
npm test
```

## Befehle

| Befehl                                  | Wirkung                                                                                       |
| --------------------------------------- | --------------------------------------------------------------------------------------------- |
| `npm run build`                         | baut `spielmaterial/PEC-App.html` und `LIZENZEN.txt` aus `src/` und `assets/`                 |
| `npm run build -- --logo pfad/logo.svg` | private Fassung mit eigenem Logo, landet in `dist/`                                           |
| `npm test`                              | alle Tests in Chromium, Auswahl siehe [Testen](Testen.md)                                     |
| `npm run test:alle`                     | alle Tests in drei Browsern, hell und dunkel                                                  |
| `npm run pruefen`                       | dieselben schnellen Prüfungen wie auf GitHub                                                  |
| `npm run format`                        | formatiert Code und Texte einheitlich                                                         |
| `npm run ansehen`                       | zeigt die Live-Version unter <http://localhost:4173/PEC-Trainer/>                             |
| `npm run bilder`                        | nimmt alle Bildschirmfotos neu auf                                                            |
| `npm run testfall`                      | baut den Testfall aus `test/fall/` nach `dist/`                                               |
| `npm run dokumente`                     | erzeugt die Druckvorlagen in `spielmaterial/dokumente/` neu                                   |
| `npm run sichern`                       | legt App und Testfall für die Kompatibilitätstests in `test/versionen/` ab, einmal je Version |
| `npm run angaben`                       | trägt Namen, Adressen und Hinweise überall ein, siehe [Veröffentlichen](Veroeffentlichen.md)  |
| `npm run seite`                         | stellt die Live-Version in `_site/` zusammen                                                  |

Nur wer die Schrift ändern will, braucht zusätzlich Python: `skripte/schriften.py` erklärt am Anfang, wie.

## Eine Änderung von Anfang bis Ende

1. Eigenen Zweig anlegen: `git switch -c kurzer-name`
2. In `src/` ändern. `spielmaterial/PEC-App.html` nie von Hand bearbeiten.
3. `npm run build`
4. Passende Tests laufen lassen, die Tabelle steht in [Testen](Testen.md#welcher-test-wofür).
5. Die App öffnen und die Änderung ansehen, auf dem Laptop und auf dem Beamer.
6. `npm run format`, dann `npm run pruefen`.
7. Quellcode und gebaute App zusammen committen, Pull Request öffnen.

## Mit Claude weiterbauen

Die App ist im Gespräch zwischen einem Medizinstudenten und Claude Opus 5.6 entstanden, in Perplexity Computer. Damit das jemand anderes fortsetzen kann, liegt alles, was Claude über das Projekt wissen muss, im Repository.

### Was bereitliegt

| Datei                                               | Zweck                                                      | Wird gelesen                             |
| --------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------- |
| [`AGENTS.md`](../AGENTS.md)                         | Regeln, Befehle, Landkarte. Gilt für jeden KI-Agenten      | immer                                    |
| [`CLAUDE.md`](../CLAUDE.md)                         | bindet `AGENTS.md` ein, dazu Hinweise nur für Claude Code  | immer                                    |
| [`.claude/rules/`](../.claude/rules)                | Regeln für bestimmte Dateien, etwa das Dateiformat         | wenn solche Dateien bearbeitet werden    |
| [`.claude/skills/`](../.claude/skills)              | Schritt-für-Schritt-Abläufe                                | wenn die Aufgabe passt oder nach `/name` |
| [`.claude/settings.json`](../.claude/settings.json) | erlaubt Bauen und Testen ohne Nachfrage, sperrt `git push` | immer                                    |

Eigene Vorlieben gehören in `CLAUDE.local.md`. Diese Datei bleibt auf deinem Computer.

### Loslegen

1. Claude Code nach der [offiziellen Anleitung](https://code.claude.com/docs/en/quickstart) installieren.
2. Im Ordner `PEC-Trainer` das Programm `claude` starten.
3. Zum Kennenlernen fragen: „Erkläre mir, wie ein Klick auf ‚Richtig‘ bis zum Beamer kommt.“

Andere Agenten können mit `AGENTS.md` arbeiten. Kennt dein Werkzeug diese Datei nicht, gib sie ihm als Erstes zu lesen.

### Abläufe

| Aufruf                 | Wofür                                                              |
| ---------------------- | ------------------------------------------------------------------ |
| `/verify`              | bauen, testen, ansehen. Vor jedem Commit                           |
| `/neue-untersuchung`   | Diagnostik mit Preis, Laborwerten und Normalbefund ergänzen        |
| `/neues-folienelement` | neue Art von Element im Folieneditor                               |
| `/neuer-spielmodus`    | Disziplin ergänzen, zum Beispiel praktische Aufgaben               |
| `/neue-jahreszeit`     | weitere Szene für die Menüs                                        |
| `/screenshots`         | Bildschirmfotos für die Dokumentation neu aufnehmen                |
| `/neue-version`        | Version vorbereiten: Nummer, Änderungsliste, alle Tests, Sicherung |
| `/veroeffentlichen`    | Schritte bis zur Live-Version, startet nur auf Zuruf               |

## So wird geplant

Diese Grundsätze haben die App bis hierher getragen. Sie gelten für Menschen genauso.

1. **Erst fragen, dann bauen.** Vor größeren Aufgaben stellt der Agent alle offenen Fragen auf einmal, jede mit einem Vorschlag. Was unbeantwortet bleibt, wird als Annahme aufgeschrieben.
2. **Quellen vor Vermutungen.** Spielregeln kommen von der Seite des Contests, Preise aus der Preisliste. Geschätztes ist als geschätzt markiert.
3. **Das Unumkehrbare zuerst.** Das Dateiformat lässt sich nie zurücknehmen, eine Schaltfläche jederzeit. Entsprechend viel Zeit bekommt es.
4. **Kleine Schritte, die sich prüfen lassen.** Zu jedem Schritt gehört, woran man erkennt, dass er fertig ist: ein Test, ein Bildschirmfoto, ein Vergleich.
5. **Belege statt Behauptungen.** „Funktioniert“ heißt: Der Test ist gelaufen und hier ist die Ausgabe. Was nicht geprüft wurde, wird genannt.
6. **Hinsehen.** Tests finden kein Wort, das falsch umbricht. Nach jeder Änderung an der Oberfläche gehören Bildschirmfotos dazu, hell und dunkel, Laptop und Beamer.
7. **Fehler zweimal beheben.** Einmal im Code, einmal als Test, damit er nicht wiederkommt.
8. **Wissen gehört ins Repository.** Ein neues Gespräch mit einem Agenten beginnt ohne Erinnerung. Gründe kommen in [Entscheidungen](Entscheidungen.md), wiederkehrende Abläufe in einen Skill, Regeln in `AGENTS.md`.

### Lange Aufgaben

- Eine Aufgabe, ein Gespräch. Für das nächste Thema neu beginnen, dann ist der Kopf frei.
- Bei Aufgaben über mehrere Dateien zuerst einen Plan verlangen und ihn lesen, bevor Code entsteht. In Claude Code gibt es dafür den Planungsmodus, `Umschalt` + `Tab` wechselt den Modus.
- Vor einer Pause den Stand aufschreiben lassen: was fertig ist, was fehlt, welche Tests gelaufen sind.

## Vorlagen für Aufträge

Gute Aufträge nennen Ziel, Grenze und Prüfung.

**Fehler beheben**

> In der App passiert Folgendes: … Erwartet hätte ich: … So lässt es sich nachstellen: … Schreibe zuerst einen Test, der den Fehler zeigt, behebe dann die Ursache und führe `/verify` aus.

**Funktion ergänzen**

> Ich möchte, dass … Nutzen sollen das die Spielleitung und die Teams so: … Lies `docs/Anforderungen.md` und `docs/Entscheidungen.md`. Stelle mir offene Fragen auf einmal und schlage einen Plan vor, bevor du etwas änderst.

**Aussehen ändern**

> Auf dem Beamer ist … schlecht zu erkennen. Ändere nur das. Zeige mir vorher und nachher, hell und dunkel.

**Untersuchung ergänzen**

> `/neue-untersuchung` Push-Enteroskopie unter „Endoskopie“, 30 Punkte, geschätzt. Suchwörter: Doppelballon, Dünndarmspiegelung

**Code verstehen**

> Erkläre mir ohne Fachbegriffe, was passiert, wenn … Ändere nichts.

## Worauf Menschen achten müssen

- **Medizin:** KI-Texte klingen auch dann sicher, wenn sie falsch sind. Normalwerte, Befunde und Lösungen prüft immer jemand mit Fachwissen.
- **Bilder:** Ein Agent darf nur Bilder mit geklärter Lizenz einbauen und trägt Urheber, Lizenz und Quelle ein.
- **Patientendaten:** Echte Fälle, Aufnahmen und Namen gehören nicht in ein Gespräch mit einer KI und nicht in dieses Repository.
- **Zugangsdaten:** API-Schlüssel nie in Aufträge, Dateien oder Commits schreiben.
- **Veröffentlichen:** Hochladen und Versionen freigeben bleibt Sache von Menschen.
