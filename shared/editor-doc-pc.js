/* Document-level Proposed Changes + Word round-trip (WordBuilder-style prototype).
   Creates one PC per content item, exports a Word-like HTML package with CONTENT_* /
   SECTION_* markers and proposalMappings, then Match / Sync back into proposed copies. */
(function () {
  'use strict';

  const STORAGE_PREFIX = 'ks.docpc.v3.';

  const plain = (html) => {
    const d = document.createElement('div');
    d.innerHTML = html || '';
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  };

  const normText = (html) => plain(html).toLowerCase();

  function storageKey(docId) {
    return STORAGE_PREFIX + String(docId || 'doc');
  }

  function loadStore(docId) {
    try {
      const raw = sessionStorage.getItem(storageKey(docId));
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;
      return {
        proposedChanges: Array.isArray(data.proposedChanges) ? data.proposedChanges : [],
        docPcBatches: Array.isArray(data.docPcBatches) ? data.docPcBatches : [],
      };
    } catch (e) {
      return null;
    }
  }

  function saveStore(docId, proposedChanges, docPcBatches) {
    try {
      sessionStorage.setItem(storageKey(docId), JSON.stringify({
        proposedChanges: proposedChanges || [],
        docPcBatches: docPcBatches || [],
        savedAt: Date.now(),
      }));
    } catch (e) { /* quota */ }
  }

  function hydrate(S, docId, seedFn, seedBatchesFn) {
    const stored = loadStore(docId);
    if (stored && (stored.proposedChanges.length || stored.docPcBatches.length)) {
      S.proposedChanges = stored.proposedChanges;
      S.docPcBatches = stored.docPcBatches || [];
      if (!S.docPcBatches.length && typeof seedBatchesFn === 'function') {
        S.docPcBatches = seedBatchesFn();
        saveStore(docId, S.proposedChanges, S.docPcBatches);
      }
      return true;
    }
    if (!Array.isArray(S.proposedChanges) || !S.proposedChanges.length) {
      S.proposedChanges = typeof seedFn === 'function' ? seedFn() : [];
    }
    if (!Array.isArray(S.docPcBatches) || !S.docPcBatches.length) {
      S.docPcBatches = typeof seedBatchesFn === 'function' ? seedBatchesFn() : [];
    }
    /* Ensure seed records have WordBuilder-shaped fields */
    S.proposedChanges.forEach((p) => {
      if (!p.kind) p.kind = 'content';
      if (!p.source) p.source = 'editor';
      if (!p.linkId) p.linkId = p.sec;
      if (!p.copyId) p.copyId = 'copy-' + p.sec;
      if (!p.proposalId && p.id) p.proposalId = 'prop-' + p.id;
      if (!p.proposedCopyId && p.id) p.proposedCopyId = 'pcopy-' + p.id;
    });
    saveStore(docId, S.proposedChanges, S.docPcBatches);
    return false;
  }

  function persist(S, docId) {
    saveStore(docId, S.proposedChanges || [], S.docPcBatches || []);
  }

  function contentItemsFromPage(page) {
    const items = [];
    let sectionId = 'root';
    let sectionTitle = 'Document';
    page.querySelectorAll('.ks-snode, .ks-sec').forEach((el) => {
      if (el.classList.contains('ks-snode')) {
        sectionId = el.dataset.sec || el.dataset.id || sectionId;
        sectionTitle = el.dataset.title || sectionTitle;
        return;
      }
      if (!el.classList.contains('ks-sec')) return;
      if (/^sn_/.test(el.dataset.sec || '')) return;
      const body = el.querySelector('.ks-body');
      items.push({
        sec: el.dataset.sec,
        linkId: el.dataset.sec,
        copyId: 'copy-' + el.dataset.sec,
        name: el.dataset.title || el.dataset.sec,
        sectionId,
        sectionName: sectionTitle,
        ver: el.dataset.ver || '',
        html: body ? body.innerHTML : '',
        el,
      });
    });
    return items;
  }

  function buildWordHtml({ DOC, batch, items, mappings }) {
    const esc = (window.KS && KS.esc) || ((s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
    const mapJson = JSON.stringify(mappings, null, 2);
    const body = items.map((it) => {
      const map = mappings.find((m) => m.linkId === it.linkId) || {};
      const tag = `CONTENT_${it.linkId}|prop:${map.proposalId || ''}|pcopy:${map.proposedCopyId || ''}|copy:${map.copyId || it.copyId}`;
      return `
<section data-section-id="${esc(it.sectionId)}" aria-label="${esc(it.sectionName)}">
  <h2 data-word-control="SECTION_${esc(it.sectionId)}">${esc(it.sectionName)}</h2>
  <article data-word-control="${esc(tag)}" data-link-id="${esc(it.linkId)}" data-content-name="${esc(it.name)}" class="ks-word-content">
    <h3>${esc(it.name)}</h3>
    <div class="ks-word-body">${it.html || '<p></p>'}</div>
  </article>
</section>`;
    }).join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(DOC.name)} – ${esc(batch.name)}</title>
<meta name="generator" content="Keystone prototype Word package (WordBuilder-compatible markers)">
<meta name="ks-batch-id" content="${esc(batch.id)}">
<meta name="ks-batch-name" content="${esc(batch.name)}">
<meta name="ks-doc-id" content="${esc(DOC.id || '')}">
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #1a1a1a; max-width: 720pt; margin: 24pt auto; padding: 0 24pt; line-height: 1.35; }
  h1 { font-size: 18pt; border-bottom: 1pt solid #999; padding-bottom: 6pt; }
  h2 { font-size: 14pt; color: #333; margin-top: 18pt; }
  h3 { font-size: 12pt; color: #444; margin-top: 12pt; }
  .ks-word-content { border: 1px dashed #9C9C9C; padding: 8pt 10pt; margin: 8pt 0 16pt; background: #fafafa; }
  .ks-word-body p { margin: 0 0 8pt; }
  .meta { font-size: 9pt; color: #666; margin-bottom: 18pt; }
  #ks-proposal-mappings { display: none; }
</style>
</head>
<body>
  <h1>${esc(DOC.name)}</h1>
  <p class="meta">Proposed Change batch: <b>${esc(batch.name)}</b> · ${esc(batch.itemCount)} content items · Prototype Word package (edit text inside the dashed boxes, then Match / Sync in Keystone)</p>
  ${body}
  <script type="application/json" id="ks-proposal-mappings">${mapJson.replace(/</g, '\\u003c')}</script>
</body>
</html>`;
  }

  function downloadText(filename, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function parseWordPackage(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    let mappings = [];
    const mapEl = doc.getElementById('ks-proposal-mappings');
    if (mapEl) {
      try { mappings = JSON.parse(mapEl.textContent || '[]'); } catch (e) { mappings = []; }
    }
    const controls = [];
    doc.querySelectorAll('[data-word-control], [data-link-id]').forEach((el) => {
      const control = el.getAttribute('data-word-control') || '';
      if (control.startsWith('SECTION_')) return;
      let linkId = el.getAttribute('data-link-id') || '';
      if (!linkId && control.startsWith('CONTENT_')) {
        linkId = control.replace(/^CONTENT_/, '').split('|')[0];
      }
      if (!linkId) return;
      const body = el.querySelector('.ks-word-body') || el;
      const name = el.getAttribute('data-content-name') || (el.querySelector('h3') && el.querySelector('h3').textContent) || linkId;
      const map = mappings.find((m) => String(m.linkId) === String(linkId)) || {};
      controls.push({
        linkId,
        name: (name || '').trim(),
        html: body.innerHTML,
        text: plain(body.innerHTML),
        proposalId: map.proposalId || '',
        proposedCopyId: map.proposedCopyId || '',
        copyId: map.copyId || '',
      });
    });
    return {
      batchId: doc.querySelector('meta[name="ks-batch-id"]')?.content || '',
      batchName: doc.querySelector('meta[name="ks-batch-name"]')?.content || '',
      docId: doc.querySelector('meta[name="ks-doc-id"]')?.content || '',
      mappings,
      controls,
    };
  }

  function matchWordToPcs(parsed, proposedChanges, items) {
    const byLink = new Map((proposedChanges || []).map((p) => [String(p.linkId || p.sec), p]));
    const itemByLink = new Map((items || []).map((it) => [String(it.linkId), it]));
    const seen = new Set();
    const rows = [];

    (parsed.controls || []).forEach((c) => {
      seen.add(String(c.linkId));
      const pc = byLink.get(String(c.linkId));
      const item = itemByLink.get(String(c.linkId));
      const baseline = pc ? normText(pc.bodyHtml) : (item ? normText(item.html) : '');
      const wordNorm = normText(c.html);
      const changed = baseline !== wordNorm;
      rows.push({
        linkId: c.linkId,
        name: c.name || (pc && pc.title) || (item && item.name) || c.linkId,
        status: pc || item ? 'matched' : 'orphan_in_word',
        changed,
        wordHtml: c.html,
        wordPreview: (c.text || '').slice(0, 160),
        proposalId: c.proposalId || (pc && pc.proposalId) || '',
        proposedCopyId: c.proposedCopyId || (pc && pc.proposedCopyId) || '',
        pcId: pc ? pc.id : null,
        sectionName: item ? item.sectionName : '',
      });
    });

    (proposedChanges || []).forEach((p) => {
      const lid = String(p.linkId || p.sec);
      if (seen.has(lid)) return;
      if (parsed.batchId && p.batchId && p.batchId !== parsed.batchId) return;
      rows.push({
        linkId: lid,
        name: p.title,
        status: 'missing_from_word',
        changed: false,
        wordHtml: '',
        wordPreview: '',
        proposalId: p.proposalId || '',
        proposedCopyId: p.proposedCopyId || '',
        pcId: p.id,
        sectionName: '',
      });
    });

    return rows;
  }

  function syncFromMatch(S, rows, ME, NOW) {
    const summary = { updated: 0, withdrawn: 0, skipped: 0, missing: 0 };
    const nowStr = '15 Dec 2026, ' + (typeof NOW === 'function' ? NOW() : '12:00');
    (rows || []).forEach((row) => {
      if (row.status === 'missing_from_word') { summary.missing++; return; }
      if (row.status === 'orphan_in_word' || !row.pcId) { summary.skipped++; return; }
      const p = (S.proposedChanges || []).find((x) => x.id === row.pcId);
      if (!p) { summary.skipped++; return; }
      if (!row.changed) {
        if (p.status === 'Open' || p.status === 'Submitted') {
          p.status = 'Withdrawn';
          p.modifiedBy = ME;
          p.modifiedAt = nowStr;
          p.wordSync = 'unchanged';
          summary.withdrawn++;
        } else {
          summary.skipped++;
        }
        return;
      }
      p.bodyHtml = row.wordHtml;
      p.body = plain(row.wordHtml).slice(0, 400);
      p.wordSync = 'synced';
      p.modifiedBy = ME;
      p.modifiedAt = nowStr;
      if (p.status === 'Withdrawn') p.status = 'Open';
      summary.updated++;
    });
    return summary;
  }

  function pcsForBatch(S, batch) {
    if (!batch) return [];
    return (S.proposedChanges || []).filter((p) => p.batchId === batch.id || p.parentId === batch.id);
  }

  function wordPackageForBatch(DOC, batch, pcs) {
    if (batch.exportHtml) return batch.exportHtml;
    const items = (pcs || []).map((p) => ({
      sec: p.sec, linkId: p.linkId || p.sec, copyId: p.copyId || ('copy-' + p.sec),
      name: p.title, sectionId: 'root', sectionName: 'Document', html: p.bodyHtml || `<p>${plain(p.body || '')}</p>`,
    }));
    const mappings = (pcs || []).map((p) => ({
      linkId: p.linkId || p.sec, copyId: p.copyId, proposalId: p.proposalId,
      proposedCopyId: p.proposedCopyId, name: p.title, pcId: p.id,
    }));
    return buildWordHtml({ DOC, batch, items, mappings });
  }

  /* Simulate external reviewers editing some Word content controls after Connect Upload. */
  function simulateConnectWordEdits(html, linkIdsToChange) {
    if (!html || !(linkIdsToChange || []).length) return html;
    const want = new Set(linkIdsToChange.map(String));
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('[data-word-control], [data-link-id]').forEach((el) => {
      const control = el.getAttribute('data-word-control') || '';
      if (control.startsWith('SECTION_')) return;
      let linkId = el.getAttribute('data-link-id') || '';
      if (!linkId && control.startsWith('CONTENT_')) linkId = control.replace(/^CONTENT_/, '').split('|')[0];
      if (!want.has(String(linkId))) return;
      const body = el.querySelector('.ks-word-body') || el;
      body.insertAdjacentHTML('beforeend', '<p><em>[Connect review] External reviewer updated this wording.</em></p>');
    });
    return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
  }

  /**
   * Connect Import for a document PC:
   * Compare the Word package returned from Connect to each related content PC.
   * Changed → Connect Resync Successful (apply Word HTML into the proposed change).
   * Unchanged → Cancelled (withdraw the proposed change).
   * Missing from Word → Failed.
   */
  function connectImportSync(S, batch, { DOC, ME, NOW } = {}) {
    const kids = pcsForBatch(S, batch);
    const nowStr = '15 Dec 2026, ' + (typeof NOW === 'function' ? NOW() : '12:00');
    const summary = { synced: 0, cancelled: 0, failed: 0 };
    if (!kids.length) return summary;

    let html = wordPackageForBatch(DOC, batch, kids);
    /* Prototype: leave the last related item unchanged so Cancelled is visible when 2+ children exist;
       with a single child, simulate a Word edit so Connect Resync Successful is demonstrated. */
    const changeLinks = kids.length === 1
      ? [String(kids[0].linkId || kids[0].sec)]
      : kids.slice(0, -1).map((p) => String(p.linkId || p.sec));
    html = simulateConnectWordEdits(html, changeLinks);
    batch.exportHtml = html;

    const parsed = parseWordPackage(html);
    const items = kids.map((p) => ({
      linkId: p.linkId || p.sec, name: p.title, html: p.bodyHtml, sectionName: '',
    }));
    const rows = matchWordToPcs(parsed, kids, items);

    rows.forEach((row) => {
      if (!row.pcId) {
        if (row.status === 'orphan_in_word') return;
        return;
      }
      const p = (S.proposedChanges || []).find((x) => x.id === row.pcId);
      if (!p) return;
      if (row.status === 'missing_from_word') {
        p.connectSyncStatus = 'failed';
        p.modifiedBy = ME;
        p.modifiedAt = nowStr;
        summary.failed++;
        return;
      }
      if (!row.changed) {
        p.connectSyncStatus = 'cancelled';
        p.status = 'Withdrawn';
        p.wordSync = 'unchanged';
        p.modifiedBy = ME;
        p.modifiedAt = nowStr;
        summary.cancelled++;
        return;
      }
      p.bodyHtml = row.wordHtml;
      p.body = plain(row.wordHtml).slice(0, 400);
      p.connectSyncStatus = 'sync-success';
      p.wordSync = 'synced';
      p.modifiedBy = ME;
      p.modifiedAt = nowStr;
      if (p.status === 'Withdrawn' || p.status === 'Rejected') p.status = 'Open';
      summary.synced++;
    });
    return summary;
  }

  /** Connect Import for a standalone content PC (same changed→sync / unchanged→cancel rule). */
  function connectImportContent(pc, { ME, NOW, simulateChanged } = {}) {
    if (!pc) return { synced: 0, cancelled: 0 };
    const nowStr = '15 Dec 2026, ' + (typeof NOW === 'function' ? NOW() : '12:00');
    const baseline = pc.connectUploadHtml != null ? pc.connectUploadHtml : (pc.bodyHtml || '');
    /* Prototype: Connect usually returns an edited Word copy unless simulateUnchanged is set */
    const willChange = simulateChanged !== undefined
      ? !!simulateChanged
      : !(pc.connect && pc.connect.simulateUnchanged);
    const returned = willChange
      ? (baseline || '<p></p>') + '<p><em>[Connect review] External reviewer updated this wording.</em></p>'
      : baseline;
    if (normText(returned) === normText(baseline)) {
      pc.connectSyncStatus = 'cancelled';
      pc.status = 'Withdrawn';
      pc.wordSync = 'unchanged';
      pc.modifiedBy = ME;
      pc.modifiedAt = nowStr;
      return { synced: 0, cancelled: 1 };
    }
    pc.bodyHtml = returned;
    pc.body = plain(returned).slice(0, 400);
    pc.connectSyncStatus = 'sync-success';
    pc.wordSync = 'synced';
    pc.modifiedBy = ME;
    pc.modifiedAt = nowStr;
    if (pc.status === 'Withdrawn' || pc.status === 'Rejected') pc.status = 'Open';
    return { synced: 1, cancelled: 0 };
  }

  function install(ctx) {
    const {
      S, $, esc, icon, chip, KS, ME, NOW, DOC, page, secEl,
      refresh, renderPanel, syncProposedSet, editorFile = 'editor.html',
    } = ctx;

    const docId = DOC.id || DOC.name || 'doc';
    if (!S.docPcBatches) S.docPcBatches = [];
    if (!S.pcScope) S.pcScope = S.sel && S.sel.kind === 'document' ? 'doc' : 'item';
    if (!S.pcBatchFlt) S.pcBatchFlt = 'all';

    function persistNow() {
      persist(S, docId);
    }

    function items() {
      return contentItemsFromPage(page);
    }

    function createBatch({ name, folderLabel, excludedSecIds, createProposals }) {
      const all = items();
      const excluded = new Set((excludedSecIds || []).map(String));
      const included = all.filter((it) => !excluded.has(String(it.sec)));
      if (!included.length) return null;

      const batchId = 'batch' + Date.now();
      const nowStr = '15 Dec 2026, ' + NOW();
      const batchName = (name || 'Plan Change 1').trim();
      const wordFileName = `${DOC.name} – ${batchName}.doc.html`;
      const mappings = [];
      const created = [];

      if (createProposals !== false) {
        included.forEach((it, idx) => {
          const id = 'pc' + Date.now() + '-' + idx;
          const proposalId = 'prop-' + id;
          const proposedCopyId = 'pcopy-' + id;
          const rec = {
            id,
            kind: 'content',
            sec: it.sec,
            linkId: it.linkId,
            copyId: it.copyId,
            proposalId,
            proposedCopyId,
            title: `${batchName} — ${it.name}`,
            status: 'Open',
            baseVer: it.ver || '',
            body: plain(it.html).slice(0, 280) || 'Proposed change opened for Word review.',
            bodyHtml: it.html || `<h1>${esc(it.name)}</h1><p></p>`,
            createdBy: ME,
            createdAt: nowStr,
            modifiedBy: ME,
            modifiedAt: nowStr,
            effectiveFrom: '',
            effectiveTo: '',
            batchId,
            batchName,
            parentId: batchId,
            source: 'word-batch',
            wordSync: 'exported',
            connect: {
              workspaceUuid: '',
              workspaceName: '',
              status: 'idle',
              lastUploadAt: '',
              lastDownloadAt: '',
              participants: [],
            },
          };
          created.push(rec);
          mappings.push({
            linkId: it.linkId,
            copyId: it.copyId,
            proposalId,
            proposedCopyId,
            name: it.name,
            pcId: id,
          });
        });
        S.proposedChanges = created.concat(S.proposedChanges || []);
      } else {
        included.forEach((it) => {
          mappings.push({
            linkId: it.linkId,
            copyId: it.copyId,
            proposalId: '',
            proposedCopyId: '',
            name: it.name,
          });
        });
      }

      const batch = {
        id: batchId,
        kind: 'document',
        name: batchName,
        title: batchName,
        folderLabel: folderLabel || 'Proposed changes',
        createdAt: nowStr,
        createdBy: ME,
        modifiedAt: nowStr,
        modifiedBy: ME,
        itemCount: included.length,
        wordFileName,
        status: 'Open',
        createProposals: createProposals !== false,
        connect: {
          workspaceUuid: '',
          workspaceName: '',
          status: 'idle',
          lastUploadAt: '',
          lastDownloadAt: '',
          participants: [],
        },
      };
      S.docPcBatches.unshift(batch);

      const exportItems = included.map((it) => {
        const map = mappings.find((m) => m.linkId === it.linkId);
        const pc = created.find((p) => p.sec === it.sec);
        return {
          ...it,
          html: pc ? pc.bodyHtml : it.html,
        };
      });
      const html = buildWordHtml({ DOC, batch, items: exportItems, mappings });
      downloadText(wordFileName, html);
      batch.exportHtml = html;
      try {
        sessionStorage.setItem(STORAGE_PREFIX + 'lastword.' + docId, html);
      } catch (e) { /* ignore */ }

      if (typeof syncProposedSet === 'function') syncProposedSet();
      persistNow();
      return { batch, created, mappings };
    }

    function redownloadBatch(batchId) {
      const batch = (S.docPcBatches || []).find((b) => b.id === batchId);
      if (!batch) return false;
      let html = batch.exportHtml;
      if (!html) {
        try { html = sessionStorage.getItem(STORAGE_PREFIX + 'lastword.' + docId) || ''; } catch (e) { html = ''; }
      }
      if (!html) {
        /* Rebuild from current PCs in the batch */
        const pcs = (S.proposedChanges || []).filter((p) => p.batchId === batchId);
        const all = items();
        const exportItems = pcs.map((p) => {
          const it = all.find((x) => x.sec === p.sec) || { sec: p.sec, linkId: p.linkId || p.sec, name: p.title, sectionId: 'root', sectionName: 'Document', html: p.bodyHtml };
          return { ...it, html: p.bodyHtml, linkId: p.linkId || p.sec, copyId: p.copyId || ('copy-' + p.sec) };
        });
        const mappings = pcs.map((p) => ({
          linkId: p.linkId || p.sec,
          copyId: p.copyId,
          proposalId: p.proposalId,
          proposedCopyId: p.proposedCopyId,
          name: p.title,
          pcId: p.id,
        }));
        html = buildWordHtml({ DOC, batch, items: exportItems, mappings });
        batch.exportHtml = html;
      }
      downloadText(batch.wordFileName || `${DOC.name} – ${batch.name}.doc.html`, html);
      persistNow();
      return true;
    }

    function openProposeDialog() {
      window.location.href = `proposed-changes.html?doc=${encodeURIComponent(docId)}&new=1`;
    }
    function _legacyOpenProposeDialog() {
      const all = items();
      const rows = all.map((it) => `<label class="flex items-start gap-sm py-xs border-b border-light-outline-subtle last:border-0">
        <input type="checkbox" data-pc-inc="${esc(it.sec)}" checked class="mt-1 rounded-sm border-light-outline-input text-light-primary focus:ring-0">
        <span class="min-w-0"><span class="block text-body-md text-light-on-surface">${esc(it.name)}</span>
        <span class="block text-label-sm text-light-on-surface-muted">${esc(it.sectionName)} · v${esc(it.ver || '—')}</span></span>
      </label>`).join('');

      const body = `<div class="flex flex-col gap-md">
        <p class="text-body-sm text-light-on-surface-variant">Creates a Proposed Change for each included content item (WordBuilder flow), then downloads a Word package you can edit and sync back.</p>
        <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Proposed Change name</span>
          <input id="docPcName" value="Plan Change 1" class="w-full rounded-sm border border-light-outline px-sm py-xs text-body-md focus:border-light-primary focus:ring-0"></label>
        <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Folder</span>
          <select id="docPcFolder" class="w-full rounded-sm border border-light-outline px-sm py-xs text-body-md focus:border-light-primary focus:ring-0">
            <option>Proposed changes</option>
            <option>\\Root\\00. CAB Demo\\Proposed</option>
            <option>\\Root\\Product disclosure\\Changes</option>
          </select></label>
        <label class="flex items-start gap-sm text-body-md"><input id="docPcCreate" type="checkbox" checked class="mt-1 rounded-sm border-light-outline-input text-light-primary focus:ring-0">
          <span>Create a Proposed Change for each included content item</span></label>
        <div>
          <div class="flex items-center justify-between mb-xs">
            <span class="text-label-md text-light-on-surface-variant">Content items (${all.length})</span>
            <span class="inline-flex gap-xs">
              <button type="button" data-pc-all class="text-label-sm text-light-primary hover:underline">Select all</button>
              <button type="button" data-pc-none class="text-label-sm text-light-primary hover:underline">None</button>
            </span>
          </div>
          <div class="max-h-56 overflow-y-auto rounded-md border border-light-outline-subtle px-sm">${rows || '<p class="text-body-sm text-light-on-surface-muted py-sm">No content items in this document.</p>'}</div>
        </div>
      </div>`;

      const box = KS.dialog({
        title: 'Propose document for Word review',
        confirm: 'Create proposals & build Word',
        size: 'max-w-2xl',
        body,
        onConfirm: (b) => {
          const name = (b.querySelector('#docPcName').value || '').trim();
          if (!name) { b.querySelector('#docPcName').focus(); return false; }
          const excluded = [...b.querySelectorAll('[data-pc-inc]')].filter((c) => !c.checked).map((c) => c.getAttribute('data-pc-inc'));
          const result = createBatch({
            name,
            folderLabel: b.querySelector('#docPcFolder').value,
            excludedSecIds: excluded,
            createProposals: b.querySelector('#docPcCreate').checked,
          });
          if (!result) {
            KS.toast('Select at least one content item.');
            return false;
          }
          S.pcScope = 'doc';
          S.panel = 'proposed';
          if (typeof refresh === 'function') refresh();
          else if (typeof renderPanel === 'function') renderPanel();
          KS.toast(`Created ${result.created.length} proposed ${result.created.length === 1 ? 'change' : 'changes'} and downloaded “${result.batch.wordFileName}”.`, {
            duration: 8000,
            action: {
              label: 'Manage all',
              onClick: () => { window.location.href = `proposed-changes.html?doc=${encodeURIComponent(docId)}`; },
            },
          });
        },
      });

      box.querySelector('[data-pc-all]')?.addEventListener('click', () => {
        box.querySelectorAll('[data-pc-inc]').forEach((c) => { c.checked = true; });
      });
      box.querySelector('[data-pc-none]')?.addEventListener('click', () => {
        box.querySelectorAll('[data-pc-inc]').forEach((c) => { c.checked = false; });
      });
    }

    function openMatchSyncDialog(batchIdHint) {
      const body = `<div class="flex flex-col gap-md">
        <p class="text-body-sm text-light-on-surface-variant">Upload the Word package HTML you downloaded (or edited), then Match content controls to proposed changes and Sync updates into each proposed copy.</p>
        <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Word package (.doc.html)</span>
          <input id="docPcFile" type="file" accept=".html,.htm,text/html" class="w-full text-body-sm"></label>
        <div id="docPcMatchOut" class="hidden"></div>
      </div>`;

      const box = KS.dialog({
        title: 'Match & sync Word',
        confirm: null,
        cancel: 'Close',
        size: 'max-w-3xl',
        body,
      });

      let lastRows = null;
      const out = box.querySelector('#docPcMatchOut');
      const fileInput = box.querySelector('#docPcFile');

      const renderRows = (rows, summary) => {
        lastRows = rows;
        const counts = {
          matched: rows.filter((r) => r.status === 'matched').length,
          changed: rows.filter((r) => r.changed).length,
          missing: rows.filter((r) => r.status === 'missing_from_word').length,
          orphan: rows.filter((r) => r.status === 'orphan_in_word').length,
        };
        out.classList.remove('hidden');
        out.innerHTML = `
          <div class="grid grid-cols-4 gap-sm mb-sm">
            ${[['Matched', counts.matched], ['Changed', counts.changed], ['Missing', counts.missing], ['Orphan', counts.orphan]].map(([l, n]) =>
              `<div class="rounded-md border border-light-outline-subtle p-sm"><p class="text-headline-md tabular-nums">${n}</p><p class="text-label-sm text-light-on-surface-variant">${l}</p></div>`).join('')}
          </div>
          ${summary ? `<p class="text-body-sm text-light-on-success-container mb-sm">Synced: <b>${summary.updated}</b> updated, <b>${summary.withdrawn}</b> withdrawn (unchanged), <b>${summary.skipped}</b> skipped.</p>` : ''}
          <div class="max-h-64 overflow-y-auto rounded-md border border-light-outline-subtle">
            <table class="w-full text-left text-body-sm">
              <thead class="sticky top-0 bg-light-surface-subtle text-label-sm text-light-on-surface-variant"><tr>
                <th class="px-sm py-xs">Content</th><th class="px-sm py-xs">Status</th><th class="px-sm py-xs">Change</th><th class="px-sm py-xs">Preview</th>
              </tr></thead>
              <tbody>${rows.map((r) => `<tr class="border-t border-light-outline-subtle">
                <td class="px-sm py-xs font-medium">${esc(r.name)}</td>
                <td class="px-sm py-xs">${chip(r.status === 'matched' ? 'Matched' : r.status === 'missing_from_word' ? 'Missing' : 'Orphan', r.status === 'matched' ? 'success' : r.status === 'missing_from_word' ? 'warning' : 'neutral')}</td>
                <td class="px-sm py-xs">${r.changed ? chip('Edited', 'info') : '—'}</td>
                <td class="px-sm py-xs text-light-on-surface-muted truncate max-w-[14rem]" title="${esc(r.wordPreview)}">${esc(r.wordPreview || '—')}</td>
              </tr>`).join('')}</tbody>
            </table>
          </div>
          <div class="flex justify-end gap-sm mt-md">
            <button type="button" data-docpc-sync class="px-lg py-xs rounded-sm text-label-md text-light-on-primary bg-light-primary hover:bg-light-primary-hover ${counts.matched ? '' : 'opacity-50 cursor-not-allowed'}" ${counts.matched ? '' : 'disabled'}>Sync Proposed Changes from Word</button>
          </div>`;
        out.querySelector('[data-docpc-sync]')?.addEventListener('click', () => {
          if (!lastRows) return;
          const summary = syncFromMatch(S, lastRows, ME, NOW);
          if (typeof syncProposedSet === 'function') syncProposedSet();
          persistNow();
          if (typeof refresh === 'function') refresh();
          renderRows(lastRows, summary);
          KS.toast(`Sync complete: ${summary.updated} updated, ${summary.withdrawn} withdrawn.`);
        });
      };

      fileInput.addEventListener('change', async () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        const text = await file.text();
        const parsed = parseWordPackage(text);
        if (batchIdHint && !parsed.batchId) parsed.batchId = batchIdHint;
        const pcs = (S.proposedChanges || []).filter((p) => !parsed.batchId || p.batchId === parsed.batchId || p.source === 'word-batch');
        const rows = matchWordToPcs(parsed, pcs.length ? pcs : S.proposedChanges, items());
        renderRows(rows);
      });
    }

    function handleAct(act, a) {
      if (!act || !act.startsWith('docpc-')) return false;
      if (act === 'docpc-propose') {
        window.location.href = `proposed-changes.html?doc=${encodeURIComponent(docId)}&new=1`;
        return true;
      }
      if (act === 'docpc-match') { openMatchSyncDialog(a.dataset.batch || ''); return true; }
      if (act === 'docpc-redownload') {
        if (!redownloadBatch(a.dataset.batch)) KS.toast('Could not rebuild that Word package.');
        else KS.toast('Downloaded Word package again.');
        return true;
      }
      if (act === 'docpc-manage') {
        window.location.href = `proposed-changes.html?doc=${encodeURIComponent(docId)}`;
        return true;
      }
      if (act === 'docpc-scope') {
        S.pcScope = a.dataset.v || 'doc';
        if (typeof renderPanel === 'function') renderPanel();
        return true;
      }
      if (act === 'docpc-batch-flt') {
        S.pcBatchFlt = a.dataset.v || 'all';
        if (typeof renderPanel === 'function') renderPanel();
        return true;
      }
      if (act === 'docpc-submit-batch') {
        const bid = a.dataset.batch;
        let n = 0;
        (S.proposedChanges || []).forEach((p) => {
          if (p.batchId === bid && p.status === 'Open') {
            p.status = 'Submitted';
            p.modifiedBy = ME;
            p.modifiedAt = '15 Dec 2026, ' + NOW();
            n++;
          }
        });
        if (typeof syncProposedSet === 'function') syncProposedSet();
        persistNow();
        if (typeof refresh === 'function') refresh();
        KS.toast(n ? `Submitted ${n} proposed ${n === 1 ? 'change' : 'changes'} in this batch.` : 'No open proposals in that batch.');
        return true;
      }
      if (act === 'docpc-connect') {
        const batch = (S.docPcBatches || []).find((b) => b.id === a.dataset.batch);
        if (!batch || !window.KSEditorConnect) return true;
        KSEditorConnect.openDialog({
          KS, esc, icon, chip, ME, NOW,
          target: batch,
          scopeLabel: 'document-level proposed change',
          onChange: () => {
            persistNow();
            if (typeof refresh === 'function') refresh();
            else if (typeof renderPanel === 'function') renderPanel();
          },
        });
        return true;
      }
      return false;
    }

    return {
      persist: persistNow,
      createBatch,
      openProposeDialog,
      openMatchSyncDialog,
      redownloadBatch,
      handleAct,
      items,
      docId,
      editorFile,
    };
  }

  window.KSEditorDocPc = {
    install,
    hydrate,
    persist,
    loadStore,
    saveStore,
    contentItemsFromPage,
    buildWordHtml,
    parseWordPackage,
    matchWordToPcs,
    syncFromMatch,
    pcsForBatch,
    wordPackageForBatch,
    simulateConnectWordEdits,
    connectImportSync,
    connectImportContent,
    storageKey,
  };
})();
