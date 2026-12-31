/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Folien: gemeinsame Darstellung für Bühne, Editor und PDF. Koordinaten immer 1600 × 900. */
const NAMED = {
  auto: 'var(--fg)',
  acc: 'var(--acc)',
  mut: 'var(--mut)',
  bg: 'var(--bg)',
  soft: 'var(--soft)',
  ok: 'var(--ok)',
  no: 'var(--no)',
  none: 'transparent'
};
const colOf = (c, d) => (!c ? d || 'var(--fg)' : NAMED[c] || c);
const maxStep = s => Math.max(0, ...s.els.map(e => e.step || 0));
const lum = hex => {
  const m = /^#([0-9a-f]{6})/i.exec(hex || '');
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255;
};
function shapeSvg(e) {
  const s = svgEl('svg', {
      width: '100%',
      height: '100%',
      viewBox: `0 0 ${Math.max(1, e.w)} ${Math.max(1, e.h)}`,
      preserveAspectRatio: 'none',
      overflow: 'visible'
    }),
    sw = e.sw ?? 4,
    st = colOf(e.stroke, 'var(--acc)'),
    fl = e.fill ? colOf(e.fill) : 'none',
    a = {
      'stroke-width': sw,
      'vector-effect': 'non-scaling-stroke',
      'stroke-dasharray': e.dash ? `${sw * 3} ${sw * 2.4}` : null
    };
  const paint = n => {
      n.style.stroke = sw ? st : 'none';
      n.style.fill = fl;
      s.append(n);
      return n;
    },
    i = sw / 2;
  if (e.kind === 'ellipse')
    paint(
      svgEl('ellipse', { cx: e.w / 2, cy: e.h / 2, rx: Math.max(1, e.w / 2 - i), ry: Math.max(1, e.h / 2 - i), ...a })
    );
  else if (e.kind === 'line' || e.kind === 'arrow') {
    const x1 = e.flipX ? e.w : 0,
      y1 = e.flipY ? e.h : 0,
      x2 = e.flipX ? 0 : e.w,
      y2 = e.flipY ? 0 : e.h,
      L = Math.hypot(x2 - x1, y2 - y1) || 1,
      ux = (x2 - x1) / L,
      uy = (y2 - y1) / L,
      hd = e.kind === 'arrow' ? Math.min(L, 10 + sw * 3.2) : 0;
    const l = paint(
      svgEl('line', { x1, y1, x2: x2 - ux * hd * 0.8, y2: y2 - uy * hd * 0.8, ...a, 'stroke-linecap': 'round' })
    );
    l.style.fill = 'none';
    if (hd) {
      const p = svgEl('path', {
        d: `M${x2} ${y2}L${x2 - ux * hd - uy * hd * 0.5} ${y2 - uy * hd + ux * hd * 0.5}L${x2 - ux * hd + uy * hd * 0.5} ${y2 - uy * hd - ux * hd * 0.5}Z`
      });
      p.style.fill = st;
      s.append(p);
    }
    const hit = svgEl('line', { x1, y1, x2, y2, class: 'hit', 'stroke-width': Math.max(26, sw) });
    s.append(hit);
  } else
    paint(
      svgEl('rect', {
        x: i,
        y: i,
        width: Math.max(1, e.w - sw),
        height: Math.max(1, e.h - sw),
        rx: e.kind === 'round' ? Math.min(28, e.h / 4) : 0,
        ...a
      })
    );
  return s;
}
/* Breite des längsten Worts bei 1 px Schriftgröße. Tabellenzeilen werden damit etwas kleiner gesetzt, statt mitten im Wort umzubrechen. */
const wordW = (() => {
  let x;
  return (html, bold) => {
    x = x || h('canvas').getContext('2d');
    x.font = `${bold ? 700 : 400} 100px "PEC Sans",system-ui,sans-serif`;
    return (
      Math.max(
        0,
        ...plain(html)
          .split(/[\s\u200b\u00ad-]+/)
          .map(w => x.measureText(w).width)
      ) / 100
    );
  };
})();
/* Ein Element → DOM. o.edit: im Editor, o.print: im PDF */
function elNode(e, o = {}) {
  const n = h('div.sl-el', {
    class: 't-' + e.t,
    'data-id': e.id,
    'data-step': e.step || null,
    style: {
      left: e.x + 'px',
      top: e.y + 'px',
      width: e.w + 'px',
      height: e.h + 'px',
      transform: e.r ? `rotate(${e.r}deg)` : null,
      opacity: e.op != null && e.op < 1 ? e.op : null
    }
  });
  const font = x => {
    x.style.fontSize = (e.size || 32) + 'px';
    x.style.color = colOf(e.color);
    if (e.font === 'serif') x.classList.add('serif');
    if (e.align) x.style.textAlign = e.align;
    if (e.bold) x.style.fontWeight = 700;
    return x;
  };
  if (e.t === 'text') {
    n.append(
      font(
        h(
          'div.tx',
          {
            class: 'va-' + (e.va || 'top'),
            style: { background: e.bg ? colOf(e.bg) : null, padding: e.bg ? '14px 20px' : null }
          },
          h('div.txi', { rich: e.html || '' })
        )
      )
    );
  } else if (e.t === 'image') {
    const u = mediaUrl(e.media);
    if (u)
      n.append(h('img', { src: u, alt: e.alt || '', draggable: 'false', style: { objectFit: e.fit || 'contain' } }));
    else if (e.media || o.edit || o.thumb)
      n.append(h('div.nomedia', e.media ? 'Bild fehlt' : 'Bild einsetzen: Doppelklick'));
    if (e.credit !== false && credit(e.media) && !o.nocredit) n.append(h('div.sl-credit', credit(e.media)));
  } else if (e.t === 'video' || e.t === 'audio') {
    if (o.print || o.thumb)
      n.append(
        h(
          'div.vph',
          ic(e.t === 'video' ? 'film' : 'volume-2', 72),
          h(
            'p',
            (e.t === 'video' ? 'Video' : 'Ton') +
              (C.media[e.media] && C.media[e.media].name ? ': ' + C.media[e.media].name : '')
          )
        )
      );
    else if (o.edit) {
      const v = h(e.t, { src: mediaUrl(e.media), preload: 'metadata', muted: true });
      n.append(e.t === 'video' ? v : h('div.vph', ic('volume-2', 72), h('p', (C.media[e.media] || {}).name || 'Ton')));
      if (e.t === 'video') n.append(h('div.vbadge', ic('play', 40)));
    } else {
      const v = mediaEl(e.media, { sync: e.id, loop: e.loop });
      if (e.auto) (v.matches('video,audio') ? v : $('audio', v) || v).dataset.auto = '1';
      n.append(v);
    }
  } else if (e.t === 'table') {
    const rows = Array.isArray(e.rows) ? e.rows : [],
      t = font(h('table.sl-tab', { class: e.head === false ? '' : 'head' })),
      cw = e.cols || [];
    const sum = cw.reduce((a, b) => a + b, 0);
    if (cw.length)
      t.append(
        h(
          'colgroup',
          cw.map(w => h('col', { style: { width: (100 * w) / sum + '%' } }))
        )
      );
    const rowSize = (r, i) => {
      const b = e.bold || (i === 0 && e.head !== false),
        n = r.length || 1,
        s = Math.min(
          ...r.map(
            (c, j) =>
              (e.w * (sum && cw[j] ? cw[j] / sum : 1 / n) - 2) /
              (wordW(String(c ?? ''), b || /<(b|strong)\b/i.test(c)) + 1.02)
          )
        ),
        m = e.size || 32;
      return s < m ? Math.max(m * 0.55, s) + 'px' : null;
    };
    t.append(
      h(
        'tbody',
        rows.map((r, i) =>
          h(
            'tr',
            { style: { fontSize: rowSize(Array.isArray(r) ? r : [], i) } },
            (Array.isArray(r) ? r : []).map((c, j) =>
              h(i === 0 && e.head !== false ? 'th' : 'td', { 'data-c': i + ',' + j, rich: String(c ?? '') })
            )
          )
        )
      )
    );
    n.append(t);
  } else if (e.t === 'shape') {
    n.append(shapeSvg(e));
    if (e.html && e.kind !== 'line' && e.kind !== 'arrow')
      n.append(
        font(h('div.tx', { class: 'va-middle over', style: { padding: '12px 18px' } }, h('div.txi', { rich: e.html })))
      );
  } else if (e.t === 'ink') {
    const s = svgEl('svg', {
      width: '100%',
      height: '100%',
      viewBox: `0 0 ${e.bw || e.w} ${e.bh || e.h}`,
      preserveAspectRatio: 'none',
      overflow: 'visible'
    });
    for (const p of e.paths || [])
      if (Array.isArray(p.d)) {
        const k = inkNode(p);
        k.style.stroke = colOf(p.c);
        k.removeAttribute('stroke');
        s.append(k);
      }
    n.append(s);
  } else {
    const f = isO(e.fallback) ? e.fallback : typeof e.fallback === 'string' ? { html: e.fallback } : {};
    if (f.media && mediaUrl(f.media))
      n.append(h('img', { src: mediaUrl(f.media), alt: '', style: { objectFit: 'contain' } }));
    else
      n.append(
        font(
          h(
            'div.tx.unk',
            h('div.txi', { rich: f.html || f.text || 'Dieses Element stammt aus einer neueren App-Version.' })
          )
        )
      );
  }
  return n;
}
const slideNode = (s, o = {}) =>
  h(
    'div.slide',
    { style: { background: s.bg && s.bg !== 'auto' ? s.bg : null }, class: slideTone(s) },
    s.els.map(e => elNode(e, o))
  );
const slideTone = s => {
  const l = s.bg && s.bg !== 'auto' ? lum(s.bg) : null;
  return l == null ? '' : l > 0.55 ? 'onlight' : 'ondark';
};
/* Verkleinerte Vorschau */
function thumb(s, w = 200, o = {}) {
  const k = w / SW;
  return h(
    'div.thumb',
    { style: { width: w + 'px', height: Math.round(SH * k) + 'px' }, 'data-theme': o.theme || stageTheme() },
    h(
      'div',
      { style: { transform: `scale(${k})`, transformOrigin: '0 0', width: SW + 'px', height: SH + 'px' } },
      slideNode(s, { thumb: true, ...o })
    )
  );
}
const newSlide = (title = '') => ({
  id: uid(),
  bg: 'auto',
  note: '',
  els: [
    {
      id: uid(),
      t: 'text',
      x: 90,
      y: 60,
      w: 1420,
      h: 100,
      r: 0,
      html: title || 'Überschrift',
      size: 60,
      font: 'serif',
      color: 'acc',
      va: 'middle'
    },
    {
      id: uid(),
      t: 'text',
      x: 90,
      y: 190,
      w: 1420,
      h: 620,
      r: 0,
      html: '<ul><li>Erster Punkt</li><li>Zweiter Punkt</li></ul>',
      size: 38
    }
  ]
});
