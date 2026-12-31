---
name: screenshots
description: Nimmt die Bildschirmfotos für README und Dokumentation der PEC-App neu auf und prüft sie. Benutzen nach sichtbaren Änderungen an der Oberfläche oder vor einer neuen Version.
---

# Bildschirmfotos erneuern

1. `npm run build`, dann `npm run bilder`. Alle Bilder in `docs/bilder/` entstehen neu, auch `social-preview.png`.
2. `git status --short docs/bilder` zeigt, was sich geändert hat. Jedes geänderte Bild öffnen und ansehen:
   - Stimmen Laptop- und Beamerbild zusammen?
   - Verrät ein Beamerbild etwas, das dort nicht hingehört?
   - Sind Texte abgeschnitten, unscharf oder überlappt?
   - Steht irgendwo ein Pfad, ein Schlüssel oder ein Name, der nicht hingehört? Die Autorin oder der Autor des Testfalls darf zu sehen sein.
   - Ist der Hinweis „nicht offiziell vom PEC“ auf Startseite, Moduswahl und Preisliste zu lesen?
3. Fotos ohne sichtbaren Unterschied zurücksetzen: `git checkout -- docs/bilder/<name>.png`. Das hält das Repository klein.
4. Neue Ansicht aufnehmen? In `skripte/bilder.mjs` an der passenden Stelle `foto('name', 'laptop')` oder `foto('name', 'beamer')` ergänzen, dann in README oder Anleitung mit Beschreibung einbinden.
5. `docs/bilder/README.md` anpassen: Was ist zu sehen, welche fremden Bilder kommen vor, mit Urheber und Lizenz.

Auf den Fotos sind nur Bilder aus dem Testfall erlaubt, die gemeinfrei sind oder unter CC0 oder CC BY stehen. Bilder unter CC BY-SA würden diese Lizenz auf das Bildschirmfoto übertragen.
