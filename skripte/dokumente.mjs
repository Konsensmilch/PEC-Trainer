/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Erzeugt die Druckvorlagen in spielmaterial/dokumente/ mit dem PDF-Export der App, genau wie „Dokumente“ auf der
   Startseite: npm run dokumente

   Nötig, wenn sich Preisliste, Bögen oder Layout geändert haben. Vorher bauen, danach alle drei Dateien ansehen. */
import fs from 'fs';
import { launch, pfad } from '../test/lib.mjs';

const NAME = { blatt: 'DD-Antwortbogen', jury: 'DD-Jurybogen', preise: 'Preisliste-Diagnostik' };
/* Ohne Erstellungsdatum vergleichen, sonst wäre nach jedem Lauf alles geändert */
const inhalt = f => fs.existsSync(f) && fs.readFileSync(f, 'latin1').replace(/\/(Creation|Mod)Date\s*\([^)]*\)/g, '');
const { ctx, page, errs } = await launch('chromium');
for (const [id, name] of Object.entries(NAME)) {
  const [datei] = await Promise.all([
    page.waitForEvent('download'),
    page.evaluate(id => {
      Object.assign(DOCO, { n: 4, teams: 4 });
      const [, , , , titel, bauen] = DOCS.find(d => d[0] === id);
      void makePdf(titel, bauen);
    }, id)
  ]);
  const ziel = pfad('spielmaterial/dokumente', name + '.pdf');
  if (inhalt(ziel) === inhalt(await datei.path())) {
    console.log(`${name}.pdf unverändert`);
    continue;
  }
  await datei.saveAs(ziel);
  console.log(`${name}.pdf neu, ${Math.round(fs.statSync(ziel).size / 1024)} KB`);
}
await ctx.close();
if (errs.length) {
  console.error('FEHLER in der App: ' + errs.join(' | '));
  process.exit(1);
}
