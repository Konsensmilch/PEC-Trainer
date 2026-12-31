/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* PDF-Export: Vorlagen, Fallausdruck und Lösungen erzeugen, landet in test-ergebnisse/pdf-<browser> */
import fs from 'fs';
import { launch, FALL, ordner } from './lib.mjs';
const which = process.argv[2] || 'chromium',
  out = ordner(`pdf-${which}`),
  pec = FALL;
const { ctx, page, errs } = await launch(
  which,
  which === 'chromium' ? { headless: true, viewport: { width: 1440, height: 860 } } : {}
);
await page.evaluate(() => {
  window.download = () => {};
  window.pdf64 = async (t, f) => {
    const b = await makePdf(t, f);
    if (!b) return null;
    const u = new Uint8Array(await b.arrayBuffer());
    let s = '';
    for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
    return btoa(s);
  };
});
const save = async (n, fn, arg) => {
  const t = Date.now(),
    d = await page.evaluate(fn, arg);
  if (!d) {
    errs.push(n + ' leer');
    console.log(
      'FEHLER',
      n,
      await page.evaluate(() =>
        $$('.toast')
          .map(x => x.textContent)
          .join()
      )
    );
    return;
  }
  fs.writeFileSync(`${out}/${n}.pdf`, Buffer.from(d, 'base64'));
  const kopf = Buffer.from(d.slice(0, 8), 'base64').toString('latin1');
  console.log(
    kopf.startsWith('%PDF') ? 'ok' : 'FEHLER',
    `${n}: ${((d.length * 0.75) / 1024).toFixed(0)} KB, ${Date.now() - t} ms`
  );
};
for (const id of ['blatt', 'jury', 'preise'])
  await save(
    'vorlage-' + id,
    i => {
      const d = DOCS.find(x => x[0] === i);
      return pdf64(d[4], d[5]);
    },
    id
  );
const b64 = fs.readFileSync(pec).toString('base64');
await page.evaluate(async b => {
  const u = Uint8Array.from(atob(b), c => c.charCodeAt(0));
  await loadPec(new File([u], 't.pec'), null);
}, b64);
for (const [n, o] of [
  ['folien-1', { per: '1', notes: false }],
  ['folien-2', { per: '2', notes: false }],
  ['folien-1n', { per: '1', notes: true }],
  ['folien-2n', { per: '2', notes: true }]
])
  await save(
    n,
    o => {
      Object.assign(PRO, o);
      return pdf64('Folien', () =>
        printParts()
          .filter(p => !p.grp && !p.off)
          .forEach(p => p.mk())
      );
    },
    o
  );
for (const id of ['blick', 'ddblatt', 'ddjury', 'ddsol', 'mc', 'klinik', 'preise'])
  await save(
    'fall-' + id,
    id => {
      Object.assign(PRO, { notes: true, all: false, sol: true });
      return pdf64(id, () =>
        printParts()
          .find(p => p.id === id)
          .mk()
      );
    },
    id
  );
await save('fall-klinik-alle', () => {
  PRO.all = true;
  return pdf64('Klinik', () =>
    printParts()
      .find(p => p.id === 'klinik')
      .mk()
  );
});
/* Ziffern: Das PDF muss dieselbe Sorte nehmen wie der Bildschirm (normal oder gleich breit), sonst sitzen sie schief */
const warn = errs.splice(0).filter(e => !/JavaScript Warning/.test(e));
errs.push(...warn);
const zif = await page.evaluate(() =>
  [400, 600, 700].flatMap(w =>
    ['normal', 'tabular-nums'].map(v => {
      const s = h(
        'span',
        {
          style: {
            position: 'absolute',
            whiteSpace: 'pre',
            font: `${w} 200px "PEC Sans"`,
            fontVariantNumeric: v,
            fontKerning: 'none'
          }
        },
        '2019 1174'
      );
      document.body.append(s);
      const b = s.getBoundingClientRect().width,
        F = fontFor(w, v !== 'normal'),
        p = [...'2019 1174'].reduce((n, c) => n + F.w[F.m.get(c.charCodeAt(0))] * 0.2, 0);
      s.remove();
      return { w, v, b: Math.round(b * 10) / 10, p: Math.round(p * 10) / 10 };
    })
  )
);
for (const z of zif) if (Math.abs(z.b - z.p) > 3) errs.push(`Ziffern ${z.w} ${z.v}: Bildschirm ${z.b}, PDF ${z.p}`);
console.log('Ziffern', zif.map(z => `${z.b}/${z.p}`).join(' '));
console.log(errs.length ? 'FEHLER: ' + errs.join(' | ') : 'ohne Fehler');
if (errs.length) process.exitCode = 1;
await ctx.close();
