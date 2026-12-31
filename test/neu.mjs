/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Neues aus 1.1: Stopp-Buzzer, Teamanzeige, Preisliste mit Untermenüs, freie Diagnostik, ergänzte Untersuchungen,
   Hinweise „nicht offiziell vom PEC“ */
import fs from 'fs';
import { launch, FALL, ordner } from './lib.mjs';
import { HINWEIS, PREISHINWEIS, halter } from '../skripte/projekt.mjs';
const which = process.argv[2] || 'chromium',
  theme = process.argv[3] || 'light',
  SH = ordner(`neu-${which}-${theme}`);
const { ctx, page, errs } = await launch(which);
let n = 0,
  bad = 0;
const ok = (c, t) => {
  if (!c) bad++;
  console.log(c ? 'ok  ' : 'FEHLER', t);
};
const b64 = fs.readFileSync(FALL).toString('base64');
await page.evaluate(t => {
  S.theme = t;
  S.sound = false;
  S.buzzMode = 'stopp';
  saveS();
  applyTheme();
}, theme);

// Hinweise auf der Startseite und in der Hilfe
ok((await page.locator('.hm-notes').innerText()).includes(HINWEIS), 'Startseite nennt das private Projekt');
await page.evaluate(() => showKeys());
const hilfe = await page.locator('dialog').innerText();
ok(
  [HINWEIS, PREISHINWEIS, halter].every(t => hilfe.includes(t)),
  'Hilfe nennt privates Projekt, Herkunft der Preise und Autoren'
);
await page.keyboard.press('Escape');

await page.evaluate(async b => {
  const u = Uint8Array.from(atob(b), c => c.charCodeAt(0));
  await openFor('play', { file: new File([u], 'PEC-Testfall.pec'), handle: null });
}, b64);
await page.waitForSelector('.gm');
if (which === 'webkit')
  await page.evaluate(() => {
    for (const s of C.modes.klinik.cases[0].slides)
      s.els = s.els.filter(e => !(e.media && kindOf(e.media) === 'video'));
  });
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
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${SH}/${p}-${name}-gm.png` });
  if (pop) await pop.screenshot({ path: `${SH}/${p}-${name}-beamer.png` });
};
const go = t => page.locator('.gm-act .big', { hasText: t }).first().click(),
  st = () =>
    page.evaluate(() =>
      JSON.parse(JSON.stringify({ st: P.st, scores: P.teams.map(t => t.score), run: T.run, now: T.now() }))
    ),
  beam = () => pop.evaluate(() => document.body.innerText);
/* Text neben der Überschrift und ob er ganz zu lesen ist */
const zusatz = w =>
  w.evaluate(() => {
    const e = document.querySelector('.st-title span');
    return e ? { t: e.textContent, ganz: e.scrollWidth <= e.clientWidth + 1 } : { t: '' };
  });
let s, z;
const wait = () => page.waitForTimeout(350); // die App sperrt nach einem Stopp kurz, damit ein Doppelklick nichts auslöst

// Hinweis in der Moduswahl
for (const [w, wo] of [
  [pop, 'Beamer'],
  [page, 'Vorschau auf dem Laptop']
]) {
  z = await zusatz(w);
  ok(/nicht offiziell vom PEC/.test(z.t) && z.ganz, `Moduswahl, ${wo}: Hinweis ist ganz zu lesen`);
}
await shot('moduswahl');

// Stopp in den Blickdiagnosen
await page.locator('.mlist button', { hasText: 'Blickdiagnosen' }).click();
await page.keyboard.press('Enter');
s = await st();
ok(s.st.ph === 'show' && s.run, 'Bild läuft');
await shot('bild');
await pop.mouse.click(800, 450);
await wait();
s = await st();
ok(s.st.ph === 'stop' && !s.run, 'Klick im Beamerfenster stoppt');
ok(/Stopp/.test(await beam()), 'Beamer zeigt Stopp');
await shot('stopp');
await go('Team 2');
s = await st();
ok(s.st.ph === 'buzz' && s.st.team === 1, 'Jury wählt Team 2');
await shot('team2');
await page.keyboard.press('f');
s = await st();
ok(s.scores[1] === -15, 'Falsch zählt −15');
await page.keyboard.press('Enter');
await wait();
s = await st();
ok(s.st.ph === 'show', 'Bild läuft weiter');
await page.keyboard.press('Enter');
await wait();
s = await st();
ok(s.st.ph === 'stop', 'Eingabetaste stoppt');
ok(!(await page.locator('.gm-act .big', { hasText: 'Team 2' }).count()), 'Gesperrtes Team steht nicht zur Wahl');
await go('Fehlalarm');
await wait();
s = await st();
ok(s.st.ph === 'show' && s.run, 'Fehlalarm lässt die Zeit weiterlaufen');
await page.keyboard.press(' ');
await wait();
s = await st();
ok(s.st.ph === 'stop', 'Leertaste stoppt');
await page.keyboard.press('1');
s = await st();
ok(s.st.ph === 'buzz' && s.st.team === 0, 'Nach dem Stopp gelten die Teamtasten');
await page.keyboard.press('r');
s = await st();
ok(s.scores[0] === 30, 'Richtig zählt +30');
await page.evaluate(() => act(() => MODE.blick.next()));
await page.keyboard.press('Enter');
await wait();
const bx = await page.locator('.pv').boundingBox();
await page.mouse.click(bx.x + bx.width / 2, bx.y + bx.height / 2);
await wait();
s = await st();
ok(s.st.ph === 'stop', 'Klick in die Vorschau stoppt');
await page.evaluate(() => {
  S.buzzMode = 'team';
  saveS();
  act(() => MODE.blick.go(3));
});
await page.keyboard.press('Enter');
await wait();
await pop.mouse.click(800, 450);
await wait();
s = await st();
ok(s.st.ph === 'show', 'Im normalen Modus stoppt ein Klick nichts');
await page.evaluate(() => {
  S.buzzMode = 'stopp';
  saveS();
  act(() => {
    P.st = null;
    P.rank = null;
  });
});
await wait();

// Klinischer Fall
await page.locator('.mlist button', { hasText: 'Klinischer Fall' }).click();
await page.keyboard.press('Enter');
await page.keyboard.press('Enter');
await wait();
s = await st();
ok(s.st.ph === 'turn', 'Team ist am Zug');
const T0 = s.st.team,
  B0 = await beam();
ok(new RegExp(`Team ${T0 + 1} ist dran`).test(B0), `Beamer: Team ${T0 + 1} ist dran`);
ok(
  !(await page.evaluate(() => plain(C.modes.klinik.cases[0].vignette.text).slice(0, 40)).then(v => B0.includes(v))),
  'Fallbeschreibung ist nicht zu sehen'
);
await shot('dran');
await page.keyboard.press('b');
await wait();
await shot('fallbeschreibung');
ok(await page.evaluate(() => P.st.vig), 'Fallbeschreibung auf Wunsch');
await page.keyboard.press('b');
await page.keyboard.press('l');
await wait();
await shot('preisliste');
ok(/Autoantikörper/.test(await beam()), 'Preisliste mit Kacheln');
z = await zusatz(pop);
ok(/nicht offiziell vom PEC/.test(z.t) && z.ganz, 'Preisliste: Hinweis ist ganz zu lesen');
for (const [id, t] of [
  ['g_sero', 'Serologie'],
  ['g_infekt', 'Infektionen'],
  ['g_ct', 'CT'],
  ['g_punktion', 'Punktion'],
  ['g_horm', 'Hormone']
]) {
  const has = await page.evaluate(id => priceGroups(MODE.klinik.cur()).some(g => g.id === id), id);
  if (!has) continue;
  await page.evaluate(
    id =>
      act(() => {
        P.st.pg = id;
      }),
    id
  );
  await wait();
  await shot('preise-' + id);
  const over = await pop.evaluate(() => {
    const e = document.querySelector('.prices');
    return e ? [e.scrollWidth > e.clientWidth + 2, e.scrollHeight > e.clientHeight + 2] : null;
  });
  ok(over && !over[0], `${t}: passt auf den Beamer`);
  const alone = await pop.evaluate(() =>
    [...document.querySelectorAll('.prices h3')]
      .filter(e => {
        const r = e.closest('section').querySelector('.pr');
        return r && Math.abs(r.getBoundingClientRect().left - e.getBoundingClientRect().left) > 4;
      })
      .map(e => e.textContent)
  );
  ok(!alone.length, `${t}: keine Überschrift steht allein` + (alone.length ? ': ' + alone.join(', ') : ''));
}
await page.evaluate(() =>
  act(() => {
    P.st.pg = '';
  })
);
await wait();
await page.locator('.pv button.pl-c.go', { hasText: 'Infektionen' }).click();
await wait();
ok(
  (await pop.locator('.v-pl h1').innerText()) === 'Infektionen',
  'Klick der Jury auf eine Kachel öffnet das Untermenü auf dem Beamer'
);
await page.locator('.pv .pl-top button').click();
await wait();
ok((await pop.locator('button.pl-c.go').count()) > 10, 'Zurück zur Übersicht');
await pop.evaluate(() => document.querySelector('.fsbtn').classList.add('hide'));
await pop.locator('button.pl-c.go', { hasText: 'Röntgen' }).click();
await wait();
ok((await pop.locator('.v-pl h1').innerText()) === 'Röntgen', 'Klick im Beamerfenster geht auch');
await page.keyboard.press('l');

// Freie Diagnostik
await page.keyboard.press('g');
await wait();
s = await st();
ok(!s.run, 'Zeit steht bei freier Diagnostik');
await page.locator('.fdlg input').first().fill('Kapillarmikroskopie');
await wait();
const hrefs = await page.locator('.fdlg .links a').evaluateAll(a => a.map(x => x.href));
console.log(hrefs.join('\n'));
ok(hrefs.length === 3 && hrefs.every(x => x.startsWith('https://www.google.com/search?')), 'Drei Links zu Google');
await shot('frei-leer');
ok(!/Kapillarmikroskopie/.test(await beam()), 'Beamer verrät die Suche nicht');
await page.locator('.fdlg button', { hasText: 'Befund zeigen' }).click();
await wait();
ok((await page.locator('.fdlg').count()) === 1, 'Ohne Befund bleibt das Fenster offen');
await page.locator('.fdlg .chip', { hasText: '20' }).first().click();
await page.locator('.fdlg textarea').fill('Unauffällige Kapillarschlingen am Nagelfalz, keine Megakapillaren.');
await page.evaluate(async () => {
  const c = document.createElement('canvas');
  c.width = 600;
  c.height = 400;
  const x = c.getContext('2d');
  x.fillStyle = '#c98';
  x.fillRect(0, 0, 600, 400);
  x.fillStyle = '#a33';
  for (let i = 0; i < 9; i++) x.fillRect(40 + i * 60, 120, 14, 200);
  const b = await new Promise(r => c.toBlob(r, 'image/png'));
  const dt = new DataTransfer();
  dt.items.add(new File([b], 'kapillaren.png', { type: 'image/png' }));
  document
    .querySelector('.fd-img')
    .dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
});
await page.waitForTimeout(900);
ok((await page.locator('.fd-img img').count()) === 1, 'Bild angenommen');
await shot('frei-voll');
const before = (await st()).scores[T0];
await page.locator('.fdlg button', { hasText: 'Befund zeigen' }).click();
await wait();
s = await st();
ok(s.scores[T0] === before - 20, 'Selbst gewählter Preis abgezogen: ' + (s.scores[T0] - before));
const B1 = await beam();
ok(/Kapillarmikroskopie/.test(B1) && /Kapillarschlingen/.test(B1), 'Beamer zeigt den freien Befund');
await shot('frei-befund');
await page.keyboard.press('Enter');
s = await st();
ok(s.run && !s.st.read, 'Danach läuft die Zeit weiter');
await page.keyboard.press('z');
await page.keyboard.press('z');
s = await st();
ok(s.scores[T0] === before, 'Zurücknehmen gibt die Punkte zurück');
await shot('frei-zurueck');
// Ähnliche Untersuchung aus dem Katalog
await page.keyboard.press('g');
await wait();
await page.locator('.fdlg input').first().fill('Schilddrüse Ultraschall');
await wait();
const near = await page
  .locator('.fdlg .chips')
  .first()
  .innerText()
  .catch(() => '');
console.log('ähnlich:', near.replace(/\n/g, ' '));
ok(near.length > 3, 'Schlägt ähnliche Untersuchungen vor');
await page.locator('.fdlg .chips .chip').first().click();
await wait();
s = await st();
ok(s.st.req, 'Vorschlag übernommen');
await page.evaluate(() =>
  act(() => {
    P.st.req = null;
  })
);
// Stopp beim Passen
await page.keyboard.press('p');
await wait();
s = await st();
ok(s.st.ph === 'open', 'Andere Teams dürfen lösen');
await pop.mouse.click(800, 450);
await wait();
s = await st();
ok(s.st.ph === 'stop', 'Klick stoppt auch hier');
ok(!(await page.locator('.gm-act .big', { hasText: `Team ${T0 + 1}` }).count()), 'Team am Zug steht nicht zur Wahl');
await shot('klinik-stopp');
await page.locator('.gm-act .big').first().click();
s = await st();
ok(s.st.ph === 'solve' && s.st.by !== T0, 'Gewähltes Team löst');
// Suche: Die Eingabetaste nimmt den genauesten Treffer
await page.evaluate(() => {
  const st = P.st;
  act(() => {
    st.ph = 'turn';
    st.req = null;
  });
});
await wait();
for (const [q, id] of [
  ['haut', 'haut'],
  ['ekg', 'ekg'],
  ['tsh', 'h_sd'],
  ['echo', 'so_tte'],
  ['lp', 'px_liquor'],
  ['leberbiopsie', 'px_leber'],
  ['Schädel-CT', 'ct0_kopf'],
  ['ct lunge', 'ct0_thorax'],
  ['hepatitis b', 's_hep'],
  ['Immunologie Rheuma', 'ak_rf'],
  ['tbc', 'tbc'],
  ['ultraschall', undefined]
]) {
  await page.fill('.tl input', q);
  const r = await page.evaluate(() => {
    const e = $('.tl-i.hit');
    return e ? e.dataset.id : undefined;
  });
  ok(r === id, `Suche „${q}“: ${r || 'keine Vorauswahl'}`);
}
await page.fill('.tl input', 'haut');
await shot('suche');
const er = errs.filter(e => !/reordered to avoid unsafe/.test(e));
console.log(bad || er.length ? `FEHLER: ${bad} Prüfungen, ${er.join(' | ')}` : 'ohne Fehler');
await ctx.close();
