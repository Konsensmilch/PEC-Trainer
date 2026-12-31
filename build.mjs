/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Baut aus src/ und assets/ eine einzige HTML-Datei, ohne weitere Pakete.

   node build.mjs                      spielmaterial/PEC-App.html und LIZENZEN.txt schreiben
   node build.mjs --pruefen            nur prüfen, ob beide Dateien zum Quellcode passen
   node build.mjs --logo pfad/logo.svg private Fassung mit eigenem Logo auf dem Segel, landet in dist/

   Gleicher Quellcode ergibt immer dieselbe Datei, Byte für Byte. */
import fs from 'fs';
import path from 'path';
import { HINWEIS, PREISHINWEIS, halter, lies, pfad, projekt, version } from './skripte/projekt.mjs';
import { bilderApp, lizenztext, spdxVon } from './skripte/lizenzen.mjs';

const arg = n => {
  const i = process.argv.indexOf('--' + n);
  return i < 0 ? null : process.argv[i + 1] || '';
};
const pruefen = process.argv.includes('--pruefen'),
  logoDatei = arg('logo');
const stopp = t => {
  console.error('FEHLER: ' + t);
  process.exit(1);
};
const b64 = p => fs.readFileSync(pfad(p)).toString('base64');

/* Quellcode: alle Module in alphabetischer Reihenfolge hintereinander, sie teilen sich einen Namensraum */
const module = fs
    .readdirSync(pfad('src'))
    .filter(f => f.endsWith('.js'))
    .sort(),
  src = module.map(f => lies('src/' + f)).join('\n');
const namen = [...src.matchAll(/^(?:async )?function ([\w$]+)/gm)].map(m => m[1]),
  doppelt = namen.filter((n, i) => namen.indexOf(n) !== i);
if (doppelt.length) stopp('Funktion doppelt vergeben, die zweite würde die erste ersetzen: ' + doppelt.join(', '));

/* Symbole: eingebettet wird nur, was im Quellcode wörtlich als 'name' vorkommt */
const wort = new Set([...src.matchAll(/'([a-z0-9-]+)'/g)].map(m => m[1])),
  icons = {};
for (const f of fs.readdirSync(pfad('assets/icons')).sort()) {
  const name = f.replace('.svg', ''),
    m = f.endsWith('.svg') && wort.has(name) && lies('assets/icons/' + f).match(/<svg[^>]*>([\s\S]*?)<\/svg>/);
  if (m) icons[name] = m[1].replace(/\s*\n\s*/g, '').trim();
}
const fehlt = [...src.matchAll(/ic(?:on)?(?:\(|: )'([a-z0-9-]+)'/g)].map(m => m[1]).filter(n => !icons[n]);
if (fehlt.length) stopp('Symbol fehlt in assets/icons: ' + [...new Set(fehlt)].join(', '));

/* Bilder: Normalbefunde und die Beispiele der Vorlage */
const bilder = {};
for (const [k, b] of Object.entries(bilderApp)) {
  const { w, h, title, author, license, source, changes } = b;
  bilder[k] = { w, h, title, author, license, source, changes, d: b64(`assets/bilder/${k}.jpg`) };
}

/* Eigenes Logo auf dem Segel (Jahreszeit „Sommer“). Neben der .svg darf eine gleichnamige .txt mit dem Rechtehinweis liegen. */
let logo = null,
  logoHinweis = '';
if (logoDatei !== null) {
  if (!fs.existsSync(logoDatei)) stopp('Logo nicht gefunden: ' + logoDatei);
  const svg = fs.readFileSync(logoDatei, 'utf8'),
    txt = logoDatei.replace(/\.svg$/i, '.txt'),
    kurz = d =>
      d
        .replace(/-?\d*\.\d+/g, n => String(+(+n).toFixed(2)))
        .replace(/\s+/g, ' ')
        .replace(/ ?([A-Za-z]) ?/g, '$1')
        .trim();
  logo = {
    box: (svg.match(/viewBox="([^"]+)"/) || [])[1],
    fill: arg('farbe') || '#004b5a',
    d: [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map(m => kurz(m[1]))
  };
  if (!logo.box || !logo.d.length) stopp('Das Logo braucht eine viewBox und mindestens einen <path>.');
  if (fs.existsSync(txt)) logoHinweis = fs.readFileSync(txt, 'utf8');
}

const lizenzen = lizenztext({ logo: logoHinweis }),
  angaben = {
    halter,
    jahr: projekt.jahr,
    repo: projekt.repository,
    impressum: !!projekt.anschrift,
    hinweis: HINWEIS,
    preise: PREISHINWEIS
  },
  json = o => JSON.stringify(o).replace(/<\//g, '<\\/');
const css =
  `@font-face{font-family:"PEC Sans";src:url(data:font/woff2;base64,${b64('assets/fonts/sans.woff2')}) format("woff2");font-weight:200 800;font-display:block}\n` +
  lies('src/style.css');

/* Die App darf nichts nachladen. connect-src gilt nur für die KI-Hilfe und in der Live-Version für den Testfall. */
const csp = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  'img-src blob: data:',
  'media-src blob: data:',
  'font-src data:',
  'connect-src https: http://localhost:* http://127.0.0.1:*',
  "form-action 'none'",
  "base-uri 'none'"
].join('; ');

/* REUSE-IgnoreStart */
const html = `<!doctype html>
<!--
PEC-App ${version}
SPDX-FileCopyrightText: ${projekt.jahr} ${halter}
SPDX-License-Identifier: ${['MIT', 'CC-BY-4.0', 'OFL-1.1', 'ISC', ...spdxVon(bilderApp)].join(' AND ')}
Der vollständige Wortlaut aller Lizenzen und die Bildnachweise stehen weiter unten und in der App unter „Hilfe“.
-->
<html lang="de" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="no-referrer">
<meta name="description" content="Training für den Paul-Ehrlich-Contest mit eigenen Fällen: Blickdiagnosen, Differentialdiagnosen, Multiple Choice und klinischer Fall. Privates Projekt, nicht offiziell vom PEC.">
<title>PEC-App</title>
<link rel="icon" href="data:,">
<style id="pec-css">
${css}
</style>
</head>
<body>
<!--
${lizenzen.replace(/--/g, '- -')}
-->
<div id="app"></div>
<div id="pdf" data-theme="light"></div>
<script>
const PROJEKT = ${json(angaben)};
const ICONS = ${json(icons)};
const ASSETS = ${json(bilder)};
const LOGO = ${json(logo)};
const PDFFONT = ${lies('assets/fonts/pdf.json')};
const LIZENZEN = ${json(lizenzen)};
</script>
<script>
${src.replace(/<\/script/gi, '<\\/script')}
</script>
</body>
</html>
`;
/* REUSE-IgnoreEnd */

const ziel = logo
  ? { 'dist/PEC-App.html': html }
  : { 'spielmaterial/PEC-App.html': html, 'LIZENZEN.txt': lizenztext({ testfall: true }) };
for (const [p, inhalt] of Object.entries(ziel)) {
  if (pruefen) {
    if (!fs.existsSync(pfad(p)) || lies(p) !== inhalt)
      stopp(`${p} passt nicht zum Quellcode. Bitte „npm run build“ ausführen.`);
    continue;
  }
  fs.mkdirSync(path.dirname(pfad(p)), { recursive: true });
  fs.writeFileSync(pfad(p), inhalt);
}
console.log(
  `PEC-App ${version}: ${Object.keys(ziel).join(', ')} ${pruefen ? 'aktuell' : 'geschrieben'},`,
  `${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB, ${module.length} Module, ${Object.keys(icons).length} Symbole`
);
