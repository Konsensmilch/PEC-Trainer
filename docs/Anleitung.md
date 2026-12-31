<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Anleitung

- [App starten](#app-starten)
- [Fall öffnen](#fall-öffnen)
- [Beamer einrichten](#beamer-einrichten)
- [Teams und Buzzer](#teams-und-buzzer)
- [Spielen](#spielen)
- [Tasten](#tasten)
- [Ohne zweiten Bildschirm und online](#ohne-zweiten-bildschirm-und-online)
- [Eigene Fälle bauen](#eigene-fälle-bauen)
- [Speichern und weitergeben](#speichern-und-weitergeben)
- [Drucken](#drucken)
- [Aussehen](#aussehen)
- [Wenn etwas nicht klappt](#wenn-etwas-nicht-klappt)

<!-- angaben:hinweis -->

> **Die PEC-App ist ein privates Projekt und kein offizielles Angebot des Paul-Ehrlich-Contests (PEC).** Sie kann zur internen Vorbereitung auf den PEC und zum Austausch von Fällen zwischen den Universitäten verwendet werden.
>
> Die Preise der Diagnostik sind nicht offiziell vom PEC. Sie orientieren sich an der Liste „Klinische Fälle – Kosten“ von 2016. Was dort fehlt, ist geschätzt.

<!-- /angaben -->

## App starten

`PEC-App.html` auf den Laptop laden und doppelklicken. Mehr ist nicht nötig, auch kein Internet.

Am besten läuft sie in Chrome oder Edge, weil diese Browser direkt in die geöffnete Falldatei speichern. Safari und Firefox funktionieren auch, legen beim Speichern aber jedes Mal eine neue Datei in „Downloads“ ab.

| System  | In Chrome öffnen                                                               |
| ------- | ------------------------------------------------------------------------------ |
| macOS   | Rechtsklick auf die Datei, „Öffnen mit“, „Google Chrome“                       |
| Windows | Rechtsklick auf die Datei, „Öffnen mit“, „Google Chrome“ oder „Microsoft Edge“ |
| Linux   | Datei ins Browserfenster ziehen                                                |

![Startseite mit Fall öffnen, Neuer Fall und Fall editieren](bilder/startseite.png)

## Fall öffnen

„Fall öffnen“ anklicken und eine `.pec`-Datei wählen, oder die Datei ins Fenster ziehen. Ein Doppelklick auf die `.pec`-Datei hilft nicht, weil der Computer diese Endung nicht kennt.

Zum Ausprobieren gibt es [PEC-Testfall.pec](../spielmaterial/faelle/PEC-Testfall.pec). Er enthält alle Spielmodi.

## Beamer einrichten

1. Beamer per Kabel verbinden.
2. Den Beamer als **erweiterten** Bildschirm einstellen, nicht als Kopie.
   - macOS: Systemeinstellungen, „Displays“, den Beamer als „Erweiterte Anzeige“ verwenden.
   - Windows: `Windows` + `P`, „Erweitern“.
3. In der App „Beamer öffnen“ anklicken und die Nachfrage zur Fensterverwaltung erlauben. Das Fenster erscheint dann in Chrome und Edge direkt auf dem Beamer. In Safari und Firefox das Fenster selbst hinüberziehen.
4. Im Beamer-Fenster „Klicken für Vollbild“ anklicken. Später schaltet dort ein Doppelklick das Vollbild um.

Der Laptop zeigt links eine Vorschau des Beamers und rechts Lösung, Befunde und Notizen. In die Vorschau lässt sich klicken und zeichnen, der Beamer zeigt dasselbe.

| Laptop                                                   | Beamer                                                   |
| -------------------------------------------------------- | -------------------------------------------------------- |
| ![Moduswahl auf dem Laptop](bilder/moduswahl-laptop.png) | ![Moduswahl auf dem Beamer](bilder/moduswahl-beamer.png) |

## Teams und Buzzer

Anzahl und Namen der Teams stehen in der Moduswahl rechts, möglich sind ein bis sechs. Dort lässt sich auch einstellen, ob der Punktestand dauerhaft, zur Halbzeit und am Ende oder nur am Ende zu sehen ist.

Gebuzzert wird auf drei Wegen:

- mit den Zifferntasten `1` bis `6`
- mit einem Klick auf das Team unten im Fenster
- mit Buzzern, die sich am Computer wie eine Tastatur oder ein Gamepad anmelden. Anlernen unter „Einstellungen“, „Buzzer“: ins Feld klicken, Buzzer drücken.

Eine Buzzeranlage, die nur selbst leuchtet, passt zur Einstellung „Nur Stopp, Team danach wählen“. Dann hält ein Tastendruck die Zeit an, und du wählst das Team von Hand.

## Spielen

Die hervorgehobene Schaltfläche ist immer der übliche nächste Schritt, `Enter` löst sie aus. `Z` nimmt den letzten Schritt zurück, auch Punkte. Ein Klick auf die Punktzahl unten beim Team ändert Punkte oder Namen, das Listensymbol oben zeigt den Punkteverlauf.

### Blickdiagnosen

1. „Bild zeigen“. Die Zeit läuft.
2. Ein Team buzzert. Das Bild verschwindet, das Team hat 5 Sekunden.
3. „Richtig“ (`R`) oder „Falsch“ (`F`). Nach einer falschen Antwort „Bild wieder zeigen“, dann haben die anderen Teams die übrige Zeit.
4. Nach der Auflösung zeigt „Erklärung zeigen“ die Folien, falls der Fall welche hat.

### Differentialdiagnosen

1. Antwortbögen austeilen, dann „Starten“.
2. Die Bilder und danach vier Phasen laufen von allein durch: Verdachtsdiagnose, Differentialdiagnosen, weiterführende Diagnostik, Behandlungsoptionen.
3. Bei „Stopp“ die Bögen einsammeln und die Punkte vom Blatt eintragen. Der Beamer zeigt so lange nur „Stopp“.
4. „Punkte vergeben“ rechnet die Plätze aus.

![Differentialdiagnosen auf dem Beamer](bilder/differentialdiagnose-beamer.png)

### Multiple-Choice-Fragen

1. Das Team am Zug wählt ein Feld, du klickst es in der Vorschau an.
2. Antwort anklicken oder `A` bis `E` drücken. Bis zum Auflösen lässt sie sich ändern.
3. „Auflösen“.

![Fragentafel auf dem Beamer](bilder/multiple-choice-tafel-beamer.png)

### Klinischer Fall

1. „Fall vorstellen“ zeigt die Fallbeschreibung. Danach beginnt das erste Team.
2. Das Team nennt eine Untersuchung. Du tippst sie in die Suche (`/`), wählst sie aus und klickst auf „Befund zeigen“. Erst jetzt erscheint der Befund auf dem Beamer, und der Preis wird abgezogen.
3. Die Zeit steht, während du vorliest. „Vorgelesen, Zeit läuft weiter“ startet sie wieder.
4. Das Team löst (`D`) oder passt (`P`). Nach dem Passen oder einer falschen Diagnose haben die anderen Teams 10 Sekunden zum Buzzern. Danach ist das nächste Team dran.

Verlangt ein Team etwas, das nicht in der Liste steht, hilft „Freie Diagnostik“ (`G`): Name, Preis und Befund eintragen, auf Wunsch ein Bild dazu. Die Links zu Google in diesem Fenster sind neben der KI-Hilfe die einzige Stelle, an der die App ins Internet geht, und nur nach einem Klick.

Ausgegraute Einträge haben in diesem Fall keinen Befund.

| Laptop                                                               | Beamer                                                     |
| -------------------------------------------------------------------- | ---------------------------------------------------------- |
| ![Klinischer Fall auf dem Laptop](bilder/klinischer-fall-laptop.png) | ![Preisliste auf dem Beamer](bilder/preisliste-beamer.png) |

## Tasten

| Taste            | Wirkung                                         |
| ---------------- | ----------------------------------------------- |
| `Enter`          | hervorgehobene Schaltfläche                     |
| `Leertaste`      | Zeit anhalten oder weiter                       |
| `1` bis `6`      | Team buzzert                                    |
| `R` / `F`        | richtig oder falsch                             |
| `D` / `P`        | Diagnose stellen oder passen                    |
| `L` / `B`        | Preisliste oder Fallbeschreibung auf dem Beamer |
| `G`              | freie Diagnostik                                |
| `A` bis `E`      | Antwort einloggen                               |
| `←` / `→`        | Folien blättern                                 |
| `/`              | Untersuchung suchen                             |
| `V`              | Beamer verdunkeln                               |
| `Z`              | letzten Schritt zurücknehmen                    |
| `Umschalt` + `F` | Vollbild im Beamer-Fenster                      |

Dieselbe Übersicht steht in der App unter „Hilfe“.

## Ohne zweiten Bildschirm und online

**Nur ein Bildschirm, oder der Beamer spiegelt:** In den Einstellungen unter „Anzeige“ den „Spiegelmodus ohne Lösungen“ wählen. Dann zeigt die App nirgends, was kommt oder richtig ist, auch der Spielleitung nicht. Eine Person aus der Jury prüft die Antworten mit dem Lösungs-PDF.

**Videokonferenz:** „Beamer öffnen“ und nur das Fenster „PEC Beamer“ teilen, nicht den ganzen Bildschirm.

## Eigene Fälle bauen

„Neuer Fall“ beginnt mit einer Vorlage. Links stehen die Abschnitte, jeder ist freiwillig. Was leer bleibt, erscheint beim Spielen ausgegraut.

![Editor mit Befunden des klinischen Falls](bilder/editor.png)

- **Fallangaben:** Titel, Name, Logo. Der Titel ist auf dem Beamer zu sehen und sollte nichts verraten.
- **Blickdiagnosen, Differentialdiagnosen, Multiple-Choice-Fragen:** Bilder hineinziehen oder einfügen, Lösung und Erklärung ergänzen.
- **Klinischer Fall:** Fallbeschreibung, Diagnosen, Untersuchungen. Die Vorlage füllt alle Untersuchungen mit Normalbefunden, du änderst nur, was auffällig ist. Laborwerte trägst du einmal ein, sie erscheinen in jeder passenden Untersuchung.
- **Regeln:** Zeiten, Punkte und Abzüge für diesen Fall.
- **Bildnachweise:** Urheber, Lizenz und Quelle jedes Bildes. Wichtig, sobald du den Fall weitergibst.
- **Prüfen:** listet auf, was fehlt oder sich widerspricht.

Jede Untersuchung hat eine Befundart:

| Befundart               | Bedeutung im Spiel                                                               |
| ----------------------- | -------------------------------------------------------------------------------- |
| Normalbefund            | unauffällig, mit Text                                                            |
| Eigener Befund          | auffällig, mit Text, Laborwerten oder Bild                                       |
| Nicht durchführbar      | kostet trotzdem Punkte                                                           |
| Vom Patienten abgelehnt | kostet trotzdem Punkte                                                           |
| Nicht vorhanden         | für Organe oder Geräte, die es in diesem Fall nicht gibt, kostet trotzdem Punkte |
| Noch leer               | ausgegraut, „Kein Befund hinterlegt“                                             |

**Folien** für die Auflösung baut der eingebaute Folieneditor: Text, Bilder, Formen, Tabellen und Videos, auf Wunsch Schritt für Schritt eingeblendet.

![Folieneditor](bilder/folieneditor.png)

**KI-Hilfe** ist freiwillig und ausgeschaltet, bis du in den Einstellungen einen eigenen Anbieter mit API-Schlüssel einträgst. Dann gehen die Texte dieses Falls direkt vom Browser an diesen Anbieter. Bilder, Teamnamen und Punkte bleiben auf dem Computer. Jeder Vorschlag muss einzeln geprüft werden, denn KI-Texte können falsch sein.

**Keine echten Patientendaten.** Namen, Geburtsdaten und Aufnahmen von echten Patienten gehören nicht in einen Fall, auch nicht geschwärzt aus dem Klinikalltag.

## Speichern und weitergeben

Alles steckt in einer Datei, auch Bilder, Videos, Regeln und Preise. Zum Weitergeben reicht es, die `.pec`-Datei zu verschicken.

Bevor ein Fall an eine andere Universität geht:

- Unter „Prüfen“ nachsehen, ob noch etwas fehlt.
- Unter „Bildnachweise“ Urheber, Lizenz und Quelle eintragen. Bilder aus Lehrbüchern, Vorlesungen und den meisten Internetseiten sind geschützt und dürfen nicht ohne Erlaubnis weitergegeben werden.
- Unter „Fallangaben“ steht, wer den Fall erstellt hat. Bei „Bemerkung“ lässt sich ergänzen, ob ihn jemand fachlich gegengelesen hat.
- Die Datei direkt verschicken und nicht öffentlich ablegen. Sie enthält alle Lösungen.

Ältere Fälle laufen in jeder neuen App und neue Fälle in jeder älteren App. Kennt eine ältere App etwas noch nicht, zeigt sie einen Ersatz und behält das Neue beim Speichern bei.

Nicht gespeicherte Änderungen hebt der Browser als Entwurf auf und bietet sie auf der Startseite wieder an. Dasselbe gilt für ein unterbrochenes Spiel.

## Drucken

- **Vor dem Spiel:** Startseite, „Dokumente“: Antwortbogen, Jurybogen und Preisliste. Fertige Fassungen liegen in [`spielmaterial/dokumente`](../spielmaterial/dokumente).
- **Zu einem Fall:** im Editor „PDF“. Dort lassen sich Folien, Unterlagen, Lösungen und Notizen auswählen.

## Aussehen

Unter „Einstellungen“ gibt es sieben Farben und eine eigene, helle und dunkle Darstellung (für Laptop und Beamer getrennt) und Szenen passend zur Jahreszeit. Die Szenen erscheinen nur in Menüs und Wartezeiten, nie während des Spiels.

| Einstellungen                                                        | Dunkle Darstellung                                                |
| -------------------------------------------------------------------- | ----------------------------------------------------------------- |
| ![Einstellungen mit Farben und Jahreszeit](bilder/einstellungen.png) | ![Blickdiagnose in dunkler Darstellung](bilder/dunkel-laptop.png) |

## Wenn etwas nicht klappt

| Problem                                     | Abhilfe                                                                                                                             |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Der Beamer zeigt dasselbe wie der Laptop    | Bildschirme sind gespiegelt. Auf „erweitert“ umstellen, siehe [Beamer einrichten](#beamer-einrichten).                              |
| „Beamer öffnen“ tut nichts                  | Der Browser blockiert neue Fenster. In der Adresszeile das Symbol für blockierte Fenster anklicken und erlauben.                    |
| Das Beamer-Fenster erscheint auf dem Laptop | Die Fensterverwaltung wurde nicht erlaubt, oder der Browser kennt sie nicht. Fenster hinüberziehen, dann dort „Vollbild“ anklicken. |
| Beamer-Fenster aus Versehen geschlossen     | Wieder „Beamer öffnen“ anklicken. Das Spiel geht an derselben Stelle weiter.                                                        |
| Ein Video läuft nicht                       | Am besten eignet sich MP4 mit H.264. Andere Formate spielt nicht jeder Browser ab.                                                  |
| Speichern erzeugt immer neue Dateien        | Das ist in Safari und Firefox so. In Chrome oder Edge öffnen.                                                                       |
| Browser geschlossen, Änderungen weg         | Startseite öffnen, dort wird der Entwurf angeboten. Er liegt nur in dem Browser, in dem du gearbeitet hast.                         |
