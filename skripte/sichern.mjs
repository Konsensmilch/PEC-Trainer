/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Hebt die mitgelieferte App samt Testfall in test/versionen/ auf, damit künftige Versionen dagegen getestet werden.

   npm run sichern                  beim Veröffentlichen einer Version, als letzter Schritt vor dem Commit
   npm run sichern -- --pruefen     nur nachsehen, ob es schon geschehen ist

   Was einmal veröffentlicht ist, wird nie überschrieben. */
import fs from 'fs';
import { lies, pfad } from './projekt.mjs';

const pruefen = process.argv.includes('--pruefen'),
  stopp = t => {
    console.error('FEHLER: ' + t);
    process.exit(1);
  };
const v = lies('spielmaterial/PEC-App.html').match(/APP_VERSION = '([^']+)'/)[1];
for (const [von, name] of [
  ['spielmaterial/PEC-App.html', `PEC-App-${v}.html`],
  ['spielmaterial/faelle/PEC-Testfall.pec', `PEC-Testfall-${v}.pec`]
]) {
  const ziel = pfad('test/versionen', name),
    inhalt = fs.readFileSync(pfad(von));
  if (fs.existsSync(ziel)) {
    if (!fs.readFileSync(ziel).equals(inhalt))
      stopp(
        `test/versionen/${name} enthält etwas anderes. Ist ${v} schon veröffentlicht, braucht die App eine neue Nummer in ` +
          'src/01-core.js. Ist sie es noch nicht, die alte Kopie löschen und noch einmal starten.'
      );
    console.log(`${name} liegt schon in test/versionen.`);
  } else if (pruefen) stopp(`test/versionen/${name} fehlt, bitte „npm run sichern“ ausführen.`);
  else {
    fs.writeFileSync(ziel, inhalt);
    console.log(`${name} nach test/versionen kopiert.`);
  }
}
