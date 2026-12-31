---
paths:
  - 'src/**'
  - 'build.mjs'
---

# Code der App

## Bausteine aus `01-core.js`

- `h('div.klasse#id', { attribut, onclick, rich }, ...kinder)` erzeugt Elemente. Kinder dürfen Text, Elemente, Listen oder `null` sein.
- `btn`, `field`, `inp`, `area`, `num`, `check`, `select`, `seg` für Eingaben, `dlg` und `ask` für Dialoge, `toast` für kurze Meldungen, `ic('name')` für Symbole.
- Symbole kommen aus Lucide. Gebaut werden nur Namen, die im Code wörtlich als `'name'` stehen. Fehlt eins, bricht das Bauen mit seinem Namen ab.
- `fill(el, …)` ersetzt den Inhalt immer, `refill(el, …)` nur, wenn er anders aussieht. Was sich im Spiel neu zeichnet, benutzt `refill`. Sonst geht ein Klick verloren, der genau beim Neuzeichnen trifft.

## Spielzustand

- `C` ist der Fall, `P` der Spielstand, `P.st` der Zustand des laufenden Modus, `S` die Einstellungen.
- `view()`, `say()` und `ctrl()` lesen den Zustand nur. Ändern dürfen ihn Funktionen in `act()`.
- Zeiten laufen über `T`, nie über einen eigenen `setTimeout`. Sonst laufen sie beim Anhalten weiter.
- Eine Ansicht auf der Bühne wird nur neu gebaut, wenn sich ihr `key` ändert. Alles, wovon sie abhängt, gehört hinein.

## Bühne

- Immer 1600 × 900 Punkte, die Bühne wird als Ganzes skaliert. Keine Maße in `vw`, `vh` oder `rem`.
- Texte können lang sein. `fit()` verkleinert sie, bis sie passen.
- Für Elemente im Beamer-Fenster gilt `el.ownerDocument`, nicht `document`.

## Aussehen

- Nur die Variablen aus `01b-theme.js` und `style.css` benutzen, keine festen Farben. So passt es zu jedem Farbthema, hell und dunkel.
- Bewegung nur in Menüs, und sie entfällt bei `prefers-reduced-motion`.
- Bedienbar mit Tastatur: echte `button`, sichtbarer Fokus, `aria-label` bei Knöpfen ohne Text.

## Browser

- Alles läuft in den aktuellen Fassungen von Chrome, Edge, Firefox und Safari, auch als `file:`. Was nur Chrome kann, braucht einen Ersatz.
- Kommentare auf Deutsch, und nur, warum etwas so ist.
