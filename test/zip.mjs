/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* ZIP lesen und schreiben, damit die Tests .pec-Dateien unabhängig vom Code der App prüfen können */
import fs from 'fs';
import zlib from 'zlib';

/* → { 'case.json': Buffer, … }. Prüft bei jeder Datei die CRC-Summe. */
export function lesen(datei) {
  const b = fs.readFileSync(datei),
    ende = b.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1')),
    f = {};
  if (ende < 0) throw new Error(datei + ' ist kein ZIP');
  for (let i = 0, p = b.readUInt32LE(ende + 16); i < b.readUInt16LE(ende + 10); i++) {
    const art = b.readUInt16LE(p + 10),
      crc = b.readUInt32LE(p + 16),
      gepackt = b.readUInt32LE(p + 20),
      n = b.readUInt16LE(p + 28),
      lokal = b.readUInt32LE(p + 42),
      name = b.toString('utf8', p + 46, p + 46 + n),
      von = lokal + 30 + b.readUInt16LE(lokal + 26) + b.readUInt16LE(lokal + 28),
      roh = b.subarray(von, von + gepackt),
      inhalt = art ? zlib.inflateRawSync(roh) : roh;
    if (zlib.crc32(inhalt) !== crc) throw new Error('Prüfsumme falsch: ' + name);
    f[name] = inhalt;
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return f;
}

/* Gegenstück dazu. gepackt = true komprimiert, wie es der Finder und Windows tun. */
export function schreiben(datei, dateien, gepackt = true) {
  const teile = [],
    verzeichnis = [];
  let ort = 0;
  for (const [name, wert] of Object.entries(dateien)) {
    const n = Buffer.from(name),
      roh = Buffer.from(wert),
      d = gepackt ? zlib.deflateRawSync(roh) : roh,
      kopf = Buffer.alloc(26);
    kopf.writeUInt16LE(20, 0);
    kopf.writeUInt16LE(0x800, 2);
    kopf.writeUInt16LE(gepackt ? 8 : 0, 4);
    kopf.writeUInt32LE(0x5c210000, 6);
    kopf.writeUInt32LE(zlib.crc32(roh), 10);
    kopf.writeUInt32LE(d.length, 14);
    kopf.writeUInt32LE(roh.length, 18);
    kopf.writeUInt16LE(n.length, 22);
    const rest = Buffer.alloc(14);
    rest.writeUInt32LE(ort, 10);
    verzeichnis.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), kopf, rest, n);
    teile.push(Buffer.from('PK\x03\x04', 'latin1'), kopf, n, d);
    ort += 30 + n.length + d.length;
  }
  const v = Buffer.concat(verzeichnis),
    e = Buffer.alloc(18),
    anzahl = Object.keys(dateien).length;
  e.writeUInt16LE(anzahl, 4);
  e.writeUInt16LE(anzahl, 6);
  e.writeUInt32LE(v.length, 8);
  e.writeUInt32LE(ort, 12);
  fs.writeFileSync(datei, Buffer.concat([...teile, v, Buffer.from('PK\x05\x06', 'latin1'), e]));
}
