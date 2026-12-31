---
paths:
  - 'src/02-zip.js'
  - 'src/03-format.js'
  - 'src/04-catalog.js'
  - 'test/compat.mjs'
  - 'test/versionen.mjs'
  - 'test/versionen/**'
  - 'docs/Dateiformat.md'
---

# Dateiformat `.pec`

Eine ausgelieferte App lässt sich nicht zurückholen. Fälle von morgen müssen mit ihr laufen, Fälle von gestern mit jeder künftigen. Die vollständigen Regeln stehen in `docs/Dateiformat.md`, sie gelten ohne Ausnahme.

Vor jeder Änderung beantworten und in den Plan schreiben:

1. Was macht eine alte App mit dem neuen Feld? Sie muss es übergehen und beim Speichern behalten.
2. Was macht die neue App, wenn das Feld fehlt? `normalizeCase` ergänzt einen Wert, mit dem sich alte Fälle wie bisher spielen.
3. Wird etwas Vorhandenes umbenannt, gelöscht oder umgedeutet? Dann einen anderen Weg suchen: neues Feld, altes weiter mitschreiben.
4. Bekommt etwas Neues einen Ersatz, den alte Apps zeigen können, etwa `fallback` bei Folienelementen?

Nie anfassen:

- `CAT1` in `04-catalog.js` und vorhandene Kennungen in `CATALOG` und `PARAMS`
- vorhandene Werte in `RULES`. Fälle speichern nur Abweichungen davon
- Dateien in `test/versionen/`

Danach immer `npm test -- compat versionen editor`. Schlägt einer davon fehl, ist die Änderung falsch, nicht der Test.
