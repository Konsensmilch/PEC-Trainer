/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Text für „Hilfe“ in der App und für LIZENZEN.txt. Die Datei nennt zusätzlich die Bilder, die nur im Testfall stecken. */
import { HINWEIS, PREISHINWEIS, halter, lies, projekt } from './projekt.mjs';

export const NORMAL = JSON.parse(lies('assets/normal.json'));
export const TEST = JSON.parse(lies('assets/test.json'));

/* Diese Bilder aus dem Testfall stecken auch in der App, als Beispiele in der Vorlage „Neuer Fall“ */
export const IN_APP = ['t_em', 't_malaria', 't_melanom', 't_dvt', 't_lae_ekg', 't_lae_ct'];

/* Lizenznamen in den Bildnachweisen → SPDX-Kennung */
const KENNUNG = { Gemeinfrei: 'LicenseRef-Gemeinfrei' };
export const spdx = name => KENNUNG[name] || name.replace(/ /g, '-');

export const bilderApp = { ...NORMAL, ...Object.fromEntries(IN_APP.map(k => [k, TEST[k]])) };
export const spdxVon = bilder => [...new Set(Object.values(bilder).map(b => spdx(b.license)))].sort();

const nachweis = b => [
  b.title,
  `  ${b.author}, ${b.license}${b.changes ? ', ' + b.changes : ''}`,
  `  ${b.source}`,
  ...(b.licenseUrl ? [`  ${b.licenseUrl}`] : [])
];

export function lizenztext({ logo = '', testfall = false } = {}) {
  const nurFall = Object.entries(TEST).filter(([k]) => !IN_APP.includes(k)),
    ofl = lies('assets/fonts/OFL-manrope.txt').trim();
  return [
    'LIZENZEN DER PEC-APP',
    '',
    '1. PEC-App',
    '',
    `Copyright (c) ${projekt.jahr} ${halter}`,
    'Programmcode: MIT-Lizenz, Wortlaut unten.',
    'Texte, Vorlagen, Druckbögen und Testfall: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/deed.de',
    '',
    HINWEIS,
    PREISHINWEIS,
    '',
    '2. Schriften',
    '',
    'PEC Sans ist eine verkleinerte und auf ein anderes Geviert gesetzte Fassung von Manrope.',
    'Copyright 2019 The Manrope Project Authors (https://github.com/googlefonts/manrope)',
    'Sie steht unter der SIL Open Font License 1.1, Wortlaut unten.',
    '',
    '3. Symbole',
    '',
    'Lucide 1.97.0, https://lucide.dev, ISC License, Wortlaut unten.',
    '',
    '4. Bilder in den Vorlagen',
    '',
    ...Object.values(bilderApp).flatMap(nachweis),
    ...(testfall ? ['', '5. Weitere Bilder im Testfall', '', ...nurFall.flatMap(([, b]) => nachweis(b))] : []),
    ...(logo ? ['', '5. Logo', '', logo.trim()] : []),
    '',
    'Bilder in .pec-Dateien haben eigene Nachweise. Sie stehen in der Datei und im Editor unter „Bildnachweise“.',
    '',
    '',
    'PEC-APP',
    '',
    lies('LICENSE').trim(),
    '',
    '',
    'MANROPE',
    '',
    ofl,
    '',
    '',
    'LUCIDE',
    '',
    lies('assets/icons/LICENSE.txt').trim(),
    ''
  ].join('\n');
}
