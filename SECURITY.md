<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Sicherheit

## Eine Lücke melden

Bitte nicht als öffentliches Issue, sondern:

<!-- angaben:kontakt -->

- vertraulich über GitHub: [Sicherheitslücke melden](https://github.com/Konsensmilch/PEC-Trainer/security/advisories/new)

<!-- /angaben -->

Hilfreich sind Version, Browser, Schritte zum Nachstellen und, falls nötig, eine Beispieldatei ohne echte Daten. Das Projekt läuft ehrenamtlich, eine Antwort kann einige Tage dauern.

Fehler werden in der jeweils neuesten Version behoben. Ältere Versionen bekommen keine Korrekturen, alle Fälle laufen auch mit der neuen.

## Was als Lücke zählt

- Eine präparierte `.pec`-Datei führt beim Öffnen fremden Code aus.
- Inhalte eines Falls oder ein API-Schlüssel gelangen ohne Zutun ins Internet.
- Der Beamer zeigt etwas, das geheim bleiben soll. Das ist kein Angriff, aber für ein Spiel genauso schlimm. Dafür reicht ein normales Issue.

## So schützt die App

- Sie läuft ohne Server. Es gibt keine Konten und keine Statistik.
- Texte aus Falldateien werden vor dem Anzeigen bereinigt. Eine Inhaltsrichtlinie verbietet dem Browser zusätzlich, Code nachzuladen.
- In das Internet geht nur die KI-Hilfe, nach Klick und mit eigenem Schlüssel, und die Links zur Bildersuche in der freien Diagnostik.

## Was du selbst tun kannst

- Falldateien nur von Leuten öffnen, denen du vertraust.
- Keine echten Patientendaten in Fälle schreiben.
- In der Live-Version keinen API-Schlüssel merken lassen. Alle Seiten unter derselben `github.io`-Adresse teilen sich den Speicher des Browsers. Die heruntergeladene App ist dafür besser geeignet.
- Auf fremden Computern nach dem Spielen Entwürfe und Einstellungen löschen: im Browser die Websitedaten entfernen.
