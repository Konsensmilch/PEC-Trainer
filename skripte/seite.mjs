/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Stellt die Live-Version für GitHub Pages in _site/ zusammen:

   index.html, PEC-App.html   die App selbst, zum Spielen und zum Herunterladen
   PEC-Testfall.pec           Testfall, den die Startseite anbietet
   dokumente/                 Druckvorlagen
   rechtliches.html           Hinweise, Impressum (nur mit Anschrift in projekt.json) und Datenschutz
   LIZENZEN.txt

   Danach lokal ansehen: npm run ansehen

   Auf GitHub kommt „--repo konto/name“ dazu. Passt das nicht zu projekt.json, ist es eine Kopie des Projekts. Dann
   entsteht keine Seite, denn sie hätte ein Impressum mit Namen und Anschrift von jemand anderem.

   „--test ordner“ legt alles in test-ergebnisse/ordner ab, damit gleichzeitige Testläufe sich nicht stören. */
import fs from 'fs';
import path from 'path';
import { HINWEIS, PREISHINWEIS, TESTHINWEIS, halter, impressumVon, lies, pfad, projekt } from './projekt.mjs';

const option = n => {
    const i = process.argv.indexOf('--' + n);
    return i > 0 ? process.argv[i + 1] : '';
  },
  hier = option('repo') && `https://github.com/${option('repo')}`;
if (hier && projekt.repository && hier.toLowerCase() !== projekt.repository.toLowerCase()) {
  console.error(
    (process.env.GITHUB_ACTIONS ? '::error title=Live-Version nicht gebaut::' : 'FEHLER: ') +
      `projekt.json gehört zu ${projekt.repository}, dieses Repository ist ${hier}. Die Seite würde ein fremdes ` +
      `Impressum zeigen. Bitte zuerst eigene Angaben eintragen, siehe docs/Veroeffentlichen.md, Abschnitt 2.`
  );
  process.exit(1);
}

const ordner = option('test') ? path.join('test-ergebnisse', path.basename(option('test'))) : '_site',
  ziel = pfad(ordner),
  kopie = (von, nach) => {
    fs.mkdirSync(path.dirname(path.join(ziel, nach)), { recursive: true });
    fs.cpSync(pfad(von), path.join(ziel, nach), { recursive: true });
  },
  esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  link = (url, text) => `<a href="${esc(url)}">${esc(text)}</a>`;

fs.rmSync(ziel, { recursive: true, force: true });
kopie('spielmaterial/PEC-App.html', 'index.html');
kopie('spielmaterial/PEC-App.html', 'PEC-App.html');
kopie('spielmaterial/faelle/PEC-Testfall.pec', 'PEC-Testfall.pec');
kopie('spielmaterial/dokumente', 'dokumente');
kopie('LIZENZEN.txt', 'LIZENZEN.txt');

const mail = projekt.kontakt.includes('@') && !/^https?:/.test(projekt.kontakt),
  kontakt = projekt.kontakt && link((mail ? 'mailto:' : '') + projekt.kontakt, projekt.kontakt),
  personen = impressumVon(projekt),
  wer = [
    personen.map(esc).join('<br>'),
    projekt.anschrift && esc(projekt.anschrift).replace(/, /g, '<br>'),
    kontakt && 'Kontakt: ' + kontakt
  ]
    .filter(Boolean)
    .join('<br>'),
  fragen =
    projekt.repository &&
    `<p>Fehler, Fragen und Vorschläge: ${link(projekt.repository + '/issues', 'Issues auf GitHub')}, öffentlich und mit GitHub-Konto.</p>`;
const titel = projekt.anschrift ? 'Impressum und Datenschutz' : 'Datenschutz';

const html = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<title>${titel}, PEC-App</title>
<link rel="icon" href="data:,">
<style>
:root { color-scheme: light dark; --bg: #f5f7f7; --text: #14262b; --leise: #4a5d62; --link: #00606f; --linie: #d5dddf; }
@media (prefers-color-scheme: dark) { :root { --bg: #10191c; --text: #e6eeef; --leise: #a9babe; --link: #6fd0dd; --linie: #2b3a3e; } }
body { margin: 0; background: var(--bg); color: var(--text); font: 17px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; }
main { max-width: 42rem; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
h1 { font-size: 1.9rem; line-height: 1.2; margin: 1.5rem 0 1rem; }
h2 { font-size: 1.2rem; margin: 2rem 0 .4rem; padding-top: 1.4rem; border-top: 1px solid var(--linie); }
p { margin: 0 0 .8rem; }
a { color: var(--link); }
.fuss { color: var(--leise); font-size: .95rem; }
</style>
</head>
<body>
<main>
<p><a href="./">Zurück zur PEC-App</a></p>
<h1>${titel}</h1>
<p>${esc(HINWEIS)}</p>
<p>${esc(PREISHINWEIS)}</p>
<p>${esc(TESTHINWEIS)}</p>
${
  projekt.anschrift
    ? `<h2>Impressum</h2>
<p>${wer}</p>
${fragen}`
    : ''
}
<h2>${projekt.anschrift ? 'Datenschutz' : 'Eigene Daten'}</h2>
${
  projekt.anschrift
    ? `<p>Verantwortlich ${personen.length > 1 ? 'sind die im Impressum genannten Personen' : 'ist die im Impressum genannte Person'}.</p>`
    : wer
      ? `<p>Verantwortlich:<br>${wer}</p>`
      : '<p>Die Angaben zu den Verantwortlichen folgen.</p>'
}
<p>Eigene Falldateien bleiben auf dem Gerät. Die App öffnet und speichert sie im Browser und lädt sie nirgendwohin hoch.</p>
<p>Einstellungen, Entwürfe und der Spielstand liegen nur im Speicher des Browsers. Wer die Websitedaten für diese Adresse löscht, entfernt sie. Die App setzt keine Cookies, zählt keine Besuche und bindet nichts von anderen Anbietern ein.</p>
<h2>Hosting bei GitHub</h2>
<p>Die Seite liegt bei GitHub Pages. Beim Aufruf erhält GitHub technische Daten wie die IP-Adresse und speichert sie aus Sicherheitsgründen (${link('https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages', 'Angaben von GitHub')}). Anbieter sind GitHub, Inc. in den USA und GitHub B.V. in den Niederlanden, die Daten können also auch in die USA gelangen. Mehr steht in der ${link('https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement', 'Datenschutzerklärung von GitHub')}.</p>
<p>Wer das vermeiden möchte, lädt die App herunter und benutzt sie ohne Internet.</p>
<h2>KI-Hilfe</h2>
<p>Die KI-Hilfe im Editor ist ausgeschaltet, bis jemand in den Einstellungen einen eigenen Anbieter einträgt. Dann gehen die Texte des Falls, für den die Hilfe gestartet wird, direkt vom Browser an diesen Anbieter. Der Zugang wird nur im Browser gespeichert.</p>
<h2>Rechte</h2>
<p>Betroffene haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Widerspruch. Beschwerden nimmt jede Datenschutz-Aufsichtsbehörde entgegen.</p>
<p class="fuss">© ${projekt.jahr} ${esc(halter)}. Alle Lizenzen und Bildnachweise stehen in der Datei <a href="LIZENZEN.txt">LIZENZEN.txt</a>${projekt.repository ? `, der Quelltext auf ${link(projekt.repository, 'GitHub')}` : ''}.</p>
</main>
</body>
</html>
`;
fs.writeFileSync(path.join(ziel, 'rechtliches.html'), html.replace(/\n{2,}/g, '\n'));

const dateien = fs.readdirSync(ziel, { recursive: true, withFileTypes: true }).filter(d => d.isFile());
console.log(
  `${ordner}/ mit ${dateien.length} Dateien, App ${lies('src/01-core.js').match(/APP_VERSION = '([^']+)'/)[1]}`
);
