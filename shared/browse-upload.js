/* Browse: uploading, in place.
   There is no separate Upload page. Upload opens the file picker straight away and puts the files into the folder
   that is selected (All folders and Favourites have no folder, so files go to Uploads). Files can also be dragged onto
   the list, or onto a folder in the folders panel. Progress is shown in a small tray in the corner of the screen, and
   each file appears in the list as soon as it is ready.
   Per file the tray shows Uploading, then Extracting, then Added (the steps follow the Keystone review build,
   keystone26-review.vercel.app/browse). Spreadsheets show Map to metadata. Unsupported and oversized files are listed as Not added.
   The real Keystone Upload was not seen. Nothing is sent anywhere: the browser reads each file's name and size (and a
   CSV's header row), and the page counts and row counts are made up.
   KSBrowseUpload.create({ addItem, visible, show }) returns { pick(folder), add(files, folder), setRight(px), busy() }. */
(() => {
  'use strict';
  const KS = window.KS, { esc, icon } = KS;

  const MAX_FILES = 30, MAX_MB = 50;
  const KINDS = {
    docx: ['Document', 'document'], doc: ['Document', 'document'], pdf: ['PDF', 'pdf'], xlsx: ['XLSX', 'sheet'], xls: ['XLSX', 'sheet'], csv: ['CSV', 'sheet'],
    png: ['PNG', 'image'], jpg: ['JPG', 'image'], jpeg: ['JPG', 'image'], tif: ['TIF', 'image'], tiff: ['TIF', 'image'], svg: ['SVG', 'image'],
  };
  const ACCEPT = Object.keys(KINDS).map((e) => `.${e}`).join(',');
  const ICON = { document: ['description', 'text-[#2B579A]'], pdf: ['picture_as_pdf', 'text-light-error'], sheet: ['table_chart', 'text-light-success'], image: ['image', 'text-light-primary'] };
  const FIELDS = ['Ignore', 'Name', 'Owner', 'Classification', 'Category', 'Effective date'];
  const hash = (s) => [...String(s)].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
  const size = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} KB` : `${n} B`);
  const extOf = (name) => (/\.([A-Za-z0-9]+)$/.exec(name) || [, ''])[1].toLowerCase();
  const leaf = (path) => path.replace(/\\$/, '').split('\\').pop() || path;
  const working = (f) => f.state === 'uploading' || f.state === 'extracting';

  function create(cfg) {
    let files = [], seq = 0, pendingDest = '\\Uploads\\', collapsed = false, right = 16;
    const timers = new Set();

    /* The file picker lives for the whole page, so Upload can open it in one click */
    const input = document.createElement('input');
    input.type = 'file'; input.multiple = true; input.accept = ACCEPT; input.className = 'sr-only'; input.tabIndex = -1; input.setAttribute('aria-hidden', 'true'); input.id = 'bw-upload-input';
    input.addEventListener('change', () => { add(input.files, pendingDest); input.value = ''; });
    document.body.appendChild(input);

    /* The tray. Placed with inline styles so it is out of the page flow the moment it exists */
    const tray = document.createElement('section');
    tray.setAttribute('aria-label', 'Uploads');
    tray.className = 'bg-light-surface border border-light-outline rounded-md shadow-xl flex-col overflow-hidden';
    tray.style.cssText = 'display:none;position:fixed;bottom:16px;right:16px;z-index:40;width:380px;max-width:calc(100vw - 32px)';
    tray.innerHTML = `<div class="flex items-center gap-sm px-md py-sm border-b border-light-outline-subtle bg-light-surface-subtle">
        <div class="min-w-0 flex-1"><h2 data-t-title class="text-label-lg truncate"></h2><p data-t-sub class="text-body-sm text-light-on-surface-muted truncate"></p></div>
        <button type="button" data-t-collapse class="w-7 h-7 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"></button>
        <button type="button" data-t-close aria-label="Close the uploads panel" title="Close" class="w-7 h-7 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${icon('close', 18)}</button></div>
      <ul data-t-list class="max-h-[300px] overflow-y-auto divide-y divide-light-outline-subtle"></ul>
      <div data-t-live class="sr-only" aria-live="polite"></div>`;
    document.body.appendChild(tray);
    const $ = (s) => tray.querySelector(s);
    const live = (msg) => { $('[data-t-live]').textContent = msg; };
    const busy = () => files.some(working);
    const clearAll = () => { files = []; timers.forEach(clearTimeout); timers.clear(); paint(); };

    /* ---------- Processing (a made-up timeline per file) ---------- */
    function later(fn, ms) { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); }
    function run(f) {
      const total = Math.min(2200, 700 + Math.round(f.size / 4096)), steps = 8; let i = 0;
      const step = () => {
        if (!files.includes(f)) return;
        i += 1; f.progress = Math.min(100, Math.round((i / steps) * 100)); paint();
        if (i < steps) return later(step, total / steps);
        f.state = 'extracting'; paint();
        later(() => { if (files.includes(f)) finish(f); }, 500 + (hash(f.name) % 500));
      };
      f.state = 'uploading'; f.progress = 0; later(step, 120);
    }
    function finish(f) {
      f.state = 'ready';
      if (f.kind === 'pdf') { const pages = 1 + (hash(f.name) % 120); f.detail = `${pages} ${pages === 1 ? 'page' : 'pages'} · ${pages * 3 + (hash(f.name + 'b') % 20)} blocks extracted`; }
      else if (f.kind === 'document') { const pages = 1 + (hash(f.name) % 40); f.detail = `${pages} ${pages === 1 ? 'page' : 'pages'}`; }
      else if (f.kind === 'image') f.detail = `${400 + (hash(f.name) % 1400)} × ${300 + (hash(f.name + 'h') % 900)}`;
      else { f.validated = true; f.detail = `${f.rows || 20 + (hash(f.name) % 400)} rows`; }
      f.item = cfg.addItem(f);
      f.hidden = !!f.item && !cfg.visible(f.item);
      paint(); live(`${f.name} added to ${leaf(f.dest)}`);
    }
    function readCsv(f, file) {
      try {
        const r = new FileReader();
        r.onload = () => {
          const lines = String(r.result).split(/\r?\n/).filter(Boolean);
          if (lines.length) { f.cols = lines[0].split(',').map((c) => c.trim().replace(/^"|"$/g, '')).filter(Boolean).slice(0, 12); f.rows = Math.max(0, lines.length - 1); }
        };
        r.readAsText(file.slice(0, 2 * 1048576));
      } catch (e) { /* not readable: sample columns are used */ }
    }

    /* ---------- Adding files ---------- */
    function add(list, dest) {
      const incoming = [...list]; let skipped = 0, added = 0;
      incoming.forEach((file) => {
        if (files.filter((f) => f.state !== 'error').length >= MAX_FILES) { skipped += 1; return; }
        const ext = extOf(file.name), k = KINDS[ext], f = { id: ++seq, name: file.name, ext, size: file.size, dest, kind: k ? k[1] : 'document', type: k ? k[0] : '', state: 'queued', progress: 0, detail: '' };
        if (!k) { f.state = 'error'; f.error = `Not supported${ext ? ` (.${ext})` : ''}. Use Word, PDF, spreadsheet or image files.`; }
        else if (file.size > MAX_MB * 1048576) { f.state = 'error'; f.error = `Too large: ${size(file.size)}. The limit is ${MAX_MB} MB per file.`; }
        files.push(f); added += 1;
        if (f.state === 'queued') { if (f.type === 'CSV') readCsv(f, file); run(f); }
      });
      if (skipped) KS.toast(`Only ${MAX_FILES} files can be uploaded at a time. ${skipped} not added.`);
      if (added) { collapsed = false; paint(); live(`Uploading ${added} ${added === 1 ? 'file' : 'files'} to ${leaf(dest)}`); }
    }

    /* ---------- Paint ---------- */
    const statusHtml = (f) => {
      if (f.state === 'uploading') return `<span class="inline-flex items-center gap-xs text-label-sm text-light-primary">${icon('progress_activity', 14, 'animate-spin')}Uploading…</span>`;
      if (f.state === 'extracting') return `<span class="inline-flex items-center gap-xs text-label-sm text-light-on-warning-container">${icon('progress_activity', 14, 'animate-spin')}${f.kind === 'sheet' ? 'Validating…' : f.kind === 'image' ? 'Reading…' : 'Extracting…'}</span>`;
      if (f.state === 'error') return `<span class="inline-flex items-center gap-xs text-label-sm text-light-error">${icon('error', 14)}Not added</span>`;
      return `<span class="inline-flex items-center gap-xs text-label-sm text-light-success">${icon('check_circle', 14)}Added</span>`;
    };
    const rowHtml = (f) => {
      const [ic, cls] = ICON[f.kind], base = f.name.replace(/\.[^.]+$/, ''), copy = !!f.item && f.item.name !== base;
      const actionsHtml = f.state === 'ready' ? `${f.validated ? `<button type="button" data-t-map="${f.id}" class="inline-flex items-center gap-xs px-sm py-0.5 rounded-sm border border-light-outline text-label-sm hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${icon('conversion_path', 14)}${f.mapped ? 'Mapping saved' : 'Map to metadata'}</button>` : ''}
        ${f.item ? `<button type="button" data-t-show="${f.id}" class="px-sm py-0.5 rounded-sm text-label-sm text-light-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">Show in list</button>` : ''}` : '';
      return `<li class="px-md py-sm">
        <div class="flex items-center gap-sm">
          ${icon(ic, 20, f.state === 'error' ? 'text-light-on-surface-muted' : cls)}
          <div class="min-w-0 flex-1"><p class="text-body-md truncate" title="${esc(f.name)}">${esc(copy ? f.item.name : base)}<span class="text-light-on-surface-muted">${f.type ? `.${esc(f.ext)}` : ''}</span></p>
            <p class="text-body-sm truncate ${f.state === 'error' ? 'text-light-error' : 'text-light-on-surface-muted'}" title="${f.state === 'error' ? esc(f.error) : ''}">${f.state === 'error' ? esc(f.error) : `${size(f.size)}${f.detail ? ` · ${esc(f.detail)}` : ''}${copy ? ' · Added as a copy' : ''}`}</p></div>
          ${statusHtml(f)}
          <button type="button" data-t-rm="${f.id}" aria-label="${working(f) ? 'Cancel the upload of' : 'Dismiss'} ${esc(f.name)}" title="${working(f) ? 'Cancel' : 'Dismiss'}" class="w-6 h-6 shrink-0 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${icon('close', 14)}</button></div>
        ${f.state === 'uploading' ? `<div class="mt-xs h-1 rounded-full bg-light-surface-subtle overflow-hidden" role="progressbar" aria-label="Uploading ${esc(f.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${f.progress}"><div class="h-full bg-light-primary" style="width:${f.progress}%"></div></div>` : ''}
        ${actionsHtml ? `<div class="mt-xs pl-xl flex items-center gap-sm">${actionsHtml}</div>` : ''}
        ${f.hidden ? '<p class="mt-xs pl-xl text-body-sm text-light-on-warning-container">Your current search or filters hide this file. Choose Show in list to see it.</p>' : ''}</li>`;
    };
    function paint() {
      tray.style.right = `${right}px`;
      if (!files.length) { tray.style.display = 'none'; return; }
      tray.style.display = 'flex';
      const n = files.filter(working).length, failed = files.filter((f) => f.state === 'error').length, done = files.filter((f) => f.state === 'ready').length;
      const dests = [...new Set(files.map((f) => f.dest))];
      $('[data-t-title]').textContent = n ? `Uploading ${n} ${n === 1 ? 'file' : 'files'}…` : `${done} ${done === 1 ? 'file' : 'files'} added${failed ? `, ${failed} not added` : ''}`;
      $('[data-t-sub]').textContent = `To ${dests.length === 1 ? dests[0] : `${dests.length} folders`}`;
      const cb = $('[data-t-collapse]');
      cb.innerHTML = icon(collapsed ? 'expand_less' : 'expand_more', 20); cb.setAttribute('aria-expanded', String(!collapsed)); cb.setAttribute('aria-label', collapsed ? 'Show the files' : 'Hide the files'); cb.title = collapsed ? 'Show' : 'Hide';
      $('[data-t-list]').hidden = collapsed;
      $('[data-t-list]').innerHTML = files.slice().reverse().map(rowHtml).join('');
    }

    /* Map a spreadsheet's columns to metadata fields (the real header row for a CSV, sample columns otherwise) */
    function mapDialog(f) {
      const cols = f.cols && f.cols.length ? f.cols : ['Document name', 'Owner', 'Category'];
      const guess = (c) => FIELDS.find((x) => x !== 'Ignore' && c.toLowerCase().includes(x.toLowerCase().split(' ')[0])) || 'Ignore';
      const saved = f.map || {};
      KS.dialog({
        title: `Map ${f.name} to metadata`, confirm: 'Save mapping', size: 'max-w-lg',
        body: `<p class="text-body-sm text-light-on-surface-variant mb-md">Each row of the spreadsheet can describe one document. Choose which metadata field each column fills. ${f.cols ? `${f.cols.length} columns read from the first row.` : 'Sample columns are shown because this file type is not read in the prototype.'}</p>
          <div class="grid grid-cols-[1fr_1fr] gap-x-md gap-y-sm items-center">${cols.map((c, i) => `<label for="mapc${i}" class="text-body-md truncate" title="${esc(c)}">${esc(c)}</label>
            <select id="mapc${i}" data-col="${esc(c)}" class="rounded-sm border border-light-outline bg-light-surface px-md py-xs text-body-md focus:border-light-primary focus:ring-0">${FIELDS.map((x) => `<option ${(saved[c] || guess(c)) === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`).join('')}</div>`,
        onConfirm: (box) => { f.map = {}; box.querySelectorAll('select[data-col]').forEach((s) => { f.map[s.dataset.col] = s.value; }); f.mapped = true; paint(); KS.toast(`Mapping saved for ${f.name}`); },
      });
    }

    /* ---------- Events ---------- */
    tray.addEventListener('click', (e) => {
      const t = (s) => e.target.closest(s); let b;
      if (t('[data-t-collapse]')) { collapsed = !collapsed; paint(); return; }
      if (t('[data-t-close]')) {
        if (!busy()) return clearAll();
        KS.dialog({ title: 'Cancel the uploads in progress?', confirm: 'Cancel uploads', cancel: 'Keep uploading', danger: true, body: '<p class="text-body-md">Files still uploading are not added. Files that are already added stay in the folder.</p>', onConfirm: () => { clearAll(); } });
        return;
      }
      if ((b = t('[data-t-rm]'))) { const f = files.find((x) => x.id === +b.dataset.tRm); files = files.filter((x) => x !== f); paint(); live(`${f.name} ${working(f) ? 'cancelled' : 'dismissed'}`); return; }
      if ((b = t('[data-t-map]'))) return mapDialog(files.find((x) => x.id === +b.dataset.tMap));
      if ((b = t('[data-t-show]'))) { const f = files.find((x) => x.id === +b.dataset.tShow); if (f && f.item) { cfg.show(f.item); f.hidden = false; paint(); } }
    });
    tray.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !busy() && !e.defaultPrevented) { e.stopPropagation(); clearAll(); } });

    return {
      pick(dest) { pendingDest = dest; input.click(); },
      add, busy, setRight(px) { right = px; paint(); },
    };
  }

  window.KSBrowseUpload = { create };
})();
