<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Spielmaterial

Alles, was für einen Spielabend nötig ist.

<!-- angaben:hinweis -->

> **Die PEC-App ist ein privates Projekt und kein offizielles Angebot des Paul-Ehrlich-Contests (PEC).** Sie kann zur internen Vorbereitung auf den PEC und zum Austausch von Fällen zwischen den Universitäten verwendet werden.
>
> Die Preise der Diagnostik sind nicht offiziell vom PEC. Sie orientieren sich an der Liste „Klinische Fälle – Kosten“ von 2016. Was dort fehlt, ist geschätzt.

<!-- /angaben -->

```text
spielmaterial/
├── PEC-App.html                    die App, doppelklicken zum Starten
├── faelle/
│   └── PEC-Testfall.pec            in der App über „Fall öffnen“ laden
└── dokumente/
    ├── DD-Antwortbogen.pdf         Differentialdiagnosen, einmal je Team
    ├── DD-Jurybogen.pdf            Differentialdiagnosen, einmal für die Jury
    └── Preisliste-Diagnostik.pdf   Klinischer Fall, einmal je Team
```

## Vor dem ersten Abend

1. App und Fall auf den Laptop laden, danach geht alles ohne Internet.
2. Beamer anschließen und als erweiterten Bildschirm einstellen, nicht synchronisieren.
3. Testfall einmal durchspielen, auch die Buzzer.
4. PDF drucken, dazu Stifte und Notizpapier bereitlegen.

Die Druckvorlagen lassen sich in der App unter „Dokumente“ anpassen, zum Beispiel für drei statt vier Bilder. Zu einem eigenen Fall erzeugt der Editor über „PDF“ passende Unterlagen, auch mit Lösungen für die Jury.

Mehr dazu in der [Anleitung](../docs/Anleitung.md).

`PEC-App.html` wird aus dem Ordner `src` gebaut. Änderungen direkt in dieser Datei gehen beim nächsten Bauen verloren.
