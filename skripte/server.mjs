/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Kleiner Webserver für _site/, nur auf diesem Rechner erreichbar. Wie bei GitHub liegt die Seite in einem Unterordner
   mit dem Namen des Repositorys: http://localhost:4173/PEC-Trainer/ */
import fs from 'fs';
import http from 'http';
import path from 'path';
import { pathToFileURL } from 'url';
import { ordnerVon, pfad, projekt } from './projekt.mjs';

const TYP = {
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
  '.pec': 'application/octet-stream'
};

const basis = `/${ordnerVon(projekt)}/`;
export const starten = (port = 0, ordner = '_site') =>
  new Promise(fertig => {
    const wurzel = pfad(ordner),
      s = http.createServer((q, a) => {
        const u = decodeURIComponent(new URL(q.url, 'http://x').pathname),
          p = path.join(wurzel, u.slice(basis.length - 1).replace(/\/$/, '/index.html'));
        if (
          !u.startsWith(basis) ||
          !p.startsWith(wurzel + path.sep) ||
          !fs.statSync(p, { throwIfNoEntry: false })?.isFile()
        ) {
          a.writeHead(404, { 'content-type': TYP['.txt'] }).end('Nicht gefunden');
          return;
        }
        a.writeHead(200, { 'content-type': TYP[path.extname(p)], 'content-length': fs.statSync(p).size });
        if (q.method === 'HEAD') a.end();
        else fs.createReadStream(p).pipe(a);
      });
    s.listen(port, '127.0.0.1', () =>
      fertig({ url: `http://localhost:${s.address().port}${basis}`, ende: () => s.close() })
    );
  });

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await import('./seite.mjs');
  const { url } = await starten(4173);
  console.log(url, '(beenden mit Strg C)');
}
