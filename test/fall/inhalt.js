/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT AND CC-BY-4.0 */
/* Inhalt des Testfalls. Der Code steht unter der MIT-Lizenz, die medizinischen Texte stehen unter CC BY 4.0.
   Gebaut wird der Fall mit „npm run testfall“. */
/* Läuft in der App-Seite. X = {id: {type, w, h, title, author, license, source, changes, name, d(base64), dur}} */
async function buildTestCase(X) {
  await newFromTemplate('voll');
  const M = C.modes,
    { tx, ti, im, tb, sh, sl, ul } = SL;
  const use = k => {
    const a = X[k],
      id = 'a_' + k;
    if (!C.media[id]) {
      C.media[id] = {
        name: a.name || a.title,
        type: a.type || 'image/jpeg',
        w: a.w,
        h: a.h,
        title: a.title || '',
        author: a.author || '',
        license: a.license || '',
        source: a.source || '',
        changes: a.changes || ''
      };
      if (a.dur) C.media[id].dur = a.dur;
      putMedia(id, b64blob(a.d, a.type || 'image/jpeg'));
    }
    return id;
  };
  Object.assign(C.meta, {
    title: 'Testfall 1',
    author: 'Alexander Fischer mit Claude Opus 5.6 (Max)',
    role: '9. Semester',
    org: 'Universität zu Lübeck',
    info: 'Alle Inhalte in dieser Testdatei dienen nur zur Prüfung aller Funktionen und sind KI-generiert bzw. von einer KI aus dem Internet heruntergeladen und ausgewertet, ohne weitere menschliche Kontrolle, und nicht fachlich gegengelesen und dienen nicht als Behandlungsempfehlung',
    logo: use('logo')
  });

  /* Blickdiagnosen: 3 aus der Vorlage, 5 weitere */
  const B = (media, solution, accept, text, question = '', slides = [], note = '') =>
    M.blick.items.push({ id: uid(), media: media.map(use), question, solution, accept, text, note, slides });
  B(
    ['t_ptx'],
    'Pneumothorax links',
    'Spannungspneumothorax links',
    'Links fehlt außen die Lungenzeichnung, die Lunge ist zum Hilus kollabiert und das Mediastinum weicht nach rechts ab.'
  );
  B(
    ['t_epi'],
    'Epiduralhämatom links',
    'Epidurales Hämatom, epidurale Blutung',
    'Bikonvexe, hyperdense Raumforderung direkt unter der Kalotte'
  );
  B(
    ['t_colles_foto', 't_colles_roe'],
    'Distale Radiusfraktur (Colles-Fraktur)',
    'Colles-Fraktur, Radiusfraktur loco typico',
    'Extensionsfraktur nach Sturz auf die gestreckte Hand, typische Fourchette-Stellung',
    'Zwei Bilder, eine Diagnose',
    [
      sl([
        ti('Colles oder Smith?'),
        tb(
          90,
          180,
          1420,
          330,
          [
            ['', 'Colles', 'Smith'],
            ['Sturz auf', 'gestreckte Hand', 'gebeugte Hand'],
            ['Distales Fragment', 'nach dorsal verschoben', 'nach palmar verschoben'],
            ['Häufigkeit', 'etwa 90 %', 'selten']
          ],
          { size: 36 }
        ),
        im(use('t_colles_roe'), 90, 560, 420, 290),
        tx(
          560,
          600,
          950,
          200,
          'Immer Durchblutung, Motorik und Sensibilität prüfen, besonders den <b>N. medianus</b>.',
          { size: 38, va: 'middle' }
        )
      ])
    ]
  );
  B(
    ['t_t21'],
    'Trisomie 21',
    'Down-Syndrom, 47,XY,+21',
    'Drei Chromosomen 21, sonst regelrechter männlicher Chromosomensatz',
    'Welche Diagnose zeigt dieses Karyogramm?'
  );
  B(
    ['t_zoster'],
    'Herpes zoster',
    'Gürtelrose, Zoster thoracicus',
    'Gruppierte Bläschen auf gerötetem Grund, streng einseitig in einem Dermatom'
  );

  /* Multiple Choice: erste Reihe aus der Vorlage */
  const Q = (c, r, text, options, correct, expl, media = [], slides = []) =>
    Object.assign(M.mc.columns[c].q[r], { text, options, correct, expl, media: media.map(use), slides });
  Q(
    0,
    1,
    'Welcher Handwurzelknochen bricht am häufigsten?',
    ['Os lunatum', 'Os triquetrum', 'Os scaphoideum', 'Os capitatum', 'Os hamatum'],
    2,
    'Das Os scaphoideum wird von distal durchblutet. Bei Frakturen im proximalen Drittel drohen deshalb Pseudarthrose und Nekrose.'
  );
  Q(
    0,
    2,
    'In einer Pufferlösung liegen eine schwache Säure und ihre konjugierte Base in gleicher Konzentration vor. Welcher Aussage entspricht der pH-Wert?',
    ['pH = 7,0', 'pH = pK<sub>s</sub>', 'pH = pK<sub>b</sub>', 'pH = 7,4', 'pH = ½ pK<sub>s</sub>'],
    1,
    'Henderson-Hasselbalch-Gleichung: pH = pK<sub>s</sub> + log ([A<sup>−</sup>]/[HA]). Bei gleichen Konzentrationen ist der Logarithmus null.'
  );
  Q(
    0,
    3,
    'Welche Struktur zieht <b>nicht</b> durch das Foramen jugulare?',
    ['N. glossopharyngeus', 'N. vagus', 'N. accessorius', 'N. hypoglossus', 'V. jugularis interna'],
    3,
    'Der N. hypoglossus verlässt den Schädel durch den Canalis nervi hypoglossi.'
  );
  Q(
    0,
    4,
    'Aus welchem Schlundbogen stammt der Steigbügel?',
    ['1. Schlundbogen', '2. Schlundbogen', '3. Schlundbogen', '4. Schlundbogen', '6. Schlundbogen'],
    1,
    'Der Steigbügel entsteht größtenteils aus dem Reichert-Knorpel des 2. Schlundbogens. Hammer und Amboss stammen aus dem Meckel-Knorpel des 1. Schlundbogens.'
  );
  Q(
    1,
    1,
    'An welchem Abschnitt des Nephrons wirkt Furosemid?',
    [
      'Proximaler Tubulus',
      'Dünner absteigender Teil der Henle-Schleife',
      'Dicker aufsteigender Teil der Henle-Schleife',
      'Distaler Tubulus',
      'Sammelrohr'
    ],
    2,
    'Schleifendiuretika hemmen dort den Na<sup>+</sup>-K<sup>+</sup>-2Cl<sup>−</sup>-Kotransporter (NKCC2).'
  );
  Q(
    1,
    2,
    'Welches Enzym katalysiert den geschwindigkeitsbestimmenden Schritt der Cholesterinbiosynthese?',
    ['HMG-CoA-Synthase', 'HMG-CoA-Reduktase', 'HMG-CoA-Lyase', 'Squalensynthase', 'Acetyl-CoA-Carboxylase'],
    1,
    'Die HMG-CoA-Reduktase ist der Angriffspunkt der Statine. Die HMG-CoA-Lyase gehört zur Ketonkörpersynthese.'
  );
  Q(
    1,
    3,
    'Wie verändert eine Azidose die Sauerstoffbindungskurve des Hämoglobins?',
    [
      'Linksverschiebung, höhere O<sub>2</sub>-Affinität',
      'Linksverschiebung, niedrigere O<sub>2</sub>-Affinität',
      'Rechtsverschiebung, höhere O<sub>2</sub>-Affinität',
      'Rechtsverschiebung, niedrigere O<sub>2</sub>-Affinität',
      'Keine Veränderung'
    ],
    3,
    'Bohr-Effekt: Bei saurem pH gibt Hämoglobin Sauerstoff leichter an das Gewebe ab.'
  );
  Q(
    1,
    4,
    'Welches Vitamin liefert das Coenzym der Transketolase?',
    ['Riboflavin', 'Thiamin', 'Pyridoxin', 'Biotin', 'Folsäure'],
    1,
    'Thiaminpyrophosphat ist Coenzym von Transketolase, Pyruvatdehydrogenase und α-Ketoglutaratdehydrogenase. Ein Mangel führt zu Beriberi oder zur Wernicke-Enzephalopathie.'
  );
  Q(
    2,
    1,
    'Welches Enzym hemmt dieser Wirkstoff irreversibel?',
    ['Lipoxygenase', 'Cyclooxygenase', 'Xanthinoxidase', 'Phosphodiesterase', 'Phospholipase A<sub>2</sub>'],
    1,
    'Acetylsalicylsäure acetyliert die Cyclooxygenase. Thrombozyten haben keinen Zellkern und bilden kein neues Enzym, deshalb hält die Wirkung etwa 7 bis 10 Tage an.',
    ['t_ass']
  );
  Q(
    2,
    2,
    'Welche Erkrankung passt zu diesem Knochenmarkausstrich? Die Pfeile markieren den entscheidenden Befund.',
    [
      'Chronische lymphatische Leukämie',
      'Akute myeloische Leukämie',
      'Multiples Myelom',
      'Immunthrombozytopenie',
      'Perniziöse Anämie'
    ],
    1,
    'Die Pfeile zeigen Auer-Stäbchen: verschmolzene Granula in myeloischen Blasten.',
    ['t_auer']
  );
  Q(
    2,
    3,
    'Welches Antibiotikum bindet an die 30S-Untereinheit bakterieller Ribosomen?',
    ['Erythromycin', 'Clindamycin', 'Doxycyclin', 'Chloramphenicol', 'Linezolid'],
    2,
    'Tetracycline und Aminoglykoside wirken an der 30S-Untereinheit, die übrigen genannten Wirkstoffe an der 50S-Untereinheit.',
    [],
    [
      sl([
        ti('Antibiotika am Ribosom'),
        tb(
          90,
          180,
          1420,
          330,
          [
            ['30S-Untereinheit', '50S-Untereinheit'],
            ['Tetracycline (Doxycyclin)', 'Makrolide (Erythromycin)'],
            ['Aminoglykoside (Gentamicin)', 'Lincosamide (Clindamycin)'],
            ['', 'Chloramphenicol, Oxazolidinone (Linezolid)']
          ],
          { size: 36 }
        ),
        sh('round', 90, 580, 680, 190, { fill: 'soft', html: '<b>30S</b><br>Kodon wird gelesen', size: 38 }),
        sh('round', 830, 580, 680, 190, {
          fill: 'soft',
          html: '<b>50S</b><br>Peptidbindung entsteht',
          size: 38,
          step: 1
        })
      ])
    ]
  );
  Q(
    2,
    4,
    'Welcher Autoantikörper ist typisch für die Granulomatose mit Polyangiitis?',
    ['p-ANCA (Anti-MPO)', 'c-ANCA (Anti-PR3)', 'Anti-dsDNS', 'Anti-GBM', 'Anti-CCP'],
    1,
    'c-ANCA gegen Proteinase 3 finden sich bei der Mehrzahl der Patienten mit generalisierter Erkrankung.'
  );
  Q(
    3,
    1,
    'Womit wird eine Paracetamol-Vergiftung behandelt?',
    ['Naloxon', 'Flumazenil', 'Atropin', 'N-Acetylcystein', 'Physostigmin'],
    3,
    'N-Acetylcystein füllt die Glutathionspeicher der Leber auf. Glutathion entgiftet den toxischen Metaboliten NAPQI.'
  );
  Q(
    3,
    2,
    'Welche Trias ist typisch für den Normaldruckhydrozephalus?',
    [
      'Fieber, Nackensteife, Bewusstseinsstörung',
      'Gangstörung, Demenz, Harninkontinenz',
      'Miosis, Ptosis, Enophthalmus',
      'Rigor, Ruhetremor, Akinese',
      'Nystagmus, Intentionstremor, skandierende Sprache'
    ],
    1,
    'Hakim-Trias. Nach einer Entlastungspunktion bessert sich oft zuerst das Gangbild.'
  );
  Q(
    3,
    3,
    'Welche Elektrolytstörung ist unter Spironolacton am ehesten zu erwarten?',
    ['Hypokaliämie', 'Hyperkaliämie', 'Hypernatriämie', 'Hypokalzämie', 'Hypophosphatämie'],
    1,
    'Spironolacton blockiert den Aldosteronrezeptor und vermindert so die Kaliumausscheidung im Sammelrohr.'
  );
  Q(
    3,
    4,
    'Welcher Befund gehört <b>nicht</b> zum nephrotischen Syndrom?',
    ['Proteinurie über 3,5 g pro Tag', 'Hypalbuminämie', 'Ödeme', 'Hyperlipidämie', 'Makrohämaturie'],
    4,
    'Eine Hämaturie mit Erythrozytenzylindern spricht für ein nephritisches Syndrom.'
  );
  Q(
    4,
    1,
    'Was gehört zur klassischen Präeklampsie?',
    [
      'Neu aufgetretene Hypertonie nach der 20. Schwangerschaftswoche und Proteinurie',
      'Hypertonie schon vor der Schwangerschaft ohne Proteinurie',
      'Hypotonie und Ödeme',
      'Fieber und vaginale Blutung',
      'Hyperglykämie und Glukosurie'
    ],
    0,
    'Statt der Proteinurie kann auch eine andere neu aufgetretene Organbeteiligung vorliegen, zum Beispiel an Leber oder Gerinnung.'
  );
  Q(
    4,
    2,
    'Welche Stoffwechsellage ist typisch für die hypertrophe Pylorusstenose des Säuglings?',
    [
      'Metabolische Azidose mit vergrößerter Anionenlücke',
      'Hyperchlorämische metabolische Azidose',
      'Hypochlorämische metabolische Alkalose',
      'Respiratorische Azidose',
      'Respiratorische Alkalose'
    ],
    2,
    'Durch das Erbrechen gehen Wasserstoff- und Chloridionen des Magensafts verloren.'
  );
  Q(
    4,
    3,
    'Welche Wirkstoffgruppe wird beim Status epilepticus zuerst gegeben?',
    ['Benzodiazepine', 'Barbiturate', 'Neuroleptika', 'Opioide', 'Muskelrelaxanzien'],
    0,
    'Zum Beispiel Lorazepam i. v. oder Midazolam i. m. Bei ausbleibender Wirkung folgen Levetiracetam, Valproat oder Fosphenytoin.'
  );
  Q(
    4,
    4,
    'Welcher Augenbefund ist typisch für den akuten Winkelblock (Glaukomanfall)?',
    [
      'Stecknadelkopfgroße Pupille',
      'Mittelweite, lichtstarre Pupille',
      'Leukokorie',
      'Herabhängendes Oberlid mit enger Pupille',
      'Bitemporale Hemianopsie'
    ],
    1,
    'Dazu kommen ein steinharter Augapfel, gerötetes Auge, Nebelsehen und Kopfschmerzen. Pupillenerweiternde Mittel sind kontraindiziert.'
  );

  /* Klinischer Fall */
  M.klinik.cases = [];
  const kc = TPL.klinik(),
    F_ = kc.findings,
    P_ = kc.params;
  kc.patient = { name: 'Frau B. Raun', age: '66', sex: 'w' };
  kc.vignette.text =
    'Die 66-jährige Frau B. Raun kommt im Januar mit ihrer Tochter in die Notaufnahme. Seit etwa sechs Monaten sei sie ständig müde und kraftlos. Sie habe 9 kg abgenommen, oft sei ihr übel, und beim Aufstehen werde ihr schwarz vor Augen.\n\nDie Tochter wundert sich: „Dabei sieht Mama so erholt aus wie nach drei Wochen Urlaub.“\n\nVorerkrankungen sind nicht bekannt, Medikamente nimmt Frau Raun nicht ein.';
  kc.diagnoses = [
    { id: uid(), name: 'Morbus Addison', accept: 'primäre Nebennierenrindeninsuffizienz' },
    { id: uid(), name: 'Hashimoto-Thyreoiditis', accept: 'Autoimmunthyreoiditis mit Hypothyreose' }
  ];
  kc.explain = 'Beide Erkrankungen zusammen: polyglanduläres Autoimmunsyndrom Typ 2 (Schmidt-Syndrom)';
  kc.note = 'Hinweis bei Nachfrage: Die Bräune besteht auch an nicht sonnenexponierter Haut.';
  const v = o => {
    for (const [k, x] of Object.entries(o)) P_[k].v = x;
  };
  v({
    na: '126',
    k: '5,9',
    cl: '99',
    glu: '62',
    krea: '1,3',
    hst: '58',
    gfr: '45',
    ck: '236',
    eos: '8',
    lym: '42',
    seg: '44',
    mono: '5',
    stab: '0',
    baso: '1',
    hb: '11,2',
    hkt: '33',
    ery: '3,7',
    mcv: '89',
    mch: '30',
    ph: '7,31',
    pco2: '34',
    hco3: '17',
    be: '-8',
    tsh: '28',
    ft3: '1,8',
    ft4: '6,1',
    ak_tpo: '1240',
    ak_tg: '310',
    cort: '2,1',
    acth: '812',
    aldo: '<10',
    renin: '96',
    dheas: '12',
    chol: '248',
    ldl: '164',
    u24_cort: '3'
  });
  Object.assign(P_.lh, { lo: '7,7', hi: '58,5', v: '31' });
  Object.assign(P_.fsh, { lo: '25,8', hi: '135', v: '68' });
  Object.assign(P_.oestr, { lo: '', hi: '35', v: '12' });
  Object.assign(P_.prog, { lo: '', hi: '0,8', v: '0,2' });
  const f = (id, text, media = [], state = 'befund') => {
    if (!findItem(kc, id)) throw new Error('Unbekannt: ' + id);
    F_[id] = { state, text, media: media.map(use) };
  };
  f(
    'anamnese',
    'Heißhunger auf Salziges, isst Essiggurken und Brühe. Außerdem Verstopfung und Kälteempfindlichkeit seit einigen Monaten. Kein Fieber, kein Nachtschweiß, keine Auslandsreisen, nie Kortison eingenommen.'
  );
  f('famanamnese', 'Mutter: Schilddrüsenunterfunktion. Schwester: Vitiligo. Kein Diabetes, keine Tumorerkrankungen.');
  f(
    'ku',
    'RR im Liegen 95/60 mmHg, im Stehen 70/45 mmHg mit Schwindel. Puls 82/min, Temperatur 36,2 °C, 163 cm, 52 kg.\n\nHerz und Lunge unauffällig. Abdomen weich, diffuser leichter Druckschmerz. Schilddrüse klein und derb. Achillessehnenreflex beidseits verlangsamt.'
  );
  f(
    'haut',
    'Bräunung am ganzen Körper, betont an Gesicht, Handlinien und Narben. Braune Flecken an der Wangenschleimhaut.',
    ['t_addison']
  );
  f('ekg', 'Frequenz 81/min', ['t_hk_ekg']);
  f('ekg12', 'Frequenz 81/min, hohe spitze T-Wellen in II und V3 bis V6', ['t_hk_ekg']);
  f('belekg', 'Wegen Kreislaufschwäche nicht möglich', [], 'nd');
  f('abdm', 'Mittelwert 94/58 mmHg');
  f('kipptisch', 'Abbruch nach 2 Minuten: RR 68/40 mmHg, Schwindel');
  f('mr0_kopf', 'Frau Raun hat Platzangst.', [], 'abgelehnt');
  f('mr1_kopf', 'Frau Raun hat Platzangst.', [], 'abgelehnt');
  f('so_sd', 'Kleine Schilddrüse (Volumen 5 ml) mit echoarmem, inhomogenem Gewebe');
  f('sz_sd', 'Verminderte Aufnahme in beiden Schilddrüsenlappen');
  for (const id of ['ct0_abd', 'ct1_abd', 'mr0_abd', 'mr1_abd'])
    f(id, 'Beide Nebennieren auffallend klein, keine Raumforderung, keine Verkalkung. Übrige Organe unauffällig.');
  f('ak_sonst', '21-Hydroxylase-Antikörper stark erhöht');
  f('psych', 'Wach und orientiert. Antrieb vermindert, Stimmung gedrückt, keine Suizidgedanken.');
  f('zahn', 'Gebiss saniert, dunkle Flecken am Zahnfleischrand');
  f('en_blase', '', [], 'fehlt');
  /* Neue Untersuchungen aus 1.1, passend zum Fall */
  v({ synac: '2,6', dexa: '1,6', b2m: '3,1' });
  f('ft_acth', 'Cortisol basal 2,1 µg/dl, nach 60 Minuten 2,6 µg/dl\nNormal wäre ein Anstieg auf mindestens 18 µg/dl.');
  f('ft_durst', 'Bei niedrigem Blutdruck und niedrigem Natrium nicht vertretbar', [], 'nd');
  f('ft_fasten', 'Gefahr einer schweren Unterzuckerung', [], 'nd');
  for (const id of ['so_stress', 'spiroerg']) f(id, 'Wegen Kreislaufschwäche nicht möglich', [], 'nd');
  f('px_sd', 'Dichte lymphozytäre Infiltrate mit Keimzentren, onkozytär veränderte Follikelzellen');
  f('px_haut', 'Vermehrt Melanin in der Basalzellschicht, kein Anhalt für ein Melanom');
  kc.slides = [
    sl(
      [
        ti('Morbus Addison'),
        im(use('t_addison_vgl'), 830, 180, 680, 470, { alt: 'Gesicht vor und nach der Behandlung' }),
        tx(830, 690, 680, 60, 'Vor der Behandlung und danach', { size: 30, align: 'center', color: 'mut' }),
        tx(
          90,
          180,
          690,
          620,
          ul([
            'Die Nebennierenrinde bildet zu wenig <b>Cortisol</b> und <b>Aldosteron</b>',
            'Meist <b>autoimmun</b>, seltener Tuberkulose oder Metastasen',
            'Müdigkeit, Gewichtsverlust, Salzhunger, niedriger Blutdruck',
            'Braune Haut durch hohe Mengen <b>ACTH</b> und MSH'
          ]),
          { size: 38 }
        )
      ],
      'Fragen: Warum ist die Haut braun? Warum fehlt das bei der sekundären Form?'
    ),
    sl([
      ti('Primär oder sekundär?'),
      tb(
        90,
        170,
        1420,
        500,
        [
          ['', 'Primär (Addison)', 'Sekundär'],
          ['Ort der Störung', 'Nebennierenrinde', 'Hypophyse'],
          ['Cortisol', '↓', '↓'],
          ['ACTH', '<b>↑</b>', '↓ oder normal'],
          ['Aldosteron', '<b>↓</b>', 'normal'],
          ['Kalium', '<b>↑</b>', 'normal'],
          ['Haut', '<b>braun</b>', 'blass']
        ],
        { size: 34 }
      ),
      tx(90, 720, 1420, 100, 'Der ACTH-Kurztest sichert die Diagnose: Cortisol steigt nicht ausreichend an.', {
        size: 36,
        bg: 'soft',
        va: 'middle',
        step: 1
      })
    ]),
    sl(
      [
        ti('Der Regelkreis'),
        { id: uid(), t: 'video', x: 90, y: 170, w: 1040, h: 585, r: 0, media: use('v_kreis'), loop: true, auto: true },
        tx(
          1180,
          180,
          330,
          560,
          'Fällt Cortisol weg, fehlt die Bremse.<br><br>Die Hypophyse schüttet immer mehr <b>ACTH</b> aus.',
          { size: 36 }
        )
      ],
      'Das Video startet von allein und läuft in einer Schleife.'
    ),
    sl([
      ti('Therapie'),
      sh('round', 90, 180, 680, 420, { fill: 'soft', sw: 0 }),
      tx(
        120,
        200,
        620,
        380,
        '<b>Akut bei Addison-Krise</b><ul><li>Hydrocortison 100 mg i. v., dann 200 mg über 24 Stunden</li><li>NaCl 0,9 % und Glukose</li><li>Auslöser suchen</li></ul>',
        { size: 34 }
      ),
      sh('round', 830, 180, 680, 420, { fill: 'soft', sw: 0, step: 1 }),
      tx(
        860,
        200,
        620,
        380,
        '<b>Dauerhaft</b><ul><li>Hydrocortison 15 bis 25 mg pro Tag in 2 bis 3 Dosen</li><li>Fludrocortison</li><li>Dosis bei Fieber und Stress erhöhen, Notfallausweis</li></ul>',
        { size: 34, step: 1 }
      ),
      tx(
        90,
        660,
        1420,
        130,
        '<b>Reihenfolge beachten:</b> erst Hydrocortison, dann L-Thyroxin. Umgekehrt droht eine Addison-Krise.',
        { size: 38, color: 'no', va: 'middle', step: 2 }
      )
    ])
  ];
  normalizeCase(C);
  return C;
}
