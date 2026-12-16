/* Verifications screens (window.KSVerify.mount):
     #mine           My verifications       everyone. A queue made to be cleared quickly.
     #item[/id]      Verification by item   administrators. Find any item and see where its verification stands.
     #templates[/id] Verification templates administrators. Define the checks and the rules.
     #apply[/id]     Apply a template       administrators. Put a template on many items at once.
   Data and rules are in verify-data.js. Everything is sample data. */
(function () {
  'use strict';
  const KS = window.KS, V = window.KSV, { esc, icon, chip, avatar } = KS;
  const n = (x) => Number(x).toLocaleString('en-AU');
  const plural = (k, one, many) => `${n(k)} ${k === 1 ? one : many}`;
  const $ = (id) => document.getElementById(id);
  const cb = (on) => icon(on ? 'check_box' : 'check_box_outline_blank', 20, on ? 'text-light-primary' : 'text-light-on-surface-variant');
  const IN = 'rounded-sm border border-light-outline bg-light-surface px-md py-xs text-body-md text-light-on-surface focus:border-light-primary focus:ring-0';
  const BTN = 'inline-flex items-center justify-center gap-xs px-md py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface hover:bg-light-surface-subtle';
  const PRIMARY = 'inline-flex items-center justify-center gap-xs px-lg py-sm rounded-sm bg-light-primary text-light-on-primary text-label-lg hover:bg-light-primary-hover';
  const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary';
  const kbd = (k) => `<kbd class="ml-xs px-xs rounded-sm border border-white/40 text-label-sm font-mono">${k}</kbd>`;
  const dueHtml = (iso) => {
    if (!iso) return '<span class="text-light-on-surface-muted">No due date</span>';
    const d = V.days(iso);
    if (d < 0) return `<span class="text-light-error font-semibold">${-d}d overdue</span>`;
    if (d === 0) return '<span class="text-light-on-warning-container font-semibold">Today</span>';
    if (d <= 7) return `<span class="text-light-on-warning-container">In ${d}d</span>`;
    return `<span class="text-light-on-surface-variant">${KS.fmtDate(iso, true)}</span>`;
  };
  const rChip = (r) => { const k = V.REASONS[r]; return chip(k.label, k.chip); };
  const statusOf = (it) => (it.state !== 'Not set' ? it.state : it.status === 'Verified' ? 'Verified' : it.failed.length ? 'Failed' : 'Unverified');
  const sChip = (it) => { const s = statusOf(it); return `<span role="button" tabindex="0" data-btok="${s}" title="Filter by ${s}" class="inline-flex cursor-pointer hover:opacity-80">${chip(s, { Verified: 'success', Unverified: 'warning', Failed: 'error', Paused: 'paused', Deactivated: 'neutral' }[s])}</span>`; };
  const tplName = (id) => (id ? V.T(id).name : 'No template');
  const opts = (list, val, first) => (first ? `<option value="">${esc(first)}</option>` : '') + list.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
  const field = (label, body) => `<label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">${esc(label)}</span>${body}</label>`;

  /* ---------- A list that only draws the rows on screen, so thousands of rows stay fast ---------- */
  function VList(host, { rowH, row, label }) {
    host.setAttribute('role', 'listbox'); host.setAttribute('aria-label', label); host.tabIndex = 0;
    host.innerHTML = '<div data-sp class="relative"><div data-body class="absolute inset-x-0 top-0"></div></div>';
    const sp = host.firstElementChild, body = sp.firstElementChild; let list = [], raf = 0;
    const paint = () => {
      const top = host.scrollTop, h = host.clientHeight || 600, a = Math.max(0, Math.floor(top / rowH) - 6), b = Math.min(list.length, Math.ceil((top + h) / rowH) + 6);
      sp.style.height = list.length * rowH + 'px'; body.style.transform = `translateY(${a * rowH}px)`;
      body.innerHTML = list.slice(a, b).map((r, i) => row(r, a + i)).join('');
    };
    host.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); });
    const onResize = () => paint(); window.addEventListener('resize', onResize);
    return { set: (l) => { list = l; }, get: () => list, paint,
      ensure(i) { const t = i * rowH; if (t < host.scrollTop) host.scrollTop = t; else if (t + rowH > host.scrollTop + host.clientHeight) host.scrollTop = t + rowH - host.clientHeight; },
      top() { host.scrollTop = 0; }, destroy() { window.removeEventListener('resize', onResize); } };
  }


  /* =================================================================== Evidence =================================================================== */
  /* Evidence is one section wherever an item is shown: what is attached, what is suggested, and three ways to add more.
     Adding a file puts it in the item's library and attaches it in the same step. */
  const dismissed = new Set();
  const evSize = (k) => (k >= 1000 ? (k / 1000).toFixed(1) + ' MB' : k + ' KB');
  const evSub = (e, extra = '') => `${esc(e.type)} · ${KS.fmtDate(e.added, true)}${e.size ? ' · ' + evSize(e.size) : ''}${extra}`;
  const evRow = (e, sub, btns) => `<li class="flex items-center gap-sm py-xs"><span class="shrink-0">${icon(V.EVICON[e.type], 18, 'text-light-on-surface-variant')}</span><span class="flex-1 min-w-0"><span class="block text-body-md truncate" title="${esc(e.title)}">${esc(e.title)}</span><span class="block text-body-sm text-light-on-surface-muted truncate">${sub}</span></span>${btns}</li>`;
  const smallBtn = 'px-sm py-0.5 rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface hover:bg-light-surface-subtle';

  /* Prototype AI assessment of item content against attached evidence items */
  const aiMode = new Map(); /* itemId -> 'pass' | 'fail' (optional override for prototyping both scenarios) */
  function aiAssessEvidence(it) {
    const att = (it.evidence || []).map((a) => ({ meta: a, ev: V.E(a.id) })).filter((x) => x.ev);
    if (!att.length) return null;
    const hash = (s) => [...String(s)].reduce((h, c) => ((h * 31 + c.charCodeAt(0)) | 0), 7);
    const override = aiMode.get(it.id);
    const hasFailedCheck = (it.failed && it.failed.length > 0);
    const forceFail = override === 'fail';
    const forcePass = override === 'pass';
    const perEvidence = att.map(({ meta, ev }, idx) => {
      const h = Math.abs(hash(it.id + '|' + ev.id));
      const stale = !!meta.carried && it.reason === 'reset';
      const autoMismatch = (hasFailedCheck && idx === 0) || (!hasFailedCheck && stale) || (!hasFailedCheck && !stale && idx === 0 && (h % 3 === 0));
      const mismatch = forcePass ? false : (forceFail ? idx === 0 : autoMismatch);
      const pass = !mismatch;
      const conf = pass ? 89 + (h % 10) : 76 + (h % 13);
      const finding = pass
        ? `Key figures, dates, and terminology in “${it.title}” align with ${ev.title}.`
        : stale && !forceFail
          ? `“${ev.title}” was carried over from an earlier verification and does not reflect the latest content changes.`
          : `Discrepancy detected between “${it.title}” and “${ev.title}”: fee/date figures in the draft do not match the source document.`;
      const detail = pass
        ? `Cross-checked ${ev.type.toLowerCase()} metadata and extracted statements against the current draft. No material contradictions found.`
        : stale && !forceFail
          ? `Content was modified after ${KS.fmtDate(ev.added, true)}. Attach an updated version of this evidence or confirm the change is editorial only.`
          : `Draft states an updated rate/effective date that is not supported by ${ev.title} (added ${KS.fmtDate(ev.added, true)}). Review the highlighted discrepancy or attach updated evidence.`;
      return { ev, carried: !!meta.carried, pass, conf, finding, detail };
    });
    const failedEv = perEvidence.filter((x) => !x.pass);
    const pass = failedEv.length === 0;
    const checks = [
      { name: 'Figures & dates corroborated', pass: pass || (!forceFail && !hasFailedCheck && perEvidence.some((x) => !x.pass && x.carried)), note: pass ? 'All numeric values and effective dates in the content match the attached evidence.' : 'One or more numeric or date statements in the draft conflict with the attached evidence.' },
      { name: 'Evidence currency & scope', pass: pass || (!perEvidence.some((x) => !x.pass && x.carried) && !forceFail), note: pass ? `Attached evidence (${att.length} ${att.length === 1 ? 'item' : 'items'}) is current for ${it.pkg}.` : 'Attached evidence predates or does not cover the latest revision of this content.' },
      { name: 'Regulatory wording alignment', pass: true, note: 'Required disclosure phrasing is consistent with the supporting documentation.' },
    ];
    const passedChecks = checks.filter((c) => c.pass).length;
    const summary = pass
      ? `All ${checks.length} checks passed across ${plural(att.length, 'evidence item', 'evidence items')}.`
      : `${passedChecks} of ${checks.length} checks passed · ${plural(failedEv.length, 'discrepancy', 'discrepancies')} found.`;
    return { pass, summary, checks, perEvidence, conf: Math.round(perEvidence.reduce((s, x) => s + x.conf, 0) / perEvidence.length) };
  }
  function openAiEvidenceDialog(it, after) {
    const renderBody = () => {
      const res = aiAssessEvidence(it);
      if (!res) return '';
      const bannerCls = res.pass ? 'bg-light-success-container text-light-on-success-container border-light-success/30' : 'bg-light-error-container text-light-on-error-container border-light-error/30';
      return `<div class="flex flex-col gap-md">
        <div class="rounded-md border p-md flex items-start gap-sm ${bannerCls}">
          ${icon(res.pass ? 'check_circle' : 'error', 22, 'shrink-0 mt-0.5')}
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-sm flex-wrap"><span class="text-title-sm font-semibold">AI assessment: ${res.pass ? 'Pass' : 'Fail'}</span>${chip(`${res.conf}% confidence`, res.pass ? 'success' : 'error')}
              <span class="ml-auto inline-flex rounded-sm border border-light-outline-subtle bg-light-surface p-0.5 text-label-sm">
                <button type="button" data-ai-sim="pass" class="px-sm py-0.5 rounded-sm ${res.pass ? 'bg-light-success-container text-light-on-success-container font-semibold' : 'text-light-on-surface-variant hover:bg-light-surface-subtle'}">Pass</button>
                <button type="button" data-ai-sim="fail" class="px-sm py-0.5 rounded-sm ${!res.pass ? 'bg-light-error-container text-light-on-error-container font-semibold' : 'text-light-on-surface-variant hover:bg-light-surface-subtle'}">Fail</button>
              </span>
            </div>
            <p class="text-body-md mt-xs">${esc(res.summary)}</p>
          </div>
        </div>
        <section aria-label="Assessment checks">
          <h4 class="text-label-lg text-light-on-surface-variant uppercase tracking-wider mb-xs">Content checks</h4>
          <ul class="border border-light-outline-subtle rounded-sm divide-y divide-light-outline-subtle">
            ${res.checks.map((c) => `<li class="flex items-start gap-sm px-md py-sm">${icon(c.pass ? 'check_circle' : 'cancel', 18, c.pass ? 'text-light-success shrink-0 mt-0.5' : 'text-light-error shrink-0 mt-0.5')}<div class="flex-1 min-w-0"><p class="text-body-md font-medium">${esc(c.name)}</p><p class="text-body-sm text-light-on-surface-variant">${esc(c.note)}</p></div>${chip(c.pass ? 'Pass' : 'Fail', c.pass ? 'success' : 'error')}</li>`).join('')}
          </ul>
        </section>
        <section aria-label="Evidence comparison">
          <h4 class="text-label-lg text-light-on-surface-variant uppercase tracking-wider mb-xs">Assessed evidence (${res.perEvidence.length})</h4>
          <ul class="flex flex-col gap-sm">
            ${res.perEvidence.map((x) => `<li class="rounded-sm border ${x.pass ? 'border-light-outline-subtle' : 'border-light-error/50 bg-light-error-container/20'} p-sm bg-light-surface">
              <div class="flex items-center gap-sm">${icon(V.EVICON[x.ev.type], 18, 'text-light-on-surface-variant shrink-0')}<span class="text-body-md font-semibold flex-1 min-w-0 truncate">${esc(x.ev.title)}</span>${chip(x.pass ? 'Pass' : 'Fail', x.pass ? 'success' : 'error')}</div>
              <p class="text-body-sm text-light-on-surface mt-xs">${esc(x.finding)}</p>
              <p class="text-body-sm text-light-on-surface-variant mt-xs">${esc(x.detail)}</p>
            </li>`).join('')}
          </ul>
        </section>
        <p class="text-body-sm text-light-on-surface-muted flex items-center gap-xs">${icon('auto_awesome', 14)}Prototype AI assessment — switch Pass/Fail above to preview both scenarios.</p>
      </div>`;
    };
    const box = KS.dialog({ title: `AI evidence assessment · ${it.title}`, confirm: null, size: 'max-w-2xl', body: `<div id="aiDlgRoot">${renderBody()}</div>` });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ai-sim]');
      if (!b) return;
      aiMode.set(it.id, b.dataset.aiSim);
      box.querySelector('#aiDlgRoot').innerHTML = renderBody();
      if (after) after();
    });
  }
  function evidenceHtml(it, suggestions = true, links = true) {
    const att = it.evidence, miss = V.needsEvidence(it), lib = V.libName(it.lib);
    if (it.evReq === 'none' && !att.length) return `<section aria-label="Evidence" data-drop><h3 class="text-title-sm">Evidence</h3><p class="text-body-md text-light-on-surface-variant mt-xs">Not needed for this template. <button type="button" data-ev="lib" class="text-light-primary hover:underline">Add anyway</button></p></section>`;
    const sug = suggestions ? V.suggest(it, att.length ? 2 : 3, dismissed) : [];
    const rm = (e) => `<button type="button" data-ev="rm" data-evid="${e.id}" aria-label="Remove ${esc(e.title)}" title="Remove" class="p-xs rounded-sm text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('close', 16)}</button>`;
    const ai = att.length ? aiAssessEvidence(it) : null;
    const aiByEv = new Map(ai ? ai.perEvidence.map((x) => [x.ev.id, x]) : []);
    const aiToken = (e) => {
      const r = aiByEv.get(e.id);
      if (!r) return '';
      const cls = r.pass ? 'bg-light-success-container text-light-on-success-container hover:opacity-85' : 'bg-light-error-container text-light-on-error-container hover:opacity-85';
      return `<button type="button" data-ev="ai-detail" title="AI evidence check: ${r.pass ? 'Pass' : 'Fail'} — click to explore details" class="shrink-0 inline-flex items-center gap-0.5 px-sm py-0.5 rounded-full text-label-sm font-medium cursor-pointer ${cls} ${FOCUS}">${icon('auto_awesome', 13)}${r.pass ? 'Pass' : 'Fail'}</button>`;
    };
    return `<section aria-label="Evidence" data-drop class="rounded-sm ${miss ? 'bg-light-warning-container p-md' : ''}">
      <div class="flex items-center justify-between gap-sm"><h3 class="text-title-sm">Evidence <span class="font-normal text-body-sm text-light-on-surface-variant">${esc(lib)}</span></h3>
        ${it.evReq === 'required' ? chip(miss ? 'Required' : 'Required: attached', miss ? 'warning' : 'success') : chip('Optional', 'neutral')}</div>
      ${att.length ? `<ul class="mt-xs">${att.map((a) => { const e = V.E(a.id); return evRow(e, evSub(e, a.carried ? ' · Carried over from last time' : ''), aiToken(e) + rm(e)); }).join('')}</ul>` : miss ? '<p class="text-body-md mt-xs">Attach at least one piece of evidence to verify this item.</p>' : ''}
      ${sug.length ? `<div class="mt-xs"><p class="text-label-md text-light-on-surface-variant flex items-center gap-xs">${icon('auto_awesome', 14)}Suggested<span class="font-normal text-light-on-surface-muted">(prototype)</span></p><ul>${sug.map((x) => evRow(x.ev, esc(x.why), `<button type="button" data-ev="sug" data-evid="${x.ev.id}" class="px-sm py-0.5 rounded-sm border border-light-primary text-label-md text-light-primary hover:bg-light-primary-container">Attach</button><button type="button" data-ev="no" data-evid="${x.ev.id}" aria-label="Not relevant" title="Not relevant" class="p-xs rounded-sm text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('close', 16)}</button>`)).join('')}</ul></div>` : ''}
      <div class="mt-sm flex flex-wrap items-center gap-sm rounded-sm border border-dashed border-light-outline bg-light-surface p-sm"><span class="text-body-sm text-light-on-surface-muted">Drop files here or</span>
        <button type="button" data-ev="up" class="${smallBtn} inline-flex items-center gap-xs">${icon('upload', 16)}Upload</button>
        <button type="button" data-ev="lib" class="${smallBtn} inline-flex items-center gap-xs">${icon('library_books', 16)}From library</button>
        ${links ? `<button type="button" data-ev="link" class="${smallBtn} inline-flex items-center gap-xs">${icon('add_link', 16)}Link or note</button>` : ''}</div></section>`;
  }
  const kindOfFile = (name) => (/\.(eml|msg)$/i.test(name) ? 'Email' : /\.(xlsx?|csv)$/i.test(name) ? 'Spreadsheet' : 'File');
  const libOf = (ids) => V.byId.get(ids[0]).lib || V.LIBS[0].id;
  function attached(ids, r, what, after, made = []) {
    after();
    KS.toast(`${what}${ids.length > 1 ? ` on ${plural(ids.length, 'item', 'items')}` : ''}`, { action: { label: 'Undo', onClick: () => { r.undo(); made.forEach((e) => { const i = V.EVIDENCE.indexOf(e); if (i >= 0) V.EVIDENCE.splice(i, 1); }); after(); } } });
  }
  function addFiles(ids, files, after) {
    if (!files.length) return;
    const lib = libOf(ids), made = files.map((f) => V.addEvidence({ title: f.name, type: kindOfFile(f.name), lib, size: Math.max(1, Math.round(f.size / 1024)) }));
    attached(ids, V.attach(ids, made.map((e) => e.id)), `Added ${plural(made.length, 'file', 'files')} to ${V.libName(lib)} and attached ${made.length === 1 ? 'it' : 'them'}`, after, made);
  }
  function evUpload(ids, after) { const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.addEventListener('change', () => addFiles(ids, [...inp.files], after)); inp.click(); }
  function evLink(ids, after) {
    KS.dialog({ title: 'Add a link or note', confirm: 'Add and attach',
      body: `${KS.selectField('lkType', 'Type', ['Web link', 'Note'], 'Web link')}<div class="mt-md" id="lkUrlBox">${field('Web address', `<input id="lkUrl" class="${IN} w-full" placeholder="https://">`)}</div>
        <div class="mt-md hidden" id="lkNoteBox">${field('Note', `<textarea id="lkNote" rows="4" class="${IN} w-full" placeholder="What does this show?"></textarea>`)}</div>`,
      onConfirm: (b) => {
        const type = b.querySelector('#lkType').value, v = (type === 'Web link' ? b.querySelector('#lkUrl') : b.querySelector('#lkNote')).value.trim();
        if (!v) { (type === 'Web link' ? b.querySelector('#lkUrl') : b.querySelector('#lkNote')).focus(); return false; }
        const lib = libOf(ids), e = V.addEvidence({ title: type === 'Web link' ? v.replace(/^https?:\/\//, '') : v.length > 70 ? v.slice(0, 67) + '…' : v, type, lib });
        attached(ids, V.attach(ids, [e.id]), `Added to ${V.libName(lib)} and attached`, after, [e]);
      } }).addEventListener('change', (e) => { if (e.target.id !== 'lkType') return; const w = e.target.value === 'Note', bx = e.currentTarget; bx.querySelector('#lkUrlBox').classList.toggle('hidden', w); bx.querySelector('#lkNoteBox').classList.toggle('hidden', !w); });
  }
  /* Pick from the library. With several items chosen, whatever you pick goes on all of them. */
  function evPick(ids, after) {
    const first = V.byId.get(ids[0]), lib = first.lib || '', st = { q: '', type: '', all: !lib, chosen: new Set() };
    const box = KS.dialog({ title: ids.length > 1 ? `Add evidence to ${plural(ids.length, 'item', 'items')}` : 'Add evidence', confirm: 'Attach', size: 'max-w-2xl',
      body: `<div class="flex flex-wrap items-center gap-sm mb-sm"><div class="relative flex-1 min-w-[12rem]"><span class="absolute left-sm top-1/2 -translate-y-1/2 text-light-on-surface-muted pointer-events-none">${icon('search', 18)}</span><input id="evQ" type="search" placeholder="Search ${esc(V.libName(lib))}" aria-label="Search evidence" class="${IN} pl-9 w-full"></div>
        <select id="evType" aria-label="Type" class="${IN} pr-8">${opts(V.EVTYPES, '', 'Any type')}</select>
        ${lib ? `<label class="inline-flex items-center gap-xs text-body-sm"><input id="evAll" type="checkbox" class="rounded-sm border-light-outline text-light-primary focus:ring-0">All libraries</label>` : ''}</div>
        <ul id="evList" class="border border-light-outline-subtle rounded-sm max-h-[50vh] overflow-y-auto divide-y divide-light-outline-subtle" role="listbox" aria-multiselectable="true"></ul><p id="evNote" class="mt-xs text-body-sm text-light-on-surface-muted"></p>`,
      onConfirm: () => { if (!st.chosen.size) { KS.toast('Tick the evidence to attach'); return false; } const r = V.attach(ids, [...st.chosen]); attached(ids, r, `Attached ${plural(st.chosen.size, 'piece', 'pieces')} of evidence`, after); } });
    const list = box.querySelector('#evList'), btn = box.querySelector('[data-confirm]');
    const paint = () => {
      let rows = V.searchLib(st.all ? '' : lib, st.q, st.type);
      if (ids.length === 1 && !st.q && !st.type) { const sg = V.suggest(first, 4).map((x) => x.ev.id), top = sg.map((id) => V.E(id)); rows = top.concat(rows.filter((e) => !sg.includes(e.id))); }
      const have = new Set(ids.length === 1 ? first.evidence.map((a) => a.id) : []), shown = rows.slice(0, 60);
      list.innerHTML = shown.map((e) => `<li><label class="flex items-center gap-sm px-md py-sm cursor-pointer hover:bg-light-surface-subtle"><input type="checkbox" data-pick="${e.id}" ${st.chosen.has(e.id) ? 'checked' : ''} ${have.has(e.id) ? 'disabled' : ''} class="rounded-sm border-light-outline text-light-primary focus:ring-0">${icon(V.EVICON[e.type], 18, 'text-light-on-surface-variant')}
        <span class="flex-1 min-w-0"><span class="block text-body-md truncate">${esc(e.title)}</span><span class="block text-body-sm text-light-on-surface-muted truncate">${evSub(e)} · used on ${plural(V.evUsed(e.id), 'item', 'items')}${st.all ? ' · ' + esc(V.libName(e.lib)) : ''}</span></span>${have.has(e.id) ? '<span class="text-label-sm text-light-on-surface-muted">Attached</span>' : ''}</label></li>`).join('') || '<li class="px-md py-lg text-center text-body-md text-light-on-surface-muted">Nothing found. Try another word, or upload a file instead.</li>';
      box.querySelector('#evNote').textContent = rows.length > 60 ? `Showing 60 of ${n(rows.length)}. Search to narrow them down.` : `${plural(rows.length, 'piece', 'pieces')} of evidence`;
      btn.textContent = st.chosen.size ? `Attach ${n(st.chosen.size)}` : 'Attach';
    };
    box.addEventListener('input', (e) => { if (e.target.id === 'evQ') { st.q = e.target.value; paint(); } });
    box.addEventListener('change', (e) => {
      if (e.target.id === 'evType') { st.type = e.target.value; paint(); } else if (e.target.id === 'evAll') { st.all = e.target.checked; paint(); }
      else if (e.target.dataset.pick) { e.target.checked ? st.chosen.add(e.target.dataset.pick) : st.chosen.delete(e.target.dataset.pick); btn.textContent = st.chosen.size ? `Attach ${n(st.chosen.size)}` : 'Attach'; }
    });
    paint(); box.querySelector('#evQ').focus();
  }
  /* A library chooser that can also make a new library on the spot */
  const libOpts = (val, first) => opts([...(first ? [] : [['', 'No library']]), ...V.LIBS.map((l) => [l.id, l.name]), ['__new', '+ New library…']], val, first);
  function newLibrary(done) {
    KS.dialog({ title: 'New evidence library', confirm: 'Create', body: field('Name', `<input id="nlName" class="${IN} w-full" placeholder="For example, Fund approvals">`) + '<p class="mt-sm text-body-sm text-light-on-surface-variant">Files that people add while verifying go into the template’s library.</p>',
      onConfirm: (b) => { const v = b.querySelector('#nlName').value.trim(); if (!v) { b.querySelector('#nlName').focus(); return false; } done(V.newLibrary(v).id); } });
  }
  function evBind(host, cur, after) {
    host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ev]'); if (!b) return; const it = V.byId.get(cur()); if (!it) return; const a = b.dataset.ev, id = b.dataset.evid;
      if (a === 'lib') evPick([it.id], after); else if (a === 'up') evUpload([it.id], after); else if (a === 'link') evLink([it.id], after);
      else if (a === 'sug') { const r = V.attach([it.id], [id]); after(); KS.toast('Evidence attached', { action: { label: 'Undo', onClick: () => { r.undo(); after(); } } }); }
      else if (a === 'no') { dismissed.add(it.id + '|' + id); after(); }
      else if (a === 'rm') { const undo = V.detach(it.id, id); after(); KS.toast('Evidence removed', { action: { label: 'Undo', onClick: () => { undo(); after(); } } }); }
      else if (a === 'ai-detail') openAiEvidenceDialog(it, after);
      else if (a === 'ai-pass') { aiMode.set(it.id, 'pass'); after(); }
      else if (a === 'ai-fail') { aiMode.set(it.id, 'fail'); after(); }
    });
    const zone = (e) => e.target.closest && e.target.closest('[data-drop]'), glow = ['ring-2', 'ring-light-primary'];
    host.addEventListener('dragover', (e) => { const z = zone(e); if (z && e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); z.classList.add(...glow); } });
    host.addEventListener('dragleave', (e) => { const z = zone(e); if (z) z.classList.remove(...glow); });
    host.addEventListener('drop', (e) => { const z = zone(e); if (!z) return; e.preventDefault(); z.classList.remove(...glow); const it = V.byId.get(cur()); if (it) addFiles([it.id], [...e.dataTransfer.files], after); });
  }

  const S = { role: (() => { try { return localStorage.getItem('ks.verif.role') || 'admin'; } catch (e) { return 'admin'; } })(), tab: 'mine', cleanup: null };
  const isAdmin = () => S.role === 'admin';

  /* =================================================================== My verifications =================================================================== */
  /* Two modes. The queue is for choosing what to work on: filter it, tick items, verify the ready ones in bulk.
     Review is for the verifying itself: the whole document on the page with the problems marked, and the checks and evidence beside it. */
  const ls = { get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage may be blocked */ } } };
  const M = { kind: 'all', group: ls.get('ksv.grp', 'none'), grpOpen: new Set(), overdue: false, q: '', pkg: '', sort: 'due', sel: new Set(), keep: new Set(), needEv: false, cur: null, idx: 0, anchor: -1, done: 0, streak: 0, shown: null, ci: -1,
    view: ls.get('ksv.view', 'item'), declOpen: ls.get('ksv.decl', true), remember: ls.get('ksv.rem', false), remDecl: '', tab: ls.get('ksv.tab', 'verify'), vsub: 'ev', fltOpen: false, docId: 'd0', shId: V.STAKEHOLDERS[0].id, w: Object.assign({}, ls.get('ksv.w4', {})), leftOpen: ls.get('ksv.leftOpen', true), rightOpen: ls.get('ksv.rightOpen', true), previewVer: null, cmpSel: [], compareVers: null, f: null, fid: null };
  const ROW = 60, ORDER = ['failed', 'request', 'reset', 'renewal', 'unverified', 'returned'];
  const SORTS = [['due', 'Due date'], ['title', 'Name'], ['pkg', 'Package'], ['reason', 'Reason']];

  /* ----- Turning content blocks into a readable page ----- */
  const MARK = 'px-0.5 rounded-sm';
  const inline = (t) => esc(t)
    .replace(/\{\{d:(.*?)\}\}/g, '<span class="px-xs rounded-sm bg-light-surface-subtle border border-light-outline-subtle font-mono text-mono-sm" title="This value comes from the data">$1</span>')
    .replace(/\{\{l:(.*?)\}\}/g, '<span class="text-light-primary underline">$1</span>')
    .replace(/\[\[bad:(c\d+)\|(.*?)\]\]/g, (m, c, x) => `<mark data-pt data-pt-c="${c}" title="${esc(V.C(c).fail)}" class="${MARK} bg-light-error-container text-light-on-error-container border-b-2 border-light-error">${x}</mark>`)
    .replace(/\[\[chg:(.*?)\|(.*?)\]\]/g, `<del class="text-light-on-surface-muted">$1</del> <ins data-pt data-chg class="${MARK} no-underline bg-[#DCE8FF] text-light-on-primary-container">$2</ins>`)
    .replace(/\[\[add:(.*?)\]\]/g, `<ins data-pt data-chg class="${MARK} no-underline bg-[#DCE8FF] text-light-on-primary-container">$1</ins>`);
  const blockHtml = (b) => ({
    h1: () => `<h1 class="font-headline text-headline-md mb-xs">${inline(b.x)}</h1>`,
    meta: () => `<p class="text-body-sm text-light-on-surface-muted mb-md">${inline(b.x)}</p>`,
    h2: () => `<h2 class="text-title-md mt-lg mb-sm">${inline(b.x)}</h2>`,
    p: () => `<p class="text-body-md leading-relaxed mb-sm">${inline(b.x)}</p>`,
    ul: () => `<ul class="list-disc pl-xl mb-sm text-body-md leading-relaxed">${b.items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`,
    table: () => `<table class="w-full mb-md text-body-md border border-light-outline-subtle"><thead><tr class="bg-light-surface-subtle text-left">${b.head.map((h) => `<th class="px-md py-xs border-b border-light-outline-subtle">${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td class="px-md py-xs border-b border-light-outline-subtle last:border-b-0">${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
    shared: () => `<div ${b.stale ? 'data-pt data-pt-c="c6"' : ''} class="my-md border-l-4 px-md py-sm rounded-r-sm ${b.stale ? 'border-light-error bg-light-error-container' : 'border-light-primary bg-light-primary-container'}"><p class="text-label-sm uppercase tracking-wider flex items-center gap-xs">${icon('link', 14)}Shared content: ${esc(b.name)}${b.stale ? ` ${chip('A newer version is available', 'error')}` : ''}</p><p class="text-body-md leading-relaxed mt-xs">${inline(b.x)}</p></div>`,
  }[b.t])();
  const contentHtml = (it, flat) => {
    const body = V.content(it).map(blockHtml).join(''), bads = (body.match(/data-pt-c=/g) || []).length, chgs = (body.match(/data-chg/g) || []).length;
    const key = (cls, label) => `<span class="inline-flex items-center gap-xs"><span class="w-3 h-3 rounded-sm ${cls}"></span>${label}</span>`;
    return { chgs, bads, html: `<article aria-label="Content to verify" class="${flat ? '' : 'max-w-[760px] mx-auto bg-light-surface rounded-md border border-light-outline-subtle shadow-sm'}">
      <div class="px-xl py-sm border-b border-light-outline-subtle text-body-sm text-light-on-surface-variant">${esc(it.type)} · ${esc(it.issuer)} · ${esc(it.pkg)} · <span class="font-mono">${it.id}</span></div>
      <div class="px-xl py-lg">${bads || chgs ? `<p class="mb-md flex flex-wrap gap-lg text-label-sm text-light-on-surface-variant">${bads ? key('bg-light-error-container border-b-2 border-light-error', 'Failed check') : ''}${chgs ? key('bg-[#DCE8FF]', 'Changed since last verified') : ''}</p>` : ''}${body}</div></article>` };
  };
  const declHtml = (it) => { const d = V.declaration(it);
    return `<details data-decl ${M.declOpen ? 'open' : ''} class="group w-full bg-light-warning-container border-b border-[#F0D9A8]"><summary class="flex items-center gap-xs px-md py-xs cursor-pointer list-none text-label-lg text-light-on-warning-container ${FOCUS}">${icon('assignment', 16)}Declaration<span class="ml-xs font-normal text-body-sm text-light-on-surface-variant">You make this declaration when you verify.</span><span class="ml-auto transition-transform group-open:rotate-180">${icon('expand_more', 18)}</span></summary>
      <div class="px-md pb-sm text-body-sm text-light-on-surface leading-snug"><p>${esc(d.lead)}</p>${d.points.length ? `<ul class="list-disc pl-lg my-0.5">${d.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${d.closing ? `<p class="mt-0.5">${esc(d.closing)}</p>` : ''}</div></details>`; };
  const docHtml = (it, docId, shId) => {
    const c = V.context(it, docId, shId), c2 = contentHtml(it, true);
    const nb = (x) => `<section class="px-xl py-md border-b border-light-outline-subtle bg-light-surface-subtle text-light-on-surface-variant"><div class="flex items-center gap-sm"><h2 class="text-title-md">${esc(x.h)}</h2><span class="text-label-sm">${x.status === 'Verified' ? `Verified ${KS.fmtDate(x.when, true)}` : x.status}</span></div><p class="text-body-md mt-xs">${esc(x.x)}</p></section>`;
    const sh = c.sh;
    let body = c2.html;
    if (sh) {
      body = body.replace(/(\d+\.\d+)%/g, (m, num) => { const v = Math.max(0.15, parseFloat(num) + sh.feeDelta).toFixed(2) + '%'; return `<span class="px-xs rounded-sm bg-[#F0E4FD] text-[#5B1E96] font-mono text-mono-sm" title="Resolved for ${esc(sh.name)}">${v}</span>`; });
      body += `<div class="mx-xl mb-lg rounded-sm border border-[#D8B4FE] bg-[#F8F3FF] px-md py-sm text-body-sm text-[#4C1D95]"><p class="text-label-sm uppercase tracking-wider flex items-center gap-xs mb-xs">${icon('call_split', 14)}Dynamic clause · ${esc(sh.name)}</p><p class="text-body-md text-light-on-surface">${esc(sh.clause)} Distributed via ${esc(sh.channel)} (minimum ${esc(sh.minInv)}).</p></div>`;
    }
    return { chgs: c2.chgs, ctx: c, html: `<div class="max-w-[760px] mx-auto bg-light-surface rounded-md border border-light-outline-subtle shadow-sm overflow-hidden">
      <div class="px-xl py-md border-b border-light-outline-subtle flex items-center justify-between gap-sm"><div class="flex items-center gap-sm min-w-0">${icon('description', 20, 'text-light-on-surface-variant')}<div class="min-w-0"><p class="text-title-sm truncate">${esc(c.parent)}</p><p class="text-body-sm text-light-on-surface-variant">The highlighted part is the content you are verifying. The rest is shown for context.</p></div></div>${sh ? chip('Dynamic · ' + sh.name, 'purple') : chip('Static', 'neutral')}</div>
      ${c.before.map(nb).join('')}
      <div data-anchor class="m-md rounded-md ring-2 ring-light-primary relative bg-light-surface"><span class="absolute -top-3 left-md px-sm rounded-sm bg-light-primary text-light-on-primary text-label-sm">Verifying this content</span><div class="pt-xs">${body}</div></div>
      ${c.after.map(nb).join('')}</div>` };
  };

  function mineView(host) {
    const SEG = [['item', 'This item', 'article'], ['doc', 'In document', 'description']];
    host.innerHTML = `
      <section id="mQueue" aria-label="My verifications" style="width:${M.w.L}px" class="shrink-0 min-h-0 flex flex-col bg-light-surface border-r border-light-outline-subtle">
        <div class="p-md flex flex-col gap-sm border-b border-light-outline-subtle">
          <div class="flex items-center gap-xs">
            <div class="relative flex-1 min-w-0"><span class="absolute left-sm top-1/2 -translate-y-1/2 text-light-on-surface-muted pointer-events-none">${icon('search', 18)}</span>
              <input id="mQ" type="search" value="${esc(M.q)}" placeholder="Search name or ID..." aria-label="Search my verifications" class="${IN} pl-9 w-full"></div>
            <button type="button" id="mFltBtn" aria-expanded="${M.fltOpen}" class="${BTN} shrink-0 px-sm">${icon('tune', 16)}Filter<span id="mFltBadge" class="hidden ml-0.5 px-1 rounded-full bg-light-primary text-light-on-primary text-label-sm"></span></button>
          </div>
          <div id="mFltBox" class="${M.fltOpen ? 'flex' : 'hidden'} flex-col gap-xs pt-xs border-t border-light-outline-subtle">
            <select id="mKind" aria-label="Item type" class="${IN} pr-8 w-full"></select>
            <select id="mPkg" aria-label="Package" class="${IN} pr-8 w-full">${opts([...V.PKGS, V.NO_PKG], M.pkg, 'All packages')}</select>
            <div class="flex items-center gap-xs pt-xs border-t border-light-outline-subtle/70">
              <label for="mSort" class="inline-flex items-center gap-1 text-label-sm text-light-on-surface-muted shrink-0">${icon('swap_vert', 15)}Sort by</label>
              <select id="mSort" aria-label="Sort by" class="${IN} pr-8 flex-1 min-w-0">${opts(SORTS.map(([v, l]) => [v, l]), M.sort)}</select>
            </div>
            <select id="mGroup" aria-label="Group list" class="${IN} pr-8 w-full">${opts([['none', 'No grouping'], ['pkg', 'Group by package'], ['doc', 'Group by document (content)']], M.group)}</select>
          </div>
        </div>
        <div id="mStrip" class="px-md pt-sm empty:hidden"></div>
        <div id="mList" class="flex-1 min-h-0 overflow-y-auto outline-none"></div>
        <p class="px-md py-xs border-t border-light-outline-subtle text-label-sm text-light-on-surface-muted whitespace-nowrap overflow-hidden"><b>↑↓</b> move · <b>A</b> agree · <b>Enter</b> verify</p>
      </section>
      <div id="splitL" role="separator" tabindex="0" aria-orientation="vertical" aria-controls="mQueue" aria-label="Resize the list. Drag, use Left and Right arrow keys, or press Enter to collapse or expand. Double-click to reset." title="Drag to resize" class="relative z-10 w-1.5 shrink-0 cursor-col-resize hover:bg-light-primary/40 focus-visible:bg-light-primary/60 outline-none"><button type="button" data-panel-toggle="L" class="absolute top-3.5 -left-2 z-20 w-[21px] h-[21px] rounded-full border border-[#CFD1D2] bg-light-surface text-light-on-surface-variant hover:bg-light-surface-subtle hover:text-light-on-surface shadow-sm flex items-center justify-center p-0 ${FOCUS}"></button></div>
      <section id="mReview" aria-label="Item to verify" class="flex-1 min-w-0 min-h-0 flex bg-light-surface">
        <div class="flex-1 min-w-0 min-h-0 flex flex-col bg-light-surface-wave">
          <div id="rvBar" class="flex flex-wrap items-center gap-md px-lg py-sm border-b border-light-outline-subtle bg-light-surface shrink-0 min-h-[56px]"></div>
          <div id="rvDecl" class="shrink-0"></div>
          <div id="rvTools" class="px-lg pt-sm shrink-0"></div>
          <div id="rvContent" class="flex-1 min-h-0 overflow-y-auto p-lg" tabindex="-1"></div>
        </div>
        <div id="splitR" role="separator" tabindex="0" aria-orientation="vertical" aria-controls="rvRail" aria-label="Resize the context panel. Drag, use Left and Right arrow keys, or press Enter to collapse or expand. Double-click to reset." title="Drag to resize" class="relative z-10 w-1.5 shrink-0 cursor-col-resize hover:bg-light-primary/40 focus-visible:bg-light-primary/60 outline-none"><button type="button" data-panel-toggle="R" class="absolute top-3.5 -left-2 z-20 w-[21px] h-[21px] rounded-full border border-[#CFD1D2] bg-light-surface text-light-on-surface-variant hover:bg-light-surface-subtle hover:text-light-on-surface shadow-sm flex items-center justify-center p-0 ${FOCUS}"></button></div>
        <aside id="rvRail" aria-label="Context panel" style="width:${M.w.R}px" class="shrink-0 min-h-0 border-l border-light-outline-subtle bg-light-surface flex flex-col">
            <div id="rvRailTop" class="shrink-0 border-b border-light-outline-subtle p-md flex flex-col gap-sm bg-light-surface"></div>
            <div id="rvRailHead" class="px-md py-sm border-b border-light-outline-subtle shrink-0"></div>
            <div id="rvRailBody" class="flex-1 min-h-0 overflow-y-auto p-md flex flex-col gap-md"></div></aside>
          <aside id="rvTabs" aria-label="Panel tabs" class="w-11 bg-light-surface border-l border-light-outline-subtle flex flex-col items-center py-sm gap-xs shrink-0"></aside>
      </section>`;
    const vl = VList($('mList'), { rowH: ROW, label: 'Items waiting for you', row: mRow });

    /* ----- Panels you can resize and collapse. Sizes and state are remembered. ----- */
    const panelOpen = (key) => (key === 'L' ? M.leftOpen : M.rightOpen);
    function paintPanels() {
      [['L', $('mQueue'), $('splitL'), 'leftOpen', 'queue panel'], ['R', $('rvRail'), $('splitR'), 'rightOpen', 'context panel']].forEach(([key, pane, sp, prop, name]) => {
        const open = M[prop], btn = sp.querySelector('[data-panel-toggle]');
        pane.classList.toggle('hidden', !open);
        sp.style.cursor = open ? 'col-resize' : 'default';
        sp.setAttribute('aria-valuenow', open ? (M.w[key] || 0) : 0);
        if (btn) {
          btn.setAttribute('aria-expanded', String(open));
          btn.setAttribute('aria-label', `${open ? 'Collapse' : 'Expand'} ${name}`);
          btn.title = `${open ? 'Collapse' : 'Expand'} ${name}`;
          btn.innerHTML = icon((key === 'L') === open ? 'chevron_left' : 'chevron_right', 16);
          btn.classList.remove('-left-2', '-left-[11px]', 'left-1', '-right-[11px]', 'right-1');
          btn.classList.add(key === 'L' ? (open ? '-left-[11px]' : 'left-1') : (open ? '-right-[11px]' : 'right-1'));
        }
      });
      if (M.leftOpen) vl.paint();
    }
    const togglePanel = (key, force) => {
      const prop = key === 'L' ? 'leftOpen' : 'rightOpen';
      M[prop] = typeof force === 'boolean' ? force : !M[prop];
      ls.set('ksv.' + prop, M[prop]);
      paintPanels();
    };
    function splitter(el, key, dir, min, max, pct) {
      const target = () => (key === 'L' ? $('mQueue') : $('rvRail'));
      const defW = () => Math.round(host.clientWidth * pct);
      const limit = (w) => {
        const otherOpen = key === 'L' ? M.rightOpen : M.leftOpen;
        const other = otherOpen ? ((key === 'L' ? M.w.R : M.w.L) || Math.round(host.clientWidth * (key === 'L' ? 0.28 : 0.20))) : 0;
        return Math.max(min, Math.min(max, w, host.clientWidth - other - 420));
      };
      const set = (w, save) => { M.w[key] = Math.round(limit(w)); target().style.width = M.w[key] + 'px'; el.setAttribute('aria-valuenow', panelOpen(key) ? M.w[key] : 0); if (save) ls.set('ksv.w4', M.w); if (key === 'L' && M.leftOpen) vl.paint(); };
      el.setAttribute('aria-valuemin', min); el.setAttribute('aria-valuemax', max); el.setAttribute('aria-valuenow', M.w[key] || defW());
      el.addEventListener('pointerdown', (e) => {
        if (e.target.closest('[data-panel-toggle]') || !panelOpen(key)) return;
        e.preventDefault(); el.setPointerCapture(e.pointerId); const x0 = e.clientX, w0 = M.w[key]; document.body.classList.add('select-none');
        const mv = (ev) => set(w0 + dir * (ev.clientX - x0)), up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); document.body.classList.remove('select-none'); ls.set('ksv.w4', M.w); };
        el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); togglePanel(key); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (!panelOpen(key)) return; e.preventDefault(); e.stopPropagation(); set(M.w[key] + dir * (e.key === 'ArrowRight' ? 16 : -16), true); }
      });
      el.addEventListener('dblclick', (e) => { if (!e.target.closest('[data-panel-toggle]') && panelOpen(key)) set(defW(), true); });
      set(M.w[key] || defW());
    }
    splitter($('splitL'), 'L', 1, 240, 560, 0.20); splitter($('splitR'), 'R', -1, 300, 640, 0.28);
    paintPanels();

    const base = () => { const q = M.q.trim().toLowerCase(); return V.queue().filter((it) => (!M.pkg || it.pkg === M.pkg) && (!q || it.title.toLowerCase().includes(q) || it.id.includes(q))); };
    const sortFn = { due: (a, b) => (a.due || '9').localeCompare(b.due || '9') || a.title.localeCompare(b.title), title: (a, b) => a.title.localeCompare(b.title), pkg: (a, b) => a.pkg.localeCompare(b.pkg) || a.title.localeCompare(b.title), reason: (a, b) => ORDER.indexOf(a.reason) - ORDER.indexOf(b.reason) || a.title.localeCompare(b.title) };
    function groupRows(rows) {
      if (M.group === 'none') return rows;
      const map = new Map();
      const keyOf = (it) => (M.group === 'pkg' ? it.pkg : (it.kind === 'Content' || it.kind === 'Reusable content') ? V.docsFor(it)[0].title : 'Other items (not content)');
      rows.forEach((it) => { const k = keyOf(it); if (!map.has(k)) map.set(k, []); map.get(k).push(it); });
      const out = [];
      [...map.keys()].sort((a, b) => (a.startsWith('Other items') ? 1 : b.startsWith('Other items') ? -1 : a.localeCompare(b))).forEach((k) => {
        const list = map.get(k), closed = !M.grpOpen.has(k); out.push({ _grp: true, key: k, label: k, count: list.length, closed }); if (!closed) list.forEach((it) => out.push(it));
      });
      return out;
    }
    function refresh(scrollTop) {
      if (scrollTop) M.keep.clear();
      const b = base(), rows = b.filter((it) => (M.kind === 'all' || it.kind === M.kind) && (!M.needEv || V.needsEvidence(it) || M.keep.has(it.id)) && (!M.overdue || (it.due && V.days(it.due) < 0))).sort(sortFn[M.sort]);
      M.rows = rows; M.base = b;
      if (scrollTop && rows.length) M.cur = rows[0].id;
      if (!rows.some((r) => r.id === M.cur)) M.cur = rows.length ? rows[Math.min(M.idx, rows.length - 1)].id : null;
      M.idx = Math.max(0, rows.findIndex((r) => r.id === M.cur));
      const disp = groupRows(rows); M.disp = disp;
      const di = disp.findIndex((r) => !r._grp && r.id === M.cur);
      vl.set(disp); if (scrollTop) vl.top(); if (di >= 0) vl.ensure(di); vl.paint(); paintChips(); paintStrip(); paintAll(); paintReview();
    }
    const paintAll = () => { const all = M.rows.length && M.rows.every((r) => M.sel.has(r.id)); const e = $('mAll'); if (e) { e.setAttribute('aria-checked', String(!!all)); e.innerHTML = cb(!!all); } };
    function paintChips() {
      const c = {}; M.base.forEach((it) => (c[it.kind] = (c[it.kind] || 0) + 1));
      const od = M.base.filter((it) => it.due && V.days(it.due) < 0).length, ne = M.base.filter(V.needsEvidence).length;
      $('mKind').innerHTML = opts([['all', `All types (${n(M.base.length)})`], ...V.ITEM_KINDS.map((k) => [k, `${k} (${n(c[k] || 0)})`])], M.kind);
      const flag = (label, count, on, attr, tone) => `<button type="button" ${attr} aria-pressed="${on}" class="inline-flex items-center gap-xs px-md py-xs rounded-full border text-label-md ${on ? 'bg-light-primary-container border-light-primary text-light-primary' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'} ${FOCUS}">${label}<span class="tabular-nums ${on ? '' : tone}">${n(count)}</span></button>`;
      $('mFlags').innerHTML = flag('Overdue', od, M.overdue, 'data-overdue', od ? 'text-light-error font-semibold' : 'text-light-on-surface-muted') + flag('Needs evidence', ne, M.needEv, 'data-needev', ne ? 'text-light-on-warning-container font-semibold' : 'text-light-on-surface-muted');
      const goal = M.done < 10 ? 10 : M.done < 25 ? 25 : M.done < 50 ? 50 : 100;
      const pct = Math.min(100, Math.round((M.done / goal) * 100));
      const badge = M.done >= 100 ? ['auto_awesome', 'Century', 'bg-light-warning-container text-light-on-warning-container'] : M.done >= 50 ? ['star', 'Compliance pro', 'bg-[#F0E4FD] text-[#5B1E96]'] : M.done >= 25 ? ['military_tech', 'Power verifier', 'bg-light-primary-container text-light-primary'] : M.done >= 10 ? ['emoji_events', 'Daily goal', 'bg-light-success-container text-light-on-success-container'] : M.done >= 5 ? ['workspace_premium', 'On a roll', 'bg-light-surface border border-light-outline-subtle text-light-on-surface-variant'] : null;
      const badgeHtml = badge ? `<span class="inline-flex items-center gap-0.5 px-sm py-0.5 rounded-full text-label-sm font-semibold ${badge[2]}">${icon(badge[0], 14)}${badge[1]}</span>` : '';
      const streak = M.streak >= 2 ? `<span class="inline-flex items-center gap-0.5 px-xs py-0.5 rounded-full bg-light-warning-container text-light-on-warning-container text-label-sm font-semibold" title="Verified in a row">${icon('local_fire_department', 14)}${M.streak}</span>` : '';
      $('mProg').innerHTML = `<span><b>${n(V.queue().length)}</b> to do</span><span class="inline-flex items-center gap-xs">${badgeHtml}${streak}<span class="${M.done ? 'text-light-success font-semibold' : 'text-light-on-surface-muted'}">${M.done}/${goal} today</span></span>`;
      if ($('mProgBar')) $('mProgBar').style.width = pct + '%';
      const fc = (M.kind !== 'all' ? 1 : 0) + (M.pkg ? 1 : 0) + (M.group !== 'none' ? 1 : 0) + (M.sort !== 'due' ? 1 : 0);
      if ($('mFltBadge')) { $('mFltBadge').textContent = fc; $('mFltBadge').classList.toggle('hidden', !fc); }
    }
    function paintStrip() {
      const el = $('mStrip'), rows = M.rows, miss = rows.filter(V.needsEvidence).length;
      el.innerHTML = M.needEv && miss ? `<div class="flex flex-col gap-sm px-md py-sm rounded-sm bg-light-warning-container text-light-on-warning-container"><span class="text-body-md"><b>${n(miss)}</b> ${miss === 1 ? 'item needs' : 'items need'} evidence before ${miss === 1 ? 'it' : 'they'} can be verified.</span></div>` : '';
    }
    function mRow(it, i) {
      if (it._grp) return `<button type="button" data-grp="${esc(it.key)}" aria-expanded="${!it.closed}" style="height:${ROW}px" class="w-full text-left flex items-center gap-xs px-md border-b border-light-outline-subtle bg-light-surface-subtle hover:bg-light-surface-wave cursor-pointer ${FOCUS}">${icon(it.closed ? 'chevron_right' : 'expand_more', 18, 'text-light-on-surface-variant shrink-0')}<span class="text-label-md text-light-on-surface truncate flex-1">${esc(it.label)}</span><span class="text-label-sm text-light-on-surface-muted tabular-nums ml-sm">${n(it.count)}</span></button>`;
      const cur = M.cur === it.id, bad = it.failed.length, ne = V.needsEvidence(it);
      const od = it.due && V.days(it.due) < 0;
      const pill = bad ? chip(`${bad} failed`, 'error') : od ? `<span role="button" tabindex="0" data-mtok="overdue" title="Filter by overdue" class="inline-flex cursor-pointer hover:opacity-80">${chip(`${-V.days(it.due)}d overdue`, 'error')}</span>` : ne ? `<span role="button" tabindex="0" data-mtok="needev" title="Filter by Needs evidence" class="inline-flex cursor-pointer hover:opacity-80">${chip('Needs evidence', 'warning')}</span>` : it.reason === 'reset' ? chip('Changed', 'info') : `<span class="text-label-sm text-light-on-surface-muted shrink-0">${it.due ? KS.fmtDate(it.due, true) : ''}</span>`;
      return `<div role="option" id="o${it.id}" aria-selected="${cur}" data-id="${it.id}" data-i="${i}" style="height:${ROW}px" class="flex items-center gap-sm px-md border-b border-light-outline-subtle cursor-pointer ${cur ? 'bg-light-primary-container shadow-[inset_3px_0_0_#0A57D0]' : 'hover:bg-light-surface-subtle'} ${bad && !cur ? 'shadow-[inset_3px_0_0_#D0000A]' : ''}">
        <span class="flex-1 min-w-0">
          <span class="flex items-center justify-between gap-xs"><span class="text-body-md ${cur ? 'font-semibold' : ''} truncate">${esc(it.title)}</span><span class="shrink-0">${pill}</span></span>
          <span class="block text-body-sm text-light-on-surface-variant truncate">${esc(it.kind)} · ${it.reason === 'renewal' ? 'No changes' : esc(it.id)}</span>
        </span></div>`;
    }

    /* ----- The item being verified: always on screen next to the queue ----- */
    const jump = (el) => { if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('outline', 'outline-2', 'outline-offset-2', 'outline-light-primary'); setTimeout(() => el.classList.remove('outline', 'outline-2', 'outline-offset-2', 'outline-light-primary'), 1400); };
    const clone = (o) => JSON.parse(JSON.stringify(o));
    const saveDraft = () => V.saveForm(M.cur, clone(M.f));
    const canVerify = (it) => !!it && V.formOk(it, M.f);
    function paintBar(it) {
      $('rvBar').innerHTML = `<div class="min-w-0 flex-1 flex items-center gap-sm"><h2 class="text-title-md truncate" title="${esc(it.title)}">${esc(it.title)}</h2>${rChip(it.reason)}<span class="text-body-sm whitespace-nowrap">${dueHtml(it.due)}</span></div>
        <div class="inline-flex items-center gap-1 shrink-0" role="group" aria-label="Step through verifications">
          <button type="button" data-act="prev" ${M.idx <= 0 ? 'disabled' : ''} title="Previous item (P)" aria-label="Previous item" class="p-1 rounded-sm border border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle disabled:opacity-35 disabled:cursor-not-allowed ${FOCUS}">${icon('chevron_left', 18)}</button>
          <span class="text-label-sm text-light-on-surface-muted tabular-nums px-1">${M.rows.length ? `${M.idx + 1}/${M.rows.length}` : '0/0'}</span>
          <button type="button" data-act="skip" ${M.idx >= M.rows.length - 1 ? 'disabled' : ''} title="Next item (N)" aria-label="Next item" class="p-1 rounded-sm border border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle disabled:opacity-35 disabled:cursor-not-allowed ${FOCUS}">${icon('chevron_right', 18)}</button>
        </div>`;
      const docs = V.docsFor(it), curDoc = docs.find((d) => d.id === M.docId) || docs[0];
      const docPick = M.view === 'doc' ? `<label class="inline-flex items-center gap-xs text-label-md text-light-on-surface-variant">Document <select id="rvDoc" aria-label="Document to preview in" class="${IN} py-xs pr-8 max-w-[300px]">${docs.map((d) => `<option value="${d.id}" ${d.id === curDoc.id ? 'selected' : ''}>${esc(d.title)}${d.dynamic ? ' (Dynamic)' : ''}</option>`).join('')}</select></label>` : '';
      const shPick = M.view === 'doc' && curDoc.dynamic ? `<label class="inline-flex items-center gap-xs text-label-md text-light-on-surface-variant">Preview as <select id="rvSh" aria-label="Preview as stakeholder" class="${IN} py-xs pr-8">${V.STAKEHOLDERS.map((x) => `<option value="${x.id}" ${x.id === M.shId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : '';
      $('rvTools').innerHTML = `<div class="flex flex-wrap items-center gap-sm"><div role="group" aria-label="What to show" class="inline-flex rounded-sm border border-light-outline-subtle bg-light-surface p-0.5">${SEG.map(([k, l, ic]) => `<button type="button" data-view="${k}" aria-pressed="${M.view === k}" class="inline-flex items-center gap-xs px-md py-xs rounded-sm text-label-md ${M.view === k ? 'bg-light-primary-container text-light-primary' : 'text-light-on-surface-variant hover:bg-light-surface-subtle'} ${FOCUS}">${icon(ic, 16)}${l}</button>`).join('')}</div>${docPick}${shPick}</div>`;
    }
    function paintFoot(it) {
      const tpl = it.tpl && V.T(it.tpl), fails = it.failed.length && (!tpl || tpl.block), miss = V.needsEvidence(it), ok = canVerify(it), req = V.formFields(it).filter((q) => q.req && !(M.f.ans && M.f.ans[q.id]));
      const hint = !M.f.agree ? 'Tick the declaration to verify.' : req.length ? `Answer “${req[0].label}” to verify.` : '';
      const dis = (b) => (b ? '' : 'disabled aria-disabled="true"');
      const second = `<button type="button" data-act="cant" class="${BTN} flex-1">Can’t verify…</button>`;
      const primary = fails ? `<button type="button" data-act="cant" class="${PRIMARY} !py-xs w-full">Return to owner…</button><button type="button" data-act="force" ${dis(ok)} class="${BTN} w-full ${ok ? '' : 'opacity-50 cursor-not-allowed'}">Verify anyway…</button>`
        : miss ? `<button type="button" data-act="evidence" class="${PRIMARY} !py-xs w-full">${icon('attach_file', 18)}Add evidence to verify</button>${second}`
        : `<button type="button" data-act="vnext" ${dis(ok)} class="${PRIMARY} !py-xs w-full ${ok ? '' : 'opacity-50 cursor-not-allowed'}">${icon('check', 18)}Verify and next${kbd('↵')}</button>${second}`;
      $('rvRailTop').innerHTML = `<label class="flex items-start gap-sm text-body-md cursor-pointer"><input id="fAgree" type="checkbox" ${M.f.agree ? 'checked' : ''} class="mt-1 rounded-sm border-light-outline text-light-primary focus:ring-0"><span>I have read and agree with the declaration<span class="text-light-error" aria-hidden="true"> *</span></span></label>
        <label class="flex items-center gap-sm text-body-sm text-light-on-surface-variant cursor-pointer pl-6"><input id="fRem" type="checkbox" ${M.remember ? 'checked' : ''} class="rounded-sm border-light-outline text-light-primary focus:ring-0">Keep it ticked for all items with the same declaration</label>
        ${!fails && !miss && hint ? `<p class="text-body-sm text-light-on-surface-muted" id="fHint">${hint}</p>` : ''}${primary}`;
    }
    const RTABS = [['verify', 'verified', 'Verify'], ['history', 'history', 'Versions'], ['notes', 'chat_bubble_outline', 'Review notes'], ['tasks', 'task_alt', 'Tasks'], ['props', 'tune', 'Properties']];
    function paintRail(it) {
      const cs = V.checksFor(it), fails = cs.filter((c) => c.result === 'fail'), passed = cs.filter((c) => c.kind === 'auto' && c.result === 'pass'), manual = cs.filter((c) => c.kind === 'manual');
      const lv = KS.fmtDate(V.lastVerified(it)), vers = V.versions(it), acts = V.history(it).slice(0, 8), notes = it.notes || [], tasks = it.tasks || [], q = V.formFields(it);
      const badge = { history: vers.length, notes: notes.length, tasks: tasks.length };
      const wide = KS.rightRailOpen();
      $('rvTabs').className = KS.railCls(wide);
      $('rvTabs').innerHTML = RTABS.map(([id, ic, l]) => {
        const on = M.tab === id;
        const bdg = badge[id] ? (wide ? `<span class="ml-auto min-w-[18px] h-4 px-1 rounded-full bg-light-primary text-light-on-primary text-label-sm flex items-center justify-center">${badge[id]}</span>` : `<span class="absolute top-1.5 right-2 min-w-[16px] h-4 px-0.5 rounded-full bg-light-primary text-light-on-primary text-label-sm flex items-center justify-center">${badge[id]}</span>`) : '';
        return `<button type="button" data-rtab="${id}" title="${l}" aria-label="${l}" aria-pressed="${on}" class="${KS.railItemCls(on, wide, FOCUS)}">${icon(ic, 20)}${wide ? `<span class="text-[15px] truncate">${l}</span>` : ''}${bdg}</button>`;
      }).join('') + KS.railToggleBtn(wide);
      const tabLabel = (RTABS.find((t) => t[0] === M.tab) || RTABS[0])[2];
      $('rvRailHead').innerHTML = `<h2 class="text-label-lg text-light-on-surface-variant uppercase tracking-wider">${tabLabel}</h2>`;

      const li = (c, ic, cls, go) => `<li class="flex items-start gap-sm py-xs">${icon(ic, 18, cls)}<span class="flex-1 min-w-0"><span class="block text-body-md">${esc(c.name)}</span>${c.detail ? `<span class="block text-body-sm text-light-error">${esc(c.detail)}</span>` : ''}</span>${go ? `<button type="button" data-pt-go="${c.id}" class="text-label-md text-light-primary hover:underline shrink-0">Show</button>` : ''}</li>`;
      const hasMark = (cid) => $('rvContent').querySelector(`[data-pt-c="${cid}"]`);
      const change = it.reason === 'reset' ? (M.chgs ? `<div class="flex items-center gap-sm rounded-sm px-md py-sm bg-[#DCE8FF] text-light-on-primary-container">${icon('difference', 20)}<span class="flex-1 text-body-md"><b>${plural(M.chgs, 'change', 'changes')}</b> since you last verified it on ${lv}</span><button type="button" data-chg="-1" aria-label="Previous change" class="p-xs rounded-sm hover:bg-white/50">${icon('keyboard_arrow_up', 20)}</button><button type="button" data-chg="1" aria-label="Next change" class="p-xs rounded-sm hover:bg-white/50">${icon('keyboard_arrow_down', 20)}</button></div>` : '')
        : it.reason === 'renewal' ? `<div class="flex items-center gap-sm rounded-sm px-md py-sm bg-light-success-container text-light-on-success-container">${icon('check_circle', 20)}<span class="text-body-md"><b>No changes</b> since you last verified it on ${lv}</span></div>` : '';
      const radio = (qq) => `<fieldset class="mt-sm"><legend class="text-body-md mb-xs">${esc(qq.label)}${qq.req ? '<span class="text-light-error"> *</span>' : ''}</legend><div class="flex flex-wrap gap-x-lg gap-y-xs">${qq.options.map((o) => `<label class="inline-flex items-center gap-xs text-body-md cursor-pointer"><input type="radio" name="fq_${qq.id}" data-fq="${qq.id}" value="${esc(o)}" ${M.f.ans[qq.id] === o ? 'checked' : ''} class="border-light-outline text-light-primary focus:ring-0">${esc(o)}</label>`).join('')}</div></fieldset>`;
      const form = `<section aria-label="Declaration form" class="border-t border-light-outline-subtle pt-md"><h3 class="text-title-sm mb-sm">Declaration form</h3><label class="block"><span class="block text-body-md mb-xs">Notes or sources <span class="text-body-sm text-light-on-surface-muted">(optional)</span></span><textarea id="fNote" rows="3" class="${IN} w-full">${esc(M.f.note || '')}</textarea></label>
        ${q.map((qq) => (qq.type === 'text' ? `<label class="block mt-sm"><span class="block text-body-md mb-xs">${esc(qq.label)}</span><input data-ft="${qq.id}" value="${esc(M.f.ans[qq.id] || '')}" class="${IN} w-full"></label>` : radio(qq))).join('')}
        <p class="mt-sm text-body-sm text-light-on-surface-muted">Your answers are saved as you go.</p></section>`;

      if (M.tab === 'history') {
        const verKind = (v) => (/\.0+$/.test(String(v.v).replace(/^v/i, '')) ? 'Major' : 'Minor');
        const verLabel = (v) => (String(v.v).startsWith('v') ? v.v : 'v' + v.v);
        const verMenu = (v) => `<details class="relative ml-auto"><summary aria-label="Version actions for ${esc(verLabel(v))}" class="list-none cursor-pointer p-0.5 rounded-sm text-light-on-surface-muted hover:bg-light-surface-container hover:text-light-on-surface">${icon('more_vert', 16)}</summary><div class="absolute right-0 mt-1 w-36 rounded-md border border-light-outline-subtle bg-light-surface shadow-md py-1 z-20"><button type="button" data-ver-act="compare" data-ver="${esc(verLabel(v))}" class="w-full text-left px-sm py-1 text-body-sm hover:bg-light-surface-container">Compare</button><button type="button" data-ver-act="restore" data-ver="${esc(verLabel(v))}" class="w-full text-left px-sm py-1 text-body-sm hover:bg-light-surface-container">Restore version</button></div></details>`;
        const curLbl = vers.length ? verLabel(vers.find((v) => v.current) || vers[0]) : '';
        const timelineRow = (v, isCurrent, isLast) => {
          const line = isLast ? '' : '<span class="flex-1 w-px bg-light-outline-subtle my-1"></span>';
          const dot = isCurrent
            ? '<span class="w-4 h-4 rounded-full border-2 border-light-primary bg-light-surface ring-4 ring-light-primary/15 mt-0.5"></span>'
            : `<span class="w-4 h-4 rounded-full bg-light-success text-light-on-primary flex items-center justify-center mt-0.5">${icon('check', 11)}</span>`;
          const status = isCurrent ? chip('Current draft', 'info') : chip('Published', 'success');
          const lbl = verLabel(v);
          const checked = M.cmpSel.includes(lbl);
          const inCmp = M.compareVers && M.compareVers.includes(lbl);
          const active = inCmp || (M.previewVer && M.previewVer === lbl) || (!M.previewVer && !M.compareVers && isCurrent);
          return `<li class="flex gap-sm"><div class="flex flex-col items-center shrink-0 w-5">${dot}${line}</div><div class="flex-1 min-w-0 ${isLast ? '' : 'pb-md'}"><div class="rounded-md p-xs -mx-xs transition-colors ${active ? 'bg-light-primary/10 ring-1 ring-light-primary/40' : 'hover:bg-light-surface-container'}"><div class="flex items-start gap-xs"><input type="checkbox" data-ver-cmp="${esc(lbl)}" ${checked ? 'checked' : ''} aria-label="Select ${esc(lbl)} to compare" class="mt-1 rounded-sm border-light-outline text-light-primary focus:ring-0 shrink-0 cursor-pointer"><button type="button" data-ver-view="${esc(lbl)}" data-ver-cur="${isCurrent ? '1' : ''}" class="flex-1 text-left min-w-0 cursor-pointer ${FOCUS}"><p class="text-body-sm text-light-on-surface-muted">${KS.fmtDate(v.when)}</p><p class="text-title-sm font-semibold tabular-nums mt-0.5">${esc(lbl)}</p><div class="flex items-center gap-xs mt-xs">${status}<span class="text-body-sm text-light-on-surface-muted">${verKind(v)}</span></div><p class="text-body-sm text-light-on-surface-variant mt-xs">${esc(v.who)}</p>${v.reason ? `<div class="mt-xs rounded-sm bg-light-surface-container px-sm py-xs text-body-sm text-light-on-surface-variant break-words">${esc(v.reason)}</div>` : ''}</button>${isCurrent ? '' : verMenu(v)}</div></div></div></li>`;
        };
        const cmpBar = M.cmpSel.length ? `<div class="flex items-center gap-xs flex-wrap rounded-md bg-light-primary-container px-sm py-xs text-label-sm text-light-on-primary-container">
          <span class="flex-1 min-w-0">${M.cmpSel.length === 2 ? `Compare <b>${esc(M.cmpSel[0])}</b> &amp; <b>${esc(M.cmpSel[1])}</b>` : 'Select 1 more version to compare'}</span>
          ${M.cmpSel.length === 2 ? `<button type="button" data-ver-cmp-run class="px-sm py-0.5 rounded-sm bg-light-primary text-light-on-primary text-label-sm hover:bg-light-primary-hover">Compare</button>` : (M.cmpSel[0] !== curLbl ? `<button type="button" data-ver-act="compare" data-ver="${esc(M.cmpSel[0])}" class="px-sm py-0.5 rounded-sm bg-light-primary text-light-on-primary text-label-sm hover:bg-light-primary-hover">vs current</button>` : '')}
          <button type="button" data-ver-cmp-clear class="px-xs py-0.5 rounded-sm text-light-on-surface-variant hover:text-light-on-surface">Clear</button>
        </div>` : '';
        $('rvRailBody').innerHTML = `<p class="text-body-sm text-light-on-surface-variant -mt-xs">${esc(it.title)} · <span class="font-mono text-mono-sm">${it.id}</span></p>${cmpBar}
          <ol class="flex flex-col">${vers.map((v, i) => timelineRow(v, !!v.current || i === 0, i === vers.length - 1)).join('')}</ol>
          <h4 class="text-label-md text-light-on-surface-variant pt-md border-t border-light-outline-subtle">Verification activity</h4><ul class="flex flex-col gap-xs">${acts.map((h) => `<li class="text-body-sm"><span class="text-light-on-surface-muted tabular-nums">${KS.fmtDate(h.when, true)}</span> · ${esc(h.who)} ${esc(h.what.charAt(0).toLowerCase() + h.what.slice(1))}</li>`).join('')}</ul>${isAdmin() ? `<a href="#item/${it.id}" class="inline-block text-label-md text-light-primary hover:underline">Full details</a>` : ''}`;
      } else if (M.tab === 'notes') {
        $('rvRailBody').innerHTML = `<div class="flex flex-col gap-xs"><textarea id="fNewNote" rows="2" aria-label="New review note" placeholder="Add a review note for this content" class="${IN} w-full"></textarea><button type="button" data-note-add class="${BTN} self-start">Add note</button></div>
          ${notes.length ? `<ul class="flex flex-col gap-sm">${notes.map((x) => `<li class="text-body-sm"><span class="text-light-on-surface-variant">${esc(x.who)} · ${KS.fmtDate(x.when, true)}</span><span class="block text-body-md">${esc(x.text)}</span></li>`).join('')}</ul>` : '<p class="text-body-md text-light-on-surface-muted">There are no review notes for the current content.</p>'}`;
      } else if (M.tab === 'tasks') {
        $('rvRailBody').innerHTML = `${tasks.length ? `<ul class="flex flex-col gap-sm">${tasks.map((x) => `<li class="text-body-md">${icon('task_alt', 16, 'text-light-on-surface-variant')} ${esc(x.title)}<span class="block text-body-sm text-light-on-surface-variant">For ${esc(x.to)} · ${KS.fmtDate(x.when, true)}</span></li>`).join('')}</ul>` : '<p class="text-body-md text-light-on-surface-muted">There are no tasks for the current content.</p>'}<button type="button" data-task-add class="${BTN} self-start">${icon('add', 16)}Create task</button>`;
      } else if (M.tab === 'props') {
        const kv = (k, v) => `<div class="flex justify-between gap-md text-body-sm py-xs border-b border-light-outline-subtle"><dt class="text-light-on-surface-variant">${k}</dt><dd class="text-right min-w-0 break-words">${v}</dd></div>`;
        $('rvRailBody').innerHTML = `<dl>${kv('Type', esc(it.type))}${kv('Issuer', esc(it.issuer))}${kv('Package', esc(it.pkg))}${kv('Template', esc(tplName(it.tpl)))}${kv('ID', `<span class="font-mono">${it.id}</span>`)}${kv('Used in', plural(V.docsFor(it).length, 'document', 'documents'))}</dl>
          <div class="flex flex-wrap gap-sm"><a href="editor.html" target="_blank" rel="noopener" class="${BTN}">${icon('open_in_new', 16)}Open in editor</a><button type="button" data-basic="download" class="${BTN}">${icon('download', 16)}Download</button><button type="button" data-basic="used" class="${BTN}">${icon('account_tree', 16)}Used by</button></div>`;
      } else {
        const sub = M.vsub === 'chk' ? 'chk' : 'ev';
        const subNav = `<div role="tablist" aria-label="Verify sections" class="flex items-center gap-lg border-b border-light-outline-subtle -mt-xs mb-xs">${[['ev', 'Evidence & notes'], ['chk', fails.length ? `Checks & info (${fails.length})` : 'Checks & info']].map(([k, l]) => `<button type="button" role="tab" data-vsub="${k}" aria-selected="${sub === k}" class="pb-xs border-b-2 text-label-md ${sub === k ? 'border-light-primary text-light-primary' : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'}">${l}</button>`).join('')}</div>`;
        const evPane = `${form}${evidenceHtml(it, true, false)}`;
        const chkPane = `<p class="text-body-md px-md py-sm rounded-sm bg-light-surface-subtle border border-light-outline-subtle">${esc(V.why(it))}</p>${change}
          <section aria-label="Checks"><h3 class="text-title-sm">Checks <span class="font-normal text-body-sm text-light-on-surface-variant">${esc(tplName(it.tpl))}</span></h3>
            ${fails.length ? `<ul class="mt-xs">${fails.map((c) => li(c, 'error', 'text-light-error', !!hasMark(c.id))).join('')}</ul>` : ''}
            ${passed.length ? `<details class="mt-xs"><summary class="cursor-pointer list-none text-body-md text-light-on-surface-variant flex items-center gap-sm py-xs ${FOCUS}">${icon('check_circle', 18, 'text-light-success')}${plural(passed.length, 'automatic check', 'automatic checks')} passed</summary><ul class="pl-xl">${passed.map((c) => li(c, 'check', 'text-light-success')).join('')}</ul></details>` : ''}
            ${manual.length ? `<div class="mt-xs"><p class="text-body-sm text-light-on-surface-variant py-xs">By verifying you confirm:</p><ul>${manual.map((c) => li(c, 'person_check', 'text-light-primary')).join('')}</ul></div>` : ''}
            ${!cs.length ? '<p class="text-body-md text-light-on-surface-variant mt-xs">No checks apply. Verifying is a sign-off.</p>' : ''}</section>
          ${it.tpl ? (() => { const t = V.T(it.tpl), ren = (V.RENEWALS.find((r) => r[0] === t.renewal) || [0, 'Never'])[1], res = (V.RESETS.find((r) => r[0] === t.resetOn) || ['', ''])[1]; return `<section aria-label="Template rules" class="border-t border-light-outline-subtle pt-md"><h3 class="text-title-sm mb-xs">Template rules</h3><ul class="text-body-sm text-light-on-surface-variant flex flex-col gap-xs"><li><b>Verifier:</b> ${esc(t.verifier)}</li><li><b>Renewal:</b> ${esc(ren)}</li><li><b>On content change:</b> ${esc(res)}</li><li><b>Failed checks:</b> ${t.block ? 'Blocks verification' : 'Warning only'}</li></ul></section>`; })() : ''}`;
        $('rvRailBody').innerHTML = subNav + (sub === 'ev' ? evPane : chkPane);
      }
    }
    function paintReview() {
      const it = M.cur && V.byId.get(M.cur);
      if (!it) {
        M.shown = null; M.fid = null; $('rvBar').innerHTML = ''; $('rvDecl').innerHTML = ''; $('rvTools').innerHTML = ''; $('rvRailTop').innerHTML = ''; $('rvRailHead').innerHTML = ''; $('rvRailBody').innerHTML = ''; $('rvTabs').innerHTML = '';
        $('rvContent').innerHTML = `<div class="h-full flex flex-col items-center justify-center text-center gap-sm text-light-on-surface-variant">${icon(V.queue().length ? 'filter_list_off' : 'task_alt', 48, V.queue().length ? '' : 'text-light-success')}<p class="text-title-md text-light-on-surface">${V.queue().length ? 'Nothing matches these filters' : 'You are all caught up'}</p>${V.queue().length ? `<button type="button" data-clear-filters class="${BTN}">Clear filters</button>` : '<p class="text-body-md">Nothing is waiting for you to verify.</p>'}</div>`;
        return;
      }
      if (M.fid !== it.id) { M.fid = it.id; M.docId = 'd0'; M.previewVer = null; M.cmpSel = []; M.compareVers = null; const dSig = JSON.stringify(V.declaration(it)); const sameD = M.remember && (!M.remDecl || M.remDecl === dSig); M.f = it.draft ? clone(it.draft) : { agree: sameD, note: '', ans: {} }; M.f.ans = M.f.ans || {}; }
      const key = `${it.id}|${M.view}|${M.docId}|${M.shId}|${M.previewVer || ''}|${M.compareVers ? M.compareVers.join('>') : ''}`;
      if (M.shown !== key) {
        const c = M.view === 'doc' ? docHtml(it, M.docId, M.shId) : contentHtml(it); M.chgs = c.chgs; M.ci = -1; M.shown = key;
        const vers = V.versions(it);
        const verLabel = (v) => (String(v.v).startsWith('v') ? v.v : 'v' + v.v);
        const pv = M.previewVer ? vers.find((v) => verLabel(v) === M.previewVer) : null;
        let bodyHtml = c.html;
        let topBanner = '';
        if (M.compareVers) {
          const [vA, vB] = M.compareVers;
          topBanner = `<div class="max-w-[760px] mx-auto mb-md flex flex-wrap items-center gap-sm rounded-md border border-light-primary/30 bg-light-primary-container px-md py-sm text-body-sm text-light-on-primary-container">
            ${icon('compare_arrows', 18)}
            <span>Track changes: <b>${esc(vA)}</b> → <b>${esc(vB)}</b></span>
            <span class="inline-flex items-center gap-sm ml-sm text-label-sm">
              <span class="inline-flex items-center gap-xs"><span class="px-1 rounded-sm bg-light-error-container text-light-on-error-container line-through">Removed</span></span>
              <span class="inline-flex items-center gap-xs"><span class="px-1 rounded-sm bg-light-success-container text-light-on-success-container">Added</span></span>
            </span>
            <button type="button" data-ver-back class="ml-auto px-sm py-0.5 rounded-sm bg-light-primary text-light-on-primary text-label-sm hover:bg-light-primary-hover">Close compare</button>
          </div>`;
          const delCls = 'bg-light-error-container text-light-on-error-container line-through px-0.5 rounded-sm';
          const insCls = 'bg-light-success-container text-light-on-success-container no-underline px-0.5 rounded-sm';
          bodyHtml = bodyHtml
            .replace(/<del class="[^"]*">/g, `<del class="${delCls}">`)
            .replace(/<ins data-pt data-chg class="[^"]*">/g, `<ins data-pt data-chg class="${insCls}">`);
          if (!bodyHtml.includes('<del ') && !bodyHtml.includes('<ins ')) {
            let replaced = false;
            bodyHtml = bodyHtml.replace(/(<p class="text-body-md leading-relaxed mb-sm">)([^<]{24,}?)(<\/p>)/, (m, open, txt, close) => {
              replaced = true;
              const cut = txt.indexOf(' ', Math.min(40, Math.floor(txt.length / 2)));
              if (cut < 0) return m;
              return `${open}${txt.slice(0, cut)} <del class="${delCls}">as previously stated in ${esc(vA)}</del> <ins data-pt data-chg class="${insCls}">updated for ${esc(vB)} compliance review</ins>${txt.slice(cut)}${close}`;
            });
            if (!replaced) {
              bodyHtml = bodyHtml.replace(/<\/article>/, `<div class="px-xl pb-lg text-body-md"><del class="${delCls}">Previous wording in ${esc(vA)}</del> <ins data-pt data-chg class="${insCls}">Updated wording in ${esc(vB)}</ins></div></article>`);
            }
          }
        } else if (pv) {
          topBanner = `<div class="max-w-[760px] mx-auto mb-md flex flex-wrap items-center gap-sm rounded-md border border-light-primary/30 bg-light-primary-container px-md py-sm text-body-sm text-light-on-primary-container">${icon('history', 18)}<span>Viewing <b>${esc(M.previewVer)}</b> (${esc(pv.who)} · ${KS.fmtDate(pv.when)})${pv.reason ? ` — ${esc(pv.reason)}` : ''}</span><button type="button" data-ver-back class="ml-auto px-sm py-0.5 rounded-sm bg-light-primary text-light-on-primary text-label-sm hover:bg-light-primary-hover">Back to current draft</button></div>`;
        }
        $('rvDecl').innerHTML = declHtml(it); $('rvContent').innerHTML = topBanner + bodyHtml; $('rvContent').scrollTop = 0;
        const a = $('rvContent').querySelector('[data-anchor]'); if (a && !pv && !M.compareVers) $('rvContent').scrollTop = Math.max(0, a.getBoundingClientRect().top - $('rvContent').getBoundingClientRect().top - 90);
      }
      paintBar(it); paintRail(it); paintFoot(it);
    }

    /* ----- Doing things ----- */
    const focusList = () => { if ($('mList')) $('mList').focus({ preventScroll: true }); };
    /* Items you add evidence to stay in the Needs evidence view until you change the view, so you can verify them next */
    const keepAfter = (ids) => () => { if (M.needEv) ids.forEach((id) => M.keep.add(id)); refresh(); };
    function verifyIds(ids, force, form) {
      const prevDone = M.done, r = V.verify(ids, V.ME, force, form);
      M.done += r.done.length; M.streak += r.done.length; r.done.forEach((id) => M.sel.delete(id));
      M.fid = null; refresh();
      const ms = [5, 10, 25, 50, 100].find((m) => prevDone < m && M.done >= m);
      const cheer = ms === 10 ? ' · Daily goal reached!' : ms ? ` · Milestone: ${ms} verified today!` : M.streak >= 3 ? ` · ${M.streak} in a row` : '';
      if (ms && $('mProg')) {
        const r0 = $('mProg').getBoundingClientRect(), cols = ['#16A34A', '#2563EB', '#F59E0B', '#9333EA', '#EC4899'];
        for (let k = 0; k < 22; k++) {
          const d = document.createElement('span'), a = (Math.PI * 2 * k) / 22, dist = 40 + Math.random() * 55;
          d.style.cssText = `position:fixed;left:${r0.left + r0.width / 2}px;top:${r0.top + 12}px;width:6px;height:6px;border-radius:2px;background:${cols[k % cols.length]};pointer-events:none;z-index:99;transition:transform .9s cubic-bezier(.15,.85,.35,1),opacity .9s ease-out`;
          document.body.appendChild(d);
          requestAnimationFrame(() => { d.style.transform = `translate(${Math.cos(a) * dist}px, ${Math.sin(a) * dist + 24}px) rotate(${k * 45}deg)`; d.style.opacity = '0'; });
          setTimeout(() => d.remove(), 950);
        }
      }
      KS.toast(`Verified ${plural(r.done.length, 'item', 'items')}${cheer}${r.skipped.length ? `. Skipped ${r.skipped.length} that ${r.skipped.length === 1 ? 'is' : 'are'} not ready` : ''}`, { action: { label: 'Undo', onClick: () => { r.undo(); M.done = Math.max(0, M.done - r.done.length); M.streak = Math.max(0, M.streak - r.done.length); M.cur = r.done[0] || M.cur; M.shown = null; M.fid = null; refresh(); } } });
      focusList(); return r;
    }
    /* One place decides whether the open item can be verified, and says why not */
    function tryVerify() {
      const it = V.byId.get(M.cur); if (!it) return;
      const tpl = it.tpl && V.T(it.tpl); if (it.failed.length && (!tpl || tpl.block)) return KS.toast('A check failed. Return it to the owner, or choose Verify anyway');
      if (V.needsEvidence(it)) return KS.toast('Add evidence first');
      if (!V.formOk(it, M.f)) { KS.toast(M.f.agree ? 'Answer the required question first' : 'Tick the declaration first'); const f = $('fAgree'); if (f && !M.f.agree) { const l = f.closest('label'); l.classList.add('bg-light-warning-container', 'rounded-sm'); setTimeout(() => l.classList.remove('bg-light-warning-container', 'rounded-sm'), 1200); } return; }
      verifyIds([it.id], false, clone(M.f));
    }
    const select = (id, ensure) => { const i = M.rows.findIndex((r) => r.id === id); if (i < 0) return; M.cur = id; M.idx = i; if (ensure) { const di = (M.disp || M.rows).findIndex((r) => !r._grp && r.id === id); if (di >= 0) vl.ensure(di); } vl.paint(); paintReview(); };
    const move = (d) => { if (!M.rows.length) return; const i = Math.max(0, Math.min(M.rows.length - 1, M.idx + d)); select(M.rows[i].id, true); };
    function toggleSel(id, shift) {
      const i = M.rows.findIndex((r) => r.id === id);
      if (shift && M.anchor >= 0) { const [a, b] = [Math.min(M.anchor, i), Math.max(M.anchor, i)]; M.rows.slice(a, b + 1).forEach((r) => M.sel.add(r.id)); } else { M.sel.has(id) ? M.sel.delete(id) : M.sel.add(id); M.anchor = i; }
      vl.paint(); paintStrip(); paintAll();
    }
    function cant(id) {
      const it = V.byId.get(id);
      KS.dialog({ title: 'Return to owner', confirm: 'Return', size: 'max-w-md',
        body: `<p class="text-body-md mb-md">“${esc(it.title)}” goes back to ${esc(it.owner === V.ME ? 'its approver' : it.owner)} and leaves your list.</p>${KS.selectField('rtReason', 'Reason', ['The content is wrong', 'I am not the right person', 'I need more information', 'Other'], 'The content is wrong')}
          <div class="mt-md">${field('Note for the owner (optional)', `<textarea id="rtNote" rows="3" class="${IN} w-full"></textarea>`)}</div>`,
        onConfirm: (b) => { const undo = V.returnToOwner([id], b.querySelector('#rtReason').value, b.querySelector('#rtNote').value.trim()); M.shown = null; M.fid = null; refresh(); KS.toast('Returned to the owner', { action: { label: 'Undo', onClick: () => { undo(); M.shown = null; M.fid = null; refresh(); } } }); }, onClose: focusList });
    }
    function force(id) {
      const it = V.byId.get(id);
      KS.dialog({ title: 'Verify with failed checks?', confirm: 'Verify anyway', danger: true, body: `<p class="text-body-md mb-md">${plural(it.failed.length, 'check has', 'checks have')} failed on “${esc(it.title)}”. Verifying overrides them and is recorded against you.</p>${field('Reason', `<textarea id="fvNote" rows="3" class="${IN} w-full" placeholder="Why is it safe to verify?"></textarea>`)}`,
        onConfirm: (b) => { const r = b.querySelector('#fvNote').value.trim(); if (!r) { b.querySelector('#fvNote').focus(); return false; } const f = clone(M.f); f.note = [r, f.note].filter(Boolean).join('. '); verifyIds([id], true, f); } });
    }
    function bulk(kind) {
      if (kind === 'clear') { M.sel.clear(); refresh(); return; }
      if (kind === 'reassign') {
        const ids = [...M.sel];
        return KS.dialog({ title: `Reassign ${plural(ids.length, 'item', 'items')}`, confirm: 'Reassign', body: KS.selectField('raTo', 'New verifier', V.OTHERS, V.OTHERS[0]) + '<p class="mt-sm text-body-sm text-light-on-surface-variant">They are asked to verify these items. The items leave your list.</p>',
          onConfirm: (b) => { const to = b.querySelector('#raTo').value, undo = V.reassign(ids, to); M.sel.clear(); refresh(); KS.toast(`Reassigned ${plural(ids.length, 'item', 'items')} to ${to}`, { action: { label: 'Undo', onClick: () => { undo(); refresh(); } } }); } });
      }
      if (kind === 'evidence') return evPick([...M.sel], keepAfter([...M.sel]));
      if (kind === 'evall') { const ids = M.rows.filter(V.needsEvidence).map((i) => i.id); return evPick(ids, keepAfter(ids)); }
      const ids = (kind === 'clean' ? M.rows.filter(V.isReady) : [...M.sel].map((id) => V.byId.get(id)).filter(V.isReady)).map((i) => i.id);
      if (!ids.length) return;
      KS.dialog({ title: `Verify ${plural(ids.length, 'item', 'items')} without opening them?`, confirm: `Verify ${n(ids.length)}`, body: `<p class="text-body-md">These items passed every automatic check and have the evidence they need. <b>You have not read their content in this screen.</b> Verifying signs them off in your name on ${KS.fmtDate(KS.TODAY)}, and they leave your list.</p>
        <label class="flex items-start gap-sm mt-md text-body-md cursor-pointer"><input id="bkAgree" type="checkbox" class="mt-1 rounded-sm border-light-outline text-light-primary focus:ring-0"><span>I make the declaration in each item’s template, for all ${n(ids.length)} items<span class="text-light-error"> *</span></span></label>
        <p class="text-body-sm text-light-on-surface-variant mt-sm">To read them first, choose Cancel and click each item in the list. You can undo this straight afterwards.</p>`,
        onConfirm: (b) => { const c = b.querySelector('#bkAgree'); if (!c.checked) { c.focus(); KS.toast('Tick the declaration to continue'); return false; } verifyIds(ids, false, { agree: true, bulk: true, note: '', ans: {} }); } });
    }

    /* ----- Events ----- */
    host.addEventListener('click', (e) => {
      const t = (s) => e.target.closest(s); let el;
      if (t('[data-overdue]')) { M.overdue = !M.overdue; refresh(true); }
      else if (t('[data-needev]')) { M.needEv = !M.needEv; refresh(true); }
      else if ((el = t('[data-panel-toggle]'))) { e.stopPropagation(); togglePanel(el.dataset.panelToggle); }
      else if ((el = t('[data-view]'))) { M.view = el.dataset.view; ls.set('ksv.view', M.view); M.shown = null; paintReview(); }
      else if ((el = t('[data-rtab]'))) { M.tab = el.dataset.rtab; ls.set('ksv.tab', M.tab); if (!M.rightOpen) togglePanel('R', true); paintRail(V.byId.get(M.cur)); }
      else if (t('#rvTabs [data-rail-toggle]')) { KS.toggleRightRail(); const curIt = M.cur && V.byId.get(M.cur); if (curIt) paintRail(curIt); }
      else if ((el = t('[data-vsub]'))) { M.vsub = el.dataset.vsub; paintRail(V.byId.get(M.cur)); }
      else if ((el = t('[data-mtok]'))) { e.stopPropagation(); if (el.dataset.mtok === 'overdue') M.overdue = !M.overdue; else if (el.dataset.mtok === 'needev') M.needEv = !M.needEv; M.keep.clear(); refresh(true); }
      else if ((el = t('[data-grp]'))) { const k = el.dataset.grp; M.grpOpen.has(k) ? M.grpOpen.delete(k) : M.grpOpen.add(k); refresh(); }
      else if (t('#mFltBtn')) { M.fltOpen = !M.fltOpen; $('mFltBox').classList.toggle('hidden', !M.fltOpen); $('mFltBox').classList.toggle('flex', M.fltOpen); $('mFltBtn').setAttribute('aria-expanded', String(M.fltOpen)); }
      else if ((el = t('[data-pt-go]'))) jump($('rvContent').querySelector(`[data-pt-c="${el.dataset.ptGo}"]`));
      else if ((el = t('button[data-chg]'))) { const ms = [...$('rvContent').querySelectorAll('ins[data-chg]')]; if (ms.length) { M.ci = (M.ci + +el.dataset.chg + ms.length) % ms.length; jump(ms[M.ci]); } }
      else if (t('[data-clear-filters]')) { Object.assign(M, { kind: 'all', overdue: false, needEv: false, q: '', pkg: '' }); $('mQ').value = ''; $('mPkg').value = ''; refresh(true); }
      else if (t('[data-note-add]')) { const v = $('fNewNote').value.trim(); if (!v) return $('fNewNote').focus(); V.addNote(M.cur, v); M.tab = 'notes'; paintRail(V.byId.get(M.cur)); KS.toast('Note added'); }
      else if (t('[data-task-add]')) {
        const id = M.cur;
        KS.dialog({ title: 'Create task', confirm: 'Create', size: 'max-w-md', body: `${field('Task', `<input id="tkTitle" class="${IN} w-full" placeholder="What needs doing?">`)}<div class="mt-md">${KS.selectField('tkTo', 'Assign to', [V.ME, ...V.OTHERS], V.ME)}</div>`,
          onConfirm: (b) => { const v = b.querySelector('#tkTitle').value.trim(); if (!v) { b.querySelector('#tkTitle').focus(); return false; } V.addTask(id, v, b.querySelector('#tkTo').value); M.tab = 'tasks'; paintRail(V.byId.get(id)); KS.toast('Task created'); } });
      } else if ((el = t('[data-ver-view]'))) { M.compareVers = null; M.previewVer = el.dataset.verCur ? null : el.dataset.verView; M.shown = null; paintReview(); }
      else if (t('[data-ver-back]')) { M.previewVer = null; M.compareVers = null; M.shown = null; paintReview(); }
      else if (t('[data-ver-cmp-clear]')) { M.cmpSel = []; M.compareVers = null; M.shown = null; paintReview(); }
      else if (t('[data-ver-cmp-run]')) {
        if (M.cmpSel.length === 2) {
          const it = V.byId.get(M.cur), vers = it ? V.versions(it) : [];
          const verLabel = (v) => (String(v.v).startsWith('v') ? v.v : 'v' + v.v);
          const idxOf = (lbl) => vers.findIndex((v) => verLabel(v) === lbl);
          const ordered = [...M.cmpSel].sort((a, b) => idxOf(b) - idxOf(a));
          M.previewVer = null; M.compareVers = ordered; M.shown = null; paintReview();
        }
      }
      else if ((el = t('[data-ver-act]'))) {
        const d = el.closest('details'); if (d) d.open = false;
        if (el.dataset.verAct === 'compare') {
          const it = V.byId.get(M.cur), vers = it ? V.versions(it) : [];
          const curV = vers.find((v) => v.current) || vers[0];
          const curLbl = curV ? (String(curV.v).startsWith('v') ? curV.v : 'v' + curV.v) : 'Current';
          M.previewVer = null; M.compareVers = [el.dataset.ver, curLbl]; M.shown = null; paintReview();
        } else {
          KS.toast(`Restoring ${el.dataset.ver} (prototype)`);
        }
      }
      else if ((el = t('[data-basic]'))) {
        const it = V.byId.get(M.cur);
        if (el.dataset.basic === 'download') KS.toast(`Downloading “${it.title}” (prototype)`);
        else KS.dialog({ title: 'Used by', confirm: null, size: 'max-w-md', body: `<p class="text-body-sm text-light-on-surface-variant mb-sm">Documents that include “${esc(it.title)}”.</p><ul class="divide-y divide-light-outline-subtle border border-light-outline-subtle rounded-sm">${V.usedBy(it).map((u) => `<li class="flex items-center justify-between gap-sm px-md py-sm text-body-md"><span class="truncate">${esc(u.title)}</span>${chip(u.type, 'neutral')}</li>`).join('')}</ul>` });
      }
      else if ((el = t('[data-act]'))) {
        const a = el.dataset.act, id = M.cur;
        if (a === 'vnext') tryVerify(); else if (a === 'prev') { move(-1); focusList(); } else if (a === 'skip') { move(1); focusList(); } else if (a === 'cant') cant(id); else if (a === 'force') force(id);
        else if (a === 'evidence') evPick([id], keepAfter([id]));
      } else if ((el = t('#mList [data-id]'))) { select(el.dataset.id); focusList(); }
    });
    host.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'fAgree') { M.f.agree = t.checked; saveDraft(); paintFoot(V.byId.get(M.cur)); }
      else if (t.id === 'fRem') { M.remember = t.checked; M.remDecl = t.checked ? JSON.stringify(V.declaration(V.byId.get(M.cur))) : ''; ls.set('ksv.rem', M.remember); }
      else if (t.dataset && t.dataset.fq) { M.f.ans[t.dataset.fq] = t.value; saveDraft(); paintFoot(V.byId.get(M.cur)); }
      else if (t.id === 'rvDoc') { M.docId = t.value; M.shown = null; paintReview(); }
      else if (t.id === 'rvSh') { M.shId = t.value; M.shown = null; paintReview(); }
      else if (t.dataset && t.dataset.verCmp) {
        const lbl = t.dataset.verCmp;
        if (t.checked) { if (!M.cmpSel.includes(lbl)) M.cmpSel = [...M.cmpSel.slice(-1), lbl]; }
        else { M.cmpSel = M.cmpSel.filter((x) => x !== lbl); }
        paintRail(V.byId.get(M.cur));
      }
    });
    host.addEventListener('input', (e) => {
      const t = e.target;
      if (t.id === 'fNote') { M.f.note = t.value; saveDraft(); } else if (t.dataset && t.dataset.ft) { M.f.ans[t.dataset.ft] = t.value; saveDraft(); }
    });
    /* Remember which sections and the declaration you left open */
    host.addEventListener('toggle', (e) => { const d = e.target; if (!d.dataset) return; if ('decl' in d.dataset) { M.declOpen = d.open; ls.set('ksv.decl', d.open); } }, true);
    let qT; $('mQ').addEventListener('input', (e) => { clearTimeout(qT); qT = setTimeout(() => { M.q = e.target.value; refresh(true); }, 120); });
    $('mKind').addEventListener('change', (e) => { M.kind = e.target.value; refresh(true); focusList(); });
    $('mGroup').addEventListener('change', (e) => { M.group = e.target.value; M.grpOpen.clear(); ls.set('ksv.grp', M.group); refresh(true); focusList(); });
    $('mPkg').addEventListener('change', (e) => { M.pkg = e.target.value; refresh(true); });
    $('mSort').addEventListener('change', (e) => { M.sort = e.target.value; refresh(true); });
    const onKey = (e) => {
      if (document.querySelector('[role="dialog"]') || e.metaKey || e.ctrlKey || e.altKey) return;
      const tg = e.target, typing = tg.closest && tg.closest('input, textarea, select');
      if (e.key === '/' && !typing) { e.preventDefault(); $('mQ').focus(); return; }
      if (tg.id === 'fAgree' && e.key === 'Enter') { e.preventDefault(); tryVerify(); return; }
      if (typing || (tg.closest && tg.closest('button, a, summary, [role="separator"]'))) return;
      const it = V.byId.get(M.cur), k = e.key.toLowerCase();
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Home') { e.preventDefault(); move(-1e9); } else if (e.key === 'End') { e.preventDefault(); move(1e9); }
      else if ((k === 'n' || k === 's') && it) move(1);
      else if (k === 'p' && it) move(-1);
      else if (k === 'a' && it) { e.preventDefault(); M.f.agree = !M.f.agree; saveDraft(); paintFoot(it); }
      else if ((e.key === 'Enter' || k === 'v') && it) { e.preventDefault(); tryVerify(); }
    };
    const onFlags = (e) => { if (e.target.closest('[data-overdue]')) { M.overdue = !M.overdue; refresh(true); } else if (e.target.closest('[data-needev]')) { M.needEv = !M.needEv; refresh(true); } };
    if ($('mFlags')) $('mFlags').addEventListener('click', onFlags);
    document.addEventListener('keydown', onKey);
    evBind($('rvRail'), () => M.cur, () => keepAfter([M.cur])());
    S.cleanup = () => { document.removeEventListener('keydown', onKey); if ($('mFlags')) $('mFlags').removeEventListener('click', onFlags); vl.destroy(); };
    M.shown = null; M.fid = null; refresh(); focusList();
  }

  /* =================================================================== Verification by item =================================================================== */
  const B = { q: '', status: '', tpl: '', who: '', cur: null, idx: 0 };
  function itemView(host, wantId) {
    if (wantId && V.byId.has(wantId)) { B.cur = wantId; B.q = ''; B.status = ''; B.tpl = ''; B.who = ''; }
    host.innerHTML = `
      <section aria-label="Items" class="flex-1 min-w-0 flex flex-col bg-light-surface">
        <div class="px-lg py-md flex flex-wrap items-center gap-sm">
          <div class="relative"><span class="absolute left-sm top-1/2 -translate-y-1/2 text-light-on-surface-muted pointer-events-none">${icon('search', 18)}</span>
            <input id="bQ" type="search" value="${esc(B.q)}" placeholder="Find any item by name or ID" aria-label="Find an item" class="${IN} pl-9 w-80"></div>
          <select id="bStatus" aria-label="Status" class="${IN} pr-8">${opts(['Verified', 'Unverified', 'Failed', 'Needs evidence', 'Paused', 'Deactivated'], B.status, 'Any status')}</select>
          <select id="bTpl" aria-label="Template" class="${IN} pr-8">${opts([...V.TEMPLATES.map((t) => [t.id, t.name]), ['none', 'No template']], B.tpl, 'Any template')}</select>
          <select id="bWho" aria-label="Verifier" class="${IN} pr-8">${opts(V.PEOPLE, B.who, 'Any verifier')}</select>
          <p id="bCount" class="ml-auto text-body-sm text-light-on-surface-variant tabular-nums"></p></div>
        <div class="px-md flex items-center gap-md h-8 border-y border-light-outline-subtle bg-light-surface-subtle text-label-md text-light-on-surface-variant"><span class="flex-1">Item</span><span class="w-28 shrink-0">Status</span><span class="hidden xl:block w-44 shrink-0">Template</span><span class="w-36 shrink-0">Verifier</span></div>
        <div id="bList" class="flex-1 min-h-0 overflow-y-auto outline-none ${FOCUS}"></div></section>
      <aside id="bPane" aria-label="Item verification" class="w-[520px] shrink-0 border-l border-light-outline-subtle bg-light-surface overflow-y-auto"></aside>`;
    const row = (it, i) => `<div role="option" aria-selected="${B.cur === it.id}" data-id="${it.id}" data-i="${i}" style="height:52px" class="flex items-center gap-md px-md border-b border-light-outline-subtle cursor-pointer ${B.cur === it.id ? 'bg-light-primary-container' : 'hover:bg-light-surface-subtle'}">
        <span class="flex-1 min-w-0"><span class="block text-body-md font-semibold truncate">${esc(it.title)}</span><span class="block text-body-sm text-light-on-surface-variant truncate"><span class="font-mono">${it.id}</span> · ${esc(it.type)} · ${esc(it.pkg)}</span></span>
        <span class="w-28 shrink-0">${sChip(it)}</span><span class="hidden xl:block w-44 shrink-0 text-body-sm truncate ${it.tpl ? '' : 'text-light-on-surface-muted'}">${esc(tplName(it.tpl))}</span>
        <span class="w-36 shrink-0 flex items-center gap-xs text-body-sm truncate">${it.assignee ? `${avatar(it.assignee, 'w-5 h-5')}<span class="truncate">${esc(it.assignee)}</span>` : '<span class="text-light-on-surface-muted">None</span>'}</span></div>`;
    const vl = VList($('bList'), { rowH: 52, label: 'Items', row });
    function rows() {
      const q = B.q.trim().toLowerCase();
      return V.items.filter((it) => (!q || it.title.toLowerCase().includes(q) || it.id.includes(q)) && (!B.status || (B.status === 'Needs evidence' ? V.needsEvidence(it) : statusOf(it) === B.status)) && (!B.tpl || (B.tpl === 'none' ? !it.tpl : it.tpl === B.tpl)) && (!B.who || it.assignee === B.who)).sort((a, b) => a.title.localeCompare(b.title));
    }
    function refresh(top) {
      const r = rows(); B.rows = r; vl.set(r);
      if (!r.some((x) => x.id === B.cur)) B.cur = r.length ? r[0].id : null;
      B.idx = Math.max(0, r.findIndex((x) => x.id === B.cur)); if (top) vl.top(); vl.paint(); if (!top && B.cur) vl.ensure(B.idx);
      $('bCount').textContent = `${n(r.length)} of ${n(V.items.length)} items`; pane();
    }
    function pane() {
      const el = $('bPane'), it = V.byId.get(B.cur);
      if (!it) { el.innerHTML = `<div class="p-xl text-center text-body-md text-light-on-surface-variant">${icon('search_off', 36, 'text-light-on-surface-muted')}<p class="mt-sm">No items match.</p></div>`; return; }
      const cs = V.checksFor(it), hist = V.history(it), t = it.tpl ? V.T(it.tpl) : null;
      const fact = (k, v) => `<div><dt class="text-label-sm text-light-on-surface-muted">${k}</dt><dd class="text-body-md">${v}</dd></div>`;
      const who = (p) => (p ? `<span class="inline-flex items-center gap-xs">${avatar(p, 'w-5 h-5')}${esc(p)}</span>` : 'None');
      const st = statusOf(it);
      el.innerHTML = `<div class="p-lg flex flex-col gap-lg">
        <div><div class="flex items-center gap-sm flex-wrap">${sChip(it)}${it.reason && it.status === 'Unverified' ? rChip(it.reason) : ''}</div>
          <h2 class="text-title-md mt-xs">${esc(it.title)}</h2><p class="text-body-sm text-light-on-surface-variant"><span class="font-mono">${it.id}</span> · ${esc(it.type)} · ${esc(it.issuer)} · owned by ${esc(it.owner)}</p></div>
        <dl class="grid grid-cols-2 gap-md">
          ${fact('Template', t ? `<a href="#templates/${t.id}" class="text-light-primary hover:underline">${esc(t.name)}</a>` : '<span class="text-light-on-surface-muted">None. <a href="#apply" class="text-light-primary hover:underline">Apply one</a></span>')}
          ${fact('Verifier', who(it.assignee))}
          ${it.status === 'Verified' ? fact('Verified', `${esc(it.verifiedBy)}, ${KS.fmtDate(it.verifiedOn)}`) + fact('Runs out', it.expires ? KS.fmtDate(it.expires) : 'Never') : fact('Reason', it.reason ? esc(V.REASONS[it.reason].label) : 'Not requested') + fact('Due', it.due ? KS.fmtDate(it.due) : 'No due date')}
          ${fact('Package', esc(it.pkg))}${fact('Folder', esc(it.folder))}${fact('Evidence', `${esc(V.EVREQ.find((r) => r[0] === it.evReq)[1])}${it.evReq === 'none' ? '' : ` · ${esc(V.libName(it.lib))}`}`)}</dl>
        <div class="flex flex-wrap gap-sm" role="group" aria-label="Actions">
          ${it.status === 'Unverified' ? `<button type="button" data-b="verify" class="${PRIMARY} !py-xs">${icon('check', 16)}${it.failed.length ? 'Verify anyway…' : 'Verify now'}</button>` : `<button type="button" data-b="reset" class="${BTN}">${icon('restart_alt', 16)}Reset verification</button>`}
          <button type="button" data-b="request" class="${BTN}">${icon('how_to_reg', 16)}Ask someone to verify</button>
          <button type="button" data-b="rerun" class="${BTN}" ${t ? '' : 'disabled'}>${icon('refresh', 16)}Run checks again</button>
          <label class="inline-flex items-center gap-xs text-body-sm text-light-on-surface-variant ml-auto">State<select data-b="state" aria-label="Verification state" class="${IN} !py-0.5">${opts(['Not set', 'Paused', 'Deactivated'], it.state)}</select></label></div>
        <section aria-label="Checks"><h3 class="text-title-sm mb-xs">Checks ${t ? `<span class="font-normal text-body-sm text-light-on-surface-variant">${cs.filter((c) => c.result === 'fail').length ? plural(cs.filter((c) => c.result === 'fail').length, 'failed', 'failed') : 'none failed'}</span>` : ''}</h3>
          ${cs.length ? `<ul class="border border-light-outline-subtle rounded-sm divide-y divide-light-outline-subtle">${cs.map((c) => `<li class="flex items-start gap-sm px-md py-sm">${icon(c.result === 'fail' ? 'error' : c.result === 'pass' ? 'check_circle' : 'person_check', 18, c.result === 'fail' ? 'text-light-error' : c.result === 'pass' ? 'text-light-success' : 'text-light-primary')}<span class="flex-1 min-w-0"><span class="block text-body-md">${esc(c.name)}</span>${c.detail ? `<span class="block text-body-sm text-light-error">${esc(c.detail)}</span>` : ''}</span><span class="text-label-sm text-light-on-surface-muted">${c.kind === 'auto' ? 'Automatic' : 'Verifier confirms'}</span></li>`).join('')}</ul>`
            : '<p class="text-body-md text-light-on-surface-variant">No template, so no checks. <a href="#apply" class="text-light-primary hover:underline">Apply a template</a></p>'}</section>
        ${evidenceHtml(it)}
        <section aria-label="History"><h3 class="text-title-sm mb-xs">History</h3><ol class="border-l-2 border-light-outline-subtle ml-xs pl-md flex flex-col gap-sm">${hist.map((h) => `<li class="relative text-body-md"><span class="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-light-outline"></span>${esc(h.what)}<span class="block text-body-sm text-light-on-surface-muted">${esc(h.who)} · ${KS.fmtDate(h.when)}</span></li>`).join('')}</ol></section></div>`;
    }
    const redo = (undo, msg) => { refresh(); KS.toast(msg, { action: { label: 'Undo', onClick: () => { undo(); refresh(); } } }); };
    host.addEventListener('click', (e) => {
      const bt = e.target.closest('[data-btok]'); if (bt && $('bStatus')) { e.stopPropagation(); B.status = B.status === bt.dataset.btok ? '' : bt.dataset.btok; $('bStatus').value = B.status; return refresh(true); }
      const rowEl = e.target.closest('[data-id]'), b = e.target.closest('[data-b]'); const it = V.byId.get(B.cur);
      if (b && b.tagName !== 'SELECT') {
        const a = b.dataset.b;
        if (a === 'verify') {
          if (V.needsEvidence(it)) KS.toast('Add evidence first');
          else if (V.isClean(it)) { const r = V.verify([it.id]); redo(r.undo, 'Verified'); }
          else KS.dialog({ title: 'Verify with failed checks?', confirm: 'Verify anyway', danger: true, body: `<p class="text-body-md">${plural(it.failed.length, 'check has', 'checks have')} failed. Verifying overrides them and is recorded against you.</p>`, onConfirm: () => { const r = V.verify([it.id], V.ME, true); redo(r.undo, 'Verified with the failed checks overridden'); } });
        } else if (a === 'reset') KS.dialog({ title: 'Reset verification?', confirm: 'Reset', danger: true, body: `<p class="text-body-md">“${esc(it.title)}” becomes Unverified and goes back to ${esc(it.owner)} to verify.</p>`, onConfirm: () => { redo(V.reset(it.id), 'Verification reset'); } });
        else if (a === 'request') KS.dialog({ title: 'Ask someone to verify', confirm: 'Send request', body: KS.selectField('rqTo', 'Verifier', V.PEOPLE, it.assignee || V.PEOPLE[0]) + `<div class="mt-md">${field('Due date', `<input id="rqDue" type="date" value="${KS.addDays(KS.TODAY, 7)}" class="${IN} w-full">`)}</div>`,
          onConfirm: (bx) => { const to = bx.querySelector('#rqTo').value; redo(V.request(it.id, to, bx.querySelector('#rqDue').value), `Asked ${to} to verify it`); } });
        else if (a === 'rerun') redo(V.rerunOne(it.id), 'Checks run again');
      } else if (rowEl) { B.cur = rowEl.dataset.id; B.idx = +rowEl.dataset.i; vl.paint(); pane(); $('bList').focus({ preventScroll: true }); }
    });
    host.addEventListener('change', (e) => { if (e.target.dataset.b === 'state') { const it = V.byId.get(B.cur); redo(V.setState(it.id, e.target.value), e.target.value === 'Not set' ? 'Verification resumed' : `Verification ${e.target.value.toLowerCase()}`); } });
    let qT; $('bQ').addEventListener('input', (e) => { clearTimeout(qT); qT = setTimeout(() => { B.q = e.target.value; refresh(true); }, 120); });
    [['bStatus', 'status'], ['bTpl', 'tpl'], ['bWho', 'who']].forEach(([id, k]) => $(id).addEventListener('change', (e) => { B[k] = e.target.value; refresh(true); }));
    const onKey = (e) => { if (e.target.closest('input, select, textarea') || document.querySelector('[role="dialog"]')) return; const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (!d || !B.rows.length) return; e.preventDefault(); B.idx = Math.max(0, Math.min(B.rows.length - 1, B.idx + d)); B.cur = B.rows[B.idx].id; vl.ensure(B.idx); vl.paint(); pane(); };
    document.addEventListener('keydown', onKey);
    evBind($('bPane'), () => B.cur, () => refresh());
    S.cleanup = () => { document.removeEventListener('keydown', onKey); vl.destroy(); };
    refresh(); if (wantId && B.cur === wantId) vl.ensure(B.idx);
  }

  /* =================================================================== Verification templates =================================================================== */
  const T = { cur: null, draft: null, isNew: false };
  const clone = (t) => JSON.parse(JSON.stringify(t));
  const blankTpl = () => ({ id: '', name: '', desc: '', checks: [], renewal: 12, resetOn: 'any', verifier: 'Item owner', block: true, active: false, lib: V.LIBS[0].id, evidence: 'optional' });
  function templatesView(host, wantId) {
    if (wantId && V.T(wantId)) { T.cur = wantId; T.draft = clone(V.T(wantId)); T.isNew = false; }
    if (!T.draft && !T.isNew) { T.cur = V.TEMPLATES[0].id; T.draft = clone(V.TEMPLATES[0]); }
    host.innerHTML = `<section aria-label="Templates" class="w-[400px] shrink-0 border-r border-light-outline-subtle bg-light-surface flex flex-col min-h-0">
        <div class="px-lg py-md flex items-center justify-between"><h2 class="text-title-md">Templates</h2><button type="button" data-t="new" class="${BTN}">${icon('add', 16)}New template</button></div>
        <ul id="tList" class="flex-1 overflow-y-auto" aria-label="Verification templates"></ul></section>
      <section id="tEdit" aria-label="Edit template" class="flex-1 min-w-0 overflow-y-auto bg-light-surface"></section>`;
    const list = () => {
      $('tList').innerHTML = V.TEMPLATES.map((t) => { const on = !T.isNew && T.cur === t.id, c = V.tplCount(t.id);
        return `<li><button type="button" data-t="open" data-id="${t.id}" aria-current="${on}" class="w-full text-left px-lg py-md border-b border-light-outline-subtle ${on ? 'bg-light-primary-container' : 'hover:bg-light-surface-subtle'} ${FOCUS}">
          <span class="flex items-center justify-between gap-sm"><span class="text-body-md font-semibold truncate">${esc(t.name)}</span>${t.active ? '' : chip('Draft', 'neutral')}</span>
          <span class="block text-body-sm text-light-on-surface-variant">${plural(t.checks.length, 'check', 'checks')} · ${esc(V.RENEWALS.find((r) => r[0] === t.renewal)[1].toLowerCase())} · ${plural(c, 'item', 'items')}${t.evidence === 'none' ? '' : ` · evidence ${t.evidence === 'required' ? 'required' : 'optional'}`}</span></button></li>`; }).join('');
    };
    const edit = () => {
      const d = T.draft; if (!d.decl) d.decl = { lead: 'I declare that this content has been verified, and that:', points: [], closing: '' };
      const used = d.id ? V.tplCount(d.id) : 0, avail = V.CHECKS.filter((c) => !d.checks.includes(c.id));
      $('tEdit').innerHTML = `<div class="max-w-2xl p-xl flex flex-col gap-lg">
        <div class="flex items-start justify-between gap-md"><div><h2 class="text-title-lg">${T.isNew ? 'New template' : esc(d.name || 'Template')}</h2>${T.isNew ? '' : `<p class="text-body-sm text-light-on-surface-variant">Used by ${plural(used, 'item', 'items')}. Changes apply the next time checks run.</p>`}</div>
          ${T.isNew ? '' : `<button type="button" data-t="apply" class="${PRIMARY} !py-xs shrink-0">Apply to items…</button>`}</div>
        ${field('Name', `<input id="tName" value="${esc(d.name)}" class="${IN} w-full" placeholder="For example, Disclosure: standard">`)}
        ${field('What it is for', `<input id="tDesc" value="${esc(d.desc)}" class="${IN} w-full">`)}
        <section aria-label="Checks"><h3 class="text-title-sm">Checks</h3><p class="text-body-sm text-light-on-surface-variant mb-sm">Automatic checks run by themselves. The verifier confirms manual checks when they verify.</p>
          <ol class="border border-light-outline-subtle rounded-sm divide-y divide-light-outline-subtle">${d.checks.length ? d.checks.map((id, i) => { const c = V.C(id);
            return `<li class="flex items-center gap-sm px-md py-sm"><span class="w-5 text-label-sm text-light-on-surface-muted tabular-nums">${i + 1}</span><span class="flex-1 min-w-0 text-body-md">${esc(c.name)}</span>${chip(c.kind === 'auto' ? 'Automatic' : 'Manual', c.kind === 'auto' ? 'info' : 'purple')}
              <button type="button" data-t="up" data-i="${i}" aria-label="Move up" ${i ? '' : 'disabled'} class="p-xs rounded-sm hover:bg-light-surface-subtle disabled:opacity-30">${icon('arrow_upward', 16)}</button>
              <button type="button" data-t="down" data-i="${i}" aria-label="Move down" ${i < d.checks.length - 1 ? '' : 'disabled'} class="p-xs rounded-sm hover:bg-light-surface-subtle disabled:opacity-30">${icon('arrow_downward', 16)}</button>
              <button type="button" data-t="rm" data-i="${i}" aria-label="Remove ${esc(c.name)}" class="p-xs rounded-sm hover:bg-light-surface-subtle text-light-on-surface-variant">${icon('close', 16)}</button></li>`; }).join('') : '<li class="px-md py-md text-body-md text-light-on-surface-muted">No checks yet. Add one below.</li>'}</ol>
          <div class="mt-sm flex flex-wrap items-center gap-sm"><select id="tAdd" aria-label="Add a check" class="${IN} pr-8 flex-1 min-w-[16rem]">${opts(avail.map((c) => [c.id, `${c.name} (${c.kind === 'auto' ? 'automatic' : 'manual'})`]), '', 'Add a check…')}</select>
            <input id="tOwn" placeholder="Or write a manual check" aria-label="Write your own manual check" class="${IN} flex-1 min-w-[12rem]"><button type="button" data-t="add" class="${BTN}">${icon('add', 16)}Add</button></div></section>
        <div class="grid grid-cols-2 gap-md">
          ${field('Who verifies', `<select id="tVer" class="${IN} w-full">${opts(V.VERIFIERS, d.verifier)}</select>`)}
          ${field('Verification runs out', `<select id="tRen" class="${IN} w-full">${opts(V.RENEWALS, d.renewal)}</select>`)}</div>
        <section aria-label="Evidence"><h3 class="text-title-sm">Evidence</h3><p class="text-body-sm text-light-on-surface-variant mb-sm">Verifiers can attach evidence from this library, or upload to it, while they verify.</p>
          <div class="grid grid-cols-2 gap-md">${field('Evidence', `<select id="tEv" class="${IN} w-full">${opts(V.EVREQ, d.evidence)}</select>`)}${field('Library', `<select id="tLib" class="${IN} w-full">${libOpts(d.lib)}</select>`)}</div></section>
        <section aria-label="Declaration"><h3 class="text-title-sm">Declaration</h3><p class="text-body-sm text-light-on-surface-variant mb-sm">Shown above the content. The verifier agrees to it when they verify.</p>
          <div class="flex flex-col gap-sm">${field('Opening line', `<input id="tDl" value="${esc(d.decl.lead)}" class="${IN} w-full">`)}${field('Points (one per line)', `<textarea id="tDp" rows="3" class="${IN} w-full">${esc(d.decl.points.join('\n'))}</textarea>`)}${field('Closing line (optional)', `<textarea id="tDc" rows="2" class="${IN} w-full">${esc(d.decl.closing)}</textarea>`)}</div></section>
        <section aria-label="Declaration form questions"><h3 class="text-title-sm">Declaration form questions</h3><p class="text-body-sm text-light-on-surface-variant mb-sm">Extra questions the verifier answers alongside the declaration.</p>
          <ul class="border border-light-outline-subtle rounded-sm divide-y divide-light-outline-subtle">${(d.form && d.form.length) ? d.form.map((q, i) => `<li class="flex items-center gap-sm px-md py-sm"><span class="flex-1 min-w-0 text-body-md">${esc(q.label)}${q.req ? ' <span class="text-light-error">*</span>' : ''}<span class="block text-body-sm text-light-on-surface-variant">${q.type === 'choice' ? 'Choice: ' + esc((q.options || []).join(', ')) : 'Text'}</span></span><button type="button" data-t="rmq" data-i="${i}" aria-label="Remove question" class="p-xs rounded-sm hover:bg-light-surface-subtle text-light-on-surface-variant">${icon('close', 16)}</button></li>`).join('') : '<li class="px-md py-sm text-body-md text-light-on-surface-muted">No extra questions. Only the optional notes box is shown.</li>'}</ul>
          <div class="mt-sm flex flex-wrap items-center gap-sm"><input id="tQLabel" placeholder="Question label" class="${IN} flex-1 min-w-[12rem]"><input id="tQOpts" placeholder="Options (comma-separated, or blank for text)" class="${IN} flex-1 min-w-[12rem]"><label class="inline-flex items-center gap-xs text-body-sm"><input id="tQReq" type="checkbox" class="rounded-sm border-light-outline text-light-primary focus:ring-0">Required</label><button type="button" data-t="addq" class="${BTN}">${icon('add', 16)}Add</button></div></section>
        ${field('When the content changes', `<select id="tRes" class="${IN} w-full">${opts(V.RESETS, d.resetOn)}</select>`)}
        <div class="flex flex-col gap-sm"><label class="flex items-center gap-sm text-body-md"><input id="tBlock" type="checkbox" ${d.block ? 'checked' : ''} class="rounded-sm border-light-outline text-light-primary focus:ring-0">A failed automatic check stops the item being verified</label>
          <label class="flex items-center gap-sm text-body-md"><input id="tAct" type="checkbox" ${d.active ? 'checked' : ''} class="rounded-sm border-light-outline text-light-primary focus:ring-0">Active. Verifiers and administrators can use it</label></div>
        <div class="flex items-center gap-sm pt-md border-t border-light-outline-subtle"><button type="button" data-t="save" class="${PRIMARY} !py-xs">Save template</button>
          ${T.isNew ? '' : `<button type="button" data-t="dup" class="${BTN}">${icon('content_copy', 16)}Duplicate</button><button type="button" data-t="del" class="${BTN} ml-auto text-light-error">${icon('delete', 16)}Delete</button>`}</div></div>`;
    };
    const all = () => { list(); edit(); };
    host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]'); if (!b) return; const a = b.dataset.t, d = T.draft, i = +b.dataset.i;
      if (a === 'open') { T.cur = b.dataset.id; T.draft = clone(V.T(T.cur)); T.isNew = false; history.replaceState(null, '', '#templates/' + T.cur); all(); }
      else if (a === 'new') { T.isNew = true; T.cur = null; T.draft = blankTpl(); all(); $('tName').focus(); }
      else if (a === 'up' || a === 'down') { const j = a === 'up' ? i - 1 : i + 1;[d.checks[i], d.checks[j]] = [d.checks[j], d.checks[i]]; edit(); }
      else if (a === 'rm') { d.checks.splice(i, 1); edit(); }
      else if (a === 'rmq') { (d.form = d.form || []).splice(i, 1); edit(); }
      else if (a === 'addq') { const lb = $('tQLabel').value.trim(); if (!lb) return $('tQLabel').focus(); const os = $('tQOpts').value.split(',').map((x) => x.trim()).filter(Boolean); (d.form = d.form || []).push({ id: 'q' + Date.now(), label: lb, type: os.length ? 'choice' : 'text', options: os, req: $('tQReq').checked }); edit(); }
      else if (a === 'add') {
        const sel = $('tAdd').value, own = $('tOwn').value.trim();
        if (own) { const id = 'x' + (V.CHECKS.length + 1); V.CHECKS.push({ id, name: own, kind: 'manual' }); d.checks.push(id); } else if (sel) d.checks.push(sel); else return $('tAdd').focus();
        edit();
      } else if (a === 'save') {
        d.name = $('tName').value.trim();
        if (!d.name) { KS.toast('Give the template a name'); return $('tName').focus(); }
        if (!d.checks.length) return KS.toast('Add at least one check');
        if (T.isNew) { d.id = 't' + (V.TEMPLATES.length + 1) + Math.floor(Math.random() * 90 + 10); V.TEMPLATES.push(d); T.isNew = false; T.cur = d.id; } else Object.assign(V.T(d.id), d);
        T.draft = clone(V.T(T.cur)); all(); KS.toast(`Saved “${d.name}”`);
      } else if (a === 'dup') { const c = clone(d); c.id = ''; c.name = d.name + ' (copy)'; c.active = false; T.isNew = true; T.cur = null; T.draft = c; all(); }
      else if (a === 'del') {
        const used = V.tplCount(d.id);
        KS.dialog({ title: `Delete “${d.name}”?`, confirm: 'Delete', danger: true, body: `<p class="text-body-md">${used ? `${plural(used, 'item uses', 'items use')} it. They will have no template and nothing will check them.` : 'Nothing uses it.'}</p>`,
          onConfirm: () => { V.items.forEach((it) => { if (it.tpl === d.id) it.tpl = null; }); V.TEMPLATES.splice(V.TEMPLATES.findIndex((t) => t.id === d.id), 1); T.draft = clone(V.TEMPLATES[0]); T.cur = V.TEMPLATES[0].id; all(); KS.toast('Template deleted'); } });
      } else if (a === 'apply') {
        $('tEdit').innerHTML = `<div class="h-full flex flex-col"><div class="px-xl py-md border-b border-light-outline-subtle bg-light-surface flex items-center gap-md shrink-0"><button type="button" data-t="back" class="${BTN}">${icon('arrow_back', 16)}Back to template</button><h2 class="text-title-md">Apply “${esc(d.name)}” to items</h2></div><div id="tApplyHost" class="flex-1 min-h-0 flex bg-light-surface-wave"></div></div>`;
        applyView($('tApplyHost'), d.id);
      } else if (a === 'back') { all(); }
    });
    const sync = (e) => { const d = T.draft, id = e.target.id; if (id === 'tName') d.name = e.target.value; else if (id === 'tDesc') d.desc = e.target.value; else if (id === 'tVer') d.verifier = e.target.value; else if (id === 'tRen') d.renewal = +e.target.value; else if (id === 'tRes') d.resetOn = e.target.value; else if (id === 'tEv') d.evidence = e.target.value; else if (id === 'tLib' && e.type === 'change') { if (e.target.value === '__new') { e.target.value = d.lib; newLibrary((lid) => { d.lib = lid; edit(); }); } else d.lib = e.target.value; } else if (id === 'tDl') d.decl.lead = e.target.value; else if (id === 'tDp') d.decl.points = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean); else if (id === 'tDc') d.decl.closing = e.target.value; else if (id === 'tBlock') d.block = e.target.checked; else if (id === 'tAct') d.active = e.target.checked; };
    host.addEventListener('input', sync); host.addEventListener('change', sync);
    S.cleanup = null; all();
  }

  /* =================================================================== Apply a template =================================================================== */
  const A = { tpl: 't1', scope: 'pkg', vals: new Set([V.PKGS[0]]), q: '', existing: 'skip', lib: '', evReq: '', ask: true, person: '', due: KS.addDays(KS.TODAY, 14), resetVerified: false };
  const SCOPES = [['pkg', 'Package', () => [...V.PKGS, V.NO_PKG], (i) => i.pkg], ['folder', 'Folder', () => V.FOLDERS, (i) => i.folder], ['type', 'Content type', () => V.TYPES, (i) => i.type], ['tag', 'Tag', () => [...V.TAGS, 'No tag'], (i) => i.tag || 'No tag'], ['search', 'Search', null, null]];
  function applyView(host, wantId) {
    if (wantId && V.T(wantId)) A.tpl = wantId;
    const matched = () => (A.scope === 'search' ? (A.q.trim() ? V.items.filter((i) => i.title.toLowerCase().includes(A.q.trim().toLowerCase()) || i.id.includes(A.q.trim())) : []) : V.items.filter((i) => A.vals.has(SCOPES.find((s) => s[0] === A.scope)[3](i))));
    host.innerHTML = `<div class="flex-1 min-w-0 overflow-y-auto"><div class="max-w-5xl mx-auto p-xl grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-lg items-start">
      <div class="flex flex-col gap-lg" id="aSteps"></div>
      <aside id="aSum" aria-label="Summary" class="lg:sticky lg:top-lg bg-light-surface border border-light-outline-subtle rounded-md p-lg flex flex-col gap-md"></aside>
      <section class="lg:col-span-2" aria-label="Recent applications" id="aLog"></section></div></div>`;
    const step = (num, title, body) => `<section class="bg-light-surface border border-light-outline-subtle rounded-md p-lg"><h2 class="text-title-md flex items-center gap-sm"><span class="w-6 h-6 rounded-full bg-light-primary text-light-on-primary text-label-md flex items-center justify-center">${num}</span>${title}</h2><div class="mt-md">${body}</div></section>`;
    function steps() {
      const t = V.T(A.tpl), sc = SCOPES.find((s) => s[0] === A.scope), vals = sc[2] ? sc[2]() : null, cnt = {};
      if (vals) V.items.forEach((i) => { const k = sc[3](i); cnt[k] = (cnt[k] || 0) + 1; });
      $('aSteps').innerHTML = step(1, 'Choose a template', `<select id="aTpl" aria-label="Template" class="${IN} w-full">${opts(V.TEMPLATES.filter((x) => x.active).map((x) => [x.id, x.name]), A.tpl)}</select>
          <p class="mt-sm text-body-sm text-light-on-surface-variant">${plural(t.checks.length, 'check', 'checks')}: ${esc(t.checks.map((c) => V.C(c).name).slice(0, 3).join(', '))}${t.checks.length > 3 ? ` and ${t.checks.length - 3} more` : ''}. Verified by the ${esc(t.verifier.toLowerCase())}. ${esc(V.RENEWALS.find((r) => r[0] === t.renewal)[1])}.</p>`)
        + step(2, 'Choose the items', `<div role="tablist" aria-label="Choose items by" class="inline-flex rounded-sm border border-light-outline-subtle overflow-hidden mb-md">${SCOPES.map((s) => `<button type="button" role="tab" aria-selected="${A.scope === s[0]}" data-scope="${s[0]}" class="px-md py-xs text-label-md ${A.scope === s[0] ? 'bg-light-primary-container text-light-primary' : 'bg-light-surface text-light-on-surface-variant hover:bg-light-surface-subtle'}">${s[1]}</button>`).join('')}</div>
          ${vals ? `<ul class="grid grid-cols-1 sm:grid-cols-2 gap-xs">${vals.map((v) => `<li><label class="flex items-center gap-sm px-sm py-xs rounded-sm hover:bg-light-surface-subtle cursor-pointer"><input type="checkbox" data-val="${esc(v)}" ${A.vals.has(v) ? 'checked' : ''} class="rounded-sm border-light-outline text-light-primary focus:ring-0"><span class="flex-1 text-body-md truncate">${esc(v)}</span><span class="text-body-sm text-light-on-surface-muted tabular-nums">${n(cnt[v] || 0)}</span></label></li>`).join('')}</ul>`
            : `<div class="relative"><span class="absolute left-sm top-1/2 -translate-y-1/2 text-light-on-surface-muted pointer-events-none">${icon('search', 18)}</span><input id="aQ" value="${esc(A.q)}" placeholder="Name or ID, for example “Growth Fund”" aria-label="Search for items" class="${IN} pl-9 w-full"></div>`}`)
        + step(3, 'Options', `<div class="flex flex-col gap-md">
          <fieldset><legend class="text-label-md text-light-on-surface-variant mb-xs">Items that already have another template</legend>
            <label class="flex items-center gap-sm text-body-md py-0.5"><input type="radio" name="aEx" value="skip" ${A.existing === 'skip' ? 'checked' : ''} class="text-light-primary focus:ring-0">Leave them as they are</label>
            <label class="flex items-center gap-sm text-body-md py-0.5"><input type="radio" name="aEx" value="replace" ${A.existing === 'replace' ? 'checked' : ''} class="text-light-primary focus:ring-0">Replace their template with this one</label></fieldset>
          <div><p class="text-label-md text-light-on-surface-variant mb-xs">Evidence</p><div class="grid grid-cols-2 gap-md">
            <select id="aEv" aria-label="Evidence" class="${IN} w-full">${opts([['', `As in the template (${V.EVREQ.find((r) => r[0] === t.evidence)[1].toLowerCase()})`], ...V.EVREQ], A.evReq)}</select>
            <select id="aLib" aria-label="Library" class="${IN} w-full">${opts([['', `Template’s library (${V.libName(t.lib)})`], ...V.LIBS.map((l) => [l.id, l.name]), ['__new', '+ New library…']], A.lib)}</select></div></div>
          <label class="flex items-center gap-sm text-body-md"><input id="aAsk" type="checkbox" ${A.ask ? 'checked' : ''} class="rounded-sm border-light-outline text-light-primary focus:ring-0">Ask for verification now</label>
          <div id="aAskOpts" class="grid grid-cols-2 gap-md pl-xl ${A.ask ? '' : 'hidden'}">${field('Verifier', `<select id="aPerson" class="${IN} w-full">${opts(V.PEOPLE, A.person, 'Each item’s owner')}</select>`)}${field('Due', `<input id="aDue" type="date" value="${A.due}" class="${IN} w-full">`)}</div>
          <label class="flex items-center gap-sm text-body-md"><input id="aReset" type="checkbox" ${A.resetVerified ? 'checked' : ''} class="rounded-sm border-light-outline text-light-primary focus:ring-0">Make verified items Unverified so they are checked again</label></div>`);
    }
    const calc = () => {
      const m = matched(), same = m.filter((i) => i.tpl === A.tpl), none = m.filter((i) => !i.tpl), other = m.filter((i) => i.tpl && i.tpl !== A.tpl);
      const targets = none.concat(A.existing === 'replace' ? other : []);
      const asks = A.ask ? targets.filter((i) => (i.status === 'Unverified' || A.resetVerified) && i.state === 'Not set') : [];
      return { m, same, none, other, targets, asks };
    };
    function sum() {
      const c = calc(), t = V.T(A.tpl), effReq = A.evReq || t.evidence, effLib = A.lib || t.lib, lack = effReq === 'required' ? c.targets.filter((i) => !i.evidence.length).length : 0, row = (l, v, muted) => `<div class="flex justify-between gap-md text-body-md ${muted ? 'text-light-on-surface-variant' : ''}"><dt>${l}</dt><dd class="tabular-nums font-semibold">${n(v)}</dd></div>`;
      const people = new Set(c.asks.map((i) => A.person || i.owner)).size;
      $('aSum').innerHTML = `<h2 class="text-title-md">Review</h2><p class="text-body-md">Apply <b>${esc(t.name)}</b></p>
        <dl class="flex flex-col gap-xs border-y border-light-outline-subtle py-md">${row('Items chosen', c.m.length)}${row('Already use it', c.same.length, true)}${row('Have no template', c.none.length, true)}${row('Use another template', c.other.length, true)}</dl>
        <p class="text-body-md">${c.targets.length ? `<b>${n(c.targets.length)}</b> will get this template${c.asks.length ? `, and <b>${n(c.asks.length)}</b> verification ${c.asks.length === 1 ? 'request goes' : 'requests go'} to ${plural(people, 'person', 'people')}` : ''}.` : c.m.length ? 'Nothing to change with these options.' : 'Choose some items.'}</p>
        <p class="text-body-md">Evidence: <b>${esc(V.EVREQ.find((r) => r[0] === effReq)[1].toLowerCase())}</b>${effReq === 'none' ? '' : ` from <b>${esc(V.libName(effLib))}</b>`}.${lack ? ` ${n(lack)} ${lack === 1 ? 'item has' : 'items have'} none yet, so the verifier adds it.` : ''}</p>
        <button type="button" id="aGo" ${c.targets.length ? '' : 'disabled'} class="${PRIMARY} w-full ${c.targets.length ? '' : 'opacity-50 cursor-not-allowed'}">Apply to ${n(c.targets.length)} ${c.targets.length === 1 ? 'item' : 'items'}</button>`;
    }
    function log() {
      $('aLog').innerHTML = `<h2 class="text-title-md mb-sm">Recent</h2><div class="bg-light-surface border border-light-outline-subtle rounded-md overflow-hidden"><table class="w-full text-left"><thead><tr class="bg-light-surface-subtle text-label-md text-light-on-surface-variant"><th class="p-md">When</th><th class="p-md">Template</th><th class="p-md">Items</th><th class="p-md">Applied to</th><th class="p-md">By</th></tr></thead><tbody>
        ${V.applyLog.map((e) => `<tr class="border-t border-light-outline-subtle text-body-md"><td class="p-md whitespace-nowrap">${KS.fmtDate(e.when)}</td><td class="p-md">${esc(V.T(e.tpl) ? V.T(e.tpl).name : e.tpl)}</td><td class="p-md tabular-nums">${n(e.n)}</td><td class="p-md text-light-on-surface-variant">${esc(e.scope)}</td><td class="p-md">${esc(e.by)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    const scopeText = () => (A.scope === 'search' ? `Search: “${A.q.trim()}”` : `${SCOPES.find((s) => s[0] === A.scope)[1]}: ${[...A.vals].join(', ')}`);
    function go() {
      const c = calc(), t = V.T(A.tpl);
      const run = () => {
        const r = V.applyTemplate(c.targets, A.tpl, { lib: A.lib, evReq: A.evReq, ask: A.ask, person: A.person, due: A.due, resetVerified: A.resetVerified });
        const entry = { id: 'a' + Date.now(), when: KS.TODAY, tpl: A.tpl, scope: scopeText(), n: c.targets.length, by: V.ME }; V.recordApply(entry);
        all(); KS.toast(`Applied “${t.name}” to ${plural(c.targets.length, 'item', 'items')}${r.requests ? `. ${plural(r.requests, 'request', 'requests')} sent` : ''}`, { action: { label: 'Undo', onClick: () => { r.undo(); V.applyLog.splice(V.applyLog.indexOf(entry), 1); all(); } }, duration: 8000 });
      };
      if (c.targets.length < 50) return run();
      KS.dialog({ title: `Apply to ${plural(c.targets.length, 'item', 'items')}?`, confirm: `Apply to ${n(c.targets.length)}`, body: `<p class="text-body-md">“${esc(t.name)}” goes on ${plural(c.targets.length, 'item', 'items')}${c.asks.length ? ` and ${plural(c.asks.length, 'verification request', 'verification requests')} are sent` : ''}.</p><p class="text-body-sm text-light-on-surface-variant mt-sm">You can undo it straight afterwards.</p>`, onConfirm: run });
    }
    const all = () => { steps(); sum(); log(); };
    host.addEventListener('click', (e) => {
      const s = e.target.closest('[data-scope]');
      if (s) { A.scope = s.dataset.scope; A.vals = new Set(); if (A.scope === 'pkg') A.vals.add(V.PKGS[0]); steps(); sum(); }
      else if (e.target.closest('#aGo')) go();
    });
    host.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'aTpl') A.tpl = t.value; else if (t.dataset.val !== undefined) { t.checked ? A.vals.add(t.dataset.val) : A.vals.delete(t.dataset.val); }
      else if (t.id === 'aEv') A.evReq = t.value; else if (t.id === 'aLib') { if (t.value === '__new') { t.value = A.lib; return newLibrary((lid) => { A.lib = lid; steps(); sum(); }); } A.lib = t.value; }
      else if (t.name === 'aEx') A.existing = t.value; else if (t.id === 'aAsk') { A.ask = t.checked; $('aAskOpts').classList.toggle('hidden', !A.ask); }
      else if (t.id === 'aPerson') A.person = t.value; else if (t.id === 'aDue') A.due = t.value; else if (t.id === 'aReset') A.resetVerified = t.checked;
      sum(); if (t.id === 'aTpl') steps();
    });
    host.addEventListener('input', (e) => { if (e.target.id === 'aQ') { A.q = e.target.value; sum(); } });
    S.cleanup = null; all();
  }

  /* =================================================================== Page =================================================================== */
  const TABS = [['mine', 'My verifications'], ['templates', 'Templates']];
  const PM_TABS = [['process', 'Process control', 'process-control.html'], ['builder', 'Package builder', 'package-builder.html'], ['item', 'Verification by item', '#item'], ['apply', 'Apply a template', '#apply']];
  function syncNav(pm) {
    const aside = document.getElementById('ksLeftNav');
    const wide = aside ? aside.classList.contains('w-60') : false;
    document.querySelectorAll('aside[aria-label="Primary navigation"] a').forEach((a) => {
      const on = a.getAttribute('aria-label') === (pm ? 'Portfolio management' : 'Verifications');
      a.dataset.on = on ? '1' : '';
      a.className = KS.railItemCls(on, wide);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  function header() {
    const left = V.queue().length, pm = S.tab === 'item' || S.tab === 'apply';
    syncNav(pm);
    if (pm) {
      $('vHead').innerHTML = `<div class="flex items-baseline gap-md min-w-0"><h1 class="font-headline text-title-lg whitespace-nowrap">Portfolio management</h1>
          <p class="text-body-sm text-light-on-surface-variant truncate" title="Assemble, track and publish disclosure packages.">Assemble, track and publish disclosure packages.</p></div>
        <div role="tablist" aria-label="Portfolio sections" class="flex items-end gap-xl mt-xs">${PM_TABS.map(([k, l, href]) => `<a role="tab" href="${href}" aria-selected="${S.tab === k}" class="pb-xs border-b-2 text-label-lg ${S.tab === k ? 'border-light-primary text-light-primary' : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'}">${l}</a>`).join('')}</div>`;
      return;
    }
    $('vHead').innerHTML = `<div class="flex items-center gap-xl min-h-[44px]"><h1 class="font-headline text-title-md whitespace-nowrap">${isAdmin() ? 'Verifications' : 'My verifications'}</h1>
      ${isAdmin() ? `<div role="tablist" aria-label="Verification screens" class="flex items-center gap-lg self-stretch">${TABS.map(([k, l]) => `<a role="tab" href="#${k}" aria-selected="${S.tab === k}" class="inline-flex items-center border-b-2 text-label-lg ${S.tab === k ? 'border-light-primary text-light-primary' : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'}">${l}${k === 'mine' ? ` <span class="ml-xs px-xs rounded-full bg-light-surface-subtle text-label-sm tabular-nums text-light-on-surface-variant">${n(left)}</span>` : ''}</a>`).join('')}</div>` : ''}
      ${S.tab === 'mine' ? '<div class="flex-1 flex justify-center px-md"><div class="flex items-center gap-sm px-md py-1 rounded-full bg-light-surface-subtle border border-light-outline-subtle"><div id="mProg" class="flex items-center gap-sm text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap"></div><div class="w-28 h-2 rounded-full bg-light-surface border border-light-outline-subtle overflow-hidden" aria-hidden="true"><div id="mProgBar" class="h-full rounded-full bg-light-success transition-all duration-300" style="width:0%"></div></div></div></div><div id="mFlags" class="flex items-center gap-xs shrink-0" role="group" aria-label="Quick filters"></div>' : ''}</div>`;
  }
  function route() {
    if (S.cleanup) { S.cleanup(); S.cleanup = null; }
    const [tab, id] = (location.hash || '#mine').slice(1).split('/');
    S.tab = ['mine', 'item', 'templates', 'apply'].includes(tab) ? tab : 'mine';
    if (!isAdmin() && S.tab !== 'mine') { S.tab = 'mine'; history.replaceState(null, '', '#mine'); }
    header();
    /* A fresh container for every screen, so the last screen's listeners go with it */
    const old = $('vBody'), host = old.cloneNode(false); old.replaceWith(host);
    ({ mine: mineView, item: itemView, templates: templatesView, apply: applyView })[S.tab](host, id);
  }
  function mount() {
    KS.mountShell('Verifications', { bare: true });
    $('bareMain').innerHTML = '<div id="vHead" class="px-xl bg-light-surface border-b border-light-outline-subtle shrink-0"></div><div id="vBody" class="flex-1 min-h-0 flex bg-light-surface-wave"></div>';
    document.addEventListener('click', (e) => {
      const r = e.target.closest('[data-role]'); if (!r) return;
      S.role = r.dataset.role; try { localStorage.setItem('ks.verif.role', S.role); } catch (x) { /* storage not available */ }
      if (!isAdmin() && S.tab !== 'mine') location.hash = '#mine'; else route();
    });
    window.addEventListener('hashchange', route);
    route();
  }
  window.KSVerify = { mount };
})();
