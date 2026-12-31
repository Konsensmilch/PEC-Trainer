---
name: neue-jahreszeit
description: Ergänzt oder ändert eine jahreszeitliche Szene der PEC-App, die auf Startseite, Moduswahl und Wartebild erscheint. Benutzen für neue Feste, Wetter oder Anlässe.
argument-hint: '[Anlass und Zeitraum]'
---

# Neue Jahreszeit

Auftrag: $ARGUMENTS

Die Szenen sind nur in Menüs zu sehen. Während gespielt wird, erscheint nichts davon. Daran nichts ändern.

## Einbauen, alles in `src/05b-season.js`

1. **Liste.** In `SEASONS` eine Zeile `['kennung', 'Name', 'symbol']`. Das Symbol heißt wie bei Lucide. Die Auswahl in den Einstellungen folgt von selbst.
2. **Zeitraum.** In `seasonByDate()` ergänzen. Ein Fest geht vor der Jahreszeit, die Reihenfolge der Bedingungen entscheidet. Feste mit beweglichem Datum, etwa Ostern, berechnen statt Jahre aufzuzählen.
3. **Landschaft.** `Scene.art.<kennung>(D, u)` gibt SVG als Text zurück.
   - Zeichenfläche 1600 × 420, der Boden liegt unten, nach oben läuft das Bild in die Seite aus.
   - `D` ist wahr bei dunklem Design. Beide Fassungen gestalten, dunkel ist mehr als abgedunkelt.
   - `u` ist eine eindeutige Vorsilbe für `id`s, sonst stören sich zwei Fenster.
   - Bausteine: `p` Fläche, `c` Kreis, `r` Rechteck, `l` Linie, `sky`, `fir`, `tree`, `house`. Erst eine vorhandene Szene lesen, zum Beispiel `winter`.
4. **Bewegung.** In `Scene.layers` der Kennung eine oder mehrere Ebenen zuordnen: `snow`, `rain`, `leaves`, `fly`, `gulls`, `fire`. Eine neue liefert `init(W, H)` und `step(…)`. Größere Figuren, die fliegen, bekommen `start` und bleiben damit auf der Startseite über der Überschrift, sonst verdecken sie die kleine Schrift darunter. Teile der Landschaft bewegen sich über ihre Klasse: `bob`, `wave`, `sail`, `ghost`, `spin`, `drift`, `rip`, `lamp`, `flick`, `glow`.

## Maßstab

- ruhig: Die Schaltflächen darüber bleiben sofort lesbar, auch auf einem blassen Beamer
- ein klares Motiv mit einem kleinen Detail zum Entdecken, keine Sammlung von Symbolen
- weiche Formen und wenige Farben, passend zu den vorhandenen Szenen
- keine Marken, keine Figuren, an denen jemand Rechte hat
- bei `prefers-reduced-motion` steht das Bild still und sieht trotzdem fertig aus

## Prüfen

1. `npm run build`
2. Startseite, Moduswahl und Beamer fotografieren, hell und dunkel, bei 1280 × 720 und 1920 × 1080. Umschalten geht unter Einstellungen, Jahreszeit.
3. Ein Spiel starten: Von der Szene ist nichts mehr zu sehen.
4. `npm test -- flow neu --farben hell,dunkel`
5. Aufzählung der Szenen in `docs/Anforderungen.md` ergänzen und eine Zeile unter „Unveröffentlicht“ in `CHANGELOG.md`.
