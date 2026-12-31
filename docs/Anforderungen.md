<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Anforderungen

Was die App können soll und für wen sie gedacht ist. Vor jeder größeren Änderung lohnt der Blick hierher, denn einige Punkte sind nicht verhandelbar.

## Worum es geht

Teams von Medizinstudierenden bereiten sich an ihren Universitäten auf den Paul-Ehrlich-Contest vor. Die Übungsabende liefen bisher mit PowerPoint-Präsentationen, die App soll sie ablösen. Außerdem sollen Universitäten Fälle untereinander austauschen können.

Die App ist ein privates Projekt und nicht offiziell vom PEC. Das muss überall erkennbar bleiben, wo sie den Contest nennt.

| Wer                                                    | Was sie sehen                                 |
| ------------------------------------------------------ | --------------------------------------------- |
| Spielleitung und Jury, am Laptop (macOS, meist Chrome) | Lösung, Befunde, Notizen, alle Bedienelemente |
| bis zu sechs Teams, am Beamer                          | nur, was gerade für sie bestimmt ist          |
| wer Fälle schreibt                                     | den Editor, ohne Programmierkenntnisse        |

## Unverrückbar

1. **Eine einzige HTML-Datei, komplett offline.** Kein Server, keine Installation, kein Nachladen.
2. **Fälle bleiben auf dem eigenen Computer.** Sie können urheberrechtlich geschützte Bilder enthalten. Die App lädt sie nie hoch.
3. **Jeder Fall läuft mit jeder Version,** alt mit neu und neu mit alt.
4. **Nichts verraten.** Was die Teams nicht wissen sollen, steht nie auf dem Beamer. Bei gespiegeltem Bildschirm gilt das auch für die Spielleitung.
5. **Nichts lenkt beim Spielen ab.** Jahreszeiten und Animationen gibt es nur in Menüs und Wartezeiten.

## Umgesetzt

### Spielen

- Vier Spielmodi: Blickdiagnosen, Differentialdiagnosen, Multiple-Choice-Fragen, klinischer Fall
- Ein bis sechs Teams mit eigenen Namen, Punkteanzeige dauerhaft, zur Halbzeit und am Ende oder nur am Ende
- Buzzern mit Tastatur, Maus oder angeschlossenen Buzzern. Alles funktioniert auch ohne Buzzer.
- „Nur Stopp“: Ein Tastendruck hält an, das Team bestimmt eine externe Buzzeranlage
- Punkte dürfen ins Minus gehen, auf Wunsch ist bei 0 Schluss
- Joker für Multiple-Choice-Fragen, ausgeschaltet als Voreinstellung
- Klinischer Fall: Das Team am Zug sieht nur seinen Namen. Preisliste und Fallbeschreibung blendet die Spielleitung bei Bedarf ein, Untermenüs lassen sich aufklappen.
- Freie Diagnostik für alles, was nicht in der Liste steht, mit eigenem Preis
- Untersuchungen dürfen mehrfach angefordert werden und kosten jedes Mal Punkte
- Nach jeder Aufgabe ist Platz für Lehrinhalte als Folien
- Was in einem Fall fehlt, ist ausgegraut
- Jeder Schritt lässt sich zurücknehmen, ein abgebrochenes Spiel fortsetzen

### Fälle bauen

- Neue Fälle aus Vorlagen, der klinische Fall beginnt mit lauter Normalbefunden
- Folieneditor mit Text, Bildern, Formen, Tabellen und Videos
- KI-Hilfe für Lücken, mit eigenem API-Schlüssel. Fehlt der KI etwas, soll sie nachfragen, statt zu raten.
- Export als PDF im Querformat: Folien, Unterlagen, Lösungen
- Druckvorlagen für Differentialdiagnosen und die komplette Preisliste

### Aussehen

- Sieben Farbthemen und eine frei wählbare Farbe, hell und dunkel
- Szenen für Frühling, Sommer, Herbst, Winter, Halloween, Weihnachten und Silvester, abschaltbar
- Angaben zum Fall: Logo, Name, Funktion, Erstellungs- und Änderungsdatum

## Bewusst weggelassen

- **Praktische Aufgaben:** vorgesehen, aber noch nicht gebaut. Überall dauerhaft ausgegraut.
- **Passwortschutz für Fälle:** nicht gewünscht, weil die Dateien erst nach dem Spielen verteilt werden.
- **Mehrere Fälle in einer Sitzung:** Ein Fall mit allen Disziplinen reicht, danach öffnet man den nächsten.
- **Konten, Cloud, Statistik:** widerspricht Punkt 1 und 2.

## Ideen für später

- Import vorhandener PowerPoint-Fälle
- Praktische Aufgaben mit Checkliste und Rangfolge
- Der Zusatzfall, bei dem alle Teams jederzeit buzzern dürfen
