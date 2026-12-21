/* Keystone prototype – shared shell, components and helpers (vanilla JS). */
(function () {
  'use strict';

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KS = (window.KS = { esc });
  /* Auto-load ODL v8 Design Language stylesheet on every page */
  if (!document.getElementById('odlCss')) {
    const link = document.createElement('link');
    link.id = 'odlCss';
    link.rel = 'stylesheet';
    link.href = ((document.currentScript && document.currentScript.src) || 'shared/ks.js').replace(/ks\.js(\?.*)?$/, 'odl.css');
    document.head.appendChild(link);
  }
  /* IME: ignore Enter while composing (Modern Web Guidance) */
  KS.isComposing = (e) => !!(e && (e.isComposing || e.keyCode === 229));

  /* ---------- Data helpers ---------- */
  KS.owners = [
    { name: 'Jennifer Park', initials: 'JP', cls: 'bg-light-success text-light-on-success' },
    { name: 'Sarah Chen', initials: 'SC', cls: 'bg-light-on-surface-variant text-light-on-primary' },
    { name: 'Michael Torres', initials: 'MT', cls: 'bg-brand-teal text-light-on-primary' },
    { name: 'Priya Nair', initials: 'PN', cls: 'bg-accent-purple text-light-on-primary' },
  ];
  KS.avatar = (name, size = 'w-6 h-6') => {
    const o = KS.owners.find((x) => x.name === name) || { initials: '?', cls: 'bg-light-surface-subtle text-light-on-surface' };
    return `<span title="${esc(name)}" class="${size} rounded-full ${o.cls} flex items-center justify-center text-label-sm shrink-0">${o.initials}</span>`;
  };
  KS.icon = (name, size = 18, extra = '') =>
    `<span class="material-symbols-outlined ${extra}" style="font-size:${size}px" aria-hidden="true">${name}</span>`;

  /* Official ODL v8 Chip (4px radius, 12 palettes + semantic aliases) */
  const ODL_CHIP_ALIAS = {
    success: 'green', warning: 'yellow', info: 'blue', error: 'red',
    purple: 'purple', paused: 'default', neutral: 'default', outline: 'paper',
    paper: 'paper', default: 'default', blue: 'blue', mint: 'mint', green: 'green',
    olive: 'olive', yellow: 'yellow', orange: 'orange', red: 'red', pink: 'pink', brown: 'brown',
  };
  KS.chip = (label, kind = 'default') =>
    `<span class="odl-chip odl-chip-${ODL_CHIP_ALIAS[kind] || 'default'}">${esc(label)}</span>`;
  const VERIF = { Verified: 'green', Unverified: 'yellow', Paused: 'default', Deactivated: 'default', 'Not set': 'paper' };
  const PKG = { Published: 'purple', Ready: 'green', 'In progress': 'blue', Draft: 'default' };
  const RISK = { 'At risk': 'orange', Overdue: 'red', Blocked: 'red' };
  KS.verifChip = (v) => KS.chip(v, VERIF[v] || 'default');
  KS.pkgChip = (v) => KS.chip(v, PKG[v] || 'default');
  KS.riskChip = (v) => KS.chip(v, RISK[v] || 'yellow');
  KS.VERIF_COLORS = { Verified: '#2A7D2A', Unverified: '#F3AD2E', Paused: '#546E7A', Deactivated: '#9E9E9E', 'Not set': '#D1D1D1' };

  /* ---------- Shared terminology: use these labels everywhere ---------- */
  KS.TERMS = {
    proposedChange: 'Proposed change',
    docProposedChange: 'Document proposed change',
    wordPackage: 'Word package',
    connectUpload: 'Upload to Connect',
    connectDownload: 'Download from Connect',
    manageConnect: 'Manage Connect',
    applyAll: 'Apply all',
    apply: 'Apply',
    /* Lifecycle shared by every proposed-change surface */
    lifecycle: ['Open', 'In Connect review', 'Ready to apply', 'Partially applied', 'Applied'],
    notInConnect: 'Not in Connect',
    inConnect: 'Current version loaded to Connect',
    downloaded: 'Downloaded from Connect',
  };

  /* ---------- Shared empty / loading / error states (ODL Card & Alert) ---------- */
  KS.emptyState = ({ icon = 'inbox', title, message = '', action = null, compact = false } = {}) =>
    `<div role="status" class="border border-dashed border-light-outline bg-light-surface ${compact ? 'p-md' : 'p-lg'} text-center flex flex-col items-center gap-xs">
      ${KS.icon(icon, compact ? 22 : 28, 'text-light-on-surface-muted')}
      <p class="text-body-md font-semibold text-light-on-surface">${esc(title || 'Nothing here yet')}</p>
      ${message ? `<p class="text-body-sm text-light-on-surface-variant max-w-md">${message}</p>` : ''}
      ${action ? `<button type="button" ${action.attrs || ''} class="mt-xs odl-btn ${action.primary === false ? 'odl-btn-outlined' : 'odl-btn-primary'}">${action.icon ? KS.icon(action.icon, 16) : ''}${esc(action.label)}</button>` : ''}
    </div>`;
  KS.loadingState = (label = 'Loading…') =>
    `<div role="status" aria-live="polite" class="p-lg flex items-center justify-center gap-sm text-body-sm text-light-on-surface-variant">
      <span class="inline-block w-4 h-4 rounded-full border-2 border-light-outline border-t-light-primary animate-spin" aria-hidden="true"></span>${esc(label)}
    </div>`;
  KS.errorState = ({ title = 'Something went wrong', message = '', retry = null } = {}) =>
    `<div role="alert" class="odl-alert odl-alert-error">
      ${KS.icon('warning', 20, 'text-light-error shrink-0 mt-0.5')}
      <div class="min-w-0 flex-1">
        <p class="text-body-md font-semibold text-light-on-surface">${esc(title)}</p>
        ${message ? `<p class="text-body-sm text-light-on-surface-variant">${message}</p>` : ''}
      </div>
      ${retry ? `<button type="button" ${retry.attrs || ''} class="shrink-0 odl-btn odl-btn-outlined">${esc(retry.label || 'Try again')}</button>` : ''}
    </div>`;

  /* ---------- ODL Alert helper (info | success | warning | error) ---------- */
  KS.alert = (message, { tone = 'info', title = '', iconName = '' } = {}) => {
    const ic = iconName || ({ info: 'info', success: 'check_circle', warning: 'warning_amber', error: 'warning' })[tone] || 'info';
    const icCls = ({ info: 'text-light-primary', success: 'text-light-success', warning: 'text-light-warning', error: 'text-light-error' })[tone] || 'text-light-primary';
    return `<div role="${tone === 'error' ? 'alert' : 'status'}" class="odl-alert odl-alert-${tone}">
      ${KS.icon(ic, 20, `${icCls} shrink-0 mt-0.5`)}
      <div class="min-w-0 flex-1">
        ${title ? `<p class="font-semibold text-light-on-surface">${esc(title)}</p>` : ''}
        <p class="text-body-sm text-light-on-surface">${message}</p>
      </div>
    </div>`;
  };

  /* ---------- One primary action per state: ODL Button helper ---------- */
  KS.btn = (label, { attrs = '', icon = '', kind = 'secondary', size = 'md' } = {}) => {
    const variant = kind === 'primary' ? 'odl-btn odl-btn-primary'
      : kind === 'danger' ? 'odl-btn odl-btn-error'
        : kind === 'subtle' ? 'odl-btn odl-btn-secondary'
          : kind === 'link' ? 'odl-btn odl-btn-text'
            : 'odl-btn odl-btn-outlined';
    const sz = size === 'lg' ? ' odl-btn-lg' : '';
    return `<button type="button" ${attrs} class="${variant}${sz}">${icon ? KS.icon(icon, size === 'sm' ? 16 : 18) : ''}${esc(label)}</button>`;
  };

  /* ---------- Canonical Folder Tree & Standardised Search + Browse Primitives ---------- */
  const FOLDER_DEFS = [
    ['Uploads', []],
    ['Root', [
      ['00. CAB Demo', [['Clause banks', []], ['Documents', []]]],
      ['Clause banks', []],
      ['Product disclosure', [['Master shells', []], ['Sections', []]]],
      ['Media', [['Brand', []], ['Charts', []], ['Maps', []]]],
      ['Governance', []],
    ]],
    ['Planning Scheme: arat - Ararat', [['Amendments', []]]],
    ['Consultations', [['2026', []]]],
  ];
  const buildFolderTree = (defs, parent) => defs.map(([name, kids]) => {
    const path = `${parent}${name}\\`;
    return { name, path, kids: buildFolderTree(kids, path) };
  });
  KS.FOLDERS = buildFolderTree(FOLDER_DEFS, '\\');
  KS.flatFolders = (nodes = KS.FOLDERS) => nodes.flatMap((n) => [n, ...KS.flatFolders(n.kids)]);
  KS.addFolder = (parentPath, rawName) => {
    const name = String(rawName || '').trim().replace(/[\\/]+/g, '');
    if (!name) return null;
    const parent = KS.flatFolders().find((n) => n.path === parentPath);
    if (!parent) return null;
    const existing = parent.kids.find((k) => k.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing;
    const node = { name, path: `${parent.path}${name}\\`, kids: [] };
    parent.kids.push(node);
    return node;
  };

  /* Standardised Folder Tree Picker dialog (mirrors Browse & find mental model) */
  KS.openFolderPicker = (opts = {}) => {
    let picked = opts.value || '\\Root\\Product disclosure\\';
    if (!KS.flatFolders().some((n) => n.path === picked)) picked = KS.FOLDERS[1].path;
    let q = '';
    const open = new Set(['\\Root\\', '\\Root\\Product disclosure\\', '\\Root\\Media\\']);
    /* Ensure ancestors of currently selected folder are expanded */
    KS.flatFolders().forEach((n) => { if (picked.startsWith(n.path) && n.path !== picked) open.add(n.path); });

    const matches = (n, ql) => !ql || n.name.toLowerCase().includes(ql) || n.kids.some((k) => matches(k, ql));
    const renderNode = (n, depth, ql) => {
      if (!matches(n, ql)) return '';
      const hasKids = n.kids.length > 0;
      const isOpen = ql ? true : open.has(n.path);
      const isSel = picked === n.path;
      return `<li>
        <div class="flex items-center rounded-sm ${isSel ? 'bg-light-primary-container text-light-on-primary-container font-semibold' : 'hover:bg-light-surface-subtle text-light-on-surface'}" style="padding-left:${4 + depth * 16}px">
          ${hasKids
            ? `<button type="button" data-fp-exp="${esc(n.path)}" aria-expanded="${isOpen}" aria-label="${isOpen ? 'Collapse' : 'Expand'} ${esc(n.name)}" class="w-6 h-7 shrink-0 flex items-center justify-center rounded-sm text-light-on-surface-variant hover:bg-light-surface-muted">${KS.icon(isOpen ? 'expand_more' : 'chevron_right', 16)}</button>`
            : '<span class="w-6 shrink-0"></span>'}
          <button type="button" role="treeitem" aria-selected="${isSel}" data-fp-pick="${esc(n.path)}" class="flex-1 min-w-0 flex items-center gap-xs py-1 pr-sm text-left text-body-sm">
            ${KS.icon(isSel || isOpen ? 'folder_open' : 'folder', 17, isSel ? 'text-light-primary shrink-0' : 'text-light-on-surface-variant shrink-0')}
            <span class="truncate">${esc(n.name)}</span>
          </button>
        </div>
        ${hasKids && isOpen ? `<ul role="group">${n.kids.map((k) => renderNode(k, depth + 1, ql)).join('')}</ul>` : ''}
      </li>`;
    };

    const box = KS.dialog({
      title: opts.title || 'Choose folder',
      confirm: 'Select folder',
      cancel: 'Cancel',
      size: 'max-w-lg',
      body: `<div class="flex flex-col gap-sm">
        <div class="flex items-center gap-xs">
          <div class="relative flex-1">
            ${KS.icon('search', 16, 'pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-muted')}
            <input id="fpSearch" type="search" placeholder="Filter folders…" aria-label="Filter folders" class="w-full rounded-sm border border-light-outline-input bg-light-surface pl-8 pr-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">
          </div>
          ${opts.allowCreate !== false ? `<button type="button" id="fpNewBtn" class="shrink-0 inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline text-label-sm text-light-on-surface hover:bg-light-surface-subtle">${KS.icon('create_new_folder', 16)}New folder</button>` : ''}
        </div>
        <div id="fpNewRow" class="hidden flex items-center gap-xs p-xs rounded-sm bg-light-surface-subtle border border-light-outline-subtle">
          <input id="fpNewInp" type="text" placeholder="New subfolder name…" class="flex-1 rounded-sm border border-light-outline-input bg-light-surface px-sm py-1 text-body-sm focus:border-light-primary focus:ring-0">
          <button type="button" id="fpNewSave" class="px-sm py-1 rounded-sm bg-light-primary text-light-on-primary text-label-sm hover:bg-light-primary-hover">Add</button>
          <button type="button" id="fpNewCancel" class="px-xs py-1 rounded-sm text-label-sm text-light-on-surface-variant hover:bg-light-surface">Cancel</button>
        </div>
        <ul id="fpTree" role="tree" aria-label="Folders" class="max-h-64 overflow-y-auto rounded-sm border border-light-outline-subtle p-xs bg-light-surface"></ul>
        <div class="flex items-center gap-xs text-label-sm text-light-on-surface-muted">
          <span>Selected:</span>
          <span id="fpPath" class="font-mono text-light-on-surface truncate"></span>
        </div>
      </div>`,
      onConfirm: () => { if (opts.onPick) opts.onPick(picked); },
    });

    const paint = () => {
      const ql = q.trim().toLowerCase();
      const html = KS.FOLDERS.map((n) => renderNode(n, 0, ql)).join('');
      box.querySelector('#fpTree').innerHTML = html || '<li class="p-sm text-body-sm text-light-on-surface-muted text-center">No matching folders.</li>';
      box.querySelector('#fpPath').textContent = picked;
    };
    paint();

    box.addEventListener('click', (e) => {
      const exp = e.target.closest('[data-fp-exp]');
      if (exp) { const p = exp.dataset.fpExp; open.has(p) ? open.delete(p) : open.add(p); return paint(); }
      const pk = e.target.closest('[data-fp-pick]');
      if (pk) { picked = pk.dataset.fpPick; return paint(); }
      if (e.target.closest('#fpNewBtn')) {
        const row = box.querySelector('#fpNewRow');
        row.classList.remove('hidden');
        box.querySelector('#fpNewInp').focus();
      }
      if (e.target.closest('#fpNewCancel')) {
        box.querySelector('#fpNewRow').classList.add('hidden');
        box.querySelector('#fpNewInp').value = '';
      }
      if (e.target.closest('#fpNewSave')) {
        const inp = box.querySelector('#fpNewInp');
        const created = KS.addFolder(picked, inp.value);
        if (!created) { KS.toast('Enter a folder name.'); inp.focus(); return; }
        open.add(picked);
        picked = created.path;
        inp.value = '';
        box.querySelector('#fpNewRow').classList.add('hidden');
        paint();
        KS.toast(`Created folder ${created.name}`);
      }
    });
    box.querySelector('#fpSearch').addEventListener('input', (e) => { q = e.target.value; paint(); });
    const newInp = box.querySelector('#fpNewInp');
    if (newInp) newInp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !KS.isComposing(e)) { e.preventDefault(); box.querySelector('#fpNewSave').click(); }
    });
  };

  /* Standardised Folder Destination Field (inline expandable folder tree — never stacks a modal on a modal) */
  KS.folderField = (id, value, opts = {}) => {
    const val = value || '\\Root\\Product disclosure\\';
    const label = opts.label || '';
    const btnCls = opts.buttonClass || 'w-full min-h-[38px] flex items-center gap-xs rounded-none border-0 border-b border-light-outline-input bg-light-surface-subtle hover:bg-light-surface-hover px-sm py-xs text-left text-body-sm focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_2px_#3560C1]';
    const field = `<div class="mt-xs" data-folder-field="${esc(id)}">
      <input type="hidden" id="${esc(id)}" value="${esc(val)}">
      <button type="button" id="${esc(id)}-btn" data-ff-browse="${esc(id)}" aria-expanded="false" class="${btnCls}">
        <span aria-hidden="true">${KS.icon('folder_open', 16, 'text-light-on-surface-variant shrink-0')}</span>
        <span data-ff-display="${esc(id)}" class="font-mono text-[12px] text-light-on-surface truncate flex-1">${esc(val)}</span>
        <span data-ff-lbl="${esc(id)}" class="shrink-0 inline-flex items-center gap-0.5 text-label-sm text-light-primary font-medium"><span>Browse</span><span aria-hidden="true">${KS.icon('expand_more', 16)}</span></span>
      </button>
      <div data-ff-drawer="${esc(id)}" class="hidden mt-xs rounded-md border border-light-outline bg-light-surface shadow-sm p-xs flex flex-col gap-xs">
        <div class="flex items-center gap-xs">
          <div class="relative flex-1">
            ${KS.icon('search', 15, 'pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-light-on-surface-muted')}
            <input type="search" data-ff-search="${esc(id)}" placeholder="Filter folders…" aria-label="Filter folders" class="w-full rounded-sm border border-light-outline-input bg-light-surface pl-7 pr-xs py-1 text-label-sm focus:border-light-primary focus:ring-0">
          </div>
          <button type="button" data-ff-new="${esc(id)}" title="New subfolder inside selected folder" class="shrink-0 inline-flex items-center gap-0.5 px-xs py-1 rounded-sm border border-light-outline-subtle text-label-sm text-light-on-surface hover:bg-light-surface-subtle">${KS.icon('create_new_folder', 15)}<span>New</span></button>
        </div>
        <div data-ff-newrow="${esc(id)}" class="hidden flex items-center gap-xs">
          <input type="text" data-ff-newinp="${esc(id)}" placeholder="Subfolder name…" class="flex-1 rounded-sm border border-light-outline-input bg-light-surface px-xs py-1 text-label-sm focus:border-light-primary focus:ring-0">
          <button type="button" data-ff-newsave="${esc(id)}" class="px-sm py-1 rounded-sm bg-light-primary text-light-on-primary text-label-sm hover:bg-light-primary-hover">Add</button>
          <button type="button" data-ff-newcancel="${esc(id)}" class="px-xs py-1 rounded-sm text-label-sm text-light-on-surface-variant hover:bg-light-surface-subtle">Cancel</button>
        </div>
        <ul data-ff-tree="${esc(id)}" role="tree" aria-label="Folders" class="max-h-44 overflow-y-auto"></ul>
      </div>
    </div>`;
    return label ? `<div class="block text-body-sm"><label for="${esc(id)}-btn" class="block">${esc(label)}</label>${field}</div>` : field;
  };
  KS.wireFolderFields = (root) => {
    if (!root || root.dataset.ffWired) return;
    root.dataset.ffWired = '1';
    const state = new Map();
    const getSt = (id, curVal) => {
      if (!state.has(id)) {
        const open = new Set(['\\Root\\', '\\Root\\Product disclosure\\', '\\Root\\Media\\']);
        KS.flatFolders().forEach((n) => { if ((curVal || '').startsWith(n.path) && n.path !== curVal) open.add(n.path); });
        state.set(id, { q: '', open });
      }
      return state.get(id);
    };
    const matches = (n, ql) => !ql || n.name.toLowerCase().includes(ql) || n.kids.some((k) => matches(k, ql));
    const paintTree = (id) => {
      const inp = root.querySelector(`#${id}`);
      const treeEl = root.querySelector(`[data-ff-tree="${id}"]`);
      if (!inp || !treeEl) return;
      const picked = inp.value;
      const st = getSt(id, picked);
      const ql = st.q.trim().toLowerCase();
      const renderNode = (n, depth) => {
        if (!matches(n, ql)) return '';
        const hasKids = n.kids.length > 0;
        const isOpen = ql ? true : st.open.has(n.path);
        const isSel = picked === n.path;
        return `<li>
          <div class="flex items-center rounded-sm ${isSel ? 'bg-light-primary-container text-light-on-primary-container font-semibold' : 'hover:bg-light-surface-subtle text-light-on-surface'}" style="padding-left:${2 + depth * 14}px">
            ${hasKids
              ? `<button type="button" data-ff-exp="${esc(id)}" data-path="${esc(n.path)}" aria-expanded="${isOpen}" class="w-5 h-6 shrink-0 flex items-center justify-center rounded-sm text-light-on-surface-variant">${KS.icon(isOpen ? 'expand_more' : 'chevron_right', 15)}</button>`
              : '<span class="w-5 shrink-0"></span>'}
            <button type="button" role="treeitem" aria-selected="${isSel}" data-ff-pick="${esc(id)}" data-path="${esc(n.path)}" class="flex-1 min-w-0 flex items-center gap-1 py-1 pr-xs text-left text-label-sm">
              ${KS.icon(isSel || isOpen ? 'folder_open' : 'folder', 15, isSel ? 'text-light-primary shrink-0' : 'text-light-on-surface-variant shrink-0')}
              <span class="truncate">${esc(n.name)}</span>
            </button>
          </div>
          ${hasKids && isOpen ? `<ul role="group">${n.kids.map((k) => renderNode(k, depth + 1)).join('')}</ul>` : ''}
        </li>`;
      };
      treeEl.innerHTML = KS.FOLDERS.map((n) => renderNode(n, 0)).join('') || '<li class="p-xs text-label-sm text-light-on-surface-muted text-center">No matching folders.</li>';
    };
    const setOpen = (id, show) => {
      const drawer = root.querySelector(`[data-ff-drawer="${id}"]`);
      const btn = root.querySelector(`[data-ff-browse="${id}"]`);
      const lbl = root.querySelector(`[data-ff-lbl="${id}"]`);
      if (!drawer || !btn) return;
      drawer.classList.toggle('hidden', !show);
      btn.setAttribute('aria-expanded', String(show));
      if (lbl) lbl.innerHTML = show ? `<span>Done</span><span aria-hidden="true">${KS.icon('expand_less', 16)}</span>` : `<span>Browse</span><span aria-hidden="true">${KS.icon('expand_more', 16)}</span>`;
      if (show) { paintTree(id); root.querySelector(`[data-ff-search="${id}"]`)?.focus(); }
    };
    root.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const open = root.querySelector('[data-ff-drawer]:not(.hidden)');
      if (!open) return;
      const id = open.dataset.ffDrawer;
      e.stopPropagation();
      setOpen(id, false);
      root.querySelector(`[data-ff-browse="${id}"]`)?.focus();
    });
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ff-browse]');
      if (btn) {
        const id = btn.dataset.ffBrowse;
        const drawer = root.querySelector(`[data-ff-drawer="${id}"]`);
        return setOpen(id, drawer.classList.contains('hidden'));
      }
      const exp = e.target.closest('[data-ff-exp]');
      if (exp) {
        const id = exp.dataset.ffExp, p = exp.dataset.path;
        const st = getSt(id, root.querySelector(`#${id}`)?.value);
        st.open.has(p) ? st.open.delete(p) : st.open.add(p);
        return paintTree(id);
      }
      const pk = e.target.closest('[data-ff-pick]');
      if (pk) {
        const id = pk.dataset.ffPick, path = pk.dataset.path;
        const inp = root.querySelector(`#${id}`);
        const disp = root.querySelector(`[data-ff-display="${id}"]`);
        if (inp) { inp.value = path; inp.dispatchEvent(new Event('change', { bubbles: true })); }
        if (disp) disp.textContent = path;
        paintTree(id);
        return setOpen(id, false);
      }
      const nw = e.target.closest('[data-ff-new]');
      if (nw) {
        const id = nw.dataset.ffNew;
        root.querySelector(`[data-ff-newrow="${id}"]`)?.classList.remove('hidden');
        return root.querySelector(`[data-ff-newinp="${id}"]`)?.focus();
      }
      const nc = e.target.closest('[data-ff-newcancel]');
      if (nc) {
        const id = nc.dataset.ffNewcancel;
        root.querySelector(`[data-ff-newrow="${id}"]`)?.classList.add('hidden');
        const i = root.querySelector(`[data-ff-newinp="${id}"]`); if (i) i.value = '';
        return;
      }
      const ns = e.target.closest('[data-ff-newsave]');
      if (ns) {
        const id = ns.dataset.ffNewsave;
        const inp = root.querySelector(`#${id}`);
        const ni = root.querySelector(`[data-ff-newinp="${id}"]`);
        const created = KS.addFolder(inp.value, ni.value);
        if (!created) { KS.toast('Enter a folder name.'); ni.focus(); return; }
        const st = getSt(id, inp.value);
        st.open.add(inp.value);
        inp.value = created.path;
        const disp = root.querySelector(`[data-ff-display="${id}"]`);
        if (disp) disp.textContent = created.path;
        ni.value = '';
        root.querySelector(`[data-ff-newrow="${id}"]`)?.classList.add('hidden');
        paintTree(id);
        KS.toast(`Created folder ${created.name}`);
      }
    });
    root.addEventListener('input', (e) => {
      const s = e.target.closest('[data-ff-search]');
      if (!s) return;
      const id = s.dataset.ffSearch;
      const st = getSt(id, root.querySelector(`#${id}`)?.value);
      st.q = s.value;
      paintTree(id);
    });
    root.addEventListener('keydown', (e) => {
      const ni = e.target.closest('[data-ff-newinp]');
      if (ni && e.key === 'Enter' && !KS.isComposing(e)) {
        e.preventDefault();
        root.querySelector(`[data-ff-newsave="${ni.dataset.ffNewinp}"]`)?.click();
      }
    });
  };

  /* Standardised Search + Collapsible Folder Tree Item Picker (Browse & find mental model) */
  KS.mountItemPicker = (host, opts = {}) => {
    const items = opts.items || [];
    const st = {
      q: '',
      folder: opts.defaultFolder || 'all', /* 'all' | 'fav' | '<folderPath>' */
      includeSub: true,
      showTree: opts.showTree !== false,
      selId: opts.selectedId || (items[0] && items[0].id) || null,
      open: new Set(['\\Root\\', '\\Root\\Product disclosure\\', '\\Root\\Media\\']),
    };
    const hasFavs = items.some((i) => i.fav);
    const countUnder = (path) => items.filter((i) => (i.folder || '').startsWith(path)).length;
    const inScope = (i) => {
      if (st.folder === 'all') return true;
      if (st.folder === 'fav') return !!i.fav;
      const f = i.folder || '';
      return st.includeSub ? f.startsWith(st.folder) : f === st.folder;
    };
    const filtered = () => {
      const q = st.q.trim().toLowerCase();
      return items.filter((i) => inScope(i) && (!q || `${i.name} ${i.folder || ''} ${i.meta || ''} ${i.sub || ''}`.toLowerCase().includes(q)));
    };
    const renderTreeNode = (n, depth) => {
      const c = countUnder(n.path);
      if (opts.onlyPopulatedFolders && c === 0) return '';
      const hasKids = n.kids.some((k) => !opts.onlyPopulatedFolders || countUnder(k.path) > 0);
      const isOpen = st.open.has(n.path);
      const isSel = st.folder === n.path;
      return `<li>
        <div class="flex items-center rounded-sm ${isSel ? 'bg-light-primary-container text-light-on-primary-container font-semibold' : 'hover:bg-light-surface-subtle text-light-on-surface'}" style="padding-left:${2 + depth * 12}px">
          ${hasKids
            ? `<button type="button" data-ip-exp="${esc(n.path)}" aria-expanded="${isOpen}" class="w-5 h-6 shrink-0 flex items-center justify-center rounded-sm text-light-on-surface-variant">${KS.icon(isOpen ? 'expand_more' : 'chevron_right', 15)}</button>`
            : '<span class="w-5 shrink-0"></span>'}
          <button type="button" data-ip-folder="${esc(n.path)}" aria-current="${isSel ? 'true' : 'false'}" class="flex-1 min-w-0 flex items-center gap-1 py-1 pr-xs text-left text-label-sm">
            ${KS.icon(isSel || isOpen ? 'folder_open' : 'folder', 15, isSel ? 'text-light-primary shrink-0' : 'text-light-on-surface-variant shrink-0')}
            <span class="truncate flex-1">${esc(n.name)}</span>
            ${c ? `<span class="text-[11px] text-light-on-surface-muted tabular-nums">${c}</span>` : ''}
          </button>
        </div>
        ${hasKids && isOpen ? `<ul>${n.kids.map((k) => renderTreeNode(k, depth + 1)).join('')}</ul>` : ''}
      </li>`;
    };
    const renderCrumb = () => {
      if (st.folder === 'all') return '<span class="text-label-sm text-light-on-surface-variant">All folders</span>';
      if (st.folder === 'fav') return '<span class="text-label-sm text-light-on-surface-variant">Favourites</span>';
      const parts = st.folder.split('\\').filter(Boolean);
      let acc = '\\';
      return `<nav aria-label="Folder path" class="flex flex-wrap items-center gap-x-0.5 font-mono text-[11px] text-light-on-surface-muted"><span>\\</span>${parts.map((p, idx) => {
        acc += p + '\\';
        const last = idx === parts.length - 1;
        return `${last ? `<span class="text-light-on-surface font-semibold">${esc(p)}</span>` : `<button type="button" data-ip-folder="${esc(acc)}" class="hover:underline hover:text-light-primary">${esc(p)}</button>`}<span>\\</span>`;
      }).join('')}</nav>`;
    };

    const paint = (keepSearchFocus) => {
      const rows = filtered();
      const folderNode = KS.flatFolders().find((n) => n.path === st.folder);
      const hasSubfolders = !!(folderNode && folderNode.kids.length);
      host.innerHTML = `<div class="flex flex-col gap-xs">
        <div class="flex items-center gap-xs">
          <button type="button" data-ip-toggle-tree aria-pressed="${st.showTree}" title="${st.showTree ? 'Hide folders' : 'Browse folders'}" class="shrink-0 inline-flex items-center gap-xs px-sm py-xs rounded-sm border text-label-sm ${st.showTree ? 'border-light-primary bg-light-primary-container text-light-primary font-semibold' : 'border-light-outline text-light-on-surface-variant hover:bg-light-surface-subtle'}">${KS.icon('folder_open', 16)}<span>Folders</span></button>
          <div class="relative flex-1">
            ${KS.icon('search', 16, 'pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-muted')}
            <input data-ip-search type="search" value="${esc(st.q)}" placeholder="${esc(opts.placeholder || 'Search by name, ID, or folder…')}" aria-label="Search items" class="w-full rounded-sm border border-light-outline-input bg-light-surface pl-8 pr-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">
          </div>
        </div>
        <div class="flex gap-sm rounded-md border border-light-outline-subtle bg-light-surface overflow-hidden" style="height:${opts.height || '250px'}">
          ${st.showTree ? `<aside aria-label="Folders" class="w-48 shrink-0 border-r border-light-outline-subtle bg-light-surface-subtle/40 overflow-y-auto p-xs">
            <ul class="flex flex-col gap-0.5">
              <li><button type="button" data-ip-folder="all" class="w-full flex items-center gap-1.5 px-xs py-1 rounded-sm text-left text-label-sm ${st.folder === 'all' ? 'bg-light-primary-container text-light-on-primary-container font-semibold' : 'hover:bg-light-surface-subtle text-light-on-surface'}">${KS.icon('workspaces', 15, st.folder === 'all' ? 'text-light-primary' : 'text-light-on-surface-variant')}<span class="flex-1 truncate">All folders</span><span class="text-[11px] text-light-on-surface-muted tabular-nums">${items.length}</span></button></li>
              ${hasFavs ? `<li><button type="button" data-ip-folder="fav" class="w-full flex items-center gap-1.5 px-xs py-1 rounded-sm text-left text-label-sm ${st.folder === 'fav' ? 'bg-light-primary-container text-light-on-primary-container font-semibold' : 'hover:bg-light-surface-subtle text-light-on-surface'}">${KS.icon('star', 15, 'text-[#F5A524]')}<span class="flex-1 truncate">Favourites</span><span class="text-[11px] text-light-on-surface-muted tabular-nums">${items.filter((i) => i.fav).length}</span></button></li>` : ''}
              ${KS.FOLDERS.map((n) => renderTreeNode(n, 0)).join('')}
            </ul>
          </aside>` : ''}
          <div class="flex-1 min-w-0 flex flex-col">
            <div class="px-sm py-1.5 border-b border-light-outline-subtle bg-light-surface-subtle/30 flex items-center gap-sm flex-wrap">
              <div class="min-w-0 flex-1">${renderCrumb()}</div>
              ${hasSubfolders ? `<label class="inline-flex items-center gap-1 text-[11px] text-light-on-surface-variant cursor-pointer shrink-0"><input type="checkbox" data-ip-sub ${st.includeSub ? 'checked' : ''} class="rounded-sm border-light-outline-input text-light-primary focus:ring-0">Subfolders</label>` : ''}
              <span class="text-[11px] text-light-on-surface-muted tabular-nums shrink-0">${rows.length} ${rows.length === 1 ? 'item' : 'items'}</span>
            </div>
            <div role="listbox" aria-label="${esc(opts.label || 'Items')}" class="flex-1 overflow-y-auto divide-y divide-light-outline-subtle">
              ${rows.length ? rows.map((it) => {
                const on = it.id === st.selId;
                return `<button type="button" role="option" aria-selected="${on}" data-ip-item="${esc(it.id)}" class="w-full text-left px-sm py-xs flex items-center gap-sm transition-colors ${on ? 'bg-light-primary-container/70 text-light-primary' : 'hover:bg-light-surface-subtle text-light-on-surface'}">
                  ${it.thumb
                    ? `<img src="${esc(it.thumb)}" alt="" class="w-12 h-9 object-contain rounded-sm border border-light-outline-subtle bg-white shrink-0">`
                    : KS.icon(it.icon || 'description', 18, on ? 'text-light-primary shrink-0' : 'text-light-on-surface-variant shrink-0')}
                  <span class="flex-1 min-w-0">
                    <span class="block text-body-sm font-medium truncate">${esc(it.name)}</span>
                    <span class="block text-[11px] text-light-on-surface-muted truncate font-mono">${esc(it.folder || '\\Root\\')}${it.sub ? ` <span class="font-sans">· ${esc(it.sub)}</span>` : ''}</span>
                  </span>
                  ${it.meta ? `<span class="shrink-0 text-label-sm text-light-on-surface-variant">${esc(it.meta)}</span>` : ''}
                </button>`;
              }).join('') : `<div class="p-lg text-center text-body-sm text-light-on-surface-muted">${esc(opts.emptyText || 'No items match this search or folder.')}${st.folder !== 'all' ? ' <button type="button" data-ip-folder="all" class="text-light-primary hover:underline">Show all folders</button>' : ''}</div>`}
            </div>
          </div>
        </div>
      </div>`;
      if (keepSearchFocus) {
        const inp = host.querySelector('[data-ip-search]');
        if (inp) { inp.focus(); const len = inp.value.length; inp.setSelectionRange?.(len, len); }
      }
    };

    host.addEventListener('click', (e) => {
      if (e.target.closest('[data-ip-toggle-tree]')) { st.showTree = !st.showTree; return paint(); }
      const exp = e.target.closest('[data-ip-exp]');
      if (exp) { const p = exp.dataset.ipExp; st.open.has(p) ? st.open.delete(p) : st.open.add(p); return paint(); }
      const fld = e.target.closest('[data-ip-folder]');
      if (fld) { st.folder = fld.dataset.ipFolder; return paint(); }
      const it = e.target.closest('[data-ip-item]');
      if (it) {
        st.selId = it.dataset.ipItem;
        paint();
        const found = items.find((x) => x.id === st.selId);
        if (found && opts.onSelect) opts.onSelect(found);
      }
    });
    host.addEventListener('input', (e) => {
      if (e.target.matches('[data-ip-search]')) { st.q = e.target.value; paint(true); }
    });
    host.addEventListener('change', (e) => {
      if (e.target.matches('[data-ip-sub]')) { st.includeSub = e.target.checked; paint(); }
    });
    paint();
    return {
      getSelected: () => items.find((x) => x.id === st.selId) || null,
      refresh: () => paint(),
    };
  };

  /* ---------- Global + New dialog (Document · Content · Reusable Content) ---------- */
  KS.openNewDialog = (opts = {}) => {
    const defaultFolder = opts.folder || '\\Root\\Product disclosure\\';
    const SOURCES = {
      document: [
        { id: '2749165', name: 'MyOrg Monthly Fact Sheet', folder: '\\Root\\Product disclosure\\', editor: 'editor.html', icon: 'description', meta: '14 shared items', fav: true },
        { id: 'dtp-c49', name: 'Amendment C49arat — Planning Scheme', folder: '\\Planning Scheme: arat - Ararat\\Amendments\\', editor: 'editor-dtp.html', icon: 'description', meta: '8 shared items' },
        { id: 'keyplan-1', name: 'Keyplan Public Consultation Draft', folder: '\\Consultations\\2026\\', editor: 'editor-keyplan.html', icon: 'description', meta: '5 shared items' },
        { id: 'pds-2026', name: 'Growth Fund Product Disclosure Statement', folder: '\\Root\\Product disclosure\\Master shells\\', editor: 'editor.html', icon: 'description', meta: '19 shared items', fav: true },
        { id: 'tmd-2026', name: 'Target Market Determination — Balanced', folder: '\\Root\\Governance\\', editor: 'editor.html', icon: 'description', meta: '6 shared items' },
      ],
      content: [
        { id: 'c-overview', name: 'Fund Overview', folder: '\\Root\\Product disclosure\\Sections\\', editor: 'editor.html', icon: 'article', meta: 'v0.18 · Content' },
        { id: 'c-fees', name: 'Fees & Other Costs Summary', folder: '\\Root\\Product disclosure\\Sections\\', editor: 'editor.html', icon: 'article', meta: 'v1.4 · Content', fav: true },
        { id: 'c-dam', name: 'Clause 52.02 — Dam Capacity Threshold', folder: '\\Planning Scheme: arat - Ararat\\Amendments\\', editor: 'editor-dtp.html', icon: 'article', meta: 'v0.1 · Content' },
        { id: 'c-elig', name: 'Eligibility & Application Process', folder: '\\Root\\Product disclosure\\Sections\\', editor: 'editor.html', icon: 'article', meta: 'v0.4 · Content' },
      ],
      reusable: [
        { id: 'r-risk', name: 'Standard Investment Risk Disclaimer', folder: '\\Root\\Clause banks\\', editor: 'editor.html', icon: 'hub', meta: 'Used in 12 docs', fav: true },
        { id: 'r-rg97', name: 'RG 97 Fee Disclosure Footnote', folder: '\\Root\\Clause banks\\', editor: 'editor.html', icon: 'hub', meta: 'Used in 9 docs' },
        { id: 'r-contact', name: 'MyOrg Contact & Complaints Block', folder: '\\Root\\00. CAB Demo\\Clause banks\\', editor: 'editor.html', icon: 'hub', meta: 'Used in 24 docs' },
        { id: 'r-privacy', name: 'Privacy & Data Collection Notice', folder: '\\Root\\Governance\\', editor: 'editor.html', icon: 'hub', meta: 'Used in 17 docs' },
      ],
    };
    const KINDS = [
      ['document', 'description', 'Document'],
      ['content', 'article', 'Content'],
      ['reusable', 'library_books', 'Reusable Content'],
    ];
    const MODES_FOR = {
      document: [['blank', 'note_add', 'Blank document'], ['duplicate', 'content_copy', 'Duplicate document'], ['word', 'upload_file', 'Import Word (.docx)']],
      content: [['blank', 'note_add', 'Blank content'], ['duplicate', 'content_copy', 'Duplicate content']],
      reusable: [['blank', 'note_add', 'Blank reusable content'], ['duplicate', 'content_copy', 'Duplicate reusable content']],
    };
    let kind = opts.kind || 'document';
    let mode = opts.mode || 'blank';
    let srcId = SOURCES[kind][0].id;
    let dupShared = 'link';

    const fld = 'mt-xs w-full min-h-[38px] rounded-sm border border-light-outline-input bg-light-surface px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0';
    const renderKindBody = () => {
      const modes = MODES_FOR[kind];
      const picked = (SOURCES[kind] || []).find((it) => it.id === srcId) || SOURCES[kind][0];
      const sub = (() => {
        if (mode === 'duplicate') {
          return `<div class="flex flex-col gap-sm text-body-sm">
            <div id="ndSrcPicker"></div>
            ${kind === 'document' && picked ? `<fieldset id="ndSharedOpts" class="rounded-md border border-light-outline-subtle p-sm flex flex-col gap-xs">
              <legend class="px-1 text-label-sm text-light-on-surface-variant">Shared content (<span id="ndSharedMeta">${esc(picked.meta)}</span>)</legend>
              <label class="inline-flex items-start gap-xs cursor-pointer"><input type="radio" name="ndDupShared" value="link" ${dupShared === 'link' ? 'checked' : ''} class="mt-0.5"><span><strong class="text-light-on-surface">Keep shared content linked</strong><span class="block text-label-sm text-light-on-surface-muted">Edits to shared clauses stay synchronized across both documents.</span></span></label>
              <label class="inline-flex items-start gap-xs cursor-pointer"><input type="radio" name="ndDupShared" value="copy" ${dupShared === 'copy' ? 'checked' : ''} class="mt-0.5"><span><strong class="text-light-on-surface">Copy all content as independent items</strong><span class="block text-label-sm text-light-on-surface-muted">Detaches from shared clauses so changes only affect the new document.</span></span></label>
            </fieldset>` : ''}
          </div>`;
        }
        if (mode === 'word' && kind === 'document') {
          return `<div class="rounded-md border border-dashed border-light-outline p-md flex flex-col gap-sm text-body-sm">
            <label class="block">Word document (.docx)
              <input id="ndWordFile" type="file" accept=".doc,.docx" class="mt-xs block w-full text-body-sm">
            </label>
            <label class="block">Split into Keystone sections at
              <select id="ndSplit" class="${fld}"><option value="h1h2">Heading 1 &amp; Heading 2 (recommended)</option><option value="h1">Heading 1 only</option><option value="none">Single content item</option></select>
            </label>
          </div>`;
        }
        if (kind === 'reusable') {
          return `<p class="rounded-md bg-light-surface-subtle p-sm text-body-sm text-light-on-surface-variant">Creates a blank <strong class="text-light-on-surface">Reusable Content</strong> item (clause, disclaimer, or table) that can be linked across multiple documents.</p>`;
        }
        if (kind === 'content') {
          return `<p class="rounded-md bg-light-surface-subtle p-sm text-body-sm text-light-on-surface-variant">Creates a blank standalone <strong class="text-light-on-surface">Content</strong> item in the selected folder.</p>`;
        }
        return `<p class="rounded-md bg-light-surface-subtle p-sm text-body-sm text-light-on-surface-variant">Creates a blank Keystone document with a starter section so you can build structure as you write.</p>`;
      })();
      return `<div class="flex flex-col gap-sm">
        <div role="tablist" aria-label="Start method" class="grid ${modes.length === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-xs">
          ${modes.map(([id, ic, lbl]) => `<button type="button" role="tab" data-nd-mode="${id}" aria-selected="${mode === id}" class="px-sm py-xs rounded-sm border text-label-sm inline-flex items-center justify-center gap-xs transition-colors ${mode === id ? 'border-light-primary bg-light-primary-container text-light-primary font-semibold' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'}">${KS.icon(ic, 16)}<span>${lbl}</span></button>`).join('')}
        </div>
        ${sub}
      </div>`;
    };

    const body = `<div class="flex flex-col gap-md">
      <div role="tablist" aria-label="Item type" class="grid grid-cols-3 gap-xs">
        ${KINDS.map(([id, ic, lbl]) => `<button type="button" role="tab" data-nd-kind="${id}" aria-selected="${kind === id}" class="px-sm py-sm rounded-sm border text-label-md flex flex-col items-center gap-1 transition-colors ${kind === id ? 'border-light-primary bg-light-primary-container text-light-primary font-semibold' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'}">${KS.icon(ic, 20)}<span>${lbl}</span></button>`).join('')}
      </div>
      <div id="ndKindBody">${renderKindBody()}</div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-sm text-body-sm pt-sm border-t border-light-outline-subtle">
        <label>Name
          <input id="ndName" type="text" placeholder="e.g. Q2 2027 Monthly Fact Sheet" class="${fld}">
        </label>
        ${KS.folderField('ndFolder', defaultFolder, { label: 'Target folder' })}
      </div>
    </div>`;

    const box = KS.dialog({
      title: 'New',
      confirm: 'Create & open',
      cancel: 'Cancel',
      size: 'max-w-3xl',
      body,
      onConfirm: (b) => {
        const name = (b.querySelector('#ndName').value || '').trim();
        if (!name) { b.querySelector('#ndName').focus(); KS.toast('Enter a name first.'); return false; }
        const folder = b.querySelector('#ndFolder').value;
        const src = (SOURCES[kind] || []).find((d) => d.id === srcId) || (SOURCES[kind] || [])[0];
        let dest = (src && src.editor) || 'editor.html';
        let detail = '';
        if (mode === 'duplicate' && src) {
          detail = `duplicated from “${src.name}”${kind === 'document' ? (dupShared === 'link' ? ' (shared content linked)' : ' (independent copy)') : ''}`;
        } else if (kind === 'document' && mode === 'word') {
          detail = 'Document imported from Word (.docx)';
        } else {
          detail = kind === 'document' ? 'Blank document' : kind === 'reusable' ? 'Blank Reusable Content' : 'Blank Content';
        }
        KS.toast(`Created “${name}” (${detail}) in ${folder}.`, { duration: 4000 });
        setTimeout(() => { location.href = `${dest}?new=${encodeURIComponent(name)}&kind=${encodeURIComponent(kind)}`; }, 350);
      },
    });
    KS.wireFolderFields(box);

    const mountPickerIfNeeded = () => {
      const host = box.querySelector('#ndSrcPicker');
      if (!host) return;
      KS.mountItemPicker(host, {
        items: SOURCES[kind] || [],
        selectedId: srcId,
        onlyPopulatedFolders: true,
        height: '210px',
        placeholder: `Search ${kind === 'document' ? 'documents' : kind === 'reusable' ? 'reusable content' : 'content'} by name or folder…`,
        onSelect: (it) => {
          srcId = it.id;
          const metaEl = box.querySelector('#ndSharedMeta');
          if (metaEl) metaEl.textContent = it.meta || '';
          const inp = box.querySelector('#ndName');
          if (inp && (!inp.value.trim() || inp.dataset.auto === '1')) {
            inp.value = `${it.name} (Copy)`;
            inp.dataset.auto = '1';
          }
        },
      });
    };

    const refresh = () => {
      box.querySelectorAll('[data-nd-kind]').forEach((btn) => {
        const on = btn.dataset.ndKind === kind;
        btn.setAttribute('aria-selected', String(on));
        btn.className = `px-sm py-sm rounded-sm border text-label-md flex flex-col items-center gap-1 transition-colors ${on ? 'border-light-primary bg-light-primary-container text-light-primary font-semibold' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'}`;
      });
      const kb = box.querySelector('#ndKindBody');
      if (kb) kb.innerHTML = renderKindBody();
      mountPickerIfNeeded();
      if (mode === 'duplicate') {
        const src = (SOURCES[kind] || []).find((d) => d.id === srcId) || (SOURCES[kind] || [])[0];
        const inp = box.querySelector('#ndName');
        if (src && inp && (!inp.value.trim() || inp.dataset.auto === '1')) {
          inp.value = `${src.name} (Copy)`;
          inp.dataset.auto = '1';
        }
      }
    };
    mountPickerIfNeeded();

    box.addEventListener('click', (e) => {
      const k = e.target.closest('[data-nd-kind]');
      if (k) {
        kind = k.dataset.ndKind;
        if (!MODES_FOR[kind].some(([id]) => id === mode)) mode = 'blank';
        srcId = SOURCES[kind][0].id;
        return refresh();
      }
      const m = e.target.closest('[data-nd-mode]');
      if (m) { mode = m.dataset.ndMode; return refresh(); }
    });
    box.addEventListener('input', (e) => {
      if (e.target.id === 'ndName') { e.target.dataset.auto = '0'; }
    });
    box.addEventListener('change', (e) => {
      if (e.target.name === 'ndDupShared') { dupShared = e.target.value; }
    });
  };
  KS.openNewDocumentDialog = KS.openNewDialog;

  KS.donut = (parts, label, size = 'w-14 h-14') => {
    const C = 2 * Math.PI * 14;
    const total = parts.reduce((a, p) => a + p.n, 0) || 1;
    let off = 0;
    const arcs = parts
      .filter((p) => p.n)
      .map((p) => {
        const len = (p.n / total) * C;
        const el = `<circle cx="18" cy="18" r="14" fill="none" stroke="${p.color}" stroke-width="4" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 18 18)"></circle>`;
        off += len;
        return el;
      })
      .join('');
    return `<svg viewBox="0 0 36 36" class="${size} shrink-0" role="img" aria-label="${esc(label)}"><circle cx="18" cy="18" r="14" fill="none" stroke="#E0E0E0" stroke-width="4"></circle>${arcs}</svg>`;
  };

  /* ---------- Toast (ODL Notification / Alert) ---------- */
  KS.toast = (msg, opts = {}) => {
    let host = document.getElementById('toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'toast-host';
      host.className = 'fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-sm pointer-events-none';
      document.body.appendChild(host);
    }
    if (opts.replace) host.replaceChildren();
    const tone = opts.tone || 'info';
    const ic = ({ info: 'info', success: 'check_circle', warning: 'warning_amber', error: 'warning' })[tone] || 'info';
    const icCls = ({ info: 'text-light-primary', success: 'text-light-success', warning: 'text-light-warning', error: 'text-light-error' })[tone] || 'text-light-primary';
    const t = document.createElement('div');
    t.setAttribute('role', tone === 'error' ? 'alert' : 'status');
    t.className = `pointer-events-auto odl-alert odl-alert-${tone} shadow-lg min-w-[280px] max-w-lg items-center`;
    t.innerHTML = `${KS.icon(ic, 18, `${icCls} shrink-0`)}<span class="flex-1 text-body-sm">${esc(msg)}</span>`;
    if (opts.action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'odl-btn odl-btn-text text-light-primary font-semibold';
      b.textContent = opts.action.label;
      b.addEventListener('click', () => { t.remove(); opts.action.onClick(); });
      t.appendChild(b);
    }
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'odl-icon-btn shrink-0';
    x.setAttribute('aria-label', 'Dismiss notification');
    x.innerHTML = KS.icon('close', 16);
    x.addEventListener('click', () => t.remove());
    t.appendChild(x);
    host.appendChild(t);
    while (host.children.length > 3) host.firstElementChild.remove();
    setTimeout(() => t.remove(), opts.duration || 4500);
  };

  /* ---------- Dialog (ODL Dialog + native <dialog>, Modern Web Guidance) ---------- */
  if (!document.getElementById('ksDialogStyle')) {
    const st = document.createElement('style');
    st.id = 'ksDialogStyle';
    st.textContent = `
      dialog.ks-dialog {
        width: min(100% - 2rem, var(--ks-dlg-w, 28rem));
        max-height: min(90vh, 100%);
        margin: auto;
        padding: 0;
      }
      dialog.ks-dialog:modal { overscroll-behavior: contain; }
      dialog.ks-dialog::backdrop {
        background: rgba(0,0,0,.4);
        overflow: hidden;
        overscroll-behavior: contain;
      }
      html[data-theme="dark"] dialog.ks-dialog::backdrop { background: rgba(0,0,0,.65); }
    `;
    document.head.appendChild(st);
  }
  KS.dialog = ({ title, body, confirm = 'Apply', cancel = 'Cancel', danger = false, size = 'max-w-md', onConfirm, onClose }) => {
    const id = 'dlg' + Math.random().toString(36).slice(2, 7);
    const width = ({ 'max-w-sm': '24rem', 'max-w-md': '28rem', 'max-w-lg': '32rem', 'max-w-xl': '36rem', 'max-w-2xl': '42rem', 'max-w-3xl': '48rem', 'max-w-4xl': '56rem', 'max-w-5xl': '64rem', 'max-w-6xl': '72rem', 'max-w-7xl': '80rem' })[size] || '28rem';
    const dlg = document.createElement('dialog');
    dlg.className = 'ks-dialog odl-dialog flex flex-col';
    dlg.style.setProperty('--ks-dlg-w', width);
    dlg.setAttribute('aria-labelledby', id);
    dlg.setAttribute('closedby', 'any'); /* progressive enhancement: light-dismiss when supported */
    dlg.innerHTML = `
      <div class="odl-dialog-title shrink-0">
        <h2 id="${id}" class="text-title-lg text-light-on-surface">${esc(title)}</h2>
        <button type="button" data-close aria-label="Close dialog" class="odl-icon-btn">${KS.icon('close', 20)}</button>
      </div>
      <div class="odl-dialog-content text-body-md text-light-on-surface flex-1 min-h-0 overflow-y-auto">${body}</div>
      <div class="odl-dialog-actions shrink-0">
        <button type="button" data-close ${danger ? 'autofocus' : ''} class="odl-btn odl-btn-outlined">${esc(confirm === null ? 'Close' : cancel)}</button>
        ${confirm === null ? '' : `<button type="button" data-confirm ${danger ? '' : 'autofocus'} class="odl-btn ${danger ? 'odl-btn-error' : 'odl-btn-primary'}">${esc(confirm)}</button>`}
      </div>`;
    const close = () => { if (dlg.open) dlg.close(); };
    dlg.addEventListener('close', () => { dlg.remove(); if (onClose) onClose(); });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) return close(); /* backdrop / light dismiss fallback */
      if (e.target.closest('[data-close]')) close();
    });
    const cBtn = dlg.querySelector('[data-confirm]');
    if (cBtn) {
      cBtn.addEventListener('click', () => {
        if (onConfirm && onConfirm(dlg) === false) return;
        close();
      });
    }
    const firstField = dlg.querySelector('select, input, textarea');
    if (firstField && !danger) {
      dlg.querySelectorAll('[autofocus]').forEach((el) => el.removeAttribute('autofocus'));
      firstField.setAttribute('autofocus', '');
    }
    document.body.appendChild(dlg);
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else { dlg.setAttribute('open', ''); } /* extremely old engines only */
    return dlg;
  };
  KS.selectField = (id, label, options, value) => `
    <label for="${id}" class="block text-label-md text-light-on-surface mb-xs">${esc(label)}</label>
    <select id="${id}" class="odl-input w-full px-md py-sm text-body-md text-light-on-surface">
      ${options.map((o) => `<option value="${esc(o)}" ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}
    </select>`;

  /* ---------- States: per-package selection, due dates and reminders ---------- */
  KS.TODAY = '2026-12-03';
  KS.STATES = [
    { id: 'in-process', label: 'In process', icon: 'schedule' },
    { id: 'process-complete', label: 'Process complete', icon: 'check_circle' },
    { id: 'transmit-ready', label: 'Transmit ready', icon: 'send' },
    { id: 'transmit-success', label: 'Transmit success', icon: 'task_alt' },
    { id: 'transmit-failed', label: 'Transmit failed', icon: 'error_outline' },
    { id: 'verified', label: 'Verified', icon: 'verified_user' },
    { id: 'update-in-progress', label: 'Update in progress', icon: 'edit_note' },
    { id: 'review-pending', label: 'Review pending', icon: 'pending_actions' },
    { id: 'verification-in-progress', label: 'Verification in progress', icon: 'fact_check' },
    { id: 'review-in-progress', label: 'Review in progress', icon: 'rate_review' },
  ];
  KS.state = (id) => KS.STATES.find((s) => s.id === id);
  KS.REMINDERS = [['none', 'No reminder', null], ['due', 'On the due date', 0], ['1d', '1 day before', 1], ['3d', '3 days before', 3], ['7d', '1 week before', 7]];
  KS.NOTIFY = [['owners', 'Document owners'], ['creator', 'Package creator'], ['both', 'Owners and creator']];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  KS.fmtDate = (iso, short) => { if (!iso) return ''; const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]}${short ? '' : ' ' + y}`; };
  KS.addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return t.toISOString().slice(0, 10); };
  KS.reminderDate = (due, rem) => { const r = KS.REMINDERS.find((x) => x[0] === rem); return due && r && r[2] !== null ? KS.addDays(due, -r[2]) : ''; };
  KS.dueStatus = (due) => (!due ? '' : due < KS.TODAY ? 'overdue' : due === KS.TODAY ? 'today' : '');
  const blank = (id, on) => ({ id, on, due: '', reminder: 'none', notify: 'owners' });
  /* New packages start with the five core states and no dates */
  KS.defaultStates = () => KS.STATES.map((s, i) => blank(s.id, i < 5));
  /* The Q2 roll starts with every state, dated in a typical lifecycle */
  KS.rollStates = () => {
    const dates = ['2026-12-07', '2026-12-11', '2026-12-14', '2026-12-16', '2026-12-16', '2026-12-18', '2026-12-21', '2026-12-23', '2027-01-05', '2027-01-09'];
    const rem = ['1d', '3d', '3d', 'none', 'due', 'none', '7d', '3d', '1d', 'none'];
    return KS.STATES.map((s, i) => ({ id: s.id, on: true, due: dates[i], reminder: rem[i], notify: i % 3 === 0 ? 'both' : 'owners' }));
  };
  /* Dated states first (earliest due date first), then undated states in their default order */
  KS.orderStates = (cfg) =>
    cfg.map((c, i) => ({ ...c, idx: i })).filter((c) => c.on)
      .sort((a, b) => (a.due || '9999-99-99').localeCompare(b.due || '9999-99-99') || a.idx - b.idx);
  KS.stateSummary = (cfg) => {
    const o = KS.orderStates(cfg);
    const next = o.find((s) => s.due && s.due >= KS.TODAY);
    const nextTxt = next ? `Next due: ${KS.state(next.id).label}, ${KS.fmtDate(next.due, true)}` : (o.some((s) => s.due) ? 'No upcoming due dates' : 'No due dates set');
    return `<div class="flex flex-wrap items-center justify-between gap-sm">
      <p class="text-body-sm text-light-on-surface-variant"><strong class="font-semibold text-light-on-surface">${o.length} ${o.length === 1 ? 'state' : 'states'} in use</strong> · ordered by due date · ${esc(nextTxt)}</p>
      <button type="button" data-rules class="inline-flex items-center gap-xs text-label-md text-light-primary hover:underline">${KS.icon('rule', 16)}Edit state rules</button></div>`;
  };

  KS.stateRulesDialog = ({ cfg, counts = {}, onSave }) => {
    const rowHtml = (c) => {
      const s = KS.state(c.id), n = counts[c.id] || 0;
      return `<tr data-state="${c.id}" class="border-b border-light-outline-subtle last:border-b-0">
        <td class="p-md"><input type="checkbox" data-on ${c.on ? 'checked' : ''} aria-label="Use ${esc(s.label)} in this package" class="rounded-sm border-light-outline text-light-primary focus:ring-light-primary"></td>
        <td class="p-md"><span class="flex items-center gap-sm whitespace-nowrap">${KS.icon(s.icon, 18, 'text-light-on-surface-variant')}<span class="text-body-md">${esc(s.label)}</span>${n ? KS.chip(`${n} ${n === 1 ? 'item' : 'items'}`, 'neutral') : ''}</span></td>
        <td class="p-md"><input type="date" data-due value="${c.due}" aria-label="Due date for ${esc(s.label)}" class="rounded-sm border border-light-outline bg-light-surface px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0 disabled:bg-light-surface-subtle disabled:text-light-on-surface-disabled">
          <span data-dstatus class="block text-label-sm mt-xs"></span></td>
        <td class="p-md"><select data-rem aria-label="Reminder for ${esc(s.label)}" class="rounded-sm border border-light-outline bg-light-surface px-sm py-xs pr-8 text-body-sm focus:border-light-primary focus:ring-0 disabled:bg-light-surface-subtle disabled:text-light-on-surface-disabled">
          ${KS.REMINDERS.map(([v, l]) => `<option value="${v}" ${c.reminder === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <span data-remdate class="block text-label-sm text-light-on-surface-muted mt-xs"></span></td>
        <td class="p-md"><select data-notify aria-label="Notify for ${esc(s.label)}" class="rounded-sm border border-light-outline bg-light-surface px-sm py-xs pr-8 text-body-sm focus:border-light-primary focus:ring-0 disabled:bg-light-surface-subtle disabled:text-light-on-surface-disabled">
          ${KS.NOTIFY.map(([v, l]) => `<option value="${v}" ${c.notify === v ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
        <td class="p-md text-center tabular-nums text-body-md" data-order>—</td></tr>`;
    };
    const body = `<div class="flex flex-col gap-md">
      <p class="text-body-sm text-light-on-surface-variant">Choose the states this package uses, then set a due date and reminder for each. <strong class="text-light-on-surface">Due dates decide the order</strong> states appear on the Process control board; states without a date follow the dated ones.</p>
      <div class="flex items-center justify-end gap-md"><button type="button" data-sr-all class="text-label-md text-light-primary hover:underline">Select all</button>
        <button type="button" data-sr-none class="text-label-md text-light-primary hover:underline">Clear all</button>
        <button type="button" data-sr-cleardates class="text-label-md text-light-primary hover:underline">Clear dates</button></div>
      <div class="overflow-x-auto border border-light-outline-subtle rounded-sm"><table class="w-full text-left">
        <thead><tr class="border-b border-light-outline-subtle bg-light-surface-subtle text-label-md text-light-on-surface-variant">
          <th class="p-md w-10"><span class="sr-only">Use</span></th><th class="p-md">State</th><th class="p-md">Due date</th><th class="p-md">Reminder</th><th class="p-md">Notify</th><th class="p-md text-center">Order</th></tr></thead>
        <tbody>${cfg.map(rowHtml).join('')}</tbody></table></div>
      <p data-sr-preview class="text-body-sm text-light-on-surface-variant" aria-live="polite"></p>
      <p data-sr-warn class="hidden rounded-sm px-md py-sm text-body-sm" role="status"></p></div>`;
    const read = (box) => [...box.querySelectorAll('tr[data-state]')].map((tr) => ({ id: tr.dataset.state, on: tr.querySelector('[data-on]').checked,
      due: tr.querySelector('[data-due]').value, reminder: tr.querySelector('[data-rem]').value, notify: tr.querySelector('[data-notify]').value }));
    const box = KS.dialog({ title: 'State rules', size: 'max-w-4xl', confirm: 'Apply state rules', body,
      onConfirm: (b) => { const rows = read(b); if (!rows.some((r) => r.on)) { KS.toast('Select at least one state'); return false; } onSave(rows); } });
    const refresh = () => {
      const rows = read(box), order = KS.orderStates(rows);
      box.querySelectorAll('tr[data-state]').forEach((tr, i) => {
        const r = rows[i], pos = order.findIndex((o) => o.id === r.id);
        ['[data-due]', '[data-rem]', '[data-notify]'].forEach((s) => (tr.querySelector(s).disabled = !r.on));
        tr.classList.toggle('opacity-60', !r.on);
        tr.querySelector('[data-order]').textContent = r.on ? pos + 1 : '—';
        const ds = r.on ? KS.dueStatus(r.due) : '', el = tr.querySelector('[data-dstatus]');
        el.textContent = ds === 'overdue' ? 'Overdue' : ds === 'today' ? 'Due today' : '';
        el.className = `block text-label-sm mt-xs ${ds === 'overdue' ? 'text-light-error' : 'text-light-on-warning-container'}`;
        const rd = r.on ? KS.reminderDate(r.due, r.reminder) : '';
        tr.querySelector('[data-remdate]').textContent = rd ? `Reminds on ${KS.fmtDate(rd)}` : (r.on && r.reminder !== 'none' && !r.due ? 'Set a due date first' : '');
      });
      box.querySelector('[data-sr-preview]').innerHTML = order.length
        ? `<strong class="text-light-on-surface">Board order:</strong> ${order.map((o) => esc(KS.state(o.id).label)).join(' → ')}` : '';
      const moved = rows.filter((r) => !r.on).reduce((a, r) => a + (counts[r.id] || 0), 0), w = box.querySelector('[data-sr-warn]');
      if (!order.length) { w.className = 'rounded-sm px-md py-sm text-body-sm bg-light-error-container text-light-on-error-container'; w.textContent = 'Select at least one state.'; }
      else if (moved) { w.className = 'rounded-sm px-md py-sm text-body-sm bg-light-warning-container text-light-on-warning-container'; w.textContent = `${moved} ${moved === 1 ? 'item is' : 'items are'} in states you’ve turned off. ${moved === 1 ? 'It' : 'They'} will move to “${KS.state(order[0].id).label}”.`; }
      else w.className = 'hidden';
    };
    box.addEventListener('input', refresh);
    box.addEventListener('change', refresh);
    box.addEventListener('click', (e) => {
      if (e.target.closest('[data-sr-all]')) box.querySelectorAll('[data-on]').forEach((c) => (c.checked = true));
      else if (e.target.closest('[data-sr-none]')) box.querySelectorAll('[data-on]').forEach((c) => (c.checked = false));
      else if (e.target.closest('[data-sr-cleardates]')) box.querySelectorAll('[data-due]').forEach((c) => (c.value = ''));
      else return;
      refresh();
    });
    refresh();
  };

  /* ---------- Tags: package catalogue, applied per item ---------- */
  KS.tagsDialog = ({ catalog = [], items = [], selectedIds = [], onSave }) => {
    const sel = new Set(selectedIds);
    const selected = items.filter((i) => sel.has(i.id));
    const assign = new Map(items.map((i) => [i.id, new Set(i.tags || [])]));
    let tags = [...new Set([...(catalog || []), ...items.flatMap((i) => i.tags || [])])].sort((a, b) => a.localeCompare(b));
    const count = (t) => [...assign.values()].filter((s) => s.has(t)).length;
    const stateOf = (t) => {
      if (!selected.length) return 'na';
      const n = selected.filter((i) => assign.get(i.id).has(t)).length;
      return n === 0 ? 'off' : n === selected.length ? 'on' : 'mixed';
    };
    const row = (t) => {
      const n = count(t);
      const box = selected.length
        ? `<input type="checkbox" data-tag-on="${esc(t)}" ${stateOf(t) === 'on' ? 'checked' : ''} aria-label="Apply ${esc(t)} to the selected ${selected.length === 1 ? 'item' : 'items'}" class="rounded-sm border-light-outline text-light-primary focus:ring-light-primary">`
        : '';
      return `<li class="flex items-center gap-md px-md py-sm border-b border-light-outline-subtle last:border-b-0">
        ${box}<span class="flex-1 min-w-0 flex items-center gap-sm">${KS.chip(t, 'neutral')}<span class="text-body-sm text-light-on-surface-muted tabular-nums">${n} ${n === 1 ? 'item' : 'items'}</span></span>
        <button type="button" data-tag-remove="${esc(t)}" aria-label="Remove ${esc(t)} from this package" class="p-xs rounded-sm text-light-on-surface-variant hover:bg-light-surface-subtle">${KS.icon('close', 16)}</button></li>`;
    };
    const body = `<div class="flex flex-col gap-md">
      <p data-tag-note class="text-body-sm text-light-on-surface-variant"></p>
      <ul data-taglist class="border border-light-outline-subtle rounded-sm max-h-72 overflow-y-auto" aria-label="Tags on this package"></ul>
      <div class="flex items-center gap-sm">
        <input data-tag-input type="text" aria-label="New tag" placeholder="New tag, e.g. Q3 refresh" class="flex-1 rounded-sm border border-light-outline bg-light-surface px-md py-sm text-body-md focus:border-light-primary focus:ring-0">
        <button type="button" data-tag-add class="px-md py-sm rounded-sm border border-light-outline-subtle text-label-md text-light-primary hover:bg-light-primary-container">Add tag</button>
      </div>
      <p data-tag-err class="hidden text-body-sm text-light-error" role="status"></p></div>`;
    const box = KS.dialog({ title: 'Tags', size: 'max-w-lg', confirm: 'Apply tags', body,
      onConfirm: () => onSave({ catalog: tags.slice(), assignments: Object.fromEntries([...assign].map(([id, set]) => [id, [...set]])) }) });
    const paint = () => {
      const list = box.querySelector('[data-taglist]');
      list.innerHTML = tags.length ? tags.map(row).join('') : '<li class="px-md py-lg text-body-sm text-light-on-surface-variant">No tags on this package yet. Add one below.</li>';
      list.querySelectorAll('[data-tag-on]').forEach((c) => { c.indeterminate = stateOf(c.dataset.tagOn) === 'mixed'; });
      box.querySelector('[data-tag-note]').textContent = selected.length
        ? `Applying to ${selected.length} selected ${selected.length === 1 ? 'item' : 'items'}. A tick adds the tag to every selected item, and clearing it removes the tag from them. A dash means only some of the selection has that tag.`
        : 'No items selected. Add or remove tags for this package, then select items when you want to apply them.';
    };
    const err = (msg) => { const e = box.querySelector('[data-tag-err]'); e.textContent = msg; e.classList.toggle('hidden', !msg); };
    const add = () => {
      const input = box.querySelector('[data-tag-input]');
      const name = input.value.trim().replace(/\s+/g, ' ');
      if (!name) { err('Enter a tag name.'); input.focus(); return; }
      if (tags.some((t) => t.toLowerCase() === name.toLowerCase())) { err(`“${name}” is already a tag.`); input.focus(); return; }
      tags.push(name);
      selected.forEach((i) => assign.get(i.id).add(name));
      input.value = '';
      err('');
      paint();
      input.focus();
    };
    box.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-tag-remove]');
      if (rm) { const t = rm.dataset.tagRemove; tags = tags.filter((x) => x !== t); assign.forEach((set) => set.delete(t)); err(''); paint(); }
      else if (e.target.closest('[data-tag-add]')) add();
    });
    box.addEventListener('change', (e) => {
      const c = e.target.closest('[data-tag-on]');
      if (!c) return;
      selected.forEach((i) => { const set = assign.get(i.id); c.checked ? set.add(c.dataset.tagOn) : set.delete(c.dataset.tagOn); });
      paint();
    });
    box.querySelector('[data-tag-input]').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !KS.isComposing(e)) { e.preventDefault(); add(); } });
    paint();
  };

  /* ---------- Package actions inspector (identical on both pages) ---------- */
  KS.ACTIONS = {
    add: ['Add items', 'add'],
    remove: ['Remove selected', 'remove_circle_outline'],
    owners: ['Update owners', 'manage_accounts'],
    workflow: ['Run workflow', 'account_tree'],
    verify: ['Run verifications', 'fact_check'],
    batch: ['Run batch', 'playlist_play'],
    report: ['Package report (PDF)', 'picture_as_pdf'],
    rules: ['State rules', 'rule'],
    tags: ['Tags', 'sell'],
  };
  KS.GROUPS = [
    ['Items', ['add', 'remove']],
    ['Ownership', ['owners']],
    ['Process', ['workflow', 'verify', 'batch']],
    ['Reporting', ['report']],
    ['Package', ['rules', 'tags']],
  ];
  const open = { wf: false, tpl: false };
  /* The inspector shows one panel at a time: Package actions, AI assistant or Properties. The last two are in package-ai.js. */
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  KS._panel = 'actions';
  const PANELS = { actions: ['w-72', 'Package actions'], ai: ['w-[420px]', 'AI assistant'], props: ['w-80', 'Properties'] };
  KS.renderInspector = (cfg, focusSel) => {
    KS._cfg = cfg = cfg || KS._cfg;
    const el = document.getElementById('inspector');
    if (!el) return;
    const p = KS._panel, scroller = el.querySelector('[data-iscroll]'), top = scroller ? scroller.scrollTop : 0, same = el.dataset.panel === p;
    el.className = `${el.classList.contains('hidden') ? 'hidden ' : ''}${PANELS[p][0]} bg-light-surface border-l border-light-outline-subtle flex flex-col shrink-0 sticky top-0 self-start h-[calc(100vh-56px)]`;
    el.dataset.panel = p; el.setAttribute('aria-label', PANELS[p][1]);
    const done = () => {
      const sc = el.querySelector('[data-iscroll]'); if (sc && same) sc.scrollTop = top;
      if (focusSel) { const f = el.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
      KS.paintRail();
    };
    if (p !== 'actions' && window.KSPackageAI) { el.innerHTML = p === 'ai' ? window.KSPackageAI.aiPanel(cfg.ai) : window.KSPackageAI.propsPanel(cfg.props); return done(); }
    const on = (id) => cfg.enabled[id] !== false;
    const btn = (id, label, icon, note = '', tip = '') => {
      const ok = on(id);
      const hint = !ok && cfg.hints && cfg.hints[id] ? cfg.hints[id] : tip;
      return `<button type="button" data-action="${esc(id)}" ${ok ? '' : 'disabled aria-disabled="true"'} ${hint ? `title="${esc(hint)}"` : ''}
        class="w-full px-sm py-sm rounded-sm flex items-center gap-md text-left transition-colors duration-state-change ${ok ? 'text-light-on-surface hover:bg-light-surface-subtle' : 'text-light-on-surface-disabled cursor-not-allowed'}">
        ${KS.icon(icon, 18, ok ? 'text-light-on-surface-variant' : '')}<span class="text-body-md flex-1 min-w-0">${esc(label)}</span>${note ? `<span class="shrink-0 text-body-sm text-light-on-surface-variant tabular-nums">${esc(note)}</span>` : ''}</button>`;
    };
    const groups = KS.GROUPS.map(
      ([name, ids]) => `<div class="px-sm py-xs border-b border-light-outline-subtle last:border-b-0">
        <p class="px-sm pt-xs text-label-sm text-light-on-surface-muted">${name}</p>
        ${ids.map((id) => btn(id, KS.ACTIONS[id][0], KS.ACTIONS[id][1])).join('')}</div>`
    ).join('');
    const section = (key, title, inner) => `<div class="border-t border-light-outline-subtle">
        <button type="button" data-toggle="${key}" aria-expanded="${open[key]}" class="w-full px-lg py-md flex items-center justify-between hover:bg-light-surface-subtle">
          <span class="text-title-sm text-light-on-surface">${title}</span>${KS.icon(open[key] ? 'expand_less' : 'expand_more', 16, 'text-light-on-surface-variant')}</button>
        ${open[key] ? `<div class="px-sm pb-sm">${inner}</div>` : ''}</div>`;
    const wf = btn('wf:analyse', 'Analyse workflow', 'account_tree', '', 'Inspect workflow steps and history for an item in this package');
    const tpl = [['tpl:analyse', 'Analyse verification', 'analytics'], ['tpl:compliance', 'Generate Compliance Certificate', 'workspace_premium']]
      .map(([id, l, i]) => btn(id, l, i)).join('');
    el.innerHTML = `
      <div class="px-lg py-md border-b border-light-outline-subtle flex items-center justify-between shrink-0">
        <div class="flex items-center gap-sm">
          <h2 class="text-title-sm text-light-on-surface">Package actions</h2>
          <span class="px-xs py-0.5 rounded-xs bg-light-surface-subtle border border-light-outline-subtle text-label-sm text-light-on-surface-variant">BASIC</span>
        </div>
        <button type="button" data-action="close" aria-label="Close package actions" class="w-7 h-7 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle">${KS.icon('close')}</button>
      </div>
      <div class="px-lg py-sm bg-light-surface-subtle border-b border-light-outline-subtle text-body-sm text-light-on-surface-variant shrink-0" aria-live="polite">${cfg.acting}</div>
      <div data-iscroll class="flex-1 min-h-0 overflow-y-auto">
      <nav aria-label="Package actions" class="border-b border-light-outline-subtle">${groups}</nav>
      ${section('wf', 'Workflow Insights', wf)}${section('tpl', 'Verification Insights', tpl)}</div>`;
    done();
  };
  /* Right icon rail expand/collapse & unified rail styling (shared across all screens) */
  KS.rightRailOpen = () => { try { return localStorage.getItem('ks.rail.open') === '1'; } catch (e) { return false; } };
  KS.toggleRightRail = () => { const next = !KS.rightRailOpen(); try { localStorage.setItem('ks.rail.open', next ? '1' : '0'); } catch (e) {} return next; };
  KS.railCls = (wide, extra = '') => `${wide ? 'w-60' : 'w-14'} bg-light-surface border-l border-light-outline-subtle flex flex-col items-stretch py-0 gap-0 shrink-0 ${extra}`;
  KS.railItemCls = (on, wide, extra = '') => `relative w-full h-12 shrink-0 rounded-none flex items-center border-l-4 ${wide ? 'px-4 justify-start gap-2.5' : 'justify-center'} ${on ? 'border-light-primary bg-light-primary-container text-light-primary font-semibold' : 'border-transparent text-light-on-surface hover:bg-light-primary-container/50 font-normal'} transition-colors duration-state-change ${extra}`;
  KS.railToggleBtn = (open) => `<button type="button" data-rail-toggle title="${open ? 'Collapse menu' : 'Expand menu'}" aria-label="${open ? 'Collapse menu' : 'Expand menu'}" aria-expanded="${open}" class="${KS.railItemCls(false, open, 'mt-auto shrink-0')}">${KS.icon(open ? 'chevron_left' : 'chevron_right', 22)}${open ? '<span class="text-[14px] truncate">Collapse</span>' : ''}</button>`;
  (() => {
    const st = document.createElement('style');
    st.textContent = '#ksLeftNav .material-symbols-outlined, #ksRightRail .material-symbols-outlined, #evRail .material-symbols-outlined, #rail .material-symbols-outlined, #rvTabs .material-symbols-outlined, [data-rail-toggle] .material-symbols-outlined, [data-ptab] .material-symbols-outlined { font-size: 22px !important; font-variation-settings: "FILL" 0, "wght" 300, "GRAD" 0, "opsz" 22; }';
    document.head.appendChild(st);
  })();

  /* The rail icons. The icon of the panel on show folds the inspector away; another icon swaps the panel. */
  KS.paintRail = () => {
    const el = document.getElementById('inspector'), open = !!el && !el.classList.contains('hidden');
    const rail = document.getElementById('ksRightRail'), wide = KS.rightRailOpen();
    if (rail) {
      rail.className = KS.railCls(wide, 'sticky top-0 self-start h-[calc(100vh-56px)]');
    }
    document.querySelectorAll('[data-ipanel]').forEach((b) => {
      const on = open && b.dataset.ipanel === KS._panel;
      b.setAttribute('aria-pressed', String(on));
      b.className = KS.railItemCls(on, wide);
      const lbl = b.querySelector('[data-rail-label]'); if (lbl) lbl.classList.toggle('hidden', !wide);
    });
    const help = rail && rail.querySelector('[data-stub="Help"]');
    if (help) {
      help.className = KS.railItemCls(false, wide, 'mt-auto');
      const lbl = help.querySelector('[data-rail-label]'); if (lbl) lbl.classList.toggle('hidden', !wide);
    }
    const tog = rail && rail.querySelector('[data-rail-toggle]');
    if (tog) tog.outerHTML = KS.railToggleBtn(wide).replace('mt-auto ', '');
  };
  KS.setPanel = (name) => {
    const el = document.getElementById('inspector'); if (!el) return;
    if (!el.classList.contains('hidden') && KS._panel === name) el.classList.add('hidden');
    else { KS._panel = name; el.classList.remove('hidden'); KS.renderInspector(); }
    KS.paintRail();
  };
  KS.toggleInspector = () => {
    const el = document.getElementById('inspector'); if (!el) return;
    el.classList.toggle('hidden'); KS.paintRail();
  };

  /* ---------- Shared package header bar ---------- */
  KS.toolbarShell = (left, right) => `
    <div class="odl-header-bar px-xl py-md flex flex-wrap items-center justify-between gap-md">
      <div class="flex flex-wrap items-center gap-md min-w-0">${left}</div>
      <div class="flex items-center gap-sm">${right}</div>
    </div>`;
  KS.iconBtn = (id, icon, label, disabled = false, hint = '') =>
    `<button type="button" id="${id}" aria-label="${esc(label)}" title="${esc(hint || label)}" ${disabled ? 'disabled' : ''}
      class="odl-icon-btn border border-light-outline">${KS.icon(icon, 20)}</button>`;
  KS.primaryBtn = (id, label, icon) =>
    `<button type="button" id="${id}" class="odl-btn odl-btn-primary">
      ${icon ? KS.icon(icon, 18) : ''}<span>${esc(label)}</span></button>`;

  /* ---------- Keystone sign-in ----------
     Served by the prototype server on this computer (server/start.sh), every page needs a signed-in
     Keystone session and sends you to login.html the first time you open it. Signing in is optional:
     "Continue with sample data" there is remembered (ks.sample), and the header keeps a Sign in link.
     A shared copy on the web, or a file opened directly, shows the sample data instead. */
  const served = /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname);
  const sampleChosen = () => { try { return localStorage.getItem('ks.sample') === '1'; } catch (e) { return false; } };
  KS.session = { served, me: null, check: null, menu: false, sample: sampleChosen() };
  const curRole = () => { try { return localStorage.getItem('ks.verif.role') || 'admin'; } catch (e) { return 'admin'; } };
  const curTheme = () => { try { return localStorage.getItem('ks.theme') === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; } };
  KS.applyTheme = (mode) => {
    const m = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = m;
    document.documentElement.classList.toggle('dark', m === 'dark');
    try { localStorage.setItem('ks.theme', m); } catch (e) {}
  };
  (() => {
    const st = document.createElement('style');
    st.id = 'ksThemeStyle';
    st.textContent = `
      html[data-theme="light"] { color-scheme: light; accent-color: #3560C1; }
      html[data-theme="dark"] { color-scheme: dark; accent-color: #8AB4FF; scrollbar-color: #6B7690 #161922; }
      html[data-theme="dark"] body,
      html[data-theme="dark"] .bg-light-surface { background-color: #161922 !important; color: #E6E9F0 !important; }
      html[data-theme="dark"] .bg-light-surface-wave,
      html[data-theme="dark"] [class*="bg-light-surface-wave/"] { background-color: #0F1219 !important; }
      html[data-theme="dark"] .bg-light-surface-subtle,
      html[data-theme="dark"] [class*="bg-light-surface-subtle/"] { background-color: #1E2330 !important; }
      html[data-theme="dark"] .bg-light-surface-hover,
      html[data-theme="dark"] .hover\\:bg-light-surface-subtle:hover,
      html[data-theme="dark"] [class*="hover:bg-light-surface-subtle/"]:hover { background-color: #262C3D !important; }
      html[data-theme="dark"] .bg-white { background-color: #1C202B !important; }
      html[data-theme="dark"] .bg-light-outline-subtle { background-color: #2E364A !important; }
      html[data-theme="dark"] .bg-light-outline,
      html[data-theme="dark"] .bg-light-on-surface-disabled { background-color: #47526D !important; }
      html[data-theme="dark"] .bg-brand-teal { background-color: #007673 !important; color: #FFFFFF !important; }
      html[data-theme="dark"] .text-light-on-surface { color: #F0F3F8 !important; }
      html[data-theme="dark"] .text-light-on-surface-variant { color: #C0C8DA !important; }
      html[data-theme="dark"] .text-light-on-surface-muted { color: #9EA8BE !important; }
      html[data-theme="dark"] .border-light-outline-subtle { border-color: #2E364A !important; }
      html[data-theme="dark"] .border-light-outline,
      html[data-theme="dark"] .border-light-outline-input { border-color: #47526D !important; }
      html[data-theme="dark"] .border-light-primary { border-color: #8AB4FF !important; }
      html[data-theme="dark"] .bg-light-primary-container,
      html[data-theme="dark"] [class*="bg-light-primary-container/"],
      html[data-theme="dark"] [aria-pressed="true"][class*="aria-pressed:bg-light-primary-container"],
      html[data-theme="dark"] [class*="bg-[#E0F3FE]"],
      html[data-theme="dark"] [class*="bg-[#E8F1FD]"] { background-color: #1D3157 !important; color: #C7DCFF !important; }
      html[data-theme="dark"] .text-light-on-primary-container { color: #C7DCFF !important; }
      html[data-theme="dark"] .bg-light-info-container,
      html[data-theme="dark"] [class*="bg-light-info-container/"],
      html[data-theme="dark"] [class*="bg-[#E3EAF0]"] { background-color: #1A2F52 !important; color: #C7DCFF !important; }
      html[data-theme="dark"] .text-light-on-info-container { color: #C7DCFF !important; }
      html[data-theme="dark"] .text-light-primary,
      html[data-theme="dark"] [class*="text-[#2B579A]"],
      html[data-theme="dark"] [class*="text-[#1E4E8C]"],
      html[data-theme="dark"] [class*="text-[#3560C1]"] { color: #8AB4FF !important; }
      html[data-theme="dark"] [class*="bg-[#F0E4FD]"] { background-color: #2E1D47 !important; color: #E9D5FF !important; }
      html[data-theme="dark"] [class*="text-[#5B1E96]"],
      html[data-theme="dark"] [class*="text-[#7A3FB5]"],
      html[data-theme="dark"] [class*="text-[#6B21A8]"] { color: #D8B4FE !important; }
      html[data-theme="dark"] .text-light-success,
      html[data-theme="dark"] [class*="text-[#2A7D2A]"] { color: #5CE08A !important; }
      html[data-theme="dark"] .text-light-warning,
      html[data-theme="dark"] [class*="text-[#B45309]"] { color: #FCD34D !important; }
      html[data-theme="dark"] .text-light-error { color: #FF8585 !important; }
      html[data-theme="dark"] .bg-light-success-container,
      html[data-theme="dark"] [class*="bg-light-success-container/"] { background-color: #163322 !important; color: #86EFAC !important; }
      html[data-theme="dark"] .text-light-on-success-container { color: #86EFAC !important; }
      html[data-theme="dark"] .bg-light-warning-container,
      html[data-theme="dark"] [class*="bg-light-warning-container/"] { background-color: #3B2B10 !important; color: #FDE68A !important; }
      html[data-theme="dark"] .text-light-on-warning-container { color: #FDE68A !important; }
      html[data-theme="dark"] .bg-light-error-container,
      html[data-theme="dark"] [class*="bg-light-error-container/"] { background-color: #3F161B !important; color: #FECACA !important; }
      html[data-theme="dark"] .text-light-on-error-container { color: #FECACA !important; }
      html[data-theme="dark"] img[src*="keystone-light.svg"] { filter: brightness(0) invert(1); }
      html[data-theme="dark"] input, html[data-theme="dark"] select, html[data-theme="dark"] textarea {
        background-color: #1E2330 !important; color: #F0F3F8 !important; border-color: #47526D !important;
      }
      html[data-theme="dark"] ::placeholder { color: #9EA8BE !important; opacity: 1; }
      html[data-theme="dark"] .ks-split-btn { background-color: #1E2330 !important; color: #C0C8DA !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-split-btn:hover { background-color: #262C3D !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-doc-title { background-color: #1C2333 !important; border-color: #3A4359 !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-doc-title.sel { background-color: #1D3157 !important; border-color: #8AB4FF !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .doc-badge { background-color: #1D3157 !important; color: #C7DCFF !important; }
      html[data-theme="dark"] .ks-toc,
      html[data-theme="dark"] .ks-sheet,
      html[data-theme="dark"] .ks-dvb,
      html[data-theme="dark"] .ks-box { background-color: #1E2330 !important; color: #F0F3F8 !important; border-color: #3A4359 !important; }
      html[data-theme="dark"] .ks-sheet-bar,
      html[data-theme="dark"] .ks-sheet-tabs,
      html[data-theme="dark"] .ks-dvb-head { background-color: #252C3D !important; color: #E6E9F0 !important; border-color: #3A4359 !important; }
      html[data-theme="dark"] .ks-sheet-bar .fx { background-color: #161922 !important; color: #E6E9F0 !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-sheet-bar .fx i { color: #86EFAC !important; }
      html[data-theme="dark"] .ks-sheet-grid > div { border-color: #3A4359 !important; }
      html[data-theme="dark"] .ks-sheet-grid .h { background-color: #252C3D !important; color: #C0C8DA !important; }
      html[data-theme="dark"] .ks-sheet-grid .c.top { background-color: #232938 !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-sheet-grid .c.on { background-color: #163322 !important; outline-color: #5CE08A !important; }
      html[data-theme="dark"] .ks-sheet-tabs button { background-color: #1E2330 !important; color: #C0C8DA !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-sheet-tabs button.on { background-color: #161922 !important; color: #86EFAC !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-toc li .n,
      html[data-theme="dark"] .ks-toc a { color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-toc-empty { color: #9EA8BE !important; }
      html[data-theme="dark"] .ks-box-num { color: #5CE0C8 !important; }
      html[data-theme="dark"] .ks-snode small button { color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-snode small button:hover { background-color: #1D3157 !important; }
      html[data-theme="dark"] .ks-page { background-color: #1C202B !important; color: #F0F3F8 !important; border-color: #2E364A !important; }
      html[data-theme="dark"] .ks-page a,
      html[data-theme="dark"] #msgRichBody a { color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-page caption,
      html[data-theme="dark"] .ks-page figcaption { color: #C0C8DA !important; }
      html[data-theme="dark"] .ks-page th { background-color: #232938 !important; color: #F0F3F8 !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-page td { background-color: #1C202B !important; color: #F0F3F8 !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-page [style*="background:#fff"],
      html[data-theme="dark"] .ks-page [style*="background: #fff"],
      html[data-theme="dark"] .ks-page [style*="background:#f"],
      html[data-theme="dark"] .ks-page [style*="background: #f"],
      html[data-theme="dark"] .ks-page [style*="background-color: rgb(255"],
      html[data-theme="dark"] .ks-page [style*="background-color:#fff"] { background-color: #1E2330 !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-snode { color: #F0F3F8 !important; border-bottom-color: #47526D !important; }
      html[data-theme="dark"] .ks-snode[data-level="1"] { border-bottom-color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-snode .n { color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-snode small { color: #9EA8BE !important; }
      html[data-theme="dark"] .ks-nav-active { background-color: #1D3157 !important; color: #F0F3F8 !important; box-shadow: inset 3px 0 0 #8AB4FF !important; }
      html[data-theme="dark"] .ks-sec > .ks-body { border-color: #2E364A !important; }
      html[data-theme="dark"] .ks-sec:not(.editing):hover > .ks-body { border-color: #47526D !important; }
      html[data-theme="dark"] .ks-sec.sel:not(.editing) > .ks-body { background-color: #22293A !important; border-color: #5C8DF6 !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-sec.lockedother > .ks-body,
      html[data-theme="dark"] .ks-sec.lockedother.sel > .ks-body,
      html[data-theme="dark"] .ks-sec.gblocked > .ks-body,
      html[data-theme="dark"] .ks-sec.gblocked.sel > .ks-body { background-color: #1E2430 !important; border-color: #4A5568 !important; color: #D8DFEC !important; }
      html[data-theme="dark"] .ks-sec > .ks-strip { background-color: #252B3B !important; color: #E6E9F0 !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-sec.shared > .ks-strip { background-color: #1D3157 !important; color: #C7DCFF !important; border-color: #3B66B8 !important; }
      html[data-theme="dark"] .ks-sec.editing > .ks-strip { background-color: #3B2B10 !important; color: #FDE68A !important; border-color: #D99B26 !important; }
      html[data-theme="dark"] .ks-sec.editing > .ks-body { background-color: #1F2433 !important; border-color: #D99B26 !important; box-shadow: 0 0 0 3px rgba(217,155,38,.28) !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-sec.proposed > .ks-strip { background-color: #2E1D47 !important; color: #E9D5FF !important; border-color: #7C3AED !important; }
      html[data-theme="dark"] .ks-sec-add,
      html[data-theme="dark"] .ks-add-btn { color: #8AB4FF !important; border-color: #47526D !important; }
      html[data-theme="dark"] #canvas.spot { background-color: #0B0D13 !important; }
      html[data-theme="dark"] .ks-page.spot { background-color: #141720 !important; }
      html[data-theme="dark"] .ks-page.spot .ks-sec.editing { background-color: #1F2433 !important; box-shadow: 0 0 0 3px rgba(217,155,38,.45), 0 14px 36px rgba(0,0,0,.55) !important; }
      html[data-theme="dark"] .ks-dv { background-color: #222838 !important; border-color: #4A5568 !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-dv.selected { background-color: #1D3157 !important; border-color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-cond { background-color: #231B33 !important; border-left-color: #A855F7 !important; }
      html[data-theme="dark"] .ks-cond-head { background-color: #31234A !important; color: #E9D5FF !important; }
      html[data-theme="dark"] .ks-field { background-color: #1D3157 !important; color: #C7DCFF !important; border-color: #3B66B8 !important; }
      html[data-theme="dark"] .ks-field.selected { background-color: #3560C1 !important; color: #FFFFFF !important; }
      html[data-theme="dark"] mark.ks-cmt { background-color: #4A3510 !important; color: #FEF08A !important; border-bottom-color: #FCD34D !important; }
      html[data-theme="dark"] body.ks-tracking ins { background-color: #163322 !important; color: #86EFAC !important; }
      html[data-theme="dark"] body.ks-tracking del { background-color: #3F161B !important; color: #FECACA !important; }
    `;
    document.head.appendChild(st);
    KS.applyTheme(curTheme());
  })();
  const themeMenuHtml = () => { const th = curTheme(); return `<div class="flex flex-col gap-xs border-t border-light-outline-subtle pt-sm"><span class="text-label-sm text-light-on-surface-muted px-sm">Appearance</span><div class="grid grid-cols-2 gap-xs px-sm" role="group" aria-label="Appearance">${[['light', 'light_mode', 'Light'], ['dark', 'dark_mode', 'Dark']].map(([v, ic, l]) => `<button type="button" data-theme-pick="${v}" aria-pressed="${th === v}" class="inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm border text-label-sm ${th === v ? 'bg-light-primary-container border-light-primary text-light-primary' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'}">${KS.icon(ic, 15)}${l}</button>`).join('')}</div></div>`; };
  const roleMenuHtml = () => { const r = curRole(); return `<div class="flex flex-col gap-xs"><span class="text-label-sm text-light-on-surface-muted px-sm">View as</span><div class="grid grid-cols-2 gap-xs px-sm" role="group" aria-label="View as">${[['verifier', 'Verifier'], ['admin', 'Administrator']].map(([v, l]) => `<button type="button" data-role="${v}" aria-pressed="${r === v}" class="px-sm py-xs rounded-sm border text-label-sm ${r === v ? 'bg-light-primary-container border-light-primary text-light-primary' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'}">${l}</button>`).join('')}</div></div>`; };
  const personaHtml = (menu) => `<div class="relative"><button type="button" data-session-toggle aria-haspopup="true" aria-expanded="${!!menu}" class="flex items-center gap-sm rounded-sm px-sm py-xs hover:bg-light-surface-subtle">${KS.avatar('Jennifer Park', 'w-7 h-7')}<span class="text-body-sm">Jennifer Park</span>${KS.icon(menu ? 'expand_less' : 'expand_more', 16, 'text-light-on-surface-variant')}</button>${menu ? `<div role="menu" aria-label="User menu" class="absolute right-0 top-full mt-xs z-40 w-64 bg-light-surface border border-light-outline rounded-md shadow-lg p-md flex flex-col gap-sm">${roleMenuHtml()}${themeMenuHtml()}</div>` : ''}</div>`;
  KS.session.paint = () => {
    const el = document.getElementById('sessionArea');
    if (!el) return;
    const { me, check, menu } = KS.session;
    if (!me) {
      const next = served ? '?next=' + encodeURIComponent(location.pathname.replace(/^\//, '') + location.search) : '';
      /* Only the local server offers a sign-in. People using the shared web copy, or files, see sample data with no sign-in option. */
      el.innerHTML = served && !KS.session.sample ? '' : `<div class="flex items-center gap-md"><span class="inline-flex items-center gap-xs text-label-sm text-light-on-surface-muted" title="${served ? 'This page shows sample data. Sign in to Keystone to use your own system.' : 'This page shows sample data.'}">${KS.icon('dataset', 14)}Sample data</span>${served ? `<a href="login.html${next}" class="text-label-md text-light-primary hover:underline">Sign in to Keystone</a>` : ''}${personaHtml(menu)}</div>`;
      return;
    }
    const user = (check && check.user) || {};
    const name = user.name || me.username || 'Signed in';
    const customer = check && check.customer && check.customer.name;
    const ini = name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?';
    const exp = new Date(me.expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const row = (k, v) => `<div class="flex justify-between gap-md text-body-sm"><dt class="text-light-on-surface-variant">${k}</dt><dd class="text-right min-w-0 break-words">${esc(v)}</dd></div>`;
    el.innerHTML = `<button type="button" data-session-toggle aria-haspopup="true" aria-expanded="${menu}" aria-label="Keystone account: ${esc(name)} on ${esc(me.system)}" class="flex items-center gap-sm rounded-sm px-sm py-xs hover:bg-light-surface-subtle">
        <span class="w-7 h-7 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center text-label-sm">${esc(ini)}</span>
        <span class="text-left leading-tight"><span class="block text-body-sm">${esc(name)}</span><span class="block text-label-sm text-light-on-surface-muted">${esc(me.system)}</span></span>
        ${KS.icon(menu ? 'expand_less' : 'expand_more', 16, 'text-light-on-surface-variant')}</button>
      ${menu ? `<div role="menu" aria-label="Keystone account" class="absolute right-0 top-full mt-xs z-40 w-72 bg-light-surface border border-light-outline rounded-md shadow-lg p-md flex flex-col gap-md">
        <dl class="flex flex-col gap-xs">${row('System', me.system)}${row('Address', me.env_url.replace(/^https?:\/\//, ''))}${row('Signed in as', me.username)}${customer ? row('Customer', customer) : ''}${row('Method', me.auth_method)}${row('Session until', exp)}</dl>
        ${roleMenuHtml()}${themeMenuHtml()}<div class="flex flex-col gap-xs border-t border-light-outline-subtle pt-sm">
          <a role="menuitem" href="${esc(me.env_url)}/ecc/" target="_blank" rel="noopener" class="px-sm py-sm rounded-sm flex items-center gap-md text-body-md hover:bg-light-surface-subtle">${KS.icon('open_in_new', 18, 'text-light-on-surface-variant')}Open Keystone</a>
          <button role="menuitem" type="button" data-session-signout class="w-full text-left px-sm py-sm rounded-sm flex items-center gap-md text-body-md hover:bg-light-surface-subtle">${KS.icon('logout', 18, 'text-light-on-surface-variant')}Switch system or sign out</button>
        </div></div>` : ''}`;
  };
  KS.session.signOut = () => fetch('/api/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {}).finally(() => { location.href = 'login.html'; });
  if (served && !/\/login\.html$/.test(location.pathname) && !KS.session.sample) {
    const toLogin = () => location.replace('login.html?next=' + encodeURIComponent(location.pathname.replace(/^\//, '') + location.search));
    document.documentElement.style.visibility = 'hidden';
    KS.session.ready = fetch('/api/me', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('signed out'))))
      .then((me) => {
        KS.session.me = me;
        document.documentElement.style.visibility = '';
        KS.session.paint();
        /* Fill in the account's name and customer, and notice if Keystone has ended the session */
        fetch('/api/session/check', { credentials: 'same-origin' })
          .then((r) => (r.status === 401 ? toLogin() : r.ok ? r.json() : null))
          .then((c) => { if (c) { KS.session.check = c; KS.session.paint(); } })
          .catch(() => {});
      })
      .catch(toLogin);
  }

  /* ---------- Bell: notifications, and a home for minimised widgets ---------- */
  const NOTES = [['person', 'Priya Nair proposed a change to Fund Overview', 'Today, 9:40 am'], ['error', 'Verification failed: Growth Fund: TMD', 'Yesterday'], ['lock_open', 'Sarah Chen released the lock on Key Facts', '1 Dec']];
  KS.paintBell = () => {
    const b = document.querySelector('[data-bell]'); if (!b) return;
    const mins = KS.widgetsMinimised ? KS.widgetsMinimised() : [], held = mins.reduce((a, w) => a + (w.badge || 0), 0), n = NOTES.length + held;
    b.querySelector('[data-bell-badge]').textContent = n;
    b.setAttribute('aria-label', `Notifications (${NOTES.length} unread${mins.length ? `, ${mins.length} minimised ${mins.length === 1 ? 'widget' : 'widgets'} with ${held} items` : ''})`);
    if (KS._bell) KS.bellPaint();
  };
  KS.bellPaint = () => {
    const box = document.getElementById('bellMenu'); if (!box) return;
    const mins = KS.widgetsMinimised ? KS.widgetsMinimised() : [];
    box.innerHTML = `<div class="px-md py-sm border-b border-light-outline-subtle flex items-center justify-between"><h2 class="text-title-sm">Notifications</h2>${mins.length > 1 ? '<button type="button" data-bell-restore-all class="text-label-md text-light-primary hover:underline">Restore all</button>' : ''}</div>
      <div class="max-h-[60vh] overflow-y-auto">
      ${mins.length ? `<p class="px-md pt-sm pb-xs text-label-sm uppercase tracking-wider text-light-on-surface-muted">Minimised widgets</p>
        <ul>${mins.map((w) => `<li class="px-md py-sm flex items-center gap-sm hover:bg-light-surface-subtle">${KS.icon(w.icon, 20, w.iconCls)}<span class="flex-1 min-w-0"><span class="block text-body-md truncate">${esc(w.title)}</span><span class="block text-body-sm text-light-on-surface-muted">${w.badge === undefined ? 'Minimised' : `${w.badge} ${w.badge === 1 ? 'item' : 'items'} waiting`}</span></span>
          <button type="button" data-bell-restore="${w.key}" class="px-sm py-0.5 rounded-sm border border-light-outline text-label-md text-light-primary hover:bg-light-primary-container">Restore</button></li>`).join('')}</ul>` : `<p class="px-md py-sm text-body-sm text-light-on-surface-muted border-b border-light-outline-subtle">${KS.icon('info', 14)} Widgets you minimise wait here.</p>`}
      <p class="px-md pt-sm pb-xs text-label-sm uppercase tracking-wider text-light-on-surface-muted">Recent</p>
      <ul class="pb-xs">${NOTES.map(([ic, t, w]) => `<li class="px-md py-sm flex items-start gap-sm">${KS.icon(ic, 18, 'text-light-on-surface-variant mt-0.5')}<span class="flex-1 min-w-0"><span class="block text-body-md">${esc(t)}</span><span class="block text-body-sm text-light-on-surface-muted">${w}</span></span></li>`).join('')}</ul></div>`;
  };
  KS.bellClose = () => { const b = document.getElementById('bellMenu'); if (b) b.remove(); KS._bell = false; const t = document.querySelector('[data-bell]'); if (t) t.setAttribute('aria-expanded', 'false'); };
  KS.bellToggle = () => {
    if (KS._bell) return KS.bellClose();
    const t = document.querySelector('[data-bell]'), r = t.getBoundingClientRect(), box = document.createElement('div');
    box.id = 'bellMenu'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Notifications');
    box.className = 'fixed z-50 w-80 bg-light-surface border border-light-outline rounded-md shadow-lg'; box.style.top = r.bottom + 6 + 'px'; box.style.right = Math.max(8, window.innerWidth - r.right - 8) + 'px';
    document.body.appendChild(box); KS._bell = true; t.setAttribute('aria-expanded', 'true'); KS.bellPaint();
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && KS._bell) KS.bellClose(); });

  /* ---------- App shell ---------- */
  KS.mountShell = (active, opts = {}) => {
    document.body.className = 'bg-light-surface text-light-on-surface font-body antialiased';
    const nav = [['dashboard', 'Dashboard'], ['folder_open', 'Browse & find'], ['verified_user', 'Verifications'], ['inventory_2', 'Evidence library'],
      ['task_alt', 'My tasks'], ['work_outline', 'Portfolio management'], ['people_outline', 'Stakeholders'], ['edit_document', 'Editor'], ['edit_note', 'DTP editor'], ['pin_drop', 'Keyplan editor'], ['tune', 'Settings']];
    const hrefs = { Dashboard: 'dashboard.html', 'Browse & find': 'browse.html', Verifications: 'verifications.html', 'Evidence library': 'evidence-library.html', 'My tasks': 'my-tasks.html', 'Portfolio management': 'process-control.html', Stakeholders: 'stakeholders.html', Editor: 'editor.html', 'DTP editor': 'editor-dtp.html', 'Keyplan editor': 'editor-keyplan.html', Settings: 'settings.html' };
    const activeNav = ['Editor', 'DTP editor', 'Keyplan editor', 'Publishing', 'Dashboard', 'Browse & find', 'Verifications', 'Evidence library', 'My tasks', 'Stakeholders', 'Settings'].includes(active) ? active : 'Portfolio management';
    const navOpen = (() => { try { return localStorage.getItem('ks.nav.open') === '1'; } catch (e) { return false; } })();
    const navItemCls = (on, wide) => KS.railItemCls(on, wide);
    const leftNavCls = (wide) => wide
      ? 'odl-nav-rail fixed top-14 left-0 z-30 w-[250px] h-[calc(100vh-56px)] shadow-lg flex flex-col items-stretch pt-0 overflow-hidden'
      : 'odl-nav-rail sticky top-0 self-start w-14 h-[calc(100vh-56px)] flex flex-col items-stretch pt-0 overflow-hidden';
    const navHtml = nav.map(([ic, t]) => {
      if (hrefs[t]) {
        const on = t === activeNav;
        return `<a href="${hrefs[t]}" title="${t}" aria-label="${t}" data-nav-item data-on="${on ? '1' : ''}" ${on ? 'aria-current="page"' : ''} class="${navItemCls(on, navOpen)}">
          ${KS.icon(ic, 22)}<span data-nav-label class="${navOpen ? '' : 'hidden'} text-[15px] truncate">${t}</span></a>`;
      }
      return `<button type="button" data-stub="${esc(t)}" data-nav-item title="${esc(t)}" aria-label="${esc(t)}" class="${navItemCls(false, navOpen)}">${KS.icon(ic, 22)}<span data-nav-label class="${navOpen ? '' : 'hidden'} text-[15px] truncate">${esc(t)}</span></button>`;
    }).join('');
    const tab = (label, href, stub) => {
      const sel = active === label;
      return `<button role="tab" aria-selected="${sel}" tabindex="${sel ? 0 : -1}" ${href ? `data-href="${href}"` : `data-stub="${label}"`}
        class="pb-xs border-b-2 ${sel ? 'border-light-primary text-light-primary' : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'} transition-colors duration-state-change">
        <span class="text-label-lg">${label}</span></button>`;
    };
    document.getElementById('app').innerHTML = `
      <div class="${opts.bare ? 'h-screen overflow-hidden' : 'min-h-screen'} flex flex-col bg-light-surface">
        <header class="odl-app-header h-14 px-lg flex items-center justify-between shrink-0 z-20">
          <div class="flex items-center gap-sm">
            <a href="dashboard.html" class="inline-flex items-center shrink-0" aria-label="Objective Keystone home"><img src="assets/keystone-light.svg" alt="Objective Keystone" width="221" height="48" class="h-10 w-auto block" /></a>
            <button type="button" data-feedback aria-haspopup="dialog" aria-label="Share feedback" title="Share feedback" class="odl-icon-btn ml-xs">${KS.icon('lightbulb', 20)}</button>
          </div>
          <div class="flex items-center gap-md">
            <button type="button" data-global-new class="odl-btn odl-btn-primary">${KS.icon('add', 18)}New</button>
            <button type="button" data-bell aria-haspopup="dialog" aria-expanded="false" aria-label="Notifications" class="odl-icon-btn relative">${KS.icon('notifications', 20)}
              <span data-bell-badge class="absolute -top-0.5 -right-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-xs rounded-full bg-light-error text-light-on-error text-label-sm">3</span></button>
            <div id="sessionArea" class="relative"></div>
          </div>
        </header>
        <div class="flex-1 flex min-w-0 ${opts.bare ? 'min-h-0' : ''}">
          <div id="ksLeftNavSlot" class="w-14 shrink-0">
            <aside id="ksLeftNav" aria-label="Primary navigation" class="${leftNavCls(navOpen)}">
              <nav class="flex-1 min-h-0 overflow-y-auto flex flex-col items-stretch gap-0 w-full pb-0">${navHtml}</nav>
              <button type="button" data-nav-toggle title="${navOpen ? 'Collapse menu' : 'Expand menu'}" aria-label="${navOpen ? 'Collapse menu' : 'Expand menu'}" aria-expanded="${navOpen}" class="${KS.railItemCls(false, navOpen, 'shrink-0 border-t border-light-outline-subtle')}">${KS.icon(navOpen ? 'chevron_left' : 'chevron_right', 22)}${navOpen ? '<span class="text-[15px] truncate">Collapse</span>' : ''}</button>
            </aside>
          </div>
          ${opts.bare ? '<main id="bareMain" class="flex-1 min-w-0 flex flex-col bg-light-surface"></main>' : `          <main class="flex-1 min-w-0 flex flex-col bg-light-surface">
            <div class="px-xl pt-sm bg-light-surface border-b border-light-outline-subtle">
              <div class="flex items-baseline gap-md min-w-0"><h1 class="font-headline text-title-lg whitespace-nowrap">Portfolio management</h1>
                <p class="text-body-sm text-light-on-surface-variant truncate" title="Assemble, track and publish disclosure packages.">Assemble, track and publish disclosure packages.</p></div>
              <div role="tablist" aria-label="Portfolio sections" class="flex items-end gap-xl mt-xs">
                ${tab('Process control', 'process-control.html')}${tab('Package builder', 'package-builder.html')}
              </div>
            </div>
            <div id="toolbar"></div>
            <div id="content" class="flex-1 p-lg bg-light-surface-wave"></div>
          </main>
          <aside id="inspector" aria-label="Package actions" class="w-72 bg-light-surface border-l border-light-outline-subtle flex flex-col shrink-0"></aside>
          <aside id="ksRightRail" aria-label="Inspector tools" class="${KS.railCls(KS.rightRailOpen(), 'sticky top-0 self-start h-[calc(100vh-56px)]')}">
            <button type="button" data-ipanel="actions" title="Package actions" aria-label="Package actions" aria-pressed="true" class="${KS.railItemCls(true, KS.rightRailOpen())}">${KS.icon('bolt', 22)}<span data-rail-label class="hidden text-[15px] truncate">Package actions</span></button>
            <button type="button" data-ipanel="ai" title="AI assistant" aria-label="AI assistant" aria-pressed="false" class="${KS.railItemCls(false, KS.rightRailOpen())}">${KS.icon('auto_awesome', 22)}<span data-rail-label class="hidden text-[15px] truncate">AI assistant</span></button>
            <button type="button" data-ipanel="props" title="Properties" aria-label="Properties" aria-pressed="false" class="${KS.railItemCls(false, KS.rightRailOpen())}">${KS.icon('info', 22)}<span data-rail-label class="hidden text-[15px] truncate">Properties</span></button>
            <button type="button" data-stub="Help" title="Help &amp; support" class="${KS.railItemCls(false, KS.rightRailOpen(), 'mt-auto')}">${KS.icon('help_outline', 22)}<span data-rail-label class="hidden text-[15px] truncate">Help &amp; support</span></button>
            ${KS.railToggleBtn(KS.rightRailOpen()).replace('mt-auto ', '')}
          </aside>`}
        </div>
      </div>`;

    KS.paintBell();
    KS.session.paint();
    if (!opts.bare) KS.paintRail();
    const paintLeftNav = (wide) => {
      const aside = document.getElementById('ksLeftNav'); if (!aside) return;
      aside.className = leftNavCls(wide);
      const navEl = aside.querySelector('nav');
      if (navEl) navEl.className = 'flex-1 min-h-0 overflow-y-auto flex flex-col items-stretch gap-0.5 w-full pb-sm';
      aside.querySelectorAll('[data-nav-item]').forEach((el) => {
        el.className = navItemCls(el.dataset.on === '1', wide);
        const lbl = el.querySelector('[data-nav-label]'); if (lbl) lbl.classList.toggle('hidden', !wide);
      });
      const tog = aside.querySelector('[data-nav-toggle]');
      if (tog) {
        tog.title = wide ? 'Collapse menu' : 'Expand menu';
        tog.setAttribute('aria-label', tog.title);
        tog.setAttribute('aria-expanded', String(wide));
        tog.className = KS.railItemCls(false, wide, 'shrink-0 border-t border-light-outline-subtle');
        tog.innerHTML = `${KS.icon(wide ? 'chevron_left' : 'chevron_right', 22)}${wide ? '<span class="text-[15px] truncate">Collapse</span>' : ''}`;
      }
    };
    /* Force the primary left nav open/closed. Pass { remember: false } to avoid changing the user's saved preference. */
    KS.setLeftNavOpen = (wide, opts = {}) => {
      if (opts.remember !== false) {
        try { localStorage.setItem('ks.nav.open', wide ? '1' : '0'); } catch (err) { /* ignore */ }
      }
      paintLeftNav(!!wide);
    };
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && KS.session.menu) { KS.session.menu = false; KS.session.paint(); } });
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-global-new]')) return KS.openNewDialog();
      if (e.target.closest('[data-nav-toggle]')) {
        const next = !(() => { try { return localStorage.getItem('ks.nav.open') === '1'; } catch (err) { return false; } })();
        try { localStorage.setItem('ks.nav.open', next ? '1' : '0'); } catch (err) {}
        return paintLeftNav(next);
      }
      if (e.target.closest('#ksRightRail [data-rail-toggle]')) { KS.toggleRightRail(); return KS.paintRail(); }
      if (e.target.closest('[data-session-toggle]')) { KS.session.menu = !KS.session.menu; return KS.session.paint(); }
      if (e.target.closest('[data-session-signout]')) return KS.session.signOut();
      const tp = e.target.closest('[data-theme-pick]'); if (tp) { KS.applyTheme(tp.dataset.themePick); return KS.session.paint(); }
      const roleBtn = e.target.closest('[data-role]');
      if (roleBtn) {
        try { localStorage.setItem('ks.verif.role', roleBtn.dataset.role); } catch (err) {}
        KS.session.menu = false;
        setTimeout(() => KS.session.paint(), 0);
        window.dispatchEvent(new CustomEvent('ks-role-change', { detail: { role: roleBtn.dataset.role } }));
        return;
      }
      if (KS.session.menu && !e.target.closest('#sessionArea')) { KS.session.menu = false; KS.session.paint(); }
      const stub = e.target.closest('[data-stub]');
      const href = e.target.closest('[data-href]');
      if (e.target.closest('[data-bell]')) return KS.bellToggle();
      const br = e.target.closest('[data-bell-restore]'); if (br) return KS.widgetRestore(br.dataset.bellRestore);
      if (e.target.closest('[data-bell-restore-all]')) return KS.widgetsMinimised().forEach((w) => KS.widgetRestore(w.key));
      if (KS._bell && !e.target.closest('#bellMenu')) KS.bellClose();
      { const ip = e.target.closest('[data-ipanel]'); if (ip) return KS.setPanel(ip.dataset.ipanel); }
      if (stub) return KS.toast(`${stub.dataset.stub} isn't part of this prototype`);
      if (href) location.href = href.dataset.href;
    });
    const insp = document.getElementById('inspector');
    if (insp) insp.addEventListener('change', (e) => { if (window.KSPackageAI) window.KSPackageAI.onChange(e, KS._cfg); });
    if (insp) insp.addEventListener('toggle', (e) => { if (window.KSPackageAI) window.KSPackageAI.onToggle(e, KS._cfg); }, true);
    if (insp) insp.addEventListener('click', (e) => {
      if (window.KSPackageAI && window.KSPackageAI.onClick(e, KS._cfg)) return;
      const t = e.target.closest('[data-toggle]');
      if (t) { open[t.dataset.toggle] = !open[t.dataset.toggle]; return KS.renderInspector(); }
      const a = e.target.closest('[data-action]');
      if (!a || a.disabled) return;
      if (a.dataset.action === 'close') return KS.toggleInspector();
      KS._cfg.onAction(a.dataset.action);
    });
  };
  /* ---------- Feedback: the lightbulb in the top bar. The form is in feedback.js, loaded on first use. ---------- */
  const FEEDBACK_SRC = ((document.currentScript && document.currentScript.src) || 'shared/ks.js').replace(/ks\.js(\?.*)?$/, 'feedback.js');
  KS.openFeedback = () => {
    if (window.KSFeedback) return window.KSFeedback.open();
    const s = document.createElement('script');
    s.src = FEEDBACK_SRC; s.onload = () => window.KSFeedback.open();
    s.onerror = () => KS.toast('Feedback could not load. Check your connection and try again.');
    document.head.appendChild(s);
  };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-feedback]')) { e.preventDefault(); KS.openFeedback(); } });
})();
