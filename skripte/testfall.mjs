/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Baut den Testfall mit dem Code der App selbst. Inhalt: test/fall/inhalt.js, Bilder: assets/bilder/

   npm run testfall                                             schreibt dist/PEC-Testfall.pec
   npm run testfall -- spielmaterial/faelle/PEC-Testfall.pec    ersetzt den mitgelieferten Testfall */
import fs from 'fs';
import path from 'path';
import { launch, pfad } from '../test/lib.mjs';

const b64 = p => fs.readFileSync(pfad(p)).toString('base64'),
  X = {};
for (const [k, a] of Object.entries(JSON.parse(fs.readFileSync(pfad('assets/test.json'), 'utf8')))) {
  const { w, h, title, author, license, source, changes } = a;
  X[k] = { w, h, title, author, license, source, changes, d: b64(`assets/bilder/${k}.jpg`) };
}
X.logo = { w: 620, h: 220, type: 'image/png', name: 'Logo', d: b64('test/fall/logo.png') };
X.v_kreis = {
  w: 1280,
  h: 720,
  type: 'video/mp4',
  name: 'Regelkreis.mp4',
  title: 'Regelkreis der Nebennierenrinde',
  author: '',
  license: '',
  dur: 12,
  d: b64('test/fall/regelkreis.mp4')
};

const { ctx, page, errs } = await launch('chromium');
await page.addScriptTag({ content: fs.readFileSync(pfad('test/fall/inhalt.js'), 'utf8') });
const b = await page.evaluate(async X => {
  await buildTestCase(X);
  const u = new Uint8Array(await (await packCase(C)).arrayBuffer());
  let s = '';
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
}, X);
await ctx.close();

const ziel = path.resolve(process.argv[2] || pfad('dist/PEC-Testfall.pec'));
fs.mkdirSync(path.dirname(ziel), { recursive: true });
fs.writeFileSync(ziel, Buffer.from(b, 'base64'));
console.log(path.relative(pfad(), ziel), (fs.statSync(ziel).size / 1048576).toFixed(2), 'MB');
if (errs.length) process.exitCode = 1;
