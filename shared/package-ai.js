/* AI assistant and Properties panels for the Portfolio management inspector (Process control and Package builder).

   Harmonise content: looks across the items in a package for passages that are the same or nearly the same, shows how they
   differ, and offers to turn them into one reusable item (or link them to one that already exists).
   Find similar content: looks across the system for content like the package's items and lets the user tick the ones to add.

   All of it is simulated. The wording of each item's passages is made up from the item's type, and similarity is worked out with
   simple rules (word matching), not a live AI model. Nothing is saved except the package changes the user confirms.

   Each page hands over an api:
     ai:    { key, name, items(), selectedIds(), add(libraryItems), createReusable({ name, ids, replace, existing }) -> undo }
     props: () => { id, name, status, created, createdBy, items, runs, states, tagCatalog }
   KS.renderInspector (ks.js) calls aiPanel and propsPanel; clicks, changes and details toggles come back through onClick,
   onChange and onToggle. */
(function () {
  'use strict';
  const KS = window.KS, { esc, icon, chip, avatar, verifChip, pkgChip } = KS;

  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const FUND = '\u27E6Fund_name\u27E7', DATE = '\u27E6Date\u27E7'; /* one word each, so word matching treats them as a single field */

  /* ---------- The system library: content across the system that is not (yet) in the package ---------- */
  const L = (id, title, type, issuer, owner, verif, tags, folder, modified) => ({ id, title, type, issuer, owner, verif, tags, path: `\\Root\\Main Folder\\${folder}\\`, modified });
  const LIB = [
    L('7021033', 'Climate Disclosure Report 2025', 'Report', 'Meridian Super', 'Priya Nair', 'Verified', [], '00. Evidence Library', '14 Aug 2026'),
    L('7031188', 'Privacy Statement — PDS (2027 refresh)', 'Clause bank', 'Northbridge AM', 'Priya Nair', 'Unverified', ['Privacy'], '02. Clause Banks\\Privacy\\Working', '14 Aug 2026'),
    L('3432131', 'Warnings clause bank.docx', 'Clause bank', 'Meridian Super', 'Jennifer Park', 'Verified', ['Regulatory change'], '02. Clause Banks\\Regulated Warnings', '12 Aug 2026'),
    L('4796505', 'TMD target market clause bank', 'Clause bank', 'Atlas Wealth', 'Sarah Chen', 'Verified', [], '02. Clause Banks\\TMD Clause Bank', '11 Aug 2026'),
    L('7020545', 'Statement of advice master shell', 'Document', 'Atlas Wealth', 'Michael Torres', 'Verified', [], 'Document Archive & Custom', '7 Aug 2026'),
    L('7010101', 'Growth Fund — Short Form PDS', 'PDS', 'Meridian Super', 'Jennifer Park', 'Verified', [], '01. Product Disclosure', '7 Jul 2026'),
    L('7010202', 'Balanced Fund — Target Market Determination', 'TMD', 'Atlas Wealth', 'Sarah Chen', 'Verified', [], '03. TMDs', '5 Jul 2026'),
    L('3432200', 'Fees and costs clause bank', 'Clause bank', 'Meridian Super', 'Michael Torres', 'Unverified', ['Fees'], '02. Clause Banks\\Fees', '3 Jul 2026'),
    L('4796511', 'Distribution conditions clause bank', 'Clause bank', 'Northbridge AM', 'Sarah Chen', 'Verified', [], '02. Clause Banks\\TMD Clause Bank', '1 Jul 2026'),
    L('7040001', 'Fees and costs — standard disclosure', 'Reusable content', 'Meridian Super', 'Michael Torres', 'Verified', ['Fees'], '04. Reusable Content\\Fees', '29 Jun 2026'),
    L('7040002', 'Cooling-off period — standard wording', 'Reusable content', 'Atlas Wealth', 'Sarah Chen', 'Verified', [], '04. Reusable Content\\Warnings', '24 Jun 2026'),
    L('7040003', 'Complaints handling — standard wording', 'Reusable content', 'Meridian Super', 'Jennifer Park', 'Verified', ['Complaints'], '04. Reusable Content\\Complaints', '22 Jun 2026'),
    L('7040004', 'Investment risk warning — standard wording', 'Reusable content', 'Northbridge AM', 'Priya Nair', 'Verified', ['Regulatory change'], '04. Reusable Content\\Warnings', '19 Jun 2026'),
    L('7040005', 'Target market review triggers', 'Reusable content', 'Northbridge AM', 'Sarah Chen', 'Verified', [], '04. Reusable Content\\TMD', '17 Jun 2026'),
    L('7050001', 'Conservative Fund — Short Form PDS', 'PDS', 'Atlas Wealth', 'Michael Torres', 'Verified', ['Fees'], '01. Product Disclosure', '12 Jun 2026'),
    L('7050002', 'Income Fund — Short Form PDS', 'PDS', 'Meridian Super', 'Sarah Chen', 'Unverified', [], '01. Product Disclosure', '10 Jun 2026'),
    L('7050003', 'International Shares Fund — PDS', 'PDS', 'Northbridge AM', 'Priya Nair', 'Verified', ['Privacy'], '01. Product Disclosure', '9 Jun 2026'),
    L('7060001', 'Sustainable Fund — TMD', 'TMD', 'Northbridge AM', 'Priya Nair', 'Verified', [], '03. TMDs', '8 Jun 2026'),
    L('7060002', 'Cash Fund — TMD', 'TMD', 'Atlas Wealth', 'Michael Torres', 'Unverified', ['Needs legal review'], '03. TMDs', '6 Jun 2026'),
    L('7060003', 'Infrastructure Fund — Target Market Determination', 'TMD', 'Meridian Super', 'Jennifer Park', 'Verified', [], '03. TMDs', '2 Jun 2026'),
    L('7070001', 'Climate Disclosure Report 2024', 'Report', 'Meridian Super', 'Priya Nair', 'Verified', [], '00. Evidence Library', '30 Jun 2025'),
    L('7070002', 'Modern Slavery Statement 2025', 'Report', 'Meridian Super', 'Sarah Chen', 'Verified', ['Regulatory change'], '00. Evidence Library', '28 Jul 2026'),
    L('7070003', 'Sustainability Report summary 2025', 'Report', 'Northbridge AM', 'Michael Torres', 'Unverified', [], '00. Evidence Library', '21 Jul 2026'),
    L('3432099', 'Fees and costs clause bank (2024, superseded)', 'Clause bank', 'Meridian Super', 'Michael Torres', 'Unverified', ['Fees', 'Superseded'], '02. Clause Banks\\Fees\\Archive', '3 Jul 2025'),
    L('7080001', 'Privacy notice — web form', 'Form', 'Atlas Wealth', 'Priya Nair', 'Verified', ['Privacy'], '05. Forms', '15 May 2026'),
    L('7080002', 'Complaints policy summary', 'Document', 'Meridian Super', 'Jennifer Park', 'Verified', ['Complaints'], 'Document Archive & Custom', '4 May 2026'),
    L('7080003', 'Financial services guide master shell', 'Document', 'Atlas Wealth', 'Michael Torres', 'Verified', [], 'Document Archive & Custom', '2 May 2026'),
    L('4796520', 'Distribution conditions — platform variant', 'Clause bank', 'Atlas Wealth', 'Sarah Chen', 'Unverified', [], '02. Clause Banks\\TMD Clause Bank', '27 Apr 2026'),
    L('3432150', 'Regulated warnings — retail', 'Clause bank', 'Meridian Super', 'Jennifer Park', 'Verified', ['Regulatory change'], '02. Clause Banks\\Regulated Warnings', '20 Apr 2026'),
    L('7080004', 'Annual member statement template', 'Document', 'Meridian Super', 'Michael Torres', 'Verified', ['Fees'], 'Document Archive & Custom', '9 Apr 2026'),
  ];

  /* ---------- What each item says: made-up passages, by item type ---------- */
  const TAILS = [
    ' This fund invests mainly in shares, so it is likely to have more frequent negative returns.',
    ' This fund holds mostly cash and bonds, so returns are steadier but may not keep up with inflation.',
    ' Property valuations and interest rates can affect the unit price, and you may wait to withdraw.',
    ' Currency movements on overseas assets can add to the ups and downs in your returns.',
  ];
  const RISK_BASE = 'All investments carry risk. The value of {fund} can rise and fall, and you could lose some or all of your money. Returns are not guaranteed.';
  const TMD_PROFILES = [
    ['investors who want long-term growth and can accept high volatility over a minimum seven year period', 'investors who need access to their money in the short term'],
    ['investors who want steady income and some capital growth with moderate risk', 'investors who cannot accept any loss of capital'],
    ['members who want capital stability and easy access to their savings', 'investors seeking high returns over the long term'],
    ['investors who want exposure to listed property and infrastructure for income over five years', 'investors who need daily liquidity'],
  ];
  const PRIVACY_A = 'We collect personal information about you to manage your investment in {fund} and to meet our legal obligations. We do not sell your information. You can ask to see or correct your information at any time by contacting us. Our full privacy policy was last updated on {date}.';
  const FEES_A = 'The fees and costs of {fund} are deducted from your investment before returns are declared. Fees can be negotiated in some cases. Past fees are not a reliable indicator of future fees. See the fees and costs section for current amounts as at {date}.';
  const COOL_A = 'You have 14 days to change your mind about {fund}. The 14 days starts on the earlier of the day we confirm your investment or the fifth business day after we issue the units. If you cancel, we return your money less any market movement and reasonable costs.';
  const COMP_A = 'If you have a complaint about {fund}, contact us first. We will acknowledge your complaint within one business day and respond within 30 calendar days. If you are not satisfied, you can contact the Australian Financial Complaints Authority at no cost to you.';
  const DIST_A = '{fund} may be distributed directly or through platforms and advisers. Distributors must give the product disclosure statement before accepting an application. Distributors must keep records of sales for at least seven years.';
  const REV_A = 'We will review this determination at least once every 12 months. We will also review it earlier if there is a significant dealing outside the target market, a material change to the product, or a significant rise in complaints.';
  const BASIS_A = 'This report is prepared in line with the climate-related disclosure standard and covers the year ended {date}. Information is drawn from {fund} records and has not been independently restated.';
  const ASSUR_A = 'Limited assurance over selected metrics was provided by an independent auditor. The assurance statement is available on request.';

  /* name: heading. v: wordings, the first is the current standard. reusable: the library item that already holds the standard wording. */
  const TOP = {
    privacy: { name: 'Privacy statement', v: [PRIVACY_A, PRIVACY_A.replace('We do not sell', 'We never sell'),
      'We collect personal information about you to administer your investment in {fund} and to comply with the law. We do not sell your information. You may request access to your information or ask us to correct it. Our privacy policy was last updated on {date}.'],
      reusable: { title: 'Privacy statement — standard', ver: 'v3' } },
    fees: { name: 'Fees and costs warning', v: [FEES_A, FEES_A.replace('Fees can be negotiated in some cases.', 'Some fees may be negotiated.'),
      'Fees and costs for {fund} are taken from your account before returns are declared. Past fees are not a reliable indicator of future fees. Amounts are shown as at {date}.'] },
    cooling: { name: 'Cooling-off period', v: [COOL_A, COOL_A.replace('less any market movement', 'less any fall in value'),
      'You may cancel your investment in {fund} within 14 days of the day we confirm it. If you cancel, we return your money less any market movement and reasonable costs.'],
      reusable: { title: 'Cooling-off period — standard wording', ver: 'v2' } },
    complaints: { name: 'Complaints handling', v: [COMP_A, COMP_A.replace('30 calendar days', '30 days'),
      'If you are unhappy with {fund}, please contact us. We aim to resolve complaints within 45 days. You can also contact the Australian Financial Complaints Authority.'],
      reusable: { title: 'Complaints handling — standard wording', ver: 'v4' } },
    risk: { name: 'Investment risk warning', v: TAILS.map((t) => RISK_BASE + t), reusable: { title: 'Investment risk warning — standard wording', ver: 'v2' } },
    tmd: { name: 'Target market description', v: [] },
    dist: { name: 'Distribution conditions', v: [DIST_A, DIST_A.replace('Distributors must keep records of sales for at least seven years.', 'Distributors must keep sales records for at least seven years.'),
      DIST_A.replace(' Distributors must keep records of sales for at least seven years.', '')] },
    review: { name: 'Review triggers', v: [REV_A, REV_A.replace('a significant rise in complaints', 'a rise in complaints').replace('product, or', 'product or'), 'We review this determination each year.'] },
    basis: { name: 'Basis of preparation', v: [BASIS_A, BASIS_A.replace('independently restated', 'restated'), 'This report covers the year ended {date} and follows the current reporting guidelines.'] },
    assurance: { name: 'Assurance statement', v: [ASSUR_A, ASSUR_A.replace('The assurance statement', 'A copy of the assurance statement')] },
  };
  const TOPICS_OF = { PDS: ['privacy', 'fees', 'cooling', 'complaints', 'risk'], TMD: ['tmd', 'dist', 'review'], Report: ['basis', 'privacy', 'assurance'], Document: ['privacy', 'complaints'] };

  const fundOf = (it) => { const m = /^(.*?\bFund)\b/.exec(it.title); return m ? m[1] : it.issuer; };
  const dateOf = (it) => it.date || it.modified || '1 Jul 2026';
  const fill = (t, it) => t.split('{fund}').join(fundOf(it)).split('{date}').join(dateOf(it));
  const norm = (t) => t.split('{fund}').join(FUND).split('{date}').join(DATE);

  /* The passages of an item: topic, which wording it uses (0 is the current standard) and the text. A passage already linked to a reusable item has a ref. */
  function contentOf(it) {
    return (TOPICS_OF[it.type] || []).map((topic) => {
      const t = TOP[topic], h = hash(it.id + topic);
      if (t.reusable && (topic === 'cooling' || topic === 'complaints') && hash(it.id + topic + 'ref') % 5 === 0) return { topic, ref: t.reusable.title };
      let vi, text;
      if (topic === 'tmd') { const p = TMD_PROFILES[hash(it.id) % 4]; vi = hash(it.id) % 4; text = `{fund} is designed for ${p[0]}. It is likely to be unsuitable for ${p[1]}.`; }
      else if (topic === 'risk') { vi = hash(it.id) % 4; text = t.v[vi]; }
      else { vi = h % 10 < 6 ? 0 : h % 10 < 9 ? 1 : Math.min(2, t.v.length - 1); text = t.v[vi]; }
      return { topic, variant: vi, text: fill(text, it) };
    });
  }

  /* ---------- Word matching ---------- */
  const words = (t) => t.split(/\s+/).filter(Boolean);
  function lcs(a, b) {
    const n = a.length, m = b.length, T = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    return T;
  }
  const ratio = (a, b) => (a.length + b.length ? (2 * lcs(a, b)[0][0]) / (a.length + b.length) : 1);
  /* From the standard wording (a) to an item's wording (b): equal, del (in the standard only) and ins (in the item only) */
  function diff(a, b) {
    const T = lcs(a, b), ops = []; let i = 0, j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { ops.push(['eq', a[i]]); i++; j++; }
      else if (T[i + 1][j] >= T[i][j + 1]) { ops.push(['del', a[i]]); i++; }
      else { ops.push(['ins', b[j]]); j++; }
    }
    while (i < a.length) ops.push(['del', a[i++]]);
    while (j < b.length) ops.push(['ins', b[j++]]);
    return ops;
  }
  const field = (w) => (w.includes(FUND) || w.includes(DATE)
    ? esc(w).split(esc(FUND)).join(`<span class="px-xs rounded-xs bg-light-info-container text-light-on-info-container">Fund name</span>`).split(esc(DATE)).join(`<span class="px-xs rounded-xs bg-light-info-container text-light-on-info-container">Date</span>`)
    : esc(w));
  const plainText = (ws) => ws.map(field).join(' ');
  const diffHtml = (ops) => ops.map(([k, w]) => (k === 'eq' ? field(w) : k === 'del'
    ? `<del class="px-xs rounded-xs bg-light-error-container text-light-on-error-container">${field(w)}</del>`
    : `<ins class="px-xs rounded-xs bg-light-success-container text-light-on-success-container no-underline">${field(w)}</ins>`)).join(' ');

  /* ---------- Harmonise: find passages that repeat across the package ---------- */
  function analyse(items) {
    const by = {}; let linked = 0;
    items.forEach((it) => contentOf(it).forEach((b) => {
      if (b.ref) { linked++; return; }
      const n = norm(b.text.split(fundOf(it)).join('{fund}').split(dateOf(it)).join('{date}'));
      (by[b.topic] = by[b.topic] || []).push({ it, b, norm: n, w: words(n) });
    }));
    const cands = [], none = [];
    Object.keys(by).forEach((topic) => {
      const ms = by[topic]; if (ms.length < 2) return;
      const count = {}; ms.forEach((m) => { count[m.norm] = (count[m.norm] || 0) + 1; m.v = m.b.variant; });
      const std = ms.slice().sort((a, b) => (count[b.norm] - count[a.norm]) || (a.v - b.v))[0];
      ms.forEach((m) => { m.sim = ratio(std.w, m.w); m.ops = m.norm === std.norm ? null : diff(std.w, m.w); });
      const avg = ms.reduce((n, m) => n + m.sim, 0) / ms.length;
      const t = TOP[topic], same = ms.filter((m) => m.norm === std.norm).length;
      let existing = null;
      if (t.reusable) { const s = ratio(std.w, words(norm(t.v[0]))); if (s >= 0.8) existing = { ...t.reusable, sim: s }; }
      const c = { topic, name: t.name, ms, std, avg, same, verified: ms.filter((m) => m.it.verif === 'Verified').length, existing,
        fields: [FUND, DATE].filter((f) => std.norm.includes(f)).map((f) => (f === FUND ? 'Fund name' : 'Date')),
        level: avg >= 0.99 ? 'same' : avg >= 0.88 ? 'ready' : avg >= 0.75 ? 'review' : 'no' };
      (c.level === 'no' ? none : cands).push(c);
    });
    cands.sort((a, b) => (b.ms.length - a.ms.length) || (b.avg - a.avg));
    none.sort((a, b) => b.ms.length - a.ms.length);
    const touched = new Set(); cands.forEach((c) => c.ms.forEach((m) => touched.add(m.it.id)));
    return { cands, none, linked, touched: touched.size, total: items.length };
  }

  /* ---------- Find similar: score library items against the package ---------- */
  const CONCEPT = { privacy: 'privacy', fees: 'fees', fee: 'fees', costs: 'fees', cost: 'fees', complaints: 'complaints', complaint: 'complaints', warnings: 'warnings', warning: 'warnings',
    risk: 'risk', climate: 'climate', sustainability: 'climate', sustainable: 'climate', slavery: 'slavery', cooling: 'cooling', tmd: 'tmd', target: 'tmd', market: 'tmd', determination: 'tmd',
    distribution: 'distribution', pds: 'pds', disclosure: 'disclosure', report: 'report', growth: 'growth', balanced: 'balanced', conservative: 'conservative', income: 'income',
    shares: 'shares', advice: 'advice', guide: 'advice', regulated: 'warnings', clause: 'clause', conditions: 'distribution', review: 'review', triggers: 'review', statement: 'statement', notice: 'statement', policy: 'statement' };
  const concepts = (it) => new Set(`${it.title} ${(it.tags || []).join(' ')}`.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).map((t) => CONCEPT[t]).filter(Boolean));
  function score(lib, base) {
    const a = concepts(lib), b = concepts(base), shared = [...a].filter((x) => b.has(x));
    const jac = a.size || b.size ? shared.length / new Set([...a, ...b]).size : 0;
    const tags = (lib.tags || []).filter((t) => (base.tags || []).includes(t));
    const sameType = lib.type === base.type, sameIssuer = lib.issuer === base.issuer;
    const s = 0.55 * jac + (sameType ? 0.2 : 0) + (tags.length ? 0.15 : 0) + (sameIssuer ? 0.1 : 0);
    const why = [];
    if (shared.length) why.push(`covers ${shared.slice(0, 3).join(', ')}`);
    if (sameType) why.push(`same type (${lib.type})`);
    if (tags.length) why.push(`tagged ${tags[0]}`);
    if (sameIssuer) why.push(`same issuer (${lib.issuer})`);
    return { s, why };
  }
  function findSimilar(api, basis) {
    const items = api.items(), sel = new Set(api.selectedIds());
    const base = basis === 'selected' && sel.size ? items.filter((i) => sel.has(i.id)) : items;
    const have = new Set(items.map((i) => i.id)), titles = new Set(items.map((i) => i.title.toLowerCase()));
    const out = [];
    LIB.forEach((l) => {
      if (have.has(l.id) || titles.has(l.title.toLowerCase())) return;
      let best = null;
      base.forEach((b) => { const r = score(l, b); if (!best || r.s > best.s) best = { ...r, base: b }; });
      if (best && best.s >= 0.35) out.push({ lib: l, pct: Math.min(98, Math.round(best.s * 100)), why: best.why, base: best.base.title });
    });
    return out.sort((a, b) => (b.pct - a.pct) || a.lib.title.localeCompare(b.lib.title));
  }

  /* ---------- State, kept per package until its items change ---------- */
  const ST = { tab: 'harm', harm: {}, sim: {} };
  const sigOf = (api) => api.items().map((i) => i.id).sort().join('|');
  function harm(api) {
    let s = ST.harm[api.key];
    if (!s || s.sig !== sigOf(api)) s = ST.harm[api.key] = { sig: sigOf(api), busy: false, res: null, done: {}, skipped: new Set(), open: new Set() };
    return s;
  }
  function sim(api) {
    let s = ST.sim[api.key];
    if (!s) s = ST.sim[api.key] = { basis: null, busy: false, res: null, type: 'All', verified: false, picked: new Set() };
    if (s.res && s.sig !== sigOf(api)) { s.res = null; s.picked.clear(); }
    return s;
  }
  const refresh = (focus) => KS.renderInspector(null, focus);

  /* ---------- Pieces ---------- */
  const panelHead = (ic, title, sub, extra = '') => `<div class="px-lg py-md border-b border-light-outline-subtle flex items-start justify-between gap-sm shrink-0">
      <div class="flex items-start gap-sm min-w-0">${icon(ic, 20, 'text-light-primary mt-0.5')}<div class="min-w-0"><div class="flex items-center gap-sm"><h2 class="text-title-sm text-light-on-surface">${title}</h2>${extra}</div>${sub ? `<p class="text-body-sm text-light-on-surface-variant truncate" title="${esc(sub)}">${esc(sub)}</p>` : ''}</div></div>
      <button type="button" data-action="close" aria-label="Close ${esc(title)}" class="w-7 h-7 shrink-0 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('close')}</button></div>`;
  const primary = (attrs, label, ic, off) => `<button type="button" ${attrs} ${off ? 'disabled aria-disabled="true"' : ''} class="inline-flex items-center justify-center gap-xs px-md py-sm rounded-sm text-label-md ${off ? 'bg-light-surface-subtle text-light-on-surface-disabled cursor-not-allowed' : 'bg-light-primary text-light-on-primary hover:bg-light-primary-hover'} focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${ic ? icon(ic, 16) : ''}${label}</button>`;
  const secondary = (attrs, label, ic) => `<button type="button" ${attrs} class="inline-flex items-center justify-center gap-xs px-md py-sm rounded-sm border border-light-outline text-label-md text-light-on-surface hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${ic ? icon(ic, 16) : ''}${label}</button>`;
  const bar = (pct) => `<span class="block h-1.5 rounded-full bg-light-surface-subtle overflow-hidden" aria-hidden="true"><span class="block h-full rounded-full bg-light-primary" style="width:${pct}%"></span></span>`;
  const busyRow = (text) => `<div class="flex items-center gap-sm py-lg text-body-md text-light-on-surface-variant" role="status">${icon('progress_activity', 20, 'animate-spin text-light-primary')}${esc(text)}</div>`;
  const LEVEL = { same: ['Same wording', 'success'], ready: ['Ready to standardise', 'success'], review: ['Review the wording', 'warning'], no: ['Not suitable', 'neutral'] };

  /* ----- Harmonise ----- */
  function candidate(c, s, total) {
    const d = s.done[c.topic];
    if (d) return `<li class="rounded-md border border-light-success bg-light-success-container/40 p-md flex items-start gap-sm">${icon('check_circle', 20, 'text-light-success mt-0.5')}
        <div class="min-w-0 flex-1"><p class="text-title-sm">${esc(d.name)}</p><p class="text-body-sm text-light-on-surface-variant">${d.existing ? 'Linked to the existing item' : 'Created as a reusable item'}. ${plural(c.ms.length, 'item now uses', 'items now use')} it${d.reset ? `; ${plural(d.reset, 'verified item is', 'verified items are')} now Unverified` : ''}.</p></div>
        <button type="button" data-ai="undo:${c.topic}" class="text-label-md text-light-primary hover:underline shrink-0">Undo</button></li>`;
    const [lv, tone] = LEVEL[c.level], pct = Math.round(c.avg * 100), diffs = c.ms.filter((m) => m.ops), open = s.open.has(c.topic);
    const diffList = diffs.length ? diffs.map((m) => `<li class="py-sm border-t border-light-outline-subtle first:border-t-0"><div class="flex items-center justify-between gap-sm"><p class="text-label-md">${esc(m.it.title)}</p><span class="text-label-sm text-light-on-surface-muted tabular-nums">${Math.round(m.sim * 100)}% alike</span></div>
        <p class="mt-xs text-body-sm leading-relaxed">${diffHtml(m.ops)}</p></li>`).join('') : '';
    const same = c.ms.filter((m) => !m.ops);
    return `<li class="rounded-md border border-light-outline-subtle bg-light-surface p-md">
      <div class="flex items-start justify-between gap-sm"><h3 class="text-title-sm">${esc(c.name)}</h3>${chip(lv, tone)}</div>
      <p class="mt-xs text-body-sm text-light-on-surface-variant">In ${c.ms.length} of ${total} items · ${pct}% alike${c.fields.length ? ` · fills in ${c.fields.join(' and ').toLowerCase()} for each item` : ''}</p>
      <div class="mt-xs" title="${pct}% alike">${bar(pct)}</div>
      ${c.existing ? `<p class="mt-sm text-body-sm flex items-start gap-xs">${icon('inventory_2', 16, 'text-light-primary mt-0.5 shrink-0')}<span>Closest existing reusable item: <b>${esc(c.existing.title)}</b> (${c.existing.ver}), ${Math.round(c.existing.sim * 100)}% alike.</span></p>` : ''}
      ${c.verified ? `<p class="mt-xs text-body-sm text-light-on-warning-container flex items-start gap-xs">${icon('verified_user', 16, 'mt-0.5 shrink-0')}<span>${plural(c.verified, 'item is', 'items are')} Verified. Replacing the passage makes ${c.verified === 1 ? 'it' : 'them'} Unverified.</span></p>` : ''}
      <details data-ai-det="${c.topic}" ${open ? 'open' : ''} class="mt-sm group">
        <summary class="cursor-pointer text-label-md text-light-primary hover:underline list-none flex items-center gap-xs">${icon('chevron_right', 16, 'group-open:rotate-90')}Compare the wording</summary>
        <div class="mt-sm rounded-sm bg-light-surface-subtle p-sm"><p class="text-label-sm text-light-on-surface-variant mb-xs">Standard wording (used by ${plural(c.same, 'item', 'items')})</p><p class="text-body-sm leading-relaxed">${plainText(c.std.w)}</p></div>
        ${diffs.length ? `<p class="mt-sm text-label-sm text-light-on-surface-variant"><del class="px-xs rounded-xs bg-light-error-container text-light-on-error-container">Removed</del> and <ins class="px-xs rounded-xs bg-light-success-container text-light-on-success-container no-underline">added</ins> words compared with the standard</p><ul>${diffList}</ul>` : ''}
        ${same.length ? `<p class="mt-sm text-body-sm text-light-on-surface-variant">Same as the standard: ${same.map((m) => esc(m.it.title)).join(', ')}.</p>` : ''}
      </details>
      <div class="mt-md flex flex-wrap gap-sm">${primary(`data-ai="make:${c.topic}"`, c.existing ? 'Link to existing item…' : 'Create reusable item…', c.existing ? 'link' : 'add_circle')}${secondary(`data-ai="skip:${c.topic}"`, 'Dismiss')}</div></li>`;
  }
  function harmBody(api) {
    const s = harm(api), n = api.items().length;
    if (s.busy) return busyRow('Checking the package for repeated wording…');
    if (!s.res) {
      return `<div class="rounded-md border border-light-outline-subtle p-md">
        <div class="flex items-center gap-sm">${icon('join_inner', 20, 'text-light-primary')}<h3 class="text-title-sm">Harmonise content</h3></div>
        <p class="mt-sm text-body-md text-light-on-surface-variant">Checks the items in this package for passages that are the same or nearly the same, such as a privacy statement or a fees warning. Where they can be standardised, you can turn them into one reusable item, so a change is made once and flows to every item that uses it.</p>
        <ul class="mt-sm text-body-sm text-light-on-surface-variant flex flex-col gap-xs">
          <li class="flex gap-xs">${icon('check', 16, 'text-light-success shrink-0')}Fund names and dates are treated as fields, not differences.</li>
          <li class="flex gap-xs">${icon('check', 16, 'text-light-success shrink-0')}Shows exactly which words differ before you decide.</li>
          <li class="flex gap-xs">${icon('check', 16, 'text-light-success shrink-0')}Offers an existing reusable item when one already says the same thing.</li></ul>
        <div class="mt-md">${primary('data-ai="check"', `Check package (${plural(n, 'item', 'items')})`, 'search', !n)}</div>
        ${n ? '' : '<p class="mt-sm text-body-sm text-light-on-surface-muted">Add items to the package first.</p>'}</div>`;
    }
    const r = s.res, shown = r.cands.filter((c) => !s.skipped.has(c.topic)), skipped = r.cands.length - shown.length;
    const doneN = Object.keys(s.done).length;
    return `<div class="flex items-start justify-between gap-sm"><p class="text-body-md" role="status" aria-live="polite"><b>${plural(r.cands.length, 'passage', 'passages')}</b> in ${plural(r.touched, 'item', 'items')} could be standardised${doneN ? `, ${doneN} done` : ''}.
        ${r.linked ? `${plural(r.linked, 'passage already uses', 'passages already use')} a reusable item.` : ''}</p>
      <button type="button" data-ai="check" class="shrink-0 text-label-md text-light-primary hover:underline">Check again</button></div>
      ${shown.length ? `<ul class="mt-md flex flex-col gap-md">${shown.map((c) => candidate(c, s, r.total)).join('')}</ul>` : `<p class="mt-md rounded-md border border-light-outline-subtle p-md text-body-md text-light-on-surface-variant">Nothing left to standardise in this package.</p>`}
      ${skipped ? `<p class="mt-sm text-body-sm text-light-on-surface-variant">${plural(skipped, 'passage', 'passages')} dismissed. <button type="button" data-ai="restore" class="text-light-primary hover:underline">Show again</button></p>` : ''}
      ${r.none.length ? `<details class="mt-lg group"><summary class="cursor-pointer text-label-md text-light-on-surface-variant list-none flex items-center gap-xs">${icon('chevron_right', 16, 'group-open:rotate-90')}Too different to standardise (${r.none.length})</summary>
        <ul class="mt-sm flex flex-col gap-sm">${r.none.map((c) => `<li class="rounded-md border border-light-outline-subtle p-sm"><div class="flex items-center justify-between gap-sm"><p class="text-label-md">${esc(c.name)}</p>${chip('Not suitable', 'neutral')}</div>
          <p class="mt-xs text-body-sm text-light-on-surface-variant">In ${c.ms.length} items but only ${Math.round(c.avg * 100)}% alike. Each item says something different, so a single reusable item would not fit.</p></li>`).join('')}</ul></details>` : ''}`;
  }

  /* ----- Find similar ----- */
  function simBody(api) {
    const s = sim(api), items = api.items(), nSel = api.selectedIds().length, basis = s.basis || (nSel ? 'selected' : 'all');
    const radio = (v, label, off) => `<label class="flex items-center gap-sm text-body-md ${off ? 'text-light-on-surface-disabled' : 'cursor-pointer'}"><input type="radio" name="ai-basis" data-ai-basis="${v}" ${basis === v ? 'checked' : ''} ${off ? 'disabled' : ''} class="border-light-outline-input text-light-primary focus:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${label}</label>`;
    const top = `<div class="rounded-md border border-light-outline-subtle p-md">
      <div class="flex items-center gap-sm">${icon('manage_search', 20, 'text-light-primary')}<h3 class="text-title-sm">Find similar content</h3></div>
      <p class="mt-sm text-body-md text-light-on-surface-variant">Looks through the whole system for content of a similar nature to this package, then lets you pick what to add.</p>
      <fieldset class="mt-sm flex flex-col gap-xs"><legend class="text-label-md mb-xs">Look for content similar to</legend>
        ${radio('all', `Everything in the package (${plural(items.length, 'item', 'items')})`, !items.length)}${radio('selected', `Only the selected items (${nSel})`, !nSel)}</fieldset>
      <div class="mt-md">${primary('data-ai="find"', s.res ? 'Search again' : 'Find similar content', 'search', !items.length)}</div>
      ${items.length ? '' : '<p class="mt-sm text-body-sm text-light-on-surface-muted">Add items to the package first.</p>'}</div>`;
    if (s.busy) return top + busyRow('Searching the system…');
    if (!s.res) return top;
    const types = ['All', ...new Set(s.res.map((r) => r.lib.type))];
    const vis = s.res.filter((r) => (s.type === 'All' || r.lib.type === s.type) && (!s.verified || r.lib.verif === 'Verified'));
    const row = (r) => {
      const l = r.lib, on = s.picked.has(l.id), sup = (l.tags || []).includes('Superseded');
      return `<li class="py-sm border-t border-light-outline-subtle first:border-t-0 flex items-start gap-sm ${on ? 'bg-light-primary-container/40' : ''}">
        <input type="checkbox" id="aip-${l.id}" data-ai-pick="${l.id}" ${on ? 'checked' : ''} class="mt-1 rounded-sm border-light-outline-input text-light-primary focus:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">
        <div class="min-w-0 flex-1"><label for="aip-${l.id}" class="text-body-md text-light-on-surface cursor-pointer">${esc(l.title)}</label>
          <div class="mt-xs flex flex-wrap items-center gap-xs">${chip(l.type, 'neutral')}${verifChip(l.verif)}${sup ? chip('Superseded', 'error') : ''}</div>
          <p class="mt-xs text-body-sm text-light-on-surface-muted truncate" title="${esc(l.path)}">${esc(l.path)}</p>
          <p class="mt-xs text-body-sm text-light-on-surface-variant">Like <b>${esc(r.base)}</b>: ${esc(r.why.join(', '))}.</p></div>
        <div class="shrink-0 w-14 text-right"><p class="text-label-lg tabular-nums">${r.pct}%</p>${bar(r.pct)}<p class="text-label-sm text-light-on-surface-muted">match</p></div></li>`;
    };
    const filters = `<div class="mt-md flex flex-wrap items-center gap-sm">
        <label class="flex items-center gap-xs text-body-sm text-light-on-surface-variant">Type<select data-ai-type aria-label="Filter by type" class="rounded-sm border border-light-outline bg-light-surface py-xs pl-sm pr-8 text-body-sm focus:border-light-primary focus:ring-0">${types.map((t) => `<option ${t === s.type ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <label class="flex items-center gap-xs text-body-sm text-light-on-surface-variant cursor-pointer"><input type="checkbox" data-ai-verified ${s.verified ? 'checked' : ''} class="rounded-sm border-light-outline-input text-light-primary focus:ring-0">Verified only</label></div>`;
    const list = vis.length ? `<ul class="mt-sm">${vis.map(row).join('')}</ul>` : `<p class="mt-md rounded-md border border-light-outline-subtle p-md text-body-md text-light-on-surface-variant">${s.res.length ? 'Nothing matches these filters.' : 'Nothing similar was found outside this package.'}</p>`;
    return `${top}<div class="mt-md flex items-center justify-between gap-sm"><p class="text-body-md" role="status" aria-live="polite"><b>${plural(vis.length, 'item', 'items')}</b> found${vis.length !== s.res.length ? ` (${s.res.length} before filters)` : ''}</p>
        <div class="flex items-center gap-md text-label-md"><button type="button" data-ai="all" class="text-light-primary hover:underline" ${vis.length ? '' : 'disabled'}>Select all</button><button type="button" data-ai="none" class="text-light-primary hover:underline" ${s.picked.size ? '' : 'disabled'}>Clear</button></div></div>${filters}${list}`;
  }

  /* The AI panel: header, the two tools as tabs, a scrolling body and, for Find similar, an add bar that stays in view */
  function aiPanel(api) {
    if (!api) return '';
    const tab = (id, label, ic) => `<button type="button" role="tab" id="ai-tab-${id}" aria-selected="${ST.tab === id}" tabindex="${ST.tab === id ? 0 : -1}" data-ai="tab:${id}" class="inline-flex items-center gap-xs pb-sm border-b-2 text-label-lg ${ST.tab === id ? 'border-light-primary text-light-primary' : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'}">${icon(ic, 16)}${label}</button>`;
    const s = sim(api), picked = s.res ? s.res.filter((r) => s.picked.has(r.lib.id) && (s.type === 'All' || r.lib.type === s.type) && (!s.verified || r.lib.verif === 'Verified')).length : 0;
    const footer = ST.tab === 'sim' && s.res
      ? `<div class="px-lg py-md border-t border-light-outline-subtle bg-light-surface shrink-0 flex items-center justify-between gap-sm"><p class="text-body-sm text-light-on-surface-variant">${picked} selected</p>
          ${primary('data-ai="add"', picked ? `Add ${plural(picked, 'item', 'items')} to package` : 'Add to package', 'add', !picked)}</div>` : '';
    return `${panelHead('auto_awesome', 'AI assistant', api.name, chip('Prototype', 'purple'))}
      <div role="tablist" aria-label="AI tools" class="px-lg pt-sm border-b border-light-outline-subtle flex gap-lg shrink-0">${tab('harm', 'Harmonise content', 'join_inner')}${tab('sim', 'Find similar content', 'manage_search')}</div>
      <div data-iscroll role="tabpanel" aria-labelledby="ai-tab-${ST.tab}" tabindex="0" class="flex-1 min-h-0 overflow-y-auto p-lg">
        <p class="mb-md rounded-md bg-light-info-container text-light-on-info-container p-sm text-body-sm">Prototype: results are worked out with simple rules, not a live AI model. Nothing changes until you confirm it.</p>
        ${ST.tab === 'harm' ? harmBody(api) : simBody(api)}</div>${footer}`;
  }

  /* ---------- Create or link a reusable item ---------- */
  function makeDialog(api, c) {
    const s = harm(api), ex = c.existing, ids = c.ms.map((m) => m.it.id);
    const name = ex ? ex.title : `${c.name} — standard`;
    const verifNote = c.verified ? `<p class="mt-sm text-body-sm text-light-on-warning-container">${icon('verified_user', 14)} ${plural(c.verified, 'Verified item becomes', 'Verified items become')} Unverified when ${c.verified === 1 ? 'its passage is' : 'their passages are'} replaced, so ${c.verified === 1 ? 'it' : 'they'} can be verified again.</p>` : '';
    const body = ex
      ? `<p class="text-body-md">Replace the passage in ${plural(c.ms.length, 'item', 'items')} with a link to <b>${esc(ex.title)}</b> (${ex.ver}). Its wording is ${Math.round(ex.sim * 100)}% alike the standard wording found in this package.</p>
         <label class="mt-md flex items-start gap-sm text-body-md cursor-pointer"><input type="checkbox" id="aiRep" checked class="mt-1 rounded-sm border-light-outline-input text-light-primary focus:ring-0">Use the existing wording in all ${c.ms.length} items</label>${verifNote}`
      : `<label for="aiName" class="block text-label-md text-light-on-surface-variant mb-xs">Name of the reusable item</label>
         <input id="aiName" type="text" value="${esc(name)}" class="w-full rounded-sm border border-light-outline bg-light-surface px-md py-sm text-body-md focus:border-light-primary focus:ring-0">
         <div class="mt-md">${KS.selectField('aiFolder', 'Save in', ['Reusable content', 'Clause banks', 'Regulated warnings'], 'Reusable content')}</div>
         <div class="mt-md">${KS.selectField('aiOwner', 'Owner', KS.owners.map((o) => o.name), KS.owners[0].name)}</div>
         <div class="mt-md rounded-sm bg-light-surface-subtle p-sm"><p class="text-label-sm text-light-on-surface-variant mb-xs">Standard wording${c.fields.length ? ` (${c.fields.join(' and ')} filled in per item)` : ''}</p><p class="text-body-sm leading-relaxed">${plainText(c.std.w)}</p></div>
         <label class="mt-md flex items-start gap-sm text-body-md cursor-pointer"><input type="checkbox" id="aiRep" checked class="mt-1 rounded-sm border-light-outline-input text-light-primary focus:ring-0">Replace the passage in all ${c.ms.length} items with a link to the new item</label>${verifNote}`;
    KS.dialog({ title: ex ? 'Link to existing reusable item' : 'Create reusable item', size: 'max-w-lg', confirm: ex ? 'Link items' : 'Create item', body,
      onConfirm: (b) => {
        const nm = ex ? ex.title : b.querySelector('#aiName').value.trim();
        if (!nm) { KS.toast('Give the reusable item a name.'); return false; }
        const rep = b.querySelector('#aiRep').checked, undo = api.createReusable({ name: nm, ids, replace: rep, existing: !!ex, owner: ex ? null : b.querySelector('#aiOwner').value });
        s.done[c.topic] = { name: nm, existing: !!ex, undo, reset: rep ? c.verified : 0 };
        KS.toast(ex ? `${plural(ids.length, 'item now links', 'items now link')} to “${nm}”` : `Created “${nm}”${rep ? ` and linked ${plural(ids.length, 'item', 'items')} to it` : ''}`);
        refresh(`[data-ai="undo:${c.topic}"]`);
      } });
  }

  /* ---------- Events (called from ks.js) ---------- */
  function onClick(e, cfg) {
    const b = e.target.closest('[data-ai]'); if (!b || !cfg || !cfg.ai) return false;
    const api = cfg.ai, [cmd, arg] = b.dataset.ai.split(':'), h = harm(api), s = sim(api);
    if (cmd === 'tab') { ST.tab = arg; refresh(`#ai-tab-${arg}`); }
    else if (cmd === 'check') { h.busy = true; h.res = null; refresh(); setTimeout(() => { h.busy = false; h.res = analyse(api.items()); refresh('[data-ai="check"]'); }, 700); }
    else if (cmd === 'make') { const c = h.res && h.res.cands.find((x) => x.topic === arg); if (c) makeDialog(api, c); }
    else if (cmd === 'skip') { h.skipped.add(arg); refresh(); }
    else if (cmd === 'restore') { h.skipped.clear(); refresh(); }
    else if (cmd === 'undo') { const d = h.done[arg]; if (d) { if (d.undo) d.undo(); delete h.done[arg]; h.sig = sigOf(api); refresh(); KS.toast('Change undone'); } }
    else if (cmd === 'find') {
      s.basis = s.basis || (api.selectedIds().length ? 'selected' : 'all'); s.busy = true; s.res = null; s.picked.clear(); refresh();
      setTimeout(() => { s.busy = false; s.res = findSimilar(api, s.basis); s.sig = sigOf(api); refresh('[data-ai="find"]'); }, 700);
    }
    else if (cmd === 'all' || cmd === 'none') {
      const vis = s.res.filter((r) => (s.type === 'All' || r.lib.type === s.type) && (!s.verified || r.lib.verif === 'Verified'));
      vis.forEach((r) => (cmd === 'all' ? s.picked.add(r.lib.id) : s.picked.delete(r.lib.id))); refresh(`[data-ai="${cmd === 'all' ? 'none' : 'all'}"]`);
    }
    else if (cmd === 'add') {
      const chosen = s.res.filter((r) => s.picked.has(r.lib.id) && (s.type === 'All' || r.lib.type === s.type) && (!s.verified || r.lib.verif === 'Verified'));
      if (!chosen.length) return true;
      /* The package page repaints as soon as the items are added, so the search is brought up to date first */
      const gone = new Set(chosen.map((r) => r.lib.id)); s.res = s.res.filter((r) => !gone.has(r.lib.id)); gone.forEach((id) => s.picked.delete(id));
      s.sig = [...api.items().map((i) => i.id), ...gone].sort().join('|');
      api.add(chosen.map((r) => r.lib));
      KS.toast(`Added ${plural(chosen.length, 'item', 'items')} to ${api.name}`); refresh();
    }
    return true;
  }
  function onChange(e, cfg) {
    if (!cfg || !cfg.ai) return false;
    const t = e.target, s = sim(cfg.ai);
    if (t.dataset.aiBasis) { s.basis = t.dataset.aiBasis; refresh(`[data-ai-basis="${t.dataset.aiBasis}"]`); }
    else if (t.matches('[data-ai-type]')) { s.type = t.value; refresh('[data-ai-type]'); }
    else if (t.matches('[data-ai-verified]')) { s.verified = t.checked; refresh('[data-ai-verified]'); }
    else if (t.dataset.aiPick) { t.checked ? s.picked.add(t.dataset.aiPick) : s.picked.delete(t.dataset.aiPick); refresh(`[data-ai-pick="${t.dataset.aiPick}"]`); }
    else return false;
    return true;
  }
  function onToggle(e, cfg) {
    const d = e.target; if (!cfg || !cfg.ai || !d.dataset || !d.dataset.aiDet) return;
    const o = harm(cfg.ai).open; d.open ? o.add(d.dataset.aiDet) : o.delete(d.dataset.aiDet);
  }

  /* ---------- Properties ---------- */
  function propsPanel(get) {
    const p = get ? get() : null; if (!p) return '';
    const items = p.items, n = items.length, ver = items.filter((i) => i.verif === 'Verified').length;
    const off = items.filter((i) => ['Paused', 'Deactivated'].includes(i.state)).length;
    const owners = [...new Set(items.map((i) => i.owner))].map((o) => [o, items.filter((i) => i.owner === o).length]);
    const states = (p.states || []).filter((c) => c.on).length, tags = p.tagCatalog || [];
    const kv = (k, v) => `<div class="flex justify-between gap-md text-body-sm py-sm border-b border-light-outline-subtle"><dt class="text-light-on-surface-variant shrink-0">${k}</dt><dd class="text-right min-w-0 break-words">${v}</dd></div>`;
    const link = (act, label) => `<button type="button" data-action="${act}" class="text-light-primary hover:underline text-right">${label}</button>`;
    return `${panelHead('info', 'Properties', p.name)}
      <div data-iscroll class="flex-1 min-h-0 overflow-y-auto p-lg"><dl>
        ${kv('Name', esc(p.name || 'Untitled package'))}${kv('Status', pkgChip(p.status))}
        ${kv('Package ID', `<span class="font-mono text-mono-sm">PKG-${String(hash(p.id)).slice(0, 6)}</span>`)}
        ${kv('Created', esc(p.created))}${kv('Created by', `<span class="inline-flex items-center gap-xs">${avatar(p.createdBy, 'w-5 h-5')}${esc(p.createdBy)}</span>`)}
        ${kv('Items', `<span class="tabular-nums">${n}</span>`)}
        ${kv('Verification', n ? `<span class="inline-flex flex-wrap justify-end gap-xs">${ver ? chip(`${ver} Verified`, 'success') : ''}${n - ver ? chip(`${n - ver} Unverified`, 'warning') : ''}</span>` : 'No items')}
        ${kv('Paused or deactivated', off ? `<span class="tabular-nums">${off}</span>` : 'None')}
        ${kv('Owners', owners.length ? `<span class="inline-flex flex-col items-end gap-xs">${owners.map(([o, c]) => `<span class="inline-flex items-center gap-xs">${avatar(o, 'w-5 h-5')}${esc(o)} <span class="text-light-on-surface-muted tabular-nums">${c}</span></span>`).join('')}</span>` : 'None')}
        ${kv('Workflows', (p.runs || []).length ? `<span class="inline-flex flex-col items-end">${p.runs.map((r) => `<span>${esc(r.name)} <span class="text-light-on-surface-muted tabular-nums">${r.items}</span></span>`).join('')}</span>` : 'None running')}
        ${kv('States in use', `${states} · ${link('rules', 'Edit state rules')}`)}
        ${kv('Tags', tags.length ? `<span class="inline-flex flex-col items-end gap-xs"><span class="inline-flex flex-wrap justify-end gap-xs">${tags.map((t) => chip(t, 'neutral')).join('')}</span>${link('tags', 'Edit tags')}</span>` : link('tags', 'Add tags'))}
      </dl></div>`;
  }

  window.KSPackageAI = { aiPanel, propsPanel, onClick, onChange, onToggle, analyse, findSimilar, LIB, _contentOf: contentOf };
})();
