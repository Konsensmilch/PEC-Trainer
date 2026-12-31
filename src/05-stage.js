/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Bühne: alles, was die Mitspieler sehen. Gezeichnet wird immer auf 1600 × 900 Einheiten und dann skaliert,
   damit Vorschau, Beamer und Spiegelmodus gleich aussehen. */
const SW = 1600,
  SH = 900,
  stages = new Set();
const svgEl = (tag, a = {}) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(a)) if (v != null) e.setAttribute(k, v);
  return e;
};
const Ink = { tool: '', color: '#d22f2f', w: 6, s: {}, cur: null };
const Zoom = { key: '', k: 1, x: 0, y: 0 };

/* Text so groß wie möglich, aber immer vollständig */
const fit = (content, o = {}) =>
  h('div.fit', { class: o.cls || '', 'data-max': o.max || 56, 'data-min': o.min || 15 }, h('div.fit-in', content));
function autofit(el) {
  const inn = el.firstElementChild;
  if (!inn || !el.clientHeight) return;
  const max = +el.dataset.max,
    min = +el.dataset.min,
    cs = el.ownerDocument.defaultView.getComputedStyle(el),
    H = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom),
    W = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const ok = s => {
    el.style.fontSize = s + 'px';
    return inn.offsetHeight <= H + 1 && inn.scrollWidth <= W + 1;
  };
  if (ok(max)) return;
  let lo = min,
    hi = max;
  while (hi - lo > 0.6) {
    const m = (lo + hi) / 2;
    if (ok(m)) lo = m;
    else hi = m;
  }
  ok(lo);
}
const rich = html => {
  const t = String(html || '');
  return /<[a-z][^>]*>/i.test(t) ? h('div.rich', { rich: t }) : h('div.rich.pre', t);
};

/* Bilder, Videos und Töne auf der Bühne. Das Video der Vorschau steuert das auf dem Beamer. */
function mediaEl(id, o = {}) {
  const k = kindOf(id),
    u = mediaUrl(id),
    m = (C && C.media[id]) || {};
  if (!u) return h('div.nomedia', 'Bild fehlt in der Datei');
  if (k === 'image') return h('img', { src: u, alt: o.alt || '', draggable: 'false', decoding: 'async' });
  const v = h(k, {
    src: u,
    controls: true,
    preload: 'auto',
    playsinline: true,
    'data-sync': (o.sync || '') + id,
    loop: o.loop ? true : null
  });
  if (k === 'audio') return h('div.audio', ic('volume-2', 96), m.title && h('p', m.title), v);
  return v;
}
function bindVideos(stage) {
  for (const v of $$('video,audio', stage.main)) {
    const sync = v.dataset.sync,
      master = stage.kind !== 'beamer' || ![...stages].some(s => s.kind === 'preview');
    if (!master) {
      v.muted = true;
      v.controls = false;
      continue;
    }
    const others = f => {
      for (const s of stages)
        if (s !== stage)
          for (const x of $$('video,audio', s.main))
            if (x.dataset.sync === sync)
              try {
                f(x);
              } catch {
                /* noch nicht bereit */
              }
    };
    v.addEventListener('play', () =>
      others(x => {
        x.currentTime = v.currentTime;
        const p = x.play();
        p && p.catch(() => {});
      })
    );
    v.addEventListener('pause', () =>
      others(x => {
        x.pause();
        x.currentTime = v.currentTime;
      })
    );
    v.addEventListener('seeked', () =>
      others(x => {
        x.currentTime = v.currentTime;
      })
    );
    v.addEventListener('ratechange', () =>
      others(x => {
        x.playbackRate = v.playbackRate;
      })
    );
    v.addEventListener('timeupdate', () =>
      others(x => {
        if (Math.abs(x.currentTime - v.currentTime) > 0.45) x.currentTime = v.currentTime;
      })
    );
    if (v.dataset.auto) {
      const p = v.play();
      p && p.catch(() => {});
    }
  }
}

class Stage {
  constructor(host, kind) {
    this.host = host;
    this.kind = kind;
    this.key = null;
    this.bk = '';
    this.el = h(
      'div.stage',
      { class: 'k-' + kind },
      (this.top = h(
        'div.st-top',
        h('div.st-left', (this.logo = h('div.st-logo')), (this.title = h('div.st-title'))),
        (this.time = h('div.st-time')),
        (this.meta = h('div.st-meta'))
      )),
      (this.prog = h('div.st-prog', h('i'))),
      (this.main = h('div.st-main')),
      (this.bar = h('div.st-bar'))
    );
    this.ink = svgEl('svg', { class: 'st-ink', viewBox: `0 0 ${SW} ${SH}` });
    this.dot = svgEl('circle', { r: 11, class: 'st-dot', cx: -50, cy: -50 });
    this.blank = h('div.st-blank');
    this.el.append(this.ink, this.blank);
    host.append(this.el);
    this.scale = () => {
      const w = host.clientWidth,
        hh = host.clientHeight,
        k = Math.min(w / SW, hh / SH) || 0.1;
      this.k = k;
      this.el.style.transform = `translate(${(w - SW * k) / 2}px,${(hh - SH * k) / 2}px) scale(${k})`;
    };
    this.ro = new ResizeObserver(this.scale);
    this.ro.observe(host);
    this.scale();
    const pos = e => {
      const r = this.el.getBoundingClientRect();
      return [Math.round((e.clientX - r.left) / this.k), Math.round((e.clientY - r.top) / this.k)];
    };
    this.ink.addEventListener('pointerdown', e => {
      if (!Ink.tool || e.button > 0) return;
      e.preventDefault();
      try {
        this.ink.setPointerCapture(e.pointerId);
      } catch {
        /* Zeiger schon weg */
      }
      const [x, y] = pos(e);
      if (Ink.tool === 'zoom') {
        if (Zoom.key === this.key && Zoom.k > 1) Zoom.k = 1;
        else Object.assign(Zoom, { key: this.key, k: 2.2, x, y });
        paintZoom();
        return;
      }
      if (Ink.tool === 'pen') {
        Ink.cur = { c: Ink.color, w: Ink.w, d: [x, y] };
        (Ink.s[this.key] = Ink.s[this.key] || []).push(Ink.cur);
        paintInk();
      }
      if (Ink.tool === 'erase') {
        this.er = true;
        eraseAt(this.key, x, y);
      }
    });
    this.ink.addEventListener('pointermove', e => {
      const [x, y] = pos(e);
      if (Ink.tool === 'ptr') {
        for (const s of stages) {
          s.dot.setAttribute('cx', x);
          s.dot.setAttribute('cy', y);
        }
        return;
      }
      if (Ink.cur && e.buttons) {
        const d = Ink.cur.d;
        if (Math.hypot(d[d.length - 2] - x, d[d.length - 1] - y) > 2) {
          d.push(x, y);
          for (const s of stages) {
            const p = s.ink.querySelector('path:last-of-type');
            p && p.setAttribute('d', inkPath(d));
          }
        }
      } else if (this.er && e.buttons) eraseAt(this.key, x, y);
    });
    const up = () => {
      Ink.cur = null;
      this.er = false;
    };
    this.ink.addEventListener('pointerup', up);
    this.ink.addEventListener('pointercancel', up);
    this.ink.addEventListener('pointerleave', () => {
      for (const s of stages) s.dot.setAttribute('cx', -50);
    });
    stages.add(this);
  }
  destroy() {
    this.ro.disconnect();
    stages.delete(this);
    this.el.remove();
  }
  paint(v) {
    const el = this.el;
    el.dataset.theme = v.theme || stageTheme();
    el.style.setProperty('--slidebg', v.bg || 'var(--bg)');
    el.classList.toggle('nobar', !v.bar);
    el.classList.toggle('bare', !!v.bare);
    el.classList.toggle('notime', v.timer === false);
    el.classList.toggle('onlight', v.tone === 'light');
    el.classList.toggle('ondark', v.tone === 'dark');
    this.sceneFor(v.scene ? seasonNow() : '', el.dataset.theme, v.scene === 'menu');
    const logo = S.meta !== 'nie' && C && C.meta.logo ? mediaUrl(C.meta.logo) : '';
    if (this.lk !== logo) {
      this.lk = logo;
      const lm = logo && C.media[C.meta.logo];
      this.logo.style.cssText = logo
        ? `-webkit-mask-image:url("${logo}");mask-image:url("${logo}");width:${Math.min(200, Math.round((44 * (lm.w || 3)) / (lm.h || 1)))}px`
        : 'display:none';
    }
    this.title.replaceChildren(h('b', v.title || ''), v.sub ? h('span', v.sub) : '');
    const showMeta = S.meta === 'immer' || (S.meta === 'start' && v.home);
    this.meta.replaceChildren(...(showMeta ? metaLines() : []));
    if (this.key !== v.key) {
      this.key = v.key;
      for (const x of $$('video,audio', this.main)) x.pause();
      const b = v.body(this);
      this.main.replaceChildren(...(Array.isArray(b) ? b.flat(3).filter(Boolean) : [b]));
      this.refit();
      bindVideos(this);
      paintInk();
      paintZoom();
    }
    const bk = JSON.stringify([v.bar, el.className]);
    if (bk !== this.bk) {
      this.bk = bk;
      this.bar.replaceChildren(
        ...(v.bar || []).map(t =>
          h(
            'div.st-team',
            { class: [t.turn && 'turn', t.buzz && 'buzz', t.off && 'off'].filter(Boolean).join(' ') },
            h('span.n', t.name),
            t.tag && h('span.tag', t.tag),
            t.score != null && h('span.p', pts(t.score)),
            t.d && h('span.delta', { class: t.d > 0 ? 'up' : 'dn' }, sgn(t.d))
          )
        )
      );
      this.bar.style.gridTemplateColumns = `repeat(${Math.max(1, (v.bar || []).length)},minmax(0,1fr))`;
    }
    this.blank.classList.toggle('on', !!v.blank);
    this.showTime = v.timer !== false;
    paintTime(this);
    this.ink.style.pointerEvents = Ink.tool ? 'auto' : 'none';
    this.ink.dataset.tool = Ink.tool;
  }
  sceneFor(key, theme, low) {
    const k = key && key + theme + (Pal ? Pal.base : '') + (low ? 1 : 0);
    if (k === (this.sk || '')) return;
    this.sk = k;
    if (this.se) this.se.remove();
    this.se = key ? Scene.mount(this.el, key, { theme, dpr: 1, low }) : null;
  }
  refit() {
    for (const f of $$('.fit', this.main)) autofit(f);
    for (const t of $$('.pl-t', this.main)) {
      const c = t.parentElement,
        n = Math.floor((c.clientHeight - t.offsetTop - 8) / 26 + 0.05);
      t.hidden = n < 1;
      if (t.hidden) continue;
      t.style.maxHeight = n * 26 + 'px';
      const L = JSON.parse(t.dataset.l),
        e = t.dataset.e;
      let k = L.length;
      do t.textContent = L.slice(0, k).join(', ') + (k < L.length ? ' u.\u00a0a.' : '') + e;
      while (t.scrollHeight > n * 26 + 2 && --k > 0);
    }
  }
}
function metaLines() {
  if (!C) return [];
  const m = C.meta,
    a = [m.author, m.role, m.org].filter(Boolean).join(', '),
    d = [
      m.created && 'erstellt ' + fmtDate(m.created),
      m.modified && fmtDate(m.modified) !== fmtDate(m.created) && 'geändert ' + fmtDate(m.modified)
    ]
      .filter(Boolean)
      .join(', ');
  return [a && h('div', a), d && h('div', d)].filter(Boolean);
}
const inkPath = d => {
  let s = `M${d[0]} ${d[1]}`;
  if (d.length === 2) return s + 'l.1 0';
  for (let i = 2; i < d.length - 2; i += 2)
    s += `Q${d[i]} ${d[i + 1]} ${(d[i] + d[i + 2]) / 2} ${(d[i + 1] + d[i + 3]) / 2}`;
  return s + `L${d[d.length - 2]} ${d[d.length - 1]}`;
};
const inkNode = s =>
  svgEl('path', {
    d: inkPath(s.d),
    stroke: s.c,
    'stroke-width': s.w,
    fill: 'none',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    opacity: s.hl ? 0.4 : null
  });
function paintInk() {
  for (const s of stages) s.ink.replaceChildren(...(Ink.s[s.key] || []).map(inkNode), s.dot);
}
function eraseAt(key, x, y) {
  const a = Ink.s[key] || [],
    n = a.filter(s => {
      for (let i = 0; i < s.d.length; i += 2) if (Math.hypot(s.d[i] - x, s.d[i + 1] - y) < 24) return false;
      return true;
    });
  if (n.length !== a.length) {
    Ink.s[key] = n;
    paintInk();
  }
}
function paintZoom() {
  for (const s of stages) {
    const on = Zoom.k > 1 && Zoom.key === s.key;
    s.main.style.transformOrigin = on ? `${Zoom.x - s.main.offsetLeft}px ${Zoom.y - s.main.offsetTop}px` : '';
    s.main.style.transform = on ? `scale(${Zoom.k})` : '';
    s.el.classList.toggle('zoomed', on);
  }
}

/* Zeitgeber: rechnet mit der Uhr, nicht mit Zählschritten. */
const T = {
  total: 0,
  left: 0,
  run: false,
  end: 0,
  over: false,
  now() {
    return this.run ? Math.max(0, this.end - Date.now()) : this.left;
  },
  set(sec, run = true) {
    this.total = this.left = Math.max(0, sec * 1000);
    this.over = false;
    this.run = false;
    if (run && sec > 0) this.start();
    else paintTimes();
  },
  start() {
    if (this.run || this.left <= 0) return;
    this.end = Date.now() + this.left;
    this.run = true;
    paintTimes();
  },
  pause() {
    if (!this.run) return;
    this.left = this.now();
    this.run = false;
    paintTimes();
  },
  toggle() {
    if (this.run) this.pause();
    else if (this.left > 0) this.start();
    else if (this.total) {
      this.left = this.total;
      this.over = false;
      this.start();
    }
  },
  add(sec) {
    const v = Math.max(0, this.now() + sec * 1000);
    this.left = v;
    if (v > this.total) this.total = v;
    this.over = false;
    if (this.run) this.end = Date.now() + v;
    paintTimes();
  },
  off() {
    this.total = this.left = 0;
    this.run = this.over = false;
    paintTimes();
  },
  tick() {
    if (!this.run) return;
    if (this.now() <= 0) {
      this.run = false;
      this.left = 0;
      this.over = true;
      paintTimes();
      Snd.play('end');
      if (P) timeUp();
    } else paintTimes();
  }
};
setInterval(() => T.tick(), 100);
const tFmt = ms => {
  const s = Math.ceil(ms / 1000 - 0.02);
  return s >= 60
    ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
    : `0:${String(Math.max(0, s)).padStart(2, '0')}`;
};
function paintTime(st) {
  const on = st.showTime && T.total > 0,
    ms = T.now(),
    txt = on ? tFmt(ms) : '',
    low = on && ms <= 5500 && ms / T.total < 0.5;
  if (st.time.textContent !== txt) st.time.textContent = txt;
  st.time.classList.toggle('low', low);
  st.time.classList.toggle('stop', on && !T.run && !T.over);
  st.prog.classList.toggle('low', low);
  st.prog.classList.toggle('idle', !on);
  st.prog.firstChild.style.transform = `scaleX(${on ? ms / T.total : 0})`;
  for (const b of st.main.querySelectorAll('[data-time]')) {
    const t = b.dataset.time === 's' ? String(Math.max(0, Math.ceil(ms / 1000 - 0.02))) : tFmt(ms);
    if (b.textContent !== t) b.textContent = t;
    b.classList.toggle('low', low);
  }
}
function paintTimes() {
  for (const s of stages) paintTime(s);
  const g = $('#gmtime');
  if (g) {
    g.textContent = T.total ? tFmt(T.now()) : '–';
    g.classList.toggle('low', T.total > 0 && T.now() <= 5500 && T.now() / T.total < 0.5);
    const b = $('#gmtimebtn');
    if (b && b.dataset.run !== String(T.run)) {
      b.dataset.run = String(T.run);
      b.replaceChildren(ic(T.run ? 'pause' : 'play'), h('span', T.run ? 'Anhalten' : 'Weiter'), h('kbd', 'Leertaste'));
    }
  }
}

/* Bausteine der Bühnenansichten */
const figs = (ids, o = {}) =>
  h(
    'div.figs',
    { class: 'n' + Math.min(ids.length, 6) + (o.cls ? ' ' + o.cls : '') },
    ids.map((id, i) =>
      h('figure', mediaEl(id, { sync: o.sync || '' }), o.caps && o.caps[i] && h('figcaption', o.caps[i]))
    )
  );
const credits = ids => {
  const a = [...new Set(ids.map(credit).filter(Boolean))];
  return a.length ? h('div.credit', 'Bild: ' + a.join(' / ')) : null;
};
const vBig = (title, sub, cls = '') => h('div.v-big', { class: cls }, h('h1', title), sub && h('p', sub));
const vText = (html, ids = [], o = {}) =>
  h(
    'div.v-split',
    { class: (ids.length ? 'has' : '') + (ids.length && !plain(html) ? ' only' : '') },
    plain(html) ? fit(rich(html), { max: o.max || 46 }) : null,
    ids.length ? figs(ids, o) : null
  );
function vLab(kc, n, o = {}) {
  const ids = (n.labs || []).filter(i => kc.params[i]),
    arrows = o.arrows !== false,
    cols = ids.length > 16 ? 3 : ids.length > 8 ? 2 : 1,
    per = Math.ceil(ids.length / cols),
    out = [];
  for (let c = 0; c < cols; c++)
    out.push(
      h(
        'table.lab',
        h(
          'tbody',
          ids.slice(c * per, (c + 1) * per).map(i => {
            const p = kc.params[i],
              f = labFlag(p);
            return h(
              'tr',
              { class: arrows && f ? 'ab' : '' },
              h('th', p.n),
              h(
                'td.v',
                String(p.v ?? '').replace(/^-/, '\u2212') +
                  (arrows && f === 'h' ? ' \u2191' : arrows && f === 'l' ? ' \u2193' : '')
              ),
              h('td.u', p.u || ''),
              h('td.r', labRef(p))
            );
          })
        )
      )
    );
  return h('div.labs', { class: 'c' + cols }, out);
}
/* Befund auf der Bühne */
function vFinding(kc, id, o = {}) {
  const fr = freeOf(id),
    r = fr ? { n: { label: fr.name } } : findItem(kc, id);
  if (!r) return vBig('Unbekannter Befund');
  const n = r.n,
    f = fr || findingOf(kc, id),
    hasLab =
      (n.labs || []).some(i => kc.params[i] && String(kc.params[i].v ?? '') !== '') &&
      (f.state === 'normal' || f.state === 'befund'),
    ab = itemAbnormal(kc, n),
    txt = plain(f.text),
    ids = f.state === 'normal' || f.state === 'befund' ? f.media.filter(m => C.media[m]) : [];
  const word = f.state === 'befund' ? '' : f.state === 'normal' ? (ab ? '' : 'Normalbefund') : STATETXT[f.state] || '';
  const text = txt ? rich(f.text) : null,
    head = h('h2.f-name', dxLabel(kc, id));
  let body;
  if (!hasLab && !ids.length)
    body = word && !text ? vBig(word) : fit([word && h('p.word', word), text], { max: 46, cls: 'mid' });
  else
    body = h(
      'div.f-body',
      { class: hasLab && ids.length ? 'both' : ids.length ? 'pics' + (text || word ? '' : ' only') : 'labonly' },
      (word || text || hasLab) &&
        fit([word && h('p.word', word), hasLab && vLab(kc, n, { arrows: rules().klinik.arrows }), text], {
          max: hasLab ? 38 : 40,
          cls: hasLab ? 'lab' : ''
        }),
      ids.length ? figs(ids, { sync: 'f' }) : null
    );
  return h('div.v-find', head, body, credits(ids));
}
