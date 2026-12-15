/* Word-style Table and Picture tools for the editor prototype.
   Sits on top of editor-objects.js and adds: contextual ribbon tabs (Table Design, Table Layout, Picture Format),
   an Insert table grid, right-click menus, hover handles on tables (select, insert, resize), Tab between cells,
   and picture resize handles with a floating toolbar. All edits still go through the same lock check as before. */
(function () {
  'use strict';
  const { esc, icon } = KS;

  const CSS = `
  .ks-colresize,.ks-colresize *{cursor:col-resize !important}
  .ks-hud-btn{position:absolute;pointer-events:auto}
  .ks-rs{position:absolute;width:10px;height:10px;background:#fff;border:2px solid #3560C1;border-radius:2px;pointer-events:auto}
  .ks-tgcell.on{background:#DCE6F8;border-color:#3560C1}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  KSEditorObjects.createWord = (I) => {
    const H = KSEditorObjects.H, LIB = KSEditorObjects.LIBRARY, { S, ctx, page, $ } = I;
    const MM = (px) => Math.round(H.fromPx(px, 'mm') * 10) / 10;
    const elOf = (n) => (n && n.nodeType === 1 ? n : n && n.parentElement);
    S.rtab = 'home'; S.shade = S.shade || '#D0E9F9';
    const ACC = '#0F7C84';

    /* ---------- What is selected ---------- */
    const kind = () => { const s = S.sel || {}; return (s.kind === 'table' || s.kind === 'image') && S.view === 'authoring' && s.el && s.el.isConnected ? s.kind : null; };
    const TABS = { table: [['tdesign', 'Table Design'], ['tlayout', 'Table Layout']], image: [['pic', 'Picture Format']] };
    let lastImg = null;

    /* ---------- Ribbon building blocks ---------- */
    const BTN = 'rounded-sm text-label-sm text-light-on-surface-variant hover:bg-light-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent aria-pressed:bg-light-primary-container aria-pressed:text-light-primary';
    const attr = (o) => (o.off ? `disabled title="${esc(o.off)}"` : `title="${esc(o.tip || o.label || '')}"`);
    const big = (a, ic, label, o = {}) => `<button type="button" data-w="${a}" ${attr({ ...o, label })} ${o.pressed ? 'aria-pressed="true"' : ''} ${o.menu ? 'aria-haspopup="true"' : ''} class="flex flex-col items-center justify-start gap-0.5 px-sm py-xs min-w-[3.5rem] ${BTN}">${o.ic2 || icon(ic, 26)}<span class="leading-tight text-center whitespace-nowrap flex items-center">${label}${o.menu ? icon('expand_more', 14) : ''}</span></button>`;
    const sm = (a, ic, label, o = {}) => `<button type="button" data-w="${a}" ${attr({ ...o, label })} ${o.pressed ? 'aria-pressed="true"' : ''} ${o.menu ? 'aria-haspopup="true"' : ''} class="flex items-center gap-xs px-sm py-0.5 w-full ${BTN}">${icon(ic, 18)}<span class="whitespace-nowrap">${label}</span>${o.menu ? icon('expand_more', 14) : ''}</button>`;
    /* Compact icon-only button for crowded ribbon groups: the name is the tooltip and the accessible label */
    const ib = (a, ic, label, o = {}) => `<button type="button" data-w="${a}" aria-label="${esc(label)}" ${attr({ ...o, label })} ${o.pressed ? 'aria-pressed="true"' : ''} ${o.menu ? 'aria-haspopup="true"' : ''} class="inline-flex items-center justify-center h-8 ${o.menu ? 'px-xs' : 'w-8'} ${BTN}">${icon(ic, 20)}${o.menu ? icon('expand_more', 12) : ''}</button>`;
    const group = (label, inner) => `<div class="flex flex-col shrink-0 px-sm border-r border-light-outline-subtle last:border-r-0"><div class="flex items-center gap-xs flex-1 min-h-[3.75rem]">${inner}</div><span class="text-center text-label-sm text-light-on-surface-muted pt-0.5">${label}</span></div>`;
    const check = (a, label, on, off) => `<label class="flex items-center gap-xs text-label-md ${off ? 'opacity-40' : 'cursor-pointer'}" ${off ? `title="${esc(off)}"` : ''}><input type="checkbox" data-wo="${a}" ${on ? 'checked' : ''} ${off ? 'disabled' : ''} class="rounded-sm border-light-outline-input text-light-primary focus:ring-0">${label}</label>`;
    const num = (id, label, v, off) => `<label class="flex items-center gap-xs text-label-md text-light-on-surface-variant">${label}<input data-wi="${id}" type="number" min="1" step="0.1" value="${v}" ${off ? `disabled title="${esc(off)}"` : ''} aria-label="${label} in millimetres" class="w-16 rounded-sm border border-light-outline bg-light-surface px-xs py-0.5 text-body-sm text-right focus:border-light-primary focus:ring-0 disabled:opacity-40"><span class="text-light-on-surface-muted">mm</span></label>`;
    const thumb = (key) => `<table class="ks-thumb ${key === 'none' ? '' : key}" style="width:46px"><tbody><tr>${'<th></th>'.repeat(4)}</tr>${('<tr>' + '<td></td>'.repeat(4) + '</tr>').repeat(3)}</tbody></table>`;

    /* ---------- Live style preview: hover a style to see it on the table, click to keep ---------- */
    let prev = null;
    function preview(key) {
      const t = I.curTable(); if (!t) return;
      if (!prev) prev = { t, cls: t.className, ts: t.dataset.ts };
      t.className = prev.cls; H.styleParts(prev.ts).forEach((c) => t.classList.remove(c));
      if (key !== 'none') H.styleParts(key).forEach((c) => t.classList.add(c));
    }
    function endPreview() { if (prev) { prev.t.className = prev.cls; if (!prev.t.className) prev.t.removeAttribute('class'); prev = null; } }
    const hoverPreview = (root) => {
      root.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-pv]'); if (b) preview(b.dataset.pv); });
      root.addEventListener('mouseleave', endPreview);
      root.addEventListener('focusin', (e) => { const b = e.target.closest('[data-pv]'); if (b) preview(b.dataset.pv); });
    };

    /* ---------- Panes ---------- */
    function tablePane(tab) {
      const t = I.curTable(), ed = I.editable(t), lock = ed ? '' : I.reason(t), linked = !!t.dataset.linked;
      const struct = lock || (linked ? 'This table is linked to a spreadsheet. Detach it to change rows, columns or cells.' : '');
      const cs = I.cells(), cell = cs[0];
      if (tab === 'tdesign') {
        const colour = H.styleParts(t.dataset.ts)[1] || 'blue', cur = t.dataset.ts || 'none';
        const hdr = !!t.rows[0] && [...t.rows[0].cells].every((c) => c.tagName === 'TH');
        const gallery = H.TYPES.map((ty) => { const k = `${ty} ${colour}`; return `<button type="button" data-w="style:${k}" data-pv="${k}" ${lock ? `disabled title="${esc(lock)}"` : `title="${esc(I.styleName(k))}"`} aria-pressed="${cur === k}" class="p-0.5 rounded-sm border border-light-outline-subtle hover:border-light-primary aria-pressed:ring-2 aria-pressed:ring-light-primary disabled:opacity-40">${thumb(k)}</button>`; }).join('');
        const cb = S.cellBorder;
        return group('Table Style Options', `<div class="flex flex-col gap-0.5">${check('hdr', 'Header Row', hdr, lock)}${check('firstcol', 'First Column', !!t.dataset.firstcol, lock)}${check('banded', 'Banded Rows', !!t.dataset.banded, lock)}</div>`)
          + group('Table Styles', `<div class="flex items-center gap-xs">${gallery}${big('styles', 'grid_view', 'More', { menu: true, off: lock, tip: 'All table styles. Point at one to preview it.' })}</div>`)
          + group('Shading', `<div class="flex items-center">${big('shade', 'format_color_fill', 'Shading', { off: lock, tip: 'Fill the selected cells with the last colour', ic2: `<span class="flex flex-col items-center">${icon('format_color_fill', 26)}<span class="h-1 w-6 rounded-sm" style="background:${S.shade}"></span></span>` })}<button type="button" data-w="shade-menu" aria-haspopup="true" aria-label="Shading colours" ${lock ? 'disabled' : 'title="Shading colours"'} class="self-stretch px-0.5 ${BTN}">${icon('expand_more', 16)}</button></div>`)
          + group('Borders', `<div class="grid grid-cols-[auto_auto] gap-x-xs gap-y-0.5 items-center">
              <select data-ws="bstyle" ${lock ? 'disabled' : ''} aria-label="Border style" class="rounded-sm border border-light-outline bg-light-surface px-xs py-0.5 text-body-sm w-24 focus:border-light-primary focus:ring-0">${['solid', 'dashed', 'dotted', 'double', 'groove', 'inset', 'outset', 'ridge'].map((x) => `<option value="${x}" ${cb.style === x ? 'selected' : ''}>${x[0].toUpperCase() + x.slice(1)}</option>`).join('')}</select>
              <select data-ws="bwidth" ${lock ? 'disabled' : ''} aria-label="Border width" class="rounded-sm border border-light-outline bg-light-surface px-xs py-0.5 text-body-sm w-20 focus:border-light-primary focus:ring-0">${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${cb.width === n ? 'selected' : ''}>${n} px</option>`).join('')}</select>
              <button type="button" data-w="pen" ${lock ? 'disabled' : 'title="Pen colour"'} aria-haspopup="true" class="flex items-center gap-xs px-xs py-0.5 ${BTN}"><span class="inline-block w-4 h-4 rounded-sm border border-light-outline" style="background:${cb.color}"></span>Pen colour</button></div>`
            + big('borders', 'border_all', 'Borders', { menu: true, off: lock, tip: 'Choose which borders to draw on the selected cells' }))
          + group('Caption', big('caption', 'closed_caption', 'Caption', { off: lock, tip: 'Add a caption and numbering' }));
      }
      const mergeWhy = struct || H.mergeable(t, cs).why || '';
      const sp = !struct && cell ? H.splittableAt(t, cell) : { ok: false, why: struct };
      /* One row: every command is an icon with a tooltip, and the group names sit underneath */
      const g2 = (label, inner) => group(label, inner).replace('px-sm', 'px-xs').replace('gap-xs flex-1', 'gap-0 flex-1');
      /* Everyday layout on the ribbon; size / align / distribute behind More */
      return g2('Table', ib('select-menu', 'select_all', 'Select', { menu: true, off: cell ? '' : 'Click in a cell first.' }) + ib('props', 'table_chart', 'Properties') + ib('talign', 'format_align_center', 'Align table', { menu: true, off: lock }))
        + g2('Rows & Columns', ib('del-menu', 'delete', 'Delete', { menu: true, off: struct }) + ib('rowBefore', 'add_row_above', 'Insert row above', { off: struct }) + ib('rowAfter', 'add_row_below', 'Insert row below', { off: struct }) + ib('colBefore', 'add_column_left', 'Insert column left', { off: struct }) + ib('colAfter', 'add_column_right', 'Insert column right', { off: struct }))
        + g2('Merge', ib('merge', 'cell_merge', 'Merge cells', { off: mergeWhy }) + ib('split', 'call_split', 'Split cells', { off: struct }) + ib('splitTable', 'splitscreen', 'Split table', { off: sp.ok ? '' : sp.why }))
        + g2('More', ib('tmore', 'more_horiz', 'Size & align', { menu: true, tip: 'Cell size, distribute, alignment and margins' })
          + (linked ? ib('detach', 'link_off', 'Detach', { off: lock || (!S.admin ? 'You need the "Detach table" permission.' : ''), tip: 'Detach from spreadsheet so you can edit it by hand' }) : ''));
    }

    function picturePane() {
      const fig = S.sel.el, img = fig.querySelector('img'), ed = I.editable(fig), lock = ed ? '' : I.reason(fig);
      const w = parseFloat(img.style.width) || img.naturalWidth || 0, h = parseFloat(img.style.height) || img.naturalHeight || 0;
      return group('Adjust', big('img-change', 'swap_horiz', 'Change Picture', { off: lock }) + big('img-alt', 'short_text', 'Alt Text', { tip: 'Describe the picture for people using a screen reader' }) + big('img-reset', 'restart_alt', 'Reset Picture', { off: lock, tip: 'Back to the original size' }))
        + group('Arrange', big('img-pos', 'pivot_table_chart', 'Position', { menu: true, off: lock }) + big('img-wrap', 'wrap_text', 'Wrap Text', { menu: true, off: lock }))
        + group('Size', `<div class="flex flex-col gap-0.5">${num('imgh', 'Height', MM(h), lock)}${num('imgw', 'Width', MM(w), lock)}</div>${big('keep', S.imgKeep ? 'lock' : 'lock_open', 'Lock aspect ratio', { pressed: S.imgKeep, tip: 'Keep the proportions when you resize' })}`)
        + group('Link & caption', big('img-link', 'link', fig.dataset.link ? 'Edit Link' : 'Link', { off: lock }) + big('caption', 'closed_caption', 'Caption', { off: lock, tip: 'Add a caption and numbering' }))
        + group('Delete', big('img-del', 'delete', 'Delete', { off: lock }));
    }

    if (!document.getElementById('ksSheetCss')) {
      const st = document.createElement('style');
      st.id = 'ksSheetCss';
      st.textContent = `
        .ks-layout-block {
          position: relative;
          margin: 24px auto;
          background: #fff;
          border: 1.5px solid #C95109;
          border-radius: 6px;
          box-shadow: 0 6px 24px rgba(15,23,42,.12), 0 0 0 1px rgba(15,23,42,.04);
          left: 50%;
          transform: translateX(-50%);
          box-sizing: border-box;
        }
        .ks-layout-head {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          padding: 4px 10px;
          font-size: 11px; font-weight: 600; color: #C95109;
          border-bottom: 1px dashed rgba(201,81,9,.25);
          user-select: none;
        }
        .ks-layout-head button {
          width: 22px; height: 22px; border-radius: 4px;
          display: inline-flex; align-items: center; justify-content: center;
          color: #3560C1; background: transparent; border: 0; cursor: pointer;
        }
        .ks-layout-head button:hover { background: rgba(53,96,193,.1); }
        .ks-layout-head button[data-lay-act="del"] { color: #D0000A; }
        .ks-layout-head button[data-lay-act="del"]:hover { background: rgba(208,0,10,.1); }
        .ks-layout-inner { padding: 14px 20px; outline: none; }
        html[data-theme="dark"] .ks-layout-block {
          background: #1C202B !important;
          border-color: #F59E0B !important;
          box-shadow: 0 8px 28px rgba(0,0,0,.55) !important;
        }
        html[data-theme="dark"] .ks-layout-head { color: #FCD34D !important; border-bottom-color: rgba(252,211,77,.25) !important; }
        html[data-theme="dark"] .ks-layout-head button { color: #8AB4FF !important; }
        html[data-theme="dark"] .ks-layout-head button[data-lay-act="del"] { color: #FF8080 !important; }
      `;
      document.head.appendChild(st);
    }

    const LAYOUT_SPECS = {
      'landscape': ['1020px', '320px', 'Landscape Page'],
      'full-page': ['880px', '340px', 'Full Page'],
      'a3': ['1040px', '420px', 'A3 Page'],
      'a3-landscape': ['1240px', '380px', 'A3 Landscape Page'],
      'a3-full-page': ['1100px', '420px', 'A3 Full Page'],
    };

    function insertLayoutBlock(kindKey) {
      const sec = page.querySelector('.ks-sec.editing');
      if (!sec) { KS.toast('Click Edit on a content item first.'); return; }
      const body = sec.querySelector('.ks-body');
      const spec = LAYOUT_SPECS[kindKey];
      if (!body || !spec) return;

      const wrap = document.createElement('div');
      wrap.className = 'ks-layout-block';
      wrap.dataset.layout = kindKey;
      wrap.style.width = spec[0];
      wrap.style.minHeight = spec[1];
      wrap.innerHTML = `<div class="ks-layout-head" contenteditable="false"><span>${spec[2]}</span><span class="inline-flex items-center gap-0.5"><button type="button" data-lay-act="up" title="Move up" aria-label="Move up">${icon('arrow_upward', 15)}</button><button type="button" data-lay-act="down" title="Move down" aria-label="Move down">${icon('arrow_downward', 15)}</button><button type="button" data-lay-act="del" title="Remove page layout (keep text)" aria-label="Remove page layout">${icon('delete', 15)}</button></span></div><div class="ks-layout-inner" contenteditable="true"></div>`;
      const inner = wrap.querySelector('.ks-layout-inner');

      const sel = window.getSelection();
      const hasRange = sel && sel.rangeCount && body.contains(sel.getRangeAt(0).commonAncestorContainer);
      if (hasRange) {
        const rng = sel.getRangeAt(0);
        if (!rng.collapsed) {
          inner.appendChild(rng.extractContents());
        } else {
          inner.innerHTML = '<p>Type or paste content for this page layout…</p>';
        }
        rng.insertNode(wrap);
      } else {
        inner.innerHTML = '<p>Type or paste content for this page layout…</p>';
        body.appendChild(wrap);
      }
      KS.toast(`Inserted ${spec[2]}`);
      ctx.refresh();
    }

    page.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lay-act]');
      if (!btn) return;
      e.preventDefault(); e.stopPropagation();
      const blk = btn.closest('.ks-layout-block');
      if (!blk) return;
      const act = btn.dataset.layAct;
      if (act === 'del') {
        const inner = blk.querySelector('.ks-layout-inner');
        const frag = document.createDocumentFragment();
        while (inner && inner.firstChild) frag.appendChild(inner.firstChild);
        blk.replaceWith(frag);
        KS.toast('Removed page layout wrapper');
      } else if (act === 'up' && blk.previousElementSibling) {
        blk.parentNode.insertBefore(blk, blk.previousElementSibling);
      } else if (act === 'down' && blk.nextElementSibling) {
        blk.parentNode.insertBefore(blk.nextElementSibling, blk);
      }
      ctx.refresh();
    });

    function layoutPane() {
      const sec = page.querySelector('.ks-sec.editing'), lock = sec ? '' : 'Click Edit on a content item to insert a page layout.';
      const margins = page.dataset.margins || 'normal';
      const cols = (sec && sec.dataset.cols) || '1';
      return group('Insert Page Layout',
        big('lay-ins:full-page', 'crop_portrait', 'Full Page', { off: lock, tip: 'Wrap selected text (or insert at cursor) as a Full Page' })
        + big('lay-ins:landscape', 'stay_current_landscape', 'Landscape', { off: lock, tip: 'Wrap selected text (or insert at cursor) as a Landscape page' })
        + big('lay-ins:a3', 'description', 'A3 Page', { off: lock, tip: 'Wrap selected text (or insert at cursor) as an A3 page' })
        + big('lay-ins:a3-landscape', 'tablet', 'A3 Landscape', { off: lock, tip: 'Wrap selected text (or insert at cursor) as an A3 Landscape page' })
        + big('lay-ins:a3-full-page', 'fullscreen', 'A3 Full Page', { off: lock, tip: 'Wrap selected text (or insert at cursor) as an A3 Full page' }))
        + group('Page Setup',
          `<div class="flex flex-col gap-xs justify-center px-xs">
            <label class="flex items-center gap-xs text-label-sm text-light-on-surface-variant">Margins<select data-ws="lmargins" aria-label="Page margins" class="rounded-sm border border-light-outline bg-light-surface px-xs py-0.5 text-body-sm focus:ring-0">${[['normal', 'Normal'], ['narrow', 'Narrow'], ['wide', 'Wide']].map(([v, l]) => `<option value="${v}" ${margins === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
            <label class="flex items-center gap-xs text-label-sm text-light-on-surface-variant">Columns<select data-ws="lcols" ${lock ? 'disabled' : ''} aria-label="Columns" class="rounded-sm border border-light-outline bg-light-surface px-xs py-0.5 text-body-sm focus:ring-0 disabled:opacity-40">${[['1', 'One'], ['2', 'Two'], ['3', 'Three']].map(([v, l]) => `<option value="${v}" ${cols === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          </div>`)
        + group('Breaks',
          big('lay-brk-page', 'insert_page_break', 'Page break', { off: lock, tip: 'Insert a page break at the cursor' })
          + big('lay-brk-col', 'view_column', 'Column break', { off: lock, tip: 'Insert a column break at the cursor' })
          + big('lay-brk-sec', 'horizontal_split', 'Section break', { off: lock, tip: 'Insert a next-page section break at the cursor' }))
        + group('Pagination',
          `<div class="flex flex-col gap-xs justify-center px-xs">${check('lkeep', 'Keep together', !!(sec && sec.dataset.keepTogether), lock)}${check('lkeepnext', 'Keep with next', !!(sec && sec.dataset.keepNext), lock)}</div>`);
    }

    /* ---------- Render the tab strip and the active pane ---------- */
    function render() {
      const k = kind(), ctxTabs = k ? TABS[k] : [];
      const pcOn = !!(S.pcEditing && S.pcEditing.id);
      const pcTabs = pcOn ? [['pc', 'Proposed Change'], ['pcdates', 'Dates']] : [];
      const el = k === 'image' ? S.sel.el : null;
      if (el && el !== lastImg && I.editable(el)) S.rtab = 'pic';
      lastImg = el;
      const known = new Set(['home', 'layout', ...ctxTabs.map((t) => t[0]), ...pcTabs.map((t) => t[0])]);
      if (!known.has(S.rtab)) S.rtab = pcOn ? 'pc' : 'home';
      const tb = (id, label) => `<button type="button" role="tab" data-wtab="${id}" aria-selected="${S.rtab === id}" class="px-md py-xs text-label-lg border-b-2 -mb-px rounded-t-sm ${S.rtab === id ? 'border-light-primary text-light-primary font-semibold' : 'border-transparent text-light-on-surface-variant hover:bg-light-surface-subtle'}">${label}</button>`;
      $('ribbonTabs').innerHTML = tb('home', 'Home') + tb('layout', 'Layout')
        + (pcTabs.length ? `<span class="w-px h-6 bg-light-outline-subtle mx-xs self-center" aria-hidden="true"></span><div class="flex flex-col rounded-t-sm" style="background:#F0E4FD"><span class="text-label-sm font-semibold px-sm pt-0.5 text-[#5B1E96]">Proposed change</span><div class="flex">${pcTabs.map(([id, l]) => tb(id, l)).join('')}</div></div>` : '')
        + (ctxTabs.length ? `<span class="w-px h-6 bg-light-outline-subtle mx-xs self-center" aria-hidden="true"></span><div class="flex flex-col rounded-t-sm" style="background:${ACC}14"><span class="text-label-sm font-semibold px-sm pt-0.5" style="color:${ACC}">${k === 'table' ? 'Table tools' : 'Picture tools'}</span><div class="flex">${ctxTabs.map(([id, l]) => tb(id, l)).join('')}</div></div>` : '');
      const home = S.rtab === 'home', pane = $('ribbonPane');
      $('ribbonHome').classList.toggle('hidden', !home); $('ribbonHome').classList.toggle('flex', home);
      pane.classList.toggle('hidden', home); pane.classList.toggle('flex', !home);
      const oneRow = S.rtab === 'tlayout'; pane.classList.toggle('flex-wrap', !oneRow); pane.classList.toggle('flex-nowrap', oneRow); pane.classList.toggle('overflow-x-auto', oneRow); // Table Layout stays on one row and scrolls sideways if the window is very narrow
      const editing = !!page.querySelector('.ks-sec.editing') || pcOn;
      $('tblBtn').disabled = $('picBtn').disabled = !editing;
      if (!home) {
        const focusId = document.activeElement && pane.contains(document.activeElement) ? document.activeElement.dataset.wi : null;
        if (S.rtab === 'layout') pane.innerHTML = layoutPane();
        else if (S.rtab === 'pc' && window.KSEditorProposed) pane.innerHTML = KSEditorProposed.pcRibbonPane(S, esc, icon);
        else if (S.rtab === 'pcdates' && window.KSEditorProposed) pane.innerHTML = KSEditorProposed.pcDatesPane(S, esc, icon);
        else pane.innerHTML = k === 'table' ? tablePane(S.rtab) : picturePane();
        if (focusId) { const f = pane.querySelector(`[data-wi="${focusId}"]`); if (f) f.focus(); }
      }
      paintImg();
    }
    I.hooks.render = render;

    $('ribbonTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-wtab]'); if (!b) return; I.closePop(); endPreview(); S.rtab = b.dataset.wtab; render(); });
    $('ribbonTabs').addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const tabs = [...$('ribbonTabs').querySelectorAll('[data-wtab]')], i = tabs.indexOf(document.activeElement); if (i < 0) return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; S.rtab = n.dataset.wtab; render(); $('ribbonTabs').querySelector(`[data-wtab="${S.rtab}"]`).focus();
    });
    hoverPreview($('ribbonPane'));
    /* The right-hand Table and Image panels point to the ribbon tab that holds the everyday commands */
    $('panel').addEventListener('click', (e) => {
      const b = e.target.closest('[data-goto]'); if (!b) return;
      I.closePop(); endPreview(); S.rtab = b.dataset.goto; render();
      const tab = $('ribbonTabs').querySelector(`[data-wtab="${S.rtab}"]`); if (tab) tab.focus();
    });

    /* ---------- Menus and popovers ---------- */
    const mi = I.mi, mh = I.mh;
    function menu(btn, html, w) { return I.openPop(btn, `<ul>${html}</ul>`, run, w); }
    const palette = (current, none) => `<div class="p-sm w-[15.5rem]"><div class="grid grid-cols-5 gap-xs">${H.PALETTE.map(([n, hex]) => `<button type="button" data-pick="${hex}" title="${esc(n)}" aria-label="${esc(n)}" class="h-8 rounded-sm border ${current && current.toLowerCase() === hex.toLowerCase() ? 'ring-2 ring-light-primary border-light-primary' : 'border-light-outline'}" style="background:${hex}"></button>`).join('')}</div>
      <button type="button" data-pick="none" class="mt-sm w-full flex items-center gap-sm px-sm py-xs rounded-sm text-body-md hover:bg-light-surface-subtle">${icon('format_color_reset', 18)}${none}</button></div>`;
    function openStyles(btn) {
      const t = I.curTable(), cur = t.dataset.ts || 'none';
      const opt = (key, label) => `<button type="button" data-pick="style:${key}" data-pv="${key}" title="${esc(label)}" aria-label="${esc(label)}" class="p-0.5 rounded-sm border border-light-outline-subtle hover:border-light-primary ${cur === key ? 'ring-2 ring-light-primary' : ''}">${thumb(key)}</button>`;
      const pop = I.openPop(btn, `<div class="p-sm"><p class="text-label-sm text-light-on-surface-muted mb-xs">Point at a style to preview it on your table.</p>
        ${H.COLOURS.map(([c, cl]) => `<p class="text-label-sm text-light-on-surface-variant mt-xs">${cl}</p><div class="flex gap-xs">${H.TYPES.map((ty) => opt(`${ty} ${c}`, `${ty} · ${cl}`)).join('')}</div>`).join('')}
        <button type="button" data-pick="style:none" data-pv="none" class="mt-sm w-full flex items-center gap-sm px-sm py-xs rounded-sm text-body-md hover:bg-light-surface-subtle">${icon('format_clear', 18)}Clear table style</button></div>`, run, 'w-[22rem]');
      hoverPreview(pop);
    }
    function openCaption(btn) {
      const el = S.sel.el, isT = S.sel.kind === 'table';
      const fld = 'w-full rounded-sm border border-light-outline px-sm py-sm text-body-md focus:border-light-primary focus:ring-0 disabled:opacity-50';
      const pop = I.openPop(btn, `<div class="p-md space-y-md"><div><label for="cpTxt" class="block text-label-lg mb-xs">Caption</label><input id="cpTxt" type="text" value="${esc(el.dataset.caption || '')}" placeholder="Add caption" class="${fld}"></div>
        <div><label for="cpNum" class="block text-label-lg mb-xs">Numbering</label><select id="cpNum" class="${fld}">${[['none', 'None'], ['auto', `Automatic (${isT ? 'Table' : 'Figure'} 1, 2, 3)`], ['manual', 'Manual']].map(([v, l]) => `<option value="${v}" ${(el.dataset.numbering || 'none') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        ${isT ? '' : `<div><label for="cpType" class="block text-label-lg mb-xs">Label</label><select id="cpType" class="${fld}">${[['picture', 'Picture'], ['map', 'Map'], ['figure', 'Figure']].map(([v, l]) => `<option value="${v}" ${(el.dataset.numtype || 'figure') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`}
        <div id="cpManualWrap" class="${(el.dataset.numbering || 'none') === 'manual' ? '' : 'hidden'}"><label for="cpManual" class="block text-label-lg mb-xs">Manual number</label><input id="cpManual" type="text" value="${esc(el.dataset.numtext || '')}" placeholder="${isT ? 'Table 4' : 'Figure 4'}" class="${fld}"></div>
        <div class="flex justify-end"><button type="button" data-pick="save" class="px-md py-sm rounded-sm bg-light-primary text-light-on-primary text-label-lg hover:opacity-90">Apply</button></div></div>`, (v, p) => {
        const txt = p.querySelector('#cpTxt').value.trim(), nm = p.querySelector('#cpNum').value, ty = p.querySelector('#cpType'), man = p.querySelector('#cpManual').value.trim();
        I.mut(el, () => {
          if (txt) el.dataset.caption = txt; else delete el.dataset.caption;
          if (nm === 'none') delete el.dataset.numbering; else el.dataset.numbering = nm;
          if (ty) el.dataset.numtype = ty.value;
          if (nm === 'manual' && man) el.dataset.numtext = man; else delete el.dataset.numtext;
        });
        ctx.refresh();
      }, 'w-80');
      pop.querySelector('#cpNum').addEventListener('change', (e) => { pop.querySelector('#cpManualWrap').classList.toggle('hidden', e.target.value !== 'manual'); });
      pop.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('#cpTxt, #cpManual')) pop.querySelector('[data-pick="save"]').click(); });
    }
    function openAlt(btn) {
      const fig = S.sel.el, img = fig.querySelector('img'), dec = fig.dataset.decorative === '1', ed = I.editable(fig);
      const pop = I.openPop(btn, `<div class="p-md space-y-sm"><div><label for="atTxt" class="block text-label-md text-light-on-surface-variant mb-xs">Alt text</label>
        <textarea id="atTxt" rows="3" ${ed ? '' : 'disabled'} placeholder="Describe the picture for people who cannot see it" class="w-full rounded-sm border border-light-outline px-sm py-xs text-body-md focus:border-light-primary focus:ring-0 disabled:opacity-50">${esc(img.getAttribute('alt') || '')}</textarea>
        <p class="text-body-sm text-light-on-surface-muted mt-xs">One or two sentences. Say what the picture shows and why it is there.</p></div>
        <label class="flex items-center gap-sm text-body-md"><input id="atDec" type="checkbox" ${dec ? 'checked' : ''} ${ed ? '' : 'disabled'} class="rounded-sm border-light-outline-input text-light-primary focus:ring-0">Mark as decorative</label>
        ${ed ? '' : `<p class="text-body-sm text-light-on-surface-muted">${icon('lock', 14)} ${esc(I.reason(fig))}</p>`}
        <div class="flex justify-end"><button type="button" data-pick="save" ${ed ? '' : 'disabled'} class="px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:opacity-90 disabled:opacity-40">Apply</button></div></div>`, (v, p) => {
        const txt = p.querySelector('#atTxt').value.trim(), d = p.querySelector('#atDec').checked;
        I.mut(fig, () => { if (d) { fig.dataset.decorative = '1'; img.setAttribute('alt', ''); } else { delete fig.dataset.decorative; img.setAttribute('alt', txt); } });
        ctx.refresh();
      }, 'w-80');
      const dec2 = pop.querySelector('#atDec'), txt = pop.querySelector('#atTxt');
      dec2.addEventListener('change', () => { txt.disabled = dec2.checked || !ed; });
      txt.disabled = dec || !ed;
    }
    function openTableGrid(btn) {
      const R = 8, C = 10; let cells = '';
      for (let r = 1; r <= R; r++) for (let c = 1; c <= C; c++) cells += `<button type="button" tabindex="${r === 1 && c === 1 ? 0 : -1}" data-pick="${r}x${c}" data-r="${r}" data-c="${c}" aria-label="${c} columns by ${r} rows" class="ks-tgcell w-[18px] h-[18px] border border-light-outline bg-white"></button>`;
      const pop = I.openPop(btn, `<div class="p-sm"><p id="tgLbl" class="text-label-md text-center mb-xs text-light-on-surface-variant" aria-live="polite">Insert table</p><div id="tgGrid" class="grid gap-[3px]" style="grid-template-columns:repeat(${C},18px)">${cells}</div>
        <button type="button" data-pick="dlg" class="mt-sm w-full flex items-center gap-sm px-sm py-xs rounded-sm text-body-md hover:bg-light-surface-subtle">${icon('table_chart', 18)}Insert table…</button></div>`, (v) => {
        if (v === 'dlg') return I.insertTableDialog();
        const [r, c] = v.split('x').map(Number); I.insertTableAt(r, c);
      }, 'w-[14.5rem]');
      const lbl = pop.querySelector('#tgLbl'), grid = pop.querySelector('#tgGrid');
      const hi = (r, c) => { grid.querySelectorAll('.ks-tgcell').forEach((b) => b.classList.toggle('on', +b.dataset.r <= r && +b.dataset.c <= c)); lbl.textContent = r ? `${c} × ${r} table` : 'Insert table'; };
      grid.addEventListener('mouseover', (e) => { const b = e.target.closest('.ks-tgcell'); if (b) hi(+b.dataset.r, +b.dataset.c); });
      grid.addEventListener('focusin', (e) => { const b = e.target.closest('.ks-tgcell'); if (b) hi(+b.dataset.r, +b.dataset.c); });
      grid.addEventListener('mouseleave', () => hi(0, 0));
      grid.addEventListener('keydown', (e) => {
        const b = e.target.closest('.ks-tgcell'); if (!b) return; let r = +b.dataset.r, c = +b.dataset.c;
        if (e.key === 'ArrowRight') c = Math.min(C, c + 1); else if (e.key === 'ArrowLeft') c = Math.max(1, c - 1); else if (e.key === 'ArrowDown') r = Math.min(R, r + 1); else if (e.key === 'ArrowUp') r = Math.max(1, r - 1); else return;
        e.preventDefault(); const n = grid.querySelector(`[data-r="${r}"][data-c="${c}"]`); n.focus();
      });
    }
    $('tblBtn').addEventListener('click', (e) => { e.stopPropagation(); openTableGrid($('tblBtn')); });
    $('picBtn').addEventListener('click', () => { I.closePop(); I.insertImageDialog ? I.insertImageDialog() : I.imagePicker('Insert image'); });

    /* ---------- Selecting parts of a table ---------- */
    function selectGrid(what) {
      const t = I.curTable(), cell = I.cells()[0]; if (!t || !cell) return;
      const g = H.gridOf(t), bx = H.selBox(g, [S.sel.cell && S.sel.cell.isConnected && t.contains(S.sel.cell) ? S.sel.cell : cell]), R = g.length, C = g[0].length;
      if (what === 'cell') return I.setRange(cell, cell);
      if (what === 'row') return I.setRange(g[bx.r1][0], g[bx.r2][C - 1]);
      if (what === 'col') return I.setRange(g[0][bx.c1], g[R - 1][bx.c2]);
      I.setRange(g[0][0], g[R - 1][C - 1]);
    }

    /* ---------- Every ribbon button, menu item and shortcut ends up here ---------- */
    function run(a) {
      I.closePop(); endPreview();
      const s = S.sel, t = I.curTable(), fig = s.kind === 'image' ? s.el : null;
      if (['rowBefore', 'rowAfter', 'colBefore', 'colAfter', 'rowDel', 'colDel', 'delTable', 'merge', 'split', 'splitTable', 'detach'].includes(a)) return I.tableOp(a);
      if (a.startsWith('al:')) return I.tableOp(a);
      if (a.startsWith('sel:')) return selectGrid(a.slice(4));
      if (a.startsWith('style:')) { const k = a.slice(6); return I.mut(t, () => I.setStyle(t, k)) && ctx.refresh(); }
      if (a.startsWith('cal:')) { const [v, h] = a.slice(4).split('|'); I.mut(t, () => I.cells().forEach((c) => { c.style.verticalAlign = v; c.style.textAlign = h; })); return ctx.refresh(); }
      if (a.startsWith('b:')) return I.mut(t, () => I.applyBorders(t, a.slice(2)));
      if (a.startsWith('wrap:') || a.startsWith('pos:')) { const v = a.slice(a.indexOf(':') + 1); I.mut(fig, () => { fig.dataset.align = v; }); return ctx.refresh(); }
      if (a.startsWith('lay-ins:')) return insertLayoutBlock(a.slice(8));
      switch (a) {
        case 'props': S.panel = 'props'; return ctx.refresh();
        case 'rot': return I.mut(t, () => { const cs = I.cells(), n = { '0': '90', '90': '270', '270': '0', '180': '0' }[cs[0].dataset.rot || '0']; cs.forEach((c) => { if (n === '0') { delete c.dataset.rot; c.style.writingMode = ''; c.style.rotate = ''; } else { c.dataset.rot = n; c.style.writingMode = 'vertical-rl'; c.style.rotate = n === '270' ? '180deg' : ''; } }); }) && ctx.refresh();
        case 'distcols': return I.mut(t, () => { const w = H.gridOf(t)[0].length; [...t.rows].forEach((r) => [...r.cells].forEach((c) => { c.style.width = (100 * (c.colSpan || 1) / w).toFixed(3) + '%'; })); KS.toast('Columns are now equal widths.'); });
        case 'distrows': return I.mut(t, () => { const hs = [...t.rows].map((r) => r.getBoundingClientRect().height), avg = hs.reduce((x, y) => x + y, 0) / hs.length; [...t.rows].forEach((r) => { r.style.height = Math.round(avg) + 'px'; }); KS.toast('Rows are now equal heights.'); });
        case 'keep': S.imgKeep = !S.imgKeep; return render();
        case 'img-change': return I.imagePicker('Change image', fig);
        case 'img-link': return I.linkDialog(fig);
        case 'img-del': return I.removeImage(fig);
        case 'img-props': S.panel = 'props'; return ctx.refresh();
        case 'img-reset': return I.mut(fig, () => { const im = LIB.find((x) => x.file === fig.dataset.file) || { w: 480, h: 270 }, img = fig.querySelector('img'), w = Math.min(im.w, 480); img.style.width = w + 'px'; img.style.height = Math.round(w * im.h / im.w) + 'px'; }) && ctx.refresh();
        case 'autofit-contents': return I.mut(t, () => { t.style.width = 'auto'; t.querySelectorAll('td, th').forEach((c) => { c.style.width = ''; }); });
        case 'autofit-window': return I.mut(t, () => { t.style.width = '100%'; t.style.tableLayout = ''; t.querySelectorAll('td, th').forEach((c) => { c.style.width = ''; }); });
        case 'autofit-fixed': return I.mut(t, () => { const ws = new Map([...t.querySelectorAll('td, th')].map((c) => [c, c.getBoundingClientRect().width])); ws.forEach((w, c) => { c.style.width = Math.round(w) + 'px'; }); t.style.width = Math.round(t.getBoundingClientRect().width) + 'px'; t.style.tableLayout = 'fixed'; });
        case 'lay-brk-page': case 'lay-brk-col': case 'lay-brk-sec': {
          const sec = page.querySelector('.ks-sec.editing'); if (!sec) return null;
          const body = sec.querySelector('.ks-body');
          const lbl = a === 'lay-brk-page' ? 'Page break' : a === 'lay-brk-col' ? 'Column break' : 'Section break (Next page)';
          const brk = document.createElement('div');
          brk.className = 'ks-break my-md flex items-center gap-sm text-label-sm text-light-primary select-none';
          brk.contentEditable = 'false';
          brk.dataset.break = a.slice(8);
          brk.innerHTML = `<span class="flex-1 border-t border-dashed border-light-primary/60"></span><span>${lbl}</span><span class="flex-1 border-t border-dashed border-light-primary/60"></span>`;
          body.appendChild(brk);
          KS.toast(`Inserted ${lbl.toLowerCase()}`);
          return ctx.refresh();
        }
        default: return null;
      }
    }

    /* Menus that open from the ribbon, the mini toolbar and the right-click menu share these builders */
    const wrapItems = (fig, off) => { const cur = fig.dataset.align || 'block-center', inl = cur.startsWith('inline'); return `${mi('wrap:block-left', 'view_stream', 'In Line with Text', off, !inl && cur !== 'block-center' && cur !== 'block-right')}${mi('wrap:inline-left', 'format_image_left', 'Square, text on the right', off, cur === 'inline-left')}${mi('wrap:inline-right', 'format_image_right', 'Square, text on the left', off, cur === 'inline-right')}${mi('wrap:block-center', 'vertical_align_center', 'Top and Bottom', off, cur === 'block-center')}`; };
    const posItems = (fig, off) => { const cur = fig.dataset.align || 'block-center'; return `${mh('In line with text')}${[['block-left', 'align_horizontal_left', 'Left'], ['block-center', 'align_horizontal_center', 'Centre'], ['block-right', 'align_horizontal_right', 'Right']].map(([v, ic, l]) => mi('pos:' + v, ic, l, off, cur === v)).join('')}${mh('With text wrapping')}${[['inline-left', 'format_image_left', 'Left, text on the right'], ['inline-center', 'format_align_center', 'Centre'], ['inline-right', 'format_image_right', 'Right, text on the left']].map(([v, ic, l]) => mi('pos:' + v, ic, l, off, cur === v)).join('')}`; };
    function pane(a, btn) {
      const t = I.curTable(), fig = S.sel.kind === 'image' ? S.sel.el : null, lock = (t || fig) && !I.editable(t || fig) ? I.reason(t || fig) : '';
      const struct = lock || (t && t.dataset.linked ? 'This table is linked to a spreadsheet. Detach it to change rows, columns or cells.' : '');
      if (a === 'styles') return openStyles(btn);
      if (a === 'caption') return openCaption(btn);
      if (a === 'img-alt') return openAlt(btn);
      if (a === 'shade-menu') return I.openPop(btn, palette(S.shade, 'No Colour'), (v) => { const hex = v === 'none' ? '' : v; if (hex) S.shade = hex; I.mut(t, () => I.cells().forEach((c) => { c.style.backgroundColor = hex; delete c.dataset.sc; })); ctx.refresh(); }, 'w-auto');
      if (a === 'shade') return I.mut(t, () => I.cells().forEach((c) => { c.style.backgroundColor = S.shade; delete c.dataset.sc; })) && ctx.refresh();
      if (a === 'pen') return I.openPop(btn, palette(S.cellBorder.color, 'Automatic'), (v) => { S.cellBorder.color = v === 'none' ? '#32373F' : v; render(); }, 'w-auto');
      if (a === 'borders') return menu(btn, `${[['bottom', 'border_bottom', 'Bottom Border'], ['top', 'border_top', 'Top Border'], ['left', 'border_left', 'Left Border'], ['right', 'border_right', 'Right Border']].map(([v, ic, l]) => mi('b:' + v, ic, l, lock)).join('')}<li role="separator" class="my-xs border-t border-light-outline-subtle"></li>${[['none', 'border_clear', 'No Border'], ['all', 'border_all', 'All Borders'], ['outer', 'border_outer', 'Outside Borders'], ['inner', 'border_inner', 'Inside Borders']].map(([v, ic, l]) => mi('b:' + v, ic, l, lock)).join('')}`);
      if (a === 'select-menu') return menu(btn, `${mi('sel:cell', 'check_box_outline_blank', 'Select Cell')}${mi('sel:col', 'view_column', 'Select Column')}${mi('sel:row', 'table_rows', 'Select Row')}${mi('sel:table', 'select_all', 'Select Table')}`);
      if (a === 'del-menu') return menu(btn, `${mi('colDel', 'delete', 'Delete Columns', struct)}${mi('rowDel', 'delete', 'Delete Rows', struct)}${mi('delTable', 'delete_forever', 'Delete Table', lock)}`);
      if (a === 'talign') { const al = t.dataset.align || 'left'; return menu(btn, `${mi('al:left', 'format_align_left', 'Left', lock, al === 'left')}${mi('al:center', 'format_align_center', 'Centre', lock, al === 'center')}${mi('al:right', 'format_align_right', 'Right', lock, al === 'right')}`); }
      if (a === 'autofit') return menu(btn, `${mi('autofit-contents', 'fit_width', 'AutoFit to Contents', lock)}${mi('autofit-window', 'fit_screen', 'AutoFit to Window', lock)}${mi('autofit-fixed', 'lock', 'Fixed Column Width', lock)}`);
      if (a === 'tmore') return openMoreLayout(btn);
      if (a === 'img-pos') return menu(btn, posItems(fig, lock), 'w-64');
      if (a === 'img-wrap') return menu(btn, wrapItems(fig, lock), 'w-64');
      return false;
    }
    const POPS = ['styles', 'caption', 'img-alt', 'shade-menu', 'pen', 'borders', 'select-menu', 'del-menu', 'talign', 'autofit', 'tmore', 'img-pos', 'img-wrap'];

    function openMoreLayout(btn) {
      const t = I.curTable(); if (!t) return;
      const lock = I.editable(t) ? '' : I.reason(t);
      const struct = lock || (t.dataset.linked ? 'This table is linked to a spreadsheet. Detach it to change rows, columns or cells.' : '');
      const cell = I.cells()[0], g = H.gridOf(t), bx = cell ? H.selBox(g, I.cells()) : null, rowEl = bx ? t.rows[bx.r1] : null;
      const va = (cell && cell.style.verticalAlign) || 'top', ha = (cell && cell.style.textAlign) || 'left';
      const align = ['top', 'middle', 'bottom'].map((v) => ['left', 'center', 'right'].map((h) => `<button type="button" data-pick="cal:${v}|${h}" ${lock ? 'disabled' : ''} aria-label="Align ${v} ${h}" title="Align ${v} ${h}" aria-pressed="${va === v && ha === h}" class="w-7 h-6 flex items-center justify-center border border-light-outline-subtle rounded-sm hover:bg-light-surface-subtle disabled:opacity-40"><span class="w-1.5 h-1.5 rounded-full ${va === v && ha === h ? 'bg-light-primary' : 'bg-light-on-surface-disabled'}"></span></button>`).join('')).join('');
      const num = (id, label, v) => `<label class="flex items-center justify-between gap-sm text-label-md text-light-on-surface-variant">${label}<input data-more="${id}" type="number" min="1" step="0.1" value="${v}" ${struct ? `disabled title="${esc(struct)}"` : ''} class="w-16 rounded-sm border border-light-outline bg-light-surface px-xs py-0.5 text-body-sm text-right focus:border-light-primary focus:ring-0 disabled:opacity-40"></label>`;
      const pop = I.openPop(btn, `<div class="p-md space-y-md">
        <div><p class="text-label-sm uppercase tracking-wider text-light-on-surface-muted mb-xs">Cell size</p>
          <div class="flex flex-col gap-xs">${num('rowh', 'Row height (mm)', rowEl ? MM(rowEl.getBoundingClientRect().height) : '')}${num('colw', 'Column width (mm)', cell ? MM(cell.getBoundingClientRect().width) : '')}</div>
          <div class="flex flex-wrap gap-xs mt-sm">
            <button type="button" data-pick="distrows" ${struct ? 'disabled' : ''} class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-sm hover:bg-light-surface-subtle disabled:opacity-40">${icon('table_rows', 16)}Distribute rows</button>
            <button type="button" data-pick="distcols" ${struct ? 'disabled' : ''} class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-sm hover:bg-light-surface-subtle disabled:opacity-40">${icon('view_column', 16)}Distribute columns</button>
          </div>
          <div class="mt-sm"><button type="button" data-pick="autofit" ${lock ? 'disabled' : ''} class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-sm hover:bg-light-surface-subtle disabled:opacity-40" aria-haspopup="true">${icon('fit_width', 16)}AutoFit…</button></div>
        </div>
        <div><p class="text-label-sm uppercase tracking-wider text-light-on-surface-muted mb-xs">Cell alignment</p>
          <div class="grid grid-cols-3 w-fit gap-0.5">${align}</div>
          <div class="flex flex-wrap items-center gap-sm mt-sm">
            <button type="button" data-pick="rot" ${lock ? 'disabled' : ''} class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-sm hover:bg-light-surface-subtle disabled:opacity-40">${icon('text_rotate_vertical', 16)}Text direction</button>
            <label class="inline-flex items-center gap-xs text-label-md text-light-on-surface-variant">Margins
              <select data-more="pad" ${lock ? 'disabled' : ''} class="rounded-sm border border-light-outline bg-light-surface px-xs py-0.5 text-body-sm focus:ring-0 disabled:opacity-40">${[['', 'Auto'], 0, 1, 2, 3, 4, 5].map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${v}" ${String(t.dataset.pad === undefined ? '' : t.dataset.pad) === String(v) ? 'selected' : ''}>${l}</option>`; }).join('')}</select>
            </label>
          </div>
        </div>
        <button type="button" data-pick="props" class="w-full inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle">${icon('table_chart', 16)}Table properties…</button>
      </div>`, (v) => {
        if (v === 'autofit') return pane('autofit', btn);
        if (v === 'props') return run('props');
        run(v);
      }, 'w-72');
      pop.addEventListener('change', (e) => {
        const el = e.target, more = el.dataset.more; if (!more) return;
        if (more === 'pad') { I.mut(t, () => { if (el.value === '') delete t.dataset.pad; else t.dataset.pad = el.value; }); return ctx.refresh(); }
        const px = Math.max(8, Math.round(H.toPx(parseFloat(el.value) || 1, 'mm')));
        if (more === 'rowh') I.mut(t, () => { const gg = H.gridOf(t), box = H.selBox(gg, I.cells()); for (let r = box.r1; r <= box.r2; r++) t.rows[r].style.height = px + 'px'; });
        else if (more === 'colw') I.mut(t, () => { const gg = H.gridOf(t), box = H.selBox(gg, I.cells()); gg.forEach((row) => row.forEach((c, i) => { if (i >= box.c1 && i <= box.c2 && (c.colSpan || 1) === 1) c.style.width = px + 'px'; })); });
        ctx.refresh();
      });
      pop.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-more]')) e.target.blur(); });
    }

    const paneEl = $('ribbonPane');
    paneEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-w]'); if (!b || b.disabled) return;
      e.stopPropagation(); const a = b.dataset.w; I.closePop();
      if (POPS.includes(a)) return pane(a, b);
      run(a);
    });
    paneEl.addEventListener('change', (e) => {
      const el = e.target, t = I.curTable(), fig = S.sel.kind === 'image' ? S.sel.el : null;
      if (el.dataset.ws === 'bstyle') { S.cellBorder.style = el.value; return; }
      if (el.dataset.ws === 'bwidth') { S.cellBorder.width = +el.value; return; }
      if (el.dataset.ws === 'lmargins') {
        page.dataset.margins = el.value;
        page.style.padding = el.value === 'narrow' ? '20px 24px 32px' : el.value === 'wide' ? '40px 72px 56px' : '32px 44px 48px';
        return KS.toast(`Margins set to ${el.value}`);
      }
      if (el.dataset.ws === 'lcols') {
        const sec = page.querySelector('.ks-sec.editing'); if (!sec) return;
        sec.dataset.cols = el.value;
        const body = sec.querySelector('.ks-body');
        if (body) { body.style.columnCount = el.value === '1' ? '' : el.value; body.style.columnGap = el.value === '1' ? '' : '24px'; }
        return KS.toast(`Columns set to ${el.value}`);
      }
      if (el.dataset.ws === 'pad') { I.mut(t, () => { if (el.value === '') delete t.dataset.pad; else t.dataset.pad = el.value; }); return ctx.refresh(); }
      if (el.dataset.wo) {
        const o = el.dataset.wo;
        if (o === 'lkeep' || o === 'lkeepnext') {
          const sec = page.querySelector('.ks-sec.editing'); if (!sec) return;
          if (o === 'lkeep') { if (el.checked) sec.dataset.keepTogether = '1'; else delete sec.dataset.keepTogether; }
          else { if (el.checked) sec.dataset.keepNext = '1'; else delete sec.dataset.keepNext; }
          return KS.toast(`${o === 'lkeep' ? 'Keep together' : 'Keep with next'} ${el.checked ? 'enabled' : 'disabled'}`);
        }
        I.mut(t, () => {
          if (o === 'hdr') {
            I.clearCellSel(); const row = t.rows[0], want = el.checked ? 'th' : 'td';
            [...row.cells].forEach((c) => { if (c.tagName.toLowerCase() === want) return; const n = document.createElement(want); [...c.attributes].forEach((x) => n.setAttribute(x.name, x.value)); n.innerHTML = c.innerHTML; c.replaceWith(n); if (S.sel.cell === c) S.sel.cell = n; });
          } else if (o === 'firstcol') { if (el.checked) t.dataset.firstcol = '1'; else delete t.dataset.firstcol; } else if (o === 'banded') { if (el.checked) t.dataset.banded = '1'; else delete t.dataset.banded; }
        });
        return;
      }
      const px = Math.max(8, Math.round(H.toPx(parseFloat(el.value) || 1, 'mm')));
      if (el.dataset.wi === 'rowh') { I.mut(t, () => { const g = H.gridOf(t), bx = H.selBox(g, I.cells()); for (let r = bx.r1; r <= bx.r2; r++) t.rows[r].style.height = px + 'px'; }); }
      else if (el.dataset.wi === 'colw') { I.mut(t, () => { const g = H.gridOf(t), bx = H.selBox(g, I.cells()); g.forEach((row) => row.forEach((c, i) => { if (i >= bx.c1 && i <= bx.c2 && (c.colSpan || 1) === 1) c.style.width = px + 'px'; })); }); }
      else if (el.dataset.wi === 'imgw' || el.dataset.wi === 'imgh') {
        const img = fig.querySelector('img'), w0 = parseFloat(img.style.width) || px, h0 = parseFloat(img.style.height) || px;
        I.mut(fig, () => { if (el.dataset.wi === 'imgw') { img.style.width = px + 'px'; if (S.imgKeep) img.style.height = Math.round(px * h0 / w0) + 'px'; } else { img.style.height = px + 'px'; if (S.imgKeep) img.style.width = Math.round(px * w0 / h0) + 'px'; } });
      }
      ctx.refresh();
    });
    paneEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-wi]')) e.target.blur(); });

    /* ---------- Right-click menus ---------- */
    function showCtx(x, y, items) {
      const flip = x + 520 > window.innerWidth;
      const row = (it) => {
        if (it.sep) return '<div role="separator" class="my-xs border-t border-light-outline-subtle"></div>';
        const base = 'w-full text-left px-md py-xs flex items-center gap-sm text-body-md hover:bg-light-surface-subtle focus:bg-light-surface-subtle focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent';
        if (it.sub) return `<div class="relative group"><button type="button" role="menuitem" aria-haspopup="true" ${it.off ? `disabled title="${esc(it.off)}"` : ''} class="${base}">${icon(it.ic, 18, 'text-light-on-surface-variant')}<span class="flex-1">${it.l}</span>${icon('chevron_right', 16)}</button>
          <div role="menu" class="hidden group-hover:block group-focus-within:block absolute top-0 ${flip ? 'right-full mr-0.5' : 'left-full ml-0.5'} w-60 bg-light-surface border border-light-outline rounded-md shadow-lg py-xs max-h-[70vh] overflow-y-auto"><ul>${it.sub}</ul></div></div>`;
        return `<button type="button" role="menuitem" data-pick="${it.a}" ${it.off ? `disabled title="${esc(it.off)}"` : ''} class="${base}">${icon(it.ic, 18, 'text-light-on-surface-variant')}<span class="flex-1">${it.l}</span></button>`;
      };
      const el = document.createElement('div'); el.setAttribute('role', 'menu'); el.setAttribute('aria-label', 'Table and picture actions');
      el.className = 'fixed z-40 w-60 bg-light-surface border border-light-outline rounded-md shadow-lg py-xs';
      el.innerHTML = items.map(row).join(''); document.body.appendChild(el); I.registerPop(el);
      const r = el.getBoundingClientRect(); el.style.left = Math.max(4, Math.min(x, window.innerWidth - r.width - 4)) + 'px'; el.style.top = Math.max(4, Math.min(y, window.innerHeight - r.height - 4)) + 'px';
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b && !b.disabled) { I.closePop(); ctxRun(b.dataset.pick, x, y); } });
      el.addEventListener('keydown', (e) => {
        const bs = [...el.querySelectorAll(':scope > button:not(:disabled), :scope > .group > button:not(:disabled)')], i = bs.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); bs[(i + 1) % bs.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); }
        else if (e.key === 'ArrowRight' || e.key === 'Enter') { const sub = document.activeElement.parentElement.querySelector('[role="menu"] button:not(:disabled)'); if (sub && document.activeElement.getAttribute('aria-haspopup')) { e.preventDefault(); sub.focus(); } }
        else if (e.key === 'ArrowLeft' && document.activeElement.closest('.group > [role="menu"]')) { e.preventDefault(); document.activeElement.closest('.group').querySelector(':scope > button').focus(); }
      });
      el.tabIndex = -1; el.focus({ preventScroll: true });
    }
    /* A few actions need the pointer position, to anchor a popover */
    function ctxRun(a, x, y) {
      const anchor = { getBoundingClientRect: () => ({ left: x, bottom: y, top: y, right: x, width: 0, height: 0 }) };
      if (a === 'caption' || a === 'img-alt') return a === 'caption' ? openCaption(anchor) : openAlt(anchor);
      if (a === 'styles') return openStyles(anchor);
      if (a === 'shade-menu') return pane('shade-menu', anchor);
      if (a === 'img-reset' || a === 'img-props') return run(a);
      run(a);
    }
    page.addEventListener('contextmenu', (e) => {
      if (S.view !== 'authoring') return;
      const fig = e.target.closest('figure.ks-fig'), td = e.target.closest('td, th');
      if (!fig && !(td && !e.target.closest('.ks-dv') && page.contains(td))) return;
      e.preventDefault(); I.closePop(); endPreview();
      if (fig) {
        const sec = I.secOf(fig); I.setPin(fig); I.clearCellSel(); ctx.setSel({ kind: 'image', el: fig, secId: sec.dataset.sec });
        ctx.renderPanel(); render();
        const lock = I.editable(fig) ? '' : I.reason(fig);
        return showCtx(e.clientX, e.clientY, [
          { l: 'Change Picture…', ic: 'swap_horiz', a: 'img-change', off: lock }, { l: 'Edit Alt Text…', ic: 'short_text', a: 'img-alt' }, { l: 'Link…', ic: 'link', a: 'img-link', off: lock }, { sep: 1 },
          { l: 'Position', ic: 'pivot_table_chart', sub: posItems(fig, lock), off: lock }, { l: 'Wrap Text', ic: 'wrap_text', sub: wrapItems(fig, lock), off: lock }, { sep: 1 },
          { l: 'Add Caption…', ic: 'closed_caption', a: 'caption', off: lock }, { l: 'Reset Picture', ic: 'restart_alt', a: 'img-reset', off: lock }, { l: 'Size and Position…', ic: 'aspect_ratio', a: 'img-props' }, { sep: 1 },
          { l: 'Delete Picture', ic: 'delete', a: 'img-del', off: lock },
        ]);
      }
      const t = td.closest('table');
      if (!I.cells().includes(td) || I.curTable() !== t) { I.clearCellSel(); ctx.setSel({ kind: 'table', el: t, cell: td, secId: I.secOf(t).dataset.sec }); }
      ctx.renderPanel(); render();
      const lock = I.editable(t) ? '' : I.reason(t), struct = lock || (t.dataset.linked ? 'This table is linked to a spreadsheet. Detach it to change rows, columns or cells.' : '');
      const cs = I.cells(), mergeWhy = struct || H.mergeable(t, cs).why || '';
      const bi = (a, ic, l, off) => mi(a, ic, l, off || lock);
      showCtx(e.clientX, e.clientY, [
        { l: 'Insert', ic: 'add_box', sub: `${mi('colBefore', 'add_column_left', 'Insert Columns to the Left', struct)}${mi('colAfter', 'add_column_right', 'Insert Columns to the Right', struct)}${mi('rowBefore', 'add_row_above', 'Insert Rows Above', struct)}${mi('rowAfter', 'add_row_below', 'Insert Rows Below', struct)}`, off: struct },
        { l: 'Delete', ic: 'delete', sub: `${mi('colDel', 'delete', 'Delete Columns', struct)}${mi('rowDel', 'delete', 'Delete Rows', struct)}${mi('delTable', 'delete_forever', 'Delete Table', lock)}`, off: struct && !lock ? '' : lock },
        { l: 'Select', ic: 'select_all', sub: `${mi('sel:cell', 'check_box_outline_blank', 'Cell')}${mi('sel:col', 'view_column', 'Column')}${mi('sel:row', 'table_rows', 'Row')}${mi('sel:table', 'select_all', 'Table')}` }, { sep: 1 },
        { l: 'Merge Cells', ic: 'cell_merge', a: 'merge', off: mergeWhy }, { l: 'Split Cells…', ic: 'call_split', a: 'split', off: struct }, { sep: 1 },
        { l: 'Borders', ic: 'border_all', sub: `${bi('b:all', 'border_all', 'All Borders')}${bi('b:outer', 'border_outer', 'Outside Borders')}${bi('b:inner', 'border_inner', 'Inside Borders')}${bi('b:none', 'border_clear', 'No Border')}`, off: lock },
        { l: 'Shading', ic: 'format_color_fill', a: 'shade-menu', off: lock }, { l: 'Table Style', ic: 'grid_view', a: 'styles', off: lock }, { sep: 1 },
        { l: 'Add Caption…', ic: 'closed_caption', a: 'caption', off: lock }, { l: 'Table Properties…', ic: 'table_chart', a: 'props' },
      ]);
    });

    /* ---------- Hover handles on tables: select, insert, resize ---------- */
    const hud = document.createElement('div'); hud.id = 'objHud'; hud.className = 'fixed z-20 pointer-events-none overflow-hidden'; hud.setAttribute('aria-hidden', 'true'); document.body.appendChild(hud);
    let hudT = null, hudCell = null, dragging = false;
    const clipTo = (box) => { const r = $('canvas').getBoundingClientRect(); box.style.left = r.left + 'px'; box.style.top = r.top + 'px'; box.style.width = r.width + 'px'; box.style.height = r.height + 'px'; return r; };
    const hudHide = () => { hud.innerHTML = ''; hudT = null; hudCell = null; };
    function hudShow(t, cell, mx, my) {
      const cv = clipTo(hud), ed = I.editable(t) && !t.dataset.linked, r = t.getBoundingClientRect(), cr = cell.getBoundingClientRect();
      const at = (x, y) => `left:${Math.round(x - cv.left)}px;top:${Math.round(y - cv.top)}px`;
      const g = H.gridOf(t), b = H.boxOf(g, cell), R = g.length, C = g[0].length;
      let html = `<button type="button" tabindex="-1" data-hud="table" title="Select table" aria-label="Select table" class="ks-hud-btn w-[22px] h-[22px] rounded-sm border border-light-outline bg-white text-light-on-surface-variant flex items-center justify-center hover:bg-light-primary hover:text-white shadow-sm" style="${at(r.left - 28, r.top - 26)}">${icon('open_with', 14)}</button>`
        + `<div data-hud="col" title="Select column" class="ks-hud-btn rounded-sm cursor-pointer bg-[#C9D6EE] hover:bg-light-primary" style="${at(cr.left, r.top - 11)};width:${cr.width}px;height:8px"></div>`
        + `<div data-hud="row" title="Select row" class="ks-hud-btn rounded-sm cursor-pointer bg-[#C9D6EE] hover:bg-light-primary" style="${at(r.left - 12, cr.top)};width:8px;height:${cr.height}px"></div>`;
      if (ed) {
        const plus = (kind, i, x, y, label) => `<button type="button" tabindex="-1" data-hud="${kind}" data-i="${i}" title="${label}" aria-label="${label}" class="ks-hud-btn w-[18px] h-[18px] rounded-full bg-light-primary text-white flex items-center justify-center shadow" style="${at(x - 9, y - 9)}">${icon('add', 14)}</button>`;
        if (my - r.top < 40) {
          const nl = Math.abs(mx - cr.left) < 16, nr = Math.abs(mx - cr.right) < 16;
          if (nl || nr) html += plus('addcol', nl ? b.left : b.right + 1, nl ? cr.left : cr.right, r.top - 22, 'Insert column here');
        }
        if (mx - r.left < 40) {
          const nt = Math.abs(my - cr.top) < 14, nb = Math.abs(my - cr.bottom) < 14;
          if (nt || nb) html += plus('addrow', nt ? b.top : b.bottom + 1, r.left - 22, nt ? cr.top : cr.bottom, 'Insert row here');
        }
      }
      hud.innerHTML = html; hudT = t; hudCell = cell;
    }
    document.addEventListener('mousemove', (e) => {
      if (dragging || S.view !== 'authoring') return;
      if (e.buttons & 1) { if (hudT) hudHide(); return; }
      if (e.target.closest && e.target.closest('#objHud')) return;
      const td = e.target.closest && e.target.closest('td, th'), t = td && td.closest('table');
      if (t && page.contains(t) && !t.closest('.ks-dv')) {
        hudShow(t, td, e.clientX, e.clientY);
        page.classList.toggle('ks-colresize', !!borderAt(e));
        return;
      }
      page.classList.remove('ks-colresize');
      if (hudT && hudT.isConnected) { const r = hudT.getBoundingClientRect(); if (e.clientX > r.left - 40 && e.clientX < r.right + 8 && e.clientY > r.top - 40 && e.clientY < r.bottom + 8) return; }
      hudHide();
    });
    $('canvas').addEventListener('scroll', () => { hudHide(); paintImg(); });
    window.addEventListener('resize', () => { hudHide(); paintImg(); });
    hud.addEventListener('mousedown', (e) => e.preventDefault());
    hud.addEventListener('click', (e) => {
      const b = e.target.closest('[data-hud]'); if (!b || !hudT) return;
      const t = hudT, cell = hudCell, g = H.gridOf(t), R = g.length, C = g[0].length, k = b.dataset.hud;
      if (k === 'table') { I.setRange(g[0][0], g[R - 1][C - 1]); S.rtab = 'tdesign'; render(); return; }
      if (k === 'col') { const bx = H.boxOf(g, cell); return I.setRange(g[0][bx.left], g[R - 1][bx.right]); }
      if (k === 'row') { const bx = H.boxOf(g, cell); return I.setRange(g[bx.top][0], g[bx.bottom][C - 1]); }
      const i = +b.dataset.i;
      if (k === 'addcol') I.mut(t, () => H.insertColumnAt(t, i));
      if (k === 'addrow') I.mut(t, () => H.insertRowAt(t, i));
      hudHide(); ctx.refresh();
    });

    /* Drag a column border to resize. The neighbour gives up the width so the table keeps its size. */
    function borderAt(e) {
      const td = e.target.closest && e.target.closest('td, th'); if (!td || !page.contains(td) || td.closest('.ks-dv')) return null;
      const t = td.closest('table'); if (t.dataset.linked || !I.editable(t)) return null;
      const r = td.getBoundingClientRect(); let cell = null;
      if (Math.abs(e.clientX - r.right) <= 4) cell = td; else if (Math.abs(e.clientX - r.left) <= 4) cell = td.previousElementSibling;
      if (!cell) return null;
      const g = H.gridOf(t), bx = H.boxOf(g, cell); if (bx.right >= g[0].length - 1) return null;
      return { t, g, col: bx.right };
    }
    page.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return; const b = borderAt(e); if (!b) return;
      e.preventDefault(); e.stopImmediatePropagation(); dragging = true; hudHide();
      const { t, g, col } = b, x0 = e.clientX, A = new Map(), N = new Map();
      g.forEach((row) => { const a = row[col], n = row[col + 1]; if (a && (a.colSpan || 1) === 1) A.set(a, a.getBoundingClientRect().width); if (n && (n.colSpan || 1) === 1) N.set(n, n.getBoundingClientRect().width); });
      const first = [...A.values()][0] || 40, firstN = [...N.values()][0] || 40;
      const move = (ev) => {
        const dx = Math.max(-(first - 24), Math.min(firstN - 24, ev.clientX - x0));
        A.forEach((w, c) => { c.style.width = Math.round(w + dx) + 'px'; }); N.forEach((w, c) => { c.style.width = Math.round(w - dx) + 'px'; });
      };
      const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); dragging = false; I.mut(t, () => { }); ctx.refresh(); };
      document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }, true);

    /* ---------- Tab and Shift+Tab move between cells. Tab in the last cell adds a row. ---------- */
    const selectContents = (c) => { const b = c.closest('.ks-body'); if (!b) return; b.focus(); const r = document.createRange(); r.selectNodeContents(c); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); };
    page.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const sel = window.getSelection(); if (!sel.rangeCount) return;
      const td = elOf(sel.anchorNode) && elOf(sel.anchorNode).closest('td, th'); if (!td || !page.contains(td) || td.closest('.ks-dv')) return;
      const t = td.closest('table'); if (t.dataset.linked || !I.editable(t)) return;
      e.preventDefault();
      const list = [...t.querySelectorAll('td, th')], i = list.indexOf(td); let next = list[i + (e.shiftKey ? -1 : 1)];
      if (!next && !e.shiftKey) { I.mut(t, () => H.insertRow(td, true)); next = t.rows[t.rows.length - 1].cells[0]; KS.toast('Row added.', { duration: 1500 }); ctx.refresh(); }
      if (next) { I.clearCellSel(); selectContents(next); }
    });

    /* ---------- Picture: resize handles and a floating toolbar ---------- */
    const ih = document.createElement('div'); ih.id = 'imgHud'; ih.className = 'fixed z-20 pointer-events-none overflow-hidden'; ih.setAttribute('role', 'toolbar'); ih.setAttribute('aria-label', 'Picture tools'); document.body.appendChild(ih);
    ih.addEventListener('mousedown', (e) => e.preventDefault());
    function paintImg() {
      const fig = kind() === 'image' ? S.sel.el : null;
      if (!fig || !I.editable(fig) || dragging) { if (!dragging) ih.innerHTML = ''; return; }
      const img = fig.querySelector('img'), r = img.getBoundingClientRect(), cv = clipTo(ih);
      if (r.bottom < cv.top || r.top > cv.bottom) { ih.innerHTML = ''; return; }
      const X = r.left - cv.left, Y = r.top - cv.top, W = r.width, Hh = r.height;
      const hnd = (d, x, y, cur) => `<span data-rs="${d}" class="ks-rs" style="left:${x - 5}px;top:${y - 5}px;cursor:${cur}"></span>`;
      const tb = (a, ic, label) => `<button type="button" tabindex="-1" data-ih="${a}" title="${label}" aria-label="${label}" class="w-8 h-8 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle">${icon(ic, 18)}</button>`;
      const top = Y - 46 < 4 ? Y + Hh + 8 : Y - 46, left = Math.max(4, Math.min(X + W / 2 - 120, cv.width - 244));
      ih.innerHTML = `<div class="absolute pointer-events-auto flex items-center gap-0.5 p-0.5 bg-light-surface border border-light-outline rounded-md shadow-lg" style="left:${left}px;top:${top}px">${tb('img-change', 'swap_horiz', 'Change picture')}${tb('img-alt', 'short_text', 'Alt text')}${tb('img-pos', 'pivot_table_chart', 'Position')}${tb('img-wrap', 'wrap_text', 'Wrap text')}${tb('img-link', 'link', 'Link')}<span class="w-px h-5 bg-light-outline-subtle mx-0.5"></span>${tb('img-del', 'delete', 'Delete picture')}</div>`
        + hnd('nw', X, Y, 'nwse-resize') + hnd('n', X + W / 2, Y, 'ns-resize') + hnd('ne', X + W, Y, 'nesw-resize') + hnd('e', X + W, Y + Hh / 2, 'ew-resize') + hnd('se', X + W, Y + Hh, 'nwse-resize') + hnd('s', X + W / 2, Y + Hh, 'ns-resize') + hnd('sw', X, Y + Hh, 'nesw-resize') + hnd('w', X, Y + Hh / 2, 'ew-resize');
    }
    ih.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ih]'); if (!b) return; const a = b.dataset.ih;
      I.closePop(); if (POPS.includes(a)) return pane(a, b); run(a);
    });
    ih.addEventListener('mousedown', (e) => {
      const h = e.target.closest('[data-rs]'); if (!h || e.button !== 0) return;
      const fig = S.sel.el, img = fig.querySelector('img'), r0 = img.getBoundingClientRect(), dir = h.dataset.rs, x0 = e.clientX, y0 = e.clientY, ratio = r0.height / r0.width;
      const maxW = fig.parentElement ? fig.parentElement.clientWidth : 9999; dragging = true;
      const tip = document.createElement('div'); tip.className = 'fixed z-30 px-sm py-0.5 rounded-sm bg-[#32373F] text-white text-label-sm pointer-events-none'; document.body.appendChild(tip);
      const move = (ev) => {
        const sx = dir.includes('e') ? 1 : dir.includes('w') ? -1 : 0, sy = dir.includes('s') ? 1 : dir.includes('n') ? -1 : 0, corner = sx && sy;
        let w = r0.width + sx * (ev.clientX - x0), hh = r0.height + sy * (ev.clientY - y0);
        const keep = corner ? (S.imgKeep !== ev.shiftKey) : false;
        if (keep) { if (Math.abs(sx * (ev.clientX - x0)) >= Math.abs(sy * (ev.clientY - y0))) hh = w * ratio; else w = hh / ratio; }
        if (!sx) w = r0.width; if (!sy) hh = r0.height;
        w = Math.max(24, Math.min(maxW, w)); hh = Math.max(24, hh);
        img.style.width = Math.round(w) + 'px'; img.style.height = Math.round(hh) + 'px';
        const r = img.getBoundingClientRect(), cv = clipTo(ih);
        ih.querySelectorAll('[data-rs]').forEach((n) => { const d = n.dataset.rs, X = r.left - cv.left, Y = r.top - cv.top; const px = d.includes('w') ? X : d.includes('e') ? X + r.width : X + r.width / 2, py = d.includes('n') ? Y : d.includes('s') ? Y + r.height : Y + r.height / 2; n.style.left = px - 5 + 'px'; n.style.top = py - 5 + 'px'; });
        tip.textContent = `${MM(w)} × ${MM(hh)} mm`; tip.style.left = ev.clientX + 14 + 'px'; tip.style.top = ev.clientY + 14 + 'px';
      };
      const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); tip.remove(); dragging = false; I.mut(fig, () => { }); ctx.refresh(); };
      document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    });
    page.querySelectorAll('figure.ks-fig img').forEach((i) => i.addEventListener('load', paintImg));

    render();
    return { render, openTableGrid };
  };
})();
