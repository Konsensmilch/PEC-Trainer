/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Kompletter Spielabend: alle Spielmodi mit Beamer-Fenster durchspielen */
import fs from 'fs';
import { launch, FALL, ordner } from './lib.mjs';
const which = process.argv[2] || 'chromium',
  theme = process.argv[3] || 'light',
  SH = ordner(`play-${which}-${theme}`);
const { ctx, page, errs } = await launch(which);
let n = 0;
const ok = (c, t) => console.log(c ? 'ok  ' : 'FEHLER', t);
const b64 = fs.readFileSync(FALL).toString('base64');
await page.evaluate(t => {
  S.theme = t;
  S.sound = false;
  S.joker = true;
  saveS();
  applyTheme();
}, theme);
await page.screenshot({ path: `${SH}/00-start.png` });
await page.evaluate(async b => {
  const s = atob(b),
    u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  await openFor('play', { file: new File([u], 'PEC-Testfall.pec'), handle: null });
}, b64);
await page.waitForSelector('.gm');
if (which === 'webkit')
  await page.evaluate(() => {
    for (const s of C.modes.klinik.cases[0].slides)
      s.els = s.els.filter(e => !(e.media && kindOf(e.media) === 'video'));
  }); // WebKit für Linux stürzt bei jedem H.264-Video ab, auch ohne die App
let pop = null;
try {
  [pop] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }), page.click('text=Beamer öffnen')]);
  await pop.waitForTimeout(700);
  await pop.setViewportSize({ width: 1600, height: 900 }).catch(() => {});
} catch (e) {
  console.log('KEIN BEAMER', e.message);
}
ok(!!pop, 'Beamer-Fenster offen');
const shot = async name => {
  n++;
  const p = String(n).padStart(2, '0');
  await page.waitForTimeout(120);
  await page.screenshot({ path: `${SH}/${p}-${name}-gm.png` });
  if (pop) await pop.screenshot({ path: `${SH}/${p}-${name}-beamer.png` });
};
const go = async t => {
  await page.locator('.gm-act .big', { hasText: t }).first().click();
};
const st = () =>
  page.evaluate(() =>
    JSON.parse(JSON.stringify({ st: P.st, scores: P.teams.map(t => t.score), rank: P.rank, T: [T.run, T.now()] }))
  );
await shot('menu');
// Blick
await page.locator('.mlist button', { hasText: 'Blickdiagnosen' }).click();
await shot('blick-bereit');
await page.keyboard.press('Enter');
await shot('blick-bild');
await page.keyboard.press('2');
let s = await st();
ok(s.st.ph === 'buzz' && s.st.team === 1, 'Taste 2 buzzert Team 2');
await shot('blick-buzz');
await page.keyboard.press('f');
s = await st();
ok(s.scores[1] === -15 && s.st.ph === 'closed', 'Falsch −15, Bild bleibt aus');
await shot('blick-falsch');
await page.keyboard.press('Enter');
await page.keyboard.press('2');
s = await st();
ok(s.st.ph === 'show', 'Team 2 gesperrt');
await page.keyboard.press('1');
await page.keyboard.press('r');
s = await st();
ok(s.scores[0] === 30 && s.st.ph === 'solved', 'Richtig +30');
await shot('blick-geloest');
await page.keyboard.press('z');
s = await st();
ok(s.scores[0] === 0 && s.st.ph === 'buzz', 'Zurücknehmen');
await page.keyboard.press('r');
await page.keyboard.press('Enter');
await shot('blick-folie1');
await page.keyboard.press('ArrowRight');
await shot('blick-folie2');
await page.keyboard.press('Enter');
s = await st();
ok(s.st.i === 1 && s.st.ph === 'ready', 'Weiter zu Bild 2');
for (let i = 1; i < 8; i++) {
  await page.evaluate(
    i =>
      act(() => {
        MODE.blick.go(i);
        MODE.blick.reveal();
      }),
    i
  );
  await shot('blick-aufl' + (i + 1));
  if (i === 1 || i === 2 || i === 5) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(50);
    await page.keyboard.press('ArrowRight');
    await shot('blick-folie-' + (i + 1));
  }
}
await page.evaluate(() => act(() => MODE.blick.next()));
s = await st();
ok(s.rank && s.rank.end, 'Zwischenstand am Ende');
await shot('zwischenstand');
await page.keyboard.press('Enter');
await shot('menu2');
// DD
await page.locator('.mlist button', { hasText: 'Differentialdiagnosen' }).click();
await shot('dd-bereit');
await page.keyboard.press('Enter');
await shot('dd-bild1');
await go('Nächstes Bild');
await go('Nächstes Bild');
await shot('dd-bild3');
await go('Zu den Phasen');
await shot('dd-phase1');
for (let i = 0; i < 3; i++) await go('Nächste Phase');
await go('Stopp');
await shot('dd-stopp');
const inputs = page.locator('.sheet tbody .in');
const cnt = await inputs.count();
for (let i = 0; i < cnt; i++) await inputs.nth(i).fill(String(i % 4 === 3 ? 2 : (i * 3) % 6));
await shot('dd-bogen');
await go('Punkte vergeben');
await shot('dd-ergebnis');
for (let i = 0; i < 4; i++) {
  await page.keyboard.press('Enter');
  await shot('dd-aufl' + i);
}
await page.keyboard.press('Enter');
await shot('dd-folie');
await page.keyboard.press('Enter');
await page.keyboard.press('Enter');
// MC
await page.locator('.mlist button', { hasText: 'Multiple' }).click();
await shot('mc-tafel');
await page.locator('.pv .cell').nth(0).click();
await shot('mc-frage');
await page.keyboard.press('b');
await shot('mc-eingeloggt');
await page.keyboard.press('Enter');
await shot('mc-aufl');
await page.keyboard.press('Enter');
await page.locator('.pv .cell:not(.used)', { hasText: '40' }).nth(2).click();
await shot('mc-bild');
await go('Joker einsetzen');
await page.keyboard.press('a');
await page.keyboard.press('Enter');
s = await st();
await shot('mc-bild-aufl');
console.log('Punkte', s.scores, s.st.jok);
await page.keyboard.press('Enter');
await page.evaluate(() => {
  const c = C.modes.mc.columns;
  MODE.mc.open(3, 0);
});
await shot('mc-lang');
await page.keyboard.press('b');
await page.keyboard.press('Enter');
await shot('mc-lang-aufl');
await page.keyboard.press('Enter');
await page.evaluate(() => MODE.mc.open(2, 3));
await page.keyboard.press('c');
await page.keyboard.press('Enter');
await page.keyboard.press('Enter');
await page.keyboard.press('ArrowRight');
await shot('mc-folie');
await page.keyboard.press('Enter');
await go('Disziplin beenden');
await page.click('dialog footer .primary');
await page.waitForTimeout(100);
await page.keyboard.press('Enter');
// Klinik
await page.locator('.mlist button', { hasText: 'Klinischer Fall' }).click();
await shot('kl-bereit');
await page.keyboard.press('Enter');
await shot('kl-vignette');
await page.keyboard.press('Enter');
await shot('kl-zug');
await go('Preisliste zeigen');
await shot('kl-preise');
await go('Preisliste ausblenden');
const req = async (q, name) => {
  await page.fill('.tl input', q);
  await page.keyboard.press('Enter');
  await shot('kl-wahl-' + name);
  await page.locator('.gm-act .big.primary').click();
  await shot('kl-' + name);
};
await req('bga', 'bga');
s = await st();
console.log('nach BGA', s.scores, s.T);
await page.keyboard.press('Enter');
await page.keyboard.press('3');
s = await st();
ok(s.st.q[0] === 2, 'Team 3 in der Warteschlange');
await shot('kl-queue');
await page.keyboard.press('p');
s = await st();
ok(s.st.ph === 'solve' && s.st.by === 2, 'Warteschlange löst');
await shot('kl-loesen');
await page.locator('.dgb').first().click();
await shot('kl-teil');
await go('Teilweise');
await shot('kl-ergaenzen');
await page.keyboard.press('f');
s = await st();
ok(s.st.ph === 'turn' && s.st.team === s.st.team, 'Falsch, nächstes Team');
console.log(s.scores, s.st.team);
for (const [q, nme] of [
  ['serumchemie', 'serum'],
  ['haut', 'haut'],
  ['12-kanal', 'ekg12'],
  ['blutbild gross', 'bbg'],
  ['roentgen thorax', 'roe'],
  ['belastung', 'belekg'],
  ['mrt kopf mit', 'mrt'],
  ['urinstatus', 'urin'],
  ['koerperliche', 'ku'],
  ['immunologie rheuma', 'rf'],
  ['schilddruesen-ak', 'sdak'],
  ['acth-kurz', 'acth'],
  ['harnleiter', 'blase'],
  ['ct thorax ohne', 'ct']
]) {
  await req(q, nme);
  s = await st();
  await page.keyboard.press('p');
  s = await st();
  if (s.st.ph === 'open') {
    if (nme === 'serum') await shot('kl-offen');
    await page.keyboard.press('Enter');
  }
}
await page.keyboard.press('d');
await page.keyboard.press('r');
await shot('kl-geloest');
s = await st();
console.log(s.scores);
await page.keyboard.press('Enter');
await shot('kl-folie1');
for (let i = 0; i < 6; i++) {
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(i === 2 ? 900 : 60);
  await shot('kl-folie' + (i + 2));
}
await page.keyboard.press('Enter');
await page.waitForTimeout(100);
await shot('ende');
console.log('Fehler:', errs.length);
await ctx.close();
