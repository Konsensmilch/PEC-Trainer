/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Live-Version aus einem Unterordner wie bei GitHub Pages: Testfall, Download, Hinweise, Impressum, keine fremden Server.
   Gegenprobe: Von der Festplatte geöffnet fragt dieselbe App nichts im Netz an. */
import { spawnSync } from 'child_process';
import fs from 'fs';
import { launch, ordner, pfad } from './lib.mjs';
import { HINWEIS, PREISHINWEIS, TESTHINWEIS, impressumVon, projekt } from '../skripte/projekt.mjs';
import { starten } from '../skripte/server.mjs';
const which = process.argv[2] || 'chromium',
  SH = ordner('online-' + which),
  seite = `seite-${which}`,
  repo = projekt.repository.replace('https://github.com/', '');
/* Jeder Browser baut seine eigene Seite, im eigenen Repository wie auf GitHub */
process.argv.push('--test', seite, ...(repo ? ['--repo', repo] : []));
await import('../skripte/seite.mjs');
const { url, ende } = await starten(0, 'test-ergebnisse/' + seite),
  { ctx, page, errs } = await launch(which, which === 'chromium' ? { viewport: { width: 1440, height: 860 } } : {});
const ok = (c, t, x = '') => console.log(c ? 'ok' : 'FEHLER', t, c ? '' : JSON.stringify(x));
const anfragen = [];
ctx.on('request', r => anfragen.push(`${r.method()} ${r.url()}`));
const netz = () => anfragen.splice(0).filter(x => !/ (data|blob):/.test(x));

/* Von der Festplatte */
await page.reload();
await page.waitForSelector('.three');
await page.waitForTimeout(400);
const lokal = netz();
ok(
  lokal.every(x => x.includes(' file:')),
  'Offline: keine einzige Anfrage ins Netz',
  lokal
);
ok(!(await page.getByText('Testfall spielen').count()), 'Offline: Startseite ohne Zusätze der Live-Version');
const hinweise = () => page.locator('.hm-notes').innerText();
ok((await hinweise()).includes(HINWEIS), 'Offline: Startseite nennt das private Projekt', await hinweise());

/* Live-Version */
await page.goto(url);
await page.getByRole('button', { name: 'Testfall spielen' }).waitFor();
await page.waitForTimeout(500);
await page.screenshot({ path: SH + '/1-start.png' });
ok((await hinweise()).includes(HINWEIS), 'Startseite nennt das private Projekt', await hinweise());
ok(
  /von einer KI zusammengestellt, ohne menschliche Kontrolle/.test(
    await page.locator('.res', { hasText: 'Zum Ausprobieren' }).innerText()
  ),
  'Startseite sagt, woher die Inhalte des Testfalls stammen'
);
const laden = page.getByRole('link', { name: 'App herunterladen' }),
  [datei] = await Promise.all([page.waitForEvent('download'), laden.click()]);
ok(datei.suggestedFilename() === 'PEC-App.html', 'App lässt sich herunterladen', datei.suggestedFilename());
await page.getByRole('button', { name: 'Testfall spielen' }).click();
await page.waitForSelector('.gm');
ok((await page.evaluate(() => C.meta.title)) === 'Testfall 1', 'Testfall startet mit einem Klick');
await page.screenshot({ path: SH + '/2-spiel.png' });
await page.evaluate(() => goHome(true));
await page.locator('.res', { hasText: 'Zum Ausprobieren' }).getByRole('button', { name: 'Bearbeiten' }).click();
await page.waitForSelector('.ed');
ok(true, 'Testfall öffnet sich im Editor');
await page.evaluate(() => {
  F.dirty = false;
  goHome(true);
});
await page.getByRole('link', { name: /Datenschutz/ }).click();
await page.getByRole('heading', { name: 'Hosting bei GitHub' }).waitFor();
await page.screenshot({ path: SH + '/3-rechtliches.png', fullPage: true });
const recht = await page.locator('main').innerText(),
  impressum = (recht.split(/^Impressum$/m)[1] || '').split(/^Datenschutz$/m)[0],
  wer = impressumVon(projekt);
ok(
  [HINWEIS, PREISHINWEIS, TESTHINWEIS].every(t => recht.includes(t)),
  'Hinweise zu Projekt, Preisen und Testfall stehen auf der Rechtsseite'
);
if (projekt.anschrift)
  ok(
    [...wer, ...projekt.anschrift.split(', ')].every(t => impressum.includes(t)) &&
      !projekt.namen.some(n => !wer.includes(n) && impressum.includes(n)),
    'Im Impressum steht die verantwortliche Person mit Anschrift, sonst niemand',
    impressum
  );
else ok(!impressum, 'Ohne Anschrift gibt es kein Impressum', impressum);
await page.getByRole('link', { name: 'Zurück zur PEC-App' }).click();
await page.waitForSelector('.three');
const fremd = netz().filter(x => !x.includes(' ' + url));
ok(!fremd.length, 'Alle Anfragen gehen an die eigene Seite', fremd);

/* Fehlt der Testfall, bleibt die Startseite trotzdem benutzbar */
await ctx.route('**/PEC-Testfall.pec', r => r.fulfill({ status: 404, body: '' }));
console.log(errs.length ? errs.length + ' FEHLER in der Konsole' : 'ok Konsole ohne Meldungen');
ctx.removeAllListeners('page');
page.removeAllListeners('console'); // Die Antwort 404 meldet der Browser selbst
await page.reload();
await page.getByRole('link', { name: 'App herunterladen' }).waitFor();
await page.waitForTimeout(400);
ok(!(await page.getByText('Testfall spielen').count()), 'Ohne Testfall kein toter Knopf');
await ctx.close();
ende();

/* Eine fremde Kopie darf kein Impressum mit der Anschrift von jemand anderem veröffentlichen */
if (repo) {
  const r = spawnSync(process.execPath, [pfad('skripte/seite.mjs'), '--test', seite, '--repo', 'fremd/kopie'], {
    encoding: 'utf8'
  });
  ok(
    r.status === 1 && r.stderr.includes(projekt.repository) && fs.existsSync(pfad('test-ergebnisse', seite)),
    'Eine Kopie mit fremden Angaben baut keine Seite',
    r.stderr || r.stdout
  );
}
