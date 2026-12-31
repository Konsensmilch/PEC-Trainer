/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* ZIP lesen und schreiben. Geschrieben wird unkomprimiert, damit jede Version und jedes Programm die Datei öffnen kann. */
const CRCT = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = b => {
  let c = ~0;
  for (let i = 0; i < b.length; i++) c = CRCT[(c ^ b[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};
const bytesOf = async d =>
  typeof d === 'string'
    ? new TextEncoder().encode(d)
    : d instanceof Uint8Array
      ? d
      : new Uint8Array(await d.arrayBuffer());
async function zipFiles(files) {
  const te = new TextEncoder(),
    parts = [],
    cd = [];
  let off = 0;
  const now = new Date(),
    dt = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate(),
    tm = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  for (const [name, data] of files) {
    const n = te.encode(name),
      b = await bytesOf(data),
      c = crc32(b),
      l = new DataView(new ArrayBuffer(30)),
      d = new DataView(new ArrayBuffer(46));
    l.setUint32(0, 0x04034b50, true);
    l.setUint16(4, 20, true);
    l.setUint16(6, 0x800, true);
    l.setUint16(10, tm, true);
    l.setUint16(12, dt, true);
    l.setUint32(14, c, true);
    l.setUint32(18, b.length, true);
    l.setUint32(22, b.length, true);
    l.setUint16(26, n.length, true);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    d.setUint16(6, 20, true);
    d.setUint16(8, 0x800, true);
    d.setUint16(12, tm, true);
    d.setUint16(14, dt, true);
    d.setUint32(16, c, true);
    d.setUint32(20, b.length, true);
    d.setUint32(24, b.length, true);
    d.setUint16(28, n.length, true);
    d.setUint32(42, off, true);
    parts.push(l.buffer, n, b);
    cd.push(d.buffer, n);
    off += 30 + n.length + b.length;
    if (off > 0xf0000000) throw new Error('Die Datei wäre größer als 4 GB. Bitte Videos verkleinern.');
  }
  const cs = cd.reduce((a, x) => a + x.byteLength, 0),
    e = new DataView(new ArrayBuffer(22)),
    k = cd.length / 2;
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, k, true);
  e.setUint16(10, k, true);
  e.setUint32(12, cs, true);
  e.setUint32(16, off, true);
  return new Blob([...parts, ...cd, e.buffer], { type: 'application/x-pec' });
}
/* → Map(name → {data:async()→Uint8Array, crc}) */
async function unzipFiles(blob) {
  const buf = await blob.arrayBuffer(),
    v = new DataView(buf),
    td = new TextDecoder(),
    m = new Map();
  let p = buf.byteLength - 22;
  const stop = Math.max(0, p - 65600);
  while (p >= stop && v.getUint32(p, true) !== 0x06054b50) p--;
  if (p < stop || p < 0) throw new Error('kein ZIP');
  let n = v.getUint16(p + 10, true),
    q = v.getUint32(p + 16, true);
  for (let i = 0; i < n; i++) {
    if (v.getUint32(q, true) !== 0x02014b50) throw new Error('Inhaltsverzeichnis beschädigt');
    const meth = v.getUint16(q + 10, true),
      crc = v.getUint32(q + 16, true),
      cs = v.getUint32(q + 20, true),
      nl = v.getUint16(q + 28, true),
      xl = v.getUint16(q + 30, true),
      cl = v.getUint16(q + 32, true),
      lo = v.getUint32(q + 42, true),
      name = td.decode(new Uint8Array(buf, q + 46, nl));
    q += 46 + nl + xl + cl;
    if (name.endsWith('/') || name.startsWith('__MACOSX/')) continue;
    m.set(name, {
      crc,
      async data() {
        const s = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true),
          raw = new Uint8Array(buf, s, cs);
        if (meth === 0) return raw.slice();
        if (meth !== 8) throw new Error('Unbekannte Komprimierung');
        return new Uint8Array(
          await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()
        );
      }
    });
  }
  return m;
}
