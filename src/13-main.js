/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Startseite, Öffnen und Speichern, Einstellungen */
const PT = [{ description: 'PEC-Fall', accept: { 'application/x-pec': ['.pec'] } }];
const applyTheme = () => {
  document.documentElement.dataset.theme = appTheme();
  if (Beamer.on) Beamer.w.document.documentElement.dataset.theme = appTheme();
  homeScene();
  paintStages();
};
media.addEventListener('change', applyTheme);
const busy = msg => {
  const b = h('div.busy', { role: 'status' }, h('p', msg));
  document.body.append(b);
  return () => b.remove();
};
async function pickFile() {
  if ('showOpenFilePicker' in window) {
    try {
      const [hd] = await window.showOpenFilePicker({ types: PT, excludeAcceptAllOption: false });
      return { file: await hd.getFile(), handle: hd };
    } catch (e) {
      if (e.name === 'AbortError') return null;
    }
  }
  const [f] = await pickFiles(
    /^((?!chrome|chromium|android|firefox).)*safari/i.test(navigator.userAgent) ? null : '.pec'
  );
  /* Safari graut unbekannte Endungen teils aus */ return f ? { file: f, handle: null } : null;
}
async function loadPec(file, handle) {
  const end = busy('Der Fall wird geladen');
  try {
    const r = await readPec(file);
    adoptCase(r, file.name, handle);
    if (r.warn.length) toast(r.warn.join(' '), 'err');
    if (r.newer)
      toast(
        'Diese Datei stammt aus einer neueren App-Version. Alles Bekannte funktioniert, Unbekanntes bleibt beim Speichern erhalten.',
        '',
        9000
      );
    return true;
  } catch (e) {
    dlg({ title: 'Öffnen nicht möglich', body: h('p', e.message) });
    return false;
  } finally {
    end();
  }
}
const okLeave = async () =>
  F.dirty && C
    ? ask('Änderungen verwerfen?', 'Der geöffnete Fall hat ungespeicherte Änderungen.', 'Verwerfen', 'danger')
    : DR.draft
      ? ask(
          'Entwurf verwerfen?',
          `„${DR.draft.title || 'Unbenannter Fall'}“ wurde nicht gespeichert und geht verloren, wenn du jetzt einen anderen Fall öffnest.`,
          'Verwerfen',
          'danger'
        )
      : true;
async function openFor(mode, given) {
  if (!(await okLeave())) return;
  const f = given || (await pickFile());
  if (!f || !f.file) return;
  if (!(await loadPec(f.file, f.handle))) return;
  clearDraft();
  if (mode === 'edit') openEditor();
  else openPlay();
}
async function saveCase(as) {
  const name = F.name || slug(C.meta.title || 'Neuer Fall') + '.pec';
  let hd = null;
  if ('showSaveFilePicker' in window) {
    try {
      hd = as ? null : F.handle;
      if (
        hd &&
        (await hd.queryPermission({ mode: 'readwrite' })) !== 'granted' &&
        (await hd.requestPermission({ mode: 'readwrite' })) !== 'granted'
      )
        hd = null;
      if (!hd) hd = await window.showSaveFilePicker({ suggestedName: name, types: PT });
    } catch (e) {
      if (e.name === 'AbortError') return false;
      hd = null;
    }
  }
  const end = busy('Der Fall wird gespeichert');
  try {
    const blob = await packCase(C);
    if (hd) {
      try {
        const w = await hd.createWritable();
        await w.write(blob);
        await w.close();
        F.handle = hd;
        F.name = hd.name;
      } catch (e) {
        hd = null;
        toast('Direktes Speichern war nicht möglich, die Datei wird stattdessen heruntergeladen.', 'err');
      }
    }
    if (!hd) {
      F.name = name;
      download(blob, name);
    }
    F.dirty = false;
    F.newer = F.newer && true;
    clearDraft();
    toast(hd ? `Gespeichert: ${F.name}` : `„${name}“ liegt im Download-Ordner.`, 'ok');
    if (ED.on) paintEdTop();
    return true;
  } catch (e) {
    dlg({ title: 'Speichern nicht möglich', body: h('p', e.message) });
    return false;
  } finally {
    end();
  }
}
function download(blob, name) {
  const u = URL.createObjectURL(blob),
    a = h('a', { href: u, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}

/* Entwurf im Browser sichern: Text und Medien getrennt, damit große Videos nur einmal geschrieben werden */
const DR = { ids: new Set(), draft: null };
const saveDraft = debounce(async () => {
  if (!C || !F.dirty) return;
  for (const [id, m] of Med)
    if (!DR.ids.has(id)) {
      await DB.set('dm:' + id, m.blob);
      DR.ids.add(id);
    }
  if (C && F.dirty)
    await DB.set('draft', {
      json: JSON.stringify(C),
      man: F.manifest,
      name: F.name,
      when: Date.now(),
      title: C.meta.title,
      ids: [...Med.keys()],
      extra: [...F.extra]
    });
}, 1500);
async function clearDraft() {
  DR.draft = null;
  saveDraft.stop();
  const d = await DB.get('draft');
  await DB.del('draft');
  for (const id of new Set([...((d && d.ids) || []), ...DR.ids])) await DB.del('dm:' + id);
  DR.ids.clear();
}
async function restoreDraft(d) {
  const blobs = new Map();
  for (const id of d.ids || []) {
    const b = await DB.get('dm:' + id);
    if (b) blobs.set(id, b);
  }
  adoptCase(
    { c: normalizeCase(JSON.parse(d.json)), man: d.man, blobs, extra: new Map(d.extra || []), warn: [], newer: false },
    d.name
  );
  F.dirty = true;
  DR.draft = null;
  DR.ids = new Set(blobs.keys());
  openEditor();
}

/* Live-Version (http und https): Testfall zum Ausprobieren, Download und rechtliche Angaben.
   Von der Festplatte geöffnet (file:) entfällt das alles, die App fragt dann nichts im Netz an. */
const ONLINE = /^https?:$/.test(location.protocol),
  TESTFALL = 'PEC-Testfall.pec';
async function openTestfall(mode) {
  const end = busy('Der Testfall wird geladen');
  let f = null;
  try {
    const r = await fetch(TESTFALL);
    if (!r.ok) throw new Error('Antwort ' + r.status);
    f = new File([await r.blob()], TESTFALL);
  } catch (e) {
    dlg({ title: 'Testfall nicht erreichbar', body: h('p', 'Bitte die Internetverbindung prüfen. ' + e.message) });
  } finally {
    end();
  }
  if (f) openFor(mode, { file: f, handle: null });
}
async function testfallZeile(box) {
  const da = await fetch(TESTFALL, { method: 'HEAD' }).then(
    r => r.ok,
    () => false
  );
  if (da && box.isConnected)
    box.append(
      h(
        'div.res',
        h(
          'span',
          'Zum Ausprobieren: ',
          h('b', 'Testfall'),
          ' mit allen Spielmodi, von einer KI zusammengestellt, ohne menschliche Kontrolle'
        ),
        btn('Testfall spielen', { icon: 'play', small: true, onclick: () => openTestfall('play') }),
        btn('Bearbeiten', { small: true, kind: 'ghost', onclick: () => openTestfall('edit') })
      )
    );
}

/* Startseite */
let homeKey = '';
function homeScene() {
  const m = $('#app'),
    on = document.body.classList.contains('mode-home'),
    k = on ? seasonNow() : '',
    id = k && k + appTheme() + S.accent + S.accentHex,
    old = $(':scope>.scene', m);
  if (id === homeKey && (!id || old)) return;
  homeKey = id;
  if (old) old.remove();
  if (k) Scene.mount(m, k, { fix: true });
}
async function goHome() {
  if (ED.on && !(await okLeave())) return;
  if (ED.on) {
    F.dirty = false;
    clearDraft();
  }
  ED.on = false;
  if (gm && gm.stage) {
    gm.stage.destroy();
    gm = null;
  }
  if (P) {
    T.off();
    P.st = null;
    P.rank = null;
    saveSession();
    paintStages();
  }
  document.body.className = 'mode-home';
  const back = h('div.resume'),
    live = h('div.resume'),
    opt = (icon, t, d, on, cls) =>
      h(
        'button.opt3',
        { type: 'button', class: cls || '', onclick: on },
        h('span.tile', ic(icon, 26)),
        h('span', h('b', t), h('small', d))
      );
  $('#app').replaceChildren(
    h(
      'main.home',
      h(
        'div.hm-top',
        h(
          'span.ver',
          'PEC-App ' + APP_VERSION,
          ONLINE &&
            h('a', { href: 'rechtliches.html' }, PROJEKT.impressum ? 'Impressum und Datenschutz' : 'Datenschutz'),
          ONLINE && PROJEKT.repo && h('a', { href: PROJEKT.repo, target: '_blank', rel: 'noopener' }, 'Quelltext')
        ),
        seg(
          S.theme,
          [
            ['auto', 'Automatisch', 'monitor'],
            ['light', 'Hell', 'sun'],
            ['dark', 'Dunkel', 'moon']
          ],
          v => {
            S.theme = v;
            saveS();
            applyTheme();
          },
          'Darstellung'
        ),
        btn('Dokumente', { icon: 'file-text', kind: 'ghost', onclick: docsDialog }),
        btn('Einstellungen', { icon: 'settings', kind: 'ghost', onclick: () => showSettings() }),
        btn('Hilfe', { icon: 'circle-help', kind: 'ghost', onclick: showKeys })
      ),
      h(
        'header',
        h('h1', 'Paul-Ehrlich-Contest'),
        h('p', 'Training mit eigenen Fällen'),
        h(
          'div.hm-notes',
          h('p.hm-foot', PROJEKT.hinweis),
          ONLINE
            ? h(
                'p.hm-foot',
                'Eigene Fälle bleiben auch hier auf diesem Computer und werden nie hochgeladen. Zum Spielen ohne Internet kannst du die ',
                h('a', { href: 'PEC-App.html', download: 'PEC-App.html' }, 'App herunterladen'),
                '.'
              )
            : h(
                'p.hm-foot',
                'Alle Fälle bleiben auf diesem Computer. Ins Internet geht die App nur, wenn du die KI-Hilfe benutzt oder bei einer freien Diagnostik auf Google klickst.'
              )
        )
      ),
      h(
        'div.hm-main',
        h(
          'nav.three',
          { 'aria-label': 'Hauptmenü' },
          opt('folder-open', 'Fall öffnen', 'Eine .pec-Datei spielen', () => openFor('play'), 'first'),
          opt('file-plus-2', 'Neuer Fall', 'Mit einer Vorlage beginnen', newCaseDlg),
          opt('square-pen', 'Fall editieren', 'Eine .pec-Datei bearbeiten', () => openFor('edit'))
        ),
        back,
        ONLINE && live
      )
    )
  );
  homeKey = '';
  homeScene();
  if (ONLINE) testfallZeile(live);
  const [d, s, pc] = await Promise.all([DB.get('draft'), DB.get('play'), DB.get('playcase')]);
  const when = t => `${fmtDate(t)}, ${fmtTime(t)} Uhr`;
  DR.draft = d || null;
  if (P && C && !d)
    back.append(
      h(
        'div.res',
        h('span', h('b', C.meta.title || 'Geöffneter Fall'), ' ist noch geöffnet'),
        btn('Weiterspielen', { small: true, onclick: () => openPlay(true) }),
        btn('Bearbeiten', { small: true, kind: 'ghost', onclick: () => openEditor() })
      )
    );
  else if (s && pc && s.P && s.P.log && (s.P.log.length || s.P.st))
    back.append(
      h(
        'div.res',
        h('span', 'Letztes Spiel: ', h('b', s.title || 'Unbenannter Fall'), `, ${when(s.when)}`),
        btn('Fortsetzen', {
          small: true,
          onclick: async () => {
            if (!(await loadPec(pc.blob, null))) return;
            F.name = pc.name;
            P = s.P;
            P.flash = null;
            T.total = s.t[0];
            T.left = s.t[1];
            T.run = T.over = false;
            openPlay(true);
            toast('Spielstand wiederhergestellt, die Zeit steht.');
          }
        }),
        btn('Löschen', {
          small: true,
          kind: 'ghost',
          onclick: async e => {
            await DB.del('play');
            await DB.del('playcase');
            e.target.closest('.res').remove();
          }
        })
      )
    );
  if (d)
    back.append(
      h(
        'div.res',
        h('span', 'Nicht gespeicherter Entwurf: ', h('b', d.title || 'Unbenannter Fall'), `, ${when(d.when)}`),
        btn('Weiter bearbeiten', { small: true, onclick: () => restoreDraft(d) }),
        btn('Löschen', {
          small: true,
          kind: 'ghost',
          onclick: async e => {
            const r = e.target.closest('.res');
            if (await ask('Entwurf löschen?', 'Die Änderungen sind danach endgültig weg.', 'Löschen', 'danger')) {
              await clearDraft();
              r.remove();
            }
          }
        })
      )
    );
}
/* Datei auf das Fenster ziehen */
document.addEventListener('dragover', e => {
  if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault();
});
document.addEventListener('drop', async e => {
  if (e.defaultPrevented) return;
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (!f) return;
  e.preventDefault();
  if (!document.body.classList.contains('mode-home')) return;
  const it = e.dataTransfer.items[0];
  let hd = null;
  try {
    if (it && it.getAsFileSystemHandle) hd = await it.getAsFileSystemHandle();
  } catch {
    /* nur Datei */
  }
  const m = await dlg({
    title: f.name,
    body: h('p', 'Was möchtest du mit diesem Fall machen?'),
    actions: [
      ['Editieren', 'edit'],
      ['Spielen', 'play', 'primary']
    ]
  });
  if (m) openFor(m, { file: f, handle: hd });
});

/* Einstellungen: links die Bereiche, rechts alles untereinander */
function showSettings(tab) {
  const nav = h('nav.setnav', { 'aria-label': 'Bereiche' }),
    box = h('div.settings'),
    sec = (id, icon, t, ...k) => {
      const s = h('section', { id: 'set-' + id }, h('h3', t), k);
      nav.append(
        h(
          'button',
          {
            type: 'button',
            'data-for': id,
            onclick: () => {
              box.scrollTop = s.offsetTop - box.offsetTop - 4;
              mark(id);
            }
          },
          ic(icon),
          t
        )
      );
      return s;
    },
    mark = id => {
      for (const b of nav.children) b.toggleAttribute('aria-current', b.dataset.for === id);
    };
  const re = () => {
      saveS();
      applyTheme();
      if (P) paint();
    },
    ks = h('div.keysset'),
    row = (l, ...k) => h('div.row', h('span.lbl', l), k);
  const drawKeys = () =>
    ks.replaceChildren(
      ...Array.from({ length: 6 }, (_, i) => {
        const b = btn(keyName(S.keys[i]), {
          small: true,
          onclick: async () => {
            b.lastChild.textContent = 'Jetzt drücken';
            b.classList.add('on');
            Pads.on = true;
            const v = await new Promise(r => {
              learn = r;
            });
            learn = null;
            if (v) {
              const o = S.keys.indexOf(v);
              if (o >= 0) S.keys[o] = S.keys[i];
              S.keys[i] = v;
              saveS();
            }
            drawKeys();
            if (P) paint();
          }
        });
        return h('div.ti', h('span', P && P.teams[i] ? P.teams[i].name : S.teams[i]), b);
      })
    );
  const HOW = {
      team: 'Wer zuerst drückt, ist sofort dran.',
      stopp:
        'Klick ins Bild, Eingabetaste oder Leertaste halten das Bild an, der Beamer zeigt „Stopp“. Welches Team zuerst war, zeigt euer externer Buzzer, danach wählst du es in der App aus.'
    },
    how = h('p.hint', HOW[S.buzzMode] || HOW.team);
  drawKeys();
  const pv = h('div.sepv'),
    hint = h('p.hint'),
    season = () => {
      const k = seasonNow();
      pv.hidden = !k;
      pv.replaceChildren();
      if (k) Scene.mount(pv, k, {});
      hint.textContent =
        S.season === 'auto'
          ? `Richtet sich nach dem Datum. Heute: ${seasonName(k)}.`
          : S.season === 'aus'
            ? 'Es erscheint nirgends eine Szene.'
            : `Es bleibt immer bei ${seasonName(k)}.`;
    };
  box.append(
    sec(
      'mode',
      'monitor',
      'Anzeige',
      row(
        'Bildschirm',
        seg(
          S.mirror,
          [
            [false, 'Erweitert, mit Beamer-Fenster'],
            [true, 'Spiegelmodus ohne Lösungen']
          ],
          v => {
            S.mirror = v;
            saveS();
            if (gm) {
              if (v) Beamer.close();
              buildGM();
              GM.treeKey = '';
              paint();
            }
          },
          'Bildschirm'
        )
      ),
      row(
        'App',
        seg(
          S.theme,
          [
            ['auto', 'Automatisch'],
            ['light', 'Hell'],
            ['dark', 'Dunkel']
          ],
          v => {
            S.theme = v;
            re();
            season();
          },
          'Darstellung der App'
        )
      ),
      row(
        'Beamer',
        seg(
          S.stageTheme,
          [
            ['auto', 'Wie App'],
            ['light', 'Hell'],
            ['dark', 'Dunkel']
          ],
          v => {
            S.stageTheme = v;
            re();
          },
          'Darstellung auf dem Beamer'
        )
      ),
      row(
        'Logo und Ersteller',
        seg(
          S.meta,
          [
            ['immer', 'Immer'],
            ['start', 'Nur Übersicht'],
            ['nie', 'Nie']
          ],
          v => {
            S.meta = v;
            re();
          },
          'Metadaten'
        )
      ),
      check('Töne abspielen', S.sound, v => {
        S.sound = v;
        saveS();
        if (v) Snd.play('ok');
      })
    ),
    sec(
      'design',
      'palette',
      'Farbe',
      themePicker(() => {
        homeScene();
        if (P) paint();
        else paintStages();
        season();
      })
    ),
    sec(
      'season',
      'snowflake',
      'Jahreszeit',
      h(
        'p.hint',
        'Kleine Szenen für Wartezeiten auf der Startseite, in der Moduswahl und vor Spielbeginn. Sobald ein Spielmodus läuft, sind sie weg.'
      ),
      row(
        'Thema',
        select(
          S.season,
          [['auto', 'Automatisch nach Datum'], ['aus', 'Ausgeschaltet'], ...SEASONS.map(x => [x[0], x[1]])],
          v => {
            S.season = v;
            re();
            season();
          },
          { 'aria-label': 'Jahreszeit' }
        )
      ),
      hint,
      pv
    ),
    sec(
      'points',
      'trophy',
      'Punkte',
      row(
        'Punktestand zeigen',
        seg(
          S.scoreMode,
          [
            ['dauerhaft', 'Dauerhaft'],
            ['halbzeit', 'Halbzeit und Ende'],
            ['ende', 'Nur am Ende']
          ],
          v => {
            S.scoreMode = v;
            re();
          },
          'Punkteanzeige'
        )
      ),
      check(
        'Punktestand nie unter 0',
        S.minZero,
        v => {
          S.minZero = v;
          saveS();
          if (v && P) {
            P.teams.forEach(t => {
              t.score = Math.max(0, t.score);
            });
            paint();
          }
        },
        'Aus: Teams können ins Minus rutschen.'
      )
    ),
    sec(
      'rules',
      'scale',
      'Spielregeln',
      check(
        'Joker bei Multiple Choice',
        S.joker,
        v => {
          S.joker = v;
          re();
        },
        'Jedes Team darf einmal nach dem Öffnen einer Frage den Joker setzen: Eine falsche Antwort kostet dann nichts, eine richtige zählt voll.'
      ),
      check('Falsch gebuzzert: Team bleibt für dieses Bild gesperrt', S.lockWrong, v => {
        S.lockWrong = v;
        saveS();
      }),
      h('p.hint', 'Zeiten, Punkte und Preise gehören zum Fall und werden im Editor unter „Regeln“ geändert.')
    ),
    sec(
      'buzzer',
      'gamepad-2',
      'Buzzer',
      row(
        'Buzzern',
        seg(
          S.buzzMode,
          [
            ['team', 'Jedes Team eigene Taste'],
            ['stopp', 'Nur Stopp, Team danach wählen']
          ],
          v => {
            S.buzzMode = v;
            saveS();
            how.textContent = HOW[v];
            if (P) paint();
          },
          'Art des Buzzerns'
        )
      ),
      how,
      h(
        'p.hint',
        'Buzzer, die sich wie eine Tastatur oder ein Gamepad anmelden, funktionieren direkt. Zum Anlernen auf ein Feld klicken und den Buzzer drücken. Ohne Buzzer reichen die Zifferntasten oder ein Klick auf das Team.'
      ),
      ks,
      btn('Auf 1 bis 6 zurücksetzen', {
        small: true,
        kind: 'ghost',
        onclick: () => {
          S.keys = S_DEFAULT.keys.slice();
          saveS();
          drawKeys();
          if (P) paint();
        }
      })
    ),
    sec('ai', 'sparkles', 'KI-Hilfe', aiSettings())
  );
  season();
  mark(tab || 'mode');
  box.addEventListener(
    'scroll',
    () => {
      const y = box.scrollTop + box.offsetTop + 60,
        l = $$('section', box);
      let c = l[0];
      for (const s of l) if (s.offsetTop <= y) c = s;
      if (box.scrollTop + box.clientHeight >= box.scrollHeight - 4 && tab !== 'keep')
        c = l.filter(s => s.offsetTop < box.scrollTop + box.offsetTop + box.clientHeight - 80).pop() || c;
      mark(c.id.slice(4));
    },
    { passive: true }
  );
  const p = dlg({
    title: 'Einstellungen',
    cls: 'sets',
    body: () => [nav, box],
    actions: [['Fertig', null, 'primary']],
    onclose: () => {
      learn = null;
    }
  });
  if (tab)
    requestAnimationFrame(() => {
      const s = $('#set-' + tab);
      if (s) {
        box.scrollTop = s.offsetTop - box.offsetTop - 4;
        mark(tab);
      }
    });
  return p;
}
addEventListener('beforeunload', e => {
  if ((F.dirty && C && ED.on) || (P && P.st)) {
    e.preventDefault();
    e.returnValue = '';
  }
});
addEventListener('pagehide', () => {
  try {
    saveSession.now();
  } catch {
    /* egal */
  }
  if (Beamer.w && !Beamer.w.closed) Beamer.w.close();
});
addEventListener('error', e => {
  /* Kein Fehler: Der Browser verschiebt eine Größenänderung nur auf das nächste Bild */
  if (/ResizeObserver loop/.test(e.message)) return;
  console.error(e.error || e.message);
  if (!$('.toast.err'))
    toast(
      'Da ist etwas schiefgegangen: ' + (e.message || 'unbekannter Fehler') + '. Mit „Z“ geht es einen Schritt zurück.',
      'err'
    );
});
addEventListener('unhandledrejection', e => {
  console.error(e.reason);
  if (!$('.toast.err')) toast('Da ist etwas schiefgegangen: ' + ((e.reason && e.reason.message) || e.reason), 'err');
});
applyAccent();
applyTheme();
goHome();
