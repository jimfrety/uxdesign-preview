/* Objective Connect integration for Proposed Changes (prototype simulation).
   Mirrors Keystone’s connect-integration-app on a PC:
   Choose Workspace → Invite Participants → Upload / Download → Open Connect. */
(function () {
  'use strict';

  const WORKSPACES = [
    { uuid: 'ws-fact-sheet-review', name: 'Fact Sheet Review — Q1', org: 'MyOrg CAB' },
    { uuid: 'ws-plan-change-c49', name: 'Plan Change C49arat', org: 'Planning' },
    { uuid: 'ws-pds-refresh', name: 'PDS wording refresh', org: 'Product disclosure' },
  ];

  function ensureConnect(target) {
    if (!target.connect) {
      target.connect = {
        workspaceUuid: '',
        workspaceName: '',
        status: 'idle',
        lastUploadAt: '',
        lastDownloadAt: '',
        participants: [],
      };
    }
    return target.connect;
  }

  function statusChip(connect, chip) {
    if (!connect || !connect.workspaceUuid) return chip('Not in Connect', 'neutral');
    if (connect.status === 'uploaded') return chip('Current version loaded to Connect', 'info');
    if (connect.status === 'downloaded' || connect.status === 'imported') return chip('Imported from Connect', 'success');
    return chip('Workspace linked (not uploaded)', 'purple');
  }

  function wasUploaded(connect) {
    if (!connect) return false;
    return !!(connect.lastUploadAt || connect.status === 'uploaded' || connect.status === 'downloaded' || connect.status === 'imported');
  }

  function defaultWorkspace(target) {
    const c = ensureConnect(target);
    if (c.workspaceUuid) return WORKSPACES.find((w) => w.uuid === c.workspaceUuid) || { uuid: c.workspaceUuid, name: c.workspaceName || c.workspaceUuid };
    return WORKSPACES[0];
  }

  /** Direct Connect Upload (manage screen). Returns the connect record. */
  function upload(target, { ME, NOW } = {}) {
    const c = ensureConnect(target);
    const ws = defaultWorkspace(target);
    c.workspaceUuid = ws.uuid;
    c.workspaceName = ws.name;
    c.status = 'uploaded';
    c.lastUploadAt = typeof NOW === 'function' ? ('15 Dec 2026, ' + NOW()) : (c.lastUploadAt || '15 Dec 2026, 12:00');
    if (ME) { target.modifiedBy = ME; target.modifiedAt = c.lastUploadAt; }
    return c;
  }

  /** Direct Connect Import — only after upload. Returns false if not yet uploaded. */
  function importFromConnect(target, { ME, NOW } = {}) {
    const c = ensureConnect(target);
    if (!wasUploaded(c)) return false;
    const stamp = typeof NOW === 'function' ? ('15 Dec 2026, ' + NOW()) : '15 Dec 2026, 12:00';
    c.status = 'imported';
    c.lastDownloadAt = stamp;
    if (ME) { target.modifiedBy = ME; target.modifiedAt = stamp; }
    return c;
  }

  function openDialog(ctx) {
    const {
      KS, esc, icon, chip, ME, NOW,
      target, /* document or content PC record */
      scopeLabel = 'proposed change',
      mode = 'manage', /* 'upload' = first upload from Word Package builder; 'manage' = existing PC */
      onChange,
      onUpload,
      onImport,
    } = ctx;
    if (!target) return;
    const c = ensureConnect(target);
    const fld = 'w-full rounded-sm border border-light-outline px-sm py-xs text-body-md focus:border-light-primary focus:ring-0 bg-light-surface';
    const isUploadMode = mode === 'upload';
    let participants = [...(c.participants || [])];

    const renderChips = () => participants.length
      ? participants.map((email, idx) => `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-light-primary-container text-light-primary text-label-sm">${esc(email)}<button type="button" data-oc-rm="${idx}" aria-label="Remove ${esc(email)}" class="hover:opacity-75">&times;</button></span>`).join('')
      : '<span class="text-label-sm text-light-on-surface-muted">No participants added yet.</span>';

    const body = `<div class="flex flex-col gap-md">
      <p class="text-body-sm text-light-on-surface-variant">Integrate with <b class="text-light-on-surface">Objective Connect</b> to share this ${esc(scopeLabel)} for external review. ${isUploadMode ? 'Choose or create a workspace, invite reviewers, and upload the Word package.' : 'Manage workspace participants, re-upload a Word package, or download reviewed content back into Keystone.'}</p>

      <div class="flex flex-col gap-xs">
        <div class="flex items-center justify-between gap-sm">
          <label for="ocWs" class="text-label-md text-light-on-surface-variant">Choose workspace</label>
          <button type="button" data-oc="toggle-create" class="inline-flex items-center gap-0.5 text-label-sm text-light-primary hover:underline">${icon('add', 15)}New workspace</button>
        </div>
        <select id="ocWs" class="${fld}">
          <option value="">Select a workspace…</option>
          ${WORKSPACES.map((w) => `<option value="${esc(w.uuid)}" ${c.workspaceUuid === w.uuid ? 'selected' : ''}>${esc(w.name)} (${esc(w.org)})</option>`).join('')}
        </select>
        <div id="ocCreateRow" class="hidden flex items-center gap-xs pt-xs">
          <input id="ocNewWsName" type="text" placeholder="New workspace name…" value="${esc(`${target.title || target.name || 'Proposed change'} review`)}" class="${fld}">
          <button type="button" data-oc="create-confirm" class="shrink-0 px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">Create</button>
        </div>
      </div>

      <div class="flex flex-col gap-xs">
        <label for="ocPersonInp" class="text-label-md text-light-on-surface-variant">Invite participants</label>
        <div class="flex items-center gap-xs">
          <input id="ocPersonInp" type="email" placeholder="reviewer@example.com (press Enter to add)" class="${fld}">
          <button type="button" data-oc="add-person" class="shrink-0 inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline text-label-md text-light-on-surface hover:bg-light-surface-subtle">${icon('person_add', 16)}Add</button>
        </div>
        <div id="ocChips" class="flex flex-wrap gap-xs pt-xs">${renderChips()}</div>
      </div>

      <div id="ocStatus" class="rounded-sm bg-light-surface-subtle px-sm py-xs text-body-sm text-light-on-surface-variant flex items-center justify-between gap-sm">
        <span>${c.workspaceUuid
          ? `Linked to <b class="text-light-on-surface">${esc(c.workspaceName || c.workspaceUuid)}</b>${c.lastUploadAt ? ` · Last upload ${esc(c.lastUploadAt)}` : ''}${c.lastDownloadAt ? ` · Last download ${esc(c.lastDownloadAt)}` : ''}`
          : 'Not in Connect yet — choose a workspace to upload.'}</span>
        ${!isUploadMode ? `<button type="button" data-oc="open" class="shrink-0 inline-flex items-center gap-0.5 text-label-sm text-light-primary hover:underline">${icon('open_in_new', 14)}Open Connect</button>` : ''}
      </div>

      ${!isUploadMode ? `<div class="flex flex-wrap gap-sm pt-xs border-t border-light-outline-subtle">
        <button type="button" data-oc="upload" class="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('cloud_upload', 16)}Upload to Connect</button>
        <button type="button" data-oc="download" ${wasUploaded(c) ? '' : 'disabled title="Not in Connect — upload first"'} class="inline-flex items-center gap-xs px-md py-xs rounded-sm border border-light-outline text-label-md text-light-on-surface hover:bg-light-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed">${icon('cloud_download', 16)}Download from Connect</button>
      </div>` : ''}
    </div>`;

    const stamp = () => '15 Dec 2026, ' + (typeof NOW === 'function' ? NOW() : '12:00');
    const requireWs = (root) => {
      const sel = root.querySelector('#ocWs');
      if (!sel.value) {
        KS.toast('Choose a Connect workspace first.');
        sel.focus();
        return false;
      }
      const ws = WORKSPACES.find((w) => w.uuid === sel.value);
      c.workspaceUuid = sel.value;
      c.workspaceName = ws ? ws.name : sel.value;
      return true;
    };
    const absorbPendingEmail = (root) => {
      const inp = root.querySelector('#ocPersonInp');
      const raw = (inp && inp.value || '').trim();
      if (!raw) return;
      raw.split(',').map((s) => s.trim()).filter(Boolean).forEach((email) => {
        if (!participants.includes(email)) participants.push(email);
      });
      inp.value = '';
      const chipsEl = root.querySelector('#ocChips');
      if (chipsEl) chipsEl.innerHTML = renderChips();
    };

    const box = KS.dialog({
      title: isUploadMode ? 'Upload Word Package to Objective Connect' : 'Manage Objective Connect Workspace',
      confirm: isUploadMode ? 'Upload to Connect' : 'Save & Close',
      cancel: 'Cancel',
      size: 'max-w-xl',
      body,
      onConfirm: (b) => {
        absorbPendingEmail(b);
        c.participants = [...participants];
        if (isUploadMode) {
          if (!requireWs(b)) return false;
          c.status = 'uploaded';
          c.lastUploadAt = stamp();
          if (typeof onUpload === 'function') onUpload(c, target, b);
          return;
        }
        const sel = b.querySelector('#ocWs');
        const ws = WORKSPACES.find((w) => w.uuid === sel.value);
        c.workspaceUuid = sel.value || '';
        c.workspaceName = ws ? ws.name : '';
        if (typeof onChange === 'function') onChange(target);
      },
    });

    box.addEventListener('keydown', (e) => {
      if (e.target && e.target.id === 'ocPersonInp' && e.key === 'Enter' && !(window.KS && KS.isComposing && KS.isComposing(e))) {
        e.preventDefault();
        absorbPendingEmail(box);
      }
    });

    box.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-oc-rm]');
      if (rm) {
        participants.splice(Number(rm.dataset.ocRm), 1);
        const chipsEl = box.querySelector('#ocChips');
        if (chipsEl) chipsEl.innerHTML = renderChips();
        return;
      }
      const b = e.target.closest('[data-oc]'); if (!b) return;
      const act = b.dataset.oc;
      if (act === 'toggle-create') {
        const row = box.querySelector('#ocCreateRow');
        if (row) {
          row.classList.toggle('hidden');
          if (!row.classList.contains('hidden')) box.querySelector('#ocNewWsName')?.focus();
        }
        return;
      }
      if (act === 'create-confirm') {
        const inp = box.querySelector('#ocNewWsName');
        const name = (inp && inp.value || '').trim();
        if (!name) return KS.toast('Enter a workspace name.');
        const uuid = 'ws-custom-' + Date.now();
        WORKSPACES.unshift({ uuid, name, org: 'MyOrg' });
        const sel = box.querySelector('#ocWs');
        sel.insertAdjacentHTML('beforeend', `<option value="${esc(uuid)}">${esc(name)} (MyOrg)</option>`);
        sel.value = uuid;
        box.querySelector('#ocCreateRow')?.classList.add('hidden');
        KS.toast(`Workspace “${name}” created.`);
        return;
      }
      if (act === 'add-person') {
        const inp = box.querySelector('#ocPersonInp');
        if (!inp || !inp.value.trim()) { inp?.focus(); return KS.toast('Enter a participant email address.'); }
        absorbPendingEmail(box);
        return;
      }
      if (act === 'open') {
        KS.toast('Opens Objective Connect in a new window in the live product.', { duration: 5000 });
        return;
      }
      if (act === 'upload') {
        absorbPendingEmail(box);
        if (!requireWs(box)) return;
        c.participants = [...participants];
        c.status = 'uploaded';
        c.lastUploadAt = stamp();
        if (typeof onUpload === 'function') {
          const shouldClose = onUpload(c, target, box);
          if (shouldClose) {
            const dlg = box.closest('dialog');
            if (dlg && dlg.open) dlg.close();
          }
          return;
        }
        box.querySelector('#ocStatus').innerHTML = `<span>Current version loaded to <b>${esc(c.workspaceName)}</b> at ${esc(c.lastUploadAt)}.</span>`;
        const impBtn = box.querySelector('[data-oc="download"]');
        if (impBtn) { impBtn.disabled = false; impBtn.removeAttribute('title'); }
        if (typeof onChange === 'function') onChange(target);
        KS.toast(`Uploaded “${target.title || scopeLabel}” to ${c.workspaceName}.`);
        return;
      }
      if (act === 'download') {
        if (!requireWs(box)) return;
        if (!wasUploaded(c) && c.status !== 'uploaded') {
          return KS.toast('Upload to Connect first, then Download from Connect.');
        }
        c.status = 'imported';
        c.lastDownloadAt = stamp();
        if (typeof onImport === 'function') {
          onImport(c, target, box);
          const dlg = box.closest('dialog');
          if (dlg && dlg.open) dlg.close();
          return;
        }
        if (target.kind !== 'document' && target.bodyHtml) {
          target.wordSync = 'synced';
          target.connectSyncStatus = 'sync-success';
          target.modifiedBy = ME;
          target.modifiedAt = stamp();
        }
        box.querySelector('#ocStatus').innerHTML = `<span>Imported from <b>${esc(c.workspaceName)}</b> at ${esc(c.lastDownloadAt)}.</span>`;
        if (typeof onChange === 'function') onChange(target);
        KS.toast(`Download from Connect completed for “${target.title || scopeLabel}”.`);
      }
    });
  }

  window.KSEditorConnect = {
    WORKSPACES,
    ensureConnect,
    statusChip,
    wasUploaded,
    upload,
    importFromConnect,
    openDialog,
  };
})();
