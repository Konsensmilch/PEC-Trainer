/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* .pec-Format. Regeln für alle Zeiten:
   1. Felder werden nur ergänzt, nie umgedeutet oder entfernt. 2. Lesen wird nie verweigert.
   3. Unbekannte Felder, Modi, Elemente und Dateien bleiben beim Speichern erhalten.
   4. Neue Folienelemente bringen ein Feld „fallback“ (Text oder Bild) für ältere Versionen mit.
   5. Der Fall enthält seinen eigenen Diagnostik-Katalog samt Preisen, Laborparametern und Regeln. */
const FORMAT = 1;
const MODES = [
  { id: 'blick', name: 'Blickdiagnosen' },
  { id: 'dd', name: 'Differentialdiagnosen' },
  { id: 'mc', name: 'Multiple-Choice-Fragen' },
  { id: 'klinik', name: 'Klinischer Fall' },
  { id: 'praxis', name: 'Praktische Aufgaben', later: true }
];
const MODEIC = { blick: 'scan-eye', dd: 'split', mc: 'list-checks', klinik: 'stethoscope', praxis: 'hand' };
const RULES = {
  blick: { time: 30, answer: 5, right: 30, wrong: 15 },
  dd: { image: 30, phase: 30, ranks: [150, 125, 100, 75, 50, 25], pts: { img: 5, vd: 15, dd: 10, diag: 5, th: 10 } },
  mc: { time: 60, wrongPct: 50 },
  klinik: { time: 90, right: 250, wrong: 125, others: 10, buzz: 30, split: false, request: 15, solve: 30, arrows: true }
};
let C = null; // geöffneter Fall
const F = { name: '', handle: null, dirty: false, manifest: null, extra: new Map(), newer: false, warn: [] };
const Med = new Map(); // Medien-ID → {blob, url}

const EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
  'image/bmp': 'bmp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/ogg': 'ogv',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/webm': 'weba'
};
const typeOf = name => {
  const e = (name.split('.').pop() || '').toLowerCase();
  const hit = Object.entries(EXT).find(([, x]) => x === e);
  return hit ? hit[0] : e === 'jpeg' ? 'image/jpeg' : e === 'm4v' ? 'video/mp4' : '';
};
const kindOf = id => {
  const t = (C && C.media[id] && C.media[id].type) || '';
  return t.startsWith('video') ? 'video' : t.startsWith('audio') ? 'audio' : 'image';
};
const mediaUrl = id => {
  const m = Med.get(id);
  return m ? m.url : '';
};
function putMedia(id, blob) {
  const o = Med.get(id);
  if (o) URL.revokeObjectURL(o.url);
  Med.set(id, { blob, url: URL.createObjectURL(blob) });
}
function dropMedia() {
  for (const m of Med.values()) URL.revokeObjectURL(m.url);
  Med.clear();
}

/* Fehlendes ergänzen, Vorhandenes und Unbekanntes unverändert lassen */
const isO = x => x && typeof x === 'object' && !Array.isArray(x);
const def = (o, k, v) => {
  if (o[k] === undefined || o[k] === null) o[k] = v;
  return o[k];
};
const defA = (o, k) => {
  if (!Array.isArray(o[k])) o[k] = [];
  return o[k];
};
const defO = (o, k) => {
  if (!isO(o[k])) o[k] = {};
  return o[k];
};
function normSlide(s) {
  def(s, 'id', uid());
  def(s, 'bg', 'auto');
  defA(s, 'els');
  def(s, 'note', '');
  s.els = s.els.filter(isO);
  s.els.forEach(e => {
    def(e, 'id', uid());
    def(e, 't', 'text');
    for (const [k, v] of [
      ['x', 100],
      ['y', 100],
      ['w', 400],
      ['h', 200],
      ['r', 0]
    ])
      if (!Number.isFinite(e[k])) e[k] = v;
  });
  return s;
}
const normSlides = o => {
  o.slides = defA(o, 'slides').filter(isO).map(normSlide);
};
function normalizeCase(c) {
  def(c, 'format', 'pec-case');
  def(c, 'v', FORMAT);
  const m = defO(c, 'meta');
  for (const k of ['title', 'author', 'org', 'role', 'created', 'modified', 'info']) def(m, k, '');
  def(m, 'logo', '');
  defO(c, 'rules');
  defO(c, 'media');
  for (const [k, x] of Object.entries(c.media)) if (!isO(x)) delete c.media[k];
  const M = defO(c, 'modes');
  const b = defO(M, 'blick');
  b.items = defA(b, 'items').filter(isO);
  b.items.forEach(x => {
    def(x, 'id', uid());
    defA(x, 'media');
    for (const k of ['question', 'solution', 'accept', 'text', 'note']) def(x, k, '');
    normSlides(x);
  });
  const d = defO(M, 'dd');
  d.sets = defA(d, 'sets').filter(isO);
  d.sets.forEach(x => {
    def(x, 'id', uid());
    for (const k of ['title', 'intro', 'vd', 'dd', 'diag', 'th', 'note']) def(x, k, '');
    x.images = defA(x, 'images').filter(isO);
    x.images.forEach(i => {
      def(i, 'id', uid());
      def(i, 'media', '');
      def(i, 'finding', '');
    });
    normSlides(x);
  });
  const q = defO(M, 'mc');
  q.columns = defA(q, 'columns').filter(isO);
  q.columns.forEach((k, i) => {
    def(k, 'title', i + 1 + '. Studienjahr');
    k.q = defA(k, 'q').filter(isO);
    k.q.forEach((x, j) => {
      def(x, 'id', uid());
      def(x, 'value', (j + 1) * 20);
      for (const f of ['text', 'expl', 'note']) def(x, f, '');
      defA(x, 'media');
      defA(x, 'options');
      def(x, 'correct', -1);
      normSlides(x);
    });
  });
  const kl = defO(M, 'klinik');
  kl.cases = defA(kl, 'cases').filter(isO);
  kl.cases.forEach(x => {
    def(x, 'id', uid());
    const p = defO(x, 'patient');
    def(p, 'name', '');
    def(p, 'age', '');
    def(p, 'sex', '');
    const v = defO(x, 'vignette');
    def(v, 'text', '');
    defA(v, 'media');
    x.diagnoses = defA(x, 'diagnoses').filter(isO);
    x.diagnoses.forEach(g => {
      def(g, 'id', uid());
      def(g, 'name', '');
      def(g, 'accept', '');
    });
    def(x, 'explain', '');
    def(x, 'note', '');
    defA(x, 'tree');
    defO(x, 'params');
    defO(x, 'findings');
    if (!x.tree.length) {
      x.tree = catalogTree();
      x.cat = CATVER;
    } else if (!x.cat && isCat1(x.tree)) arrangeTree(x, false);
    for (const f of Object.values(x.findings))
      if (isO(f)) {
        def(f, 'state', 'leer');
        def(f, 'text', '');
        defA(f, 'media');
      }
    normSlides(x);
  });
  defO(M, 'praxis');
  return c;
}
/* Umrechnungen alter Formatstände. Eintrag n hebt Version n auf n+1. Einträge werden nie gelöscht. */
const MIGRATE = { 0: c => c };
const rules = (c = C) => {
  const r = clone(RULES);
  for (const [k, v] of Object.entries((c && c.rules) || {}))
    r[k] = isO(v)
      ? { ...(r[k] || {}), ...v, ...(k === 'dd' && isO(v.pts) ? { pts: { ...RULES.dd.pts, ...v.pts } } : {}) }
      : v;
  return r;
};

/* Was ist enthalten? */
const mcFilled = q =>
  !!(q && (String(q.text).trim() || q.media.length) && q.options.filter(o => String(o).trim()).length > 1);
const mcAll = c => c.modes.mc.columns.flatMap(k => k.q);
const ddFilled = s => !!s && s.images.some(i => i.media);
function modeCount(c, id) {
  const M = c.modes;
  if (id === 'blick') return M.blick.items.filter(x => x.media.length).length;
  if (id === 'dd') return M.dd.sets.filter(ddFilled).length;
  if (id === 'mc') return mcAll(c).filter(mcFilled).length;
  if (id === 'klinik') return M.klinik.cases.filter(k => k.vignette.text.trim() || k.vignette.media.length).length;
  return 0;
}
const modeInfo = (c, id) => {
  const n = modeCount(c, id);
  if (!n) return id === 'praxis' ? 'folgt in einer späteren Version' : 'nicht enthalten';
  if (id === 'blick') return pl(n, 'Bild', 'Bilder');
  if (id === 'dd') {
    const s = c.modes.dd.sets.find(ddFilled);
    return n > 1
      ? pl(n, 'Fall', 'Fälle')
      : pl(s.images.filter(i => i.media).length, 'Bild', 'Bilder') + ' und 4 Phasen';
  }
  if (id === 'mc') return pl(n, 'Frage', 'Fragen');
  return pl(n, 'Fall', 'Fälle');
};

function emptyCase() {
  return normalizeCase({ format: 'pec-case', v: FORMAT, meta: { created: new Date().toISOString() }, modes: {} });
}
const README = `Diese .pec-Datei gehört zur PEC-App (Paul-Ehrlich-Contest Training).
Sie ist ein gewöhnliches ZIP-Archiv: case.json enthält alle Inhalte als Text, der Ordner media die Bilder und Videos.
Die Dateiendung lässt sich zum Nachsehen in .zip ändern. Bitte nichts umbenennen, wenn die Datei weiter in der App benutzt werden soll.
`;
async function packCase(c, stamp = true) {
  if (stamp) c.meta.modified = new Date().toISOString();
  if (!c.meta.created) c.meta.created = c.meta.modified || new Date().toISOString();
  const all = c.media,
    probe = JSON.stringify({ ...c, media: undefined }),
    used = {};
  for (const [id, m] of Object.entries(all)) if (probe.includes(id)) used[id] = m;
  const man = {
    ...(F.manifest || {}),
    format: 'pec',
    formatVersion: Math.max(FORMAT, (F.manifest && F.manifest.formatVersion) || 0),
    app: 'PEC-App',
    appVersion: APP_VERSION,
    title: c.meta.title,
    author: c.meta.author,
    created: c.meta.created,
    modified: c.meta.modified
  };
  const files = [
    ['mimetype', 'application/x-pec'],
    ['manifest.json', JSON.stringify(man, null, 1)],
    ['case.json', JSON.stringify({ ...c, media: used }, null, 1)],
    ['LIESMICH.txt', README]
  ];
  for (const [id, m] of Object.entries(used)) {
    const b = Med.get(id);
    if (b) files.push([m.file || (m.file = `media/${id}.${EXT[m.type] || 'bin'}`), b.blob]);
  }
  const names = new Set(files.map(f => f[0]));
  for (const [n, b] of F.extra) if (!names.has(n)) files.push([n, b]);
  return zipFiles(files);
}
/* Datei lesen → Fall. Wirft verständliche Fehlermeldungen. */
async function readPec(blob) {
  let z;
  const td = new TextDecoder(),
    warn = [];
  if (blob.size < 30)
    throw new Error('Die Datei ist leer. Vielleicht wurde sie nicht vollständig kopiert oder liegt nur in der Cloud.');
  try {
    z = await unzipFiles(blob);
  } catch {
    throw new Error(
      'Diese Datei lässt sich nicht als .pec-Datei lesen. Vielleicht ist sie beschädigt oder hat ein anderes Format.'
    );
  }
  const pre = [...z.keys()].find(n => /(^|\/)case\.json$/.test(n));
  if (!pre)
    throw new Error(
      [...z.keys()].some(n => n.startsWith('ppt/'))
        ? 'Das ist eine PowerPoint-Datei. Sie lässt sich hier nicht direkt öffnen.'
        : 'In dieser Datei steckt kein PEC-Fall.'
    );
  const root = pre.slice(0, -9);
  let c,
    man = {};
  try {
    c = JSON.parse(td.decode(await z.get(pre).data()));
  } catch {
    throw new Error('Der Inhalt der Datei ist beschädigt und lässt sich nicht lesen.');
  }
  try {
    if (z.has(root + 'manifest.json')) man = JSON.parse(td.decode(await z.get(root + 'manifest.json').data()));
  } catch {
    warn.push('Die Dateiangaben sind beschädigt, der Fall selbst ist lesbar.');
  }
  if (!isO(c)) throw new Error('Der Inhalt der Datei ist beschädigt und lässt sich nicht lesen.');
  for (let v = Number.isFinite(c.v) ? c.v : 0; v < FORMAT; v++) if (MIGRATE[v]) c = MIGRATE[v](c) || c;
  if (!(c.v > FORMAT)) c.v = FORMAT;
  normalizeCase(c);
  const known = new Set([pre, root + 'manifest.json', root + 'mimetype', root + 'LIESMICH.txt']),
    blobs = new Map();
  let bad = 0,
    miss = 0;
  for (const [id, m] of Object.entries(c.media)) {
    const n = root + (m.file || `media/${id}.${EXT[m.type] || 'bin'}`),
      e = z.get(n);
    if (!e) {
      miss++;
      continue;
    }
    known.add(n);
    try {
      const b = await e.data();
      if (crc32(b) !== e.crc) bad++;
      blobs.set(id, new Blob([b], { type: m.type || typeOf(n) }));
      if (!m.type) m.type = typeOf(n);
    } catch {
      bad++;
    }
  }
  if (miss) warn.push(pl(miss, 'Bild oder Video fehlt', 'Bilder oder Videos fehlen') + ' in der Datei.');
  if (bad) warn.push(pl(bad, 'Bild oder Video ist', 'Bilder oder Videos sind') + ' beschädigt.');
  const extra = new Map();
  for (const [n, e] of z)
    if (!known.has(n))
      try {
        extra.set(n.startsWith(root) ? n.slice(root.length) : n, new Blob([await e.data()]));
      } catch {
        /* unlesbarer Zusatz */
      }
  const newer = (man.formatVersion || c.v) > FORMAT;
  return { c, man, blobs, extra, warn, newer };
}
function adoptCase(r, name = '', handle = null) {
  dropMedia();
  C = r.c;
  for (const [id, b] of r.blobs) putMedia(id, b);
  Object.assign(F, { name, handle, dirty: false, manifest: r.man, extra: r.extra, newer: r.newer, warn: r.warn });
}
function newFile(c) {
  dropMedia();
  C = c;
  Object.assign(F, { name: '', handle: null, dirty: true, manifest: null, extra: new Map(), newer: false, warn: [] });
}

/* Medien aufnehmen: verkleinern, Aufnahmeort und andere versteckte Angaben entfernen */
const MAXPX = 2560;
function jpegStrip(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let p = 2,
    orient = 1;
  const out = [b.subarray(0, 2)];
  while (p < b.length - 4) {
    if (b[p] !== 0xff) return null;
    const k = b[p + 1];
    if (k === 0xff) {
      p++;
      continue;
    }
    if (k === 0xda) break;
    const len = (b[p + 2] << 8) | b[p + 3],
      s = b.subarray(p, p + 2 + len);
    if (k === 0xe1) {
      if (s[4] === 0x45 && s[5] === 0x78) {
        const d = new DataView(s.buffer, s.byteOffset + 10, s.length - 10);
        try {
          const le = d.getUint16(0) === 0x4949,
            o = d.getUint32(4, le),
            n = d.getUint16(o, le);
          for (let i = 0; i < n; i++)
            if (d.getUint16(o + 2 + i * 12, le) === 0x0112) orient = d.getUint16(o + 10 + i * 12, le);
        } catch {
          /* unvollständig */
        }
      }
    } else if (k !== 0xed && k !== 0xfe) out.push(s);
    p += 2 + len;
  }
  out.push(b.subarray(p));
  return { blob: new Blob(out, { type: 'image/jpeg' }), orient };
}
function pngStrip(b) {
  const out = [b.subarray(0, 8)],
    d = new DataView(b.buffer, b.byteOffset);
  let p = 8;
  while (p + 12 <= b.length) {
    const n = d.getUint32(p),
      t = String.fromCharCode(...b.subarray(p + 4, p + 8));
    if (!/^(tEXt|iTXt|zTXt|eXIf|tIME)$/.test(t)) out.push(b.subarray(p, p + 12 + n));
    p += 12 + n;
    if (t === 'IEND') break;
  }
  return new Blob(out, { type: 'image/png' });
}
const loadImg = url =>
  new Promise((r, j) => {
    const i = new Image();
    i.onload = () => r(i);
    i.onerror = () => j(new Error('Bild nicht lesbar'));
    i.src = url;
  });
const toBlob = (cv, t, q) =>
  new Promise((r, j) => cv.toBlob(b => (b ? r(b) : j(new Error('Bild nicht umwandelbar'))), t, q));
async function importMedia(file, extra = {}) {
  const type = file.type || typeOf(file.name || ''),
    id = 'm' + uid(),
    meta = { name: file.name || 'Bild', type, title: '', author: '', license: '', source: '', ...extra };
  let blob = file;
  if (type.startsWith('image/')) {
    let orient = 1;
    const buf = new Uint8Array(await file.arrayBuffer());
    if (type === 'image/jpeg') {
      const s = jpegStrip(buf);
      if (s) {
        blob = s.blob;
        orient = s.orient;
      }
    } else if (type === 'image/png') {
      try {
        blob = pngStrip(buf);
      } catch {
        blob = file;
      }
    }
    const url = URL.createObjectURL(orient > 1 ? file : blob);
    let img;
    try {
      img = await loadImg(url);
    } catch {
      URL.revokeObjectURL(url);
      throw new Error(
        `„${meta.name}“ kann dieser Browser nicht anzeigen. Bitte das Bild vorher als JPG oder PNG speichern.`
      );
    }
    let w = img.naturalWidth || 1000,
      hh = img.naturalHeight || 700;
    const big = Math.max(w, hh) > MAXPX,
      heavy = blob.size > 5e6;
    if (type !== 'image/svg+xml' && type !== 'image/gif' && (orient > 1 || big || heavy)) {
      const k = Math.min(1, MAXPX / Math.max(w, hh)),
        cv = h('canvas', { width: Math.round(w * k), height: Math.round(hh * k) }),
        x = cv.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(img, 0, 0, cv.width, cv.height);
      let alpha = false;
      if (type !== 'image/jpeg') {
        const d = x.getImageData(0, 0, cv.width, cv.height).data;
        for (let i = 3; i < d.length; i += 4 * 97)
          if (d[i] < 250) {
            alpha = true;
            break;
          }
      }
      blob = await toBlob(cv, alpha ? 'image/png' : 'image/jpeg', 0.9);
      meta.type = blob.type;
      w = cv.width;
      hh = cv.height;
    }
    URL.revokeObjectURL(url);
    meta.w = w;
    meta.h = hh;
  } else if (type.startsWith('video/') || type.startsWith('audio/')) {
    const url = URL.createObjectURL(file),
      v = document.createElement(type.startsWith('video/') ? 'video' : 'audio');
    v.preload = 'metadata';
    const ok = await new Promise(r => {
      v.onloadedmetadata = () => r(true);
      v.onerror = () => r(false);
      setTimeout(() => r(null), 6000);
      v.src = url;
    });
    meta.w = v.videoWidth || 1280;
    meta.h = v.videoHeight || 720;
    meta.dur = Number.isFinite(v.duration) ? Math.round(v.duration) : 0;
    URL.revokeObjectURL(url);
    v.removeAttribute('src');
    if (ok === false)
      throw new Error(
        `„${meta.name}“ kann dieser Browser nicht abspielen. Am sichersten funktionieren MP4 (H.264) und MP3.`
      );
  } else throw new Error(`„${meta.name}“ ist kein unterstütztes Bild, Video oder Audio.`);
  C.media[id] = meta;
  putMedia(id, blob);
  return id;
}
/* Logo einfarbig machen: dunkle Bildteile deckend, helle durchsichtig */
async function importLogo(file) {
  const url = URL.createObjectURL(file);
  let img;
  try {
    img = await loadImg(url);
  } catch {
    throw new Error('Dieses Logo kann der Browser nicht lesen. Bitte PNG, JPG oder SVG verwenden.');
  }
  const W = img.naturalWidth || 600,
    H = img.naturalHeight || 300,
    k = Math.min(1, 900 / Math.max(W, H)),
    cv = h('canvas', { width: Math.max(1, Math.round(W * k)), height: Math.max(1, Math.round(H * k)) }),
    x = cv.getContext('2d');
  x.drawImage(img, 0, 0, cv.width, cv.height);
  URL.revokeObjectURL(url);
  const d = x.getImageData(0, 0, cv.width, cv.height),
    p = d.data;
  let lo = 1,
    hi = 0;
  const L = new Float32Array(p.length / 4);
  for (let i = 0, j = 0; i < p.length; i += 4, j++) {
    const l = (p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114) / 255;
    L[j] = l;
    if (p[i + 3] > 128) {
      if (l < lo) lo = l;
      if (l > hi) hi = l;
    }
  }
  const onlyWhite = lo > 0.75; // weißes Logo auf durchsichtigem Grund
  for (let i = 0, j = 0; i < p.length; i += 4, j++) {
    const a = p[i + 3] / 255;
    p[i] = p[i + 1] = p[i + 2] = 0;
    p[i + 3] = Math.round(255 * a * (onlyWhite ? 1 : clamp((1 - L[j]) / Math.max(0.05, 1 - lo), 0, 1)));
  }
  x.putImageData(d, 0, 0);
  const blob = await toBlob(cv, 'image/png'),
    id = 'm' + uid();
  C.media[id] = {
    name: 'Logo',
    type: 'image/png',
    w: cv.width,
    h: cv.height,
    title: '',
    author: '',
    license: '',
    source: ''
  };
  putMedia(id, blob);
  return id;
}
const credit = id => {
  const m = C && C.media[id];
  if (!m || !(m.author || m.license)) return '';
  return [m.author, m.license].filter(Boolean).join(', ');
};
