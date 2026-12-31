---
paths:
  - 'test/**'
---

# Tests

- Ein Test ist ein Skript, das `ok` oder `FEHLER` und einen Satz ausgibt. `lib.mjs` startet die App, gibt Fehlermeldungen des Browsers aus und lässt den Test bei `FEHLER` scheitern.
- Prüfe, was Menschen sehen und tun: klicken, tippen, lesen. Direkt in den Zustand greifen nur, um schnell an eine Stelle zu kommen.
- Ein Test zu einem Fehler muss ohne die Korrektur scheitern. Das einmal ausprobieren.
- Kein Test greift auf das Internet zu. Anbieter der KI-Hilfe werden nachgestellt.
- `page.evaluate(() => showSettings())` wartet, bis der Dialog zu ist. `void` davor lässt den Test weiterlaufen.
- WebKit unter Linux stürzt bei H.264-Videos ab. Die Tests nehmen das Video deshalb dort aus dem Fall.
- Einen wackeligen Test nicht mit längeren Wartezeiten beruhigen, sondern die Ursache suchen. So fiel auf, dass beim Neuzeichnen Klicks verloren gingen.
- `compat` und `versionen` nie lockern, damit sie durchlaufen.
- Protokolle und Bildschirmfotos liegen danach in `test-ergebnisse/`.
