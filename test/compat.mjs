/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Vorwärts- und Rückwärtskompatibilität: Datei einer erfundenen späteren Version, einer sehr alten, lückenhaften
   Version, neu gezippte und kaputte Dateien. Geprüft wird, dass sich alles öffnen lässt und nichts verloren geht. */
import fs from 'fs';
import { FALL, launch, ordner, pfad, trotzEntwurf } from './lib.mjs';
import { lesen, schreiben } from './zip.mjs';
const which = process.argv[2] || 'chromium',
  TMP = ordner('compat-' + which);
let bad = 0;
const ok = (c, t, x = '') => {
  console.log(c ? 'ok' : 'FEHLER', t, c ? '' : x);
  if (!c) bad++;
};

/* --- Dateien bauen --- */
const fall = lesen(FALL),
  erstes = o => o[Object.keys(o)[0]];
{
  const c = JSON.parse(fall['case.json']),
    m = JSON.parse(fall['manifest.json']),
    M = c.modes,
    blick = M.blick.items[0],
    folie = blick.slides[0],
    k = M.klinik.cases[0];
  c.v = 7;
  Object.assign(m, { formatVersion: 7, appVersion: '9.4.0', neuImManifest: { a: 1 } });
  c.neuesFeld = { tief: [1, 2, { x: 'y' }] };
  c.meta.lizenz = 'CC BY 4.0';
  M.hologramm = { name: 'Hologramm-Runde', items: [{ id: 'h1', datei: 'zukunft/holo.bin' }] };
  M.praxis = { aufgaben: [{ titel: 'Naht', punkte: 50 }] };
  blick.dreiD = { modell: 'zukunft/holo.bin' };
  const ort = { x: 200, y: 300, w: 500, h: 200, r: 0 };
  folie.els.push({
    id: 'zz1',
    t: 'hologramm',
    ...ort,
    daten: [9, 8, 7],
    fallback: { html: 'Hier wäre ein Hologramm' }
  });
  folie.els.push({ id: 'zz2', t: 'quiz3000', ...ort, x: 900, w: 300 });
  folie.uebergang = 'würfel';
  erstes(k.findings).stimme = 'ruhig';
  erstes(k.params).trend = [1, 2, 3];
  k.zeitachse = [{ t: 0 }];
  k.tree[0].farbe = 'rot';
  c.rules.hologramm = { time: 12 };
  c.rules.blick = { ...c.rules.blick, bonusrunde: true };
  M.mc.columns[0].q[0].schwierigkeit = 0.7;
  schreiben(TMP + '/zukunft.pec', {
    ...fall,
    'case.json': JSON.stringify(c),
    'manifest.json': JSON.stringify(m),
    'zukunft/holo.bin': Uint8Array.from({ length: 10240 }, (_, i) => i % 256),
    'zukunft/notiz.txt': 'Umlaute äöü'
  });
}
const uralt = {
  meta: { title: 'Uralt' },
  modes: {
    blick: { items: [{ media: ['m1'], solution: 'Test' }, null, {}] },
    mc: { columns: [{ title: '1. Studienjahr', q: [{ text: 'Frage?', options: ['A', 'B'], correct: 1 }] }] },
    klinik: { cases: [{ vignette: { text: 'Kurz' }, diagnoses: [{ name: 'X' }] }] }
  },
  media: { m1: { file: 'media/m1.png' } }
};
schreiben(
  TMP + '/uralt.pec',
  { 'case.json': JSON.stringify(uralt), 'media/m1.png': fs.readFileSync(pfad('test/fall/logo.png')) },
  false
);
/* Entpackt und am Mac mit „Komprimieren“ neu gezippt: alles liegt in einem Unterordner */
schreiben(TMP + '/ordner.pec', {
  ...Object.fromEntries(Object.entries(fall).map(([n, b]) => ['Mein Fall/' + n, b])),
  '__MACOSX/Mein Fall/._case.json': Buffer.from([0, 5, 22, 7]),
  'Mein Fall/.DS_Store': 'xx'
});
fs.writeFileSync(TMP + '/leer.pec', '');
fs.writeFileSync(TMP + '/text.pec', 'Hallo Welt, das ist kein Zip und auch sonst nichts.');
schreiben(TMP + '/vortrag.pptx', { '[Content_Types].xml': '<Types/>', 'ppt/presentation.xml': '<p/>' });

/* --- In der App öffnen --- */
const { ctx, page, errs } = await launch(
  which,
  which === 'chromium' ? { headless: true, args: [], viewport: { width: 1440, height: 860 } } : {}
);
const J = (f, a) => page.evaluate(f, a),
  shot = n => page.screenshot({ path: `${TMP}/${n}.png` });
const open = (n, m = 'edit') =>
  trotzEntwurf(
    page,
    J(
      async ([b, m, n]) => {
        try {
          await openFor(m, { file: new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], n) });
          return '';
        } catch (e) {
          return e.message;
        }
      },
      [fs.readFileSync(`${TMP}/${n}`).toString('base64'), m, n]
    )
  );
const save = async n =>
  fs.writeFileSync(
    `${TMP}/${n}`,
    Buffer.from(
      await J(async () => {
        const b = await packCase(C),
          u = new Uint8Array(await new Response(b).arrayBuffer());
        let s = '';
        for (let i = 0; i < u.length; i += 30000) s += String.fromCharCode(...u.subarray(i, i + 30000));
        return btoa(s);
      }),
      'base64'
    )
  );
const SEITEN = ['blick', 'klinik', 'mc', 'dd', 'regeln', 'pruefen', 'bilder'];
const alleSeiten = () =>
  J(ps => {
    const e = [];
    for (const p of ps)
      try {
        edGo(p);
      } catch (x) {
        e.push(p + ': ' + x.message);
      }
    return e;
  }, SEITEN);

ok((await open('zukunft.pec')) === '', 'Spätere Version lässt sich öffnen');
await page.waitForTimeout(500);
ok(await J(() => F.newer), 'Als neuer erkannt');
await shot('1-hinweis');
await J(() => {
  C.meta.title = 'Geändert mit alter App';
  edGo('blick');
});
await page.waitForTimeout(300);
await J(() => {
  SEd.open(C.modes.blick.items[0].id, 0);
});
await page.waitForTimeout(400);
await shot('2-unbekanntes-element');
ok(/Hologramm/.test(await J(() => $('.slide-ed').textContent)), 'Ersatztext eines unbekannten Elements sichtbar');
await J(() => SEd.close());
let e = await alleSeiten();
ok(!e.length, 'Alle Editorseiten mit späterer Version', e.join(' | '));
await J(() => {
  touch(true);
});
await save('zukunft-neu.pec');
{
  const a = lesen(TMP + '/zukunft.pec'),
    b = lesen(TMP + '/zukunft-neu.pec'),
    A = JSON.parse(a['case.json']),
    B = JSON.parse(b['case.json']),
    M = JSON.parse(b['manifest.json']),
    weg = [];
  const cmp = (x, y, p) => {
    if (/^\/meta\/(title|modified)$/.test(p)) return;
    if (x === null || typeof x !== 'object') {
      if (x !== y) weg.push(`${p}: ${JSON.stringify(x)} -> ${JSON.stringify(y)}`);
    } else if (y === null || typeof y !== 'object' || Array.isArray(x) !== Array.isArray(y)) weg.push(p);
    else if (Array.isArray(x) && x.length !== y.length) weg.push(p + ' Länge');
    else for (const k of Object.keys(x)) cmp(x[k], y[k], p + '/' + k);
  };
  cmp(A, B, '');
  ok(!weg.length, 'Beim Speichern bleibt alles Unbekannte im Fall erhalten', weg.slice(0, 10).join('\n   '));
  const eigene = ['case.json', 'manifest.json', 'LIESMICH.txt'],
    anders = Object.keys(a).filter(n => !b[n] || (!eigene.includes(n) && !a[n].equals(b[n])));
  ok(!anders.length, 'Unbekannte Dateien bleiben erhalten', anders.join(' '));
  ok(M.formatVersion === 7 && B.v === 7, 'Versionsnummer wird nicht herabgesetzt', JSON.stringify([M, B.v]));
  ok(M.neuImManifest && M.neuImManifest.a === 1, 'Unbekanntes im Manifest bleibt erhalten', JSON.stringify(M));
}
await J(() => {
  F.dirty = false;
  ED.dirty = false;
}).catch(() => {});
await J(() => goHome(true)).catch(() => {});
await page.waitForTimeout(300);

ok((await open('uralt.pec')) === '', 'Lückenhafte alte Datei lässt sich öffnen');
await page.waitForTimeout(300);
const alt = await J(() => [
  C.meta.title,
  C.modes.blick.items.length,
  C.modes.klinik.cases[0].tree.length > 5,
  C.modes.mc.columns[0].q[0].value > 0
]);
ok(alt[0] === 'Uralt' && alt[1] >= 1 && alt[2] && alt[3], 'Fehlendes ist sinnvoll ergänzt', JSON.stringify(alt));
e = await alleSeiten();
ok(!e.length, 'Alle Editorseiten mit alter Datei', e.join(' | '));
await shot('3-uralt');
await J(() => {
  F.dirty = false;
});

ok((await open('ordner.pec')) === '', 'Neu gezippt in einem Unterordner');
await page.waitForTimeout(300);
ok(
  (await J(() => C.meta.title)) === JSON.parse(fall['case.json']).meta.title,
  'Neu gezippt in einem Unterordner: Titel stimmt'
);
await J(() => {
  F.dirty = false;
});

for (const [n, erwartet] of [
  ['leer.pec', /leer|keine|nicht/i],
  ['text.pec', /keine|nicht/i],
  ['vortrag.pptx', /PowerPoint/]
]) {
  await open(n);
  await page.waitForTimeout(250);
  const t = await J(() => {
    const t = $$('.toast').at(-1),
      d = $$('dialog[open], .dlg').at(-1);
    return (d && d.textContent) || (t && t.textContent) || '';
  });
  ok(erwartet.test(t), `${n}: verständliche Meldung („${t.slice(0, 110)}“)`, t);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
}
console.log(bad ? bad + ' FEHLER' : 'ALLES OK', 'Konsole:', errs.length);
await ctx.close();
