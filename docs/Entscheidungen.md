<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Entscheidungen

Warum die App so gebaut ist. Wer etwas davon ändern will, sollte den Grund kennen und die neue Entscheidung hier eintragen.

## Aufbau

### Eine HTML-Datei ohne Framework

Die App soll sich weitergeben lassen wie ein Dokument und in Jahren noch starten. Jede Abhängigkeit wäre etwas, das veraltet. Deshalb gibt es zur Laufzeit keine fremden Pakete, und das Bauen ist ein einziges Skript.

Folge: Neue Bibliotheken kommen nicht in die App. Was sie bräuchte, wird klein selbst geschrieben, zum Beispiel der ZIP- und der PDF-Teil.

### Ein gemeinsamer Namensraum

`build.mjs` hängt die Module hintereinander, statt sie zu importieren. Das spart einen Bundler. Dafür bricht das Bauen ab, wenn ein Funktionsname doppelt vorkommt.

### Die gebaute App liegt im Repository

Wer nur spielen will, braucht kein Node.js. Damit App und Quellcode nicht auseinanderlaufen, baut die automatische Prüfung neu und vergleicht Byte für Byte.

## Spielen

### Der Laptop zeichnet auch den Beamer

Das Beamer-Fenster hat keinen eigenen Programmcode. Zwei Seiten, die sich Nachrichten schicken, könnten auseinanderlaufen, und bei Dateien von der Festplatte schränken Browser diesen Austausch ein. So gibt es nur einen Zustand.

### Spielstand als reines JSON

Rückgängig, Wiederherstellen nach einem Absturz und Testen werden dadurch einfach: Ein Stand ist eine Zeichenkette. Funktionen, DOM-Elemente oder Datumsobjekte gehören deshalb nie in `P`.

### Feste Bühne mit 1600 × 900 Punkten

Ein Fall sieht auf jedem Beamer gleich aus. Die Bühne wird als Ganzes skaliert, Zeilen brechen überall an derselben Stelle um.

### Der übliche nächste Schritt ist immer hervorgehoben

Die Spielleitung soll Teams ansehen, nicht die Bedienung suchen. `Enter` führt durch den ganzen Abend, `Z` macht jeden Fehlgriff rückgängig.

## Fälle

### ZIP ohne Kompression

Bilder und Videos sind schon komprimiert, Packen spart fast nichts. Ohne Kompression kann jedes Programm die Datei lesen, auch wenn es die App einmal nicht mehr gibt.

### Jeder Fall bringt seine Preisliste mit

Sonst würde ein Fall sich ändern, sobald eine neue App andere Preise hat. Der Editor bietet neue Untersuchungen zum Übernehmen an, zwingt sie aber niemandem auf.

### Regeln nur als Abweichung

Im Fall steht nur, was von den Voreinstellungen abweicht. Die Voreinstellungen selbst dürfen sich deshalb nicht ändern, sonst spielen sich alte Fälle anders.

### Lesen nie verweigern

Eine beschädigte oder zu neue Datei öffnet sich so weit wie möglich. Am Übungsabend hilft ein halber Fall mehr als eine Fehlermeldung.

## Editor und Ausdruck

### Eigener PDF-Export

Über den Druckdialog des Browsers hingen Format und Ausrichtung vom Betriebssystem und vom PDF-Programm ab, Folien erschienen hochkant. Der eigene Export schreibt Querformat fest in die Datei.

### KI nur mit eigenem Schlüssel und nur mit Text

Die App hat keinen Server, der einen gemeinsamen Schlüssel schützen könnte. Bilder werden nie gesendet, weil sie Patienten zeigen oder geschützt sein können. Vorschläge landen erst nach einem Klick im Fall.

## Gestaltung

### Alle Farben aus einer Grundfarbe

`01b-theme.js` leitet Flächen, Kontraste und Ergänzungsfarbe aus einem Hex-Code ab. Neue Oberflächen verwenden die vorhandenen Variablen, dann passen sie zu jedem Thema, hell und dunkel.

### Jahreszeiten nur in Menüs

Schnee neben einem Röntgenbild lenkt ab. Die Szenen laufen nur auf der Startseite, in der Moduswahl und im Wartebild. Wer im Betriebssystem Bewegung reduziert hat, sieht ein ruhiges Bild.

## Projekt

### Deutsch in Oberfläche, Texten und Kommentaren

Die App richtet sich an Studierende in Deutschland, viele davon ohne Programmiererfahrung. Bezeichner im Code sind kurz und gemischt, das bleibt so.

### Tests im echten Browser, gegen die fertige Datei

Die meisten Fehler entstehen im Zusammenspiel von Fenstern, Tasten und Dateien. Deshalb klicken die Tests durch die gebaute App, statt einzelne Funktionen zu prüfen.

### Der Hinweis „nicht offiziell“ steht an jeder Stelle, die zählt

Die App trägt den Namen des Contests in der Überschrift und geht an andere Universitäten. Dort weiß niemand, wer dahintersteckt. Deshalb steht auf der Startseite, in der Moduswahl auf dem Beamer, in der Hilfe, auf den Druckvorlagen und in der Live-Version, dass es ein privates Projekt ist. Für die Preisliste gilt dasselbe: Sie darf nur mit dem Hinweis erscheinen, dass die Preise nicht offiziell vom PEC sind. Der Wortlaut steht einmal in `skripte/projekt.mjs`.

### Im Impressum steht nur eine Person

Eine Anschrift ist privat und gehört zu genau einem Menschen. `projekt.json` trennt deshalb zwischen Autoren und der verantwortlichen Person. In einer Kopie des Repositorys baut GitHub keine Live-Version, solange dort noch die alten Angaben stehen. So veröffentlicht niemand die Anschrift von jemand anderem.

### Kein Universitätslogo im Repository

Logos von Hochschulen stehen nicht unter freien Lizenzen. Die öffentliche Fassung zeigt auf dem Segel des Sommerbilds eine Pulslinie. Ein eigenes Logo kommt mit `npm run build -- --logo pfad/logo.svg` in eine private Fassung unter `dist/`.

### Bildschirmfotos ohne Bilder unter „Weitergabe unter gleichen Bedingungen“

Der Testfall enthält einige Bilder unter CC BY-SA. Damit die Fotos für die Dokumentation unter CC BY stehen können, zeigen sie nur Bilder, die gemeinfrei sind oder eine freiere Lizenz haben.
