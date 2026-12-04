/* Keystone editor extras: boxes, links, bookmarks, table of contents, symbols, spreadsheets, translations, forms,
   and the "back to the item I am editing" controls.
   These follow the live Keystone editor (Insert menu, dialogs and properties). Labels that Keystone keeps in its
   language files are written here in plain words. Sample data only. */
(function (g) {
  'use strict';
  const KS = g.KS, { esc, icon, chip } = KS;

  const TYPES = { policy: 'Policy', statement: 'Statement', issue: 'Issue', option: 'Option', question: 'Question', site: 'Site', box: 'Box' };
  const SKIPS = [['p', 'Paragraph'], ['figure', 'Figure'], ['map', 'Map'], ['picture', 'Picture'], ['table', 'Table'], ['policy', 'Policy'], ['statement', 'Statement'], ['question', 'Question'], ['issue', 'Issue'], ['option', 'Option'], ['site', 'Site']];
  const LINK_TYPES = [['internal', 'Internal link', 'link'], ['web', 'Web page', 'public'], ['email', 'Email', 'mail'], ['content', 'File', 'description'], ['embedded_media', 'Embedded media', 'smart_display']];
  const FILES = ['Product Disclosure Statement 2026.pdf', 'Fund fees guide.pdf', 'Target market determination.pdf', 'Investment options booklet.pdf', 'Privacy policy.pdf', 'Application form.pdf'];
  const TOC_STYLES = [['default', 'Default: numbered, indented'], ['plain', 'Plain list, no numbers'], ['compact', 'Compact, one line'], ['boxed', 'Boxed'], ['level1', 'Top level only'], ['columns', 'Two columns']];
  const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const SYMBOL_SETS = [
    ['Basic Latin', R(35, 126)], ['Latin-1 Supplement', [...R(161, 172), ...R(174, 255)]], ['Latin Extended-A', R(256, 383)],
    ['Latin Extended-B', [402, 416, 417, 431, 432, ...R(506, 511)]], ['Spacing modifier letters', [711, 713, ...R(728, 733), 768]],
    ['Basic Greek', [...R(913, 929), ...R(931, 937), ...R(945, 969)]], ['Cyrillic', R(1040, 1103)], ['Hebrew', R(1488, 1514)], ['Arabic', [...R(1569, 1594), ...R(1601, 1610)]],
    ['Other and additional', [...R(8208, 8231), ...R(8240, 8249), 8364, 8482, 8486, ...R(8592, 8601), 8704, 8706, 8707, 8721, 8722, 8730, 8734, 8747, 8776, 8800, 8804, 8805, ...R(9632, 9650), 9733, 9734, 10003, 10007]],
  ];
  const MOST_USED = [165, 163, 8364, 162, 169, 167, 174, 8482, 176, 177, 215];

  /* Reusable spreadsheets in the content library. A worksheet is a header row and data rows; a cell is text, or [text, formula]. */
  const SHEETS = [
    { id: '2749301', name: 'Fee comparison model', mod: '12 Nov 2026', used: 6, ws: [
      { name: 'Fees', rows: [['Option', 'Management fee', 'Performance fee', 'Total'], ['Balanced', '0.85%', '0.00%', ['0.85%', '=B2+C2']], ['Conservative Balanced', '0.62%', '0.00%', ['0.62%', '=B3+C3']], ['Growth', '1.05%', '0.20%', ['1.25%', '=B4+C4']]] },
      { name: 'Assumptions', rows: [['Item', 'Value'], ['Fund size', '$412.6m'], ['Performance hurdle', '4.0% pa']] },
    ] },
    { id: '2749302', name: 'Ten-year returns model', mod: '28 Oct 2026', used: 3, ws: [
      { name: 'Returns', rows: [['Year', 'Fund', 'Benchmark', 'Difference'], ['2023', '7.1%', '6.4%', ['0.7%', '=B2-C2']], ['2024', '5.2%', '5.6%', ['-0.4%', '=B3-C3']], ['2025', '6.4%', '5.9%', ['0.5%', '=B4-C4']]] },
    ] },
    { id: '2749303', name: 'Distribution forecast', mod: '3 Nov 2026', used: 2, ws: [
      { name: 'Forecast', rows: [['Quarter', 'Income', 'Growth', 'Total'], ['Mar', '0.9c', '0.4c', ['1.3c', '=B2+C2']], ['Jun', '1.0c', '0.5c', ['1.5c', '=B3+C3']]] },
      { name: 'Notes', rows: [['Note'], ['Forecast only. Not a guarantee.']] },
    ] },
  ];

  const LANGUAGES = ['Arabic', 'Chinese (Simplified)', 'Chinese (Traditional)', 'French', 'German', 'Hindi', 'Indonesian', 'Italian', 'Japanese', 'Korean', 'Māori', 'Spanish', 'Vietnamese'];
  const FORMS = [
    { id: 2714376, name: 'Word publish batch request', pages: [{ label: 'Request', qs: [
      { id: 'q1', label: 'Output format', type: 'SELECT', opts: ['Word (.docx)', 'PDF', 'Web page'], req: true },
      { id: 'q2', label: 'Include tracked changes', type: 'CHECKBOX' }, { id: 'q3', label: 'Required by', type: 'DATE', req: true }, { id: 'q4', label: 'Notes for the publisher', type: 'TEXTAREA' }] }] },
    { id: 2188149, name: 'Datestamp_Form.xml', pages: [{ label: 'Dates', qs: [
      { id: 'q1', label: 'Effective date', type: 'DATE', req: true }, { id: 'q2', label: 'Review date', type: 'DATE' }, { id: 'q3', label: 'Expiry date', type: 'DATE' }] }] },
    { id: 2188148, name: 'Ordinance_Form.xml', pages: [{ label: 'Ordinance', qs: [
      { id: 'q1', label: 'Ordinance number', type: 'TEXT', req: true, max: 20 }, { id: 'q2', label: 'Jurisdiction', type: 'SELECT', opts: ['Australia', 'New Zealand'] }, { id: 'q3', label: 'Commencement', type: 'DATE' }] }] },
    { id: 1979731, name: 'Keystone Form Fields', pages: [{ label: 'Examples', qs: [
      { id: 'q1', label: 'Short text', type: 'TEXT' }, { id: 'q2', label: 'Long text', type: 'TEXTAREA' }, { id: 'q3', label: 'Number', type: 'NUMBER' },
      { id: 'q4', label: 'Risk rating', type: 'RADIO', opts: ['Low', 'Medium', 'High'] }, { id: 'q5', label: 'Brand colour', type: 'COLOUR' }] }] },
    { id: 2714062, name: 'Metadata Form', pages: [{ label: 'Page One', qs: [{ id: 'q1', label: 'Untitled Question', type: 'TEXT' }, { id: 'q2', label: 'Untitled Question', type: 'TEXT' }] }] },
  ];

  const CSS = `
    .ks-box { --bx:#6B7280; --bg:#F8F9FA; position:relative; border:1px solid var(--bx); border-left-width:4px; background:var(--bg); border-radius:6px; padding:10px 14px 2px; margin:14px 0; }
    .ks-box.policy { --bx:#3560C1; --bg:#F3F7FD; } .ks-box.statement { --bx:#0E8A7D; --bg:#F1FAF8; } .ks-box.issue { --bx:#C0392B; --bg:#FDF4F2; }
    .ks-box.option { --bx:#2E7D32; --bg:#F3FAF3; } .ks-box.question { --bx:#7B3FB5; --bg:#F8F3FC; } .ks-box.site { --bx:#B7791F; --bg:#FFF9EC; }
    .ks-box::before { content:attr(data-label); position:absolute; top:-9px; right:10px; font:600 10px/16px Roboto, sans-serif; letter-spacing:.06em; text-transform:uppercase; color:#fff; background:var(--bx); padding:0 7px; border-radius:999px; }
    .ks-box-title { display:flex; gap:8px; align-items:baseline; margin:0 0 6px !important; font-weight:700; font-size:15px; }
    .ks-box-num { color:var(--bx); font-variant-numeric:tabular-nums; white-space:nowrap; user-select:none; } .ks-box-num:empty { display:none; }
    .ks-box-name:empty::before { content:'Box title'; color:#9CA3AF; font-weight:400; }
    .ks-box.selected, .ks-toc.selected, .ks-sheet.selected { box-shadow:0 0 0 2px #3560C1; }
    .ks-body a[data-link] { color:#1D5FA8; text-decoration:underline; text-underline-offset:2px; cursor:pointer; }
    .ks-body a[data-link="web"]::after { content:'\\2197'; font-size:.8em; margin-left:2px; } .ks-body a[data-link="email"]::before { content:'\\2709\\00a0'; font-size:.85em; }
    .ks-body a[data-link="internal"] { text-decoration-style:dotted; } .ks-body a.selected { background:#E0F3FE; border-radius:2px; }
    .ks-bookmark { display:inline-block; width:0; height:0; position:relative; } .ks-bookmark::before { content:'\\1F516'; position:absolute; left:-2px; top:-14px; font-size:11px; opacity:.55; }
    .ks-toc { border:1px solid #E0E0E0; border-radius:6px; padding:10px 16px 12px; margin:14px 0; background:#FAFBFC; user-select:none; }
    .ks-toc-title { font-weight:700; margin:0 0 6px !important; } .ks-toc ol { list-style:none; margin:0; padding:0; } .ks-toc li { padding:2px 0; } .ks-toc li.l2 { padding-left:18px; font-size:.95em; }
    .ks-toc li .n { color:#3560C1; font-variant-numeric:tabular-nums; margin-right:6px; } .ks-toc a { color:#1D5FA8; text-decoration:none; } .ks-toc a:hover { text-decoration:underline; }
    .ks-toc[data-style="plain"] .n { display:none; } .ks-toc[data-style="compact"] ol { display:flex; flex-wrap:wrap; gap:2px 14px; } .ks-toc[data-style="compact"] li.l2 { padding-left:0; }
    .ks-toc[data-style="boxed"] { background:#fff; border:2px solid #3560C1; } .ks-toc[data-style="columns"] ol { column-count:2; column-gap:28px; } .ks-toc-empty { color:#6B7280; font-size:.9em; }
    .ks-sheet { margin:14px 0; border:1px solid #B6D4BC; border-radius:6px; overflow:hidden; background:#fff; font-size:13px; line-height:20px; user-select:none; }
    .ks-sheet-bar { display:flex; align-items:center; gap:8px; padding:5px 10px; background:#E8F3EA; border-bottom:1px solid #B6D4BC; color:#1E5B2C; }
    .ks-sheet-bar .fx { flex:1; min-width:0; display:flex; gap:6px; align-items:center; background:#fff; border:1px solid #B6D4BC; border-radius:4px; padding:0 8px; color:#374151; font-family:'PT Mono', monospace; font-size:12px; }
    .ks-sheet-bar .fx i { font-style:italic; color:#1E5B2C; font-family:serif; }
    .ks-sheet-grid { display:grid; overflow-x:auto; } .ks-sheet-grid > div { padding:2px 8px; border-right:1px solid #E5E7EB; border-bottom:1px solid #E5E7EB; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .ks-sheet-grid .h { background:#F3F4F6; color:#6B7280; text-align:center; font-size:11px; padding:1px 4px; } .ks-sheet-grid .c { cursor:cell; } .ks-sheet-grid .c.top { font-weight:600; background:#F9FAFB; }
    .ks-sheet-grid .c.on { outline:2px solid #1E7B34; outline-offset:-2px; background:#F0FAF2; }
    .ks-sheet-tabs { display:flex; gap:2px; padding:3px 6px 0; background:#F3F4F6; border-top:1px solid #E5E7EB; }
    .ks-sheet-tabs button { padding:2px 12px; font-size:12px; border:1px solid transparent; border-bottom:0; border-radius:4px 4px 0 0; color:#4B5563; } .ks-sheet-tabs button.on { background:#fff; border-color:#D1D5DB; color:#1E5B2C; font-weight:600; }
    #linkPop { position:fixed; z-index:35; background:#fff; border:1px solid #BCC3CE; border-radius:8px; box-shadow:0 6px 20px rgba(20,30,50,.2); padding:6px 8px; display:flex; align-items:center; gap:6px; font-size:12px; max-width:420px; }
    #backToEdit { position:absolute; left:50%; transform:translateX(-50%); z-index:20; display:none; align-items:center; gap:6px; padding:6px 14px; border-radius:999px; background:#FDEED3; color:#7A4800; border:1px solid #F3AD2E; font-size:13px; font-weight:600; box-shadow:0 4px 16px rgba(20,30,50,.25); }
    #backToEdit.on { display:inline-flex; animation:ksIn .15s ease-out; } #backToEdit:hover { background:#FBE3B4; }
    .ks-sym { width:30px; height:30px; border:1px solid #E5E7EB; border-radius:4px; font-size:16px; display:flex; align-items:center; justify-content:center; background:#fff; } .ks-sym:hover, .ks-sym:focus { background:#E0F3FE; border-color:#3560C1; outline:0; }
  `;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const cellText = (c) => (Array.isArray(c) ? c[0] : c);
  const colName = (i) => String.fromCharCode(65 + i);

  g.KSEditorExtras = {
    SHEETS, TYPES,
    create(ctx) {
      const { page, S, $, ME, elOf } = ctx;
      S.ext = {
        formOpen: 2714376, answers: {}, saved: {}, attached: { doc: [2714376, 2188149, 2188148, 1979731, 2714062] },
        transl: [
          { id: 't1', name: `${ctx.DOC.name} (French)`, lang: 'French', locale: 'fr', cat: 'Replica', state: 'In progress', created: '12 Nov 2026', items: { about: '0.4', overview: '0.1', facts: '0.1', structure: '0.3' } },
          { id: 't2', name: `${ctx.DOC.name} (Chinese Simplified)`, lang: 'Chinese (Simplified)', locale: 'zh_CN', cat: 'Replica', state: 'Complete', created: '2 Nov 2026', items: { about: '0.4', overview: '0.2', facts: '0.1', structure: '0.3', alloc: '0.2', perf: '0.4', comm: '0.4' } },
        ],
      };
      const secOf = (el) => el && el.closest('.ks-sec');
      const editable = (el) => { const s = secOf(el); return !!s && ctx.isEditing(s); };
      const touchEl = (el) => { const s = secOf(el); if (s && ctx.isEditing(s)) ctx.touch(s); };
      const ensureId = (el) => { if (!el.id) el.id = uid('lk-'); return el.id; };
      const snodes = () => [...page.querySelectorAll(':scope > .ks-snode')];
      const selRangeText = () => (S.lastRange ? S.lastRange.toString().replace(/\s+/g, ' ').trim() : '');

      /* ---------- Placing things in the item being edited ---------- */
      function insertBlock(node) {
        const body = ctx.restore(); if (!body) return null;
        const from = elOf(S.lastRange.commonAncestorContainer), host = from.closest('.ks-cond-body') || body;
        let blk = from; while (blk && blk.parentElement !== host) blk = blk.parentElement;
        if (blk) blk.after(node); else host.appendChild(node);
        if (!node.nextElementSibling) { const p = document.createElement('p'); p.innerHTML = '<br>'; node.after(p); }
        return node;
      }
      const select = (el) => { const sec = secOf(el); if (sec) ctx.setSel(detect(el, sec) || { kind: 'section', id: sec.dataset.sec, secId: sec.dataset.sec }); };

      /* ---------- Boxes ---------- */
      const boxHtml = (o, inner) => `<div class="ks-box ${o.type}" data-type="${o.type}" data-prefix="${esc(o.prefix || '')}" data-num-mode="${o.mode || 'auto'}" data-manual="${esc(o.manual || '')}" data-skips="${o.skips || 'p'}"><p class="ks-box-title"><span class="ks-box-num" contenteditable="false"></span><span class="ks-box-name">${esc(o.name)}</span></p>${inner || '<p><br></p>'}</div>`;
      function renumberBoxes() {
        const count = {};
        page.querySelectorAll('.ks-box').forEach((b) => {
          const t = b.dataset.type, mode = b.dataset.numMode || 'auto', pre = (b.dataset.prefix || '').trim();
          let label = '';
          if (mode === 'auto') { count[t] = (count[t] || 0) + 1; label = `${pre || TYPES[t]} ${count[t]}`; }
          else if (mode === 'manual') label = `${pre} ${b.dataset.manual || ''}`.trim();
          else label = pre;
          const n = b.querySelector('.ks-box-num'); if (n) n.textContent = label;
          b.dataset.label = TYPES[t];
        });
      }
      function boxDialog() {
        if (!ctx.canEdit()) return;
        const box = KS.dialog({
          title: 'Insert box', confirm: 'Insert box',
          body: `<p class="text-body-sm text-light-on-surface-variant mb-md">A box sets a passage apart, for example a policy, a statement or a question. It is numbered automatically unless you choose otherwise. If you selected paragraphs, they go inside the box.</p>
            <div class="flex flex-col gap-md">
              <div><label for="bxName" class="block text-label-md text-light-on-surface-variant mb-xs">Name</label><input id="bxName" type="text" placeholder="Box title" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0"></div>
              <div><label for="bxPrefix" class="block text-label-md text-light-on-surface-variant mb-xs">Prefix (optional)</label><input id="bxPrefix" type="text" placeholder="For example P or §" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0"></div>
              <div>${KS.selectField('bxType', 'Type', Object.values(TYPES), 'Box')}</div>
              <div>${KS.selectField('bxMode', 'Numbering', ['Auto', 'Manual', 'None'], 'Auto')}</div>
              <div id="bxManualRow" class="hidden"><label for="bxManual" class="block text-label-md text-light-on-surface-variant mb-xs">Number</label><input id="bxManual" type="text" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0"></div>
            </div>`,
          onConfirm: (b) => {
            const mode = b.querySelector('#bxMode').value.toLowerCase(), manual = b.querySelector('#bxManual').value.trim();
            if (mode === 'manual' && !manual) { b.querySelector('#bxManual').focus(); KS.toast('Enter the number for this box.'); return false; }
            const type = Object.keys(TYPES).find((k) => TYPES[k] === b.querySelector('#bxType').value);
            insertBox({ name: b.querySelector('#bxName').value.trim() || TYPES[type], prefix: b.querySelector('#bxPrefix').value.trim(), type, mode, manual });
          },
        });
        box.querySelector('#bxMode').addEventListener('change', (e) => box.querySelector('#bxManualRow').classList.toggle('hidden', e.target.value !== 'Manual'));
        box.querySelector('#bxName').focus();
      }
      function insertBox(o) {
        const body = ctx.restore(); if (!body) return;
        const r = S.lastRange, tmp = document.createElement('div'); let node;
        if (!r.collapsed) {
          const blkOf = (n) => { let e = elOf(n).closest('p, h1, h2, h3, ul, ol, table'); while (e && e.parentElement !== body && e.parentElement) e = e.parentElement; return e; };
          const a = blkOf(r.startContainer), z = blkOf(r.endContainer);
          if (a && z && a.parentElement === z.parentElement) {
            const moved = []; for (let n = a; n; n = n.nextElementSibling) { moved.push(n); if (n === z) break; }
            tmp.innerHTML = boxHtml(o, ''); node = tmp.firstElementChild; node.querySelector('.ks-box-title').nextElementSibling.remove();
            a.before(node); moved.forEach((m) => node.appendChild(m));
          }
        }
        if (!node) { tmp.innerHTML = boxHtml(o); node = insertBlock(tmp.firstElementChild); }
        renumberBoxes(); touchEl(node); select(node); ctx.renderPanel();
        const nm = node.querySelector('.ks-box-name'); if (nm) { const rr = document.createRange(); rr.selectNodeContents(nm); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(rr); }
      }
      function removeBox(b) {
        if (!editable(b)) return; const sec = secOf(b);
        const t = b.querySelector('.ks-box-title'); if (t) t.remove();
        while (b.firstChild) b.before(b.firstChild); b.remove(); ctx.touch(sec); ctx.setSel({ kind: 'section', id: sec.dataset.sec, secId: sec.dataset.sec }); renumberBoxes(); ctx.refresh();
      }

      /* ---------- Links and bookmarks ---------- */
      function linkTargets() {
        const out = []; let depth = 0;
        [...page.children].forEach((ch) => {
          if (ch.classList.contains('ks-snode')) { depth = +ch.dataset.level; out.push({ d: depth - 1, ic: 'format_list_numbered', t: `${ch.dataset.num} ${ch.dataset.title}`, el: ch, kind: 'Section' }); }
          else if (ch.classList.contains('ks-sec')) {
            out.push({ d: depth, ic: ch.dataset.kind === 'dataview' ? 'table_chart' : ch.classList.contains('shared') ? 'link' : 'article', t: ch.dataset.title, el: ch, kind: 'Content item' });
            ch.querySelectorAll('table, figure.ks-fig, .ks-box, .ks-bookmark, .ks-sheet').forEach((x) => {
              const t = x.matches('table') ? (x.dataset.caption || 'Table') : x.matches('figure') ? (x.dataset.caption || 'Image') : x.matches('.ks-box') ? `${x.querySelector('.ks-box-num').textContent} ${x.querySelector('.ks-box-name').textContent}`.trim() : x.matches('.ks-sheet') ? x.dataset.name : `Bookmark: ${x.dataset.bookmark}`;
              out.push({ d: depth + 1, ic: x.matches('table') ? 'table_chart' : x.matches('figure') ? 'image' : x.matches('.ks-box') ? 'check_box_outline_blank' : x.matches('.ks-sheet') ? 'grid_on' : 'bookmark', t, el: x, kind: x.matches('table') ? 'Table' : x.matches('figure') ? 'Image' : x.matches('.ks-box') ? 'Box' : x.matches('.ks-sheet') ? 'Spreadsheet' : 'Bookmark' });
            });
          }
        });
        return out;
      }
      const linkHtml = (o) => `<a href="#" data-link="${o.type}" data-ref="${esc(o.ref)}"${o.target ? ` data-target="${esc(o.target)}"` : ''} title="${esc(o.ref)}">${esc(o.title)}</a>`;
      const linkLabel = (a) => (a.dataset.link === 'internal' ? `Goes to ${a.dataset.ref}` : a.dataset.ref);
      function linkDialog(existing) {
        if (!existing && !ctx.canEdit()) return;
        const cur = existing ? { type: existing.dataset.link, ref: existing.dataset.ref, target: existing.dataset.target, title: existing.textContent } : { type: 'internal', ref: '', target: '', title: selRangeText().slice(0, 120) };
        const tg = linkTargets();
        const row = (t, i) => `<li><button type="button" data-tg="${i}" class="w-full text-left flex items-center gap-sm py-0.5 pr-sm rounded-sm hover:bg-light-surface-subtle aria-pressed:bg-light-primary-container" style="padding-left:${6 + t.d * 14}px" aria-pressed="false">${icon(t.ic, 16, 'text-light-on-surface-variant')}<span class="truncate text-body-sm">${esc(t.t)}</span><span class="ml-auto text-label-sm text-light-on-surface-muted shrink-0">${t.kind}</span></button></li>`;
        const inp = (id, label, ph, v = '') => `<div><label for="${id}" class="block text-label-md text-light-on-surface-variant mb-xs">${label}</label><input id="${id}" type="text" value="${esc(v)}" placeholder="${esc(ph)}" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0"></div>`;
        const box = KS.dialog({
          title: existing ? 'Update link' : 'Insert link', confirm: existing ? 'Update link' : 'Insert link', size: 'max-w-lg',
          body: `<div class="flex flex-col gap-md">
            <div>${KS.selectField('lkType', 'Link to', LINK_TYPES.map((t) => t[1]), (LINK_TYPES.find((t) => t[0] === cur.type) || LINK_TYPES[0])[1])}</div>
            <div data-pane="internal"><p class="text-label-md text-light-on-surface-variant mb-xs">Choose where in this document the link goes</p>
              <ul class="max-h-52 overflow-y-auto rounded-sm border border-light-outline-subtle py-xs" role="listbox" aria-label="Link targets">${tg.map(row).join('')}</ul>
              <p class="mt-xs text-body-sm text-light-on-surface-variant" id="lkPicked">${cur.ref ? 'Link goes to: ' + esc(cur.ref) : 'Nothing chosen yet.'}</p></div>
            <div data-pane="web">${inp('lkWeb', 'Web address', 'https://', cur.type === 'web' ? cur.ref : '')}</div>
            <div data-pane="email">${inp('lkMail', 'Email address', 'name@example.com', cur.type === 'email' ? cur.ref.replace(/^mailto:/, '') : '')}</div>
            <div data-pane="content"><p class="text-label-md text-light-on-surface-variant mb-xs">Search the content library</p>
              <input id="lkFileQ" type="search" placeholder="Search files" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0 mb-xs">
              <ul class="max-h-40 overflow-y-auto rounded-sm border border-light-outline-subtle py-xs" id="lkFiles"></ul></div>
            <div data-pane="embedded_media">${inp('lkMedia', 'Media address', 'https://', cur.type === 'embedded_media' ? cur.ref : '')}</div>
            ${inp('lkTitle', 'Link text', 'The words the reader clicks', cur.title)}
            <p class="text-body-sm text-light-error min-h-[1.25rem]" id="lkErr" role="alert"></p></div>`,
          onConfirm: (b) => { const r = collect(b); if (r.err) { b.querySelector('#lkErr').textContent = r.err; return false; } apply(r); },
        });
        const $q = (s) => box.querySelector(s), ok = $q('[data-confirm]');
        let picked = { ref: cur.type === 'internal' ? cur.ref : '', target: cur.type === 'internal' ? cur.target : '' }, file = cur.type === 'content' ? cur.ref : '';
        const typeVal = () => LINK_TYPES.find((t) => t[1] === $q('#lkType').value)[0];
        const fileList = () => { const q = $q('#lkFileQ').value.toLowerCase(); $q('#lkFiles').innerHTML = FILES.filter((f) => f.toLowerCase().includes(q)).map((f) => `<li><button type="button" data-file="${esc(f)}" aria-pressed="${f === file}" class="w-full text-left px-sm py-0.5 text-body-sm hover:bg-light-surface-subtle aria-pressed:bg-light-primary-container">${icon('description', 14, 'text-light-on-surface-variant')} ${esc(f)}</button></li>`).join('') || '<li class="px-sm py-xs text-body-sm text-light-on-surface-muted">No files match.</li>'; };
        function collect(b) {
          const t = typeVal(), title = b.querySelector('#lkTitle').value.trim();
          if (t === 'internal') { if (!picked.target) return { err: 'Choose where the link goes.' }; return { type: t, ref: picked.ref, target: picked.target, title: title || picked.ref }; }
          if (t === 'web' || t === 'embedded_media') { let v = b.querySelector(t === 'web' ? '#lkWeb' : '#lkMedia').value.trim(); if (!v) return { err: 'Enter an address.' }; if (t === 'web' && !/^[a-zA-Z]+:\/\//.test(v) && !v.startsWith('/')) v = 'https://' + v; if (!title) return { err: 'Enter the link text.' }; return { type: t, ref: v, title }; }
          if (t === 'email') { const v = b.querySelector('#lkMail').value.trim(); if (!/\S+@\S+\.\S+/.test(v)) return { err: 'Enter a valid email address.' }; if (!title) return { err: 'Enter the link text.' }; return { type: t, ref: 'mailto:' + v, title }; }
          if (!file) return { err: 'Choose a file.' }; if (!title) return { err: 'Enter the link text.' }; return { type: 'content', ref: file, title };
        }
        const refresh = () => {
          const t = typeVal(); box.querySelectorAll('[data-pane]').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== t));
          const r = collect(box); ok.disabled = !!r.err; ok.style.opacity = r.err ? '.45' : ''; $q('#lkErr').textContent = '';
        };
        function apply(r) {
          if (existing) { if (!editable(existing)) return; Object.assign(existing.dataset, { link: r.type, ref: r.ref }); if (r.target) existing.dataset.target = r.target; else delete existing.dataset.target; existing.title = r.ref; existing.textContent = r.title; touchEl(existing); select(existing); ctx.renderPanel(); return; }
          if (!ctx.restore()) return;
          if (r.type === 'internal') { const el = document.getElementById(r.target); if (el) ensureId(el); }
          document.execCommand('insertHTML', false, linkHtml(r) + '&nbsp;'); ctx.markDirty();
        }
        box.addEventListener('click', (e) => {
          const t = e.target.closest('[data-tg]'); if (t) { const x = tg[+t.dataset.tg]; box.querySelectorAll('[data-tg]').forEach((b) => b.setAttribute('aria-pressed', String(b === t)));
            picked = { ref: x.t, target: ensureId(x.el) }; $q('#lkPicked').textContent = 'Link goes to: ' + x.t; if (!$q('#lkTitle').value.trim() || $q('#lkTitle').dataset.auto) { $q('#lkTitle').value = x.t.replace(/^[\d.]+\s/, ''); $q('#lkTitle').dataset.auto = '1'; } return refresh(); }
          const f = e.target.closest('[data-file]'); if (f) { file = f.dataset.file; if (!$q('#lkTitle').value.trim() || $q('#lkTitle').dataset.auto) { $q('#lkTitle').value = file.replace(/\.[a-z]+$/i, ''); $q('#lkTitle').dataset.auto = '1'; } fileList(); refresh(); }
        });
        box.addEventListener('input', (e) => { if (e.target.id === 'lkTitle') delete e.target.dataset.auto; if (e.target.id === 'lkFileQ') fileList(); refresh(); });
        box.addEventListener('change', refresh);
        box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input') && !ok.disabled) { e.preventDefault(); ok.click(); } });
        fileList(); refresh();
      }
      function removeLink(a) { if (!editable(a)) return; const sec = secOf(a); a.replaceWith(...a.childNodes); ctx.touch(sec); ctx.setSel({ kind: 'section', id: sec.dataset.sec, secId: sec.dataset.sec }); ctx.refresh(); }
      function openLink(a) {
        if (a.dataset.link === 'internal') { const t = document.getElementById(a.dataset.target); if (!t) return KS.toast('That part of the document no longer exists.'); return ctx.flashEl(t); }
        KS.toast(a.dataset.link === 'email' ? `Opens an email to ${a.dataset.ref.replace(/^mailto:/, '')}.` : `Opens in a new tab: ${a.dataset.ref}`);
      }
      function bookmarkDialog() {
        if (!ctx.canEdit()) return;
        KS.dialog({
          title: 'Insert bookmark', confirm: 'Insert bookmark',
          body: `<p class="text-body-sm text-light-on-surface-variant mb-md">A bookmark marks a place in the text so a link can go straight to it.</p><label for="bmName" class="block text-label-md text-light-on-surface-variant mb-xs">Bookmark name</label>
            <input id="bmName" type="text" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0">`,
          onConfirm: (b) => { const n = b.querySelector('#bmName').value.trim(); if (!n) { KS.toast('Give the bookmark a name.'); return false; } if (!ctx.restore()) return; const id = uid('bm-'); document.execCommand('insertHTML', false, `<span class="ks-bookmark" id="${id}" data-bookmark="${esc(n)}" contenteditable="false"></span>&#8203;`); ctx.markDirty(); KS.toast(`Bookmark “${n}” added. You can link to it from the Insert link dialog.`); },
        });
      }
      /* The small bar under a link you click while editing */
      let pop = null;
      const closePop = () => { if (pop) { pop.remove(); pop = null; } };
      function showPop(a) {
        closePop(); pop = document.createElement('div'); pop.id = 'linkPop'; pop.setAttribute('role', 'toolbar'); pop.setAttribute('aria-label', 'Link');
        const t = LINK_TYPES.find((x) => x[0] === a.dataset.link) || LINK_TYPES[0];
        pop.innerHTML = `${icon(t[2], 16, 'text-light-primary')}<span class="truncate max-w-[200px]" title="${esc(linkLabel(a))}">${esc(linkLabel(a))}</span>
          <button type="button" data-lp="open" class="px-sm py-0.5 rounded-sm text-light-primary font-semibold hover:bg-light-primary-container">Open</button>
          <button type="button" data-lp="edit" class="px-sm py-0.5 rounded-sm text-light-primary font-semibold hover:bg-light-primary-container">Update…</button>
          <button type="button" data-lp="remove" class="px-sm py-0.5 rounded-sm text-light-error font-semibold hover:bg-light-error-container">Remove link</button>`;
        const r = a.getBoundingClientRect(); pop.style.left = Math.max(8, Math.min(r.left, innerWidth - 440)) + 'px'; pop.style.top = r.bottom + 6 + 'px';
        pop.addEventListener('mousedown', (e) => e.preventDefault());
        pop.addEventListener('click', (e) => { const b = e.target.closest('[data-lp]'); if (!b) return; closePop(); if (b.dataset.lp === 'open') openLink(a); else if (b.dataset.lp === 'edit') linkDialog(a); else removeLink(a); });
        document.body.appendChild(pop);
      }
      page.addEventListener('click', (e) => {
        const a = e.target.closest('a[data-link]'); if (!a) return closePop();
        e.preventDefault();
        if (editable(a)) { showPop(a); select(a); } else { closePop(); openLink(a); }
      });
      document.addEventListener('click', (e) => { if (pop && !e.target.closest('#linkPop') && !e.target.closest('a[data-link]')) closePop(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePop(); });
      $('canvas').addEventListener('scroll', closePop, { passive: true });

      /* ---------- Table of contents ---------- */
      const tocHtml = (o) => `<div class="ks-toc" contenteditable="false" data-level="${o.level}" data-inclusion="${o.inclusion}" data-style="${o.style}" data-title="${esc(o.title || '')}"></div>`;
      function tocEntries(toc) {
        const kids = [...page.children], isNode = (n) => n.classList.contains('ks-snode'), at = kids.indexOf(secOf(toc));
        let list = kids.filter(isNode);
        if (toc.dataset.level === 'section') {
          let a = -1, z = kids.length;
          for (let i = at; i >= 0; i--) if (isNode(kids[i]) && +kids[i].dataset.level === 1) { a = i; break; }
          for (let i = at + 1; i < kids.length; i++) if (isNode(kids[i]) && +kids[i].dataset.level === 1) { z = i; break; }
          list = kids.slice(a + 1, z).filter(isNode);
        }
        if (toc.dataset.inclusion === 'forward') list = list.filter((n) => at < kids.indexOf(n));
        if (toc.dataset.style === 'level1') list = list.filter((n) => +n.dataset.level === 1);
        return list;
      }
      function renderToc(toc) {
        const list = tocEntries(toc), sec = toc.dataset.level === 'section' ? (() => { const kids = [...page.children]; for (let i = kids.indexOf(secOf(toc)); i >= 0; i--) if (kids[i].classList.contains('ks-snode') && +kids[i].dataset.level === 1) return kids[i].dataset.title; return ''; })() : '';
        const title = toc.dataset.title || (toc.dataset.level === 'document' ? 'Contents' : sec || 'In this section');
        toc.innerHTML = `<p class="ks-toc-title">${esc(title)}</p>${list.length ? `<ol>${list.map((n) => `<li class="l${n.dataset.level}"><a href="#" data-link="internal" data-ref="${esc(n.dataset.title)}" data-target="${ensureId(n)}"><span class="n">${esc(n.dataset.num)}</span>${esc(n.dataset.title)}</a></li>`).join('')}</ol>` : `<p class="ks-toc-empty">Nothing to list here yet.${toc.dataset.inclusion === 'forward' ? ' This list only shows what comes after it. Change Include to list everything.' : ''}</p>`}`;
      }
      const renderTocs = () => page.querySelectorAll('.ks-toc').forEach(renderToc);
      function tocDialog() {
        if (!ctx.canEdit()) return;
        const box = KS.dialog({
          title: 'Insert table of contents', confirm: 'Insert',
          body: `<div class="flex flex-col gap-md">
            <div>${KS.selectField('tcLevel', 'List', ['Whole document', 'This section only'], 'Whole document')}</div>
            <fieldset><legend class="block text-label-md text-light-on-surface-variant mb-xs">Include</legend>
              <label class="flex items-center gap-sm text-body-md py-0.5"><input type="radio" name="tcIncl" value="forward" checked class="text-light-primary focus:ring-0">From this point forward</label>
              <label class="flex items-center gap-sm text-body-md py-0.5"><input type="radio" name="tcIncl" value="all" class="text-light-primary focus:ring-0">Everything in the list, before and after</label></fieldset>
            <div>${KS.selectField('tcStyle', 'Style', TOC_STYLES.map((s) => s[1]), TOC_STYLES[0][1])}</div>
            <div id="tcTitleRow" class="hidden"><label for="tcTitle" class="block text-label-md text-light-on-surface-variant mb-xs">Title</label><input id="tcTitle" type="text" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0"></div></div>`,
          onConfirm: (b) => {
            const level = b.querySelector('#tcLevel').value === 'Whole document' ? 'document' : 'section';
            const o = { level, inclusion: b.querySelector('input[name="tcIncl"]:checked').value, style: TOC_STYLES.find((s) => s[1] === b.querySelector('#tcStyle').value)[0], title: level === 'document' ? '' : b.querySelector('#tcTitle').value.trim() };
            const tmp = document.createElement('div'); tmp.innerHTML = tocHtml(o); const node = insertBlock(tmp.firstElementChild); if (!node) return false;
            renderToc(node); touchEl(node); select(node); ctx.renderPanel();
          },
        });
        box.querySelector('#tcLevel').addEventListener('change', (e) => box.querySelector('#tcTitleRow').classList.toggle('hidden', e.target.value === 'Whole document'));
      }

      /* ---------- Symbols ---------- */
      function symbolDialog() {
        if (!ctx.canEdit()) return;
        const recent = S.ext.recent || (S.ext.recent = []);
        const btn = (c) => `<button type="button" class="ks-sym" data-cp="${c}" title="U+${c.toString(16).toUpperCase().padStart(4, '0')}" aria-label="Symbol ${String.fromCodePoint(c)}">${esc(String.fromCodePoint(c))}</button>`;
        const box = KS.dialog({
          title: 'Insert symbol', confirm: null, size: 'max-w-lg',
          body: `<div class="mb-md"><p class="text-label-md text-light-on-surface-variant mb-xs">Most used</p><div class="flex flex-wrap gap-xs">${MOST_USED.map(btn).join('')}</div></div>
            <div id="syRecent" class="mb-md ${recent.length ? '' : 'hidden'}"><p class="text-label-md text-light-on-surface-variant mb-xs">Recently inserted</p><div class="flex flex-wrap gap-xs" id="syRecentRow"></div></div>
            <div class="mb-sm">${KS.selectField('syset', 'Symbol set', SYMBOL_SETS.map((s) => s[0]), SYMBOL_SETS[1][0])}</div>
            <div class="flex flex-wrap gap-xs max-h-52 overflow-y-auto" id="syGrid"></div>
            <p class="mt-sm text-body-sm text-light-on-surface-variant min-h-[1.25rem]" id="syInfo">Click a symbol to put it at your cursor. The window stays open so you can add more.</p>`,
        });
        const grid = box.querySelector('#syGrid'), info = box.querySelector('#syInfo');
        const paint = () => { grid.innerHTML = SYMBOL_SETS.find((s) => s[0] === box.querySelector('#syset').value)[1].map(btn).join(''); };
        const paintRecent = () => { box.querySelector('#syRecentRow').innerHTML = recent.map(btn).join(''); box.querySelector('#syRecent').classList.toggle('hidden', !recent.length); };
        box.querySelector('#syset').addEventListener('change', paint); paint(); paintRecent();
        box.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-cp]'); if (b) info.textContent = `${b.textContent}  U+${(+b.dataset.cp).toString(16).toUpperCase().padStart(4, '0')}`; });
        box.addEventListener('mousedown', (e) => { if (e.target.closest('[data-cp]')) e.preventDefault(); });
        box.addEventListener('click', (e) => {
          const b = e.target.closest('[data-cp]'); if (!b) return; const c = +b.dataset.cp;
          if (!ctx.restore()) return; document.execCommand('insertText', false, String.fromCodePoint(c)); ctx.markDirty();
          const i = recent.indexOf(c); if (i >= 0) recent.splice(i, 1); recent.unshift(c); recent.length = Math.min(recent.length, 10); paintRecent();
          info.textContent = `Inserted ${String.fromCodePoint(c)}`;
        });
      }

      /* ---------- Spreadsheets ---------- */
      const sheetDef = (id) => SHEETS.find((s) => s.id === id);
      function gridHtml(ws) {
        const n = ws.rows[0].length;
        return `<div class="ks-sheet-grid" style="grid-template-columns:32px repeat(${n},minmax(90px,1fr))"><div class="h"></div>${R(0, n - 1).map((i) => `<div class="h">${colName(i)}</div>`).join('')}${ws.rows.map((row, ri) => `<div class="h">${ri + 1}</div>${row.map((c, ci) => `<div class="c ${ri === 0 ? 'top' : ''}" data-addr="${colName(ci)}${ri + 1}" data-f="${esc(Array.isArray(c) ? c[1] : '')}">${esc(cellText(c))}</div>`).join('')}`).join('')}</div>`;
      }
      function renderSheet(fig) {
        const def = sheetDef(fig.dataset.sheet); if (!def) return; const wi = Math.min(+fig.dataset.ws || 0, def.ws.length - 1);
        fig.innerHTML = `<div class="ks-sheet-bar">${icon('grid_on', 18)}<b class="truncate">${esc(def.name)}</b>${fig.dataset.linked ? '<span class="text-label-sm px-sm rounded-full bg-white border border-[#B6D4BC]">Linked</span>' : ''}<span class="fx"><i>fx</i><span data-fx>Select a cell</span></span></div>${gridHtml(def.ws[wi])}
          <div class="ks-sheet-tabs">${def.ws.map((w, i) => `<button type="button" data-ws-tab="${i}" class="${i === wi ? 'on' : ''}">${esc(w.name)}</button>`).join('')}</div>`;
      }
      const sheetHtml = (def, linked) => `<figure class="ks-sheet" contenteditable="false" tabindex="0" data-sheet="${def.id}" data-name="${esc(def.name)}" data-ws="0" ${linked ? 'data-linked="1"' : ''} aria-label="Spreadsheet ${esc(def.name)}"></figure>`;
      function sheetDialog() {
        if (!ctx.canEdit()) return;
        let pick = SHEETS[0].id;
        const list = (q) => SHEETS.filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase())).map((s) => `<li><label class="flex items-center gap-md px-sm py-xs rounded-sm cursor-pointer hover:bg-light-surface-subtle has-[:checked]:bg-light-primary-container"><input type="radio" name="shPick" value="${s.id}" ${s.id === pick ? 'checked' : ''} class="text-light-primary focus:ring-0">${icon('grid_on', 20, 'text-[#1E7B34]')}<span class="min-w-0"><span class="block text-body-md">${esc(s.name)}</span><span class="block text-body-sm text-light-on-surface-muted">${s.ws.length} ${s.ws.length === 1 ? 'worksheet' : 'worksheets'} · changed ${s.mod} · used in ${s.used} documents</span></span></label></li>`).join('') || '<li class="px-sm py-sm text-body-sm text-light-on-surface-muted">No spreadsheets match.</li>';
        const box = KS.dialog({
          title: 'Insert spreadsheet', confirm: 'Insert', size: 'max-w-lg',
          body: `<input id="shQ" type="search" placeholder="Search reusable spreadsheets" aria-label="Search spreadsheets" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0 mb-sm">
            <ul id="shList" class="max-h-52 overflow-y-auto rounded-sm border border-light-outline-subtle py-xs mb-md">${list('')}</ul>
            <fieldset><legend class="block text-label-md text-light-on-surface-variant mb-xs">Insert as</legend>
              <label class="flex items-start gap-sm py-0.5"><input type="radio" name="shAs" value="linked" checked class="mt-1 text-light-primary focus:ring-0"><span><span class="block text-body-md">Linked spreadsheet</span><span class="block text-body-sm text-light-on-surface-muted">Stays linked to the source. Changes to the spreadsheet reach every document that uses it.</span></span></label>
              <label class="flex items-start gap-sm py-0.5"><input type="radio" name="shAs" value="detached" class="mt-1 text-light-primary focus:ring-0"><span><span class="block text-body-md">Detached copy, as a table</span><span class="block text-body-sm text-light-on-surface-muted">A table you can edit here. It no longer follows the source.</span></span></label></fieldset>`,
          onConfirm: (b) => {
            const def = sheetDef(pick), linked = b.querySelector('input[name="shAs"]:checked').value === 'linked'; if (!def) return false;
            const tmp = document.createElement('div'); tmp.innerHTML = linked ? sheetHtml(def, true) : detachedTable(def, 0);
            const node = insertBlock(tmp.firstElementChild); if (!node) return false; if (linked) renderSheet(node);
            ctx.refresh({ panel: false }); touchEl(node); select(node); ctx.renderPanel();
          },
        });
        box.addEventListener('change', (e) => { if (e.target.name === 'shPick') pick = e.target.value; });
        box.querySelector('#shQ').addEventListener('input', (e) => { box.querySelector('#shList').innerHTML = list(e.target.value); });
      }
      const detachedTable = (def, wi) => { const ws = def.ws[wi]; return `<table style="width:100%" data-numbering="auto" data-caption="${esc(def.name)}"><tbody>${ws.rows.map((r, i) => `<tr>${r.map((c) => `<${i ? 'td' : 'th'}>${esc(cellText(c))}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</tbody></table>`; };
      function detachSheet(fig) {
        if (!editable(fig)) return; const def = sheetDef(fig.dataset.sheet), tmp = document.createElement('div'); tmp.innerHTML = detachedTable(def, +fig.dataset.ws || 0);
        const t = tmp.firstElementChild; fig.replaceWith(t); touchEl(t); ctx.refresh(); KS.toast('The spreadsheet is now a table in this item. It no longer follows the source.');
      }
      page.addEventListener('click', (e) => {
        const fig = e.target.closest('.ks-sheet'); if (!fig) return;
        const tab = e.target.closest('[data-ws-tab]');
        if (tab) { fig.dataset.ws = tab.dataset.wsTab; renderSheet(fig); if (editable(fig)) touchEl(fig); ctx.renderPanel(); }
        const c = e.target.closest('.c');
        if (c) { fig.querySelectorAll('.c.on').forEach((x) => x.classList.remove('on')); c.classList.add('on'); fig.querySelector('[data-fx]').textContent = c.dataset.f || c.textContent; }
        select(fig);
      });

      /* ---------- Horizontal rule ---------- */
      const hr = () => { if (!ctx.restore()) return; document.execCommand('insertHorizontalRule'); ctx.markDirty(); };

      /* ---------- Selection kinds and the Properties panel ---------- */
      function detect(el, sec) {
        const sh = el.closest('.ks-sheet'); if (sh) return { kind: 'sheet', el: sh, secId: sec.dataset.sec };
        const toc = el.closest('.ks-toc'); if (toc) return { kind: 'toc', el: toc, secId: sec.dataset.sec };
        const a = el.closest('a[data-link]'); if (a) return { kind: 'link', el: a, secId: sec.dataset.sec };
        const bx = el.closest('.ks-box'); if (bx) return { kind: 'box', el: bx, secId: sec.dataset.sec };
        return null;
      }
      const field = (id, label, input) => `<div class="mb-sm"><label for="${id}" class="block text-label-md text-light-on-surface-variant mb-xs">${label}</label>${input}</div>`;
      const inCls = 'w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0 disabled:bg-light-surface-subtle disabled:text-light-on-surface-muted';
      const optSel = (id, key, opts, val, dis) => `<select id="${id}" data-xi="${key}" ${dis} class="${inCls}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      const xbtn = (act, label, ic, kind = 'secondary', dis = '') => `<button type="button" data-x="${act}" ${dis} class="w-full inline-flex items-center justify-center gap-xs px-md py-xs rounded-sm text-label-md disabled:opacity-40 disabled:cursor-not-allowed ${kind === 'primary' ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-hover' : kind === 'danger' ? 'border border-light-error text-light-error hover:bg-light-error-container' : 'border border-light-outline text-light-on-surface hover:bg-light-surface-subtle'}">${icon(ic, 18)}${label}</button>`;
      const lockNote = (can, sec) => (can ? '' : `<p class="rounded-sm bg-light-info-container text-light-on-info-container p-sm text-body-sm mb-md">${ctx.lockedByOther(sec) ? `${esc(sec.dataset.lock)} is editing this content item.` : 'Choose Edit on this content item to change this.'}</p>`);

      function propsBody(s) {
        const el = s.el; if (!el || !el.isConnected) return null; const sec = secOf(el), can = ctx.isEditing(sec), dis = can ? '' : 'disabled';
        if (s.kind === 'box') {
          const d = el.dataset, name = el.querySelector('.ks-box-name').textContent, skips = (d.skips || '').split(',');
          return `${ctx.head('check_box_outline_blank', esc(name || 'Box'), `${TYPES[d.type]} box · ${esc(el.querySelector('.ks-box-num').textContent || 'no number')}`)}${lockNote(can, sec)}
            ${field('bxN', 'Name', `<input id="bxN" data-xi="box:name" type="text" value="${esc(name)}" ${dis} class="${inCls}">`)}
            ${field('bxP', 'Prefix', `<input id="bxP" data-xi="box:prefix" type="text" value="${esc(d.prefix || '')}" ${dis} class="${inCls}">`)}
            ${field('bxT', 'Type', optSel('bxT', 'box:type', Object.entries(TYPES), d.type, dis).replace(/<option value="(\w+)"/g, '<option value="$1"'))}
            ${field('bxM', 'Numbering', optSel('bxM', 'box:mode', [['auto', 'Auto'], ['manual', 'Manual'], ['none', 'None']], d.numMode || 'auto', dis))}
            ${(d.numMode || 'auto') === 'manual' ? field('bxMan', 'Number', `<input id="bxMan" data-xi="box:manual" type="text" value="${esc(d.manual || '')}" ${dis} class="${inCls}">`) : ''}
            <fieldset class="mb-md"><legend class="block text-label-md text-light-on-surface-variant mb-xs">Do not number these inside the box</legend><div class="grid grid-cols-2 gap-x-md">${SKIPS.map(([k, l]) => `<label class="flex items-center gap-xs text-body-sm py-0.5"><input type="checkbox" data-xi="box:skip" value="${k}" ${skips.includes(k) ? 'checked' : ''} ${dis} class="rounded-sm text-light-primary focus:ring-0">${l}</label>`).join('')}</div></fieldset>
            <div class="flex flex-col gap-sm">${xbtn('box-remove', 'Remove box, keep text', 'layers_clear', 'secondary', dis)}</div>`;
        }
        if (s.kind === 'link') {
          const d = el.dataset, t = LINK_TYPES.find((x) => x[0] === d.link) || LINK_TYPES[0];
          return `${ctx.head(t[2], esc(el.textContent), t[1])}${lockNote(can, sec)}
            <dl class="mb-md">${ctx.kv('Type', t[1])}${ctx.kv(d.link === 'internal' ? 'Goes to' : 'Address', esc(d.link === 'email' ? d.ref.replace(/^mailto:/, '') : d.ref))}</dl>
            <div class="flex flex-col gap-sm">${xbtn('link-open', d.link === 'internal' ? 'Go to the link target' : 'Open link', 'open_in_new')}${xbtn('link-edit', 'Update link…', 'edit', 'secondary', dis)}${xbtn('link-remove', 'Remove link, keep text', 'link_off', 'secondary', dis)}</div>`;
        }
        if (s.kind === 'toc') {
          const d = el.dataset;
          return `${ctx.head('toc', 'Table of contents', `${el.querySelectorAll('li').length} entries · updates itself`)}${lockNote(can, sec)}
            ${field('tcL', 'List', optSel('tcL', 'toc:level', [['document', 'Whole document'], ['section', 'This section only']], d.level, dis))}
            <fieldset class="mb-sm"><legend class="block text-label-md text-light-on-surface-variant mb-xs">Include</legend>
              ${[['forward', 'From this point forward'], ['all', 'Everything in the list']].map(([v, l]) => `<label class="flex items-center gap-sm text-body-md py-0.5"><input type="radio" name="tcI" data-xi="toc:inclusion" value="${v}" ${d.inclusion === v ? 'checked' : ''} ${dis} class="text-light-primary focus:ring-0">${l}</label>`).join('')}</fieldset>
            ${field('tcS', 'Style', optSel('tcS', 'toc:style', TOC_STYLES, d.style, dis))}
            ${field('tcT', 'Title', `<input id="tcT" data-xi="toc:title" type="text" value="${esc(d.title || '')}" placeholder="${d.level === 'document' ? 'Contents' : 'Section name'}" ${dis} class="${inCls}">`)}
            <p class="text-body-sm text-light-on-surface-muted mb-md">The list follows your section titles. Rename a section and the contents update.</p>
            <div class="flex flex-col gap-sm">${xbtn('toc-remove', 'Remove table of contents', 'delete_outline', 'danger', dis)}</div>`;
        }
        if (s.kind === 'sheet') {
          const def = sheetDef(el.dataset.sheet), wi = +el.dataset.ws || 0;
          return `${ctx.head('grid_on', esc(def.name), el.dataset.linked ? 'Linked spreadsheet' : 'Spreadsheet')}${lockNote(can, sec)}
            <dl class="mb-md">${ctx.kv('Source', `<span class="font-mono text-mono-sm">${def.id}</span>`)}${ctx.kv('Last changed', def.mod)}${ctx.kv('Used in', `${def.used} documents`)}${ctx.kv('Worksheets', def.ws.length)}</dl>
            ${field('shW', 'Worksheet shown', optSel('shW', 'sheet:ws', def.ws.map((w, i) => [String(i), w.name]), String(wi), ''))}
            <p class="text-body-sm text-light-on-surface-muted mb-md">Click a cell to see its value or formula. The data comes from the source spreadsheet and cannot be typed over here.</p>
            <div class="flex flex-col gap-sm">${xbtn('sheet-open', 'Open spreadsheet', 'open_in_new')}${xbtn('sheet-detach', 'Detach as a table', 'table_chart', 'secondary', dis)}${xbtn('sheet-remove', 'Remove spreadsheet', 'delete_outline', 'danger', dis)}</div>`;
        }
        return null;
      }

      /* Edits made in the Properties panel */
      const panel = $('panel');
      function onField(e) {
        const f = e.target.closest('[data-xi]'); if (!f) return; const [kind, key] = f.dataset.xi.split(':'), el = S.sel.el; if (kind === 'form' || !el || !el.isConnected) return;
        const sec = secOf(el); if (!sec || !ctx.isEditing(sec)) return; let rerender = false;
        if (kind === 'box') {
          if (key === 'name') el.querySelector('.ks-box-name').textContent = f.value;
          else if (key === 'prefix') el.dataset.prefix = f.value;
          else if (key === 'manual') el.dataset.manual = f.value;
          else if (key === 'type') { el.classList.remove(...Object.keys(TYPES)); el.classList.add(f.value); el.dataset.type = f.value; rerender = true; }
          else if (key === 'mode') { el.dataset.numMode = f.value; rerender = true; }
          else if (key === 'skip') el.dataset.skips = [...panel.querySelectorAll('[data-xi="box:skip"]:checked')].map((c) => c.value).join(',');
          renumberBoxes();
        } else if (kind === 'toc') { el.dataset[key] = f.value; renderToc(el); rerender = key === 'level'; }
        else if (kind === 'sheet') { el.dataset.ws = f.value; renderSheet(el); }
        ctx.touch(sec);
        if (rerender || (kind === 'box' && key === 'type')) ctx.renderPanel();
      }
      panel.addEventListener('input', (e) => { if (e.target.matches('input[type="text"], input:not([type])')) onField(e); });
      panel.addEventListener('change', (e) => { if (!e.target.matches('input[type="text"]')) onField(e); });
      panel.addEventListener('click', (e) => {
        const b = e.target.closest('[data-x]'); if (!b || b.disabled) return; const el = S.sel.el, a = b.dataset.x;
        if (a === 'box-remove') removeBox(el);
        else if (a === 'link-open') openLink(el); else if (a === 'link-edit') linkDialog(el); else if (a === 'link-remove') removeLink(el);
        else if (a === 'toc-remove') { const sec = secOf(el); el.remove(); ctx.touch(sec); ctx.setSel({ kind: 'section', id: sec.dataset.sec, secId: sec.dataset.sec }); ctx.refresh(); }
        else if (a === 'sheet-open') KS.toast(`Opens ${sheetDef(el.dataset.sheet).name} in the spreadsheet editor in a new tab.`);
        else if (a === 'sheet-detach') detachSheet(el);
        else if (a === 'sheet-remove') { const sec = secOf(el); if (!editable(el)) return; el.remove(); ctx.touch(sec); ctx.setSel({ kind: 'section', id: sec.dataset.sec, secId: sec.dataset.sec }); ctx.refresh(); }
      });

      /* ---------- Translations ---------- */
      const scopeItem = () => (S.sel.kind === 'document' ? null : ctx.secEl(S.sel.secId || S.sel.id));
      function translationsBody() {
        const item = scopeItem(), all = [...page.querySelectorAll('.ks-sec')], tr = S.ext.transl;
        const itemState = (t, sec) => { const v = t.items[sec.dataset.sec]; return !v ? ['Not translated', 'neutral'] : v === sec.dataset.ver ? [`Up to date (v${v})`, 'success'] : [`Source changed (v${v} → v${sec.dataset.ver})`, 'warning']; };
        const card = (t) => {
          const upTo = all.filter((s) => t.items[s.dataset.sec] === s.dataset.ver).length, stale = all.filter((s) => t.items[s.dataset.sec] && t.items[s.dataset.sec] !== s.dataset.ver).length;
          const st = item ? itemState(t, item) : null;
          return `<li class="rounded-md border border-light-outline-subtle p-sm"><div class="flex items-start justify-between gap-sm"><button type="button" data-x="tr-open" data-id="${t.id}" class="text-left text-body-md text-light-primary hover:underline break-words min-w-0">${esc(t.name)}</button>${chip(t.cat, 'neutral')}</div>
            <p class="text-body-sm text-light-on-surface-variant mt-xs">${esc(t.lang)} (${esc(t.locale)}) · ${esc(t.state)} · created ${esc(t.created)}</p>
            ${st ? `<p class="mt-xs text-body-sm flex items-center gap-xs"><span class="text-light-on-surface-variant truncate">${esc(item.dataset.title)}:</span>${chip(st[0], st[1])}</p>`
              : `<p class="mt-xs text-body-sm text-light-on-surface-variant">${upTo} of ${all.length} items up to date${stale ? `, <b class="text-light-on-warning-container">${stale} with a changed source</b>` : ''}</p>`}</li>`;
        };
        return `${ctx.head('translate', 'Translations', item ? esc(item.dataset.title) : esc(ctx.DOC.name))}
          <dl class="mb-md">${ctx.kv('Language of this document', 'English (en)')}${ctx.kv('Role', 'Primary')}</dl>
          <div class="flex items-center justify-between mb-xs"><h4 class="text-label-lg">Translated copies (${tr.length})</h4></div>
          <ul class="flex flex-col gap-sm mb-md">${tr.map(card).join('') || '<li class="text-body-sm text-light-on-surface-muted">No translations yet.</li>'}</ul>
          ${xbtn('tr-new', 'Create new translation…', 'add', 'primary')}
          <p class="mt-md text-body-sm text-light-on-surface-muted">A translation is a separate document linked to this one. When a source item is saved as a new version, its translated copies show Source changed until they are updated.</p>`;
      }
      function translationDialog() {
        let edited = false;
        const box = KS.dialog({
          title: 'Create new translation', confirm: 'Create translation', size: 'max-w-lg',
          body: `<div class="flex flex-col gap-md">
            <div><label for="trName" class="block text-label-md text-light-on-surface-variant mb-xs">Name</label><input id="trName" type="text" value="${esc(ctx.DOC.name)}" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0"></div>
            <div><label for="trLang" class="block text-label-md text-light-on-surface-variant mb-xs">Language</label><input id="trLang" list="trLangs" placeholder="Select a language" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0"><datalist id="trLangs">${LANGUAGES.map((l) => `<option value="${esc(l)}">`).join('')}</datalist></div>
            <fieldset><legend class="block text-label-md text-light-on-surface-variant mb-xs">Use</legend>
              <label class="flex items-center gap-sm text-body-md py-0.5"><input type="radio" name="trUse" value="master" checked class="text-light-primary focus:ring-0">The master’s content only</label>
              <label class="flex items-center gap-sm text-body-md py-0.5"><input type="radio" name="trUse" value="translated" class="text-light-primary focus:ring-0">Translated versions where they exist</label></fieldset>
            <fieldset><legend class="block text-label-md text-light-on-surface-variant mb-xs">Insert contents as</legend>
              <label class="flex items-center gap-sm text-body-md py-0.5"><input type="radio" name="trAs" value="reusable" checked class="text-light-primary focus:ring-0">Reusable content</label>
              <label class="flex items-center gap-sm text-body-md py-0.5"><input type="radio" name="trAs" value="copy" class="text-light-primary focus:ring-0">Copies of the originals</label></fieldset>
            <p class="text-body-sm text-light-error min-h-[1.25rem]" id="trErr" role="alert"></p></div>`,
          onConfirm: (b) => {
            const name = b.querySelector('#trName').value.trim(), lang = b.querySelector('#trLang').value.trim();
            if (!name) { b.querySelector('#trErr').textContent = '* Name cannot be empty. Enter a name.'; return false; }
            if (!LANGUAGES.includes(lang)) { b.querySelector('#trErr').textContent = '* Choose a language from the list.'; return false; }
            S.ext.transl.push({ id: uid('t'), name, lang, locale: lang.slice(0, 2).toLowerCase(), cat: 'Replica', state: 'New', created: '4 Dec 2026', items: {} });
            KS.toast(`Translation created: ${name}. It opens in a new tab.`); ctx.renderPanel(); ctx.renderRail();
          },
        });
        box.querySelector('#trName').addEventListener('input', () => { edited = true; });
        box.querySelector('#trLang').addEventListener('change', (e) => { if (!edited && LANGUAGES.includes(e.target.value)) box.querySelector('#trName').value = `${ctx.DOC.name} (${e.target.value})`; });
      }

      /* ---------- Forms ---------- */
      const formKey = () => (S.sel.kind === 'document' || !scopeItem() ? 'doc' : scopeItem().dataset.sec);
      const attachedTo = (k) => S.ext.attached[k] || (S.ext.attached[k] = k === 'doc' ? [] : [2188149]);
      function qHtml(f, q, key) {
        const id = `${f.id}-${q.id}`, ans = (S.ext.answers[key + ':' + f.id] || {})[q.id], v = ans == null ? '' : ans, lab = `${esc(q.label)}${q.req ? ' <span class="text-light-error" aria-hidden="true">*</span>' : ''}`;
        const dat = `data-xi="form:${f.id}:${q.id}"`;
        if (q.type === 'CHECKBOX') return `<label class="flex items-center gap-sm text-body-md py-xs"><input type="checkbox" ${dat} ${v ? 'checked' : ''} class="rounded-sm text-light-primary focus:ring-0">${lab}</label>`;
        if (q.type === 'RADIO') return `<fieldset class="mb-sm"><legend class="block text-label-md text-light-on-surface-variant mb-xs">${lab}</legend>${q.opts.map((o) => `<label class="flex items-center gap-sm text-body-md py-0.5"><input type="radio" name="${id}" value="${esc(o)}" ${dat} ${v === o ? 'checked' : ''} class="text-light-primary focus:ring-0">${esc(o)}</label>`).join('')}</fieldset>`;
        const ctl = q.type === 'TEXTAREA' ? `<textarea id="${id}" ${dat} rows="3" class="${inCls}">${esc(v)}</textarea>`
          : q.type === 'SELECT' ? `<select id="${id}" ${dat} class="${inCls}"><option value="">Select…</option>${q.opts.map((o) => `<option ${v === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`
          : `<input id="${id}" ${dat} type="${{ DATE: 'date', NUMBER: 'number', COLOUR: 'color' }[q.type] || 'text'}" value="${esc(v || (q.type === 'COLOUR' ? '#3560c1' : ''))}" ${q.max ? `maxlength="${q.max}"` : ''} class="${inCls}">`;
        return field(id, lab, ctl);
      }
      function formsBody() {
        const key = formKey(), item = key === 'doc' ? null : scopeItem(), list = attachedTo(key).map((id) => FORMS.find((f) => f.id === id)).filter(Boolean);
        const open = S.ext.formOpen, stamp = (f) => S.ext.saved[key + ':' + f.id];
        return `${ctx.head('dynamic_form', 'Forms', item ? esc(item.dataset.title) : esc(ctx.DOC.name))}
          <p class="text-body-sm text-light-on-surface-variant mb-md">Forms hold information about the ${item ? 'content item' : 'document'}, such as dates and publishing requests. Answers are saved separately from the content, so you do not need to lock anything. Each save is recorded with your name.</p>
          <ul class="flex flex-col gap-sm mb-md">${list.map((f) => `<li class="rounded-md border border-light-outline-subtle">
            <button type="button" data-x="form-open" data-id="${f.id}" aria-expanded="${open === f.id}" class="w-full flex items-center gap-sm px-sm py-sm text-left hover:bg-light-surface-subtle rounded-md">${icon(open === f.id ? 'expand_more' : 'chevron_right', 18)}<span class="flex-1 min-w-0 truncate text-body-md font-semibold">${esc(f.name)}</span>${stamp(f) ? chip('Saved', 'success') : ''}</button>
            ${open === f.id ? `<div class="px-md pb-md">${f.pages.map((pg) => `<p class="text-label-md text-light-on-surface-muted uppercase tracking-wider mb-xs mt-xs">${esc(pg.label)}</p>${pg.qs.map((q) => qHtml(f, q, key)).join('')}`).join('')}
              <p class="text-body-sm text-light-error min-h-[1.25rem]" id="fmErr" role="alert"></p>
              <div class="grid grid-cols-2 gap-sm">${xbtn('form-reset', 'Clear', 'restart_alt')}${xbtn('form-save', 'Save form', 'save', 'primary')}</div>
              ${stamp(f) ? `<p class="mt-sm text-body-sm text-light-on-surface-muted">Saved by ${esc(stamp(f).by)}, ${esc(stamp(f).when)}</p>` : ''}</div>` : ''}</li>`).join('') || '<li class="text-body-sm text-light-on-surface-muted">No forms are attached.</li>'}</ul>
          ${xbtn('form-attach', 'Attach a form…', 'add')}`;
      }
      function formDialog() {
        const key = formKey(), have = attachedTo(key);
        KS.dialog({
          title: 'Attach a form', confirm: 'Attach', size: 'max-w-md',
          body: `<p class="text-body-sm text-light-on-surface-variant mb-md">Choose a metadata form from the content library.</p><ul class="flex flex-col gap-xs">${FORMS.filter((f) => !have.includes(f.id)).map((f, i) => `<li><label class="flex items-center gap-sm px-sm py-xs rounded-sm cursor-pointer hover:bg-light-surface-subtle has-[:checked]:bg-light-primary-container"><input type="radio" name="fmPick" value="${f.id}" ${i === 0 ? 'checked' : ''} class="text-light-primary focus:ring-0">${icon('dynamic_form', 18, 'text-light-on-surface-variant')}${esc(f.name)}</label></li>`).join('') || '<li class="text-body-sm text-light-on-surface-muted">Every form is already attached.</li>'}</ul>`,
          onConfirm: (b) => { const p = b.querySelector('input[name="fmPick"]:checked'); if (!p) return; have.push(+p.value); S.ext.formOpen = +p.value; ctx.renderPanel(); },
        });
      }
      const keepAnswer = (e) => {
        const f = e.target.closest('[data-xi^="form:"]'); if (!f) return; const [, fid, qid] = f.dataset.xi.split(':'), k = formKey() + ':' + fid;
        (S.ext.answers[k] = S.ext.answers[k] || {})[qid] = f.type === 'checkbox' ? f.checked : f.value;
      };
      panel.addEventListener('input', keepAnswer); panel.addEventListener('change', keepAnswer);
      panel.addEventListener('click', (e) => {
        const b = e.target.closest('[data-x]'); if (!b || b.disabled) return; const a = b.dataset.x;
        if (a === 'tr-new') translationDialog();
        else if (a === 'tr-open') KS.toast(`Opens ${S.ext.transl.find((t) => t.id === b.dataset.id).name} in a new tab.`);
        else if (a === 'form-open') { S.ext.formOpen = S.ext.formOpen === +b.dataset.id ? null : +b.dataset.id; ctx.renderPanel(); }
        else if (a === 'form-attach') formDialog();
        else if (a === 'form-reset') { delete S.ext.answers[formKey() + ':' + S.ext.formOpen]; ctx.renderPanel(); }
        else if (a === 'form-save') {
          const f = FORMS.find((x) => x.id === S.ext.formOpen), k = formKey() + ':' + f.id, ans = S.ext.answers[k] || {};
          const miss = f.pages.flatMap((p) => p.qs).filter((q) => q.req && !ans[q.id]);
          if (miss.length) { panel.querySelector('#fmErr').textContent = `Answer ${miss.map((q) => q.label).join(', ')} before saving.`; return; }
          S.ext.saved[k] = { by: ME, when: '4 Dec 2026, ' + new Date().toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase() };
          KS.toast(`${f.name} saved. Recorded as ${ME}.`); ctx.renderPanel();
        }
      });

      /* ---------- Back to the item being edited ---------- */
      const back = document.createElement('button'); back.type = 'button'; back.id = 'backToEdit'; back.setAttribute('aria-live', 'polite');
      $('canvas').parentElement.style.position = 'relative'; $('canvas').parentElement.appendChild(back);
      function currentEdit() {
        const mine = ctx.editingSecs(); if (!mine.length) return null;
        return (S.lastRange && elOf(S.lastRange.commonAncestorContainer).closest('.ks-sec.editing')) || mine[0];
      }
      function focusEditing() {
        const sec = currentEdit(); if (!sec) return KS.toast('You are not editing anything. Choose Edit on a content item.');
        sec.scrollIntoView({ block: 'center', behavior: 'smooth' }); sec.classList.add('ks-flash'); setTimeout(() => sec.classList.remove('ks-flash'), 1400);
        const body = ctx.bodyOf(sec); if (!body) return;
        setTimeout(() => {
          body.focus({ preventScroll: true });
          const sel = window.getSelection(), inSec = S.lastRange && body.contains(S.lastRange.commonAncestorContainer);
          const r = inSec ? S.lastRange : (() => { const x = document.createRange(); x.selectNodeContents(body); x.collapse(false); return x; })();
          sel.removeAllRanges(); sel.addRange(r);
        }, 350);
      }
      function updateBack() {
        const sec = currentEdit(), cv = $('canvas');
        if (!sec) { back.classList.remove('on'); return; }
        const r = sec.getBoundingClientRect(), c = cv.getBoundingClientRect(), seen = Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top);
        if (seen >= Math.min(90, r.height)) { back.classList.remove('on'); return; }
        const above = r.bottom <= c.top + 90, par = cv.parentElement;
        back.innerHTML = `${icon(above ? 'arrow_upward' : 'arrow_downward', 16)}Back to editing ${esc(sec.dataset.title)}`;
        back.style.top = above ? cv.offsetTop + 12 + 'px' : 'auto'; back.style.bottom = above ? 'auto' : par.clientHeight - (cv.offsetTop + cv.offsetHeight) + 12 + 'px';
        back.classList.add('on');
      }
      back.addEventListener('click', focusEditing);
      $('canvas').addEventListener('scroll', updateBack, { passive: true });
      window.addEventListener('resize', updateBack);
      document.addEventListener('click', (e) => {
        if (e.target.closest('[data-x-focus]')) focusEditing();
        const sv = e.target.closest('[data-x-save]'); if (sv) { const s = currentEdit(); if (s) ctx.saveItem(s.dataset.sec); }
        const ds = e.target.closest('[data-x-discard]'); if (ds) { const s = currentEdit(); if (s) ctx.discardItem(s.dataset.sec); }
      });
      /* The right-hand end of the toolbar: find my place, save, discard. Same place every time. */
      function ribbonRight() {
        const s = currentEdit(); if (!s) return '';
        const b = 'inline-flex items-center gap-xs px-sm py-xs rounded-sm text-label-md border';
        return `<button type="button" data-x-focus title="Scroll to the item you are editing" aria-label="Scroll to the item you are editing" class="w-8 h-8 inline-flex items-center justify-center rounded-sm text-light-on-warning-container hover:bg-light-warning-container">${icon('my_location', 20)}</button>
          <button type="button" data-x-discard class="${b} border-light-outline text-light-on-surface hover:bg-light-surface-subtle">${icon('close', 16)}Discard</button>
          <button type="button" data-x-save class="${b} border-light-primary bg-light-primary text-light-on-primary hover:bg-light-primary-hover">${icon('save', 16)}Save…</button>`;
      }

      /* ---------- Insert menu ---------- */
      const insert = (a) => ({ link: () => linkDialog(), toc: tocDialog, box: boxDialog, symbol: symbolDialog, sheet: sheetDialog, bookmark: bookmarkDialog, hr }[a] || (() => {}))();

      /* Sample content so the new objects can be seen straight away */
      function seed() {
        const about = ctx.bodyOf(ctx.secEl('about')), comm = ctx.bodyOf(ctx.secEl('comm')), fee = ctx.bodyOf(ctx.secEl('feetbl'));
        const feeSec = ctx.secEl('feetbl'), tmp = document.createElement('div');
        tmp.innerHTML = tocHtml({ level: 'document', inclusion: 'all', style: 'default', title: '' }) + `<p>Read about <a href="#" data-link="internal" data-ref="Fee schedule (linked table)" data-target="sec-feetbl" title="Fee schedule (linked table)">our fees</a>, see the <a href="#" data-link="content" data-ref="Product Disclosure Statement 2026.pdf" title="Product Disclosure Statement 2026.pdf">Product Disclosure Statement</a> or visit <a href="#" data-link="web" data-ref="https://www.myorg.example/funds" title="https://www.myorg.example/funds">our funds page</a>.</p>`;
        while (tmp.firstChild) about.appendChild(tmp.firstChild);
        tmp.innerHTML = boxHtml({ name: 'Important information', type: 'statement', mode: 'auto' }, '<p>This commentary is general information only and does not take your objectives or needs into account. © MyOrg 2026.</p>');
        comm.appendChild(tmp.firstElementChild);
        tmp.innerHTML = sheetHtml(sheetDef('2749301'), true); fee.appendChild(tmp.firstElementChild); renderSheet(fee.querySelector('.ks-sheet'));
        renderTocs(); renumberBoxes(); feeSec.id = 'sec-feetbl';
      }
      const afterRefresh = () => { renderTocs(); renumberBoxes(); updateBack(); };

      return { detect, propsBody, translationsBody, formsBody, insert, seed, afterRefresh, updateBack, focusEditing, ribbonRight, renderTocs, renumberBoxes, closePop };
    },
  };
}(window));
