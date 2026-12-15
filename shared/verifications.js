/* Dashboard widget: Verifications
   Verification items that need this person to act, plus a one-line view of verification across their packages.
   Needs attention means one of:
     request    someone asked you to verify it
     failed     a verification check failed on content you own
     reset      a change to content it uses reset its verification (for example shared content)
     unverified content you own has never been verified, or is not set
     renewal    verification is about to run out
   Verifications are tied to owners: you see what you own, or what was asked of you. */
(function () {
  'use strict';
  const KS = window.KS, { esc, chip, icon } = KS;

  const KINDS = {
    request: { label: 'Requested', chip: 'info', act: 'Verify', icon: 'how_to_reg' },
    failed: { label: 'Failed', chip: 'error', act: 'Review', icon: 'error' },
    reset: { label: 'Reset by a change', chip: 'warning', act: 'Re-verify', icon: 'restart_alt' },
    unverified: { label: 'Unverified', chip: 'warning', act: 'Verify', icon: 'gpp_maybe' },
    renewal: { label: 'Renewal due', chip: 'neutral', act: 'Re-verify', icon: 'event_repeat' },
  };
  const SEED = [
    { id: 'v1', kind: 'failed', title: 'Growth Fund: TMD', where: 'Disclosure roll: Q2 2026', why: 'Failed 2 of 14 checks: the fee in the text does not match the fee data, and the distribution date is missing.', due: '2026-12-02', checks: ['Management fee in text is 0.85% but fee data says 0.90%', 'Distribution frequency has no value for this variant'] },
    { id: 'v2', kind: 'request', title: 'Income Fund: PDS', where: 'Disclosure roll: Q2 2026', why: 'Priya Nair asked you to verify it.', due: '2026-12-05', by: 'Priya Nair' },
    { id: 'v3', kind: 'reset', title: 'Balanced Fund: Short Form PDS', where: 'Disclosure roll: Q2 2026', why: 'Reset on 1 Dec because shared content Fund Overview changed.', due: null, item: 'overview' },
    { id: 'v4', kind: 'request', title: 'Conservative Fund: PDS', where: 'Disclosure roll: Q2 2026', why: 'Michael Torres asked you to verify it.', due: '2026-12-09', by: 'Michael Torres' },
    { id: 'v5', kind: 'unverified', title: 'Growth Fund: Short Form PDS', where: 'Disclosure roll: Q2 2026', why: 'You own it and it has not been verified.', due: null },
    { id: 'v6', kind: 'renewal', title: 'Sustainable Fund: PDS', where: 'Disclosure roll: Q2 2026', why: 'Verification runs out on 10 Dec.', due: '2026-12-10' },
  ];
  let CFG = { key: 'verifs', compact: false, slim: false, onOpen: null };
  const st = { kind: 'all', showAll: false, done: new Set() };
  const open = () => SEED.filter((v) => !st.done.has(v.id));
  const days = (iso) => Math.round((Date.parse(iso) - Date.parse(KS.TODAY)) / 86400000);
  const sorted = (l) => l.slice().sort((a, b) => (a.due ? days(a.due) : 9999) - (b.due ? days(b.due) : 9999));

  function due(v) {
    if (!v.due) return '';
    const d = days(v.due);
    if (d < 0) return `<span class="text-light-error font-semibold">Overdue by ${-d} ${d === -1 ? 'day' : 'days'}</span>`;
    if (d === 0) return '<span class="text-light-on-warning-container font-semibold">Due today</span>';
    if (d <= 7) return `<span class="text-light-on-warning-container">Due in ${d} ${d === 1 ? 'day' : 'days'}</span>`;
    return `<span class="text-light-on-surface-variant">Due ${esc(KS.fmtDate(v.due, true))}</span>`;
  }

  /* Overall verification across the signed-in person's packages, as one bar */
  function summary() {
    const docs = KS.pkgs.load().flatMap((p) => p.docs), total = docs.length || 1;
    const order = ['Verified', 'Unverified'];
    const parts = order.map((k) => ({ k, n: docs.filter((d) => d.verif === k).length, c: KS.VERIF_COLORS[k] }));
    const pct = Math.round((parts[0].n / total) * 100);
    return `<div class="px-lg pb-sm" role="img" aria-label="${pct}% of ${docs.length} items verified: ${parts.filter((p) => p.n).map((p) => `${p.n} ${p.k.toLowerCase()}`).join(', ')}">
      <div class="flex items-baseline justify-between text-body-sm mb-xs"><span><b class="tabular-nums">${pct}%</b> of your ${docs.length} package items are verified</span></div>
      <div class="flex h-2 rounded-full overflow-hidden bg-light-surface-subtle">${parts.filter((p) => p.n).map((p) => `<span style="width:${(p.n / total) * 100}%;background:${p.c}" title="${p.n} ${p.k.toLowerCase()}"></span>`).join('')}</div></div>`;
  }

  function render(el) {
    const all = sorted(open()), LIMIT = 4;
    const list = all.filter((v) => st.kind === 'all' || v.kind === st.kind), shown = st.showAll ? list : list.slice(0, LIMIT);
    const overdue = all.filter((v) => v.due && days(v.due) < 0).length;
    const chips = overdue ? `<div>${chip(`${overdue} overdue`, 'error')}</div>` : '';
    const docs = KS.pkgs.load().flatMap((p) => p.docs), pct = docs.length ? Math.round((docs.filter((d) => d.verif === 'Verified').length / docs.length) * 100) : 0;
    const verified = docs.filter((d) => d.verif === 'Verified').length;
    const DOT = { request: KS.COLORS.info, failed: KS.COLORS.error, reset: KS.COLORS.warning, unverified: KS.COLORS.slate, renewal: KS.COLORS.neutral };
    const kinds = Object.entries(KINDS).map(([k, d]) => ({ k, d, n: all.filter((v) => v.kind === k).length })).filter((x) => x.n);
    const stateCounts = ['Paused', 'Deactivated', 'Not set'].map((s) => ({
      s, n: docs.filter((d) => (d.state || 'Not set') === s).length, c: KS.VERIF_COLORS[s] || '#9E9E9E',
    }));
    const stateStrip = `<div class="pt-sm border-t border-light-outline-subtle flex flex-wrap items-center justify-between gap-xs text-label-sm">
      <span class="text-light-on-surface-muted">Verification state</span>
      <div class="flex flex-wrap items-center gap-sm">${stateCounts.map((x) => `<span class="inline-flex items-center gap-1 text-light-on-surface-variant"><span class="w-2 h-2 rounded-full" style="background:${x.c}"></span>${x.s} <b class="tabular-nums text-light-on-surface">${x.n}</b></span>`).join('')}</div>
    </div>`;
    /* A ring with the percentage, and a legend of what is outstanding. Each legend row opens the details at that kind. */
    const glance = all.length ? `<div class="flex flex-col gap-md"><div class="flex items-center gap-lg">
        ${KS.gauge({ size: CFG.slim ? 'w-16 h-16' : 'w-20 h-20', pct, color: KS.COLORS.success, label: 'verified' })}
        <div class="flex-1 min-w-0">
          ${CFG.compact ? `<p class="text-body-sm text-light-on-surface-variant mb-xs">${verified} of ${docs.length} package items are verified. ${all.length} need you.</p>
          <div class="flex flex-wrap gap-xs">${kinds.map((x) => `<button type="button" data-vf-sum="${x.k}" class="inline-flex items-center gap-xs px-sm py-xs rounded-full border border-light-outline-subtle text-label-sm hover:bg-light-surface-subtle"><b class="tabular-nums">${x.n}</b> ${esc(x.d.label)}</button>`).join('')}</div>`
          : `<ul class="flex flex-col gap-xs">${kinds.map((x) => `<li><button type="button" data-vf-sum="${x.k}" class="w-full flex items-center justify-between gap-sm text-body-sm rounded-sm hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"><span class="flex items-center gap-xs text-light-on-surface-variant"><span class="w-2 h-2 rounded-full shrink-0" style="background:${DOT[x.k]}" aria-hidden="true"></span>${esc(x.d.label)}</span><span class="font-mono text-mono-sm text-light-on-surface tabular-nums">${x.n}</span></button></li>`).join('')}</ul>`}</div></div>${stateStrip}</div>` : '';
    const card = (body, footer) => KS.widgetCard({ key: CFG.key, title: 'My Verifications', icon: 'verified_user', iconCls: 'text-light-primary', badge: all.length, chips, meta: CFG.compact ? '' : `${verified} of ${docs.length} verified`, summary: glance, body, footer, slim: CFG.slim, href: 'verifications.html#mine', hrefLabel: 'My Verifications' });
    if (!all.length) { el.innerHTML = card(`${summary()}<div class="px-lg pb-lg flex items-center gap-sm text-body-md text-light-on-surface-variant">${icon('check_circle', 20, 'text-light-success')}No verifications need you.</div>`); return; }

    const kindCount = (k) => all.filter((v) => v.kind === k).length;
    const fbtn = (k, l, n) => `<button type="button" data-vf-kind="${k}" aria-pressed="${st.kind === k}" class="inline-flex items-center gap-xs px-sm py-xs rounded-full text-label-sm border ${st.kind === k ? 'bg-light-primary-container text-light-primary border-light-primary' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'}">${l} <span class="tabular-nums">${n}</span></button>`;
    const rows = shown.map((v) => {
      const k = KINDS[v.kind];
      return `<li class="py-sm px-lg" data-vf="${v.id}">
        <div class="flex items-start gap-sm">
          <span class="shrink-0 mt-0.5 text-light-on-surface-variant">${icon(k.icon, 18)}</span>
          <div class="flex-1 min-w-0">
            <div class="flex flex-wrap items-center gap-xs"><p class="text-title-sm">${esc(v.title)}</p>${chip(k.label, k.chip)}</div>
            <p class="text-body-sm text-light-on-surface-muted truncate" title="${esc(v.where)}">${esc(v.where)}</p>
            <p class="text-body-sm text-light-on-surface-variant mt-xs">${esc(v.why)}</p>
            <div class="mt-xs flex items-center justify-between gap-sm">
              <span class="text-body-sm">${due(v)}</span>
              <span class="flex items-center gap-xs">
                <button type="button" data-vf-open="${v.id}" class="px-md py-0.5 rounded-sm border border-light-outline-subtle text-label-md text-light-primary hover:bg-light-primary-container">Open</button>
                <button type="button" data-vf-act="${v.id}" class="px-md py-0.5 rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${k.act}</button></span></div>
          </div></div></li>`;
    }).join('');
    el.innerHTML = card(`${summary()}
      <div class="px-lg py-sm flex flex-wrap items-center gap-xs border-y border-light-outline-subtle">${fbtn('all', 'All', all.length)}${Object.entries(KINDS).filter(([k]) => kindCount(k)).map(([k, d]) => fbtn(k, d.label, kindCount(k))).join('')}</div>
      <ul class="divide-y divide-light-outline-subtle" aria-live="polite">${rows || '<li class="px-lg py-lg text-body-md text-light-on-surface-variant">Nothing here.</li>'}</ul>`,
      list.length > LIMIT ? `<footer class="mt-auto px-lg py-sm border-t border-light-outline-subtle flex justify-end"><button type="button" data-vf="more" class="text-label-md text-light-primary hover:underline">${st.showAll ? 'Show fewer' : `Show all ${list.length}`}</button></footer>` : '');
  }

  function act(el, v) {
    const finish = (msg) => { st.done.add(v.id); render(el); KS.toast(msg, { action: { label: 'Undo', onClick: () => { st.done.delete(v.id); render(el); } } }); };
    if (v.kind === 'failed') {
      KS.dialog({
        title: `Failed checks: ${v.title}`, confirm: 'Open item', size: 'max-w-lg',
        body: `<p class="text-body-md mb-md">${v.checks.length} checks failed. Fix the content or the data, then verify again.</p>
          <ul class="flex flex-col gap-sm">${v.checks.map((c) => `<li class="flex items-start gap-sm rounded-md bg-light-error-container text-light-on-error-container p-sm text-body-sm">${icon('error', 16)}<span>${esc(c)}</span></li>`).join('')}</ul>`,
        onConfirm: () => open_(v),
      });
      return;
    }
    KS.dialog({
      title: `${KINDS[v.kind].act}: ${v.title}`, confirm: 'Mark as verified',
      body: `<p class="text-body-md mb-md">${esc(v.why)}</p>
        <div class="rounded-md border border-light-outline-subtle bg-light-surface-subtle p-md text-body-sm"><p class="text-label-md text-light-on-surface-variant mb-xs">Recorded in the audit trail</p>
          <p>Verified by ${esc(KSO_ME())}, 3 Dec 2026. Verification stays in force until the content changes.</p></div>`,
      onConfirm: () => finish(`${v.title} is verified`),
    });
  }
  const KSO_ME = () => (window.KSO ? window.KSO.ME : 'You');
  function open_(v) {
    if (CFG.onOpen && CFG.onOpen(v) !== false) return;
    if (v.item) location.href = `editor.html?item=${v.item}`;
    else KS.toast(`${v.title} is not part of this prototype's sample content`);
  }

  KS.verifications = {
    count: () => open().length,
    mount(el, opts) {
      CFG = Object.assign({ key: 'verifs', compact: false, slim: false, onOpen: null }, opts || {});
      render(el); KS.widgetBind(el, CFG.key, render);
      el.addEventListener('click', (e) => {
        const q = (s) => e.target.closest(s); let b;
        if ((b = q('[data-vf-sum]'))) { st.kind = b.dataset.vfSum; st.showAll = false; KS.widgetState(CFG.key).set(true); render(el); }
        else if ((b = q('[data-vf-kind]'))) { st.kind = b.dataset.vfKind; st.showAll = false; render(el); }
        else if (q('[data-vf="more"]')) { st.showAll = !st.showAll; render(el); }
        else if ((b = q('[data-vf-act]'))) act(el, SEED.find((x) => x.id === b.dataset.vfAct));
        else if ((b = q('[data-vf-open]'))) open_(SEED.find((x) => x.id === b.dataset.vfOpen));
      });
    },
  };
})();
