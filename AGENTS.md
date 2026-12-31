<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: MIT
-->

# PEC-App

Trainings-App für den Paul-Ehrlich-Contest, einen Team-Wettbewerb für Medizinstudierende. Eine einzige HTML-Datei, gebaut aus `src/`. Die Spielleitung bedient den Laptop, die Teams sehen den Beamer. Wer die App benutzt, hat meist keine Programmiererfahrung und sitzt gerade vor einem Hörsaal.

Antworte auf Deutsch, außer jemand schreibt dir in einer anderen Sprache.

## Unverhandelbar

1. **Offline.** Die App bleibt eine HTML-Datei, die per Doppelklick ohne Internet läuft. Keine Bibliotheken, Schriften oder Dienste, die zur Laufzeit nachgeladen werden.
2. **Falldaten bleiben auf dem Gerät.** Kein Hochladen, keine Statistik, keine Fehlerberichte an Server. Nur die KI-Hilfe sendet etwas: Text, nie Bilder, mit eigenem Schlüssel und erst nach einem Klick.
3. **Jeder Fall läuft mit jeder App-Version**, auch ein neuer Fall mit einer alten App. Veröffentlichte Felder, Kennungen und voreingestellte Regeln werden nie umbenannt, gelöscht oder umgedeutet. Vor jeder Änderung am Format `docs/Dateiformat.md` lesen.
4. **Der Beamer verrät nichts.** Lösungen, „auffällig“ und alles Kommende stehen nur auf dem Laptop. Im Spiegelmodus (`S.mirror`) stehen sie auch dort nicht.
5. **Im Spiel lenkt nichts ab.** Jahreszeiten und Animationen gibt es nur in Menüs.
6. **Keine echten Patientendaten, keine Bilder ohne geklärte Lizenz, keine Zugangsdaten** in Dateien, Tests oder Commits.
7. **Veröffentlichen ist Sache von Menschen.** Kein `git push`, kein Tag, kein Release, kein Pull Request ohne ausdrücklichen Auftrag.
8. **Der Hinweis bleibt sichtbar.** Die App ist ein privates Projekt und nicht offiziell vom PEC, die Preise sind es auch nicht. Das steht auf Startseite, Beamer, Preisliste, Druckvorlagen, in Hilfe und Live-Version. Wortlaut: `skripte/projekt.mjs`.

Verlangt ein Auftrag etwas, das dagegen verstößt: anhalten, erklären, nachfragen.

## Befehle

```sh
npm run build          # src/ + assets/ → spielmaterial/PEC-App.html, LIZENZEN.txt
npm test -- play flow  # einzelne Tests in Chromium, ohne Namen laufen alle
npm run test:alle      # alle Tests in drei Browsern, hell und dunkel
npm run format         # Prettier
npm run pruefen        # Schnellprüfung wie auf GitHub
```

Die Tests bedienen die gebaute App. Nach einer Änderung in `src/` also immer zuerst bauen. Welcher Test wofür: `docs/Testen.md`.

## Landkarte

| Ort                      | Inhalt                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------ |
| `src/`                   | Quellcode. Die Nummer im Dateinamen legt die Reihenfolge fest, Aufgaben in `docs/Architektur.md` |
| `assets/`                | Schrift, Symbole, Bilder des Testfalls mit ihren Nachweisen                                      |
| `spielmaterial/`         | was zum Spielen nötig ist. App und Druckvorlagen sind erzeugt                                    |
| `test/versionen/`        | frühere Apps und Fälle, nie verändern                                                            |
| `skripte/`               | bauen, prüfen, Bildschirmfotos, Live-Version                                                     |
| `docs/Entscheidungen.md` | warum etwas so ist. Vor dem Umbauen lesen                                                        |
| `docs/Anforderungen.md`  | was die App können soll                                                                          |

## Stolpersteine

- `spielmaterial/PEC-App.html` und `LIZENZEN.txt` sind erzeugt. Nie von Hand ändern, nie ganz lesen: Die App hat 3 MB in sehr langen Zeilen. Suche in `src/`.
- Quellcode und gebaute App gehören in denselben Commit, sonst schlägt die Prüfung fehl.
- Alle Module teilen einen Namensraum. Vor einer neuen Funktion nachsehen, ob der Name frei ist.
- Jeder Spielschritt läuft durch `act()`, sonst fehlen Rückgängig und Wiederherstellen. Der Spielstand `P` bleibt reines JSON.
- Klickfunktionen lesen `P.st` erst beim Klick. Nach dem Zurücknehmen ist `P` ein neues Objekt, eine gemerkte Kopie wäre veraltet.
- Texte aus einem Fall sind fremde Eingaben. Sie kommen als Text oder mit `rich:` in die Seite, nie mit `innerHTML`.
- Das Beamer-Fenster hat keinen eigenen Code. Was dort steht, zeichnet der Laptop.
- Jede neue Datei braucht Urheber und Lizenz: als Kopf aus zwei Zeilen wie in den vorhandenen Dateien, bei Bildern und JSON als Eintrag in `REUSE.toml`. GitHub prüft das.

## Arbeitsweise

1. Betroffene Stellen lesen, dann planen. Bei mehr als einer Datei den Plan zeigen, bevor du änderst.
2. Offene Fragen auf einmal stellen, jede mit einem Vorschlag. Annahmen aufschreiben.
3. Nur ändern, was zum Auftrag gehört. Andere Fehler melden, nicht nebenbei umbauen.
4. Bei einem Fehler zuerst einen Test schreiben, der ihn zeigt, dann die Ursache beheben.
5. Medizinische Angaben nie aus dem Gedächtnis ergänzen. Quelle nennen oder als geschätzt markieren und um Prüfung bitten.

## Fertig heißt

- gebaut, passende Tests gelaufen, Ausgabe gelesen
- bei sichtbaren Änderungen Bildschirmfotos angesehen: Laptop und Beamer, hell und dunkel
- `npm run format` und `npm run pruefen` ohne Fehler
- Eintrag in `CHANGELOG.md` unter „Unveröffentlicht“, betroffene Dokumente angepasst
- im Bericht steht, was geprüft wurde und was nicht
