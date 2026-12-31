/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
'use strict';
/* PEC-App – Grundfunktionen. Keine externen Abhängigkeiten, läuft direkt aus der Datei. */
const APP_VERSION = '1.1.2';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

/* DOM-Helfer: h('div.klasse#id', {attr, onclick}, kinder…) */
function h(sel, ...args) {
  const m = sel.match(/^([a-z][a-z0-9]*)?(.*)$/i);
  const el = document.createElement(m[1] || 'div');
  (m[2] || '').replace(/([.#])([\w-]+)/g, (_, t, n) => {
    if (t === '.') el.classList.add(n);
    else el.id = n;
  });
  let i = 0;
  const p = args[0];
  if (p && typeof p === 'object' && !p.nodeType && !Array.isArray(p)) {
    i = 1;
    for (const [k, v] of Object.entries(p)) {
      if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'class')
        String(v)
          .split(/\s+/)
          .filter(Boolean)
          .forEach(c => el.classList.add(c));
      else if (k === 'style' && typeof v === 'object')
        for (const [a, b] of Object.entries(v)) {
          if (b != null) {
            if (a.startsWith('--')) el.style.setProperty(a, b);
            else el.style[a] = b;
          }
        }
      else if (k === 'value' || k === 'checked' || k === 'selected' || k === 'muted' || k === 'indeterminate')
        el[k] = v;
      else if (k === 'rich') el.append(cleanHtml(v));
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  const add = c => {
    if (c == null || c === false || c === true) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.append(c.nodeType ? c : String(c));
  };
  for (; i < args.length; i++) add(args[i]);
  return el;
}
/* Kinder ersetzen, leere Einträge und Listen wie bei h() */
const fill = (el, ...k) => el.replaceChildren(...k.flat(9).filter(c => c != null && c !== false && c !== true));
/* Wie fill, lässt aber alles stehen, wenn das Neue genauso aussieht. Sonst ginge ein Klick verloren, der einen Knopf
   genau beim Neuzeichnen trifft. Klickfunktionen lesen deshalb beim Klick P.st und nie eine vorher gemerkte Kopie. */
const refill = (el, ...k) => {
  const n = h('div', k);
  if (n.innerHTML !== el.innerHTML) el.replaceChildren(...n.childNodes);
};
function ic(n, s = 18) {
  const t = document.createElement('span');
  t.innerHTML = `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  return t.firstChild;
}
/* Schaltfläche: btn('Text', {icon, kind, onclick, title, disabled}) */
function btn(label, o = {}) {
  const { icon, kind, small, key, ...rest } = o;
  if (!label && rest.title && !rest['aria-label']) rest['aria-label'] = rest.title;
  return h(
    'button.btn' + (kind ? '.' + kind : '') + (small ? '.small' : '') + (label ? '' : '.icon'),
    { type: 'button', ...rest },
    icon && ic(icon, small ? 16 : 18),
    label && h('span', label),
    key && h('kbd', key)
  );
}
function field(label, input, hint) {
  const id = input.id || (input.id = 'f' + uid());
  return h('div.field', h('label', { for: id }, label), input, hint && h('p.hint', hint));
}
function inp(value, on, o = {}) {
  return h('input.in', {
    type: 'text',
    value: value ?? '',
    oninput: e => on(e.target.value, e),
    autocomplete: 'off',
    ...o
  });
}
function area(value, on, o = {}) {
  const t = h('textarea.in', {
    oninput: e => {
      grow();
      on(e.target.value, e);
    },
    rows: 3,
    ...o
  });
  t.value = value ?? '';
  const grow = () => {
    if (o.nogrow || !t.isConnected) return;
    t.style.height = 'auto';
    t.style.height = Math.min(560, t.scrollHeight + 2) + 'px';
  };
  requestAnimationFrame(grow);
  return t;
}
function num(value, on, o = {}) {
  return h('input.in.num', {
    type: 'number',
    value: value ?? '',
    inputmode: 'numeric',
    oninput: e => {
      const v = parseFloat(e.target.value);
      on(Number.isFinite(v) ? v : null, e);
    },
    ...o
  });
}
function check(label, value, on, hint) {
  const c = h('input', { type: 'checkbox', checked: !!value, onchange: e => on(e.target.checked) });
  return h('label.check', c, h('span', label, hint && h('small', hint)));
}
function select(value, opts, on, o = {}) {
  const s = h(
    'select.in',
    { onchange: e => on(e.target.value), ...o },
    opts.map(([v, l]) => h('option', { value: v, selected: v === value }, l))
  );
  s.value = value;
  return s;
}
function seg(value, opts, on, label) {
  const g = h('div.seg', { role: 'radiogroup', 'aria-label': label || '' });
  opts.forEach(([v, l, icon]) =>
    g.append(
      h(
        'button',
        {
          type: 'button',
          role: 'radio',
          'aria-checked': String(v === value),
          title: icon ? l : null,
          onclick: () => {
            $$('button', g).forEach(b => b.setAttribute('aria-checked', 'false'));
            g.children[opts.findIndex(o => o[0] === v)].setAttribute('aria-checked', 'true');
            on(v);
          }
        },
        icon ? ic(icon, 16) : l
      )
    )
  );
  return g;
}
const uid = () => {
  const a = new Uint32Array(2);
  crypto.getRandomValues(a);
  return (a[0].toString(36) + a[1].toString(36)).slice(0, 10);
};
const clone = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const nf = n => (Math.round(n * 100) / 100).toLocaleString('de-DE');
const pts = n => nf(n).replace('-', '\u2212');
/* Trennstellen für lange Namen in schmalen Spalten */
const soft = s =>
  String(s || '')
    .replace(/\(([^()]{1,12})\)/g, m => m.replace(/-/g, '\u2011').replace(/ /g, '\u00a0'))
    .replace(/([/])(?=\S)/g, '$1\u200b')
    .replace(
      /([a-zäöüß]{4})(stoffwechsel|doppler|screening|elektrophorese|plethysmo|enzyme|messung|pathologi|toleranz|untersuchung|diagnostik|szintigraphie|punktion|biopsie)/g,
      '$1\u00ad$2'
    );
const sgn = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '\u00b1') + nf(Math.abs(n));
const pl = (n, a, b) => `${nf(n)} ${n === 1 ? a : b}`;
const fmtDate = s => {
  const d = new Date(s);
  return isNaN(d) ? '' : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
};
const fmtTime = s => {
  const d = new Date(s);
  return isNaN(d) ? '' : d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
};
const fmtSize = b =>
  b > 1048576 ? nf(Math.round(b / 104857.6) / 10) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const debounce = (f, ms) => {
  let t;
  const g = (...a) => {
    clearTimeout(t);
    t = setTimeout(() => f(...a), ms);
  };
  g.now = (...a) => {
    clearTimeout(t);
    return f(...a);
  };
  g.stop = () => clearTimeout(t);
  return g;
};
const plain = html => {
  const d = new DOMParser().parseFromString(
    String(html || '').replace(/<(br|\/p|\/div|\/li)[^>]*>/gi, '\n'),
    'text/html'
  );
  return d.body.textContent.replace(/\n{3,}/g, '\n\n').trim();
};
const slug = s =>
  (s || 'Fall')
    .normalize('NFC')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'Fall';
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/* Nur erlaubte Formatierungen übernehmen – .pec-Dateien stammen von anderen Personen. */
const TAGS = {
  B: 1,
  STRONG: 1,
  I: 1,
  EM: 1,
  U: 1,
  S: 1,
  STRIKE: 1,
  SUB: 1,
  SUP: 1,
  BR: 1,
  P: 1,
  DIV: 1,
  UL: 1,
  OL: 1,
  LI: 1,
  SPAN: 1,
  FONT: 1
};
const STYLES = [
  'color',
  'background-color',
  'font-weight',
  'font-style',
  'text-decoration',
  'text-decoration-line',
  'text-align',
  'vertical-align',
  'font-size'
];
function cleanHtml(html) {
  const src = new DOMParser().parseFromString(String(html || ''), 'text/html').body,
    out = document.createDocumentFragment();
  const walk = (from, to, depth) => {
    for (const n of from.childNodes) {
      if (n.nodeType === 3) {
        to.append(n.nodeValue);
        continue;
      }
      if (n.nodeType !== 1 || depth > 40) continue;
      const tag = n.tagName;
      if (
        tag === 'SCRIPT' ||
        tag === 'STYLE' ||
        tag === 'TITLE' ||
        tag === 'TEMPLATE' ||
        tag === 'IFRAME' ||
        tag === 'OBJECT'
      )
        continue;
      if (!TAGS[tag]) {
        walk(n, to, depth + 1);
        if (/^(H[1-6]|TR|SECTION|ARTICLE|BLOCKQUOTE)$/.test(tag)) to.append(document.createElement('br'));
        continue;
      }
      const e = document.createElement(tag === 'FONT' ? 'span' : tag);
      if (tag === 'FONT' && /^#[0-9a-f]{3,8}$|^[a-z]+$/i.test(n.getAttribute('color') || ''))
        e.style.color = n.getAttribute('color');
      for (const s of STYLES) {
        const v = n.style && n.style.getPropertyValue(s);
        if (v && !/url|expression|javascript/i.test(v)) e.style.setProperty(s, v);
      }
      to.append(e);
      walk(n, e, depth + 1);
    }
  };
  walk(src, out, 0);
  return out;
}
const cleanStr = html => {
  const d = document.createElement('div');
  d.append(cleanHtml(html));
  return d.innerHTML;
};

/* Lokaler Speicher – fällt still aus, wenn der Browser ihn sperrt. */
const LS = {
  get(k, d) {
    try {
      const v = localStorage.getItem('pec.' + k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('pec.' + k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
  del(k) {
    try {
      localStorage.removeItem('pec.' + k);
    } catch {
      /* gesperrt */
    }
  }
};
const DB = {
  p: null,
  open() {
    return (
      this.p ||
      (this.p = new Promise((r, j) => {
        try {
          const q = indexedDB.open('pec-app', 1);
          q.onupgradeneeded = () => q.result.createObjectStore('kv');
          q.onsuccess = () => r(q.result);
          q.onerror = () => j(q.error);
          q.onblocked = () => j(new Error('blockiert'));
        } catch (e) {
          j(e);
        }
      }))
    );
  },
  async run(mode, f) {
    try {
      const d = await this.open();
      return await new Promise((r, j) => {
        const t = d.transaction('kv', mode),
          q = f(t.objectStore('kv'));
        t.oncomplete = () => r(q.result);
        t.onerror = t.onabort = () => j(t.error);
      });
    } catch {
      return undefined;
    }
  },
  get(k) {
    return this.run('readonly', s => s.get(k));
  },
  async set(k, v) {
    return (await this.run('readwrite', s => s.put(v, k))) !== undefined;
  },
  del(k) {
    return this.run('readwrite', s => s.delete(k));
  }
};

/* Einstellungen dieses Browsers (nicht Teil der .pec-Datei) */
const S_DEFAULT = {
  theme: 'auto',
  stageTheme: 'auto',
  scoreMode: 'dauerhaft',
  minZero: false,
  joker: false,
  meta: 'immer',
  sound: true,
  mirror: false,
  nTeams: 4,
  teams: ['Team 1', 'Team 2', 'Team 3', 'Team 4', 'Team 5', 'Team 6'],
  keys: ['key:1', 'key:2', 'key:3', 'key:4', 'key:5', 'key:6'],
  lockWrong: true,
  stageBuzz: false,
  buzzMode: 'team',
  accent: 'blau',
  accentHex: '#6b4fa3',
  season: 'auto',
  aiProvider: 'openai',
  aiModel: {},
  aiBase: 'http://localhost:11434/v1',
  aiRemember: false
};
const S = Object.assign(clone(S_DEFAULT), LS.get('settings', {}));
const saveS = () => LS.set('settings', S);
const media = window.matchMedia('(prefers-color-scheme: dark)');
const appTheme = () => (S.theme === 'auto' ? (media.matches ? 'dark' : 'light') : S.theme);
const stageTheme = () => (S.stageTheme === 'auto' ? appTheme() : S.stageTheme);

/* Hinweise und Dialoge */
function toast(msg, kind = '', ms = 4200) {
  let box = $('#toasts');
  if (!box) document.body.append((box = h('div#toasts', { 'aria-live': 'polite' })));
  const top = $$('dialog[open]').pop();
  (top || document.body).append(box);
  const t = h('div.toast', { class: kind, role: kind === 'err' ? 'alert' : 'status' }, msg);
  box.append(t);
  setTimeout(() => t.remove(), kind === 'err' ? Math.max(ms, 8000) : ms);
  return t;
}
/* dlg({title, body, actions:[[Text, Rückgabewert, Art]], wide}) → Promise mit Rückgabewert */
function dlg({ title, body, actions, wide, cls, onclose }) {
  return new Promise(res => {
    let done = false;
    const fin = v => {
      if (done) return;
      done = true;
      d.close();
      d.remove();
      onclose && onclose(v);
      res(v);
    };
    const d = h(
      'dialog.dlg' + (wide ? '.wide' : ''),
      {
        class: cls || '',
        'aria-label': title,
        oncancel: e => {
          e.preventDefault();
          if ($$('dialog[open]').pop() === d) fin(null);
        }
      },
      h('header', h('h2', title), btn('', { icon: 'x', kind: 'ghost', title: 'Schließen', onclick: () => fin(null) })),
      h('div.dlg-body', typeof body === 'function' ? body(fin) : body),
      actions !== null &&
        h(
          'footer',
          (actions || [['Schließen', null]]).map(([l, v, k]) =>
            btn(l, {
              kind: k || 'ghost',
              onclick: async () => {
                const r = typeof v === 'function' ? await v(d) : v;
                if (r !== false || typeof v !== 'function') fin(r);
              }
            })
          )
        )
    );
    d.addEventListener('mousedown', e => {
      if (e.target === d) d.dataset.out = '1';
      else delete d.dataset.out;
    });
    d.addEventListener('click', e => {
      if (e.target === d && d.dataset.out && !wide) fin(null);
    });
    document.body.append(d);
    d.showModal();
    const f =
      $('[autofocus]', d) || $('.dlg-body input,.dlg-body textarea,.dlg-body select', d) || $('footer .primary', d);
    if (f) f.focus();
  });
}
const ask = (title, text, yes = 'Ja', kind = 'primary', no = 'Abbrechen') =>
  dlg({
    title,
    body: h('p', text),
    actions: [
      [no, false],
      [yes, true, kind]
    ]
  });

/* Töne ohne Dateien */
const Snd = {
  c: null,
  play(kind) {
    if (!S.sound) return;
    try {
      const c = this.c || (this.c = new (window.AudioContext || window.webkitAudioContext)());
      if (c.state === 'suspended') c.resume();
      const seq =
        {
          buzz: [
            [196, 0, 0.16, 'square'],
            [147, 0.12, 0.3, 'square']
          ],
          end: [
            [660, 0, 0.16],
            [660, 0.22, 0.16],
            [520, 0.44, 0.4]
          ],
          ok: [
            [523, 0, 0.12],
            [659, 0.11, 0.12],
            [784, 0.22, 0.3]
          ],
          no: [
            [220, 0, 0.2, 'triangle'],
            [165, 0.18, 0.4, 'triangle']
          ],
          tick: [[880, 0, 0.05]]
        }[kind] || [];
      for (const [f, t, d, w] of seq) {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = w || 'sine';
        o.frequency.value = f;
        const v = w === 'square' ? 0.06 : 0.16,
          a = c.currentTime + t;
        g.gain.setValueAtTime(0, a);
        g.gain.linearRampToValueAtTime(v, a + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, a + d);
        o.connect(g).connect(c.destination);
        o.start(a);
        o.stop(a + d + 0.03);
      }
    } catch {
      /* kein Ton verfügbar */
    }
  }
};
