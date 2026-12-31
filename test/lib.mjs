/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Gemeinsames für alle Tests: App starten, Pfade, Ergebnis melden.

   PEC_APP=pfad/zur/App.html   andere App-Datei testen, z. B. die Fassung mit eigenem Logo
   PEC_FALL=pfad/zum/Fall.pec  anderen Fall benutzen */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';
import * as pw from 'playwright';
import { ROOT, pfad } from '../skripte/projekt.mjs';

export { pw, ROOT, pfad };
export const APP = path.resolve(process.env.PEC_APP || pfad('spielmaterial/PEC-App.html'));
export const FALL = path.resolve(process.env.PEC_FALL || pfad('spielmaterial/faelle/PEC-Testfall.pec'));
export const APP_URL = pathToFileURL(APP).href;

/* Ordner für Bildschirmfotos und Zwischendateien, je Test einer. Steht in .gitignore. */
export function ordner(name) {
  const p = pfad('test-ergebnisse', name);
  fs.rmSync(p, { recursive: true, force: true });
  fs.mkdirSync(p, { recursive: true });
  return p;
}

/* Jede Zeile, die einen Fehler meldet, lässt den ganzen Test scheitern. „Failed to load“ schreibt der Browser selbst,
   wenn ein Test absichtlich eine Absage nachstellt. */
const log = console.log;
console.log = (...a) => {
  if (/^(FEHLER|SEITENFEHLER|KONSOLE error (?!Failed to load))|\b[1-9]\d* FEHLER\b/.test(a.map(String).join(' ')))
    process.exitCode = 1;
  log(...a);
};
process.on('unhandledRejection', e => {
  console.error('ABBRUCH', e);
  process.exit(1);
});

export async function launch(which = 'chromium', o = {}) {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), `pec-${which}-`));
  const opts =
    which === 'chromium'
      ? {
          args: ['--screen-info={0,0 1440x900}{1440,0 1920x1080}', '--window-size=1440,860'],
          channel: 'chromium',
          viewport: null,
          acceptDownloads: true,
          ...o
        }
      : { acceptDownloads: true, viewport: { width: 1440, height: 820 }, ...o };
  const ctx = await pw[which].launchPersistentContext(profil, opts),
    errs = [];
  const watch = p => {
    p.on('pageerror', e => {
      errs.push(e.message);
      console.log('SEITENFEHLER', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | '));
    });
    p.on('console', m => {
      /* Eigener Hinweis von Firefox zu seinem Schutz vor Wiedererkennung, betrifft jede Seite mit zweitem Fenster */
      if (/Fingerprinting Protection/.test(m.text())) return;
      if (m.type() === 'error' || m.type() === 'warning') {
        errs.push(m.text());
        console.log('KONSOLE', m.type(), m.text().slice(0, 300));
      }
    });
  };
  ctx.pages().forEach(watch);
  ctx.on('page', watch);
  process.on('exit', () => {
    try {
      fs.rmSync(profil, { recursive: true, force: true, maxRetries: 3 });
    } catch {
      /* Der Browser räumt noch auf, der Ordner liegt im Temp-Verzeichnis und stört nicht */
    }
  });
  const page = ctx.pages()[0] || (await ctx.newPage());
  await page.goto(APP_URL);
  await page.waitForSelector('.three');
  return { ctx, page, errs };
}

/* Wartet auf `oeffnen` und beantwortet dabei die Frage „Entwurf verwerfen?“. Sie kommt nur auf langsamen Rechnern: Dort
   hat die App den geänderten Fall schon als Entwurf gesichert, bevor der Test den nächsten öffnet. */
export async function trotzEntwurf(page, oeffnen) {
  let fertig = false;
  const ende = oeffnen.finally(() => (fertig = true)),
    knopf = page.getByRole('button', { name: 'Verwerfen' });
  while (!fertig) {
    if (await knopf.isVisible()) await knopf.click({ timeout: 2000 }).catch(() => {});
    await Promise.race([ende, page.waitForTimeout(100)]);
  }
  return ende;
}
