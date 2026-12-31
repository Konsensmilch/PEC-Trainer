/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Vorlagen zum Ausdrucken, auch ohne geöffneten Fall */
const DOCO = { n: 4, teams: 0 };
const DOCS = [
  [
    'blatt',
    'Antwortbogen',
    'Differentialdiagnosen, einmal je Team',
    'file-text',
    'Differentialdiagnosen \u2013 Antwortbogen',
    () => ddBlatt({ n: DOCO.n, pts: RULES.dd.pts, m: DOCM })
  ],
  [
    'jury',
    'Jurybogen',
    'Differentialdiagnosen, Punkte und Plätze aller Teams',
    'list-checks',
    'Differentialdiagnosen \u2013 Jurybogen',
    () =>
      ddJury({
        n: DOCO.n,
        pts: RULES.dd.pts,
        ranks: RULES.dd.ranks,
        teams: Array(DOCO.teams || S.nTeams).fill(''),
        m: DOCM
      })
  ],
  [
    'preise',
    'Preisliste Diagnostik',
    'Klinischer Fall, alle Untersuchungen der Standardliste mit Kosten',
    'receipt-text',
    'Klinischer Fall \u2013 Preisliste Diagnostik',
    () => priceDoc(catalogTree(), DOCM)
  ]
];
const DOCM = { t: 'Vorbereitung auf den Paul-Ehrlich-Contest', a: '' };
function docsDialog() {
  const doc = ([id, t, s, icon, title, mk]) =>
    h(
      'div.docr',
      h('span.tile', ic(icon, 24)),
      h('div', h('b', t), h('small', s)),
      h(
        'div.row',
        btn('Drucken', {
          icon: 'printer',
          small: true,
          title: 'In einem neuen Tab öffnen und dort drucken',
          onclick: () => makePdf(title, mk, true)
        }),
        btn('PDF speichern', { icon: 'download', small: true, onclick: () => makePdf(title, mk) })
      )
    );
  return dlg({
    title: 'Dokumente',
    wide: true,
    cls: 'docsd',
    actions: [['Schließen', null]],
    body: h(
      'div.docs',
      DOCS.map(doc),
      h(
        'div.row.wrap',
        h('span.lbl', 'Bilder je Patient'),
        seg(
          String(DOCO.n),
          [
            ['3', '3'],
            ['4', '4']
          ],
          v => {
            DOCO.n = +v;
          },
          'Bilder je Patient'
        ),
        h('span.lbl', 'Teams auf dem Jurybogen'),
        seg(
          String(DOCO.teams || S.nTeams),
          [2, 3, 4, 5, 6].map(n => [String(n), String(n)]),
          v => {
            DOCO.teams = +v;
          },
          'Teams auf dem Jurybogen'
        )
      ),
      h(
        'p.hint',
        'Diese Vorlagen sind leer und gelten für jeden Fall. Bögen mit den Lösungen und die Preisliste eines bestimmten Falls gibt es im Editor über „PDF“.'
      )
    )
  });
}
