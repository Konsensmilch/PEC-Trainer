---
name: neue-version
description: Bereitet eine neue Version der PEC-App vor, mit Versionsnummer, Änderungsliste, vollständigen Tests und Sicherung für die Kompatibilitätstests. Benutzen, wenn eine Version freigegeben werden soll. Veröffentlicht nichts.
argument-hint: '[Versionsnummer]'
---

# Neue Version vorbereiten

Gewünschte Nummer: $ARGUMENTS

1. **Nummer wählen.** `src/01-core.js`, `APP_VERSION`:
   - dritte Stelle: Fehler behoben
   - zweite Stelle: neue Funktion
   - erste Stelle: Bedienung grundlegend anders. Das Dateiformat bleibt auch dann lesbar.

   Nur dort, in `package.json` und `CITATION.cff` trägt sie Schritt 3 ein.

2. **Änderungsliste.** In `CHANGELOG.md` den Abschnitt „Unveröffentlicht“ in Nummer und Datum umbenennen, darüber einen neuen leeren anlegen. Aus Sicht der Spielleitung schreiben: was ist anders, was muss ich wissen. `node skripte/aenderungen.mjs` zeigt, was später unter „Releases“ steht.

3. **Übertragen, bauen, alles testen.** `npm run angaben` überträgt Nummer und Datum und baut die App, dann `npm run test:alle`. Das dauert, bis dahin nichts am Code ändern. Alle Läufe müssen `ok` sein.

4. **Dokumente.** `npm run dokumente`, wenn sich Katalog oder Druck geändert haben. Bildschirmfotos nach `/screenshots`. Anleitung und Anforderungen gegen die Änderungsliste lesen.

5. **Sichern.** `npm run sichern` legt App und Testfall unter `test/versionen/` ab. Erst jetzt, wenn sich nichts mehr ändert: Gesicherte Dateien werden nie überschrieben. Ab hier prüft jeder Test, dass künftige Fassungen mit dieser zusammenpassen.

6. `npm run format`, `npm run pruefen`, dann `npm test -- versionen`.

7. **Bericht.** Nummer, Änderungen in drei Sätzen, Testergebnis, was von Hand zu prüfen bleibt (Liste „Von Hand prüfen“ in `docs/Testen.md`).

Danach aufhören. Commit, Tag und Release macht ein Mensch nach `docs/Veroeffentlichen.md` oder erteilt dafür einen eigenen Auftrag.
