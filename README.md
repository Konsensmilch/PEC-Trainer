<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# PEC-App

<!-- angaben:abzeichen -->

[![Prüfung](https://github.com/Konsensmilch/PEC-Trainer/actions/workflows/pruefung.yml/badge.svg)](https://github.com/Konsensmilch/PEC-Trainer/actions/workflows/pruefung.yml)
[![Version](https://img.shields.io/github/v/release/Konsensmilch/PEC-Trainer?label=Version)](https://github.com/Konsensmilch/PEC-Trainer/releases/latest)
[![Lizenz: MIT](https://img.shields.io/badge/Lizenz-MIT-00606f)](LICENSE)

<!-- /angaben -->

Trainings-App für den Paul-Ehrlich-Contest (PEC). Eine einzige HTML-Datei, die ohne Installation und ohne Internet im Browser läuft. Die Spielleitung bedient den Laptop, die Teams sehen auf dem Beamer nur, was für sie bestimmt ist.

<!-- angaben:hinweis -->

> **Die PEC-App ist ein privates Projekt und kein offizielles Angebot des Paul-Ehrlich-Contests (PEC).** Sie kann zur internen Vorbereitung auf den PEC und zum Austausch von Fällen zwischen den Universitäten verwendet werden.

<!-- /angaben -->

![Moduswahl auf dem Beamer mit den fünf Spielmodi](docs/bilder/moduswahl-beamer.png)

## Live-Version

<!-- angaben:live -->

**[PEC-App im Browser öffnen](https://konsensmilch.github.io/PEC-Trainer/)** und dort auf „Testfall spielen“ klicken.

<!-- /angaben -->

Eigene Falldateien bleiben auch dort auf deinem Computer. Die App lädt sie nirgendwohin hoch.

## App starten

<!-- angaben:download -->

1. [PEC-App.html herunterladen](https://github.com/Konsensmilch/PEC-Trainer/releases/latest/download/PEC-App.html). Zum Ausprobieren dazu den [Testfall](https://github.com/Konsensmilch/PEC-Trainer/releases/latest/download/PEC-Testfall.pec).

<!-- /angaben -->

2. `PEC-App.html` doppelklicken. Sie öffnet sich im Browser, am besten in Chrome oder Edge. Auf dem Mac geht das über Rechtsklick, „Öffnen mit“, „Google Chrome“.
3. „Fall öffnen“ anklicken und eine `.pec`-Datei wählen. Sie lässt sich auch einfach ins Fenster ziehen.
4. Beamer anschließen, „Beamer öffnen“ anklicken und die Nachfrage des Browsers erlauben. Im Beamer-Fenster „Klicken für Vollbild“ anklicken.
5. Teams eintragen, Spielmodus wählen, losspielen.

Den Rest erklärt die [Anleitung](docs/Anleitung.md): Buzzer, Tasten, eigene Fälle, Online-Spiel, Drucken.

## Unterlagen zum Spielen

Alles Nötige liegt im Ordner [`spielmaterial`](spielmaterial).

| Datei                                                                          | Wofür                                         | Drucken        |
| ------------------------------------------------------------------------------ | --------------------------------------------- | -------------- |
| [PEC-App.html](spielmaterial/PEC-App.html)                                     | Die App                                       | nein           |
| [PEC-Testfall.pec](spielmaterial/faelle/PEC-Testfall.pec)                      | Vollständiger Testfall mit allen Spielmodi    | nein           |
| [DD-Antwortbogen.pdf](spielmaterial/dokumente/DD-Antwortbogen.pdf)             | Differentialdiagnosen, zum Ausfüllen          | einmal je Team |
| [DD-Jurybogen.pdf](spielmaterial/dokumente/DD-Jurybogen.pdf)                   | Differentialdiagnosen, Punkte und Plätze      | einmal         |
| [Preisliste-Diagnostik.pdf](spielmaterial/dokumente/Preisliste-Diagnostik.pdf) | Klinischer Fall, was jede Untersuchung kostet | einmal je Team |

## So funktioniert der PEC

Beim [Paul-Ehrlich-Contest](https://paul-ehrlich-contest.de/ablauf.html) treten Teams von Medizinstudierenden gegeneinander an. Die App bildet vier der fünf Disziplinen nach:

| Disziplin              | Ablauf                                                                                         | Punkte in der App                    |
| ---------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------ |
| Blickdiagnosen         | Ein Bild ist 30 Sekunden zu sehen. Wer zuerst buzzert, hat 5 Sekunden für die Antwort.         | +30 oder −15                         |
| Differentialdiagnosen  | Alle Teams sehen dieselben Bilder und füllen gleichzeitig einen Antwortbogen aus.              | 150, 125, 100 … nach Platz           |
| Multiple-Choice-Fragen | Teams wählen reihum eine Frage aus einer Tafel, sortiert nach Studienjahr und Punktwert.       | 20 bis 100, falsch kostet die Hälfte |
| Klinischer Fall        | Teams fordern reihum Untersuchungen an, jede kostet Punkte. Wer die Diagnose weiß, darf lösen. | +250 oder −125                       |
| Praktische Aufgaben    | Noch nicht in der App                                                                          | –                                    |

Zeiten und Punkte lassen sich in jedem Fall ändern. Ausführlich: [Spielregeln](docs/Spielregeln.md).

## Bildschirmfotos

| Laptop der Spielleitung                                                                                | Beamer für die Teams                                                                             |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| ![Klinischer Fall auf dem Laptop mit Suche, Befund und Lösung](docs/bilder/klinischer-fall-laptop.png) | ![Derselbe Moment auf dem Beamer, nur die Laborwerte](docs/bilder/klinischer-fall-beamer.png)    |
| ![Blickdiagnose auf dem Laptop mit Lösung und Notizen](docs/bilder/blickdiagnose-laptop.png)           | ![Blickdiagnose auf dem Beamer, nur Bild, Zeit und Punkte](docs/bilder/blickdiagnose-beamer.png) |
| ![Editor für eigene Fälle](docs/bilder/editor.png)                                                     | ![Aufgelöste Multiple-Choice-Frage](docs/bilder/multiple-choice-beamer.png)                      |

Weitere Ansichten und die Bildnachweise stehen unter [docs/bilder](docs/bilder/README.md).

## Eigene Fälle

„Neuer Fall“ legt einen Fall aus einer Vorlage an, „Fall editieren“ öffnet einen vorhandenen. Bilder, Videos, Laborwerte, Untersuchungen mit Preisen und Folien zur Auflösung stecken alle in einer `.pec`-Datei. Jeder Fall funktioniert mit jeder Version der App, auch ein neuer Fall mit einer alten App.

**Fälle zwischen Universitäten austauschen:** Es genügt, die `.pec`-Datei zu verschicken. Dieses Repository ist dafür nicht gedacht, denn hier ist alles öffentlich, auch die Lösungen. Was vorher zu prüfen ist, steht in der [Anleitung](docs/Anleitung.md#speichern-und-weitergeben).

**Bitte keine echten Patientendaten verwenden.** Auch Bilder können Personen erkennbar machen.

## Weiterentwickeln

| Du möchtest                                                 | Hier entlang                                                                     |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------- |
| den Code verstehen                                          | [Architektur](docs/Architektur.md), [Dateiformat](docs/Dateiformat.md)           |
| wissen, was die App können soll und warum sie so gebaut ist | [Anforderungen](docs/Anforderungen.md), [Entscheidungen](docs/Entscheidungen.md) |
| mit Claude oder einem anderen KI-Agenten weiterbauen        | [Weiterentwickeln](docs/Weiterentwickeln.md), [AGENTS.md](AGENTS.md)             |
| etwas beitragen                                             | [CONTRIBUTING.md](CONTRIBUTING.md)                                               |

Kurzfassung mit Node.js ab 20.15:

```sh
npm ci                                # einmalig: Werkzeuge installieren
npx playwright install chromium       # einmalig: Browser für die Tests
npm run build                         # baut spielmaterial/PEC-App.html
npm test                              # testet die gebaute App
```

## Hinweise

<!-- angaben:hinweise -->

- Die Preise der Diagnostik sind nicht offiziell vom PEC. Sie orientieren sich an der Liste „Klinische Fälle – Kosten“ von 2016. Was dort fehlt, ist geschätzt.
- Alle Inhalte des Testfalls dienen nur zur Prüfung aller Funktionen. Sie sind KI-generiert bzw. von einer KI aus dem Internet heruntergeladen und ausgewertet, ohne weitere menschliche Kontrolle. Sie sind nicht fachlich gegengelesen und keine Behandlungsempfehlung.

<!-- /angaben -->

Auch Normalwerte und Normalbefunde in der App dienen nur dem Üben und ersetzen keine Fachinformation.

## Lizenz

<!-- angaben:copyright -->

© 2026 Alexander Fischer, Malik Dereli, Ali Khan

<!-- /angaben -->

- Programmcode: [MIT](LICENSE)
- Texte, Druckvorlagen und Testfall: [CC BY 4.0](LICENSES/CC-BY-4.0.txt)
- Bilder, Schrift und Symbole von anderen behalten ihre eigenen Lizenzen. Alle stehen in [LIZENZEN.txt](LIZENZEN.txt), die der App auch dort unter „Hilfe“, die eines Falls im Editor unter „Bildnachweise“.

Wer mitgewirkt hat, steht in [AUTHORS.md](AUTHORS.md).

## In English

PEC-App is an offline training app for the Paul-Ehrlich-Contest, a team competition for medical students in Germany. It is a private project, not an official product of the contest, and is meant for preparing teams and for sharing practice cases between universities. The prices in it are not official either. The app is a single HTML file: the host runs the game on a laptop, the teams follow on a projector. Cases are stored in `.pec` files that never leave your computer. The app and its documentation are in German. To try it, download [PEC-App.html](spielmaterial/PEC-App.html) and [PEC-Testfall.pec](spielmaterial/faelle/PEC-Testfall.pec), open the HTML file in a browser and choose “Fall öffnen”. Contributions in English are welcome.
