/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Startet die Tests und fasst zusammen.

   npm test                                   alle Tests in Chromium, hell
   npm test -- play flow                      nur Tests, deren Name so beginnt
   npm test -- --browser firefox,webkit       andere Browser
   npm test -- --farben hell,dunkel           auch dunkel
   npm run test:alle                          alles in allen Browsern, hell und dunkel

   Meldet ein Test fünf Minuten lang nichts, hängt er und gilt als gescheitert. Andere Frist: --geduld 60 (Sekunden) */
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import { pfad } from '../skripte/projekt.mjs';

/* Welche Angaben ein Test braucht. „einmal“: läuft nur in Chromium. */
const TESTS = {
  play: 'browser farbe',
  flow: 'browser farbe',
  neu: 'browser farbe',
  editor: 'browser farbe',
  slides: 'browser farbe',
  ai: 'browser farbe',
  pdf: 'browser',
  online: 'browser',
  compat: 'browser',
  versionen: 'einmal'
};
const a = process.argv.slice(2),
  wert = (n, sonst) => {
    const i = a.indexOf('--' + n);
    return i < 0 ? sonst : a.splice(i, 2)[1].split(',');
  };
const browser = wert('browser', ['chromium']),
  farben = wert('farben', ['hell']).map(f => ({ hell: 'light', dunkel: 'dark' })[f] || f),
  geduld = +wert('geduld', [300])[0],
  gleichzeitig = +wert('gleichzeitig', [Math.max(1, Math.min(4, os.cpus().length >> 1))])[0],
  namen = Object.keys(TESTS).filter(n => !a.length || a.some(x => n.startsWith(x)));
if (!namen.length) {
  console.error('Kein Test mit diesem Namen. Es gibt:', Object.keys(TESTS).join(', '));
  process.exit(1);
}

const offen = [];
for (const n of namen) {
  if (TESTS[n] !== 'einmal')
    for (const b of browser) for (const f of TESTS[n].includes('farbe') ? farben : ['']) offen.push([n, b, f]);
  else if (browser.includes('chromium')) offen.push([n]);
  else console.log(`${n} läuft nur in Chromium, übersprungen`);
}
const gesamt = offen.length,
  schlecht = [];
const eins = ([n, ...rest]) =>
  new Promise(fertig => {
    const t0 = Date.now(),
      titel = [n, ...rest].filter(Boolean).join(' ');
    let aus = '',
      uhr;
    const p = spawn(process.execPath, [pfad(`test/${n}.mjs`), ...rest.filter(Boolean)], { cwd: pfad() }),
      /* Beim ersten Signal schließt Playwright den Browser, das Protokoll zeigt dann, wo der Test stand */
      haengt = () => {
        aus += `\nABBRUCH: seit ${geduld} Sekunden keine Meldung\n`;
        p.kill();
        setTimeout(() => p.kill('SIGKILL'), 10_000).unref();
      },
      melden = d => {
        aus += d;
        clearTimeout(uhr);
        uhr = setTimeout(haengt, geduld * 1000);
      };
    melden('');
    p.stdout.on('data', melden);
    p.stderr.on('data', melden);
    p.on('close', code => {
      clearTimeout(uhr);
      const gut = code === 0; // null heißt: von außen beendet
      const zeilen = (aus.match(/^ok\b/gm) || []).length;
      fs.mkdirSync(pfad('test-ergebnisse'), { recursive: true });
      fs.writeFileSync(pfad('test-ergebnisse', titel.replace(/ /g, '-') + '.txt'), aus);
      console.log(
        gut ? 'ok    ' : 'FEHLER',
        titel.padEnd(24),
        `${zeilen} Prüfungen, ${((Date.now() - t0) / 1000).toFixed(0)} s`
      );
      if (!gut) {
        schlecht.push(titel);
        const wichtig = aus.split('\n').filter(z => /FEHLER|KONSOLE|ABBRUCH|Error/.test(z));
        console.log((wichtig.length ? wichtig : aus.split('\n').slice(-15)).map(z => '       ' + z).join('\n'));
      }
      fertig();
    });
  });
const arbeiter = async () => {
  while (offen.length) await eins(offen.shift());
};
await Promise.all(Array.from({ length: gleichzeitig }, arbeiter));
console.log(
  schlecht.length
    ? `\n${schlecht.length} von ${gesamt} gescheitert: ${schlecht.join(', ')}`
    : `\nAlle ${gesamt} in Ordnung`
);
process.exitCode = schlecht.length ? 1 : 0;
