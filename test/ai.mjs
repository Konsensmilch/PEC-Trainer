/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* KI-Hilfe mit nachgestelltem Anbieter, es geht nichts ins Netz */
import { launch, ordner } from './lib.mjs';
const which = process.argv[2] || 'chromium',
  theme = process.argv[3] || 'light',
  out = ordner(`ai-${which}-${theme}`);
const { ctx, page, errs } = await launch(
  which,
  which === 'chromium' ? { headless: true, args: [], viewport: { width: 1440, height: 860 } } : {}
);
let bad = 0,
  nr = 0;
const ok = (c, t, x = '') => {
    console.log(c ? 'ok' : 'FEHLER', t, c ? '' : x);
    if (!c) bad++;
  },
  shot = async n => page.screenshot({ path: `${out}/${String(++nr).padStart(2, '0')}-${n}.png` }),
  J = (f, a) => page.evaluate(f, a);
await J(t => {
  S.theme = t;
  saveS();
  document.documentElement.dataset.theme = t;
}, theme);
/* Nachgestellter Anbieter: merkt sich alles, was er bekommt */
const seen = [];
let mode = 'gut';
const answer = body => {
  const u = body.messages[1].content,
    L = JSON.parse(
      u
        .slice(u.search(/(Lücken|Untersuchungen):\n/))
        .replace(/^[^\n]*\n/, '')
        .split('\n\nAntworte ausschließlich')[0]
    ),
    pr = /Untersuchungen:\n/.test(u),
    mc = /"options"/.test(u),
    fo = /"points"/.test(u),
    bf = /"state" ist/.test(u);
  if (pr)
    return {
      items: L.filter(x => /Elektrolyte|ACTH-Kurztest/.test(x.name)).map(x => ({
        id: x.id,
        status: 'ok',
        state: 'befund',
        text: 'Hyponatriämie und **Hyperkaliämie**',
        values: Object.fromEntries(
          (x.laborwerte || [])
            .filter(q => /Natrium|Kalium/.test(q.name))
            .map(q => [q.id, /Natrium/.test(q.name) ? 124 : '6.1'])
        )
      }))
    };
  return {
    items: L.map((x, i) =>
      mode === 'gut' && !x.ergaenzung && (i === 1 || /Auflösung/.test(x.aufgabe || ''))
        ? { id: x.id, status: 'zu_wenig_info', missing: 'Es fehlt, ob die Person Medikamente nimmt.' }
        : mc
          ? {
              id: x.id,
              status: 'ok',
              question: x.frage || 'Neue Frage?',
              options: (x.antworten || [null, null, null, null, null]).map((o, k) => o || 'Ergänzt ' + k),
              correct: x.richtig || 'C',
              explanation: 'Weil es so ist.'
            }
          : fo
            ? {
                id: x.id,
                status: 'ok',
                title: 'Folie ' + x.thema,
                points: ['Erstens **wichtig**', 'Zweitens', '<img src=x onerror=alert(1)>Drittens']
              }
            : bf
              ? {
                  id: x.id,
                  status: 'ok',
                  state: i % 3 ? 'normal' : 'befund',
                  text: i % 3 ? '' : 'Unauffällig bis auf <b>etwas</b>',
                  values: {}
                }
              : {
                  id: x.id,
                  status: 'ok',
                  text: x.ergaenzung
                    ? 'Mit Ergänzung: ' + x.ergaenzung
                    : 'Text der KI zu ' + (x.aufgabe || '').slice(0, 30)
                }
    )
  };
};
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'content-type': 'application/json'
};
await ctx.route(/api\.openai\.com/, async r => {
  const q = r.request(),
    u = q.url();
  if (q.method() === 'OPTIONS')
    return r.fulfill({
      status: 204,
      headers: { ...cors, 'access-control-allow-headers': 'authorization,content-type' }
    });
  const key = q.headers().authorization;
  if (key !== 'Bearer sk-richtig')
    return r.fulfill({
      status: 401,
      headers: cors,
      body: JSON.stringify({ error: { message: 'Incorrect API key provided' } })
    });
  if (/\/models$/.test(u))
    return r.fulfill({
      status: 200,
      headers: cors,
      body: JSON.stringify({
        data: [
          { id: 'gpt-4o', created: 1 },
          { id: 'gpt-5.5', created: 9 },
          { id: 'gpt-5.5-mini', created: 8 },
          { id: 'text-embedding-3', created: 3 },
          { id: 'gpt-image-1', created: 7 }
        ]
      })
    });
  const b = JSON.parse(q.postData());
  seen.push(b);
  if (mode === 'langsam') {
    await new Promise(z => setTimeout(z, 4000));
  }
  if (mode === 'kaputt')
    return r
      .fulfill({
        status: 200,
        headers: cors,
        body: JSON.stringify({ choices: [{ message: { content: 'Leider nein.' } }] })
      })
      .catch(() => {});
  return r
    .fulfill({
      status: 200,
      headers: cors,
      body: JSON.stringify({
        choices: [{ finish_reason: 'stop', message: { content: '```json\n' + JSON.stringify(answer(b)) + '\n```' } }]
      })
    })
    .catch(() => {});
});
/* Ein Fall mit Lücken */
await page.getByRole('button', { name: /Neuer Fall/ }).click();
await page.waitForTimeout(250);
await page
  .getByRole('radio', { name: /Kompletter Fall/ })
  .check()
  .catch(() => {});
await page.getByRole('button', { name: 'Fall anlegen' }).click();
await page.waitForSelector('.ed-nav, .edn, nav');
await page.waitForTimeout(300);
await J(() => {
  const kc = C.modes.klinik.cases[0];
  kc.patient.name = 'Frau B. Raum';
  kc.patient.age = 66;
  kc.patient.sex = 'w';
  kc.diagnoses[0].name = 'Morbus Addison';
  kc.vignette.text = 'Frau B. Raum, 66 Jahre, ist seit Wochen müde und hat 9 kg abgenommen.';
  C.meta.title = 'KI-Test';
  touch(true);
  renderEd(true);
});
await page.getByRole('button', { name: 'KI-Hilfe' }).click();
await page.waitForSelector('.ai');
await page.waitForTimeout(250);
await shot('start');
ok(await page.locator('.ai-foot .btn.primary').isDisabled(), 'Ohne Zugang gesperrt');
await page.locator('.ai-set input[type=password]').fill('sk-falsch');
await page.getByRole('button', { name: 'Verbinden' }).click();
await page.waitForFunction(() => /Schlüssel wird nicht/.test($('.ai-set').textContent));
ok(true, 'Falscher Schlüssel gemeldet');
await shot('falscher-schluessel');
await page.locator('.ai-set input[type=password]').fill('sk-richtig');
await page.getByRole('button', { name: 'Verbinden' }).click();
await page.waitForFunction(() => /Verbunden/.test($('.ai-set').textContent));
ok((await J(() => S.aiModel.openai)) === 'gpt-5.5', 'Modell gewählt', await J(() => S.aiModel.openai));
await shot('verbunden');
ok(
  await J(() => !JSON.stringify(localStorage).includes('sk-richtig')),
  'Schlüssel nicht gespeichert, solange nicht gewünscht'
);
const groups = await J(() =>
  $$('.ai-g').map(g => g.querySelector('b').textContent + ' ' + g.querySelector('small').textContent)
);
console.log(groups);
await page
  .locator('.ai-acc')
  .first()
  .evaluate(e => {
    e.open = false;
  });
await page.locator('.ai-acc summary', { hasText: 'Genau ansehen' }).click();
await page.waitForTimeout(150);
const pre = await page.locator('.ai-acc pre').textContent();
ok(/Morbus Addison/.test(pre) && /Regeln:/.test(pre), 'Vorschau zeigt den gesendeten Text');
await shot('vorschau');
await page.locator('.ai-acc summary', { hasText: 'Genau ansehen' }).click();
const go = page.locator('.ai-foot .btn.primary');
console.log(await go.textContent());
await go.click();
await page.waitForSelector('.ai-r', { timeout: 15000 });
await page.waitForTimeout(200);
await shot('vorschlaege');
ok(
  seen.every(b => b.store === false && b.response_format),
  'Anfrage ohne Speichern beim Anbieter'
);
ok(
  seen.every(b => !/data:image|blob:|iVBOR/.test(JSON.stringify(b))),
  'Keine Bilddaten gesendet'
);
console.log(
  'Anfragen',
  seen.length,
  'Zeichen',
  seen.map(b => JSON.stringify(b).length)
);
const st = await J(() => ({ ok: $$('.ai-r').length, no: $$('.ai-n').length }));
console.log(st);
ok(st.no >= 1, 'Zu wenig Information gemeldet');
await page.locator('.ai-no').scrollIntoViewIfNeeded();
await shot('zu-wenig-info');
await page.locator('.ai-n input').first().fill('Nimmt keine Medikamente');
mode = 'alles';
await page.getByRole('button', { name: 'Diese Stellen erneut anfragen' }).click();
await page.waitForFunction(n => $$('.ai-r').length > n, st.ok, { timeout: 15000 });
ok((await page.locator('.ai-n').count()) === 0, 'Nach Ergänzung beantwortet');
ok(
  /Nimmt keine Medikamente/.test(JSON.stringify(seen.at(-1))) ||
    seen.some(b => /Nimmt keine Medikamente/.test(JSON.stringify(b))),
  'Ergänzung mitgesendet'
);
await page.locator('.ai-r').first().scrollIntoViewIfNeeded();
const vor = await J(() => JSON.stringify(C));
const n0 = await page.locator('.ai-r').count();
await page.locator('.ai-r .ai-t input').first().uncheck();
await shot('abgewaehlt');
await go.click();
await page.waitForSelector('.ai', { state: 'detached' });
await page.waitForTimeout(300);
await shot('uebernommen');
const nach = await J(() => {
  const kc = C.modes.klinik.cases[0],
    P = Object.values(kc.params),
    na = P.find(p => p.n === 'Natrium'),
    k = P.find(p => p.n === 'Kalium');
  return {
    same: null,
    na: na && na.v,
    k: k && k.v,
    el: (() => {
      let r = null;
      walkTree(kc.tree, n => {
        if (n.label === 'Elektrolyte') r = [findingOf(kc, n.id).state, findingOf(kc, n.id).text];
      });
      return r;
    })()
  };
});
console.log(nach);
ok(nach.na === '124' && nach.k === '6,1', 'Laborwerte übernommen, mit Komma', JSON.stringify(nach));
ok(
  nach.el && nach.el[0] === 'befund' && /<b>Hyperkaliämie<\/b>/.test(nach.el[1]),
  'Befund übernommen, Fettdruck erhalten'
);
ok(await J(v => JSON.stringify(C) !== v, vor), 'Fall geändert');
await page.keyboard.press(process.platform === 'darwin' ? 'Meta+z' : 'Control+z');
await page.waitForTimeout(250);
ok(
  await J(v => {
    const a = JSON.parse(v),
      b = clone(C);
    delete a.meta.modified;
    delete b.meta.modified;
    return JSON.stringify(a) === JSON.stringify(b);
  }, vor),
  'Rückgängig stellt alles wieder her'
);
/* Folien und neue Fragen */
await J(() => edGo('mc'));
await page.getByRole('button', { name: 'KI-Hilfe' }).click();
await page.waitForSelector('.ai-g');
console.log(
  await J(() => $$('.ai-g').map(g => g.querySelector('b').textContent + ' ' + g.querySelector('small').textContent))
);
await page.locator('.ai-g', { hasText: 'Leere Fragen' }).locator('summary input').check();
await page.locator('.ai-g', { hasText: 'Teaching-Folien' }).locator('summary input').check();
await go.click();
await page.waitForSelector('.ai-r', { timeout: 15000 });
await shot('fragen');
await page.locator('.ai-r').last().scrollIntoViewIfNeeded();
await shot('folien');
await go.click();
await page.waitForSelector('.ai', { state: 'detached' });
await page.waitForTimeout(300);
await shot('mc-danach');
const fol = await J(() => {
  const s = C.modes.blick.items.flatMap(x => x.slides).concat(C.modes.klinik.cases[0].slides);
  return s.map(q => q.els.map(e => e.html || '').join('|')).filter(t => /Folie /.test(t));
});
console.log(fol.slice(0, 2));
ok(!fol.some(t => /<img/.test(t)), 'Fremdes HTML wird nicht übernommen');
/* Störungen */
mode = 'kaputt';
await page.getByRole('button', { name: 'KI-Hilfe' }).click();
await page.waitForSelector('.ai-g');
if (await go.isDisabled()) await page.locator('.ai-g summary input').first().check();
await go.click();
await page.waitForSelector('.ai-err', { timeout: 15000 });
ok(/vereinbarten Format/.test(await page.locator('.ai-err').textContent()), 'Unlesbare Antwort gemeldet');
await shot('unlesbar');
mode = 'langsam';
await go.click();
await page.waitForSelector('.ai-run');
await shot('laeuft');
await page.getByRole('button', { name: 'Anhalten' }).click();
await page.waitForSelector('.ai-gs', { timeout: 3000 });
ok(true, 'Anhalten');
await page.getByRole('button', { name: 'Schließen' }).last().click();
/* Schlüssel nie in der Datei */
ok(
  await J(async () => {
    const b = await packCase(C),
      t = new TextDecoder('latin1').decode(b instanceof Blob ? await b.arrayBuffer() : b);
    return !t.includes('sk-richtig');
  }),
  'Schlüssel steht nicht in der .pec-Datei'
);
console.log(bad ? bad + ' FEHLER' : 'ALLES OK', 'Konsole:', errs.length);
await ctx.close();
