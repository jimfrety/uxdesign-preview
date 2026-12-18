/* Proposed Changes for the editor — list panel, side-by-side / full editor,
   and Proposed Change + Dates ribbon actions. Mirrors Review Notes UX with
   PC-specific status, version-drift, and date controls. */
(function () {
  'use strict';

  const STATUSES = ['Open', 'Submitted', 'Applied', 'Withdrawn', 'Rejected'];
  /* Connect sync statuses for content PCs nested under a document PC (manage screen) */
  const CONNECT_SYNC = {
    'uploaded-as-doc': { label: 'Uploaded as part of document', kind: 'info' },
    'sync-success': { label: 'Connect Resync Successful', kind: 'success' },
    cancelled: { label: 'Cancelled', kind: 'neutral' },
    failed: { label: 'Failed', kind: 'error' },
  };
  const statusKind = (s) => ({
    Open: 'warning', Submitted: 'info', Applied: 'success', Withdrawn: 'neutral', Rejected: 'error',
    'Uploaded as part of document': 'info', 'Connect Resync Successful': 'success', 'Sync Successful': 'success', Cancelled: 'neutral', Failed: 'error',
  }[s] || (CONNECT_SYNC[s] ? CONNECT_SYNC[s].kind : 'neutral'));
  const connectSyncLabel = (key) => (CONNECT_SYNC[key] && CONNECT_SYNC[key].label) || key;
  const connectSyncKind = (key) => (CONNECT_SYNC[key] && CONNECT_SYNC[key].kind) || 'neutral';

  function seedDocBatches(docKind) {
    if (docKind === 'dtp') {
      return [{
        id: 'dpc-c49', kind: 'document', name: 'Plan Change — C49arat package', title: 'Plan Change — C49arat package',
        status: 'Open', folderLabel: 'Proposed changes', itemCount: 1, wordFileName: 'Amendment C49arat – Plan Change — C49arat package.doc.html',
        createdBy: 'Priya Nair', createdAt: '3 Dec 2026, 10:12', modifiedBy: 'Priya Nair', modifiedAt: '3 Dec 2026, 10:18',
        connect: { workspaceUuid: 'ws-plan-change-c49', workspaceName: 'Plan Change C49arat', status: 'uploaded', lastUploadAt: '3 Dec 2026, 10:20', lastDownloadAt: '', participants: ['council.reviewer@example.com'] },
      }];
    }
    return [{
      id: 'dpc-plan1', kind: 'document', name: 'Plan Change 1', title: 'Plan Change 1',
      status: 'Open', folderLabel: 'Proposed changes', itemCount: 2, wordFileName: 'MyOrg Monthly Fact Sheet – Plan Change 1.doc.html',
      createdBy: 'Priya Nair', createdAt: '1 Dec 2026, 9:40', modifiedBy: 'Priya Nair', modifiedAt: '1 Dec 2026, 9:55',
      connect: { workspaceUuid: 'ws-fact-sheet-review', workspaceName: 'Fact Sheet Review — Q1', status: 'uploaded', lastUploadAt: '1 Dec 2026, 10:05', lastDownloadAt: '', participants: ['sarah.chen@example.com', 'external.reviewer@partner.example'] },
    }];
  }

  function seedFor(docKind) {
    if (docKind === 'dtp') {
      return [
        {
          id: 'pc1', kind: 'content', sec: 's1_3', title: 'Plan Change — dam capacity threshold', status: 'Open',
          baseVer: '0.1', body: 'Reduce the dam capacity permit threshold from 3000 to 2000 cubic metres to match Council feedback.',
          bodyHtml: '<h1>Dam capacity threshold</h1><p>A permit is not required for agricultural activities including ploughing and fencing but not for the construction of a dam with a capacity of <ins data-author="Priya Nair" data-t="3 Dec">2000</ins><del data-author="Priya Nair" data-t="3 Dec">3000</del> cubic metres or greater.</p>',
          createdBy: 'Priya Nair', createdAt: '3 Dec 2026, 10:12', modifiedBy: 'Priya Nair', modifiedAt: '3 Dec 2026, 10:18',
          effectiveFrom: '2026-12-15', effectiveTo: '',
          source: 'word-batch', linkId: 's1_3', copyId: 'copy-s1_3', proposalId: 'prop-pc1', proposedCopyId: 'pcopy-pc1',
          batchId: 'dpc-c49', batchName: 'Plan Change — C49arat package', parentId: 'dpc-c49',
          connectSyncStatus: 'uploaded-as-doc',
          connect: { workspaceUuid: 'ws-plan-change-c49', workspaceName: 'Plan Change C49arat', status: 'uploaded', lastUploadAt: '3 Dec 2026, 10:20', lastDownloadAt: '', participants: [] },
        },
        {
          id: 'pc2', kind: 'content', sec: 's1_2', title: 'Plan Change 2 Applied — visitor wording', status: 'Applied',
          baseVer: '0.3', body: 'Replace “tourist attraction” with “visitor attraction”.',
          bodyHtml: '<h1>Visitor attraction</h1><p>To recognise the significance of the environmental and landscape values of the Grampians National Park and the Black Range as a major natural feature visitor attraction.</p>',
          createdBy: 'Sarah Chen', createdAt: '2 Dec 2026, 15:40', modifiedBy: 'Sarah Chen', modifiedAt: '2 Dec 2026, 16:02',
          effectiveFrom: '2026-12-01', effectiveTo: '',
          source: 'editor', linkId: 's1_2', copyId: 'copy-s1_2', proposalId: 'prop-pc2', proposedCopyId: 'pcopy-pc2',
          connect: { workspaceUuid: '', workspaceName: '', status: 'idle', lastUploadAt: '', lastDownloadAt: '', participants: [] },
        },
      ];
    }
    return [
      {
        id: 'pc1', kind: 'content', sec: 'overview', title: 'Plan Change — objective return 6.25%', status: 'Open',
        baseVer: '0.18', body: 'Change the objective return from 6.55% to 6.25% pa to match the latest SAA modelling.',
        bodyHtml: '<h1>Objective return</h1><p>The fund aims to deliver a return of <ins data-author="Priya Nair" data-t="1 Dec">CPI + 3.5% (about 6.25% pa)</ins><del data-author="Priya Nair" data-t="1 Dec">6.55% pa</del> over rolling periods.</p>',
        createdBy: 'Priya Nair', createdAt: '1 Dec 2026, 9:40', modifiedBy: 'Priya Nair', modifiedAt: '1 Dec 2026, 9:55',
        effectiveFrom: '2027-01-01', effectiveTo: '',
        source: 'word-batch', linkId: 'overview', copyId: 'copy-overview', proposalId: 'prop-pc1', proposedCopyId: 'pcopy-pc1',
        batchId: 'dpc-plan1', batchName: 'Plan Change 1', parentId: 'dpc-plan1',
        connectSyncStatus: 'uploaded-as-doc',
        connect: { workspaceUuid: 'ws-fact-sheet-review', workspaceName: 'Fact Sheet Review — Q1', status: 'uploaded', lastUploadAt: '1 Dec 2026, 10:05', lastDownloadAt: '', participants: [] },
      },
      {
        id: 'pc3', kind: 'content', sec: 'overview', title: 'Plan Change — conservative approach paragraph', status: 'Submitted',
        baseVer: '0.20', body: 'Reword the conservative approach paragraph for clarity.',
        bodyHtml: '<h1>Investment approach</h1><p>We take a measured approach, balancing growth assets with defensive holdings.</p>',
        createdBy: 'Sarah Chen', createdAt: '28 Nov 2026, 16:05', modifiedBy: 'Sarah Chen', modifiedAt: '28 Nov 2026, 16:20',
        effectiveFrom: '', effectiveTo: '',
        source: 'word-batch', linkId: 'overview', copyId: 'copy-overview', proposalId: 'prop-pc3', proposedCopyId: 'pcopy-pc3',
        batchId: 'dpc-plan1', batchName: 'Plan Change 1', parentId: 'dpc-plan1',
        connectSyncStatus: 'uploaded-as-doc',
      },
      {
        id: 'pc2', kind: 'content', sec: 'about', title: 'Plan Change 2 Applied — eligibility wording', status: 'Applied',
        baseVer: '0.4', body: 'Tighten eligibility criteria for advised investors.',
        bodyHtml: '<h1>Eligibility</h1><p>This option is available to advised investors who meet the product criteria set out in the PDS.</p>',
        createdBy: 'Sarah Chen', createdAt: '28 Nov 2026, 14:10', modifiedBy: 'Jennifer Park', modifiedAt: '29 Nov 2026, 11:22',
        effectiveFrom: '2026-12-01', effectiveTo: '',
        source: 'editor', linkId: 'about', copyId: 'copy-about', proposalId: 'prop-pc2', proposedCopyId: 'pcopy-pc2',
        connect: { workspaceUuid: '', workspaceName: '', status: 'idle', lastUploadAt: '', lastDownloadAt: '', participants: [] },
      },
    ];
  }

  function syncProposedSet(S, secEl) {
    if (!S.proposed) S.proposed = new Set();
    S.proposed.clear();
    (S.proposedChanges || []).forEach((p) => {
      if (p.status === 'Open' || p.status === 'Submitted') S.proposed.add(p.sec);
    });
    if (secEl) {
      /* strip class applied in paintStrips from S.proposed */
    }
  }

  function masterVerOf(secEl, secId) {
    const el = typeof secEl === 'function' ? secEl(secId) : secEl;
    return (el && el.dataset && el.dataset.ver) || '';
  }

  /* One lifecycle for every document proposed change surface (editor panel + management screen):
     Open → In Connect review → Ready to apply (N) → Partially applied (X/N) → Applied */
  function batchLifecycle(batch, kids) {
    const c = (batch && batch.connect) || {};
    const uploaded = !!(c.lastUploadAt || c.status === 'uploaded' || c.status === 'downloaded' || c.status === 'imported');
    const downloaded = c.status === 'imported' || c.status === 'downloaded';
    const live = (kids || []).filter((k) => !(k.status === 'Withdrawn' || k.connectSyncStatus === 'cancelled'));
    const applied = live.filter((k) => k.status === 'Applied');
    const pending = live.filter((k) => k.status !== 'Applied');
    let label, tone, step;
    if (live.length && !pending.length) { label = 'Applied'; tone = 'success'; step = 4; }
    else if (downloaded && applied.length && pending.length) { label = `Partially applied (${applied.length}/${live.length})`; tone = 'warning'; step = 3; }
    else if (downloaded && pending.length) { label = `Ready to apply (${pending.length})`; tone = 'warning'; step = 3; }
    else if (batch && batch.status === 'Applied') { label = 'Applied'; tone = 'success'; step = 4; }
    else if (uploaded) { label = 'In Connect review'; tone = 'info'; step = 2; }
    else { label = 'Open'; tone = 'warning'; step = 1; }
    return { label, tone, step, uploaded, downloaded, pending, applied, live };
  }

  function hasDrift(p, secElFn) {
    if (p.status !== 'Open' && p.status !== 'Submitted') return false;
    const cur = masterVerOf(secElFn, p.sec);
    return !!(p.baseVer && cur && p.baseVer !== cur);
  }

  function panelHtml({ S, esc, icon, chip, secEl }) {
    const docSelected = S.sel && S.sel.kind === 'document';
    if (!S.pcScope) S.pcScope = docSelected ? 'doc' : 'item';
    const effectiveScope = S.pcScope === 'doc' ? 'doc' : 'item';
    const curSecId = S.sel.secId || S.sel.id || '';
    const curSec = !docSelected && curSecId ? secEl(curSecId) : null;
    const statusFlt = S.pcStatus || 'Open';
    const batchFlt = S.pcBatchFlt || 'all';
    let scoped = S.proposedChanges || [];
    if (effectiveScope === 'item') scoped = scoped.filter((p) => p.sec === curSecId);
    if (batchFlt !== 'all') scoped = scoped.filter((p) => p.batchId === batchFlt);
    const shown = scoped.filter((p) => statusFlt === 'all' || p.status === statusFlt);
    const counts = { all: scoped.length };
    STATUSES.forEach((s) => { counts[s] = scoped.filter((p) => p.status === s).length; });
    const batches = S.docPcBatches || [];
    /* Soft chrome: scope follows selection; batch chips only when >1 Word package; status is a quiet select */
    const scopeHint = effectiveScope === 'item' && curSec
      ? `On <span class="font-medium text-light-on-surface-variant">${esc(curSec.dataset.title)}</span>`
      : `Whole document${batches.length ? ` · ${batches.length} Word ${batches.length === 1 ? 'package' : 'packages'}` : ''}`;
    const statusOpts = [['Open', `Open (${counts.Open || 0})`], ['all', `All (${counts.all})`]]
      .concat(STATUSES.filter((s) => s !== 'Open' && counts[s]).map((s) => [s, `${s} (${counts[s]})`]));
    const hasCurrentPc = scoped.length > 0 || !!(S.pcEditing && S.pcEditing.id);
    const connectBatch = hasCurrentPc
      ? (batches.find((b) => scoped.some((p) => p.batchId === b.id || p.parentId === b.id)) || null)
      : null;

    const batchSummary = effectiveScope === 'doc' && batches.length ? `<div class="flex flex-col gap-xs mb-sm">${batches.map((b) => {
      const kids = (S.proposedChanges || []).filter((p) => p.batchId === b.id || p.parentId === b.id);
      const lc = batchLifecycle(b, kids);
      const ws = b.connect && b.connect.workspaceName;
      return `<div class="rounded-md border border-light-outline-subtle bg-light-surface-subtle/50 px-sm py-xs flex items-center justify-between gap-sm">
        <div class="min-w-0">
          <p class="text-body-sm font-semibold truncate" title="${esc(b.title || b.name)}">${esc(b.title || b.name)}</p>
          <p class="text-label-sm text-light-on-surface-muted truncate">${kids.length} ${kids.length === 1 ? 'proposed change' : 'proposed changes'}${ws ? ` · ${esc(ws)}` : ' · Not in Connect'}</p>
        </div>
        <div class="flex items-center gap-xs shrink-0">${chip(lc.label, lc.tone)}<button type="button" data-act="docpc-manage" class="text-label-sm text-light-primary hover:underline">Manage</button></div>
      </div>`;
    }).join('')}</div>` : '';

    return `<div class="flex items-center justify-end gap-xs mb-sm">
        <button type="button" data-act="docpc-manage" title="Open management dashboard" class="inline-flex items-center gap-0.5 px-sm py-xs rounded-sm border border-light-outline-subtle text-label-sm text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('dashboard', 14)}Manage</button>
        <button type="button" data-act="pc-new" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-light-primary text-light-on-primary text-label-sm hover:bg-light-primary-hover">${icon('add', 15)}New</button>
        <details class="relative">
          <summary class="list-none cursor-pointer inline-flex items-center gap-0.5 px-sm py-xs rounded-sm border border-light-outline-subtle text-label-sm text-light-on-surface-variant hover:bg-light-surface-subtle" aria-label="More proposed change actions">${icon('more_horiz', 15)}</summary>
          <div class="absolute right-0 mt-1 z-20 min-w-[11rem] rounded-md border border-light-outline bg-light-surface shadow-md py-xs">
            ${connectBatch ? `<button type="button" data-act="docpc-connect" data-batch="${esc(connectBatch.id)}" class="w-full text-left px-sm py-xs text-label-sm hover:bg-light-surface-subtle inline-flex items-center gap-xs" title="Integrate with Objective Connect">${icon('hub', 14)}Connect</button>` : ''}
            <button type="button" data-act="docpc-scope" data-v="${effectiveScope === 'doc' ? 'item' : 'doc'}" class="w-full text-left px-sm py-xs text-label-sm hover:bg-light-surface-subtle inline-flex items-center gap-xs">${icon(effectiveScope === 'doc' ? 'article' : 'description', 14)}${effectiveScope === 'doc' ? 'This item only' : 'Whole document'}</button>
          </div>
        </details>
      </div>
      <div class="flex items-center justify-between gap-sm mb-sm">
        <p class="text-label-sm text-light-on-surface-muted truncate min-w-0">${scopeHint}</p>
        <label class="shrink-0 inline-flex items-center gap-xs text-label-sm text-light-on-surface-muted">Status
          <select data-act="pc-status-sel" aria-label="Filter by status" class="rounded-sm border border-light-outline-subtle bg-light-surface px-xs py-0.5 text-label-sm focus:border-light-primary focus:ring-0">${statusOpts.map(([v, l]) => `<option value="${esc(v)}" ${statusFlt === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
        </label>
      </div>
      ${batchSummary}
      ${shown.length ? `<ul class="flex flex-col gap-sm">${shown.map((p) => {
        const drift = hasDrift(p, secEl);
        const curVer = masterVerOf(secEl, p.sec);
        const secTitle = (secEl(p.sec) && secEl(p.sec).dataset.title) || p.sec;
        return `<li data-pc="${p.id}" class="rounded-md border border-light-outline-subtle bg-light-surface p-sm flex flex-col gap-xs">
          <div class="flex items-start gap-sm">
            <span class="w-7 h-7 rounded-sm bg-[#F0E4FD] text-[#5B1E96] flex items-center justify-center shrink-0 mt-0.5">${icon('rate_review', 17)}</span>
            <div class="flex-1 min-w-0">
              <p class="text-body-md font-semibold leading-snug break-words">${esc(p.title)}</p>
              <div class="flex items-center gap-xs mt-0.5 flex-wrap">
                ${chip(p.status, statusKind(p.status))}
                ${effectiveScope === 'doc' ? `<span class="text-label-sm text-light-on-surface-muted truncate max-w-[10rem]" title="${esc(secTitle)}">${esc(secTitle)}</span>` : ''}
                ${p.batchName ? `<span class="text-label-sm text-[#5B1E96] truncate max-w-[8rem]" title="${esc(p.batchName)}">${esc(p.batchName)}</span>` : ''}
                ${p.baseVer ? `<span class="text-label-sm text-light-on-surface-muted">Base v${esc(p.baseVer)}</span>` : ''}
                ${p.wordSync === 'synced' ? chip('Word synced', 'info') : ''}
              </div>
            </div>
          </div>
          ${drift ? `<div class="rounded-sm bg-light-warning-container text-light-on-warning-container px-sm py-xs text-label-sm flex flex-col gap-xs">
            <div class="flex items-start gap-xs">${icon('warning_amber', 16, 'shrink-0 mt-0.5')}<span class="min-w-0">Master version moved from v${esc(p.baseVer)} to v${esc(curVer)}. This proposed change is out of sync with the master.</span></div>
            <div class="flex flex-wrap items-center gap-sm pl-6">
              <button type="button" data-act="pc-resync-master" data-id="${p.id}" class="inline-flex items-center gap-0.5 px-sm py-0.5 rounded-sm bg-light-on-warning-container/10 border border-light-on-warning-container/30 font-semibold hover:bg-light-on-warning-container/15">${icon('sync', 14)}Resync to Master</button>
              <button type="button" data-act="pc-diff" data-id="${p.id}" class="font-semibold underline">Show Differences</button>
            </div>
          </div>` : ''}
          <p class="text-body-sm text-light-on-surface-variant leading-relaxed break-words">${esc(p.body)}</p>
          <div class="flex items-center justify-between gap-xs pt-xs mt-xs border-t border-light-outline-subtle text-label-sm text-light-on-surface-muted">
            <span class="truncate" title="Created by ${esc(p.createdBy)} (${esc(p.createdAt)}) · Modified by ${esc(p.modifiedBy)} (${esc(p.modifiedAt)})">${esc(p.modifiedBy)} · ${esc(p.modifiedAt)}</span>
            <span class="inline-flex items-center gap-sm shrink-0">
              ${effectiveScope === 'doc' ? '' : `<button type="button" data-act="pc-edit" data-id="${p.id}" class="inline-flex items-center gap-0.5 text-light-primary hover:underline">${icon('vertical_split', 14)}Side by side</button>
              <button type="button" data-act="pc-full" data-id="${p.id}" class="inline-flex items-center gap-0.5 text-light-primary hover:underline">${icon('open_in_new', 14)}Full editor</button>
              ${hasCurrentPc ? `<button type="button" data-act="pc-connect" data-id="${p.id}" class="inline-flex items-center gap-0.5 text-light-primary hover:underline" title="Integrate with Objective Connect">${icon('hub', 14)}Connect</button>` : ''}`}
              <button type="button" data-act="pc-del" data-id="${p.id}" aria-label="Delete proposed change" class="text-light-on-surface-muted hover:text-light-error">${icon('delete_outline', 16)}</button>
            </span>
          </div>
        </li>`;
      }).join('')}</ul>` : KS.emptyState({ icon: 'rate_review', compact: true, title: effectiveScope === 'doc' ? 'No proposed changes in this document yet' : 'No proposed changes for this content item yet', action: { label: effectiveScope === 'doc' ? 'New proposed change' : 'New on this item', icon: 'add', attrs: 'data-act="pc-new"', primary: false } })}`;
  }

  function pcRibbonPane(S, esc, icon) {
    const p = S.pcEditing;
    if (!p || !p.id) {
      return `<div class="px-sm py-xs text-body-sm text-light-on-surface-muted">Open a proposed change to use these actions.</div>`;
    }
    const applied = p.status === 'Applied';
    const closed = applied || p.status === 'Withdrawn' || p.status === 'Rejected';
    const big = (act, ic, label, o = {}) => `<button type="button" data-act="${act}" data-id="${esc(p.id)}" ${o.off ? `disabled title="${esc(o.off)}"` : `title="${esc(label)}"`} class="flex flex-col items-center justify-start gap-0.5 px-sm py-xs min-w-[3.5rem] rounded-sm text-label-sm text-light-on-surface-variant hover:bg-light-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed">${icon(ic, 26)}<span class="leading-tight text-center whitespace-nowrap">${label}</span></button>`;
    const group = (label, inner) => `<div class="flex flex-col shrink-0 px-sm border-r border-light-outline-subtle last:border-r-0"><div class="flex items-center gap-xs flex-1 min-h-[3.75rem]">${inner}</div><span class="text-center text-label-sm text-light-on-surface-muted pt-0.5">${label}</span></div>`;
    return group('Lifecycle',
      big('pc-submit', 'send', 'Submit', { off: closed || p.status === 'Submitted' ? 'Already submitted or closed' : '' })
      + big('pc-apply', 'check_circle', 'Apply', { off: applied ? 'Already applied' : '' })
      + big('pc-withdraw', 'undo', 'Withdraw', { off: closed ? 'Already closed' : '' })
      + big('pc-reject', 'cancel', 'Reject', { off: closed ? 'Already closed' : '' }))
      + group('Compare',
        big('pc-diff', 'difference', 'Differences')
        + big('pc-history', 'history', 'History'))
      + group('Connect',
        big('pc-connect', 'hub', 'Connect'));
  }

  function pcDatesPane(S, esc, icon) {
    const p = S.pcEditing;
    if (!p || !p.id) {
      return `<div class="px-sm py-xs text-body-sm text-light-on-surface-muted">Open a proposed change to set dates.</div>`;
    }
    const fld = 'rounded-sm border border-light-outline bg-light-surface px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0';
    return `<div class="flex flex-wrap items-end gap-md px-sm py-xs">
      <label class="flex flex-col gap-xs text-label-sm text-light-on-surface-variant">Effective from
        <input type="date" id="pcDateFrom" data-pc-date="from" value="${esc(p.effectiveFrom || '')}" class="${fld}">
      </label>
      <label class="flex flex-col gap-xs text-label-sm text-light-on-surface-variant">Effective to
        <input type="date" id="pcDateTo" data-pc-date="to" value="${esc(p.effectiveTo || '')}" class="${fld}">
      </label>
      <button type="button" data-act="pc-save-dates" data-id="${esc(p.id)}" class="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('save', 16)}Save dates</button>
      <p class="text-body-sm text-light-on-surface-muted max-w-xs">Dates control when an applied change becomes live in published documents.</p>
    </div>`;
  }

  function install(ctx) {
    const {
      S, $, esc, icon, chip, KS, ME, NOW, DOC, secEl, page,
      refresh, updateRibbon, renderPanel, renderRail, setSel, OBJ,
      editorFile = 'editor.html',
    } = ctx;

    const docId = (DOC && (DOC.id || DOC.name)) || 'doc';
    if (window.KSEditorDocPc) {
      KSEditorDocPc.hydrate(
        S,
        docId,
        () => seedFor(ctx.docKind || 'web'),
        () => seedDocBatches(ctx.docKind || 'web'),
      );
    } else {
      if (!S.proposedChanges || !S.proposedChanges.length) S.proposedChanges = seedFor(ctx.docKind || 'web');
      if (!S.docPcBatches || !S.docPcBatches.length) S.docPcBatches = seedDocBatches(ctx.docKind || 'web');
    }
    if (!S.pcScope) S.pcScope = (S.sel && S.sel.kind === 'document') ? 'doc' : 'item';
    syncProposedSet(S);

    const DocPC = window.KSEditorDocPc
      ? KSEditorDocPc.install({
        S, $, esc, icon, chip, KS, ME, NOW, DOC, page, secEl, editorFile,
        refresh: () => { persistAll(); refresh(); },
        renderPanel: () => renderPanel(),
        syncProposedSet: () => syncProposedSet(S),
      })
      : null;

    let closeSidePane = null;

    function persistAll() {
      if (window.KSEditorDocPc) KSEditorDocPc.persist(S, docId);
    }

    function stamp(p) {
      p.modifiedBy = ME;
      p.modifiedAt = '10 Dec 2026, ' + NOW();
    }

    function findPc(id) {
      return (S.proposedChanges || []).find((x) => x.id === id);
    }

    function openFullEditor(p, secTitleHint) {
      if (!p || !p.id) return;
      const titleEl = $('pcPaneTitle'), bodyEl = $('pcPaneBody');
      const title = ((titleEl && titleEl.value) || p.title || 'Proposed change').trim();
      const bodyHtml = bodyEl ? bodyEl.innerHTML : (p.bodyHtml || '');
      const body = bodyEl ? (bodyEl.textContent || '').trim() : (p.body || '');
      const secElRef = secEl(p.sec);
      const secTitle = secTitleHint || (secElRef && secElRef.dataset.title) || p.sec || '';
      try {
        sessionStorage.setItem('ks.pchange.' + p.id, JSON.stringify({
          id: p.id, title, body, bodyHtml, status: p.status || 'Open',
          parent: DOC.name, sec: p.sec, secTitle,
          effectiveFrom: p.effectiveFrom || '', effectiveTo: p.effectiveTo || '',
          baseVer: p.baseVer || '',
        }));
      } catch (err) { /* ignore quota */ }
      const q = new URLSearchParams({ pchange: p.id, title, parent: DOC.name, secTitle });
      window.open(`${editorFile}?${q}`, '_blank', 'noopener,noreferrer');
      KS.toast(`Opened “${title}” in full editor`);
    }

    function persistPaneTo(p) {
      const titleEl = $('pcPaneTitle'), bodyEl = $('pcPaneBody');
      if (titleEl) {
        const t = (titleEl.value || '').trim();
        if (t) p.title = t;
      }
      if (bodyEl) {
        p.bodyHtml = bodyEl.innerHTML;
        p.body = (bodyEl.textContent || '').trim();
      }
      stamp(p);
      persistAll();
    }

    function openSideBySide(initPc) {
      if (S.rnEditing && typeof ctx.closeRnPane === 'function') ctx.closeRnPane();
      const pane = $('rnEditorPane'); if (!pane || !initPc) return;
      const treeEl = $('tree'), panelEl = $('panel');
      const wasTree = treeEl && treeEl.style.display !== 'none';
      const wasPanel = panelEl && panelEl.style.display !== 'none';
      if (treeEl) treeEl.style.display = 'none';
      if (panelEl) panelEl.style.display = 'none';
      $('canvas').classList.add('rn-readonly');
      const ribbonEl = $('ribbon');
      const ribbonParent = ribbonEl.parentNode;
      const ribbonNext = ribbonEl.nextSibling;
      let onCanvasClick = null;

      const closePane = () => {
        S.pcEditing = null;
        $('canvas').classList.remove('rn-readonly');
        if (onCanvasClick) page.removeEventListener('click', onCanvasClick, true);
        if (ribbonParent) ribbonParent.insertBefore(ribbonEl, ribbonNext);
        ribbonEl.classList.remove('hidden');
        page.querySelectorAll('.ks-sec.rn-linked').forEach((s) => s.classList.remove('rn-linked'));
        pane.className = 'hidden';
        pane.innerHTML = '';
        if (treeEl && wasTree) treeEl.style.display = '';
        if (panelEl && wasPanel) panelEl.style.display = '';
        closeSidePane = null;
        if (OBJ && OBJ.updateToolbar) OBJ.updateToolbar();
        updateRibbon();
      };
      closeSidePane = closePane;

      const renderPcInPane = (secId, explicit) => {
        const p = explicit || (S.proposedChanges || []).find((x) => x.sec === secId && (x.status === 'Open' || x.status === 'Submitted')) || null;
        S.pcEditing = p || { id: null, sec: secId, title: 'No proposed change' };
        page.querySelectorAll('.ks-sec').forEach((s) => s.classList.remove('sel', 'rn-linked'));
        const linkedSec = secEl(secId);
        if (linkedSec) {
          linkedSec.classList.add('sel', 'rn-linked');
          S.sel = { kind: 'section', id: linkedSec.dataset.sec, secId: linkedSec.dataset.sec, title: linkedSec.dataset.title };
          linkedSec.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        const secTitle = linkedSec ? linkedSec.dataset.title : secId;
        pane.className = 'flex-1 min-w-0 border-l-2 border-[#C9A5EE] bg-light-surface-wave flex flex-col';
        pane.setAttribute('aria-label', 'Proposed change editor');

        if (!p) {
          if (ribbonParent && ribbonEl.parentNode !== ribbonParent) ribbonParent.insertBefore(ribbonEl, ribbonNext);
          ribbonEl.classList.add('hidden');
          pane.innerHTML = `
            <div class="px-lg py-xs border-b border-light-outline-subtle bg-light-surface flex items-center gap-sm shrink-0">
              <span class="w-7 h-7 rounded-sm bg-[#F0E4FD] text-[#5B1E96] flex items-center justify-center shrink-0">${icon('rate_review', 17)}</span>
              <div class="flex-1 min-w-0">
                <p class="text-label-sm text-light-on-surface-muted leading-none">Proposed change · ${esc(secTitle)}</p>
                <p class="text-title-sm font-semibold text-light-on-surface truncate">No open proposal</p>
              </div>
              <button type="button" id="pcPaneClose" aria-label="Close proposed change" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface-variant hover:bg-light-surface-subtle shrink-0">${icon('close', 16)}Close</button>
            </div>
            <div class="flex-1 min-h-0 flex items-center justify-center p-xl">
              <div class="max-w-sm text-center flex flex-col items-center gap-sm">
                <span class="w-11 h-11 rounded-full bg-light-surface border border-light-outline-subtle text-light-on-surface-muted flex items-center justify-center">${icon('rate_review', 22)}</span>
                <p class="text-title-sm font-semibold text-light-on-surface">No open proposed change</p>
                <p class="text-body-sm text-light-on-surface-variant">There is no open proposal on <b>${esc(secTitle)}</b> yet.</p>
                <button type="button" data-act="pc-new" class="mt-xs inline-flex items-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('add', 16)}New proposed change</button>
              </div>
            </div>`;
          $('pcPaneClose').addEventListener('click', closePane);
          if (OBJ && OBJ.updateToolbar) OBJ.updateToolbar();
          updateRibbon();
          return;
        }

        const drift = hasDrift(p, secEl);
        const curVer = masterVerOf(secEl, p.sec);
        ribbonEl.classList.remove('hidden');
        pane.innerHTML = `
          <div class="px-lg py-xs border-b border-light-outline-subtle bg-light-surface flex items-center gap-sm shrink-0">
            <span class="w-7 h-7 rounded-sm bg-[#F0E4FD] text-[#5B1E96] flex items-center justify-center shrink-0">${icon('rate_review', 17)}</span>
            <div class="flex-1 min-w-0">
              <p class="text-label-sm text-light-on-surface-muted leading-none">Proposed change · On ${esc(secTitle)}</p>
              <input id="pcPaneTitle" value="${esc(p.title)}" aria-label="Proposed change title" class="w-full bg-transparent border-0 p-0 text-title-sm font-semibold text-light-on-surface focus:ring-0">
            </div>
            ${chip(p.status, statusKind(p.status))}
            <button type="button" id="pcPaneExpand" title="Open in full editor (new tab)" aria-label="Open in full editor" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface hover:bg-light-surface-subtle shrink-0">${icon('open_in_new', 16)}Full editor</button>
            <button type="button" id="pcPaneSave" class="px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover shrink-0">Save</button>
            <button type="button" id="pcPaneClose" aria-label="Close proposed change" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface-variant hover:bg-light-surface-subtle shrink-0">${icon('close', 16)}Close</button>
          </div>
          ${drift ? `<div class="px-lg py-xs bg-light-warning-container text-light-on-warning-container text-label-sm flex flex-wrap items-center gap-sm shrink-0">${icon('warning_amber', 16)}<span class="flex-1 min-w-0">Master version moved from v${esc(p.baseVer)} to v${esc(curVer)}.</span><button type="button" data-act="pc-resync-master" data-id="${p.id}" class="inline-flex items-center gap-0.5 px-sm py-0.5 rounded-sm border border-light-on-warning-container/30 font-semibold">${icon('sync', 14)}Resync to Master</button><button type="button" data-act="pc-diff" data-id="${p.id}" class="font-semibold underline">Show Differences</button></div>` : ''}
          <div id="pcRibbonSlot" class="shrink-0"></div>
          <div class="flex-1 min-h-0 overflow-y-auto p-xl">
            <article class="ks-page web mx-auto" aria-label="Proposed change content">
              <section class="ks-sec editing" data-sec="pchange" data-title="${esc(p.title)}">
                <div id="pcPaneBody" contenteditable="true" spellcheck="true" class="ks-body outline-none min-h-[420px] !border-0 !shadow-none !p-0">${p.bodyHtml || `<h1>${esc(p.title)}</h1><p>${esc(p.body || '')}</p>`}</div>
              </section>
            </article>
          </div>`;
        $('pcRibbonSlot').appendChild(ribbonEl);
        $('pcPaneClose').addEventListener('click', closePane);
        $('pcPaneExpand').addEventListener('click', () => openFullEditor(p, secTitle));
        $('pcPaneSave').addEventListener('click', () => {
          persistPaneTo(p);
          syncProposedSet(S);
          refresh();
          KS.toast(`Saved proposed change “${p.title}”`);
        });
        if (OBJ && OBJ.updateToolbar) OBJ.updateToolbar();
        updateRibbon();
        const ed = $('pcPaneBody');
        ed.focus();
        const initRange = document.createRange();
        initRange.selectNodeContents(ed);
        initRange.collapse(false);
        const wSel = window.getSelection(); wSel.removeAllRanges(); wSel.addRange(initRange);
        S.lastRange = initRange.cloneRange();
      };

      onCanvasClick = (ev) => {
        const sec = ev.target.closest('.ks-sec');
        if (!sec || !page.contains(sec)) return;
        ev.stopPropagation();
        renderPcInPane(sec.dataset.sec, null);
      };
      page.addEventListener('click', onCanvasClick, true);
      renderPcInPane(initPc.sec, initPc);
    }

    function newDialog() {
      if (S.sel && S.sel.kind === 'document') {
        const docId = (ctx.DOC && ctx.DOC.id) || '2749165';
        window.location.href = `proposed-changes.html?doc=${encodeURIComponent(docId)}&new=1`;
        return;
      }
      const curSecId = S.sel.secId || S.sel.id || (ctx.defaultSec || 'about');
      const curSec = secEl(curSecId);
      const body = `<div class="flex flex-col gap-md">
        <p class="text-body-sm text-light-on-surface-variant">Creates a proposed change on: <b class="text-light-on-surface">${esc(curSec ? curSec.dataset.title : curSecId)}</b></p>
        <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Name</span><input id="pcTitle" placeholder="e.g. Plan Change — objective return" class="w-full rounded-sm border border-light-outline px-sm py-xs text-body-md focus:border-light-primary focus:ring-0"></label>
        <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Proposed wording / summary</span><textarea id="pcBody" rows="4" placeholder="Describe the change, or paste the proposed wording…" class="w-full rounded-sm border border-light-outline px-sm py-xs text-body-md focus:border-light-primary focus:ring-0"></textarea></label>
        <div class="grid grid-cols-2 gap-sm">
          <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Effective from</span><input id="pcFrom" type="date" class="w-full rounded-sm border border-light-outline px-sm py-xs text-body-md focus:border-light-primary focus:ring-0"></label>
          <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Effective to</span><input id="pcTo" type="date" class="w-full rounded-sm border border-light-outline px-sm py-xs text-body-md focus:border-light-primary focus:ring-0"></label>
        </div>
      </div>`;
      KS.dialog({
        title: 'New proposed change', confirm: 'Create', size: 'max-w-lg', body,
        onConfirm: (b) => {
          const title = (b.querySelector('#pcTitle').value || '').trim();
          if (!title) { b.querySelector('#pcTitle').focus(); return false; }
          const summary = (b.querySelector('#pcBody').value || '').trim() || 'Proposed change recorded.';
          const nowStr = '10 Dec 2026, ' + NOW();
          const baseVer = curSec ? curSec.dataset.ver : '';
          const id = 'pc' + Date.now();
          const rec = {
            id, sec: curSecId, title, status: 'Open', baseVer,
            body: summary, bodyHtml: `<h1>${esc(title)}</h1><p>${esc(summary)}</p>`,
            createdBy: ME, createdAt: nowStr, modifiedBy: ME, modifiedAt: nowStr,
            effectiveFrom: b.querySelector('#pcFrom').value || '',
            effectiveTo: b.querySelector('#pcTo').value || '',
            source: 'editor', linkId: curSecId, copyId: 'copy-' + curSecId,
            proposalId: 'prop-' + id, proposedCopyId: 'pcopy-' + id,
          };
          S.proposedChanges.unshift(rec);
          syncProposedSet(S);
          persistAll();
          refresh();
          KS.toast(`Proposed change “${title}” created`);
        },
      });
    }

    function setStatus(p, status, toast) {
      if (!p) return;
      if (S.pcEditing && S.pcEditing.id === p.id) persistPaneTo(p);
      p.status = status;
      stamp(p);
      if (status === 'Applied' && p.sec) {
        const sec = secEl(p.sec);
        if (sec && p.bodyHtml) {
          const body = sec.querySelector('.ks-body');
          if (body) body.innerHTML = p.bodyHtml.replace(/<\/?ins\b[^>]*>/gi, '').replace(/<del\b[^>]*>[\s\S]*?<\/del>/gi, '');
        }
        S.proposed.delete(p.sec);
      }
      syncProposedSet(S);
      persistAll();
      refresh();
      if (S.pcEditing && S.pcEditing.id === p.id) {
        S.pcEditing = p;
        if (OBJ && OBJ.updateToolbar) OBJ.updateToolbar();
        updateRibbon();
        renderPanel();
      }
      KS.toast(toast);
    }

    function showDiff(p) {
      if (!p) return;
      const sec = secEl(p.sec);
      const master = sec ? (sec.querySelector('.ks-body')?.innerText || '').trim() : '';
      const proposed = (p.body || '').trim();
      KS.dialog({
        title: 'Differences vs master', confirm: 'Close', cancel: false, size: 'max-w-2xl',
        body: `<div class="grid grid-cols-1 md:grid-cols-2 gap-md">
          <div><h3 class="text-label-lg mb-xs">Master (v${esc(sec ? sec.dataset.ver : '')})</h3><div class="rounded-md border border-light-outline-subtle p-sm text-body-sm max-h-80 overflow-y-auto whitespace-pre-wrap">${esc(master.slice(0, 1200) || '—')}</div></div>
          <div><h3 class="text-label-lg mb-xs">Proposed (base v${esc(p.baseVer || '')})</h3><div class="rounded-md border border-[#C9A5EE] bg-[#F0E4FD]/40 p-sm text-body-sm max-h-80 overflow-y-auto whitespace-pre-wrap">${esc(proposed.slice(0, 1200) || '—')}</div></div>
        </div>`,
      });
    }

    function handleAct(act, a) {
      if (DocPC && DocPC.handleAct(act, a)) return true;
      if (!act || !act.startsWith('pc-')) return false;

      if (act === 'pc-status' || act === 'pc-status-sel') { S.pcStatus = a.dataset.v || a.value; renderPanel(); return true; }
      if (act === 'pc-new') { newDialog(); return true; }
      if (act === 'pc-del') {
        const idx = S.proposedChanges.findIndex((x) => x.id === a.dataset.id); if (idx < 0) return true;
        const [removed] = S.proposedChanges.splice(idx, 1);
        if (S.pcEditing && S.pcEditing.id === removed.id && closeSidePane) closeSidePane();
        syncProposedSet(S);
        persistAll();
        refresh();
        KS.toast(`Deleted proposed change “${removed.title}”`, {
          action: { label: 'Undo', onClick: () => { S.proposedChanges.splice(idx, 0, removed); syncProposedSet(S); persistAll(); refresh(); } },
        });
        return true;
      }
      if (act === 'pc-full') {
        const p = findPc(a.dataset.id);
        if (p) openFullEditor(p);
        return true;
      }
      if (act === 'pc-edit') {
        const p = findPc(a.dataset.id);
        if (p) openSideBySide(p);
        return true;
      }
      if (act === 'pc-submit') {
        const p = findPc(a.dataset.id) || S.pcEditing;
        setStatus(p, 'Submitted', `Submitted “${p.title}” for approval`);
        return true;
      }
      if (act === 'pc-apply') {
        const p = findPc(a.dataset.id) || S.pcEditing;
        setStatus(p, 'Applied', `Applied “${p.title}” to the master content`);
        return true;
      }
      if (act === 'pc-withdraw') {
        const p = findPc(a.dataset.id) || S.pcEditing;
        setStatus(p, 'Withdrawn', `Withdrew “${p.title}”`);
        return true;
      }
      if (act === 'pc-reject') {
        const p = findPc(a.dataset.id) || S.pcEditing;
        setStatus(p, 'Rejected', `Rejected “${p.title}”`);
        return true;
      }
      if (act === 'pc-diff') {
        showDiff(findPc(a.dataset.id) || S.pcEditing);
        return true;
      }
      if (act === 'pc-resync-master') {
        const p = findPc(a.dataset.id) || S.pcEditing;
        if (!p) return true;
        const sec = secEl(p.sec);
        const curVer = sec ? sec.dataset.ver : '';
        if (!curVer) {
          KS.toast('Could not read the current master version for this content item.');
          return true;
        }
        const prev = p.baseVer || '';
        p.baseVer = curVer;
        stamp(p);
        persistAll();
        refresh();
        KS.toast(`Resynced “${p.title}” to master v${curVer}${prev ? ` (was base v${prev})` : ''}.`);
        return true;
      }
      if (act === 'pc-history') {
        const p = findPc(a.dataset.id) || S.pcEditing;
        if (!p) return true;
        KS.toast(`${p.title}: created ${p.createdAt} by ${p.createdBy}; last modified ${p.modifiedAt} by ${p.modifiedBy}`, { duration: 7000 });
        return true;
      }
      if (act === 'pc-save-dates') {
        const p = findPc(a.dataset.id) || S.pcEditing;
        if (!p) return true;
        const from = $('pcDateFrom');
        const to = $('pcDateTo');
        if (from) p.effectiveFrom = from.value || '';
        if (to) p.effectiveTo = to.value || '';
        stamp(p);
        persistAll();
        refresh();
        KS.toast(`Dates saved for “${p.title}”`);
        return true;
      }
      if (act === 'pc-connect') {
        const p = findPc(a.dataset.id) || S.pcEditing;
        if (!p || !window.KSEditorConnect) return true;
        KSEditorConnect.openDialog({
          KS, esc, icon, chip, ME, NOW,
          target: p,
          scopeLabel: 'content proposed change',
          onChange: () => { stamp(p); persistAll(); refresh(); },
        });
        return true;
      }
      return false;
    }

    function createFromSave(secId, titleHint, bodyHtml, bodyText) {
      const sec = secEl(secId);
      const nowStr = '10 Dec 2026, ' + NOW();
      const title = titleHint || `Plan Change — ${sec ? sec.dataset.title : secId}`;
      const id = 'pc' + Date.now();
      const rec = {
        id, sec: secId, title, status: 'Open',
        baseVer: sec ? sec.dataset.ver : '',
        body: bodyText || 'Proposed change submitted from editor.',
        bodyHtml: bodyHtml || `<h1>${esc(title)}</h1><p>${esc(bodyText || '')}</p>`,
        createdBy: ME, createdAt: nowStr, modifiedBy: ME, modifiedAt: nowStr,
        effectiveFrom: '', effectiveTo: '',
        source: 'editor', linkId: secId, copyId: 'copy-' + secId,
        proposalId: 'prop-' + id, proposedCopyId: 'pcopy-' + id,
      };
      S.proposedChanges.unshift(rec);
      syncProposedSet(S);
      persistAll();
      return rec;
    }

    return {
      panelHtml: () => panelHtml({ S, esc, icon, chip, secEl }),
      handleAct,
      openSideBySide,
      openFullEditor,
      createFromSave,
      syncProposedSet: () => syncProposedSet(S),
      closeSidePane: () => { if (closeSidePane) closeSidePane(); },
      openProposeDialog: () => DocPC && DocPC.openProposeDialog(),
      DocPC,
      seedFor,
      STATUSES,
      persist: persistAll,
    };
  }

  window.KSEditorProposed = {
    install, seedFor, seedDocBatches, panelHtml, pcRibbonPane, pcDatesPane, syncProposedSet,
    statusKind, STATUSES, CONNECT_SYNC, connectSyncLabel, connectSyncKind, batchLifecycle,
  };
})();
