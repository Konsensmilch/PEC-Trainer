/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* KI-Hilfe: füllt Lücken über einen Anbieter, dessen Schlüssel der Nutzer selbst mitbringt. Gesendet wird nur Text. */
const AIP = {
  openai: {
    n: 'OpenAI',
    base: 'https://api.openai.com/v1',
    url: 'https://platform.openai.com/api-keys',
    keep: m =>
      /^(gpt|o\d|chatgpt)/.test(m.id) &&
      !/(audio|realtime|image|tts|transcribe|search|instruct|codex|moderation|embedding)/.test(m.id),
    pick: L => (L.find(m => /^gpt-\d+(\.\d+)?$/.test(m.id)) || L[0] || {}).id
  },
  anthropic: {
    n: 'Anthropic',
    base: 'https://api.anthropic.com/v1',
    url: 'https://platform.claude.com/settings/keys',
    pick: L => (L.find(m => /sonnet/.test(m.id)) || L[0] || {}).id
  },
  google: {
    n: 'Google Gemini',
    base: 'https://generativelanguage.googleapis.com/v1beta',
    url: 'https://aistudio.google.com/apikey',
    keep: m => /gemini/.test(m.id) && !/(image|tts|audio|live|embedding|robotics|computer)/.test(m.id),
    pick: L =>
      (
        L.find(m => m.id === 'gemini-flash-latest') ||
        L.find(m => /flash/.test(m.id) && !/lite|preview/.test(m.id)) ||
        L[0] ||
        {}
      ).id
  },
  mistral: {
    n: 'Mistral',
    base: 'https://api.mistral.ai/v1',
    url: 'https://console.mistral.ai/api-keys',
    keep: m => !/(embed|ocr|moderation|voxtral|transcribe)/.test(m.id),
    pick: L => (L.find(m => m.id === 'mistral-large-latest') || L[0] || {}).id
  },
  openrouter: {
    n: 'OpenRouter',
    base: 'https://openrouter.ai/api/v1',
    url: 'https://openrouter.ai/keys',
    pick: L => (L.find(m => m.id === 'openrouter/auto') || L[0] || {}).id
  },
  eigen: { n: 'Eigener Server oder eigener Computer', base: '', pick: L => (L[0] || {}).id }
};
const AIK = S.aiRemember ? LS.get('aikeys', {}) : {},
  AIM = {};
const saveKeys = () => {
  if (S.aiRemember) LS.set('aikeys', AIK);
  else LS.del('aikeys');
};
const aiBase = () =>
  S.aiProvider === 'eigen'
    ? String(S.aiBase || '')
        .trim()
        .replace(/\/+$/, '')
    : AIP[S.aiProvider].base;
const aiReady = () => !!S.aiModel[S.aiProvider] && (S.aiProvider === 'eigen' ? !!aiBase() : !!AIK[S.aiProvider]);
const aiHead = () => {
  const k = (AIK[S.aiProvider] || '').trim(),
    H = { 'content-type': 'application/json' };
  if (S.aiProvider === 'anthropic')
    Object.assign(H, {
      'x-api-key': k,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    });
  else if (S.aiProvider === 'google') H['x-goog-api-key'] = k;
  else if (k) H.authorization = 'Bearer ' + k;
  return H;
};
async function aiFetch(path, body, signal) {
  const H = aiHead();
  if (!body) delete H['content-type'];
  let r;
  for (let n = 0; ; n++) {
    try {
      r = await fetch(aiBase() + path, {
        method: body ? 'POST' : 'GET',
        headers: H,
        body: body ? JSON.stringify(body) : undefined,
        signal,
        credentials: 'omit',
        cache: 'no-store'
      });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw new Error(
        S.aiProvider === 'eigen'
          ? 'Der Server antwortet nicht. Läuft er, und erlaubt er Anfragen aus dem Browser? Bei Ollama hilft die Einstellung OLLAMA_ORIGINS=*.'
          : navigator.onLine === false
            ? 'Es besteht keine Internetverbindung.'
            : `${AIP[S.aiProvider].n} ist gerade nicht erreichbar.`
      );
    }
    if ((r.status === 429 || r.status >= 500) && n < 2 && body) {
      const s = Math.min(30, +r.headers.get('retry-after') || 4 * (n + 1));
      await new Promise((ok, no) => {
        const t = setTimeout(ok, s * 1000);
        signal &&
          signal.addEventListener(
            'abort',
            () => {
              clearTimeout(t);
              no(new DOMException('', 'AbortError'));
            },
            { once: true }
          );
      });
      continue;
    }
    break;
  }
  const t = await r.text();
  let j = null;
  try {
    j = JSON.parse(t);
  } catch {
    /* kein JSON */
  }
  if (!r.ok) {
    const er = j && (Array.isArray(j) ? j[0] : j).error,
      m = String((er && (er.message || er)) || (j && (j.message || (j.detail && JSON.stringify(j.detail)))) || t).slice(
        0,
        300
      ),
      e = new Error(
        ({
          401: 'Der Schlüssel wird nicht angenommen.',
          403: 'Der Schlüssel darf das nicht.',
          402: 'Das Guthaben beim Anbieter ist aufgebraucht.',
          404: 'Dieses Modell gibt es dort nicht.',
          429: 'Zu viele Anfragen oder kein Guthaben.'
        }[r.status] ||
          (r.status >= 500 ? 'Der Anbieter hat gerade eine Störung.' : 'Der Anbieter hat die Anfrage abgelehnt.')) +
          (m ? ` Antwort: ${m}` : '')
      );
    e.status = r.status;
    e.raw = m;
    throw e;
  }
  if (!j) throw new Error('Die Antwort des Anbieters ist nicht lesbar.');
  return j;
}
async function aiModels() {
  const p = S.aiProvider,
    A = AIP[p],
    j = await aiFetch(p === 'anthropic' ? '/models?limit=100' : p === 'google' ? '/models?pageSize=200' : '/models');
  let L =
    p === 'google'
      ? (j.models || [])
          .filter(m => (m.supportedGenerationMethods || ['generateContent']).includes('generateContent'))
          .map(m => ({ id: String(m.name).replace(/^models\//, ''), n: m.displayName }))
      : (Array.isArray(j) ? j : j.data || [])
          .filter(m => !(m.capabilities && m.capabilities.completion_chat === false))
          .map(m => ({ id: m.id, n: m.display_name || '', t: m.created || 0 }));
  if (A.keep) L = L.filter(A.keep);
  if (p === 'openai') L.sort((a, b) => b.t - a.t);
  else if (p !== 'anthropic') L.sort((a, b) => a.id.localeCompare(b.id));
  L = L.filter((m, i) => m.id && L.findIndex(q => q.id === m.id) === i);
  if (!L.length) throw new Error('Der Anbieter meldet keine passenden Modelle.');
  return L;
}
/* Eine Frage, eine Antwort. „cut“ heißt: Die Antwort war zu lang, der Block wird dann geteilt. */
async function aiAsk(sys, user, signal) {
  const p = S.aiProvider,
    model = S.aiModel[p];
  if (p === 'anthropic') {
    let max = 16000,
      j;
    for (;;) {
      try {
        j = await aiFetch(
          '/messages',
          { model, max_tokens: max, system: sys, messages: [{ role: 'user', content: user }] },
          signal
        );
        break;
      } catch (e) {
        const m = /max_tokens: \d+ > (\d+)/.exec(e.raw || '');
        if (m && +m[1] < max) {
          max = +m[1];
          continue;
        }
        throw e;
      }
    }
    return {
      t: (j.content || [])
        .filter(c => c.type === 'text')
        .map(c => c.text)
        .join(''),
      cut: j.stop_reason === 'max_tokens'
    };
  }
  if (p === 'google') {
    const j = await aiFetch(
        `/models/${encodeURIComponent(model)}:generateContent`,
        {
          systemInstruction: { parts: [{ text: sys }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { responseMimeType: 'application/json' }
        },
        signal
      ),
      c = (j.candidates || [])[0];
    if (!c || !c.content)
      throw new Error(
        'Google hat die Anfrage ohne Antwort beendet' +
          ((j.promptFeedback && j.promptFeedback.blockReason) || (c && c.finishReason)
            ? ` (${(j.promptFeedback && j.promptFeedback.blockReason) || c.finishReason}).`
            : '.')
      );
    return {
      t: (c.content.parts || [])
        .filter(q => !q.thought)
        .map(q => q.text || '')
        .join(''),
      cut: c.finishReason === 'MAX_TOKENS'
    };
  }
  const body = {
    model,
    messages: [
      { role: 'system', content: sys },
      { role: 'user', content: user }
    ],
    response_format: { type: 'json_object' }
  };
  if (p === 'openai') body.store = false;
  let j;
  try {
    j = await aiFetch('/chat/completions', body, signal);
  } catch (e) {
    if (p === 'openai' && /responses/i.test(e.raw || '') && (e.status === 404 || e.status === 400)) {
      j = await aiFetch(
        '/responses',
        { model, instructions: sys, input: user, store: false, text: { format: { type: 'json_object' } } },
        signal
      );
      return {
        t: (j.output || [])
          .flatMap(o => o.content || [])
          .map(c => c.text || '')
          .join(''),
        cut: !!(j.incomplete_details && /max/.test(j.incomplete_details.reason))
      };
    }
    if (e.status === 400 || e.status === 422 || (e.status === 404 && p === 'openrouter')) {
      delete body.response_format;
      delete body.store;
      j = await aiFetch('/chat/completions', body, signal);
    } else throw e;
  }
  const c = (j.choices || [])[0];
  if (!c) throw new Error('Der Anbieter hat keine Antwort geliefert.');
  const m = c.message && c.message.content;
  return { t: Array.isArray(m) ? m.map(x => x.text || '').join('') : m || '', cut: c.finish_reason === 'length' };
}
function aiJson(t) {
  let s = String(t || '').replace(/<think>[\s\S]*?<\/think>/gi, '');
  const a = s.search(/[{[]/),
    b = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
  if (a < 0 || b < a) throw new Error('Die KI hat nicht im vereinbarten Format geantwortet.');
  s = s.slice(a, b + 1);
  let j;
  try {
    j = JSON.parse(s);
  } catch {
    try {
      j = JSON.parse(s.replace(/,\s*([}\]])/g, '$1'));
    } catch {
      throw new Error('Die KI hat nicht im vereinbarten Format geantwortet.');
    }
  }
  const L = Array.isArray(j)
    ? j
    : Array.isArray(j.items)
      ? j.items
      : Object.values(j).find(Array.isArray) || (j.id ? [j] : []);
  return L.filter(isO);
}
/* Text der KI übernehmen: Fettdruck ja, alles andere nur als Text */
const aiTxt = v => {
  const s = String(Array.isArray(v) ? v.map(x => '- ' + x).join('\n') : (v ?? '')).trim();
  if (/<[a-z][^>]*>/i.test(s)) return cleanStr(s);
  if (!/\*\*[^*]+\*\*|^[-•*] /m.test(s)) return s;
  const e = document.createElement('div');
  e.textContent = s;
  let out = '',
    ul = false;
  for (const l of e.innerHTML.split('\n')) {
    const m = /^[-•*] +(.*)/.exec(l),
      t = (m ? m[1] : l).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    if (m && !ul) {
      out += '<ul>';
      ul = true;
    }
    if (!m && ul) {
      out += '</ul>';
      ul = false;
    }
    out += m ? `<li>${t}</li>` : (out && !/<\/ul>$/.test(out) ? '<br>' : '') + t;
  }
  return out + (ul ? '</ul>' : '');
};
const aiVal = v => {
  const s = String(v ?? '').trim();
  return typeof v === 'number' || /^-?\d+\.\d{1,2}$/.test(s) ? s.replace('.', ',') : s;
};

/* ---- Lücken suchen ---- */
const short = (t, n = 700) => {
  const s = plain(t);
  return s.length > n ? s.slice(0, n) + ' …' : s;
};
const labAsk = (kc, id) => {
  const p = kc.params[id];
  return { id, name: p.n, einheit: p.u || undefined, norm: labRef(p) || undefined, wert: p.v || undefined };
};
function aiStand(kc) {
  const a = [
    `Patient: ${[kc.patient.name, kc.patient.age && kc.patient.age + ' Jahre', { w: 'weiblich', m: 'männlich' }[kc.patient.sex]].filter(Boolean).join(', ')}`,
    `Fallbeschreibung: ${short(kc.vignette.text, 4000) || '(fehlt)'}`,
    `Gesuchte Diagnosen: ${
      kc.diagnoses
        .map(d => d.name)
        .filter(Boolean)
        .join('; ') || '(fehlt)'
    }`
  ];
  if (plain(kc.explain)) a.push('Erklärung zur Auflösung: ' + short(kc.explain, 2000));
  if (plain(kc.note)) a.push('Notizen: ' + short(kc.note, 2000));
  const ab = [];
  walkTree(kc.tree, n => {
    if (n.k || !isAbn(kc, n)) return;
    const f = findingOf(kc, n.id),
      l = (n.labs || [])
        .filter(i => kc.params[i] && labFlag(kc.params[i]))
        .map(i => `${kc.params[i].n} ${kc.params[i].v} ${kc.params[i].u || ''} (Norm ${labRef(kc.params[i]) || '–'})`),
      t = [short(f.text, 500), l.join(', ')].filter(Boolean).join(' ');
    ab.push(
      `- ${itemPath(kc, n.id).join(' › ')}: ${f.state === 'befund' || f.state === 'normal' ? t || (f.media.length ? '(nur Bild)' : '(leer)') : STATETXT[f.state] + (t ? ', ' + t : '')}`
    );
  });
  a.push('Vom Menschen eingetragene auffällige Befunde:', ...(ab.length ? ab : ['- keine']));
  return a.join('\n');
}
function aiGaps(page) {
  const G = [],
    M = C.modes,
    add = (mode, grp, kind, label, ask, put, o = {}) =>
      G.push({ id: 'L' + (G.length + 1), mode, grp, kind, label, ask, put, on: !BLANKMODE(mode, page), ...o }),
    blind = [];
  const slide = (mode, grp, x, label, ask) => {
    if (!x.slides.length)
      add(
        mode,
        'Teaching-Folien entwerfen',
        'folie',
        label,
        ask,
        r => {
          x.slides.push(aiSlide(r));
        },
        { on: false }
      );
  };
  M.klinik.cases.forEach((kc, i) => {
    const pre = M.klinik.cases.length > 1 ? `Fall ${i + 1}: ` : '',
      ctx = () => aiStand(kc),
      dn1 = kc.diagnoses
        .map(d => plain(d.name))
        .filter(Boolean)
        .join(', '),
      o = { ctx, key: kc.id },
      g1 = 'Klinischer Fall: Texte',
      g2 = 'Klinischer Fall: Befunde';
    if (!plain(kc.vignette.text) || /…/.test(plain(kc.vignette.text)))
      add(
        'klinik',
        g1,
        'text',
        pre + 'Fallbeschreibung',
        {
          aufgabe:
            'Fallbeschreibung für den Beamer, 4 bis 8 Sätze: Wer kommt womit seit wann, Vorgeschichte, Medikamente, ein paar versteckte Hinweise. Nenne die Diagnose nicht. Übernimm Name, Alter und Geschlecht.',
          vorhanden: short(kc.vignette.text) || undefined
        },
        r => {
          kc.vignette.text = r.text;
        },
        o
      );
    if (!plain(kc.explain))
      add(
        'klinik',
        g1,
        'text',
        pre + 'Erklärung zur Auflösung',
        { aufgabe: 'Kurze Erklärung zur Auflösung, 2 bis 4 Sätze: Welche Hinweise führen zur Diagnose?' },
        r => {
          kc.explain = r.text;
        },
        o
      );
    kc.diagnoses.forEach(d => {
      if (plain(d.name) && !plain(d.accept))
        add(
          'klinik',
          g1,
          'zeile',
          `${pre}Synonyme für „${plain(d.name)}“`,
          { aufgabe: `Gleichwertige Bezeichnungen für „${plain(d.name)}“, durch Komma getrennt, höchstens 6` },
          r => {
            d.accept = plain(r.text);
          },
          o
        );
    });
    const fb = (n, chk) => {
      const labs = (n.labs || []).filter(l => kc.params[l]).map(l => labAsk(kc, l));
      add(
        'klinik',
        chk ? 'Normalbefunde auf Widersprüche zur Diagnose prüfen' : g2,
        chk ? 'pruef' : 'befund',
        pre + itemPath(kc, n.id).join(' › '),
        { name: itemPath(kc, n.id).join(' › '), laborwerte: labs.length ? labs : undefined },
        r => {
          kc.findings[n.id] = { ...findingOf(kc, n.id), state: r.state, text: r.text };
          for (const [k, v] of Object.entries(r.values || {})) if (kc.params[k]) kc.params[k].v = v;
        },
        { ...o, kc, item: n.id, was: chk ? 'bisher Normalbefund' : '' }
      );
    };
    walkTree(kc.tree, n => {
      if (n.k) return;
      const f = findingOf(kc, n.id);
      if (f.state === 'leer' || (f.state === 'befund' && !plain(f.text) && !f.media.length && !itemAbnormal(kc, n)))
        fb(n, false);
    });
    if (dn1)
      walkTree(kc.tree, n => {
        if (n.k) return;
        const f = findingOf(kc, n.id);
        if (f.state === 'normal' && !itemAbnormal(kc, n) && (!plain(f.text) || f.text === NORMALTEXT[n.id]))
          fb(n, true);
      });
    if (dn1) {
      const tpl = kc.slides.some(s => s.els.some(e => plain(e.html) === 'Name der Diagnose'));
      if (tpl || !kc.slides.length)
        add(
          'klinik',
          'Teaching-Folien entwerfen',
          'folie',
          `${pre}Folie zu „${dn1}“`,
          { thema: dn1, aufgabe: 'Definition, Leitsymptome, wegweisende Diagnostik, Therapie' },
          r => {
            const s = aiSlide(r);
            if (tpl) kc.slides.splice(0, 1, s);
            else kc.slides.push(s);
          },
          { ...o, on: false }
        );
    }
  });
  M.blick.items.forEach((x, i) => {
    const n = `Bild ${i + 1}`,
      s = plain(x.solution),
      k = {
        loesung: s,
        frage: plain(x.question) || undefined,
        erklaerung: short(x.text) || undefined,
        notiz: short(x.note) || undefined
      };
    if (!s) {
      blind.push(`${n}: Lösung`);
      return;
    }
    if (!plain(x.text))
      add(
        'blick',
        'Blickdiagnosen',
        'text',
        `${n}, ${s}: kurze Erklärung`,
        { ...k, aufgabe: 'Ein bis zwei Sätze: Woran erkennt man das auf dem Bild typischerweise?' },
        r => {
          x.text = r.text;
        }
      );
    if (!plain(x.accept))
      add(
        'blick',
        'Blickdiagnosen',
        'zeile',
        `${n}, ${s}: auch richtig`,
        { ...k, aufgabe: 'Gleichwertige Bezeichnungen, durch Komma getrennt, höchstens 6' },
        r => {
          x.accept = plain(r.text);
        }
      );
    slide('blick', '', x, `Folie zu „${s}“`, { thema: s, aufgabe: 'Merkmale, Ursache, nächste Schritte, Therapie' });
  });
  M.dd.sets.forEach((x, i) => {
    const n = M.dd.sets.length > 1 ? `Fall ${i + 1}: ` : '',
      k = {
        titel: plain(x.title) || undefined,
        einleitung: short(x.intro) || undefined,
        bildbefunde: x.images.map(q => plain(q.finding)).filter(Boolean),
        verdachtsdiagnose: short(x.vd) || undefined,
        differentialdiagnosen: short(x.dd) || undefined,
        diagnostik: short(x.diag) || undefined,
        therapie: short(x.th) || undefined
      };
    x.images.forEach((q, j) => {
      if (q.media && !plain(q.finding)) blind.push(`${n}Befund zu Bild ${j + 1}`);
    });
    for (const [p, l] of PHASES)
      if (!plain(x[p]))
        add(
          'dd',
          'Differentialdiagnosen',
          'text',
          n + l,
          {
            ...k,
            aufgabe: {
              vd: 'Die eine Verdachtsdiagnose, die alle Bildbefunde erklärt, in einem Satz',
              dd: 'Die 4 bis 6 wichtigsten anderen Diagnosen als Liste, jede Zeile beginnt mit „- “',
              diag: 'Weiterführende Diagnostik als Liste, 4 bis 6 Zeilen, jede beginnt mit „- “',
              th: 'Behandlungsoptionen als Liste, 3 bis 6 Zeilen, jede beginnt mit „- “'
            }[p]
          },
          r => {
            x[p] = aiTxt(r.text);
          }
        );
    if (plain(x.vd))
      slide('dd', '', x, `${n}Folie zu „${short(x.vd, 60)}“`, {
        thema: short(x.vd),
        aufgabe: 'Merke, Einteilung, Diagnostik, Therapie'
      });
  });
  M.mc.columns.forEach(c =>
    c.q.forEach(q => {
      const n = `${c.title}, ${nf(q.value)} Punkte`,
        has = q.options.some(o => plain(o)),
        t = plain(q.text),
        put = r => {
          q.text = r.question || q.text;
          q.options = r.options;
          q.correct = r.correct;
          if (r.expl) q.expl = r.expl;
        },
        k = { stufe: c.title, punkte: q.value };
      if (!t && !has) {
        if (!q.media.length)
          add(
            'mc',
            'Leere Fragen neu erfinden',
            'mc',
            n,
            {
              ...k,
              aufgabe:
                'Neue Multiple-Choice-Frage mit 5 Antworten, genau eine richtig. Schwierigkeit passend zu Studienjahr und Punkten. Nicht dieselben Themen wie die vorhandenen Fragen.'
            },
            put,
            {
              on: false,
              ctx: () =>
                'Vorhandene Fragen:\n' +
                mcAll(C)
                  .map(z => short(z.text, 160))
                  .filter(Boolean)
                  .map(z => '- ' + z)
                  .join('\n'),
              key: 'mc'
            }
          );
        return;
      }
      if (!t) {
        blind.push(n + ': Fragetext');
        return;
      }
      if (q.options.some(o => !plain(o)) || !(q.correct >= 0) || !plain(q.expl))
        add(
          'mc',
          'Multiple-Choice-Fragen',
          'mc',
          `${n}: ${short(t, 70)}`,
          {
            ...k,
            frage: t,
            antworten: q.options.map(o => plain(o) || null),
            richtig: q.correct >= 0 ? LET[q.correct] : null,
            erklaerung: short(q.expl) || undefined,
            bild: q.media.length ? 'Zur Frage gehört ein Bild, das du nicht siehst.' : undefined,
            aufgabe:
              'Ergänze nur, was fehlt: leere Antworten (null), die richtige Antwort, die Erklärung (1 bis 2 Sätze). Vorhandene Texte wortgleich zurückgeben, Reihenfolge behalten.'
          },
          put
        );
    })
  );
  G.blind = blind;
  return G;
}
const BLANKMODE = (mode, page) => ['blick', 'dd', 'mc', 'klinik'].includes(page) && page !== mode;
const escH = s => {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
};
const aiSlide = r =>
  SL.sl([
    SL.ti(escH(r.title)),
    SL.tx(90, 180, 1420, 620, SL.ul(r.points.map(escH)), {
      size: r.points.length > 8 ? 30 : r.points.length > 6 ? 34 : 38
    })
  ]);

/* ---- Anfrage ---- */
const AISYS = `Du hilfst beim Schreiben eines Trainingsfalls für den Paul-Ehrlich-Contest, einen medizinischen Wettbewerb für Studierende. Ein Mensch hat den Fall so weit wie möglich selbst geschrieben. Du füllst nur die genannten Lücken.
Regeln:
1. Halte dich an die vorhandenen Angaben. Alles gehört zu demselben Patienten zum selben Zeitpunkt und muss zueinander passen.
2. Fülle eine Lücke nur, wenn sich der Inhalt aus den Angaben und gesichertem medizinischem Wissen ableiten lässt. Sonst setze "status":"zu_wenig_info" und schreibe in "missing" in einem kurzen Satz, welche Angabe fehlt. Rate nicht.
3. Schreibe Deutsch, knapp und sachlich, Befunde wie in einer Klinik, höchstens 3 Sätze je Befund.
4. Befunde beschreiben nur, was man sieht oder misst. Nenne die gesuchte Diagnose im Befund nicht, außer die Untersuchung beweist sie, zum Beispiel Histologie, Erregernachweis oder Genetik.
5. Laborwerte ohne Einheit, mit Dezimalkomma, ohne Tausenderpunkt, passend zur angegebenen Einheit.
6. Antworte nur mit einem JSON-Objekt {"items":[…]}, ohne Text davor oder danach. "id" übernimmst du unverändert.`;
const AIFORM = {
  befund:
    'Je Lücke: {"id":"…","status":"ok","state":"normal","text":"…","values":{"<id des Laborwerts>":"…"}}. "state" ist "normal" (unauffällig), "befund" (auffällig), "nd" (bei diesem Patienten nicht durchführbar) oder "fehlt" (Organ gibt es nicht). Bei "normal" darf "text" leer sein. "values" nur für Laborwerte, die vom bisherigen Wert abweichen sollen.',
  pruef:
    'Die folgenden Untersuchungen stehen alle auf „Normalbefund“. Gib nur die zurück, bei denen das der Diagnose klar widerspricht, mit einem passenden Befund. Alle anderen lässt du weg. Je Eintrag: {"id":"…","status":"ok","state":"befund","text":"…","values":{"<id des Laborwerts>":"…"}}. "state" kann auch "nd" (nicht durchführbar) oder "fehlt" (Organ gibt es nicht) sein. "values" enthält nur auffällige Laborwerte. Gibt es keinen Widerspruch, antworte mit {"items":[]}.',
  text: 'Je Lücke: {"id":"…","status":"ok","text":"…"}.',
  zeile: 'Je Lücke: {"id":"…","status":"ok","text":"…"}.',
  mc: 'Je Lücke: {"id":"…","status":"ok","question":"…","options":["…","…","…","…","…"],"correct":"B","explanation":"…"}.',
  folie:
    'Je Lücke eine Folie: {"id":"…","status":"ok","title":"…","points":["…","…"]}. 4 bis 7 kurze Stichpunkte, Wichtiges mit **Sternen** fett.'
};
function aiPrompt(b, extra) {
  const ctx = b[0].ctx ? b[0].ctx() : '';
  return [
    `Fall: ${plain(C.meta.title) || 'ohne Titel'}`,
    ctx,
    extra && `Zusätzliche Hinweise des Menschen: ${extra}`,
    AIFORM[b[0].kind],
    (b[0].kind === 'pruef' ? 'Untersuchungen:' : 'Lücken:') +
      '\n' +
      JSON.stringify(b.map(g => ({ id: g.id, ...g.ask, ...(g.hint ? { ergaenzung: g.hint } : {}) })))
  ]
    .filter(Boolean)
    .join('\n\n');
}
function aiBatches(G) {
  const m = new Map();
  for (const g of G) {
    const k = (g.key || '') + g.kind;
    (m.get(k) || m.set(k, []).get(k)).push(g);
  }
  return [...m.values()].flatMap(a => {
    const n = a[0].kind === 'pruef' ? 60 : a[0].kind === 'befund' ? 40 : 12,
      out = [];
    for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n));
    return out;
  });
}
function aiRead(g, r) {
  const res = { g, on: true, status: 'ok' };
  if (!r || /wenig|insufficient|missing/i.test(r.status || ''))
    return {
      g,
      on: false,
      status: 'info',
      missing: plain((r && (r.missing || r.text)) || 'Die KI hat hierzu nichts geantwortet.')
    };
  if (g.kind === 'befund' || g.kind === 'pruef') {
    const kc = g.kc,
      st =
        { normal: 'normal', befund: 'befund', nd: 'nd', abgelehnt: 'abgelehnt', fehlt: 'fehlt' }[r.state] || 'befund',
      n = findItem(kc, g.item).n,
      vals = {};
    for (const [k, v] of Object.entries(isO(r.values) ? r.values : {})) {
      const id = (n.labs || []).find(l => l === k || (kc.params[l] && kc.params[l].n === k));
      if (id && v != null && v !== '' && aiVal(v) !== String(kc.params[id].v ?? '')) vals[id] = aiVal(v);
    }
    Object.assign(res, { state: st, text: aiTxt(r.text), values: vals });
    if (!plain(res.text) && !Object.keys(vals).length && st === 'befund')
      return { g, on: false, status: 'info', missing: 'Die KI hat keinen Inhalt geliefert.' };
    if (g.kind === 'pruef' && st === 'normal' && !Object.keys(vals).length) return null;
  } else if (g.kind === 'mc') {
    const o = (Array.isArray(r.options) ? r.options : [])
        .slice(0, 8)
        .map(x => plain(isO(x) ? x.text : x).replace(/^[A-H][).:]\s+/, '')),
      c =
        typeof r.correct === 'number'
          ? r.correct
          : LET.indexOf(
              String(r.correct || '')
                .trim()
                .toUpperCase()[0]
            );
    if (o.filter(Boolean).length < 2 || c < 0 || c >= o.length)
      return { g, on: false, status: 'info', missing: 'Die KI hat keine vollständige Frage geliefert.' };
    Object.assign(res, {
      question: plain(r.question || g.ask.frage),
      options: o,
      correct: c,
      expl: aiTxt(r.explanation)
    });
  } else if (g.kind === 'folie') {
    const p = (Array.isArray(r.points) ? r.points : String(r.points || r.text || '').split('\n'))
      .map(x =>
        String(x)
          .replace(/^[-•*]\s+/, '')
          .trim()
      )
      .filter(Boolean);
    if (!p.length) return { g, on: false, status: 'info', missing: 'Die KI hat keinen Inhalt geliefert.' };
    Object.assign(res, { title: plain(r.title || g.ask.thema), points: p });
  } else {
    res.text = g.kind === 'zeile' ? plain(Array.isArray(r.text) ? r.text.join(', ') : r.text) : aiTxt(r.text);
    if (!plain(res.text)) return { g, on: false, status: 'info', missing: 'Die KI hat keinen Inhalt geliefert.' };
  }
  return res;
}
async function aiRun(G, extra, signal, prog) {
  const Q = aiBatches(G),
    out = [],
    errs = [];
  let n = 0,
    all = G.length;
  while (Q.length) {
    const b = Q.shift();
    prog(n, all, b[0].grp);
    let L = null;
    try {
      const a = await aiAsk(AISYS, aiPrompt(b, extra), signal);
      if (a.cut && b.length > 1) {
        Q.unshift(b.slice(0, Math.ceil(b.length / 2)), b.slice(Math.ceil(b.length / 2)));
        continue;
      }
      try {
        L = aiJson(a.t);
      } catch (e) {
        const c = await aiAsk(AISYS, aiPrompt(b, extra) + '\n\nAntworte ausschließlich mit gültigem JSON.', signal);
        L = aiJson(c.t);
      }
    } catch (e) {
      if (e.name === 'AbortError') {
        out.stopped = true;
        break;
      }
      if ([401, 402, 403, 404].includes(e.status)) {
        if (!out.length) throw e;
        errs.push(e.message);
        break;
      }
      if (!errs.includes(e.message)) errs.push(e.message);
    }
    n += b.length;
    if (L)
      for (const g of b) {
        const r = L.find(x => String(x.id) === g.id);
        if (g.kind === 'pruef' && (!r || /wenig/.test(r.status || ''))) continue;
        const v = aiRead(g, r);
        if (v) out.push(v);
      }
  }
  prog(all, all, '');
  if (!out.length && errs.length) throw new Error(errs[0]);
  out.errs = errs;
  return out;
}

/* ---- Zugang einrichten ---- */
function aiSettings(after) {
  const box = h('div.form.ai-set'),
    st = h('p.hint', { 'aria-live': 'polite' }),
    draw = () => {
      const p = S.aiProvider,
        A = AIP[p],
        L = AIM[p],
        cur = S.aiModel[p] || '',
        key = inp(
          AIK[p] || '',
          v => {
            AIK[p] = v.trim();
            if (!AIK[p]) delete AIK[p];
            saveKeys();
            after && after();
          },
          { type: 'password', autocomplete: 'new-password', placeholder: 'Hier einfügen', spellcheck: false }
        );
      const load = async () => {
          st.textContent = 'Verbindung wird geprüft';
          go.disabled = true;
          try {
            AIM[p] = await aiModels();
            if (!AIM[p].some(m => m.id === S.aiModel[p])) S.aiModel[p] = A.pick(AIM[p]);
            saveS();
            st.textContent = 'Verbunden.';
          } catch (e) {
            st.textContent = e.message;
          }
          draw();
          after && after();
        },
        go = btn(L ? 'Neu verbinden' : 'Verbinden', { icon: 'key-round', small: true, onclick: load });
      box.replaceChildren(
        ...[
          field(
            'Anbieter',
            select(
              p,
              Object.entries(AIP).map(([k, a]) => [k, a.n]),
              v => {
                S.aiProvider = v;
                saveS();
                st.textContent = '';
                draw();
                after && after();
              }
            )
          ),
          p === 'eigen' &&
            field(
              'Adresse',
              inp(
                S.aiBase,
                v => {
                  S.aiBase = v;
                  saveS();
                  after && after();
                },
                { placeholder: 'http://localhost:11434/v1' }
              ),
              'Für Programme wie Ollama oder LM Studio. Läuft das Modell auf diesem Computer, verlässt kein Text das Gerät.'
            ),
          field(
            p === 'eigen' ? 'Schlüssel, falls nötig' : 'API-Schlüssel',
            key,
            A.url
              ? h(
                  'span',
                  'Den Schlüssel gibt es bei ',
                  h('a', { href: A.url, target: '_blank', rel: 'noopener noreferrer' }, A.url.replace('https://', '')),
                  '. Die Nutzung rechnet der Anbieter direkt mit dir ab.'
                )
              : null
          ),
          check(
            'Schlüssel in diesem Browser merken',
            S.aiRemember,
            v => {
              S.aiRemember = v;
              saveS();
              saveKeys();
            },
            'Sonst ist er nach dem Schließen wieder weg. In der .pec-Datei steht er nie.'
          ),
          h('div.row.wrap', go, st),
          (L || cur) &&
            field(
              'Modell',
              L
                ? select(
                    cur,
                    L.map(m => [m.id, m.n && m.n !== m.id ? `${m.n} (${m.id})` : m.id]),
                    v => {
                      S.aiModel[p] = v;
                      saveS();
                      after && after();
                    }
                  )
                : inp(cur, v => {
                    S.aiModel[p] = v.trim();
                    saveS();
                    after && after();
                  })
            )
        ].filter(Boolean)
      );
    };
  draw();
  return box;
}

/* ---- Dialog ---- */
function aiDialog(page) {
  let ctl = null,
    extra = '',
    G = aiGaps(page),
    close = null;
  const box = h('div.ai'),
    kindN = { befund: 'Befund', pruef: 'Befund' };
  const head = (...k) => h('div.ai-foot', k.filter(Boolean)),
    pick = () => G.filter(g => g.on);
  const step1 = err => {
    const groups = new Map();
    for (const g of G) (groups.get(g.grp) || groups.set(g.grp, []).get(g.grp)).push(g);
    const go = btn('An die KI geben', { icon: 'bot', kind: 'primary', onclick: () => run(pick()) }),
      cnt = () => {
        const n = pick().length;
        go.lastChild.textContent = n ? `${pl(n, 'Stelle', 'Stellen')} an die KI geben` : 'Nichts ausgewählt';
        go.disabled = !n || !aiReady();
        who.textContent = aiReady()
          ? `${AIP[S.aiProvider].n}, ${S.aiModel[S.aiProvider]}`
          : 'Noch kein Zugang eingerichtet';
        pre.open = false;
      },
      who = h('b'),
      set = h(
        'details.ai-acc',
        { open: !aiReady() },
        h('summary', 'Zugang: ', who),
        aiSettings(() => cnt())
      );
    const pre = h(
      'details.ai-acc',
      {
        ontoggle: () => {
          if (pre.open) {
            const b = aiBatches(pick());
            $('pre', pre).textContent = b.length
              ? AISYS + '\n\n' + b.map(x => aiPrompt(x, extra)).join('\n\n————\n\n')
              : 'Nichts ausgewählt';
          }
        }
      },
      h('summary', 'Genau ansehen, was gesendet wird'),
      h('pre')
    );
    const list = [...groups].map(([t, a]) => {
      const all = h('input', {
          type: 'checkbox',
          onchange: () => {
            a.forEach((g, i) => {
              g.on = all.checked;
              subs[i].checked = g.on;
            });
            cnt();
            sync();
          }
        }),
        subs = a.map(g =>
          h('input', {
            type: 'checkbox',
            checked: g.on,
            onchange: e => {
              g.on = e.target.checked;
              sync();
              cnt();
            }
          })
        ),
        num1 = h('small'),
        sync = () => {
          const n = a.filter(g => g.on).length;
          all.checked = n === a.length;
          all.indeterminate = n > 0 && n < a.length;
          num1.textContent = `${nf(n)} von ${nf(a.length)}`;
        };
      sync();
      return h(
        'details.ai-g',
        h('summary', h('label', { onclick: e => e.stopPropagation() }, all, h('b', t)), num1),
        h(
          'div.ai-l',
          a.map((g, i) => h('label', subs[i], h('span', g.label)))
        )
      );
    });
    box.replaceChildren(
      ...[
        err && h('p.ai-err', { role: 'alert' }, err),
        set,
        G.length
          ? h('div.ai-gs', list)
          : h('p.fine', ic('circle-check', 22), 'Es sind keine Lücken übrig, die eine KI füllen könnte.'),
        G.blind.length > 0 &&
          h(
            'p.hint',
            `Bilder sieht die KI nicht. Bitte selbst ausfüllen: ${G.blind.slice(0, 6).join('; ')}${G.blind.length > 6 ? ` und ${G.blind.length - 6} weitere` : ''}.`
          ),
        G.length > 0 &&
          field(
            'Hinweise für die KI',
            area(
              extra,
              v => {
                extra = v;
              },
              { rows: 2, placeholder: 'Zum Beispiel: Der Patient hat einen Herzschrittmacher.' }
            ),
            'Freiwillig'
          ),
        G.length > 0 && pre,
        h(
          'p.hint',
          'Gesendet wird nur Text aus diesem Fall. Bilder, Videos, Teamnamen und Punkte bleiben auf diesem Computer.'
        ),
        head(btn('Schließen', { kind: 'ghost', onclick: () => close(null) }), G.length > 0 && go)
      ].filter(Boolean)
    );
    cnt();
  };
  const run = async (L, old = []) => {
    ctl = new AbortController();
    const p = h('progress', { max: 1, value: 0, 'aria-label': 'Fortschritt' }),
      t = h('p');
    box.replaceChildren(
      h('div.ai-run', h('b', 'Die KI arbeitet'), p, t, h('p.hint', 'Das kann je nach Modell einige Minuten dauern.')),
      head(btn('Anhalten', { icon: 'x', onclick: () => ctl.abort() }))
    );
    try {
      const R = await aiRun(L, extra, ctl.signal, (n, all, g) => {
        p.value = all ? n / all : 0;
        t.textContent = `${nf(n)} von ${nf(all)}${g ? ', ' + g : ''}`;
      });
      ctl = null;
      const keep = old.filter(r => !L.includes(r.g));
      if (R.stopped && !R.length && !keep.length) return step1();
      step2([...keep, ...R], R);
    } catch (e) {
      ctl = null;
      if (old.length) {
        toast(e.message, 'err');
        step2(old, {});
      } else step1(e.message);
    }
  };
  const step2 = (R, meta) => {
    const ok = R.filter(r => r.status === 'ok'),
      no = R.filter(r => r.status !== 'ok'),
      go = btn('Übernehmen', {
        kind: 'primary',
        onclick: () => {
          let n = 0;
          for (const r of ok)
            if (r.on) {
              r.g.put(r);
              n++;
            }
          normalizeCase(C);
          touch(true);
          close(true);
          if (SEd.on) SEd.reload();
          else renderEd(true);
          paintNav();
          toast(`${pl(n, 'Vorschlag', 'Vorschläge')} übernommen. „Rückgängig“ macht das wieder rückgängig.`, 'ok');
        }
      }),
      cnt = () => {
        const n = ok.filter(r => r.on).length;
        go.lastChild.textContent = n ? `${pl(n, 'Vorschlag', 'Vorschläge')} übernehmen` : 'Nichts ausgewählt';
        go.disabled = !n;
      };
    const card = r => {
      const g = r.g,
        tx = (k, o = {}) =>
          area(
            plain(r[k]),
            v => {
              r[k] = v;
            },
            { rows: 2, 'aria-label': g.label, ...o }
          ),
        b = [];
      if (kindN[g.kind])
        b.push(
          select(
            r.state,
            STATES.filter(s => s[0] !== 'leer'),
            v => {
              r.state = v;
            },
            { 'aria-label': 'Befundart' }
          ),
          tx('text', { placeholder: 'Ohne Text' }),
          Object.keys(r.values).length > 0 &&
            h(
              'div.ai-v',
              Object.keys(r.values).map(k => {
                const p = g.kc.params[k];
                return h(
                  'label',
                  h('span', p.n),
                  inp(
                    r.values[k],
                    v => {
                      r.values[k] = v;
                    },
                    { class: 'v' }
                  ),
                  h('small', `${p.u || ''} · Norm ${labRef(p) || '–'} · bisher ${p.v || 'leer'}`)
                );
              })
            )
        );
      else if (g.kind === 'mc')
        b.push(
          tx('question'),
          h(
            'div.ai-o',
            r.options.map((o, i) =>
              h(
                'label',
                h('input', {
                  type: 'radio',
                  name: 'ai' + g.id,
                  checked: i === r.correct,
                  onchange: () => {
                    r.correct = i;
                  },
                  'aria-label': `Antwort ${LET[i]} ist richtig`
                }),
                h('b', LET[i]),
                inp(o, v => {
                  r.options[i] = v;
                })
              )
            )
          ),
          tx('expl', { placeholder: 'Erklärung' })
        );
      else if (g.kind === 'folie')
        b.push(
          inp(
            r.title,
            v => {
              r.title = v;
            },
            { 'aria-label': 'Überschrift' }
          ),
          area(
            r.points.join('\n'),
            v => {
              r.points = v.split('\n').filter(x => x.trim());
            },
            { rows: Math.min(8, r.points.length + 1), 'aria-label': 'Stichpunkte' }
          )
        );
      else
        b.push(
          g.kind === 'zeile'
            ? inp(
                r.text,
                v => {
                  r.text = v;
                },
                { 'aria-label': g.label }
              )
            : tx('text', { rows: 3 })
        );
      const el = h(
        'section.ai-r',
        { class: r.on ? '' : 'off' },
        h(
          'label.ai-t',
          h('input', {
            type: 'checkbox',
            checked: r.on,
            onchange: e => {
              r.on = e.target.checked;
              el.classList.toggle('off', !r.on);
              cnt();
            }
          }),
          h('b', g.label),
          g.was && h('small', g.was)
        ),
        h('div.ai-b', b)
      );
      return el;
    };
    const again = btn('Diese Stellen erneut anfragen', {
      icon: 'bot',
      small: true,
      onclick: () =>
        run(
          no.map(r => r.g),
          R
        )
    });
    box.replaceChildren(
      ...[
        (meta.errs || []).length > 0 &&
          h('p.ai-err', { role: 'alert' }, 'Ein Teil der Anfragen ist fehlgeschlagen. ' + meta.errs[0]),
        meta.stopped && h('p.ai-err', 'Angehalten. Die bisherigen Antworten stehen unten.'),
        h(
          'p.hint',
          'KI-Vorschläge können falsch sein. Prüfe jeden Eintrag, bevor du ihn übernimmst. Alle Felder lassen sich hier ändern.'
        ),
        ok.length
          ? h('div.ai-rs', ok.map(card))
          : !no.length &&
            h('p.fine', ic('circle-check', 22), 'Die KI hat nichts gefunden, was geändert werden sollte.'),
        no.length > 0 &&
          h(
            'section.ai-no',
            h('h3', `Zu wenig Information (${no.length})`),
            no.map(r =>
              h(
                'div.ai-n',
                h('b', r.g.label),
                h('p', r.missing),
                inp(
                  r.g.hint,
                  v => {
                    r.g.hint = v;
                  },
                  { placeholder: 'Fehlende Angabe ergänzen', 'aria-label': 'Fehlende Angabe zu ' + r.g.label }
                )
              )
            ),
            h('div', again)
          ),
        head(
          btn('Zurück', { kind: 'ghost', onclick: () => step1() }),
          btn('Verwerfen', { kind: 'ghost', onclick: () => close(null) }),
          ok.length > 0 && go
        )
      ].filter(Boolean)
    );
    if (ok.length) cnt();
  };
  return dlg({
    title: 'KI-Hilfe',
    wide: true,
    cls: 'aid',
    actions: null,
    body: fin => {
      close = fin;
      step1();
      return box;
    },
    onclose: () => {
      if (ctl) ctl.abort();
    }
  });
}
