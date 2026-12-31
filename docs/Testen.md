<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Testen

Die Tests bedienen die gebaute App in echten Browsern: klicken, tippen, Dateien öffnen, das Beamer-Fenster lesen. Vorher deshalb immer `npm run build`.

## Einrichten

```sh
npm ci
npx playwright install chromium firefox webkit
```

Für die meisten Änderungen reicht `chromium`. Unter Linux fehlen oft Systembibliotheken, dann hilft `npx playwright install --with-deps`.

## Ausführen

```sh
npm test                                     # alle Tests in Chromium, hell
npm test -- play flow                        # nur Tests, deren Name so beginnt
npm test -- --browser firefox,webkit         # andere Browser
npm test -- --farben hell,dunkel             # auch dunkel
npm run test:alle                            # alles in allen Browsern, dauert am längsten
npm run pruefen                              # App aktuell? Angaben vollständig? Code einheitlich formatiert?
```

Protokolle und Bildschirmfotos landen in `test-ergebnisse/`. Dieser Ordner kommt nicht ins Repository. Meldet ein Test fünf Minuten lang nichts, gilt er als gescheitert.

## Was die Tests abdecken

| Test        | Inhalt                                                                                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `play`      | alle Spielmodi von Anfang bis Ende, mit Beamer-Fenster und Punkten                                                                                                  |
| `flow`      | Wechsel zwischen Editor und Spiel, Fortsetzen nach Neuladen, Spiegelmodus, Zurücknehmen, Klicks im Moment des Neuzeichnens, Beamer-Fenster schließen und neu öffnen |
| `neu`       | Stopp-Buzzer, Preisliste mit Untermenüs, freie Diagnostik, Hinweise „nicht offiziell vom PEC“                                                                       |
| `editor`    | neuer Fall, alle Seiten, Bilder, Speichern, Entwürfe                                                                                                                |
| `slides`    | Folieneditor                                                                                                                                                        |
| `ai`        | KI-Hilfe mit nachgestelltem Anbieter, ohne Internet                                                                                                                 |
| `pdf`       | alle Ausdrucke, Format und Ausrichtung                                                                                                                              |
| `online`    | Live-Version aus einem Unterordner, keine Anfragen an fremde Server, Impressum                                                                                      |
| `compat`    | erfundene spätere, sehr alte und beschädigte Dateien                                                                                                                |
| `versionen` | jeder Fall mit jeder je veröffentlichten App, nur in Chromium                                                                                                       |

`compat` und `versionen` sichern das wichtigste Versprechen der App. Sie dürfen nie angepasst werden, nur damit sie wieder durchlaufen.

## Welcher Test wofür

| Geändert wurde                             | Mindestens                |
| ------------------------------------------ | ------------------------- |
| `07-play.js`, `08-gm.js`, `05-stage.js`    | `play flow neu`           |
| `03-format.js`, `04-catalog.js`            | `compat versionen editor` |
| `09-editor.js`, `12b-templates.js`         | `editor`                  |
| `06-slides.js`, `10-slideed.js`            | `slides pdf play`         |
| `11-ai.js`                                 | `ai`                      |
| `11b-pdf.js`, `12-print.js`, `12c-docs.js` | `pdf`                     |
| `style.css`, `01b-theme.js`                | alle, hell und dunkel     |
| `13-main.js`, `skripte/seite.mjs`          | `flow online`             |

## Von Hand prüfen

Das kann kein Test ersetzen. Vor einem Übungsabend mit einer neuen Version:

- [ ] Beamer am echten Laptop, Vollbild, Text aus der letzten Reihe lesbar
- [ ] alle Buzzer, auch zwei gleichzeitig
- [ ] eigener Fall mit Video und Ton, auch in Safari, falls er dort laufen soll
- [ ] KI-Hilfe mit echtem Schlüssel, falls sie gebraucht wird

## Einen Test schreiben

Jeder Test ist ein Skript in `test/`, das Zeilen mit `ok` oder `FEHLER` ausgibt. `FEHLER` und jede Fehlermeldung des Browsers lassen ihn scheitern.

```js
import { launch, FALL } from './lib.mjs';
const { ctx, page } = await launch(process.argv[2] || 'chromium');
const ok = (c, t) => console.log(c ? 'ok    ' : 'FEHLER', t);
/* … bedienen und prüfen … */
await ctx.close();
```

Neue Tests in der Liste `TESTS` in `test/alle.mjs` eintragen.

Zwei Stolpersteine:

- `page.evaluate(() => showSettings())` wartet, bis der Dialog wieder zu ist. Mit `void showSettings()` geht es weiter.
- WebKit unter Linux stürzt bei H.264-Videos ab, auch ohne die App. Die Tests nehmen das Video dort heraus. Videos in Safari deshalb von Hand prüfen.
