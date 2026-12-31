/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Spielablauf. P ist der gesamte Spielstand als reines JSON – dadurch funktionieren Rücknahme und Wiederherstellung. */
let P = null;
const U = [],
  MODE = {};
const newPlay = () => ({
  v: 1,
  teams: S.teams.slice(0, S.nTeams).map(n => ({ name: n, score: 0 })),
  log: [],
  done: {},
  park: {},
  first: 0,
  st: null,
  rank: null,
  blank: false,
  flash: null
});
const tn = i => (P.teams[i] || {}).name || '–';
const nextOf = i => (i + 1) % P.teams.length;
const snap = () => JSON.stringify({ p: P, t: [T.total, T.now()] });
function act(f) {
  U.push(snap());
  if (U.length > 300) U.shift();
  f();
  saveSession();
  paint();
}
function undo() {
  const s = U.pop();
  if (!s) return toast('Es gibt nichts zurückzunehmen.');
  const o = JSON.parse(s);
  P = o.p;
  P.flash = null;
  T.run = T.over = false;
  T.total = o.t[0];
  T.left = o.t[1];
  saveSession();
  paint();
  toast('Letzter Schritt zurückgenommen, die Zeit steht.');
}
function award(i, d, why) {
  const t = P.teams[i];
  if (!t) return;
  const old = t.score;
  t.score = S.minZero ? Math.max(0, old + d) : old + d;
  P.log.push({ t: Date.now(), i, n: t.name, d: t.score - old, want: d, why });
  if (!P.flash || Date.now() - P.flash.t > 400) P.flash = { t: Date.now(), m: {} };
  P.flash.m[i] = (P.flash.m[i] || 0) + t.score - old;
  setTimeout(() => P && paint(), 3300);
}
const doneOf = m => P.done[m] || (P.done[m] = {});
const markDone = (m, id) => {
  doneOf(m)[id] = 1;
};
const modeDone = m => {
  const l = MODE[m].ids();
  return l.length > 0 && l.every(id => doneOf(m)[id]);
};
function startMode(m) {
  act(() => {
    if (modeDone(m)) {
      P.done[m] = {};
      delete P.park[m];
    }
    P.rank = null;
    if (P.park[m]) {
      P.st = P.park[m];
      delete P.park[m];
      T.off();
    } else MODE[m].begin();
  });
}
function leaveMode() {
  act(() => {
    const st = P.st;
    if (st && !modeDone(st.m)) P.park[st.m] = st;
    P.st = null;
    P.rank = null;
    T.off();
  });
}
const finish = m => {
  T.off();
  P.st = null;
  delete P.park[m];
  P.rank = { title: 'Zwischenstand', sub: 'nach: ' + MODE[m].name, end: true };
};
const half = (k, n) => {
  if (S.scoreMode === 'halbzeit' && n > 2 && k === Math.ceil(n / 2))
    P.rank = { title: 'Zwischenstand', sub: 'zur Halbzeit' };
};
function timeUp() {
  if (P.st && MODE[P.st.m].timeUp) act(() => MODE[P.st.m].timeUp());
  else paint();
}
let lastBuzz = 0;
function buzz(i) {
  if (!P || !P.teams[i] || P.rank || !P.st) return;
  const M = MODE[P.st.m];
  if (!M.buzz || !M.canBuzz(i)) return;
  const now = Date.now();
  if (now - lastBuzz < 60) return;
  lastBuzz = now;
  act(() => M.buzz(i));
  Snd.play('buzz');
}
/* Folien innerhalb eines Modus */
const slOwner = () => MODE[P.st.m].cur();
const slHas = o => !!(o && o.slides && o.slides.length);
const slStart = () => {
  P.st.ph = 'slides';
  P.st.sl = { i: 0, s: 0 };
  T.off();
};
const slEnd = () => {
  const sl = P.st.sl,
    a = slOwner().slides;
  return sl.i >= a.length - 1 && sl.s >= maxStep(a[sl.i] || { els: [] });
};
function slGo(d) {
  const sl = P.st.sl,
    a = slOwner().slides;
  act(() => {
    if (d > 0) {
      if (sl.s < maxStep(a[sl.i])) sl.s++;
      else if (sl.i < a.length - 1) {
        sl.i++;
        sl.s = 0;
      }
    } else if (sl.s > 0) sl.s--;
    else if (sl.i > 0) {
      sl.i--;
      sl.s = maxStep(a[sl.i]);
    }
  });
}
function slView(title) {
  const sl = P.st.sl,
    a = slOwner().slides,
    s = a[sl.i] || { id: 'x', els: [] };
  return {
    key: `sl:${s.id}`,
    title,
    sub: a.length > 1 ? `Folie ${sl.i + 1} von ${a.length}` : '',
    bare: true,
    bar: null,
    timer: false,
    bg: s.bg && s.bg !== 'auto' ? s.bg : '',
    tone: slideTone(s).slice(2),
    body: () => h('div.v-slide', slideNode(s, { live: true })),
    after: st => {
      for (const e of $$('.sl-el[data-step]', st.main)) e.classList.toggle('wait', +e.dataset.step > sl.s);
    }
  };
}
const slCtrl = (label, on) => {
  const e = slEnd();
  return [
    e ? { l: label, on, kind: 'primary' } : { l: 'Weiter', on: () => slGo(1), kind: 'primary', key2: '→' },
    { l: 'Zurück', on: () => slGo(-1), icon: 'chevron-left', dis: P.st.sl.i === 0 && P.st.sl.s === 0, key: '←' },
    !e && { l: label, on, icon: 'skip-forward' }
  ];
};
/* Stopp-Buzzer: hält Bild und Zeit an, das Team wählt danach die Jury nach dem externen Buzzer */
const KBUSY = ['turn', 'solve', 'open', 'stop'];
const vHalt = () => h('div.v-halt', h('h1', 'Stopp'));
const teamName = i => {
  const n = tn(i);
  return /^(team|gruppe|die|der|das)\b/i.test(n) ? n : 'Team ' + n;
};
const pickTeams = ok =>
  P.teams.map((t, i) => ok(i) && { l: t.name, key: keyName(S.keys[i]), on: () => buzz(i) }).filter(Boolean);
const canHalt = () =>
  !!(
    P &&
    P.st &&
    !P.rank &&
    S.buzzMode === 'stopp' &&
    ((P.st.m === 'blick' && P.st.ph === 'show') || (P.st.m === 'klinik' && P.st.ph === 'open'))
  );
let lastHalt = 0;
function halt() {
  if (!canHalt()) return false;
  lastHalt = Date.now();
  act(() => MODE[P.st.m].halt());
  Snd.play('buzz');
  return true;
}
function haltClick(e) {
  if (e.button || Ink.tool || !canHalt()) return;
  const t = e.target;
  if (
    !t ||
    !t.closest ||
    t.closest('button,a,input,select,textarea,summary,label,dialog,audio,[contenteditable="true"]')
  )
    return;
  const v = t.closest('video');
  if (v && v.controls && e.clientY > v.getBoundingClientRect().bottom - 64) return;
  e.preventDefault();
  halt();
}
/* Freie Diagnostik steht nur im Spielverlauf, nicht im Katalog des Falls */
const freeOf = id =>
  /^frei:/.test(id || '') && P && P.st && P.st.hist ? (P.st.hist.find(x => x.id === id) || {}).free || null : null;
const dxLabel = (kc, id) => {
  const f = freeOf(id);
  return f ? f.name : itemLabel(kc, id);
};
const ptsBadge = (n, cls) => h('span.pts', { class: cls }, sgn(n));
const barTeams = f =>
  P.teams.map((t, i) => ({
    name: t.name,
    score: S.scoreMode === 'dauerhaft' ? t.score : null,
    d: P.flash && Date.now() - P.flash.t < 3200 ? P.flash.m[i] : undefined,
    ...(f ? f(i) : {})
  }));

/* ---------- Blickdiagnosen ---------- */
MODE.blick = {
  name: 'Blickdiagnosen',
  list: () => C.modes.blick.items.filter(x => x.media.some(id => C.media[id])),
  ids() {
    return this.list().map(x => x.id);
  },
  cur() {
    return this.list()[P.st.i];
  },
  begin() {
    this.go(
      Math.max(
        0,
        this.list().findIndex(x => !doneOf('blick')[x.id])
      )
    );
  },
  go(i) {
    P.st = { m: 'blick', i, ph: 'ready', lock: [], team: null, left: 0, n: 0 };
    T.off();
  },
  show(sec) {
    P.st.ph = 'show';
    P.st.team = null;
    T.set(sec);
  },
  canBuzz(i) {
    const st = P.st;
    return (st.ph === 'show' || st.ph === 'stop') && !st.lock.includes(i);
  },
  halt() {
    const st = P.st;
    st.left = T.now() / 1000;
    st.ph = 'stop';
    st.n++;
    T.off();
  },
  buzz(i) {
    const st = P.st;
    if (st.ph === 'show') st.left = T.now() / 1000;
    st.team = i;
    st.ph = 'buzz';
    st.n++;
    T.set(rules().blick.answer);
  },
  timeUp() {
    if (P.st.ph === 'show') {
      P.st.ph = 'closed';
      P.st.why = 'time';
      P.st.left = 0;
      T.off();
    }
  },
  right() {
    const st = P.st;
    award(st.team, rules().blick.right, `Blickdiagnose ${st.i + 1} richtig`);
    st.win = st.team;
    st.pend = false;
    this.reveal();
    Snd.play('ok');
  },
  wrong() {
    const st = P.st;
    award(st.team, -rules().blick.wrong, `Blickdiagnose ${st.i + 1} falsch`);
    Snd.play('no');
    if (st.pend) {
      st.pend = false;
      return;
    }
    if (S.lockWrong) st.lock.push(st.team);
    st.lastWrong = st.team;
    st.team = null;
    st.ph = 'closed';
    st.why = 'wrong';
    T.off();
  },
  reveal() {
    P.st.ph = 'solved';
    T.off();
    markDone('blick', this.cur().id);
  },
  next() {
    const L = this.list(),
      i = P.st.i;
    markDone('blick', this.cur().id);
    const n = L.filter(x => doneOf('blick')[x.id]).length,
      j = L.findIndex((x, k) => k > i && !doneOf('blick')[x.id]),
      r = j >= 0 ? j : L.findIndex(x => !doneOf('blick')[x.id]);
    if (r < 0) finish('blick');
    else {
      this.go(r);
      half(n, L.length);
    }
  },
  view() {
    const st = P.st,
      x = this.cur(),
      n = this.list().length,
      ids = x.media.filter(m => C.media[m]),
      base = {
        title: this.name,
        sub: `${st.i + 1} von ${n}`,
        bar:
          S.scoreMode === 'dauerhaft'
            ? barTeams(i => ({
                buzz: st.team === i && st.ph === 'buzz',
                off: st.lock.includes(i) && st.ph !== 'solved'
              }))
            : null
      };
    if (st.ph === 'ready')
      return {
        ...base,
        key: `b${st.i}r`,
        body: () => vBig(ids.length > 1 ? `Bildkombination ${st.i + 1}` : `Bild ${st.i + 1}`, x.question)
      };
    if (st.ph === 'show')
      return {
        ...base,
        key: `b${st.i}s`,
        body: () => h('div.v-pic', figs(ids, { sync: 'b' }), x.question && h('p.q', x.question))
      };
    if (st.ph === 'stop') return { ...base, timer: false, key: `b${st.i}h${st.n}`, body: vHalt };
    if (st.ph === 'buzz')
      return {
        ...base,
        key: `b${st.i}z${st.n}`,
        body: () =>
          h('div.v-big.team', h('h1', tn(st.team)), h('p', 'bitte antworten'), h('div.big-time', { 'data-time': 's' }))
      };
    if (st.ph === 'closed')
      return {
        ...base,
        key: `b${st.i}c${st.n}${st.why}`,
        body: () =>
          st.why === 'wrong'
            ? vBig(
                'Leider falsch',
                st.lock.length < P.teams.length && st.left > 0.5 ? 'Das Bild wird gleich wieder freigegeben.' : ''
              )
            : vBig('Zeit abgelaufen')
      };
    if (st.ph === 'slides') return slView(this.name);
    return {
      ...base,
      key: `b${st.i}v`,
      body: () =>
        h(
          'div.v-sol',
          figs(ids, { sync: 'b' }),
          h(
            'div.cap',
            fit([h('h2', x.solution || 'Ohne Lösungstext'), plain(x.text) && rich(x.text)], { max: 44, min: 14 })
          ),
          credits(ids)
        )
    };
  },
  say() {
    const st = P.st,
      r = rules().blick;
    return st.ph === 'ready'
      ? 'Der Beamer zeigt nur die Bildnummer.'
      : st.ph === 'show'
        ? S.buzzMode === 'stopp'
          ? 'Das Bild ist sichtbar. Klick ins Bild, Eingabetaste oder Leertaste zeigt „Stopp“.'
          : 'Das Bild ist sichtbar. Buzzern mit den Tasten 1 bis ' +
            P.teams.length +
            ' oder unten auf das Team klicken.'
        : st.ph === 'stop'
          ? 'Bild ausgeblendet, die Zeit steht. Welches Team war laut Buzzer zuerst?'
          : st.ph === 'buzz'
            ? `${tn(st.team)} hat gebuzzert, das Bild ist ausgeblendet. ${r.answer} Sekunden zum Antworten.`
            : st.ph === 'closed'
              ? st.why === 'wrong'
                ? `${tn(st.lastWrong)} lag falsch${S.lockWrong ? ' und ist für dieses Bild gesperrt' : ''}.`
                : 'Niemand hat rechtzeitig gebuzzert.'
              : st.ph === 'solved'
                ? st.pend
                  ? `Wie ist die Antwort von ${tn(st.team)} zu werten?`
                  : st.win != null
                    ? `Gelöst von ${tn(st.win)}.`
                    : 'Aufgelöst ohne Punkte.'
                : '';
  },
  ctrl() {
    const st = P.st,
      r = rules().blick,
      x = this.cur(),
      nx = this.list().some((y, i) => i !== st.i && !doneOf('blick')[y.id]) ? 'Nächstes Bild' : 'Abschließen',
      rw = [
        { l: 'Richtig', pts: r.right, on: () => act(() => this.right()), kind: 'good', key: 'R' },
        { l: 'Falsch', pts: -r.wrong, on: () => act(() => this.wrong()), kind: 'bad', key: 'F' }
      ],
      rev = { l: 'Auflösen', on: () => act(() => this.reveal()), icon: 'eye' };
    if (st.ph === 'ready')
      return [
        {
          l: x.media.length > 1 ? 'Bilder zeigen' : 'Bild zeigen',
          on: () => act(() => this.show(r.time)),
          kind: 'primary'
        },
        { l: 'Überspringen', icon: 'skip-forward', on: () => act(() => this.next()) }
      ];
    if (st.ph === 'show')
      return [S.buzzMode === 'stopp' && { l: 'Stopp', kind: 'primary', icon: 'hand', on: halt }, rev];
    if (st.ph === 'stop')
      return [
        ...pickTeams(i => this.canBuzz(i)),
        { l: 'Fehlalarm, Bild wieder zeigen', icon: 'undo-2', on: () => act(() => this.show(Math.max(1, st.left))) },
        rev
      ];
    if (st.ph === 'buzz')
      return [
        ...rw,
        { l: 'Buzzer zurücknehmen', icon: 'undo-2', on: () => act(() => this.show(st.left)) },
        S.mirror && {
          ...rev,
          l: 'Auflösen, dann werten',
          on: () =>
            act(() => {
              st.pend = true;
              this.reveal();
            })
        }
      ];
    if (st.ph === 'closed') {
      const again = {
          l: `Bild wieder zeigen (${st.left > 0.5 ? Math.round(st.left) : r.time} s)`,
          icon: 'eye',
          on: () => act(() => this.show(st.left > 0.5 ? st.left : r.time))
        },
        can = st.left > 0.5 && st.lock.length < P.teams.length;
      return can ? [{ ...again, kind: 'primary' }, rev] : [{ ...rev, kind: 'primary' }, again];
    }
    if (st.ph === 'solved')
      return st.pend
        ? rw
        : slHas(x)
          ? [
              {
                l: `Erklärung zeigen (${pl(x.slides.length, 'Folie', 'Folien')})`,
                on: () => act(slStart),
                kind: 'primary'
              },
              { l: nx, icon: 'skip-forward', on: () => act(() => this.next()) }
            ]
          : [{ l: nx, on: () => act(() => this.next()), kind: 'primary' }];
    return slCtrl(nx, () => act(() => this.next()));
  }
};

/* ---------- Differentialdiagnosen ---------- */
const PHASES = [
  ['vd', 'Verdachtsdiagnose'],
  ['dd', 'Differentialdiagnosen'],
  ['diag', 'Weiterführende Diagnostik'],
  ['th', 'Behandlungsoptionen']
];
MODE.dd = {
  name: 'Differentialdiagnosen',
  list: () => C.modes.dd.sets.filter(ddFilled),
  ids() {
    return this.list().map(x => x.id);
  },
  cur() {
    return this.list()[P.st.i];
  },
  imgs() {
    return this.cur().images.filter(i => i.media && C.media[i.media]);
  },
  begin() {
    this.go(
      Math.max(
        0,
        this.list().findIndex(x => !doneOf('dd')[x.id])
      )
    );
  },
  go(i) {
    P.st = { m: 'dd', i, ph: 'ready', k: 0, marks: {}, over: {} };
    T.off();
  },
  step() {
    const st = P.st,
      r = rules().dd;
    if (st.ph === 'ready') {
      st.ph = 'img';
      st.k = 0;
      T.set(r.image);
    } else if (st.ph === 'img') {
      if (st.k < this.imgs().length - 1) {
        st.k++;
        T.set(r.image);
      } else {
        st.ph = 'phase';
        st.k = 0;
        T.set(r.phase);
      }
    } else if (st.ph === 'phase') {
      if (st.k < 3) {
        st.k++;
        T.set(r.phase);
      } else {
        st.ph = 'stop';
        T.off();
      }
    }
  },
  back() {
    const st = P.st,
      r = rules().dd;
    if (st.ph === 'phase' && st.k === 0) {
      st.ph = 'img';
      st.k = this.imgs().length - 1;
      T.set(r.image, false);
    } else if (st.ph === 'stop') {
      st.ph = 'phase';
      st.k = 3;
      T.set(r.phase, false);
    } else if (st.k > 0) {
      st.k--;
      T.set(st.ph === 'img' ? r.image : r.phase, false);
    } else this.go(st.i);
  },
  timeUp() {
    if (P.st.ph === 'img' || P.st.ph === 'phase') this.step();
  },
  sum(i) {
    const m = P.st.marks[i] || {};
    return this.imgs().reduce((a, x, k) => a + (m['i' + k] || 0), 0) + PHASES.reduce((a, [k]) => a + (m[k] || 0), 0);
  },
  ranks() {
    const n = P.teams.length,
      s = P.teams.map((_, i) => this.sum(i)),
      r = rules().dd.ranks;
    return s
      .map((v, i) => {
        const rk = s.filter(x => x > v).length,
          o = P.st.over[i];
        return { i, sum: v, rank: rk + 1, pts: o != null ? o : v > 0 ? (r[rk] ?? 0) : 0, own: o != null };
      })
      .slice(0, n);
  },
  give() {
    const st = P.st;
    st.res = this.ranks();
    for (const x of st.res)
      if (x.pts) award(x.i, x.pts, `Differentialdiagnosen, Platz ${x.rank} (${x.sum} Blattpunkte)`);
    st.ph = 'result';
    Snd.play('ok');
  },
  sols() {
    return this.imgs().length + (PHASES.some(([k]) => plain(this.cur()[k])) ? 1 : 0);
  },
  solve() {
    P.st.ph = 'sol';
    P.st.k = 0;
    markDone('dd', this.cur().id);
    T.off();
  },
  next() {
    const L = this.list();
    markDone('dd', this.cur().id);
    const n = L.filter(x => doneOf('dd')[x.id]).length,
      r = L.findIndex(x => !doneOf('dd')[x.id]);
    if (r < 0) finish('dd');
    else {
      this.go(r);
      half(n, L.length);
    }
  },
  view() {
    const st = P.st,
      x = this.cur(),
      im = this.imgs(),
      L = this.list(),
      base = {
        title: this.name,
        sub: L.length > 1 ? `Fall ${st.i + 1} von ${L.length}` : '',
        bar: S.scoreMode === 'dauerhaft' ? barTeams() : null
      };
    if (st.ph === 'ready')
      return {
        ...base,
        key: `d${st.i}r`,
        body: () =>
          h(
            'div.v-ready',
            h('h1', x.title || 'Differentialdiagnosen'),
            plain(x.intro) && fit(rich(x.intro), { max: 40 }),
            h(
              'p.info',
              `${pl(im.length, 'Bild', 'Bilder')} zu je ${rules().dd.image} Sekunden, danach vier Phasen zu je ${rules().dd.phase} Sekunden`
            )
          )
      };
    if (st.ph === 'img')
      return {
        ...base,
        sub: `Bild ${st.k + 1} von ${im.length}`,
        key: `d${st.i}i${st.k}`,
        body: () => h('div.v-pic', figs([im[st.k].media], { sync: 'd' }), h('p.q', 'Pathologischer Befund'))
      };
    if (st.ph === 'phase')
      return {
        ...base,
        sub: `Phase ${st.k + 1} von 4`,
        timer: false,
        key: `d${st.i}p${st.k}`,
        body: () =>
          h(
            'div.v-phase',
            h('h1', PHASES[st.k][1]),
            h('div.big-time', { 'data-time': 'm' }),
            h(
              'ol',
              PHASES.map(([, l], i) => h('li', { class: i < st.k ? 'past' : i === st.k ? 'now' : '' }, l))
            )
          )
      };
    if (st.ph === 'stop') return { ...base, key: `d${st.i}x`, body: () => vBig('Stopp', '', 'stop') };
    if (st.ph === 'result')
      return {
        ...base,
        key: `d${st.i}e`,
        body: () =>
          h(
            'div.v-rank',
            h('h1', 'Auswertung'),
            h(
              'table',
              h(
                'thead',
                h(
                  'tr',
                  ['Platz', 'Team', 'Blatt', 'Punkte'].map(t => h('th', t))
                )
              ),
              h(
                'tbody',
                [...st.res]
                  .sort((a, b) => a.rank - b.rank || a.i - b.i)
                  .map(r =>
                    h(
                      'tr',
                      { class: r.rank === 1 ? 'first' : '' },
                      h('td', r.rank + '.'),
                      h('td', tn(r.i)),
                      h('td', nf(r.sum)),
                      h('td', sgn(r.pts))
                    )
                  )
              )
            )
          )
      };
    if (st.ph === 'slides') return slView(this.name);
    if (st.k < im.length) {
      const i = im[st.k];
      return {
        ...base,
        timer: false,
        sub: `Auflösung, Bild ${st.k + 1} von ${im.length}`,
        key: `d${st.i}s${st.k}`,
        body: () =>
          h(
            'div.v-sol',
            figs([i.media], { sync: 'd' }),
            h('div.cap', fit(rich(i.finding || 'Kein Befundtext hinterlegt'), { max: 42, min: 14 })),
            credits([i.media])
          )
      };
    }
    return {
      ...base,
      timer: false,
      sub: 'Auflösung',
      key: `d${st.i}S`,
      body: () =>
        h(
          'div.v-quad',
          PHASES.map(([k, l]) =>
            h('section', h('h3', l), fit(rich(x[k] || '–'), { max: k === 'vd' ? 44 : 34, min: 13 }))
          )
        )
    };
  },
  say() {
    const st = P.st;
    return (
      {
        ready: 'Arbeitsblätter ausgeteilt? Danach läuft alles automatisch weiter.',
        img: 'Nach Ablauf der Zeit folgt automatisch das nächste Bild.',
        phase: 'Der Beamer zeigt nur Phase und Zeit.',
        stop: 'Blätter einsammeln und Punkte eintragen. Der Beamer zeigt weiter „Stopp“.',
        result: 'Die Punkte sind vergeben.',
        sol: 'Auflösung für alle.'
      }[st.ph] || ''
    );
  },
  ctrl() {
    const st = P.st,
      x = this.cur(),
      last = !this.list().some((y, i) => i !== st.i && !doneOf('dd')[y.id]),
      nx = last ? 'Abschließen' : 'Nächster Fall',
      back = { l: 'Zurück', icon: 'chevron-left', on: () => act(() => this.back()) };
    if (st.ph === 'ready') return [{ l: 'Starten', on: () => act(() => this.step()), kind: 'primary' }];
    if (st.ph === 'img' || st.ph === 'phase')
      return [
        {
          l:
            st.ph === 'img'
              ? st.k < this.imgs().length - 1
                ? 'Nächstes Bild'
                : 'Zu den Phasen'
              : st.k < 3
                ? 'Nächste Phase'
                : 'Stopp',
          on: () => act(() => this.step()),
          icon: 'skip-forward'
        },
        back
      ];
    if (st.ph === 'stop')
      return [
        {
          l: 'Punkte vergeben',
          on: async () => {
            if (
              !P.teams.some((_, i) => this.sum(i)) &&
              !Object.keys(st.over).length &&
              !(await ask(
                'Ohne Punkte weiter?',
                'Es sind noch keine Blattpunkte eingetragen. Trotzdem weiter?',
                'Weiter'
              ))
            )
              return;
            act(() => this.give());
          },
          kind: 'primary'
        },
        S.mirror && {
          l: 'Blattpunkte eintragen',
          icon: 'table',
          on: () =>
            dlg({ title: 'Blattpunkte', body: ddSheet(), wide: true, actions: [['Fertig', null, 'primary']] }).then(
              paint
            )
        },
        { l: 'Ohne Wertung auflösen', icon: 'eye', on: () => act(() => this.solve()) },
        back
      ];
    if (st.ph === 'result') return [{ l: 'Auflösung zeigen', on: () => act(() => this.solve()), kind: 'primary' }];
    if (st.ph === 'sol') {
      const more = st.k < this.sols() - 1,
        b = {
          l: 'Zurück',
          icon: 'chevron-left',
          key: '←',
          dis: !st.k,
          on: () =>
            act(() => {
              if (st.k) st.k--;
            })
        };
      return more
        ? [
            {
              l: 'Weiter',
              kind: 'primary',
              on: () =>
                act(() => {
                  st.k++;
                })
            },
            b
          ]
        : slHas(x)
          ? [
              {
                l: `Erklärung zeigen (${pl(x.slides.length, 'Folie', 'Folien')})`,
                kind: 'primary',
                on: () => act(slStart)
              },
              { l: nx, icon: 'skip-forward', on: () => act(() => this.next()) },
              b
            ]
          : [{ l: nx, kind: 'primary', on: () => act(() => this.next()) }, b];
    }
    return slCtrl(nx, () => act(() => this.next()));
  }
};

/* ---------- Multiple Choice ---------- */
const LET = 'ABCDEFGH';
MODE.mc = {
  name: 'Multiple-Choice-Fragen',
  ids: () =>
    mcAll(C)
      .filter(mcFilled)
      .map(q => q.id),
  cur() {
    const st = P.st;
    return st.c == null ? null : C.modes.mc.columns[st.c].q[st.r];
  },
  begin() {
    P.st = { m: 'mc', ph: 'board', c: null, r: null, team: P.first % P.teams.length, pick: null, jok: {}, n: 0 };
    P.first = nextOf(P.first % P.teams.length);
    T.off();
  },
  open(c, r) {
    const q = C.modes.mc.columns[c].q[r];
    if (!P || P.rank || !P.st || P.st.ph !== 'board' || !mcFilled(q) || doneOf('mc')[q.id]) return;
    act(() => {
      Object.assign(P.st, { ph: 'q', c, r, pick: null, joker: false });
      T.set(rules().mc.time);
    });
  },
  pick(i) {
    const st = P.st;
    if (!st || (st.ph !== 'q' && st.ph !== 'lock')) return;
    act(() => {
      st.pick = i;
      st.ph = 'lock';
      T.pause();
    });
  },
  timeUp() {},
  loss(q) {
    return Math.round(q.value * rules().mc.wrongPct) / 100;
  },
  reveal() {
    const st = P.st,
      q = this.cur(),
      where = `${C.modes.mc.columns[st.c].title}, ${q.value} Punkte`;
    st.ph = 'rev';
    markDone('mc', q.id);
    T.off();
    st.n++;
    if (st.joker) st.jok[st.team] = 1;
    const none = st.pick == null || st.pick < 0;
    if (!none && st.pick === q.correct) {
      award(st.team, q.value, where + ', richtig');
      Snd.play('ok');
    } else {
      const d = (none && !rules().mc.noneWrong) || st.joker ? 0 : -this.loss(q);
      award(st.team, d, where + (none ? ', keine Antwort' : ', falsch') + (st.joker ? ' (Joker)' : ''));
      if (!none) Snd.play('no');
    }
    st.got = P.log[P.log.length - 1].d;
  },
  next() {
    const st = P.st,
      all = this.ids(),
      n = all.filter(id => doneOf('mc')[id]).length;
    if (n >= all.length) return finish('mc');
    st.team = nextOf(st.team);
    Object.assign(st, { ph: 'board', c: null, r: null, pick: null, joker: false });
    T.off();
    half(n, all.length);
  },
  view() {
    const st = P.st,
      q = this.cur(),
      base = { title: this.name, bar: barTeams(i => ({ turn: i === st.team && st.ph !== 'slides' })) };
    if (st.ph === 'board')
      return {
        ...base,
        key: 'm' + JSON.stringify(doneOf('mc')) + st.team,
        body: () =>
          h(
            'div.v-board',
            h('p.who', h('b', tn(st.team)), ' wählt eine Frage'),
            h(
              'div.board',
              { style: { gridTemplateColumns: `repeat(${C.modes.mc.columns.length},minmax(0,1fr))` } },
              C.modes.mc.columns.map((k, c) =>
                h(
                  'div.col',
                  h('h3', k.title),
                  k.q.map((x, r) =>
                    mcFilled(x) && !doneOf('mc')[x.id]
                      ? h('button.cell', { type: 'button', tabindex: -1, onclick: () => this.open(c, r) }, nf(x.value))
                      : h('div.cell.used', { 'aria-hidden': 'true' }, mcFilled(x) ? '' : '–')
                  )
                )
              )
            )
          )
      };
    if (st.ph === 'slides') return slView(this.name);
    const rev = st.ph === 'rev',
      ids = q.media.filter(m => C.media[m]),
      opts = q.options.map((o, i) => [o, i]).filter(([o]) => String(o).trim());
    return {
      ...base,
      sub: `${C.modes.mc.columns[st.c].title}, ${nf(q.value)} Punkte${st.joker ? ', mit Joker' : ''}`,
      key: `m${q.id}${rev ? 'v' : 'q'}${st.pick}`,
      body: () =>
        h(
          'div.v-mc',
          { class: [ids.length && 'pic', rev && plain(q.expl) && 'ex'].filter(Boolean).join(' ') },
          h(
            'div.qa',
            fit(rich(q.text), { max: 46, cls: 'qt' }),
            h(
              'div.opts',
              opts.map(([o, i]) =>
                h(
                  'button.opt',
                  {
                    type: 'button',
                    tabindex: -1,
                    class: rev
                      ? i === q.correct
                        ? 'right'
                        : i === st.pick
                          ? 'wrong'
                          : 'dim'
                      : i === st.pick
                        ? 'sel'
                        : '',
                    onclick: () => this.pick(i)
                  },
                  h('b', LET[i]),
                  fit(rich(o), { max: 34, min: 13 }),
                  rev && i === q.correct ? ic('check', 36) : rev && i === st.pick ? ic('x', 36) : null
                )
              )
            )
          ),
          ids.length ? figs(ids, { sync: 'm' }) : null,
          rev && plain(q.expl) ? h('div.expl', fit(rich(q.expl), { max: 32, min: 13 })) : null,
          rev ? credits(ids) : null
        )
    };
  },
  say() {
    const st = P.st,
      q = this.cur();
    return st.ph === 'board'
      ? `${tn(st.team)} wählt. Auf das Feld in der Vorschau klicken. Ein anderes Team ist dran? Unten auf das Team klicken.`
      : st.ph === 'q'
        ? T.over
          ? 'Die Zeit ist abgelaufen. Letzte Antwort einloggen oder auflösen.'
          : `${tn(st.team)} antwortet. Antwort anklicken oder Taste A bis ${LET[q.options.length - 1]}.`
        : st.ph === 'lock'
          ? st.pick < 0
            ? 'Keine Antwort eingeloggt.'
            : `Antwort ${LET[st.pick]} ist eingeloggt und kann noch geändert werden.`
          : st.ph === 'rev'
            ? `${tn(st.team)}: ${sgn(st.got || 0)} Punkte.`
            : '';
  },
  ctrl() {
    const st = P.st,
      q = this.cur(),
      all = this.ids(),
      last = all.every(id => doneOf('mc')[id]),
      nx = last ? 'Abschließen' : 'Zur Fragentafel';
    if (st.ph === 'board')
      return [
        {
          l: 'Disziplin beenden',
          icon: 'log-out',
          on: async () => {
            if (await ask('Disziplin beenden?', 'Die übrigen Fragen bleiben ungespielt.', 'Beenden'))
              act(() => finish('mc'));
          }
        }
      ];
    if (st.ph === 'q' || st.ph === 'lock')
      return [
        {
          l: 'Auflösen',
          kind: 'primary',
          on: () => act(() => this.reveal()),
          dis: st.ph === 'q' && !T.over && T.run && st.pick == null ? 'soft' : false
        },
        { l: 'Keine Antwort', on: () => this.pick(-1) },
        S.joker && {
          l: st.joker ? 'Joker zurücknehmen' : st.jok[st.team] ? 'Joker verbraucht' : 'Joker einsetzen',
          dis: !!st.jok[st.team],
          on: () =>
            act(() => {
              st.joker = !st.joker;
            })
        },
        {
          l: 'Zurück zur Tafel',
          icon: 'undo-2',
          on: () =>
            act(() => {
              Object.assign(st, { ph: 'board', c: null, r: null, pick: null, joker: false });
              T.off();
            })
        }
      ];
    if (st.ph === 'rev')
      return slHas(q)
        ? [
            {
              l: `Erklärung zeigen (${pl(q.slides.length, 'Folie', 'Folien')})`,
              kind: 'primary',
              on: () => act(slStart)
            },
            { l: nx, icon: 'skip-forward', on: () => act(() => this.next()) }
          ]
        : [{ l: nx, kind: 'primary', on: () => act(() => this.next()) }];
    return slCtrl(nx, () => act(() => this.next()));
  }
};

/* ---------- Klinischer Fall ---------- */
MODE.klinik = {
  name: 'Klinischer Fall',
  list: () => C.modes.klinik.cases.filter(k => plain(k.vignette.text) || k.vignette.media.length),
  ids() {
    return this.list().map(x => x.id);
  },
  cur() {
    return this.list()[P.st.i];
  },
  begin() {
    this.go(
      Math.max(
        0,
        this.list().findIndex(x => !doneOf('klinik')[x.id])
      )
    );
  },
  go(i) {
    P.st = {
      m: 'klinik',
      i,
      ph: 'ready',
      team: P.first % P.teams.length,
      q: [],
      req: null,
      shown: null,
      cost: 0,
      read: false,
      asked: false,
      found: [],
      retry: false,
      hist: [],
      n: 0,
      by: null,
      from: '',
      win: null
    };
    P.first = nextOf(P.first % P.teams.length);
    T.off();
  },
  turn(i) {
    const r = rules().klinik;
    Object.assign(P.st, {
      ph: 'turn',
      team: i,
      q: [],
      req: null,
      shown: null,
      read: false,
      asked: false,
      from: '',
      by: null,
      n: P.st.n + 1,
      prices: false,
      pg: '',
      vig: false
    });
    T.set(r.split ? r.request : r.time);
  },
  request(id) {
    const st = P.st,
      kc = this.cur(),
      r = findItem(kc, id);
    if (!r) return;
    const c = r.n.price || 0;
    if (c) award(st.team, -c, itemLabel(kc, id));
    st.hist.push({ i: st.team, id, c, n: st.n });
    this.told(id);
  },
  told(id) {
    Object.assign(P.st, { shown: id, req: null, asked: true, read: true, prices: false, pg: '', vig: false });
    if (rules().klinik.split) T.set(rules().klinik.solve, false);
    else T.pause();
  },
  free(o) {
    const st = P.st,
      id = 'frei:' + uid();
    if (o.price) award(st.team, -o.price, 'Freie Diagnostik: ' + o.name);
    st.hist.push({
      i: st.team,
      id,
      c: o.price,
      n: st.n,
      free: { name: o.name, state: o.state, text: o.text, media: o.media }
    });
    this.told(id);
  },
  canBuzz(i) {
    const st = P.st;
    return (
      st.ph === 'turn' ||
      (st.ph === 'solve' && st.from === 'turn' && i !== st.by && !st.q.includes(i)) ||
      ((st.ph === 'open' || st.ph === 'stop') && i !== st.team)
    );
  },
  halt() {
    const st = P.st;
    st.left = T.now() / 1000;
    st.ph = 'stop';
    st.n++;
    T.off();
  },
  buzz(i) {
    const st = P.st;
    if (st.ph === 'open' || st.ph === 'stop') return this.solve(i, 'open');
    if (st.ph === 'turn' && i === st.team) return this.solve(i, 'turn');
    if (!st.q.includes(i)) st.q.push(i);
  },
  solve(i, from) {
    const st = P.st;
    Object.assign(st, {
      ph: 'solve',
      by: i,
      from,
      found: [],
      retry: false,
      req: null,
      prices: false,
      pg: '',
      vig: false,
      n: st.n + 1,
      back: from === 'turn' ? T.now() / 1000 : 0
    });
    T.set(rules().klinik.solve);
  },
  pass(wrong) {
    const st = P.st;
    st.shown = null;
    st.req = null;
    if (st.q.length) return this.solve(st.q[0], 'queue');
    if (P.teams.length < 2 || !rules().klinik.others) return this.turn(nextOf(st.team));
    Object.assign(st, { ph: 'open', wrong: !!wrong, n: st.n + 1 });
    T.set(rules().klinik.others);
  },
  timeUp() {
    const st = P.st;
    if (st.ph === 'open') this.turn(nextOf(st.team));
  },
  right() {
    const st = P.st,
      d = this.cur().diagnoses;
    st.found = d.map(x => x.id);
    st.win = st.by;
    st.pend = false;
    award(st.by, rules().klinik.right, 'Diagnose richtig');
    Snd.play('ok');
    this.reveal();
  },
  wrong() {
    const st = P.st;
    award(st.by, -rules().klinik.wrong, 'Diagnose falsch');
    Snd.play('no');
    if (st.pend) {
      st.pend = false;
      return;
    }
    if (st.from === 'turn') {
      st.q = st.q.filter(i => i !== st.by);
      this.pass(true);
    } else this.turn(nextOf(st.team));
  },
  part() {
    const st = P.st;
    st.retry = true;
    st.n++;
    T.set(rules().klinik.solve);
  },
  reveal() {
    P.st.ph = 'solved';
    P.st.shown = null;
    P.st.req = null;
    T.off();
    markDone('klinik', this.cur().id);
  },
  next() {
    const L = this.list();
    markDone('klinik', this.cur().id);
    const n = L.filter(x => doneOf('klinik')[x.id]).length,
      r = L.findIndex(x => !doneOf('klinik')[x.id]);
    if (r < 0) finish('klinik');
    else {
      this.go(r);
      half(n, L.length);
    }
  },
  view() {
    const st = P.st,
      kc = this.cur(),
      L = this.list(),
      v = kc.vignette,
      vm = v.media.filter(m => C.media[m]),
      q0 = st.q[0],
      busy = KBUSY.includes(st.ph),
      base = {
        title: L.length > 1 ? `Klinischer Fall ${st.i + 1}` : this.name,
        bar: barTeams(i => ({
          turn: busy && i === st.team,
          buzz: st.ph === 'solve' && st.by === i,
          tag: busy && q0 === i && st.by !== i ? 'gebuzzert' : ''
        }))
      };
    if (st.ph === 'ready') return { ...base, key: `k${st.i}r`, body: () => vBig(base.title, `${tn(st.team)} beginnt`) };
    if (st.ph === 'vig') return { ...base, key: `k${st.i}v`, body: () => vText(v.text, vm, { sync: 'k', max: 50 }) };
    if (st.ph === 'turn') {
      if (st.vig)
        return {
          ...base,
          sub: 'Fallbeschreibung',
          key: `k${st.i}w`,
          body: () => vText(v.text, vm, { sync: 'k', max: 50 })
        };
      if (st.prices)
        return {
          ...base,
          sub: 'Preisliste, nicht offiziell vom PEC',
          key: `k${st.i}$${st.pg || ''}`,
          body: () => vPrices(kc, st.pg)
        };
      if (st.shown)
        return {
          ...base,
          sub: `${tn(st.team)} ist am Zug`,
          key: `k${st.i}f${st.shown}${st.hist.length}`,
          body: () => vFinding(kc, st.shown)
        };
      return {
        ...base,
        sub: '',
        key: `k${st.i}t${st.team}${T.over ? 'o' : ''}`,
        body: () => vBig(`${teamName(st.team)} ist dran`, T.over ? 'Zeit abgelaufen' : '', 'dran')
      };
    }
    if (st.ph === 'solve')
      return {
        ...base,
        key: `k${st.i}s${st.n}${st.found.length}`,
        body: () =>
          h(
            'div.v-big.team',
            h('h1', tn(st.by)),
            h(
              'p',
              st.retry
                ? st.found.length
                  ? `${st.found.length} von ${kc.diagnoses.length} Diagnosen richtig, einmal ergänzen`
                  : 'Teilweise richtig, einmal ergänzen'
                : st.from === 'queue'
                  ? 'hat gebuzzert und stellt jetzt die Diagnose'
                  : 'stellt die Diagnose'
            ),
            h('div.big-time', { 'data-time': 's' })
          )
      };
    if (st.ph === 'stop') return { ...base, timer: false, key: `k${st.i}h${st.n}`, body: vHalt };
    if (st.ph === 'open')
      return {
        ...base,
        key: `k${st.i}o${st.n}`,
        body: () =>
          h(
            'div.v-big',
            h('h1', 'Möchte ein anderes Team lösen?'),
            h('p', st.wrong ? 'Die Antwort war leider falsch. Jetzt buzzern.' : 'Jetzt buzzern'),
            h('div.big-time', { 'data-time': 's' })
          )
      };
    if (st.ph === 'slides') return slView(base.title);
    return {
      ...base,
      key: `k${st.i}x`,
      body: () =>
        h(
          'div.v-diag',
          h('p.lead', kc.diagnoses.length > 1 ? 'Diagnosen' : 'Diagnose'),
          h(
            'h1',
            kc.diagnoses.map(d => h('div', d.name || '–'))
          ),
          plain(kc.explain) && fit(rich(kc.explain), { max: 34, min: 14 }),
          st.win != null && h('p.win', `Gelöst von ${tn(st.win)}`)
        )
    };
  },
  say() {
    const st = P.st,
      kc = this.cur();
    if (st.ph === 'ready' || st.ph === 'vig') return `${tn(st.team)} beginnt. Anderes Team? Unten anklicken.`;
    if (st.ph === 'turn')
      return st.req
        ? `${dxLabel(kc, st.req)} für ${tn(st.team)}. Der Beamer zeigt den Befund erst nach Bestätigung.`
        : st.read
          ? 'Die Zeit steht, bis der Befund vorgelesen ist.'
          : T.over
            ? `Die Zeit von ${tn(st.team)} ist abgelaufen.`
            : st.asked
              ? `Löst ${tn(st.team)} oder passt das Team?`
              : `${tn(st.team)} ist am Zug. Untersuchung ${S.mirror ? '' : 'rechts '}auswählen.`;
    if (st.ph === 'solve')
      return S.mirror
        ? `${tn(st.by)} nennt die Diagnose. Die Jury prüft sie mit dem Lösungs-PDF.`
        : kc.diagnoses.length > 1
          ? 'Genannte Diagnosen anklicken. Punkte gibt es nur für alle zusammen.'
          : `${tn(st.by)} nennt die Diagnose.`;
    if (st.ph === 'stop') return 'Die Zeit steht. Welches Team war laut Buzzer zuerst?';
    if (st.ph === 'open')
      return (
        (S.buzzMode === 'stopp' ? 'Klick ins Bild, Eingabetaste oder Leertaste zeigt „Stopp“. ' : '') +
        'Wer jetzt buzzert, muss eine Diagnose stellen. Danach ist automatisch das nächste Team dran.'
      );
    return st.ph === 'solved'
      ? st.pend
        ? `Wie ist die Antwort von ${tn(st.by)} zu werten?`
        : st.win != null
          ? `Gelöst von ${tn(st.win)}.`
          : 'Aufgelöst ohne Punkte.'
      : '';
  },
  ctrl() {
    const st = P.st,
      kc = this.cur(),
      r = rules().klinik,
      last = !this.list().some((y, i) => i !== st.i && !doneOf('klinik')[y.id]),
      nx = last ? 'Abschließen' : 'Nächster Fall';
    const rev = {
      l: 'Fall auflösen',
      icon: 'eye',
      on: async () => {
        if (await ask('Fall auflösen?', 'Die Diagnose erscheint für alle auf dem Beamer.', 'Auflösen'))
          act(() => {
            st.by = null;
            this.reveal();
          });
      }
    };
    if (st.ph === 'ready')
      return [
        {
          l: 'Fall vorstellen',
          kind: 'primary',
          on: () =>
            act(() => {
              st.ph = 'vig';
            })
        }
      ];
    if (st.ph === 'vig')
      return [{ l: `${tn(st.team)} beginnt`, kind: 'primary', on: () => act(() => this.turn(st.team)) }];
    if (st.ph === 'turn') {
      const sol = { l: 'Diagnose stellen', key: 'D', on: () => act(() => this.solve(st.team, 'turn')) },
        pass = { l: 'Passen', key: 'P', on: () => act(() => this.pass()) },
        free = { l: 'Freie Diagnostik', icon: 'search', key: 'G', on: () => freeDlg() };
      if (st.req) {
        const it = findItem(kc, st.req).n;
        return [
          { l: 'Befund zeigen', pts: -(it.price || 0), kind: 'primary', on: () => act(() => this.request(st.req)) },
          {
            l: 'Auswahl aufheben',
            icon: 'x',
            on: () =>
              act(() => {
                st.req = null;
              })
          }
        ];
      }
      if (st.read)
        return [
          {
            l: 'Vorgelesen, Zeit läuft weiter',
            kind: 'primary',
            on: () =>
              act(() => {
                st.read = false;
                T.start();
              })
          },
          sol,
          pass,
          free
        ];
      return [
        { ...pass, l: T.over || st.asked ? 'Passen, weiter' : 'Passen', kind: T.over || st.asked ? 'primary' : '' },
        sol,
        st.shown && {
          l: 'Befund ausblenden',
          icon: 'eye-off',
          on: () =>
            act(() => {
              st.shown = null;
            })
        },
        {
          l: st.prices ? 'Preisliste ausblenden' : 'Preisliste zeigen',
          key: 'L',
          icon: st.prices ? 'eye-off' : 'coins',
          on: () =>
            act(() => {
              Object.assign(st, { prices: !st.prices, pg: '', vig: false, shown: null });
            })
        },
        {
          l: st.vig ? 'Fallbeschreibung ausblenden' : 'Fallbeschreibung zeigen',
          key: 'B',
          icon: st.vig ? 'eye-off' : 'file-text',
          on: () =>
            act(() => {
              Object.assign(st, { vig: !st.vig, prices: false, pg: '', shown: null });
            })
        },
        free,
        rev
      ];
    }
    const rw = [
      { l: 'Richtig', pts: r.right, kind: 'good', key: 'R', on: () => act(() => this.right()) },
      { l: 'Falsch', pts: -r.wrong, kind: 'bad', key: 'F', on: () => act(() => this.wrong()) }
    ];
    if (st.ph === 'solve')
      return [
        ...rw,
        (S.mirror || kc.diagnoses.length > 1) &&
          !st.retry && {
            l: 'Teilweise, einmal ergänzen',
            dis: !S.mirror && (!st.found.length || st.found.length >= kc.diagnoses.length),
            on: () => act(() => this.part())
          },
        S.mirror && {
          l: 'Auflösen, dann werten',
          icon: 'eye',
          on: () =>
            act(() => {
              st.pend = true;
              this.reveal();
            })
        },
        {
          l: 'Abbrechen',
          icon: 'undo-2',
          on: () =>
            act(() => {
              if (st.from === 'turn') {
                st.ph = 'turn';
                T.set(st.back || 1, false);
                st.read = true;
              } else this.turn(nextOf(st.team));
            })
        }
      ];
    if (st.ph === 'open') {
      const nxt = {
        l: `Weiter mit ${tn(nextOf(st.team))}`,
        icon: 'skip-forward',
        on: () => act(() => this.turn(nextOf(st.team)))
      };
      return S.buzzMode === 'stopp'
        ? [{ l: 'Stopp', kind: 'primary', icon: 'hand', on: halt }, nxt, rev]
        : [{ ...nxt, icon: null, kind: 'primary' }, rev];
    }
    if (st.ph === 'stop')
      return [
        ...pickTeams(i => this.canBuzz(i)),
        {
          l: 'Fehlalarm, weiter warten',
          icon: 'undo-2',
          on: () =>
            act(() => {
              st.ph = 'open';
              st.n++;
              T.set(Math.max(1, st.left));
            })
        }
      ];
    if (st.ph === 'solved')
      return st.pend
        ? rw
        : slHas(kc)
          ? [
              {
                l: `Erklärung zeigen (${pl(kc.slides.length, 'Folie', 'Folien')})`,
                kind: 'primary',
                on: () => act(slStart)
              },
              { l: nx, icon: 'skip-forward', on: () => act(() => this.next()) }
            ]
          : [{ l: nx, kind: 'primary', on: () => act(() => this.next()) }];
    return slCtrl(nx, () => act(() => this.next()));
  }
};
/* Preisliste für den Beamer: links die Basis mit Preisen, rechts Kacheln. Einzelheiten zeigt erst ein Klick auf die Kachel. */
const leafs = n => {
  const a = [];
  walkTree(n.k || [], x => {
    if (!x.k) a.push(x);
  });
  return a;
};
const priceSpan = n => {
  const a = leafs(n).map(x => x.price || 0);
  if (!a.length) return '';
  const lo = Math.min(...a),
    hi = Math.max(...a);
  return lo === hi ? nf(lo) : `${nf(lo)}\u2013${nf(hi)}`;
};
function priceGroups(kc) {
  const out = [],
    top = kc.tree.filter(n => !n.k),
    add = g => {
      const l = leafs(g),
        sub = g.k.filter(x => x.k),
        own = g.k.filter(x => !x.k);
      if (!l.length) return;
      if (l.length > 50 && sub.length > 1) {
        if (own.length) out.push({ id: g.id + '_', label: g.label, k: own });
        sub.forEach(add);
      } else out.push(g);
    };
  if (top.length) out.push({ id: '_', label: 'Allgemein', k: top });
  kc.tree.filter(n => n.k).forEach(add);
  return out;
}
const GIC = {
  g_basis: 'clipboard-list',
  g_kreis: 'activity',
  g_ekg: 'activity',
  g_fach: 'eye',
  g_sinne: 'eye',
  g_funktion: 'wind',
  g_neuro: 'brain',
  g_blutlab: 'droplets',
  g_blut: 'droplets',
  g_labor: 'test-tubes',
  g_horm: 'flask-conical',
  g_hormone: 'flask-conical',
  g_tumor: 'ribbon',
  g_tox: 'skull',
  g_immun: 'shield',
  g_infekt: 'bug',
  g_sero: 'bug',
  g_mikro: 'microscope',
  g_ustuhl: 'beaker',
  g_urin: 'beaker',
  g_stuhl: 'worm',
  g_roe: 'bone',
  g_sono: 'audio-waveform',
  g_ct: 'scan',
  g_mrt: 'magnet',
  g_angio: 'heart-pulse',
  g_szinti: 'radiation',
  g_endo: 'pipette',
  g_punktion: 'syringe',
  g_sonst: 'dna',
  _: 'clipboard-list'
};
/* Inhalt einer Kachel: Liste und Nachsatz. Die Bühne kürzt die Liste, bis sie passt (refit). */
const tileText = g => {
  const sub = g.k.filter(x => x.k),
    km = sub.length && sub.every(x => /KM/.test(x.label)),
    own = g.k.filter(x => !x.k).map(x => x.label);
  return km
    ? [sub[0].k.map(x => x.label), ', ohne oder mit Kontrastmittel']
    : [[...sub.map(x => x.label.replace(/^Serologie: |, Übrige$/g, '')), ...own], ''];
};
const pickItem = id => {
  const st = P && P.st;
  if (!st || st.m !== 'klinik' || st.ph !== 'turn') return toast('Gerade ist kein Team mit Diagnostik an der Reihe.');
  if (st.read) T.start();
  act(() => {
    st.req = st.req === id ? null : id;
    st.read = false;
  });
};
/* Abschnitte [Titel, Zeilen] auf Spalten verteilen: Kurze bleiben ganz, und weder eine Überschrift noch eine Zeile steht allein. */
function spreadCols(S, cols) {
  const per = [0, 44, 38, 27, 21][cols],
    w = x => 0.3 + 0.7 * Math.ceil(x.label.length / per),
    hd = t => (t ? 1.4 : 0),
    all = ([t, L]) => L.reduce((a, x) => a + w(x), hd(t)),
    tot = S.reduce((a, s) => a + all(s), 0),
    whole = (tot / cols) * 1.4;
  const fill = H => {
    const C = [[]];
    let u = 0;
    const next = () => {
      C.push([]);
      u = 0;
    };
    for (const s of S) {
      const [t, L] = s,
        f = all(s);
      if (u) u += 0.5;
      if (u && u + f > H && (f <= whole || u + hd(t) + 2 > H)) next();
      if (u + f <= H) {
        C[C.length - 1].push(s);
        u += f;
        continue;
      }
      if (f <= whole && t) return null;
      let part = [t, []];
      C[C.length - 1].push(part);
      u += hd(t);
      for (const x of L) {
        if (part[1].length && u + w(x) > H) {
          if (part[1].length < 2) return null;
          next();
          part = ['', []];
          C[C.length - 1].push(part);
        }
        part[1].push(x);
        u += w(x);
      }
      if (part[1].length < 2) return null;
    }
    return C;
  };
  for (let H = tot / cols + 0.01; H < tot + 9; H += 0.25) {
    const C = fill(H);
    if (C && C.length <= cols) return C;
  }
  return [S];
}
function vPrices(kc, pg) {
  const G = priceGroups(kc),
    g = pg && G.find(x => x.id === pg),
    row = (n, b) =>
      h(
        b ? 'button.pr' : 'div.pr',
        b ? { type: 'button', tabindex: -1, onclick: () => pickItem(n.id) } : {},
        h('span', soft(n.label)),
        h('b', nf(n.price || 0))
      ),
    go = id =>
      act(() => {
        P.st.pg = id;
      });
  if (g) {
    const sub = g.k.filter(x => x.k),
      own = g.k.filter(x => !x.k),
      S = [own.length && ['', own], ...sub.map(x => [x.label, leafs(x)])].filter(Boolean),
      n = leafs(g).length + sub.length * 1.6,
      even = !own.length && sub.length > 1 && sub.length < 5 && S.every(x => x[1].length < 14),
      cols = even ? sub.length : n <= 8 ? 1 : n <= 22 ? 2 : n <= 42 ? 3 : 4;
    return h(
      'div.v-pl',
      h(
        'div.pl-top',
        h('h1', g.label),
        h('p', `${priceSpan(g)} Punkte`),
        h('button', { type: 'button', tabindex: -1, onclick: () => go('') }, ic('chevron-left', 26), 'Übersicht')
      ),
      fit(
        h(
          'div.prices',
          { class: 'c' + cols, style: { gridTemplateColumns: `repeat(${cols},minmax(0,1fr))` } },
          (even ? S.map(x => [x]) : spreadCols(S, cols)).map(c =>
            h(
              'div',
              c.map(([t, L]) =>
                h(
                  'section',
                  t && h('h3', t),
                  L.map(x => row(x, true))
                )
              )
            )
          )
        ),
        { max: [0, 36, 33, 31, 31][cols], min: 11 }
      )
    );
  }
  const small = [],
    big = [];
  let u = 0;
  for (const x of G) {
    const n = x.k.length;
    if (!x.k.some(y => y.k) && n <= 7 && u + n + 2 <= 19) {
      small.push(x);
      u += n + 2;
    } else big.push(x);
  }
  const head = x =>
    h(
      'div.pl-h',
      ic(GIC[x.id.replace(/_$/, '')] || GIC[x.id] || 'stethoscope', 30),
      h('span', soft(x.label)),
      h('b', priceSpan(x))
    );
  return h(
    'div.v-pl.ov',
    h(
      'div.pl-ov',
      { class: small.length ? '' : 'nol' },
      small.length
        ? h(
            'div.pl-l',
            small.map(x =>
              h(
                'div.pl-c',
                { style: { flex: `${x.k.length + 2} 1 0` } },
                h('div.pl-h', ic(GIC[x.id] || 'stethoscope', 30), h('span', soft(x.label))),
                x.k.map(y => row(y))
              )
            )
          )
        : null,
      h(
        'div.pl-r',
        big.map(x =>
          h(
            'button.pl-c.go',
            { type: 'button', tabindex: -1, onclick: () => go(x.id) },
            head(x),
            (([l, e]) => h('div.pl-t', { 'data-l': JSON.stringify(l), 'data-e': e }, l.join(', ') + e))(tileText(x))
          )
        )
      )
    )
  );
}
/* Zwischenstand und Übersicht */
function rankView() {
  const r = P.rank,
    a = P.teams
      .map((t, i) => ({ ...t, i, rank: P.teams.filter(x => x.score > t.score).length + 1 }))
      .sort((x, y) => x.rank - y.rank || x.i - y.i);
  return {
    key: 'rank' + JSON.stringify([r, P.teams]),
    title: 'Paul-Ehrlich-Contest',
    bar: null,
    timer: false,
    body: () =>
      h(
        'div.v-rank',
        h('h1', r.title),
        r.sub && h('p.sub', r.sub),
        h(
          'table.wide',
          h(
            'tbody',
            a.map(t =>
              h(
                'tr',
                { class: t.rank === 1 ? 'first' : '' },
                h('td', t.rank + '.'),
                h('td', t.name),
                h('td', pts(t.score))
              )
            )
          )
        )
      )
  };
}
const homeTitle = () => (C && C.meta.title) || 'Training';
function menuView() {
  return {
    home: true,
    scene: 'menu',
    key: 'menu' + JSON.stringify([P.done, Object.keys(P.park), S.mirror, seasonNow()]),
    title: 'Paul-Ehrlich-Contest',
    sub: 'Privates Projekt, nicht offiziell vom PEC',
    timer: false,
    bar: S.scoreMode === 'dauerhaft' ? barTeams() : null,
    body: () =>
      h(
        'div.v-menu',
        { class: seasonNow() ? 'sc' : '' },
        h('h1', homeTitle()),
        h(
          'div.modes',
          MODES.map(m => {
            const n = modeCount(C, m.id),
              d = n && modeDone(m.id);
            return h(
              'button.mode',
              {
                type: 'button',
                tabindex: -1,
                class: !n ? 'none' : d ? 'done' : '',
                disabled: !n,
                onclick: () => n && startMode(m.id)
              },
              h('span.tile', ic(MODEIC[m.id], 46)),
              h('b', m.name.replace('Differentiald', 'Differential\u00add')),
              h('span', !n ? modeInfo(C, m.id) : d ? 'gespielt' : P.park[m.id] ? 'unterbrochen' : modeInfo(C, m.id))
            );
          })
        )
      )
  };
}
function curView() {
  if (!P)
    return {
      scene: true,
      key: 'idle',
      title: '',
      timer: false,
      bar: null,
      body: () => vBig('Paul-Ehrlich-Contest', 'Es geht gleich los', 'idle')
    };
  const v = P.rank ? rankView() : P.st ? MODE[P.st.m].view() : menuView();
  return { ...v, blank: P.blank };
}
function paintStages() {
  if (!stages.size) return;
  const v = curView();
  for (const s of stages) {
    s.paint(v);
    if (v.after) v.after(s);
  }
  if (Zoom.key !== v.key) Zoom.k = 1;
  paintZoom();
}
function paint() {
  paintStages();
  if (typeof paintGM === 'function') paintGM();
  paintTimes();
}
const saveSession = debounce(() => {
  if (P) DB.set('play', { P, t: [T.total, T.now()], when: Date.now(), title: C.meta.title, name: F.name });
}, 400);
