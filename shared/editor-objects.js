/* Table and image tools for the editor prototype.
   Modelled on the Keystone editor's Table controls menu, Table style picker, Insert table / Split cells dialogs,
   the Design and Layout panes for tables, and the Image pane (name, link, details, size, numbering).
   Everything here changes the content item's HTML, so it only works on an item you have locked. */
(function () {
  'use strict';
  const { esc, icon } = KS;

  /* ---------- Static data ---------- */
  const TYPES = ['wob', 'swot', 'PI', 'PI2', 'PI3'];
  const COLOURS = [['chapter-colour', 'Chapter colour'], ['blue', 'Blue'], ['green', 'Green'], ['purple', 'Purple'], ['orange', 'Orange']];
  /* A sample of the customer palette (live: /resources/customers/31/colours) */
  const PALETTE = [
    ['AMP/MyNorth - Ink Blue', '#001E41'], ['AMP/MyNorth - Dark Blue', '#004983'], ['AMP/MyNorth - Mid Blue', '#007DBE'], ['AMP/MyNorth - Bright Blue', '#00AAE0'],
    ['AMP/MyNorth - Sky Blue', '#64B5E5'], ['AMP/MyNorth - Pale Blue', '#8DCEF2'], ['AMP/MyNorth - 40% Pale Blue', '#D0E9F9'], ['PANTONE 5487 C', '#5D7975'],
    ['AMP/MyNorth - Dark Grey', '#646567'], ['AMP/MyNorth - Mid Grey', '#9C9E9F'], ['AMP/MyNorth - Light Grey', '#CFD1D2'], ['AMP/MyNorth - 10% Black', '#E6E7E8'],
    ['Hillross BLUE', '#9BC7EE'], ['Hillross Blue 40%', '#D7E9F8'], ['Hillross Black 80%', '#333333'], ['Hillross Grey 40%', '#CFD0D0'],
    ['Woolworths Red', '#CD003D'], ['MLC - Orange', '#C95109'], ['Woolworths Beige', '#E2E7B5'], ['ALL - White', '#FFFFFF'],
  ];
  /* Approved image specification. The Sandpit customer has none (all types, no size limit), so this one is a sample to show the warnings. */
  const IMG_SPEC = { types: ['png', 'jpg', 'jpeg', 'svg', 'gif'], maxPx: 1000 };
  const UNITS = [['mm', 'mm'], ['cm', 'cm'], ['in', 'inch'], ['px', 'px']];
  const DIM_UNITS = [['mm', 'mm'], ['cm', 'cm'], ['in', 'inch'], ['px', 'px'], ['pt', 'pt']];
  const PX = { mm: 96 / 25.4, cm: 96 / 2.54, in: 96, px: 1, pt: 96 / 72 };
  const toPx = (v, u) => v * PX[u];
  const fromPx = (v, u) => v / PX[u];
  const round = (v, u) => (u === 'px' ? Math.round(v) : Math.round(v * 100) / 100);
  const FORMATS = [['lowres', 'Low resolution'], ['web', 'Web portal'], ['webpop', 'Web portal popup']];

  const svgUri = (w, h, inner) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, sans-serif">${inner}</svg>`);
  const donut = () => {
    const parts = [[30, '#007DBE', 'Australian shares'], [25, '#64B5E5', 'International shares'], [10, '#5D7975', 'Property'], [25, '#001E41', 'Bonds'], [10, '#CFD1D2', 'Cash']];
    const R = 70, C = 2 * Math.PI * R; let off = 0, rings = '', key = '';
    parts.forEach(([p, col, name], i) => {
      rings += `<circle cx="135" cy="135" r="${R}" fill="none" stroke="${col}" stroke-width="44" stroke-dasharray="${(C * p / 100).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 135 135)"/>`;
      off += C * p / 100;
      key += `<rect x="290" y="${60 + i * 34}" width="16" height="16" rx="3" fill="${col}"/><text x="314" y="${73 + i * 34}" font-size="15" fill="#32373F">${name} ${p}%</text>`;
    });
    return svgUri(520, 270, `<rect width="520" height="270" fill="#fff"/>${rings}${key}`);
  };
  const line = () => svgUri(520, 270, `<rect width="520" height="270" fill="#fff"/>${[0, 1, 2, 3, 4].map((i) => `<line x1="50" x2="500" y1="${40 + i * 48}" y2="${40 + i * 48}" stroke="#E6E7E8"/>`).join('')}
    <polyline fill="none" stroke="#007DBE" stroke-width="3" points="50,200 120,180 190,190 260,140 330,120 400,90 500,60"/><polyline fill="none" stroke="#9C9E9F" stroke-width="3" stroke-dasharray="6 5" points="50,205 120,190 190,195 260,155 330,140 400,115 500,85"/>
    <text x="50" y="26" font-size="14" fill="#32373F">Growth of $10,000 (fund and benchmark)</text>`);
  const team = () => svgUri(600, 360, `<rect width="600" height="360" fill="#F5F5F5"/><rect x="230" y="30" width="140" height="56" rx="8" fill="#001E41"/><text x="300" y="64" font-size="16" fill="#fff" text-anchor="middle">Head of Investments</text>
    ${[60, 230, 400].map((x, i) => `<line x1="300" y1="86" x2="${x + 70}" y2="170" stroke="#9C9E9F"/><rect x="${x}" y="170" width="140" height="56" rx="8" fill="#007DBE"/><text x="${x + 70}" y="204" font-size="15" fill="#fff" text-anchor="middle">${['Equities', 'Fixed income', 'Property'][i]}</text>`).join('')}`);
  const logo = () => svgUri(300, 120, `<rect width="300" height="120" fill="#fff"/><circle cx="60" cy="60" r="34" fill="#007DBE"/><circle cx="82" cy="60" r="34" fill="#001E41" opacity=".85"/><text x="130" y="70" font-size="30" font-weight="700" fill="#001E41">MyOrg</text>`);
  const LIBRARY = [
    { id: 'mix', file: 'asset-mix.svg', name: 'Target asset mix', w: 520, h: 270, kb: 4, src: donut() },
    { id: 'growth', file: 'growth-of-10000.svg', name: 'Growth of $10,000', w: 520, h: 270, kb: 3, src: line() },
    { id: 'team', file: 'investment-team.svg', name: 'Investment team structure', w: 600, h: 360, kb: 3, src: team() },
    { id: 'logo', file: 'myorg-logo.svg', name: 'MyOrg logo', w: 300, h: 120, kb: 2, src: logo() },
    { id: 'scan', file: 'signed-form.tif', name: 'Signed application form (scan)', w: 1800, h: 2400, kb: 5200, src: svgUri(180, 240, '<rect width="180" height="240" fill="#F5F5F5" stroke="#CFD1D2"/><g stroke="#CFD1D2">' + [40, 60, 80, 100, 120, 140].map((y) => `<line x1="20" x2="160" y1="${y}" y2="${y}"/>`).join('') + '</g>') },
  ];

  const ext = (f) => ((f || '').split('.').pop() || '').toLowerCase();
  const fmtKb = (kb) => (kb >= 1000 ? (kb / 1000).toFixed(1) + ' MB' : kb + ' KB');

  /* Static HTML for a figure so sample content can be built before the editor starts */
  function figureHtml(img, o = {}) {
    const w = o.w || Math.min(img.w, 480), h = Math.round(w * img.h / img.w);
    return `<figure class="ks-fig" contenteditable="false" data-align="${o.align || 'block-center'}" data-numbering="${o.numbering || 'none'}" data-numtype="${o.numtype || 'figure'}" data-numtext="" data-caption="${esc(o.caption || '')}" data-file="${img.file}">`
      + `<img src="${img.src}" alt="${esc(o.alt || '')}" style="width:${w}px;height:${h}px"></figure>`;
  }

  /* ---------- Styles ---------- */
  const css = `
  table.chapter-colour{--tc:#0F7C84} table.blue{--tc:#3560C1} table.green{--tc:#2B7A33} table.purple{--tc:#7A3FB5} table.orange{--tc:#D9730D}
  table.wob th{background:var(--tc);color:#fff;border-color:var(--tc)} table.wob td{border-color:#D1D1D1}
  table.swot th{background:var(--tc);color:#fff;border-color:var(--tc)} table.swot td{border-color:color-mix(in srgb,var(--tc) 30%,#fff)} table.swot tr:nth-child(even) td{background:color-mix(in srgb,var(--tc) 12%,#fff)}
  table.PI th{background:transparent;color:var(--tc);border-width:0 0 2px;border-color:var(--tc)} table.PI td{border-width:0 0 1px;border-color:#D1D1D1}
  table.PI2 th{background:transparent;color:var(--tc);border-width:0 0 2px;border-color:var(--tc)} table.PI2 td{border-color:#D1D1D1} table.PI2 td:first-child{background:color-mix(in srgb,var(--tc) 14%,#fff);font-weight:600}
  table.PI3 th,table.PI3 td{border-color:var(--tc)} table.PI3 th{background:color-mix(in srgb,var(--tc) 18%,#fff);color:#1D2127}
  table[data-border="none"] th,table[data-border="none"] td{border-width:0}
  ${[1, 2, 3, 4, 5].map((n) => `table[data-border="${n}"] th,table[data-border="${n}"] td{border-width:${n}px;border-style:solid}`).join('')}
  ${[0, 1, 2, 3, 4, 5].map((n) => `table[data-pad="${n}"] th,table[data-pad="${n}"] td{padding:${n * 3}px ${n * 4}px}`).join('')}
  table[data-linked]{outline:1px dashed #7A3FB5;outline-offset:3px}
  .ks-page caption,.ks-page figcaption{font-size:13px;color:#525965;text-align:left;padding:4px 0}
  .ks-page caption{caption-side:top} .ks-page caption::before,.ks-page figcaption::before{content:attr(data-label);font-weight:600;color:#32373F}
  table[data-firstcol] tr>:first-child{font-weight:700} table[data-banded] tr:nth-child(even)>td{background-color:color-mix(in srgb,var(--tc,#9C9E9F) 10%,#fff)}
  table.ks-prev{transition:none}
  table.selected{outline:2px solid #3560C1;outline-offset:3px}
  .ks-cellsel{box-shadow:inset 0 0 0 100px rgba(53,96,193,.18);outline:2px solid #3560C1;outline-offset:-2px}
  .ks-body::after{content:'';display:block;clear:both}
  figure.ks-fig{margin:10px 0;display:block;width:fit-content;max-width:100%;user-select:none;cursor:pointer}
  figure.ks-fig img{display:block;max-width:100%;object-fit:fill}
  figure.ks-fig[data-align="block"],figure.ks-fig[data-align="block-left"]{margin-left:0;margin-right:auto}
  figure.ks-fig[data-align="block-center"],figure.ks-fig[data-align="inline-center"]{margin-left:auto;margin-right:auto}
  figure.ks-fig[data-align="block-right"]{margin-left:auto;margin-right:0}
  figure.ks-fig[data-align="inline-left"]{float:left;margin:4px 18px 10px 0}
  figure.ks-fig[data-align="inline-right"]{float:right;margin:4px 0 10px 18px}
  figure.ks-fig.selected img{outline:3px solid #3560C1;outline-offset:2px}
  .ks-thumb{border-collapse:collapse;width:62px;table-layout:fixed} .ks-thumb td,.ks-thumb th{border:1px solid #D1D1D1;height:7px;padding:0;min-width:0;background-clip:padding-box}
  .ks-thumb th{background:#EEE}`;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  /* ---------- Table grid model: every table edit goes through a grid so merged cells stay correct ---------- */
  function gridOf(table) {
    const rows = [...table.rows], g = rows.map(() => []);
    rows.forEach((tr, r) => {
      let c = 0;
      [...tr.cells].forEach((cell) => {
        while (g[r][c]) c++;
        const rs = cell.rowSpan || 1, cs = cell.colSpan || 1;
        for (let i = 0; i < rs; i++) for (let j = 0; j < cs; j++) if (g[r + i]) g[r + i][c + j] = cell;
        c += cs;
      });
    });
    return g;
  }
  function boxOf(g, cell) {
    let b = null;
    g.forEach((row, r) => row.forEach((x, c) => { if (x === cell) b = b ? { top: Math.min(b.top, r), bottom: Math.max(b.bottom, r), left: Math.min(b.left, c), right: Math.max(b.right, c) } : { top: r, bottom: r, left: c, right: c }; }));
    return b;
  }
  function rebuild(table, g, trs) {
    const boxes = new Map();
    g.forEach((row, r) => row.forEach((cell, c) => {
      if (!cell) return;
      const b = boxes.get(cell) || { top: r, bottom: r, left: c, right: c };
      b.top = Math.min(b.top, r); b.bottom = Math.max(b.bottom, r); b.left = Math.min(b.left, c); b.right = Math.max(b.right, c); boxes.set(cell, b);
    }));
    trs.forEach((tr) => [...tr.cells].forEach((c) => c.remove()));
    g.forEach((row, r) => {
      const seen = new Set();
      row.forEach((cell) => {
        if (!cell || seen.has(cell)) return; seen.add(cell);
        const b = boxes.get(cell); if (b.top !== r) return;
        const rs = b.bottom - b.top + 1, cs = b.right - b.left + 1;
        if (rs > 1) cell.rowSpan = rs; else cell.removeAttribute('rowspan');
        if (cs > 1) cell.colSpan = cs; else cell.removeAttribute('colspan');
        trs[r].appendChild(cell);
      });
    });
  }
  const newCell = (src, tag) => { const n = document.createElement(tag || (src && src.tagName === 'TH' ? 'th' : 'td')); if (src) n.style.cssText = src.style.cssText; n.innerHTML = '<br>'; return n; };
  const span = (total, parts) => Array.from({ length: parts }, (_, i) => Math.floor(total / parts) + (i < total % parts ? 1 : 0));

  function insertRow(cell, after) {
    const table = cell.closest('table'), g = gridOf(table), trs = [...table.rows], b = boxOf(g, cell), i = after ? b.bottom + 1 : b.top;
    const ref = g[after ? b.bottom : b.top], tr = document.createElement('tr'), row = [];
    for (let c = 0; c < ref.length; c++) {
      const above = g[i - 1] && g[i - 1][c], below = g[i] && g[i][c];
      row.push(above && below && above === below ? above : newCell(ref[c], !after && ref[c] && ref[c].tagName === 'TH' && b.top === 0 ? 'th' : 'td'));
    }
    g.splice(i, 0, row);
    if (trs[i]) trs[i].before(tr); else trs[trs.length - 1].after(tr);
    trs.splice(i, 0, tr); rebuild(table, g, trs);
  }
  function insertRowAt(table, i) {
    const g = gridOf(table), trs = [...table.rows], ref = g[Math.min(i, g.length - 1)], tr = document.createElement('tr'), row = [];
    for (let c = 0; c < ref.length; c++) { const above = g[i - 1] && g[i - 1][c], below = g[i] && g[i][c]; row.push(above && below && above === below ? above : newCell(ref[c], 'td')); }
    g.splice(i, 0, row);
    if (trs[i]) trs[i].before(tr); else trs[trs.length - 1].after(tr);
    trs.splice(i, 0, tr); rebuild(table, g, trs);
  }
  function insertColumnAt(table, i) {
    const g = gridOf(table), trs = [...table.rows], n = g[0].length;
    g.forEach((row) => { const left = row[i - 1], right = row[i]; row.splice(i, 0, left && right && left === right ? left : newCell(row[Math.min(i, n - 1)])); });
    rebuild(table, g, trs);
  }
  function deleteRows(table, r1, r2) {
    const g = gridOf(table), trs = [...table.rows];
    if (r2 - r1 + 1 >= g.length) return false;
    const gone = trs.slice(r1, r2 + 1); g.splice(r1, r2 - r1 + 1);
    rebuild(table, g, trs.filter((t) => !gone.includes(t))); gone.forEach((t) => t.remove());
    return true;
  }
  function insertColumn(cell, after) {
    const table = cell.closest('table'), g = gridOf(table), trs = [...table.rows], b = boxOf(g, cell), i = after ? b.right + 1 : b.left;
    g.forEach((row) => {
      const left = row[i - 1], right = row[i];
      row.splice(i, 0, left && right && left === right ? left : newCell(row[after ? b.right : b.left]));
    });
    rebuild(table, g, trs);
  }
  function deleteColumns(table, c1, c2) {
    const g = gridOf(table), trs = [...table.rows];
    if (c2 - c1 + 1 >= g[0].length) return false;
    g.forEach((row) => row.splice(c1, c2 - c1 + 1)); rebuild(table, g, trs); return true;
  }
  function selBox(g, cells) {
    const bs = cells.map((c) => boxOf(g, c));
    return { r1: Math.min(...bs.map((b) => b.top)), r2: Math.max(...bs.map((b) => b.bottom)), c1: Math.min(...bs.map((b) => b.left)), c2: Math.max(...bs.map((b) => b.right)) };
  }
  function mergeable(table, cells) {
    if (cells.length < 2) return { ok: false, why: 'Select two or more neighbouring cells first. Drag across them, or hold Shift and click.' };
    const g = gridOf(table), bx = selBox(g, cells), set = new Set(cells);
    for (let r = bx.r1; r <= bx.r2; r++) for (let c = bx.c1; c <= bx.c2; c++) if (!set.has(g[r][c])) return { ok: false, why: 'The selected cells must form a rectangle.' };
    return { ok: true };
  }
  function mergeCells(table, cells) {
    const g = gridOf(table), trs = [...table.rows], bx = selBox(g, cells), target = g[bx.r1][bx.c1];
    cells.filter((c) => c !== target).forEach((c) => { if (c.textContent.trim()) { if (target.textContent.trim()) target.appendChild(document.createElement('br')); [...c.childNodes].filter((n) => n.nodeName !== 'BR').forEach((n) => target.appendChild(n)); } });
    for (let r = bx.r1; r <= bx.r2; r++) for (let c = bx.c1; c <= bx.c2; c++) g[r][c] = target;
    rebuild(table, g, trs); return target;
  }
  function splitCell(cell, rows, cols) {
    const table = cell.closest('table'), g = gridOf(table), trs = [...table.rows], b = boxOf(g, cell);
    const h = b.bottom - b.top + 1, w = b.right - b.left + 1, exC = Math.max(0, cols - w), exR = Math.max(0, rows - h);
    if (exC) g.forEach((row, r) => { const inside = r >= b.top && r <= b.bottom; for (let k = 0; k < exC; k++) row.splice(b.right + 1, 0, inside ? null : row[b.right]); });
    for (let k = 0; k < exR; k++) {
      g.splice(b.bottom + 1, 0, g[0].map((_, c) => (c >= b.left && c <= b.right + exC ? null : g[b.bottom][c])));
      const tr = document.createElement('tr'); trs[b.bottom].after(tr); trs.splice(b.bottom + 1, 0, tr);
    }
    const rs = span(h + exR, rows), cs = span(w + exC, cols); let r = b.top;
    rs.forEach((rh, ri) => { let c = b.left; cs.forEach((cw, ci) => { const n = ri === 0 && ci === 0 ? cell : newCell(cell, cell.tagName.toLowerCase()); for (let i = 0; i < rh; i++) for (let j = 0; j < cw; j++) g[r + i][c + j] = n; c += cw; }); r += rh; });
    rebuild(table, g, trs);
  }
  function splittableAt(table, cell) {
    const g = gridOf(table), r = boxOf(g, cell).top;
    if (r === 0) return { ok: false, why: 'Put the cursor in a row below the first row. The table splits above that row.' };
    if (g[r - 1].some((x, c) => x === g[r][c])) return { ok: false, why: 'A merged cell crosses this row, so the table cannot split here.' };
    return { ok: true };
  }
  function splitTable(table, cell) {
    const g = gridOf(table), r = boxOf(g, cell).top, trs = [...table.rows], t2 = table.cloneNode(false), body = document.createElement('tbody');
    t2.removeAttribute('data-numbering'); t2.removeAttribute('data-numtext'); t2.appendChild(body);
    trs.slice(r).forEach((tr) => body.appendChild(tr));
    const p = document.createElement('p'); p.innerHTML = '<br>';
    table.after(p); p.after(t2); return t2;
  }
  const styleParts = (s) => (s || '').split(/\s+/).filter(Boolean);

  /* ---------- The factory: wires the tools into one editor instance ---------- */
  function create(ctx) {
    const { page, S, $, ME } = ctx;
    const OPEN = { design: true, cell: true, layout: false, details: true, size: true, numbering: false, link: false, formats: false };
    S.cellSel = []; S.cellBorder = { style: 'solid', width: 1, color: '#32373F' }; S.imgUnit = 'mm'; S.imgKeep = true;
    const secOf = (el) => el && el.closest('.ks-sec');
    const editable = (el) => { const s = secOf(el); return !!s && ctx.isEditing(s); };
    const reason = (el) => {
      const s = secOf(el);
      return !s ? 'Select a table or image first.' : ctx.lockedByOther(s) ? `${s.dataset.lock} is editing ${s.dataset.title}. You can read it, but not change it until they save or discard.` : `Choose Edit on ${s.dataset.title} first. Changing a table or image is an edit, so it needs the lock.`;
    };
    function mut(el, fn) {
      if (!editable(el)) { KS.toast(reason(el)); return false; }
      const sec = secOf(el); fn(); paintNums(); ctx.touch(sec); updateToolbar(); return true;
    }
    const curTable = () => (S.sel.kind === 'table' ? S.sel.el : null);
    const cells = () => {
      if (S.cellSel.length && S.cellSel.every((c) => c.isConnected)) return S.cellSel;
      const t = curTable(); if (!t) return [];
      const c = S.sel.cell && S.sel.cell.isConnected ? S.sel.cell : t.rows[0] && t.rows[0].cells[0];
      return c ? [c] : [];
    };
    const clearCellSel = () => { page.querySelectorAll('.ks-cellsel').forEach((c) => c.classList.remove('ks-cellsel')); S.cellSel = []; };
    function caretIn(cell) {
      if (!cell || !cell.isConnected) return;
      const b = cell.closest('.ks-body'); if (b && b.contentEditable === 'true') { b.focus(); const r = document.createRange(); r.selectNodeContents(cell); r.collapse(false); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
    }

    let pin = null;
    /* Closing a dialog hands focus back to the page, which resets the caret. Put the selection back. */
    function keepSel() {
      const s = { ...S.sel };
      setTimeout(() => {
        if (!s.el || !s.el.isConnected || (s.kind !== 'table' && s.kind !== 'image')) return;
        if (s.kind === 'table' && s.cell && s.cell.isConnected) caretIn(s.cell);
        if (s.kind === 'image') pin = s.el;
        ctx.setSel(s); ctx.renderPanel(); updateToolbar();
      }, 0);
    }

    /* Numbers and captions for tables and figures (computed in document order, per type) */
    function paintNums() {
      const n = { table: 0, figure: 0, picture: 0, map: 0 };
      page.querySelectorAll('table, figure.ks-fig').forEach((el) => {
        if (el.closest('.ks-dv')) return;
        const isT = el.tagName === 'TABLE', tag = isT ? 'caption' : 'figcaption', type = isT ? 'table' : (el.dataset.numtype || 'figure');
        const mode = el.dataset.numbering || 'none', text = el.dataset.caption || '';
        let cap = [...el.children].find((c) => c.tagName.toLowerCase() === tag);
        if (mode === 'none' && !text) { if (cap) cap.remove(); return; }
        if (!cap) { cap = document.createElement(tag); cap.contentEditable = 'false'; if (isT) el.prepend(cap); else el.appendChild(cap); }
        let label = '';
        if (mode === 'auto') { n[type]++; label = `${type[0].toUpperCase() + type.slice(1)} ${n[type]}`; } else if (mode === 'manual') label = el.dataset.numtext || '';
        cap.dataset.label = label ? label + (text ? ': ' : '') : '';
        if (cap.textContent !== text) cap.textContent = text;
      });
      page.querySelectorAll('figure.ks-fig').forEach((fig) => {
        const img = fig.querySelector('img'); let a = [...fig.children].find((c) => c.tagName === 'A');
        if (fig.dataset.link && !a) { a = document.createElement('a'); img.before(a); a.appendChild(img); a.addEventListener('click', (e) => e.preventDefault()); }
        if (!fig.dataset.link && a) { a.replaceWith(img); a = null; }
        if (a) { a.href = fig.dataset.link; if (fig.dataset.newwin === '1') a.target = '_blank'; else a.removeAttribute('target'); }
      });
    }

    /* Selection: tables and images become selection kinds in the editor */
    function detect(el, sec) {
      if (pin && pin.isConnected && secOf(pin) === sec) return { kind: 'image', el: pin, secId: sec.dataset.sec };
      /* While cells are range-selected, stray caret moves must not drop the selection. A mousedown or arrow key clears the range. */
      if (S.cellSel.length && S.cellSel[0].isConnected) { const t = S.cellSel[0].closest('table'); if (secOf(t) === sec) return { kind: 'table', el: t, cell: S.sel.el === t && S.sel.cell ? S.sel.cell : S.cellSel[0], secId: sec.dataset.sec }; }
      const fig = el.closest('figure.ks-fig'); if (fig) return { kind: 'image', el: fig, secId: sec.dataset.sec };
      const table = el.closest('table'), cell = el.closest('td, th');
      if (table && sec.contains(table)) return { kind: 'table', el: table, cell: cell && table.contains(cell) ? cell : null, secId: sec.dataset.sec };
      return null;
    }
    page.addEventListener('mousedown', (e) => { const f = e.target.closest('figure.ks-fig'); pin = f && S.view === 'authoring' ? f : null; }, true);
    page.addEventListener('click', (e) => {
      const fig = e.target.closest('figure.ks-fig'); if (!fig || S.view !== 'authoring') return;
      pin = fig; clearCellSel(); ctx.setSel({ kind: 'image', el: fig, secId: secOf(fig).dataset.sec });
      if (S.panel !== 'props') S.panel = 'props';
      ctx.renderPanel(); updateToolbar();
    });
    let anchor = null;
    page.addEventListener('mousedown', (e) => {
      const td = e.target.closest('td, th'); if (!td || e.target.closest('.ks-field')) { clearCellSel(); anchor = null; return; }
      if (e.shiftKey && S.sel.kind === 'table' && S.sel.cell && S.sel.cell.closest('table') === td.closest('table')) { e.preventDefault(); setRange(S.sel.cell, td); return; }
      clearCellSel(); anchor = td;
    });
    page.addEventListener('mouseover', (e) => {
      if (!anchor || !(e.buttons & 1)) return;
      const td = e.target.closest('td, th'); if (td && td !== anchor && td.closest('table') === anchor.closest('table')) setRange(anchor, td);
    });
    document.addEventListener('mouseup', () => { anchor = null; });
    page.addEventListener('keydown', (e) => {
      if (!(e.key === 'Delete' || e.key === 'Backspace')) pin = null;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key) && !e.shiftKey) clearCellSel();
      if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel.kind === 'image' && S.sel.el.classList.contains('selected') && !e.target.closest('input, textarea')) {
        const fig = S.sel.el; if (!fig.isConnected) return; e.preventDefault(); pin = null; removeImage(fig);
      }
    });
    function setRange(a, b) {
      const table = a.closest('table'), g = gridOf(table); let bx = selBox(g, [a, b]), grew = true;
      while (grew) {
        grew = false; const all = new Set();
        for (let r = bx.r1; r <= bx.r2; r++) for (let c = bx.c1; c <= bx.c2; c++) all.add(g[r][c]);
        const nb = selBox(g, [...all]); if (nb.r1 !== bx.r1 || nb.r2 !== bx.r2 || nb.c1 !== bx.c1 || nb.c2 !== bx.c2) { bx = nb; grew = true; }
      }
      const list = new Set(); for (let r = bx.r1; r <= bx.r2; r++) for (let c = bx.c1; c <= bx.c2; c++) list.add(g[r][c]);
      clearCellSel(); S.cellSel = [...list]; S.cellSel.forEach((c) => c.classList.add('ks-cellsel'));
      window.getSelection().removeAllRanges();
      ctx.setSel({ kind: 'table', el: table, cell: a, secId: secOf(table).dataset.sec });
      ctx.renderPanel(); updateToolbar();
    }
    function removeImage(fig) {
      const sec = secOf(fig);
      mut(fig, () => { const keep = fig.cloneNode(true), next = fig.nextSibling, parent = fig.parentNode; fig.remove(); ctx.setSel({ kind: 'section', id: sec.dataset.sec, secId: sec.dataset.sec }); KS.toast('Image removed.', { action: { label: 'Undo', onClick: () => { parent.insertBefore(keep, next); paintNums(); ctx.touch(sec); ctx.renderPanel(); } } }); });
    }

    /* ---------- Ribbon: contextual Table and Image groups ---------- */
    let pop = null;
    const closePop = () => { if (pop) { pop.remove(); pop = null; } };
    function openPop(btn, html, onPick, w = 'w-64') {
      closePop(); pop = document.createElement('div');
      pop.setAttribute('role', 'menu'); pop.className = `fixed z-30 ${w} bg-light-surface border border-light-outline rounded-md shadow-lg py-xs max-h-[70vh] overflow-y-auto`;
      const r = btn.getBoundingClientRect(); pop.style.left = Math.min(r.left, window.innerWidth - 280) + 'px'; pop.style.top = r.bottom + 4 + 'px';
      pop.innerHTML = html; document.body.appendChild(pop);
      pop.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b && !b.disabled) { const v = b.dataset.pick, el = pop; closePop(); onPick(v, el); } });
      const first = pop.querySelector('input, select, textarea, button:not(:disabled)'); if (first) first.focus();
      return pop;
    }
    document.addEventListener('click', (e) => { if (pop && !e.target.closest('[role="menu"]') && !e.target.closest('[data-ob], [data-w]')) closePop(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pop) closePop(); });
    const mi = (v, ic, label, off, pressed) => `<li role="none"><button type="button" role="menuitem" data-pick="${v}" ${off ? `disabled title="${esc(off)}"` : ''} ${pressed ? 'aria-checked="true"' : ''} class="w-full text-left px-md py-xs flex items-center gap-sm text-body-md hover:bg-light-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent ${pressed ? 'bg-light-primary-container text-light-primary' : ''}">${icon(ic, 18, 'text-light-on-surface-variant')}<span class="flex-1">${label}</span>${pressed ? icon('check', 16) : ''}</button></li>`;
    const mh = (t) => `<li role="presentation" class="px-md pt-sm pb-xs text-label-sm uppercase tracking-wider text-light-on-surface-muted">${t}</li>`;
    /* The ribbon tabs, hover handles, context menus and image handles live in editor-word.js. It sets hooks.render. */
    const hooks = {};
    function updateToolbar() { if (hooks.render) hooks.render(); }

    /* ---------- Table controls menu ---------- */
    function tableMenu(btn) {
      const t = curTable(), cs = cells(), cell = cs[0], linked = !!t.dataset.linked, ed = editable(t);
      const lockWhy = !ed ? reason(t) : '';
      const struct = lockWhy || (linked ? 'This table is linked to a spreadsheet. Detach it to change rows, columns or cells.' : '');
      const merge = struct || mergeable(t, cs).why || '';
      const sp = !struct && cell ? splittableAt(t, cell) : { ok: false, why: struct };
      const detach = lockWhy || (!linked ? 'This table is not linked to a spreadsheet.' : !S.admin ? 'You need the "Detach table" permission.' : '');
      const al = t.dataset.align || 'left';
      openPop(btn, `<ul>${mh('Rows')}${mi('rowBefore', 'add_row_above', 'Insert row before', struct)}${mi('rowAfter', 'add_row_below', 'Insert row after', struct)}${mi('rowDel', 'delete', 'Delete row', struct)}
        ${mh('Columns')}${mi('colBefore', 'add_column_left', 'Insert column before', struct)}${mi('colAfter', 'add_column_right', 'Insert column after', struct)}${mi('colDel', 'delete', 'Delete column', struct)}
        ${mh('Cells')}${mi('merge', 'cell_merge', 'Merge cells', merge)}${mi('split', 'call_split', 'Split cells…', struct)}
        ${mh('Table')}${mi('splitTable', 'splitscreen', 'Split table above this row', sp.ok ? '' : sp.why)}${mi('detach', 'link_off', 'Detach table from spreadsheet', detach)}${mi('delTable', 'delete_forever', 'Delete table', lockWhy)}
        ${mh('Align table')}${mi('al:left', 'format_align_left', 'Left', lockWhy, al === 'left')}${mi('al:center', 'format_align_center', 'Centre', lockWhy, al === 'center')}${mi('al:right', 'format_align_right', 'Right', lockWhy, al === 'right')}</ul>`, tableOp);
    }
    function tableOp(op) {
      const t = curTable(); if (!t) return; const cs = cells(), cell = cs[0]; let focus = cell;
      if (op === 'split') { if (!editable(t)) return KS.toast(reason(t)); return splitDialog(t, cell); }
      mut(t, () => {
        const g = gridOf(t), bx = selBox(g, cs);
        if (op === 'rowBefore') insertRow(cell, false);
        else if (op === 'rowAfter') insertRow(cell, true);
        else if (op === 'colBefore') insertColumn(cell, false);
        else if (op === 'colAfter') insertColumn(cell, true);
        else if (op === 'rowDel') { if (!deleteRows(t, bx.r1, bx.r2)) { KS.toast('That would remove every row. Use Delete table instead.'); return; } focus = t.rows[Math.min(bx.r1, t.rows.length - 1)].cells[0]; }
        else if (op === 'colDel') { if (!deleteColumns(t, bx.c1, bx.c2)) { KS.toast('That would remove every column. Use Delete table instead.'); return; } focus = null; }
        else if (op === 'merge') { focus = mergeCells(t, cs); }
        else if (op === 'splitTable') { const t2 = splitTable(t, cell); focus = t2.rows[0].cells[0]; KS.toast('Table split in two. Each table keeps the formatting of the original.'); }
        else if (op === 'detach') { detachTable(t); }
        else if (op === 'delTable') { const sec = secOf(t); t.remove(); ctx.setSel({ kind: 'section', id: sec.dataset.sec, secId: sec.dataset.sec }); KS.toast('Table deleted.'); focus = null; }
        else if (op.startsWith('al:')) { const v = op.slice(3); t.dataset.align = v; t.style.marginLeft = v === 'left' ? '0' : 'auto'; t.style.marginRight = v === 'right' ? '0' : 'auto'; if (v !== 'left' && (!t.style.width || t.style.width === '100%')) KS.toast('The table is full width, so alignment shows once you make it narrower (Layout, Table width).'); }
        clearCellSel(); if (focus) { S.sel.cell = focus.isConnected ? focus : null; }
      });
      if (focus && focus.isConnected) caretIn(focus);
      ctx.refresh();
    }
    function detachTable(t) {
      const name = t.dataset.linked; t.removeAttribute('data-linked'); t.removeAttribute('contenteditable');
      KS.toast(`Table detached from ${name}. It is now ordinary content you can edit, and it no longer updates from the spreadsheet.`, { duration: 7000 });
    }
    const spinner = (id, label, v, min = 1, max = 50) => `<div><label for="${id}" class="block text-label-md text-light-on-surface-variant mb-xs">${label}</label>
      <div class="flex items-center gap-xs"><button type="button" data-step="-1" data-for="${id}" aria-label="Decrease ${label}" class="w-8 h-8 rounded-sm border border-light-outline flex items-center justify-center hover:bg-light-surface-subtle">${icon('remove', 16)}</button>
      <input id="${id}" type="number" min="${min}" max="${max}" value="${v}" class="w-20 rounded-sm border border-light-outline text-body-md text-center focus:border-light-primary focus:ring-0">
      <button type="button" data-step="1" data-for="${id}" aria-label="Increase ${label}" class="w-8 h-8 rounded-sm border border-light-outline flex items-center justify-center hover:bg-light-surface-subtle">${icon('add', 16)}</button></div></div>`;
    function bindSteps(box) { box.addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (!b) return; const i = box.querySelector('#' + b.dataset.for); i.value = Math.max(+i.min, Math.min(+i.max, (+i.value || 1) + +b.dataset.step)); }); }
    const readNum = (box, id) => Math.max(1, Math.min(50, Math.round(+box.querySelector('#' + id).value) || 1));

    function insertTableAt(rows, cols) {
      const w = (100 / cols).toFixed(3) + '%';
      const html = `<table style="width:100%"><tbody>${Array.from({ length: rows }, () => `<tr>${Array.from({ length: cols }, () => `<td style="width:${w}"><br></td>`).join('')}</tr>`).join('')}</tbody></table>`;
      const from = S.lastRange ? S.lastRange.commonAncestorContainer : null; const host = from && (from.nodeType === 1 ? from : from.parentElement);
      if (!host || !host.closest('.ks-body')) { KS.toast('Put your cursor in the content item first.'); return false; }
      const node = ctx.insertBlockAfter(html, host); if (!node.nextElementSibling) node.after(Object.assign(document.createElement('p'), { innerHTML: '<br>' })); paintNums();
      ctx.touch(secOf(node)); const c = node.rows[0].cells[0]; ctx.setSel({ kind: 'table', el: node, cell: c, secId: secOf(node).dataset.sec }); caretIn(c); ctx.refresh();
    }
    function insertTableDialog() {
      const box = KS.dialog({
        title: 'Insert table', confirm: 'Insert', onClose: keepSel, body: `<p class="text-body-sm text-light-on-surface-variant mb-md">The table is full width, with equal columns. Style, borders and cell formatting are set in the Properties panel afterwards.</p><div class="flex gap-lg">${spinner('itRows', 'Rows', 3)}${spinner('itCols', 'Columns', 3)}</div>`,
        onConfirm: (b) => insertTableAt(readNum(b, 'itRows'), readNum(b, 'itCols')),
      });
      bindSteps(box);
    }
    function splitDialog(t, cell) {
      const box = KS.dialog({
        title: 'Split cells', confirm: 'Split', onClose: keepSel, body: `<p class="text-body-sm text-light-on-surface-variant mb-md">Splits the cell into a grid. Neighbouring cells stretch to keep the table square. A merged cell splits back into its parts first.</p><div class="flex gap-lg">${spinner('scRows', 'Rows', 1)}${spinner('scCols', 'Columns', 2)}</div>`,
        onConfirm: (b) => {
          const r = readNum(b, 'scRows'), c = readNum(b, 'scCols'); if (r === 1 && c === 1) { KS.toast('Choose more than one row or column to split.'); return false; }
          mut(t, () => { splitCell(cell, r, c); clearCellSel(); }); caretIn(cell); ctx.refresh();
        },
      });
      bindSteps(box);
    }

    /* ---------- Table style picker: 5 types × 5 colours, plus none ---------- */
    function styleDialog() {
      const t = curTable(), cur = t.dataset.ts || 'none';
      const thumb = (key) => `<table class="ks-thumb ${key === 'none' ? '' : key}"><tbody><tr>${'<th></th>'.repeat(5)}</tr>${('<tr>' + '<td></td>'.repeat(5) + '</tr>').repeat(4)}</tbody></table>`;
      const opt = (key, label) => `<label class="block cursor-pointer" title="${esc(label)}"><input type="radio" name="ts" value="${key}" ${key === cur ? 'checked' : ''} class="sr-only peer"><span class="block p-xs rounded-sm border border-light-outline-subtle peer-checked:ring-2 peer-checked:ring-light-primary peer-checked:border-light-primary peer-focus-visible:ring-2 hover:bg-light-surface-subtle">${thumb(key)}</span></label>`;
      KS.dialog({
        title: 'Table style', confirm: 'Apply', size: 'max-w-lg', onClose: keepSel,
        body: `<p class="text-body-sm text-light-on-surface-variant mb-md">Each row is a colour. Each column is a layout (${TYPES.join(', ')}). The styles come from your customer settings.</p>
          <div class="grid grid-cols-5 gap-sm mb-md">${COLOURS.flatMap(([c, cl]) => TYPES.map((ty) => opt(`${ty} ${c}`, `${ty} · ${cl}`))).join('')}</div>
          <div class="w-32">${opt('none', 'No style')}<p class="text-body-sm text-center mt-xs">No style</p></div>`,
        onConfirm: (b) => { const v = (b.querySelector('input[name="ts"]:checked') || {}).value || 'none'; mut(t, () => setStyle(t, v)); ctx.refresh(); },
      });
    }
    function setStyle(t, v) {
      styleParts(t.dataset.ts).forEach((c) => t.classList.remove(c));
      if (v === 'none') t.removeAttribute('data-ts'); else { t.dataset.ts = v; styleParts(v).forEach((c) => t.classList.add(c)); }
      if (!t.className) t.removeAttribute('class');
    }
    const styleName = (v) => { if (!v) return 'No style'; const [ty, c] = styleParts(v); return `${ty} · ${(COLOURS.find((x) => x[0] === c) || [0, c])[1]}`; };

    /* ---------- Colour dialog (customer palette) ---------- */
    function colourDialog(title, current, cb) {
      const box = KS.dialog({
        title, confirm: 'Update', size: 'max-w-md', onClose: keepSel,
        body: `<p class="text-body-sm text-light-on-surface-variant mb-md">Colours from your customer palette.</p><div class="grid grid-cols-5 gap-sm" role="radiogroup" aria-label="Colour">
          <label class="block cursor-pointer" title="No colour"><input type="radio" name="clr" value="" ${!current ? 'checked' : ''} class="sr-only peer"><span class="block h-10 rounded-sm border border-light-outline peer-checked:ring-2 peer-checked:ring-light-primary peer-focus-visible:ring-2" style="background:linear-gradient(135deg,#fff 46%,#CD003D 46% 54%,#fff 54%)"></span><span class="block text-label-sm text-center mt-0.5 text-light-on-surface-muted">None</span></label>
          ${PALETTE.map(([n, hex]) => `<label class="block cursor-pointer" title="${esc(n)}"><input type="radio" name="clr" value="${hex}" ${current && current.toLowerCase() === hex.toLowerCase() ? 'checked' : ''} class="sr-only peer"><span class="block h-10 rounded-sm border border-light-outline peer-checked:ring-2 peer-checked:ring-light-primary peer-focus-visible:ring-2" style="background:${hex}"></span><span class="block text-label-sm text-center mt-0.5 text-light-on-surface-muted truncate">${esc(n.replace('AMP/MyNorth - ', ''))}</span></label>`).join('')}</div>`,
        onConfirm: (b) => { cb((b.querySelector('input[name="clr"]:checked') || {}).value || ''); },
      });
      return box;
    }
    const hexOf = (css) => { if (!css) return ''; const m = css.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); return m ? '#' + [m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, '0')).join('').toUpperCase() : css; };
    const swatch = (hex) => `<span class="inline-block w-5 h-5 rounded-sm border border-light-outline align-middle" style="${hex ? `background:${hex}` : 'background:linear-gradient(135deg,#fff 46%,#CD003D 46% 54%,#fff 54%)'}"></span>`;
    const clrName = (hex) => { if (!hex) return 'None'; const p = PALETTE.find((x) => x[1].toLowerCase() === hex.toLowerCase()); return p ? p[0].replace('AMP/MyNorth - ', '') : hex; };

    /* ---------- Properties panel: shared form pieces ---------- */
    const SEL = 'w-full rounded-sm border border-light-outline bg-light-surface px-sm py-xs text-body-md focus:border-light-primary focus:ring-0 disabled:opacity-50 disabled:cursor-not-allowed';
    const INP = 'w-full rounded-sm border border-light-outline bg-light-surface px-sm py-xs text-body-md focus:border-light-primary focus:ring-0 disabled:opacity-50 disabled:cursor-not-allowed';
    const optHtml = (opts, val) => opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
    const sel = (o, opts, val, d, label) => `<select data-o="${o}" aria-label="${esc(label || '')}" ${d} class="${SEL}">${optHtml(opts, val)}</select>`;
    const fld = (label, ctl) => `<div class="mb-sm"><p class="text-label-md text-light-on-surface-variant mb-xs">${label}</p>${ctl}</div>`;
    const grp = (key, title, inner) => `<details data-g="${key}" ${OPEN[key] ? 'open' : ''} class="mb-sm border-b border-light-outline-subtle pb-sm"><summary class="cursor-pointer select-none text-label-lg py-xs">${title}</summary><div class="pt-xs">${inner}</div></details>`;
    const tbtn = (o, ic, label, d, pressed, text) => `<button type="button" data-o="${o}" ${d} aria-label="${esc(label)}" title="${esc(label)}" aria-pressed="${!!pressed}" class="${text ? 'px-sm' : 'w-8'} h-8 rounded-sm border border-light-outline flex items-center justify-center gap-xs text-label-md text-light-on-surface-variant hover:bg-light-surface-subtle aria-pressed:bg-light-primary-container aria-pressed:text-light-primary aria-pressed:border-light-primary disabled:opacity-40 disabled:cursor-not-allowed">${ic ? icon(ic, 18) : ''}${text || ''}</button>`;
    const clrBtn = (o, hex, d, label) => `<button type="button" data-o="${o}" ${d} aria-label="${esc(label)}: ${esc(clrName(hex))}" class="w-full inline-flex items-center gap-sm rounded-sm border border-light-outline px-sm py-xs text-body-md hover:bg-light-surface-subtle disabled:opacity-50 disabled:cursor-not-allowed">${swatch(hex)}<span class="truncate">${esc(clrName(hex))}</span></button>`;
    const note = (t) => `<div class="rounded-md bg-light-info-container text-light-on-info-container p-sm text-body-sm mb-md">${t}</div>`;
    const readOnly = (el) => {
      const s = secOf(el); if (editable(el)) return '';
      const other = ctx.lockedByOther(s);
      return note(`${icon('lock', 14)} ${other ? `<b>${esc(s.dataset.lock)}</b> is editing this content item.` : 'Read-only.'} ${other ? 'You can look, but not change.' : `Choose Edit on <b>${esc(s.dataset.title)}</b> to change this. That locks it to you.`}${other ? '' : `<button type="button" data-act="edit-item" data-sec="${s.dataset.sec}" class="block mt-xs font-semibold underline">Edit (locks it to you)</button>`}`);
    };

    /* Dimension control: Fit / At least / percent plus amount and unit */
    function dimParse(v, percent) {
      if (!v) return { mode: percent ? '100%' : 'auto', amt: '', unit: 'mm' };
      if (v.endsWith('%')) { const n = Math.round(parseFloat(v)); const pick = [10, 25, 50, 75, 100].reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)); return Math.abs(pick - n) <= 1 ? { mode: pick + '%', amt: '', unit: 'mm' } : { mode: 'exact', amt: n, unit: '%' }; }
      const m = v.match(/^([\d.]+)(px|pt|mm|cm|in)$/); const px = m ? toPx(+m[1], m[2]) : 0;
      return { mode: 'exact', amt: round(fromPx(px, 'mm'), 'mm'), unit: 'mm' };
    }
    function dim(key, v, d, percent, pctUnit) {
      const p = dimParse(v, percent), modes = percent ? [['10%', '10%'], ['25%', '25%'], ['50%', '50%'], ['75%', '75%'], ['100%', '100%'], ['exact', 'Exact']] : [['auto', 'Fit to content'], ['exact', 'At least']];
      const units = (percent || pctUnit ? [['%', '%']] : []).concat(DIM_UNITS);
      return `<div class="flex flex-wrap items-center gap-xs" data-dim="${key}"><select data-o="d:${key}" data-part="mode" ${d} aria-label="Size" class="${SEL} flex-1 min-w-[7rem]">${optHtml(modes, p.mode)}</select>
        ${p.mode === 'exact' ? `<input data-o="d:${key}" data-part="amt" type="number" min="0" step="0.1" value="${p.amt}" ${d} aria-label="Amount" class="${INP} w-20"><select data-o="d:${key}" data-part="unit" ${d} aria-label="Units" class="${SEL} w-20">${optHtml(units, p.unit)}</select>` : ''}</div>`;
    }
    function dimRead(panel, key, percent) {
      const wrap = panel.querySelector(`[data-dim="${key}"]`), mode = wrap.querySelector('[data-part="mode"]').value;
      if (mode === 'auto') return ''; if (mode.endsWith('%')) return mode;
      const amt = parseFloat((wrap.querySelector('[data-part="amt"]') || {}).value) || 10, unit = (wrap.querySelector('[data-part="unit"]') || { value: 'mm' }).value;
      return unit === '%' ? amt + '%' : Math.round(toPx(amt, unit)) + 'px';
    }

    /* ---------- Table properties (Design and Layout) ---------- */
    function tableBody() {
      const t = S.sel.el, sec = secOf(t), ed = editable(t), d = ed ? '' : 'disabled', cs = cells(), c0 = cs[0], g = gridOf(t);
      const rows = g.length, cols = g[0] ? g[0].length : 0, linked = t.dataset.linked;
      const num = t.dataset.numbering || 'none', cb = S.cellBorder;
      const hdr = cs.length && cs.every((c) => c.tagName === 'TH');
      const bg = c0 ? hexOf(c0.style.backgroundColor) : '', fg = c0 ? hexOf(c0.style.color) : '';
      const sc = c0 && c0.dataset.sc === '1', tint = (c0 && c0.dataset.tint) || '30';
      const va = (c0 && c0.style.verticalAlign) || 'top', ha = (c0 && c0.style.textAlign) || 'left';
      const bx = c0 ? selBox(g, cs) : null; const cellLabel = cs.length > 1 ? `${cs.length} cells selected` : c0 ? `Row ${bx.r1 + 1}, column ${bx.c1 + 1}` : 'No cell selected';
      const colw = c0 ? (c0.style.width || '') : '', rowh = c0 ? (c0.parentElement.style.height || '') : '';
      const grid = ['top', 'middle', 'bottom'].map((v) => ['left', 'center', 'right'].map((h) => `<button type="button" data-o="t:align" data-v="${v}|${h}" ${d} aria-label="${v} ${h}" aria-pressed="${va === v && ha === h}" class="h-8 rounded-sm border border-light-outline flex items-center justify-center hover:bg-light-surface-subtle aria-pressed:bg-light-primary-container aria-pressed:border-light-primary disabled:opacity-40"><span class="w-2 h-2 rounded-full ${va === v && ha === h ? 'bg-light-primary' : 'bg-light-on-surface-disabled'}"></span></button>`).join('')).join('');
      const cbtn = (v, label, ic) => tbtn('t:cb', ic, label, d, false, '').replace('data-o="t:cb"', `data-o="t:cb" data-v="${v}"`);
      return `${ctx.head('table_chart', 'Table', `${rows} ${rows === 1 ? 'row' : 'rows'} × ${cols} ${cols === 1 ? 'column' : 'columns'} · in ${esc(sec.dataset.title)}`)}
        ${readOnly(t)}
        ${linked ? note(`${icon('link', 14)} Linked to <b>${esc(linked)}</b>. The rows and cells update from the spreadsheet, so they cannot be edited here. You can still change the look. Detach it from the Table controls menu to edit it by hand.`) : ''}
        ${grp('design', 'Design', `
          ${fld('Caption', `<input data-o="t:caption" type="text" value="${esc(t.dataset.caption || '')}" placeholder="Add caption" ${d} class="${INP}">`)}
          ${fld('Style', `<div class="flex items-center gap-sm"><span class="flex-1 text-body-md truncate">${esc(styleName(t.dataset.ts))}</span><button type="button" data-o="t:style" ${d} class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle disabled:opacity-50">${icon('brush', 16)}Change style</button></div>`)}
          <div class="grid grid-cols-3 gap-sm">
            ${fld('Borders', sel('t:border', [['', 'Auto'], ['none', 'None'], 1, 2, 3, 4, 5], t.dataset.border || '', d, 'Table borders'))}
            ${fld('Padding', sel('t:pad', [['', '--Select--'], 0, 1, 2, 3, 4, 5], t.dataset.pad === undefined ? '' : t.dataset.pad, d, 'Table padding'))}
            ${fld('Font size', sel('t:font', [['', '100%']].concat(Array.from({ length: 18 }, (_, i) => [`${10 + i * 5}%`, `${10 + i * 5}%`]).filter((x) => x[0] !== '100%')), t.style.fontSize || '', d, 'Table font size'))}</div>
          ${fld('Numbering', `<div class="flex gap-xs">${sel('t:num', [['none', 'None'], ['auto', 'Auto'], ['manual', 'Manual']], num, d, 'Table numbering')}${num === 'manual' ? `<input data-o="t:numtext" type="text" value="${esc(t.dataset.numtext || '')}" placeholder="Table 4" ${d} aria-label="Manual number" class="${INP} w-28">` : ''}</div>`)}
          <button type="button" data-o="t:clear" ${d} class="w-full inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle disabled:opacity-50" title="Resets style, border, font size, numbering, padding and all cell formatting">${icon('format_clear', 16)}Clear all formatting</button>`)}
        ${grp('cell', `Cell <span class="text-body-sm font-normal text-light-on-surface-muted">· ${cellLabel}</span>`, `
          <label class="flex items-center gap-sm text-body-md mb-sm"><input type="checkbox" data-o="t:header" ${hdr ? 'checked' : ''} ${d} class="rounded-sm border-light-outline-input text-light-primary focus:ring-0">Header cell</label>
          ${fld('Font colour', clrBtn('t:fg', fg, d, 'Font colour'))}
          ${fld('Background', clrBtn('t:bg', sc ? '' : bg, sc ? 'disabled' : d, 'Background colour'))}
          <label class="flex items-center gap-sm text-body-md mb-xs"><input type="checkbox" data-o="t:sc" ${sc ? 'checked' : ''} ${d} class="rounded-sm border-light-outline-input text-light-primary focus:ring-0">Use section colour</label>
          <div class="mb-sm">${sel('t:tint', [['', '--Select tint %--']].concat([10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => [String(n), n + '%'])), sc ? tint : '', sc ? d : 'disabled', 'Tint')}</div>
          ${fld('Text rotation', sel('t:rot', [['0', '0°'], ['90', '90°'], ['180', '180°'], ['270', '270°']], (c0 && c0.dataset.rot) || '0', d, 'Cell text rotation'))}
          ${fld('Cell borders', `<div class="grid grid-cols-[1fr_4.5rem] gap-xs mb-xs">${sel('t:cbstyle', ['Solid', 'Dashed', 'Dotted', 'Double', 'Groove', 'Inset', 'Outset', 'Ridge'].map((x) => [x.toLowerCase(), x]), cb.style, d, 'Border style')}${sel('t:cbwidth', [1, 2, 3, 4, 5].map((n) => [n, n + ' px']), cb.width, d, 'Border width')}</div>
            <div class="mb-xs">${clrBtn('t:cbcolor', cb.color, d, 'Border colour')}</div>
            <div class="flex flex-wrap gap-xs">${cbtn('all', 'All borders', 'border_all')}${cbtn('outer', 'Outer borders', 'border_outer')}${cbtn('inner', 'Inner borders', 'border_inner')}${cbtn('none', 'No borders', 'border_clear')}${cbtn('left', 'Left border', 'border_left')}${cbtn('right', 'Right border', 'border_right')}${cbtn('top', 'Top border', 'border_top')}${cbtn('bottom', 'Bottom border', 'border_bottom')}</div>`)}`)}
        ${grp('layout', 'Layout', `
          ${fld('Table width', dim('tw', t.style.width, d, true))}
          ${fld('Row height', dim('rh', rowh, d, false))}
          ${fld('Column width', dim('cw', colw, d, false, true))}
          <button type="button" data-o="t:distribute" ${d} class="w-full mb-sm inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle disabled:opacity-50">${icon('view_column', 16)}Distribute columns evenly</button>
          ${fld('Contents', `<div class="grid grid-cols-3 gap-xs w-40">${grid}</div>`)}`)}
        <p class="text-body-sm text-light-on-surface-muted">Cell settings apply to the cell with your cursor, or to every cell you have selected. Drag across cells, or hold Shift and click, to select several.</p>`;
    }

    function clearFormatting(t) {
      ['ts', 'border', 'pad', 'numbering', 'numtext', 'align', 'caption'].forEach((k) => t.removeAttribute('data-' + k));
      t.className = ''; t.removeAttribute('class'); t.style.cssText = t.style.width ? `width:${t.style.width}` : 'width:100%';
      t.querySelectorAll('td, th').forEach((c) => { c.removeAttribute('style'); ['sc', 'tint', 'rot'].forEach((k) => c.removeAttribute('data-' + k)); });
      t.querySelectorAll('tr').forEach((r) => r.removeAttribute('style'));
    }
    function paintCellBg(c) {
      if (c.dataset.sc === '1') c.style.backgroundColor = `color-mix(in srgb, var(--tc, #0F7C84) ${c.dataset.tint || 30}%, #fff)`;
    }
    function applyBorders(t, which) {
      const g = gridOf(t), cs = cells(), bx = selBox(g, cs), b = S.cellBorder, v = `${b.width}px ${b.style} ${b.color}`, sides = ['Top', 'Right', 'Bottom', 'Left'];
      cs.forEach((c) => {
        const k = boxOf(g, c), edge = { Top: k.top === bx.r1, Bottom: k.bottom === bx.r2, Left: k.left === bx.c1, Right: k.right === bx.c2 };
        const set = (list, val) => list.forEach((s) => { c.style['border' + s] = val; });
        if (which === 'all') set(sides, v); else if (which === 'outer') set(sides.filter((s) => edge[s]), v); else if (which === 'inner') set(sides.filter((s) => !edge[s]), v);
        else if (which === 'none') set(sides, 'none'); else set(sides.filter((s) => s.toLowerCase() === which && edge[s]), v);
      });
    }
    function tableProp(o, el) {
      const t = curTable(); if (!t) return; const cs = cells(); const val = el.type === 'checkbox' ? el.checked : el.value;
      const each = (fn) => cs.forEach(fn);
      if (o === 't:style') return styleDialog();
      if (o === 't:fg') return colourDialog('Font colour', hexOf(cs[0].style.color), (hex) => { mut(t, () => each((c) => { c.style.color = hex; })); ctx.refresh(); });
      if (o === 't:bg') return colourDialog('Cell background', hexOf(cs[0].style.backgroundColor), (hex) => { mut(t, () => each((c) => { c.style.backgroundColor = hex; delete c.dataset.sc; })); ctx.refresh(); });
      if (o === 't:cbcolor') return colourDialog('Border colour', S.cellBorder.color, (hex) => { S.cellBorder.color = hex || '#32373F'; ctx.renderPanel(); });
      if (o === 't:cbstyle') { S.cellBorder.style = val; return; }
      if (o === 't:cbwidth') { S.cellBorder.width = +val; return; }
      mut(t, () => {
        if (o === 't:caption') { t.dataset.caption = val.trim(); if (!val.trim()) delete t.dataset.caption; }
        else if (o === 't:border') { if (val) t.dataset.border = val; else delete t.dataset.border; }
        else if (o === 't:pad') { if (val !== '') t.dataset.pad = val; else delete t.dataset.pad; }
        else if (o === 't:font') t.style.fontSize = val;
        else if (o === 't:num') { t.dataset.numbering = val; if (val === 'none') delete t.dataset.numbering; }
        else if (o === 't:numtext') t.dataset.numtext = val.trim();
        else if (o === 't:clear') { clearFormatting(t); KS.toast('Formatting cleared. Discard the item if you want the saved version back.'); }
        else if (o === 't:header') each((c) => { if (c.tagName === (val ? 'TH' : 'TD')) return; const n = document.createElement(val ? 'th' : 'td'); [...c.attributes].forEach((a) => n.setAttribute(a.name, a.value)); n.innerHTML = c.innerHTML; c.replaceWith(n); cs[cs.indexOf(c)] = n; S.cellSel = S.cellSel.length ? cs : []; if (S.sel.cell === c) S.sel.cell = n; S.cellSel.forEach((x) => x.classList.add('ks-cellsel')); });
        else if (o === 't:sc') each((c) => { if (val) { c.dataset.sc = '1'; c.dataset.tint = c.dataset.tint || '30'; paintCellBg(c); } else { delete c.dataset.sc; c.style.backgroundColor = ''; } });
        else if (o === 't:tint') each((c) => { if (val) { c.dataset.tint = val; paintCellBg(c); } });
        else if (o === 't:rot') each((c) => { const r = val; if (r === '0') { delete c.dataset.rot; c.style.writingMode = ''; c.style.rotate = ''; } else { c.dataset.rot = r; c.style.writingMode = r === '180' ? '' : 'vertical-rl'; c.style.rotate = r === '270' || r === '180' ? '180deg' : ''; } });
        else if (o === 't:cb') applyBorders(t, el.dataset.v);
        else if (o === 't:align') { const [v, h] = el.dataset.v.split('|'); each((c) => { c.style.verticalAlign = v; c.style.textAlign = h; }); }
        else if (o === 't:distribute') { const g = gridOf(t), w = g[0].length; [...t.rows].forEach((r) => [...r.cells].forEach((c) => { c.style.width = (100 * (c.colSpan || 1) / w).toFixed(3) + '%'; })); KS.toast('Columns are now equal widths.'); }
        else if (o === 'd:tw') { t.style.width = dimRead($('panel'), 'tw', true); }
        else if (o === 'd:rh') { const v = dimRead($('panel'), 'rh', false); const g = gridOf(t), bx = selBox(g, cs); for (let r = bx.r1; r <= bx.r2; r++) t.rows[r].style.height = v; }
        else if (o === 'd:cw') { const v = dimRead($('panel'), 'cw', false); const g = gridOf(t), bx = selBox(g, cs); g.forEach((row) => row.forEach((c, i) => { if (i >= bx.c1 && i <= bx.c2 && (c.colSpan || 1) === 1) c.style.width = v; })); }
      });
      ctx.refresh();
    }

    /* ---------- Images ---------- */
    function imagePicker(title, fig) {
      let chosen = LIBRARY[0].id;
      const list = (q) => LIBRARY.filter((i) => !q || (i.name + ' ' + i.file).toLowerCase().includes(q.toLowerCase())).map((i) => `<li><label class="flex items-center gap-md px-sm py-xs rounded-sm cursor-pointer hover:bg-light-surface-subtle has-[:checked]:bg-light-primary-container">
        <input type="radio" name="lib" value="${i.id}" ${i.id === chosen ? 'checked' : ''} class="text-light-primary focus:ring-0"><img src="${i.src}" alt="" class="w-16 h-11 object-contain rounded-sm border border-light-outline-subtle bg-white">
        <span class="flex-1 min-w-0"><span class="block text-body-md truncate">${esc(i.name)}</span><span class="block text-body-sm text-light-on-surface-muted truncate">${esc(i.file)} · ${i.w} × ${i.h} px · ${fmtKb(i.kb)}</span></span></label></li>`).join('') || '<li class="px-sm py-md text-body-sm text-light-on-surface-muted">No images match.</li>';
      const box = KS.dialog({
        title, confirm: fig ? 'Change image' : 'Insert', size: 'max-w-lg', onClose: keepSel,
        body: `<label for="libQ" class="sr-only">Search images</label><input id="libQ" type="search" placeholder="Search images…" class="${INP} mb-sm"><ul id="libList" class="max-h-72 overflow-y-auto">${list('')}</ul>
          <p class="text-body-sm text-light-on-surface-muted mt-sm">Images live in the content library. Each one has its own version and audit trail.</p>`,
        onConfirm: (b) => {
          const id = (b.querySelector('input[name="lib"]:checked') || {}).value; const im = LIBRARY.find((x) => x.id === id); if (!im) { KS.toast('Choose an image first.'); return false; }
          if (fig) { setImage(fig, im); return; }
          const from = S.lastRange ? S.lastRange.commonAncestorContainer : null; const host = from && (from.nodeType === 1 ? from : from.parentElement);
          if (!host || !host.closest('.ks-body')) { KS.toast('Put your cursor in the content item first.'); return false; }
          const node = ctx.insertBlockAfter(figureHtml(im, { alt: '' }), host); if (!node.nextElementSibling) node.after(Object.assign(document.createElement('p'), { innerHTML: '<br>' })); pin = node; paintNums(); ctx.touch(secOf(node));
          ctx.setSel({ kind: 'image', el: node, secId: secOf(node).dataset.sec }); S.panel = 'props'; ctx.refresh(); updateToolbar();
          KS.toast('Image inserted. Add alt text so it can be read aloud.');
        },
      });
      box.querySelector('#libQ').addEventListener('input', (e) => { box.querySelector('#libList').innerHTML = list(e.target.value); });
      box.querySelector('#libList').addEventListener('change', (e) => { chosen = e.target.value; });
    }
    function setImage(fig, im) {
      mut(fig, () => {
        const img = fig.querySelector('img'), w = parseFloat(img.style.width) || 480;
        img.src = im.src; img.style.width = w + 'px'; img.style.height = Math.round(w * im.h / im.w) + 'px'; fig.dataset.file = im.file;
      }); ctx.refresh();
    }
    function linkDialog(fig) {
      const box = KS.dialog({
        title: fig.dataset.link ? 'Update link' : 'Insert link', confirm: fig.dataset.link ? 'Update' : 'Insert', onClose: keepSel,
        body: `<label for="lkUrl" class="block text-label-md text-light-on-surface-variant mb-xs">Address</label><input id="lkUrl" type="url" value="${esc(fig.dataset.link || '')}" placeholder="https://" class="${INP} mb-md">
          <label class="flex items-center gap-sm text-body-md"><input id="lkNew" type="checkbox" ${fig.dataset.newwin === '1' ? 'checked' : ''} class="rounded-sm border-light-outline-input text-light-primary focus:ring-0">Open in a new window</label>`,
        onConfirm: (b) => { const u = b.querySelector('#lkUrl').value.trim(); if (!u) { KS.toast('Enter an address for the link.'); return false; } mut(fig, () => { fig.dataset.link = u; fig.dataset.newwin = b.querySelector('#lkNew').checked ? '1' : '0'; }); ctx.refresh(); },
      });
      return box;
    }
    const ALIGNS = [['block', 'view_stream', 'Block'], ['block-left', 'align_horizontal_left', 'Block left'], ['block-center', 'align_horizontal_center', 'Block centre'], ['block-right', 'align_horizontal_right', 'Block right'], ['inline-left', 'format_image_left', 'Inline left'], ['inline-center', 'format_align_center', 'Inline centre'], ['inline-right', 'format_image_right', 'Inline right']];
    function alignMenu(btn) {
      const cur = S.sel.el.dataset.align || 'block-center';
      openPop(btn, `<ul>${ALIGNS.map(([v, ic, l]) => mi(v, ic, l, '', v === cur)).join('')}</ul>`, (v) => { mut(S.sel.el, () => { S.sel.el.dataset.align = v; }); ctx.refresh(); });
    }
    function imageBody() {
      const fig = S.sel.el, img = fig.querySelector('img'), sec = secOf(fig), ed = editable(fig), d = ed ? '' : 'disabled';
      const u = S.imgUnit, wpx = parseFloat(img.style.width) || img.naturalWidth || 0, hpx = parseFloat(img.style.height) || img.naturalHeight || 0;
      const file = fig.dataset.file || 'image', lib = LIBRARY.find((x) => x.file === file);
      const warns = [];
      if (Math.max(wpx, hpx) > IMG_SPEC.maxPx) warns.push('Image size is larger than approved size.');
      if (!IMG_SPEC.types.includes(ext(file))) warns.push('Image type is not an approved type.');
      const num = fig.dataset.numbering || 'none', al = fig.dataset.align || 'block-center', dynamic = true;
      const fmtRows = FORMATS.map(([k, l]) => `<li class="flex items-center gap-sm py-xs border-b border-light-outline-subtle text-body-sm"><span class="flex-1 min-w-0"><span class="block">${l}</span><span class="block text-light-on-surface-muted truncate">${fig.dataset['fmt' + k] ? esc(fig.dataset['fmt' + k]) : 'Uses the main image'}</span></span><button type="button" data-o="i:fmt" data-v="${k}" ${d} class="px-sm py-0.5 rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle disabled:opacity-50">Replace</button></li>`).join('');
      return `${ctx.head('image', 'Image', `In ${esc(sec.dataset.title)}`)}
        ${readOnly(fig)}
        ${fld('Name', `<div class="flex items-center gap-sm"><img src="${img.src}" alt="" class="w-12 h-9 object-contain rounded-sm border border-light-outline-subtle bg-white"><div class="flex-1 min-w-0"><p class="text-body-md truncate" title="${esc(file)}">${esc(lib ? lib.name : file)}</p><p class="text-body-sm text-light-on-surface-muted truncate font-mono">${esc(file)}</p></div></div>
          <button type="button" data-o="i:change" ${d} class="w-full mt-sm inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle disabled:opacity-50">${icon('swap_horiz', 16)}Change image</button>`)}
        ${grp('link', 'Link', fig.dataset.link ? `<p class="text-body-sm break-all mb-sm">${esc(fig.dataset.link)}${fig.dataset.newwin === '1' ? ' (new window)' : ''}</p><div class="flex gap-xs"><button type="button" data-o="i:link" ${d} class="flex-1 px-sm py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle disabled:opacity-50">Update link</button><button type="button" data-o="i:unlink" ${d} class="flex-1 px-sm py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle disabled:opacity-50">Remove link</button></div>` : `<button type="button" data-o="i:link" ${d} class="w-full inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle disabled:opacity-50">${icon('link', 16)}Insert link</button>`)}
        ${dynamic ? `<div class="mb-sm border-b border-light-outline-subtle pb-sm"><p class="text-label-lg py-xs">Content by reference</p><button type="button" data-o="i:cbr" ${d} title="Add Content By Reference" class="w-full inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle disabled:opacity-50">${icon('account_tree', 16)}Add content by reference</button><p class="text-body-sm text-light-on-surface-muted mt-xs">Dynamic documents only. Lets a field or data source choose the image at publish.</p></div>` : ''}
        ${grp('details', 'Details', `
          ${fld('Alt text', `<input data-o="i:alt" type="text" value="${esc(img.getAttribute('alt') || '')}" placeholder="Add alt" ${d} class="${INP}">${img.getAttribute('alt') ? '' : `<p class="text-body-sm text-light-warning mt-xs">${icon('warning_amber', 14)} No alt text. People using a screen reader will not know what this shows.</p>`}`)}
          ${fld('Caption', `<input data-o="i:caption" type="text" value="${esc(fig.dataset.caption || '')}" placeholder="Add caption" ${d} class="${INP}">`)}
          ${warns.map((w) => `<p class="flex items-start gap-xs text-body-sm text-light-on-error-container bg-light-error-container rounded-sm px-sm py-xs mb-xs">${icon('error_outline', 16)}<span>${w}</span></p>`).join('')}`)}
        ${grp('size', 'Size', `
          <div class="mb-sm">${sel('i:unit', UNITS, u, d, 'Units')}</div>
          <div class="grid grid-cols-2 gap-sm mb-sm"><div><label for="imgW" class="block text-label-md text-light-on-surface-variant mb-xs">Width</label><input id="imgW" data-o="i:w" type="number" min="1" step="${u === 'px' ? 1 : 0.1}" value="${round(fromPx(wpx, u), u)}" ${d} class="${INP}"></div>
            <div><label for="imgH" class="block text-label-md text-light-on-surface-variant mb-xs">Height</label><input id="imgH" data-o="i:h" type="number" min="1" step="${u === 'px' ? 1 : 0.1}" value="${round(fromPx(hpx, u), u)}" ${d} class="${INP}"></div></div>
          <label class="flex items-center gap-sm text-body-md"><input type="checkbox" data-o="i:keep" ${S.imgKeep ? 'checked' : ''} class="rounded-sm border-light-outline-input text-light-primary focus:ring-0">Keep proportions</label>
          <p class="text-body-sm text-light-on-surface-muted mt-xs">${Math.round(wpx)} × ${Math.round(hpx)} px · approved up to ${IMG_SPEC.maxPx} px</p>`)}
        ${grp('numbering', 'Numbering', `
          <div class="flex gap-xs mb-sm">${sel('i:num', [['none', 'None'], ['auto', 'Auto'], ['manual', 'Manual']], num, d, 'Image numbering')}${num !== 'none' ? sel('i:numtype', [['picture', 'Picture'], ['map', 'Map'], ['figure', 'Figure']], fig.dataset.numtype || 'figure', d, 'Numbering type') : ''}</div>
          ${num === 'manual' ? `<input data-o="i:numtext" type="text" value="${esc(fig.dataset.numtext || '')}" placeholder="Figure 4" ${d} aria-label="Manual number" class="${INP}">` : ''}`)}
        ${grp('layout', 'Layout', `<p class="text-body-sm text-light-on-surface-variant mb-xs">Block sits on its own line. Inline lets text wrap around it.</p><div class="grid grid-cols-4 gap-xs">${ALIGNS.map(([v, ic, l]) => tbtn('i:align', ic, l, d, al === v).replace('data-o="i:align"', `data-o="i:align" data-v="${v}"`)).join('')}</div>`)}
        ${grp('formats', 'Replace image for formats', `<ul>${fmtRows}</ul><p class="text-body-sm text-light-on-surface-muted mt-xs">A different file can be used for each output.</p>`)}`;
    }
    function imageProp(o, el) {
      const fig = S.sel.el; if (!fig || fig.tagName !== 'FIGURE') return; const img = fig.querySelector('img'), val = el.type === 'checkbox' ? el.checked : el.value, u = S.imgUnit;
      if (o === 'i:change') return imagePicker('Change image', fig);
      if (o === 'i:link') return linkDialog(fig);
      if (o === 'i:cbr') return KS.toast('Content by reference swaps this image for a reference to stored content. It is not built in this prototype yet.');
      if (o === 'i:fmt') { const k = el.dataset.v; return imagePickerFormat(fig, k); }
      if (o === 'i:unit') { S.imgUnit = val; return ctx.renderPanel(); }
      if (o === 'i:keep') { S.imgKeep = val; return; }
      mut(fig, () => {
        if (o === 'i:alt') img.setAttribute('alt', val.trim());
        else if (o === 'i:caption') { fig.dataset.caption = val.trim(); if (!val.trim()) delete fig.dataset.caption; }
        else if (o === 'i:unlink') { delete fig.dataset.link; delete fig.dataset.newwin; }
        else if (o === 'i:num') { fig.dataset.numbering = val; if (val === 'none') delete fig.dataset.numbering; }
        else if (o === 'i:numtype') fig.dataset.numtype = val;
        else if (o === 'i:numtext') fig.dataset.numtext = val.trim();
        else if (o === 'i:align') fig.dataset.align = el.dataset.v;
        else if (o === 'i:w' || o === 'i:h') {
          const px = Math.max(1, Math.round(toPx(parseFloat(val) || 1, u))), w0 = parseFloat(img.style.width) || px, h0 = parseFloat(img.style.height) || px;
          if (o === 'i:w') { img.style.width = px + 'px'; if (S.imgKeep) img.style.height = Math.round(px * h0 / w0) + 'px'; }
          else { img.style.height = px + 'px'; if (S.imgKeep) img.style.width = Math.round(px * w0 / h0) + 'px'; }
        }
      });
      ctx.refresh();
    }
    function imagePickerFormat(fig, key) {
      const label = (FORMATS.find((f) => f[0] === key) || [0, key])[1];
      const box = KS.dialog({
        title: `Replace image for ${label}`, confirm: 'Replace', size: 'max-w-lg', onClose: keepSel,
        body: `<ul class="max-h-72 overflow-y-auto">${LIBRARY.map((i, n) => `<li><label class="flex items-center gap-md px-sm py-xs rounded-sm cursor-pointer hover:bg-light-surface-subtle has-[:checked]:bg-light-primary-container"><input type="radio" name="fm" value="${i.file}" ${n === 0 ? 'checked' : ''} class="text-light-primary focus:ring-0"><img src="${i.src}" alt="" class="w-16 h-11 object-contain rounded-sm border border-light-outline-subtle bg-white"><span class="flex-1 min-w-0"><span class="block text-body-md truncate">${esc(i.name)}</span><span class="block text-body-sm text-light-on-surface-muted truncate">${esc(i.file)}</span></span></label></li>`).join('')}</ul>`,
        onConfirm: (b) => { mut(fig, () => { fig.dataset['fmt' + key] = b.querySelector('input[name="fm"]:checked').value; }); ctx.refresh(); },
      });
      return box;
    }

    /* Panel events (tables and images share one handler) */
    const panel = $('panel');
    panel.addEventListener('toggle', (e) => { const g = e.target.dataset && e.target.dataset.g; if (g) OPEN[g] = e.target.open; }, true);
    const route = (e) => {
      const el = e.target.closest('[data-o]'); if (!el) return false;
      const o = el.dataset.o; if (!o.includes(':')) return false;
      if (e.type === 'click' && !(el.tagName === 'BUTTON')) return false;
      if (e.type === 'change' && el.tagName === 'BUTTON') return false;
      if (o.startsWith('t:') || o.startsWith('d:')) tableProp(o, el); else if (o.startsWith('i:')) imageProp(o, el); else return false;
      return true;
    };
    panel.addEventListener('click', route); panel.addEventListener('change', route);

    function normHtml(html) {
      const d = document.createElement('div'); d.innerHTML = html || '';
      d.querySelectorAll('.selected, .ks-cellsel, .ks-flash').forEach((e) => { e.classList.remove('selected', 'ks-cellsel', 'ks-flash'); });
      d.querySelectorAll('[class=""]').forEach((e) => e.removeAttribute('class'));
      d.querySelectorAll('[data-label]').forEach((e) => e.removeAttribute('data-label'));
      return d.innerHTML;
    }

    const I = { ALIGNS, S, ctx, page, $, hooks, secOf, editable, reason, mut, curTable, cells, clearCellSel, caretIn, setRange, keepSel, openPop, closePop, mi, mh, tableOp, setStyle, styleName, applyBorders, colourDialog, hexOf, clrName, imagePicker, linkDialog, removeImage, insertTableAt, insertTableDialog, splitDialog, styleDialog, detachTable, paintNums, setPin: (f) => { pin = f; }, registerPop: (el) => { closePop(); pop = el; }, updateToolbar };
    return { I, detect, tableBody, imageBody, updateToolbar, insertTableDialog, insertTableAt, insertImageDialog: () => imagePicker('Insert image'), paintNums, normHtml, clearCellSel };
  }

  window.KSEditorObjects = { create, figureHtml, LIBRARY, H: { gridOf, boxOf, selBox, mergeable, splittableAt, insertRow, insertColumn, insertRowAt, insertColumnAt, deleteRows, deleteColumns, mergeCells, splitCell, splitTable, styleParts, PALETTE, TYPES, COLOURS, ALIGNS: null, UNITS, toPx, fromPx, round } };
})();
