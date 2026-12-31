---
name: neue-untersuchung
description: Ergänzt oder ändert eine Untersuchung im Diagnostik-Katalog der PEC-App, mit Preis, Laborparametern, Normalbefund und Suchwörtern. Benutzen, wenn Diagnostik fehlt, nicht gefunden wird oder einen anderen Preis haben soll.
argument-hint: '[Name, Gruppe, Preis]'
---

# Untersuchung ergänzen

Auftrag: $ARGUMENTS

## Vorher klären

- Gibt es sie schon unter anderem Namen? In `src/04-catalog.js` und in `SYN` (`src/08-gm.js`) suchen. Oft fehlt nur ein Suchwort.
- Preis und Quelle. Ohne Quelle nach ähnlichen Untersuchungen schätzen und mit `~` kennzeichnen.
- Normalwerte: Quelle nennen und um fachliche Prüfung bitten. Nie aus dem Gedächtnis eintragen, ohne das zu sagen.

## Schritte

1. **Katalog.** In `CATALOG` in die passende Gruppe einfügen. Jede Ebene ist ein Leerzeichen eingerückt:

   ```text
   id|Bezeichnung|Preis|Laborparameter|Normalbild
    en_push|Push-Enteroskopie|30~
   ```

   Die Kennung ist kurz, klein, ohne Umlaute und neu. Sie steht für immer in gespeicherten Fällen. `~` hinter dem Preis heißt geschätzt. Laborparameter sind Kennungen aus `PARAMS`, mit Komma getrennt.

2. **Laborwerte**, falls es neue gibt. In `PARAMS`:

   ```text
   id|Name|Einheit|unten|oben|Normalwert
   hb|Hämoglobin|g/dl|13,5;12,0|17,5;16,0|15,2;13,6
   ```

   Männer vor dem Semikolon, Frauen dahinter. Eine leere Grenze bedeutet, dass es sie nicht gibt.

3. **Normalbefund mit Worten**, falls „Normalbefund“ nicht genügt: `NORMALTEXT`.

4. **Suchwörter** in `SYN` (`src/08-gm.js`): Kennung, dann alles, was jemand im Spiel dafür sagen könnte. Mit `~` nur zusammen mit einem Oberbegriff, damit „Lunge“ nicht zehn Treffer an die Spitze setzt.

5. **Alte Fälle** behalten ihre eigene Liste. Der Editor findet Fehlendes über die Kennung und bietet es unter „Neue Untersuchungen“ an. Dafür ist nichts zu tun, `CATVER` bleibt.

6. `npm run build`, dann `npm run dokumente`. Das erzeugt die Preisliste neu. Die PDF-Datei ansehen: kein Umbruch mitten in einer Gruppe, die neue Zeile am richtigen Ort.

7. Zahlen in Texten anpassen: `rg "geschätzt" docs README.md spielmaterial/README.md`.

8. `npm test -- compat versionen editor play pdf`

## Nie

- vorhandene Kennungen ändern oder wiederverwenden
- `CAT1` anfassen, daran erkennt die App Fälle aus Version 1.0
- Preise bestehender Untersuchungen ohne Quelle ändern
