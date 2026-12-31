---
name: verify
description: Prüft eine Änderung an der PEC-App vollständig, also bauen, testen, ansehen, formatieren. Vor jedem Commit benutzen und immer dann, wenn jemand fragt, ob etwas funktioniert.
---

# Änderung prüfen

Ziel ist ein Beleg, keine Vermutung. Was nicht gelaufen ist, gilt als nicht geprüft.

1. **Umfang feststellen.** `git status --short` und `git diff --stat`. Daraus die Tests ableiten, Tabelle „Welcher Test wofür“ in `docs/Testen.md`.
2. **Bauen.** `npm run build`. Die Tests bedienen die gebaute App, ohne diesen Schritt prüfen sie den alten Stand.
3. **Testen.** Die passenden Tests, zum Beispiel `npm test -- play flow neu`. Danach die Ausgabe lesen, nicht nur das Ende. Protokolle liegen in `test-ergebnisse/`.
4. **Andere Browser.** Bei Änderungen an Bedienung, Layout, Medien oder Speichern zusätzlich `npm test -- <Test> --browser firefox,webkit`, bei Farben `--farben hell,dunkel`.
5. **Ansehen.** Bei allem Sichtbaren die betroffene Ansicht fotografieren und das Bild wirklich betrachten: Laptop und Beamer, hell und dunkel. Auf umbrochene Wörter, Überlappungen, abgeschnittene Texte und schwachen Kontrast achten. Vorlage: `skripte/bilder.mjs`.
6. **Beamer.** Steht irgendwo etwas, das erst später kommt? Auch im Spiegelmodus und beim Zurücknehmen?
7. **Formatieren und Schnellprüfung.** `npm run format`, dann `npm run pruefen`.

Schlägt etwas fehl: Ursache suchen und beheben, danach ab Schritt 2 wiederholen. Einen Test nur ändern, wenn sich das gewünschte Verhalten geändert hat, und das im Bericht sagen.

## Bericht

Kurz und in dieser Reihenfolge:

1. was geändert wurde
2. welche Tests in welchen Browsern liefen, mit Ergebnis
3. was angesehen wurde
4. was nicht geprüft werden konnte, zum Beispiel echter Beamer, echte Buzzer, Safari auf einem Mac
