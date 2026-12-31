/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Beamer-Fenster und Spielleiter-Ansicht */
const Beamer = {
  w: null,
  st: null,
  screens: null,
  get on() {
    return !!(this.w && !this.w.closed && this.st);
  },
  async open() {
    if (this.on) {
      this.w.focus();
      return;
    }
    let f = `popup,width=${Math.min(1280, screen.availWidth - 80)},height=720,left=${(screen.availLeft || 0) + 60},top=60`,
      placed = false;
    try {
      if ('getScreenDetails' in window && screen.isExtended) {
        const d = this.screens || (this.screens = await window.getScreenDetails()),
          t = d.screens.find(s => s !== d.currentScreen);
        if (t) {
          f = `popup,left=${t.availLeft},top=${t.availTop},width=${t.availWidth},height=${t.availHeight}`;
          placed = true;
        }
      }
    } catch {
      /* Freigabe abgelehnt: Fenster wird von Hand verschoben */
    }
    const w = window.open('', 'pec-beamer', f);
    if (!w)
      return dlg({
        title: 'Beamer-Fenster blockiert',
        body: h(
          'p',
          'Der Browser hat das zweite Fenster blockiert. Bitte in der Adresszeile Pop-ups für diese Seite erlauben und noch einmal auf „Beamer öffnen“ klicken.'
        )
      });
    this.w = w;
    const d = w.document;
    d.open();
    d.write(
      '<!doctype html><html lang="de"><head><meta charset="utf-8"><title>PEC Beamer</title></head><body class="beamer"></body></html>'
    );
    d.close();
    d.head.append(d.importNode($('#pec-css'), true), d.importNode($('#pec-acc'), true));
    d.documentElement.dataset.theme = appTheme();
    const host = h('div.host');
    d.body.append(host);
    if (this.st) this.st.destroy();
    this.st = new Stage(host, 'beamer');
    w.addEventListener('resize', () => this.st && this.st.scale());
    const fs = h(
      'button.fsbtn',
      { type: 'button', onclick: () => this.full() },
      placed ? 'Klicken für Vollbild' : 'Auf den Beamer schieben, dann hier klicken für Vollbild'
    );
    d.body.append(fs);
    let ht;
    let seen = false;
    const wake = e => {
      if (e && e.type === 'mousemove') seen = true;
      fs.classList.toggle('hide', !!d.fullscreenElement);
      clearTimeout(this.fh);
      this.fh = setTimeout(() => fs.classList.add('hide'), seen ? 4000 : 20000);
      d.body.classList.remove('idle');
      clearTimeout(ht);
      ht = setTimeout(() => d.body.classList.add('idle'), 2500);
    };
    d.addEventListener('fullscreenchange', wake);
    d.addEventListener('mousemove', wake);
    d.addEventListener('dblclick', () => {
      if (!canHalt() && Date.now() - lastHalt > 900) this.full();
    });
    d.addEventListener('pointerdown', haltClick);
    w.addEventListener('keydown', e => {
      if (e.key === 'f' && !e.metaKey && !e.ctrlKey && e.shiftKey) {
        this.full();
        return;
      }
      onKey(e);
    });
    wake();
    w.addEventListener('pagehide', () => {
      /* Ein schließendes Fenster schrumpft auf null. Ohne Abmelden käme dabei eine Fehlermeldung vom Browser. */
      if (this.st) this.st.ro.disconnect();
      setTimeout(() => {
        if (this.w !== w) return;
        let da = false;
        try {
          da = !w.closed && !!w.document.querySelector('.stage');
        } catch {
          /* Versehentlich neu geladen: leer und für die App nicht mehr erreichbar */
        }
        if (!da) this.close();
      }, 200);
    });
    if (d.fonts) {
      d.fonts.ready.then(() => this.st && this.st.refit());
      Promise.allSettled([d.fonts.load('400 40px "PEC Sans"'), d.fonts.load('700 40px "PEC Sans"')]).then(() => {
        if (this.st) {
          this.st.key = null;
          paint();
        }
      });
    }
    paint();
    this.wl();
  },
  full() {
    const d = this.w && this.w.document;
    if (!d) return;
    try {
      if (d.fullscreenElement) d.exitFullscreen();
      else {
        const r = d.documentElement;
        const p = (r.requestFullscreen || r.webkitRequestFullscreen).call(r);
        p && p.catch(() => {});
      }
    } catch {
      /* nicht erlaubt */
    }
  },
  lost() {
    if (this.st) this.st.destroy();
    this.st = null;
    this.w = null;
    paint();
  },
  close() {
    if (this.w && !this.w.closed) this.w.close();
    this.lost();
  },
  async wl() {
    try {
      if ('wakeLock' in navigator && !this.lock) {
        this.lock = await navigator.wakeLock.request('screen');
        this.lock.addEventListener('release', () => {
          this.lock = null;
        });
      }
    } catch {
      /* nicht verfügbar */
    }
  }
};
setInterval(() => {
  if (Beamer.w && Beamer.w.closed) Beamer.lost();
}, 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && P) Beamer.wl();
});

/* Durchsuchbare Diagnostik-Liste. neutral: ohne jeden Hinweis auf auffällige Befunde */
/* Suchwörter: Kennung, dann alles, was man im Spiel dafür sagen könnte. Mit ~ nur zusammen mit einem Oberbegriff („CT Lunge“) */
const SYN = Object.fromEntries(
  `
anamnese Eigenanamnese Vorerkrankungen Medikamentenanamnese Sozialanamnese
famanamnese Stammbaum Vererbung
ku KU Status Auskultation Palpation Perkussion
gcs Glasgow Bewusstsein
psych Psychiatrie Psyche
impf Impfausweis Impfung
ekg Rhythmusstreifen Monitor
ekg12 Ruhe-EKG
lzekg Holter LZ-EKG
belekg Ergometrie Laufband
abdm Blutdruck RR Langzeitblutdruck
kipptisch Synkope Schellong
abi ABI pAVK Verschlussdruck
serum Labor Basislabor Glukose Blutzucker BZ
bbk BB
bbg Differentialblutbild BB
bsg Blutsenkung
gerinnung Gerinnung Quick PTT aPTT
ddimer D-Dimer Dimere
bga Blutgasanalyse Blutgase Astrup Laktat
bgr AB0 Rhesus Kreuzblut Kreuzprobe
leber Transaminasen Bilirubin
pankreas Lipase Amylase Pankreatitis
herz Troponin BNP Herzinfarkt
niere Kreatinin GFR Retentionswerte
hba1c Langzeitzucker
ogtt oGTT Zuckerbelastung
lipide Cholesterin Blutfette Triglyzeride
eisen Ferritin Transferrin Kupfer Coeruloplasmin Wilson
vitamine Vitamin B12 Folsäure
ammon NH3
porph Porphyrie
proteine Procalcitonin PCT Eiweiß
elpho Eiweißelektrophorese
immunfix Plasmozytom Myelom Paraprotein
immunglob IgG IgA IgM IgE Antikörpermangel
komplement C3 C4 Komplement
facs Durchflusszytometrie Leukämie Lymphom FACS
hla HLA-B27 B27
thrombo Faktor-V-Leiden APC-Resistenz
haemolyse Haptoglobin Coombs Retikulozyten
hbel Thalassämie Sichelzell Sichelzellanämie
tox_n Drogen Drogenscreening Alkohol Ethanol Vergiftung
tox_e Drogen Vergiftung
tox_m Medikamente Digoxin Lithium Talspiegel
tox_metall Blei Quecksilber Arsen
tox_co Kohlenmonoxid Methämoglobin
h_hypo Hypophyse ACTH Prolaktin
h_sd TSH fT3 fT4 Parathormon PTH Schilddrüsenhormone
h_pankreas Insulin C-Peptid
h_sex Testosteron Östrogen Östradiol Progesteron
h_nn Cortisol Kortisol Aldosteron Renin
ft_dexa Cushing Dexa
ft_acth Synacthen Nebenniere
ft_gh Akromegalie oGTT
ft_durst Diabetes insipidus Wasser
ft_fasten Hungerversuch Insulinom
tm_afp AFP
tm_ca CA125 CA153 CA199
tm_b2m B2M
tm_nse NSE
tm_phos PAP saure
tm_tk TK
ak_ana ANA Lupus SLE
ak_dns dsDNA dsDNS Lupus SLE
ak_ena Sjögren Sklerodermie ENA
ak_canca ANCA cANCA PR3 GPA Wegener
ak_panca ANCA pANCA MPO
ak_gbm Goodpasture Basalmembran
ak_apl Cardiolipin APS
ak_rf RF CCP Rheuma
ak_ama AMA PBC
ak_lebr Autoimmunhepatitis
ak_zoe Zöliakie Sprue tTG
ak_pca perniziöse Perniziosa
ak_sd TPO TRAK Hashimoto Basedow
ak_dm GAD Inselzell
ak_achr Myasthenie
ak_aqp NMO Neuromyelitis
ak_neu NMDA Hu Yo Ri Enzephalitis
s_borr Borrelien Lyme
s_lues Syphilis Treponema TPHA
s_rick Fleckfieber Typhus
s_pert Keuchhusten
s_strep Anti-DNase Scharlach
s_bart Coxiella Katzenkratz
s_hep Hepatitis A B C E HAV HBV HCV HEV
s_hiv AIDS
s_herp Herpes EBV CMV HSV VZV Epstein-Barr Zytomegalie Mononukleose Varizellen
s_adeno Influenza Grippe
s_covid Corona Covid
s_flavi Dengue Zika Gelbfieber West-Nil
s_asp Pilze
s_toxo Toxoplasmen Brucellen Leptospiren
s_amoe Amöben Echinokokken Fuchsbandwurm Bilharziose
s_leish Leishmanien Kala-Azar
s_tryp Schlafkrankheit
s_wurm Trichinen Filarien
bk BK Sepsis
sputum Auswurf
abstrich Rachenabstrich Nasenabstrich
tbc Tuberkulose TBC Mendel-Mantoux
mi_igra Quantiferon Tuberkulose TBC T-SPOT
mi_malaria Plasmodien Blutausstrich
mi_mre Keim multiresistent
u_stat Urin Urinstix Stix
u_24 Sammelurin
u_acr Mikroalbumin
u_kat Phäochromozytom
u_hies 5-HIES Karzinoid Serotonin
u_hcg Schwangerschaft Schwangerschaftstest
u_tox Drogen
st_haem okkultes iFOBT Stuhl
st_bakt Stuhlkultur
st_cdiff Clostridien
st_wurm Würmer Parasiten
st_calpro CED Darmentzündung
st_hp H. pylori
r_thorax Röntgenthorax
r_opg Panorama Kiefer
r_ws HWS BWS LWS
r_becken Hüfte
r_oarm Humerus
r_hand Handgelenk
r_fuss Sprunggelenk
r_mammo Brust
r_dxa DEXA Osteoporose
r_git Breischluck
r_uro Ausscheidungsurographie
so_abd Oberbauch Bauch
so_gen Hoden Uterus Ovarien
so_tte Echo Echokardiographie Herzultraschall Herzecho
so_tee Echo transösophageal
so_stress Echo Dobutamin
so_car Duplex Doppler Halsschlagader
so_tcd TCD TCCD
so_ven TVT Thrombose Duplex Doppler
so_art pAVK Duplex Doppler
so_elast Fibroscan Zirrhose
so_eus EUS Endosonografie
so_mamma Brust
ct0_kopf Kopf Schädel Gehirn
ct1_kopf Kopf Schädel Gehirn
ct0_thorax ~Lunge HRCT
ct1_thorax ~Lunge LAE Lungenembolie
ct0_abd Bauch
ct1_abd Bauch
ct1_herz Koronar-CT Kardio-CT
ct0_ws HWS BWS LWS
ct1_ws HWS BWS LWS
ct0_ext Arm Bein Knie
ct1_ext Arm Bein Knie
mr0_kopf cMRT Gehirn Schädel
mr1_kopf cMRT Gehirn Schädel
mr0_ws HWS BWS LWS
mr1_ws HWS BWS LWS
mr0_ext Arm Bein Knie
mr1_ext Arm Bein Knie
mr1_herz Kardio-MRT
mr1_mamma Brust
an_kopf DSA Hirngefäße
an_herz Koronarangiographie Herzkatheter
an_rechts Swan-Ganz Pulmonaliskatheter
an_lunge Pulmonalisangiographie
an_bauch Mesenterica Nierenarterie Zöliakographie
an_ext Becken-Bein pAVK
sz_kn Skelett Skelettszintigraphie
sz_lunge Ventilation Perfusion
sz_nsd MIBI
sz_soma DOTATATE Octreotid
sz_dat Parkinson
sz_pet PET-CT FDG
en_magen Gastroskopie ÖGD EGD Magenspiegelung
en_duenn Enteroskopie
en_kapsel Kapselendoskopie
en_kolon Koloskopie Darmspiegelung Rektoskopie
en_ph Reflux Achalasie
en_larynx Laryngoskopie
en_lunge Bronchoskopie
en_lapa Bauchspiegelung
en_blase Zystoskopie Blasenspiegelung
en_zervix Hysteroskopie Kolposkopie
en_gelenk Arthroskopie
px_liquor Lumbalpunktion LP
px_pleura Thorakozentese Erguss
px_aszites Parazentese
px_km KMP
px_herz Endomyokardbiopsie
px_arterie Temporalis Temporalarterie
eeg Elektroenzephalographie
emg Elektromyographie Nervenleitgeschwindigkeit NLG
evp VEP SEP AEP
kog Demenz MMST MoCA Mini-Mental
derm Prick Allergie Epikutantest
augen Fundus Augenhintergrund Spaltlampe
iod Glaukom Tonometrie
ohren Otoskopie Trommelfell
audio Gehör Schwerhörigkeit
geruch Riechtest
zahn Zähne
lufu Lufu Spirometrie
dlco CO-Diffusion
provo Methacholin Asthma
poly Schlafapnoe
gen Karyogramm Chromosomen
ngs Guthrie
schweiss Mukoviszidose Pilocarpin
atem Laktose Fruktose H2-Atemtest
`
    .trim()
    .split('\n')
    .map(l => [l.slice(0, l.indexOf(' ')), l.slice(l.indexOf(' ') + 1)])
);
const GSYN = {
  g_blut: 'Labor',
  g_horm: 'Labor',
  g_immun: 'Labor Immunologie Antikörper',
  g_infekt: 'Labor Mikrobiologie',
  g_sonst: 'Sonstige',
  g_fach: 'Funktionsdiagnostik',
  g_roe: 'Rö Bildgebung',
  g_sono: 'Ultraschall Bildgebung',
  g_mrt: 'Kernspin MR Bildgebung',
  g_ct: 'Computertomographie Bildgebung',
  g_punktion: 'Biopsie Histologie Pathologie'
};
const norm = s =>
  String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
function treeList(kc, o) {
  let best = null;
  const rows = [],
    groups = [],
    open = new Set(),
    box = h('div.tl-list', { tabindex: -1 }),
    q = h('input.in', {
      type: 'search',
      placeholder: 'Untersuchung suchen',
      'aria-label': 'Untersuchung suchen',
      oninput: () => {
        vis();
        box.scrollTop = 0;
        if (best) best.el.scrollIntoView({ block: 'nearest' });
      },
      onkeydown: e => {
        if (e.key === 'Enter') {
          const f = best;
          if (f && q.value.trim()) {
            e.preventDefault();
            e.stopPropagation();
            o.pick(f.n.id);
            q.select();
          }
        } else if (e.key === 'Escape') {
          q.value = '';
          vis();
          q.blur();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          step(-1, 1);
        }
      }
    });
  const list = () =>
      [...groups, ...rows]
        .filter(x => !x.el.hidden && x.el.offsetParent)
        .map(x => x.el)
        .sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1)),
    step = (el, d) => {
      const l = list(),
        k = el === -1 ? -1 : l.indexOf(el),
        t = l[k + d];
      if (t) t.focus();
      else if (d < 0) q.focus();
    },
    arrows = e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        step(e.currentTarget, e.key === 'ArrowDown' ? 1 : -1);
      }
    };
  const toggle = g => {
    const on = !open.has(g.n.id);
    if (g.d === 0) for (const x of groups) if (x.d === 0) open.delete(x.n.id);
    if (on) {
      open.add(g.n.id);
      for (const x of groups) if (x.up.includes(g.n.id)) open.add(x.n.id);
    } else open.delete(g.n.id);
    vis();
    if (on && g.d === 0) box.scrollTop = g.el.offsetTop - box.offsetTop - 2;
    o.group && o.group(g.n.id, on);
  };
  const build = (ks, d, up, path, syn) => {
    for (const n of ks) {
      if (n.k) {
        const g = {
          n,
          d,
          up,
          kids: [],
          el: h(
            'button.tl-g',
            { type: 'button', class: 'd' + d, 'aria-expanded': 'false', onclick: () => toggle(g), onkeydown: arrows },
            ic('chevron-right', 16),
            h('span', n.label),
            h('small', priceSpan(n))
          )
        };
        groups.push(g);
        box.append(g.el);
        const s = rows.length;
        build(n.k, d + 1, [...up, n.id], path + ' ' + n.label, syn + ' ' + (GSYN[n.id] || ''));
        g.kids = rows.slice(s);
      } else {
        const all = norm(SYN[n.id] || '')
            .split(' ')
            .filter(Boolean),
          syns = all.filter(x => x[0] !== '~'),
          labs = (n.labs || []).map(i => norm((kc.params[i] || {}).n || '')).filter(Boolean),
          full = o.name ? o.name(n) : itemLabel(kc, n.id),
          r = {
            n,
            d,
            up,
            f: norm(full),
            fw: words(full),
            syn: syns,
            l: norm(n.label),
            own: words([n.label, ...all, ...labs].join(' ')),
            lab: labs,
            pw: words(path + ' ' + syn),
            el: h('button.tl-i', { type: 'button', 'data-id': n.id, onclick: () => o.pick(n.id), onkeydown: arrows }),
            t: norm(
              `${path} ${n.label} ${syn} ${SYN[n.id] || ''} ${(n.labs || []).map(i => (kc.params[i] || {}).n || '').join(' ')}`
            )
          };
        rows.push(r);
        box.append(r.el);
      }
    }
  };
  const none = h('div.empty', { hidden: true }),
    el = h('div.tl', h('div.tl-top', q), box);
  /* Bester Treffer, ihn nimmt die Eingabetaste: ganzer Name, dann Suchwort, Laborwert, Namensanfang, Wort im Namen, Wortanfang, Wortteil, Oberbegriff */
  const parts = q =>
    norm(q)
      .replace(/[-/,]+/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .flatMap(x => {
        const m = x.match(
          /^(.{3,}?)(biopsie|punktion|szintigraphie|szinti|sonographie|sonografie|sono|ultraschall|roentgen|endoskopie|angiographie|serologie)$/
        );
        return m ? [m[1].length > 5 ? m[1].replace(/(en|n|s)$/, '') : m[1], m[2].replace('grafie', 'graphie')] : [x];
      });
  const words = t =>
      norm(t)
        .split(/[^a-z0-9]+/)
        .filter(Boolean),
    score = (r, w, s) => {
      const all = (l, f) => w.every(x => l.some(y => f(y, x))),
        eq = (y, x) => y === x,
        st = (y, x) => y.startsWith(x),
        any = [...r.fw, ...r.own, ...r.pw];
      if (!w.some(x => r.own.some(y => y.startsWith(x)))) return w.some(x => r.l.includes(x)) ? 2 : 0;
      return r.f === s
        ? 9
        : all(r.syn, eq)
          ? 8
          : r.lab.includes(s)
            ? 7.5
            : r.f.startsWith(s)
              ? all(r.fw, eq)
                ? 7
                : 6.5
              : all(r.fw, eq)
                ? 6
                : all(any, eq)
                  ? 5
                  : all(r.fw, st)
                    ? 4
                    : all(any, st)
                      ? 3
                      : 2;
    };
  const vis = () => {
    let w = norm(q.value).split(/\s+/).filter(Boolean);
    if (w.length && !rows.some(r => w.every(x => r.t.includes(x)))) {
      const p = parts(q.value);
      if (rows.some(r => p.every(x => r.t.includes(x)))) w = p;
    }
    const all = w.length > 0 || (el.dataset.f && el.dataset.f !== 'all');
    for (const r of rows)
      r.el.hidden = w.length ? !w.every(x => r.t.includes(x)) : !all && r.up.some(u => !open.has(u));
    for (const g of groups) {
      g.el.hidden = w.length ? !g.kids.some(r => !r.el.hidden) : !all && g.up.some(u => !open.has(u));
      g.el.setAttribute('aria-expanded', String(all || open.has(g.n.id)));
    }
    none.hidden = !w.length || rows.some(r => !r.el.hidden);
    if (best) best.el.classList.remove('hit');
    best = null;
    if (w.length) {
      let m = rows.filter(r => !r.el.hidden).length === 1 ? -1 : 1;
      const s = w.join(' ');
      for (const r of rows)
        if (!r.el.hidden) {
          const k = score(r, w, s);
          if (k > m) {
            m = k;
            best = r;
          }
        }
      if (best) best.el.classList.add('hit');
    }
    if (!none.hidden)
      none.replaceChildren(
        h('p', 'Nichts gefunden.'),
        o.none
          ? btn(`„${q.value.trim().slice(0, 40)}“ als freie Diagnostik`, {
              icon: 'plus',
              small: true,
              onclick: () => o.none(q.value.trim())
            })
          : h('p', 'Andere Schreibweise versuchen.')
      );
  };
  const upd = () => {
    for (const r of rows) {
      const a = o.row(r.n);
      r.el.className = `tl-i d${r.d} ${a.cls || ''}`;
      r.el.replaceChildren(h('span.l', o.name ? o.name(r.n) : r.n.label), ...[].concat(a.right || []).filter(Boolean));
    }
    if (o.shown) {
      const s = o.shown();
      for (const g of groups) g.el.classList.toggle('show', g.n.id === s);
    }
    vis();
  };
  build(kc.tree, 0, [], '', '');
  box.append(none);
  upd();
  return {
    el,
    upd,
    focus: () => {
      q.focus();
      q.select();
    },
    clear: () => {
      q.value = '';
      vis();
    },
    show: id => {
      const r = rows.find(x => x.n.id === id);
      if (!r) return;
      for (const u of r.up) open.add(u);
      vis();
      r.el.scrollIntoView({ block: 'nearest' });
    }
  };
}

/* Freie Diagnostik: etwas, das im Katalog fehlt. Befund und Preis legt die Jury fest, die Zeit steht solange. */
const gUrl = (q, img) => 'https://www.google.com/search?' + (img ? 'udm=2&' : '') + 'q=' + encodeURIComponent(q);
async function freeDlg(name = '') {
  const st = P && P.st;
  if (!st || st.m !== 'klinik' || st.ph !== 'turn') return toast('Gerade ist kein Team mit Diagnostik an der Reihe.');
  const kc = MODE.klinik.cur(),
    run = T.run,
    o = { name, price: 10, state: 'befund', text: '', media: [] },
    dx = S.mirror
      ? ''
      : kc.diagnoses
          .map(d => d.name)
          .filter(Boolean)
          .join(' '),
    links = h('div.links'),
    near = h('div.chips'),
    nearF = h('div.field', { hidden: true }, h('span.lbl', 'Steht ähnlich schon im Katalog'), near),
    pic = h('div.fd-img', { tabindex: 0, 'aria-label': 'Bild einfügen' }),
    mount = h('div');
  T.pause();
  paint();
  let close = null;
  const a = (t, icon, q, img) =>
    h('a.btn.small', { href: gUrl(q, img), target: '_blank', rel: 'noopener noreferrer' }, ic(icon, 16), h('span', t));
  const look = () => {
    const q = o.name.trim();
    links.replaceChildren(
      ...(q
        ? [
            a('Google', 'search', q),
            dx && a('Google mit Diagnose', 'search', `${q} ${dx}`),
            a('Bilder', 'image', dx ? `${q} ${dx}` : q, true)
          ].filter(Boolean)
        : [h('p.hint', 'Mit einem Namen erscheinen hier die Links zu Google.')])
    );
    const w = norm(q)
        .split(/[\s,/-]+/)
        .filter(x => x.length > 2),
      hit = [];
    if (w.length)
      walkTree(kc.tree, (n, p) => {
        if (!n.k) {
          const t = norm(
              `${p.map(x => `${x.label} ${GSYN[x.id] || ''}`).join(' ')} ${n.label} ${SYN[n.id] || ''} ${(n.labs || []).map(i => (kc.params[i] || {}).n || '').join(' ')}`
            ),
            k = w.filter(x => t.includes(x)).length;
          if (k) hit.push([k + (norm(n.label).includes(w[0]) ? 0.5 : 0), n]);
        }
      });
    hit.sort((x, y) => y[0] - x[0]);
    near.replaceChildren(
      ...hit.slice(0, 5).map(([, n]) =>
        h(
          'button.chip',
          {
            type: 'button',
            title: 'Diese Untersuchung stattdessen wählen',
            onclick: () => {
              close({ pick: n.id });
            }
          },
          itemLabel(kc, n.id),
          ' ',
          h('small', nf(n.price || 0))
        )
      )
    );
    nearF.hidden = !hit.length;
  };
  const pr = num(
      o.price,
      v => {
        o.price = Math.max(0, v || 0);
        mark();
      },
      { min: 0, step: 5, 'aria-label': 'Preis in Punkten' }
    ),
    PR = [
      [5, 'einfach'],
      [10, 'Labor, Funktion'],
      [20, 'CT, MRT'],
      [30, 'mit KM, invasiv']
    ],
    chips = h(
      'div.chips',
      PR.map(([v, t]) =>
        h(
          'button.chip',
          {
            type: 'button',
            onclick: () => {
              o.price = pr.value = v;
              mark();
            }
          },
          v + ' ',
          h('small', t)
        )
      )
    ),
    mark = () => [...chips.children].forEach((b, i) => b.setAttribute('aria-pressed', String(PR[i][0] === o.price)));
  const drawPic = () =>
    pic.replaceChildren(
      ...(o.media.length
        ? [
            ...o.media.map(id =>
              kindOf(id) === 'image' ? h('img', { src: mediaUrl(id), alt: '' }) : h('span', C.media[id].name || 'Datei')
            ),
            btn('Entfernen', {
              icon: 'x',
              small: true,
              kind: 'ghost',
              onclick: () => {
                o.media = [];
                drawPic();
              }
            })
          ]
        : [
            btn('Bild wählen', {
              icon: 'image-plus',
              small: true,
              onclick: async () => take(await pickFiles('image/*,video/*,audio/*', true))
            }),
            h('span', 'oder hierher ziehen, oder kopieren und einfügen')
          ])
    );
  const take = async files => {
      for (const f of files)
        try {
          o.media.push(await importMedia(f));
        } catch (e) {
          toast(e.message, 'err');
        }
      drawPic();
    },
    paste = e => {
      const f = [...(e.clipboardData || { files: [] }).files];
      if (f.length) {
        e.preventDefault();
        take(f);
      }
    };
  pic.addEventListener('dragover', e => {
    e.preventDefault();
    pic.classList.add('over');
  });
  pic.addEventListener('dragleave', () => pic.classList.remove('over'));
  pic.addEventListener('drop', e => {
    e.preventDefault();
    pic.classList.remove('over');
    take([...e.dataTransfer.files]);
  });
  const tx = area(
      '',
      v => {
        o.text = v;
      },
      { rows: 3, placeholder: 'Was kommt dabei heraus?' }
    ),
    stF = seg(
      o.state,
      [
        ['befund', 'Eigener Befund'],
        ['normal', 'Normalbefund'],
        ['nd', 'Nicht durchführbar']
      ],
      v => {
        o.state = v;
        tx.placeholder = v === 'befund' ? 'Was kommt dabei heraus?' : 'Zusatz, freiwillig';
      },
      'Befundart'
    );
  look();
  mark();
  drawPic();
  document.addEventListener('paste', paste);
  const r = await dlg({
    title: 'Freie Diagnostik',
    cls: 'fdlg',
    body: fin => {
      close = fin;
      return h(
        'div.fd',
        h(
          'p.hint',
          `Die Zeit von ${tn(st.team)} steht, solange dieses Fenster offen ist.${S.mirror ? ' Im Spiegelmodus sehen alle, was du hier tust.' : ''}`
        ),
        field(
          'Untersuchung',
          inp(
            o.name,
            v => {
              o.name = v;
              look();
            },
            { autofocus: true, maxlength: 80, placeholder: 'Zum Beispiel Kapillarmikroskopie' }
          )
        ),
        nearF,
        links,
        h('div.field', h('span.lbl', 'Preis in Punkten'), h('div.fd-price', pr, chips)),
        h('div.field', h('span.lbl', 'Befund'), stF, tx),
        h('div.field', h('span.lbl', 'Bild, freiwillig'), pic)
      );
    },
    actions: [
      ['Abbrechen', null],
      [
        'Befund zeigen',
        () => {
          if (!o.name.trim()) {
            toast('Bitte zuerst einen Namen eintragen.', 'err');
            return false;
          }
          if (o.state === 'befund' && !plain(o.text) && !o.media.length) {
            toast('Bitte einen Befund eintragen oder „Normalbefund“ wählen.', 'err');
            return false;
          }
          return { ok: 1 };
        },
        'primary'
      ]
    ]
  });
  document.removeEventListener('paste', paste);
  if (!P || P.st !== st) return;
  if (r && r.pick) {
    if (run) T.start();
    GM.tree && GM.tree.clear();
    act(() => {
      st.req = r.pick;
      st.read = false;
    });
    GM.tree && GM.tree.show(r.pick);
    return;
  }
  if (!r) {
    if (run) T.start();
    return paint();
  }
  o.name = o.name.trim();
  GM.tree && GM.tree.clear();
  act(() => MODE.klinik.free(o));
}

/* Bewertungsbogen Differentialdiagnosen */
function ddSheet() {
  const M = MODE.dd,
    st = P.st,
    p = rules().dd.pts,
    rows = [
      ...M.imgs().map((x, k) => ['i' + k, `Bild ${k + 1}`, p.img, x.finding]),
      ...PHASES.map(([k, l]) => [k, l, p[k], M.cur()[k]])
    ],
    sums = P.teams.map(() => h('b')),
    rk = P.teams.map(() => h('span')),
    cp = P.teams.map((_, i) =>
      num(
        null,
        v => {
          if (v == null) delete st.over[i];
          else st.over[i] = v;
          upd();
        },
        { 'aria-label': `Contestpunkte ${tn(i)}`, step: 25 }
      )
    );
  const upd = () => {
    for (const r of M.ranks()) {
      sums[r.i].textContent = nf(r.sum);
      rk[r.i].textContent = r.sum || r.own ? r.rank + '.' : '–';
      cp[r.i].placeholder = r.pts;
      if (r.own && document.activeElement !== cp[r.i]) cp[r.i].value = r.pts;
    }
    saveSession();
  };
  const t = h(
    'table.sheet',
    h(
      'thead',
      h(
        'tr',
        h('th', 'Blatt'),
        P.teams.map(x => h('th', x.name))
      )
    ),
    h(
      'tbody',
      rows.map(([k, l, mx, sol], ri) =>
        h(
          'tr',
          h('th', h('b', l), h('small', `max. ${mx}`), !S.mirror && plain(sol) && h('p', plain(sol))),
          P.teams.map((_, i) => {
            const m = (st.marks[i] = st.marks[i] || {}),
              f = num(
                m[k] ?? null,
                v => {
                  m[k] = v == null ? 0 : clamp(v, 0, mx);
                  f.classList.toggle('bad', v != null && (v > mx || v < 0));
                  upd();
                },
                { min: 0, max: mx, step: mx > 5 ? 5 : 1, tabindex: 10 + i * 20 + ri, 'aria-label': `${tn(i)}, ${l}` }
              );
            return h(
              'td',
              f,
              h(
                'button.full',
                {
                  type: 'button',
                  tabindex: -1,
                  title: 'Volle Punktzahl',
                  onclick: () => {
                    m[k] = m[k] === mx ? 0 : mx;
                    f.value = m[k];
                    f.classList.remove('bad');
                    upd();
                  }
                },
                'voll'
              )
            );
          })
        )
      )
    ),
    h(
      'tfoot',
      h(
        'tr',
        h('th', 'Summe'),
        sums.map(x => h('td', x))
      ),
      h(
        'tr',
        h('th', 'Platz'),
        rk.map(x => h('td', x))
      ),
      h(
        'tr',
        h('th', h('b', 'Contestpunkte'), h('small', 'nach Platz, änderbar')),
        cp.map(x => h('td', x))
      )
    )
  );
  upd();
  return h('div.sheetwrap', t);
}

/* Rechte Seite: nur für den Spielleiter */
const lab2 = (kc, n) => {
  const a = (n.labs || []).filter(i => kc.params[i]);
  return a.length
    ? h(
        'table.mini',
        h(
          'tbody',
          a.map(i => {
            const p = kc.params[i],
              f = labFlag(p);
            return h(
              'tr',
              { class: f ? 'ab' : '' },
              h('td', p.n),
              h('td.v', `${p.v}${f === 'h' ? ' ↑' : f === 'l' ? ' ↓' : ''}`),
              h('td', p.u),
              h('td', labRef(p))
            );
          })
        )
      )
    : null;
};
const minis = ids =>
  ids.length
    ? h(
        'div.minis',
        ids
          .filter(i => C.media[i])
          .map(i =>
            kindOf(i) === 'image'
              ? h(
                  'button',
                  {
                    type: 'button',
                    title: 'Vergrößern',
                    onclick: () =>
                      dlg({
                        title: 'Bild',
                        body: h('div.bigimg', h('img', { src: mediaUrl(i), alt: '' })),
                        wide: true,
                        actions: null
                      })
                  },
                  h('img', { src: mediaUrl(i), alt: '' })
                )
              : h('div.mv', ic(kindOf(i) === 'video' ? 'film' : 'volume-2', 26), C.media[i].name)
          )
      )
    : null;
const secret = (title, ...k) => h('section.sec', h('h3', title), k);
const optTxt = (t, x) => (plain(x) ? secret(t, rich(x)) : null);
const jumpRow = (L, m, cur, go) =>
  h(
    'div.jump',
    { role: 'group', 'aria-label': 'Direkt springen' },
    L.map((x, i) =>
      h(
        'button',
        {
          type: 'button',
          class: [i === cur && 'cur', doneOf(m)[x.id] && 'done'].filter(Boolean).join(' '),
          onclick: () => go(i)
        },
        i + 1
      )
    )
  );
const nextPeek = s => {
  const sl = P.st.sl,
    a = s.slides,
    st = sl.i + 1 < a.length ? a[sl.i + 1] : null;
  return [
    a[sl.i] && plain(a[sl.i].note) ? secret('Notizen', rich(a[sl.i].note)) : null,
    st ? secret('Nächste Folie', thumb(st, 340)) : secret('Nächste Folie', h('p.mut', 'Das ist die letzte Folie.'))
  ];
};
const SIDE = {
  blick() {
    const st = P.st,
      M = MODE.blick,
      x = M.cur(),
      L = M.list();
    if (st.ph === 'slides') return nextPeek(x);
    return [
      h(
        'div.sol',
        h('small', 'Lösung'),
        h('h2', x.solution || 'Keine Lösung hinterlegt'),
        plain(x.accept) && h('p', 'Auch richtig: ' + plain(x.accept))
      ),
      minis(x.media),
      optTxt('Erklärung', x.text),
      optTxt('Notizen', x.note),
      secret(
        'Alle Bilder',
        jumpRow(L, 'blick', st.i, i => act(() => M.go(i)))
      )
    ];
  },
  dd() {
    const st = P.st,
      M = MODE.dd,
      x = M.cur();
    if (st.ph === 'slides') return nextPeek(x);
    if (st.ph === 'stop') return [ddSheet()];
    return [
      x.title && h('div.sol', h('small', 'Fall'), h('h2', x.title)),
      secret(
        'Bildbefunde',
        h(
          'ol.imgs',
          M.imgs().map(i => h('li', minis([i.media]), h('span', plain(i.finding) || '–')))
        )
      ),
      ...PHASES.map(([k, l]) => optTxt(l, x[k])),
      optTxt('Notizen', x.note)
    ];
  },
  mc() {
    const st = P.st,
      M = MODE.mc,
      q = M.cur();
    if (st.ph === 'slides') return nextPeek(q);
    if (st.ph === 'board')
      return [
        h('div.sol', h('small', 'Am Zug'), h('h2', tn(st.team))),
        secret(
          'Fortschritt',
          h('p', `${M.ids().filter(i => doneOf('mc')[i]).length} von ${M.ids().length} Fragen gespielt`)
        ),
        S.joker
          ? secret(
              'Joker',
              h(
                'ul.plain',
                P.teams.map((t, i) => h('li', `${t.name}: ${st.jok[i] ? 'verbraucht' : 'verfügbar'}`))
              )
            )
          : null
      ];
    return [
      h('p.qtext', plain(q.text)),
      h(
        'div.gopts',
        q.options.map((o, i) =>
          String(o).trim()
            ? h(
                'button',
                {
                  type: 'button',
                  class: [i === q.correct && 'right', i === st.pick && 'sel'].filter(Boolean).join(' '),
                  disabled: st.ph === 'rev',
                  onclick: () => M.pick(i)
                },
                h('b', LET[i]),
                h('span', plain(o)),
                i === q.correct && h('em', 'richtig')
              )
            : null
        )
      ),
      optTxt('Erklärung', q.expl),
      optTxt('Notizen', q.note)
    ];
  }
};
const GM = { tree: null, treeKey: '' };
function klinikSide() {
  const st = P.st,
    M = MODE.klinik,
    kc = M.cur();
  if (st.ph === 'slides') return h('div.side-in', nextPeek(kc));
  const sol = () =>
    h(
      'div.sol',
      h('small', kc.diagnoses.length > 1 ? 'Lösung (alle nötig)' : 'Lösung'),
      kc.diagnoses.map(d => h('div.dg', h('h2', d.name), plain(d.accept) && h('p', 'Auch richtig: ' + plain(d.accept))))
    );
  if (!KBUSY.includes(st.ph))
    return h(
      'div.side-in',
      !S.mirror && sol(),
      !S.mirror && [
        optTxt('Fallbeschreibung', kc.vignette.text),
        optTxt('Erklärung', kc.explain),
        optTxt('Notizen', kc.note)
      ],
      histBox(kc)
    );
  const key = kc.id + S.mirror + 'x';
  if (GM.treeKey !== key) {
    GM.treeKey = key;
    GM.tree = treeList(kc, {
      pick: pickItem,
      none: freeDlg,
      shown: () => (P.st && P.st.prices && P.st.pg) || '',
      group: (id, on) => {
        const s = P.st;
        if (!s || !s.prices || s.ph !== 'turn') return;
        const G = priceGroups(kc).map(x => x.id),
          r = findItem(kc, id),
          pg = !on
            ? ''
            : [id, ...(r ? r.p.map(x => x.id).reverse() : [])].find(x => G.includes(x)) ||
              (G.includes(id + '_') ? '' : s.pg);
        if (pg !== s.pg)
          act(() => {
            s.pg = pg;
          });
      },
      row: n => {
        const c = P.st && P.st.hist ? P.st.hist.filter(x => x.id === n.id).length : 0;
        return {
          cls: [
            P.st && P.st.req === n.id && 'sel',
            !S.mirror && isAbn(kc, n) && 'ab',
            findingOf(kc, n.id).state === 'leer' && 'leer'
          ]
            .filter(Boolean)
            .join(' '),
          right: [c ? h('span.cnt', c + '×') : null, h('span.pr', nf(n.price || 0))]
        };
      }
    });
  }
  GM.tree.upd();
  const id = st.req || st.shown,
    fr = freeOf(id),
    it = fr ? { n: { price: 0, labs: [] } } : id && findItem(kc, id),
    f = fr || (it && findingOf(kc, id));
  const det = S.mirror
    ? histBox(kc)
    : h(
        'div.det',
        it
          ? [
              h('h3', dxLabel(kc, id), h('span.pr', st.req ? `kostet ${nf(it.n.price || 0)}` : 'auf dem Beamer')),
              h(
                'p.state',
                { class: f.state },
                f.state === 'normal' && itemAbnormal(kc, it.n)
                  ? 'Laborwerte, teils auffällig'
                  : STATETXT[f.state] || 'Befund'
              ),
              plain(f.text) && rich(f.text),
              lab2(kc, it.n),
              minis(f.media)
            ]
          : h(
              'p.mut',
              'Untersuchung in der Liste anklicken oder suchen und mit der Eingabetaste wählen. Der Punkt markiert auffällige Befunde.'
            ),
        sol(),
        optTxt('Notizen', kc.note),
        histBox(kc)
      );
  return h('div.side-split', GM.tree.el, det);
}
function histBox(kc) {
  const st = P.st;
  if (!st.hist.length) return null;
  return secret(
    'Bisher angefordert',
    h(
      'ul.hist',
      st.hist
        .map(x =>
          h(
            'li',
            h('span', `${tn(x.i)}: ${dxLabel(kc, x.id)}`),
            h('i', sgn(-x.c)),
            [...KBUSY, 'vig'].includes(st.ph) &&
              btn('', {
                icon: 'eye',
                kind: 'ghost',
                small: true,
                title: 'Kostenlos noch einmal zeigen',
                onclick: () =>
                  act(() => {
                    st.shown = x.id;
                    st.prices = st.vig = false;
                    if (st.ph !== 'turn') {
                      st.ph = 'turn';
                      T.off();
                    }
                  })
              })
          )
        )
        .reverse()
    )
  );
}
function menuSide() {
  const box = h('div.side-in'),
    teams = h('div.teamset');
  const draw = () => {
    teams.replaceChildren(
      ...P.teams.map((t, i) =>
        h(
          'div.ti',
          h('span', i + 1),
          inp(
            t.name,
            v => {
              t.name = v.trim() ? v : `Team ${i + 1}`;
              S.teams[i] = t.name;
              saveS();
              saveSession();
              paintStages();
              paintCards();
            },
            { maxlength: 28, 'aria-label': `Name von Team ${i + 1}` }
          )
        )
      )
    );
  };
  const setN = n => {
    S.nTeams = +n;
    saveS();
    while (P.teams.length < n)
      P.teams.push({ name: S.teams[P.teams.length] || `Team ${P.teams.length + 1}`, score: 0 });
    P.teams.length = n;
    draw();
    saveSession();
    paint();
  };
  draw();
  box.append(
    secret(
      'Spielmodus wählen',
      h(
        'div.mlist',
        MODES.map(m => {
          const n = modeCount(C, m.id),
            d = n && modeDone(m.id);
          return h(
            'button',
            {
              type: 'button',
              disabled: !n,
              class: d ? 'done' : '',
              onclick: async () => {
                if (
                  d &&
                  !(await ask(
                    'Noch einmal spielen?',
                    `„${m.name}“ ist schon gespielt. Die bisherigen Punkte bleiben bestehen.`,
                    'Wiederholen'
                  ))
                )
                  return;
                startMode(m.id);
              }
            },
            h('span.tile', ic(MODEIC[m.id], 24)),
            h('b', m.name),
            h('span', d ? 'gespielt, wiederholen' : P.park[m.id] ? 'unterbrochen, fortsetzen' : modeInfo(C, m.id))
          );
        })
      )
    ),
    secret(
      'Teams',
      h(
        'div.row',
        h('span.lbl', 'Anzahl'),
        seg(
          P.teams.length,
          [1, 2, 3, 4, 5, 6].map(n => [n, String(n)]),
          setN,
          'Anzahl der Teams'
        )
      ),
      teams
    ),
    secret(
      'Punkteanzeige auf dem Beamer',
      seg(
        S.scoreMode,
        [
          ['dauerhaft', 'Dauerhaft'],
          ['halbzeit', 'Halbzeit und Ende'],
          ['ende', 'Nur am Ende']
        ],
        v => {
          S.scoreMode = v;
          saveS();
          paint();
        },
        'Punkteanzeige'
      )
    ),
    h(
      'div.row.wrap',
      btn('Zwischenstand zeigen', {
        icon: 'trophy',
        onclick: () =>
          act(() => {
            P.rank = { title: 'Zwischenstand' };
          })
      }),
      btn('Punkte auf null', {
        icon: 'rotate-ccw',
        onclick: async () => {
          if (
            await ask(
              'Neues Spiel beginnen?',
              'Alle Punkte und der Spielfortschritt werden zurückgesetzt. Die Teamnamen bleiben.',
              'Zurücksetzen',
              'danger'
            )
          )
            act(() => {
              const t = P.teams;
              P = newPlay();
              P.teams = t.map(x => ({ name: x.name, score: 0 }));
              T.off();
            });
        }
      })
    )
  );
  return box;
}

/* Aufbau der Ansicht */
let gm = null;
function openPlay(resume) {
  if (!P) P = newPlay();
  const key = (C.meta.created || '') + (C.meta.title || '');
  if (!resume) {
    if (P.caseKey !== key) {
      P.done = {};
      P.park = {};
    }
    P.st = null;
    P.rank = null;
    T.off();
  }
  P.caseKey = key;
  P.blank = false;
  U.length = 0;
  Ink.s = {};
  Ink.tool = '';
  Zoom.k = 1;
  GM.treeKey = '';
  DB.get('playcase').then(async old => {
    try {
      await DB.set('playcase', { blob: await packCase(clone(C), false), name: F.name });
    } catch {
      /* Speicher voll */
    }
  });
  buildGM();
  saveSession();
  paint();
}
function buildGM() {
  if (gm && gm.stage) gm.stage.destroy();
  const m = S.mirror;
  document.body.className = m ? 'mode-mirror' : 'mode-gm';
  gm = {
    host: h('div.host'),
    ctrl: h('div.ctrl'),
    say: h('p.say', { 'aria-live': 'polite' }),
    side: h('div.side'),
    cards: h('div.cards'),
    top: h('header.bar'),
    tb: h('div.tb'),
    key: '',
    ref: null
  };
  const time = h(
    'div.gmt',
    h('b#gmtime', '–'),
    btn('', {
      icon: 'play',
      id: 'gmtimebtn',
      title: 'Zeit anhalten oder weiterlaufen lassen',
      onclick: () => {
        T.toggle();
        saveSession();
        paint();
      }
    }),
    h(
      'button.btn.small',
      {
        type: 'button',
        title: '10 Sekunden mehr',
        onclick: () => {
          if (T.total) {
            T.add(10);
            if (P.st && P.st.ph === 'turn') paint();
          }
        }
      },
      '+10 s'
    )
  );
  const root = h(
    'div.gm',
    { class: m ? 'mirror' : '' },
    gm.top,
    h(
      'div.gm-main',
      h('div.gm-left', h('div.pv', gm.host), h('div.tools', time, gm.tb), h('div.gm-act', gm.say, gm.ctrl)),
      gm.side
    ),
    gm.cards
  );
  /* Nach einem Mausklick darf der Knopf den Fokus nicht behalten, sonst löst die Eingabetaste ihn noch einmal aus */
  root.addEventListener(
    'click',
    e => {
      const b = e.detail > 0 && e.target.closest('button');
      if (b) b.blur();
    },
    true
  );
  $('#app').replaceChildren(root);
  gm.stage = new Stage(gm.host, 'preview');
}
const toolBtn = (id, icon, title) =>
  btn('', {
    icon,
    title,
    kind: Ink.tool === id ? 'on' : 'ghost',
    small: true,
    'aria-pressed': String(Ink.tool === id),
    onclick: () => {
      Ink.tool = Ink.tool === id ? '' : id;
      if (id === 'zoom' && !Ink.tool) {
        Zoom.k = 1;
      }
      paint();
    }
  });
function paintGM() {
  if (!gm || !document.body.contains(gm.host)) return;
  const M = P.st && MODE[P.st.m],
    m = S.mirror,
    on = Beamer.on;
  refill(gm.top, [
    btn(P.st || P.rank ? 'Übersicht' : 'Startseite', {
      icon: 'chevron-left',
      kind: 'ghost',
      onclick: () => (P.st || P.rank ? leaveMode() : goHome())
    }),
    h(
      'div.ttl',
      h('b', P.st ? M.name : m ? 'Moduswahl' : C.meta.title || 'Unbenannter Fall'),
      !m && P.st && h('span', C.meta.title)
    ),
    h('span.grow'),
    btn('', {
      icon: 'undo-2',
      kind: 'ghost',
      title: 'Letzten Schritt zurücknehmen (Z)',
      disabled: !U.length,
      onclick: undo
    }),
    btn('', { icon: 'list', kind: 'ghost', title: 'Punkteverlauf', onclick: showLog }),
    btn('', {
      icon: P.blank ? 'eye' : 'eye-off',
      kind: P.blank ? 'on' : 'ghost',
      title: P.blank ? 'Beamer wieder zeigen (V)' : 'Beamer verdunkeln (V)',
      onclick: () => {
        P.blank = !P.blank;
        paint();
      }
    }),
    !m && btn('Bearbeiten', { icon: 'pencil', kind: 'ghost', onclick: () => openEditor() }),
    btn('', { icon: 'circle-help', kind: 'ghost', title: 'Tasten und Hilfe', onclick: showKeys }),
    btn('', { icon: 'settings', kind: 'ghost', title: 'Einstellungen', onclick: () => showSettings() }),
    m
      ? btn('Vollbild', {
          icon: 'maximize',
          onclick: () => {
            const d = document;
            if (d.fullscreenElement) d.exitFullscreen();
            else d.documentElement.requestFullscreen && d.documentElement.requestFullscreen().catch(() => {});
          }
        })
      : btn(on ? 'Beamer verbunden' : 'Beamer öffnen', {
          icon: 'monitor',
          kind: on ? 'okb' : 'primary',
          onclick: () => (on ? Beamer.w.focus() : Beamer.open())
        })
  ]);
  const c = P.rank
    ? [
        {
          l: P.rank.end || !P.st ? 'Zur Übersicht' : 'Weiter',
          kind: 'primary',
          on: () =>
            act(() => {
              P.rank = null;
            })
        }
      ]
    : M
      ? M.ctrl().filter(Boolean)
      : [];
  gm.acts = c;
  gm.say.textContent = P.rank
    ? 'Der Beamer zeigt den Zwischenstand.'
    : M
      ? M.say()
      : m
        ? 'Modus auf der Bühne anklicken.'
        : on
          ? 'Der Beamer zeigt die Übersicht. Rechts einen Spielmodus wählen.'
          : 'Zuerst „Beamer öffnen“, dann rechts einen Spielmodus wählen.';
  const klp =
    P.st && P.st.m === 'klinik' && P.st.ph === 'solve' && MODE.klinik.cur().diagnoses.length > 1 && !m
      ? h(
          'div.dgs',
          MODE.klinik.cur().diagnoses.map(d => {
            const o = P.st.found.includes(d.id);
            return h(
              'button.dgb',
              {
                type: 'button',
                'aria-pressed': String(o),
                onclick: () =>
                  act(() => {
                    P.st.found = o ? P.st.found.filter(x => x !== d.id) : [...P.st.found, d.id];
                  })
              },
              ic(o ? 'check' : 'square', 18),
              d.name
            );
          })
        )
      : null;
  refill(gm.ctrl, [
    klp,
    h(
      'div.bts',
      c.map((a, i) =>
        h(
          'button.big',
          { type: 'button', class: a.kind || '', disabled: a.dis === true, onclick: () => gm.acts[i].on() },
          a.icon && ic(a.icon),
          h('span', a.l),
          a.pts != null && h('b.pt', sgn(a.pts)),
          a.kind === 'primary' ? h('kbd', 'Enter') : a.key ? h('kbd', a.key) : null
        )
      )
    )
  ]);
  refill(
    gm.tb,
    h('span.grow'),
    toolBtn('ptr', 'mouse-pointer-2', 'Zeiger auf dem Beamer'),
    toolBtn('pen', 'pencil', 'Stift'),
    Ink.tool === 'pen'
      ? h(
          'span.cols',
          ['#d22f2f', '#1f5fbf', '#f2b705', '#14181f', '#ffffff'].map(k =>
            h('button', {
              type: 'button',
              'aria-label': 'Stiftfarbe',
              class: Ink.color === k ? 'cur' : '',
              style: { background: k },
              onclick: () => {
                Ink.color = k;
                paint();
              }
            })
          )
        )
      : '',
    toolBtn('erase', 'eraser', 'Radiergummi'),
    toolBtn('zoom', 'search', 'Lupe: auf die Bühne klicken'),
    btn('', {
      icon: 'trash-2',
      kind: 'ghost',
      small: true,
      title: 'Zeichnungen auf dieser Ansicht löschen',
      disabled: !(Ink.s[gm.stage.key] || []).length,
      onclick: () => {
        delete Ink.s[gm.stage.key];
        paintInk();
        paint();
      }
    }),
    !P.rank && P.st
      ? btn('Zwischenstand', {
          icon: 'trophy',
          kind: 'ghost',
          small: true,
          onclick: () =>
            act(() => {
              T.pause();
              P.rank = { title: 'Zwischenstand' };
            })
        })
      : ''
  );
  const st = P.st,
    showSide = !m || (st && st.m === 'klinik' && KBUSY.includes(st.ph));
  gm.side.hidden = !showSide;
  const sk = !showSide
    ? 'x'
    : !st
      ? 'menu' + JSON.stringify([P.done, Object.keys(P.park), P.teams.length, C.meta.title])
      : st.m === 'dd' && st.ph === 'stop'
        ? 'sheet' + st.i + P.teams.length
        : JSON.stringify([st, P.teams.map(t => t.name), P.done[st.m]]);
  /* Zurücknehmen erzeugt einen neuen Spielstand. Gleich aussehende Felder würden sonst in den alten schreiben. */
  const ref = st || P;
  if (gm.key !== sk || gm.ref !== ref) {
    const y = gm.side.scrollTop,
      tl = GM.tree && $('.tl-list', gm.side),
      ty = tl ? tl.scrollTop : 0,
      foc =
        GM.tree && document.activeElement && GM.tree.el.contains(document.activeElement)
          ? document.activeElement
          : null,
      same = gm.key && gm.key[0] === sk[0];
    gm.key = sk;
    gm.ref = ref;
    gm.side.replaceChildren(
      !showSide ? '' : !st ? menuSide() : st.m === 'klinik' ? klinikSide() : h('div.side-in', SIDE[st.m]())
    );
    if (same) gm.side.scrollTop = y;
    const t2 = $('.tl-list', gm.side);
    if (t2) t2.scrollTop = ty;
    if (foc && foc.isConnected) foc.focus({ preventScroll: true });
  }
  paintCards();
  requestAnimationFrame(() => gm && gm.stage && gm.stage.scale());
}
function paintCards() {
  if (!gm) return;
  const st = P.st,
    M = st && MODE[st.m],
    canTurn =
      st && ((st.m === 'mc' && st.ph === 'board') || (st.m === 'klinik' && (st.ph === 'ready' || st.ph === 'vig')));
  gm.cards.style.gridTemplateColumns = `repeat(${P.teams.length},minmax(0,1fr))`;
  refill(
    gm.cards,
    P.teams.map((t, i) => {
      const b = M && M.buzz && !P.rank && M.canBuzz(i),
        act1 = canTurn
          ? () =>
              act(() => {
                P.st.team = i;
              })
          : b
            ? () => buzz(i)
            : null,
        turn =
          st &&
          !P.rank &&
          (st.m === 'mc'
            ? st.team === i
            : st.m === 'klinik'
              ? st.team === i && st.ph !== 'solved' && st.ph !== 'slides'
              : false),
        bz =
          st &&
          ((st.m === 'blick' && st.ph === 'buzz' && st.team === i) ||
            (st.m === 'klinik' && st.ph === 'solve' && st.by === i)),
        qd = st && st.m === 'klinik' && ['turn', 'solve'].includes(st.ph) && st.q[0] === i && st.by !== i,
        lk = st && st.m === 'blick' && st.lock.includes(i) && st.ph !== 'solved' && st.ph !== 'slides';
      return h(
        'div.card',
        {
          class: [turn && 'turn', bz && 'buzz', lk && 'lock', b && st.ph === 'stop' && 'pick'].filter(Boolean).join(' ')
        },
        h(
          'button.cb',
          {
            type: 'button',
            disabled: !act1,
            onclick: act1,
            'aria-label': `${t.name}, ${canTurn ? 'an die Reihe setzen' : 'buzzern'}`
          },
          h('span.nm', t.name),
          h(
            'small',
            bz
              ? 'antwortet'
              : qd
                ? 'gebuzzert, löst als Nächstes'
                : lk
                  ? 'gesperrt'
                  : canTurn
                    ? turn
                      ? 'ist am Zug'
                      : 'an die Reihe setzen'
                    : b
                      ? (st.ph === 'stop'
                          ? 'war zuerst, Taste '
                          : st.m === 'klinik' && turn
                            ? 'am Zug, Taste '
                            : 'Buzzer, Taste ') + keyName(S.keys[i])
                      : turn
                        ? 'am Zug'
                        : '\u00a0'
          )
        ),
        h('button.sc', { type: 'button', title: 'Punkte oder Name ändern', onclick: () => editTeam(i) }, pts(t.score))
      );
    })
  );
}
function editTeam(i) {
  const t = P.teams[i];
  let name = t.name,
    d = 0,
    why = '';
  const out = h('b', pts(t.score)),
    f = num(
      null,
      v => {
        d = v || 0;
        show();
      },
      { placeholder: '0', autofocus: true, step: 5 }
    ),
    show = () => {
      out.textContent = `${pts(t.score)} ${sgn(d)} = ${pts(S.minZero ? Math.max(0, t.score + d) : t.score + d)}`;
    };
  dlg({
    title: t.name,
    body: h(
      'div.form',
      field(
        'Name',
        inp(
          name,
          v => {
            name = v;
          },
          { maxlength: 28 }
        )
      ),
      field('Punkte dazu oder weg', f),
      h(
        'div.row.wrap',
        [-25, -15, -5, 5, 15, 25].map(n =>
          btn(sgn(n), {
            small: true,
            onclick: () => {
              d += n;
              f.value = d;
              show();
            }
          })
        )
      ),
      field(
        'Grund (erscheint im Verlauf)',
        inp('', v => {
          why = v;
        })
      ),
      h('p.calc', out)
    ),
    actions: [
      ['Abbrechen', null],
      ['Übernehmen', true, 'primary']
    ]
  }).then(r => {
    if (!r) return;
    act(() => {
      t.name = name.trim() || t.name;
      S.teams[i] = t.name;
      saveS();
      if (d) award(i, d, why || 'von Hand geändert');
    });
  });
}
function showLog() {
  dlg({
    title: 'Punkteverlauf',
    wide: true,
    body: P.log.length
      ? h(
          'div.scroll',
          h(
            'table.log',
            h(
              'thead',
              h(
                'tr',
                ['Zeit', 'Team', 'Punkte', 'Wofür'].map(x => h('th', x))
              )
            ),
            h(
              'tbody',
              [...P.log]
                .reverse()
                .map(l => h('tr', h('td', fmtTime(l.t)), h('td', l.n), h('td.n', sgn(l.d)), h('td', l.why)))
            )
          )
        )
      : h('p', 'Noch keine Punkte vergeben.')
  });
}
/* Tasten und Buzzer: Tastatur-Buzzer melden sich als Tasten, Gamepad-Buzzer über die Gamepad-Schnittstelle */
const keyName = k => {
  if (!k) return '–';
  const [t, v] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)];
  return t === 'key'
    ? v === ' '
      ? 'Leertaste'
      : v.length === 1
        ? v.toUpperCase()
        : v
    : t === 'code'
      ? v.replace(/^Numpad/, 'Ziffernblock ')
      : 'Buzzer ' + v.replace('/', '.');
};
let learn = null;
const FIXED = {
  ' ': 1,
  Enter: 1,
  Escape: 1,
  Tab: 1,
  r: 1,
  f: 1,
  z: 1,
  v: 1,
  d: 1,
  p: 1,
  l: 1,
  b: 1,
  g: 1,
  ArrowLeft: 1,
  ArrowRight: 1
};
const evKeys = e => ['code:' + e.code, 'key:' + (e.key.length === 1 ? e.key.toLowerCase() : e.key)];
const EXTRA = '#$%&§';
function onKey(e) {
  if (learn) {
    if (e.key === 'Escape') {
      learn(null);
    } else if (!e.repeat && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) {
      if (FIXED[e.key.length === 1 ? e.key.toLowerCase() : e.key])
        toast('Diese Taste ist schon für die Steuerung belegt.', 'err');
      else
        learn(/^Numpad/.test(e.code) ? 'code:' + e.code : 'key:' + (e.key.length === 1 ? e.key.toLowerCase() : e.key));
    }
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  if (!P || !gm || !gm.host.isConnected || e.defaultPrevented) return;
  const tg = e.target,
    typing = tg && tg.closest && tg.closest('input,textarea,select,[contenteditable="true"]'),
    inD = document.querySelector('dialog[open]');
  if (inD || e.metaKey || (e.ctrlKey && e.key !== 'z') || e.altKey) return;
  if (typing && !(tg.type === 'search' && e.key === 'Enter' && !tg.value)) return;
  const ks = evKeys(e),
    bi = S.keys.findIndex(k => ks.includes(k));
  if (bi >= 0 && bi < P.teams.length) {
    e.preventDefault();
    if (!e.repeat) buzz(bi);
    return;
  }
  if (e.repeat) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key,
    onb = tg && tg.closest && tg.closest('button'),
    acts = gm.acts || [];
  const run = a => {
    if (a && a.dis !== true) {
      e.preventDefault();
      a.on();
      return true;
    }
  };
  if ((k === ' ' || k === 'Enter') && canHalt()) {
    e.preventDefault();
    if (onb) onb.blur();
    halt();
    return;
  }
  if (k === ' ') {
    e.preventDefault();
    if (onb) onb.blur();
    T.toggle();
    saveSession();
    paint();
    return;
  }
  if (k === 'Enter') {
    if (
      onb &&
      onb.ownerDocument === document &&
      !gm.ctrl.contains(onb) &&
      onb.matches('.tl-i,.tl-g,.mlist button,.bar button')
    )
      return;
    run(acts.find(a => a.kind === 'primary'));
    return;
  }
  if (k === 'z') {
    e.preventDefault();
    return undo();
  }
  if (k === 'v') {
    P.blank = !P.blank;
    return paint();
  }
  if (P.st && P.st.m === 'mc' && ['q', 'lock'].includes(P.st.ph)) {
    const n = LET.toLowerCase().indexOf(k);
    if (n >= 0 && String(MODE.mc.cur().options[n] || '').trim()) {
      e.preventDefault();
      return MODE.mc.pick(n);
    }
  }
  if (k === '/') {
    if (GM.tree && GM.tree.el.isConnected) {
      e.preventDefault();
      GM.tree.focus();
    }
    return;
  }
  if (P.st && P.st.ph === 'slides') {
    if (['ArrowRight', 'PageDown', 'ArrowDown'].includes(k)) {
      e.preventDefault();
      if (!slEnd()) slGo(1);
      return;
    }
    if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(k)) {
      e.preventDefault();
      return slGo(-1);
    }
  }
  if (k === 'ArrowRight' && P.st && P.st.ph === 'sol') return run(acts.find(a => a.kind === 'primary'));
  const map = { r: 'R', f: 'F', d: 'D', p: 'P', l: 'L', b: 'B', g: 'G', ArrowLeft: '←' };
  if (map[k]) run(acts.find(a => a.key === map[k]));
}
document.addEventListener('keydown', onKey);
document.addEventListener('pointerdown', haltClick);
const Pads = {
  prev: {},
  on: false,
  poll() {
    if (!this.on) return;
    try {
      for (const g of navigator.getGamepads()) {
        if (!g) continue;
        const p = this.prev[g.index] || (this.prev[g.index] = []);
        g.buttons.forEach((b, j) => {
          const d = b.pressed || b.value > 0.5;
          if (d && !p[j]) {
            const id = `pad:${g.index + 1}/${j + 1}`;
            if (learn) learn(id);
            else {
              const i = S.keys.indexOf(id);
              if (i >= 0) buzz(i);
            }
          }
          p[j] = d;
        });
      }
    } catch {
      /* nicht verfügbar */
    }
  }
};
addEventListener('gamepadconnected', e => {
  Pads.on = true;
  toast(`Buzzer erkannt: ${e.gamepad.id.slice(0, 60)}`);
});
setInterval(() => Pads.poll(), 16);
function showKeys() {
  const R1 = [
    ['Enter', 'Hervorgehobene Schaltfläche'],
    ['Leertaste', 'Zeit anhalten oder weiter'],
    S.buzzMode === 'stopp' && ['Klick', 'Stopp, solange ein Bild gezeigt wird (auch Enter und Leertaste)'],
    ['R / F', 'Richtig oder falsch'],
    ['D / P', 'Diagnose stellen oder passen'],
    ['L / B', 'Preisliste oder Fallbeschreibung'],
    ['G', 'Freie Diagnostik'],
    ['A bis E', 'Antwort einloggen'],
    ['← / →', 'Folien blättern'],
    ['/', 'Diagnostik suchen'],
    ['V', 'Beamer verdunkeln'],
    ['Z', 'Letzten Schritt zurücknehmen'],
    ['Umschalt F', 'Vollbild im Beamer-Fenster']
  ].filter(Boolean);
  dlg({
    title: 'Tasten und Hilfe',
    wide: true,
    body: h(
      'div.two',
      h(
        'section',
        h('h3', 'Tasten'),
        h(
          'table.keys',
          R1.map(([k, t]) => h('tr', h('td', h('kbd', k)), h('td', t)))
        ),
        h('h3', 'Buzzer'),
        h(
          'table.keys',
          (P ? P.teams.map(t => t.name) : S.teams.slice(0, S.nTeams)).map((t, i) =>
            h('tr', h('td', h('kbd', keyName(S.keys[i]))), h('td', t))
          )
        ),
        btn('Buzzer anlernen', { icon: 'gamepad-2', onclick: () => showSettings('buzzer') })
      ),
      h(
        'section',
        h('h3', 'Beamer einrichten'),
        h(
          'ol',
          h('li', 'Beamer per Kabel verbinden.'),
          h(
            'li',
            'Auf dem Mac: Systemeinstellungen, Displays, den Beamer als „Erweiterte Anzeige“ verwenden (nicht synchronisieren).'
          ),
          h(
            'li',
            '„Beamer öffnen“ klicken und die Nachfrage zur Fensterverwaltung erlauben. Das Fenster erscheint dann direkt auf dem Beamer.'
          ),
          h('li', 'Im Beamer-Fenster einmal klicken, damit es den ganzen Bildschirm füllt.')
        ),
        h('h3', 'Online spielen'),
        h('p', 'In der Videokonferenz nur das Fenster „PEC Beamer“ teilen, nicht den ganzen Bildschirm.'),
        h('h3', 'Bildschirm spiegeln'),
        h(
          'p',
          'In den Einstellungen „Spiegelmodus“ wählen. Dann zeigt die App keine Lösungen, und eine Person aus der Jury nutzt das Lösungs-PDF.'
        ),
        h('h3', 'Dateien'),
        h(
          'p',
          'Chrome und Edge speichern direkt in die geöffnete .pec-Datei. Safari und Firefox legen beim Speichern eine neue Datei im Ordner „Downloads“ ab.'
        ),
        h('h3', 'Über die App'),
        h('p', PROJEKT.hinweis),
        h('p', PROJEKT.preise),
        h(
          'p',
          `PEC-App ${APP_VERSION}, © ${PROJEKT.jahr} ${PROJEKT.halter}. Der Programmcode steht unter der MIT-Lizenz, Texte und Vorlagen unter CC BY 4.0.`,
          PROJEKT.repo && [
            ' ',
            h('a', { href: PROJEKT.repo, target: '_blank', rel: 'noopener' }, 'Quelltext und neue Versionen')
          ]
        ),
        h('details.lic', h('summary', 'Alle Lizenzen und Bildnachweise'), h('pre', { tabindex: 0 }, LIZENZEN))
      )
    )
  });
}
