/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Farbthemen: Aus einer Kontrastfarbe entstehen alle Abstufungen für App, Beamer und PDF, hell und dunkel.
   Gerechnet wird in OKLCH, weil gleiche Helligkeitswerte dort auch gleich hell aussehen. */
const THEMES = [
  ['blau', 'Nachtblau', '#1d3f72', '#c8891c'],
  ['ozean', 'Ozeangrün', '#004b5a', '#d8693f'],
  ['tanne', 'Tannengrün', '#1f5a41', '#c06f3c'],
  ['bordeaux', 'Bordeaux', '#7c1f3a', '#2b8d89'],
  ['pflaume', 'Pflaume', '#58306f', '#b1912b'],
  ['kupfer', 'Kupfer', '#8f4518', '#2b7396'],
  ['graphit', 'Graphit', '#39424e', '#c5782a']
];
const Col = {
  hex(v) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(v || '').trim());
    if (!m) return null;
    const x = m[1].toLowerCase();
    return '#' + (x.length === 3 ? [...x].map(c => c + c).join('') : x);
  },
  rgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255].map(c => c / 255);
  },
  lin: c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
  gam: c => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055),
  lum(h) {
    const [r, g, b] = this.rgb(h).map(this.lin);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  },
  con(a, b) {
    const x = this.lum(a),
      y = this.lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  },
  lch(h) {
    const [r, g, b] = this.rgb(h).map(this.lin),
      l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
      m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
      s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
  },
  /* OKLCH → Hex; liegt die Farbe außerhalb von sRGB, sinkt nur die Sättigung */
  of(L, C, H) {
    for (let c = C; ; c -= 0.004) {
      const a = Math.max(0, c) * Math.cos((H * Math.PI) / 180),
        b = Math.max(0, c) * Math.sin((H * Math.PI) / 180),
        l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
        m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
        s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
      const v = [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
      ];
      if (c <= 0 || v.every(x => x >= -0.0008 && x <= 1.0008))
        return (
          '#' +
          v
            .map(x =>
              Math.round(clamp(this.gam(clamp(x, 0, 1)), 0, 1) * 255)
                .toString(16)
                .padStart(2, '0')
            )
            .join('')
        );
    }
  },
  /* Helligkeit in Richtung dir verschieben, bis der Kontrast zu allen Gründen reicht */
  until(h, grounds, min, dir) {
    let [L, C, H] = this.lch(h),
      x = h;
    L = clamp(L, 0.03, 0.985);
    while (!grounds.every(g => this.con(x, g) >= min) && L > 0.02 && L < 0.995) {
      L += dir * 0.008;
      x = this.of(L, C, H);
    }
    return x;
  },
  on(h) {
    const w = '#ffffff',
      [, , H] = this.lch(h),
      d = this.of(0.14, 0.015, H);
    return this.con(w, h) >= 4.5 || this.con(w, h) >= this.con(d, h) ? w : d;
  },
  /* Gegenfarbe: im Farbkreis gegenüber, Sättigung und Helligkeit so gewählt, dass sie neben der Hauptfarbe steht statt gegen sie */
  comp(h) {
    const [, C, H] = this.lch(h);
    return C < 0.02 ? '#c5782a' : this.of(0.64, clamp(C * 1.05, 0.09, 0.14), (H + 180) % 360);
  }
};
function palette(base, second) {
  const [L0, C0, H0] = Col.lch(base),
    grey = C0 < 0.012,
    H = grey ? 255 : H0,
    c = (k, max) => (grey ? Math.min(0.004, max) : Math.min(C0 * k, max)),
    two = second || Col.comp(base),
    [L2, C2, H2] = Col.lch(two),
    mk = dark => {
      const o = dark
        ? {
            bg: Col.of(0.178, c(0.1, 0.013), H),
            panel: Col.of(0.222, c(0.12, 0.016), H),
            fg: Col.of(0.945, c(0.05, 0.006), H),
            mut: Col.of(0.735, c(0.14, 0.018), H),
            line: Col.of(0.315, c(0.16, 0.02), H),
            line2: Col.of(0.415, c(0.2, 0.025), H),
            soft: Col.of(0.283, c(0.32, 0.034), H),
            soft2: Col.of(0.35, c(0.5, 0.055), H),
            thumb: Col.of(0.375, c(0.3, 0.032), H)
          }
        : {
            bg: Col.of(0.972, c(0.05, 0.006), H),
            panel: '#ffffff',
            fg: Col.of(0.215, c(0.16, 0.02), H),
            mut: Col.of(0.475, c(0.18, 0.024), H),
            line: Col.of(0.912, c(0.07, 0.009), H),
            line2: Col.of(0.835, c(0.1, 0.014), H),
            soft: Col.of(0.952, c(0.13, 0.016), H),
            soft2: Col.of(0.905, c(0.26, 0.034), H),
            thumb: '#ffffff'
          };
      o.fill = dark ? Col.until(L0 < 0.5 ? Col.of(0.5, Math.min(C0 * 1.15, 0.17), H0) : base, [o.panel], 2.2, 1) : base;
      o.fillfg = Col.on(o.fill);
      const [fl, fc, fh] = Col.lch(o.fill);
      o.fillh = Col.of(clamp(fl + (o.fillfg === '#ffffff' ? (fl < 0.3 ? 0.055 : -0.05) : 0.05), 0.05, 0.97), fc, fh);
      o.acc = dark
        ? Col.until(Col.of(Math.max(L0, 0.79), Math.min(C0, 0.115), H0), [o.soft2], 4.6, 1)
        : Col.until(base, [o.bg, o.soft], 4.7, -1);
      o.acc2 = dark
        ? Col.until(Col.of(Math.max(L2, 0.8), Math.min(C2, 0.12), H2), [o.soft], 4.6, 1)
        : Col.until(two, [o.bg, o.soft], 4.6, -1);
      o.fill2 = dark ? Col.of(clamp(L2, 0.66, 0.8), C2, H2) : two;
      o.fill2fg = Col.on(o.fill2);
      return o;
    },
    st = (o, dark) => ({ ...o, bg: dark ? Col.of(0.15, c(0.1, 0.012), H) : '#ffffff' });
  const l = mk(false),
    d = mk(true);
  return { base, two, light: l, dark: d, sl: st(l, false), sd: st(d, true) };
}
const accentOf = () => {
  const t = THEMES.find(x => x[0] === S.accent);
  return t ? [t[2], t[3]] : [Col.hex(S.accentHex) || THEMES[0][2], null];
};
let Pal = null;
function accentCss() {
  Pal = palette(...accentOf());
  const v = o =>
      Object.entries(o)
        .map(([k, x]) => `--${k}:${x}`)
        .join(';'),
    only = (o, ...k) => v(Object.fromEntries(k.map(x => [x, o[x]]))),
    at = t => ['.stage', '.thumb', '.slide-ed', '.sw', '.pr-sl', '.scene'].map(x => `${x}[data-theme=${t}]`).join(),
    tone = ['fg', 'mut', 'line', 'acc', 'acc2', 'soft', 'soft2'];
  return `[data-theme=light]{${v(Pal.light)}}[data-theme=dark]{${v(Pal.dark)}}${at('light')},#pdf{${v(Pal.sl)}}${at('dark')}{${v(Pal.sd)}}.stage.onlight,.slide.onlight{${only(Pal.sl, ...tone)}}.stage.ondark,.slide.ondark{${only(Pal.sd, ...tone)}}`;
}
/* Themenfarben in die App und in das Beamer-Fenster schreiben */
function applyAccent() {
  const css = accentCss();
  for (const d of [document, typeof Beamer !== 'undefined' && Beamer.on ? Beamer.w.document : null])
    if (d) {
      let s = d.getElementById('pec-acc');
      if (!s) {
        s = d.createElement('style');
        s.id = 'pec-acc';
        d.head.append(s);
      }
      s.textContent = css;
    }
  const l = $('link[rel=icon]');
  if (l)
    l.href =
      'data:image/svg+xml,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${Pal.light.fill}"/><path d="M9.500 25V7h7.700c4 0 6.600 2.300 6.600 5.900s-2.600 5.900-6.600 5.900h-3.700V25z M13.500 15.400h3.300c1.900 0 3-1 3-2.500s-1.100-2.500-3-2.500h-3.300z" fill="${Pal.light.fillfg}"/></svg>`
      );
}
/* Auswahl in den Einstellungen */
function themePicker(on) {
  const box = h('div.thp', { role: 'radiogroup', 'aria-label': 'Farbthema' }),
    own = h('div.thown'),
    draw = () => {
      const tile = (id, name, a, b) =>
          h(
            'button.tht',
            {
              type: 'button',
              role: 'radio',
              'aria-checked': String(S.accent === id),
              onclick: () => {
                S.accent = id;
                done();
              }
            },
            h('span.thc', { style: { background: a } }, h('i', { style: { background: b } })),
            h('b', name)
          ),
        hx = Col.hex(S.accentHex) || '#6b4fa3';
      box.replaceChildren(
        ...THEMES.map(([id, n, a, b]) => tile(id, n, a, b)),
        tile('eigen', 'Eigene Farbe', hx, Col.comp(hx))
      );
      own.hidden = S.accent !== 'eigen';
      if (S.accent !== 'eigen') return;
      const p = Pal,
        sw = (l, c) => h('span.ths', h('i', { style: { background: c } }), h('small', l));
      show.replaceChildren(
        sw('Deine Farbe', p.base),
        sw('Komplementär', p.two),
        sw('Text hell', p.light.acc),
        sw('Fläche hell', p.light.soft2),
        sw('Text dunkel', p.dark.acc),
        sw('Fläche dunkel', p.dark.soft2)
      );
      if (document.activeElement !== tx) tx.value = hx;
      pick.value = hx;
      tx.classList.remove('bad');
      note.textContent =
        p.light.acc !== p.base
          ? 'Diese Farbe ist für Schrift auf Weiß zu hell. Flächen behalten sie, für Schrift nimmt die App eine dunklere Abstufung.'
          : 'Die Komplementärfarbe und alle Abstufungen berechnet die App. Schrift bleibt immer gut lesbar.';
    },
    done = () => {
      saveS();
      applyAccent();
      draw();
      on && on();
    };
  const tx = inp(
      '',
      v => {
        const x = Col.hex(v);
        tx.classList.toggle('bad', !x);
        if (x) {
          S.accentHex = x;
          done();
        }
      },
      { maxlength: 7, 'aria-label': 'Hex-Code', placeholder: '#6b4fa3', spellcheck: 'false' }
    ),
    pick = h('input', {
      type: 'color',
      'aria-label': 'Farbe wählen',
      oninput: e => {
        S.accentHex = e.target.value;
        tx.value = e.target.value;
        done();
      }
    }),
    show = h('div.thsw'),
    note = h('p.hint');
  own.append(h('div.row', h('span.lbl', 'Hex-Code'), pick, tx), show, note);
  draw();
  return h('div.thwrap', box, own);
}
