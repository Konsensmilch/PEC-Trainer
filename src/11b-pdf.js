/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* PDF-Schreiber: Setzt fertig umbrochene Seiten (.pg in #pdf) in ein PDF um, ohne den Druckdialog des Browsers.
   So stehen Seitenformat und Ausrichtung fest in der Datei und hängen nicht vom Browser, Betriebssystem oder Drucker ab.
   Text bleibt Text (eingebettete Schrift), Formen bleiben Vektoren, JPEGs werden unverändert übernommen. */
const px = v => String(Math.round(v * 1000) / 1000),
  pdfHex = s =>
    '<FEFF' +
    [...Array(s.length)]
      .map((_, i) => s.charCodeAt(i).toString(16).padStart(4, '0'))
      .join('')
      .toUpperCase() +
    '>';
const latin = s => {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255;
  return b;
};
const deflate = async b => {
  try {
    if (window.CompressionStream)
      return new Uint8Array(
        await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()
      );
  } catch {
    /* unkomprimiert geht auch */
  }
  return null;
};
const rgbaOf = (() => {
  const m = new Map();
  let x;
  return s => {
    let c = m.get(s);
    if (c) return c;
    const q = /^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)$/.exec(s);
    if (q) c = [q[1] / 255, q[2] / 255, q[3] / 255, q[4] === undefined ? 1 : +q[4]];
    else {
      if (!x) x = h('canvas', { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
      x.clearRect(0, 0, 1, 1);
      x.fillStyle = '#000';
      x.fillStyle = s;
      x.fillRect(0, 0, 1, 1);
      const d = x.getImageData(0, 0, 1, 1).data;
      c = [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
    }
    m.set(s, c);
    return c;
  };
})();
/* Ziffern gibt es doppelt: normal und (tab) gleich breit, in der Schriftdatei auf U+E030 bis U+E039. Es zählt, was der Bildschirm an dieser Stelle zeigt. */
const fontFor = (w, tab) => {
  const k = w >= 650 ? 700 : w >= 500 ? 600 : 400,
    F = PDFFONT[k];
  if (!F.m) {
    F.m = new Map();
    for (let i = 0; i < F.c.length; i += 3) for (let j = 0; j < F.c[i + 2]; j++) F.m.set(F.c[i] + j, F.c[i + 1] + j);
    const m = new Map(F.m);
    for (let i = 48; i < 58; i++) {
      m.set(i, F.m.get(0xe000 + i));
      m.delete(0xe000 + i);
      F.m.delete(0xe000 + i);
    }
    F.k = k;
    F.t = Object.assign(Object.create(F), { m });
  }
  return tab ? F.t : F;
};

/* Pfaddaten → absolute Punkte aus M, L, C und Z */
function pathSegs(d) {
  const t = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [],
    o = [];
  let i = 0,
    c = '',
    x = 0,
    y = 0,
    sx = 0,
    sy = 0,
    qx = 0,
    qy = 0,
    last = '';
  const cub = (a, b, e, f, g, k) => {
      o.push(['C', a, b, e, f, g, k]);
      x = g;
      y = k;
    },
    line = (a, b) => {
      o.push(['L', a, b]);
      x = a;
      y = b;
    };
  /* Flags in Bögen dürfen ohne Trennzeichen stehen („a1 1 0 011 1“) */
  const num = () => parseFloat(t[i++]),
    flag = () => {
      const s = t[i];
      if (s.length > 1 && /^[01]/.test(s)) {
        t[i] = s.slice(1);
        return +s[0];
      }
      i++;
      return +s;
    };
  while (i < t.length) {
    if (/[a-z]/i.test(t[i])) c = t[i++];
    else if (c === 'M') c = 'L';
    else if (c === 'm') c = 'l';
    const r = c === c.toLowerCase(),
      X = r ? x : 0,
      Y = r ? y : 0,
      C = c.toUpperCase();
    if (C === 'Z') {
      o.push(['Z']);
      x = sx;
      y = sy;
    } else if (C === 'M') {
      x = X + num();
      y = Y + num();
      sx = x;
      sy = y;
      o.push(['M', x, y]);
    } else if (C === 'L') line(X + num(), Y + num());
    else if (C === 'H') line(X + num(), y);
    else if (C === 'V') line(x, Y + num());
    else if (C === 'C') {
      const a = [num(), num(), num(), num(), num(), num()];
      qx = X + a[2];
      qy = Y + a[3];
      cub(X + a[0], Y + a[1], qx, qy, X + a[4], Y + a[5]);
    } else if (C === 'S') {
      const ax = /[CS]/.test(last) ? 2 * x - qx : x,
        ay = /[CS]/.test(last) ? 2 * y - qy : y,
        a = [num(), num(), num(), num()];
      qx = X + a[0];
      qy = Y + a[1];
      cub(ax, ay, qx, qy, X + a[2], Y + a[3]);
    } else if (C === 'Q' || C === 'T') {
      if (C === 'Q') {
        qx = X + num();
        qy = Y + num();
      } else {
        qx = /[QT]/.test(last) ? 2 * x - qx : x;
        qy = /[QT]/.test(last) ? 2 * y - qy : y;
      }
      const ex = X + num(),
        ey = Y + num();
      cub(x + ((qx - x) * 2) / 3, y + ((qy - y) * 2) / 3, ex + ((qx - ex) * 2) / 3, ey + ((qy - ey) * 2) / 3, ex, ey);
    } else if (C === 'A') {
      let rx = Math.abs(num()),
        ry = Math.abs(num());
      const ph = (num() * Math.PI) / 180,
        big = flag(),
        sw = flag(),
        ex = X + num(),
        ey = Y + num();
      if (!rx || !ry || (ex === x && ey === y)) {
        line(ex, ey);
        last = C;
        continue;
      }
      const co = Math.cos(ph),
        si = Math.sin(ph),
        dx = (x - ex) / 2,
        dy = (y - ey) / 2,
        a = co * dx + si * dy,
        b = co * dy - si * dx,
        L = (a / rx) ** 2 + (b / ry) ** 2;
      if (L > 1) {
        rx *= Math.sqrt(L);
        ry *= Math.sqrt(L);
      }
      const k =
          (big === sw ? -1 : 1) *
          Math.sqrt(Math.max(0, (rx * ry) ** 2 - (rx * b) ** 2 - (ry * a) ** 2) / ((rx * b) ** 2 + (ry * a) ** 2)),
        cx1 = (k * rx * b) / ry,
        cy1 = (-k * ry * a) / rx,
        cx = co * cx1 - si * cy1 + (x + ex) / 2,
        cy = si * cx1 + co * cy1 + (y + ey) / 2,
        t1 = Math.atan2((b - cy1) / ry, (a - cx1) / rx);
      let dt = Math.atan2((-b - cy1) / ry, (-a - cx1) / rx) - t1;
      if (sw && dt < 0) dt += 2 * Math.PI;
      if (!sw && dt > 0) dt -= 2 * Math.PI;
      const n = Math.max(1, Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-6)),
        s = dt / n,
        q = (4 / 3) * Math.tan(s / 4),
        at = (u, v) => [cx + co * rx * u - si * ry * v, cy + si * rx * u + co * ry * v];
      for (let j = 0; j < n; j++) {
        const u = t1 + j * s,
          v = u + s,
          p1 = at(Math.cos(u) - q * Math.sin(u), Math.sin(u) + q * Math.cos(u)),
          p2 = at(Math.cos(v) + q * Math.sin(v), Math.sin(v) - q * Math.cos(v)),
          p3 = j === n - 1 ? [ex, ey] : at(Math.cos(v), Math.sin(v));
        cub(...p1, ...p2, ...p3);
      }
    } else break;
    last = C;
  }
  return o;
}
const segsOf = n => {
  const v = k => +n.getAttribute(k) || 0,
    el = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  switch (n.localName) {
    case 'path':
      return pathSegs(n.getAttribute('d') || '');
    case 'circle':
      return pathSegs(el(v('cx'), v('cy'), v('r'), v('r')));
    case 'ellipse':
      return pathSegs(el(v('cx'), v('cy'), v('rx'), v('ry')));
    case 'line':
      return [
        ['M', v('x1'), v('y1')],
        ['L', v('x2'), v('y2')]
      ];
    case 'polyline':
    case 'polygon':
      return pathSegs('M' + (n.getAttribute('points') || '') + (n.localName === 'polygon' ? 'Z' : ''));
    case 'rect': {
      const x = v('x'),
        y = v('y'),
        w = v('width'),
        hh = v('height'),
        r = Math.min(v('rx') || v('ry'), w / 2, hh / 2);
      return roundSegs(x, y, w, hh, [r, r, r, r]);
    }
  }
  return [];
};
function roundSegs(x, y, w, hh, [a, b, c, d]) {
  const k = 0.4477;
  return [
    ['M', x + a, y],
    ['L', x + w - b, y],
    b && ['C', x + w - b * k, y, x + w, y + b * k, x + w, y + b],
    ['L', x + w, y + hh - c],
    c && ['C', x + w, y + hh - c * k, x + w - c * k, y + hh, x + w - c, y + hh],
    ['L', x + d, y + hh],
    d && ['C', x + d * k, y + hh, x, y + hh - d * k, x, y + hh - d],
    ['L', x, y + a],
    a && ['C', x, y + a * k, x + a * k, y, x + a, y],
    ['Z']
  ].filter(Boolean);
}

class Pdf {
  constructor(info) {
    this.o = [];
    this.info = info;
    this.pages = [];
    this.gs = new Map();
    this.im = new Map();
    this.fonts = new Map();
    this.marks = [];
    this.tree = this.add(null);
  }
  add(x) {
    this.o.push(x);
    return this.o.length;
  }
  async stream(dict, b, packed) {
    const z = packed ? null : await deflate(b);
    const d = z || b;
    return this.add([`<<${dict}${z ? '/Filter/FlateDecode' : ''}/Length ${d.length}>>\nstream\n`, d, '\nendstream']);
  }
  alpha(a) {
    const k = Math.round(a * 100) / 100;
    if (!this.gs.has(k)) this.gs.set(k, this.add(`<</Type/ExtGState/ca ${k}/CA ${k}>>`));
    return '/G' + Math.round(k * 100);
  }
  use(F) {
    if (!this.fonts.has(F.k)) this.fonts.set(F.k, { F, used: new Map() });
    return this.fonts.get(F.k);
  }
  /* Rohe Bildpunkte: Farbe und Deckkraft getrennt, jeweils mit PNG-Vorhersage vorverdichtet */
  async pixels(cv) {
    const w = cv.width,
      hh = cv.height,
      d = cv.getContext('2d').getImageData(0, 0, w, hh).data;
    let al = false;
    for (let i = 3; i < d.length; i += 4)
      if (d[i] < 255) {
        al = true;
        break;
      }
    const pack = async (n, at) => {
      const row = w * n + 1,
        b = new Uint8Array(row * hh);
      for (let y = 0; y < hh; y++) {
        b[y * row] = 2;
        for (let x = 0; x < w; x++)
          for (let c = 0; c < n; c++) b[y * row + 1 + x * n + c] = at(x, y, c) - (y ? at(x, y - 1, c) : 0);
      }
      const z = await deflate(b);
      return z ? { z, dp: `/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors ${n}/Columns ${w}>>` } : null;
    };
    const base = `/Type/XObject/Subtype/Image/Width ${w}/Height ${hh}/BitsPerComponent 8`;
    let mask = '',
      main = null;
    if (al) {
      const m = await pack(1, (x, y) => d[(y * w + x) * 4 + 3]);
      if (m) mask = `/SMask ${await this.stream(`${base}/ColorSpace/DeviceGray${m.dp}`, m.z, true)} 0 R`;
    }
    if (!al || mask) main = await pack(3, (x, y, c) => d[(y * w + x) * 4 + c]);
    if (!main || main.z.length > 350000) {
      const f = h('canvas', { width: w, height: hh }),
        x = f.getContext('2d');
      if (mask) {
        const o = x.createImageData(w, hh);
        for (let i = 0; i < d.length; i += 4) {
          const e = d[i + 3] ? 0 : 255;
          o.data[i] = d[i] | e;
          o.data[i + 1] = d[i + 1] | e;
          o.data[i + 2] = d[i + 2] | e;
          o.data[i + 3] = 255;
        }
        x.putImageData(o, 0, 0);
      } else {
        x.fillStyle = '#fff';
        x.fillRect(0, 0, w, hh);
        x.drawImage(cv, 0, 0);
      }
      const j = new Uint8Array(await (await toBlob(f, 'image/jpeg', 0.9)).arrayBuffer());
      if (!main || j.length < main.z.length * 0.45)
        return this.stream(`${base}/ColorSpace/DeviceRGB/Filter/DCTDecode${mask}`, j, true);
    }
    return this.stream(`${base}/ColorSpace/DeviceRGB${mask}${main.dp}`, main.z, true);
  }
  /* Bild vorbereiten. need: längste Kante, die für 260 dpi gebraucht wird */
  async image(img, blob, need) {
    const nw = img.naturalWidth || 1,
      nh = img.naturalHeight || 1,
      k = Math.min(1, need * 1.5 < Math.max(nw, nh) ? need / Math.max(nw, nh) : 1);
    if (blob && blob.type === 'image/jpeg' && k === 1) {
      const b = new Uint8Array(await blob.arrayBuffer()),
        j = jpegHead(b);
      if (j && j.c !== 4 && j.orient <= 1)
        return this.stream(
          `/Type/XObject/Subtype/Image/Width ${j.w}/Height ${j.h}/BitsPerComponent 8/ColorSpace/Device${j.c === 1 ? 'Gray' : 'RGB'}/Filter/DCTDecode`,
          b,
          true
        );
    }
    const svg = blob && blob.type === 'image/svg+xml',
      s = svg ? need / Math.max(nw, nh) : k,
      cv = h('canvas', { width: Math.max(1, Math.round(nw * s)), height: Math.max(1, Math.round(nh * s)) }),
      x = cv.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, cv.width, cv.height);
    if (blob && blob.type === 'image/jpeg') {
      const b = new Uint8Array(await (await toBlob(cv, 'image/jpeg', 0.88)).arrayBuffer());
      return this.stream(
        `/Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/BitsPerComponent 8/ColorSpace/DeviceRGB/Filter/DCTDecode`,
        b,
        true
      );
    }
    return this.pixels(cv);
  }
  async blob() {
    const res = {};
    for (const { F, used } of this.fonts.values()) {
      const raw = Uint8Array.from(atob(F.z), c => c.charCodeAt(0)),
        file = await this.stream(`/Filter/FlateDecode/Length1 ${F.l}`, raw, true),
        ds = this.add(
          `<</Type/FontDescriptor/FontName/${F.n}/Flags 4/FontBBox[${F.b.join(' ')}]/ItalicAngle 0/Ascent ${Math.round(F.a * 1000)}/Descent ${-Math.round(F.d * 1000)}/CapHeight ${F.cap}/StemV ${(F.k / 5) | 0}/FontFile2 ${file} 0 R>>`
        ),
        u = [...used].sort((a, b) => a[0] - b[0]);
      const cid = this.add(
          `<</Type/Font/Subtype/CIDFontType2/BaseFont/${F.n}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${ds} 0 R/DW 600/W[${u.map(([g]) => `${g}[${F.w[g]}]`).join('')}]/CIDToGIDMap/Identity>>`
        ),
        hx = n => n.toString(16).padStart(4, '0').toUpperCase(),
        ch = [];
      for (let i = 0; i < u.length; i += 100)
        ch.push(
          `${Math.min(100, u.length - i)} beginbfchar\n${u
            .slice(i, i + 100)
            .map(([g, c]) => `<${hx(g)}> <${hx(c)}>`)
            .join('\n')}\nendbfchar`
        );
      const cm = await this.stream(
        '',
        latin(
          `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo <</Registry (Adobe) /Ordering (UCS) /Supplement 0>> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${ch.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`
        )
      );
      res['F' + F.k] = this.add(
        `<</Type/Font/Subtype/Type0/BaseFont/${F.n}/Encoding/Identity-H/DescendantFonts[${cid} 0 R]/ToUnicode ${cm} 0 R>>`
      );
    }
    const ref = o =>
        Object.entries(o)
          .map(([k, v]) => `/${k} ${v} 0 R`)
          .join(''),
      rs = this.add(
        `<</Font<<${ref(res)}>>/ExtGState<<${ref(Object.fromEntries([...this.gs].map(([k, v]) => ['G' + Math.round(k * 100), v])))}>>/XObject<<${ref(Object.fromEntries([...this.im.values()].filter(Boolean).map(v => ['I' + v, v])))}>>>>`
      ),
      kids = [];
    for (const p of this.pages) {
      const c = await this.stream('', latin(p.ops.join('\n'))),
        an = p.links.map(([x, y, w, hh, u]) =>
          this.add(
            `<</Type/Annot/Subtype/Link/Rect[${[x * 0.75, p.h - (y + hh) * 0.75, (x + w) * 0.75, p.h - y * 0.75].map(px).join(' ')}]/Border[0 0 0]/A<</S/URI/URI(${u.replace(/[()\\]/g, '\\$&')})>>>>`
          )
        );
      kids.push(
        this.add(
          `<</Type/Page/Parent ${this.tree} 0 R/MediaBox[0 0 ${px(p.w)} ${px(p.h)}]/Rotate 0/Resources ${rs} 0 R/Contents ${c} 0 R${an.length ? `/Annots[${an.map(a => a + ' 0 R').join(' ')}]` : ''}>>`
        )
      );
    }
    this.o[this.tree - 1] = `<</Type/Pages/Count ${kids.length}/Kids[${kids.map(k => k + ' 0 R').join(' ')}]>>`;
    let out = '';
    if (this.marks.length > 1) {
      const root = this.add(null),
        first = this.o.length + 1;
      this.marks.forEach(([t, p], i) =>
        this.add(
          `<</Title ${pdfHex(t)}/Parent ${root} 0 R/Dest[${kids[p]} 0 R/Fit]${i ? `/Prev ${first + i - 1} 0 R` : ''}${i < this.marks.length - 1 ? `/Next ${first + i + 1} 0 R` : ''}>>`
        )
      );
      this.o[root - 1] =
        `<</Type/Outlines/First ${first} 0 R/Last ${first + this.marks.length - 1} 0 R/Count ${this.marks.length}>>`;
      out = `/Outlines ${root} 0 R`;
    }
    const z = n => String(n).padStart(2, '0'),
      d = new Date(),
      dt = `(D:${d.getUTCFullYear()}${z(d.getUTCMonth() + 1)}${z(d.getUTCDate())}${z(d.getUTCHours())}${z(d.getUTCMinutes())}${z(d.getUTCSeconds())}Z)`,
      inf = this.add(
        `<</Title ${pdfHex(this.info.title || 'PEC')}${this.info.author ? `/Author ${pdfHex(this.info.author)}` : ''}/Creator ${pdfHex('PEC-App ' + APP_VERSION)}/Producer ${pdfHex('PEC-App ' + APP_VERSION)}/CreationDate ${dt}/ModDate ${dt}>>`
      ),
      cat = this.add(
        `<</Type/Catalog/Pages ${this.tree} 0 R${out}/Lang(de-DE)/PageLayout/SinglePage/ViewerPreferences<</DisplayDocTitle true>>>>`
      );
    const parts = [new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55, 10, 37, 226, 227, 207, 211, 10])],
      off = [];
    let n = parts[0].length;
    const put = b => {
      const x = typeof b === 'string' ? latin(b) : b;
      parts.push(x);
      n += x.length;
    };
    this.o.forEach((x, i) => {
      off.push(n);
      put(`${i + 1} 0 obj\n`);
      for (const b of [].concat(x)) put(b);
      put('\nendobj\n');
    });
    const at = n;
    put(
      `xref\n0 ${off.length + 1}\n0000000000 65535 f \n${off.map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${off.length + 1}/Root ${cat} 0 R/Info ${inf} 0 R>>\nstartxref\n${at}\n%%EOF\n`
    );
    return new Blob(parts, { type: 'application/pdf' });
  }
}
/* Größe, Farbkanäle und Ausrichtung aus dem Kopf eines JPEG */
function jpegHead(b) {
  if (b[0] !== 255 || b[1] !== 216) return null;
  let i = 2,
    orient = 1;
  while (i < b.length - 9) {
    if (b[i] !== 255) return null;
    const m = b[i + 1];
    if (m === 255) {
      i++;
      continue;
    }
    const L = (b[i + 2] << 8) | b[i + 3];
    if (m === 225 && b[i + 4] === 69 && b[i + 5] === 120) {
      const v = new DataView(b.buffer, b.byteOffset + i + 10, L - 8),
        le = v.getUint16(0) === 0x4949;
      try {
        const q = v.getUint32(4, le),
          n = v.getUint16(q, le);
        for (let k = 0; k < n; k++)
          if (v.getUint16(q + 2 + k * 12, le) === 0x112) orient = v.getUint16(q + 10 + k * 12, le);
      } catch {
        /* keine Angabe */
      }
    }
    if (m >= 192 && m <= 207 && m !== 196 && m !== 200 && m !== 204)
      return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8], c: b[i + 9], orient };
    i += 2 + L;
  }
  return null;
}

/* Safari meldet Maße von Teilen eines Textes nur in ganzen Pixeln. Dann zählen die Breiten aus der Schrift, sonst wackeln die Abstände. */
const wholePx = () => {
  const s = h('span', { style: { position: 'absolute', left: '.37px', font: '400 13.3px "PEC Sans"' } }, 'Messung'),
    r = document.createRange();
  document.body.append(s);
  const w = [
    [1, 3],
    [2, 6]
  ].every(([a, b]) => {
    r.setStart(s.firstChild, a);
    r.setEnd(s.firstChild, b);
    const q = r.getClientRects()[0];
    return !!q && Number.isInteger(q.width);
  });
  s.remove();
  return w;
};
/* Eine Seite zeichnen. Gemessen wird im fertigen Layout; Drehung und Skalierung werden dabei kurz ausgesetzt und im PDF nachgebildet. */
function drawPage(pdf, pg) {
  const B = pg.getBoundingClientRect(),
    X0 = B.left,
    Y0 = B.top,
    W = B.width,
    H = B.height,
    ops = [`.75 0 0 -.75 0 ${px(H * 0.75)} cm`],
    links = [],
    rg = document.createRange();
  let cf = '',
    cs0 = '',
    ga = 1;
  const stack = [];
  const push = () => {
      stack.push([cf, cs0, ga]);
      ops.push('q');
    },
    pop = () => {
      [cf, cs0, ga] = stack.pop();
      ops.push('Q');
    },
    op = a => {
      a = Math.round(Math.max(0, Math.min(1, a)) * 100) / 100;
      if (a !== ga) {
        ops.push(pdf.alpha(a) + ' gs');
        ga = a;
      }
    },
    rgbs = c => `${px(c[0])} ${px(c[1])} ${px(c[2])}`;
  const fill = c => {
      const s = rgbs(c) + ' rg';
      if (s !== cf) ops.push((cf = s));
    },
    stroke = c => {
      const s = rgbs(c) + ' RG';
      if (s !== cs0) ops.push((cs0 = s));
    },
    box = r => ({ x: r.left - X0, y: r.top - Y0, w: r.width, h: r.height });
  const path = segs =>
      segs.map(([c, ...p]) => (c === 'Z' ? 'h' : p.map(px).join(' ') + ' ' + c.toLowerCase())).join('\n'),
    map = (segs, m) =>
      segs.map(([c, ...p]) => {
        const o = [c];
        for (let i = 0; i < p.length; i += 2)
          o.push(m.a * p[i] + m.c * p[i + 1] + m.e, m.b * p[i] + m.d * p[i + 1] + m.f);
        return o;
      });
  const shape = (segs, f, o, even) => {
      op(f[3] * o);
      fill(f);
      ops.push(path(segs), even ? 'f*' : 'f');
    },
    line = (segs, c, w, o, dash) => {
      op(c[3] * o);
      stroke(c);
      ops.push(`${px(w)} w`, `[${dash || ''}] 0 d`, path(segs), 'S');
      if (dash) ops.push('[] 0 d');
    };
  const glyphs = (F, cs) => cs.map(c => F.m.get(c.codePointAt(0))),
    show = (F, chars, xs, y, fs, it) => {
      const U = pdf.use(F),
        G = glyphs(F, chars);
      let s = '<',
        x = xs[0],
        open = true;
      G.forEach((g, i) => {
        U.used.has(g) || U.used.set(g, chars[i].codePointAt(0));
        if (i && Math.abs(xs[i] - x) > fs * 0.004) {
          s += `>${px(((x - xs[i]) * 1000) / fs)}<`;
          x = xs[i];
        }
        s += g.toString(16).padStart(4, '0');
        x += (F.w[g] * fs) / 1000;
      });
      const sp = F.m.get(32);
      U.used.set(sp, 32);
      s += sp.toString(16).padStart(4, '0');
      ops.push(`BT /F${F.k} ${px(fs)} Tf 1 0 ${it ? '.2126' : '0'} -1 ${px(xs[0])} ${px(y)} Tm [${s}>] TJ ET`);
    };
  /* Zeichen, die die Schrift nicht kennt (Emojis, seltene Symbole), zeichnet der Browser als kleines Bild */
  const odd = (s, x, y, fs, cs, c, o) => {
    const k = 4,
      key = [s, fs, cs.fontWeight, cs.color].join();
    if (!pdf.im.has(key)) {
      const cv = h('canvas'),
        t = cv.getContext('2d'),
        f = `${cs.fontStyle} ${cs.fontWeight} ${fs * k}px ${cs.fontFamily}`;
      t.font = f;
      cv.width = Math.ceil(t.measureText(s).width + fs * k * 0.3);
      cv.height = Math.ceil(fs * k * 1.6);
      t.font = f;
      t.fillStyle = `rgb(${c
        .slice(0, 3)
        .map(v => Math.round(v * 255))
        .join()})`;
      t.fillText(s, fs * k * 0.1, fs * k * 1.15);
      pdf.im.set(key, null);
      pdf.late.push([key, cv]);
    }
    push();
    op(c[3] * o);
    const cv = pdf.late.find(l => l[0] === key)[1];
    ops.push(
      `${px(cv.width / k)} 0 0 ${px(-cv.height / k)} ${px(x - fs * 0.1)} ${px(y - fs * 1.15 + cv.height / k)} cm`,
      { im: key }
    );
    pop();
  };
  const text = (t, cs, o) => {
    const s = t.data;
    if (!/\S/.test(s)) return;
    const fs = parseFloat(cs.fontSize),
      F = fontFor(+cs.fontWeight || 400, /tabular/.test(cs.fontVariantNumeric)),
      c = rgbaOf(cs.color),
      up = cs.textTransform === 'uppercase',
      it = cs.fontStyle !== 'normal',
      auto = (cs.hyphens || cs.webkitHyphens) === 'auto',
      re = /\S+/g,
      ls = parseFloat(cs.letterSpacing) || 0;
    if (!fs || c[3] === 0) return;
    let m,
      pen = null;
    const gap = (F.w[F.m.get(32)] * fs) / 1000 + ls;
    const at = (a, b) => {
        rg.setStart(t, a);
        rg.setEnd(t, b);
        return [...rg.getClientRects()].filter(r => r.width > 0 || r.height > 0);
      },
      at1 = (a, b) => {
        const q = at(a, b),
          w = q.filter(r => r.width > 0);
        return (w.length ? w : q).pop();
      };
    /* Safari: der Anfang eines Textstücks stimmt genau, alles danach ist abgerundet */
    const edge = (a, r) => {
      if (a && !/\S/.test(s.slice(0, a))) {
        const q = at(0, 1)[0];
        if (q && q.width > 0 && Math.abs(q.top - r.top) < 1.5) return q.left + gap;
      }
      return r.left;
    };
    /* at1: Chromium meldet nach einem weichen Trennstrich zuerst dessen Rechteck, erst danach das des Zeichens */
    const word = (a, b, r, soft) => {
      const base = r.top - Y0 + (r.height - (F.a + F.d) * fs) / 2 + F.a * fs,
        ch = [],
        ix = [];
      for (let i = a; i < b;) {
        const q = String.fromCodePoint(s.codePointAt(i));
        if (q !== '\u00ad' && q !== '\u200b' && q !== '\ufe0f') {
          ch.push(up ? q.toUpperCase().slice(0, q.length) : q);
          ix.push(i);
        }
        i += q.length;
      }
      if (!ch.length) return;
      const known = ch.every(q => F.m.has(q.codePointAt(0))),
        nat = known ? ch.reduce((n, q) => n + (F.w[F.m.get(q.codePointAt(0))] * fs) / 1000 + ls, 0) : 0;
      let xs;
      const x0 = !pdf.whole
        ? r.left - X0
        : pen &&
            Math.abs(pen.t - r.top) < 1.5 &&
            a === pen.i + 1 &&
            pen.x > r.left - X0 - 0.6 &&
            pen.x < r.left - X0 + 1.6
          ? pen.x
          : edge(a, r) - X0;
      pen = known ? { t: r.top, i: b, x: x0 + nat + gap } : null;
      if (known && (pdf.whole || (!soft && Math.abs(nat - r.width) < 0.3))) {
        let x = x0;
        xs = ch.map(q => {
          const v = x;
          x += (F.w[F.m.get(q.codePointAt(0))] * fs) / 1000 + ls;
          return v;
        });
      } else
        xs = ix.map((i, k) => {
          const q = at1(i, i + ch[k].length);
          return q ? q.left - X0 : NaN;
        });
      xs = xs.map((v, i) => (Number.isNaN(v) ? (i ? xs[i - 1] : r.left - X0) : v));
      if (soft && ch[ch.length - 1] !== '-') {
        const l = ch[ch.length - 1],
          g = F.m.get(l.codePointAt(0));
        ch.push('-');
        xs.push(xs[xs.length - 1] + (g === undefined ? fs * 0.6 : (F.w[g] * fs) / 1000 + ls));
      }
      for (let i = 0; i < ch.length;) {
        const k = F.m.has(ch[i].codePointAt(0));
        let j = i + 1;
        while (j < ch.length && F.m.has(ch[j].codePointAt(0)) === k) j++;
        if (k) {
          op(c[3] * o);
          fill(c);
          show(F, ch.slice(i, j), xs.slice(i, j), base, fs, it);
        } else for (let q = i; q < j; q++) odd(ch[q], xs[q], base, fs, cs, c, o);
        i = j;
      }
    };
    while ((m = re.exec(s))) {
      const a = m.index,
        b = a + m[0].length,
        R = at(a, b);
      if (!R.length) continue;
      if (R.length === 1 || R.every(r => Math.abs(r.top - R[0].top) < fs * 0.4)) {
        word(
          a,
          b,
          R.length === 1
            ? R[0]
            : { left: Math.min(...R.map(r => r.left)), top: R[0].top, height: R[0].height, width: -1 },
          false
        );
        continue;
      }
      let p = a,
        cur = null;
      for (let i = a; i <= b;) {
        const n = i < b ? String.fromCodePoint(s.codePointAt(i)).length : 1,
          r = i < b ? at1(i, i + n) : null;
        if (i === b || (r && cur && Math.abs(r.top - cur.top) > fs * 0.4)) {
          if (cur) {
            const e = s[i - 1],
              soft = i < b && (e === '\u00ad' || (auto && /\p{L}/u.test(e || '') && /\p{L}/u.test(s[i])));
            word(p, i, { left: cur.left, top: cur.top, height: cur.height, width: -1 }, soft);
          }
          p = i;
          cur = r;
        } else if (!cur) cur = r;
        i += n;
      }
    }
  };
  const side = (cs, k) => {
      const w = parseFloat(cs[`border${k}Width`]) || 0,
        st = cs[`border${k}Style`];
      return w && st !== 'none' && st !== 'hidden' ? { w, c: rgbaOf(cs[`border${k}Color`]), st } : null;
    },
    dashOf = s => (s.st === 'dashed' ? `${px(s.w * 3)} ${px(s.w * 2.4)}` : s.st === 'dotted' ? `0 ${px(s.w * 2)}` : '');
  const borders = (cs, r, rad, o, mid) => {
    const s = ['Top', 'Right', 'Bottom', 'Left'].map(k => side(cs, k));
    if (!s.some(Boolean)) return;
    const [t, ri, bo, l] = s;
    if (!mid && s.every(q => q && q.w === t.w && String(q.c) === String(t.c) && q.st === t.st)) {
      if (t.c[3])
        line(
          roundSegs(
            r.x + t.w / 2,
            r.y + t.w / 2,
            r.w - t.w,
            r.h - t.w,
            rad.map(v => Math.max(0, v - t.w / 2))
          ),
          t.c,
          t.w,
          o,
          dashOf(t)
        );
      return;
    }
    const d = mid ? 0 : 0.5,
      L = (q, x1, y1, x2, y2) =>
        q &&
        q.c[3] &&
        line(
          [
            ['M', x1, y1],
            ['L', x2, y2]
          ],
          q.c,
          q.w,
          o,
          dashOf(q)
        );
    L(t, r.x, r.y + (t ? t.w * d : 0), r.x + r.w, r.y + (t ? t.w * d : 0));
    L(bo, r.x, r.y + r.h - (bo ? bo.w * d : 0), r.x + r.w, r.y + r.h - (bo ? bo.w * d : 0));
    L(l, r.x + (l ? l.w * d : 0), r.y, r.x + (l ? l.w * d : 0), r.y + r.h);
    L(ri, r.x + r.w - (ri ? ri.w * d : 0), r.y, r.x + r.w - (ri ? ri.w * d : 0), r.y + r.h);
  };
  const svg = (el, r, o) => {
    for (const n of el.querySelectorAll('path,rect,circle,ellipse,line,polyline,polygon')) {
      if (n.closest('defs,clipPath,mask')) continue;
      const c = getComputedStyle(n),
        m = n.getCTM();
      if (!m || c.display === 'none' || c.visibility === 'hidden') continue;
      let a = o;
      for (let p = n; p && p !== el; p = p.parentNode) a *= parseFloat(getComputedStyle(p).opacity);
      const M = { a: m.a, b: m.b, c: m.c, d: m.d, e: m.e + r.x, f: m.f + r.y },
        seg = map(segsOf(n), M),
        f = c.fill !== 'none' && !c.fill.startsWith('url') ? rgbaOf(c.fill) : null,
        st = c.stroke !== 'none' && !c.stroke.startsWith('url') ? rgbaOf(c.stroke) : null,
        k = c.vectorEffect === 'non-scaling-stroke' ? 1 : Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)),
        w = (parseFloat(c.strokeWidth) || 0) * k;
      if (f && f[3] && n.localName !== 'line')
        shape(seg, [...f.slice(0, 3), f[3] * parseFloat(c.fillOpacity)], a, c.fillRule === 'evenodd');
      if (st && st[3] && w) {
        ops.push(
          `${{ butt: 0, round: 1, square: 2 }[c.strokeLinecap] || 0} J ${{ miter: 0, round: 1, bevel: 2 }[c.strokeLinejoin] || 0} j`
        );
        line(
          seg,
          [...st.slice(0, 3), st[3] * parseFloat(c.strokeOpacity)],
          w,
          a,
          c.strokeDasharray === 'none'
            ? ''
            : c.strokeDasharray
                .split(/[ ,]+/)
                .map(v => px(parseFloat(v) * k))
                .join(' ')
        );
        ops.push('0 J 0 j');
      }
    }
  };
  const walk = (el, up) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none') return;
    const o = up * parseFloat(cs.opacity);
    if (o < 0.004) return;
    const tf = cs.transform;
    let undo = null;
    if (tf && tf !== 'none') {
      const old = el.getAttribute('style'),
        og = cs.transformOrigin.split(' ').map(parseFloat);
      el.style.setProperty('transform', 'none', 'important');
      const r = box(el.getBoundingClientRect()),
        ox = r.x + og[0],
        oy = r.y + og[1],
        m = new DOMMatrix(tf);
      push();
      ops.push(
        `${[m.a, m.b, m.c, m.d, m.a * -ox + m.c * -oy + m.e + ox, m.b * -ox + m.d * -oy + m.f + oy].map(v => (px(v).length > 12 ? v.toFixed(5) : String(Math.round(v * 1e6) / 1e6))).join(' ')} cm`
      );
      undo = () => {
        if (old === null) el.removeAttribute('style');
        else el.setAttribute('style', old);
        pop();
      };
    }
    const vis = cs.visibility !== 'hidden',
      r = box(el.getBoundingClientRect()),
      cell = cs.display === 'table-cell' || cs.display === 'table-row',
      mid = cell && cs.borderCollapse === 'collapse',
      rad = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(k => {
        const v = cs[`border${k}Radius`],
          n = parseFloat(v) || 0;
        return Math.min(v.includes('%') ? (n / 100) * Math.min(r.w, r.h) : n, r.w / 2, r.h / 2);
      });
    if (vis) {
      const bg = rgbaOf(cs.backgroundColor);
      if (bg[3])
        for (const q of cs.display === 'inline' ? [...el.getClientRects()].map(box) : [r])
          if (q.w && q.h)
            shape(
              rad.some(Boolean)
                ? roundSegs(q.x, q.y, q.w, q.h, rad)
                : [['M', q.x, q.y], ['L', q.x + q.w, q.y], ['L', q.x + q.w, q.y + q.h], ['L', q.x, q.y + q.h], ['Z']],
              bg,
              o
            );
      if (!(cs.display === 'table-row' && !mid) && cs.display !== 'inline') borders(cs, r, rad, o, mid);
    }
    const tag = el.localName;
    if (tag === 'svg') {
      if (vis) svg(el, r, o);
      if (undo) undo();
      return;
    }
    if (tag === 'img') {
      const id = pdf.im.get(el.src);
      if (vis && id && el.naturalWidth) {
        const v = k => parseFloat(cs[k]) || 0,
          x = r.x + v('paddingLeft') + v('borderLeftWidth'),
          y = r.y + v('paddingTop') + v('borderTopWidth'),
          w = r.w - (x - r.x) - v('paddingRight') - v('borderRightWidth'),
          hh = r.h - (y - r.y) - v('paddingBottom') - v('borderBottomWidth'),
          nw = el.naturalWidth,
          nh = el.naturalHeight,
          fit = cs.objectFit,
          k =
            fit === 'cover'
              ? Math.max(w / nw, hh / nh)
              : fit === 'contain' || fit === 'scale-down'
                ? Math.min(w / nw, hh / nh)
                : 0,
          dw = k ? nw * k : w,
          dh = k ? nh * k : hh;
        push();
        if (rad.some(Boolean) || fit === 'cover') ops.push(path(roundSegs(x, y, w, hh, rad)), 'W n');
        op(o);
        ops.push(`${px(dw)} 0 0 ${px(-dh)} ${px(x + (w - dw) / 2)} ${px(y + (hh - dh) / 2 + dh)} cm`, `/I${id} Do`);
        pop();
      }
      if (undo) undo();
      return;
    }
    const clip =
      cs.overflowX !== 'visible' &&
      (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1 || rad.some(Boolean));
    if (clip) {
      push();
      const b = k => parseFloat(cs[`border${k}Width`]) || 0;
      ops.push(
        path(
          roundSegs(
            r.x + b('Left'),
            r.y + b('Top'),
            r.w - b('Left') - b('Right'),
            r.h - b('Top') - b('Bottom'),
            rad.map((v, i) => Math.max(0, v - b(i ? 'Top' : 'Left')))
          )
        ),
        'W n'
      );
    }
    const deco = cs.textDecorationLine || '';
    if (vis && /underline|line-through/.test(deco) && cs.display === 'inline') {
      const fs = parseFloat(cs.fontSize),
        F = fontFor(400),
        c = rgbaOf(cs.color);
      for (const q of el.getClientRects()) {
        const b = q.top - Y0 + (q.height - (F.a + F.d) * fs) / 2 + F.a * fs,
          y = /under/.test(deco) ? b + fs * 0.13 : b - fs * 0.3;
        if (q.width)
          line(
            [
              ['M', q.left - X0, y],
              ['L', q.right - X0, y]
            ],
            c,
            Math.max(0.6, fs * 0.055),
            o
          );
      }
    }
    if (tag === 'a' && /^https?:/.test(el.getAttribute('href') || ''))
      for (const q of el.getClientRects()) links.push([q.left - X0, q.top - Y0, q.width, q.height, el.href]);
    for (const n of el.childNodes) {
      if (n.nodeType === 3) {
        if (vis) text(n, cs, o);
      } else if (n.nodeType === 1) walk(n, o);
    }
    if (clip) pop();
    if (undo) undo();
  };
  walk(pg, 1);
  pdf.pages.push({ w: W * 0.75, h: H * 0.75, ops, links });
  if (pg.dataset.mark) pdf.marks.push([pg.dataset.mark, pdf.pages.length - 1]);
}
/* Aufzählungszeichen sind keine Elemente; hier werden welche daraus */
function realMarkers(root) {
  for (const li of $$('li', root)) {
    const p = li.parentElement;
    if (!p || getComputedStyle(li).listStyleType === 'none') continue;
    const ol = p.localName === 'ol',
      deep = $$('ul,ol', root).filter(x => x !== p && x.contains(p)).length % 2;
    li.style.listStyle = 'none';
    li.style.position = 'relative';
    li.prepend(
      h(
        'span.li-m',
        ol
          ? `${[...p.children].filter(x => x.localName === 'li').indexOf(li) + (p.start || 1)}.`
          : deep
            ? '\u2013'
            : '\u2022'
      )
    );
  }
}
/* #pdf → Datei */
async function pagesToPdf(info) {
  const root = $('#pdf'),
    imgs = $$('img', root),
    pdf = new Pdf(info);
  pdf.late = [];
  pdf.whole = wholePx();
  await Promise.all(imgs.map(i => (i.decode ? i.decode().catch(() => {}) : null)));
  if (document.fonts) await document.fonts.ready;
  realMarkers(root);
  for (const f of $$('.fit', root)) autofit(f);
  const need = new Map(),
    blobs = new Map([...Med.values()].map(m => [m.url, m.blob]));
  for (const i of imgs) {
    const r = i.getBoundingClientRect(),
      k = i.dataset.k ? +i.dataset.k : 1;
    if (i.naturalWidth)
      need.set(i.src, [i, Math.max(need.has(i.src) ? need.get(i.src)[1] : 0, Math.max(r.width, r.height) * k * 2.7)]);
  }
  for (const [src, [i, n]] of need)
    try {
      pdf.im.set(src, await pdf.image(i, blobs.get(src), Math.max(80, n)));
    } catch {
      /* unlesbares Bild bleibt leer */
    }
  for (const pg of root.children) {
    drawPage(pdf, pg);
    await new Promise(r => setTimeout(r));
  }
  for (const [key, cv] of pdf.late) pdf.im.set(key, await pdf.pixels(cv));
  for (const p of pdf.pages) p.ops = p.ops.map(x => (typeof x === 'string' ? x : `/I${pdf.im.get(x.im)} Do`));
  return pdf.blob();
}
