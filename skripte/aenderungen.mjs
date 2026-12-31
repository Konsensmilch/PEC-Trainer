/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Gibt den Abschnitt der aktuellen Version aus CHANGELOG.md aus. GitHub zeigt ihn unter „Releases“.

   node skripte/aenderungen.mjs            aktuelle Version
   node skripte/aenderungen.mjs 1.1.0      bestimmte Version */
import { lies, version } from './projekt.mjs';

const v = process.argv[2] || version,
  teile = lies('CHANGELOG.md').split(/^## /m),
  teil = teile.find(t => t.startsWith(v + ',') || t.startsWith(v + '\n')),
  text = teil && teil.slice(teil.indexOf('\n')).trim();
if (!text) {
  console.error(`FEHLER: In CHANGELOG.md fehlt ein Abschnitt „## ${v}, TT.MM.JJJJ“ mit Einträgen.`);
  process.exit(1);
}
console.log(text);
