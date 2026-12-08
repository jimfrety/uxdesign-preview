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

  /* ---------- Analyse package ---------- */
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

  function analyse(pkg) {
    const it = pkg.items, n = it.length, ver = count(it, (i) => i.verif === 'Verified'), unv = n - ver, pct = n ? Math.round((ver / n) * 100) : 0;
    if (!n) return KS.dialog({ title: 'Package analysis', confirm: null, size: 'max-w-md', body: `<p class="text-body-md text-light-on-surface-variant">${esc(pkg.name)} has no items yet. Add items to see how they are verified.</p>` });

    const status = card('Verification status', `${plural(n, 'item', 'items')} in ${esc(pkg.name)}`,
      `<div class="flex items-center gap-lg">${ring([{ n: ver, color: C.Verified }, { n: unv, color: C.Unverified }], pct, `${pct}% of items are verified: ${ver} verified, ${unv} unverified`)}
        <ul class="flex-1 flex flex-col gap-sm">${legendItem(C.Verified, 'Verified', ver)}${legendItem(C.Unverified, 'Unverified', unv)}</ul></div>`);

    const states = [['Not set', C['Not set']], ['Paused', C.Paused], ['Deactivated', C.Deactivated]].map(([label, color]) => ({ label, color, n: count(it, (i) => stateOf(i) === label) }));
    const stateCard = card('Verification state', 'Paused and deactivated items are skipped by workflows and batches', plainBars(states));

    const stages = [...new Set(it.map((i) => i.stage).filter(Boolean))].sort((a, b) => KS.STATES.findIndex((s) => s.id === a) - KS.STATES.findIndex((s) => s.id === b));
    const stageCard = stages.length ? card('Verification status by process stage', 'Where verified and unverified items sit in the process',
      stackedRows(stages.map((s) => ({ label: (KS.state(s) || { label: s }).label, v: count(it, (i) => i.stage === s && i.verif === 'Verified'), u: count(it, (i) => i.stage === s && i.verif !== 'Verified') })))) : '';

    const owners = [...new Set(it.map((i) => i.owner))].sort();
    const ownerCard = card('Verification status by owner', 'Who has items still to verify',
      stackedRows(owners.map((o) => ({ label: o, v: count(it, (i) => i.owner === o && i.verif === 'Verified'), u: count(it, (i) => i.owner === o && i.verif !== 'Verified') }))));

    const risks = [['Blocked', RED], ['Overdue', RED], ['At risk', AMBER]].map(([label, color]) => ({ label, color, n: count(it, (i) => i.risk === label) }));
    const riskCard = risks.some((r) => r.n) ? card('Needs attention', 'Items that are blocked, overdue or at risk', plainBars(risks)) : '';

    const key = `<ul class="flex flex-wrap gap-x-lg gap-y-xs text-body-sm text-light-on-surface-variant" aria-label="Chart key"><li class="flex items-center gap-xs"><span class="w-2.5 h-2.5 rounded-full" style="background:${C.Verified}"></span>Verified</li><li class="flex items-center gap-xs"><span class="w-2.5 h-2.5 rounded-full" style="background:${C.Unverified}"></span>Unverified</li></ul>`;
    KS.dialog({ title: `Package analysis: ${pkg.name}`, confirm: null, size: 'max-w-3xl',
      body: `<div class="grid grid-cols-1 md:grid-cols-2 gap-md">${status}${stateCard}${stageCard ? `<div class="md:col-span-2">${stageCard}</div>` : ''}<div class="${riskCard ? '' : 'md:col-span-2'}">${ownerCard}</div>${riskCard}</div><div class="mt-md">${key}</div>` });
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
    const targets = selected && selected.length ? selected : items;
    if (!targets.length) return KS.toast('Add items to the package first');
    const scope = selected && selected.length ? `${selected.length} selected ${selected.length === 1 ? 'item' : 'items'}` : `all ${items.length} ${items.length === 1 ? 'item' : 'items'} in ${name}`;
    const opts = (list, val) => list.map((x) => `<option value="${KS.esc(x)}" ${x === val ? 'selected' : ''}>${KS.esc(x)}</option>`).join('');
    const IN = 'w-full rounded-sm border border-light-outline bg-light-surface px-md py-xs text-body-md text-light-on-surface focus:border-light-primary focus:ring-0';
    const box = KS.dialog({
      title: 'Apply verification template',
      confirm: `Apply to ${targets.length} ${targets.length === 1 ? 'item' : 'items'}`,
      size: 'max-w-lg',
      body: `<p class="text-body-md mb-md">Applies a verification template to <b>${KS.esc(scope)}</b>.</p>
        <div class="flex flex-col gap-md">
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

  window.KSPackageReports = { analyse, certificate, applyTemplate };
})();
