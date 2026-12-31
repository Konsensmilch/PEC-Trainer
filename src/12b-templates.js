/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Vorlagen: fertige Beispiele zum Überschreiben. Die Bilder stecken in ASSETS und werden erst bei Benutzung in den Fall kopiert. */
const b64blob = (s, type) => {
  const b = atob(s),
    a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return new Blob([a], { type });
};
function useAsset(k) {
  const a = ASSETS[k],
    id = 'a_' + k;
  if (!a) return '';
  if (!C.media[id])
    C.media[id] = {
      name: a.title,
      type: 'image/jpeg',
      w: a.w,
      h: a.h,
      title: a.title,
      author: a.author,
      license: a.license,
      source: a.source,
      changes: a.changes || ''
    };
  if (!Med.has(id)) putMedia(id, b64blob(a.d, 'image/jpeg'));
  return id;
}
/* Kurzschreibweisen für Folien */
const SL = {
  tx: (x, y, w, h2, html, o = {}) => ({ id: uid(), t: 'text', x, y, w, h: h2, r: 0, html, size: 36, ...o }),
  ti: (html, w = 1420) => ({
    id: uid(),
    t: 'text',
    x: 90,
    y: 50,
    w,
    h: 96,
    r: 0,
    html,
    size: 60,
    font: 'serif',
    color: 'acc',
    va: 'middle'
  }),
  im: (m, x, y, w, h2, o = {}) => ({
    id: uid(),
    t: 'image',
    x,
    y,
    w,
    h: h2,
    r: 0,
    media: m,
    fit: 'contain',
    alt: '',
    ...o
  }),
  tb: (x, y, w, h2, rows, o = {}) => ({
    id: uid(),
    t: 'table',
    x,
    y,
    w,
    h: h2,
    r: 0,
    rows,
    head: true,
    size: 32,
    ...o
  }),
  sh: (kind, x, y, w, h2, o = {}) => ({
    id: uid(),
    t: 'shape',
    kind,
    x,
    y,
    w,
    h: h2,
    r: 0,
    stroke: 'acc',
    fill: '',
    sw: 4,
    ...o
  }),
  sl: (els, note = '') => ({ id: uid(), bg: 'auto', note, els }),
  ul: a => '<ul>' + a.map(x => `<li>${x}</li>`).join('') + '</ul>'
};
const normalFinding = n => ({
  state: 'normal',
  text: NORMALTEXT[n.id] || '',
  media: n.img ? [useAsset(n.img)].filter(Boolean) : []
});
const TPL = {
  blick() {
    const { tx, ti, im, tb, sh, sl, ul } = SL,
      em = useAsset('t_em'),
      ma = useAsset('t_malaria'),
      me = useAsset('t_melanom');
    C.modes.blick.items.push(
      {
        id: uid(),
        media: [em],
        question: '',
        solution: 'Erythema migrans',
        accept: 'Lyme-Borreliose im Frühstadium, Wanderröte',
        text: 'Ringförmige, zentral abblassende Rötung um einen Zeckenstich',
        note: 'Beispiel: Eigene Hinweise für die Spielleitung stehen nur hier und nie auf dem Beamer.',
        slides: [
          sl(
            [
              ti('Erythema migrans'),
              tx(
                90,
                180,
                760,
                600,
                ul([
                  'Rötung, die sich vom Zeckenstich aus <b>ringförmig</b> ausbreitet',
                  'Beginn meist 3 bis 30 Tage nach dem Stich',
                  '<b>Klinische Diagnose</b>, eine Serologie ist dafür nicht nötig',
                  'Therapie: <b>Doxycyclin</b>, bei jüngeren Kindern und in der Schwangerschaft Amoxicillin'
                ]),
                { size: 38 }
              ),
              im(em, 930, 170, 580, 640),
              sh('arrow', 870, 560, 180, 90, { stroke: '#f2b705', sw: 9, flipY: true, step: 1 }),
              tx(560, 700, 330, 60, 'Randsaum', { size: 32, align: 'right', bold: true, step: 1 })
            ],
            'Der gelbe Pfeil erscheint erst beim zweiten Klick.'
          )
        ]
      },
      {
        id: uid(),
        media: [ma],
        question: 'Welche Krankheit und welcher Erreger?',
        solution: 'Malaria tropica',
        accept: 'Plasmodium falciparum, Gametozyten',
        text: 'Halbmondförmige Gametozyten von Plasmodium falciparum im Blutausstrich',
        note: '',
        slides: [
          sl([
            ti('Formen der Malaria'),
            tb(
              90,
              180,
              1420,
              400,
              [
                ['Form', 'Erreger', 'Fieber'],
                ['<b>Malaria tropica</b>', 'Plasmodium falciparum', 'unregelmäßig'],
                ['Malaria tertiana', 'P. vivax, P. ovale', 'alle 48 Stunden'],
                ['Malaria quartana', 'P. malariae', 'alle 72 Stunden']
              ],
              { size: 36 }
            ),
            tx(
              90,
              640,
              1420,
              150,
              'Fieber nach einem Aufenthalt in den Tropen ist bis zum Beweis des Gegenteils eine Malaria und ein <b>Notfall</b>.',
              { size: 38, bg: 'soft', va: 'middle' }
            )
          ])
        ]
      },
      {
        id: uid(),
        media: [me],
        question: '',
        solution: 'Malignes Melanom',
        accept: 'Melanom, schwarzer Hautkrebs',
        text: 'Asymmetrisch, unscharf begrenzt und mehrfarbig',
        note: '',
        slides: [
          sl([
            ti('ABCDE-Regel'),
            tb(
              90,
              180,
              800,
              520,
              [
                ['A', 'Asymmetrie'],
                ['B', 'Begrenzung unregelmäßig'],
                ['C', 'Colorit mehrfarbig'],
                ['D', 'Durchmesser über 5 mm'],
                ['E', 'Entwicklung, Erhabenheit']
              ],
              { head: false, size: 40, cols: [120, 680] }
            ),
            im(me, 950, 180, 560, 400),
            tx(
              90,
              740,
              1420,
              80,
              'Wichtigster Faktor für die Prognose des Primärtumors: <b>Tumordicke nach Breslow</b>',
              { size: 36, step: 1 }
            )
          ])
        ]
      }
    );
  },
  dd() {
    const { tx, ti, tb, sl, ul } = SL,
      a = useAsset('t_dvt'),
      b = useAsset('t_lae_ekg'),
      c = useAsset('t_lae_ct');
    C.modes.dd.sets.push({
      id: uid(),
      title: 'Plötzliche Luftnot',
      intro:
        'Ein 58-jähriger Mann kommt mit plötzlich aufgetretener Luftnot und atemabhängigen Brustschmerzen in die Notaufnahme.',
      images: [
        {
          id: uid(),
          media: a,
          finding: 'Einseitige Schwellung und Rötung des rechten Beins, Verdacht auf tiefe Beinvenenthrombose'
        },
        { id: uid(), media: b, finding: 'Tachykardie und Rechtsschenkelblock als Zeichen der Rechtsherzbelastung' },
        {
          id: uid(),
          media: c,
          finding: 'CT-Angiographie: Thrombus auf der Teilung des Truncus pulmonalis (Sattelembolus)'
        }
      ],
      vd: 'Akute Lungenarterienembolie bei tiefer Beinvenenthrombose rechts',
      dd: ul([
        'Akutes Koronarsyndrom',
        'Aortendissektion',
        'Pneumothorax',
        'Pneumonie, Pleuritis',
        'Perikarderguss, Perikardtamponade'
      ]),
      diag: ul([
        'Klinische Wahrscheinlichkeit (Wells- oder Genfer Score)',
        'D-Dimere bei niedriger oder mittlerer Wahrscheinlichkeit',
        'CT-Angiographie der Lungenarterien',
        'Echokardiographie, Troponin, NT-proBNP',
        'Kompressionssonographie der Beinvenen'
      ]),
      th: ul([
        'Sauerstoff, Überwachung',
        'Sofortige Antikoagulation',
        'Bei Kreislaufinstabilität systemische Thrombolyse',
        'Danach orale Antikoagulation für mindestens 3 Monate'
      ]),
      note: '',
      slides: [
        sl([
          ti('Risiko bei Lungenarterienembolie'),
          tb(
            90,
            180,
            1420,
            470,
            [
              ['Risiko', 'Kreislauf instabil', 'PESI III–V oder sPESI ≥ 1', 'Rechtsherzbelastung', 'Troponin erhöht'],
              ['<b>Hoch</b>', 'ja', '(ja)', 'ja', '(ja)'],
              ['<b>Intermediär-hoch</b>', 'nein', 'ja', 'ja', 'ja'],
              ['<b>Intermediär-niedrig</b>', 'nein', 'ja', 'höchstens eines von beiden', ''],
              ['<b>Niedrig</b>', 'nein', 'nein', 'nein', 'nein']
            ],
            { size: 30 }
          ),
          tx(
            90,
            700,
            1420,
            110,
            'Nur bei <b>hohem Risiko</b> sofort systemische Thrombolyse. Einteilung nach der ESC-Leitlinie 2019.',
            { size: 36, bg: 'soft', va: 'middle' }
          )
        ])
      ]
    });
  },
  mc(full) {
    const ex = [
      [
        'Welcher Nerv innerviert den M. deltoideus?',
        ['N. radialis', 'N. axillaris', 'N. musculocutaneus', 'N. suprascapularis', 'N. thoracodorsalis'],
        1,
        'Der N. axillaris (C5, C6) zieht durch die laterale Achsellücke und versorgt M. deltoideus und M. teres minor.'
      ],
      [
        'Welches Hormon senkt den Blutzuckerspiegel?',
        ['Glukagon', 'Adrenalin', 'Cortisol', 'Insulin', 'Somatotropin'],
        3,
        'Insulin fördert die Glukoseaufnahme in Muskel und Fettgewebe und hemmt die Glukoneogenese in der Leber.'
      ],
      [
        'Welcher Erreger ist am häufigsten mit einem Ulcus duodeni assoziiert?',
        [
          'Escherichia coli',
          'Helicobacter pylori',
          'Campylobacter jejuni',
          'Staphylococcus aureus',
          'Clostridioides difficile'
        ],
        1,
        'Helicobacter pylori ist die häufigste Ursache, an zweiter Stelle stehen nichtsteroidale Antirheumatika.'
      ],
      [
        'Wo liegt der McBurney-Punkt?',
        [
          'Am Übergang vom äußeren zum mittleren Drittel der Linie von der rechten Spina iliaca anterior superior zum Nabel',
          'Am Übergang vom rechten zum mittleren Drittel der Linie zwischen beiden Spinae iliacae anteriores superiores',
          'Direkt unterhalb des Nabels',
          'Am rechten Rippenbogen in der Medioklavikularlinie',
          'Oberhalb der Symphyse in der Mittellinie'
        ],
        0,
        'Druckschmerz am McBurney-Punkt spricht für eine Appendizitis. Antwort B beschreibt den Lanz-Punkt.'
      ],
      [
        'Welche Impfung wird im Säuglingsalter als Schluckimpfung gegeben?',
        ['Masern', 'Varizellen', 'Rotaviren', 'Pneumokokken', 'Hepatitis B'],
        2,
        'Die STIKO empfiehlt die Rotavirus-Impfung ab dem Alter von 6 Wochen.'
      ]
    ];
    for (let i = 0; i < 5; i++)
      C.modes.mc.columns.push({
        title: `${i + 1}. Studienjahr`,
        q: [20, 40, 60, 80, 100].map((value, j) => {
          const e = !j && ex[i];
          return {
            id: uid(),
            value,
            text: e ? e[0] : '',
            media: [],
            options: e ? e[1].slice() : ['', '', '', '', ''],
            correct: e ? e[2] : -1,
            expl: e ? e[3] : '',
            note: '',
            slides: []
          };
        })
      });
  },
  klinik(blank) {
    const { tx, ti, tb, sl, ul } = SL,
      tree = catalogTree(),
      findings = {};
    walkTree(tree, n => {
      if (!n.k) findings[n.id] = blank ? { state: 'leer', text: '', media: [] } : normalFinding(n);
    });
    const kc = {
      id: uid(),
      patient: { name: 'Frau M. Muster', age: '45', sex: 'w' },
      vignette: {
        text: 'Die 45-jährige Frau M. Muster kommt mit … in die Notaufnahme. Die Beschwerden bestehen seit …\n\nVorerkrankungen: …\nMedikamente: …',
        media: []
      },
      diagnoses: [{ id: uid(), name: '', accept: '' }],
      explain: '',
      note: '',
      tree,
      params: catalogParams('w'),
      findings,
      slides: [
        sl([
          ti('Name der Diagnose'),
          tx(
            90,
            180,
            1420,
            600,
            ul([
              'Definition in einem Satz',
              'Wie häufig, wer erkrankt?',
              'Leitsymptome',
              'Warum war dieser Fall so gelagert?'
            ]),
            { size: 42 }
          )
        ]),
        sl([
          ti('Wegweisende Befunde'),
          tb(
            90,
            180,
            1420,
            420,
            [
              ['Untersuchung', 'Befund', 'Bedeutung'],
              ['', '', ''],
              ['', '', ''],
              ['', '', '']
            ],
            { size: 34 }
          )
        ]),
        sl([ti('Therapie'), tx(90, 180, 1420, 600, ul(['Akut', 'Langfristig', 'Woran denken?']), { size: 42 })])
      ]
    };
    C.modes.klinik.cases.push(kc);
    return kc;
  }
};
const TEMPLATES = [
  ['voll', 'Kompletter Fall', 'Alle vier Spielmodi mit Beispielen zum Überschreiben'],
  [
    'klinik',
    'Klinischer Fall',
    'Jede Untersuchung steht auf Normalbefund, teils mit Bild. Du änderst nur, was auffällig ist.'
  ],
  ['blick', 'Blickdiagnosen', '3 Beispiele mit Erklärung und Folie'],
  ['dd', 'Differentialdiagnosen', '1 Beispiel mit 3 Bildern, Lösungen für alle Phasen und Folie'],
  ['mc', 'Multiple-Choice-Fragen', 'Tafel mit 5 Studienjahren zu je 5 Fragen, die erste Reihe ist ausgefüllt'],
  ['leer', 'Leerer Fall', 'Ohne Beispiele']
];
async function newFromTemplate(kind) {
  newFile(emptyCase());
  Object.assign(C.meta, { ...(S.profile || {}), created: new Date().toISOString(), title: '' });
  const logo = await DB.get('logo');
  if (logo && logo.blob) {
    const id = 'm' + uid();
    C.media[id] = logo.meta;
    putMedia(id, logo.blob);
    C.meta.logo = id;
  }
  for (const k of ['blick', 'dd', 'mc', 'klinik']) if (kind === 'voll' || kind === k) TPL[k]();
  normalizeCase(C);
  return C;
}
async function newCaseDlg() {
  if (!(await okLeave())) return;
  let k = 'voll';
  const body = h(
    'div.tpls',
    { role: 'radiogroup', 'aria-label': 'Vorlage' },
    TEMPLATES.map(([id, t, d]) =>
      h(
        'label.tpl',
        h('input', {
          type: 'radio',
          name: 'tpl',
          value: id,
          checked: id === k,
          onchange: () => {
            k = id;
          }
        }),
        h('span', h('b', t), h('small', d))
      )
    )
  );
  const r = await dlg({
    title: 'Vorlage wählen',
    body,
    actions: [
      ['Abbrechen', null],
      ['Fall anlegen', true, 'primary']
    ]
  });
  if (!r) return;
  await clearDraft();
  await newFromTemplate(k);
  if (k === 'leer') F.dirty = false;
  openEditor({ blick: 'blick', dd: 'dd', mc: 'mc', klinik: 'klinik' }[k]);
}
