/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Folieneditor: Elemente einfügen, ziehen, skalieren, drehen, ausrichten, Tabellen, Rückgängig */
import fs from 'fs';
import { launch, ordner, pfad } from './lib.mjs';
const which = process.argv[2] || 'chromium',
  theme = process.argv[3] || 'light',
  SH = ordner(`slides-${which}-${theme}`);
const { ctx, page, errs } = await launch(which, which === 'chromium' ? { viewport: { width: 1440, height: 860 } } : {});
let bad = 0,
  n = 0;
const ok = (c, t, x) => {
  if (!c) bad++;
  console.log(c ? 'ok  ' : 'FEHLER', t, c || x === undefined ? '' : JSON.stringify(x).slice(0, 400));
};
const shot = async nm => {
  n++;
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${SH}/${String(n).padStart(2, '0')}-${nm}.png` });
};
const J = (f, a) => page.evaluate(f, a),
  MODK = process.platform === 'darwin' ? 'Meta' : 'Control',
  png = fs.readFileSync(pfad('assets/bilder/t_em.jpg'));
const step = async (t, f) => {
  try {
    await f();
  } catch (e) {
    bad++;
    console.log('FEHLER', t, e.message.split('\n').slice(0, 4).join(' | '));
    await shot('fehler-' + n);
  }
};
await J(t => {
  S.theme = t;
  saveS();
  applyTheme();
}, theme);
await page.click('text=Neuer Fall');
await page.click('.dlg button.primary, dialog button.primary');
await page.waitForSelector('.ed');
await page.click('.nv:has-text("Blickdiagnosen")');
await page.click('.strip-add');
await shot('layouts');
ok((await page.locator('.lay').count()) >= 5, 'Folienvorlagen');
await page.locator('.lay').first().click();
await page.waitForSelector('.se');
await shot('neu');
await J(() => {
  SEd.sl().els = [];
  SEd.sel.clear();
  touch(true);
  SEd.build();
}); // leere Folie
const pt = async (x, y) => {
  const b = await page.locator('.slide-ed').boundingBox(),
    k = b.width / 1600;
  return [b.x + x * k, b.y + y * k];
};
const drag = async (a, b, mod) => {
  const [x, y] = await pt(...a),
    [u, v] = await pt(...b);
  await page.mouse.move(x, y);
  if (mod) await page.keyboard.down(mod);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x + ((u - x) * i) / 8, y + ((v - y) * i) / 8);
  await page.mouse.up();
  if (mod) await page.keyboard.up(mod);
  await page.waitForTimeout(80);
};
const els = () => J(() => SEd.sl().els),
  B = t => page.locator(`.se-bar button:has-text("${t}"), .se-bar [title="${t}"]`).first(),
  I = t => page.locator(`.se-insp [title="${t}"]`).first();
await step('Text', async () => {
  await B('Text').click();
  await page.keyboard.type('Morbus Addison');
  await page.keyboard.press('Escape');
  let e = await els();
  ok(e.length === 1 && e[0].html === 'Morbus Addison', 'Text eingefügt und getippt', e);
  await shot('text');
  const a = e[0];
  await drag([a.x + 60, a.y + 30], [260, 160], 'Alt');
  e = await els();
  ok(Math.abs(e[0].x - (a.x + 260 - a.x - 60)) < 4 && Math.abs(e[0].y - 130) < 4, 'Ziehen', [a.x, a.y, e[0].x, e[0].y]);
  await I('Fett').click();
  await I('Mittig').click();
  e = await els();
  ok(e[0].bold && e[0].align === 'center', 'Fett und mittig für das ganze Feld', e[0]);
  await I('Größer').click();
  ok((await els())[0].size === 42, 'Schrift größer', (await els())[0].size);
  await page.locator('.se-insp .sw').first().locator('button').nth(2).click();
  ok(!!(await els())[0].color, 'Farbe');
  const [x, y] = await pt(e[0].x + 100, e[0].y + 35);
  await page.mouse.dblclick(x, y);
  await page.keyboard.press(MODK + '+A');
  await page.keyboard.type('Eins');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Zwei');
  await page.keyboard.press(MODK + '+A');
  await I('Aufzählung').click();
  await page.keyboard.press('Escape');
  e = await els();
  ok(/<ul>.*Eins.*<\/li>.*Zwei/.test(e[0].html), 'Doppelklick, Liste', e[0].html);
  await shot('liste');
});
await step('Formen', async () => {
  await B('Rechteck').click();
  let e = await els();
  const r = e[1];
  ok(r.t === 'shape' && r.kind === 'rect', 'Rechteck');
  await drag([r.x + r.w, r.y + r.h], [r.x + r.w + 150, r.y + r.h + 90], 'Alt');
  e = await els();
  ok(Math.abs(e[1].w - r.w - 150) < 5 && Math.abs(e[1].h - r.h - 90) < 5, 'Größe ziehen', [r.w, r.h, e[1].w, e[1].h]);
  const q = e[1],
    k = (await page.locator('.slide-ed').boundingBox()).width / 1600;
  await drag([q.x + q.w / 2, q.y - 26 / k], [q.x + q.w + 200, q.y + q.h / 2]);
  e = await els();
  ok(e[1].r === 90, 'Drehen rastet bei 90° ein', e[1].r);
  await page.locator('.xy label:has-text("Drehung") input').fill('0');
  await page.keyboard.press('Tab');
  ok((await els())[1].r === 0, 'Drehung als Zahl');
  await page.locator('.slide-ed .sl-el').nth(1).dblclick();
  await page.keyboard.type('Achtung');
  await page.keyboard.press('Escape');
  ok((await els())[1].html.includes('Achtung'), 'Text in der Form', (await els())[1]);
  await B('Pfeil').click();
  e = await els();
  ok(e[2].kind === 'arrow', 'Pfeil');
  const p = e[2],
    sx = p.flipX ? p.x + p.w : p.x,
    sy = p.flipY ? p.y + p.h : p.y;
  await drag([sx, sy], [300, 700], 'Alt');
  e = await els();
  ok(Math.abs((e[2].flipX ? e[2].x + e[2].w : e[2].x) - 300) < 6, 'Pfeil am Ende ziehen', e[2]);
  await shot('formen');
});
await step('Tabelle', async () => {
  await B('Tabelle').click();
  let e = await els();
  const t = e[e.length - 1];
  ok(t.t === 'table', 'Tabelle eingefügt');
  await page.locator('.slide-ed td').nth(1).dblclick();
  await page.keyboard.type('Zelle');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Nächste');
  e = await els();
  ok(e[3].rows.flat().includes('Zelle') && e[3].rows.flat().includes('Nächste'), 'Zellen mit Tabulator', e[3].rows);
  await page.click('button:has-text("Spalte dazu")');
  await page.click('button:has-text("Zeile dazu")');
  e = await els();
  ok(e[3].rows.length === 4 && e[3].rows[0].length === 4, 'Spalte und Zeile dazu', [
    e[3].rows.length,
    e[3].rows[0].length
  ]);
  await shot('tabelle');
  await page.keyboard.press('Escape');
});
await step('Stift', async () => {
  await B('Stift').click();
  await drag([900, 120], [1300, 200]);
  await drag([900, 200], [1300, 120]);
  let e = await els();
  ok(e.length === 5 && e[4].t === 'ink' && e[4].paths.length === 2, 'Zwei Striche in einem Element', e.length);
  await shot('stift');
  await B('Radiergummi für Stiftstriche').click();
  await drag([905, 110], [905, 135]);
  e = await els();
  ok(e[4] && e[4].paths.length === 1, 'Radieren', e[4] && e[4].paths.length);
  await page.keyboard.press('Escape');
});
await step('Bild', async () => {
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), B('Bild oder Video').click()]);
  await fc.setFiles({ name: 'haut.jpg', mimeType: 'image/jpeg', buffer: png });
  await page.waitForFunction(() => SEd.sl().els.some(e => e.t === 'image'));
  await shot('bild');
  let e = await els();
  const im = e[e.length - 1];
  ok(im.media && Math.abs(im.w / im.h - 1105 / 1300) < 0.02, 'Bild im richtigen Seitenverhältnis', im);
  await drag([im.x + im.w, im.y + im.h], [im.x + im.w * 0.6, im.y + im.h * 0.6]);
  e = await els();
  const q = e[e.length - 1];
  ok(Math.abs(q.w / q.h - 1105 / 1300) < 0.02 && q.w < im.w * 0.8, 'Bild proportional verkleinern', [q.w, q.h]);
});
await step('Mehrfach', async () => {
  await page.keyboard.press(MODK + '+A');
  ok(await J(() => SEd.sel.size === SEd.sl().els.length), 'Alles auswählen');
  await shot('mehrfach');
  await page.keyboard.press('Escape');
  const N = (await els()).length;
  await page.locator('.slide-ed .t-image').click();
  await page.keyboard.press(MODK + '+D');
  ok((await els()).length === N + 1, 'Duplizieren mit Strg+D');
  await page.keyboard.press('Delete');
  ok((await els()).length === N, 'Löschen');
  await page.keyboard.press(MODK + '+Z');
  ok((await els()).length === N + 1, 'Rückgängig mit Strg+Z', (await els()).length);
  await page.keyboard.press(MODK + '+Z');
  ok((await els()).length === N, 'Zweimal rückgängig');
  await page.locator('.slide-ed .t-image').click();
  const x = (await els()).find(e => e.t === 'image').x;
  await page.keyboard.press('ArrowRight');
  ok((await els()).find(e => e.t === 'image').x === x + 2, 'Pfeiltaste schiebt');
  await I('Ganz nach hinten').click();
  ok((await els())[0].t === 'image', 'Ganz nach hinten');
  await page.locator('.se-insp select').last().selectOption('1');
  ok((await els())[0].step === 1, 'Erscheint beim 1. Klick');
  await shot('klick');
});
await step('Kopieren', async () => {
  await J(() => {
    SEd.sel = new Set([SEd.sl().els.find(e => e.t === 'image').id]);
    SEd.mark();
    SEd.props();
    SEd.wrap.focus();
  });
  await page.keyboard.press(MODK + '+C');
  await page.click('.se-lb button:has-text("Neue Folie")');
  await page.locator('.lay').nth(1).click();
  await page.waitForTimeout(150);
  const N = (await els()).length;
  await page.focus('.se-wrap');
  await page.keyboard.press(MODK + '+V');
  await page.waitForTimeout(200);
  ok((await els()).length === N + 1, 'Element auf eine andere Folie kopiert', [N, (await els()).length]);
  await shot('folie2');
  ok((await page.locator('.se-list .srt-i').count()) === 3, 'Drei Folien in der Liste');
  await page.focus('.se-list .srt-i.cur');
  await page.keyboard.press('Alt+ArrowUp');
  ok((await J(() => SEd.i)) === 1, 'Folie nach oben');
  await page.locator('.se-list .srt-i').nth(2).click();
});
await step('Vorschau', async () => {
  await page.click('button:has-text("Vorschau")');
  await shot('vorschau0');
  ok((await page.locator('.pvd .sl-el.wait').count()) === 1, 'Element wartet auf den Klick');
  await page.keyboard.press('ArrowRight');
  await shot('vorschau1');
  ok((await page.locator('.pvd .sl-el.wait').count()) === 0, 'Element erscheint');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
});
await step('Text einfügen', async () => {
  await page.focus('.se-wrap');
  await J(() => {
    const ev = new Event('paste', { bubbles: true, cancelable: true }),
      dt = new DataTransfer();
    dt.setData('text/html', '<table><tr><td>A</td><td>B</td></tr><tr><td>1</td><td>2</td></tr></table>');
    Object.defineProperty(ev, 'clipboardData', { value: dt });
    SEd.wrap.dispatchEvent(ev);
  });
  await page.waitForTimeout(100);
  const e = await els();
  ok(e[e.length - 1].t === 'table' && e[e.length - 1].rows[1][1] === '2', 'Tabelle aus Word oder Excel einfügen');
  await page.locator('.se-note .rt-ed').fill('Notiz zur Folie');
  ok((await J(() => SEd.sl().note)) === 'Notiz zur Folie', 'Notiz');
  await page.keyboard.press('Escape');
  await page.locator('.slide-ed').click({ position: { x: 5, y: 5 } });
  await page.locator('.se-insp .sw button').nth(4).click();
  ok((await J(() => SEd.sl().bg)) === '#1d3f72', 'Hintergrund');
  await shot('dunkel');
});
await page.click('.se-top button:has-text("Zurück")');
await page.waitForSelector('.ed-form');
await shot('zurueck');
ok(
  (await page.locator('.strip-i').count()) === 3,
  'Folienstreifen aktualisiert',
  await page.locator('.strip-i').count()
);
console.log(bad ? `${bad} FEHLER` : 'ALLES OK', 'Konsole:', errs.length);
await ctx.close();
