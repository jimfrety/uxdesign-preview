/* Folder quick access for the editors.
   The folder path above the document title becomes a button. It opens a small panel listing what is in the document's
   own folder and in any subfolders below it, so people can reach neighbouring documents and content without leaving the
   editor for Browse & find. The footer link opens Browse & find at this folder. It stops at the document's folder: there is no way up to the parent or to Root from here.

   cfg: { path, currentId, tree } where tree = { folders: [{ name, folders, items }], items: [{ id, name, kind }] } describes the
   contents of the document's folder. kind is one of document, shared, image, sheet, folder. Sample contents are illustrative. */
(() => {
  const KS = window.KS, { esc, icon } = KS;
  const KIND = { document: ['description', 'Document'], shared: ['link', 'Reusable content'], image: ['image', 'Image'], sheet: ['table_chart', 'Spreadsheet'] };

  const css = `
    .ks-fn-btn { display:inline-flex; align-items:center; gap:4px; max-width:100%; min-width:0; padding:1px 6px 1px 4px; margin-left:-4px; border-radius:4px; background:none; border:0; cursor:pointer; color:inherit; }
    .ks-fn-btn:hover, .ks-fn-btn[aria-expanded="true"] { background:#EEF1F6; color:#1D2127; }
    .ks-fn-btn:focus-visible { outline:2px solid #3560C1; outline-offset:1px; }
    .ks-fn-btn span.t { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .ks-fn-pop { position:absolute; left:-4px; top:calc(100% + 4px); z-index:40; width:360px; max-width:90vw; background:#fff; border:1px solid #D0D5DD; border-radius:4px; box-shadow:0 8px 24px rgba(16,24,40,.16); font-family:var(--font-family, "Noto Sans", sans-serif); color:#32373F; }
    .ks-fn-pop h2 { margin:0; padding:10px 14px 6px; font-size:12px; line-height:16px; font-weight:600; color:#4B5563; text-transform:uppercase; letter-spacing:.04em; }
    .ks-fn-pop .path { padding:0 14px 8px; font:12px/16px ui-monospace,Menlo,monospace; color:#6B7280; border-bottom:1px solid #E5E7EB; overflow-wrap:anywhere; }
    .ks-fn-list { max-height:min(55vh,380px); overflow:auto; padding:6px; }
    .ks-fn-list ul { list-style:none; margin:0; padding:0; }
    .ks-fn-row { display:flex; align-items:center; gap:6px; width:100%; text-align:left; padding:5px 8px; border:0; border-radius:4px; background:none; cursor:pointer; font:14px/20px system-ui,sans-serif; color:#1D2127; }
    .ks-fn-row:hover { background:#F3F4F6; } .ks-fn-row:focus-visible { outline:2px solid #3560C1; outline-offset:-2px; }
    .ks-fn-row .nm { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .ks-fn-row .ct { font-size:12px; color:#6B7280; flex:none; }
    .ks-fn-row .here { font-size:11px; font-weight:600; color:#1E5FA8; background:#E8F1FB; border-radius:999px; padding:0 8px; flex:none; }
    .ks-fn-row[aria-current="true"] { background:#F0F5FD; font-weight:600; }
    .ks-fn-empty { padding:4px 10px 4px 34px; font-size:13px; color:#6B7280; }
    .ks-fn-foot { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 14px; border-top:1px solid #E5E7EB; font-size:12px; line-height:16px; color:#6B7280; }
    .ks-fn-foot button { border:0; background:none; cursor:pointer; color:#1E5FA8; font:600 12px/16px system-ui,sans-serif; padding:2px 4px; border-radius:4px; } .ks-fn-foot button:hover { text-decoration:underline; } .ks-fn-foot button:focus-visible { outline:2px solid #3560C1; }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const count = (f) => (f.items || []).length + (f.folders || []).reduce((n, k) => n + count(k), 0);

  function mount(host, cfg) {
    const { tree } = cfg, open = new Set(), parts = cfg.path.split('\\').filter(Boolean), here = parts[parts.length - 1] || 'Root';
    let pop = null, outside = null;
    host.innerHTML = `<button type="button" class="ks-fn-btn text-body-sm text-light-on-surface-muted font-mono" aria-haspopup="true" aria-expanded="false" title="Open this folder and its subfolders">
      ${icon('folder_open', 16)}<span class="t">${esc(cfg.path)}</span>${icon('expand_more', 16)}</button>`;
    const btn = host.querySelector('button');

    const rows = (f, key, depth) => {
      const pad = (d) => `style="padding-left:${8 + d * 18}px"`;
      const folders = (f.folders || []).map((k) => {
        const kk = `${key}\\${k.name}`, on = open.has(kk);
        return `<li><button type="button" class="ks-fn-row" data-fn-folder="${esc(kk)}" aria-expanded="${on}" ${pad(depth)}>
            ${icon(on ? 'expand_more' : 'chevron_right', 18)}${icon(on ? 'folder_open' : 'folder', 18, 'text-light-on-surface-variant')}<span class="nm">${esc(k.name)}</span><span class="ct" aria-label="${count(k)} items">${count(k)}</span></button>
          ${on ? (count(k) ? rows(k, kk, depth + 1) : `<p class="ks-fn-empty" style="padding-left:${34 + (depth + 1) * 18}px">This folder is empty</p>`) : ''}</li>`;
      }).join('');
      const items = (f.items || []).map((it) => {
        const [ic, label] = KIND[it.kind] || KIND.document, cur = it.id === cfg.currentId;
        return `<li><button type="button" class="ks-fn-row" data-fn-item="${esc(it.id)}" ${cur ? 'aria-current="true"' : ''} title="${esc(label)}" ${pad(depth)}>
            <span style="width:18px;flex:none"></span>${icon(ic, 18, cur ? 'text-light-primary' : 'text-light-on-surface-variant')}<span class="nm">${esc(it.name)}</span>${cur ? '<span class="here">Open now</span>' : ''}</button></li>`;
      }).join('');
      return `<ul>${folders}${items}</ul>`;
    };

    const paint = () => {
      pop.querySelector('.ks-fn-list').innerHTML = rows(tree, cfg.path.replace(/\\$/, ''), 0);
    };
    const close = (focus = true) => {
      if (!pop) return;
      pop.remove(); pop = null; btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('mousedown', outside, true); document.removeEventListener('keydown', pop_esc, true);
      if (focus) btn.focus();
    };
    const pop_esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const show = () => {
      pop = document.createElement('div'); pop.className = 'ks-fn-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', `Folder ${here}`);
      pop.innerHTML = `<h2>${esc(here)}</h2><p class="path">${esc(cfg.path)}</p><div class="ks-fn-list"></div>
        <div class="ks-fn-foot"><span>This folder and its subfolders only</span><button type="button" data-fn-browse>Browse &amp; find</button></div>`;
      host.appendChild(pop); paint(); btn.setAttribute('aria-expanded', 'true');
      outside = (e) => { if (!host.contains(e.target)) close(false); };
      document.addEventListener('mousedown', outside, true); document.addEventListener('keydown', pop_esc, true);
      (pop.querySelector('[aria-current="true"]') || pop.querySelector('.ks-fn-row') || pop).focus?.();
    };
    btn.addEventListener('click', () => (pop ? close() : show()));
    host.addEventListener('click', (e) => {
      const f = e.target.closest('[data-fn-folder]');
      if (f) { const k = f.dataset.fnFolder; open.has(k) ? open.delete(k) : open.add(k); paint(); const again = [...pop.querySelectorAll('[data-fn-folder]')].find((x) => x.dataset.fnFolder === k); return again && again.focus(); }
      const it = e.target.closest('[data-fn-item]');
      if (it) {
        if (it.dataset.fnItem === cfg.currentId) { close(); return KS.toast('This document is already open.'); }
        const name = it.querySelector('.nm').textContent; close(false);
        return KS.toast(`Opening ${name} isn't part of this prototype.`);
      }
      if (e.target.closest('[data-fn-browse]')) { location.href = `browse.html?folder=${encodeURIComponent(cfg.path)}`; }
    });
  }

  window.KSFolderNav = { mount };
})();
