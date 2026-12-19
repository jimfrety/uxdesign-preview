/* Packages: sample package data and the alerts derived from it.
   Used by Process control (package status) and the Dashboard ("Package alerts" widget). */
(function () {
  'use strict';
  const KS = window.KS, { esc, chip, icon, avatar } = KS;

  /* ---------- Data ---------- */
  /* verif is the verification status (Verified or Unverified). state is the item's state, separate from verification: Paused, Deactivated or Not set. */
  const D = (id, title, type, issuer, owner, date, verif, stage, risk, tags, state) => ({ id, title, type, issuer, owner, date, verif, state: state || 'Not set', stage, risk: risk || null, tags: tags || [] });
    const rollDocs = () => [
      D('d1', 'Growth Fund — Short Form PDS', 'PDS', 'Meridian Super', 'Jennifer Park', '24 Jun 2026', 'Unverified', 'in-process'),
      D('d2', 'Diversified Fund — PDS', 'PDS', 'Meridian Super', 'Jennifer Park', '16 Jun 2026', 'Verified', 'process-complete', null, ['Q3 refresh']),
      D('d3', 'Climate Disclosure Report 2025', 'Report', 'Meridian Super', 'Michael Torres', '20 Jun 2026', 'Unverified', 'process-complete', 'At risk'),
      D('d4', 'Sustainable Fund — PDS', 'PDS', 'Northbridge AM', 'Priya Nair', '28 Feb 2026', 'Verified', 'transmit-success', null, ['Privacy', 'Fees']),
      D('d5', 'Global Equity Fund — TMD', 'TMD', 'Atlas Wealth', 'Sarah Chen', '27 Feb 2026', 'Verified', 'transmit-success'),
      D('d6', 'Growth Fund — TMD', 'TMD', 'Meridian Super', 'Jennifer Park', '25 Jun 2026', 'Unverified', 'review-pending'),
      D('d7', 'High Growth Fund — TMD', 'TMD', 'Northbridge AM', 'Priya Nair', '19 Jun 2026', 'Unverified', 'review-pending', 'Blocked', ['Regulatory change'], 'Paused'),
      D('d8', 'Balanced Fund — Short Form PDS', 'PDS', 'Meridian Super', 'Sarah Chen', '18 Jun 2026', 'Unverified', 'verification-in-progress', 'At risk', ['Fees']),
      D('d9', 'Conservative Fund — PDS', 'PDS', 'Atlas Wealth', 'Michael Torres', '6 Jun 2026', 'Verified', 'review-in-progress', 'Overdue', ['Fees', 'Privacy'], 'Paused'),
      D('d10', 'Property Fund — TMD', 'TMD', 'Northbridge AM', 'Priya Nair', '4 Jun 2026', 'Verified', 'update-in-progress', 'Overdue', [], 'Deactivated'),
      D('d11', 'Income Fund — PDS', 'PDS', 'Atlas Wealth', 'Michael Torres', '26 Jun 2026', 'Verified', 'verified'),
      D('d12', 'Balanced Fund — TMD', 'TMD', 'Atlas Wealth', 'Sarah Chen', '17 Jun 2026', 'Unverified', 'verified', 'At risk', ['Needs legal review']),
    ];
    const roll = () => { const docs = rollDocs(); return ({ id: 'roll', name: 'Disclosure roll — Q2 2026', status: 'Published', owner: 'Jennifer Park', folder: '\\Root\\Packages\\', created: '2 Dec 2026', docs, moreRuns: 2, states: KS.rollStates(),
      tagCatalog: [...new Set(docs.flatMap((d) => d.tags))].sort((a, b) => a.localeCompare(b)),
      runs: [{ name: 'PDS annual review', items: 6, running: 2, left: 1, min: 42 }, { name: 'Regulatory change response', items: 2, running: 1, left: 0, min: 18 }, { name: 'TMD refresh', items: 5, running: 1, left: 0, min: 27 }],
      breakdown: [['Content', 156, '#3560C1'], ['Reusable content', 24, '#2A7D2A'], ['Docs', 12, '#F3AD2E'], ['Files', 8, '#9C33F7'], ['Data views', 3, '#F06292']] }); };
    const mkSamplePkg = (id, name, status, owner, folder, created, docs, runs) => ({
      id, name, status, owner, folder, created, docs, moreRuns: 0, states: KS.rollStates(),
      tagCatalog: [...new Set(docs.flatMap((d) => d.tags))].sort((a, b) => a.localeCompare(b)),
      runs: runs || [],
      breakdown: [['Content', docs.length * 10, '#3560C1'], ['Reusable content', docs.length * 2, '#2A7D2A'], ['Docs', docs.length, '#F3AD2E'], ['Files', 2, '#9C33F7'], ['Data views', 1, '#F06292']],
    });
    const sampleExtras = () => [
      mkSamplePkg('pds-annual', 'PDS Annual Review Package', 'In progress', 'Jennifer Park', '\\Root\\Product disclosure\\', '8 Jul 2026', [
        D('pa1', 'Growth Fund — Short Form PDS', 'PDS', 'Meridian Super', 'Jennifer Park', '24 Jun 2026', 'Unverified', 'in-process', null, ['Annual review']),
        D('pa2', 'Balanced Fund — Short Form PDS', 'PDS', 'Meridian Super', 'Sarah Chen', '18 Jun 2026', 'Unverified', 'verification-in-progress', 'At risk', ['Fees']),
        D('pa3', 'Conservative Fund — PDS', 'PDS', 'Atlas Wealth', 'Michael Torres', '6 Jun 2026', 'Verified', 'review-in-progress', 'Overdue', ['Fees', 'Privacy']),
        D('pa4', 'Diversified Fund — PDS', 'PDS', 'Meridian Super', 'Jennifer Park', '16 Jun 2026', 'Verified', 'process-complete', null, ['Q3 refresh']),
        D('pa5', 'Sustainable Fund — PDS', 'PDS', 'Northbridge AM', 'Priya Nair', '28 Feb 2026', 'Verified', 'transmit-success', null, ['Privacy']),
        D('pa6', 'Income Fund — PDS', 'PDS', 'Atlas Wealth', 'Michael Torres', '26 Jun 2026', 'Verified', 'verified'),
      ], [{ name: 'PDS annual review', items: 6, running: 2, left: 1, min: 34 }]),
      mkSamplePkg('tmd-balanced', 'Balanced Fund — Target Market Determination', 'Ready', 'Sarah Chen', '\\Root\\Governance\\', '5 Jul 2026', [
        D('tb1', 'Balanced Fund — TMD', 'TMD', 'Atlas Wealth', 'Sarah Chen', '17 Jun 2026', 'Unverified', 'verified', 'At risk', ['Needs legal review']),
        D('tb2', 'Global Equity Fund — TMD', 'TMD', 'Atlas Wealth', 'Sarah Chen', '27 Feb 2026', 'Verified', 'transmit-success'),
        D('tb3', 'Growth Fund — TMD', 'TMD', 'Meridian Super', 'Jennifer Park', '25 Jun 2026', 'Unverified', 'review-pending'),
        D('tb4', 'High Growth Fund — TMD', 'TMD', 'Northbridge AM', 'Priya Nair', '19 Jun 2026', 'Unverified', 'review-pending', 'Blocked', ['Regulatory change'], 'Paused'),
        D('tb5', 'Property Fund — TMD', 'TMD', 'Northbridge AM', 'Priya Nair', '4 Jun 2026', 'Verified', 'update-in-progress', 'Overdue'),
      ], [{ name: 'TMD refresh', items: 5, running: 1, left: 0, min: 19 }]),
      mkSamplePkg('climate-2026', 'Sustainable Fund — Climate Disclosure Report', 'In progress', 'Priya Nair', '\\Root\\Reports\\', '5 Jul 2026', [
        D('cl1', 'Climate Disclosure Report 2025', 'Report', 'Meridian Super', 'Michael Torres', '20 Jun 2026', 'Unverified', 'process-complete', 'At risk', ['ESG']),
        D('cl2', 'Scope 3 Emissions Appendix', 'Report', 'Northbridge AM', 'Priya Nair', '14 Jun 2026', 'Unverified', 'in-process', null, ['ESG', 'Assurance']),
        D('cl3', 'TCFD Governance Statement', 'Report', 'Northbridge AM', 'Priya Nair', '11 Jun 2026', 'Verified', 'verified', null, ['Governance']),
        D('cl4', 'Sustainable Fund — PDS', 'PDS', 'Northbridge AM', 'Priya Nair', '28 Feb 2026', 'Verified', 'transmit-success'),
      ], [{ name: 'ESG assurance check', items: 4, running: 1, left: 0, min: 22 }]),
      mkSamplePkg('growth-pds', 'Growth Fund — Short Form PDS', 'Published', 'Jennifer Park', '\\Root\\Product disclosure\\', '7 Jul 2026', [
        D('gp1', 'Growth Fund — Short Form PDS', 'PDS', 'Meridian Super', 'Jennifer Park', '24 Jun 2026', 'Verified', 'verified'),
        D('gp2', 'Growth Fund — Fee Schedule', 'PDS', 'Meridian Super', 'Sarah Chen', '21 Jun 2026', 'Verified', 'transmit-success', null, ['Fees']),
        D('gp3', 'Growth Fund — TMD', 'TMD', 'Meridian Super', 'Jennifer Park', '25 Jun 2026', 'Verified', 'verified'),
      ]),
      mkSamplePkg('q1-investor', 'Q1 2026 Investor Comms Pack', 'Published', 'Michael Torres', '\\Root\\Investor comms\\', '18 Mar 2026', [
        D('qi1', 'Quarterly Investor Update Q1', 'Report', 'Atlas Wealth', 'Michael Torres', '15 Mar 2026', 'Verified', 'transmit-success'),
        D('qi2', 'Market Commentary — Fixed Income', 'Report', 'Atlas Wealth', 'Sarah Chen', '14 Mar 2026', 'Verified', 'verified'),
        D('qi3', 'Unit Pricing Summary Q1', 'Report', 'Meridian Super', 'Jennifer Park', '12 Mar 2026', 'Verified', 'verified'),
      ]),
    ];
    const fromStored = (p) => { const states = p.states || KS.defaultStates(); const first = KS.orderStates(states)[0].id; return ({ id: p.id, name: p.name, status: p.status || 'Ready', owner: p.owner || 'Jennifer Park', folder: p.folder || '\\Root\\Packages\\', created: p.created, moreRuns: 0, runs: [], states,
      tagCatalog: [...new Set([...(p.tagCatalog || []), ...p.items.flatMap((i) => i.tags || [])])].sort((a, b) => a.localeCompare(b)),
      docs: p.items.map((i) => D(i.id, i.title, i.type, i.issuer, i.owner, i.modified, i.verif, first, null, i.tags || [], i.state)),
      breakdown: [['Content', 0, '#3560C1'], ['Reusable content', 0, '#2A7D2A'], ['Docs', p.items.length, '#F3AD2E'], ['Files', 0, '#9C33F7'], ['Data views', 0, '#F06292']] }); };
  const load = () => [roll()].concat(sampleExtras()).concat(JSON.parse(localStorage.getItem('ks.packages') || '[]').map(fromStored));

  const RECENT_KEY = 'ks.pkg.recent';
  const DEFAULT_RECENT = ['roll', 'pds-annual', 'tmd-balanced', 'climate-2026'];
  const getRecent = () => {
    try { const arr = JSON.parse(localStorage.getItem(RECENT_KEY) || 'null'); if (Array.isArray(arr) && arr.length) return arr; } catch (e) {}
    return DEFAULT_RECENT.slice();
  };
  const recordRecent = (id) => {
    if (!id) return;
    const next = [id, ...getRecent().filter((x) => x !== id)].slice(0, 8);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch (e) {}
  };

  /* ---------- Alerts: problems in a package that need a person to act, most urgent first ---------- */
  const SEV = { high: 0, medium: 1, low: 2 };
  const SEV_STYLE = {
    high: { wrap: 'bg-light-error-container text-light-on-error-container', bar: '#D0000A', text: 'text-light-error', label: 'High' },
    medium: { wrap: 'bg-light-warning-container text-light-on-warning-container', bar: '#F3AD2E', text: 'text-light-on-warning-container', label: 'Medium' },
    low: { wrap: 'bg-light-surface-subtle text-light-on-surface-variant', bar: '#546E7A', text: 'text-light-on-surface-variant', label: 'Low' },
  };
  const daysUntil = (iso) => Math.round((Date.parse(iso) - Date.parse(KS.TODAY)) / 86400000);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const titlesOf = (docs) => docs.slice(0, 2).map((d) => d.title).join(', ') + (docs.length > 2 ? ` and ${docs.length - 2} more` : '');
  const dueWord = (days) => (days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`);

  function alerts(cur) {
    const items = [];
    const add = (o) => items.push({ sev: 'medium', ...o });
    const stageDocs = (id) => cur.docs.filter((d) => d.stage === id);

    cur.states.filter((c) => c.on && c.due).forEach((c) => {
      const docs = stageDocs(c.id);
      if (!docs.length) return;
      const days = daysUntil(c.due), label = KS.state(c.id).label;
      const rem = KS.reminderDate(c.due, c.reminder);
      const remTxt = rem ? ` Reminder ${rem <= KS.TODAY ? 'is active' : `set for ${KS.fmtDate(rem)}`}.` : '';
      if (days < 0) add({ sev: 'high', icon: 'event_busy', title: `${label} is overdue`, detail: `Was due ${KS.fmtDate(c.due)}. ${plural(docs.length, 'item is', 'items are')} still in this state.${remTxt}`, docs, hint: 'Overdue: move on or re-date' });
      else if (days <= 7) add({ sev: days <= 2 ? 'high' : 'medium', icon: 'schedule', title: `${label} is due ${dueWord(days)}`, detail: `${KS.fmtDate(c.due)} · ${plural(docs.length, 'item', 'items')} in this state.${remTxt}`, docs, hint: `Due ${dueWord(days)}: finish` });
    });

    const blocked = cur.docs.filter((d) => d.risk === 'Blocked');
    if (blocked.length) add({ sev: 'high', icon: 'block', title: `${plural(blocked.length, 'item is', 'items are')} blocked`, detail: `${titlesOf(blocked)} can't progress until the blocker is cleared.`, docs: blocked, hint: 'Blocked: clear blocker' });

    const late = cur.docs.filter((d) => d.risk === 'Overdue');
    if (late.length) add({ sev: 'high', icon: 'schedule', title: `${plural(late.length, 'item is', 'items are')} overdue`, detail: `${titlesOf(late)} missed the date for their next step.`, docs: late, hint: 'Overdue: re-plan' });

    const failed = stageDocs('transmit-failed');
    if (failed.length) add({ sev: 'high', icon: 'error', title: `${plural(failed.length, 'item', 'items')} failed to transmit`, detail: `Fix the cause, then retry. ${titlesOf(failed)}.`, docs: failed, hint: 'Transmit failed: retry' });

    const risk = cur.docs.filter((d) => d.risk === 'At risk');
    if (risk.length) add({ sev: 'medium', icon: 'warning', title: `${plural(risk.length, 'item is', 'items are')} at risk`, detail: `${titlesOf(risk)} may miss the due date without a decision.`, docs: risk, hint: 'At risk: decide next step' });

    const unver = cur.docs.filter((d) => d.verif === 'Unverified');
    if (unver.length) add({ sev: 'medium', icon: 'fact_check', title: `${plural(unver.length, 'item needs', 'items need')} verification`, detail: 'Verify before these items move on to transmit.', docs: unver, hint: 'Needs verification' });

    const off = cur.docs.filter((d) => ['Paused', 'Deactivated'].includes(d.state));
    if (off.length) add({ sev: 'low', icon: 'pause_circle', title: `${plural(off.length, 'item is', 'items are')} paused or deactivated`,
      detail: `Workflows and batches skip ${off.length === 1 ? 'it' : 'them'} until ${off.length === 1 ? 'it is' : 'they are'} reactivated.`, docs: off, hint: 'Paused: skipped by workflows' });

    items.sort((a, b) => SEV[a.sev] - SEV[b.sev]);
    const byDoc = new Map();
    items.forEach((it) => it.docs.forEach((d) => {
      const prev = byDoc.get(d.id);
      if (!prev || SEV[it.sev] < SEV[prev.sev]) byDoc.set(d.id, { sev: it.sev, hint: it.hint });
    }));
    return { items, byDoc };
  }

  KS.pkgs = { load, alerts, SEV, SEV_STYLE, getRecent, recordRecent };

  /* ---------- Dashboard widget: Package alerts (across all packages) ---------- */
  let CFG = { key: 'pkgalerts', compact: false, onOpen: null, getPkg: null };
  const st = { sev: 'all', pkg: 'all', showAll: false };
  function render(el) {
    const pkgs = CFG.getPkg ? [CFG.getPkg()].filter(Boolean) : KS.pkgs.load(), LIMIT = 4;
    const all = pkgs.flatMap((p) => alerts(p).items.map((it) => ({ ...it, pkg: p }))).sort((a, b) => SEV[a.sev] - SEV[b.sev]);
    const n = (k) => all.filter((a) => a.sev === k).length;
    const list = all.filter((a) => (st.sev === 'all' || a.sev === st.sev) && (st.pkg === 'all' || a.pkg.id === st.pkg));
    const shown = st.showAll ? list : list.slice(0, LIMIT);
    const top = all[0];
    const withAlerts = pkgs.map((p) => ({ p, c: all.filter((a) => a.pkg.id === p.id) })).filter((x) => x.c.length);
    const totalA = all.length || 1;
    const prioRows = [['high', 'High priority', KS.COLORS.error], ['medium', 'Medium priority', KS.COLORS.warning], ['low', 'Low priority', KS.COLORS.slate]];
    const compactSummary = all.length ? `<div class="flex flex-col gap-md">
        <div class="flex flex-col gap-1.5">
          <div class="flex h-2.5 w-full rounded-full overflow-hidden bg-light-surface-subtle" role="group" aria-label="Alerts by priority">
            ${prioRows.filter(([k]) => n(k)).map(([k, l, col]) => `<button type="button" data-pa-sum="sev:${k}" title="${l}: ${n(k)}" style="width:${(n(k) / totalA) * 100}%;background:${col}" class="h-full hover:opacity-85 transition-opacity"></button>`).join('')}
          </div>
          <ul class="flex flex-col gap-0.5">
            ${prioRows.map(([k, l, col]) => `<li><button type="button" data-pa-sum="sev:${k}" ${n(k) ? '' : 'disabled'} class="w-full text-left rounded-sm px-xs py-0.5 -mx-xs hover:bg-light-surface-subtle disabled:opacity-45 flex items-center justify-between gap-sm text-body-sm"><span class="flex items-center gap-xs text-light-on-surface-variant"><span class="w-2 h-2 rounded-full shrink-0" style="background:${col}"></span><span>${l}</span></span><span class="font-mono text-mono-sm tabular-nums text-light-on-surface">${n(k)}</span></button></li>`).join('')}
          </ul>
        </div>
        <div class="pt-sm border-t border-light-outline-subtle flex items-center justify-between gap-sm">
          <span class="text-body-sm text-light-on-surface-variant truncate" title="${esc(top.title)}"><b class="text-light-on-surface font-medium">Top:</b> ${esc(top.title)}</span>
          <a data-pa-open="${top.pkg.id}" href="process-control.html?package=${encodeURIComponent(top.pkg.id)}&alerts=1" class="text-label-md text-light-primary hover:underline shrink-0 whitespace-nowrap">Filter alerts</a>
        </div>
      </div>` : '';
    const summary = CFG.compact ? compactSummary : (all.length ? `<div class="grid grid-cols-3 gap-sm">
        ${[['high', 'High priority', 'error'], ['medium', 'Medium priority', 'warning'], ['low', 'Low priority', 'slate']].map(([k, l, tone]) => KS.kpi({ label: l, value: n(k), tone, attrs: `data-pa-sum="sev:${k}"` })).join('')}</div>
      ${withAlerts.length < 2 ? '' : `<div><p class="text-label-md text-light-on-surface-variant mb-xs">By package</p>
      ${KS.barRows(withAlerts.map((x) => ({ label: x.p.name, n: x.c.length, color: x.c.some((a) => a.sev === 'high') ? KS.COLORS.error : KS.COLORS.warning, attrs: `data-pa-sum="pkg:${x.p.id}"` })))}</div>`}
      ${KS.urgentRow({ title: `${esc(top.title)} in ${esc(top.pkg.name)}`, action: KS.urgentBtn(`data-pa-open="${top.pkg.id}"`, 'Open package', 'a', `process-control.html?package=${encodeURIComponent(top.pkg.id)}&alerts=1`) })}` : '');
    const meta = CFG.compact ? `${all.length} ${all.length === 1 ? 'alert' : 'alerts'}` : '';
    const card = (body, footer) => KS.widgetCard({
      key: CFG.key, title: 'Package alerts', icon: 'notification_important',
      iconCls: CFG.compact ? 'text-light-primary' : 'text-light-warning',
      badge: CFG.compact ? undefined : all.length,
      flat: CFG.compact,
      meta, summary, body: CFG.compact ? `<div class="px-lg pb-lg">${compactSummary}</div>` : body, footer: CFG.compact ? '' : footer,
      href: CFG.compact ? '' : 'process-control.html', hrefLabel: CFG.compact ? '' : 'Portfolio management',
    });
    if (!all.length) { el.innerHTML = card(`<div class="px-lg pb-lg flex items-center gap-sm text-body-md text-light-on-surface-variant">${icon('check_circle', 20, 'text-light-success')}No package alerts. Nothing is overdue, blocked, failed or unverified.</div>`); return; }
    const sevBtn = (k, l, c) => `<button type="button" data-pa-sev="${k}" aria-pressed="${st.sev === k}" class="inline-flex items-center gap-xs px-sm py-xs rounded-full text-label-sm border ${st.sev === k ? 'bg-light-primary-container text-light-primary border-light-primary' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'}">${l} <span class="tabular-nums">${c}</span></button>`;
    const rows = shown.map((it) => {
      const sv = SEV_STYLE[it.sev], owners = [...new Set(it.docs.map((d) => d.owner))];
      return `<li class="py-sm pl-lg pr-lg flex items-start gap-md relative">
        <span class="absolute left-0 top-sm bottom-sm w-1 rounded-r-sm" style="background:${sv.bar}" aria-hidden="true"></span>
        <span class="shrink-0 w-8 h-8 rounded-sm flex items-center justify-center ${sv.wrap}">${icon(it.icon, 18)}</span>
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-sm"><p class="text-title-sm"><span class="sr-only">${sv.label} priority: </span>${esc(it.title)}</p>${chip(it.pkg.name, 'neutral')}</div>
          <p class="text-body-sm text-light-on-surface-variant line-clamp-2">${esc(it.detail)}</p></div>
        <div class="shrink-0 flex flex-col items-end gap-xs">
          <span class="flex items-center -space-x-1" title="${esc(owners.join(', '))}">${owners.slice(0, 3).map((o) => avatar(o, 'w-5 h-5 ring-2 ring-white')).join('')}</span>
          <a data-pa-open="${it.pkg.id}" href="process-control.html?package=${encodeURIComponent(it.pkg.id)}&alerts=1" class="px-md py-0.5 rounded-sm border border-light-outline-subtle text-label-md text-light-primary hover:bg-light-primary-container whitespace-nowrap">Open package</a></div></li>`;
    }).join('');
    el.innerHTML = card(`
      <div class="px-lg py-sm flex flex-wrap items-center gap-sm border-y border-light-outline-subtle"><span class="text-label-md text-light-on-surface-variant">Priority</span>
        ${sevBtn('all', 'All', all.length)}${sevBtn('high', 'High', n('high'))}${sevBtn('medium', 'Medium', n('medium'))}${sevBtn('low', 'Low', n('low'))}</div>
      ${st.pkg !== 'all' ? `<div class="px-lg py-xs bg-light-surface-subtle text-body-sm flex items-center gap-xs"><span class="text-light-on-surface-variant">Showing</span><button type="button" data-pa-clear class="inline-flex items-center gap-xs px-sm py-0.5 rounded-full border border-light-primary bg-light-primary-container text-light-primary text-label-sm">${esc((pkgs.find((p) => p.id === st.pkg) || {}).name || '')} ${icon('close', 14)}</button></div>` : ''}
      ${list.length ? `<ul class="divide-y divide-light-outline-subtle">${rows}</ul>` : '<p class="px-lg py-lg text-body-md text-light-on-surface-variant">No alerts at this priority.</p>'}`,
      list.length > LIMIT ? `<footer class="mt-auto px-lg py-sm border-t border-light-outline-subtle flex justify-end"><button type="button" data-pa="more" class="text-label-md text-light-primary hover:underline">${st.showAll ? 'Show fewer' : `Show all ${list.length}`}</button></footer>` : '');
  }
  /* For the dashboard's triage bar: the blocked item if there is one, else the top high priority alert */
  const blockedNow = () => {
    const all = KS.pkgs.load().flatMap((p) => alerts(p).items.map((it) => ({ ...it, pkg: p })));
    const b = all.filter((a) => a.icon === 'block');
    return { blocked: b.reduce((k, a) => k + a.docs.length, 0), top: b[0] || null };
  };
  KS.packageAlerts = {
    blocked: blockedNow,
    mount(el, opts) {
      CFG = Object.assign({ key: 'pkgalerts', compact: false, onOpen: null, getPkg: null }, opts || {});
      render(el); KS.widgetBind(el, CFG.key, render);
      el.addEventListener('click', (e) => {
        const o = e.target.closest('[data-pa-open]');
        if (o && CFG.onOpen) { e.preventDefault(); return CFG.onOpen(o.dataset.paOpen); }
        const b = e.target.closest('[data-pa-sev], [data-pa], [data-pa-sum], [data-pa-clear]'); if (!b) return;
        if (b.dataset.paSum) { const [k, v] = b.dataset.paSum.split(':'); st.sev = 'all'; st.pkg = 'all'; st[k] = v; st.showAll = false; KS.widgetState(CFG.key).set(true); }
        else if (b.hasAttribute('data-pa-clear')) st.pkg = 'all';
        else if (b.dataset.paSev) { st.sev = b.dataset.paSev; st.showAll = false; }
        else if (b.dataset.pa === 'more') st.showAll = !st.showAll;
        render(el);
      });
    },
  };
})();
