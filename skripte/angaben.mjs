/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Trägt Namen, Adressen, Versionsnummer und die festen Hinweise überall ein: Kopfzeilen aller Dateien, LICENSE,
   REUSE.toml, README, Anleitung, AUTHORS, CITATION.cff, package.json, Meldewege und die App selbst.
   Beliebig oft wiederholbar.

   npm run angaben -- --name "Vorname Nachname" --name "Zweite Person"
   npm run angaben -- --repo https://github.com/konto/name
   npm run angaben -- --verantwortlich "Vorname Nachname" --anschrift "Straße 1, 12345 Ort"
                                                            nur für das Impressum der Live-Version
   npm run angaben -- --kontakt mail@example.org            freiwillig, sonst laufen Meldungen über GitHub
   npm run angaben -- --seite https://pec.example.org/      nur bei eigener Domain
   npm run angaben                                          projekt.json von Hand geändert: überall übernehmen
   npm run angaben -- --pruefen                             nichts ändern, nur zeigen, was fehlt oder veraltet ist

   --name ersetzt die bisherige Namensliste. Ein leerer Wert ("") löscht eine Angabe. */
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import {
  DATEI,
  HINWEIS,
  OHNE_NAMEN,
  PREISHINWEIS,
  TESTHINWEIS,
  halterVon,
  lies,
  pfad,
  projekt as alt,
  seiteVon,
  version
} from './projekt.mjs';

/* --- Angaben einlesen --- */
const FELD = {
  name: 'namen',
  kontakt: 'kontakt',
  verantwortlich: 'verantwortlich',
  anschrift: 'anschrift',
  repo: 'repository',
  seite: 'seite',
  jahr: 'jahr'
};
const a = process.argv.slice(2),
  pruefen = a.includes('--pruefen'),
  neu = { ...alt },
  stopp = t => {
    console.error('FEHLER: ' + t);
    process.exit(1);
  };
let namen = null;
for (let i = 0; i < a.length; i++) {
  if (a[i] === '--pruefen') continue;
  const f = FELD[a[i].replace(/^--/, '')],
    v = a[i + 1];
  if (!f || !a[i].startsWith('--'))
    stopp(`Unbekannte Angabe „${a[i]}“. Möglich sind: --${Object.keys(FELD).join(', --')}`);
  if (v === undefined || v.startsWith('--')) stopp(`Nach ${a[i]} fehlt der Wert.`);
  i++;
  if (f === 'namen') namen = [...(namen || []), v.trim()].filter(Boolean);
  else neu[f] = v.trim();
}
if (namen) neu.namen = namen;
neu.repository = neu.repository.replace(/(\.git)?\/*$/, '');
if (neu.repository && !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(neu.repository))
  stopp('Das Repository muss so aussehen: https://github.com/konto/name');
if (neu.seite && !/^https:\/\/\S+$/.test(neu.seite)) stopp('Die Seite muss mit https:// beginnen.');
if (!/^\d{4}(-\d{4})?$/.test(neu.jahr)) stopp('Das Jahr muss so aussehen: 2026 oder 2026-2027');

const halter = halterVon(neu),
  repo = neu.repository,
  seite = seiteVon(neu),
  mail = neu.kontakt.includes('@') && !/^https?:/.test(neu.kontakt),
  kontakt = neu.kontakt && `[${neu.kontakt}](${mail ? 'mailto:' : ''}${neu.kontakt})`;

/* --- Dateien ändern --- */
const veraltet = [],
  aendern = (datei, fn) => {
    const vorher = lies(datei),
      nachher = fn(vorher);
    if (nachher === vorher) return;
    veraltet.push(datei);
    if (!pruefen) fs.writeFileSync(pfad(datei), nachher);
  },
  /* Bereich zwischen „angaben:name“ und „/angaben“, in Markdown als Kommentar, in YAML mit #.
     In Markdown steht darum je eine Leerzeile, so wie Prettier es verlangt. */
  bereich = (t, name, inhalt) => {
    const r = new RegExp(`((<!-- |# )angaben:${name}(?: -->)?\\n)[\\s\\S]*?((?:<!-- |# )/angaben)`);
    if (!r.test(t)) stopp(`Der markierte Bereich „angaben:${name}“ fehlt.`);
    return t.replace(r, (_, von, art, bis) => {
      const leer = art === '# ' ? '' : '\n';
      return von + leer + inhalt.trimEnd() + '\n' + leer + bis;
    });
  },
  re = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  /* Eingerückter Hinweis, der erste Satz fett. Die farbigen Kästen von GitHub hätten eine englische Überschrift. */
  kasten = (...absatz) => '> ' + absatz.join('\n>\n> ').replace(/^(.+?\.) /, '**$1** ');

if (JSON.stringify(neu) !== JSON.stringify(alt)) aendern(DATEI, () => JSON.stringify(neu, null, 2) + '\n');

/* 1. Rechteinhaber: Wer bisher eingetragen ist, steht in LICENSE. Fremde Rechteinhaber bleiben unangetastet. */
const [, jahrAlt, halterAlt] = lies('LICENSE').match(/^Copyright \(c\) (\S+) (.+)$/m),
  zeile = new RegExp(
    `(SPDX-FileCopyrightText(?:: | = (?:\\[\\s*)?"))${re(jahrAlt)} (?:${re(halterAlt)}|${re(OHNE_NAMEN)})`,
    'g'
  );
const NICHT = /^(\.git|node_modules|dist|_site|test-ergebnisse|privat|assets\/icons|LICENSES)$/,
  alle = (ordner = '') =>
    fs.readdirSync(pfad(ordner), { withFileTypes: true }).flatMap(d => {
      const p = path.posix.join(ordner, d.name);
      if (NICHT.test(p)) return [];
      return d.isDirectory() ? alle(p) : /\.(m?js|css|py|md|toml|ya?ml|cff|json)$|^\.[a-z]+$/.test(d.name) ? [p] : [];
    });
for (const f of alle()) aendern(f, t => t.replace(zeile, (_, vor) => `${vor}${neu.jahr} ${halter}`));
aendern('LICENSE', t => t.replace(/^Copyright \(c\) .+$/m, `Copyright (c) ${neu.jahr} ${halter}`));

/* 2. Beschreibende Dateien */
aendern('AUTHORS.md', t =>
  bereich(t, 'autoren', (neu.namen.length ? neu.namen : [OHNE_NAMEN]).map(n => '- ' + n).join('\n'))
);
aendern('README.md', t => {
  const w = n => `${repo}/actions/workflows/${n}.yml`,
    liste = [
      repo && `[![Prüfung](${w('pruefung')}/badge.svg)](${w('pruefung')})`,
      repo &&
        `[![Version](https://img.shields.io/github/v/release/${repo.slice(19)}?label=Version)](${repo}/releases/latest)`,
      '[![Lizenz: MIT](https://img.shields.io/badge/Lizenz-MIT-00606f)](LICENSE)'
    ];
  t = bereich(t, 'abzeichen', liste.filter(Boolean).join('\n'));
  t = bereich(t, 'hinweis', kasten(HINWEIS));
  t = bereich(t, 'hinweise', [PREISHINWEIS, TESTHINWEIS].map(x => '- ' + x).join('\n'));
  t = bereich(
    t,
    'live',
    seite
      ? `**[PEC-App im Browser öffnen](${seite})** und dort auf „Testfall spielen“ klicken.`
      : 'Die Adresse der Live-Version steht hier, sobald das Repository veröffentlicht ist.'
  );
  t = bereich(
    t,
    'download',
    repo
      ? `1. [PEC-App.html herunterladen](${repo}/releases/latest/download/PEC-App.html). Zum Ausprobieren dazu den [Testfall](${repo}/releases/latest/download/PEC-Testfall.pec).`
      : '1. Oben auf dieser Seite „Code“ und „Download ZIP“ wählen und das ZIP entpacken. Die App liegt im Ordner `spielmaterial`.'
  );
  return bereich(t, 'copyright', `© ${neu.jahr} ${halter}`);
});
const melden = [
  repo && `- vertraulich über GitHub: [Sicherheitslücke melden](${repo}/security/advisories/new)`,
  kontakt && `- direkt an uns: ${kontakt}`
].filter(Boolean);
aendern('SECURITY.md', t =>
  bereich(t, 'kontakt', melden.join('\n') || '- Der Kontakt wird vor der Veröffentlichung eingetragen.')
);
/* Ohne eigene Kontaktadresse bleibt das vertrauliche Formular von GitHub. Es heißt nach Sicherheitslücken, geht aber
   nur an die Verantwortlichen des Projekts. */
aendern('CODE_OF_CONDUCT.md', t =>
  bereich(
    t,
    'kontakt',
    kontakt ||
      (repo
        ? `- die Verantwortlichen dieses Projekts, vertraulich über das [Meldeformular](${repo}/security/advisories/new). Es ist für Sicherheitslücken gedacht, nimmt aber jede Meldung an, und nur die Verantwortlichen können sie lesen.
- [GitHub](https://docs.github.com/en/communities/maintaining-your-safety-on-github/reporting-abuse-or-spam), wenn es um Belästigung oder Spam geht oder die Meldung jemanden aus dem Projekt betrifft.`
        : '(Kontakt folgt vor der Veröffentlichung)')
  )
);
for (const f of ['spielmaterial/README.md', 'docs/Anleitung.md'])
  aendern(f, t => bereich(t, 'hinweis', kasten(HINWEIS, PREISHINWEIS)));
/* Befehle zum Abschreiben nennen immer die aktuelle Nummer */
aendern('docs/Veroeffentlichen.md', t =>
  t.replace(/(git commit -m "PEC-App |git tag (?:-d )?v|git push (?:--delete )?origin v)\d+\.\d+\.\d+/g, `$1${version}`)
);
aendern('.github/ISSUE_TEMPLATE/config.yml', t =>
  bereich(
    t,
    'links',
    repo
      ? `contact_links:
  - name: Anleitung
    url: ${repo}/blob/main/docs/Anleitung.md
    about: App starten, Fälle öffnen, Beamer einrichten
  - name: Sicherheitslücke
    url: ${repo}/security/advisories/new
    about: Bitte vertraulich melden, nicht als öffentliches Issue`
      : 'contact_links: []'
  )
);

/* 3. Maschinenlesbare Angaben. Die Version kommt immer aus src/01-core.js. */
const y = t => (/['\\]/.test(t) ? JSON.stringify(t) : `'${t}'`),
  person = n => {
    const w = n.split(/\s+/),
      nach = w.pop(),
      i = w.findIndex(x => /^\p{Ll}/u.test(x)),
      teil = i > 0 ? w.splice(i).join(' ') : '';
    if (!w.length) return `  - name: ${y(n)}`;
    return `  - given-names: ${y(w.join(' '))}\n${teil ? `    name-particle: ${y(teil)}\n` : ''}    family-names: ${y(nach)}`;
  };
aendern('CITATION.cff', t => {
  t = bereich(
    t,
    'autoren',
    'authors:\n' + (neu.namen.length ? neu.namen.map(person).join('\n') : `  - name: ${y(OHNE_NAMEN)}`)
  );
  t = bereich(
    t,
    'adressen',
    [repo && `repository-code: ${y(repo)}`, seite && `url: ${y(seite)}`].filter(Boolean).join('\n')
  );
  /* Das Datum steht in CHANGELOG.md hinter der Nummer */
  const d = lies('CHANGELOG.md').match(new RegExp(`^## ${re(version)}, (\\d\\d)\\.(\\d\\d)\\.(\\d{4})$`, 'm'));
  if (d) t = t.replace(/^date-released: .+$/m, `date-released: '${d[3]}-${d[2]}-${d[1]}'`);
  return t.replace(/^version: .+$/m, `version: ${version}`);
});
aendern('package.json', t => {
  const p = JSON.parse(t);
  p.version = version;
  for (const k of ['author', 'contributors', 'homepage', 'repository', 'bugs']) delete p[k];
  const kopf = {};
  for (const [k, v] of Object.entries(p)) {
    kopf[k] = v;
    if (k !== 'license') continue;
    kopf.author = neu.namen[0] || OHNE_NAMEN;
    if (neu.namen.length > 1) kopf.contributors = neu.namen.slice(1);
    if (seite) kopf.homepage = seite;
    if (repo) Object.assign(kopf, { repository: { type: 'git', url: `git+${repo}.git` }, bugs: repo + '/issues' });
  }
  return JSON.stringify(kopf, null, 2) + '\n';
});
aendern('package-lock.json', t => {
  const p = JSON.parse(t);
  p.version = p.packages[''].version = version;
  return JSON.stringify(p, null, 2) + '\n';
});

/* 4. App und LIZENZEN.txt neu bauen, dort stehen die Angaben ebenfalls */
const bau = spawnSync(process.execPath, [pfad('build.mjs'), ...(pruefen ? ['--pruefen'] : [])], { encoding: 'utf8' });
if (bau.status) stopp((bau.stderr || bau.stdout).trim().replace(/^FEHLER: /, ''));

/* --- Bericht --- */
const dateien = [...new Set(veraltet)];
if (pruefen && dateien.length)
  stopp(`Diese Dateien passen nicht zu ${DATEI}, bitte „npm run angaben“ ausführen:\n  ${dateien.join('\n  ')}`);
if (!pruefen && !dateien.length) console.log('Alles war schon eingetragen.');
else if (!pruefen)
  console.log(dateien.length > 12 ? `${dateien.length} Dateien geändert.` : `Geändert: ${dateien.join(', ')}`);
console.log(`Rechteinhaber: ${halter} (${neu.jahr})\nLive-Version:  ${seite || 'noch offen'}`);
const fehlt = [
  !neu.namen.length && 'Namen (--name)',
  !repo && 'Repository (--repo)',
  !repo && !neu.kontakt && 'Kontakt (--kontakt), solange es kein Repository gibt',
  !neu.anschrift && 'Anschrift für das Impressum (--anschrift), siehe docs/Veroeffentlichen.md',
  neu.anschrift &&
    neu.namen.length > 1 &&
    !neu.verantwortlich &&
    'Wer mit der Anschrift im Impressum steht (--verantwortlich)'
].filter(Boolean);
for (const f of fehlt)
  console.log(process.env.GITHUB_ACTIONS ? `::warning title=projekt.json::Noch offen: ${f}` : `Noch offen:    ${f}`);
