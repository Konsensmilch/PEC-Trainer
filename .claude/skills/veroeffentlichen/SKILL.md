---
name: veroeffentlichen
description: Begleitet das Hochladen der PEC-App auf GitHub und das Freigeben einer Version.
disable-model-invocation: true
---

# Veröffentlichen

Dieser Ablauf startet nur auf Zuruf. Er ist die einzige Stelle, an der etwas das Gerät verlässt. Die Schritte stehen in `docs/Veroeffentlichen.md`, hier steht, was du dabei tust.

1. **Lesen.** `docs/Veroeffentlichen.md` vollständig.
2. **Offene Punkte.** `npm run angaben -- --pruefen` ausführen und auflisten, was noch fehlt: Namen, Adresse des Repositorys, Impressum. Eine E-Mail-Adresse ist freiwillig. Danach fragen, nichts erfinden und keine Namen oder Adressen aus Benutzerkonten übernehmen.
3. **Nachsehen, was öffentlich würde.** `git ls-files` durchgehen und melden:
   - Patientendaten, private Fälle, Namen von Personen, die nicht zugestimmt haben
   - Schlüssel, Kennwörter, E-Mail-Adressen, Pfade vom eigenen Computer
   - Bilder oder Logos ohne geklärte Lizenz
   - die Anschrift an einer anderen Stelle als `projekt.json`
   - Dateien über 25 MB
4. **Stand prüfen.** `/verify`, bei einer neuen Version `/neue-version`.
5. **Zusammenfassen und auf Freigabe warten.** Ziel, Sichtbarkeit, Zahl der Dateien, Text für Commit oder Release. Weiter erst nach einem klaren Ja.
6. **Hochladen lässt du den Menschen.** `git push` ist für dich gesperrt. Gib die fertigen Befehle an, einen je Zeile, und erkläre in einem Satz, was sie tun.
7. **Danach.** Den Menschen bitten, die Live-Version zu öffnen und den Testfall zu starten. Bei einem roten Lauf unter „Actions“ das Protokoll geben lassen und die Ursache suchen.
