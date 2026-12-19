/* Browse screen: find documents, reusable content and forms, in folders or across all of them.

   Built from two references:
   - the Keystone review mock-up (keystone26-review.vercel.app/browse): a folders panel on the left, a search box,
     All / Issues / Documents / Content / Forms tabs, Classification / Owner / Category filters, a View menu
     (Table or Cards, grouped Flat, Library, Owner or Type) and rows that carry a classification and a status.
   - Keystone's own folder model: documents live in folders, and a folder's subfolders belong to it.
   Unlike the mock-up, the folder tree opens and filters the list, and the folder path above the editors links here
   (browse.html?folder=<path>).

   The folders, documents and people are made-up sample data. KSBrowse.mount(element). */
(() => {
  'use strict';
  const KS = window.KS, { esc, icon } = KS;

  /* ---------- Sample folders ---------- */
  const FOLDER_DEFS = [
    ['Uploads', []],
    ['Root', [
      ['00. CAB Demo', [['Fact sheets'], ['Shared', [['Disclaimers']]], ['Images', [['Charts']]], ['Data'], ['Archive']]],
      ['Product disclosure', [['Master shells'], ['TMD'], ['Reusable content']]],
      ['Clause banks', [['Privacy']]],
      ['Reports'], ['Packages'], ['Investor comms'], ['Member comms'], ['Forms'], ['Templates'], ['Adviser'],
    ]],
    ['Planning Scheme: arat - Ararat', [['Amendments', [['Superseded']]], ['Ordinance'], ['Maps and illustrations']]],
  ];
  const build = (defs, parent) => defs.map(([name, kids = []]) => {
    const path = `${parent}${name}\\`;
    return { name, path, kids: build(kids, path) };
  });
  const TREE = build(FOLDER_DEFS, '\\');
  const flat = (nodes) => nodes.flatMap((n) => [n, ...flat(n.kids)]);
  const NODES = flat(TREE), NODE = (p) => NODES.find((n) => n.path === p);
  const ancestors = (p) => NODES.filter((n) => p.startsWith(n.path) && n.path !== p);

  /* ---------- Sample items ---------- */
  const R = '\\Root\\', CAB = `${R}00. CAB Demo\\`, PD = `${R}Product disclosure\\`, PS = '\\Planning Scheme: arat - Ararat\\';
  const CATS = ['Clause banks', 'Master shells', 'Documents', 'Content', 'Forms', 'Templates'];
  const TAB_OF = { 'Clause banks': 'content', Content: 'content', 'Master shells': 'documents', Documents: 'documents', Forms: 'forms', Templates: 'templates' };
  /* id, name, meta, type, modified, classification, status, owner, folder, category, extras */
  const I = (id, name, meta, type, modified, cls, status, owner, folder, cat, x = {}) => ({ id, name, meta, type, modified, cls, status, owner, folder, cat, ...x });
  const ITEMS = [
    I('c1', 'Additional explanation of fees', 'Investment · Disclosure', 'Document', '2025-11-11', 'Internal', 'Approved', 'Joe Bishop', `${R}Clause banks\\`, 'Clause banks'),
    I('c2', 'Risk profile clause set', 'Risk · Cross-product', 'Document', '2025-09-29', 'Internal', 'Approved', 'Elaine Poh', `${R}Clause banks\\`, 'Clause banks', { fav: true }),
    I('c3', 'Indirect cost ratio language', 'Fees · Investment', 'Document', '2026-04-18', 'Internal', 'In review', 'Sarah Chen', `${R}Clause banks\\`, 'Clause banks', { issue: 'Approval is overdue by 6 days' }),
    I('c4', 'Cooling-off period wording', 'Disclosure · Cross-product', 'Document', '2024-03-17', 'Internal', 'Approved', 'Elaine Poh', `${R}Clause banks\\`, 'Clause banks'),
    I('c5', 'Complaints and disputes clause', 'Governance · Cross-product', 'Document', '2025-02-10', 'Internal', 'Approved', 'Sarah Chen', `${R}Clause banks\\`, 'Clause banks'),
    I('m1', 'Investment master shell', 'PDS shell · 2026', 'Document', '2026-02-03', 'Internal', 'Locked', 'Joe Bishop', `${PD}Master shells\\`, 'Master shells', { fav: true }),
    I('m2', 'Super short-form shell (draft)', 'PDS shell · 2026', 'Document', '2026-04-21', 'Confidential', 'Draft', 'Elaine Poh', `${PD}Master shells\\`, 'Master shells', { fav: true }),
    I('m3', 'TMD shell — distributor controls', 'TMD shell · 2026', 'Document', '2026-03-10', 'Internal', 'Approved', 'David Kim', `${PD}Master shells\\`, 'Master shells'),
    I('m4', 'Climate disclosure shell', 'Climate · 2026', 'Document', '2026-04-29', 'Internal', 'In review', 'Scott Marshall', `${PD}Master shells\\`, 'Master shells'),
    I('m5', 'Allocated pension shell (legacy)', 'PDS shell · 2023', 'Document', '2023-11-01', 'Internal', 'Approved', 'Joe Bishop', `${PD}Master shells\\`, 'Master shells'),
    I('d1', 'PDS — Growth Fund (2026 Q2)', 'Investment · Current', 'PDF', '2026-04-30', 'Public', 'Approved', 'Priya Naidoo', PD, 'Documents', { fav: true }),
    I('d2', 'PDS — Growth Fund (2025 Q4)', 'Investment · Superseded', 'PDF', '2025-12-18', 'Public', 'Approved', 'Priya Naidoo', PD, 'Documents'),
    I('d3', 'TMD — Growth Fund (2026 Q2)', 'TMD · Current', 'PDF', '2026-04-27', 'Public', 'Approved', 'Marcus Chen', `${PD}TMD\\`, 'Documents', { fav: true, issue: 'Verification failed: 2 of 14 checks' }),
    I('d4', 'PDS — Conservative Fund (2026 Q1)', 'Investment · Current', 'PDF', '2026-03-14', 'Public', 'Approved', 'Aisha Patel', PD, 'Documents'),
    I('d7', 'Fees and costs summary — Growth Fund', 'Fees · Current', 'PDF', '2026-10-14', 'Public', 'Approved', 'Priya Naidoo', PD, 'Documents'),
    I('d5', 'Climate Disclosure Report 2026', 'Climate · Annual', 'PDF', '2026-04-29', 'Internal', 'In review', 'Scott Marshall', `${R}Reports\\`, 'Documents'),
    I('d6', 'TMD breach register — Q1 2026', 'TMD · Internal', 'XLSX', '2026-03-30', 'Confidential', 'Approved', 'Marcus Chen', `${R}Reports\\`, 'Documents'),
    I('n1', 'BNZ KiwiSaver — Hampton balanced PDS', 'KiwiSaver · DDO BNZ', 'Document', '2024-08-03', 'Internal', 'Approved', 'Joe Bishop', `${PD}Reusable content\\`, 'Content'),
    I('n2', 'Balanced PDS — XML Rolls', 'DDO', 'XML', '2024-11-30', 'Internal', 'Approved', 'Joe Bishop', `${PD}Reusable content\\`, 'Content'),
    I('n3', 'Super PDS', 'v1.0 · 21 Sep 2023', 'Document', '2023-09-20', 'Internal', 'Approved', 'Elaine Poh', `${PD}Reusable content\\`, 'Content'),
    I('n4', 'Super short-form', 'v1.0 · 07 Jan 2023', 'Document', '2023-01-06', 'Internal', 'Approved', 'Scott Marshall', `${PD}Reusable content\\`, 'Content'),
    I('n5', 'Risk profile descriptions', 'Cross-product reference', 'Document', '2026-04-19', 'Internal', 'Approved', 'Priya Naidoo', `${PD}Reusable content\\`, 'Content', { fav: true }),
    I('n6', 'Investment strategy — Growth', 'KS-CON-1244', 'Document', '2026-04-11', 'Internal', 'Approved', 'Aisha Patel', `${PD}Reusable content\\`, 'Content', { fav: true }),
    I('n7', 'Insurance in super — standard block', 'Insurance · Super', 'Document', '2024-05-26', 'Internal', 'Approved', 'Elaine Poh', `${PD}Reusable content\\`, 'Content'),
    I('n8', 'Transition to retirement wording', 'Pension · Super', 'Document', '2025-01-15', 'Internal', 'Approved', 'Scott Marshall', `${PD}Reusable content\\`, 'Content'),
    I('n9', 'Fee example table — 2023 basis', 'Fees · Superseded basis', 'XLSX', '2023-06-29', 'Internal', 'Approved', 'Sarah Chen', `${PD}Reusable content\\`, 'Content'),
    I('f1', 'Distributor onboarding form (2026)', 'TMD · Distributor controls', 'FORM', '2026-04-03', 'Confidential', 'Approved', 'Marcus Chen', `${R}Forms\\`, 'Forms', { fav: true }),
    I('f2', 'Application form — Growth', 'KS-FRM-3041', 'FORM', '2025-11-21', 'Public', 'Approved', 'David Kim', `${R}Forms\\`, 'Forms'),
    I('f3', 'Withdrawal form — All funds', 'KS-FRM-3088', 'FORM', '2025-09-17', 'Public', 'Approved', 'David Kim', `${R}Forms\\`, 'Forms'),
    I('f4', 'Beneficiary nomination form (2024)', 'KS-FRM-2977', 'FORM', '2024-09-08', 'Public', 'Approved', 'David Kim', `${R}Forms\\`, 'Forms'),
    I('t1', 'PDS publication template', 'Approved · Q2 cycle', 'Document', '2026-01-29', 'Internal', 'Approved', 'Sarah Chen', `${R}Templates\\`, 'Templates', { fav: true }),
    I('t2', 'TMD review template', 'Approved · Quarterly', 'Document', '2026-02-13', 'Internal', 'Approved', 'Marcus Chen', `${R}Templates\\`, 'Templates'),
    I('t3', 'Climate report template', 'Approved · Annual', 'Document', '2026-03-21', 'Internal', 'Approved', 'Scott Marshall', `${R}Templates\\`, 'Templates'),
    I('t4', 'Stakeholder communication template', 'Draft · Pending approval', 'Document', '2026-04-24', 'Internal', 'Draft', 'Elaine Poh', `${R}Templates\\`, 'Templates'),
    I('t5', 'Annual report template (2023)', 'Superseded · Annual', 'Document', '2023-04-11', 'Internal', 'Approved', 'Scott Marshall', `${R}Templates\\`, 'Templates'),
    I('p1', 'Disclosure roll: Q2 2026', 'Package · 12 documents', 'Document', '2026-12-02', 'Internal', 'Approved', 'Michael Torres', `${R}Packages\\`, 'Documents'),
    I('v1', 'Quarterly Investor Update Q4', 'Investor update · Scheduled', 'Document', '2026-11-30', 'Internal', 'In review', 'Sarah Chen', `${R}Investor comms\\`, 'Documents'),
    I('v2', 'Member Booklet 2026', 'Member communication', 'PDF', '2026-11-30', 'Public', 'Draft', 'Priya Nair', `${R}Member comms\\`, 'Documents'),
    I('v3', 'Adviser Product Guide', 'Adviser · Current', 'PDF', '2026-11-27', 'Public', 'Approved', 'Aisha Patel', `${R}Adviser\\`, 'Documents'),
    /* The sample document in the full editor, and what sits around it */
    I('2749165', 'MyOrg Monthly Fact Sheet Foundation Document', 'Foundation document · v0.11', 'Document', '2026-12-03', 'Internal', 'Draft', 'Jennifer Park', CAB, 'Documents', { fav: true, href: 'editor.html' }),
    I('2749166', 'MyOrg Quarterly Fact Sheet Foundation Document', 'Foundation document · v0.4', 'Document', '2026-11-24', 'Internal', 'Draft', 'Sarah Chen', CAB, 'Documents'),
    I('2749168', 'Fact sheet publishing checklist', 'Process · Monthly', 'Document', '2026-11-12', 'Internal', 'Approved', 'Priya Nair', CAB, 'Documents'),
    I('2749201', 'MyOrg Balanced Fund fact sheet', 'Fact sheet · Current', 'PDF', '2026-11-30', 'Public', 'Approved', 'Sarah Chen', `${CAB}Fact sheets\\`, 'Documents'),
    I('2749202', 'MyOrg Conservative Balanced Fund fact sheet', 'Fact sheet · Current', 'PDF', '2026-11-30', 'Public', 'Approved', 'Sarah Chen', `${CAB}Fact sheets\\`, 'Documents'),
    I('2749203', 'MyOrg Growth Fund fact sheet', 'Fact sheet · Current', 'PDF', '2026-11-30', 'Public', 'Approved', 'Michael Torres', `${CAB}Fact sheets\\`, 'Documents'),
    I('2749142', 'Fund Overview', 'Reusable content · Used in 14 documents', 'Document', '2026-11-17', 'Internal', 'Draft', 'Jennifer Park', `${CAB}Shared\\`, 'Content', { href: 'editor.html?item=overview' }),
    I('2749151', 'Key Facts', 'Reusable content · Table', 'Document', '2026-11-18', 'Internal', 'Locked', 'Sarah Chen', `${CAB}Shared\\`, 'Content', { href: 'editor.html?item=facts' }),
    I('2749171', 'How the fund is invested', 'Reusable content · Chart', 'Document', '2026-11-10', 'Internal', 'Approved', 'Michael Torres', `${CAB}Shared\\`, 'Content', { href: 'editor.html?item=structure' }),
    I('2749160', 'Past performance warning', 'Warning · Used in 22 documents', 'Document', '2026-08-04', 'Internal', 'Approved', 'Priya Nair', `${CAB}Shared\\Disclaimers\\`, 'Content'),
    I('2749161', 'General advice warning', 'Warning · Used in 22 documents', 'Document', '2026-08-04', 'Internal', 'Approved', 'Priya Nair', `${CAB}Shared\\Disclaimers\\`, 'Content'),
    I('2749300', 'MyOrg logo', 'Image · 300 × 120', 'SVG', '2026-02-02', 'Public', 'Approved', 'Sarah Chen', `${CAB}Images\\`, 'Content'),
    I('2749310', 'Target asset mix', 'Chart · 520 × 270', 'SVG', '2026-11-05', 'Public', 'Approved', 'Michael Torres', `${CAB}Images\\Charts\\`, 'Content'),
    I('2749311', 'Returns by period', 'Chart · 520 × 270', 'SVG', '2026-11-05', 'Public', 'Approved', 'Michael Torres', `${CAB}Images\\Charts\\`, 'Content'),
    I('2749301', 'Fee schedule 2026.xlsx', 'Linked spreadsheet', 'XLSX', '2026-10-28', 'Internal', 'Approved', 'Sarah Chen', `${CAB}Data\\`, 'Documents'),
    I('2749302', 'Ten-year returns model', 'Linked spreadsheet', 'XLSX', '2026-10-28', 'Internal', 'Approved', 'Michael Torres', `${CAB}Data\\`, 'Documents'),
    I('u1', 'Signed application form (scan)', 'Uploaded · 5.2 MB', 'TIF', '2026-12-01', 'Confidential', 'Draft', 'Jennifer Park', '\\Uploads\\', 'Documents'),
    I('u2', 'Board pack notes', 'Uploaded · 84 KB', 'Document', '2026-11-29', 'Internal', 'Draft', 'Jennifer Park', '\\Uploads\\', 'Documents'),
    I('u3', 'Fund photo', 'Uploaded · 1.1 MB', 'JPG', '2026-11-27', 'Public', 'Draft', 'Jennifer Park', '\\Uploads\\', 'Content'),
    /* The planning scheme the DTP editor holds */
    I('9801592', 'Amendment C49arat', 'Planning scheme amendment · v0.5', 'Document', '2026-12-02', 'Internal', 'Draft', 'Jennifer Park', PS, 'Documents', { fav: true, href: 'editor-dtp.html' }),
    I('9801600', 'Explanatory report', 'Planning scheme amendment', 'Document', '2026-11-20', 'Internal', 'In review', 'Priya Nair', PS, 'Documents'),
    I('9801577', 'Amendment C48arat', 'Planning scheme amendment · v1.0', 'Document', '2026-09-14', 'Public', 'Approved', 'Priya Nair', `${PS}Amendments\\`, 'Documents'),
    I('9801455', 'Amendment C46arat', 'Planning scheme amendment · v1.0', 'Document', '2025-12-02', 'Public', 'Approved', 'Michael Torres', `${PS}Amendments\\Superseded\\`, 'Documents'),
    I('9801410', 'Amendment C41arat', 'Planning scheme amendment · v1.0', 'Document', '2024-10-21', 'Public', 'Approved', 'Michael Torres', `${PS}Amendments\\Superseded\\`, 'Documents'),
    I('9801201', 'Clause 42.03 Significant Landscape Overlay', 'Ordinance · Clause', 'Document', '2026-06-18', 'Public', 'Approved', 'Priya Nair', `${PS}Ordinance\\`, 'Content'),
    I('9801202', 'Schedule 1 to Clause 42.03', 'Ordinance · Schedule', 'Document', '2026-12-02', 'Public', 'Draft', 'Jennifer Park', `${PS}Ordinance\\`, 'Content', { href: 'editor-dtp.html' }),
    I('9801203', 'Schedule 2 to Clause 42.03', 'Ordinance · Schedule', 'Document', '2026-12-02', 'Public', 'Draft', 'Jennifer Park', `${PS}Ordinance\\`, 'Content', { href: 'editor-dtp.html' }),
    I('9801700', 'Street edge and rear setback illustration', 'Image · 1107 × 579', 'JPG', '2026-11-25', 'Public', 'Approved', 'Michael Torres', `${PS}Maps and illustrations\\`, 'Content'),
    I('9801701', 'Significant Landscape Overlay map', 'Map · PDF', 'PDF', '2026-03-09', 'Public', 'Approved', 'Michael Torres', `${PS}Maps and illustrations\\`, 'Content'),
  ];
  let OWNERS = [...new Set(ITEMS.map((i) => i.owner))].sort();
  const CLASSES = ['Public', 'Internal', 'Confidential'];
  const TYPE_ICON = { Document: ['description', 'text-[#2B579A]'], PDF: ['picture_as_pdf', 'text-light-error'], XLSX: ['table_chart', 'text-light-success'], XML: ['code', 'text-light-on-surface-variant'], FORM: ['dynamic_form', 'text-[#7A3FB5]'], SVG: ['image', 'text-light-primary'], PNG: ['image', 'text-light-primary'], JPG: ['image', 'text-light-primary'], TIF: ['image', 'text-light-primary'] };
  const CLS_STYLE = { Public: ['public', 'bg-light-success-container text-light-on-success-container'], Internal: ['lock', 'bg-light-info-container text-light-on-info-container'], Confidential: ['lock', 'bg-light-warning-container text-light-on-warning-container'] };
  const STATUS_STYLE = { Approved: 'bg-light-success-container text-light-on-success-container', 'In review': 'bg-light-warning-container text-light-on-warning-container', Draft: 'bg-light-surface-subtle border border-light-outline-subtle text-light-on-surface-variant', Locked: 'bg-[#E3EAF0] text-[#3F5361]' };
  const TABS = [['all', 'All', 'list'], ['issues', 'Issues', 'error_outline'], ['documents', 'Documents', 'description'], ['content', 'Content', 'link'], ['forms', 'Forms', 'dynamic_form']];
  const GROUPS = [['flat', 'Flat', 'list'], ['library', 'Library', 'inventory_2'], ['owner', 'Owner', 'person'], ['type', 'Type', 'account_tree']];
  const COLS = [['name', 'File name'], ['type', 'File type'], ['modified', 'Date modified'], ['cls', 'Classification'], ['status', 'State']];

  /* ---------- Layout: widths you can drag (kept for next time) ---------- */
  const DEF = { wL: 288, wP: 360, cols: { name: 300, type: 100, modified: 130, cls: 135, status: 110 } };
  const LIM = { wL: [200, 520], wP: [300, 640], col: 70, colMax: 700, actions: 130 };
  const LAY_KEY = 'ks.browse.layout';
  const lay = (() => { let o = {}; try { o = JSON.parse(localStorage.getItem(LAY_KEY)) || {}; } catch (e) { /* not available */ } return { wL: +o.wL || DEF.wL, wP: +o.wP || DEF.wP, cols: { ...DEF.cols, ...(o.cols || {}) } }; })();
  const saveLay = () => { try { localStorage.setItem(LAY_KEY, JSON.stringify(lay)); } catch (e) { /* not available */ } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));

  /* ---------- State ---------- */
  const st = { folder: 'all', include: true, tab: 'all', q: '', cls: new Set(), owner: new Set(), cat: new Set(), layout: 'table', group: 'flat', sort: { k: 'modified', dir: -1 }, open: new Set(['\\Root\\']), treeQ: '', treeFilter: false, panel: true, menu: null, sel: null, fresh: new Set(), aiOn: false, ai: null, aiOrder: false };
  /* AI search (browse-ai.js): a plain English question read as filters and keywords */
  let AIS = null;
  const aiActive = () => !!(st.aiOn && st.ai);
  const inFolder = (it) => {
    if (aiActive() && AIS.hasFolder(st.ai)) return true; /* a folder named in the question replaces the folder you had open */
    if (st.folder === 'all') return true;
    if (st.folder === 'fav') return !!it.fav;
    return st.include ? it.folder.startsWith(st.folder) : it.folder === st.folder;
  };
  const textOf = (it) => `${it.name} ${it.meta} ${it.owner} ${it.type} ${it.cat} ${it.cls} ${it.status}`.toLowerCase();
  const passes = (it, skipTab) => inFolder(it)
    && (aiActive() ? AIS.test(st.ai, it).ok : (!st.q || st.q.toLowerCase().split(/\s+/).every((w) => textOf(it).includes(w))))
    && (!st.cls.size || st.cls.has(it.cls)) && (!st.owner.size || st.owner.has(it.owner)) && (!st.cat.size || st.cat.has(it.cat))
    && (skipTab || st.tab === 'all' || (st.tab === 'issues' ? !!it.issue : TAB_OF[it.cat] === st.tab));
  const countUnder = (path) => ITEMS.filter((it) => it.folder.startsWith(path)).length;
  const fmt = (iso) => KS.fmtDate(iso);
  const cmp = (a, b) => {
    const { k, dir } = st.sort, va = a[k], vb = b[k];
    return (String(va).localeCompare(String(vb), undefined, { numeric: true }) || a.name.localeCompare(b.name)) * dir;
  };

  /* ---------- Pieces ---------- */
  const solidIcon = (name, size, cls = '') => `<span class="material-symbols-outlined ${cls}" style="font-size:${size}px;font-variation-settings:'FILL' 1" aria-hidden="true">${name}</span>`;
  const fileIcon = (it) => { const [ic, cls] = TYPE_ICON[it.type] || TYPE_ICON.Document; return icon(ic, 22, cls); };
  const clsChip = (c) => `<span class="inline-flex items-center gap-xs px-sm py-xs rounded-sm text-label-sm whitespace-nowrap ${CLS_STYLE[c][1]}">${icon(CLS_STYLE[c][0], 12)}${esc(c)}</span>`;
  const statusChip = (s) => `<span class="inline-flex items-center px-sm py-xs rounded-sm text-label-sm whitespace-nowrap ${STATUS_STYLE[s]}">${esc(s)}</span>`;
  const issueMark = (it) => (it.issue ? `<span class="inline-flex shrink-0" title="${esc(it.issue)}">${icon('error', 16, 'text-light-error')}<span class="sr-only">Issue: ${esc(it.issue)}</span></span>` : '');
  const actions = (it) => `<div class="flex items-center justify-end gap-xs">
      <button type="button" data-open="${it.id}" aria-label="Open ${esc(it.name)}" title="Open" class="w-8 h-8 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('open_in_new', 18)}</button>
      <button type="button" data-fav="${it.id}" aria-pressed="${!!it.fav}" aria-label="${it.fav ? 'Remove' : 'Add'} ${esc(it.name)} ${it.fav ? 'from' : 'to'} favourites" title="${it.fav ? 'Remove from favourites' : 'Add to favourites'}" class="w-8 h-8 rounded-sm flex items-center justify-center hover:bg-light-surface-subtle ${it.fav ? 'text-light-primary' : 'text-light-on-surface-variant'}"><span class="material-symbols-outlined" style="font-size:18px;font-variation-settings:'FILL' ${it.fav ? 1 : 0}" aria-hidden="true">star</span></button>
      <button type="button" data-more="${it.id}" aria-haspopup="menu" aria-label="More actions for ${esc(it.name)}" title="More actions" class="w-8 h-8 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('more_vert', 18)}</button></div>`;

  const nameCell = (it) => `<div class="flex items-center gap-md min-w-0">${fileIcon(it)}
      <div class="min-w-0"><div class="flex items-center gap-xs min-w-0"><button type="button" data-open="${it.id}" ${st.sel === it.id ? 'aria-current="true"' : ''} class="text-title-sm text-light-on-surface truncate text-left hover:underline hover:text-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm">${esc(it.name)}</button>${issueMark(it)}</div>
        <p class="text-body-sm text-light-on-surface-muted truncate">${esc(it.meta)} · ${esc(it.owner)}</p>${aiActive() ? AIS.whyLine(st.ai, it) : ''}</div></div>`;
  const row = (it) => `<tr data-row="${it.id}" class="border-t border-light-outline-subtle cursor-pointer ${st.sel === it.id ? 'bg-light-primary-container' : st.fresh.has(it.id) ? 'bg-light-success-container' : 'hover:bg-light-surface-subtle'}">
      <td class="px-md py-sm overflow-hidden">${nameCell(it)}</td>
      <td class="px-md py-sm text-body-md overflow-hidden text-ellipsis whitespace-nowrap">${esc(it.type)}</td>
      <td class="px-md py-sm text-body-md whitespace-nowrap tabular-nums overflow-hidden text-ellipsis">${esc(fmt(it.modified))}</td>
      <td class="px-md py-sm overflow-hidden">${clsChip(it.cls)}</td>
      <td class="px-md py-sm overflow-hidden">${statusChip(it.status)}</td>
      <td class="px-md py-sm">${actions(it)}</td></tr>`;
  const card = (it) => `<article data-row="${it.id}" class="rounded-md border p-md flex flex-col gap-sm cursor-pointer ${st.sel === it.id ? 'border-light-primary bg-light-primary-container' : 'border-light-outline-subtle bg-light-surface hover:border-light-outline'}">
      <div class="flex items-start gap-sm">${fileIcon(it)}<div class="min-w-0 flex-1"><div class="flex items-center gap-xs"><button type="button" data-open="${it.id}" class="text-title-md text-left hover:underline hover:text-light-primary rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${esc(it.name)}</button>${issueMark(it)}</div>
        <p class="text-body-sm text-light-on-surface-muted">${esc(it.meta)}</p>${aiActive() ? AIS.whyLine(st.ai, it) : ''}</div></div>
      <div class="flex flex-wrap items-center gap-xs">${clsChip(it.cls)}${statusChip(it.status)}<span class="inline-flex items-center px-sm py-xs rounded-sm text-label-sm bg-light-surface-subtle text-light-on-surface-variant">${esc(it.type)}</span></div>
      <div class="mt-auto pt-sm border-t border-light-outline-subtle flex items-center justify-between gap-sm"><span class="text-body-sm text-light-on-surface-muted truncate">${esc(it.owner)} · ${esc(fmt(it.modified))}</span>${actions(it)}</div></article>`;

  const groupsOf = (list) => {
    if (st.group === 'flat') return [[null, list]];
    const key = { library: (i) => i.cat, owner: (i) => i.owner, type: (i) => i.type }[st.group];
    const names = [...new Set(list.map(key))];
    if (st.group === 'library') names.sort((a, b) => CATS.indexOf(a) - CATS.indexOf(b)); else names.sort();
    return names.map((n) => [n, list.filter((i) => key(i) === n)]);
  };
  const head = ([k, l]) => {
    const on = st.sort.k === k && !(aiActive() && st.aiOrder);
    return `<th scope="col" aria-sort="${on ? (st.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}" class="relative overflow-hidden px-md py-sm text-left text-label-md font-semibold text-light-on-surface bg-light-surface border-b border-light-outline-subtle">
      <button type="button" data-sort="${k}" class="inline-flex items-center gap-xs hover:text-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm">${l}${icon(on ? (st.sort.dir > 0 ? 'arrow_upward' : 'arrow_downward') : 'unfold_more', 14, on ? 'text-light-primary' : 'text-light-on-surface-muted')}</button>
      <div role="separator" tabindex="0" data-colrz="${k}" aria-orientation="vertical" aria-label="Resize the ${esc(l)} column. Drag, or use the left and right arrow keys. Double-click to reset." aria-valuemin="${LIM.col}" aria-valuemax="${LIM.colMax}" aria-valuenow="${lay.cols[k]}" title="Drag to resize" class="absolute top-0 right-0 h-full w-2 cursor-col-resize hover:bg-light-primary/40 focus-visible:bg-light-primary/60 focus-visible:outline-none"></div></th>`;
  };

  const tableW = () => `width:max(100%,${COLS.reduce((n, [k]) => n + lay.cols[k], 0) + LIM.actions}px)`;

  /* ---------- Painting ---------- */
  let root;
  const $ = (sel) => root.querySelector(sel);

  function paintTree() {
    const q = st.treeQ.trim().toLowerCase();
    const show = (n) => !q || n.name.toLowerCase().includes(q) || n.kids.some(show);
    const sel = (key, label, ic, count, pad = 0, extra = '') => {
      const on = st.folder === key;
      return `<button type="button" data-folder="${esc(key)}" ${on ? 'aria-current="true"' : ''} class="flex-1 min-w-0 flex items-center gap-sm py-xs pr-sm rounded-sm text-left text-body-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary ${on ? 'bg-light-primary-container text-light-on-primary-container font-semibold' : 'hover:bg-light-surface-subtle'}" style="padding-left:${6 + pad}px">
        ${solidIcon(ic, 20, on ? 'text-light-primary' : extra || 'text-[#F5A524]')}<span class="truncate">${esc(label)}</span><span class="ml-auto text-label-sm text-light-on-surface-muted tabular-nums">${count}</span></button>`;
    };
    const node = (n, depth) => {
      if (!show(n)) return '';
      const kids = n.kids.filter(show), open = q ? true : st.open.has(n.path);
      return `<li><div class="flex items-center">${kids.length || n.kids.length ? `<button type="button" data-expand="${esc(n.path)}" aria-expanded="${open}" aria-label="${open ? 'Collapse' : 'Expand'} ${esc(n.name)}" class="w-6 h-6 shrink-0 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle" style="margin-left:${depth * 14}px">${icon(open ? 'expand_more' : 'chevron_right', 18)}</button>` : `<span class="w-6 shrink-0" style="margin-left:${depth * 14}px"></span>`}
        ${sel(n.path, n.name, open && n.kids.length ? 'folder_open' : 'folder', countUnder(n.path), 0)}</div>
        ${open && kids.length ? `<ul>${kids.map((k) => node(k, depth + 1)).join('')}</ul>` : ''}</li>`;
    };
    const favCount = ITEMS.filter((i) => i.fav).length;
    $('#bw-tree').innerHTML = `<ul class="flex flex-col gap-0.5">
      <li><div class="flex items-center"><span class="w-6 shrink-0"></span>${sel('fav', 'Favourites', 'star', favCount, 0, 'text-[#F5A524]')}</div></li>
      ${TREE.map((n) => node(n, 0)).join('') || '<li class="px-sm py-sm text-body-sm text-light-on-surface-muted">No folder matches.</li>'}</ul>`;
    const all = $('#bw-all'); all.setAttribute('aria-current', String(st.folder === 'all'));
    all.className = `flex-1 min-w-0 h-8 flex items-center gap-sm px-sm rounded-sm text-left text-title-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary ${st.folder === 'all' ? 'bg-light-primary-container text-light-on-primary-container' : 'hover:bg-light-surface-subtle'}`;
  }

  function crumb() {
    if (st.folder === 'all') return `<span class="text-body-sm text-light-on-surface-variant">All folders</span>`;
    if (st.folder === 'fav') return `<span class="text-body-sm text-light-on-surface-variant">Favourites</span>`;
    const parts = st.folder.split('\\').filter(Boolean);
    let acc = '\\';
    return `<nav aria-label="Folder path" class="flex flex-wrap items-center gap-x-xs font-mono text-mono-sm text-light-on-surface-muted"><span aria-hidden="true">\\</span>${parts.map((p, i) => {
      acc += p + '\\';
      const last = i === parts.length - 1;
      return `${last ? `<span class="text-light-on-surface font-semibold" aria-current="page">${esc(p)}</span>` : `<button type="button" data-folder="${esc(acc)}" class="hover:underline hover:text-light-primary rounded-sm">${esc(p)}</button>`}<span aria-hidden="true">\\</span>`;
    }).join('')}</nav>`;
  }

  function paintResults() {
    /* Tab counts follow the folder, search and filters, so each tab says what you would get */
    const scope = ITEMS.filter((i) => passes(i, true));
    const n = { all: scope.length, issues: scope.filter((i) => i.issue).length, documents: 0, content: 0, forms: 0 };
    scope.forEach((i) => { if (n[TAB_OF[i.cat]] !== undefined) n[TAB_OF[i.cat]]++; });
    $('#bw-tabs').innerHTML = TABS.map(([k, l, ic]) => `<button type="button" role="tab" aria-selected="${st.tab === k}" data-tab="${k}" tabindex="${st.tab === k ? 0 : -1}" class="inline-flex items-center gap-xs px-sm py-xs rounded-md border text-label-md ${st.tab === k ? 'bg-light-primary-container border-light-primary text-light-primary' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'}">${icon(ic, 16)}${l} <span class="tabular-nums">(${n[k]})</span></button>`).join('');

    if (aiActive()) st.ai.mode = 'all';
    if (aiActive() && ITEMS.filter((i) => passes(i)).length === 0 && st.ai.parsed.cons.filter((c) => c.group === 'kw' && !st.ai.off.has(c.id)).length > 1) st.ai.mode = 'any';
    const list = ITEMS.filter((i) => passes(i)).sort(aiActive() && st.aiOrder ? (a, b) => (AIS.test(st.ai, b).score - AIS.test(st.ai, a).score) || cmp(a, b) : cmp);
    paintAi(list);
    const realFolder = st.folder !== 'all' && st.folder !== 'fav';
    const subs = realFolder && NODE(st.folder) && NODE(st.folder).kids.length;
    $('#bw-crumb').innerHTML = `${crumb()}${subs ? `<label class="inline-flex items-center gap-xs text-body-sm text-light-on-surface-variant ml-md cursor-pointer"><input type="checkbox" data-include ${st.include ? 'checked' : ''} class="rounded-sm border-light-outline-input text-light-primary focus:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">Include subfolders</label>` : ''}
      <span class="ml-auto text-body-sm text-light-on-surface-muted tabular-nums" role="status" aria-live="polite">${list.length} ${list.length === 1 ? 'item' : 'items'}</span>`;

    const active = st.cls.size + st.owner.size + st.cat.size + (st.q || aiActive() ? 1 : 0) + (st.tab !== 'all' ? 1 : 0);
    if (!list.length && !active && st.folder !== 'all' && st.folder !== 'fav') {
      $('#bw-results').innerHTML = `<div class="rounded-md border border-dashed border-light-outline py-3xl px-lg flex flex-col items-center gap-sm text-center">${icon('folder_open', 32, 'text-light-on-surface-muted')}
        <p class="text-title-md">This folder is empty</p><p class="text-body-sm text-light-on-surface-variant">Upload files into it, or choose another folder.</p>
        <button type="button" data-upload class="mt-xs inline-flex items-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('upload', 16)}Upload here</button></div>`;
    } else if (!list.length) {
      $('#bw-results').innerHTML = `<div class="rounded-md border border-light-outline-subtle py-3xl px-lg flex flex-col items-center gap-sm text-center">${icon('search_off', 32, 'text-light-on-surface-muted')}
        <p class="text-title-md">Nothing matches</p><p class="text-body-sm text-light-on-surface-variant">${st.folder === 'all' ? 'Try fewer filters or a different search.' : 'This folder has nothing that matches. Try fewer filters, or choose All folders.'}</p>
        ${active ? '<button type="button" data-clear class="mt-xs px-md py-xs rounded-sm border border-light-outline text-label-md text-light-primary hover:bg-light-primary-container">Clear search and filters</button>' : ''}</div>`;
    } else if (st.layout === 'cards') {
      $('#bw-results').innerHTML = groupsOf(list).map(([g, rows]) => `${g ? `<h3 class="text-label-md text-light-on-surface-variant mt-md mb-xs first:mt-0">${esc(g)} <span class="tabular-nums">(${rows.length})</span></h3>` : ''}
        <div class="grid grid-cols-1 xl:grid-cols-2 gap-md">${rows.map(card).join('')}</div>`).join('');
    } else {
      $('#bw-results').innerHTML = `<div tabindex="0" role="region" aria-label="Browse results" class="rounded-md border border-light-outline-subtle overflow-x-auto"><table id="bw-table" class="border-collapse" style="table-layout:fixed;${tableW()}">
        <colgroup>${COLS.map(([k]) => `<col data-col="${k}" style="width:${lay.cols[k]}px">`).join('')}<col></colgroup>
        <thead><tr>${COLS.map(head).join('')}<th scope="col" class="px-md py-sm text-right text-label-md font-semibold bg-light-surface border-b border-light-outline-subtle"><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>${groupsOf(list).map(([g, rows]) => `${g ? `<tr class="bg-light-surface-subtle border-t border-light-outline-subtle"><th colspan="6" scope="colgroup" class="px-md py-xs text-left text-label-md text-light-on-surface-variant">${esc(g)} <span class="tabular-nums">(${rows.length})</span></th></tr>` : ''}${rows.map(row).join('')}`).join('')}</tbody></table></div>`;
    }
    labels(active);
    paintUploadLabel();
  }

  /* The AI search panel: how the question was read, and what was found */
  function paintAi(list) {
    const box = $('#bw-ai'); if (!box) return;
    box.classList.toggle('hidden', !st.aiOn);
    if (!st.aiOn) { box.innerHTML = ''; return; }
    const scope = st.ai && AIS.hasFolder(st.ai) ? '' : st.folder === 'all' ? ' in all folders' : st.folder === 'fav' ? ' in your favourites' : ` in ${NODE(st.folder) ? NODE(st.folder).name : 'this folder'}${st.include && NODE(st.folder) && NODE(st.folder).kids.length ? ' and its subfolders' : ''}`;
    const countWithout = (id) => { const keep = st.ai.off; st.ai.off = new Set([...keep, id]); const k = ITEMS.filter((i) => passes(i)).length; st.ai.off = keep; return k; };
    box.innerHTML = AIS.panel(st.ai, list, scope, countWithout);
  }
  function setAiMode(on) {
    st.aiOn = on; st.ai = null; st.aiOrder = false;
    const b = $('#bw-ai-toggle'), q = $('#bw-q'), go = $('#bw-ai-go');
    b.setAttribute('aria-pressed', String(on));
    b.className = `shrink-0 inline-flex items-center gap-xs px-sm py-xs rounded-sm border text-label-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary ${on ? 'border-light-primary bg-light-primary text-light-on-primary' : 'border-light-outline text-light-on-surface hover:bg-light-surface-subtle'}`;
    go.classList.toggle('hidden', !on);
    $('#bw-q-icon').innerHTML = icon(on ? 'auto_awesome' : 'search', 18);
    q.placeholder = on ? 'Ask in plain English, for example: approved PDFs about fees from last year' : 'Search across documents, content, forms, and templates…';
    q.classList.toggle('border-light-primary', on);
    st.q = ''; q.value = ''; q.focus();
    paintResults();
  }
  function runAi(text) {
    const q = String(text == null ? $('#bw-q').value : text).trim(); $('#bw-q').value = q;
    if (!q) { st.ai = null; paintResults(); return; }
    st.ai = { parsed: AIS.parse(q), off: new Set(), mode: 'all' }; st.aiOrder = true;
    paintResults();
    const p = $('#bw-ai [role="status"]'); if (p) p.setAttribute('tabindex', '-1');
  }

  const setLabel = (key, base, set) => {
    const b = $(`[data-menu="${key}"]`); if (!b) return;
    b.querySelector('.lbl').textContent = set.size ? `${base}: ${set.size === 1 ? [...set][0] : set.size + ' selected'}` : base;
    b.classList.toggle('border-light-primary', !!set.size); b.classList.toggle('bg-light-primary-container', !!set.size);
  };
  function labels(active) {
    setLabel('cls', 'Classification', st.cls); setLabel('owner', 'Owner', st.owner); setLabel('cat', 'Category', st.cat);
    $('[data-menu="view"] .lbl').textContent = `View: ${st.layout === 'table' ? 'Table' : 'Cards'} · ${GROUPS.find((g) => g[0] === st.group)[1]}`;
    $('#bw-clear').classList.toggle('hidden', !(st.cls.size + st.owner.size + st.cat.size));
    $('#bw-search-clear').classList.toggle('hidden', !(st.q || st.ai));
  }

  /* ---------- Menus ---------- */
  const optionList = (key, opts, set) => opts.map((o) => `<label class="flex items-center gap-sm px-sm py-xs rounded-sm hover:bg-light-surface-subtle cursor-pointer text-body-md"><input type="checkbox" data-opt="${key}" value="${esc(o)}" ${set.has(o) ? 'checked' : ''} class="rounded-sm border-light-outline-input text-light-primary focus:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${esc(o)}</label>`).join('');
  const viewMenu = () => `<fieldset class="p-xs"><legend class="px-sm py-xs text-label-md text-light-on-surface-variant">Layout</legend>
      ${[['table', 'Table', 'table_rows'], ['cards', 'Cards', 'grid_view']].map(([k, l, ic]) => `<label class="flex items-center gap-sm px-sm py-xs rounded-sm hover:bg-light-surface-subtle cursor-pointer text-body-md"><input type="radio" name="bw-layout" data-layout="${k}" ${st.layout === k ? 'checked' : ''} class="border-light-outline-input text-light-primary focus:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${icon(ic, 18, 'text-light-on-surface-variant')}${l}</label>`).join('')}</fieldset>
    <fieldset class="p-xs border-t border-light-outline-subtle"><legend class="px-sm py-xs text-label-md text-light-on-surface-variant">Group by</legend>
      ${GROUPS.map(([k, l, ic]) => `<label class="flex items-center gap-sm px-sm py-xs rounded-sm hover:bg-light-surface-subtle cursor-pointer text-body-md"><input type="radio" name="bw-group" data-group="${k}" ${st.group === k ? 'checked' : ''} class="border-light-outline-input text-light-primary focus:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${icon(ic, 18, 'text-light-on-surface-variant')}${l}</label>`).join('')}</fieldset>`;
  const MENUS = {
    cls: () => optionList('cls', CLASSES, st.cls), owner: () => optionList('owner', OWNERS, st.owner), cat: () => optionList('cat', CATS, st.cat), view: viewMenu,
  };
  function closeMenu(focus) {
    const was = st.menu; st.menu = null;
    root.querySelectorAll('[data-menu]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    root.querySelectorAll('[data-pop]').forEach((p) => p.classList.add('hidden'));
    if (focus && was) { const b = $(`[data-menu="${was}"]`); if (b) b.focus(); }
  }
  function openMenu(key) {
    closeMenu(false); st.menu = key;
    const pop = $(`[data-pop="${key}"]`), b = $(`[data-menu="${key}"]`);
    pop.innerHTML = MENUS[key](); pop.classList.remove('hidden'); b.setAttribute('aria-expanded', 'true');
    const first = pop.querySelector('input'); if (first) first.focus();
  }

  /* The right-hand rail and the details panel it expands (Properties, Used by, Certificates, Owners) are in browse-props.js */
  let props = null;
  /* The folders panel folds away while the details panel is open on a narrower window, then comes back */
  let foldedByPanel = false;
  const showFolders = (show) => { $('#bw-folders').classList.toggle('hidden', !show); $('#bw-show').classList.toggle('hidden', show); };
  function panelToggled(open) {
    if (upload) upload.setRight(open ? lay.wP + 64 : 16);
    if (open && window.innerWidth < 1700 && !$('#bw-folders').classList.contains('hidden')) { showFolders(false); foldedByPanel = true; }
    else if (!open && foldedByPanel) { showFolders(true); foldedByPanel = false; }
  }
  const makeProps = () => window.KSBrowseProps.create({
    panel: $('#bw-panel'), rail: $('#bw-rail'), onToggle: (open) => panelToggled(open), items: ITEMS, classes: CLASSES, states: Object.keys(STATUS_STYLE), fmt, fileIcon, clsChip, statusChip, copyPath: (it) => copyPath(it), openItem: (it) => openItem(it), toggleFav: (it) => toggleFav(it),
    onChange: () => { ITEMS.forEach((i) => { i.owner = props.primaryOwner(i); }); OWNERS = [...new Set(ITEMS.map((i) => i.owner))].sort(); [...st.owner].forEach((o) => { if (!OWNERS.includes(o)) st.owner.delete(o); }); paintResults(); },
  });

  /* Row menu: one floating menu, placed by the button that opened it */
  let rowMenu = null;
  function closeRowMenu() { if (rowMenu) { const b = rowMenu.btn; rowMenu.el.remove(); rowMenu = null; document.removeEventListener('mousedown', rowMenu_out, true); document.removeEventListener('keydown', rowMenu_key, true); if (b && document.contains(b)) b.focus({ preventScroll: true }); } }
  const rowMenu_out = (e) => { if (rowMenu && !rowMenu.el.contains(e.target)) closeRowMenu(); };
  const rowMenu_key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeRowMenu(); } };
  function openRowMenu(btn, it) {
    closeRowMenu(); closeMenu(false);
    const el = document.createElement('div'), r = btn.getBoundingClientRect();
    el.setAttribute('role', 'menu'); el.setAttribute('aria-label', `Actions for ${it.name}`);
    el.className = 'fixed z-50 w-56 bg-light-surface border border-light-outline rounded-md shadow-lg py-xs';
    /* Positioned inline so it is already out of the page flow when it is focused (the stylesheet is generated a moment later) */
    el.style.cssText = `position:fixed;z-index:50;width:224px;top:${Math.max(8, Math.min(r.bottom + 4, window.innerHeight - 372))}px;left:${Math.max(8, r.right - 224)}px`;
    const item = (act, ic, label) => `<button type="button" role="menuitem" data-ract="${act}" class="w-full flex items-center gap-sm px-md py-xs text-left text-body-md hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${icon(ic, 18, 'text-light-on-surface-variant')}${label}</button>`;
    el.innerHTML = item('open', 'open_in_new', 'Open') + item('fav', it.fav ? 'star' : 'star_outline', it.fav ? 'Remove from favourites' : 'Add to favourites')
      + (TAB_OF[it.cat] === 'documents' || it.cat === 'Templates' ? item('dup', 'content_copy', 'Duplicate') : '') + item('path', 'link', 'Copy path')
      + '<div role="separator" class="my-xs border-t border-light-outline-subtle"></div>'
      + item('props', 'info', 'Properties') + item('usedby', 'hub', 'Used by') + item('cert', 'verified_user', 'Certificates') + (window.KSBrowseProps.isImage(it) ? item('image', 'image', 'Image') + item('versions', 'history', 'Versions') : '') + item('owners', 'manage_accounts', 'Owners');
    document.body.appendChild(el); rowMenu = { el, btn, it };
    document.addEventListener('mousedown', rowMenu_out, true); document.addEventListener('keydown', rowMenu_key, true);
    el.querySelector('button').focus({ preventScroll: true });
    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-ract]'); if (!a) return;
      const item = rowMenu.it; closeRowMenu();
      if (a.dataset.ract === 'open') openItem(item);
      else if (a.dataset.ract === 'fav') toggleFav(item);
      else if (a.dataset.ract === 'dup') KS.toast(`Duplicating ${item.name} isn't part of this prototype`);
      else if (a.dataset.ract === 'path') copyPath(item);
      else { selectItem(item); props.open(item, a.dataset.ract); }
    });
  }

  /* ---------- Upload: in place, into the selected folder (browse-upload.js) ---------- */
  let upload = null;
  const uploadDest = () => (st.folder !== 'all' && st.folder !== 'fav' ? st.folder : '\\Uploads\\');
  const bytes = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} KB` : `${n} B`);
  const makeUpload = () => window.KSBrowseUpload.create({
    addItem: (f) => addUploaded(f), visible: (it) => passes(it), show: (it) => showUploaded(it),
  });
  /* A file that has finished uploading becomes a draft in its folder, owned by the person who uploaded it */
  function addUploaded(f) {
    const who = window.KSO ? window.KSO.ME : 'Jennifer Park', folder = f.dest;
    const base = f.name.replace(/\.[^.]+$/, '');
    let name = base, n = 2; while (ITEMS.some((x) => x.folder === folder && x.name === name)) name = `${base} (${n++})`;
    const it = I(`up-${Date.now().toString(36)}-${f.id}`, name, `Uploaded · ${bytes(f.size)}`, f.type, KS.TODAY, 'Internal', 'Draft', who, folder, f.kind === 'image' ? 'Content' : 'Documents');
    ITEMS.unshift(it); st.fresh.add(it.id);
    setTimeout(() => { st.fresh.delete(it.id); paintResults(); }, 4000);
    paintTree(); paintResults(); return it;
  }
  function showUploaded(it) {
    st.q = ''; st.ai = null; st.tab = 'all'; st.cls.clear(); st.owner.clear(); st.cat.clear(); $('#bw-q').value = '';
    setFolder(it.folder); selectItem(it);
    const row = [...root.querySelectorAll('[data-row]')].find((r) => r.dataset.row === it.id); if (row) row.scrollIntoView({ block: 'center' });
  }
  /* The Upload buttons say where the files will go */
  function paintUploadLabel() {
    const dest = uploadDest(), where = st.folder === 'all' || st.folder === 'fav' ? `${dest} (select a folder to upload into it)` : dest;
    root.querySelectorAll('[data-upload]').forEach((b) => { b.title = `Upload to ${where}`; b.setAttribute('aria-label', `Upload to ${where}`); });
  }
  /* Drag files onto the list to upload into the selected folder, or onto a folder to upload into that one */
  function dropTarget(e) { const b = e.target.closest ? e.target.closest('[data-folder]') : null; return b && b.dataset.folder !== 'all' && b.dataset.folder !== 'fav' ? b : null; }
  const hasFiles = (e) => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  function dragOver(e) {
    if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
    const t = dropTarget(e), dest = t ? t.dataset.folder : uploadDest();
    root.querySelectorAll('[data-folder]').forEach((x) => x.classList.toggle('ring-2', x === t)); root.querySelectorAll('[data-folder]').forEach((x) => x.classList.toggle('ring-light-primary', x === t));
    const d = $('#bw-drop'); d.classList.remove('hidden'); d.querySelector('[data-drop-dest]').textContent = dest;
  }
  function dragEnd() { const d = $('#bw-drop'); if (d) d.classList.add('hidden'); root.querySelectorAll('[data-folder]').forEach((x) => x.classList.remove('ring-2', 'ring-light-primary')); }

  function selectItem(it) { if (st.sel === it.id) return; st.sel = it.id; props.select(it); paintResults(); }
  function copyPath(it) { try { navigator.clipboard.writeText(it.folder + it.name); } catch (err) { /* clipboard not available */ } KS.toast(`Path copied: ${it.folder}${it.name}`); }
  function openItem(it) {
    if (it.href) { location.href = it.href; return; }
    KS.toast(`Opening ${it.name} isn't part of this prototype's sample content`);
  }
  function toggleFav(it) {
    it.fav = !it.fav; paintTree(); paintResults(); props.refresh();
    KS.toast(`${it.name} ${it.fav ? 'added to' : 'removed from'} favourites`, { action: { label: 'Undo', onClick: () => { it.fav = !it.fav; paintTree(); paintResults(); props.refresh(); } } });
  }
  function setFolder(key) {
    st.folder = key;
    if (key !== 'all' && key !== 'fav') ancestors(key).forEach((n) => st.open.add(n.path));
    st.include = true; paintTree(); paintResults(); paintUploadLabel();
    try { history.replaceState(null, '', key === 'all' ? 'browse.html' : `browse.html?folder=${encodeURIComponent(key)}`); } catch (e) { /* not available */ }
  }
  function clearAll() { st.cls.clear(); st.owner.clear(); st.cat.clear(); st.q = ''; st.ai = null; st.tab = 'all'; $('#bw-q').value = ''; paintResults(); }

  /* ---------- Resizing: the two side panels and the table columns ---------- */
  /* One drag or keyboard routine. dir is 1 when moving right makes the thing wider, -1 when it makes it narrower */
  function resizable(handle, { get, set, min, max, dir, reset, done }) {
    const sync = () => handle.setAttribute('aria-valuenow', String(get()));
    const apply = (v) => { set(clamp(v, min(), max())); sync(); };
    handle.addEventListener('pointerdown', (e) => {
      if (e.button) return; e.preventDefault(); handle.setPointerCapture(e.pointerId);
      const x0 = e.clientX, w0 = get(); document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none';
      const move = (m) => apply(w0 + dir * (m.clientX - x0));
      const up = () => { handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); document.body.style.cursor = ''; document.body.style.userSelect = ''; done(); };
      handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
    });
    handle.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 48 : 16;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); apply(get() + dir * (e.key === 'ArrowRight' ? step : -step)); done(); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); apply(e.key === 'Home' ? min() : max()); done(); }
    });
    handle.addEventListener('dblclick', (e) => { e.preventDefault(); apply(reset()); done(); });
    sync();
  }
  /* The results area keeps at least this much room */
  const CENTRE_MIN = 420;
  const spare = (other) => { const box = $('#bw-folders').parentElement; return box.clientWidth - 44 - other - CENTRE_MIN; };
  const foldersShown = () => !$('#bw-folders').classList.contains('hidden');
  const panelShown = () => !$('#bw-panel').classList.contains('hidden');
  function wireResize() {
    resizable($('#bw-rz-l'), {
      get: () => lay.wL, set: (v) => { lay.wL = v; $('#bw-folders').style.width = v + 'px'; },
      min: () => LIM.wL[0], max: () => Math.max(LIM.wL[0], Math.min(LIM.wL[1], spare(panelShown() ? lay.wP : 0))), dir: 1, reset: () => DEF.wL, done: saveLay,
    });
    resizable($('#bw-rz-p'), {
      get: () => lay.wP, set: (v) => { lay.wP = v; $('#bw-panel').style.width = v + 'px'; if (upload && panelShown()) upload.setRight(v + 64); },
      min: () => LIM.wP[0], max: () => Math.max(LIM.wP[0], Math.min(LIM.wP[1], spare(foldersShown() ? lay.wL : 0))), dir: -1, reset: () => DEF.wP, done: saveLay,
    });
    /* Table columns: the header cells are repainted often, so the handles are found again each time */
    const colOf = (h) => ({ get: () => lay.cols[h.dataset.colrz], set: (v) => { lay.cols[h.dataset.colrz] = v; const c = root.querySelector(`col[data-col="${h.dataset.colrz}"]`), t = $('#bw-table'); if (c) c.style.width = v + 'px'; if (t) t.style.width = `max(100%,${COLS.reduce((n, [k]) => n + lay.cols[k], 0) + LIM.actions}px)`; } });
    const stop = (e) => { if (e.target.closest('[data-colrz]')) e.stopPropagation(); };
    root.addEventListener('click', stop, true);
    const bind = (h) => {
      if (h._rz) return; h._rz = true; const c = colOf(h);
      resizable(h, { ...c, min: () => LIM.col, max: () => LIM.colMax, dir: 1, reset: () => DEF.cols[h.dataset.colrz], done: saveLay });
    };
    const scan = () => root.querySelectorAll('[data-colrz]').forEach(bind);
    new MutationObserver(scan).observe($('#bw-results'), { childList: true }); scan();
  }

  /* ---------- Mount ---------- */
  function mount(el) {
    root = el;
    const q0 = new URLSearchParams(location.search).get('folder');
    if (q0 && NODE(q0)) { st.folder = q0; ancestors(q0).forEach((n) => st.open.add(n.path)); }
    const filterBtn = (key, base, ic) => `<div class="relative"><button type="button" data-menu="${key}" aria-haspopup="true" aria-expanded="false" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-transparent text-body-md text-light-on-surface hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${ic ? icon(ic, 18, 'text-light-on-surface-variant') : ''}<span class="lbl">${base}</span>${icon('expand_more', 18, 'text-light-on-surface-variant')}</button>
        <div data-pop="${key}" role="group" aria-label="${base}" class="hidden absolute left-0 top-full mt-xs z-30 min-w-[220px] max-h-[320px] overflow-auto bg-light-surface border border-light-outline rounded-md shadow-lg p-xs"></div></div>`;
    root.innerHTML = `
      <div class="px-xl py-lg bg-light-surface border-b border-light-outline-subtle">
        <h1 class="font-headline text-headline-lg">Browse</h1>
        <p class="text-body-sm text-light-on-surface-variant mt-xs">Browse folders, documents, content, and forms</p>
      </div>
      <div class="p-lg">
        <div class="bg-light-surface border border-light-outline-subtle rounded-md flex min-h-[620px]">
          <aside id="bw-folders" aria-label="Folders" style="width:${lay.wL}px" class="relative shrink-0 border-r border-light-outline-subtle p-lg flex flex-col gap-md">
            <div role="separator" tabindex="0" id="bw-rz-l" aria-orientation="vertical" aria-label="Resize the folders panel. Drag, or use the left and right arrow keys. Double-click to reset." title="Drag to resize" class="absolute top-0 -right-[3px] h-full w-[6px] z-10 cursor-col-resize hover:bg-light-primary/40 focus-visible:bg-light-primary/60 focus-visible:outline-none"></div>
            <div class="flex items-center justify-between"><h2 class="text-title-md">Folders</h2>
              <button type="button" id="bw-close" aria-label="Close the folders panel" title="Close panel" class="w-8 h-8 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('close', 18)}</button></div>
            <div class="flex flex-col gap-sm">
              <button type="button" data-stub="New from org template" class="w-full inline-flex items-center justify-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('add', 16)}New from org template</button>
              <button type="button" data-upload class="w-full inline-flex items-center justify-center gap-xs px-md py-xs rounded-sm border border-light-outline text-light-on-surface text-label-md hover:bg-light-surface-subtle">${icon('upload', 16)}Upload</button></div>
            <div class="flex items-center gap-xs"><button type="button" id="bw-all" data-folder="all">${solidIcon('folder', 20, 'text-[#F5A524]')}<span>All folders</span></button>
              <button type="button" id="bw-treefilter" aria-pressed="false" aria-label="Filter the folder list" title="Filter folders" class="w-8 h-8 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('filter_alt', 18)}</button></div>
            <div id="bw-treeq" class="hidden"><label class="sr-only" for="bw-treeinput">Filter folders by name</label><input id="bw-treeinput" type="search" placeholder="Filter folders" class="w-full rounded-sm border border-light-outline-input bg-light-surface px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0"></div>
            <div id="bw-tree" class="-mt-xs flex-1 overflow-auto"></div>
          </aside>
          <section class="relative flex-1 min-w-0 p-lg flex flex-col gap-md" aria-label="Results">
            <div id="bw-drop" class="hidden absolute inset-sm z-20 rounded-md border-2 border-dashed border-light-primary bg-light-primary-container/80 flex flex-col items-center justify-center gap-xs text-center pointer-events-none" aria-hidden="true">${icon('upload_file', 40, 'text-light-primary')}<p class="text-title-md text-light-on-primary-container">Drop files to upload</p><p class="text-body-md text-light-on-primary-container font-mono" data-drop-dest></p></div>
            <div class="flex items-center gap-md">
              <button type="button" id="bw-show" class="hidden inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle">${solidIcon('folder', 16)}Folders</button>
              <div class="relative flex-1">
                <label class="sr-only" for="bw-q">Search across documents, content, forms, and templates</label>
                <span id="bw-q-icon" class="absolute left-sm top-1/2 -translate-y-1/2 text-light-on-surface-muted pointer-events-none">${icon('search', 18)}</span>
                <input id="bw-q" type="search" autocomplete="off" placeholder="Search across documents, content, forms, and templates…" class="w-full h-9 rounded-sm border border-light-outline-input bg-light-surface-subtle pl-9 pr-9 py-1.5 text-body-md placeholder:text-light-on-surface-muted focus:border-light-primary focus:bg-light-surface focus:ring-0">
                <button type="button" id="bw-search-clear" aria-label="Clear the search" class="hidden absolute right-sm top-1/2 -translate-y-1/2 w-6 h-6 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-hover">${icon('close', 16)}</button></div>
              <button type="button" id="bw-ai-go" class="hidden shrink-0 h-9 inline-flex items-center gap-xs px-md rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${icon('send', 16)}Ask</button>
              <button type="button" id="bw-ai-toggle" aria-pressed="false" title="Ask in plain English instead of searching for words" class="shrink-0 h-9 inline-flex items-center gap-xs px-sm rounded-sm border border-light-outline text-label-md text-light-on-surface hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${icon('auto_awesome', 16)}AI search</button>
              <button type="button" id="bw-cmdk" title="Focus the search box (Cmd or Ctrl + K)" class="h-9 inline-flex items-center gap-xs px-sm rounded-sm text-body-sm text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('keyboard_command_key', 16)}K</button>
              <button type="button" data-new-doc title="Create or duplicate a document" class="h-9 inline-flex items-center gap-xs px-md rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('add', 16)}New document</button>
              <button type="button" data-upload title="Upload files" class="h-9 inline-flex items-center gap-xs px-md rounded-sm border border-light-outline text-label-md text-light-on-surface hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">${icon('upload', 16)}Upload</button>
            </div>
            <div id="bw-ai" class="hidden"></div>
            <div id="bw-tabs" role="tablist" aria-label="What to show" class="flex flex-wrap items-center gap-sm"></div>
            <div class="flex flex-wrap items-center gap-xs">
              ${filterBtn('cls', 'Classification')}${filterBtn('owner', 'Owner')}${filterBtn('cat', 'Category')}${filterBtn('view', 'View')}
              <button type="button" id="bw-clear" class="hidden px-sm py-xs rounded-sm text-label-md text-light-primary hover:underline">Clear filters</button>
            </div>
            <div id="bw-crumb" class="flex flex-wrap items-center gap-sm min-h-[24px]"></div>
            <div id="bw-results" class="flex flex-col"></div>
          </section>
          <aside id="bw-panel" style="width:${lay.wP}px" class="hidden shrink-0 border-l border-light-outline-subtle bg-light-surface flex flex-col sticky top-0 self-start h-[calc(100vh-48px)]"></aside>
          <div id="bw-rail-wrap" class="w-11 shrink-0 border-l border-light-outline-subtle"><div id="bw-rail" role="tablist" aria-orientation="vertical" aria-label="Item details" class="sticky top-0 h-[calc(100vh-152px)] py-sm flex flex-col items-center gap-xs"></div></div>
        </div>
      </div>`;
    AIS = window.KSBrowseAI.create({ me: window.KSO ? window.KSO.ME : 'Jennifer Park', today: KS.TODAY, owners: () => OWNERS, folders: () => NODES });
    props = makeProps(); upload = makeUpload(); paintUploadLabel();
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-new-doc]')) KS.openNewDocumentDialog({ folder: uploadDest() });
    });
    $('#bw-panel').insertAdjacentHTML('afterbegin', `<div role="separator" tabindex="0" id="bw-rz-p" aria-orientation="vertical" aria-label="Resize the details panel. Drag, or use the left and right arrow keys. Double-click to reset." title="Drag to resize" class="absolute top-0 -left-[3px] h-full w-[6px] z-10 cursor-col-resize hover:bg-light-primary/40 focus-visible:bg-light-primary/60 focus-visible:outline-none"></div>`);
    wireResize();

    /* ----- events ----- */
    root.addEventListener('click', (e) => {
      const t = (s) => e.target.closest(s); let b;
      if ((b = t('[data-menu]'))) { const k = b.dataset.menu; return st.menu === k ? closeMenu(true) : openMenu(k); }
      if ((b = t('[data-folder]'))) return setFolder(b.dataset.folder);
      if ((b = t('[data-expand]'))) {
        const p = b.dataset.expand; st.open.has(p) ? st.open.delete(p) : st.open.add(p); paintTree();
        const again = [...root.querySelectorAll('[data-expand]')].find((x) => x.dataset.expand === p); if (again) again.focus(); return;
      }
      if ((b = t('[data-tab]'))) { st.tab = b.dataset.tab; paintResults(); const a = [...root.querySelectorAll('[data-tab]')].find((x) => x.dataset.tab === st.tab); if (a) a.focus(); return; }
      if ((b = t('[data-sort]'))) { st.aiOrder = false; const k = b.dataset.sort; st.sort = { k, dir: st.sort.k === k ? -st.sort.dir : (k === 'modified' ? -1 : 1) }; paintResults(); const a = [...root.querySelectorAll('[data-sort]')].find((x) => x.dataset.sort === k); if (a) a.focus(); return; }
      if ((b = t('[data-open]'))) return openItem(ITEMS.find((i) => i.id === b.dataset.open));
      if ((b = t('[data-fav]'))) return toggleFav(ITEMS.find((i) => i.id === b.dataset.fav));
      if ((b = t('[data-more]'))) return openRowMenu(b, ITEMS.find((i) => i.id === b.dataset.more));
      if (t('[data-upload]')) return upload.pick(uploadDest());
      if ((b = t('[data-stub]'))) return KS.toast(`${b.dataset.stub} isn't part of this prototype`);
      if (t('#bw-clear') || t('[data-clear]')) { if (t('[data-clear]')) clearAll(); else { st.cls.clear(); st.owner.clear(); st.cat.clear(); paintResults(); } if (st.menu) openMenu(st.menu); return; }
      if (t('#bw-search-clear')) { st.q = ''; st.ai = null; $('#bw-q').value = ''; paintResults(); $('#bw-q').focus(); return; }
      if (t('#bw-cmdk')) return $('#bw-q').focus();
      if (t('#bw-ai-toggle')) return setAiMode(!st.aiOn);
      if (t('#bw-ai-go')) return runAi();
      if ((b = t('[data-ai-ex]'))) return runAi(b.dataset.aiEx);
      if ((b = t('[data-ai-off]'))) { st.ai.off.add(b.dataset.aiOff); return paintResults(); }
      if ((b = t('[data-ai-on]'))) { st.ai.off.delete(b.dataset.aiOn); return paintResults(); }
      if ((b = t('[data-ai-narrow]'))) return runAi(`${st.ai.parsed.raw} ${b.dataset.aiNarrow}`);
      if (t('#bw-close')) { foldedByPanel = false; showFolders(false); $('#bw-show').focus(); return; }
      if (t('#bw-show')) { foldedByPanel = false; showFolders(true); return $('#bw-all').focus(); }
      if (t('#bw-treefilter')) {
        st.treeFilter = !st.treeFilter; $('#bw-treefilter').setAttribute('aria-pressed', String(st.treeFilter)); $('#bw-treeq').classList.toggle('hidden', !st.treeFilter);
        if (st.treeFilter) $('#bw-treeinput').focus(); else { st.treeQ = ''; $('#bw-treeinput').value = ''; paintTree(); } return;
      }
      if ((b = t('[data-row]')) && !t('button, a, input, select, label')) { selectItem(ITEMS.find((i) => i.id === b.dataset.row)); return; }
      if (st.menu && !t('[data-pop]')) closeMenu(false);
    });
    root.addEventListener('change', (e) => {
      const o = e.target;
      if (o.dataset.opt) { const set = st[o.dataset.opt]; o.checked ? set.add(o.value) : set.delete(o.value); paintResults(); }
      else if (o.dataset.layout) { st.layout = o.dataset.layout; paintResults(); }
      else if (o.dataset.group) { st.group = o.dataset.group; paintResults(); }
      else if (o.hasAttribute('data-include')) { st.include = o.checked; paintTree(); paintResults(); $('[data-include]').focus(); }
    });
    root.addEventListener('input', (e) => {
      if (e.target.id === 'bw-q' && !st.aiOn) { st.q = e.target.value.trim(); paintResults(); }
      if (e.target.id === 'bw-treeinput') { st.treeQ = e.target.value; paintTree(); }
    });
    /* Dragging files in */
    root.addEventListener('dragover', dragOver);
    root.addEventListener('dragleave', (e) => { if (!root.contains(e.relatedTarget)) dragEnd(); });
    root.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return; e.preventDefault(); const t = dropTarget(e), dest = t ? t.dataset.folder : uploadDest(); dragEnd();
      if (e.dataTransfer.files.length) upload.add(e.dataTransfer.files, dest);
    });
    /* A file dropped outside the list must not make the browser open it */
    ['dragover', 'drop'].forEach((ev) => window.addEventListener(ev, (e) => { if (hasFiles(e) && !root.contains(e.target)) e.preventDefault(); }));
    window.addEventListener('dragend', dragEnd);
    /* Tabs: arrow keys move between them */
    $('#bw-tabs').addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const i = TABS.findIndex((x) => x[0] === st.tab), j = (i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
      st.tab = TABS[j][0]; paintResults(); const a = root.querySelector(`[data-tab="${st.tab}"]`); if (a) a.focus(); e.preventDefault();
    });
    document.addEventListener('mousedown', (e) => { if (st.menu && !e.target.closest('[data-pop], [data-menu]')) closeMenu(false); });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && st.menu) { e.stopPropagation(); closeMenu(true); }
      else if (e.key === 'Enter' && !KS.isComposing(e) && st.aiOn && e.target.id === 'bw-q') { e.preventDefault(); runAi(); }
    });
    document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#bw-q').focus(); } });

    paintTree(); paintResults();
  }

  window.KSBrowse = { mount, ITEMS, TREE };
})();
