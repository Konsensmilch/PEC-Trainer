/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Jede Falldatei mit jeder App-Version: öffnen, alle Editorseiten ansehen, speichern, spielen, Befunde und Preise
   vergleichen. Danach öffnet jede Version, was eine andere gespeichert hat. Die früheren Versionen liegen in versionen/. */
import fs from 'fs';
import { createHash } from 'crypto';
import { pathToFileURL } from 'url';
import { APP, FALL, ordner, pfad, pw, trotzEntwurf } from './lib.mjs';
import { lesen } from './zip.mjs';
/* Frisch gesichert liegt die aktuelle Version auch hier, sie muss nicht zweimal geprüft werden */
const gleich = (a, b) => fs.readFileSync(a).equals(fs.readFileSync(b));
const V = pfad('test/versionen') + '/',
  apps = [
    ...fs
      .readdirSync(V)
      .filter(f => f.endsWith('.html') && !gleich(V + f, APP))
      .sort()
      .map(f => [f.match(/[\d.]+\d/)[0], V + f]),
    ['neu', APP]
  ];
const files = [
  ...fs
    .readdirSync(V)
    .filter(f => f.endsWith('.pec') && !gleich(V + f, FALL))
    .sort()
    .map(f => ['Fall ' + f.match(/[\d.]+\d/)[0], V + f]),
  ['Fall neu', FALL]
];
const TMP = ordner('versionen') + '/';
let bad = 0;
const ok = (c, t, x = '') => {
  console.log(c ? 'ok    ' : 'FEHLER', t, c ? '' : x);
  if (!c) bad++;
};
const unzip = f => {
  const z = lesen(f),
    files = {};
  for (const [n, b] of Object.entries(z))
    if (n !== 'case.json' && n !== 'manifest.json') files[n] = createHash('sha1').update(b).digest('hex');
  return { case: JSON.parse(z['case.json']), files };
};
/* Alles aus a muss in b unverändert vorhanden sein. Bäume werden als Menge verglichen, weil die neue App nur die Gliederung ändert */
const flat = t => {
  const o = {};
  const go = ks => {
    for (const n of ks) {
      if (n.k) go(n.k);
      else o[n.id] = n;
    }
  };
  go(t || []);
  return o;
};
const diff = (a, b, p = '', out = []) => {
  if (/\.(modified|appVersion|cat)$/.test(p)) return out;
  if (/\.tree$/.test(p)) return diff(flat(a), flat(b), p + '*', out);
  if (a === null || typeof a !== 'object') {
    if (a !== b && !(a === null && b === undefined))
      out.push(`${p}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`.slice(0, 160));
    return out;
  }
  for (const k of Object.keys(a)) {
    if (b == null || typeof b !== 'object') {
      out.push(p + ' fehlt');
      break;
    }
    diff(a[k], b[k], p + '.' + k, out);
  }
  return out;
};
const browser = await pw.chromium.launch({ channel: 'chromium', headless: true });
const seen = {};
const run = async (app, html, name, file, tag) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 860 } }),
    p = await c.newPage(),
    errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => {
    if (m.type() === 'error') errs.push(m.text());
  });
  await p.goto(pathToFileURL(html).href);
  await p.waitForSelector('.three');
  const b64 = fs.readFileSync(file).toString('base64');
  const open = m =>
    p.evaluate(
      async ([b, m]) => {
        await openFor(m, {
          file: new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'Fall.pec'),
          handle: null
        });
      },
      [b64, m]
    );
  await open('edit');
  await p.waitForTimeout(500);
  for (const s of ['blick', 'dd', 'mc', 'klinik', 'regeln', 'bilder', 'pruefen']) {
    await p.evaluate(s => {
      edGo(s);
    }, s);
    await p.waitForTimeout(120);
  }
  await p.evaluate(() => {
    edGo('klinik');
  });
  const tabs = await p.locator('.tabs button, [role=tab]').count();
  for (let i = 0; i < tabs; i++) {
    await p
      .locator('.tabs button, [role=tab]')
      .nth(i)
      .click()
      .catch(() => {});
    await p.waitForTimeout(150);
  }
  const st = await p.evaluate(() => {
    const K = C.modes.klinik.cases[0],
      o = {};
    walkTree(K.tree, n => {
      if (n.k) return;
      const f = findingOf(K, n.id);
      o[n.id] = [
        n.label,
        n.price,
        f.state,
        f.text,
        (n.labs || []).map(l => (K.params[l] || {}).v + labFlag(K.params[l])).join(' '),
        (f.media || []).length
      ];
    });
    return {
      o,
      newer: F.newer,
      pruef: checkCase()
        .filter(x => x.lvl === 'err')
        .map(x => x.t)
    };
  });
  const out = TMP + tag + '.pec';
  fs.writeFileSync(
    out,
    Buffer.from(
      await p.evaluate(async () => {
        touch(true);
        const b = await packCase(C),
          u = new Uint8Array(await new Response(b).arrayBuffer());
        let s = '';
        for (let i = 0; i < u.length; i += 30000) s += String.fromCharCode(...u.subarray(i, i + 30000));
        return btoa(s);
      }),
      'base64'
    )
  );
  const A = unzip(file),
    B = unzip(out),
    d = diff(A.case, B.case),
    m = Object.entries(A.files)
      .filter(([n, h]) => B.files[n] !== h)
      .map(x => x[0]);
  ok(!d.length, `${name} in App ${app}: nichts geht beim Speichern verloren`, d.slice(0, 8).join('\n        '));
  ok(!m.length, `${name} in App ${app}: Bilder und Videos unverändert`, m.join(' '));
  ok(!st.newer, `${name} in App ${app}: ohne Warnung geöffnet`);
  ok(!st.pruef.length, `${name} in App ${app}: Prüfung ohne Fehler`, st.pruef.join(' | '));
  const k = name.split(' über')[0];
  if (!seen[k]) seen[k] = st.o;
  else {
    const x = Object.keys(seen[k]).filter(i => JSON.stringify(seen[k][i]) !== JSON.stringify(st.o[i]));
    ok(
      !x.length && Object.keys(st.o).length === Object.keys(seen[k]).length,
      `${name} in App ${app}: ${Object.keys(st.o).length} Untersuchungen mit gleichem Befund und Preis`,
      x
        .slice(0, 5)
        .map(i => JSON.stringify([seen[k][i], st.o[i]]))
        .join('\n        ')
    );
  }
  await p.evaluate(() => {
    F.dirty = false;
    ED.dirty = false;
  });
  await p.evaluate(() => goHome(true)).catch(() => {});
  await p.waitForTimeout(200);
  await trotzEntwurf(p, open('play'));
  await p.waitForSelector('.gm');
  for (const m of ['blick', 'dd', 'mc', 'klinik']) {
    await p.evaluate(m => {
      startMode(m);
    }, m);
    await p.waitForTimeout(250);
    await p.keyboard.press('Enter');
    await p.waitForTimeout(200);
    await p.keyboard.press('Enter');
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${TMP}${tag}-${m}.png` });
    await p.evaluate(() => {
      leaveMode();
    });
    await p.waitForTimeout(150);
  }
  ok(!errs.length, `${name} in App ${app}: alle Spielmodi starten, keine Fehlermeldung`, errs.slice(0, 3).join(' | '));
  await c.close();
  return out;
};
for (const [fn, f] of files)
  for (const [an, a] of apps) {
    const o = await run(an, a, fn, f, `${fn}-${an}`.replace(/ /g, '_'));
    for (const [bn, b] of apps)
      if (bn !== an) await run(bn, b, `${fn} über ${an}`, o, `${fn}-${an}-${bn}`.replace(/ /g, '_'));
  }
console.log(bad ? bad + ' FEHLER' : 'ALLES OK');
await browser.close();
