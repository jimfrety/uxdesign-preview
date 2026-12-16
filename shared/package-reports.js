/* Package reports for the Verification templates menu (Process control and Package builder).

   KSPackageReports.analyse({ name, items })     a dialog of charts: verification status, verification state, status by process
                                                 stage and by owner, and the items needing attention
   KSPackageReports.certificate({ id, name, items })  a compliance certificate: the checks, the outcome and any exceptions, with a download

   An item has: title, owner, verif (Verified or Unverified) and, on Process control, state (Paused, Deactivated or Not set),
   stage and risk. Package builder items have no state, stage or risk yet, so those parts are left out or count as clear.
   All of it is sample data. */
(function () {
  'use strict';
  const KS = window.KS, { esc, icon, chip } = KS;
  const C = KS.VERIF_COLORS, RED = '#D0000A', AMBER = '#F3AD2E';
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const stateOf = (i) => i.state || 'Not set';
  const count = (items, f) => items.filter(f).length;

  /* ---------- Analyse verification ---------- */
  const legendItem = (color, label, n) => `<li class="flex items-center gap-xs text-body-sm"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${color}" aria-hidden="true"></span><span class="text-light-on-surface-variant">${esc(label)}</span><b class="tabular-nums ml-auto">${n}</b></li>`;
  const card = (title, sub, body) => `<section class="rounded-md border border-light-outline-subtle p-md min-w-0"><h3 class="text-title-sm">${title}</h3>${sub ? `<p class="text-body-sm text-light-on-surface-variant mb-md">${sub}</p>` : '<div class="mb-md"></div>'}${body}</section>`;

  /* A large ring with the share in the middle */
  const ring = (parts, pct, label) => {
    const Cc = 2 * Math.PI * 14, total = parts.reduce((a, p) => a + p.n, 0) || 1; let off = 0;
    const arcs = parts.filter((p) => p.n).map((p) => { const len = (p.n / total) * Cc, el = `<circle cx="18" cy="18" r="14" fill="none" stroke="${p.color}" stroke-width="4" stroke-dasharray="${len} ${Cc - len}" stroke-dashoffset="${-off}" transform="rotate(-90 18 18)"></circle>`; off += len; return el; }).join('');
    return `<div class="relative w-32 h-32 shrink-0" role="img" aria-label="${esc(label)}"><svg viewBox="0 0 36 36" class="w-full h-full"><circle cx="18" cy="18" r="14" fill="none" stroke="#E0E0E0" stroke-width="4"></circle>${arcs}</svg>
      <span class="absolute inset-0 flex flex-col items-center justify-center"><span class="text-headline-md tabular-nums">${pct}%</span><span class="text-label-sm text-light-on-surface-muted">verified</span></span></div>`;
  };

  /* One row per group, each a bar of Verified and Unverified items. Bars share one scale, so a longer bar is a bigger group. */
  const stackedRows = (rows) => {
    const max = Math.max(1, ...rows.map((r) => r.v + r.u));
    return `<ul class="flex flex-col gap-sm">${rows.map((r) => `<li class="flex items-center gap-sm">
        <span class="w-36 shrink-0 text-body-sm text-light-on-surface-variant truncate" title="${esc(r.label)}">${esc(r.label)}</span>
        <span class="flex-1 flex h-3 rounded-full overflow-hidden bg-light-surface-subtle" role="img" aria-label="${esc(r.label)}: ${r.v} verified, ${r.u} unverified">
          <span style="width:${(r.v / max) * 100}%;background:${C.Verified}" title="${r.v} Verified"></span><span style="width:${(r.u / max) * 100}%;background:${C.Unverified}" title="${r.u} Unverified"></span></span>
        <span class="w-14 shrink-0 text-right text-body-sm tabular-nums"><b>${r.v}</b><span class="text-light-on-surface-muted"> / ${r.v + r.u}</span></span></li>`).join('')}</ul>`;
  };
  const plainBars = (rows) => {
    const max = Math.max(1, ...rows.map((r) => r.n));
    return `<ul class="flex flex-col gap-sm">${rows.map((r) => `<li class="flex items-center gap-sm"><span class="w-28 shrink-0 text-body-sm text-light-on-surface-variant">${esc(r.label)}</span>
        <span class="flex-1 h-3 rounded-full bg-light-surface-subtle overflow-hidden" role="img" aria-label="${esc(r.label)}: ${r.n}"><span class="block h-full rounded-full" style="width:${(r.n / max) * 100}%;background:${r.color}"></span></span>
        <span class="w-8 shrink-0 text-right text-body-sm tabular-nums font-semibold">${r.n}</span></li>`).join('')}</ul>`;
  };

  /* Deterministic sample verification & workflow history per item */
  function verifHistoryFor(item) {
    const h = hash(item.id || item.title);
    const verifiers = ['Jennifer Park', 'Sarah Chen', 'Michael Torres', 'Priya Nair'];
    const v1 = verifiers[h % verifiers.length];
    const v2 = verifiers[(h + 1) % verifiers.length];
    const tpl = item.template || (item.type === 'TMD' ? 'Disclosure: standard' : item.type === 'Report' ? 'Regulatory report' : 'Disclosure: standard');
    const checksList = [
      { name: 'Mandatory disclosures present', ok: true },
      { name: 'Fee & cost figures match source data', ok: item.verif === 'Verified' || (h % 3 !== 0) },
      { name: 'Shared content references up to date', ok: item.verif === 'Verified' || (h % 2 === 0) },
      { name: 'Approval & evidence attached', ok: item.verif === 'Verified' },
    ];
    const log = [
      { when: '2 Dec 2026 · 14:20', by: item.owner || v1, action: item.verif === 'Verified' ? 'Verified' : 'Verification requested', tone: item.verif === 'Verified' ? 'success' : 'info', note: item.verif === 'Verified' ? `Passed all ${checksList.length} checks using “${tpl}”.` : `Assigned to ${item.owner || v1} under “${tpl}”.` },
      ...(item.state === 'Paused' ? [{ when: '4 Dec 2026 · 09:45', by: v2, action: 'Verification paused', tone: 'warning', note: 'Paused pending updated actuarial figures.' }] : []),
      ...(item.state === 'Deactivated' ? [{ when: '3 Dec 2026 · 16:10', by: v2, action: 'Verification deactivated', tone: 'neutral', note: 'Excluded from current publishing batch.' }] : []),
      { when: '26 Nov 2026 · 11:05', by: v2, action: 'Evidence linked', tone: 'neutral', note: 'Attached source document from Disclosure evidence library.' },
      { when: '18 Nov 2026 · 08:30', by: v1, action: 'Template applied', tone: 'neutral', note: `Applied “${tpl}” verification template.` },
    ];
    return { tpl, checksList, log };
  }

  function workflowDetailsFor(item, runs) {
    const h = hash(item.id || item.title);
    const wfName = item.type === 'TMD' ? 'TMD refresh' : item.type === 'Report' ? 'Regulatory change response' : (runs && runs[0] ? runs[0].name : 'PDS annual review');
    const stageIdxMap = { 'not-started': 0, 'in-process': 1, 'review': 2, 'verification-in-progress': 3, 'verified': 4, 'published': 4 };
    const curIdx = item.stage && stageIdxMap[item.stage] !== undefined ? stageIdxMap[item.stage] : (item.verif === 'Verified' ? 4 : 2);
    const steps = [
      { name: 'Draft & author updates', who: item.owner || 'Jennifer Park', when: '19 Nov 2026', dur: '1d 4h' },
      { name: 'Peer & SME review', who: 'Sarah Chen', when: '24 Nov 2026', dur: '2d 1h' },
      { name: 'Legal & compliance check', who: 'Michael Torres', when: '29 Nov 2026', dur: '1d 6h' },
      { name: 'Verification sign-off', who: 'Priya Nair', when: '3 Dec 2026', dur: '4h' },
      { name: 'Ready to publish', who: 'Jennifer Park', when: 'Pending', dur: '—' },
    ].map((s, idx) => ({ ...s, status: idx < curIdx ? 'done' : idx === curIdx ? 'current' : 'upcoming' }));
    const history = [
      { when: '3 Dec 2026 · 15:12', by: steps[Math.min(curIdx, 4)].who, event: `Entered “${steps[Math.min(curIdx, 4)].name}”`, detail: item.risk ? `Flagged as ${item.risk} — awaiting resolution.` : 'Active step on schedule.' },
      ...(curIdx >= 2 ? [{ when: '29 Nov 2026 · 10:40', by: 'Sarah Chen', event: 'Completed “Peer & SME review”', detail: 'Approved with 2 minor wording edits.' }] : []),
      ...(curIdx >= 1 ? [{ when: '22 Nov 2026 · 16:05', by: item.owner || 'Jennifer Park', event: 'Submitted draft for review', detail: `Started ${wfName} workflow instance #${1040 + (h % 90)}.` }] : []),
      { when: '18 Nov 2026 · 09:00', by: 'Jennifer Park', event: 'Workflow initiated', detail: `Added ${item.title} to “${wfName}”.` },
    ];
    return { wfName, steps, history, pct: Math.round((curIdx / (steps.length - 1)) * 100) };
  }

  function systemItemsFor(pkg) {
    const out = [], seen = new Set();
    const push = (it, pkgName) => {
      if (!it || seen.has(it.id)) return;
      seen.add(it.id);
      out.push(Object.assign({}, it, { _pkgName: pkgName }));
    };
    (pkg.items || []).forEach((it) => push(it, pkg.name));
    const pkgs = (KS.PACKAGES && Array.isArray(KS.PACKAGES) ? KS.PACKAGES : []);
    pkgs.forEach((p) => (p.items || p.docs || []).forEach((it) => push(it, p.name || 'System')));
    [
      { id: 'sys-1924617', title: 'Demonstration Plan (Keyplan)', type: 'Regional Plan', owner: 'Jennifer Park', stage: 'review', verif: 'Unverified', state: 'Not set', risk: 'Medium', _pkgName: 'Keystone live' },
      { id: 'sys-2749165', title: 'MyOrg Monthly Fact Sheet Foundation Document', type: 'Fact Sheet', owner: 'Sarah Chen', stage: 'draft', verif: 'Verified', state: 'Not set', risk: 'Low', _pkgName: '00. CAB Demo' },
      { id: 'sys-7102300', title: 'Credit Fund: Privacy notice', type: 'Content item', owner: 'Priya Nair', stage: 'review', verif: 'Unverified', state: 'Not set', risk: 'High', _pkgName: 'Annual PDS review 2026' },
      { id: 'sys-8841201', title: 'Balanced Fund: Short Form PDS', type: 'PDS', owner: 'Michael Torres', stage: 'approved', verif: 'Verified', state: 'Not set', risk: 'Low', _pkgName: 'Disclosure roll — Q2 2026' },
    ].forEach((it) => push(it, it._pkgName));
    return out;
  }

  function analyse(pkg) {
    const pkgItems = (pkg.items || []).map((i) => Object.assign({}, i, { _pkgName: pkg.name }));
    const sysItems = systemItemsFor(pkg);
    if (!pkgItems.length && !sysItems.length) return KS.dialog({ title: 'Package analysis', confirm: null, size: 'max-w-md', body: `<p class="text-body-md text-light-on-surface-variant">${esc(pkg.name)} has no items yet. Add items to see how they are verified.</p>` });

    const F = { scope: pkgItems.length ? 'pkg' : 'all', q: '', stage: '', owner: '', verif: '', state: '', risk: '', activeId: (pkgItems[0] || sysItems[0]).id };

    const box = KS.dialog({
      title: `Analyse verification · ${pkg.name}`,
      confirm: null,
      cancel: 'Close',
      size: 'max-w-6xl',
      body: '<div id="anRoot" class="flex flex-col gap-md"></div>',
    });
    if (!box) return;
    const root = box.querySelector('#anRoot');

    function paint() {
      const all = F.scope === 'all' ? sysItems : pkgItems;
      const stages = [...new Set(all.map((i) => i.stage).filter(Boolean))].sort((a, b) => KS.STATES.findIndex((s) => s.id === a) - KS.STATES.findIndex((s) => s.id === b));
      const owners = [...new Set(all.map((i) => i.owner).filter(Boolean))].sort();
      const risks = [...new Set(all.map((i) => i.risk).filter(Boolean))];
      const q = F.q.trim().toLowerCase();
      const list = all.filter((i) => {
        if (F.stage && i.stage !== F.stage) return false;
        if (F.owner && i.owner !== F.owner) return false;
        if (F.verif && i.verif !== F.verif) return false;
        if (F.state && stateOf(i) !== F.state) return false;
        if (F.risk && (i.risk || '') !== F.risk) return false;
        if (q && !(i.title + ' ' + (i.type || '') + ' ' + (i.issuer || '') + ' ' + (i.owner || '') + ' ' + (i._pkgName || '') + ' ' + (i.tags || []).join(' ')).toLowerCase().includes(q)) return false;
        return true;
      });
      if (!list.find((i) => i.id === F.activeId)) F.activeId = list[0] ? list[0].id : null;
      const active = list.find((i) => i.id === F.activeId) || null;

      const n = list.length, ver = count(list, (i) => i.verif === 'Verified'), unv = n - ver, pct = n ? Math.round((ver / n) * 100) : 0;
      const paused = count(list, (i) => stateOf(i) === 'Paused');
      const deact = count(list, (i) => stateOf(i) === 'Deactivated');
      const notSet = count(list, (i) => stateOf(i) === 'Not set');
      const hasF = !!(F.q || F.stage || F.owner || F.verif || F.state || F.risk);

      const sel = (id, label, opts, val) => `<select data-anf="${id}" aria-label="${label}" class="rounded-sm border border-light-outline-input bg-light-surface px-sm py-xs text-body-sm ${val ? 'border-light-primary text-light-primary font-medium' : 'text-light-on-surface'}">
        <option value="">${label}</option>${opts.map(([v, l]) => `<option value="${esc(v)}" ${val === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

      const detailHtml = active ? (() => {
        const vh = verifHistoryFor(active);
        const stLabel = active.stage ? (KS.state(active.stage) || { label: active.stage }).label : '—';
        return `<div class="rounded-md border border-light-outline-subtle bg-light-surface p-md flex flex-col gap-md">
          <div class="border-b border-light-outline-subtle pb-sm">
            <p class="text-label-sm text-light-on-surface-muted uppercase tracking-wider">Item verification &amp; history</p>
            <h3 class="text-title-sm text-light-on-surface mt-0.5">${esc(active.title)}</h3>
            <p class="text-body-sm text-light-on-surface-variant">${esc(active.type || 'Document')} · ${esc(active.owner || 'Unassigned')} · Stage: ${esc(stLabel)}</p>
            <div class="flex flex-wrap gap-xs mt-sm">
              ${KS.verifChip(active.verif)}${KS.verifChip(stateOf(active))}${active.risk ? KS.riskChip(active.risk) : ''}
            </div>
          </div>
          <div>
            <div class="flex items-center justify-between text-label-sm mb-xs">
              <span class="font-medium text-light-on-surface">Verification checks</span>
              <span class="text-light-on-surface-muted">${esc(vh.tpl)}</span>
            </div>
            <ul class="flex flex-col gap-xs">${vh.checksList.map((c) => `<li class="flex items-center gap-xs text-body-sm">${icon(c.ok ? 'check_circle' : 'error', 16, c.ok ? 'text-light-success' : 'text-light-error')}<span>${esc(c.name)}</span></li>`).join('')}</ul>
          </div>
          <div class="border-t border-light-outline-subtle pt-sm">
            <p class="text-label-sm font-medium text-light-on-surface mb-xs">Verification history</p>
            <ol class="flex flex-col gap-sm">${vh.log.map((e) => `<li class="text-body-sm border-l-2 border-light-outline-subtle pl-sm">
              <div class="flex items-center justify-between gap-xs"><span class="font-medium text-light-on-surface">${esc(e.action)}</span><span class="text-label-sm text-light-on-surface-muted tabular-nums">${esc(e.when)}</span></div>
              <p class="text-label-sm text-light-on-surface-variant">${esc(e.by)} — ${esc(e.note)}</p>
            </li>`).join('')}</ol>
          </div>
        </div>`;
      })() : `<div class="rounded-md border border-dashed border-light-outline-subtle p-lg text-center text-body-sm text-light-on-surface-muted">Select an item to inspect its verification status and history.</div>`;

      root.innerHTML = `
        <!-- Filter bar -->
        <div class="flex flex-col gap-sm bg-light-surface-subtle/70 border border-light-outline-subtle rounded-md p-md">
          <div class="flex flex-wrap items-center gap-sm">
            <div role="group" aria-label="Search scope" class="inline-flex rounded-sm border border-light-outline-subtle overflow-hidden shrink-0">
              <button type="button" data-anscope="pkg" aria-pressed="${F.scope === 'pkg'}" class="px-sm py-xs text-label-sm ${F.scope === 'pkg' ? 'bg-light-primary-container text-light-primary font-medium' : 'bg-light-surface text-light-on-surface-variant hover:bg-light-surface-subtle'}">Current package (${pkgItems.length})</button>
              <button type="button" data-anscope="all" aria-pressed="${F.scope === 'all'}" class="px-sm py-xs text-label-sm border-l border-light-outline-subtle ${F.scope === 'all' ? 'bg-light-primary-container text-light-primary font-medium' : 'bg-light-surface text-light-on-surface-variant hover:bg-light-surface-subtle'}">Entire system (${sysItems.length})</button>
            </div>
            <div class="relative flex-1 min-w-[220px]">
              <span class="absolute left-sm top-1/2 -translate-y-1/2 text-light-on-surface-muted pointer-events-none">${icon('search', 18)}</span>
              <input id="anSearch" type="search" value="${esc(F.q)}" placeholder="${F.scope === 'all' ? 'Search entire system by title, owner, package or tag…' : 'Search package by title, owner, type or tag…'}" class="w-full rounded-sm border border-light-outline-input bg-light-surface pl-xl pr-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">
            </div>
            ${hasF ? '<button type="button" data-anclear class="px-sm py-xs rounded-sm text-label-md text-light-primary hover:bg-light-primary-container/50 shrink-0">Clear filters</button>' : ''}
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-sm [&>select]:w-full">
            ${stages.length ? sel('stage', 'All stages', stages.map((s) => [s, (KS.state(s) || { label: s }).label]), F.stage) : ''}
            ${sel('owner', 'All owners', owners.map((o) => [o, o]), F.owner)}
            ${sel('verif', 'Verification', [['Verified', 'Verified'], ['Unverified', 'Unverified']], F.verif)}
            ${sel('state', 'Verification state', [['Not set', 'Not set'], ['Paused', 'Paused'], ['Deactivated', 'Deactivated']], F.state)}
            ${risks.length ? sel('risk', 'All risks', risks.map((r) => [r, r]), F.risk) : ''}
          </div>
        </div>

        <!-- Live KPI summary strip -->
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-sm">
          <div class="rounded-md border border-light-outline-subtle bg-light-surface px-md py-sm">
            <span class="block text-label-sm text-light-on-surface-variant">Items shown</span>
            <span class="text-title-lg tabular-nums">${n}<span class="text-body-sm text-light-on-surface-muted font-normal"> / ${all.length}</span></span>
          </div>
          <div class="rounded-md border border-light-outline-subtle bg-light-surface px-md py-sm">
            <span class="block text-label-sm text-light-on-surface-variant">Verified</span>
            <span class="text-title-lg tabular-nums text-light-success">${ver} <span class="text-body-sm font-normal">(${pct}%)</span></span>
          </div>
          <div class="rounded-md border border-light-outline-subtle bg-light-surface px-md py-sm">
            <span class="block text-label-sm text-light-on-surface-variant">Unverified</span>
            <span class="text-title-lg tabular-nums text-light-warning">${unv}</span>
          </div>
          <div class="rounded-md border border-light-outline-subtle bg-light-surface px-md py-sm">
            <span class="block text-label-sm text-light-on-surface-variant">Paused / Deactivated</span>
            <span class="text-title-lg tabular-nums">${paused} <span class="text-body-sm text-light-on-surface-muted font-normal">/ ${deact}</span></span>
          </div>
          <div class="rounded-md border border-light-outline-subtle bg-light-surface px-md py-sm">
            <span class="block text-label-sm text-light-on-surface-variant">State: Not set</span>
            <span class="text-title-lg tabular-nums">${notSet}</span>
          </div>
        </div>

        <!-- Charts + Split items / history -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-md items-start">
          <div class="lg:col-span-7 flex flex-col gap-md min-w-0">
            <div class="rounded-md border border-light-outline-subtle overflow-hidden">
              <div class="max-h-[380px] overflow-y-auto">
                <table class="w-full text-left border-collapse">
                  <thead class="sticky top-0 bg-light-surface-subtle border-b border-light-outline-subtle text-label-sm text-light-on-surface-variant">
                    <tr><th class="px-md py-xs">Item</th><th class="px-sm py-xs">Owner</th><th class="px-sm py-xs">Stage</th><th class="px-sm py-xs">Verification</th><th class="px-sm py-xs">State</th></tr>
                  </thead>
                  <tbody class="divide-y divide-light-outline-subtle text-body-sm">
                    ${list.length ? list.map((i) => {
                      const on = i.id === F.activeId;
                      return `<tr data-anitem="${esc(i.id)}" class="cursor-pointer transition-colors ${on ? 'bg-light-primary-container/60' : 'hover:bg-light-surface-subtle'}">
                        <td class="px-md py-sm"><p class="font-medium text-light-on-surface">${esc(i.title)}</p><p class="text-label-sm text-light-on-surface-muted">${esc(i.type || '')}${F.scope === 'all' && i._pkgName ? ' · ' + esc(i._pkgName) : (i.issuer ? ' · ' + esc(i.issuer) : '')}</p></td>
                        <td class="px-sm py-sm whitespace-nowrap text-light-on-surface-variant">${esc(i.owner || '—')}</td>
                        <td class="px-sm py-sm whitespace-nowrap text-light-on-surface-variant">${esc(i.stage ? (KS.state(i.stage) || { label: i.stage }).label : '—')}</td>
                        <td class="px-sm py-sm whitespace-nowrap">${KS.verifChip(i.verif)}</td>
                        <td class="px-sm py-sm whitespace-nowrap">${KS.verifChip(stateOf(i))}</td>
                      </tr>`;
                    }).join('') : '<tr><td colspan="5" class="px-md py-lg text-center text-light-on-surface-muted">No items match the current filters.</td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>
            ${owners.length && n ? card('Verification status by owner (filtered)', '', stackedRows(owners.map((o) => ({ label: o, v: count(list, (i) => i.owner === o && i.verif === 'Verified'), u: count(list, (i) => i.owner === o && i.verif !== 'Verified') })).filter((r) => r.v + r.u > 0))) : ''}
          </div>
          <div class="lg:col-span-5 min-w-0">${detailHtml}</div>
        </div>`;

      root.querySelectorAll('[data-anscope]').forEach((b) => b.addEventListener('click', () => { F.scope = b.dataset.anscope; paint(); }));
      const inp = root.querySelector('#anSearch');
      if (inp) {
        inp.addEventListener('input', (e) => {
          F.q = e.target.value;
          paint();
          const ni = root.querySelector('#anSearch');
          if (ni) { ni.focus(); ni.setSelectionRange(ni.value.length, ni.value.length); }
        });
      }
      root.querySelectorAll('[data-anf]').forEach((s) => s.addEventListener('change', (e) => { F[e.target.dataset.anf] = e.target.value; paint(); }));
      root.querySelector('[data-anclear]')?.addEventListener('click', () => { F.q = ''; F.stage = ''; F.owner = ''; F.verif = ''; F.state = ''; F.risk = ''; paint(); });
      root.querySelectorAll('[data-anitem]').forEach((tr) => tr.addEventListener('click', () => { F.activeId = tr.dataset.anitem; paint(); }));
    }
    paint();
  }

  /* ---------- Analyse workflow (single item steps & history) ---------- */
  function analyseWorkflow(pkg) {
    const pkgItems = (pkg.items || []).map((i) => Object.assign({}, i, { _pkgName: pkg.name }));
    const sysItems = systemItemsFor(pkg);
    if (!pkgItems.length && !sysItems.length) return KS.dialog({ title: 'Analyse workflow', confirm: null, size: 'max-w-md', body: `<p class="text-body-md text-light-on-surface-variant">${esc(pkg.name)} has no items yet.</p>` });
    const pre = pkg.selected && pkg.selected.length ? pkg.selected[0].id : (pkgItems[0] || sysItems[0]).id;
    let activeId = pre, q = '', scope = pkgItems.length ? 'pkg' : 'all';

    const box = KS.dialog({
      title: `Analyse workflow · ${pkg.name}`,
      confirm: null,
      cancel: 'Close',
      size: 'max-w-5xl',
      body: '<div id="wfAnRoot" class="flex flex-col gap-md"></div>',
    });
    if (!box) return;
    const root = box.querySelector('#wfAnRoot');

    function paint() {
      const items = scope === 'all' ? sysItems : pkgItems;
      const filt = items.filter((i) => !q || (i.title + ' ' + (i.owner || '') + ' ' + (i.type || '') + ' ' + (i._pkgName || '')).toLowerCase().includes(q.toLowerCase()));
      const active = items.find((i) => i.id === activeId) || filt[0] || items[0];
      const wf = workflowDetailsFor(active, pkg.runs);

      root.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-12 gap-md items-start">
          <!-- Left: pick a single item -->
          <div class="md:col-span-5 flex flex-col gap-sm">
            <div role="group" aria-label="Search scope" class="grid grid-cols-2 rounded-sm border border-light-outline-subtle overflow-hidden">
              <button type="button" data-wfscope="pkg" aria-pressed="${scope === 'pkg'}" class="px-sm py-xs text-label-sm text-center ${scope === 'pkg' ? 'bg-light-primary-container text-light-primary font-medium' : 'bg-light-surface text-light-on-surface-variant hover:bg-light-surface-subtle'}">Current package (${pkgItems.length})</button>
              <button type="button" data-wfscope="all" aria-pressed="${scope === 'all'}" class="px-sm py-xs text-label-sm text-center border-l border-light-outline-subtle ${scope === 'all' ? 'bg-light-primary-container text-light-primary font-medium' : 'bg-light-surface text-light-on-surface-variant hover:bg-light-surface-subtle'}">Entire system (${sysItems.length})</button>
            </div>
            <div class="relative">
              <span class="absolute left-sm top-1/2 -translate-y-1/2 text-light-on-surface-muted pointer-events-none">${icon('search', 18)}</span>
              <input id="wfAnSearch" type="search" value="${esc(q)}" placeholder="${scope === 'all' ? 'Search entire system…' : 'Filter package items…'}" class="w-full rounded-sm border border-light-outline-input bg-light-surface pl-xl pr-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">
            </div>
            <ul class="rounded-md border border-light-outline-subtle divide-y divide-light-outline-subtle max-h-[420px] overflow-y-auto">
              ${filt.map((i) => {
                const on = i.id === active.id;
                return `<li><button type="button" data-wfitem="${esc(i.id)}" class="w-full text-left px-md py-sm flex items-start justify-between gap-sm transition-colors ${on ? 'bg-light-primary-container text-light-primary' : 'hover:bg-light-surface-subtle text-light-on-surface'}">
                  <div class="min-w-0">
                    <p class="text-body-sm font-medium truncate">${esc(i.title)}</p>
                    <p class="text-label-sm ${on ? 'text-light-primary/80' : 'text-light-on-surface-muted'} truncate">${esc(i.owner || 'Unassigned')} · ${esc(scope === 'all' && i._pkgName ? i._pkgName : (i.stage ? (KS.state(i.stage) || { label: i.stage }).label : 'In process'))}</p>
                  </div>
                  ${on ? icon('chevron_right', 18) : ''}
                </button></li>`;
              }).join('') || '<li class="p-md text-body-sm text-light-on-surface-muted">No matching items.</li>'}
            </ul>
          </div>

          <!-- Right: steps & history for selected item -->
          <div class="md:col-span-7 flex flex-col gap-md">
            <div class="rounded-md border border-light-outline-subtle bg-light-surface p-md">
              <div class="flex items-start justify-between gap-md">
                <div class="min-w-0">
                  <p class="text-label-sm text-light-on-surface-muted uppercase tracking-wider">${esc(wf.wfName)}</p>
                  <h3 class="text-title-md text-light-on-surface mt-0.5">${esc(active.title)}</h3>
                  <p class="text-body-sm text-light-on-surface-variant">Owner: ${esc(active.owner || 'Unassigned')} · ${KS.verifChip(active.verif)} ${KS.verifChip(stateOf(active))}</p>
                </div>
                <span class="text-title-sm tabular-nums text-light-primary shrink-0">${wf.pct}%</span>
              </div>
              <div class="w-full h-2 rounded-full bg-light-surface-subtle overflow-hidden mt-sm">
                <div class="h-full bg-light-primary rounded-full" style="width:${wf.pct}%"></div>
              </div>
            </div>

            <div class="rounded-md border border-light-outline-subtle bg-light-surface p-md">
              <h4 class="text-title-sm text-light-on-surface mb-sm">Workflow steps</h4>
              <ol class="flex flex-col gap-sm">
                ${wf.steps.map((s, idx) => `<li class="flex items-start gap-sm">
                  <span class="mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-label-sm shrink-0 ${s.status === 'done' ? 'bg-light-success-container text-light-success' : s.status === 'current' ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-subtle text-light-on-surface-muted'}">
                    ${s.status === 'done' ? icon('check', 15) : idx + 1}
                  </span>
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between gap-sm">
                      <span class="text-body-sm ${s.status === 'current' ? 'font-semibold text-light-primary' : s.status === 'done' ? 'font-medium text-light-on-surface' : 'text-light-on-surface-muted'}">${esc(s.name)}</span>
                      <span class="text-label-sm text-light-on-surface-muted tabular-nums">${esc(s.when)} · ${esc(s.dur)}</span>
                    </div>
                    <p class="text-label-sm text-light-on-surface-variant">Assignee: ${esc(s.who)}${s.status === 'current' ? ' · <b class="text-light-primary">Current step</b>' : ''}</p>
                  </div>
                </li>`).join('')}
              </ol>
            </div>

            <div class="rounded-md border border-light-outline-subtle bg-light-surface p-md">
              <h4 class="text-title-sm text-light-on-surface mb-sm">Workflow history</h4>
              <ol class="flex flex-col gap-sm">
                ${wf.history.map((h) => `<li class="border-l-2 border-light-outline-subtle pl-sm text-body-sm">
                  <div class="flex items-center justify-between gap-sm"><span class="font-medium text-light-on-surface">${esc(h.event)}</span><span class="text-label-sm text-light-on-surface-muted tabular-nums">${esc(h.when)}</span></div>
                  <p class="text-label-sm text-light-on-surface-variant">${esc(h.by)} — ${esc(h.detail)}</p>
                </li>`).join('')}
              </ol>
            </div>
          </div>
        </div>`;

      const inp = root.querySelector('#wfAnSearch');
      if (inp) {
        inp.addEventListener('input', (e) => {
          q = e.target.value;
          paint();
          const ni = root.querySelector('#wfAnSearch');
          if (ni) { ni.focus(); ni.setSelectionRange(ni.value.length, ni.value.length); }
        });
      }
      root.querySelectorAll('[data-wfscope]').forEach((b) => b.addEventListener('click', () => { scope = b.dataset.wfscope; paint(); }));
      root.querySelectorAll('[data-wfitem]').forEach((b) => b.addEventListener('click', () => { activeId = b.dataset.wfitem; paint(); }));
    }
    paint();
  }

  /* ---------- Generate compliance certificate ---------- */
  function checks(items) {
    const bad = (f) => items.filter(f);
    return [
      ['Every item is verified', bad((i) => i.verif !== 'Verified'), (n) => `${plural(n, 'item is', 'items are')} Unverified`],
      ['No item is blocked, overdue or at risk', bad((i) => !!i.risk), (n) => `${plural(n, 'item is', 'items are')} blocked, overdue or at risk`],
      ['No item is paused or deactivated', bad((i) => ['Paused', 'Deactivated'].includes(i.state)), (n) => `${plural(n, 'item is', 'items are')} paused or deactivated`],
      ['Every item has an owner', bad((i) => !i.owner), (n) => `${plural(n, 'item has', 'items have')} no owner`],
    ].map(([label, fails, say]) => ({ label, fails, say, ok: !fails.length }));
  }
  function certificate(pkg) {
    const it = pkg.items;
    if (!it.length) return KS.toast('Add items to the package before generating a compliance certificate');
    const cs = checks(it), failed = cs.filter((c) => !c.ok), issued = KS.fmtDate(KS.TODAY), me = (window.KSO && window.KSO.ME) || 'Jennifer Park';
    const id = `CC-${KS.TODAY.replace(/-/g, '')}-${hash(pkg.id).toString(36).slice(0, 4).toUpperCase()}`, outcome = failed.length ? 'Issued with exceptions' : 'Compliant';
    const rows = cs.map((c) => `<li class="py-sm border-t border-light-outline-subtle first:border-t-0 flex items-start gap-sm">${icon(c.ok ? 'check_circle' : 'error', 20, c.ok ? 'text-light-success' : 'text-light-warning')}
        <div class="min-w-0"><p class="text-body-md">${esc(c.label)}</p>${c.ok ? '' : `<p class="text-body-sm text-light-on-warning-container">${esc(c.say(c.fails.length))}: ${esc(c.fails.slice(0, 3).map((i) => i.title).join(', '))}${c.fails.length > 3 ? ` and ${c.fails.length - 3} more` : ''}.</p>`}</div></li>`).join('');
    const kv = (k, v) => `<div class="flex justify-between gap-md text-body-sm py-xs"><dt class="text-light-on-surface-variant">${k}</dt><dd class="text-right">${v}</dd></div>`;
    KS.dialog({ title: 'Compliance certificate', size: 'max-w-lg', confirm: 'Download certificate', cancel: 'Close',
      body: `<div class="rounded-md border-2 ${failed.length ? 'border-light-warning' : 'border-light-success'} p-lg">
          <div class="flex items-start justify-between gap-md"><div class="flex items-center gap-sm">${icon('workspace_premium', 28, failed.length ? 'text-light-warning' : 'text-light-success')}<div><p class="text-title-md">Compliance certificate</p><p class="text-body-sm text-light-on-surface-variant">${esc(pkg.name)}</p></div></div>${chip(outcome, failed.length ? 'warning' : 'success')}</div>
          <dl class="mt-md border-t border-light-outline-subtle pt-sm">${kv('Certificate', `<span class="font-mono text-mono-sm">${id}</span>`)}${kv('Issued', esc(issued))}${kv('Issued by', esc(me))}${kv('Items covered', plural(it.length, 'item', 'items'))}${kv('Checks passed', `${cs.length - failed.length} of ${cs.length}`)}</dl></div>
        <h3 class="mt-md text-title-sm">Checks</h3><ul class="mt-xs">${rows}</ul>
        ${failed.length ? `<p class="mt-sm text-body-sm text-light-on-surface-variant">The certificate lists these as exceptions. Fix them and generate it again to be fully compliant.</p>` : ''}
        <p class="mt-sm text-body-sm text-light-on-surface-muted">Sample certificate from the Keystone prototype.</p>`,
      onConfirm: () => {
        const text = ['COMPLIANCE CERTIFICATE', '', `Package: ${pkg.name}`, `Certificate: ${id}`, `Issued: ${issued}`, `Issued by: ${me}`, `Outcome: ${outcome}`, `Items covered: ${it.length}`, '',
          ...cs.map((c) => `${c.ok ? '[pass]' : '[exception]'} ${c.label}${c.ok ? '' : ` (${c.say(c.fails.length)}: ${c.fails.map((i) => i.title).join('; ')})`}`), '', 'Sample data from the Keystone prototype.'].join('\n');
        try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = `${id}.txt`; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { /* download not available */ }
        KS.toast(`Compliance certificate ${id} generated${failed.length ? ` with ${plural(failed.length, 'exception', 'exceptions')}` : ''}`);
      } });
  }

  
  const TPLS = [
    { id: 't1', name: 'Disclosure: standard', ev: 'required', lib: 'Disclosure evidence' },
    { id: 't2', name: 'Fees and costs data', ev: 'optional', lib: 'Fees and costs evidence' },
    { id: 't3', name: 'Marketing material', ev: 'optional', lib: 'Marketing approvals' },
    { id: 't4', name: 'Reusable content: legal', ev: 'optional', lib: 'Disclosure evidence' },
    { id: 't5', name: 'Regulatory report', ev: 'required', lib: 'Regulatory reporting evidence' },
    { id: 't6', name: 'Quick attestation', ev: 'none', lib: 'None' },
  ];
  const LIBS = ['None', 'Disclosure evidence', 'Fees and costs evidence', 'Marketing approvals', 'Regulatory reporting evidence', 'Privacy and policy evidence'];
  function applyTemplate({ name, items, selected, onApply }) {
    const sel = selected || [];
    if (!items.length) return KS.toast('Add items to the package first');
    const hasSel = sel.length > 0;
    const opts = (list, val) => list.map((x) => `<option value="${KS.esc(x)}" ${x === val ? 'selected' : ''}>${KS.esc(x)}</option>`).join('');
    const IN = 'w-full rounded-sm border border-light-outline bg-light-surface px-md py-xs text-body-md text-light-on-surface focus:border-light-primary focus:ring-0';
    const box = KS.dialog({
      title: 'Run verifications',
      confirm: 'Run verifications',
      size: 'max-w-lg',
      body: `<div class="flex flex-col gap-md">
          <fieldset><legend class="text-label-md text-light-on-surface-variant mb-xs">Apply to</legend>
            <div class="flex flex-col gap-xs">
              <label class="flex items-center gap-sm text-body-md ${hasSel ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'}"><input type="radio" name="apScope" value="sel" ${hasSel ? 'checked' : 'disabled'} class="text-light-primary focus:ring-0"><span>Selected items (${sel.length})</span></label>
              <label class="flex items-center gap-sm text-body-md cursor-pointer"><input type="radio" name="apScope" value="all" ${hasSel ? '' : 'checked'} class="text-light-primary focus:ring-0"><span>All items in ${KS.esc(name)} (${items.length})</span></label>
            </div>
          </fieldset>
          <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Verification template</span>
            <select id="apTpl" class="${IN}">${TPLS.map((t) => `<option value="${t.id}">${KS.esc(t.name)}</option>`).join('')}</select></label>
          <div class="grid grid-cols-2 gap-md">
            <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Evidence</span>
              <select id="apEv" class="${IN}"><option value="required">Required to verify</option><option value="optional">Optional</option><option value="none">Not needed</option></select></label>
            <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Evidence library</span>
              <select id="apLib" class="${IN}">${opts(LIBS, TPLS[0].lib)}</select></label>
          </div>
          <div class="grid grid-cols-2 gap-md">
            <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Verifier</span>
              <select id="apWho" class="${IN}"><option value="Item owner">Item owner</option>${KS.owners.map((o) => `<option value="${KS.esc(o.name)}">${KS.esc(o.name)}</option>`).join('')}</select></label>
            <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Due date</span>
              <input id="apDue" type="date" value="${KS.addDays(KS.TODAY, 14)}" class="${IN}"></label>
          </div>
          <label class="flex items-center gap-sm text-body-md"><input id="apReset" type="checkbox" class="rounded-sm border-light-outline text-light-primary focus:ring-0">Reset items that are already verified</label>
        </div>`,
      onConfirm: (b) => {
        const t = TPLS.find((x) => x.id === b.querySelector('#apTpl').value) || TPLS[0];
        const reset = b.querySelector('#apReset').checked;
        const useAll = b.querySelector('input[name="apScope"]:checked')?.value === 'all';
        const targets = useAll ? items : sel;
        targets.forEach((d) => {
          d.template = t.name;
          if (reset || d.verify !== 'Verified') d.verify = 'Pending';
        });
        if (onApply) onApply(targets, t);
        KS.toast(`Applied “${t.name}” to ${targets.length} ${targets.length === 1 ? 'item' : 'items'}`);
      },
    });
    if (box) {
      box.querySelector('#apTpl').addEventListener('change', (e) => {
        const t = TPLS.find((x) => x.id === e.target.value); if (!t) return;
        box.querySelector('#apEv').value = t.ev; box.querySelector('#apLib').value = t.lib;
      });
    }
  }

  window.KSPackageReports = { analyse, analyseWorkflow, certificate, applyTemplate };
})();
