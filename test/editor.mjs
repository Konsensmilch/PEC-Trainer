/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Editor: neuer Fall, alle Seiten, Bilder, Speichern, Entwurf wiederherstellen */
import fs from 'fs';
import { launch, APP_URL, ordner, pfad } from './lib.mjs';
const which = process.argv[2] || 'chromium',
  theme = process.argv[3] || 'light',
  SH = ordner(`editor-${which}-${theme}`);
const { ctx, page, errs } = await launch(which, which === 'chromium' ? { viewport: { width: 1440, height: 860 } } : {});
let bad = 0,
  n = 0;
const ok = (c, t, x) => {
  if (!c) bad++;
  console.log(c ? 'ok  ' : 'FEHLER', t, c || x === undefined ? '' : JSON.stringify(x).slice(0, 300));
};
const shot = async nm => {
  n++;
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${SH}/${String(n).padStart(2, '0')}-${nm}.png` });
};
const J = f => page.evaluate(f),
  png = fs.readFileSync(pfad('assets/bilder/t_em.jpg')),
  MODK = process.platform === 'darwin' ? 'Meta' : 'Control';
const step = async (t, f) => {
  try {
    await f();
  } catch (e) {
    bad++;
    console.log('FEHLER', t, e.message.split('\n').slice(0, 3).join(' | '));
    await shot('fehler-' + n);
  }
};
await page.evaluate(t => {
  S.theme = t;
  saveS();
  applyTheme();
}, theme);
// --- Neuer Fall
await step('Neuer Fall', async () => {
  await page.click('text=Neuer Fall');
  await shot('vorlagen');
  await page.click('.dlg button.primary, dialog button.primary');
  await page.waitForSelector('.ed');
  await shot('neu');
  const c = await J(() => [
    C.modes.blick.items.length,
    C.modes.blick.items.every(x => x.solution && x.text && x.slides.length),
    C.modes.dd.sets.length,
    C.modes.mc.columns.length,
    C.modes.klinik.cases.length
  ]);
  ok(
    c[0] === 3 && c[1] && c[2] === 1 && c[3] === 5 && c[4] === 1,
    'Vorlage: 3 Blickdiagnosen mit Erklärung und Folie, DD, MC, Klinik',
    c
  );
});
const clip = async t => {
  await page.evaluate(t => {
    const a = document.activeElement,
      x = document.createElement('textarea');
    x.value = t;
    document.body.append(x);
    x.select();
    document.execCommand('copy');
    x.remove();
    a.focus();
  }, t);
  await page.keyboard.press(MODK + '+V');
  await page.waitForTimeout(150);
};
const F = l =>
  page
    .locator('.field', { has: page.locator(`label:text-is("${l}"), .lbl:text-is("${l}")`) })
    .locator('input,textarea,.rt-ed')
    .first();
await step('Meta', async () => {
  await F('Titel').fill('Mein Testfall');
  await F('Erstellt von').fill('Alex');
  await page.waitForTimeout(600);
  ok((await J(() => C.meta.title)) === 'Mein Testfall', 'Titel übernommen');
  ok((await page.textContent('.bar .ttl')).includes('Mein Testfall'), 'Titel in der Leiste');
  await page.click('.bar [title^="Rückgängig"]');
  ok(await J(() => (C.meta.title === 'Mein Testfall' ? C.meta.author !== 'Alex' : true)), 'Rückgängig wirkt');
  while (await page.locator('.bar [title^="Wiederholen"]').isEnabled()) await page.click('.bar [title^="Wiederholen"]');
  ok((await J(() => C.meta.author)) === 'Alex', 'Wiederholen wirkt');
});
await step('Blick', async () => {
  await page.click('.nv:has-text("Blickdiagnosen")');
  await shot('blick');
  await F('Lösung').fill('Testlösung');
  ok((await J(() => C.modes.blick.items[0].solution)) === 'Testlösung', 'Lösung geändert');
  await page.click('.lh button');
  ok((await J(() => C.modes.blick.items.length)) === 4, 'Neues Bild angelegt');
  await shot('blick-leer');
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('.mf-add')]);
  await fc.setFiles({ name: 'haut.jpg', mimeType: 'image/jpeg', buffer: png });
  await page.waitForSelector('.mf-pic img');
  ok((await J(() => C.modes.blick.items[1].media.length)) === 1, 'Bild eingefügt');
  await shot('blick-bild');
  await page.focus('.srt-i.cur');
  await page.keyboard.press('Alt+ArrowDown');
  ok(
    await J(() => C.modes.blick.items[2].media.length === 1 && !C.modes.blick.items[2].solution),
    'Umsortieren mit Alt+Pfeil'
  );
  await page.click('button:has-text("Duplizieren")');
  ok((await J(() => C.modes.blick.items.length)) === 5, 'Duplizieren');
  await page.click('.ph button:has-text("Entfernen")');
  await page.click('dialog button.danger, .dlg button.danger');
  ok((await J(() => C.modes.blick.items.length)) === 4, 'Entfernen');
  await page.click('.bar [title^="Rückgängig"]');
  ok((await J(() => C.modes.blick.items.length)) === 5, 'Entfernen rückgängig');
  await page.locator('.srt-i').nth(1).dragTo(page.locator('.srt-i').nth(3));
  ok((await J(() => C.modes.blick.items.length)) === 5, 'Ziehen in der Liste');
  await page.evaluate(b => {
    const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)),
      dt = new DataTransfer();
    dt.items.add(new File([u], 'einf.jpg', { type: 'image/jpeg' }));
    document.querySelector('.mf').focus();
    const ev = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'clipboardData', { value: dt });
    document.querySelector('.mf').dispatchEvent(ev);
  }, png.toString('base64'));
  await page.waitForTimeout(700);
  ok(await J(() => C.modes.blick.items.some(x => x.media.length > 1)), 'Bild aus der Zwischenablage');
});
await step('Text', async () => {
  const e = F('Kurze Erklärung');
  await e.click();
  await page.keyboard.press(MODK + '+A');
  await page.keyboard.type('Eins zwei');
  await page.keyboard.press(MODK + '+A');
  await page.click('.rt:focus-within .rt-bar [title="Fett"]');
  await page.waitForTimeout(100);
  const t = await J(() => C.modes.blick.items.find(x => x.id === ED.sel.blick).text);
  ok(/<(b|strong)>/.test(t), 'Fett im Textfeld', t);
  await shot('text-leiste');
  await page.keyboard.press('End');
  await page.click('.rt:focus-within details.pop summary');
  await shot('sonderzeichen');
  await page.click('.chars button:has-text("≥")');
  ok((await J(() => C.modes.blick.items.find(x => x.id === ED.sel.blick).text)).includes('≥'), 'Sonderzeichen');
});
await step('DD', async () => {
  await page.click('.nv:has-text("Differentialdiagnosen")');
  await shot('dd');
  await page.locator('.rt-ed').nth(1).fill('Neuer Befund');
  ok(await J(() => C.modes.dd.sets[0].images.some(i => i.finding === 'Neuer Befund')), 'Befund am Bild');
  const a = await J(() => C.modes.dd.sets[0].images.length);
  await page.click('button:has-text("Bild hinzufügen")');
  ok((await J(() => C.modes.dd.sets[0].images.length)) === a + 1, 'Bild hinzugefügt');
  await page.locator('.ed-main').evaluate(e => e.scrollTo(0, 99999));
  await shot('dd-unten');
});
await step('MC', async () => {
  await page.click('.nv:has-text("Multiple")');
  await page.locator('.mcq').nth(9).click();
  await F('Frage').fill('Welche Aussage stimmt?');
  await page.locator('.mc-o .rt-ed').first().click();
  await clip('A) Alpha\nB) Beta\nC) Gamma\nD) Delta\nE) Epsilon');
  await page.locator('.mc-o input[type=radio]').nth(2).check();
  const q = await J(() => mcAll(C)[9]);
  ok(
    q.options.join() === 'Alpha,Beta,Gamma,Delta,Epsilon' && q.correct === 2,
    'Fünf Antworten auf einmal eingefügt',
    q
  );
  ok((await page.locator('.mcq.cur.full').count()) === 1, 'Tafelfeld vollständig');
  await page.locator('.ed-main').evaluate(e => e.scrollTo(0, 99999));
  await shot('mc-form');
  await page.click('button:has-text("Nächste Frage")');
  await page.waitForTimeout(150);
  ok((await J(() => mcAll(C).findIndex(x => x.id === ED.sel.mc))) === 10, 'Nächste Frage');
});
await step('Klinik', async () => {
  await page.click('.nv:has-text("Klinischer Fall")');
  const hb0 = await J(() => {
    const p = C.modes.klinik.cases[0].params;
    return Object.keys(p)
      .filter(k => /^hb$/i.test(k))
      .map(k => [p[k].v, p[k].lo, p[k].hi]);
  });
  await page
    .locator('.seg button:has-text("männlich"), .seg button:has-text("weiblich")')
    .locator('xpath=self::*[not(@aria-pressed="true") and not(@aria-checked="true")]')
    .first()
    .click();
  const hb1 = await J(() => {
    const p = C.modes.klinik.cases[0].params;
    return Object.keys(p)
      .filter(k => /^hb$/i.test(k))
      .map(k => [p[k].v, p[k].lo, p[k].hi]);
  });
  ok(JSON.stringify(hb0) !== JSON.stringify(hb1), 'Hb-Norm folgt dem Geschlecht', [hb0, hb1]);
  await shot('klinik-fall');
  await page.click('.seg button:has-text("Befunde")');
  await page.fill('.tl input', 'blutbild');
  await shot('klinik-suche');
  await page.locator('.tl-i:visible').first().click();
  await shot('klinik-labor');
  await page.locator('.lab-ed .v').first().fill('3,1');
  ok((await page.locator('.lab-ed tr.ab').count()) >= 1, 'Laborwert außerhalb der Norm markiert');
  await shot('klinik-labor-ab');
  ok((await page.locator('.tl-i.sel.ab').count()) === 1, 'In der Liste als auffällig markiert');
  await page.fill('.tl input', '');
  await page.click('.seg button:has-text("Auffällig")');
  await shot('klinik-auffaellig');
  ok((await page.locator('.tl-i:visible').count()) >= 1, 'Filter Auffällig');
  await page.click('.kf-f .seg button:has-text("Alle")');
  await page.click('button:has-text("Eigene Untersuchung")');
  await page.fill('.dlg input[type=text], dialog input[type=text]', 'Sondertest');
  await shot('eigene');
  await page.click('dialog button.primary, .dlg button.primary');
  ok(await J(() => JSON.stringify(C.modes.klinik.cases[0].tree).includes('Sondertest')), 'Eigene Untersuchung');
  await shot('klinik-eigene');
  await page.click('.seg button:has-text("Preise")');
  await shot('klinik-preise');
});
await step('Regeln', async () => {
  await page.click('.nv:has-text("Regeln")');
  await page.locator('.rl:has-text("Bild sichtbar") input').fill('45');
  ok((await J(() => rules().blick.time)) === 45, 'Regel geändert');
  await shot('regeln');
  await page.click('button:has-text("Auf Contest-Regeln")');
  ok((await J(() => rules().blick.time)) === 30, 'Regeln zurückgesetzt');
  await page.click('.nv:has-text("Bildnachweise")');
  await shot('bilder');
  await page.locator('.tpic').first().click();
  await shot('bild-info');
  await page.keyboard.press('Escape');
  await page.click('.nv:has-text("Prüfen")');
  await shot('pruefen');
});
await step('Entwurf', async () => {
  await page.waitForTimeout(2200);
  page.once('dialog', d => d.accept());
  await page.goto(APP_URL);
  await page.waitForSelector('.three');
  await page.waitForSelector('.res');
  await shot('entwurf');
  ok((await page.textContent('.res')).includes('Mein Testfall'), 'Entwurf nach Absturz angeboten');
  await page.click('text=Neuer Fall');
  ok((await page.locator('text=Entwurf verwerfen?').count()) === 1, 'Warnung vor dem Verwerfen des Entwurfs');
  await page.keyboard.press('Escape');
  await page.click('.res button:has-text("Weiter bearbeiten")');
  await page.waitForSelector('.ed');
  ok(
    await J(
      () =>
        C.meta.title === 'Mein Testfall' &&
        C.modes.blick.items.length === 5 &&
        C.modes.blick.items.flatMap(x => x.media).every(m => Med.has(m))
    ),
    'Entwurf samt Bildern wiederhergestellt'
  );
});
await step('Speichern', async () => {
  await page.evaluate(() => {
    window.__b = null;
    const mk = () => ({
      kind: 'file',
      name: 'Mein Testfall.pec',
      queryPermission: async () => 'granted',
      requestPermission: async () => 'granted',
      createWritable: async () => ({
        write: async b => {
          window.__b = b;
        },
        close: async () => {}
      })
    });
    if ('showSaveFilePicker' in window) window.showSaveFilePicker = async () => mk();
    else {
      const o = download;
    }
  });
  let dl = null;
  const w = which === 'chromium' ? null : page.waitForEvent('download');
  await page.keyboard.press(MODK + '+S');
  if (w) {
    dl = await w;
    const p = `${SH}/gespeichert.pec`;
    await dl.saveAs(p);
    ok(fs.statSync(p).size > 1000 && /\.pec$/.test(dl.suggestedFilename()), 'Download ' + dl.suggestedFilename());
    globalThis.saved = fs.readFileSync(p).toString('base64');
  } else {
    await page.waitForFunction(() => window.__b);
    globalThis.saved = await J(async () => {
      const u = new Uint8Array(await window.__b.arrayBuffer());
      let s = '';
      for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
      return btoa(s);
    });
    ok(saved.length > 1000, 'Mit Strg+S in die Datei gespeichert');
  }
  await page.waitForTimeout(200);
  ok(!(await page.textContent('.bar .ttl')).includes('nicht gespeichert'), 'Status gespeichert');
  const same = await page.evaluate(async b => {
    const a = JSON.stringify({ ...C, media: 0 }),
      u = Uint8Array.from(atob(b), c => c.charCodeAt(0)),
      r = await readPec(new File([u], 'x.pec'));
    return [a === JSON.stringify({ ...r.c, media: 0 }), r.blobs.size, r.warn];
  }, saved);
  ok(same[0] && same[1] > 3 && !same[2].length, 'Datei wieder gelesen, Inhalt identisch', same);
});
console.log(bad ? `${bad} FEHLER` : 'ALLES OK', 'Konsole:', errs.length);
await ctx.close();
