/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* PDF-Export: Folien im Querformat, Unterlagen im Hochformat. Die Seiten entstehen mit festen Maßen in #pdf, 11b-pdf.js macht daraus die Datei. */
const PRO = { set: null, per: '1', notes: false, all: false, sol: true };
const prSlides = () => {
  const M = C.modes,
    nm = (t, x, i) => `${t} ${i + 1}: ${plain(x) || 'ohne Lösung'}`;
  return [
    ['s_blick', 'Blickdiagnosen', M.blick.items.map((x, i) => [nm('Blickdiagnose', x.solution, i), x.slides])],
    [
      's_dd',
      'Differentialdiagnosen',
      M.dd.sets.map(x => ['Differentialdiagnosen: ' + (short(x.vd, 80) || x.title), x.slides])
    ],
    [
      's_mc',
      'Multiple-Choice-Fragen',
      M.mc.columns.flatMap(c => c.q.map(q => [`${c.title}, ${nf(q.value)} Punkte`, q.slides]))
    ],
    [
      's_klinik',
      'Klinischer Fall',
      M.klinik.cases.map(x => [
        'Klinischer Fall: ' +
          (x.diagnoses
            .map(d => d.name)
            .filter(Boolean)
            .join(', ') || 'ohne Diagnose'),
        x.slides
      ])
    ]
  ];
};
const prPage = (wide, mark, cls, ...k) => {
  const p = h('section.pg', { class: `${wide ? 'quer' : 'hoch'} ${cls || ''}`, 'data-mark': mark || null }, k);
  $('#pdf').append(p);
  return p;
};
const prMeta = () =>
  C
    ? {
        t: C.meta.title || 'Fall ohne Titel',
        a: [C.meta.author, C.meta.role, C.meta.org].filter(Boolean).join(', '),
        logo: prImg(C.meta.logo, 190, 44)
      }
    : DOCM;
/* Bild mit festen Maßen, damit der Umbruch nicht auf das Laden warten muss */
const prImg = (id, W, H) => {
  const u = id && mediaUrl(id);
  if (!u) return null;
  const m = C.media[id] || {},
    w = m.w || 4,
    hh = m.h || 3,
    k = Math.min(W / w, H / hh);
  return h('img', { src: u, alt: '', style: { width: w * k + 'px', height: hh * k + 'px' } });
};
const prHead = (o, big = true) =>
  big
    ? h(
        'header.pd-h',
        h('div', h('p.k', o.m.t), h('h1', o.title), o.sub && h('p.s', o.sub)),
        (o.m.logo || o.m.a) && h('div.pd-m', o.m.logo && o.m.logo.cloneNode(), o.m.a && h('p', o.m.a))
      )
    : h('header.pd-h2', h('b', o.title), h('span', o.m.t));
const prFoot = t => h('footer.pd-f', h('span', t || ''), h('span.no'));
/* Blöcke der Reihe nach in die Spalten füllen. .keep bleibt beim nächsten Block, data-g wiederholt die Überschrift nach einem Umbruch. Rückgabe: was nicht mehr passt */
function prFill(cols, q) {
  let i = 0;
  const full = c => c.scrollHeight > c.clientHeight + 1;
  for (const c of cols) {
    c.replaceChildren();
    let n = 0;
    while (i < q.length) {
      const b = q[i];
      if (!n && b.dataset.g) c.append(h('h3.cont', b.dataset.g, h('small', 'Fortsetzung')));
      c.append(b);
      if (!full(c)) {
        i++;
        n++;
        continue;
      }
      if (!n) {
        for (let s = 0.95; s > 0.5 && full(c); s -= 0.05) b.style.fontSize = s + 'em';
        i++;
        break;
      }
      b.remove();
      while (n > 1 && c.lastElementChild.classList.contains('keep')) {
        c.lastElementChild.remove();
        i--;
        n--;
      }
      break;
    }
  }
  return q.slice(i);
}
function prFlow(o, blocks) {
  let q = blocks.flat(9).filter(Boolean);
  const pages = [];
  if (!q.length) q = [h('p.mut', 'Noch kein Inhalt.')];
  while (q.length) {
    const first = !pages.length,
      cols = Array.from({ length: o.cols || 1 }, () => h('div.pd-c')),
      b = h('div.pd-b', { style: { gridTemplateColumns: `repeat(${cols.length},minmax(0,1fr))` } }, cols);
    pages.push(prPage(o.wide, first ? o.mark || o.title : null, o.cls, prHead(o, first), b, prFoot(o.foot || o.m.a)));
    const cur = q;
    q = prFill(cols, cur);
    if (!q.length && cols.length > 1) {
      const H = b.clientHeight;
      for (let k = 0.2; k <= 1.001; k += 0.025) {
        b.style.flex = 'none';
        b.style.height = H * k + 'px';
        if (!prFill(cols, cur).length) break;
      }
    }
  }
  pages.forEach((p, i) => {
    $('.no', p).textContent = pages.length > 1 ? `Seite ${i + 1} von ${pages.length}` : '';
  });
  return pages;
}
const prRich = (v, cls = '') => {
  const r = rich(v || '');
  return r.children.length > 1 && ![...r.childNodes].some(n => n.nodeType === 3 && n.data.trim())
    ? [...r.children].map(c => h('div.rich', { class: cls }, c))
    : [h('div', { class: cls }, r)];
};
const prPics = (ids, W, H) =>
  ids
    .filter(id => mediaUrl(id))
    .map(id => {
      const im =
        kindOf(id) === 'image'
          ? prImg(id, W, H)
          : h(
              'div.vph',
              { style: { width: Math.min(W, H * 1.6) + 'px', height: Math.min(W / 1.6, H) + 'px' } },
              ic(kindOf(id) === 'video' ? 'film' : 'volume-2', 26),
              h('span', (C.media[id] || {}).name)
            );
      return h('figure', { style: { width: im.style.width } }, im, credit(id) && h('figcaption', credit(id)));
    });
const prK = (l, v) => (plain(v) ? h('div.pr-k', h('b', l), rich(v)) : null);
/* Folien: eine je Seite im Querformat oder zwei im Hochformat */
function prSlidePages(grp) {
  const two = PRO.per === '2',
    nt = PRO.notes && grp[2].some(([, L]) => L.some(s => plain(s.note)));
  let page = null;
  for (const [t, L] of grp[2])
    L.forEach((s, i) => {
      const note = nt
          ? h(
              'div.pr-note',
              { class: plain(s.note) ? '' : 'leer' },
              fit(rich(s.note), { max: two ? 11.5 : 13, min: 6 })
            )
          : null,
        w = two ? (note ? 640 : 700) : note ? 880 : 1048,
        k = w / SW,
        m = i ? null : t;
      const k1 = [
        h(
          'p.pr-sh',
          h('b', t),
          L.length > 1 && h('span', `Folie ${i + 1} von ${L.length}`),
          h('span.grow'),
          h('span', C.meta.title)
        ),
        h(
          'div.pr-sl',
          { 'data-theme': 'light', style: { width: w + 'px', height: SH * k + 'px' } },
          h(
            'div',
            { style: { transform: `scale(${k})`, transformOrigin: '0 0', width: SW + 'px', height: SH + 'px' } },
            slideNode(s, { print: true })
          )
        ),
        note
      ];
      const box = h('div.pr-s', { style: { width: w + 2 + 'px' } }, k1);
      if (!two) return prPage(true, m, 'ps', box);
      if (!page || page.children.length === 2) page = prPage(false, m || t, 'ps2');
      page.append(box);
    });
}
const kmPair = g => {
  const s = g.k.filter(x => x.k);
  return s.length === 2 && s.length === g.k.length && s.every(x => /KM|Kontrast/i.test(x.label) && x.k.every(y => !y.k))
    ? s
    : null;
};
/* Preisliste: gleiche Regionen mit und ohne Kontrastmittel stehen in einer Zeile */
function prPrices(tree) {
  const row = (n, g, p2) =>
      h(
        'p.pr-p',
        { 'data-g': g },
        h('span', n.label),
        h('b', nf(n.price || 0), n.est && h('sup', '*')),
        p2 !== undefined && h('b', p2)
      ),
    out = [],
    top = tree.filter(n => !n.k);
  const grp = n => {
    out.push(h('h3.keep', h('span', n.label), h('small', priceSpan(n))));
    const km = kmPair(n);
    if (km) {
      const [a, b] = km,
        l = a.k.map(x => [x.label, x, null]);
      let at = -1;
      for (const y of b.k) {
        const i = l.findIndex(z => z[0] === y.label);
        if (i >= 0) {
          l[i][2] = y;
          at = i;
        } else l.splice(++at, 0, [y.label, null, y]);
      }
      out.push(h('p.pr-p.km.kmh.keep', { 'data-g': n.label }, h('span', 'Region'), h('b', a.label), h('b', b.label)));
      const v = x => (x ? nf(x.price || 0) : '\u2013');
      for (const [t, x, y] of l)
        out.push(
          h(
            'p.pr-p.km',
            { 'data-g': n.label },
            h('span', t),
            h('b', v(x), x && x.est && h('sup', '*')),
            h('b', v(y), y && y.est && h('sup', '*'))
          )
        );
      return;
    }
    for (const q of n.k) if (!q.k) out.push(row(q, n.label));
    for (const q of n.k)
      if (q.k) {
        out.push(h('h4.keep', { 'data-g': n.label }, q.label));
        for (const x of leafs(q)) out.push(row(x, n.label));
      }
  };
  if (top.length) grp({ label: 'Allgemein', k: top });
  tree.filter(n => n.k && leafs(n).length).forEach(grp);
  /* Beim Spaltenwechsel bleiben unter einer Überschrift und am Ende einer Gruppe mindestens zwei Zeilen zusammen */
  const hd = out.map(b => /^H/.test(b.tagName)),
    kp = out.map(b => b.classList.contains('keep'));
  out.forEach((b, i) => {
    if (!kp[i] && i + 1 < out.length && !hd[i + 1] && (kp[i - 1] || i + 2 === out.length || hd[i + 2]))
      b.classList.add('keep');
  });
  return out;
}
const priceDoc = (tree, m) =>
  prFlow(
    {
      title: 'Preisliste Diagnostik',
      sub: 'Klinischer Fall, Kosten je Anforderung in Punkten, nicht offiziell vom PEC',
      m,
      cols: 2,
      cls: 'prl',
      foot: (() => {
        let e = false;
        walkTree(tree, n => {
          if (n.est) e = true;
        });
        return (
          'Die Preise sind nicht offiziell vom PEC. ' +
          (e
            ? 'Vorlage war eine Liste von 2016, mit * markierte Preise sind geschätzt.'
            : 'Jede Anforderung kostet, auch wenn sie wiederholt wird.')
        );
      })()
    },
    prPrices(tree)
  );

/* Differentialdiagnosen: Antwortbogen für ein Team und Jurybogen für bis zu 6 Teams */
const PRIVAT = 'Privates Übungsmaterial, nicht offiziell vom Paul-Ehrlich-Contest.';
const lin = (n, num) =>
  h(
    'div.w',
    Array.from({ length: n }, (_, i) => h('i', num ? `${i + 1}.` : ''))
  );
function ddBlatt(o) {
  const p = o.pts,
    row = (b, s, m, n, num) =>
      h(
        'div.ro',
        { style: { flex: `${n} 1 0` } },
        h('div.l', h('b', b), s && h('span', s)),
        lin(n, num),
        h('div.p', h('small', 'Punkte'), h('span', '/ ' + nf(m)))
      ),
    sum = o.n * p.img + p.vd + p.dd + p.diag + p.th;
  return prPage(
    false,
    o.mark || 'Antwortbogen',
    'aw',
    prHead({ ...o, title: 'Differentialdiagnosen', sub: 'Antwortbogen für ein Team' }),
    h('div.fi', h('p', 'Team'), h('p', 'Patient', o.pat && h('b', o.pat)), h('p', 'Datum')),
    h(
      'div.rows',
      h('i.bg'),
      Array.from({ length: o.n }, (_, i) => row(`Bild ${i + 1}`, 'Pathologischer Befund', p.img, 2)),
      row('Verdachtsdiagnose', '', p.vd, 2),
      row('Wichtige Differential\u00addiagnosen', '', p.dd, 3, true),
      row('Weiterführende Diagnostik', '', p.diag, 3),
      row('Behandlungs\u00adoptionen', '', p.th, 3)
    ),
    h(
      'div.su',
      h('span', 'Die Punkte trägt die Jury ein.', h('br'), PRIVAT),
      h('b', 'Summe'),
      h('div.p', h('span', '/ ' + nf(sum)))
    )
  );
}
function ddJury(o) {
  const p = o.pts,
    T0 = o.teams,
    sum = o.n * p.img + p.vd + p.dd + p.diag + p.th,
    cells = () => T0.map(() => h('td')),
    key = v =>
      v && plain(v)
        ? h(
            'div.ky',
            plain(v)
              .split(/\n+/)
              .map(t => t.trim())
              .filter(Boolean)
              .join('; ')
          )
        : null,
    row = (l, m, v) => h('tr', h('th', h('p', h('b', l), h('small', `max. ${nf(m)}`)), key(v)), cells()),
    x = o.sol || {},
    L = x.images || [];
  const pg = prPage(
    true,
    o.mark || 'Jurybogen',
    'ju',
    prHead({
      ...o,
      title: 'Differentialdiagnosen',
      sub: 'Jurybogen' + (o.sol ? ' mit Lösung' : '') + (o.pat ? ', Patient ' + o.pat : '')
    }),
    h(
      'table',
      { class: `n${T0.length} ${o.sol ? 'mit' : ''}` },
      h(
        'colgroup',
        h('col.a'),
        T0.map(() => h('col'))
      ),
      h(
        'thead',
        h(
          'tr',
          h('th', o.sol ? 'Erwartete Lösung' : 'Bewertung'),
          T0.map(t => h('th', { class: t ? '' : 'lr' }, t || h('small', 'Team')))
        )
      ),
      h(
        'tbody',
        Array.from({ length: o.n }, (_, i) => row(`Bild ${i + 1}`, p.img, L[i] && L[i].finding)),
        PHASES.map(([k, l]) => row(l, p[k], x[k])),
        h('tr.s', h('th', h('p', h('b', 'Summe'), h('small', `max. ${nf(sum)}`))), cells()),
        h('tr.k', h('th', h('p', h('b', 'Platz'))), cells()),
        h('tr.k', h('th', h('p', h('b', 'Punkte für das Spiel'))), cells())
      )
    ),
    h(
      'p.lg',
      h('b', 'Punkte für das Spiel nach Platz: '),
      o.ranks
        .slice(0, Math.max(T0.length, 1))
        .map((v, i) => `${i + 1}. Platz ${nf(v)}`)
        .join(', ') + '. Es gibt keine Minuspunkte.',
      h('br'),
      PRIVAT
    )
  );
  const t = $('table', pg);
  for (let s = 13; s > 7 && t.scrollHeight > t.parentElement.clientHeight - t.offsetTop - 74; s -= 0.5)
    t.style.setProperty('--ks', s + 'px');
  return pg;
}
const ddOpt = (x, i, n) => {
  const R = rules().dd,
    im = x.images.filter(q => q.media || plain(q.finding));
  return {
    pts: R.pts,
    ranks: R.ranks,
    n: Math.max(im.length, 1),
    pat: n > 1 ? String(i + 1) : '',
    m: prMeta(),
    sol: { ...x, images: im }
  };
};
const PRDOC = {
  blick: () =>
    prFlow(
      { title: 'Blickdiagnosen', sub: 'Lösungen', m: prMeta() },
      C.modes.blick.items.map((x, i) =>
        h(
          'section.pr-i',
          h('div.pr-pics', x.media.length > 1 ? prPics(x.media, 109, 120) : prPics(x.media, 230, 190)),
          h(
            'div',
            h('h2', `${i + 1}. ${plain(x.solution) || 'Lösung fehlt'}`),
            plain(x.accept) && h('p.mut', 'Auch richtig: ' + plain(x.accept)),
            plain(x.question) && h('p.mut', x.question),
            plain(x.text) && rich(x.text),
            PRO.notes && prK('Notizen', x.note)
          )
        )
      )
    ),
  ddsol: () =>
    C.modes.dd.sets.forEach((x, i, A) => {
      const o = ddOpt(x, i, A.length);
      prFlow({ title: 'Differentialdiagnosen', sub: 'Lösung' + (o.pat ? `, Patient ${o.pat}` : ''), m: o.m }, [
        x.title && h('h2', x.title),
        plain(x.intro) && h('div.pr-in', rich(x.intro)),
        h(
          'div.pr-dds',
          o.sol.images.map((q, j, B) => {
            const W = (685 - 18 * (Math.max(3, B.length) - 1)) / Math.max(3, B.length);
            const im = q.media && mediaUrl(q.media) ? prPics([q.media], W, 190)[0] : null,
              cr = im && im.querySelector('figcaption');
            if (cr) cr.remove();
            return h(
              'section',
              { style: { width: W + 'px' } },
              h('div.im', im),
              h('p', h('b', `Bild ${j + 1}`), plain(q.finding) || 'Befund fehlt'),
              cr && h('p.cr', cr.textContent)
            );
          })
        ),
        PHASES.map(([k, l]) => h('div.pr-k', h('b', l), rich(x[k] || '\u2013'))),
        PRO.notes && prK('Notizen', x.note)
      ]);
    }),
  ddjury: () =>
    C.modes.dd.sets.forEach((x, i, A) =>
      ddJury({ ...ddOpt(x, i, A.length), teams: P && P.teams ? P.teams.map(t => t.name) : S.teams.slice(0, S.nTeams) })
    ),
  ddblatt: () => C.modes.dd.sets.forEach((x, i, A) => ddBlatt(ddOpt(x, i, A.length))),
  mc: () =>
    prFlow(
      { title: 'Multiple-Choice-Fragen', sub: PRO.sol ? 'Mit Lösungen' : 'Ohne Lösungen', m: prMeta() },
      C.modes.mc.columns
        .filter(c => c.q.some(mcFilled))
        .map(c => [
          h('h2.keep', c.title),
          c.q.filter(mcFilled).map(q =>
            h(
              'div.pr-q',
              h('b.v', nf(q.value)),
              h(
                'div',
                h('div.pr-qh', rich(q.text || 'Bildfrage')),
                q.media.length ? h('div.pr-pics', prPics(q.media, 260, 170)) : null,
                h(
                  'div.pr-o',
                  q.options.map(
                    (o, i) =>
                      plain(o) &&
                      h('div', { class: PRO.sol && i === q.correct ? 'ok' : '' }, h('span', LET[i]), rich(o))
                  )
                ),
                PRO.sol && plain(q.expl) && h('div.pr-x', rich(q.expl)),
                PRO.notes && prK('Notizen', q.note)
              )
            )
          )
        ])
    ),
  klinik: () =>
    C.modes.klinik.cases.forEach(kc => {
      const item = q => {
        const f = findingOf(kc, q.id),
          lab = (q.labs || []).filter(l => kc.params[l]),
          ab = isAbn(kc, q),
          w =
            f.state === 'befund'
              ? ''
              : f.state === 'normal'
                ? itemAbnormal(kc, q)
                  ? ''
                  : 'Normalbefund'
                : STATETXT[f.state];
        return h(
          'div.pr-f',
          { class: ab ? 'ab' : '' },
          h('p', h('b', q.label), w && h('span', w), h('small', `${nf(q.price || 0)} Punkte`)),
          plain(f.text) && rich(f.text),
          lab.length > 0 &&
            (f.state === 'normal' || f.state === 'befund') &&
            h(
              'p.pr-lab',
              lab.map(l => {
                const p = kc.params[l],
                  g = labFlag(p);
                return h(
                  'span',
                  { class: g ? 'ab' : '' },
                  `${p.n} `,
                  h('b', `${p.v ?? ''}${g === 'h' ? ' \u2191' : g === 'l' ? ' \u2193' : ''}`),
                  ` ${[p.u, labRef(p) && `(${labRef(p)})`].filter(Boolean).join(' ')}`
                );
              })
            ),
          (ab || (PRO.all && plain(f.text) !== '' && f.state === 'befund')) && f.media.length
            ? h('div.pr-pics', prPics(f.media, 214, 150))
            : null
        );
      };
      const grp = (n, path) => {
          const L = (n.k || [])
              .filter(q => !q.k)
              .filter(q => (PRO.all ? findingOf(kc, q.id).state !== 'leer' : isAbn(kc, q))),
            t = [...path, n.label],
            sub = (n.k || []).filter(q => q.k).flatMap(q => grp(q, t));
          return [
            L.length
              ? [
                  h(
                    'h3.keep',
                    t.join(', ').replace(/, (Ohne|Mit) KM\b/, (_, x) => ` ${x.toLowerCase()} KM`)
                  ),
                  L.map(item)
                ]
              : null,
            ...sub
          ];
        },
        top = kc.tree.filter(n => !n.k);
      prFlow({ title: 'Klinischer Fall', sub: PRO.all ? 'Alle Befunde' : 'Auffällige Befunde', m: prMeta() }, [
        prRich(kc.vignette.text, 'pr-in'),
        kc.vignette.media.length
          ? h('div.pr-pics', { style: { marginTop: '14px' } }, prPics(kc.vignette.media, 330, 210))
          : null,
        h(
          'div.pr-sol',
          h('small', kc.diagnoses.length > 1 ? 'Diagnosen' : 'Diagnose'),
          h(
            'b',
            kc.diagnoses
              .map(d => d.name)
              .filter(Boolean)
              .join(', ') || 'Diagnose fehlt'
          ),
          plain(kc.explain) && rich(kc.explain)
        ),
        PRO.notes && prK('Notizen', kc.note),
        top.length ? grp({ label: 'Allgemein', k: top }, []) : null,
        kc.tree.filter(n => n.k).flatMap(n => grp(n, []))
      ]);
    }),
  preise: () => priceDoc(C.modes.klinik.cases[0].tree, prMeta())
};
function printParts() {
  const M = C.modes,
    a = prSlides().map(g => {
      const n = g[2].reduce((s, x) => s + x[1].length, 0);
      return {
        id: g[0],
        grp: 0,
        l: g[1],
        n: n ? pl(n, 'Folie', 'Folien') : 'keine Folien',
        off: !n,
        mk: () => prSlidePages(g),
        t: `Folien ${g[1]}`
      };
    }),
    d = (id, l, n, off) => a.push({ id, grp: 1, l, n, mk: PRDOC[id], off, t: l });
  d('blick', 'Blickdiagnosen mit Lösungen', modeInfo(C, 'blick'), !M.blick.items.length);
  d('ddblatt', 'Differentialdiagnosen, Antwortbogen', 'einmal je Team drucken', !M.dd.sets.length);
  d('ddjury', 'Differentialdiagnosen, Jurybogen', 'Punkte und Lösung auf einer Seite', !M.dd.sets.length);
  d('ddsol', 'Differentialdiagnosen, Lösung mit Bildern', '', !M.dd.sets.length);
  d('mc', 'Multiple-Choice-Fragen', modeInfo(C, 'mc'), !modeCount(C, 'mc'));
  d('klinik', 'Klinischer Fall mit Befunden', '', !M.klinik.cases.length);
  d('preise', 'Preisliste der Diagnostik', '', !M.klinik.cases.length);
  return a;
}
/* Seiten bauen, PDF schreiben und speichern oder in einem neuen Tab öffnen */
async function makePdf(title, build, open) {
  const w = open ? window.open('', '_blank') : null,
    say = s => {
      try {
        w.document.open();
        w.document.write(
          `<!doctype html><meta charset="utf-8"><title>PDF</title><body style="font:16px/1.5 system-ui,sans-serif;padding:3em;color:#333"><p>${s}</p>`
        );
        w.document.close();
      } catch {
        /* egal */
      }
    };
  if (w) say('Das PDF wird erstellt.');
  const end = busy('Das PDF wird erstellt'),
    box = $('#pdf');
  try {
    box.dataset.theme = 'light';
    box.replaceChildren();
    await new Promise(r => setTimeout(r, 30));
    if (document.fonts) await document.fonts.ready;
    box.classList.toggle('nokern', wholePx());
    build();
    const b = await pagesToPdf({ title, author: C && C.meta.author });
    if (w && !w.closed) {
      const u = URL.createObjectURL(b);
      say('Das PDF ist fertig. Wenn es hier nicht erscheint, liegt es im Ordner „Downloads“.');
      w.location.href = u;
      setTimeout(() => URL.revokeObjectURL(u), 6e5);
    } else {
      download(b, slug(title) + '.pdf');
      toast('PDF gespeichert.', 'ok');
    }
    return b;
  } catch (e) {
    if (w) w.close();
    console.error(e);
    toast('Das PDF konnte nicht erstellt werden: ' + e.message, 'err');
  } finally {
    box.replaceChildren();
    end();
  }
}
function printDialog() {
  const A = printParts();
  if (!PRO.set) PRO.set = new Set(A.filter(p => p.grp === 0).map(p => p.id));
  let fin1 = null;
  const go = open => {
    const ps = A.filter(p => PRO.set.has(p.id) && !p.off);
    fin1(null);
    makePdf(
      `${C.meta.title || 'PEC-Fall'} \u2013 ${ps.length === 1 ? ps[0].t : ps.every(p => !p.grp) ? 'Folien' : 'Unterlagen'}`,
      () => ps.forEach(p => p.mk()),
      open
    );
  };
  const save = btn('PDF speichern', { icon: 'download', kind: 'primary', onclick: () => go(false) }),
    view = btn('Öffnen und drucken', { icon: 'printer', onclick: () => go(true) }),
    cnt = () => {
      save.disabled = view.disabled = !A.some(p => PRO.set.has(p.id) && !p.off);
    };
  const sec = (t, g, ...k) =>
    h(
      'section',
      h('h3', t),
      A.filter(p => p.grp === g).map(p => {
        const c = check(
          p.l,
          PRO.set.has(p.id) && !p.off,
          v => {
            if (v) PRO.set.add(p.id);
            else PRO.set.delete(p.id);
            cnt();
          },
          p.n || null
        );
        if (p.off) {
          c.classList.add('aus');
          $('input', c).disabled = true;
        }
        return c;
      }),
      k
    );
  cnt();
  return dlg({
    title: 'Als PDF exportieren',
    wide: true,
    actions: null,
    body: fin => {
      fin1 = fin;
      return h(
        'div.pdfd',
        h(
          'div.cols2',
          sec(
            'Teaching-Folien',
            0,
            h(
              'div.row.wrap',
              seg(
                PRO.per,
                [
                  ['1', '1 je Seite, quer'],
                  ['2', '2 je Seite, hoch']
                ],
                v => {
                  PRO.per = v;
                },
                'Folien je Seite'
              )
            )
          ),
          sec('Unterlagen', 1)
        ),
        h(
          'div.pdfo',
          check('Multiple-Choice-Fragen mit Lösungen', PRO.sol, v => {
            PRO.sol = v;
          }),
          check('Klinischer Fall mit allen Befunden, nicht nur den auffälligen', PRO.all, v => {
            PRO.all = v;
          }),
          check('Notizen der Spielleitung aufnehmen', PRO.notes, v => {
            PRO.notes = v;
          })
        ),
        h(
          'p.hint',
          'Die App schreibt das PDF selbst, das Seitenformat steht fest in der Datei. Videos erscheinen als Platzhalter.'
        ),
        h('div.ai-foot', btn('Abbrechen', { kind: 'ghost', onclick: () => fin(null) }), view, save)
      );
    }
  });
}
