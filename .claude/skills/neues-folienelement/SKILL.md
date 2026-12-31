---
name: neues-folienelement
description: Ergänzt eine neue Art von Element im Folieneditor der PEC-App, etwa ein Diagramm oder eine Zeitleiste. Benutzen, wenn Folien etwas können sollen, das mit Text, Bild, Form, Tabelle, Video, Ton und Stift nicht geht.
argument-hint: '[was das Element können soll]'
---

# Neues Folienelement

Auftrag: $ARGUMENTS

Zuerst prüfen, ob es ohne neue Art geht: als Form mit Text, als Tabelle oder als Bild. Eine neue Art bleibt für immer im Dateiformat.

## Format festlegen

Ein Element ist reines JSON in `els` einer Folie:

```jsonc
{
  "id": "…",
  "t": "zeitleiste",
  "x": 100,
  "y": 100,
  "w": 800,
  "h": 200,
  "r": 0,
  "punkte": [],
  "fallback": { "html": "<b>Verlauf</b><br>Tag 1: Fieber<br>Tag 3: Exanthem" }
}
```

- Maße in Folienpunkten, die Folie ist 1600 × 900.
- `fallback` ist Pflicht und wird bei jeder Änderung des Elements mitgeschrieben. Ältere Apps zeigen ihn an Stelle des Elements: `html` oder `text`, oder `media` mit der Kennung eines Bildes.
- Bilder nur über ihre Kennung aus `media`, nie als Daten im Element.
- Texte sind fremde Eingaben. `rich:` benutzen, nie `innerHTML`.

## Einbauen

1. `src/06-slides.js`: Zweig in `elNode(e, o)` vor dem letzten `else`. Er zeichnet das Element für Editor (`o.edit`), Vorschau (`o.thumb`), Spiel (`o.live`) und Druck (`o.print`).
2. `src/10-slideed.js`: Knopf in `tools()`, der `this.add({ t, w, h, … })` aufruft. Eigenschaften in `props()`, Bearbeiten nach Doppelklick in `startEdit()`.
3. `src/11b-pdf.js` liest das gezeichnete Element. Kommen Dinge vor, die es noch nicht kennt, dort ergänzen und das Ergebnis im PDF ansehen.
4. `docs/Dateiformat.md`, Abschnitt „Folien“: Feldliste ergänzen.
5. `docs/Anleitung.md`: ein Satz, wofür das Element da ist.

## Prüfen

- `test/slides.mjs`: einfügen, bearbeiten, verschieben, kopieren, rückgängig, speichern und wieder öffnen
- Fall mit dem neuen Element in einer älteren App öffnen: `npm test -- versionen compat`. Der Ersatz ist zu sehen, und nach dem Speichern in der alten App ist das Element noch vollständig.
- `npm test -- slides pdf play`
- Bildschirmfotos: Editor, Beamer, PDF, hell und dunkel
