<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Dateiformat .pec

Jeder Fall soll für immer mit jeder Version der App funktionieren. Deshalb ist das Format einfach gehalten und wird nur erweitert, nie umgebaut.

## Aufbau

Eine `.pec`-Datei ist ein gewöhnliches ZIP ohne Kompression. Umbenannt in `.zip` lässt sie sich mit jedem Programm ansehen.

```text
mimetype         Kennung des Formats
manifest.json    Kurzangaben: Version des Formats und der App, Titel, Autor, Datum
case.json        der ganze Fall
LIESMICH.txt     Erklärung für Menschen, die die Datei ohne App öffnen
media/           Bilder, Videos, Töne
```

## case.json

```jsonc
{
  "format": "pec-case",
  "v": 1,
  "meta": { "title": "Testfall 1", "author": "…", "role": "…", "org": "…", "created": "…", "modified": "…", "info": "…", "logo": "a_logo" },
  "rules": {},                          // nur Abweichungen von den Voreinstellungen, siehe RULES in src/03-format.js
  "media": {
    "a_t_em": { "name": "…", "type": "image/jpeg", "w": 1105, "h": 1300,
                "title": "…", "author": "…", "license": "…", "source": "https://…", "changes": "verkleinert" }
  },
  "modes": {
    "blick":  { "items":   [ { "id", "media", "question", "solution", "accept", "text", "note", "slides" } ] },
    "dd":     { "sets":    [ { "id", "title", "intro", "images", "vd", "dd", "diag", "th", "note", "slides" } ] },
    "mc":     { "columns": [ { "title", "q": [ { "id", "value", "text", "media", "options", "correct", "expl", "note", "slides" } ] } ] },
    "klinik": { "cases":   [ { "id", "patient", "vignette", "diagnoses", "explain", "note", "tree", "params", "findings", "slides" } ] },
    "praxis": {}
  }
}
```

Bilder werden überall über ihre Kennung aus `media` angesprochen. `correct` zählt ab 0.

### Klinischer Fall

Jeder Fall bringt seine eigene Preisliste mit. Ändert eine neue App die Standardliste, bleiben alte Fälle, wie sie sind.

```jsonc
"tree": [ { "id": "g_blut", "label": "Blut", "k": [
            { "id": "g_basislab", "label": "Basislabor", "k": [
              { "id": "serum", "label": "Serumchemie", "price": 10, "labs": ["na", "k", "ca"] } ] } ] } ],
"params": { "na": { "n": "Natrium", "u": "mmol/l", "lo": "135", "hi": "145", "v": "126" } },
"findings": { "serum": { "state": "befund", "text": "", "media": [] } }
```

`state` ist einer von sechs Werten: `normal`, `befund`, `nd` (nicht durchführbar), `abgelehnt`, `fehlt`, `leer`. Fehlt ein Eintrag, gilt `leer`.

### Folien

Eine Folie hat `bg`, `note` und die Elemente `els`. Jedes Element hat eine Art `t` und seine Lage auf der Bühne von 1600 × 900 Punkten (`x`, `y`, `w`, `h`, Drehung `r`). Es gibt `text`, `image`, `shape`, `table`, `video`, `audio` und `ink` (Handschrift). `step` legt fest, beim wievielten Klick ein Element erscheint.

## Regeln für Änderungen

Diese sieben Regeln gelten für jede Änderung, egal ob von Menschen oder KI-Agenten:

1. Vorhandene Felder nie umbenennen, umdeuten oder entfernen. Neues kommt nur als zusätzliches Feld mit Standardwert in `normalizeCase` dazu.
2. Unbekannte Felder, Elemente, Spielmodi und Dateien bleiben beim Speichern erhalten.
3. Neue Folienelemente bekommen immer ein `fallback` (`html`, `text` oder `media`), damit ältere Versionen etwas anzeigen.
4. `FORMAT` nur erhöhen, wenn alte Dateien umgerechnet werden müssen, und dafür einen Schritt in `MIGRATE` ergänzen. Schritte werden nie gelöscht.
5. Neue Untersuchungen bekommen eine neue, dauerhafte Kennung.
6. Vor jeder neuen Version laufen `npm test -- compat versionen`. Dafür liegt jede veröffentlichte App samt Testfall in [`test/versionen`](../test/versionen). `npm run sichern` legt sie dort ab und überschreibt nie etwas.
7. Der API-Schlüssel der KI-Hilfe steht nie in der Datei.

Lesen wird nie verweigert. Ist etwas beschädigt oder unbekannt, öffnet die App den Rest und sagt, was fehlt.

## Warum das in beide Richtungen funktioniert

| Fall                              | App | Was passiert                                                                                        |
| --------------------------------- | --- | --------------------------------------------------------------------------------------------------- |
| alt                               | neu | `normalizeCase` ergänzt fehlende Felder mit Standardwerten                                          |
| neu                               | alt | die alte App übergeht Unbekanntes, zeigt den `fallback` und schreibt Unbekanntes unverändert zurück |
| neu, in der alten App gespeichert | neu | alles Neue ist noch da                                                                              |

Der Test `versionen` prüft genau das mit echten früheren App-Dateien.
