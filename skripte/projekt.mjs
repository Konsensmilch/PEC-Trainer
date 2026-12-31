/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Pfade, die Angaben aus projekt.json (Namen, Kontakt, Impressum, Adressen) und die Hinweise, die überall gleich lauten.
   Geändert wird projekt.json mit „npm run angaben“, dann stimmen auch alle anderen Dateien. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const pfad = (...p) => path.join(ROOT, ...p);
export const lies = p => fs.readFileSync(pfad(p), 'utf8');

export const DATEI = 'projekt.json';
export const OHNE_NAMEN = 'Die Autoren der PEC-App';

/* Diese Hinweise stehen wörtlich in App, README, Anleitung, Live-Version und LIZENZEN.txt. Nur hier ändern, dann „npm run angaben“. */
export const HINWEIS =
  'Die PEC-App ist ein privates Projekt und kein offizielles Angebot des Paul-Ehrlich-Contests (PEC). ' +
  'Sie kann zur internen Vorbereitung auf den PEC und zum Austausch von Fällen zwischen den Universitäten verwendet werden.';
export const PREISHINWEIS =
  'Die Preise der Diagnostik sind nicht offiziell vom PEC. Sie orientieren sich an der Liste „Klinische Fälle – Kosten“ ' +
  'von 2016. Was dort fehlt, ist geschätzt.';
export const TESTHINWEIS =
  'Alle Inhalte des Testfalls dienen nur zur Prüfung aller Funktionen. Sie sind KI-generiert bzw. von einer KI aus dem ' +
  'Internet heruntergeladen und ausgewertet, ohne weitere menschliche Kontrolle. Sie sind nicht fachlich gegengelesen ' +
  'und keine Behandlungsempfehlung.';

/* Rechteinhaber in einer Zeile, bis Namen eingetragen sind ein neutraler Platzhalter */
export const halterVon = p => (p.namen.length ? p.namen.join(', ') : OHNE_NAMEN);

/* Im Impressum steht die verantwortliche Person mit der Anschrift. Ist niemand bestimmt, stehen dort alle Autoren. */
export const impressumVon = p => (p.verantwortlich ? [p.verantwortlich] : p.namen);

/* Name des Repositorys, bei GitHub Pages auch der Ordner in der Adresse */
export const ordnerVon = p => p.repository.split('/').pop() || 'PEC-App';

/* github.com/konto/repo ergibt konto.github.io/repo, außer in „seite“ steht etwas anderes */
export const seiteVon = p => {
  const m = p.repository.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)$/);
  return p.seite || (m ? `https://${m[1].toLowerCase()}.github.io/${m[2]}/` : '');
};

export const projekt = {
  jahr: '',
  namen: [],
  kontakt: '',
  verantwortlich: '',
  anschrift: '',
  repository: '',
  seite: '',
  ...JSON.parse(lies(DATEI))
};
export const halter = halterVon(projekt);
export const version = lies('src/01-core.js').match(/APP_VERSION = '([^']+)'/)[1];
