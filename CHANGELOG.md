<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Änderungen

Aufgebaut nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/). Die Nummern bedeuten: erste Stelle grundlegend andere Bedienung, zweite Stelle neue Funktionen, dritte Stelle Fehler behoben. Jeder Fall läuft mit jeder Version.

## Unveröffentlicht

## 1.1.2, 31.12.2026

Erste öffentliche Version.

### Neu

- Hinweis, dass die App ein privates Projekt und nicht offiziell vom PEC ist, gedacht zur internen Vorbereitung und zum Austausch von Fällen zwischen den Universitäten. Er steht auf der Startseite, in der Moduswahl auf dem Beamer, in der Hilfe, auf den Druckvorlagen und in der Live-Version.
- Die Preisliste sagt auf dem Beamer, im Editor und auf jeder gedruckten Seite, dass die Preise nicht offiziell vom PEC sind.

### Geändert

- Der Testfall nennt in den Fallangaben, wer ihn erstellt hat und dass seine Inhalte von einer KI erzeugt oder aus dem Internet geladen und nicht von Menschen geprüft sind.
- Auf der Startseite fliegen Möwen, Schmetterlinge und Fledermäuse über der Überschrift und nicht mehr durch die Schrift.

## 1.1.1, 31.12.2026

### Neu

- Live-Version: Die Startseite bietet dort den Testfall mit einem Klick an.

### Geändert

- Auf dem Segel im Sommerbild ist eine Pulslinie statt eines Universitätslogos. Mit eigenem Logo lässt sich eine private Fassung bauen.
- Der Lizenztext unter „Hilfe“ nennt Rechteinhaber und Lizenzen vollständig.

### Behoben

- Wurde das Beamer-Fenster geschlossen und neu geöffnet, konnte die Verbindung zum Laptop abreißen.
- Ein Klick, der genau in den Moment fiel, in dem die App ihre Anzeige erneuert, ging verloren.
- Nach einer Punktekorrektur und „Zurück“ gingen Eintragungen im Punktebogen der Differentialdiagnosen und geänderte Teamnamen ins Leere.

## 1.1.0, 30.12.2026

### Neu

- Stopp-Buzzer: Ein Klick, `Enter` oder die Leertaste hält Bild und Zeit für alle an. Die Jury wählt danach das Team, das am externen Buzzer schneller war.
- Preisliste mit Untermenüs statt einer langen Liste. Dazu fehlende Untersuchungen, zum Beispiel die verschiedenen Serologien.
- Freie Diagnostik im Spiel: Verlangt ein Team etwas, das im Fall fehlt, legt die Spielleitung Befund und Preis selbst fest.
- Sechs Farbthemen und eine eigene Farbe per Hex-Code, helle und dunkle Töne ergeben sich daraus.
- Szenen passend zur Jahreszeit, dazu Halloween, Weihnachten und Silvester. Nur in Menüs, abschaltbar.
- Piktogramme in der Moduswahl.
- „Dokumente“ auf der Startseite: neue Bögen für die Differentialdiagnosen und eine Preisliste aller Untersuchungen.

### Geändert

- Modernere Schrift und ruhigere Gestaltung.
- Im klinischen Fall sehen die Teams beim Aussuchen nicht mehr dauerhaft die Fallbeschreibung, sondern wer an der Reihe ist oder die Preisliste.

### Behoben

- PDF-Dateien werden im Querformat angezeigt, auch in Programmen, die sie vorher hochkant zeigten. Die App erzeugt sie jetzt selbst, ohne den Druckdialog des Browsers.

## 1.0.0, 30.12.2026

Erste Fassung:

- Blickdiagnosen, Differentialdiagnosen, Multiple-Choice-Fragen und klinischer Fall
- Laptop für die Spielleitung, eigenes Fenster für den Beamer, Spiegelmodus
- Editor mit Vorlagen, Folieneditor, KI-Hilfe mit eigenem Schlüssel
- Dateiformat `.pec`
