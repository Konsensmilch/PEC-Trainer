/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Editor: Fallangaben, Spielmodi, Regeln, Prüfung. Jede Änderung läuft über touch(): Entwurf sichern, Schritt fürs Rückgängigmachen merken. */
const ED = { on: false, page: 'meta', tab: 'fall', filter: 'all', sel: {}, undo: [], redo: [], last: '', ref: null };
const snapEd = debounce(() => {
  if (!ED.on || !C) return;
  const j = JSON.stringify(C);
  if (j === ED.last) return;
  ED.undo.push(ED.last);
  if (ED.undo.length > 120) ED.undo.shift();
  ED.last = j;
  ED.redo = [];
  paintEdTop();
}, 450);
const navSoon = debounce(() => paintNav(), 250);
function touch(now) {
  const was = F.dirty;
  F.dirty = true;
  saveDraft();
  if (now) snapEd.now();
  else snapEd();
  if (!was) paintEdTop();
  navSoon();
}
function edUndo(back) {
  snapEd.now();
  const from = back ? ED.undo : ED.redo,
    to = back ? ED.redo : ED.undo,
    s = from.pop();
  if (!s) return;
  to.push(ED.last);
  ED.last = s;
  C = ED.ref = JSON.parse(s);
  F.dirty = true;
  saveDraft();
  if (SEd.on) SEd.reload();
  else renderEd(true);
  paintEdTop();
  paintNav();
}
async function edSave(as) {
  flushEd();
  const r = await saveCase(as);
  ED.last = JSON.stringify(C);
  return r;
}
const flushEd = () => {
  const a = document.activeElement;
  if (a && a.blur && a !== document.body && ED.root && ED.root.contains(a)) a.blur();
  snapEd.now();
};
function edPlay() {
  flushEd();
  if (SEd.on) SEd.close(true);
  let ok = false;
  if (P && P.st)
    try {
      curView();
      ok = true;
    } catch {
      ok = false;
    }
  if (P && !ok) {
    P.st = null;
    P.rank = null;
  }
  const run = P && (P.st || P.log.length || Object.keys(P.done).length);
  ED.on = false;
  openPlay(!!run);
}
async function edClose() {
  if (await edSave(false)) {
    ED.on = false;
    goHome();
  }
}
function openEditor(page) {
  if (P && P.st) {
    T.pause();
    if (!page) {
      page = P.st.m;
      const c = MODE[P.st.m].cur && MODE[P.st.m].cur();
      if (c) ED.sel[page] = c.id;
      if (page === 'klinik' && (P.st.shown || P.st.req)) {
        ED.sel.item = P.st.shown || P.st.req;
        ED.tab = 'befunde';
      }
    }
  }
  if (gm && gm.stage) {
    gm.stage.destroy();
    gm = null;
  }
  SEd.on = false;
  if (ED.ref !== C) {
    Object.assign(ED, { undo: [], redo: [], last: JSON.stringify(C), ref: C, tab: 'fall', filter: 'all' });
    if (!page || !P || !P.st) ED.sel = {};
    ED.page = page || 'meta';
  } else if (page) ED.page = page;
  ED.on = true;
  document.body.className = 'mode-edit';
  ED.root = h(
    'div.ed',
    (ED.top = h('header.bar')),
    h(
      'div.ed-body',
      (ED.nav = h('nav.ed-nav', { 'aria-label': 'Bereiche' })),
      (ED.main = h('main.ed-main', { tabindex: -1 }))
    )
  );
  $('#app').replaceChildren(ED.root);
  paintEdTop();
  paintNav();
  renderEd();
}
const MOD = isMac ? '⌘' : 'Strg+';
function paintEdTop() {
  if (!ED.on || !ED.top) return;
  const f =
    document.activeElement && ED.top.contains(document.activeElement)
      ? [...ED.top.children].indexOf(document.activeElement)
      : -1;
  ED.top.replaceChildren(
    btn('Startseite', { icon: 'chevron-left', kind: 'ghost', onclick: () => goHome() }),
    h(
      'div.ttl',
      h('b', C.meta.title || 'Unbenannter Fall'),
      h('span', F.dirty ? 'nicht gespeichert' : F.name ? 'gespeichert' : '')
    ),
    h('span.grow'),
    btn('', {
      icon: 'undo-2',
      kind: 'ghost',
      title: `Rückgängig (${MOD}Z)`,
      disabled: !ED.undo.length,
      onclick: () => edUndo(true)
    }),
    btn('', {
      icon: 'redo-2',
      kind: 'ghost',
      title: `Wiederholen (${isMac ? '⇧⌘Z' : 'Strg+Y'})`,
      disabled: !ED.redo.length,
      onclick: () => edUndo(false)
    }),
    btn('KI-Hilfe', {
      icon: 'bot',
      kind: 'ghost',
      onclick: () => {
        flushEd();
        aiDialog(ED.page);
      }
    }),
    btn('PDF', {
      icon: 'file-down',
      kind: 'ghost',
      onclick: () => {
        flushEd();
        printDialog();
      }
    }),
    btn('Spielen', { icon: 'play', onclick: edPlay }),
    btn('', { icon: 'files', title: 'Speichern unter einem anderen Namen', onclick: () => edSave(true) }),
    btn('Speichern', { icon: 'save', title: `Speichern (${MOD}S)`, onclick: () => edSave(false) }),
    btn('Speichern und schließen', { kind: 'primary', onclick: edClose })
  );
  if (f >= 0 && ED.top.children[f]) ED.top.children[f].focus();
}
function paintNav() {
  if (!ED.on || !ED.nav) return;
  const it = (id, l, r, o = {}) =>
      h(
        'button.nv',
        {
          type: 'button',
          disabled: !!o.off,
          'aria-current': ED.page === id ? 'page' : null,
          class: o.cls || '',
          onclick: () => edGo(id)
        },
        h('span', l),
        r != null && h('small', r)
      ),
    n = checkCase().filter(x => x.lvl !== 'info').length;
  ED.nav.replaceChildren(
    it('meta', 'Fallangaben'),
    h('p.nh', 'Spielmodi'),
    ...MODES.map(m =>
      m.later
        ? it(m.id, m.name, 'später', { off: true })
        : it(m.id, m.name, modeCount(C, m.id) || 'leer', { cls: modeCount(C, m.id) ? '' : 'none' })
    ),
    h('p.nh', 'Abschluss'),
    it('regeln', 'Regeln'),
    it('bilder', 'Bildnachweise'),
    it('pruefen', 'Prüfen', n || 'ok', { cls: n ? 'warn' : '' })
  );
}
function edGo(page, sel) {
  flushEd();
  if (SEd.on) SEd.close(true);
  ED.page = page;
  if (sel) Object.assign(ED.sel, sel);
  if (sel && sel.tab) ED.tab = sel.tab;
  paintNav();
  renderEd();
}
function renderEd(keep) {
  if (!ED.on) return;
  const y = ED.main.scrollTop,
    ys = $$('[data-keep]', ED.main).map(x => [x.dataset.keep, x.scrollTop]);
  for (const x of $$('video,audio', ED.main)) x.pause();
  if (ED.stage) {
    ED.stage.destroy();
    ED.stage = null;
  }
  ED.main.className = 'ed-main p-' + ED.page;
  ED.mf = null;
  fill(ED.main, PAGES[ED.page]());
  if (keep) {
    ED.main.scrollTop = y;
    for (const [k, t] of ys) {
      const e = $(`[data-keep="${k}"]`, ED.main);
      if (e) e.scrollTop = t;
    }
  } else ED.main.scrollTop = 0;
}

/* ---- Bausteine ---- */
const SPECIAL = '° µ ± ≥ ≤ ≈ → ↑ ↓ × ‰ ² ³ ⁺ ⁻ ½ α β γ δ κ λ μ Δ Ω ♀ ♂'.split(' ');
function charMenu(put) {
  const d = h(
    'details.pop',
    h('summary.btn.small.icon', { title: 'Sonderzeichen', 'aria-label': 'Sonderzeichen' }, ic('omega', 16)),
    h(
      'div.chars',
      SPECIAL.map(c =>
        h(
          'button',
          {
            type: 'button',
            onmousedown: e => e.preventDefault(),
            onclick: () => {
              put(c);
              d.open = false;
            }
          },
          c
        )
      )
    )
  );
  return d;
}
document.addEventListener('pointerdown', e => {
  for (const d of $$('details.pop[open]')) if (!d.contains(e.target)) d.open = false;
});
const exec = (c, v = null) => {
  try {
    document.execCommand('styleWithCSS', false, false);
    return document.execCommand(c, false, v);
  } catch {
    return false;
  }
};
/* Reiner Text bleibt reiner Text, nur echte Formatierung wird als HTML gespeichert. */
const toEd = v => {
  const t = String(v || '');
  if (/<[a-z][^>]*>/i.test(t)) return cleanStr(t);
  const d = document.createElement('div');
  t.split('\n').forEach((l, i) => {
    if (i) d.append(document.createElement('br'));
    d.append(l);
  });
  return d.innerHTML;
};
const fromEd = el => {
  const s = cleanStr(el.innerHTML).replace(/(<br>\s*)+$/i, '');
  if (!plain(s)) return '';
  if (!/<(?!\/?(div|p|br)\b)[a-z]/i.test(s) && !/style=/i.test(s))
    return plain(s.replace(/<div><br><\/div>/gi, '<div>\u200b</div>').replace(/([^>])<(div|p)>/gi, '$1\n<$2>'))
      .replace(/\u200b/g, '')
      .replace(/\u00a0/g, ' ');
  return s;
};
function pasteClean(e) {
  const d = e.clipboardData;
  if (!d || ([...d.files].length && !d.getData('text/plain'))) return;
  e.preventDefault();
  e.stopPropagation();
  const html = d.getData('text/html');
  if (html) {
    const x = h('div', { rich: html });
    for (const n of $$('[style]', x)) n.removeAttribute('style');
    exec(
      'insertHTML',
      cleanStr(x.innerHTML)
        .replace(/<\/?span>/gi, '')
        .trim()
    );
  } else exec('insertHTML', toEd(d.getData('text/plain')));
}
function rtf(value, on, o = {}) {
  const ed = h('div.rt-ed', {
    contenteditable: 'true',
    role: 'textbox',
    'aria-multiline': 'true',
    'data-ph': o.ph || '',
    id: o.id || 'f' + uid(),
    'aria-label': o.label || null,
    class: o.big ? 'tall' : '',
    onpaste: pasteClean,
    oninput: () => {
      ed.classList.toggle('empty', !plain(ed.innerHTML));
      on(fromEd(ed));
    },
    onkeydown: e => {
      if (
        e.key === 'Tab' &&
        ed.querySelector('ul,ol') &&
        getSelection().anchorNode &&
        (getSelection().anchorNode.parentElement || ed).closest('li')
      ) {
        e.preventDefault();
        exec(e.shiftKey ? 'outdent' : 'indent');
      }
    }
  });
  ed.innerHTML = toEd(value);
  ed.classList.toggle('empty', !plain(ed.innerHTML));
  const b = (icon, title, c) =>
    btn('', {
      icon,
      title,
      kind: 'ghost',
      small: true,
      tabindex: -1,
      onmousedown: e => e.preventDefault(),
      onclick: () => {
        ed.focus();
        exec(c);
        on(fromEd(ed));
      }
    });
  const box = h(
    'div.rt',
    h(
      'div.rt-bar',
      b('bold', 'Fett', 'bold'),
      b('italic', 'Kursiv', 'italic'),
      b('subscript', 'Tiefgestellt', 'subscript'),
      b('superscript', 'Hochgestellt', 'superscript'),
      b('list', 'Aufzählung', 'insertUnorderedList'),
      b('list-ordered', 'Nummerierung', 'insertOrderedList'),
      charMenu(c => {
        ed.focus();
        exec('insertText', c);
        on(fromEd(ed));
      })
    ),
    ed
  );
  box.ed = ed;
  return box;
}
const rfield = (label, value, on, o = {}) => {
  const r = rtf(value, on, { ...o, label });
  return h('div.field', h('label', { onclick: () => r.ed.focus() }, label), r, o.hint && h('p.hint', o.hint));
};
const pickFiles = (accept, multiple) =>
  new Promise(r => {
    if (pickFiles.el) pickFiles.el.remove();
    const i = (pickFiles.el = h('input', {
      type: 'file',
      accept,
      multiple,
      style: { display: 'none' },
      onchange: () => {
        r([...i.files]);
        i.remove();
      }
    }));
    document.body.append(i);
    i.click();
  });
async function importAll(files, extra) {
  const ids = [],
    bad = [],
    end = files.length ? busy(files.length > 1 ? 'Dateien werden eingelesen' : 'Datei wird eingelesen') : () => {};
  for (const f of files) {
    try {
      if (
        f.size > 2e8 &&
        !(await ask(
          'Große Datei',
          `„${f.name}“ ist ${fmtSize(f.size)} groß. Die .pec-Datei wird entsprechend groß.`,
          'Trotzdem einfügen'
        ))
      )
        continue;
      ids.push(await importMedia(f, extra));
    } catch (e) {
      bad.push(e.message);
    }
  }
  end();
  if (bad.length) toast(bad.join(' '), 'err');
  return ids;
}
const MIME = 'image/*,video/*,audio/*,.heic';
/* Bilder, Videos und Ton: einfügen per Knopf, Ziehen oder Einfügen aus der Zwischenablage */
function mediaField(get, set, o = {}) {
  const box = h('div.mf', {
    tabindex: 0,
    role: 'group',
    'aria-label': o.label || 'Medien',
    onfocusin: () => {
      ED.mf = api;
    },
    ondragover: e => {
      if ([...e.dataTransfer.types].includes('Files')) {
        e.preventDefault();
        e.stopPropagation();
        box.classList.add('over');
      }
    },
    ondragleave: () => box.classList.remove('over'),
    ondrop: e => {
      box.classList.remove('over');
      if (e.dataTransfer.files.length) {
        e.preventDefault();
        e.stopPropagation();
        api.add([...e.dataTransfer.files]);
      }
    }
  });
  const max = o.max || 8,
    api = {
      add: async files => {
        const ids = await importAll(files.slice(0, Math.max(1, max - (max === 1 ? 0 : get().length))));
        if (ids.length) {
          set(max === 1 ? ids.slice(0, 1) : [...get(), ...ids]);
          touch(true);
          draw();
          o.after && o.after();
        }
      }
    };
  const upd = a => {
    set(a);
    touch(true);
    draw();
    o.after && o.after();
  };
  const draw = () => {
    const ids = get().filter(Boolean);
    box.replaceChildren(
      ...ids.map((id, i) => {
        const k = kindOf(id),
          m = C.media[id] || {};
        return h(
          'figure',
          h(
            'button.mf-pic',
            { type: 'button', title: 'Angaben und Vergrößerung', onclick: () => mediaInfo(id, draw) },
            !Med.has(id)
              ? h('span', 'Datei fehlt')
              : k === 'image'
                ? h('img', { src: mediaUrl(id), alt: m.title || '' })
                : h('span', ic(k === 'video' ? 'film' : 'volume-2', 28), m.name)
          ),
          h(
            'figcaption',
            h('small', { class: credit(id) ? '' : 'miss' }, credit(id) || (k === 'image' ? 'Quelle fehlt' : '')),
            h(
              'span.mf-b',
              max === 1 &&
                btn('', {
                  icon: 'replace',
                  kind: 'ghost',
                  small: true,
                  title: 'Austauschen',
                  onclick: async () => api.add(await pickFiles(MIME))
                }),
              i > 0 &&
                btn('', {
                  icon: 'arrow-left',
                  kind: 'ghost',
                  small: true,
                  title: 'Nach links',
                  onclick: () => {
                    const a = [...ids];
                    a.splice(i - 1, 0, a.splice(i, 1)[0]);
                    upd(a);
                  }
                }),
              btn('', {
                icon: 'trash-2',
                kind: 'ghost',
                small: true,
                title: 'Entfernen',
                onclick: () => upd(ids.filter((_, j) => j !== i))
              })
            )
          )
        );
      }),
      ids.length < max
        ? h(
            'button.mf-add',
            { type: 'button', onclick: async () => api.add(await pickFiles(MIME, max > 1)) },
            ic('image-plus', 22),
            h('span', ids.length ? 'Weiteres' : o.add || 'Bild oder Video einfügen'),
            !ids.length && h('small', 'oder hierher ziehen')
          )
        : ''
    );
  };
  draw();
  if (!ED.mf) ED.mf = api;
  return box;
}
function mediaInfo(id, after) {
  const m = C.media[id];
  if (!m) return;
  const k = kindOf(id),
    ch = () => {
      touch();
    };
  return dlg({
    title: m.name || 'Medium',
    wide: true,
    body: h(
      'div.minfo',
      h(
        'div.bigimg',
        !Med.has(id)
          ? h('p.mut', 'Diese Datei fehlt im Fall.')
          : k === 'image'
            ? h('img', { src: mediaUrl(id), alt: '' })
            : h(k, { src: mediaUrl(id), controls: true })
      ),
      h(
        'div.form',
        field(
          'Beschreibung',
          inp(m.title, v => {
            m.title = v;
            ch();
          }),
          'Nur im Editor und in den Bildnachweisen sichtbar.'
        ),
        field(
          'Urheber',
          inp(m.author, v => {
            m.author = v;
            ch();
          })
        ),
        field(
          'Lizenz',
          inp(
            m.license,
            v => {
              m.license = v;
              ch();
            },
            { list: 'lizenzen', placeholder: 'zum Beispiel CC BY-SA 4.0' }
          )
        ),
        h(
          'datalist#lizenzen',
          ['CC0', 'Public Domain', 'CC BY 4.0', 'CC BY-SA 4.0', 'Eigenes Bild'].map(x => h('option', { value: x }))
        ),
        field(
          'Quelle',
          inp(
            m.source,
            v => {
              m.source = v;
              ch();
            },
            { placeholder: 'Webadresse oder Buch' }
          )
        ),
        h(
          'p.hint',
          'Urheber und Lizenz stehen klein neben dem Bild auf dem Beamer, damit der Fall später veröffentlicht werden kann.'
        ),
        h(
          'p.hint',
          `${fmtSize((Med.get(id) || { blob: { size: 0 } }).blob.size)}${m.w ? `, ${m.w} × ${m.h} Pixel` : ''}`
        )
      )
    ),
    actions: [['Fertig', null, 'primary']]
  }).then(() => after && after());
}
/* Liste mit Ziehen und Alt+Pfeiltasten zum Umsortieren */
function sortList(arr, o) {
  const box = h('div.srt', { role: 'listbox', 'aria-label': o.label || 'Reihenfolge', 'data-keep': 'srt' });
  let from = -1;
  const move = (a, b) => {
    if (a === b || b < 0 || b >= arr.length) return;
    arr.splice(b, 0, arr.splice(a, 1)[0]);
    touch(true);
    o.moved(b);
  };
  arr.forEach((x, i) => {
    const n = h(
      'div.srt-i',
      {
        role: 'option',
        tabindex: 0,
        draggable: 'true',
        'aria-selected': String(i === o.cur),
        class: [i === o.cur && 'cur', o.cls && o.cls(x)].filter(Boolean).join(' '),
        onclick: () => o.pick(i),
        onkeydown: e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            o.pick(i);
          } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowLeft')) {
            e.preventDefault();
            move(i, i - 1);
          } else if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowRight')) {
            e.preventDefault();
            move(i, i + 1);
          } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            const t = box.children[i + (e.key === 'ArrowUp' ? -1 : 1)];
            t && t.focus();
          }
        },
        ondragstart: e => {
          from = i;
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/x-pec-sort', String(i));
        },
        ondragend: () => {
          from = -1;
          $$('.into', box).forEach(q => q.classList.remove('into'));
        },
        ondragover: e => {
          if (from < 0) return;
          e.preventDefault();
          e.stopPropagation();
          $$('.into', box).forEach(q => q !== n && q.classList.remove('into'));
          n.classList.add('into');
        },
        ondrop: e => {
          if (from < 0) return;
          e.preventDefault();
          e.stopPropagation();
          const f = from;
          from = -1;
          move(f, i);
        }
      },
      o.node(x, i)
    );
    box.append(n);
  });
  return box;
}
/* Folienstreifen eines Eintrags */
function slideStrip(o, label = 'Teaching-Folien nach der Auflösung') {
  const box = h('div.strip');
  const draw = () =>
    box.replaceChildren(
      ...o.slides.map((s, i) =>
        h(
          'button.strip-i',
          { type: 'button', title: 'Folie bearbeiten', onclick: () => SEd.open(o.id, i) },
          thumb(s, 176),
          h('small', `Folie ${i + 1}`)
        )
      ),
      h(
        'button.strip-add',
        {
          type: 'button',
          onclick: () =>
            slideMenu(s => {
              o.slides.push(s);
              touch(true);
              SEd.open(o.id, o.slides.length - 1);
            }, o)
        },
        ic('plus', 22),
        h('span', o.slides.length ? 'Weitere Folie' : 'Folie anlegen')
      )
    );
  draw();
  return h('div.field', h('span.lbl', label), box);
}
const curOf = (k, L) => {
  const x = L.find(q => q.id === ED.sel[k]) || L[0];
  if (x) ED.sel[k] = x.id;
  return x;
};
const delAsk = (what, f) => async () => {
  if (
    await ask(
      'Entfernen?',
      `${what} wird entfernt. Mit „Rückgängig“ lässt sich das zurückholen.`,
      'Entfernen',
      'danger'
    )
  ) {
    f();
    touch(true);
    renderEd();
    paintNav();
  }
};
const freshIds = x => {
  const y = clone(x);
  y.id = uid();
  for (const k of ['slides', 'images', 'diagnoses'])
    for (const s of y[k] || []) {
      s.id = uid();
      for (const e of s.els || []) e.id = uid();
    }
  return y;
};
const BLANK = {
  blick: () => ({ id: uid(), media: [], question: '', solution: '', accept: '', text: '', note: '', slides: [] }),
  dd: () => ({
    id: uid(),
    title: '',
    intro: '',
    images: [0, 1, 2].map(() => ({ id: uid(), media: '', finding: '' })),
    vd: '',
    dd: '',
    diag: '',
    th: '',
    note: '',
    slides: []
  }),
  q: v => ({
    id: uid(),
    value: v,
    text: '',
    media: [],
    options: ['', '', '', '', ''],
    correct: -1,
    expl: '',
    note: '',
    slides: []
  })
};
function emptyPage(mode, name, what) {
  return h(
    'div.page',
    h('h1', name),
    h(
      'div.none-box',
      h('p', 'Dieser Modus ist noch leer und erscheint beim Spielen ausgegraut.'),
      h(
        'div.row.wrap',
        btn(what, {
          kind: 'primary',
          onclick: () => {
            TPL[mode]();
            normalizeCase(C);
            touch(true);
            renderEd();
          }
        }),
        btn('Leer beginnen', {
          onclick: () => {
            if (mode === 'blick') C.modes.blick.items.push(BLANK.blick());
            else if (mode === 'dd') C.modes.dd.sets.push(BLANK.dd());
            else if (mode === 'mc') {
              TPL.mc();
              for (const q of mcAll(C))
                Object.assign(q, { text: '', options: ['', '', '', '', ''], correct: -1, expl: '' });
            } else TPL.klinik(true);
            normalizeCase(C);
            touch(true);
            renderEd();
          }
        })
      )
    )
  );
}
const pageHead = (t, ...k) => h('header.ph', h('h1', t), h('span.grow'), k);
/* Kleine Beamer-Vorschau neben dem Formular */
function livePrev(make) {
  const host = h('div.host'),
    box = h('div.pv.mini', host);
  requestAnimationFrame(() => {
    if (!host.isConnected) return;
    const st = new Stage(host, 'preview');
    stages.delete(st);
    if (ED.stage) ED.stage.destroy();
    ED.stage = st;
    box.draw();
  });
  box.draw = () => {
    const st = ED.stage;
    if (!st || !host.contains(st.el)) return;
    st.key = null;
    try {
      st.paint({ timer: false, bar: null, bare: true, title: '', key: 'p', ...make() });
    } catch {
      /* unvollständige Eingabe */
    }
  };
  box.soon = debounce(box.draw, 200);
  return box;
}

/* ---- Seiten ---- */
const PAGES = {
  meta() {
    const m = C.meta,
      set = k => v => {
        m[k] = v;
        touch();
        if (k === 'title') {
          const t = $('.ttl b', ED.top);
          if (t) t.textContent = v || 'Unbenannter Fall';
        }
      },
      logo = h('div.logo-box');
    const drawLogo = () => {
      const u = m.logo && mediaUrl(m.logo),
        lm = u && C.media[m.logo];
      logo.replaceChildren(
        u
          ? h(
              'div.logo-pv',
              h('div.st-logo', {
                style: {
                  maskImage: `url("${u}")`,
                  webkitMaskImage: `url("${u}")`,
                  width: Math.min(220, Math.round((46 * (lm.w || 3)) / (lm.h || 1))) + 'px'
                }
              })
            )
          : h('p.mut', 'Kein Logo'),
        h(
          'div.row.wrap',
          btn(u ? 'Anderes Logo' : 'Logo wählen', {
            icon: 'upload',
            onclick: async () => {
              const [f] = await pickFiles('image/*');
              if (!f) return;
              try {
                m.logo = await importLogo(f);
                touch(true);
                drawLogo();
              } catch (e) {
                toast(e.message, 'err');
              }
            }
          }),
          u &&
            btn('Entfernen', {
              kind: 'ghost',
              onclick: () => {
                m.logo = '';
                touch(true);
                drawLogo();
              }
            })
        )
      );
    };
    drawLogo();
    return h(
      'div.page',
      pageHead('Fallangaben'),
      h(
        'div.cols2',
        h(
          'div.form',
          field(
            'Titel',
            inp(m.title, set('title'), { placeholder: 'zum Beispiel Trainingsfall 3' }),
            'Steht auf dem Beamer und sollte die Diagnose nicht verraten.'
          ),
          field('Erstellt von', inp(m.author, set('author'))),
          field('Beruf oder Semester', inp(m.role, set('role'))),
          field('Universität oder Organisation', inp(m.org, set('org'))),
          field('Bemerkung', area(m.info, set('info')), 'Nur hier sichtbar, nicht beim Spielen.')
        ),
        h(
          'div.form',
          h(
            'div.field',
            h('span.lbl', 'Logo'),
            logo,
            h(
              'p.hint',
              'Erscheint beim Spielen oben links, automatisch einfarbig und halb durchsichtig. Am besten mit hellem oder durchsichtigem Hintergrund.'
            )
          ),
          h(
            'div.field',
            h('span.lbl', 'Datum'),
            h('p', `Erstellt am ${fmtDate(m.created) || '–'}`),
            h(
              'p',
              m.modified
                ? `Zuletzt gespeichert am ${fmtDate(m.modified)}, ${fmtTime(m.modified)} Uhr`
                : 'Noch nicht gespeichert'
            )
          ),
          h(
            'div.field',
            btn('Angaben und Logo für neue Fälle merken', {
              icon: 'pin',
              onclick: async () => {
                S.profile = { author: m.author, role: m.role, org: m.org };
                saveS();
                if (m.logo && Med.has(m.logo))
                  await DB.set('logo', { blob: Med.get(m.logo).blob, meta: C.media[m.logo] });
                else await DB.del('logo');
                toast('Neue Fälle beginnen ab jetzt mit diesen Angaben.', 'ok');
              }
            }),
            h('p.hint', 'Wird nur in diesem Browser gespeichert.')
          )
        )
      )
    );
  },
  blick() {
    const L = C.modes.blick.items;
    if (!L.length) return emptyPage('blick', 'Blickdiagnosen', '3 Beispiele einfügen');
    const x = curOf('blick', L),
      i = L.indexOf(x),
      go = j => {
        ED.sel.blick = (L[j] || L[0] || {}).id;
        renderEd(true);
      },
      up = (k, l) => v => {
        x[k] = v;
        touch();
        if (l) lab.textContent = v || 'Ohne Lösung';
      };
    let lab;
    const list = sortList(L, {
      cur: i,
      label: 'Blickdiagnosen',
      pick: j => {
        flushEd();
        go(j);
      },
      moved: j => {
        go(j);
      },
      node: (q, j) => [
        h('b', j + 1),
        q.media[0] && kindOf(q.media[0]) === 'image'
          ? h('img', { src: mediaUrl(q.media[0]), alt: '' })
          : h('span.ph-img', ic(q.media[0] ? 'film' : 'image', 18)),
        j === i ? (lab = h('span', q.solution || 'Ohne Lösung')) : h('span', q.solution || 'Ohne Lösung')
      ],
      cls: q => (q.media.length ? '' : 'none')
    });
    return [
      h(
        'aside.ed-list',
        h(
          'div.lh',
          h('b', pl(L.length, 'Bild', 'Bilder')),
          btn('Neu', {
            icon: 'plus',
            small: true,
            onclick: () => {
              L.splice(i + 1, 0, BLANK.blick());
              touch(true);
              go(i + 1);
            }
          })
        ),
        list
      ),
      h(
        'div.ed-form',
        { 'data-keep': 'form' },
        pageHead(
          `Blickdiagnose ${i + 1}`,
          btn('Duplizieren', {
            icon: 'copy',
            kind: 'ghost',
            small: true,
            onclick: () => {
              L.splice(i + 1, 0, freshIds(x));
              touch(true);
              go(i + 1);
            }
          }),
          btn('Entfernen', {
            icon: 'trash-2',
            kind: 'ghost',
            small: true,
            onclick: delAsk(`Blickdiagnose ${i + 1}`, () => L.splice(i, 1))
          })
        ),
        h(
          'div.form',
          h(
            'div.field',
            h('span.lbl', 'Bild oder Video'),
            mediaField(
              () => x.media,
              a => {
                x.media = a;
              },
              { after: () => renderEd(true) }
            )
          ),
          field(
            'Frage unter dem Bild',
            inp(x.question, up('question'), { placeholder: 'Leer lassen für „Was siehst du?“ ohne Text' })
          ),
          field('Lösung', inp(x.solution, up('solution', true))),
          field(
            'Auch richtig',
            inp(x.accept, up('accept'), { placeholder: 'Synonyme und Schreibweisen' }),
            'Sieht nur die Spielleitung.'
          ),
          rfield('Kurze Erklärung', x.text, up('text'), { hint: 'Erscheint bei der Auflösung neben dem Bild.' }),
          slideStrip(x),
          rfield('Notizen für die Spielleitung', x.note, up('note'), { hint: 'Nie auf dem Beamer.' })
        )
      )
    ];
  },
  dd() {
    const L = C.modes.dd.sets;
    if (!L.length) return emptyPage('dd', 'Differentialdiagnosen', 'Beispiel einfügen');
    const x = curOf('dd', L),
      i = L.indexOf(x),
      up = k => v => {
        x[k] = v;
        touch();
      },
      p = rules().dd;
    const imgs = h(
      'ol.dd-imgs',
      x.images.map((im, j) =>
        h(
          'li',
          h('b', j + 1),
          mediaField(
            () => (im.media ? [im.media] : []),
            a => {
              im.media = a[0] || '';
            },
            { max: 1, add: 'Bild einfügen' }
          ),
          rfield('Befund (Lösung)', im.finding, v => {
            im.finding = v;
            touch();
          }),
          h(
            'span.dd-b',
            j > 0 &&
              btn('', {
                icon: 'arrow-up',
                kind: 'ghost',
                small: true,
                title: 'Nach oben',
                onclick: () => {
                  x.images.splice(j - 1, 0, x.images.splice(j, 1)[0]);
                  touch(true);
                  renderEd(true);
                }
              }),
            btn('', {
              icon: 'trash-2',
              kind: 'ghost',
              small: true,
              title: 'Bild entfernen',
              onclick: () => {
                x.images.splice(j, 1);
                touch(true);
                renderEd(true);
              }
            })
          )
        )
      )
    );
    return h(
      'div.page',
      pageHead(
        'Differentialdiagnosen',
        L.length > 1 &&
          seg(
            x.id,
            L.map((q, j) => [q.id, `Fall ${j + 1}`]),
            v => {
              ED.sel.dd = v;
              renderEd();
            },
            'Fall'
          ),
        btn('Weiterer Fall', {
          icon: 'plus',
          kind: 'ghost',
          small: true,
          onclick: () => {
            const n = BLANK.dd();
            L.push(n);
            ED.sel.dd = n.id;
            touch(true);
            renderEd();
          }
        }),
        btn('Entfernen', {
          icon: 'trash-2',
          kind: 'ghost',
          small: true,
          onclick: delAsk('Dieser Fall', () => L.splice(i, 1))
        })
      ),
      h(
        'div.form',
        h(
          'div.cols2',
          field(
            'Überschrift auf dem Beamer',
            inp(x.title, up('title'), { placeholder: 'zum Beispiel Plötzliche Luftnot' }),
            'Sollte die Diagnose nicht verraten.'
          ),
          rfield('Einleitung', x.intro, up('intro'))
        ),
        h('h2', 'Bilder'),
        h(
          'p.hint',
          `Jedes Bild ist ${p.image} Sekunden zu sehen. Danach folgen die vier Phasen zu je ${p.phase} Sekunden.`
        ),
        imgs,
        h(
          'div',
          btn('Bild hinzufügen', {
            icon: 'plus',
            small: true,
            onclick: () => {
              x.images.push({ id: uid(), media: '', finding: '' });
              touch(true);
              renderEd(true);
            }
          })
        ),
        h('h2', 'Lösungen der vier Phasen'),
        h(
          'div.cols2',
          PHASES.map(([k, l]) => rfield(l, x[k], up(k), { hint: `höchstens ${p.pts[k]} Punkte je Blatt` }))
        ),
        slideStrip(x),
        rfield('Notizen für die Spielleitung', x.note, up('note'), { hint: 'Nie auf dem Beamer.' })
      )
    );
  },
  mc() {
    const K = C.modes.mc.columns;
    if (!K.length) return emptyPage('mc', 'Multiple-Choice-Fragen', 'Tafel mit 5 Beispielen einfügen');
    const all = mcAll(C),
      q = curOf('mc', all),
      rows = Math.max(...K.map(k => k.q.length)),
      cells = new Map();
    const state = x =>
        mcFilled(x)
          ? x.correct >= 0 && String(x.options[x.correct] || '').trim()
            ? 'full'
            : 'half'
          : plain(x.text) || x.options.some(o => plain(o)) || x.media.length
            ? 'half'
            : 'none',
      face = x => [
        h('b', nf(x.value)),
        h('span', plain(x.text).slice(0, 60) || (x.media.length ? 'Bildfrage' : 'leer'))
      ];
    const board = h(
      'div.mcb',
      { style: { gridTemplateColumns: `repeat(${K.length},minmax(118px,1fr))` } },
      K.map((k, c) =>
        h(
          'div.mcc',
          h(
            'div.mch',
            inp(
              k.title,
              v => {
                k.title = v;
                touch();
              },
              { 'aria-label': `Überschrift Spalte ${c + 1}` }
            ),
            btn('', {
              icon: 'x',
              kind: 'ghost',
              small: true,
              title: 'Spalte entfernen',
              onclick: delAsk(`Die Spalte „${k.title}“ mit allen Fragen`, () => K.splice(c, 1))
            })
          ),
          k.q.map(x => {
            const b = h(
              'button.mcq',
              {
                type: 'button',
                class: [state(x), x === q && 'cur'].filter(Boolean).join(' '),
                onclick: () => {
                  flushEd();
                  ED.sel.mc = x.id;
                  renderEd(true);
                }
              },
              face(x)
            );
            cells.set(x.id, b);
            return b;
          }),
          k.q.length < rows &&
            h(
              'button.mcq.none',
              {
                type: 'button',
                onclick: () => {
                  const n = BLANK.q((k.q.length + 1) * 20);
                  k.q.push(n);
                  ED.sel.mc = n.id;
                  touch(true);
                  renderEd(true);
                }
              },
              'Frage ergänzen'
            )
        )
      )
    );
    const top = pageHead(
      'Multiple-Choice-Fragen',
      btn('Spalte', {
        icon: 'plus',
        small: true,
        kind: 'ghost',
        onclick: () => {
          K.push({
            title: `${K.length + 1}. Studienjahr`,
            q: Array.from({ length: rows || 5 }, (_, j) => BLANK.q((j + 1) * 20))
          });
          touch(true);
          renderEd(true);
        }
      }),
      btn('Zeile', {
        icon: 'plus',
        small: true,
        kind: 'ghost',
        onclick: () => {
          for (const k of K) while (k.q.length < rows + 1) k.q.push(BLANK.q((k.q.length + 1) * 20));
          touch(true);
          renderEd(true);
        }
      })
    );
    if (!q) return h('div.page', top, board);
    const col = K.find(k => k.q.includes(q)),
      re = () => {
        const b = cells.get(q.id);
        if (b) {
          b.className = 'mcq cur ' + state(q);
          b.replaceChildren(...face(q));
        }
      },
      up = k => v => {
        q[k] = v;
        touch();
        re();
      };
    while (q.options.length < 2) q.options.push('');
    const opts = h('div.mc-opts', { role: 'radiogroup', 'aria-label': 'Antworten, richtige markieren' }),
      drawO = () =>
        opts.replaceChildren(
          ...q.options.map((o, i) =>
            h(
              'div.mc-o',
              { class: i === q.correct ? 'right' : '' },
              h(
                'label',
                h('input', {
                  type: 'radio',
                  name: 'mc' + q.id,
                  checked: i === q.correct,
                  'aria-label': `Antwort ${LET[i]} ist richtig`,
                  onchange: () => {
                    q.correct = i;
                    touch(true);
                    re();
                    $$('.mc-o', opts).forEach((n, j) => n.classList.toggle('right', j === i));
                  }
                }),
                h('b', LET[i])
              ),
              rtf(
                o,
                v => {
                  q.options[i] = v;
                  touch();
                  re();
                },
                { label: 'Antwort ' + LET[i], ph: `Antwort ${LET[i]}` }
              ),
              q.options.length > 2 &&
                btn('', {
                  icon: 'x',
                  kind: 'ghost',
                  small: true,
                  title: 'Antwort entfernen',
                  onclick: () => {
                    q.options.splice(i, 1);
                    if (q.correct === i) q.correct = -1;
                    else if (q.correct > i) q.correct--;
                    touch(true);
                    drawO();
                    re();
                  }
                })
            )
          )
        );
    drawO();
    opts.addEventListener(
      'paste',
      e => {
        const t = (e.clipboardData.getData('text/plain') || '')
          .split(/\r?\n/)
          .map(s => s.replace(/^\s*(?:\(?[A-Ha-h][).:]|[-•*])\s+/, '').trim())
          .filter(Boolean);
        if (t.length < 2) return;
        e.preventDefault();
        e.stopPropagation();
        const at = Math.max(
          0,
          [...opts.children].findIndex(n => n.contains(e.target))
        );
        t.slice(0, 8 - at).forEach((s, j) => {
          q.options[at + j] = s;
        });
        touch(true);
        drawO();
        re();
        toast(`${pl(Math.min(t.length, 8 - at), 'Antwort', 'Antworten')} verteilt.`);
      },
      true
    );
    const ix = all.indexOf(q),
      nx = all[ix + 1];
    return h(
      'div.page',
      top,
      board,
      h(
        'section.mc-form',
        h('h2', `${col.title}, ${nf(q.value)} Punkte`),
        h(
          'div.cols2',
          h(
            'div.form',
            rfield('Frage', q.text, up('text'), { big: true }),
            h(
              'div.field',
              h('span.lbl', 'Antworten'),
              opts,
              h(
                'p.hint',
                'Den Kreis vor der richtigen Antwort anklicken. Mehrere kopierte Zeilen verteilen sich beim Einfügen von selbst.'
              ),
              q.options.length < 8 &&
                h(
                  'div',
                  btn('Weitere Antwort', {
                    icon: 'plus',
                    small: true,
                    kind: 'ghost',
                    onclick: () => {
                      q.options.push('');
                      touch(true);
                      renderEd(true);
                    }
                  })
                )
            ),
            h(
              'div.row',
              h('span.lbl', 'Punktwert'),
              num(
                q.value,
                v => {
                  if (v != null) {
                    q.value = v;
                    touch();
                    re();
                  }
                },
                { step: 10, min: 0, 'aria-label': 'Punktwert' }
              )
            )
          ),
          h(
            'div.form',
            h(
              'div.field',
              h('span.lbl', 'Bild oder Video zur Frage'),
              mediaField(
                () => q.media,
                a => {
                  q.media = a;
                },
                { after: re }
              )
            ),
            rfield('Erklärung nach der Auflösung', q.expl, up('expl')),
            slideStrip(q),
            rfield('Notizen für die Spielleitung', q.note, up('note'))
          )
        ),
        h(
          'div.row.wrap',
          nx &&
            btn('Nächste Frage', {
              icon: 'chevron-right',
              onclick: () => {
                flushEd();
                ED.sel.mc = nx.id;
                renderEd(true);
                requestAnimationFrame(() => {
                  const e = $('.mc-form .rt-ed', ED.main);
                  if (e) {
                    e.scrollIntoView({ block: 'center' });
                    e.focus({ preventScroll: true });
                  }
                });
              }
            }),
          btn('Frage leeren', {
            icon: 'eraser',
            kind: 'ghost',
            onclick: () => {
              Object.assign(q, BLANK.q(q.value), { id: q.id });
              touch(true);
              renderEd(true);
            }
          }),
          btn('Feld ganz entfernen', {
            icon: 'trash-2',
            kind: 'ghost',
            onclick: delAsk('Diese Frage', () => col.q.splice(col.q.indexOf(q), 1))
          })
        )
      )
    );
  },
  klinik() {
    const L = C.modes.klinik.cases;
    if (!L.length) return emptyPage('klinik', 'Klinischer Fall', 'Vorlage mit Normalbefunden einfügen');
    const x = curOf('klinik', L),
      i = L.indexOf(x);
    const leer = countLeer(x),
      head = pageHead(
        'Klinischer Fall',
        L.length > 1 &&
          seg(
            x.id,
            L.map((q, j) => [q.id, `Fall ${j + 1}`]),
            v => {
              ED.sel.klinik = v;
              renderEd();
            },
            'Fall'
          ),
        seg(
          ED.tab,
          [
            ['fall', 'Fall und Lösung'],
            ['befunde', leer ? `Befunde (${leer} leer)` : 'Befunde'],
            ['preise', 'Preise']
          ],
          v => {
            flushEd();
            ED.tab = v;
            renderEd();
          },
          'Ansicht'
        ),
        btn('', {
          icon: 'plus',
          kind: 'ghost',
          small: true,
          title: 'Weiteren klinischen Fall anlegen',
          onclick: () => {
            const n = TPL.klinik();
            normalizeCase(C);
            ED.sel.klinik = n.id;
            ED.tab = 'fall';
            touch(true);
            renderEd();
          }
        }),
        btn('', {
          icon: 'trash-2',
          kind: 'ghost',
          small: true,
          title: 'Diesen klinischen Fall entfernen',
          onclick: delAsk('Der klinische Fall mit allen Befunden', () => L.splice(i, 1))
        })
      );
    return ED.tab === 'befunde'
      ? [h('div.kl-wrap', head, klFind(x))]
      : h('div.page', head, ED.tab === 'preise' ? klPrices(x) : klCase(x));
  },
  regeln() {
    const g = (m, k) => k.split('.').reduce((o, p) => (o == null ? o : o[p]), (C.rules || {})[m]),
      d = (m, k) => k.split('.').reduce((o, p) => o[p], RULES[m]),
      put = (m, k, v) => {
        const o = (C.rules[m] = isO(C.rules[m]) ? C.rules[m] : {}),
          p = k.split('.');
        let t = o;
        while (p.length > 1) {
          const q = p.shift();
          t = t[q] = isO(t[q]) ? t[q] : {};
        }
        if (v == null) delete t[p[0]];
        else t[p[0]] = v;
        touch();
      };
    const n = (m, k, l, u) =>
        h(
          'label.rl',
          h('span', l),
          num(g(m, k) ?? null, v => put(m, k, v), { placeholder: String(d(m, k)), min: 0 }),
          h('small', u)
        ),
      ck = (m, k, l, hint) => check(l, rules()[m][k], v => put(m, k, v === !!RULES[m][k] ? null : v), hint),
      R = i =>
        h(
          'label.rl',
          h('span', `Platz ${i + 1}`),
          num(
            ((C.rules.dd || {}).ranks || [])[i] ?? null,
            v => {
              const a = rules().dd.ranks.slice();
              a[i] = v == null ? RULES.dd.ranks[i] : v;
              put('dd', 'ranks', JSON.stringify(a) === JSON.stringify(RULES.dd.ranks) ? null : a);
            },
            { placeholder: String(RULES.dd.ranks[i]) }
          ),
          h('small', 'Punkte')
        );
    const s = 'Sekunden',
      pt = 'Punkte';
    return h(
      'div.page',
      pageHead(
        'Regeln',
        btn('Auf Contest-Regeln zurücksetzen', {
          icon: 'rotate-ccw',
          kind: 'ghost',
          small: true,
          onclick: () => {
            for (const m of Object.keys(RULES))
              if (C.rules[m]) {
                for (const k of [...Object.keys(RULES[m]), 'noneWrong']) delete C.rules[m][k];
                if (!Object.keys(C.rules[m]).length) delete C.rules[m];
              }
            touch(true);
            renderEd(true);
          }
        })
      ),
      h(
        'p.hint',
        'Leere Felder folgen den Regeln des Paul-Ehrlich-Contests, die blasse Zahl zeigt den Wert. Änderungen gelten nur für diesen Fall.'
      ),
      h(
        'div.rules',
        h(
          'section',
          h('h2', 'Blickdiagnosen'),
          n('blick', 'time', 'Bild sichtbar', s),
          n('blick', 'answer', 'Antwortzeit nach dem Buzzer', s),
          n('blick', 'right', 'Richtig', pt),
          n('blick', 'wrong', 'Falsch, Abzug', pt)
        ),
        h(
          'section',
          h('h2', 'Multiple-Choice-Fragen'),
          n('mc', 'time', 'Antwortzeit', s),
          n('mc', 'wrongPct', 'Falsch, Abzug', '% des Punktwerts'),
          ck('mc', 'noneWrong', 'Keine Antwort zählt wie eine falsche')
        ),
        h(
          'section',
          h('h2', 'Klinischer Fall'),
          n('klinik', 'time', 'Bedenkzeit je Zug', s),
          n('klinik', 'right', 'Diagnose richtig', pt),
          n('klinik', 'wrong', 'Diagnose falsch, Abzug', pt),
          n('klinik', 'solve', 'Zeit, die Diagnose zu nennen', s),
          n('klinik', 'others', 'Buzzerzeit der anderen Teams', s),
          ck('klinik', 'split', 'Bedenkzeit aufteilen', 'Erst anfordern, danach getrennt lösen'),
          n('klinik', 'request', 'davon zum Anfordern', s),
          ck('klinik', 'arrows', 'Auffällige Laborwerte mit Pfeil markieren')
        ),
        h(
          'section',
          h('h2', 'Differentialdiagnosen'),
          n('dd', 'image', 'Zeit je Bild', s),
          n('dd', 'phase', 'Zeit je Phase', s),
          h('h3', 'Höchstpunkte auf dem Blatt'),
          n('dd', 'pts.img', 'Bildbefund, je Bild', pt),
          PHASES.map(([k, l]) => n('dd', 'pts.' + k, l, pt)),
          h('h3', 'Contestpunkte nach Platz'),
          [0, 1, 2, 3, 4, 5].map(R)
        )
      )
    );
  },
  bilder() {
    const used = usedMedia(),
      ids = Object.keys(C.media).filter(id => used.has(id)),
      tr = id => {
        const m = C.media[id],
          f = k =>
            inp(
              m[k],
              v => {
                m[k] = v;
                touch();
                r.classList.toggle('miss', kindOf(id) === 'image' && !(m.author || m.license));
              },
              { 'aria-label': { author: 'Urheber', license: 'Lizenz', source: 'Quelle' }[k] }
            ),
          r = h(
            'tr',
            { class: kindOf(id) === 'image' && !(m.author || m.license) ? 'miss' : '' },
            h(
              'td',
              h(
                'button.tpic',
                { type: 'button', title: 'Vergrößern', onclick: () => mediaInfo(id, () => renderEd(true)) },
                kindOf(id) === 'image'
                  ? h('img', { src: mediaUrl(id), alt: m.title || m.name })
                  : ic(kindOf(id) === 'video' ? 'film' : 'volume-2', 24)
              )
            ),
            h('td.nm2', m.title || m.name),
            h('td', f('author')),
            h('td', f('license')),
            h('td', f('source'))
          );
        return r;
      };
    return h(
      'div.page',
      pageHead('Bildnachweise'),
      h(
        'p.hint',
        'Alle Bilder, Videos und Töne dieses Falls. Urheber und Lizenz erscheinen klein auf dem Beamer und im PDF.'
      ),
      ids.length
        ? h(
            'table.mtab',
            h(
              'thead',
              h(
                'tr',
                ['Bild', 'Beschreibung', 'Urheber', 'Lizenz', 'Quelle'].map(t => h('th', t))
              )
            ),
            h('tbody', ids.map(tr))
          )
        : h('p', 'Dieser Fall enthält noch keine Bilder.')
    );
  },
  pruefen() {
    const L = checkCase(),
      T3 = { err: 'Fehlt', warn: 'Ansehen', info: 'Hinweis' };
    return h(
      'div.page',
      pageHead('Prüfen'),
      h(
        'p.hint',
        'Was für ein reibungsloses Spiel noch fehlt oder auffällt. Medizinische Richtigkeit prüft die App nicht.'
      ),
      L.length
        ? h(
            'ul.chk',
            L.map(x =>
              h(
                'li',
                { class: x.lvl },
                h('b', T3[x.lvl]),
                h('span', x.t),
                x.page &&
                  btn('Öffnen', {
                    small: true,
                    onclick: () => {
                      if (x.filter) ED.filter = x.filter;
                      edGo(x.page, x.sel);
                    }
                  })
              )
            )
          )
        : h('p.fine', ic('circle-check', 22), 'Alles vollständig.'),
      h(
        'div.row.wrap',
        btn('Lücken mit KI-Hilfe füllen', { icon: 'bot', onclick: () => aiDialog('pruefen') }),
        btn('Spielen', { icon: 'play', onclick: edPlay })
      )
    );
  }
};
const usedMedia = () => {
  const p = JSON.stringify({ ...C, media: undefined });
  return new Set(Object.keys(C.media).filter(id => p.includes(id)));
};
const countLeer = kc => {
  let n = 0;
  walkTree(kc.tree, q => {
    if (!q.k && findingOf(kc, q.id).state === 'leer') n++;
  });
  return n;
};

/* ---- Klinischer Fall ---- */
/* Normalwerte nach Geschlecht, bei Frauen ab 55 nach der Menopause */
function normParams(sex, age) {
  const p = catalogParams(sex);
  if (sex === 'w' && parseInt(age, 10) >= 55)
    Object.assign(p, {
      lh: { ...p.lh, lo: '7,7', hi: '58,5', v: '32' },
      fsh: { ...p.fsh, lo: '25,8', hi: '135', v: '65' },
      oestr: { ...p.oestr, lo: '', hi: '41', v: '12' },
      prog: { ...p.prog, lo: '', hi: '0,2', v: '0,1' }
    });
  return p;
}
function swapNorms(kc, a, b) {
  const A = normParams(...a),
    B = normParams(...b),
    eq = (p, q) => p && q && ['v', 'lo', 'hi', 'ref'].every(k => String(p[k] ?? '') === String(q[k] ?? ''));
  let n = 0;
  for (const id of Object.keys(B))
    if (!eq(A[id], B[id]) && eq(kc.params[id], A[id])) {
      kc.params[id] = { ...kc.params[id], lo: B[id].lo, hi: B[id].hi, v: B[id].v };
      n++;
    }
  return n;
}
function klCase(kc) {
  const p = kc.patient,
    v = kc.vignette,
    dg = h('div.dgl'),
    swap = f => {
      const a = [p.sex, p.age];
      f();
      const n = swapNorms(kc, a, [p.sex, p.age]);
      if (n) toast(`${pl(n, 'Normalwert', 'Normalwerte')} an Alter und Geschlecht angepasst.`);
      touch();
    };
  const drawD = () =>
    dg.replaceChildren(
      h('div.dgr.dgh', h('small', 'Gesucht'), h('small', 'Auch richtig')),
      ...kc.diagnoses.map((d, i) =>
        h(
          'div.dgr',
          inp(
            d.name,
            t => {
              d.name = t;
              touch();
            },
            { placeholder: i ? 'Weitere Diagnose' : 'Diagnose', 'aria-label': 'Diagnose' }
          ),
          inp(
            d.accept,
            t => {
              d.accept = t;
              touch();
            },
            { placeholder: 'Synonyme', 'aria-label': 'Synonyme', title: d.accept || '' }
          ),
          btn('', {
            icon: 'x',
            kind: 'ghost',
            small: true,
            title: 'Diagnose entfernen',
            disabled: kc.diagnoses.length < 2,
            onclick: () => {
              kc.diagnoses.splice(i, 1);
              touch(true);
              drawD();
            }
          })
        )
      ),
      h(
        'div',
        btn('Weitere Diagnose', {
          icon: 'plus',
          small: true,
          kind: 'ghost',
          onclick: () => {
            kc.diagnoses.push({ id: uid(), name: '', accept: '' });
            touch(true);
            drawD();
          }
        })
      )
    );
  drawD();
  const pv = livePrev(() => ({
      title: 'Klinischer Fall',
      key: 'v',
      body: () =>
        vText(
          v.text,
          v.media.filter(m => C.media[m])
        )
    })),
    ch =
      f =>
      (...a) => {
        f(...a);
        pv.soon();
      };
  return h(
    'div.cols2',
    h(
      'div.form',
      h('h2', 'Patient'),
      h(
        'div.row.wrap',
        h(
          'div.field.grow',
          h('span.lbl', 'Name'),
          inp(
            p.name,
            t => {
              p.name = t;
              touch();
            },
            { 'aria-label': 'Name' }
          )
        ),
        h(
          'div.field',
          h('span.lbl', 'Alter'),
          inp(
            p.age,
            t => {
              swap(() => {
                p.age = t;
              });
            },
            { style: 'width:74px', inputmode: 'numeric', 'aria-label': 'Alter' }
          )
        ),
        h(
          'div.field',
          h('span.lbl', 'Geschlecht'),
          seg(
            p.sex,
            [
              ['w', 'weiblich'],
              ['m', 'männlich']
            ],
            t =>
              swap(() => {
                p.sex = t;
              }),
            'Geschlecht'
          )
        )
      ),
      h('p.hint', 'Unveränderte Laborwerte passen sich an Alter und Geschlecht an.'),
      rfield(
        'Fallbeschreibung',
        v.text,
        ch(t => {
          v.text = t;
          touch();
        }),
        {
          big: true,
          hint: 'Steht auf dem Beamer. Wie im Contest: Wer kommt, womit, seit wann, dazu ein paar versteckte Hinweise.'
        }
      ),
      h(
        'div.field',
        h('span.lbl', 'Bilder zur Fallbeschreibung'),
        mediaField(
          () => v.media,
          a => {
            v.media = a;
          },
          { after: () => pv.soon() }
        )
      ),
      pv
    ),
    h(
      'div.form',
      h('h2', 'Lösung'),
      h(
        'div.field',
        h('span.lbl', 'Diagnosen'),
        dg,
        h(
          'p.hint',
          'Bei mehreren Diagnosen gibt es die Punkte nur, wenn alle genannt sind. Das Team darf einmal ergänzen.'
        )
      ),
      rfield('Kurze Erklärung zur Auflösung', kc.explain, t => {
        kc.explain = t;
        touch();
      }),
      slideStrip(kc),
      rfield(
        'Notizen für die Spielleitung',
        kc.note,
        t => {
          kc.note = t;
          touch();
        },
        { hint: 'Zum Beispiel Antworten auf Nachfragen. Nie auf dem Beamer.' }
      ),
      h(
        'div.next',
        h('b', 'Als Nächstes: die Befunde'),
        h(
          'p',
          'Alle Untersuchungen stehen auf Normalbefund. Ändere nur, was bei dieser Krankheit auffällig ist, und prüfe danach die übrigen auf Widersprüche.'
        ),
        btn('Zu den Befunden', {
          icon: 'chevron-right',
          onclick: () => {
            flushEd();
            ED.tab = 'befunde';
            renderEd();
          }
        })
      )
    )
  );
}
function klFind(kc) {
  let first = null;
  walkTree(kc.tree, n => {
    if (!n.k && !first) first = n.id;
  });
  if (!findItem(kc, ED.sel.item)) ED.sel.item = first;
  const right = h('div.kf', { 'data-keep': 'kf' }),
    wrap = h('div.kl-split');
  const tl = treeList(kc, {
    name: n => (ED.filter === 'all' ? n.label : itemLabel(kc, n.id)),
    pick: id => {
      flushEd();
      ED.sel.item = id;
      tl.upd();
      draw();
      right.scrollTop = 0;
    },
    row: n => {
      const f = findingOf(kc, n.id);
      return {
        cls: [ED.sel.item === n.id && 'sel', isAbn(kc, n) && 'ab', f.state === 'leer' && 'leer']
          .filter(Boolean)
          .join(' '),
        right: [f.media.length ? ic('image', 14) : null, h('span.pr', f.state === 'leer' ? 'leer' : nf(n.price || 0))]
      };
    }
  });
  const filt = h(
    'div.kf-f',
    seg(
      ED.filter,
      [
        ['all', 'Alle'],
        ['ab', 'Auffällig'],
        ['leer', 'Leer']
      ],
      v => {
        ED.filter = v;
        tl.el.dataset.f = v;
        tl.upd();
      },
      'Filter'
    )
  );
  tl.el.dataset.f = ED.filter;
  $('.tl-top', tl.el).append(filt);
  const groups = [];
  walkTree(kc.tree, (n, p) => {
    if (n.k) groups.push([n.id, [...p, n].map(q => q.label).join(' › ')]);
  });
  tl.el.append(
    h(
      'div.tl-foot',
      btn('Eigene Untersuchung', {
        icon: 'plus',
        small: true,
        kind: 'ghost',
        onclick: () => {
          let nm = '',
            pr = 10,
            g = (findItem(kc, ED.sel.item).p.slice(-1)[0] || {}).id || groups[0][0];
          dlg({
            title: 'Eigene Untersuchung',
            body: h(
              'div.form',
              field(
                'Name',
                inp(
                  '',
                  v => {
                    nm = v;
                  },
                  { autofocus: true }
                )
              ),
              field(
                'Kosten in Punkten',
                num(
                  10,
                  v => {
                    pr = v;
                  },
                  { min: 0, step: 5 }
                )
              ),
              field(
                'Steht in der Gruppe',
                select(g, groups, v => {
                  g = v;
                })
              )
            ),
            actions: [
              ['Abbrechen', null],
              ['Anlegen', true, 'primary']
            ]
          }).then(r => {
            if (!r || !nm.trim()) return;
            const n = { id: 'x' + uid(), label: nm.trim(), price: pr || 0, own: true };
            (g ? findItem(kc, g).n.k : kc.tree).push(n);
            kc.findings[n.id] = { state: 'leer', text: '', media: [] };
            ED.sel.item = n.id;
            touch(true);
            renderEd(true);
          });
        }
      }),
      missBtn(kc),
      countLeer(kc) > 0 &&
        btn('Leere auf Normalbefund', {
          small: true,
          kind: 'ghost',
          onclick: async () => {
            if (
              !(await ask(
                'Leere Untersuchungen füllen?',
                'Alle Untersuchungen ohne Befund bekommen den Normalbefund.',
                'Auf Normalbefund setzen'
              ))
            )
              return;
            walkTree(kc.tree, n => {
              if (!n.k && findingOf(kc, n.id).state === 'leer')
                kc.findings[n.id] = { ...findingOf(kc, n.id), ...normalFinding(n) };
            });
            touch(true);
            renderEd(true);
          }
        })
    )
  );
  const draw = () => {
    if (ED.stage) {
      ED.stage.destroy();
      ED.stage = null;
    }
    const id = ED.sel.item,
      it = findItem(kc, id);
    if (!it) return right.replaceChildren();
    const n = it.n,
      f = (kc.findings[id] = kc.findings[id] || { state: 'leer', text: '', media: [] });
    if (!Array.isArray(f.media)) f.media = [];
    const pv = livePrev(() => ({
        title: 'Klinischer Fall',
        key: 'f',
        body: () => (f.state === 'leer' ? vBig('Kein Befund hinterlegt', '') : vFinding(kc, id))
      })),
      ch = () => {
        touch();
        tl.upd();
        pv.soon();
      },
      setState = v => {
        const was = f.state;
        f.state = v;
        if (v === 'normal' && !plain(f.text)) {
          f.text = NORMALTEXT[id] || '';
          if (!f.media.length && n.img && was !== 'normal') f.media = [useAsset(n.img)].filter(Boolean);
        }
        touch(true);
        tl.upd();
        draw();
      };
    const names = {};
    walkTree(kc.tree, q => {
      for (const l of q.labs || []) (names[l] = names[l] || []).push(q.id);
    });
    const labs = (n.labs || []).filter(l => kc.params[l]);
    const labRow = l => {
      const p = kc.params[l],
        fl = h('td.fl'),
        sh = () => {
          const k = labFlag(p);
          fl.textContent = k === 'h' ? '↑' : k === 'l' ? '↓' : k ? '!' : '';
          tr.classList.toggle('ab', !!k);
        },
        c = (k, o = {}) =>
          inp(
            p[k],
            v => {
              p[k] = v;
              if (k === 'v' && f.state === 'leer') {
                f.state = 'befund';
                const s = $('.kf-state', right);
                if (s) s.value = 'befund';
              }
              sh();
              ch();
            },
            o
          ),
        other = (names[l] || []).filter(q => q !== id),
        tr = h(
          'tr',
          h(
            'th',
            h('span', p.n),
            other.length ? h('small', 'auch in ' + other.map(q => itemLabel(kc, q)).join(', ')) : null
          ),
          h('td', c('v', { class: 'v', 'aria-label': p.n + ', Wert' })),
          fl,
          h(
            'td',
            inp(
              p.u,
              v => {
                p.u = v;
                ch();
              },
              { class: 'u', 'aria-label': 'Einheit' }
            )
          ),
          p.ref !== undefined && p.lo === undefined && p.hi === undefined
            ? h('td', { colspan: 2 }, c('ref', { 'aria-label': 'Normalbefund' }))
            : [
                h('td', c('lo', { class: 'n', 'aria-label': 'untere Grenze', placeholder: '–' })),
                h('td', c('hi', { class: 'n', 'aria-label': 'obere Grenze', placeholder: '–' }))
              ],
          h(
            'td',
            btn('', {
              icon: 'x',
              kind: 'ghost',
              small: true,
              title: `${p.n} aus dieser Untersuchung entfernen`,
              onclick: () => {
                n.labs = n.labs.filter(q => q !== l);
                touch(true);
                draw();
                tl.upd();
              }
            })
          )
        );
      sh();
      return tr;
    };
    const live = f.state === 'normal' || f.state === 'befund' || f.state === 'leer',
      tip = {
        normal: itemAbnormal(kc, n)
          ? 'Laborwerte weichen ab, deshalb gilt der Befund als auffällig.'
          : plain(f.text) && f.text !== NORMALTEXT[id]
            ? 'Auf dem Beamer steht „Normalbefund“ über deinem Text. Für einen auffälligen Text „Eigener Befund“ wählen.'
            : '',
        befund: 'Auf dem Beamer steht nur dein Text, nicht das Wort „Normalbefund“.',
        nd: 'Kostet trotzdem Punkte, wie im Contest. Ein Grund ist freiwillig.',
        abgelehnt: 'Kostet trotzdem Punkte.',
        fehlt: 'Für Organe oder Geräte, die es nicht gibt. Kostet trotzdem Punkte.',
        leer: 'Leere Untersuchungen sind in der Liste ausgegraut. Der Beamer zeigt „Kein Befund hinterlegt“.'
      }[f.state];
    fill(
      right,
      h(
        'header.kf-h',
        h(
          'div',
          h('small', it.p.map(q => q.label).join(' › ')),
          n.own
            ? inp(
                n.label,
                v => {
                  n.label = v;
                  touch();
                  tl.upd();
                  pv.soon();
                },
                { class: 'own', 'aria-label': 'Name der Untersuchung' }
              )
            : h('h2', itemLabel(kc, id))
        ),
        h(
          'label.kf-p',
          h('span', 'Kosten'),
          num(
            n.price,
            v => {
              n.price = v || 0;
              delete n.est;
              ch();
              const e = $('.est', right);
              e && e.remove();
            },
            { min: 0, step: 5 }
          )
        ),
        n.own &&
          btn('', {
            icon: 'trash-2',
            kind: 'ghost',
            title: 'Eigene Untersuchung löschen',
            onclick: delAsk(`„${n.label}“`, () => {
              const pr = it.p.slice(-1)[0],
                a = pr ? pr.k : kc.tree;
              a.splice(a.indexOf(n), 1);
              delete kc.findings[id];
            })
          })
      ),
      n.est && h('p.hint.est', 'Die Kosten sind geschätzt, diese Untersuchung fehlt in der Liste von 2016.'),
      h(
        'div.form',
        field('Befundart', select(f.state, STATES, setState, { class: 'kf-state' }), tip),
        rfield(live ? 'Text' : 'Grund oder Zusatz', f.text, v => {
          f.text = v;
          if (f.state === 'leer' && plain(v)) {
            f.state = 'befund';
            $('.kf-state', right).value = 'befund';
          }
          ch();
        }),
        live &&
          (labs.length || n.own || n.labs) &&
          h(
            'div.field',
            h('span.lbl', 'Laborwerte'),
            labs.length
              ? h(
                  'table.lab-ed',
                  h(
                    'thead',
                    h(
                      'tr',
                      h('th', 'Wert'),
                      h('th'),
                      h('th'),
                      h('th', 'Einheit'),
                      h('th', { colspan: 2 }, 'Normbereich'),
                      h('th')
                    )
                  ),
                  h('tbody', labs.map(labRow))
                )
              : null,
            h(
              'div.row.wrap',
              btn('Laborwert hinzufügen', {
                icon: 'plus',
                small: true,
                kind: 'ghost',
                onclick: () =>
                  addLab(kc, n, () => {
                    touch(true);
                    draw();
                    tl.upd();
                  })
              }),
              labs.some(l => labFlag(kc.params[l])) &&
                btn('Alle auf Normalwert', {
                  small: true,
                  kind: 'ghost',
                  icon: 'rotate-ccw',
                  onclick: () => {
                    const N = normParams(kc.patient.sex, kc.patient.age);
                    for (const l of labs) if (N[l]) kc.params[l] = { ...kc.params[l], ...N[l] };
                    touch(true);
                    draw();
                    tl.upd();
                  }
                })
            )
          ),
        live &&
          !labs.length &&
          !n.own &&
          !n.labs &&
          h(
            'div',
            btn('Laborwert hinzufügen', {
              icon: 'plus',
              small: true,
              kind: 'ghost',
              onclick: () =>
                addLab(kc, n, () => {
                  touch(true);
                  draw();
                  tl.upd();
                })
            })
          ),
        live &&
          h(
            'div.field',
            h('span.lbl', 'Bild, Video oder Ton'),
            mediaField(
              () => f.media,
              a => {
                f.media = a;
                if (f.state === 'leer' && a.length) f.state = 'befund';
              },
              { after: draw }
            ),
            n.img &&
              !f.media.length &&
              h(
                'div',
                btn('Normalbild einsetzen', {
                  icon: 'image',
                  small: true,
                  kind: 'ghost',
                  onclick: () => {
                    f.media = [useAsset(n.img)].filter(Boolean);
                    touch(true);
                    draw();
                  }
                })
              )
          ),
        h('div.field', h('span.lbl', 'So sieht es auf dem Beamer aus'), pv)
      )
    );
  };
  wrap.append(tl.el, right);
  draw();
  requestAnimationFrame(() => tl.show(ED.sel.item));
  return wrap;
}
function addLab(kc, n, done) {
  let id = '',
    nm = '',
    u = '',
    lo = '',
    hi = '',
    v = '';
  const list = Object.entries(kc.params)
    .filter(([k]) => !(n.labs || []).includes(k))
    .sort((a, b) => a[1].n.localeCompare(b[1].n, 'de'));
  dlg({
    title: 'Laborwert hinzufügen',
    body: h(
      'div.form',
      field(
        'Aus der Liste',
        select('', [['', 'Neuen Wert anlegen'], ...list.map(([k, p]) => [k, `${p.n}${p.u ? ` (${p.u})` : ''}`])], x => {
          id = x;
          own.hidden = !!x;
        })
      ),
      h('div.form', { id: 'ownlab' })
    ),
    actions: [
      ['Abbrechen', null],
      ['Hinzufügen', true, 'primary']
    ]
  }).then(r => {
    if (!r) return;
    if (!id) {
      if (!nm.trim()) return;
      id = 'p' + uid();
      kc.params[id] = { n: nm.trim(), u, lo, hi, v };
    }
    n.labs = [...(n.labs || []), id];
    done();
  });
  const own = $('#ownlab');
  own.append(
    field(
      'Name',
      inp('', x => {
        nm = x;
      })
    ),
    h(
      'div.row.wrap',
      field(
        'Wert',
        inp(
          '',
          x => {
            v = x;
          },
          { style: 'width:110px' }
        )
      ),
      field(
        'Einheit',
        inp(
          '',
          x => {
            u = x;
          },
          { style: 'width:110px' }
        )
      ),
      field(
        'Norm von',
        inp(
          '',
          x => {
            lo = x;
          },
          { style: 'width:90px' }
        )
      ),
      field(
        'bis',
        inp(
          '',
          x => {
            hi = x;
          },
          { style: 'width:90px' }
        )
      )
    )
  );
}
/* Ältere Fälle kennen nur die Untersuchungen ihrer Zeit. Die übrigen der Standardliste kommen auf Wunsch dazu. */
function addMissing(kc) {
  const M = missingItems(kc),
    tpl = { tree: catalogTree() },
    G = new Map();
  let how = 'normal';
  for (const n of M) {
    const g = (findItem(tpl, n.id).p[0] || n).label;
    G.set(g, [...(G.get(g) || []), n.label]);
  }
  dlg({
    title: 'Neue Untersuchungen',
    wide: true,
    body: h(
      'div.form',
      h(
        'p',
        M.length === 1
          ? 'Diese Untersuchung der Standardliste fehlt in diesem Fall noch.'
          : `Diese ${M.length} Untersuchungen der Standardliste fehlen in diesem Fall noch.`
      ),
      h(
        'ul.neu-l',
        [...G].map(([g, L]) =>
          h(
            'li',
            h('b', g),
            h(
              'span',
              L.flatMap((x, i) => [h('i', x + (i < L.length - 1 ? ';' : '')), ' '])
            )
          )
        )
      ),
      h(
        'div.field',
        h('span.lbl', 'Befund'),
        h(
          'div',
          seg(
            how,
            [
              ['normal', 'Normalbefund'],
              ['leer', 'Leer lassen']
            ],
            v => {
              how = v;
            },
            'Befund'
          )
        )
      ),
      h(
        'p.hint',
        'Prüfe danach, ob die Normalbefunde zur Krankheit passen. Leere Untersuchungen sind im Spiel ausgegraut.'
      )
    ),
    actions: [
      ['Abbrechen', null],
      ['Ergänzen', true, 'primary']
    ]
  }).then(r => {
    if (!r) return;
    flushEd();
    const N = normParams(kc.patient.sex, kc.patient.age),
      ids = arrangeTree(kc, true);
    for (const id of ids) {
      const n = findItem(kc, id).n;
      kc.findings[id] = how === 'normal' ? normalFinding(n) : { state: 'leer', text: '', media: [] };
      for (const l of n.labs || []) if (!kc.params[l] && N[l]) kc.params[l] = { ...N[l] };
    }
    touch(true);
    renderEd(true);
    toast(`${pl(ids.length, 'Untersuchung', 'Untersuchungen')} ergänzt.`, 'ok');
  });
}
const missBtn = kc => {
  const n = missingItems(kc).length;
  return (
    n > 0 &&
    btn(n === 1 ? '1 neue Untersuchung' : `${n} neue Untersuchungen`, {
      icon: 'list-checks',
      small: true,
      kind: 'ghost',
      title: 'Untersuchungen der Standardliste ergänzen, die in diesem Fall noch fehlen',
      onclick: () => addMissing(kc)
    })
  );
};
function klPrices(kc) {
  const row = n =>
    h(
      'label.pz',
      { class: n.est ? 'est' : '' },
      h('span', n.label, n.est && h('small', 'geschätzt')),
      num(
        n.price,
        v => {
          n.price = v || 0;
          if (n.est) {
            delete n.est;
            const l = i.closest('.pz');
            l.classList.remove('est');
            const s = $('small', l);
            s && s.remove();
          }
          touch();
        },
        { min: 0, step: 5 }
      )
    );
  let i = null;
  const mk = n => {
    const r = row(n);
    r.addEventListener('focusin', () => {
      i = $('input', r);
    });
    return r;
  };
  const grp = (n, d) => {
      const L = n.k.flatMap(q => (q.k ? grp(q, d + 1) : [mk(q)]));
      return [h('div.kp', h(d ? 'h4' : 'h3', n.label), L[0]), ...L.slice(1)];
    },
    top = kc.tree.filter(n => !n.k);
  const mb = missBtn(kc);
  return [
    h(
      'p.hint',
      'Die Kosten sind nicht offiziell vom PEC, sie orientieren sich an einer Liste von 2016. „Geschätzt“ heißt: Der Wert fehlt dort und wurde nach ähnlichen Untersuchungen gewählt.'
    ),
    mb && h('div', mb),
    h(
      'div.pzl',
      top.length ? h('section', top.map(mk)) : null,
      kc.tree.filter(n => n.k).map(n => h('section', grp(n, 0)))
    )
  ];
}

/* ---- Prüfen ---- */
const wordsOf = s =>
  plain(s)
    .toLowerCase()
    .split(/[^a-zäöüß0-9]+/)
    .filter(
      w =>
        w.length > 5 &&
        !/^(morbus|syndrom|akute|akuter|akutes|chronisch|chronische|primär|primäre|sekundär|krankheit|erkrankung|links|rechts|diagnose|verdacht)/.test(
          w
        )
    );
function leak(sol, texts) {
  const t = texts.map(plain).join(' ').toLowerCase();
  return wordsOf(sol).find(w => t.includes(w)) || '';
}
function checkCase() {
  const a = [],
    add = (lvl, t, page, sel, filter) => a.push({ lvl, t, page, sel, filter }),
    M = C.modes,
    m = C.meta,
    title = plain(m.title);
  if (!title) add('err', 'Der Fall hat noch keinen Titel.', 'meta');
  if (!plain(m.author)) add('info', 'Der Name des Erstellers fehlt.', 'meta');
  if (!MODES.some(x => modeCount(C, x.id))) add('err', 'Noch kein Spielmodus ist spielbar.');
  const sols = [...M.klinik.cases.flatMap(k => k.diagnoses.map(d => d.name)), ...M.dd.sets.map(s => s.vd)];
  for (const s of sols) {
    const w = leak(s, [title]);
    if (w) {
      add('warn', `Der Titel verrät womöglich eine Lösung („${w}“).`, 'meta');
      break;
    }
  }
  M.blick.items.forEach((x, i) => {
    const s = { blick: x.id },
      n = `Blickdiagnose ${i + 1}`;
    if (!x.media.length) add('err', `${n}: Bild fehlt.`, 'blick', s);
    if (!plain(x.solution)) add('err', `${n}: Lösung fehlt.`, 'blick', s);
    else if (leak(x.solution, [x.question])) add('warn', `${n}: Die Frage verrät womöglich die Lösung.`, 'blick', s);
    if (x.media.length && !plain(x.text) && !x.slides.length)
      add('info', `${n}: Erklärung und Folie fehlen.`, 'blick', s);
  });
  M.dd.sets.forEach((x, i) => {
    const s = { dd: x.id },
      n = M.dd.sets.length > 1 ? `Differentialdiagnosen, Fall ${i + 1}` : 'Differentialdiagnosen',
      im = x.images.filter(q => q.media);
    if (!im.length) add('err', `${n}: Es ist noch kein Bild da.`, 'dd', s);
    if (im.length < x.images.length && im.length)
      add(
        'warn',
        `${n}: ${pl(x.images.length - im.length, 'Bildfeld ist', 'Bildfelder sind')} leer und wird übersprungen.`,
        'dd',
        s
      );
    if (im.some(q => !plain(q.finding))) add('warn', `${n}: Ein Bildbefund fehlt.`, 'dd', s);
    for (const [k, l] of PHASES) if (!plain(x[k])) add('warn', `${n}: Lösung „${l}“ fehlt.`, 'dd', s);
    const w = leak(x.vd, [x.title, x.intro]);
    if (w) add('warn', `${n}: Überschrift oder Einleitung verrät womöglich die Diagnose („${w}“).`, 'dd', s);
  });
  let em = 0;
  M.mc.columns.forEach(k =>
    k.q.forEach(q => {
      const s = { mc: q.id },
        n = `${k.title}, ${nf(q.value)} Punkte`,
        has = q.options.filter(o => plain(o));
      if (!plain(q.text) && !q.media.length && !has.length) {
        em++;
        return;
      }
      if (!mcFilled(q)) add('err', `${n}: Frage oder Antworten sind unvollständig.`, 'mc', s);
      else if (!(q.correct >= 0) || !plain(q.options[q.correct]))
        add('err', `${n}: Die richtige Antwort ist nicht markiert.`, 'mc', s);
      if (new Set(has.map(o => plain(o).toLowerCase())).size < has.length)
        add('warn', `${n}: Zwei Antworten sind gleich.`, 'mc', s);
    })
  );
  if (em && mcAll(C).length > em)
    add(
      'info',
      `${pl(em, 'Feld der Fragentafel ist', 'Felder der Fragentafel sind')} noch leer und beim Spielen ausgegraut.`,
      'mc'
    );
  M.klinik.cases.forEach((x, i) => {
    const s = t => ({ klinik: x.id, tab: t }),
      n = M.klinik.cases.length > 1 ? `Klinischer Fall ${i + 1}` : 'Klinischer Fall';
    if (!plain(x.vignette.text) && !x.vignette.media.length)
      add('err', `${n}: Fallbeschreibung fehlt.`, 'klinik', s('fall'));
    else if (/…/.test(plain(x.vignette.text)))
      add('warn', `${n}: In der Fallbeschreibung stehen noch Platzhalter (…).`, 'klinik', s('fall'));
    if (!x.diagnoses.some(d => plain(d.name))) add('err', `${n}: Diagnose fehlt.`, 'klinik', s('fall'));
    for (const d of x.diagnoses) {
      const w = leak(d.name + ' ' + d.accept, [x.vignette.text]);
      if (w) {
        add('warn', `${n}: Die Fallbeschreibung verrät womöglich die Diagnose („${w}“).`, 'klinik', s('fall'));
        break;
      }
    }
    const l = countLeer(x);
    if (l)
      add(
        'warn',
        `${n}: ${pl(l, 'Untersuchung hat', 'Untersuchungen haben')} noch keinen Befund.`,
        'klinik',
        s('befunde'),
        'leer'
      );
    let ab = 0;
    walkTree(x.tree, q => {
      if (q.k) return;
      const f = findingOf(x, q.id);
      if (isAbn(x, q)) ab++;
      if (f.state === 'befund' && !plain(f.text) && !f.media.length && !(q.labs || []).some(k => x.params[k]))
        add('warn', `${n}: „${itemLabel(x, q.id)}“ steht auf „Eigener Befund“, ist aber leer.`, 'klinik', {
          ...s('befunde'),
          item: q.id
        });
    });
    if (!ab) add('warn', `${n}: Alle Befunde sind normal.`, 'klinik', s('befunde'));
    if (!x.slides.length) add('info', `${n}: Es gibt noch keine Teaching-Folien.`, 'klinik', s('fall'));
    else if (x.slides.some(q => q.els.some(e => plain(e.html) === 'Name der Diagnose')))
      add('info', `${n}: Die Folien enthalten noch Text aus der Vorlage.`, 'klinik', s('fall'));
  });
  const used = usedMedia(),
    miss = [...used].filter(id => !Med.has(id)).length,
    src = [...used].filter(id => id !== m.logo && kindOf(id) === 'image' && !credit(id)).length;
  if (miss) add('err', `${pl(miss, 'Bild oder Video fehlt', 'Bilder oder Videos fehlen')} in der Datei.`, 'bilder');
  if (src)
    add(
      'info',
      `Bei ${pl(src, 'Bild', 'Bildern')} fehlt die Quellenangabe. Wichtig, falls der Fall veröffentlicht wird.`,
      'bilder'
    );
  const O = { err: 0, warn: 1, info: 2 };
  return a.sort((p, q) => O[p.lvl] - O[q.lvl]);
}

/* ---- Tasten und Zwischenablage im Editor ---- */
const typing = e => {
  const t = e.target;
  return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
};
document.addEventListener('keydown', e => {
  if (!ED.on || $('dialog[open]')) return;
  const m = e.metaKey || e.ctrlKey,
    k = e.key.toLowerCase();
  if (m && k === 's') {
    e.preventDefault();
    edSave(e.shiftKey);
  } else if (m && k === 'z' && !typing(e)) {
    e.preventDefault();
    edUndo(!e.shiftKey);
  } else if (m && k === 'y' && !typing(e)) {
    e.preventDefault();
    edUndo(false);
  }
});
document.addEventListener('paste', e => {
  if (!ED.on || SEd.on || $('dialog[open]') || !ED.mf) return;
  const f = [...(e.clipboardData ? e.clipboardData.files : [])].filter(x => /^(image|video|audio)\//.test(x.type));
  if (!f.length) return;
  if (typing(e) && e.clipboardData.getData('text/plain')) return;
  e.preventDefault();
  ED.mf.add(f);
});
