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
  /* Form fields: the inputs a reader fills in on a published page. This is the Keystone Form Fields form. */
  const FF = [
    { id: 'text', type: 'text', name: 'Short text', icon: 'short_text', note: 'One line of text', cfg: {} },
    { id: 'textarea', type: 'textarea', name: 'Long text', icon: 'notes', note: 'Several lines of text', cfg: { rows: '4' } },
    { id: 'number', type: 'number', name: 'Number', icon: 'tag', note: 'A number', cfg: {} },
    { id: 'date', type: 'date', name: 'Date', icon: 'calendar_today', note: 'A date picker', cfg: {} },
    { id: 'risk', type: 'radio', name: 'Risk rating', icon: 'radio_button_checked', note: 'Choose one: radio buttons', cfg: { opts: ['Low', 'Medium', 'High'], layout: 'inline' } },
    { id: 'select', type: 'select', name: 'Dropdown', icon: 'arrow_drop_down_circle', note: 'Choose one from a list', cfg: { opts: ['Option 1', 'Option 2', 'Option 3'], placeholder: 'Select\u2026' } },
    { id: 'checkbox', type: 'checkbox', name: 'Checkbox', icon: 'check_box', note: 'Yes or no', cfg: {} },
    { id: 'colour', type: 'colour', name: 'Brand colour', icon: 'palette', note: 'Choose a colour', cfg: { def: '#3560c1' } },
  ];
  const FF_TYPE = { text: 'Short text', textarea: 'Long text', number: 'Number', date: 'Date', radio: 'Single choice', select: 'Dropdown', checkbox: 'Checkbox', colour: 'Colour' };
  const ffCfg = (el) => { try { return JSON.parse(el.dataset.cfg || '{}'); } catch (e) { return {}; } };
  function ffRender(el) {
    const c = ffCfg(el), t = el.dataset.ff, a = (k, v) => (v === undefined || v === '' || v === null ? '' : ` ${k}="${esc(v)}"`), ro = c.readonly ? ' readonly' : '', nm = 'ff_' + (c.name || 'field');
    const req = c.required ? '<span class="req" aria-hidden="true"> *</span>' : '';
    const label = `<span class="ks-ff-label">${esc(c.label || 'Untitled field')}${req}</span>`;
    const opts = c.opts || [];
    let ctl = '';
    if (t === 'text') ctl = `<input type="text" tabindex="-1"${ro}${a('placeholder', c.placeholder)}${a('value', c.def)}${a('maxlength', c.maxlen)}>`;
    else if (t === 'textarea') ctl = `<textarea tabindex="-1" rows="${esc(c.rows || 4)}"${ro}${a('placeholder', c.placeholder)}${a('maxlength', c.maxlen)}>${esc(c.def || '')}</textarea>`;
    else if (t === 'number') ctl = `<input type="number" tabindex="-1"${ro}${a('placeholder', c.placeholder)}${a('value', c.def)}${a('min', c.min)}${a('max', c.max)}${a('step', c.step)}>`;
    else if (t === 'date') ctl = `<input type="date" tabindex="-1"${ro}${a('value', c.def)}${a('min', c.min)}${a('max', c.max)}>`;
    else if (t === 'radio') ctl = `<div class="ks-ff-opts ${c.layout === 'inline' ? 'inline' : ''}" role="radiogroup">${opts.map((o) => `<label class="ks-ff-opt"><input type="radio" tabindex="-1" name="${nm}" ${c.def === o ? 'checked' : ''}>${esc(o)}</label>`).join('') || '<span class="ks-ff-help">Add options in Properties.</span>'}</div>`;
    else if (t === 'select') ctl = `<select tabindex="-1"><option>${esc(c.placeholder || 'Select\u2026')}</option>${opts.map((o) => `<option ${c.def === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    else if (t === 'checkbox') ctl = `<label class="ks-ff-opt"><input type="checkbox" tabindex="-1" ${c.def ? 'checked' : ''}>${esc(c.label || 'Untitled field')}${req}</label>`;
    else if (t === 'colour') ctl = `<input type="color" tabindex="-1" value="${esc(c.def || '#3560c1')}">`;
    el.setAttribute('role', 'group'); el.setAttribute('aria-label', `Form field: ${c.label || 'Untitled field'}`); el.dataset.width = c.width || 'full';
    el.innerHTML = `${t === 'checkbox' ? '' : label}${ctl}${c.help ? `<span class="ks-ff-help">${esc(c.help)}</span>` : ''}`;
  }

  const CSS = `
    .ks-box { --bx:#6B7280; --bg:#F8F9FA; position:relative; border:1px solid var(--bx); border-left-width:4px; background:var(--bg); border-radius:6px; padding:10px 14px 2px; margin:14px 0; }
    .ks-box.policy { --bx:#3560C1; --bg:#F3F7FD; } .ks-box.statement { --bx:#0E8A7D; --bg:#F1FAF8; } .ks-box.issue { --bx:#C0392B; --bg:#FDF4F2; }
    .ks-box.option { --bx:#2E7D32; --bg:#F3FAF3; } .ks-box.question { --bx:#7B3FB5; --bg:#F8F3FC; } .ks-box.site { --bx:#B7791F; --bg:#FFF9EC; }
    .ks-box::before { content:attr(data-label); position:absolute; top:-9px; right:10px; font:600 10px/16px Roboto, sans-serif; letter-spacing:.06em; text-transform:uppercase; color:#fff; background:var(--bx); padding:0 7px; border-radius:999px; }
    .ks-box-title { display:flex; gap:8px; align-items:baseline; margin:0 0 6px !important; font-weight:700; font-size:15px; }
    .ks-box-num { color:var(--bx); font-variant-numeric:tabular-nums; white-space:nowrap; user-select:none; } .ks-box-num:empty { display:none; }
    .ks-box-name:empty::before { content:'Box title'; color:#9CA3AF; font-weight:400; }
    .ks-ff { display:block; margin:12px 0; padding:8px 10px; border:1px dashed #B8C2D3; border-radius:6px; background:#FBFCFE; user-select:none; cursor:pointer; }
    .ks-ff * { pointer-events:none; } .ks-ff[data-width="half"] { max-width:50%; } .ks-ff[data-width="third"] { max-width:33%; }
    .ks-ff-label { display:block; font-weight:600; font-size:13px; margin-bottom:4px; color:#2B3240; } .ks-ff .req { color:#C0392B; }
    .ks-ff input[type=text], .ks-ff input[type=number], .ks-ff input[type=date], .ks-ff textarea, .ks-ff select { width:100%; box-sizing:border-box; border:1px solid #BCC3CE; border-radius:4px; padding:5px 8px; font:inherit; font-size:14px; background:#fff; }
    .ks-ff input[type=color] { width:56px; height:30px; padding:0; border:1px solid #BCC3CE; border-radius:4px; background:#fff; }
    .ks-ff-help { display:block; font-size:12px; color:#6B7280; margin-top:4px; }
    .ks-ff-opts { display:flex; flex-direction:column; gap:2px; } .ks-ff-opts.inline { flex-direction:row; flex-wrap:wrap; gap:4px 16px; }
    .ks-ff-opt { display:flex; align-items:center; gap:6px; font-size:14px; }
    .ks-ff.selected { box-shadow:0 0 0 2px #3560C1; border-style:solid; }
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
    SHEETS, TYPES, FF,
    create(ctx) {
      const { page, S, $, ME, elOf } = ctx;
      /* An edition of the editor can switch features off, for example ctx.off = ['forms', 'translations'] */
      const off = new Set(ctx.off || []);
      S.ext = {
        fq: '',
        transl: off.has('translations') ? [] : [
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
        const SHEET_FOLDERS = ['\\Root\\Product disclosure\\', '\\Root\\00. CAB Demo\\', '\\Root\\Governance\\'];
        const box = KS.dialog({
          title: 'Insert spreadsheet', confirm: 'Insert', size: 'max-w-3xl',
          body: `<div id="shPicker" class="mb-md"></div>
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
        KS.mountItemPicker(box.querySelector('#shPicker'), {
          items: SHEETS.map((s, idx) => ({ id: s.id, name: s.name, folder: SHEET_FOLDERS[idx % SHEET_FOLDERS.length], icon: 'grid_on', sub: `${s.ws.length} ${s.ws.length === 1 ? 'worksheet' : 'worksheets'} · changed ${s.mod}`, meta: `Used in ${s.used} docs` })),
          selectedId: pick,
          onlyPopulatedFolders: true,
          height: '220px',
          label: 'Reusable spreadsheets',
          placeholder: 'Search spreadsheets by name or folder…',
          onSelect: (it) => { pick = it.id; },
        });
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
        const ff = !off.has('forms') && el.closest('.ks-ff'); if (ff) return { kind: 'formfield', el: ff, secId: sec.dataset.sec };
        return null;
      }
      const field = (id, label, input) => `<div class="mb-sm"><label for="${id}" class="block text-label-md text-light-on-surface-variant mb-xs">${label}</label>${input}</div>`;
      const inCls = 'w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0 disabled:bg-light-surface-subtle disabled:text-light-on-surface-muted';
      const optSel = (id, key, opts, val, dis) => `<select id="${id}" data-xi="${key}" ${dis} class="${inCls}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      const xbtn = (act, label, ic, kind = 'secondary', dis = '') => `<button type="button" data-x="${act}" ${dis} class="w-full inline-flex items-center justify-center gap-xs px-md py-xs rounded-sm text-label-md disabled:opacity-40 disabled:cursor-not-allowed ${kind === 'primary' ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-hover' : kind === 'danger' ? 'border border-light-error text-light-error hover:bg-light-error-container' : 'border border-light-outline text-light-on-surface hover:bg-light-surface-subtle'}">${icon(ic, 18)}${label}</button>`;
      const lockNote = (can, sec) => (can ? '' : `<p class="rounded-sm bg-light-info-container text-light-on-info-container p-sm text-body-sm mb-md">${ctx.lockedByOther(sec) ? `${esc(sec.dataset.lock)} is editing this content item.` : 'Choose Edit on this content item to change this.'}</p>`);

      const SNODE_TYPES = [
        ['', 'Standard'],
        ['zone', 'Zone'],
        ['hide-full', 'Hide full section'],
        ['hide-title', 'Hide Title'],
        ['read-only', 'Read-Only'],
      ];

      function propsBody(s) {
        const el = s.el; if (!el || !el.isConnected) return null;
        if (s.kind === 'snode') {
          const d = el.dataset, title = d.title || el.querySelector('.t')?.textContent || 'Section';
          const level = d.level || '1', num = el.querySelector('.n')?.textContent || '—';
          const typeVal = d.snodeType || '';
          return `${ctx.head('segment', esc(title), level === '1' ? 'Section / Region' : 'Section')}
            <dl class="mb-md">${ctx.kv('Level', `Level ${esc(level)}`)}${ctx.kv('Number', esc(num))}</dl>
            ${field('snType', 'Type', optSel('snType', 'snode:type', SNODE_TYPES, typeVal, ''))}
            <p class="text-body-sm text-light-on-surface-muted mb-md">Controls how this section or region behaves in the editor and published output.</p>`;
        }
        const sec = secOf(el), can = ctx.isEditing(sec), dis = can ? '' : 'disabled';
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
        if (s.kind === 'formfield') {
          const c = ffCfg(el), t = el.dataset.ff, K = (k) => `data-xi="ff:${k}"`;
          const txt = (id, k, label, v, ph = '') => field(id, label, `<input id="${id}" ${K(k)} type="text" value="${esc(v || '')}" placeholder="${esc(ph)}" ${dis} class="${inCls}">`);
          const num = (id, k, label, v, extra = '') => field(id, label, `<input id="${id}" ${K(k)} type="number" value="${esc(v == null ? '' : v)}" ${extra} ${dis} class="${inCls}">`);
          const dat = (id, k, label, v) => field(id, label, `<input id="${id}" ${K(k)} type="date" value="${esc(v || '')}" ${dis} class="${inCls}">`);
          const chk = (k, label, v, hint = '') => `<label class="flex items-start gap-sm text-body-md py-0.5"><input type="checkbox" ${K(k)} ${v ? 'checked' : ''} ${dis} class="mt-1 rounded-sm text-light-primary focus:ring-0"><span>${label}${hint ? `<span class="block text-body-sm text-light-on-surface-muted">${hint}</span>` : ''}</span></label>`;
          const dupe = ffIn().filter((x) => x !== el && ffCfg(x).name === c.name).length > 0;
          let more = '';
          if (t === 'text') more = `${txt('ffPh', 'placeholder', 'Placeholder', c.placeholder, 'Hint shown inside the empty field')}${txt('ffDef', 'def', 'Default value', c.def)}${num('ffMl', 'maxlen', 'Maximum length', c.maxlen, 'min="1"')}`;
          else if (t === 'textarea') more = `${txt('ffPh', 'placeholder', 'Placeholder', c.placeholder, 'Hint shown inside the empty field')}${txt('ffDef', 'def', 'Default value', c.def)}${field('ffRows', 'Visible rows', optSel('ffRows', 'ff:rows', ['2', '3', '4', '5', '6', '8', '10'].map((n) => [n, n]), String(c.rows || '4'), dis))}${num('ffMl', 'maxlen', 'Maximum length', c.maxlen, 'min="1"')}`;
          else if (t === 'number') more = `${txt('ffPh', 'placeholder', 'Placeholder', c.placeholder)}${num('ffDef', 'def', 'Default value', c.def)}<div class="grid grid-cols-3 gap-sm">${num('ffMin', 'min', 'Minimum', c.min)}${num('ffMax', 'max', 'Maximum', c.max)}${num('ffStep', 'step', 'Step', c.step, 'min="0" step="any"')}</div>`;
          else if (t === 'date') more = `${dat('ffDef', 'def', 'Default date', c.def)}<div class="grid grid-cols-2 gap-sm">${dat('ffMin', 'min', 'Earliest date', c.min)}${dat('ffMax', 'max', 'Latest date', c.max)}</div>`;
          else if (t === 'radio' || t === 'select') more = `${field('ffOpts', 'Options, one per line', `<textarea id="ffOpts" ${K('opts')} rows="5" ${dis} class="${inCls}">${esc((c.opts || []).join('\n'))}</textarea>`)}
            ${field('ffDef', 'Selected to start with', optSel('ffDef', 'ff:def', [['', 'None'], ...(c.opts || []).map((o) => [o, o])], c.def || '', dis))}
            ${t === 'radio' ? field('ffLay', 'Layout', optSel('ffLay', 'ff:layout', [['stacked', 'One under another'], ['inline', 'Side by side']], c.layout || 'stacked', dis)) : txt('ffPh', 'placeholder', 'Prompt shown first', c.placeholder, 'Select\u2026')}`;
          else if (t === 'checkbox') more = chk('def', 'Ticked to start with', c.def);
          else if (t === 'colour') more = field('ffDef', 'Default colour', `<input id="ffDef" ${K('def')} type="color" value="${esc(c.def || '#3560c1')}" ${dis} class="h-9 w-16 rounded-sm border border-light-outline p-0">`);
          return `${ctx.head((FF.find((f) => f.id === el.dataset.preset) || FF[0]).icon, esc(c.label || 'Untitled field'), `Form field \u00B7 ${FF_TYPE[t]}`)}${lockNote(can, sec)}
            ${txt('ffLabel', 'label', 'Label', c.label)}
            ${field('ffName', 'Field name', `<input id="ffName" ${K('name')} type="text" value="${esc(c.name || '')}" ${dis} aria-describedby="ffNameNote" class="${inCls}"><p id="ffNameNote" class="text-body-sm mt-xs ${dupe ? 'text-light-error' : 'text-light-on-surface-muted'}">${dupe ? 'Another form field already uses this name. Choose a different one.' : 'Identifies the answer. Letters, numbers and underscores.'}</p>`)}
            ${txt('ffHelp', 'help', 'Help text', c.help, 'Shown under the field')}
            <div class="mb-sm">${chk('required', 'Required', c.required, 'The reader must answer before they can submit.')}${chk('readonly', 'Read only', c.readonly, 'Shown, but the reader cannot change it.')}</div>
            ${more}
            ${field('ffWidth', 'Width', optSel('ffWidth', 'ff:width', [['full', 'Full width'], ['half', 'Half width'], ['third', 'One third']], c.width || 'full', dis))}
            <div class="flex flex-col gap-sm mt-md">${xbtn('ff-more', 'Insert another form field\u2026', 'add')}${xbtn('ff-remove', 'Remove form field', 'delete_outline', 'danger', dis)}</div>`;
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
        if (kind === 'snode') {
          if (key !== 'type') return;
          const label = (SNODE_TYPES.find((x) => x[0] === f.value) || SNODE_TYPES[0])[1];
          /* A type is part of the document structure, so it saves as a structure version, the same way a rename does. */
          if (ctx.commitSectionType) ctx.commitSectionType(el, f.value); else { el.dataset.snodeType = f.value; paintSnodeTypes(); ctx.renderPanel(); }
          KS.toast(`Section type set to ${label}. Saved as a new structure version.`);
          const again = document.getElementById('snType'); if (again) again.focus();
          return;
        }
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
        else if (kind === 'ff') {
          const c = ffCfg(el), v = f.type === 'checkbox' ? f.checked : f.value, live = e.type === 'input';
          if (key === 'opts') { c.opts = String(v).split('\n').map((x) => x.trim()).filter(Boolean); if (!c.opts.includes(c.def)) c.def = ''; rerender = !live; }
          else if (key === 'name') { c.name = String(v).replace(/[^A-Za-z0-9_]/g, '_'); if (!live) f.value = c.name; const dupe = ffIn().some((x) => x !== el && ffCfg(x).name === c.name), n = panel.querySelector('#ffNameNote'); if (n) { n.textContent = dupe ? 'Another form field already uses this name. Choose a different one.' : 'Identifies the answer. Letters, numbers and underscores.'; n.classList.toggle('text-light-error', dupe); n.classList.toggle('text-light-on-surface-muted', !dupe); } }
          else c[key] = v;
          if (key === 'label') { const h = panel.querySelector('h3'); if (h) h.textContent = c.label || 'Untitled field'; }
          S.chipPin = Date.now(); /* redrawing the field moves the page selection; keep this field selected */
          el.dataset.cfg = JSON.stringify(c); ffRender(el);
        }
        ctx.touch(sec);
        if (rerender || (kind === 'box' && key === 'type')) ctx.renderPanel();
      }
      panel.addEventListener('input', (e) => { if (e.target.matches('input[type="text"], input:not([type])') || e.target.matches('[data-xi^="ff:"]:is(textarea, input[type="number"], input[type="color"], input[type="date"])')) onField(e); });
      panel.addEventListener('change', (e) => { if (!e.target.matches('input[type="text"]') || e.target.dataset.xi === 'ff:name') onField(e); });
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

      /* ---------- Forms: form fields to place in the content ---------- */
      const canPlace = () => ctx.editingSecs().length > 0;
      const ffToks = (q) => q.toLowerCase().split(/\s+/).filter(Boolean);
      const ffMark = (t, toks) => {
        if (!toks.length) return esc(t);
        const rx = new RegExp('(' + toks.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
        return String(t).split(rx).map((p, i) => (i % 2 ? `<mark class="bg-transparent font-bold text-light-primary">${esc(p)}</mark>` : esc(p))).join('');
      };
      const ffIn = (scope) => [...(scope || page).querySelectorAll('.ks-ff')];
      const ffUniqueName = (base) => {
        const root = base.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'field', taken = new Set(ffIn().map((x) => ffCfg(x).name));
        let n = root, i = 2; while (taken.has(n)) n = root + '_' + i++; return n;
      };
      function ffList() {
        const toks = ffToks(S.ext.fq || ''), can = canPlace();
        const used = {}; ffIn().forEach((x) => { used[x.dataset.preset] = (used[x.dataset.preset] || 0) + 1; });
        const shown = FF.filter((f) => toks.every((t) => (f.name + ' ' + f.note + ' ' + FF_TYPE[f.type]).toLowerCase().includes(t)));
        return `${can ? '' : `<p class="mb-sm text-body-sm rounded-sm bg-light-info-container text-light-on-info-container px-sm py-xs flex items-start gap-xs">${icon('info', 16, 'mt-0.5 shrink-0')}<span>Choose Edit on a content item and place the cursor where the field should go. Then choose Insert beside a form field.</span></p>`}
          <div class="flex items-center justify-between mb-xs"><h4 class="text-label-lg">Keystone Form Fields</h4><span class="text-label-sm text-light-on-surface-muted" aria-live="polite">${toks.length ? `${shown.length} of ${FF.length}` : FF.length}</span></div>
          ${shown.length ? `<ul class="flex flex-col gap-xs">${shown.map((f) => `<li><button type="button" data-x="ffield" data-id="${f.id}" ${can ? '' : 'disabled'} aria-label="Insert ${esc(f.name)}" class="w-full flex items-center gap-sm px-sm py-sm rounded-md border border-light-outline-subtle text-left hover:bg-light-surface-subtle disabled:cursor-not-allowed disabled:hover:bg-transparent">
            ${icon(f.icon, 22, can ? 'text-light-primary shrink-0' : 'text-light-on-surface-disabled shrink-0')}
            <span class="min-w-0 flex-1"><span class="block text-body-md font-semibold ${can ? '' : 'text-light-on-surface-muted'}">${ffMark(f.name, toks)}</span><span class="block text-label-sm text-light-on-surface-muted">${ffMark(f.note, toks)}${used[f.id] ? ` \u00B7 in this document \u00D7${used[f.id]}` : ''}</span></span>
            <span class="shrink-0 inline-flex items-center gap-xs text-label-md ${can ? 'text-light-primary' : 'text-light-on-surface-disabled'}">${icon('add', 16)}Insert</span></button></li>`).join('')}</ul>`
    : `<p class="px-sm py-md text-center text-body-md text-light-on-surface-muted">No form field matches \u201C${esc(S.ext.fq)}\u201D. Try fewer or different words.</p>`}`;
      }
      function ffHere() {
        const item = scopeItem(), list = ffIn(item || undefined);
        if (!list.length) return `<p class="text-body-sm text-light-on-surface-muted">No form fields in this ${item ? 'content item' : 'document'} yet.</p>`;
        const all = ffIn();
        return `<ul class="flex flex-col gap-xs">${list.map((x) => { const c = ffCfg(x); return `<li><button type="button" data-x="ff-go" data-i="${all.indexOf(x)}" class="w-full flex items-center gap-sm px-sm py-xs rounded-sm text-left hover:bg-light-surface-subtle">${icon((FF.find((f) => f.id === x.dataset.preset) || FF[0]).icon, 18, 'text-light-on-surface-variant shrink-0')}<span class="min-w-0 flex-1"><span class="block text-body-md truncate">${esc(c.label || 'Untitled field')}${c.required ? ' <span class="text-light-error" aria-hidden="true">*</span>' : ''}</span><span class="block text-label-sm text-light-on-surface-muted">${FF_TYPE[x.dataset.ff]} \u00B7 ${esc(c.name)}</span></span></button></li>`; }).join('')}</ul>`;
      }
      const paintFF = () => { const p = $('panel'), a = p.querySelector('#fmFields'), b = p.querySelector('#ffHere'); if (a) a.innerHTML = ffList(); if (b) b.innerHTML = ffHere(); };
      function insertFF(id) {
        const p = FF.find((x) => x.id === id); if (!p) return;
        if (!canPlace()) { KS.toast('Choose Edit on a content item first. Then place the cursor where the form field should go.'); return; }
        const cfg = Object.assign({ label: p.name, name: ffUniqueName(p.name), required: false, help: '', width: 'full', readonly: false }, JSON.parse(JSON.stringify(p.cfg)));
        const tmp = document.createElement('div');
        tmp.innerHTML = `<div class="ks-ff" contenteditable="false" tabindex="0" data-ff="${p.type}" data-preset="${p.id}"></div>`;
        const node = tmp.firstElementChild; node.dataset.cfg = JSON.stringify(cfg); ffRender(node);
        if (!insertBlock(node)) return;
        ctx.refresh({ panel: false }); touchEl(node);
        /* Placing the cursor moves the selection after this click, so choose the new field once that has settled */
        setTimeout(() => { select(node); ctx.setPanel('props'); }, 90);
        KS.toast(`${p.name} inserted. Set it up in Properties.`);
      }
      panel.addEventListener('input', (e) => { if (e.target.id === 'fmQ') { S.ext.fq = e.target.value; paintFF(); } });
      panel.addEventListener('keydown', (e) => {
        if (e.target.id !== 'fmQ') return;
        if (e.key === 'Escape' && e.target.value) { e.stopPropagation(); e.target.value = ''; S.ext.fq = ''; paintFF(); }
        else if (e.key === 'Enter') { const first = $('panel').querySelector('#fmFields [data-x="ffield"]:not([disabled])'); if (first) { e.preventDefault(); insertFF(first.dataset.id); } }
      });
      page.addEventListener('click', (e) => { const x = e.target.closest('.ks-ff'); if (x) select(x); });
      page.addEventListener('keydown', (e) => {
        const x = e.target.closest && e.target.closest('.ks-ff'); if (!x) return;
        if ((e.key === 'Delete' || e.key === 'Backspace') && editable(x)) { e.preventDefault(); removeFF(x); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(x); }
      });
      function removeFF(x) {
        const sec = secOf(x); if (!editable(x)) return; x.remove(); ctx.touch(sec);
        ctx.setSel({ kind: 'section', id: sec.dataset.sec, secId: sec.dataset.sec }); ctx.refresh(); KS.toast('Form field removed.');
      }
      function formsBody() {
        const item = scopeItem();
        return `${ctx.head('dynamic_form', 'Forms', item ? esc(item.dataset.title) : esc(ctx.DOC.name))}
          <p class="text-body-sm text-light-on-surface-variant mb-sm">Choose a form field to place it in the content at the cursor. Then use Properties to set its label, whether it is required, its options and more.</p>
          <label for="fmQ" class="sr-only">Search form fields</label>
          <input id="fmQ" type="search" autocomplete="off" value="${esc(S.ext.fq || '')}" placeholder="Search form fields" class="${inCls} mb-sm">
          <div id="fmFields" class="mb-lg">${ffList()}</div>
          <h4 class="text-label-lg mb-xs border-t border-light-outline-subtle pt-md">Form fields in this ${item ? 'content item' : 'document'}</h4>
          <div id="ffHere">${ffHere()}</div>`;
      }
      panel.addEventListener('click', (e) => {
        const b = e.target.closest('[data-x]'); if (!b || b.disabled) return; const a = b.dataset.x;
        if (a === 'ffield') insertFF(b.dataset.id);
        else if (a === 'ff-go') { const x = ffIn()[+b.dataset.i]; if (x) { x.scrollIntoView({ block: 'center', behavior: 'smooth' }); select(x); ctx.setPanel('props'); ctx.flashEl(x); } }
        else if (a === 'ff-more') ctx.setPanel('forms');
        else if (a === 'ff-remove') removeFF(S.sel.el);
        else if (a === 'tr-new') translationDialog();
        else if (a === 'tr-open') KS.toast(`Opens ${S.ext.transl.find((t) => t.id === b.dataset.id).name} in a new tab.`);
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

      /* Sample content so the new objects can be seen straight away.
         No-ops when those content items are missing (review-note / proposed-change full editor). */
      function seed() {
        const about = ctx.bodyOf(ctx.secEl('about')), comm = ctx.bodyOf(ctx.secEl('comm')), fee = ctx.bodyOf(ctx.secEl('feetbl'));
        const feeSec = ctx.secEl('feetbl'), tmp = document.createElement('div');
        if (about) {
          tmp.innerHTML = tocHtml({ level: 'document', inclusion: 'all', style: 'default', title: '' }) + `<p>Read about <a href="#" data-link="internal" data-ref="Fee schedule (linked table)" data-target="sec-feetbl" title="Fee schedule (linked table)">our fees</a>, see the <a href="#" data-link="content" data-ref="Product Disclosure Statement 2026.pdf" title="Product Disclosure Statement 2026.pdf">Product Disclosure Statement</a> or visit <a href="#" data-link="web" data-ref="https://www.myorg.example/funds" title="https://www.myorg.example/funds">our funds page</a>.</p>`;
          while (tmp.firstChild) about.appendChild(tmp.firstChild);
        }
        if (comm) {
          tmp.innerHTML = boxHtml({ name: 'Important information', type: 'statement', mode: 'auto' }, '<p>This commentary is general information only and does not take your objectives or needs into account. © MyOrg 2026.</p>');
          if (tmp.firstElementChild) comm.appendChild(tmp.firstElementChild);
        }
        if (fee && feeSec) {
          tmp.innerHTML = sheetHtml(sheetDef('2749301'), true);
          if (tmp.firstElementChild) fee.appendChild(tmp.firstElementChild);
          const sheet = fee.querySelector('.ks-sheet'); if (sheet) renderSheet(sheet);
          feeSec.id = 'sec-feetbl';
        }
        renderTocs(); renumberBoxes();
      }
      /* Section type badges are painted from the stored type on every refresh, so undo and discard keep them right. */
      function paintSnodeTypes() {
        document.querySelectorAll('.ks-snode').forEach((sn) => {
          const val = sn.dataset.snodeType || '', badge = sn.querySelector('.ks-snode-type-badge');
          if (!val) { if (badge) badge.remove(); return; }
          const label = (SNODE_TYPES.find((x) => x[0] === val) || SNODE_TYPES[0])[1];
          const b = badge || document.createElement('span');
          if (!badge) {
            b.className = 'ks-snode-type-badge inline-flex items-center px-1.5 py-0.5 rounded-sm bg-light-surface-subtle border border-light-outline-subtle text-label-sm text-light-on-surface-variant font-normal ml-xs';
            const tEl = sn.querySelector('.t'); if (tEl) tEl.after(b); else sn.appendChild(b);
          }
          b.textContent = label;
        });
      }
      const afterRefresh = () => { renderTocs(); renumberBoxes(); updateBack(); paintSnodeTypes(); };

      return { detect, propsBody, translationsBody, formsBody, insert, seed, afterRefresh, updateBack, focusEditing, ribbonRight, renderTocs, renumberBoxes, closePop, paintSnodeTypes };
    },
  };
}(window));
