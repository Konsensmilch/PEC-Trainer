/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Nimmt alle Bildschirmfotos für README und Anleitung neu auf: npm run bilder
   Gespielt wird der Testfall, Laptop- und Beamer-Fenster gleichzeitig. Ziel: docs/bilder/
   Gezeigt werden nur Bilder, die gemeinfrei sind oder unter CC0 und CC BY stehen, Nachweise in docs/bilder/README.md */
import fs from 'fs';
import { FALL, launch, pfad } from '../test/lib.mjs';

const ziel = n => pfad('docs/bilder', n + '.png');
fs.mkdirSync(pfad('docs/bilder'), { recursive: true });
const { ctx, page } = await launch('chromium', { viewport: { width: 1440, height: 860 } });
const J = (f, a) => page.evaluate(f, a),
  taste = async (...t) => {
    for (const x of t) {
      await page.keyboard.press(x);
      await page.waitForTimeout(80);
    }
  },
  knopf = t => page.locator('.gm-act .big', { hasText: t }).first().click();

await J(() => {
  Object.assign(S, { theme: 'light', stageTheme: 'auto', sound: false, season: 'sommer' });
  saveS();
  applyTheme();
  goHome(true);
});
await page.waitForTimeout(2500);
await page.screenshot({ path: ziel('startseite') });

const b64 = fs.readFileSync(FALL).toString('base64'),
  oeffnen = modus =>
    J(
      async ([b, m]) => {
        const u = Uint8Array.from(atob(b), c => c.charCodeAt(0));
        await openFor(m, { file: new File([u], 'PEC-Testfall.pec'), handle: null });
      },
      [b64, modus]
    );
await oeffnen('play');
await page.waitForSelector('.gm');
const [beamer] = await Promise.all([ctx.waitForEvent('page'), page.click('text=Beamer öffnen')]);
await beamer.waitForTimeout(700);
await beamer.setViewportSize({ width: 1440, height: 810 });
await beamer.addStyleTag({ content: '.fsbtn { display: none !important; }' });
const foto = async (n, was = 'beide') => {
  await page.mouse.move(2, 2);
  await page.waitForTimeout(350);
  if (was !== 'beamer') await page.screenshot({ path: ziel(n + '-laptop') });
  if (was !== 'laptop') await beamer.screenshot({ path: ziel(n + '-beamer') });
};
const start = m => page.locator('.mlist button', { hasText: m }).click();

await foto('moduswahl');
await J(() => {
  S.season = 'aus';
  paint();
});
await beamer.waitForTimeout(500);
const uebersicht = (await beamer.screenshot()).toString('base64');
await J(() => {
  S.season = 'sommer';
  paint();
});

await start('Blickdiagnosen');
await taste('Enter');
await foto('blickdiagnose');
await taste('3', 'r');
await J(() => leaveMode());

await start('Differentialdiagnosen');
await taste('Enter');
await knopf('Nächstes Bild');
await knopf('Nächstes Bild');
await foto('differentialdiagnose', 'beamer');
await J(() => leaveMode());

await start('Multiple');
await foto('multiple-choice-tafel', 'beamer');
await J(() => MODE.mc.open(2, 1));
await taste('b', 'Enter');
await foto('multiple-choice', 'beamer');
await J(() => leaveMode());

await start('Klinischer Fall');
await taste('Enter', 'Enter');
await knopf('Preisliste zeigen');
await foto('preisliste', 'beamer');
await knopf('Preisliste ausblenden');
await page.fill('.tl input', 'serumchemie');
await taste('Enter');
await page.locator('.gm-act .big.primary').click();
await foto('klinischer-fall');
await J(() => leaveMode());

/* Dunkle Darstellung */
await J(() => {
  S.theme = 'dark';
  saveS();
  applyTheme();
});
await start('Blickdiagnosen');
await J(() => act(() => MODE.blick.go(1)));
await taste('Enter');
await foto('dunkel', 'laptop');
await J(() => {
  leaveMode();
  S.theme = 'light';
  saveS();
  applyTheme();
});
await beamer.close();

/* Editor */
await J(() => openEditor());
await page.waitForSelector('.ed');
await J(() => edGo('klinik'));
await page.waitForTimeout(400);
await page.screenshot({ path: ziel('editor') });
await J(() => {
  edGo('blick');
  SEd.open(C.modes.blick.items[0].id, 0);
});
await page.waitForTimeout(700);
await page.screenshot({ path: ziel('folieneditor') });
await J(() => {
  F.dirty = ED.dirty = false;
  SEd.close();
  goHome(true);
});
await page.waitForSelector('.three');
await J(() => void showSettings('design'));
await page.waitForTimeout(900);
await page.screenshot({ path: ziel('einstellungen') });

/* Vorschaubild für geteilte Links (GitHub: Settings, Social preview), 1280 × 640 */
const b = p => fs.readFileSync(p).toString('base64'),
  karte = await ctx.newPage();
await karte.setViewportSize({ width: 1280, height: 640 });
await karte.setContent(`<style>
@font-face { font-family: "PEC Sans"; src: url(data:font/woff2;base64,${b(pfad('assets/fonts/sans.woff2'))}); font-weight: 200 800; }
* { box-sizing: border-box; margin: 0; }
body { width: 1280px; height: 640px; overflow: hidden; background: #1d3d70; color: #fff; font-family: "PEC Sans"; position: relative; }
h1 { position: absolute; left: 72px; top: 150px; font-size: 92px; letter-spacing: -.035em; line-height: 1; }
p { position: absolute; left: 76px; top: 268px; width: 440px; font-size: 31px; line-height: 1.36; color: #d7e2f3; }
p + p { top: 424px; font-size: 22px; color: #a9bddb; }
img { position: absolute; border-radius: 16px; box-shadow: 0 24px 60px #0007; }
.b { width: 700px; left: 556px; top: 60px; }
.l { width: 560px; left: 800px; top: 330px; }
</style><h1>PEC-App</h1><p>Training für den<br>Paul-Ehrlich-Contest<br>mit eigenen Fällen</p><p>Privates Projekt,<br>nicht offiziell vom PEC</p>
<img class="b" src="data:image/png;base64,${uebersicht}"><img class="l" src="data:image/png;base64,${b(ziel('klinischer-fall-laptop'))}">`);
await karte.evaluate(() => document.fonts.ready);
await karte.waitForTimeout(300);
await karte.screenshot({ path: ziel('social-preview') });
await ctx.close();

for (const f of fs.readdirSync(pfad('docs/bilder')).filter(f => f.endsWith('.png')))
  console.log(f.padEnd(36), (fs.statSync(pfad('docs/bilder', f)).size / 1024).toFixed(0), 'KB');
