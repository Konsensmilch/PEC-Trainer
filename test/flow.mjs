/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Wechsel zwischen Editor und Spiel, Fortsetzen nach Neuladen, Einstellungen, Hilfe, Spiegelmodus */
import fs from 'fs';
import { launch, FALL, ordner } from './lib.mjs';
const which = process.argv[2] || 'chromium',
  theme = process.argv[3] || 'light',
  SH = ordner(`flow-${which}-${theme}`);
const { ctx, page, errs } = await launch(which);
let n = 0,
  bad = 0;
const ok = (c, t, x) => {
  if (!c) bad++;
  console.log(c ? 'ok  ' : 'FEHLER', t, c || x === undefined ? '' : JSON.stringify(x));
};
page.on('dialog', d => d.accept());
const shot = async name => {
  n++;
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${SH}/${String(n).padStart(2, '0')}-${name}.png` });
};
const J = (f, a) => page.evaluate(f, a),
  step = async (t, f) => {
    try {
      await f();
    } catch (e) {
      bad++;
      console.log('FEHLER in', t, e.message.split('\n').slice(0, 3).join(' | '));
      await shot('fehler');
    }
  };
const b64 = fs.readFileSync(FALL).toString('base64');
const prep = () =>
  J(t => {
    S.theme = t;
    S.sound = false;
    saveS();
    applyTheme();
  }, theme);
const load = mode =>
  J(
    ([b, m]) => {
      const s = atob(b),
        u = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      openFor(m, { file: new File([u], 'PEC-Testfall.pec'), handle: null });
    },
    [b64, mode]
  );
await prep();
await shot('start');
await step('Einstellungen', async () => {
  await page.click('text=Einstellungen');
  await page.waitForSelector('dialog .settings, .settings');
  await shot('einst-oben');
  await J(() => {
    const s = document.querySelector('#set-buzzer');
    s.scrollIntoView();
  });
  await shot('einst-buzzer');
  await J(() => document.querySelector('#set-ai').scrollIntoView());
  await shot('einst-ki');
  await page.click('button:has-text("Fertig")');
});
await step('Buzzer anlernen', async () => {
  await page.click('text=Einstellungen');
  await page.locator('.keysset .btn').nth(0).click();
  await page.keyboard.press('q');
  await page.waitForTimeout(100);
  ok(
    /Q/i.test(await page.locator('.keysset .btn').nth(0).textContent()),
    'Taste Q angelernt',
    await page.locator('.keysset .btn').nth(0).textContent()
  );
  await page.click('button:has-text("Auf 1 bis 6 zurücksetzen")');
  ok(/1/.test(await page.locator('.keysset .btn').nth(0).textContent()), 'Zurückgesetzt');
  await page.click('button:has-text("Fertig")');
});
await step('Hilfe', async () => {
  await page.click('button:has-text("Hilfe")');
  await page.waitForTimeout(200);
  await shot('hilfe-1');
  await J(() => {
    const d = document.querySelector('dialog[open]');
    const s = [...d.querySelectorAll('*')].find(
      e => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY)
    );
    (s || d).scrollTo(0, 99999);
  });
  await shot('hilfe-2');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  ok(!(await page.locator('dialog[open]').count()), 'Esc schließt');
});
await step('Neuer Fall', async () => {
  await page.click('text=Neuer Fall');
  await shot('vorlagen');
  await page.click('button:has-text("Fall anlegen")');
  await page.waitForSelector('.ed');
  await shot('editor');
});
await step('Editor → Spiel → Editor', async () => {
  await page.click('.bar button:has-text("Spielen")');
  await page.waitForSelector('.gm');
  await shot('vorlage-spielen');
  await page.locator('.mlist button', { hasText: 'Klinischer Fall' }).click();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.fill('.tl input', 'crp');
  await page.keyboard.press('Enter');
  await page.locator('.gm-act .big.primary').click();
  const a = await J(() => [P.st.ph, P.st.shown, P.teams[0].score]);
  await shot('vorlage-crp');
  await page.click('.bar button:has-text("Bearbeiten")');
  await page.waitForSelector('.ed');
  ok(
    await J(() => ED.page === 'klinik' && ED.tab === 'befunde' && ED.sel.item === P.st.shown),
    'Editor springt zum gezeigten Befund'
  );
  await shot('editor-am-befund');
  await page.click('.bar button:has-text("Spielen")');
  await page.waitForSelector('.gm');
  const b = await J(() => [P.st && P.st.ph, P.st && P.st.shown, P.teams[0].score]);
  ok(JSON.stringify(a) === JSON.stringify(b), 'Spielstand nach Wechsel unverändert', [a, b]);
});
await step('Fortsetzen nach Neuladen', async () => {
  await load('play');
  const dlg = page.locator('dialog[open] button:has-text("Verwerfen")');
  if (await dlg.count()) await dlg.click();
});
await page.waitForTimeout(600);
{
  const d = page.locator('dialog[open] button:has-text("Verwerfen")');
  if (await d.count()) await d.click();
}
await step('Testfall laden', async () => {
  await page.waitForFunction(() => C && C.meta.title === 'Testfall 1' && document.querySelector('.gm'), null, {
    timeout: 15000
  });
  await page.locator('.mlist button', { hasText: 'Blickdiagnosen' }).click();
  await page.keyboard.press('Enter');
  await page.keyboard.press('2');
  await page.keyboard.press('r');
  const a = await J(() => [P.st.ph, P.st.i, P.teams.map(t => t.score)]);
  await page.waitForTimeout(900);
  await page.reload();
  await page.waitForSelector('.three');
  await page.waitForSelector('.res');
  await shot('start-fortsetzen');
  await page.click('.res button:has-text("Fortsetzen")');
  await page.waitForSelector('.gm');
  const b = await J(() => [P.st.ph, P.st.i, P.teams.map(t => t.score)]);
  ok(JSON.stringify(a) === JSON.stringify(b), 'Spielstand nach Neuladen wieder da', [a, b]);
  ok(await J(() => C.modes.blick.items[0].media.every(m => Med.has(m))), 'Bilder nach Neuladen da');
  await shot('fortgesetzt');
});
await step('Spiegelmodus', async () => {
  await page.locator('.bar button', { hasText: 'Übersicht' }).click();
  await J(() => {
    S.mirror = true;
    saveS();
    buildGM();
    GM.treeKey = '';
    paint();
  });
  await shot('spiegel-menu');
  await page.locator('.pv .mode', { hasText: 'Klinischer Fall' }).click();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await shot('spiegel-zug');
  const leak = async t =>
      J(x => {
        const s = document.querySelector('.gm').innerText.toLowerCase();
        return x.filter(w => s.includes(w.toLowerCase()));
      }, t),
    sol = await J(() => curCase().solutions.map(s => s.text || s.name || s)).catch(() => ['Addison', 'Hashimoto']);
  ok(
    !(await leak(['Addison', 'Hashimoto'])).length,
    'Keine Lösung im Spiegelmodus',
    await leak(['Addison', 'Hashimoto'])
  );
  ok(
    await J(() => !document.querySelector('.gm .tl-i.ab') && !document.querySelector('.gm .tl .dot')),
    'Keine Markierung auffälliger Befunde'
  );
  await page.fill('.tl input', 'serum');
  await page.keyboard.press('Enter');
  await shot('spiegel-gewaehlt');
  await page.locator('.gm-act .big.primary').click();
  await shot('spiegel-befund');
  ok(!(await leak(['Addison', 'Hashimoto'])).length, 'Auch nach dem Befund keine Lösung');
  await page.keyboard.press('Enter');
  await page.keyboard.press('d');
  await shot('spiegel-diagnose');
  ok(!/Diagnosen/.test(await J(() => document.querySelector('.gm').innerText)), 'Kein Hinweis auf mehrere Diagnosen');
  await page.locator('.gm-act .big', { hasText: 'Teilweise' }).click();
  await shot('spiegel-teilweise');
  console.log(
    '     Knöpfe:',
    await J(() => [...document.querySelectorAll('.gm-act button')].map(b => b.innerText.replace(/\s+/g, ' ')))
  );
});
await step('Punkte nicht unter 0', async () => {
  await J(() => {
    S.mirror = false;
    S.minZero = true;
    saveS();
    buildGM();
    GM.treeKey = '';
    paint();
    award(0, -9999, 'Test');
    paint();
  });
  ok((await J(() => P.teams[0].score)) === 0, 'Untergrenze 0');
  await J(() => {
    S.minZero = false;
    saveS();
  });
});
await step('Klick genau beim Neuzeichnen', async () => {
  /* Maustaste unten, die App zeichnet neu, Maustaste oben: Der Klick darf nicht verloren gehen */
  const klick = async (...b) => {
    const r = await page
      .locator(...b)
      .first()
      .boundingBox();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await page.mouse.down();
    await J(() => paint());
    await page.mouse.up();
  };
  await J(() => leaveMode());
  await klick('.cards .sc');
  ok((await page.locator('dialog[open]').count()) === 1, 'Teamkarte reagiert');
  await page.keyboard.press('Escape');
  await klick('.tools button[title="Radiergummi"]');
  ok((await J(() => Ink.tool)) === 'erase', 'Werkzeug reagiert');
  await klick('.tools button[title="Radiergummi"]');
  await klick('.bar button[title^="Beamer verdunkeln"]');
  ok(await J(() => P.blank), 'Kopfzeile reagiert');
  await klick('.bar button[title^="Beamer wieder"]');
  await page.locator('.mlist button', { hasText: 'Differentialdiagnosen' }).click();
  await klick('.gm-act .big.primary');
  ok((await J(() => P.st.ph)) === 'img', 'Hauptknopf reagiert');
  await page.click('.bar button[title^="Letzten Schritt"]');
  const a = await J(() => P.st.ph);
  await page.keyboard.press('Enter');
  ok(a === 'ready' && (await J(() => P.st.ph)) === 'img', 'Eingabetaste wiederholt nicht den letzten Mausklick');
});
await step('Zurücknehmen nach einer Punktekorrektur', async () => {
  const blatt = (k, v) => page.getByLabel(k, { exact: true }).fill(v);
  await J(() => {
    while (P.st.ph !== 'stop') act(() => MODE.dd.step());
  });
  const t = await J(() => P.teams[0].name);
  await blatt(`${t}, Bild 1`, '5');
  await J(() => {
    act(() => award(0, 10, 'Test'));
    undo();
  });
  await blatt(`${t}, Bild 2`, '5');
  ok((await J(() => MODE.dd.sum(0))) === 10, 'Blattpunkte landen im aktuellen Spielstand', await J(() => P.st.marks));
  await J(() => {
    leaveMode();
    act(() => award(0, 10, 'Test'));
    undo();
  });
  await page.getByLabel('Name von Team 1').fill('Die Viren');
  ok(
    (await page.locator('.cards .nm').first().textContent()) === 'Die Viren',
    'Teamname landet im aktuellen Spielstand',
    await J(() => P.teams[0].name)
  );
});
await step('Beamer-Fenster schließen und neu laden', async () => {
  await J(() => leaveMode());
  const auf = async () => {
      const [w] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }), page.click('text=Beamer öffnen')]);
      await w.waitForSelector('.stage');
      return w;
    },
    ruhig = () => J(() => !document.querySelector('.toast.err')),
    knopf = page.getByRole('button', { name: 'Beamer öffnen' });
  let w = await auf();
  await w.close();
  await knopf.waitFor({ timeout: 4000 });
  await page.waitForTimeout(400);
  ok(await ruhig(), 'Beamer-Fenster geschlossen, keine Fehlermeldung');
  w = await auf();
  await w.evaluate(() => location.reload()).catch(() => {});
  await knopf.waitFor({ timeout: 4000 });
  ok(await ruhig(), 'Beamer-Fenster versehentlich neu geladen, „Beamer öffnen“ ist wieder da');
  w = await auf();
  ok((await w.locator('.stage').count()) === 1, 'Danach zeigt ein neues Fenster wieder das Spiel');
  await w.close();
  await knopf.waitFor({ timeout: 4000 });
});
await step('Entwurf nach Absturz', async () => {
  await J(() => {
    P.st = null;
  });
  await page.click('.bar button:has-text("Bearbeiten")');
  await page.waitForSelector('.ed');
  await J(() => {
    C.meta.title = 'Geänderter Titel';
    F.dirty = true;
    saveDraft();
  });
  await page.waitForTimeout(2600);
  await page.reload();
  await page.waitForSelector('.three');
  await page.waitForSelector('.res:has-text("Entwurf")');
  await shot('start-entwurf');
  await page.click('.res button:has-text("Weiter bearbeiten")');
  await page.waitForSelector('.ed');
  ok(
    await J(() => C.meta.title === 'Geänderter Titel' && Object.keys(C.media).every(m => Med.has(m))),
    'Entwurf samt Bildern wiederhergestellt'
  );
});
console.log('Fehlgeschlagen:', bad, 'Konsolenfehler:', errs.length, errs.slice(0, 5));
await ctx.close();
