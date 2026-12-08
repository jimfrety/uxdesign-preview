/* AI search for Browse (prototype).
   Turns a plain English question into filters (status, owner, type, category, classification, dates, folders, flags)
   plus keywords, then ranks what is left. It is rule based, with a small list of related words (cost for fee, and so on).
   No text is sent anywhere and no AI model is called. The same idea in a live product would use a language model and the
   real search index; the screen shows how it reads the question, lets the person correct that, and says why each item matched.
   KSBrowseAI.create({ me, today }) returns { parse, test, why, panel, EXAMPLES }. */
window.KSBrowseAI = (function () {
  'use strict';
  const { esc, icon } = window.KS;

  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const day = (iso) => new Date(iso + 'T00:00:00Z');
  const iso = (d) => d.toISOString().slice(0, 10);
  const addDays = (s, n) => { const d = day(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const addMonths = (s, n) => { const d = day(s); d.setUTCMonth(d.getUTCMonth() + n); return iso(d); };
  const addYears = (s, n) => addMonths(s, n * 12);
  const monday = (s) => addDays(s, -((day(s).getUTCDay() + 6) % 7));
  const nice = (s) => KS.fmtDate(s);

  const STOP = new Set(('a an the of for in on with that which are is was were be been has have had about from to and or by me my mine i it its this these those anything something everything items item files file documents document please can could you what where who when how many much show give tell find get list all any some any used use using need want looking look search related relating regarding every each there their them they we our us do does did not no than then so as at into over under up out more most other also only very just still like changed change changes updated modified edited created owned stuff things new newest').split(' '));
  /* Words that mean more than themselves: a search for "cost" should also find "fee" */
  const CONCEPTS = [
    { id: 'fees', say: 'fees', t: ['fee', 'fees', 'cost', 'costs', 'charge', 'charges', 'pricing'], f: ['fee', 'cost', 'charge', 'icr'] },
    { id: 'warn', say: 'warnings', t: ['warning', 'warnings', 'disclaimer', 'disclaimers', 'caveat', 'caveats'], f: ['warning', 'disclaimer'] },
    { id: 'perf', say: 'performance', t: ['performance', 'returns', 'return', 'results'], f: ['return', 'performance'] },
    { id: 'climate', say: 'climate', t: ['climate', 'sustainability', 'esg', 'carbon'], f: ['climate'] },
    { id: 'pds', say: 'PDS', t: ['pds'], f: ['pds', 'product disclosure'] },
    { id: 'tmd', say: 'TMD', t: ['tmd'], f: ['tmd', 'target market'] },
    { id: 'super', say: 'super', t: ['super', 'superannuation', 'pension', 'retirement'], f: ['super', 'pension', 'retirement'] },
    { id: 'plan', say: 'planning', t: ['planning', 'overlay', 'ordinance', 'landscape'], f: ['planning', 'overlay', 'ordinance', 'landscape', 'schedule', 'clause'] },
    { id: 'old', say: 'superseded', t: ['superseded', 'legacy', 'retired'], f: ['superseded', 'legacy', '2023', '2024'] },
  ];
  const CATEGORY = [
    [/\b(forms?)\b/, 'Forms'], [/\b(templates?)\b/, 'Templates'], [/\b(clause banks?|clauses?)\b/, 'Clause banks'], [/\b(master shells?|shells?)\b/, 'Master shells'],
    [/\b(reusable|shared) (content|blocks?|text)\b/, 'Content'],
  ];
  const TYPES = [
    [/\b(pdfs?)\b/, ['PDF'], 'PDF'], [/\b(spreadsheets?|excel|xlsx)\b/, ['XLSX'], 'Spreadsheet'], [/\bxml\b/, ['XML'], 'XML'],
    [/\b(images?|pictures?|photos?|logos?|charts?|illustrations?|graphics?)\b/, ['SVG', 'PNG', 'JPG', 'TIF'], 'Image'],
  ];

  function create(opt) {
    const ME = opt.me || 'Jennifer Park', TODAY = opt.today || KS.TODAY;
    const folderNodes = () => (opt.folders ? opt.folders() : []).filter((n) => n.name.length >= 4 && n.name !== 'Root').sort((a, b) => b.name.length - a.name.length);

    function parse(raw) {
      const cons = [];
      const add = (c) => { if (!cons.some((x) => x.id === c.id)) cons.push(c); };
      let o = ' ' + String(raw).replace(/[\u2019]/g, "'").replace(/\s+/g, ' ').trim() + ' ';
      const owners = opt.owners ? opt.owners() : [];

      /* ----- Who: full names, capitalised first or last names, and "by <name>" ----- */
      const byName = {}; owners.forEach((n) => { const [f, ...r] = n.split(' '), l = r.join(' '); [f, l].forEach((t) => { if (t) (byName[t.toLowerCase()] = byName[t.toLowerCase()] || []).push(n); }); });
      const ownerSets = [];
      owners.forEach((n) => { const re = new RegExp("\\b" + n.replace(/ /g, '\\s+') + "(?:'s)?\\b", 'i'); if (re.test(o)) { ownerSets.push([n]); o = o.replace(re, ' '); } });
      o = o.replace(/\b([A-Z][a-z]+)(?:'s)?\b/g, (m, w) => { const hit = byName[w.toLowerCase()]; if (hit) { ownerSets.push([...new Set(hit)]); return ' '; } return m; });
      o = o.replace(/\b(by|from|owner|owned by|created by|edited by|uploaded by)\s+([a-z]+)(?:'s)?\b/g, (m, p, w) => { const hit = byName[w]; if (hit) { ownerSets.push([...new Set(hit)]); return ' '; } return m; });
      ownerSets.forEach((names) => add({ id: 'owner:' + names.join('|'), group: 'owner', label: `Owner: ${names.join(' or ')}`, test: (it) => names.includes(it.owner) }));

      let s = o.toLowerCase();
      const take = (re, fn) => { s = s.replace(re, (...m) => { fn(m); return ' '; }); };
      s = s.replace(/\b(show|give|tell|find|get|list)\s+me\b/g, ' ');
      take(/\b(my|mine|i own|i created|i edited|i uploaded|by me|owned by me|i've (?:created|edited|uploaded))\b/g, () => add({ id: 'owner:' + ME, group: 'owner', label: `Owner: ${ME} (you)`, test: (it) => it.owner === ME }));

      /* ----- When ----- */
      const time = (id, label, from, to) => add({ id: 'time:' + id, group: 'time', label: `Modified: ${label}`, test: (it) => (!from || it.modified >= from) && (!to || it.modified <= to) });
      take(/\b(today)\b/g, () => time('today', 'today', TODAY, TODAY));
      take(/\b(yesterday)\b/g, () => time('yest', 'yesterday', addDays(TODAY, -1), addDays(TODAY, -1)));
      take(/\bthis week\b/g, () => time('tw', 'this week', monday(TODAY), TODAY));
      take(/\blast week\b/g, () => time('lw', 'last week', addDays(monday(TODAY), -7), addDays(monday(TODAY), -1)));
      take(/\bthis month\b/g, () => time('tm', 'this month', TODAY.slice(0, 8) + '01', TODAY));
      take(/\blast month\b/g, () => { const f = addMonths(TODAY.slice(0, 8) + '01', -1); time('lm', 'last month', f, addDays(TODAY.slice(0, 8) + '01', -1)); });
      take(/\bthis year\b/g, () => time('ty', 'this year', TODAY.slice(0, 5) + '01-01', TODAY));
      take(/\blast year\b/g, () => { const y = +TODAY.slice(0, 4) - 1; time('ly', String(y), `${y}-01-01`, `${y}-12-31`); });
      take(/\b(?:in the |in |over the )?(?:last|past) (\d+) (day|week|month|year)s?\b/g, (m) => { const n = +m[1], u = m[2]; const from = u === 'day' ? addDays(TODAY, -n) : u === 'week' ? addDays(TODAY, -7 * n) : u === 'month' ? addMonths(TODAY, -n) : addYears(TODAY, -n); time(`l${n}${u}`, `last ${n} ${u}${n === 1 ? '' : 's'}`, from, TODAY); });
      take(/\b(recent(?:ly)?|lately|new(?:est)?)\b/g, () => time('recent', 'last 30 days', addDays(TODAY, -30), TODAY));
      take(/\b(?:older than|more than|over) (\d+) (month|year)s?(?: old)?\b/g, (m) => { const n = +m[1]; time(`o${n}${m[2]}`, `more than ${n} ${m[2]}${n === 1 ? '' : 's'} ago`, null, m[2] === 'year' ? addYears(TODAY, -n) : addMonths(TODAY, -n)); });
      take(/\b(old|outdated|stale|out of date|not (?:been )?(?:updated|changed|touched|edited) (?:in|for) (?:a|over a) year)\b/g, () => time('stale', 'more than a year ago', null, addYears(TODAY, -1)));
      take(/\bbefore (20\d\d)\b/g, (m) => time(`b${m[1]}`, `before ${m[1]}`, null, `${+m[1] - 1}-12-31`));
      take(/\b(?:since|after) (20\d\d)\b/g, (m) => time(`s${m[1]}`, `since ${m[1]}`, `${m[1]}-01-01`, null));
      take(/\b(?:in|during|from) (january|february|march|april|may|june|july|august|september|october|november|december)(?: (20\d\d))?\b/g, (m) => { const mi = MONTHS.indexOf(m[1]), y = m[2] || TODAY.slice(0, 4), p = String(mi + 1).padStart(2, '0'); time(`m${y}${p}`, `${m[1][0].toUpperCase()}${m[1].slice(1)} ${y}`, `${y}-${p}-01`, `${y}-${p}-31`); });
      take(/\b(?:in |from |during )?(20\d\d)\b/g, (m) => time(`y${m[1]}`, m[1], `${m[1]}-01-01`, `${m[1]}-12-31`));

      /* ----- Status, classification and flags ----- */
      const ST = [[/\b(drafts?)\b/, 'Draft'], [/\b(approved|signed off)\b/, 'Approved'], [/\b(in review|under review|pending review|awaiting review|being reviewed)\b/, 'In review'], [/\b(locked)\b/, 'Locked']];
      ST.forEach(([re, v]) => take(new RegExp(re.source, 'g'), () => add({ id: 'status:' + v, group: 'status', label: `State: ${v}`, test: (it) => it.status === v })));
      [[/\b(public)\b/, 'Public'], [/\b(internal)\b/, 'Internal'], [/\b(confidential|sensitive|private)\b/, 'Confidential']].forEach(([re, v]) => take(new RegExp(re.source, 'g'), () => add({ id: 'cls:' + v, group: 'cls', label: `Classification: ${v}`, test: (it) => it.cls === v })));
      take(/\b(issues?|problems?|overdue|failed|failing|errors?|needs? attention|broken)\b/g, () => add({ id: 'flag:issue', group: 'flag', label: 'Has an issue', test: (it) => !!it.issue }));
      take(/\b(favou?rites?|starred|pinned)\b/g, () => add({ id: 'flag:fav', group: 'flag', label: 'Favourites', test: (it) => !!it.fav }));

      /* ----- Where: a folder named after "in", "under" or "from" ----- */
      folderNodes().forEach((n) => {
        const re = new RegExp("\\b(?:in|under|inside|within|from)\\s+(?:the\\s+)?" + n.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "(?:\\s+folder)?\\b", 'g');
        take(re, () => add({ id: 'folder:' + n.path, group: 'folder', label: `In folder: ${n.name}`, test: (it) => it.folder.startsWith(n.path) }));
      });

      /* ----- What kind ----- */
      CATEGORY.forEach(([re, cat]) => take(new RegExp(re.source, 'g'), () => add({ id: 'cat:' + cat, group: 'cat', label: `Category: ${cat}`, test: (it) => it.cat === cat })));
      TYPES.forEach(([re, types, name]) => take(new RegExp(re.source, 'g'), () => add({ id: 'type:' + name, group: 'type', label: `Type: ${name}`, test: (it) => types.includes(it.type) })));

      /* ----- Everything left is a keyword ----- */
      const words = (s.match(/[a-z0-9][a-z0-9'-]*/g) || []).map((w) => w.replace(/'s$/, ''));
      words.forEach((w) => {
        if (STOP.has(w) || (w.length < 3 && !['qa'].includes(w))) return;
        const c = CONCEPTS.find((x) => x.t.includes(w));
        if (c) return add({ id: 'kw:' + c.id, group: 'kw', label: `Mentions: ${c.say}`, say: c.say, forms: c.f });
        const stem = w.length > 4 ? w.replace(/(?:ies|es|s)$/, (m) => (m === 'ies' ? 'y' : '')) : w;
        add({ id: 'kw:' + w, group: 'kw', label: `Mentions: ${w}`, say: w, forms: [...new Set([w, stem])] });
      });
      return { raw: String(raw).trim(), cons };
    }

    const lcText = (it) => ({ name: it.name.toLowerCase(), meta: it.meta.toLowerCase(), other: `${it.owner} ${it.type} ${it.cat} ${it.cls} ${it.status} ${it.folder}`.toLowerCase() });
    const kwWeight = (c, t) => {
      let best = 0;
      c.forms.forEach((f) => {
        const re = new RegExp('(^|[^a-z0-9])' + f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        if (re.test(t.name)) best = Math.max(best, 3); else if (re.test(t.meta)) best = Math.max(best, 2); else if (re.test(t.other)) best = Math.max(best, 1);
      });
      return best;
    };
    /* Returns { ok, score, why }. Filters in the same group are alternatives (Draft or In review); different groups all apply. */
    function test(ai, it) {
      const on = ai.parsed.cons.filter((c) => !ai.off.has(c.id));
      const groups = {}; on.forEach((c) => (groups[c.group] = groups[c.group] || []).push(c));
      let score = 0; const why = [];
      for (const g of Object.keys(groups)) {
        const list = groups[g];
        if (g === 'kw') {
          const t = lcText(it), hit = list.map((c) => [c, kwWeight(c, t)]).filter(([, w]) => w > 0);
          if (ai.mode === 'all' ? hit.length < list.length : !hit.length) return { ok: false };
          hit.forEach(([c, w]) => { score += w; });
          why.push(`matches ${hit.map(([c]) => `"${c.say}"`).join(', ')}`);
        } else {
          const m = list.find((c) => c.test(it)); if (!m) return { ok: false };
          why.push(m.label.replace(/^[A-Za-z ]+: /, ''));
        }
      }
      return { ok: true, score, why };
    }
    const hasKw = (ai) => ai.parsed.cons.some((c) => c.group === 'kw' && !ai.off.has(c.id));
    const hasFolder = (ai) => ai.parsed.cons.some((c) => c.group === 'folder' && !ai.off.has(c.id));

    /* ---------- The panel above the results ---------- */
    const EXAMPLES = [
      'Draft documents I own', 'Approved PDFs about fees', 'Anything with issues', 'Changed in the last 30 days', 'Confidential forms',
      'Templates owned by Elaine', 'Warnings used in documents', 'Superseded planning amendments',
    ];
    const chipBtn = (c, off) => `<span class="inline-flex items-center gap-xs rounded-full border ${off ? 'border-dashed border-light-outline text-light-on-surface-muted' : 'border-light-primary bg-light-primary-container text-light-on-primary-container'} pl-sm pr-xs py-0.5 text-label-md">
      <span class="${off ? 'line-through' : ''}">${esc(c.label)}</span>
      <button type="button" data-ai-${off ? 'on' : 'off'}="${esc(c.id)}" aria-label="${off ? 'Use' : 'Stop using'} this filter: ${esc(c.label)}" title="${off ? 'Use this filter again' : 'Stop using this filter'}" class="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${icon(off ? 'add' : 'close', 14)}</button></span>`;

    function panel(ai, list, scope, countWithout) {
      const head = `<div class="flex items-start gap-sm">${icon('auto_awesome', 22, 'text-light-primary mt-0.5 shrink-0')}<div class="min-w-0 flex-1"><div class="flex items-center gap-sm flex-wrap"><h2 class="text-title-sm">AI search</h2><span class="inline-flex items-center px-sm py-0.5 rounded-sm text-label-sm bg-[#EFE6FA] text-[#5B2E91]">Prototype</span></div>`;
      const note = `<p class="text-body-sm text-light-on-surface-muted mt-sm">Prototype: your question is read with simple rules, not a live AI model. Check the filters above are what you meant; you can switch any of them off.</p>`;
      if (!ai) {
        return `<div class="rounded-md border border-light-primary/40 bg-light-primary-container/40 p-md" data-ai-panel>${head}
          <p class="text-body-md mt-xs">Ask for what you need in plain English. I turn your words into filters such as status, owner, type, folder and date, then search names and descriptions, including related words (cost for fee).</p>
          <p class="text-label-md text-light-on-surface-variant mt-sm mb-xs">Try one of these</p>
          <div class="flex flex-wrap gap-xs">${EXAMPLES.map((e) => `<button type="button" data-ai-ex="${esc(e)}" class="px-sm py-0.5 rounded-full border border-light-outline bg-light-surface text-body-sm hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${esc(e)}</button>`).join('')}</div>${note}</div></div></div>`;
      }
      const cons = ai.parsed.cons;
      const n = list.length, top = list[0];
      const byStatus = {}; list.forEach((i) => { byStatus[i.status] = (byStatus[i.status] || 0) + 1; });
      let answer;
      if (!cons.length) answer = `I could not pick out anything to search for. Try naming a topic, a type of item, an owner or a date.`;
      else if (!n) answer = `I could not find anything for that. Switch off one of the filters below, or ask in a different way.`;
      else {
        const mix = Object.keys(byStatus).length > 1 ? ` ${Object.entries(byStatus).map(([k, v]) => `${v} ${k}`).join(', ')}.` : '';
        answer = `Found <b>${n}</b> ${n === 1 ? 'item' : 'items'}${scope}.${hasKw(ai) && top ? ` Best match: <b>${esc(top.name)}</b> (${esc(top.status)}, ${esc(top.owner)}, ${esc(nice(top.modified))}).` : ''}${mix}`;
      }
      const relaxed = ai.mode === 'any' && cons.filter((c) => c.group === 'kw' && !ai.off.has(c.id)).length > 1 && n
        ? `<p class="text-body-sm text-light-on-warning-container mt-xs flex items-start gap-xs">${icon('info', 16, 'shrink-0 mt-0.5')}Nothing matched every word, so these match some of them. The closest are first.</p>` : '';
      /* When nothing matches, say which filter to drop to get something */
      const relax = !n ? cons.filter((c) => !ai.off.has(c.id)).map((c) => [c, countWithout(c.id)]).filter(([, k]) => k > 0) : [];
      /* Ways to narrow a long list */
      const narrow = [];
      if (n > 3) {
        const facet = (get, label) => { const c = {}; list.forEach((i) => { c[get(i)] = (c[get(i)] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => [label, k]); };
        if (!cons.some((c) => c.group === 'status')) narrow.push(...facet((i) => i.status, 'status'));
        if (!cons.some((c) => c.group === 'owner')) narrow.push(...facet((i) => i.owner, 'owner').slice(0, 2));
      }
      return `<div class="rounded-md border border-light-primary/40 bg-light-primary-container/40 p-md" data-ai-panel>${head}
        <p class="text-body-sm text-light-on-surface-variant mt-xs">You asked: <i>${esc(ai.parsed.raw)}</i></p></div></div>
        <p class="text-body-md mt-sm" role="status" aria-live="polite">${answer}</p>${relaxed}
        ${relax.length ? `<p class="text-label-md text-light-on-surface-variant mt-sm mb-xs">Try without</p><div class="flex flex-wrap gap-xs">${relax.map(([c, k]) => `<button type="button" data-ai-off="${esc(c.id)}" class="px-sm py-0.5 rounded-full border border-light-primary bg-light-surface text-body-sm text-light-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${esc(c.label)} <span class="text-light-on-surface-variant">(${k} ${k === 1 ? 'item' : 'items'} without it)</span></button>`).join('')}</div>` : ''}
        ${cons.length ? `<p class="text-label-md text-light-on-surface-variant mt-sm mb-xs">How I read it</p><div class="flex flex-wrap gap-xs">${cons.map((c) => chipBtn(c, ai.off.has(c.id))).join('')}</div>` : ''}
        ${narrow.length ? `<p class="text-label-md text-light-on-surface-variant mt-sm mb-xs">Narrow down</p><div class="flex flex-wrap gap-xs">${narrow.map(([l, k]) => `<button type="button" data-ai-narrow="${esc(l === 'owner' ? `by ${k}` : k)}" class="px-sm py-0.5 rounded-full border border-light-outline bg-light-surface text-body-sm hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${esc(k)}</button>`).join('')}</div>` : ''}${note}</div>`;
    }
    const whyLine = (ai, it) => { const r = test(ai, it); return r.ok && r.why.length ? `<p class="text-body-sm text-light-primary truncate flex items-center gap-xs">${icon('auto_awesome', 12)}<span class="truncate">${esc(r.why.join(' · '))}</span></p>` : ''; };

    return { parse, test, hasKw, hasFolder, panel, whyLine, EXAMPLES };
  }
  return { create };
})();
