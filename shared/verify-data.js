/* Verifications: sample data and the rules that go with it (window.KSV).

   A verification is a sign-off that an item is correct. Each item has a template, the template lists the checks,
   and a person (the verifier) signs the item off once the checks are done.

   Item fields
     status    Verified | Unverified          state  Not set | Paused | Deactivated
     assignee  the verifier who has to act    reason why it is waiting: request | failed | reset | renewal | unverified | returned
     tpl       the verification template      failed the checks (by position in the template) that failed
   About 3,000 sample items are generated the same way every time. About 2,400 are waiting on the signed-in person,
   because the point of the design is that people deal with thousands of items.
   Evidence: each template can name an evidence library and say whether evidence is not needed, optional or required to verify.
   Items copy that when the template is applied. Evidence is attached to the item (the "evidences" relationship in the spec).
   Sample data only: nothing here talks to Keystone. */
(function () {
  'use strict';
  const KS = window.KS;
  const ME = 'Jennifer Park';
  const PEOPLE = KS.owners.map((o) => o.name);
  const OTHERS = PEOPLE.filter((p) => p !== ME);
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = rng(20261208);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const int = (n) => Math.floor(R() * n);
  const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  /* ---------- Checks and templates ---------- */
  const CHECKS = [
    { id: 'c1', name: 'Numbers match the fee and cost data', kind: 'auto', fail: 'The management fee in the text (0.95%) does not match the fee data (0.85%).' },
    { id: 'c2', name: 'Required fields are filled in', kind: 'auto', fail: 'The distribution date field is empty.' },
    { id: 'c3', name: 'Links and references resolve', kind: 'auto', fail: '2 links point to content that has moved.' },
    { id: 'c4', name: 'Only approved terms are used', kind: 'auto', fail: '“Guaranteed returns” is not an approved term.' },
    { id: 'c5', name: 'Dates are current', kind: 'auto', fail: 'A date in the text is in the past.' },
    { id: 'c6', name: 'Shared content is up to date', kind: 'auto', fail: 'Shared content “Fund overview” has a newer version.' },
    { id: 'c7', name: 'Readability grade is 9 or lower', kind: 'auto', fail: 'The readability grade is 11.' },
    { id: 'c8', name: 'Legal review confirmed', kind: 'manual' },
    { id: 'c9', name: 'Compliance sign-off', kind: 'manual' },
    { id: 'c10', name: 'Brand and tone check', kind: 'manual' },
    { id: 'c11', name: 'The content is accurate and complete', kind: 'manual' },
  ];
  const TEMPLATES = [
    { id: 't1', name: 'Disclosure: standard', desc: 'PDS, Short Form PDS and TMD documents.', checks: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c8', 'c9'], renewal: 12, resetOn: 'any', verifier: 'Item owner', block: true, active: true },
    { id: 't2', name: 'Fees and costs data', desc: 'Fee tables and other numbers that feed documents.', checks: ['c1', 'c2', 'c5', 'c9'], renewal: 6, resetOn: 'shared', verifier: 'Item owner', block: true, active: true },
    { id: 't3', name: 'Marketing material', desc: 'Flyers, web copy and campaign content.', checks: ['c4', 'c5', 'c7', 'c10', 'c8'], renewal: 3, resetOn: 'any', verifier: 'Item owner', block: true, active: true },
    { id: 't4', name: 'Reusable content: legal', desc: 'Shared passages used across many documents.', checks: ['c3', 'c4', 'c6', 'c8'], renewal: 12, resetOn: 'shared', verifier: 'Approver', block: true, active: true },
    { id: 't5', name: 'Regulatory report', desc: 'Annual and periodic reports for regulators.', checks: ['c1', 'c2', 'c3', 'c5', 'c9'], renewal: 12, resetOn: 'any', verifier: 'Approver', block: true, active: true },
    { id: 't6', name: 'Quick attestation', desc: 'One confirmation from the owner. For low-risk content.', checks: ['c11'], renewal: 0, resetOn: 'never', verifier: 'Item owner', block: false, active: true },
    { id: 't7', name: 'Privacy notice (draft)', desc: 'Not live yet.', checks: ['c2', 'c3', 'c4', 'c8'], renewal: 12, resetOn: 'any', verifier: 'Item owner', block: true, active: false },
  ];
  /* Evidence library and evidence rule for each template */
  const TPL_EV = { t1: ['l1', 'required'], t2: ['l2', 'optional'], t3: ['l3', 'optional'], t4: ['l1', 'optional'], t5: ['l4', 'required'], t6: ['', 'none'], t7: ['l5', 'optional'] };
  TEMPLATES.forEach((t) => { [t.lib, t.evidence] = TPL_EV[t.id]; });
  const LIBS = [
    { id: 'l1', name: 'Disclosure evidence', desc: 'Approvals, legal opinions and board papers behind PDS and TMD documents.' },
    { id: 'l2', name: 'Fees and costs evidence', desc: 'Reconciliations and sign-offs for fee and cost numbers.' },
    { id: 'l3', name: 'Marketing approvals', desc: 'Approvals and regulator guidance for marketing material.' },
    { id: 'l4', name: 'Regulatory reporting evidence', desc: 'Audit reports and attestations for regulatory reports.' },
    { id: 'l5', name: 'Privacy and policy evidence', desc: 'Policies, forms and notes for privacy notices.' },
  ];
  const EVREQ = [['none', 'Not needed'], ['optional', 'Optional'], ['required', 'Required to verify']];
  const RENEWALS = [[0, 'Never'], [3, 'Every 3 months'], [6, 'Every 6 months'], [12, 'Every 12 months'], [24, 'Every 24 months']];
  const RESETS = [['any', 'Reset it when the content changes'], ['shared', 'Reset it only when shared content changes'], ['never', 'Keep it when the content changes']];
  const VERIFIERS = ['Item owner', 'Approver', 'A named person'];

  /* ---------- Items ---------- */
  const FUNDS = ['Growth Fund', 'Balanced Fund', 'Conservative Fund', 'Income Fund', 'Sustainable Fund', 'Property Fund', 'Global Equity Fund', 'High Growth Fund', 'Diversified Fund', 'Australian Shares', 'International Shares', 'Cash Fund', 'Fixed Interest', 'Infrastructure Fund', 'Ethical Growth', 'Retirement Income', 'Lifecycle 2030', 'Lifecycle 2040', 'Lifecycle 2050', 'Emerging Markets', 'Small Companies', 'Hedged Global Shares', 'Index Balanced', 'Index Growth', 'Index Conservative', 'Defensive Alpha', 'Multi-Asset Real Return', 'Green Bonds', 'Technology Fund', 'Health Care Fund', 'Resources Fund', 'Listed Property', 'Credit Fund', 'Pension Starter', 'Pension Growth', 'Pension Balanced'];
  const KINDS = [['PDS', 't1', 'Funds/Super'], ['Short Form PDS', 't1', 'Funds/Super'], ['TMD', 't1', 'Funds/Pension'], ['Fee table', 't2', 'Shared content'], ['Fund overview', 't4', 'Shared content'], ['Marketing flyer', 't3', 'Marketing'], ['Annual report', 't5', 'Regulatory'], ['Privacy notice', 't6', 'Policies']];
  const PERIODS = ['Q1 2025', 'Q2 2025', 'Q3 2025', 'Q4 2025', 'Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026', 'FY2025', 'FY2026', 'Supplement 1', 'Supplement 2'];
  const ISSUERS = ['Meridian Super', 'Northbridge AM', 'Atlas Wealth'];
  const PKGS = ['Disclosure roll: Q2 2026', 'Annual PDS review 2026', 'Q3 refresh', 'Regulatory change 2026', 'Marketing pack: Summer'];
  const NO_PKG = 'Not in a package';
  const TAGS = ['Fees', 'Privacy', 'Regulatory change', 'Q3 refresh', 'Needs legal review'];
  const FOLDERS = [...new Set(KINDS.map((k) => k[2]))];
  const TYPES = KINDS.map((k) => k[0]);
  const REASONS = {
    request: { label: 'Requested', chip: 'info', icon: 'how_to_reg' },
    failed: { label: 'Failed', chip: 'error', icon: 'error' },
    reset: { label: 'Reset', chip: 'warning', icon: 'restart_alt' },
    renewal: { label: 'Renewal', chip: 'neutral', icon: 'event_repeat' },
    unverified: { label: 'Unverified', chip: 'warning', icon: 'gpp_maybe' },
    returned: { label: 'Returned', chip: 'paused', icon: 'undo' },
  };
  const WEIGHTS = [['request', 0.30], ['unverified', 0.24], ['renewal', 0.20], ['reset', 0.16], ['failed', 0.10]];
  const T = (id) => TEMPLATES.find((t) => t.id === id);
  const C = (id) => CHECKS.find((c) => c.id === id);
  const addDays = KS.addDays, TODAY = KS.TODAY;
  const weighted = () => { let r = R(); for (const [k, w] of WEIGHTS) { if ((r -= w) < 0) return k; } return 'request'; };

  const items = [];
  const N = 3000, F = FUNDS.length, K = KINDS.length;
  for (let i = 0; i < N; i++) {
    const fund = FUNDS[i % F], kd = KINDS[Math.floor(i / F) % K], period = PERIODS[Math.floor(i / (F * K)) % PERIODS.length];
    const p = R();
    const it = { id: String(7100000 + i), title: `${fund}: ${kd[0]}, ${period}`, type: kd[0], issuer: pick(ISSUERS), folder: kd[2], pkg: R() < 0.2 ? NO_PKG : pick(PKGS), tag: R() < 0.3 ? pick(TAGS) : '',
      tpl: kd[1], lib: T(kd[1]).lib, evReq: T(kd[1]).evidence, evidence: [], status: 'Unverified', state: 'Not set', assignee: null, reason: null, by: '', due: null, verifiedBy: '', verifiedOn: '', expires: null, failed: [], modified: addDays(TODAY, -int(120)), owner: pick(PEOPLE), hist: [] };
    if (p < 0.79) { it.assignee = ME; it.reason = weighted(); } else if (p < 0.9) { it.status = 'Verified'; it.assignee = R() < 0.5 ? ME : pick(OTHERS); } else { it.assignee = pick(OTHERS); it.reason = weighted(); }
    if (it.assignee !== ME && R() < 0.1) { it.tpl = null; it.lib = ''; it.evReq = 'none'; }
    if (it.reason === 'unverified') it.owner = it.assignee;
    if (it.assignee !== ME && it.reason && R() < 0.05) it.state = R() < 0.6 ? 'Paused' : 'Deactivated';
    if (it.reason === 'request') it.by = pick(OTHERS);
    const off = { request: R() < 0.12 ? -(1 + int(5)) : int(14), failed: -3 + int(10), reset: R() < 0.5 ? null : 7 + int(20), renewal: 1 + int(29), unverified: R() < 0.6 ? null : 14 + int(30) }[it.reason];
    if (it.reason && off !== null && off !== undefined) it.due = addDays(TODAY, off);
    if (it.reason === 'failed' && it.tpl) { const autos = T(it.tpl).checks.map((c, ix) => (C(c).kind === 'auto' ? ix : -1)).filter((x) => x >= 0); if (!autos.length) { it.reason = 'request'; it.by = pick(OTHERS); } else it.failed = [autos[int(autos.length)]]; if (autos.length > 3 && R() < 0.4) it.failed.push(autos[(autos.indexOf(it.failed[0]) + 1) % autos.length]); }
    if (it.status === 'Verified') { it.verifiedBy = it.assignee; it.verifiedOn = addDays(TODAY, -int(330)); const t = it.tpl && T(it.tpl); it.expires = t && t.renewal ? addDays(it.verifiedOn, t.renewal * 30) : null; }
    items.push(it);
  }
  const ITEM_KINDS = ['Document', 'Content', 'File', 'Reusable content', 'Spreadsheet', 'Metadata'];
  const KIND_MAP = { 'PDS': 'Document', 'Short Form PDS': 'Document', 'TMD': 'Document', 'Annual report': 'File', 'Marketing flyer': 'Content', 'Privacy notice': 'Content', 'Fund overview': 'Reusable content', 'Fee table': 'Spreadsheet' };
  items.forEach((it) => { const h = hash(it.id + 'ik'); it.kind = h % 9 === 0 ? 'Metadata' : h % 11 === 0 ? 'Content' : (KIND_MAP[it.type] || 'Content'); });
  const byId = new Map(items.map((i) => [i.id, i]));

  /* ---------- Evidence ---------- */
  const EVTYPES = ['File', 'Email', 'Spreadsheet', 'Web link', 'Note', 'Form', 'Document'];
  const EVICON = { File: 'description', Email: 'mail', Spreadsheet: 'table_chart', 'Web link': 'link', Note: 'sticky_note_2', Form: 'assignment', Document: 'article' };
  const EVGEN = {
    File: [(f, p) => `${f}: legal opinion, ${p}.pdf`, (f, p) => `${f}: approval memo, ${p}.pdf`, (f, p) => `${f}: audit report, ${p}.pdf`, (f, p) => `${f}: signed attestation, ${p}.pdf`],
    Email: [(f) => `RE: Fee change sign-off, ${f}`, (f) => `FW: Regulator query response, ${f}`, (f) => `RE: Approval to publish, ${f}`],
    Spreadsheet: [(f, p) => `${f} fee reconciliation, ${p}.xlsx`, (f, p) => `${f} distribution calculation, ${p}.xlsx`],
    'Web link': [() => 'ASIC RG 168: Disclosure for PDS', () => 'ASIC RG 97: Fee and cost disclosure', () => 'APRA SPS 515: Strategic planning', () => 'Design and distribution obligations: guide'],
    Note: [(f, p) => `Review note: ${f}, ${p}`],
    Form: [(f, p) => `Compliance attestation form: ${f}, ${p}`],
    Document: [(f) => `Board paper: ${f}`, (f) => `Product committee paper: ${f}`],
  };
  const EVIDENCE = [];
  for (let i = 0; i < 520; i++) {
    const type = pick(EVTYPES), fund = FUNDS[(i * 7) % F], gen = pick(EVGEN[type]);
    EVIDENCE.push({ id: 'e' + (1000 + i), title: gen(fund, pick(PERIODS)), type, lib: LIBS[i % LIBS.length].id, by: pick(PEOPLE), added: addDays(TODAY, -int(300)), size: type === 'Web link' || type === 'Note' ? 0 : 40 + int(900), fund });
  }
  const evById = new Map(EVIDENCE.map((e) => [e.id, e]));
  const E = (id) => evById.get(id);
  const libName = (id) => (LIBS.find((l) => l.id === id) || { name: 'No library' }).name;
  const fundOf = (it) => it.title.split(':')[0];
  /* Rank a library's evidence for an item: same fund first, then same kind of document, then newest. Stands in for AI matching. */
  const suggest = (it, k, skip) => {
    const fund = fundOf(it), have = new Set(it.evidence.map((a) => a.id)), type = it.type.toLowerCase();
    return EVIDENCE.filter((e) => (!it.lib || e.lib === it.lib) && !have.has(e.id) && !(skip && skip.has(it.id + '|' + e.id)))
      .map((e) => { const t = e.title.toLowerCase(); let sc = 0, why = '';
        if (e.fund === fund) { sc += 3; why = `About ${fund}`; }
        if (t.includes(type) || (type === 'tmd' && t.includes('distribution')) || (type === 'fee table' && t.includes('fee')) || (type === 'pds' && t.includes('disclosure'))) { sc += 2; why = why ? `${why}, and the same kind of document` : `Covers ${it.type}`; }
        if (!sc && (e.type === 'Web link')) { sc = 0.5; why = 'Regulator guidance for this template'; }
        sc += (hash(it.id + e.id) % 100) / 1000;
        return { ev: e, why: why || 'Used in this library', score: sc }; })
      .filter((x) => x.score >= 1).sort((a, b) => b.score - a.score).slice(0, k);
  };
  /* Starting evidence: verified items have some, items waiting for renewal or reset keep what was attached last time */
  items.forEach((it) => {
    if (it.evReq === 'none' || !it.lib) return;
    const h = hash(it.id), carried = it.reason === 'renewal' || it.reason === 'reset';
    const want = it.status === 'Verified' ? 1 + (h % 2) : carried ? 1 + (h % 2) : h % 4 === 0 ? 1 : 0;
    suggest(it, want).forEach((x) => it.evidence.push({ id: x.ev.id, carried }));
  });
  const evUsed = (id) => items.filter((i) => i.evidence.some((a) => a.id === id)).length;
  const needsEvidence = (it) => it.evReq === 'required' && !it.evidence.length;
  const isReady = (it) => !it.failed.length && !needsEvidence(it);
  const searchLib = (lib, q, type) => { const w = (q || '').toLowerCase().split(/\s+/).filter(Boolean); return EVIDENCE.filter((e) => (!lib || e.lib === lib) && (!type || e.type === type) && w.every((x) => e.title.toLowerCase().includes(x))); };
  const applyLog = [
    { id: 'a3', when: '2026-12-02', tpl: 't1', scope: 'Package: Disclosure roll: Q2 2026', n: 412, by: ME },
    { id: 'a2', when: '2026-11-18', tpl: 't3', scope: 'Folder: Marketing', n: 186, by: 'Priya Nair' },
    { id: 'a1', when: '2026-10-30', tpl: 't2', scope: 'Content type: Fee table', n: 301, by: 'Sarah Chen' },
  ];

  /* ---------- Rules ---------- */
  const isMine = (it) => it.status === 'Unverified' && it.assignee === ME && !!it.reason && it.state === 'Not set';
  const isClean = (it) => !it.failed.length;
  const queue = () => items.filter(isMine);
  const days = (iso) => Math.round((Date.parse(iso) - Date.parse(TODAY)) / 86400000);
  const tplChecks = (it) => (it.tpl ? T(it.tpl).checks.map(C) : []);
  /* The result of every check on an item */
  const checksFor = (it) => tplChecks(it).map((c, ix) => ({ ...c, result: it.failed.includes(ix) ? 'fail' : c.kind === 'manual' ? 'confirm' : 'pass', detail: it.failed.includes(ix) ? c.fail : '' }));
  const why = (it) => ({
    request: `${it.by} asked you to verify it${it.due ? `, due ${KS.fmtDate(it.due, true)}` : ''}.`,
    failed: 'A check failed. Fix it, or send it back to the owner.',
    reset: 'Its verification was reset because the content or something it uses changed.',
    renewal: `Verification runs out ${it.due ? 'on ' + KS.fmtDate(it.due, true) : 'soon'}.`,
    unverified: 'You own it and nobody has verified it yet.',
    returned: 'It was returned to you by the person who tried to verify it.',
  }[it.reason] || '');
  /* A short passage from the item, with the problem marked when a check has failed */
  const snippet = (it) => {
    const fund = it.title.split(':')[0], bad = it.failed.map((ix) => tplChecks(it)[ix].id);
    const fee = bad.includes('c1') ? '<mark class="bg-light-error-container text-light-on-error-container px-0.5 rounded-sm">0.95%</mark>' : '0.85%';
    const term = bad.includes('c4') ? '<mark class="bg-light-error-container text-light-on-error-container px-0.5 rounded-sm">guaranteed returns</mark>' : 'long-term returns';
    const date = bad.includes('c2') ? '<mark class="bg-light-error-container text-light-on-error-container px-0.5 rounded-sm">[distribution date missing]</mark>' : '1 July 2026';
    return `${fund} aims to deliver ${term} over rolling ten-year periods. The management fee is ${fee} a year of your balance. Distributions are paid on ${date}. See the Fund overview for the investment mix and the risks of investing.`;
  };
  /* The content a verifier reads. Blocks of text with small markers the screen turns into highlights:
       [[bad:c1|text]]   text a failed check points at          [[chg:old|new]] and [[add:text]]   what changed since it was last verified
       {{d:value}}       a value that comes from data           {{l:text}}   a link that works */
  /* The declaration a verifier makes, and the questions they answer, come from the template */
  const DECL_STD = { lead: 'I declare that this content has been verified line-by-line, and that:', points: ['I am a suitably qualified professional with the relevant skills and experience; and', 'I am not aware of any information that would cause this content to be misleading or inaccurate.'], closing: 'I declare all data and figures provided are true and have been verified in accordance with our organisation\u2019s Finance Data Policy.' };
  const DECL = {
    t1: DECL_STD,
    t2: { lead: 'I declare that the figures in this content have been checked against their source, and that:', points: ['each figure matches the current approved fee schedule; and', 'I am not aware of any change that has not been reflected here.'], closing: DECL_STD.closing },
    t3: { lead: 'I declare that I have read all of this content, and that:', points: ['it follows our brand and advertising guidelines; and', 'it makes no claim we cannot support.'], closing: '' },
    t4: { lead: 'I declare that this shared content has been reviewed, and that:', points: ['it is correct in every document that uses it; and', 'legal has approved the wording.'], closing: '' },
    t5: { lead: 'I declare that this report has been verified line-by-line, and that:', points: ['it meets the regulator\u2019s requirements for this reporting period; and', 'I am not aware of any matter that has been omitted.'], closing: DECL_STD.closing },
    t6: { lead: 'I confirm that:', points: ['I have read this content; and', 'to the best of my knowledge it is accurate and complete.'], closing: '' },
    t7: DECL_STD,
  };
  const FORMS = {
    t1: [{ id: 'q', label: 'Qualified or unqualified?', type: 'choice', options: ['Qualified', 'Unqualified'] }],
    t2: [], t3: [{ id: 'm', label: 'Approved for use in', type: 'choice', options: ['Australia', 'New Zealand', 'Both'] }], t4: [],
    t5: [{ id: 'c', label: 'Reviewed against the regulator\u2019s checklist', type: 'choice', options: ['Yes', 'No'], req: true }, { id: 'p', label: 'Reporting period covered', type: 'text' }], t6: [], t7: [],
  };
  TEMPLATES.forEach((t) => { t.decl = JSON.parse(JSON.stringify(DECL[t.id])); t.form = FORMS[t.id]; });
  const declaration = (it) => (it.tpl && T(it.tpl).decl) || DECL_STD;
  const formFields = (it) => (it.tpl && T(it.tpl).form) || [];
  const formOk = (it, f) => !!(f && f.agree && formFields(it).every((q) => !q.req || (f.ans && f.ans[q.id])));
  const saveForm = (id, f) => { byId.get(id).draft = f; };
  const addNote = (id, text, who = ME) => { const i = byId.get(id); (i.notes = i.notes || []).unshift({ when: TODAY, who, text }); return () => i.notes.shift(); };
  const addTask = (id, title, to, who = ME) => { const i = byId.get(id); (i.tasks = i.tasks || []).unshift({ when: TODAY, who, title, to, done: false }); return () => i.tasks.shift(); };
  /* Versions of the content, newest first */
  const versions = (it) => {
    const k = 2 + (hash(it.id + 'v') % 4), why = ['Created', 'Wording reviewed', 'Fee update', 'Legal changes', 'Content updated'], who = KS.owners.map((o) => o.name);
    return Array.from({ length: k }, (_, j) => { const n = k - 1 - j; return { v: `0.${n + 1}${n === 0 ? '' : j === 0 ? '' : ' (minor)'}`, who: who[(hash(it.id + n) % who.length)], when: addDays(TODAY, -(j === 0 ? 3 + (hash(it.id + 'cv') % 20) : 30 * j + (hash(it.id + j) % 20))), reason: n === 0 ? 'Created' : j === 0 && it.reason === 'reset' ? 'Content updated' : why[1 + ((hash(it.id + n + 'r') % 4))], current: j === 0 }; });
  };
  const usedBy = (it) => { const fund = it.title.split(':')[0], period = it.title.split(', ').pop(), h = hash(it.id + 'ub'), all = [['Product Disclosure Statement', 'PDS'], ['Short Form PDS', 'Short Form PDS'], ['Adviser guide', 'Guide'], ['Annual member pack', 'Pack'], ['Investor website page', 'Web page']]; return Array.from({ length: 1 + (h % 4) }, (_, j) => { const a = all[(h + j) % all.length]; return { title: `${fund}: ${a[0]}, ${period}`, type: a[1] }; }); };
  /* The document the item sits in: what comes before and after it. Illustrative. */
  const NEIGH = {
    'PDS': [['Cover and contents', 'Important information about this offer.'], ['Additional information', 'More about how the fund is run, and your rights.']],
    'Short Form PDS': [['Cover page', 'A summary of the key features of this fund.'], ['How to apply', 'Complete the application form and send your first contribution.']],
    'TMD': [['Cover page', 'Who this product is designed for.'], ['Contact details', 'Questions about this determination can be sent to the issuer.']],
    'Fee table': [['Investment options', 'The options you can choose from, and how each is invested.'], ['Other costs and charges', 'Some costs are charged by third parties and are not shown here.']],
    'Fund overview': [['Welcome', 'Thank you for considering this fund.'], ['Investment team', 'The people who manage the fund day to day.']],
    'Marketing flyer': [['Campaign summary', 'What this campaign is about and who it is for.'], ['Terms and conditions', 'This offer is subject to the terms in the Product Disclosure Statement.']],
    'Annual report': [['Chair\u2019s message', 'A review of the year from the Chair of the board.'], ['Financial statements', 'The audited accounts for the year.']],
    'Privacy notice': [['Introduction', 'Why we are giving you this notice.'], ['Your rights', 'You can ask to see or correct the information we hold about you.']],
  };
  const STAKEHOLDERS = [
    { id: 'retail-acc', name: 'Retail — Accumulation', feeDelta: 0, minInv: '$5,000', channel: 'direct investors and advisers', clause: 'Minimum initial investment is $5,000. Cooling-off rights apply for 14 days.' },
    { id: 'retail-pen', name: 'Retail — Pension', feeDelta: -0.05, minInv: '$20,000', channel: 'retirement income members', clause: 'Pension payments are made monthly or quarterly from your account balance.' },
    { id: 'wholesale', name: 'Wholesale — Institutional', feeDelta: -0.20, minInv: '$500,000', channel: 'wholesale and institutional clients', clause: 'Wholesale investors are not entitled to a 14-day cooling-off period under the Corporations Act.' },
    { id: 'adviser', name: 'Adviser — Platform', feeDelta: -0.10, minInv: '$10,000', channel: 'licensed financial advisers via IDPS platforms', clause: 'Platform administration fees are charged separately by your IDPS operator.' },
  ];
  const docsFor = (it) => {
    const fund = it.title.split(':')[0], period = it.title.split(', ').pop(), h = hash(it.id + 'df');
    const primary = ({ 'Fee table': `${fund}: Product Disclosure Statement, ${period}`, 'Fund overview': `${fund}: Product Disclosure Statement, ${period}`, 'Marketing flyer': `${it.pkg === NO_PKG ? fund : it.pkg}: campaign pack` })[it.type] || `${fund}: ${it.type}, ${period}`;
    const extras = [
      { title: `${fund}: Short Form PDS, ${period}`, type: 'Short Form PDS', dynamic: true },
      { title: `${fund}: Adviser Guide, ${period}`, type: 'Guide', dynamic: true },
      { title: `${fund}: Annual Member Pack, ${period}`, type: 'Pack', dynamic: false },
      { title: `${fund}: Investor Website Page, ${period}`, type: 'Web page', dynamic: false },
    ].filter((d) => d.title !== primary);
    const list = [{ id: 'd0', title: primary, type: it.type, dynamic: h % 3 !== 0 }];
    const count = 1 + (h % 3);
    for (let j = 0; j < count; j++) { const e = extras[(h + j) % extras.length]; if (!list.some((x) => x.title === e.title)) list.push({ id: 'd' + (j + 1), ...e }); }
    return list;
  };
  const context = (it, docId, shId) => {
    const docs = docsFor(it), doc = docs.find((d) => d.id === docId) || docs[0], nb = NEIGH[it.type] || NEIGH.PDS;
    const sh = doc.dynamic ? (STAKEHOLDERS.find((x) => x.id === shId) || STAKEHOLDERS[0]) : null;
    const nbr = (h, k) => ({ h: h[0], x: h[1], status: ['Verified', 'Verified', 'Verified', 'Unverified', 'Not required'][hash(it.id + doc.id + k) % 5], when: addDays(TODAY, -(20 + (hash(it.id + doc.id + k + 'w') % 200))) });
    return { docs, doc, sh, parent: doc.title, before: [nbr(nb[0], 'b')], after: [nbr(nb[1], 'a')] };
  };
  const lastVerified = (it) => addDays(TODAY, -(40 + (hash(it.id + 'lv') % 250)));
  const content = (it) => {
    const fund = it.title.split(':')[0], period = it.title.split(', ').pop(), h = hash(it.id), reset = it.reason === 'reset';
    const bad = new Set(it.failed.map((ix) => tplChecks(it)[ix].id)), B = (cid, text, ok) => (bad.has(cid) ? `[[bad:${cid}|${text}]]` : ok !== undefined ? ok : text);
    const feeNum = [0.55, 0.65, 0.75, 0.85, 0.95][h % 5], fee = feeNum.toFixed(2) + '%', total = (feeNum + 0.15).toFixed(2) + '%';
    const feeTxt = bad.has('c1') ? `[[bad:c1|${(feeNum + 0.1).toFixed(2)}%]]` : reset ? `[[chg:${(feeNum - 0.05).toFixed(2)}%|${fee}]]` : fee;
    const risk = 3 + (h % 4), term = B('c4', 'guaranteed returns', 'long-term returns'), closes = B('c5', '1 October 2026', '30 June 2027');
    const dist = B('c2', '[distribution date missing]', ['1 July', '1 October', '1 January'][h % 3] + ' each year');
    const apply = bad.has('c3') ? '[[bad:c3|the online application form]]' : '{{l:the online application form}}';
    const note = reset ? '[[add:From this issue the fund may hold up to 10% in unlisted assets.]]' : '';
    const long = bad.has('c7') ? '[[bad:c7|Investors should be aware that, notwithstanding any historical performance information that may have been provided in earlier versions of this document or in any associated marketing material, the value of an investment may rise or fall materially over any period, including periods in which markets are rising, and that no assurance can be given as to the timing or extent of any such movement.]]' : 'The value of your investment can rise and fall. Past performance is not a guide to future performance.';
    const a = 20 + (h % 25), b = 20 + ((h >> 3) % 15), d = 100 - a - b - 15;
    const shared = { t: 'shared', name: 'Fund overview', stale: bad.has('c6'), x: `${fund} invests in a diversified mix of assets and is managed by ${it.issuer}. The investment team reviews the mix every quarter and rebalances when it moves away from the targets below.` };
    const head = [{ t: 'h1', x: `${fund}: ${it.type === 'TMD' ? 'Target Market Determination' : it.type === 'Fee table' ? 'Fee table' : it.type === 'Fund overview' ? 'Fund overview' : it.type === 'Annual report' ? `Annual report, ${period}` : it.type === 'Marketing flyer' ? 'Invest for tomorrow' : it.type === 'Privacy notice' ? 'Privacy notice' : 'Product Disclosure Statement'}` },
      { t: 'meta', x: `${it.issuer} · ${period} · Issued ${KS.fmtDate(addDays(TODAY, -(10 + (h % 40))))}` }];
    const feesTable = { t: 'table', head: ['Fee', 'Amount'], rows: [['Management fee', `{{d:${fee}}} a year`], ['Performance fee', 'Nil'], ['Buy/sell spread', '{{d:0.10%}} / {{d:0.10%}}'], ['Estimated total cost', `{{d:${total}}} a year`]] };
    const mix = { t: 'ul', items: [`Australian shares ${a}%`, `International shares ${b}%`, 'Property and infrastructure 10%', `Fixed interest ${d}%`, 'Cash 5%'] };
    const how = [{ t: 'h2', x: 'How to invest' }, { t: 'p', x: `Complete ${apply} and send your first contribution. This offer closes on ${closes}.` }];
    const dists = [{ t: 'h2', x: 'Distributions' }, { t: 'p', x: `Distributions are paid on ${dist}. You can have them paid to your bank account or reinvested.` }];
    const T = it.type;
    if (T === 'PDS') return [...head, { t: 'h2', x: 'About this fund' }, { t: 'p', x: `${fund} is a managed investment option offered by ${it.issuer}. It suits investors who want to grow their savings over the long term and can accept some ups and downs along the way.` }, { t: 'p', x: `The fund aims to deliver ${term} over rolling ten-year periods, after fees. ${note}` }, shared,
      { t: 'h2', x: 'How the fund invests' }, mix, { t: 'p', x: `The standard risk measure for this fund is ${risk} out of 7. ${long}` },
      { t: 'h2', x: 'Fees and costs' }, { t: 'p', x: `The management fee is ${feeTxt} a year of your account balance. It is taken from the fund before the unit price is set. There is no performance fee.` }, feesTable,
      { t: 'h2', x: 'Risks' }, { t: 'ul', items: ['Market risk: share and property prices can fall.', 'Interest rate risk: rising rates can reduce the value of bonds.', 'Currency risk: international investments are affected by the Australian dollar.'] }, ...dists, ...how];
    if (T === 'Short Form PDS') return [...head, { t: 'h2', x: 'About this fund' }, { t: 'p', x: `${fund} aims to deliver ${term} over ten years. ${note}` }, shared, { t: 'h2', x: 'Fees and costs' }, { t: 'p', x: `The management fee is ${feeTxt} a year.` }, feesTable, ...dists, ...how, { t: 'p', x: long }];
    if (T === 'TMD') return [...head, { t: 'h2', x: 'Target market' }, { t: 'p', x: `${fund} is designed for consumers who want ${term} and can leave their money invested for at least seven years. ${note}` }, { t: 'ul', items: ['Objective: grow savings over the long term', 'Investment timeframe: at least 7 years', `Risk tolerance: medium to high (risk level ${risk} of 7)`] }, shared,
      { t: 'h2', x: 'How the fund is distributed' }, { t: 'p', x: `Units are sold directly and through advisers. The management fee of ${feeTxt} a year is compared with similar funds each year. Advisers should use ${apply}.` },
      { t: 'h2', x: 'Review of this determination' }, { t: 'ul', items: [`Reviewed every 12 months. Next review due ${closes}.`, 'Reviewed sooner if complaints or sales outside the target market rise.'] },
      { t: 'h2', x: 'Reporting' }, { t: 'p', x: `Distributors report complaints and sales outside the target market every quarter. Distributions are paid on ${dist}. ${long}` }];
    if (T === 'Fee table') return [...head, { t: 'p', x: `The management fee is ${feeTxt} a year. Fees apply from ${B('c2', '[effective date missing]', '1 July 2026')} and are reviewed by ${closes}.` }, feesTable, { t: 'p', x: `Other costs are explained in ${apply}.` }];
    if (T === 'Fund overview') return [...head, { t: 'p', x: `${fund} invests in a diversified mix of assets. It aims to deliver ${term} over the long term.` }, mix, { t: 'p', x: `See ${apply} for how to invest. ${long}` }];
    if (T === 'Marketing flyer') return [...head, { t: 'p', x: `Looking for ${term}? ${fund} gives you access to a professionally managed mix of assets.` }, { t: 'ul', items: ['Low minimum investment', `A management fee of ${feeTxt} a year`, 'Monthly updates and online access'] }, { t: 'p', x: `${long} Offer closes ${closes}. ${apply}.` }, { t: 'p', x: 'Read the Product Disclosure Statement and Target Market Determination before you decide.' }];
    if (T === 'Annual report') return [...head, { t: 'h2', x: 'Summary' }, { t: 'p', x: `${fund} returned {{d:${(5 + (h % 40) / 10).toFixed(1)}%}} over the year to ${closes}, after a management fee of ${feeTxt}. ${note}` }, { t: 'table', head: ['Period', 'Return'], rows: [['1 year', `{{d:${(5 + (h % 40) / 10).toFixed(1)}%}}`], ['3 years', '{{d:6.8%}}'], ['5 years', '{{d:7.4%}}']] },
      { t: 'h2', x: 'Audit' }, { t: 'p', x: `The accounts were audited by ${B('c2', '[auditor name missing]', 'Hartley and Co')}. The audit report is available from ${apply}.` }];
    return [...head, { t: 'h2', x: 'What we collect' }, { t: 'ul', items: ['Your name, address and date of birth', 'Your contact details', 'Your account activity'] }, { t: 'h2', x: 'How we use it' }, { t: 'p', x: 'We use your information to run your account and meet our legal duties. We do not sell it.' }, { t: 'h2', x: 'Contact us' }, { t: 'p', x: 'Email privacy@example.com or write to the Privacy Officer.' }];
  };
  const baseHist = (it) => {
    const h = hash(it.id), ev = [{ when: addDays(TODAY, -(60 + (h % 200))), who: it.owner, what: 'Created the item' }, { when: addDays(TODAY, -(30 + (h % 25))), who: 'System', what: `Ran ${it.tpl ? tplChecks(it).length : 0} checks` }];
    if (it.status === 'Verified') ev.push({ when: it.verifiedOn, who: it.verifiedBy, what: 'Verified the item' });
    else if (it.reason === 'reset') ev.push({ when: addDays(TODAY, -(1 + (h % 6))), who: 'System', what: 'Reset the verification because content it uses changed' });
    else if (it.reason === 'request') ev.push({ when: addDays(TODAY, -(1 + (h % 6))), who: it.by, what: `Asked ${it.assignee} to verify it` });
    else if (it.reason === 'failed') ev.push({ when: addDays(TODAY, -(1 + (h % 4))), who: 'System', what: `${it.failed.length} ${it.failed.length === 1 ? 'check' : 'checks'} failed` });
    return ev.sort((a, b) => (a.when < b.when ? 1 : -1));
  };
  const history = (it) => it.hist.concat(baseHist(it));

  /* ---------- Changes. Each returns an undo function. ---------- */
  const snap = (list) => list.map((i) => [i, { ...i, failed: i.failed.slice(), hist: i.hist.slice() }]);
  const restore = (s) => () => s.forEach(([i, v]) => Object.assign(i, v));
  const log = (it, who, what) => it.hist.unshift({ when: TODAY, who, what });
  const expiry = (it) => { const t = it.tpl && T(it.tpl); return t && t.renewal ? addDays(TODAY, t.renewal * 30) : null; };
  /* Verify items. Items with failed checks are skipped unless forced. */
  const verify = (ids, who = ME, force = false, form = null) => {
    const list = ids.map((id) => byId.get(id)).filter(Boolean), ok = list.filter((i) => !needsEvidence(i) && (force || isClean(i))), s = snap(ok);
    ok.forEach((i) => { i.status = 'Verified'; i.reason = null; i.due = null; i.verifiedBy = who; i.verifiedOn = TODAY; i.expires = expiry(i); i.failed = force ? [] : i.failed; if (form) { i.form = form; i.draft = null; } i.evidence.forEach((a) => (a.carried = false)); log(i, who, `${force ? 'Verified the item with failed checks overridden' : 'Verified the item'}${i.evidence.length ? ` with ${i.evidence.length} ${i.evidence.length === 1 ? 'piece' : 'pieces'} of evidence` : ''}`); });
    return { done: ok.map((i) => i.id), skipped: list.filter((i) => !ok.includes(i)).map((i) => i.id), undo: restore(s) };
  };
  /* Send items back to their owner with a reason */
  const returnToOwner = (ids, reason, note, who = ME) => {
    const list = ids.map((id) => byId.get(id)).filter(Boolean), s = snap(list);
    list.forEach((i) => { i.assignee = i.owner === who ? pick(OTHERS) : i.owner; i.reason = 'returned'; i.by = who; log(i, who, `Returned it to ${i.assignee}: ${reason}${note ? '. ' + note : ''}`); });
    return restore(s);
  };
  const reassign = (ids, to, who = ME) => {
    const list = ids.map((id) => byId.get(id)).filter(Boolean), s = snap(list);
    list.forEach((i) => { i.assignee = to; if (!i.reason) i.reason = 'request'; i.by = who; log(i, who, `Asked ${to} to verify it`); });
    return restore(s);
  };
  const request = (id, to, due, who = ME) => { const i = byId.get(id), s = snap([i]); i.assignee = to; i.reason = 'request'; i.by = who; i.due = due || null; i.status = 'Unverified'; i.verifiedBy = ''; log(i, who, `Asked ${to} to verify it`); return restore(s); };
  const reset = (id, who = ME) => { const i = byId.get(id), s = snap([i]); i.status = 'Unverified'; i.reason = 'unverified'; i.assignee = i.owner; i.verifiedBy = ''; i.verifiedOn = ''; i.expires = null; log(i, who, 'Reset the verification'); return restore(s); };
  const setState = (id, state, who = ME) => { const i = byId.get(id), s = snap([i]); i.state = state; log(i, who, state === 'Not set' ? 'Resumed verification' : `${state} verification`); return restore(s); };
  /* Re-running the checks on an item gives a fresh result; about 1 in 17 items fails one */
  const rerun = (it) => { const autos = tplChecks(it).map((c, ix) => (c.kind === 'auto' ? ix : -1)).filter((x) => x >= 0); it.failed = autos.length && hash(it.id + TODAY + it.tpl) % 17 === 0 ? [autos[hash(it.id) % autos.length]] : []; };
  const rerunOne = (id, who = ME) => { const i = byId.get(id), s = snap([i]); rerun(i); log(i, who, `Ran ${tplChecks(i).length} checks: ${i.failed.length ? i.failed.length + ' failed' : 'all passed'}`); return restore(s); };
  /* Apply a template. opts: replace, ask (ask the verifier now), person (a name, or '' for the item owner), due, resetVerified */
  const applyTemplate = (list, tplId, opts, who = ME) => {
    const s = snap(list); let requests = 0; const people = new Set();
    list.forEach((i) => {
      i.tpl = tplId; rerun(i); i.lib = opts.lib !== undefined && opts.lib !== '' ? opts.lib : T(tplId).lib; i.evReq = opts.evReq || T(tplId).evidence;
      if (opts.resetVerified && i.status === 'Verified') { i.status = 'Unverified'; i.verifiedBy = ''; i.verifiedOn = ''; i.expires = null; }
      if (opts.ask && i.status === 'Unverified' && i.state === 'Not set') { i.assignee = opts.person || i.owner; i.reason = 'request'; i.by = who; i.due = opts.due || null; requests++; people.add(i.assignee); }
      log(i, who, `Applied the template “${T(tplId).name}”`);
    });
    return { requests, people: people.size, undo: restore(s) };
  };
  /* Evidence changes. Attaching evidence to an item is the "evidences" relationship in the spec; users never pick the relationship. */
  const attach = (itemIds, evIds, who = ME) => {
    const list = itemIds.map((id) => byId.get(id)).filter(Boolean), s = snap(list); let added = 0;
    list.forEach((i) => { evIds.forEach((e) => { if (!i.evidence.some((a) => a.id === e)) { i.evidence.push({ id: e, carried: false }); added++; log(i, who, `Attached evidence “${E(e).title}”`); } }); });
    return { added, undo: restore(s) };
  };
  const detach = (itemId, evId, who = ME) => { const i = byId.get(itemId), s = snap([i]); i.evidence = i.evidence.filter((a) => a.id !== evId); log(i, who, `Removed evidence “${E(evId).title}”`); return restore(s); };
  /* Adding to a library and attaching are one step. The title, owner, date and library come from the file and the item. */
  const addEvidence = ({ title, type, lib, size = 0, by = ME }) => { const e = { id: 'e' + (1000 + EVIDENCE.length), title, type, lib: lib || LIBS[0].id, by, added: TODAY, size, fund: '' }; EVIDENCE.unshift(e); evById.set(e.id, e); return e; };
  const newLibrary = (name) => { const l = { id: 'l' + (LIBS.length + 1) + Math.floor(Math.random() * 90 + 10), name, desc: '' }; LIBS.push(l); return l; };
  const recordApply = (e) => { applyLog.unshift(e); };
  const tplCount = (id) => items.filter((i) => i.tpl === id).length;

  window.KSV = { ME, PEOPLE, OTHERS, items, byId, TEMPLATES, CHECKS, RENEWALS, RESETS, VERIFIERS, REASONS, PKGS, NO_PKG, TAGS, FOLDERS, TYPES, applyLog,
    LIBS, EVIDENCE, EVTYPES, EVICON, EVREQ, E, libName, suggest, evUsed, needsEvidence, isReady, searchLib, attach, detach, addEvidence, newLibrary,
    content, lastVerified, declaration, formFields, formOk, saveForm, addNote, addTask, versions, usedBy, context, docsFor, STAKEHOLDERS, ITEM_KINDS,
    T, C, days, isMine, isClean, queue, tplChecks, checksFor, why, snippet, history, verify, returnToOwner, reassign, request, reset, setState, rerunOne, applyTemplate, recordApply, tplCount };
})();
