/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Folieneditor: Text, Bilder, Videos, Tabellen, Formen und Stift frei auf 1600 × 900 anordnen */
const PAL = [
  ['auto', 'Standard'],
  ['acc', 'Dunkelblau'],
  ['mut', 'Grau'],
  ['ok', 'Grün'],
  ['no', 'Rot'],
  ['#f2b705', 'Gelb'],
  ['#e07a1f', 'Orange'],
  ['#7a3fa0', 'Violett'],
  ['#ffffff', 'Weiß'],
  ['#14181f', 'Schwarz']
];
const PALBG = [
  ['', 'Ohne'],
  ['soft', 'Hellblau'],
  ['acc', 'Dunkelblau'],
  ['#fdf0c4', 'Hellgelb'],
  ['#dff1e6', 'Hellgrün'],
  ['#fbe1e1', 'Hellrot'],
  ['#ffffff', 'Weiß'],
  ['#14181f', 'Schwarz']
];
const swatch = (list, cur, on, label) => {
  const c = h(
      'span.sw',
      { role: 'group', 'aria-label': label, 'data-theme': stageTheme() },
      list.map(([v, n]) =>
        h('button', {
          type: 'button',
          title: n,
          'aria-label': n,
          class: [(cur || '') === v && 'cur', !v && 'nil'].filter(Boolean).join(' '),
          style: { background: v ? colOf(v) : null },
          onmousedown: e => e.preventDefault(),
          onclick: () => on(v)
        })
      )
    ),
    p = h('input', {
      type: 'color',
      title: 'Andere Farbe',
      'aria-label': 'Andere Farbe',
      value: /^#[0-9a-f]{6}$/i.test(cur || '') ? cur : '#1d3f72',
      onchange: e => on(e.target.value)
    });
  c.append(p);
  return c;
};
/* Folien-Vorlagen */
const LAYOUTS = [
  ['Titel und Text', () => newSlide()],
  [
    'Text und Bild',
    m =>
      SL.sl([
        SL.ti('Überschrift'),
        SL.tx(90, 180, 760, 640, SL.ul(['Erster Punkt', 'Zweiter Punkt']), { size: 38 }),
        SL.im(m || '', 910, 180, 600, 620)
      ])
  ],
  [
    'Zwei Bilder im Vergleich',
    m =>
      SL.sl([
        SL.ti('Überschrift'),
        SL.im(m || '', 90, 180, 680, 540),
        SL.im('', 830, 180, 680, 540),
        SL.tx(90, 750, 680, 70, 'Befund', { align: 'center', size: 34 }),
        SL.tx(830, 750, 680, 70, 'Zum Vergleich', { align: 'center', size: 34 })
      ])
  ],
  [
    'Tabelle',
    () =>
      SL.sl([
        SL.ti('Überschrift'),
        SL.tb(
          90,
          180,
          1420,
          420,
          [
            ['Merkmal', 'Erkrankung A', 'Erkrankung B'],
            ['', '', ''],
            ['', '', ''],
            ['', '', '']
          ],
          { size: 34 }
        )
      ])
  ],
  ['Nur Bild', m => SL.sl([SL.im(m || '', 60, 40, 1480, 800)])],
  ['Leere Folie', () => SL.sl([])]
];
function slideMenu(done, owner) {
  const m = (owner && ((owner.media || [])[0] || ((owner.images || [])[0] || {}).media)) || '';
  dlg({
    title: 'Neue Folie',
    wide: true,
    body: fin =>
      h(
        'div.lays',
        LAYOUTS.map(([n, f]) =>
          h(
            'button.lay',
            { type: 'button', onclick: () => fin(f) },
            thumb(f(m && kindOf(m) === 'image' ? m : ''), 250),
            h('span', n)
          )
        )
      ),
    actions: null
  }).then(f => {
    if (f) {
      const s = f(m && kindOf(m) === 'image' ? m : '');
      done(s);
    }
  });
}
function findOwner(id) {
  const M = C.modes;
  for (const x of M.blick.items) if (x.id === id) return { o: x, page: 'blick', t: x.solution || 'Blickdiagnose' };
  for (const x of M.dd.sets) if (x.id === id) return { o: x, page: 'dd', t: x.title || 'Differentialdiagnosen' };
  for (const k of M.mc.columns)
    for (const x of k.q) if (x.id === id) return { o: x, page: 'mc', t: `${k.title}, ${nf(x.value)} Punkte` };
  for (const x of M.klinik.cases)
    if (x.id === id)
      return {
        o: x,
        page: 'klinik',
        t:
          x.diagnoses
            .map(d => d.name)
            .filter(Boolean)
            .join(', ') || 'Klinischer Fall'
      };
  return null;
}
const SEd = {
  on: false,
  id: '',
  i: 0,
  sel: new Set(),
  tool: '',
  edit: null,
  cell: null,
  k: 1,
  clip: null,
  pen: { c: 'no', w: 7, hl: false },
  own() {
    return (findOwner(this.id) || {}).o;
  },
  sl() {
    return this.own().slides[this.i];
  },
  els() {
    return this.sl().els.filter(e => this.sel.has(e.id));
  },
  node(id) {
    return $(`.sl-el[data-id="${CSS.escape(id)}"]`, this.box);
  },
  open(id, i = 0) {
    if (!findOwner(id)) return;
    Object.assign(this, { on: true, id, i, tool: '', edit: null });
    this.sel.clear();
    this.build();
  },
  close(quiet) {
    this.stop();
    this.on = false;
    this.ro && this.ro.disconnect();
    snapEd.now();
    if (!quiet) renderEd();
  },
  reload() {
    const o = this.own();
    this.edit = null;
    if (!o || !o.slides.length) {
      this.on = false;
      this.ro && this.ro.disconnect();
      return renderEd();
    }
    this.i = clamp(this.i, 0, o.slides.length - 1);
    const ids = new Set(this.sl().els.map(e => e.id));
    for (const x of [...this.sel]) if (!ids.has(x)) this.sel.delete(x);
    this.build();
  },
  /* Grundgerüst */
  build() {
    const own = findOwner(this.id);
    if (!own) return this.close();
    if (!own.o.slides.length) return this.close();
    if (ED.stage) {
      ED.stage.destroy();
      ED.stage = null;
    }
    this.ro && this.ro.disconnect();
    this.lst = h('div.se-list');
    this.bar = h('div.se-bar');
    this.insp = h('aside.se-insp');
    this.wrap = h('div.se-wrap', { tabindex: 0, 'aria-label': 'Folie' });
    this.note = rtf(
      this.sl().note,
      v => {
        this.sl().note = v;
        touch();
      },
      { label: 'Notizen zur Folie', ph: 'Notizen für die Spielleitung, nie auf dem Beamer' }
    );
    ED.main.className = 'ed-main p-slides';
    ED.main.replaceChildren(
      h(
        'div.se',
        h(
          'header.se-top',
          btn('Zurück', { icon: 'arrow-left', onclick: () => this.close() }),
          h('b', own.t),
          h('span.grow'),
          btn('Vorschau', { icon: 'eye', kind: 'ghost', onclick: () => this.preview() })
        ),
        this.lst,
        h('div.se-mid', this.bar, this.wrap, h('div.se-note', this.note)),
        this.insp
      )
    );
    this.wrap.addEventListener('pointerdown', e => this.down(e));
    this.wrap.addEventListener('dblclick', e => this.dbl(e));
    this.wrap.addEventListener('dragover', e => {
      if ([...e.dataTransfer.types].includes('Files')) {
        e.preventDefault();
        e.stopPropagation();
      }
    });
    this.wrap.addEventListener('drop', async e => {
      if (!e.dataTransfer.files.length) return;
      e.preventDefault();
      e.stopPropagation();
      const [x, y] = this.pos(e);
      this.addMedia(await importAll([...e.dataTransfer.files]), x, y);
    });
    this.ro = new ResizeObserver(() => this.size());
    this.ro.observe(this.wrap);
    this.draw();
    this.list();
    this.wrap.focus({ preventScroll: true });
  },
  size() {
    const w = this.wrap.clientWidth - 24,
      hh = this.wrap.clientHeight - 24;
    if (w < 50 || hh < 50) return;
    this.k = Math.min(w / SW, hh / SH);
    const b = this.box;
    if (!b) return;
    b.style.width = SW * this.k + 'px';
    b.style.height = SH * this.k + 'px';
    b.style.setProperty('--k', this.k);
    b.firstChild.style.transform = `scale(${this.k})`;
  },
  draw() {
    const s = this.sl();
    this.box = h(
      'div.slide-ed',
      { 'data-theme': stageTheme() },
      h(
        'div.se-sc',
        slideNode(s, { edit: true }),
        (this.ov = h('div.se-ov')),
        (this.ink = svgEl('svg', { class: 'se-ink', viewBox: `0 0 ${SW} ${SH}` }))
      )
    );
    for (const e of s.els)
      if (e.step) {
        const n = this.node(e.id);
        n && n.append(h('span.stp', { title: `Erscheint beim ${e.step}. Klick` }, e.step));
      }
    this.wrap.replaceChildren(this.box);
    this.wrap.dataset.tool = this.tool;
    this.size();
    this.mark();
    this.tools();
    this.props();
  },
  list() {
    const a = this.own().slides;
    const srt = sortList(a, {
      cur: this.i,
      label: 'Folien',
      pick: j => {
        this.stop();
        this.i = j;
        this.sel.clear();
        this.build();
      },
      moved: j => {
        this.i = j;
        this.build();
      },
      node: (s, j) => [h('small', j + 1), thumb(s, 132)]
    });
    fill(
      this.lst,
      srt,
      h(
        'div.se-lb',
        btn('Neue Folie', {
          icon: 'plus',
          small: true,
          onclick: () =>
            slideMenu(s => {
              this.stop();
              a.splice(this.i + 1, 0, s);
              this.i++;
              this.sel.clear();
              touch(true);
              this.build();
            }, this.own())
        }),
        h(
          'div.row',
          btn('', {
            icon: 'copy',
            small: true,
            kind: 'ghost',
            title: 'Folie duplizieren',
            onclick: () => {
              this.stop();
              const s = clone(this.sl());
              s.id = uid();
              s.els.forEach(e => {
                e.id = uid();
              });
              a.splice(this.i + 1, 0, s);
              this.i++;
              this.sel.clear();
              touch(true);
              this.build();
            }
          }),
          btn('', {
            icon: 'trash-2',
            small: true,
            kind: 'ghost',
            title: 'Folie löschen',
            onclick: () => {
              this.stop();
              a.splice(this.i, 1);
              this.i = Math.max(0, this.i - 1);
              this.sel.clear();
              touch(true);
              toast('Folie gelöscht. „Rückgängig“ holt sie zurück.');
              if (a.length) this.build();
              else this.close();
            }
          })
        )
      )
    );
  },
  thumbSoon: debounce(() => {
    if (!SEd.on) return;
    const n = $$('.srt-i', SEd.lst)[SEd.i],
      t = n && $('.thumb', n),
      s = SEd.sl();
    if (t && s) t.replaceWith(thumb(s, 132));
  }, 220),
  ch(now) {
    touch(now);
    this.thumbSoon();
  },
  pos(e) {
    const r = this.box.getBoundingClientRect();
    return [(e.clientX - r.left) / this.k, (e.clientY - r.top) / this.k];
  },
  /* Leiste zum Einfügen */
  tools() {
    const T1 = (icon, title, on, act) => btn('', { icon, title, kind: act ? 'on' : 'ghost', small: true, onclick: on }),
      sh = (k, icon, t) =>
        T1(icon, t, () =>
          this.add({
            t: 'shape',
            kind: k,
            w: k === 'line' || k === 'arrow' ? 420 : 380,
            h: k === 'line' ? 0 : k === 'arrow' ? 120 : 220,
            stroke: 'acc',
            fill: k === 'line' || k === 'arrow' ? '' : 'soft',
            sw: k === 'arrow' ? 8 : 4,
            flipY: k === 'arrow' || undefined
          })
        );
    fill(
      this.bar,
      btn('Text', {
        icon: 'type',
        small: true,
        onclick: () => {
          this.add({ t: 'text', w: 620, h: 80, html: 'Text', size: 38 });
          this.startEdit([...this.sel][0], null, true);
        }
      }),
      btn('Bild oder Video', {
        icon: 'image-plus',
        small: true,
        onclick: async () => this.addMedia(await importAll(await pickFiles(MIME, true)))
      }),
      btn('Tabelle', {
        icon: 'table',
        small: true,
        onclick: () =>
          this.add({
            t: 'table',
            w: 1100,
            h: 300,
            rows: [
              ['Überschrift', 'Überschrift', 'Überschrift'],
              ['', '', ''],
              ['', '', '']
            ],
            head: true,
            size: 34
          })
      }),
      h('span.sep'),
      sh('rect', 'rectangle-horizontal', 'Rechteck'),
      sh('ellipse', 'circle', 'Ellipse'),
      sh('line', 'minus', 'Linie'),
      sh('arrow', 'move-up-right', 'Pfeil'),
      h('span.sep'),
      T1('pencil', 'Stift', () => this.setTool('pen'), this.tool === 'pen'),
      T1('eraser', 'Radiergummi für Stiftstriche', () => this.setTool('erase'), this.tool === 'erase'),
      this.tool === 'pen' && [
        swatch(
          PAL.filter(p => !['auto', 'mut', '#7a3fa0'].includes(p[0])),
          this.pen.c,
          v => {
            this.pen.c = v;
            this.tools();
          },
          'Stiftfarbe'
        ),
        h('input', {
          type: 'range',
          min: 3,
          max: 30,
          value: this.pen.w,
          title: 'Strichbreite',
          'aria-label': 'Strichbreite',
          oninput: e => {
            this.pen.w = +e.target.value;
          }
        }),
        T1(
          'highlighter',
          'Textmarker',
          () => {
            this.pen.hl = !this.pen.hl;
            this.pen.w = this.pen.hl ? 26 : 7;
            this.tools();
          },
          this.pen.hl
        )
      ],
      h('span.grow')
    );
  },
  setTool(t) {
    this.stop();
    this.tool = this.tool === t ? '' : t;
    this.inkId = null;
    this.sel.clear();
    this.wrap.dataset.tool = this.tool;
    this.mark();
    this.tools();
    this.props();
  },
  add(e, at) {
    this.stop();
    this.tool = '';
    const s = this.sl(),
      n = { id: uid(), r: 0, ...e };
    if (n.flipY === undefined) delete n.flipY;
    const off = (s.els.filter(q => q.t === n.t).length % 6) * 24;
    n.x = Math.round(at ? at[0] - n.w / 2 : (SW - n.w) / 2 + off);
    n.y = Math.round(at ? at[1] - n.h / 2 : (SH - n.h) / 2 + off);
    s.els.push(n);
    this.sel = new Set([n.id]);
    this.ch(true);
    this.draw();
    this.wrap.focus({ preventScroll: true });
    return n;
  },
  addMedia(ids, x, y) {
    ids.forEach((id, j) => {
      const m = C.media[id],
        k = kindOf(id);
      if (k === 'image') {
        const ph = this.sl().els.find(e => e.t === 'image' && !e.media);
        if (ph && x == null) {
          ph.media = id;
          this.sel = new Set([ph.id]);
          this.ch(true);
          this.draw();
          return;
        }
      }
      const r = (m.w || 16) / (m.h || 9),
        w = k === 'audio' ? 720 : Math.min(760, 560 * r),
        hh = k === 'audio' ? 130 : w / r;
      this.add(
        { t: k, media: id, w: Math.round(w), h: Math.round(hh), ...(k === 'image' ? { fit: 'contain', alt: '' } : {}) },
        x == null ? null : [x + j * 40, y + j * 40]
      );
    });
  },
  /* Auswahlrahmen */
  box4(a) {
    const xs = [],
      ys = [];
    for (const e of a) {
      const c = Math.cos(((e.r || 0) * Math.PI) / 180),
        s = Math.sin(((e.r || 0) * Math.PI) / 180),
        cx = e.x + e.w / 2,
        cy = e.y + e.h / 2;
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ]) {
        xs.push(cx + ((u * e.w) / 2) * c - ((v * e.h) / 2) * s);
        ys.push(cy + ((u * e.w) / 2) * s + ((v * e.h) / 2) * c);
      }
    }
    const x = Math.min(...xs),
      y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  },
  mark() {
    const a = this.els(),
      one = a.length === 1 && a[0],
      K = [];
    for (const e of a)
      K.push(
        h('div.se-b', {
          class: this.edit === e.id ? 'ed' : '',
          style: {
            left: e.x + 'px',
            top: e.y + 'px',
            width: e.w + 'px',
            height: e.h + 'px',
            transform: e.r ? `rotate(${e.r}deg)` : null
          }
        })
      );
    if (one && !this.edit) {
      const b = K[0],
        line = one.t === 'shape' && (one.kind === 'line' || one.kind === 'arrow');
      if (line) {
        const x1 = one.flipX ? 100 : 0,
          y1 = one.flipY ? 100 : 0;
        b.classList.add('ln');
        b.append(
          h('i.hd', { 'data-h': 'p1', style: { left: x1 + '%', top: y1 + '%' } }),
          h('i.hd', { 'data-h': 'p2', style: { left: 100 - x1 + '%', top: 100 - y1 + '%' } })
        );
      } else {
        for (const [n, x, y] of [
          ['nw', 0, 0],
          ['n', 50, 0],
          ['ne', 100, 0],
          ['e', 100, 50],
          ['se', 100, 100],
          ['s', 50, 100],
          ['sw', 0, 100],
          ['w', 0, 50]
        ])
          b.append(h('i.hd', { 'data-h': n, class: 'c-' + n, style: { left: x + '%', top: y + '%' } }));
        b.append(h('i.hd.rot', { 'data-h': 'rot', title: 'Drehen' }));
      }
    }
    this.ov.replaceChildren(...K);
  },
  place(e) {
    const n = this.node(e.id);
    if (!n) return;
    Object.assign(n.style, {
      left: e.x + 'px',
      top: e.y + 'px',
      width: e.w + 'px',
      height: e.h + 'px',
      transform: e.r ? `rotate(${e.r}deg)` : ''
    });
    if (e.t === 'shape') {
      const o = $('svg', n);
      o && o.replaceWith(shapeSvg(e));
    }
  },
  redraw(e) {
    const n = this.node(e.id);
    if (!n) return;
    const m = elNode(e, { edit: true });
    if (e.step) m.append(h('span.stp', e.step));
    n.replaceWith(m);
  },
  /* Zeiger */
  down(e) {
    if (e.button > 0) return;
    const s = this.sl(),
      [px, py] = this.pos(e),
      t = e.target;
    if (this.tool === 'pen' || this.tool === 'erase') {
      e.preventDefault();
      return this.tool === 'pen' ? this.penDown(e, px, py) : this.eraseDown(e, px, py);
    }
    if (this.edit) {
      const n = this.node(this.edit);
      if (n && n.contains(t) && !t.closest('.hd')) {
        const c = t.closest('[data-c]');
        if (this.cell && c && c.dataset.c !== this.cell) {
          e.preventDefault();
          this.startEdit(this.edit, c.dataset.c);
        }
        return;
      }
      this.stop();
    }
    const hd = t.closest && t.closest('[data-h]');
    if (hd) {
      e.preventDefault();
      return this.handle(e, hd.dataset.h, px, py);
    }
    const n = t.closest && t.closest('.sl-el'),
      id = n && n.dataset.id;
    e.preventDefault();
    this.wrap.focus({ preventScroll: true });
    if (!id) {
      if (!e.shiftKey) this.sel.clear();
      this.mark();
      this.props();
      return this.marquee(px, py);
    }
    if (e.shiftKey) {
      if (this.sel.has(id)) this.sel.delete(id);
      else this.sel.add(id);
      this.mark();
      this.props();
      return;
    }
    const was = this.sel.has(id);
    if (!was) {
      this.sel = new Set([id]);
      this.mark();
      this.props();
    }
    const a = this.els(),
      st = a.map(x => [x, x.x, x.y]),
      b0 = this.box4(a),
      G = this.guides(s);
    let moved = false;
    this.drag(
      (x, y, ev) => {
        let dx = x - px,
          dy = y - py;
        if (!moved && Math.hypot(dx, dy) * this.k < 4) return;
        moved = true;
        if (ev.shiftKey) {
          if (Math.abs(dx) > Math.abs(dy)) dy = 0;
          else dx = 0;
        }
        if (!ev.altKey) [dx, dy] = this.snap(b0, dx, dy, G);
        else this.gl([]);
        for (const [q, x0, y0] of st) {
          q.x = Math.round(x0 + dx);
          q.y = Math.round(y0 + dy);
          this.place(q);
        }
        this.mark();
      },
      () => {
        this.gl([]);
        if (moved) {
          this.ch(true);
          this.props();
        } else if (was && this.sel.size > 1) {
          this.sel = new Set([id]);
          this.mark();
          this.props();
        }
      }
    );
  },
  drag(mv, up) {
    const m = e => {
        const [x, y] = this.pos(e);
        mv(x, y, e);
      },
      u = () => {
        removeEventListener('pointermove', m);
        removeEventListener('pointerup', u);
        removeEventListener('pointercancel', u);
        up();
      };
    addEventListener('pointermove', m);
    addEventListener('pointerup', u);
    addEventListener('pointercancel', u);
  },
  guides(s) {
    const V = [0, 90, 800, 1510, 1600],
      H = [0, 50, 450, 850, 900];
    for (const e of s.els)
      if (!this.sel.has(e.id) && !e.r) {
        V.push(e.x, e.x + e.w / 2, e.x + e.w);
        H.push(e.y, e.y + e.h / 2, e.y + e.h);
      }
    return { V, H };
  },
  snap(b, dx, dy, G) {
    const lim = 7 / this.k,
      best = (L, ps) => {
        let r = null;
        for (const p of ps)
          for (const l of L) {
            const d = l - p;
            if (Math.abs(d) < lim && (!r || Math.abs(d) < Math.abs(r.d))) r = { d, l };
          }
        return r;
      },
      a = best(G.V, [b.x + dx, b.x + b.w / 2 + dx, b.x + b.w + dx]),
      c = best(G.H, [b.y + dy, b.y + b.h / 2 + dy, b.y + b.h + dy]);
    this.gl([a && ['v', a.l], c && ['h', c.l]]);
    return [dx + (a ? a.d : 0), dy + (c ? c.d : 0)];
  },
  gl(a) {
    $$('.gl', this.ov).forEach(x => x.remove());
    const add = () => {
      for (const g of a)
        if (g)
          this.ov.append(
            h('div.gl', { class: g[0], style: g[0] === 'v' ? { left: g[1] + 'px' } : { top: g[1] + 'px' } })
          );
    };
    requestAnimationFrame(() => {
      $$('.gl', this.ov).forEach(x => x.remove());
      add();
    });
  },
  marquee(px, py) {
    const m = h('div.mq');
    this.drag(
      (x, y) => {
        const a = Math.min(x, px),
          b = Math.min(y, py),
          w = Math.abs(x - px),
          hh = Math.abs(y - py);
        Object.assign(m.style, { left: a + 'px', top: b + 'px', width: w + 'px', height: hh + 'px' });
        this.sel = new Set(
          this.sl()
            .els.filter(e => e.x < a + w && e.x + e.w > a && e.y < b + hh && e.y + e.h > b)
            .map(e => e.id)
        );
        this.mark();
        this.ov.append(m);
      },
      () => {
        m.remove();
        this.props();
      }
    );
  },
  handle(e, k, px, py) {
    const q = this.els()[0];
    if (!q) return;
    const o = { ...q },
      R = ((o.r || 0) * Math.PI) / 180,
      cs = Math.cos(R),
      sn = Math.sin(R),
      cx = o.x + o.w / 2,
      cy = o.y + o.h / 2;
    if (k === 'rot')
      return this.drag(
        (x, y, ev) => {
          let a = (Math.atan2(y - cy, x - cx) * 180) / Math.PI + 90;
          if (!ev.altKey) {
            const n = Math.round(a / 15) * 15;
            if (Math.abs(a - n) < (ev.shiftKey ? 99 : 3)) a = n;
          }
          q.r = Math.round(((a % 360) + 360) % 360);
          this.place(q);
          this.mark();
        },
        () => {
          this.ch(true);
          this.props();
        }
      );
    if (k === 'p1' || k === 'p2') {
      const x1 = o.x + (o.flipX ? o.w : 0),
        y1 = o.y + (o.flipY ? o.h : 0),
        x2 = o.x + (o.flipX ? 0 : o.w),
        y2 = o.y + (o.flipY ? 0 : o.h),
        rot = (x, y) => [cx + (x - cx) * cs - (y - cy) * sn, cy + (x - cx) * sn + (y - cy) * cs],
        A = rot(x1, y1),
        B = rot(x2, y2),
        fix = k === 'p1' ? B : A;
      return this.drag(
        (x, y, ev) => {
          if (ev.shiftKey) {
            const dx = x - fix[0],
              dy = y - fix[1],
              L = Math.hypot(dx, dy),
              a = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4;
            x = fix[0] + L * Math.cos(a);
            y = fix[1] + L * Math.sin(a);
          }
          const [p, r] = k === 'p1' ? [[x, y], fix] : [fix, [x, y]];
          Object.assign(q, {
            r: 0,
            x: Math.round(Math.min(p[0], r[0])),
            y: Math.round(Math.min(p[1], r[1])),
            w: Math.round(Math.abs(p[0] - r[0])),
            h: Math.round(Math.abs(p[1] - r[1])),
            flipX: p[0] > r[0],
            flipY: p[1] > r[1]
          });
          this.place(q);
          this.mark();
        },
        () => {
          this.ch(true);
          this.props();
        }
      );
    }
    const hx = /e/.test(k) ? 1 : /w/.test(k) ? -1 : 0,
      hy = /s/.test(k) ? 1 : /n/.test(k) ? -1 : 0,
      ar = o.w / (o.h || 1),
      keep0 = ['image', 'video', 'ink'].includes(o.t) && hx && hy,
      G = !o.r && this.guides(this.sl());
    this.drag(
      (x, y, ev) => {
        if (G && !ev.altKey) {
          const lim = 7 / this.k,
            near = (L, v) =>
              L.reduce(
                (b, l) => (Math.abs(l - v) < lim && (b == null || Math.abs(l - v) < Math.abs(b - v)) ? l : b),
                null
              ),
            a = hx ? near(G.V, x) : null,
            b = hy ? near(G.H, y) : null;
          if (a != null) x = a;
          if (b != null) y = b;
          this.gl([a != null && ['v', a], b != null && ['h', b]]);
        }
        const dx = x - px,
          dy = y - py,
          lx = dx * cs + dy * sn,
          ly = -dx * sn + dy * cs;
        let w = Math.max(24, o.w + hx * lx),
          hh = Math.max(o.t === 'text' ? 30 : 16, o.h + hy * ly);
        if (hx && hy && keep0 !== ev.shiftKey && (keep0 || ev.shiftKey)) {
          if (w / ar > hh) hh = w / ar;
          else w = hh * ar;
        }
        const dw = w - o.w,
          dh = hh - o.h,
          nx = cx + ((hx * dw) / 2) * cs - ((hy * dh) / 2) * sn,
          ny = cy + ((hx * dw) / 2) * sn + ((hy * dh) / 2) * cs;
        Object.assign(q, {
          w: Math.round(w),
          h: Math.round(hh),
          x: Math.round(nx - w / 2),
          y: Math.round(ny - hh / 2)
        });
        this.place(q);
        this.mark();
      },
      () => {
        this.gl([]);
        this.grow(q);
        this.ch(true);
        this.mark();
        this.props();
      }
    );
  },
  /* Textfelder und Tabellen wachsen mit ihrem Inhalt */
  grow(e) {
    const n = this.node(e.id);
    if (!n) return;
    if (e.t === 'text') {
      const t = $('.txi', n),
        hh = t.offsetHeight + (e.bg ? 28 : 0);
      if (hh > e.h) {
        e.h = Math.ceil(hh);
        this.place(e);
      }
    } else if (e.t === 'table') {
      const t = $('table', n);
      if (t.offsetHeight > e.h + 1) {
        e.h = t.offsetHeight;
        this.place(e);
      }
    }
  },
  /* Text bearbeiten */
  dbl(e) {
    const n = e.target.closest && e.target.closest('.sl-el'),
      hd = e.target.closest && e.target.closest('.se-b');
    if (this.edit || this.tool) return;
    const id = n ? n.dataset.id : hd && [...this.sel][0];
    if (!id) return;
    const q = this.sl().els.find(x => x.id === id),
      c = e.target.closest('[data-c]');
    if (q.t === 'image') return this.swap(q);
    if (q.t === 'text' || q.t === 'table' || (q.t === 'shape' && q.kind !== 'line' && q.kind !== 'arrow')) {
      this.sel = new Set([id]);
      this.startEdit(id, c ? c.dataset.c : null);
    }
  },
  async swap(q) {
    const [id] = await importAll(await pickFiles('image/*'));
    if (!id) return;
    q.media = id;
    this.ch(true);
    this.draw();
  },
  startEdit(id, cell, all) {
    if (this.edit) this.stop(true);
    const q = this.sl().els.find(x => x.id === id);
    if (!q) return;
    this.edit = id;
    this.cell = q.t === 'table' ? cell || '0,0' : null;
    if (q.t === 'shape' && !q.html) {
      q.html = '<br>';
      this.redraw(q);
    }
    const n = this.node(id),
      t = q.t === 'table' ? $(`[data-c="${this.cell}"]`, n) : $('.txi', n);
    if (!t) {
      this.edit = null;
      return;
    }
    this.tgt = t;
    n.classList.add('editing');
    t.contentEditable = 'true';
    t.spellcheck = true;
    t.focus({ preventScroll: true });
    const r = document.createRange();
    r.selectNodeContents(t);
    if (!all && q.t !== 'table') r.collapse(false);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
    t.oninput = () => {
      this.save();
      this.grow(q);
      this.mark();
      this.ch();
    };
    t.onpaste = pasteClean;
    this.mark();
    this.props();
  },
  save() {
    const q = this.sl().els.find(x => x.id === this.edit);
    if (!q || !this.tgt) return;
    const v = cleanStr(this.tgt.innerHTML).replace(/^(<br>)+$/, '');
    if (this.cell) {
      const [r, c] = this.cell.split(',').map(Number);
      if (q.rows[r]) q.rows[r][c] = v;
    } else q.html = v;
  },
  stop(keep) {
    if (!this.edit) return;
    const q = this.sl() && this.sl().els.find(x => x.id === this.edit);
    this.save();
    this.edit = null;
    this.cell = null;
    const t = this.tgt;
    this.tgt = null;
    if (t) {
      t.contentEditable = 'false';
      t.blur();
    }
    if (q) {
      const n = this.node(q.id);
      n && n.classList.remove('editing');
      if (q.t === 'text' && !plain(q.html)) {
        const s = this.sl();
        s.els.splice(s.els.indexOf(q), 1);
        this.sel.delete(q.id);
        n && n.remove();
      } else this.grow(q);
    }
    snapEd.now();
    if (!keep) {
      this.mark();
      this.props();
      this.thumbSoon();
    }
  },
  /* Formatieren: im Bearbeitungsmodus die Markierung, sonst das ganze Element */
  fmt(kind, v) {
    const ed = this.edit && this.tgt,
      sel = getSelection(),
      rng = ed && sel.rangeCount && !sel.isCollapsed && this.tgt.contains(sel.anchorNode);
    if (
      ed &&
      ['bold', 'italic', 'underline', 'subscript', 'superscript', 'insertUnorderedList', 'insertOrderedList'].includes(
        kind
      )
    ) {
      this.tgt.focus({ preventScroll: true });
      exec(kind);
      this.save();
      this.ch();
      return;
    }
    if (rng && (kind === 'color' || kind === 'size')) {
      try {
        document.execCommand('styleWithCSS', false, false);
      } catch {
        /* alt */
      }
      if (kind === 'color') {
        exec('foreColor', '#010203');
        for (const n of $$('font[color],[style*="rgb(1, 2, 3)"]', this.tgt))
          if (n.tagName !== 'FONT' || /010203/.test(n.getAttribute('color'))) {
            const s = document.createElement('span');
            s.style.color = v === 'auto' ? 'var(--fg)' : colOf(v);
            while (n.firstChild) s.append(n.firstChild);
            n.replaceWith(s);
          }
      } else {
        exec('fontSize', '7');
        for (const n of $$('font[size="7"]', this.tgt)) {
          const s = document.createElement('span');
          s.style.fontSize = v + 'px';
          while (n.firstChild) {
            const c = n.firstChild;
            if (c.style) c.style.fontSize = '';
            s.append(c);
          }
          n.replaceWith(s);
        }
      }
      this.save();
      this.ch();
      return;
    }
    for (const q of this.els()) {
      const tx = q.t === 'text' || q.t === 'table' || q.t === 'shape';
      if (kind === 'color' && q.t === 'ink')
        q.paths.forEach(p => {
          p.c = v;
        });
      if (!tx) continue;
      if (kind === 'bold') q.bold = !q.bold;
      else if (kind === 'italic' || kind === 'underline') {
        const T2 = kind === 'italic' ? 'i' : 'u',
          re = new RegExp(`^<${T2}>([\\s\\S]*)</${T2}>$`),
          w = x => {
            const m = String(x || '').match(re);
            return m ? m[1] : plain(x) ? `<${T2}>${x}</${T2}>` : x;
          };
        if (q.t === 'table') q.rows = q.rows.map(r => r.map(w));
        else q.html = w(q.html);
      } else if (kind === 'insertUnorderedList' || kind === 'insertOrderedList') {
        if (q.t === 'text') {
          const L = /<(ul|ol)>/.test(q.html),
            items = plain(q.html).split('\n').filter(Boolean);
          q.html = L
            ? items.map(x => `<div>${toEd(x)}</div>`).join('')
            : `<${kind[6] === 'U' ? 'ul' : 'ol'}>${(/<(div|p|br)/i.test(q.html) ? items.map(toEd) : [q.html]).map(x => `<li>${x}</li>`).join('')}</${kind[6] === 'U' ? 'ul' : 'ol'}>`;
        }
      } else if (
        kind === 'color' ||
        kind === 'size' ||
        kind === 'font' ||
        kind === 'align' ||
        kind === 'va' ||
        kind === 'bg'
      )
        q[kind] = v;
      this.redraw(q);
      this.grow(q);
    }
    for (const q of this.els()) if (q.t === 'ink') this.redraw(q);
    if (this.edit) {
      const id = this.edit,
        c = this.cell;
      this.edit = null;
      this.startEdit(id, c);
    }
    this.ch(true);
    this.mark();
    this.props();
  },
  tab(op) {
    const q = this.els()[0],
      [r, c] = (this.cell || `${q.rows.length - 1},${q.rows[0].length - 1}`).split(',').map(Number);
    this.stop(true);
    const n = q.rows[0].length,
      cw = q.cols && q.cols.length === n ? q.cols : null;
    if (op === 'r+') q.rows.splice(r + 1, 0, Array(n).fill(''));
    else if (op === 'r-' && q.rows.length > 1) q.rows.splice(r, 1);
    else if (op === 'c+') {
      q.rows.forEach(x => x.splice(c + 1, 0, ''));
      if (cw) cw.splice(c + 1, 0, cw[c]);
    } else if (op === 'c-' && n > 1) {
      q.rows.forEach(x => x.splice(c, 1));
      if (cw) cw.splice(c, 1);
    } else if (op === 'w+' || op === 'w-') {
      if (!cw) q.cols = Array(n).fill(100);
      const a = q.cols,
        s = a.reduce((x, y) => x + y, 0);
      a[c] = Math.round(clamp(a[c] * (op === 'w+' ? 1.2 : 1 / 1.2), s * 0.04, s * 0.9));
    }
    this.redraw(q);
    this.grow(q);
    this.ch(true);
    const rr = clamp(op === 'r+' ? r + 1 : r, 0, q.rows.length - 1),
      cc = clamp(op === 'c+' ? c + 1 : c, 0, q.rows[0].length - 1);
    this.startEdit(q.id, `${rr},${cc}`);
  },
  /* Eigenschaften */
  props() {
    const a = this.els(),
      s = this.sl(),
      one = a.length === 1 && a[0],
      P1 = [],
      b = (icon, title, on, act) =>
        btn('', {
          icon,
          title,
          small: true,
          kind: act ? 'on' : 'ghost',
          onmousedown: e => e.preventDefault(),
          onclick: on
        }),
      sec = (t, ...k) => h('section', h('h3', t), k),
      all = (k, v) => a.every(e => e[k] === v),
      set = (k, v, re = true) => {
        for (const e of a) {
          if (v == null || v === '') delete e[k];
          else e[k] = v;
          if (re) this.redraw(e);
        }
        this.ch(true);
        this.mark();
        this.props();
      };
    if (!a.length) {
      P1.push(
        sec(
          'Folie',
          h(
            'div.pf',
            h('span', 'Hintergrund'),
            swatch(
              [
                ['', 'Wie Beamer'],
                ['#ffffff', 'Weiß'],
                ['#eaeff6', 'Hellblau'],
                ['#fdf6e0', 'Hellgelb'],
                ['#1d3f72', 'Dunkelblau'],
                ['#0d1219', 'Schwarz']
              ],
              s.bg === 'auto' ? '' : s.bg,
              v => {
                s.bg = v || 'auto';
                this.ch(true);
                this.draw();
              },
              'Hintergrund'
            )
          ),
          h('p.hint', 'Element anklicken, um es zu ändern. Doppelklick öffnet den Text.')
        ),
        sec(
          'Schnell erledigt',
          h(
            'ul.tips',
            h('li', 'Bilder aus der Zwischenablage oder vom Schreibtisch direkt einfügen'),
            h('li', `${MOD}D dupliziert, Entf löscht, Pfeiltasten schieben`),
            h('li', 'Umschalt hält beim Ziehen die Richtung, Alt schaltet das Einrasten aus')
          )
        )
      );
      fill(this.insp, P1);
      return;
    }
    const txt = a.filter(
      e => ['text', 'table', 'shape'].includes(e.t) && !(e.t === 'shape' && /line|arrow/.test(e.kind))
    );
    if (txt.length) {
      const q = txt[0];
      P1.push(
        sec(
          'Text',
          h(
            'div.pr1',
            num(
              q.size || 32,
              v => {
                if (v) this.fmtSize(clamp(v, 8, 300));
              },
              { min: 8, max: 300, 'aria-label': 'Schriftgröße', title: 'Schriftgröße' }
            ),
            b('minus', 'Kleiner', () => this.fmtStep(-1)),
            b('plus', 'Größer', () => this.fmtStep(1)),
            seg(
              q.font || 'sans',
              [
                ['sans', 'Text', 'case-sensitive'],
                ['serif', 'Überschrift', 'type']
              ],
              v => this.fmt('font', v === 'sans' ? '' : v),
              'Schrift'
            )
          ),
          h(
            'div.pr1',
            b('bold', 'Fett', () => this.fmt('bold'), q.bold),
            b('italic', 'Kursiv', () => this.fmt('italic')),
            b('underline', 'Unterstrichen', () => this.fmt('underline')),
            this.edit && b('subscript', 'Tiefgestellt', () => this.fmt('subscript')),
            this.edit && b('superscript', 'Hochgestellt', () => this.fmt('superscript')),
            q.t === 'text' && b('list', 'Aufzählung', () => this.fmt('insertUnorderedList')),
            q.t === 'text' && b('list-ordered', 'Nummerierung', () => this.fmt('insertOrderedList')),
            this.edit &&
              charMenu(c => {
                if (this.tgt) {
                  this.tgt.focus({ preventScroll: true });
                  exec('insertText', c);
                }
              })
          ),
          h(
            'div.pr1',
            [
              ['left', 'align-left', 'Links'],
              ['center', 'align-center', 'Mittig'],
              ['right', 'align-right', 'Rechts']
            ].map(([v, i, t]) =>
              b(i, t, () => this.fmt('align', v), (q.align || (q.t === 'shape' ? 'center' : 'left')) === v)
            ),
            q.t === 'text' && h('span.sep'),
            q.t === 'text' &&
              [
                ['top', 'align-start-horizontal', 'Oben'],
                ['middle', 'align-center-horizontal', 'Mitte'],
                ['bottom', 'align-end-horizontal', 'Unten']
              ].map(([v, i, t]) => b(i, t, () => this.fmt('va', v), (q.va || 'top') === v))
          ),
          h(
            'div.pf',
            h('span', 'Farbe'),
            swatch(PAL, q.color || 'auto', v => this.fmt('color', v), 'Textfarbe')
          ),
          q.t === 'text' &&
            h(
              'div.pf',
              h('span', 'Hintergrund'),
              swatch(PALBG, q.bg || '', v => this.fmt('bg', v), 'Texthintergrund')
            )
        )
      );
    }
    if (one && one.t === 'table')
      P1.push(
        sec(
          'Tabelle',
          h(
            'div.pg',
            btn('Zeile dazu', { small: true, onclick: () => this.tab('r+') }),
            btn('Zeile weg', { small: true, onclick: () => this.tab('r-') }),
            btn('Spalte dazu', { small: true, onclick: () => this.tab('c+') }),
            btn('Spalte weg', { small: true, onclick: () => this.tab('c-') }),
            btn('Spalte breiter', { small: true, onclick: () => this.tab('w+') }),
            btn('Spalte schmaler', { small: true, onclick: () => this.tab('w-') })
          ),
          check('Erste Zeile ist die Überschrift', one.head !== false, v => {
            one.head = v;
            this.redraw(one);
            this.ch(true);
          }),
          h(
            'p.hint',
            'Gilt für die Zelle, in der du gerade schreibst. Tabulator springt weiter. Tabellen aus Word und Excel lassen sich einfügen.'
          )
        )
      );
    if (a.every(e => e.t === 'shape')) {
      const q = a[0],
        ln = /line|arrow/.test(q.kind);
      P1.push(
        sec(
          'Form',
          h(
            'div.pf',
            h('span', ln ? 'Farbe' : 'Rand'),
            swatch(
              ln ? PAL.filter(p => p[0] !== 'auto') : [['none', 'Ohne'], ...PAL],
              q.stroke || 'acc',
              v => set('stroke', v || 'none'),
              'Linienfarbe'
            )
          ),
          !ln &&
            h(
              'div.pf',
              h('span', 'Füllung'),
              swatch(
                [['', 'Ohne'], ['soft', 'Hellblau'], ...PAL.filter(p => p[0] !== 'auto')],
                q.fill || '',
                v => set('fill', v),
                'Füllung'
              )
            ),
          h(
            'div.pr1',
            h('span', 'Stärke'),
            h('input', {
              type: 'range',
              min: 1,
              max: 24,
              value: q.sw ?? 4,
              'aria-label': 'Linienstärke',
              oninput: e => {
                for (const x of a) {
                  x.sw = +e.target.value;
                  this.place(x);
                }
                this.ch();
              }
            })
          ),
          check('Gestrichelt', q.dash, v => set('dash', v)),
          q.kind === 'rect' || q.kind === 'round'
            ? check('Runde Ecken', q.kind === 'round', v => set('kind', v ? 'round' : 'rect'))
            : null
        )
      );
    }
    if (a.every(e => e.t === 'ink'))
      P1.push(
        sec(
          'Stiftstrich',
          swatch(PAL, (a[0].paths[0] || {}).c, v => this.fmt('color', v), 'Farbe')
        )
      );
    if (one && one.t === 'image')
      P1.push(
        sec(
          'Bild',
          h(
            'div.pg',
            btn(one.media ? 'Austauschen' : 'Bild wählen', {
              icon: 'replace',
              small: true,
              onclick: () => this.swap(one)
            }),
            one.media &&
              btn('Nachweis', {
                icon: 'info',
                small: true,
                onclick: () =>
                  mediaInfo(one.media, () => {
                    this.redraw(one);
                  })
              })
          ),
          h(
            'div.pr1',
            seg(
              one.fit || 'contain',
              [
                ['contain', 'Ganz zeigen'],
                ['cover', 'Rahmen füllen']
              ],
              v => set('fit', v),
              'Bildausschnitt'
            )
          ),
          check('Bildnachweis zeigen', one.credit !== false, v => {
            if (v) delete one.credit;
            else one.credit = false;
            this.redraw(one);
            this.ch(true);
          }),
          field(
            'Bildbeschreibung',
            inp(one.alt, v => {
              one.alt = v;
              this.ch();
            })
          )
        )
      );
    if (one && (one.t === 'video' || one.t === 'audio'))
      P1.push(
        sec(
          one.t === 'video' ? 'Video' : 'Ton',
          check('Startet von selbst', one.auto, v => set('auto', v || null)),
          check('Läuft in Schleife', one.loop, v => set('loop', v || null)),
          h('p.hint', 'Beim Spielen steuert der Laptop die Wiedergabe auf dem Beamer.')
        )
      );
    const mx = Math.max(maxStep(s), 0) + 1;
    P1.push(
      sec(
        'Erscheint',
        select(
          String(a[0].step || 0),
          [
            ['0', 'Sofort'],
            ...Array.from({ length: Math.min(12, mx) }, (_, i) => [String(i + 1), `beim ${i + 1}. Klick`])
          ],
          v => {
            for (const e of a) {
              if (+v) e.step = +v;
              else delete e.step;
            }
            this.ch(true);
            this.draw();
          },
          { 'aria-label': 'Erscheint' }
        )
      )
    );
    if (a.length > 1)
      P1.push(
        sec(
          'Ausrichten',
          h(
            'div.pr1',
            [
              ['align-start-vertical', 'Links bündig', 'l'],
              ['align-center-vertical', 'Senkrecht mittig', 'c'],
              ['align-end-vertical', 'Rechts bündig', 'r'],
              ['align-start-horizontal', 'Oben bündig', 't'],
              ['align-center-horizontal', 'Waagerecht mittig', 'm'],
              ['align-end-horizontal', 'Unten bündig', 'b']
            ].map(([i, t, k]) =>
              b(i, t, () => {
                const g = this.box4(a);
                for (const e of a) {
                  if (k === 'l') e.x = g.x;
                  if (k === 'c') e.x = g.x + (g.w - e.w) / 2;
                  if (k === 'r') e.x = g.x + g.w - e.w;
                  if (k === 't') e.y = g.y;
                  if (k === 'm') e.y = g.y + (g.h - e.h) / 2;
                  if (k === 'b') e.y = g.y + g.h - e.h;
                  e.x = Math.round(e.x);
                  e.y = Math.round(e.y);
                  this.place(e);
                }
                this.ch(true);
                this.mark();
              })
            )
          )
        )
      );
    P1.push(
      sec(
        'Anordnen',
        h(
          'div.pr1',
          b('bring-to-front', 'Ganz nach vorn', () => this.layer('top')),
          b('chevron-up', 'Eine Ebene vor', () => this.layer(1)),
          b('chevron-down', 'Eine Ebene zurück', () => this.layer(-1)),
          b('send-to-back', 'Ganz nach hinten', () => this.layer('back')),
          h('span.sep'),
          b('copy', 'Duplizieren', () => this.dup()),
          b('trash-2', 'Löschen', () => this.del())
        ),
        one &&
          h(
            'div.xy',
            [
              ['x', 'X'],
              ['y', 'Y'],
              ['w', 'Breite'],
              ['h', 'Höhe'],
              ['r', 'Drehung']
            ].map(([k, l]) =>
              h(
                'label',
                h('span', l),
                num(Math.round(one[k] || 0), v => {
                  if (v == null) return;
                  one[k] = k === 'w' ? Math.max(1, v) : k === 'h' ? Math.max(0, v) : v;
                  this.place(one);
                  this.mark();
                  this.ch();
                })
              )
            )
          ),
        h(
          'div.pr1',
          h('span', 'Deckkraft'),
          h('input', {
            type: 'range',
            min: 10,
            max: 100,
            value: Math.round((a[0].op ?? 1) * 100),
            'aria-label': 'Deckkraft',
            oninput: e => {
              for (const x of a) {
                const v = +e.target.value / 100;
                if (v < 1) x.op = v;
                else delete x.op;
                const n = this.node(x.id);
                if (n) n.style.opacity = v;
              }
              this.ch();
            }
          })
        )
      )
    );
    fill(this.insp, P1);
  },
  fmtSize(v) {
    this.fmt('size', v);
  },
  fmtStep(d) {
    const q = this.els().find(e => ['text', 'table', 'shape'].includes(e.t));
    if (!q) return;
    const L = [14, 18, 22, 26, 30, 34, 38, 42, 48, 54, 60, 72, 84, 96, 120, 160, 200],
      c = q.size || 32,
      n = d > 0 ? L.find(x => x > c) : [...L].reverse().find(x => x < c);
    if (n) this.fmt('size', n);
  },
  layer(d) {
    const E = this.sl().els,
      a = this.els();
    if (d === 'top' || d === 'back') {
      const r = E.filter(e => !a.includes(e));
      E.splice(0, E.length, ...(d === 'top' ? [...r, ...a] : [...a, ...r]));
    } else
      for (const e of d > 0 ? [...a].reverse() : a) {
        const i = E.indexOf(e),
          j = clamp(i + d, 0, E.length - 1);
        if (!a.includes(E[j])) E.splice(j, 0, E.splice(i, 1)[0]);
      }
    this.ch(true);
    this.draw();
  },
  dup() {
    this.stop();
    this.paste(this.els().map(clone), 30);
  },
  paste(L, d = 30) {
    L = L.filter(e => !e.media || C.media[e.media]);
    if (!L.length) return;
    for (const e of L) {
      e.id = uid();
      e.x += d;
      e.y += d;
      this.sl().els.push(e);
    }
    this.sel = new Set(L.map(e => e.id));
    this.ch(true);
    this.draw();
  },
  del() {
    const s = this.sl();
    this.edit = null;
    this.tgt = null;
    s.els = s.els.filter(e => !this.sel.has(e.id));
    this.sel.clear();
    this.ch(true);
    this.draw();
    this.wrap.focus({ preventScroll: true });
  },
  /* Stift und Radierer */
  penDown(e, px, py) {
    const d = [Math.round(px), Math.round(py)],
      st = { d, c: this.pen.c, w: this.pen.w, ...(this.pen.hl ? { hl: true } : {}) },
      n = inkNode({ ...st, c: colOf(st.c) });
    n.removeAttribute('stroke');
    n.style.stroke = colOf(st.c);
    this.ink.replaceChildren(n);
    this.drag(
      (x, y) => {
        const l = d.length;
        if (Math.hypot(d[l - 2] - x, d[l - 1] - y) > 2) {
          d.push(Math.round(x), Math.round(y));
          n.setAttribute('d', inkPath(d));
        }
      },
      () => {
        const E = this.sl().els,
          old = E.find(q => q.id === this.inkId),
          abs = old ? old.paths.map(p => ({ ...p, d: p.d.map((v, i) => (i % 2 ? v + old.y : v + old.x)) })) : [];
        abs.push(st);
        let x0 = 1e9,
          y0 = 1e9,
          x1 = -1e9,
          y1 = -1e9;
        for (const p of abs)
          for (let i = 0; i < p.d.length; i += 2) {
            x0 = Math.min(x0, p.d[i] - p.w / 2);
            x1 = Math.max(x1, p.d[i] + p.w / 2);
            y0 = Math.min(y0, p.d[i + 1] - p.w / 2);
            y1 = Math.max(y1, p.d[i + 1] + p.w / 2);
          }
        x0 = Math.floor(x0);
        y0 = Math.floor(y0);
        const w = Math.ceil(x1 - x0) || 1,
          hh = Math.ceil(y1 - y0) || 1,
          el = {
            id: old ? old.id : uid(),
            t: 'ink',
            x: x0,
            y: y0,
            w,
            h: hh,
            r: 0,
            bw: w,
            bh: hh,
            paths: abs.map(p => ({ ...p, d: p.d.map((v, i) => (i % 2 ? v - y0 : v - x0)) }))
          };
        if (old) E[E.indexOf(old)] = el;
        else E.push(el);
        this.inkId = el.id;
        this.ch(true);
        this.draw();
      }
    );
  },
  eraseDown(e, px, py) {
    let hit = false;
    const at = (x, y) => {
      const E = this.sl().els;
      for (const q of [...E])
        if (q.t === 'ink') {
          const kx = (q.bw || q.w) / (q.w || 1),
            ky = (q.bh || q.h) / (q.h || 1),
            ux = (x - q.x) * kx,
            uy = (y - q.y) * ky,
            keep = q.paths.filter(p => {
              for (let i = 0; i < p.d.length; i += 2)
                if (Math.hypot(p.d[i] - ux, p.d[i + 1] - uy) < 16 + p.w / 2) return false;
              return true;
            });
          if (keep.length < q.paths.length) {
            hit = true;
            if (keep.length) {
              q.paths = keep;
              this.redraw(q);
            } else {
              E.splice(E.indexOf(q), 1);
              const n = this.node(q.id);
              n && n.remove();
              if (this.inkId === q.id) this.inkId = null;
            }
          }
        }
    };
    at(px, py);
    this.drag(at, () => {
      if (hit) this.ch(true);
    });
  },
  /* Vorschau mit allen Klicks */
  preview() {
    this.stop();
    const a = this.own().slides;
    let i = this.i,
      n = 0;
    const host = h('div.host'),
      num1 = h('span.mut'),
      show = () => {
        const s = a[i];
        st.paint({
          key: 'pv' + s.id,
          title: '',
          timer: false,
          bar: null,
          bare: true,
          bg: s.bg && s.bg !== 'auto' ? s.bg : '',
          tone: slideTone(s).slice(2),
          body: () => h('div.v-slide', slideNode(s, { live: true }))
        });
        for (const e of $$('.sl-el[data-step]', st.main)) e.classList.toggle('wait', +e.dataset.step > n);
        num1.textContent = `Folie ${i + 1} von ${a.length}`;
      },
      go = d => {
        if (d > 0) {
          if (n < maxStep(a[i])) n++;
          else if (i < a.length - 1) {
            i++;
            n = 0;
          }
        } else if (n > 0) n--;
        else if (i > 0) {
          i--;
          n = maxStep(a[i]);
        }
        show();
      },
      key = e => {
        if (['ArrowRight', ' ', 'PageDown'].includes(e.key)) {
          e.preventDefault();
          go(1);
        }
        if (['ArrowLeft', 'PageUp'].includes(e.key)) {
          e.preventDefault();
          go(-1);
        }
      };
    let st = null;
    dlg({
      title: 'Vorschau',
      wide: true,
      cls: 'pvd',
      body: h(
        'div',
        h(
          'div.pv',
          {
            onclick: e => {
              if (!e.target.closest('video,audio,button')) go(1);
            }
          },
          host
        ),
        h(
          'div.row',
          btn('Zurück', { icon: 'chevron-left', kind: 'ghost', onclick: () => go(-1) }),
          btn('Weiter', { icon: 'chevron-right', onclick: () => go(1) }),
          num1
        )
      ),
      actions: null,
      onclose: () => {
        document.removeEventListener('keydown', key, true);
        st.destroy();
      }
    });
    st = new Stage(host, 'preview');
    stages.delete(st);
    document.addEventListener('keydown', key, true);
    show();
    requestAnimationFrame(() => {
      st.scale();
      st.refit();
    });
  }
};
document.addEventListener(
  'keydown',
  e => {
    if (!SEd.on || !ED.on || $('dialog[open]')) return;
    const m = e.metaKey || e.ctrlKey,
      k = e.key,
      stop = () => {
        e.preventDefault();
        e.stopPropagation();
      };
    if (SEd.edit) {
      if (k === 'Escape') {
        stop();
        SEd.stop();
        SEd.wrap.focus({ preventScroll: true });
      } else if (k === 'Tab') {
        stop();
        const q = SEd.sl().els.find(x => x.id === SEd.edit);
        if (SEd.cell) {
          let [r, c] = SEd.cell.split(',').map(Number);
          c += e.shiftKey ? -1 : 1;
          if (c >= q.rows[0].length) {
            c = 0;
            r++;
          }
          if (c < 0) {
            c = q.rows[0].length - 1;
            r--;
          }
          if (r < 0) return;
          if (r >= q.rows.length) {
            SEd.tab('r+');
            return;
          }
          SEd.startEdit(q.id, `${r},${c}`);
        } else exec(e.shiftKey ? 'outdent' : 'indent');
      }
      return;
    }
    if (typing(e) || !SEd.wrap.isConnected) return;
    const a = SEd.els();
    if (m && k.toLowerCase() === 'a') {
      stop();
      SEd.sel = new Set(SEd.sl().els.map(x => x.id));
      SEd.mark();
      SEd.props();
    } else if (m && k.toLowerCase() === 'd' && a.length) {
      stop();
      SEd.dup();
    } else if ((k === 'Delete' || k === 'Backspace') && a.length) {
      stop();
      SEd.del();
    } else if (k === 'Escape') {
      if (SEd.tool) SEd.setTool(SEd.tool);
      else if (a.length) {
        SEd.sel.clear();
        SEd.mark();
        SEd.props();
      }
    } else if ((k === 'Enter' || k === 'F2') && a.length === 1 && document.activeElement === SEd.wrap) {
      if (['text', 'table', 'shape'].includes(a[0].t)) {
        stop();
        SEd.startEdit(a[0].id);
      }
    } else if (/^Arrow/.test(k) && a.length && document.activeElement === SEd.wrap) {
      stop();
      const d = e.shiftKey ? 20 : 2;
      for (const q of a) {
        q.x += k === 'ArrowLeft' ? -d : k === 'ArrowRight' ? d : 0;
        q.y += k === 'ArrowUp' ? -d : k === 'ArrowDown' ? d : 0;
        SEd.place(q);
      }
      SEd.mark();
      SEd.ch();
    } else if ((k === 'PageDown' || k === 'PageUp') && document.activeElement === SEd.wrap) {
      const n = SEd.i + (k === 'PageDown' ? 1 : -1);
      if (SEd.own().slides[n]) {
        stop();
        SEd.i = n;
        SEd.sel.clear();
        SEd.build();
      }
    }
  },
  true
);
for (const ev of ['copy', 'cut'])
  document.addEventListener(ev, e => {
    if (!SEd.on || SEd.edit || typing(e) || !SEd.sel.size || $('dialog[open]')) return;
    e.preventDefault();
    SEd.clip = JSON.stringify(SEd.els());
    SEd.clipT =
      SEd.els()
        .map(q => plain(q.html || ''))
        .join('\n')
        .trim() || 'PEC-Element';
    e.clipboardData.setData('text/plain', SEd.clipT);
    try {
      e.clipboardData.setData('application/x-pec-elemente', SEd.clip);
    } catch {
      /* eigener Typ nicht erlaubt */
    }
    if (ev === 'cut') SEd.del();
  });
document.addEventListener('paste', async e => {
  if (!SEd.on || SEd.edit || typing(e) || $('dialog[open]')) return;
  const d = e.clipboardData,
    own =
      d.getData('application/x-pec-elemente') ||
      (SEd.clip && !d.files.length && d.getData('text/plain').trim() === SEd.clipT ? SEd.clip : '');
  e.preventDefault();
  if (own) {
    try {
      return SEd.paste(JSON.parse(own));
    } catch {
      /* weiter unten */
    }
  }
  const html = d.getData('text/html'),
    tb = html && new DOMParser().parseFromString(html, 'text/html').querySelector('table');
  if (tb) {
    const rows = [...tb.rows]
        .slice(0, 20)
        .map(r => [...r.cells].slice(0, 8).map(c => plain(c.innerHTML).replace(/\s+/g, ' '))),
      n = Math.max(1, ...rows.map(r => r.length));
    if (rows.length) {
      SEd.add({
        t: 'table',
        w: Math.min(1420, n * 330),
        h: rows.length * 62,
        rows: rows.map(r => [...r, ...Array(n - r.length).fill('')]),
        head: true,
        size: rows.length > 9 ? 24 : 32
      });
      return;
    }
  }
  const f = [...d.files].filter(x => /^(image|video|audio)\//.test(x.type));
  if (f.length) return SEd.addMedia(await importAll(f));
  const t = d.getData('text/plain');
  if (t.trim()) {
    const q = SEd.add({ t: 'text', w: 900, h: 80, size: 36, html: toEd(t.trim()) });
    SEd.grow(q);
    SEd.mark();
    SEd.ch(true);
  }
});
