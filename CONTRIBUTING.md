<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Mitmachen

Schön, dass du helfen möchtest. Dafür musst du nicht programmieren können: Fehler melden, Texte verbessern und Regeln prüfen hilft genauso.

## Bitte beachten

- **Keine echten Patientendaten.** Nicht in Meldungen, nicht in Fällen, nicht auf Bildschirmfotos. Auch Bilder ohne Namen können Menschen erkennbar machen.
- **Keine Fälle anhängen, die geheim bleiben sollen.** Alles hier ist öffentlich. Zum Nachstellen eines Fehlers reicht meist der Testfall.
- **Keine Bilder ohne geklärte Lizenz.** Bilder aus Lehrbüchern, Vorlesungen und den meisten Internetseiten sind geschützt. Willkommen sind gemeinfreie Bilder und solche unter CC0, CC BY oder CC BY-SA, mit Urheber und Quelle.

## Fehler melden

1. Nachsehen, ob es dazu schon ein Issue gibt.
2. Prüfen, ob der Fehler in der neuesten Version noch auftritt. Die Nummer steht in der App unter „Hilfe“.
3. Neues Issue anlegen, „Fehler melden“ wählen und das Formular ausfüllen.

Sicherheitslücken bitte vertraulich melden, siehe [SECURITY.md](SECURITY.md).

## Etwas vorschlagen

Lies vorher [Anforderungen](docs/Anforderungen.md) und [Entscheidungen](docs/Entscheidungen.md). Manches fehlt mit Absicht. Beschreibe im Issue, was dir beim Spielen fehlt, nicht nur die Lösung.

Bei medizinischen Angaben, Preisen und Spielregeln bitte immer die Quelle nennen.

## Code und Texte ändern

So richtest du alles ein: [Weiterentwickeln](docs/Weiterentwickeln.md).

1. Bei größeren Vorhaben zuerst ein Issue anlegen. Das erspart Arbeit, die sich nicht übernehmen lässt.
2. Repository forken und einen eigenen Zweig anlegen.
3. Ändern, `npm run build`, passende Tests, `npm run format`, `npm run pruefen`.
4. Eintrag in [CHANGELOG.md](CHANGELOG.md) unter „Unveröffentlicht“.
5. Pull Request öffnen und die Liste darin abarbeiten.

Ein Pull Request behandelt ein Thema. Quellcode und gebaute App gehören zusammen hinein.

### Was nie geht

- Falldaten an einen Server senden
- Bibliotheken oder Schriften zur Laufzeit aus dem Internet laden
- das Dateiformat so ändern, dass ein alter Fall oder eine alte App nicht mehr funktioniert
- auf dem Beamer zeigen, was erst später kommt

Warum, steht in [Anforderungen](docs/Anforderungen.md#unverrückbar).

### Mit KI-Unterstützung

Beiträge mit KI-Hilfe sind willkommen, die App ist selbst so entstanden. Du verantwortest, was du einreichst: Lies jede Zeile, prüfe jede medizinische Angabe, lass die Tests laufen. Regeln für Agenten stehen in [AGENTS.md](AGENTS.md).

## Lizenz deiner Beiträge

Mit einem Beitrag stellst du ihn unter dieselbe Lizenz wie die Datei, die du änderst: MIT für Code, CC BY 4.0 für Texte und Fallinhalte. Du bestätigst damit, dass du das darfst. Neue Dateien bekommen denselben Kopf aus zwei Zeilen wie die vorhandenen, Bilder und JSON-Dateien einen Eintrag in `REUSE.toml`.

## Umgang

Es gilt der [Verhaltenskodex](CODE_OF_CONDUCT.md).
