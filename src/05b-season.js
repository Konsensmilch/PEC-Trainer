/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Jahreszeiten: kleine Szenen für Startseite, Moduswahl und Wartebild. Während gespielt wird, erscheint nichts davon.
   Die Landschaft ist ein SVG am unteren Rand, bewegte Kleinigkeiten zeichnet eine Leinwand darüber. */
const SEASONS = [
  ['winter', 'Winter', 'snowflake'],
  ['fruehling', 'Frühling', 'flower-2'],
  ['sommer', 'Sommer', 'sun'],
  ['herbst', 'Herbst', 'cloud-rain'],
  ['halloween', 'Halloween', 'ghost'],
  ['weihnachten', 'Weihnachten', 'tree-pine'],
  ['silvester', 'Silvester', 'party-popper']
];
function seasonByDate(d = new Date()) {
  const m = d.getMonth() + 1,
    t = d.getDate();
  if (m === 12) return t <= 26 ? 'weihnachten' : 'silvester';
  if (m === 1 && t === 1) return 'silvester';
  if ((m === 10 && t >= 24) || (m === 11 && t === 1)) return 'halloween';
  return m <= 2 ? 'winter' : m <= 5 ? 'fruehling' : m <= 8 ? 'sommer' : 'herbst';
}
const seasonNow = () => (S.season === 'aus' ? '' : SEASONS.some(s => s[0] === S.season) ? S.season : seasonByDate());
const seasonName = k => (SEASONS.find(s => s[0] === k) || [0, 'Aus'])[1];

const Scene = {
  /* Bausteine; gezeichnet wird auf 1600 × 420, Grundlinie unten */
  p: (d, fill, o = '') => `<path d="${d}" fill="${fill}" ${o}/>`,
  c: (x, y, r, fill, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${o}/>`,
  r: (x, y, w, hh, fill, rx = 0, o = '') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${rx}" fill="${fill}" ${o}/>`,
  l: (d, stroke, w, o = '') =>
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`,
  sky(id, col, a = 0.9, y = 0) {
    return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="0"/><stop offset="1" stop-color="${col}" stop-opacity="${a}"/></linearGradient></defs><rect y="${y}" width="1600" height="${420 - y}" fill="url(#${id})"/>`;
  },
  fir(x, y, s, a, snow) {
    const t = (k, w, hh) =>
      `M${x - w * s} ${y - k * s}L${x} ${y - (k + hh) * s}L${x + w * s} ${y - k * s}Q${x} ${y - (k - 9) * s} ${x - w * s} ${y - k * s}Z`;
    let o = this.r(x - 5 * s, y - 16 * s, 10 * s, 20 * s, '#7a5a44', 2);
    for (const [k, w, hh] of [
      [12, 42, 58],
      [44, 34, 52],
      [74, 25, 46]
    ]) {
      o += this.p(t(k, w, hh), a, `stroke="${a}" stroke-width="${5 * s}" stroke-linejoin="round"`);
      if (snow)
        o += this.p(
          `M${x - w * 0.46 * s} ${y - (k + hh * 0.54) * s}L${x} ${y - (k + hh + 2) * s}L${x + w * 0.46 * s} ${y - (k + hh * 0.54) * s}q${-w * 0.16 * s} ${8 * s} ${-w * 0.31 * s} 0q${-w * 0.15 * s} ${9 * s} ${-w * 0.3 * s} 0q${-w * 0.16 * s} ${8 * s} ${-w * 0.31 * s} 0Z`,
          snow
        );
    }
    return o;
  },
  tree(x, y, s, trunk, leaf, leaf2) {
    return (
      this.l(
        `M${x} ${y}C${x - 3 * s} ${y - 40 * s} ${x + 4 * s} ${y - 60 * s} ${x} ${y - 100 * s}M${x} ${y - 52 * s}L${x + 26 * s} ${y - 84 * s}M${x} ${y - 66 * s}L${x - 24 * s} ${y - 92 * s}`,
        trunk,
        11 * s
      ) +
      [
        [0, 128, 46, leaf],
        [-40, 104, 34, leaf2],
        [40, 100, 36, leaf2],
        [-18, 152, 32, leaf],
        [24, 150, 30, leaf2],
        [0, 104, 30, leaf]
      ]
        .map(([a, b, r, f]) => this.c(x + a * s, y - b * s, r * s, f))
        .join('')
    );
  },
  house(x, y, w, hh, wall, roof, win, snow) {
    const rf = hh * 0.62;
    let o =
      this.r(x, y - hh, w, hh + 6, wall, 3) +
      this.p(
        `M${x - 9} ${y - hh + 2}L${x + w / 2} ${y - hh - rf}L${x + w + 9} ${y - hh + 2}Z`,
        roof,
        `stroke="${roof}" stroke-width="6" stroke-linejoin="round"`
      );
    if (snow)
      o += this.l(`M${x - 8} ${y - hh - 2}L${x + w / 2} ${y - hh - rf - 3}L${x + w + 8} ${y - hh - 2}`, snow, 9);
    const n = Math.max(1, Math.round(w / 34)),
      g = w / (n + 1);
    for (let i = 1; i <= n; i++) o += this.r(x + g * i - 7, y - hh * 0.74, 14, 19, win, 3, 'class="glow"');
    return o + this.r(x + w / 2 - 8, y - 26, 16, 32, roof, 3);
  },
  /* Zeichen auf dem Segel: ein eigenes Logo, wenn beim Bauen eins angegeben wurde (LOGO), sonst eine Pulslinie */
  logo() {
    if (!LOGO) return this.l('M64 86H112L124 64L144 112L162 74L170 86H236', '#004b5a', 7);
    const p = LOGO.d.map(d => `<path d="${d}" fill="${LOGO.fill}"/>`).join('');
    return `<svg x="38" y="38" width="224" height="89.600" viewBox="${LOGO.box}">${p}</svg>`;
  },
  /* Kogge mit weißem Rahsegel. Das Logo sitzt vollständig und unverändert auf weißem Grund. */
  boat() {
    return `<g class="boat"><g class="bob">${this.l('M150 176L150 6', '#8a6242', 8)}${this.l('M150 30L40 172M150 30L262 170', '#a68a6d', 2.2)}${this.p('M150 6l38 7-38 9z', '#c8102e')}${this.p('M26 26h248q-11 54 0 118q-124 14-248 0q11-60 0-118z', '#fff', 'stroke="#cfd8dd" stroke-width="2.5"')}${this.l('M18 26H282', '#8a6242', 7)}${this.logo()}${this.p('M14 170q18 9 40 10h188q26-1 46-14l-22 44q-8 14-26 14H72q-20 0-30-14z', '#7c4f31')}${this.l('M32 190q14 5 28 5h176q20 0 38-9', '#a87650', 5)}${[82, 122, 162, 202].map(x => this.c(x, 203, 5, '#e9d3b4')).join('')}</g></g>`;
  },
  gate(x, y, s, a, b, win) {
    /* Holstentor, vereinfacht */
    const tw = k => {
      const X = x + k * s;
      return (
        this.r(X, y - 118 * s, 62 * s, 122 * s, a) +
        this.p(`M${X - 5 * s} ${y - 116 * s}L${X + 31 * s} ${y - 204 * s}L${X + 67 * s} ${y - 116 * s}Z`, b) +
        this.l(`M${X + 31 * s} ${y - 204 * s}v${-15 * s}`, b, 2.5 * s) +
        [0, 1, 2]
          .map(r =>
            [0, 1, 2]
              .map(i => this.r(X + (9 + i * 17) * s, y - (98 - r * 34) * s, 9 * s, 17 * s, win, 4 * s, 'class="glow"'))
              .join('')
          )
          .join('')
      );
    };
    let st = `M${x + 58 * s} ${y - 100 * s}`;
    for (const [dx, hh] of [
      [0, 126],
      [14, 126],
      [14, 144],
      [28, 144],
      [28, 160],
      [48, 160],
      [48, 144],
      [62, 144],
      [62, 126],
      [76, 126],
      [76, 0]
    ])
      st += `L${x + (58 + dx) * s} ${y - hh * s}`;
    return (
      this.p(st + `L${x + 58 * s} ${y}Z`, a) +
      tw(0) +
      tw(130) +
      this.p(`M${x + 80 * s} ${y + 4}V${y - 34 * s}a${16 * s} ${16 * s} 0 0 1 ${32 * s} 0V${y + 4}Z`, b)
    );
  },
  spire(x, y, w, hh, top, a, b) {
    return (
      this.r(x - w / 2, y - hh, w, hh + 6, a) +
      this.p(`M${x - w / 2 - 3} ${y - hh + 1}L${x} ${y - hh - top}L${x + w / 2 + 3} ${y - hh + 1}Z`, b)
    );
  },

  art: {
    winter(D, u) {
      const s = Scene,
        [k, far, near, near2, fir, snow, ho, roof, win] = D
          ? ['#22354f', '#2a3f5b', '#dfe8f3', '#c3d1e2', '#1f4a44', '#eef4fb', '#4a3a44', '#33282f', '#ffd27a']
          : ['#c9dcf0', '#dbe7f4', '#ffffff', '#e7eff8', '#4f8577', '#ffffff', '#c98f73', '#7f5a55', '#ffe9a8'];
      return (
        s.sky(u, k, D ? 0.8 : 0.95) +
        s.p('M0 300C190 214 330 226 520 282S900 330 1090 262S1450 214 1600 272V720H0Z', far) +
        s.fir(214, 292, 0.72, fir, snow) +
        s.fir(268, 300, 0.98, fir, snow) +
        s.fir(1188, 282, 0.7, fir, snow) +
        s.house(1262, 290, 74, 48, ho, roof, win, snow) +
        s.house(1356, 284, 54, 40, ho, roof, win, snow) +
        s.fir(1446, 288, 0.92, fir, snow) +
        s.fir(1500, 296, 0.66, fir, snow) +
        s.p('M0 336C260 268 480 300 760 344S1290 372 1600 308V720H0Z', near2) +
        s.p('M0 372C300 322 620 392 900 380S1370 352 1600 376V720H0Z', near) +
        `<g transform="translate(486 372)">${s.c(0, -30, 41, D ? '#f4f8fd' : '#fff', `stroke="${D ? '#c3d1e2' : '#cfdcea'}" stroke-width="3"`)}${s.c(0, -88, 30, D ? '#f4f8fd' : '#fff', `stroke="${D ? '#c3d1e2' : '#cfdcea'}" stroke-width="3"`)}${s.c(0, -134, 22, D ? '#f4f8fd' : '#fff', `stroke="${D ? '#c3d1e2' : '#cfdcea'}" stroke-width="3"`)}${s.l('M27 -95l37 -25m-12 8l3 -14m-3 14l14 3', '#7a5a44', 4)}${s.l('M-27 -95l-35 -21m10 6l-12 5m12 -5l-2 -13', '#7a5a44', 4)}${s.p('M0 -134l25 6-25 4z', '#ec7d2c')}${s.c(-8, -141, 3, '#1c2430')}${s.c(7, -141, 3, '#1c2430')}${s.c(0, -96, 3.2, '#1c2430')}${s.c(0, -80, 3.2, '#1c2430')}${s.l('M-19 -113q19 11 38 0', 'var(--fill)', 9)}${s.l('M13 -109l9 25', 'var(--fill)', 9)}${s.r(-26, -157, 52, 6, '#2a3340', 3)}${s.r(-17, -190, 34, 36, '#2a3340', 4)}${s.r(-17, -164, 34, 7, 'var(--fill2)')}</g>`
      );
    },
    fruehling(D, u) {
      const s = Scene,
        [k, far, mid, near, stem, tr] = D
          ? ['#1c3a3a', '#25493c', '#2d5a43', '#366b4c', '#58a26d', '#6b5140']
          : ['#d9efe0', '#cfe8cd', '#b4dcae', '#96cc91', '#5aa262', '#8a6a52'],
        pk = ['#f6a8c4', '#f9c3d6'];
      const tul = (x, y, c, h2 = 44) =>
        s.l(`M${x} ${y}q-3 ${-h2 / 2} 0 ${-h2}`, stem, 5) +
        s.p(`M${x} ${y - 4}q-17 -7 -19 -29q16 5 19 22zM${x} ${y - 4}q17 -9 19 -33q-16 7 -19 24z`, stem) +
        s.p(`M${x - 13} ${y - h2 - 20}q6 5 7 7q3 -6 6 -11q3 5 6 11q1 -2 7 -7q4 25 -13 28q-17 -3 -13 -28z`, c);
      const cols = ['#e2475b', '#f2b632', '#ef7da6', '#b76ad0', '#f0803c'],
        row = [70, 116, 158, 208, 250, 300, 348, 1106, 1152, 1200, 1244, 1296, 1340, 1392, 1440, 1486, 1534];
      return (
        s.sky(u, k, 0.85) +
        s.p('M0 310C230 232 430 262 700 304S1200 300 1600 236V720H0Z', far) +
        s.p('M0 348C300 288 560 344 820 344S1330 296 1600 330V720H0Z', mid) +
        s.tree(560, 352, 1.12, tr, pk[0], pk[1]) +
        s.tree(1010, 346, 0.8, tr, pk[1], pk[0]) +
        s.p('M0 384C340 346 700 398 1000 386S1420 366 1600 384V720H0Z', near) +
        row.map((x, i) => tul(x, 398 + ((i * 7) % 13), cols[i % 5], 40 + ((i * 11) % 16))).join('')
      );
    },
    sommer(D, u) {
      const s = Scene,
        [k, sun, ray, far, w1, w2, w3, gr] = D
          ? ['#1b3350', '#f3b545', '#f3b545', '#274a48', '#1f5673', '#24627f', '#2b6f8c', '#336b4d']
          : ['#d8eefb', '#ffc53a', '#ffd35e', '#bfe0c2', '#a7dcf0', '#86cde7', '#6bbfdf', '#86c587'];
      const wv = (y, a, o) => {
        let d = `M-200 ${y}`;
        for (let x = -200; x < 1840; x += 100) d += `q25 ${-a} 50 0t50 0`;
        return d + `V720H-200Z`;
      };
      return (
        s.sky(u, k, 0.9) +
        `<g transform="translate(1372 158) scale(.8)"><g class="spin">${Array.from({ length: 12 }, (_, i) => `<rect x="-5" y="-90" width="10" height="${i % 2 ? 20 : 28}" rx="5" fill="${ray}" transform="rotate(${i * 30})"/>`).join('')}</g>${s.c(0, 0, 50, sun)}</g>` +
        s.p('M0 306C130 258 300 262 470 300S840 318 1040 292S1420 250 1600 288V720H0Z', far) +
        s.tree(120, 304, 0.6, '#8a6a52', D ? '#3d7a5b' : '#8fca92', D ? '#356d50' : '#a5d5a4') +
        s.tree(1478, 292, 0.66, '#8a6a52', D ? '#3d7a5b' : '#8fca92', D ? '#356d50' : '#a5d5a4') +
        `<g class="wave" data-v="7">${s.p(wv(312, 7), w1)}</g><g class="sail">${s.boat()}</g><g class="wave" data-v="-11">${s.p(wv(350, 9), w2)}</g><g class="wave" data-v="16">${s.p(wv(384, 10), w3)}</g>` +
        s.p('M0 372q90 -12 170 26q26 12 40 22H0Z', gr) +
        s.p('M1600 366q-110 -8 -196 34q-22 10 -34 20H1600Z', gr) +
        [30, 52, 74, 98, 1500, 1526, 1552, 1576]
          .map(
            (x, i) =>
              s.l(`M${x} 398q${i % 2 ? 7 : -7} -40 0 ${-64 - ((i * 13) % 26)}`, D ? '#5b9a63' : '#5a9e62', 4.5) +
              s.r(x - 5, 398 - 64 - ((i * 13) % 26) - 24, 10, 30, '#8c5a33', 5)
          )
          .join('')
      );
    },
    herbst(D, u) {
      const s = Scene,
        [k, cl, cl2, far, mid, near, tr, pud, pud2] = D
          ? ['#2b3340', '#465062', '#3a4454', '#4a3a30', '#5c4430', '#6b4c30', '#6a4f3e', '#3d5268', '#6f8aa5']
          : ['#dfe5ec', '#b9c4d0', '#cbd4dd', '#ead6b8', '#dfbd8c', '#cfa268', '#7a5a45', '#a9c3d9', '#e4eef7'],
        o = ['#e2792b', '#eda33a', '#c74b2c', '#d99227'];
      const cloud = (x, y, z, f, v) =>
          `<g class="drift" data-v="${v}"><path transform="translate(${x} ${y}) scale(${z})" d="M36 84a34 34 0 0 1 4-67a50 50 0 0 1 92-4a40 40 0 0 1 62 24a26 26 0 0 1-4 47z" fill="${f}"/></g>`,
        pu = (x, y, r) =>
          `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.2}" fill="${pud}"/><ellipse class="rip" cx="${x}" cy="${y}" rx="${r * 0.8}" ry="${r * 0.15}" fill="none" stroke="${pud2}" stroke-width="2.500"/>`;
      return (
        s.sky(u, k, 0.92) +
        cloud(-30, 104, 0.8, cl2, 5) +
        cloud(900, 118, 0.74, cl2, -4) +
        cloud(1080, 90, 1.0, cl, 6) +
        cloud(1470, 108, 0.8, cl2, -5) +
        s.p('M0 312C210 242 430 262 690 306S1210 304 1600 246V720H0Z', far) +
        s.p('M0 348C300 298 560 346 840 346S1330 302 1600 332V720H0Z', mid) +
        s.tree(262, 348, 1.15, tr, o[0], o[1]) +
        s.tree(1236, 344, 1.0, tr, o[2], o[0]) +
        s.tree(1376, 340, 1.28, tr, o[1], o[3]) +
        s.tree(404, 350, 0.78, tr, o[3], o[2]) +
        s.p('M0 386C330 350 690 398 1000 388S1420 368 1600 386V720H0Z', near) +
        pu(690, 399, 96) +
        pu(930, 408, 62) +
        `<g transform="translate(806 384)">${s.l('M0 0V-92', '#4d3b30', 5)}${s.l('M0 0q1 12 -11 11', '#4d3b30', 5)}${s.p('M-74 -86a74 66 0 0 1 148 0q-12 -11 -24 0q-13 -11 -26 0q-12 -11 -24 0q-12 -11 -24 0q-13 -11 -26 0q-12 -11 -24 0z', 'var(--fill)')}${s.p('M-24 -86q2 -52 24 -66q22 14 24 66q-12 -11 -24 0q-12 -11 -24 0z', 'var(--fill2)')}${s.l('M0 -152v-9', '#4d3b30', 5)}</g>` +
        [
          [120, 398, 0],
          [520, 404, 2],
          [1100, 402, 1],
          [1490, 404, 0],
          [598, 410, 1],
          [1330, 408, 2]
        ]
          .map(
            ([x, y, c]) =>
              `<path transform="translate(${x} ${y}) rotate(${(x % 70) - 30})" d="M-13 0q13 -13 26 0q-13 13 -26 0z" fill="${o[c]}"/>`
          )
          .join('')
      );
    },
    halloween(D, u) {
      const s = Scene,
        [k, moon, far, near, dark, st, st2] = D
          ? ['#3a2457', '#f7dc97', '#2c1d42', '#20142f', '#150c20', '#54476a', '#6a5b84']
          : ['#cdbbe6', '#ffd470', '#a48fc7', '#6f5796', '#3b2a56', '#8d7cae', '#a99ac6'];
      const pk = (x, y, z) =>
          `<g transform="translate(${x} ${y}) scale(${z})">${s.l('M2 -58q-2 -13 9 -18', '#5b7a3a', 8)}<ellipse cx="-27" cy="-28" rx="25" ry="30" fill="#d9661c"/><ellipse cx="27" cy="-28" rx="25" ry="30" fill="#d9661c"/><ellipse cx="0" cy="-28" rx="27" ry="33" fill="#ee7d25"/><g class="flick" fill="#ffe08a"><path d="M-25 -31l11 -15 10 15zM25 -31l-11 -15 -10 15zM-29 -20q29 9 58 0q-5 16 -16 18l-4 -7 -6 9 -6 -9 -6 9 -5 -8q-11 -2 -15 -12z"/></g></g>`,
        gr = (x, y, w, hh) =>
          s.p(`M${x} ${y}v${-hh}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${hh}z`, st) +
          s.l(`M${x + w / 2} ${y - hh - 3}v24m-9 -15h18`, st2, 5);
      return (
        s.sky(u, k, 0.95) +
        s.c(1310, 150, 60, moon) +
        s.c(1290, 138, 10, '#000', 'opacity=".08"') +
        s.c(1330, 168, 13, '#000', 'opacity=".07"') +
        s.c(1320, 122, 7, '#000', 'opacity=".08"') +
        s.p('M0 316C240 244 460 268 720 312S1240 300 1600 252V720H0Z', far) +
        s.l(
          'M322 352C312 300 330 262 318 204M320 286C352 262 372 252 390 214M376 240L406 234M318 256C288 236 272 214 268 182M274 206L246 196M318 214C322 190 340 176 344 152M318 220L300 178',
          dark,
          13
        ) +
        s.house(1092, 312, 92, 74, dark, dark, '#ffcf63') +
        s.spire(1206, 312, 30, 92, 60, dark, dark) +
        s.r(1200, 244, 12, 18, '#ffcf63', 6, 'class="glow"') +
        s.p('M0 368C300 322 640 374 920 366S1360 336 1600 360V720H0Z', near) +
        gr(560, 374, 44, 38) +
        gr(640, 380, 38, 28) +
        gr(980, 374, 42, 40) +
        pk(150, 396, 1.15) +
        pk(238, 404, 0.78) +
        pk(1420, 392, 1.25) +
        pk(1512, 402, 0.84) +
        pk(800, 402, 0.9) +
        `<g class="ghost"><g class="bob"><path d="M-34 44V-6a34 34 0 0 1 68 0V44q-9 -11 -17 0q-9 11 -17 0q-9 -11 -17 0q-9 11 -17 0z" fill="#fff" opacity=".92"/>${s.c(-12, -8, 5, '#2b1d3f')}${s.c(12, -8, 5, '#2b1d3f')}<ellipse cx="0" cy="9" rx="6" ry="8" fill="#2b1d3f"/></g></g>`
      );
    },
    weihnachten(D, u) {
      const s = Scene,
        [k, far, near2, near, fir, snow, win] = D
          ? ['#22354f', '#2a3f5b', '#c3d1e2', '#dfe8f3', '#1f5145', '#eef4fb', '#ffd27a']
          : ['#d3e2f1', '#dfe9f5', '#e7eff8', '#ffffff', '#2f7a5c', '#ffffff', '#ffe9a8'];
      const ho = [
          [132, 74, 62, '#b5503f', '#6d3a37'],
          [214, 60, 78, '#d9a066', '#7a4a3a'],
          [282, 82, 56, '#7f97ad', '#4c5b6c'],
          [1196, 78, 60, '#c98f73', '#7f4f4a'],
          [1282, 62, 80, '#a9473d', '#623431'],
          [1352, 84, 58, '#d8b36a', '#7a5440'],
          [1446, 60, 70, '#7e9a86', '#4b6153']
        ],
        T = 806,
        tr = (a, b, w, y0) =>
          `M${T - w} ${y0}L${T - a} ${y0 - b}H${T + a}L${T + w} ${y0}Q${T} ${y0 + 20} ${T - w} ${y0}Z`;
      const li = [
          [-52, 330],
          [-18, 338],
          [20, 338],
          [56, 329],
          [-38, 288],
          [0, 296],
          [38, 287],
          [-26, 246],
          [10, 252],
          [27, 243],
          [-12, 208],
          [12, 206],
          [0, 174]
        ],
        c = ['#ffd24a', '#ff6b5e', '#7fd0ff', '#ffd24a', '#c5f08a'],
        gift = (x, y, w, hh, a, b) =>
          s.r(x, y - hh, w, hh, a, 4) +
          s.r(x + w / 2 - 4, y - hh, 8, hh, b) +
          s.l(`M${x + w / 2} ${y - hh}q-17 -17 -20 -4q0 8 20 4q17 -17 20 -4q0 8 -20 4`, b, 4.5);
      return (
        s.sky(u, k, D ? 0.8 : 0.95) +
        s.p('M0 306C190 226 330 236 520 288S900 330 1090 270S1450 228 1600 280V720H0Z', far) +
        ho.map(([x, w, hh, a, b]) => s.house(x, 336, w, hh, a, b, win, snow)).join('') +
        s.fir(96, 338, 0.8, fir, snow) +
        s.fir(1548, 338, 0.92, fir, snow) +
        s.fir(404, 344, 0.74, fir, snow) +
        s.fir(1150, 342, 0.62, fir, snow) +
        s.p('M0 348C260 306 480 330 760 358S1290 372 1600 328V720H0Z', near2) +
        s.p('M0 380C300 340 620 396 900 386S1370 364 1600 382V720H0Z', near) +
        s.r(T - 11, 350, 22, 34, '#7a5a44', 3) +
        s.p(tr(20, 62, 82, 352), fir, `stroke="${fir}" stroke-width="7" stroke-linejoin="round"`) +
        s.p(tr(14, 58, 62, 306), fir, `stroke="${fir}" stroke-width="7" stroke-linejoin="round"`) +
        s.p(tr(8, 52, 45, 262), fir, `stroke="${fir}" stroke-width="7" stroke-linejoin="round"`) +
        s.p(tr(0, 56, 29, 220), fir, `stroke="${fir}" stroke-width="7" stroke-linejoin="round"`) +
        s.l(
          `M${T - 66} 334Q${T} 356 ${T + 66} 334M${T - 49} 292Q${T} 312 ${T + 49} 292M${T - 34} 250Q${T} 268 ${T + 34} 250M${T - 20} 211Q${T} 224 ${T + 20} 211`,
          D ? '#e9c766' : '#f3d88a',
          3
        ) +
        li.map(([x, y], i) => s.c(T + x, y, 6.2, c[i % 5], `class="lamp" data-i="${i}"`)).join('') +
        `<path class="lamp" data-i="2" transform="translate(${T} 154)" d="M0 -23l6.500 14 15.500 2 -11.500 10.500 3 15.500L0 11.500l-13.500 7.500 3 -15.500L-22 -7l15.500 -2z" fill="#ffc93c"/>` +
        gift(706, 390, 46, 34, 'var(--fill)', '#f3d88a') +
        gift(658, 394, 38, 26, '#c8413a', '#fff') +
        gift(866, 392, 52, 30, 'var(--fill2)', '#fff') +
        gift(928, 396, 34, 40, '#3f8f78', '#f3d88a')
      );
    },
    silvester(D, u) {
      const s = Scene,
        [k, far, a, b, win, w1, w2] = D
          ? ['#1c2350', '#1d2546', '#141a35', '#0f142a', '#ffd27a', '#141b3a', '#26315f']
          : ['#cfd5f2', '#bcc4e6', '#5b659c', '#454e82', '#ffe39a', '#8f9ad0', '#b9c1ea'],
        y = 366;
      return (
        s.sky(u, k, 0.95) +
        s.p('M0 336C240 300 430 318 700 332S1230 330 1600 306V720H0Z', far) +
        [
          [96, 30, 84, 96],
          [252, 24, 96, 112],
          [292, 24, 96, 112],
          [470, 26, 80, 124],
          [1010, 30, 88, 118],
          [1056, 30, 88, 118],
          [1216, 26, 84, 104],
          [1420, 28, 92, 108]
        ]
          .map(([x, w, hh, t]) => s.spire(x, y, w, hh, t, a, b))
          .join('') +
        [
          [20, 60, 52],
          [116, 84, 60],
          [206, 40, 48],
          [308, 78, 56],
          [392, 62, 70],
          [488, 74, 58],
          [566, 60, 66],
          [900, 70, 62],
          [1076, 62, 58],
          [1146, 58, 70],
          [1234, 80, 54],
          [1318, 88, 66],
          [1440, 66, 58],
          [1512, 80, 72]
        ]
          .map(
            ([x, w, hh]) =>
              s.p(`M${x} ${y + 6}V${y - hh}L${x + w / 2} ${y - hh - 28}L${x + w} ${y - hh}V${y + 6}Z`, a) +
              [0, 1]
                .map(i =>
                  s.r(
                    x + w * (0.27 + i * 0.34),
                    y - hh + 14,
                    9,
                    13,
                    win,
                    2,
                    (x + i) % 3 ? 'class="glow"' : 'opacity=".25"'
                  )
                )
                .join('')
          )
          .join('') +
        s.gate(660, y, 1.06, b, D ? '#0b1022' : '#363e6d', win) +
        s.r(0, y, 1600, 60, w1) +
        [
          [120, 384, 90],
          [330, 398, 130],
          [640, 386, 160],
          [900, 402, 110],
          [1130, 388, 140],
          [1390, 400, 120]
        ]
          .map(([x, yy, w]) => s.r(x, yy, w, 3.5, w2, 2))
          .join('')
      );
    }
  },

  /* Bewegliches auf der Leinwand; k rechnet Szeneneinheiten in Bildpunkte um */
  fx: {
    snow(n, D) {
      const col = D ? '226,236,248' : '150,178,210';
      return {
        init: (W, H) =>
          Array.from({ length: n }, () => ({
            x: Math.random() * W,
            y: Math.random() * H,
            r: 1.2 + Math.random() ** 2 * 3.6,
            v: 16 + Math.random() * 34,
            p: Math.random() * 7,
            a: 0.35 + Math.random() * 0.55
          })),
        step(o, dt, t, W, H, c, k) {
          o.y += o.v * dt * k;
          const x = o.x + Math.sin(t * 0.6 + o.p) * 16 * k;
          if (o.y > H + 6) {
            o.y = -6;
            o.x = Math.random() * W;
          }
          c.fillStyle = `rgba(${col},${o.a})`;
          c.beginPath();
          c.arc(x, o.y, o.r * k, 0, 7);
          c.fill();
        }
      };
    },
    rain(n, D) {
      const col = D ? '150,180,210' : '110,140,172';
      return {
        init: (W, H) =>
          Array.from({ length: n }, () => ({
            x: Math.random() * W * 1.1,
            y: Math.random() * H,
            l: 13 + Math.random() * 15,
            v: 430 + Math.random() * 240,
            a: 0.16 + Math.random() * 0.26
          })),
        step(o, dt, t, W, H, c, k) {
          o.y += o.v * dt * k;
          o.x -= o.v * 0.16 * dt * k;
          if (o.y > H) {
            o.y = -30 * k;
            o.x = Math.random() * W * 1.15;
          }
          c.strokeStyle = `rgba(${col},${o.a})`;
          c.lineWidth = 1.7 * k;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(o.x, o.y);
          c.lineTo(o.x - o.l * 0.16 * k, o.y + o.l * k);
          c.stroke();
        }
      };
    },
    leaves(n, cols, z = 1) {
      return {
        init: (W, H) =>
          Array.from({ length: n }, (_, i) => ({
            x: Math.random() * W,
            y: Math.random() * H,
            s: (6 + Math.random() * 7) * z,
            v: 20 + Math.random() * 26,
            p: Math.random() * 7,
            w: 0.5 + Math.random(),
            c: cols[i % cols.length]
          })),
        step(o, dt, t, W, H, c, k) {
          o.y += o.v * dt * k;
          o.x += (12 + Math.sin(t * o.w + o.p) * 30) * dt * k;
          if (o.y > H + 14) {
            o.y = -14;
            o.x = Math.random() * W;
          }
          if (o.x > W + 14) o.x = -14;
          c.save();
          c.translate(o.x, o.y);
          c.rotate(Math.sin(t * o.w + o.p) * 1.5 + o.p);
          c.scale(k, k * (0.45 + 0.55 * Math.abs(Math.cos(t * o.w * 0.8 + o.p))));
          c.fillStyle = o.c;
          c.beginPath();
          c.moveTo(-o.s, 0);
          c.quadraticCurveTo(0, -o.s, o.s, 0);
          c.quadraticCurveTo(0, o.s, -o.s, 0);
          c.fill();
          c.restore();
        }
      };
    },
    /* „start“: Auf der Startseite fliegt alles über der Überschrift, nicht durch die kleine Schrift darunter. */
    fly(n, cols, bat, start) {
      return {
        init: (W, H) =>
          Array.from({ length: n }, (_, i) => ({
            x: Math.random() * W,
            y: H * (start ? 0.11 + Math.random() * 0.07 : 0.14 + Math.random() * 0.5),
            v: (bat ? 46 : 22) + Math.random() * 30,
            p: Math.random() * 7,
            s: (bat ? 13 : 7) + Math.random() * (bat ? 10 : 4),
            d: i % 2 ? 1 : -1,
            c: cols[i % cols.length]
          })),
        step(o, dt, t, W, H, c, k) {
          o.x += o.v * o.d * dt * k;
          if (o.x > W + 40) o.x = -40;
          if (o.x < -40) o.x = W + 40;
          const y = o.y + Math.sin(t * 1.1 + o.p) * 26 * k,
            f = Math.sin(t * (bat ? 11 : 13) + o.p * 3);
          c.save();
          c.translate(o.x, y);
          c.scale(k, k);
          c.fillStyle = o.c;
          const s = o.s;
          c.beginPath();
          if (bat) {
            for (const q of [-1, 1]) {
              c.moveTo(0, -s * 0.1);
              c.quadraticCurveTo(q * s * 0.7, -s * (0.75 + f * 0.5), q * s * 1.7, -s * (0.1 + f * 0.75));
              c.quadraticCurveTo(q * s * 1.25, s * (0.05 - f * 0.3), q * s * 1.05, s * (0.3 - f * 0.35));
              c.quadraticCurveTo(q * s * 0.75, s * (0.05 - f * 0.1), q * s * 0.5, s * 0.38);
              c.quadraticCurveTo(q * s * 0.25, s * 0.1, 0, s * 0.45);
            }
            c.fill();
            c.beginPath();
            c.ellipse(0, 0, s * 0.22, s * 0.4, 0, 0, 7);
            c.moveTo(-s * 0.2, -s * 0.2);
            c.lineTo(-s * 0.14, -s * 0.62);
            c.lineTo(0, -s * 0.34);
            c.lineTo(s * 0.14, -s * 0.62);
            c.lineTo(s * 0.2, -s * 0.2);
            c.fill();
          } else {
            c.rotate(o.d * 0.3);
            const w = 0.35 + 0.65 * Math.abs(f);
            for (const q of [-1, 1]) {
              c.moveTo(0, 0);
              c.ellipse(q * s * 0.62 * w, -s * 0.35, s * 0.62 * w, s * 0.72, q * 0.5, 0, 7);
              c.moveTo(0, 0);
              c.ellipse(q * s * 0.48 * w, s * 0.42, s * 0.46 * w, s * 0.5, 0, 0, 7);
            }
            c.fill();
            c.fillStyle = 'rgba(40,40,50,.8)';
            c.fillRect(-1, -s * 0.6, 2, s * 1.1);
          }
          c.restore();
        }
      };
    },
    gulls(n, col, start) {
      return {
        init: (W, H) =>
          Array.from({ length: n }, (_, i) => ({
            x: ((i * 0.62 + Math.random() * 0.2) % 1) * W,
            y: H * (start ? 0.12 + i * 0.024 : 0.2 + i * 0.07),
            v: 20 + Math.random() * 16,
            p: Math.random() * 7,
            s: 9 + Math.random() * 7
          })),
        step(o, dt, t, W, H, c, k) {
          o.x += o.v * dt * k;
          if (o.x > W + 30) o.x = -30;
          const y = o.y + Math.sin(t * 0.5 + o.p) * 14 * k,
            f = Math.sin(t * 3.2 + o.p) * 0.3 + 0.85,
            s = o.s * k;
          c.strokeStyle = col;
          c.lineWidth = 2.4 * k;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(o.x - s * 1.5, y - s * f * 0.35);
          c.quadraticCurveTo(o.x - s * 0.75, y - s * f * 1.5, o.x, y);
          c.quadraticCurveTo(o.x + s * 0.75, y - s * f * 1.5, o.x + s * 1.5, y - s * f * 0.35);
          c.stroke();
        }
      };
    },
    fire(D, low, side) {
      const cols = D
        ? ['255,205,90', '255,110,110', '120,205,255', '200,150,255', '150,240,170']
        : ['214,142,10', '208,52,62', '32,118,196', '128,72,190', '26,140,92'];
      let next = 0.3;
      return {
        init: () => [],
        frame(a, dt, t, W, H, c, k) {
          next -= dt;
          if (next <= 0 && a.length < 460) {
            next = 0.55 + Math.random() * 1.35;
            a.push({
              up: 1,
              x: W * (side ? 0.68 + Math.random() * 0.24 : 0.08 + Math.random() * 0.84),
              y: H - 60 * k,
              ty:
                H * (low ? 0.6 + Math.random() * 0.07 : side ? 0.2 + Math.random() * 0.12 : 0.1 + Math.random() * 0.3),
              c: cols[Math.floor(Math.random() * cols.length)]
            });
          }
          for (let i = a.length - 1; i >= 0; i--) {
            const o = a[i];
            if (o.up) {
              const v = 430 * k;
              o.y -= v * dt;
              c.strokeStyle = `rgba(${o.c},.75)`;
              c.lineWidth = 2.6 * k;
              c.lineCap = 'round';
              c.beginPath();
              c.moveTo(o.x, o.y);
              c.lineTo(o.x, o.y + 24 * k);
              c.stroke();
              if (o.y <= o.ty) {
                a.splice(i, 1);
                const n = 46 + Math.floor(Math.random() * 26),
                  sp = (92 + Math.random() * 74) * (low ? 0.7 : 1),
                  c2 = Math.random() < 0.4 ? cols[Math.floor(Math.random() * cols.length)] : o.c;
                for (let j = 0; j < n; j++) {
                  const g = (j / n) * Math.PI * 2,
                    q = sp * (j % 2 ? 0.62 : 1) * (0.93 + Math.random() * 0.14) * k;
                  a.push({
                    x: o.x,
                    y: o.y,
                    vx: Math.cos(g) * q,
                    vy: Math.sin(g) * q,
                    l: 1,
                    d: 0.52 + Math.random() * 0.16,
                    c: j % 2 ? c2 : o.c
                  });
                }
              }
              continue;
            }
            o.l -= o.d * dt;
            if (o.l <= 0) {
              a.splice(i, 1);
              continue;
            }
            o.vx *= 1 - 1.15 * dt;
            o.vy = o.vy * (1 - 1.15 * dt) + 46 * k * dt;
            const px = o.x,
              py = o.y;
            o.x += o.vx * dt;
            o.y += o.vy * dt;
            c.strokeStyle = `rgba(${o.c},${Math.min(1, o.l * 1.35)})`;
            c.lineWidth = (1.3 + o.l * 1.9) * k;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(px - (o.x - px) * 2.2, py - (o.y - py) * 2.2);
            c.lineTo(o.x, o.y);
            c.stroke();
          }
        }
      };
    }
  },
  layers(key, D, low, side, start) {
    const f = this.fx;
    return (
      {
        winter: [f.snow(120, D)],
        weihnachten: [f.snow(90, D)],
        fruehling: [
          f.leaves(26, D ? ['#e58fb0', '#f3b7cb'] : ['#f49cbc', '#f7bcd0']),
          f.fly(4, ['#f2b632', '#6aa9e0', '#e2475b'], false, start)
        ],
        sommer: [f.gulls(4, D ? '#cfdbe7' : '#8298ac', start)],
        herbst: [f.rain(110, D), f.leaves(20, ['#e2792b', '#eda33a', '#c74b2c'], 1.15)],
        halloween: [f.fly(9, [D ? '#0d0716' : '#3b2a56'], true, start)],
        silvester: [f.fire(D, low, side)]
      }[key] || []
    );
  },

  /* Szene einhängen. Läuft im Takt des Fensters, in dem sie liegt, und endet von selbst, wenn sie entfernt wird. */
  mount(host, key, o = {}) {
    const d = host.ownerDocument,
      W0 = d.defaultView,
      D = (o.theme || appTheme()) === 'dark',
      el = d.importNode(
        h('div.scene', {
          'aria-hidden': 'true',
          'data-theme': D ? 'dark' : 'light',
          'data-key': key,
          class: o.fix ? 'fix' : ''
        }),
        true
      ),
      uid = 'sk' + Math.random().toString(36).slice(2, 8);
    const land = new DOMParser().parseFromString(
        `<svg xmlns="http://www.w3.org/2000/svg" class="sc-land" viewBox="0 0 1600 420">${this.art[key](D, uid)}</svg>`,
        'image/svg+xml'
      ).documentElement,
      svg = d.importNode(land, true),
      cv = d.createElement('canvas');
    el.append(svg, cv);
    host.prepend(el);
    const q = s => [...svg.querySelectorAll(s)],
      bobs = q('.bob'),
      waves = q('.wave'),
      sail = q('.sail')[0],
      ghost = q('.ghost')[0],
      spin = q('.spin')[0],
      drift = q('.drift'),
      rip = q('.rip'),
      lamps = q('.lamp'),
      flick = q('.flick'),
      glow = q('.glow'),
      L = this.layers(key, D, o.low, o.fix && host.clientWidth > 900, o.fix),
      c = cv.getContext('2d');
    let data = null,
      W = 0,
      H = 0,
      last = 0,
      t = 0;
    const still = () => W0.matchMedia('(prefers-reduced-motion: reduce)').matches,
      size = () => {
        const w = el.clientWidth,
          hh = el.clientHeight,
          r = o.dpr || Math.min(1.5, W0.devicePixelRatio || 1);
        if (!w || !hh) return false;
        if (cv.width !== Math.round(w * r) || cv.height !== Math.round(hh * r)) {
          cv.width = Math.round(w * r);
          cv.height = Math.round(hh * r);
          data = null;
        }
        W = cv.width;
        H = cv.height;
        return true;
      };
    const move = () => {
      for (const b of bobs)
        b.setAttribute(
          'transform',
          `translate(0 ${(Math.sin(t * 1.15) * 5).toFixed(2)}) rotate(${(Math.sin(t * 0.9) * 1.7).toFixed(2)} 150 190)`
        );
      for (const w of waves) {
        const v = +w.dataset.v;
        w.setAttribute(
          'transform',
          `translate(${((((t * v) % 100) + 100) % 100) - 50} ${(Math.sin(t * 0.8 + v) * 2.5).toFixed(2)})`
        );
      }
      if (sail) {
        const x = ((t * 26 + 760) % 2000) - 330;
        sail.setAttribute('transform', `translate(${x.toFixed(1)} 118)`);
      }
      if (ghost) {
        const x = ((t * 20 + 700) % 1800) - 100;
        ghost.setAttribute('transform', `translate(${x.toFixed(1)} ${(238 + Math.sin(t * 0.7) * 16).toFixed(1)})`);
      }
      if (spin) spin.setAttribute('transform', `rotate(${(t * 5) % 360})`);
      for (const g of drift)
        g.setAttribute('transform', `translate(${(Math.sin(t * 0.05 * Math.abs(+g.dataset.v)) * 60).toFixed(1)} 0)`);
      rip.forEach((e, i) => {
        const p = (t * 0.55 + i * 0.5) % 1;
        e.setAttribute('opacity', (1 - p).toFixed(2));
        e.setAttribute(
          'transform',
          `translate(${+e.getAttribute('cx') * (1 - p)} ${+e.getAttribute('cy') * (1 - p)}) scale(${p.toFixed(3)})`
        );
      });
      for (const e of lamps) {
        const i = +e.dataset.i;
        e.setAttribute('opacity', (0.62 + 0.38 * Math.sin(t * 2.1 + i * 1.9)).toFixed(2));
      }
      flick.forEach((e, i) =>
        e.setAttribute('opacity', (0.8 + 0.2 * Math.sin(t * 7 + i * 2) * Math.sin(t * 3.1 + i)).toFixed(2))
      );
      if (key === 'halloween' || D)
        glow.forEach((e, i) => e.setAttribute('opacity', (0.86 + 0.14 * Math.sin(t * 0.9 + i * 1.7)).toFixed(2)));
    };
    const draw = dt => {
      const k = (W / 1600) * (W / (o.dpr || 1) < 900 ? 1.5 : 1);
      c.clearRect(0, 0, W, H);
      if (!data) data = L.map(l => l.init(W, H));
      L.forEach((l, i) => {
        if (l.frame) l.frame(data[i], dt, t, W, H, c, k);
        else for (const p of data[i]) l.step(p, dt, t, W, H, c, k);
      });
    };
    const tick = now => {
      if (!el.isConnected) return;
      const calm = still();
      W0.requestAnimationFrame(tick);
      if (now - last < 30) return;
      const dt = Math.min(0.06, (now - last) / 1000 || 0.03);
      last = now;
      if (d.hidden) return;
      if (!size()) return;
      if (calm && t > 0) return;
      t += dt;
      move();
      draw(dt);
    };
    t = o.t || Math.random() * 40;
    W0.requestAnimationFrame(n => {
      if (!el.isConnected) return;
      if (size()) {
        move();
        if (still() || key === 'silvester')
          for (let i = 0; i < 70; i++) {
            t += 0.03;
            draw(0.03);
          }
        else draw(0.03);
      }
      last = n;
      W0.requestAnimationFrame(tick);
    });
    return el;
  }
};
