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
      onChange,
      onUpload,
      onImport,
    } = ctx;
    if (!target) return;
    const c = ensureConnect(target);
    const fld = 'w-full rounded-sm border border-light-outline px-sm py-xs text-body-md focus:border-light-primary focus:ring-0';

    const body = `<div class="flex flex-col gap-md">
      <p class="text-body-sm text-light-on-surface-variant">Integrate with <b class="text-light-on-surface">Objective Connect</b> to share this ${esc(scopeLabel)} for external review. Upload a Word package to a workspace, or download reviewed content back into Keystone.</p>
      <div class="rounded-md bg-light-info-container text-light-on-info-container p-sm text-body-sm">Live Keystone opens Connect in an iframe on the proposed change (<span class="font-mono text-mono-sm">/connect-integration-app/</span>). This prototype simulates the same steps.</div>
      <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Choose workspace</span>
        <select id="ocWs" class="${fld}">
          <option value="">Select a workspace…</option>
          ${WORKSPACES.map((w) => `<option value="${esc(w.uuid)}" ${c.workspaceUuid === w.uuid ? 'selected' : ''}>${esc(w.name)} (${esc(w.org)})</option>`).join('')}
        </select>
      </label>
      <div class="flex flex-wrap gap-xs">
        <button type="button" data-oc="create" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface hover:bg-light-surface-subtle">${icon('add', 16)}Create workspace</button>
        <button type="button" data-oc="invite" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface hover:bg-light-surface-subtle">${icon('person_add', 16)}Invite participants</button>
        <button type="button" data-oc="open" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface hover:bg-light-surface-subtle">${icon('open_in_new', 16)}Open Connect</button>
      </div>
      <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Participants (emails, comma-separated)</span>
        <input id="ocPeople" value="${esc((c.participants || []).join(', '))}" placeholder="reviewer@example.com" class="${fld}">
      </label>
      <div id="ocStatus" class="text-body-sm text-light-on-surface-variant">${c.workspaceUuid
        ? `Linked to <b class="text-light-on-surface">${esc(c.workspaceName || c.workspaceUuid)}</b>${c.lastUploadAt ? ` · Last upload ${esc(c.lastUploadAt)}` : ''}${c.lastDownloadAt ? ` · Last download ${esc(c.lastDownloadAt)}` : ''}`
        : 'No workspace linked yet.'}</div>
      <div class="flex flex-wrap gap-sm pt-xs border-t border-light-outline-subtle">
        <button type="button" data-oc="upload" class="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('upload', 16)}Connect Upload</button>
        <button type="button" data-oc="download" ${wasUploaded(c) ? '' : 'disabled title="Upload to Connect first"'} class="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover disabled:opacity-40 disabled:cursor-not-allowed">${icon('download', 16)}Connect Import</button>
      </div>
    </div>`;

    const box = KS.dialog({
      title: 'Integrate with Connect',
      confirm: 'Done',
      cancel: 'Cancel',
      size: 'max-w-xl',
      body,
      onConfirm: (b) => {
        const sel = b.querySelector('#ocWs');
        const ws = WORKSPACES.find((w) => w.uuid === sel.value);
        c.workspaceUuid = sel.value || '';
        c.workspaceName = ws ? ws.name : '';
        const people = (b.querySelector('#ocPeople').value || '').split(',').map((s) => s.trim()).filter(Boolean);
        c.participants = people;
        if (typeof onChange === 'function') onChange(target);
      },
    });

    const stamp = () => '15 Dec 2026, ' + (typeof NOW === 'function' ? NOW() : '12:00');
    const requireWs = () => {
      const sel = box.querySelector('#ocWs');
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

    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-oc]'); if (!b) return;
      const act = b.dataset.oc;
      if (act === 'create') {
        const name = prompt('New Connect workspace name', `${target.title || target.name || 'Proposed change'} review`);
        if (!name) return;
        const uuid = 'ws-custom-' + Date.now();
        WORKSPACES.unshift({ uuid, name, org: 'MyOrg' });
        const sel = box.querySelector('#ocWs');
        sel.insertAdjacentHTML('beforeend', `<option value="${esc(uuid)}">${esc(name)} (MyOrg)</option>`);
        sel.value = uuid;
        KS.toast(`Workspace “${name}” created (prototype).`);
        return;
      }
      if (act === 'invite') {
        if (!requireWs()) return;
        const people = (box.querySelector('#ocPeople').value || '').split(',').map((s) => s.trim()).filter(Boolean);
        if (!people.length) {
          box.querySelector('#ocPeople').focus();
          return KS.toast('Add at least one participant email.');
        }
        c.participants = people;
        KS.toast(`Invited ${people.length} participant${people.length === 1 ? '' : 's'} to ${c.workspaceName}.`);
        return;
      }
      if (act === 'open') {
        KS.toast('Opens Objective Connect in a new window in the live product.', { duration: 5000 });
        return;
      }
      if (act === 'upload') {
        if (!requireWs()) return;
        const people = (box.querySelector('#ocPeople').value || '').split(',').map((s) => s.trim()).filter(Boolean);
        c.participants = people;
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
        box.querySelector('#ocStatus').innerHTML = `Uploaded to <b>${esc(c.workspaceName)}</b> at ${esc(c.lastUploadAt)} (simulates Connect Integration Upload Batch).`;
        const impBtn = box.querySelector('[data-oc="download"]');
        if (impBtn) { impBtn.disabled = false; impBtn.removeAttribute('title'); }
        if (typeof onChange === 'function') onChange(target);
        KS.toast(`Connect Upload started for “${target.title || scopeLabel}”.`);
        return;
      }
      if (act === 'download') {
        if (!requireWs()) return;
        if (!wasUploaded(c) && c.status !== 'uploaded') {
          return KS.toast('Connect Upload first, then Connect Import.');
        }
        c.status = 'imported';
        c.lastDownloadAt = stamp();
        if (typeof onImport === 'function') {
          onImport(c, target, box);
          const dlg = box.closest('dialog');
          if (dlg && dlg.open) dlg.close();
          return;
        }
        /* Mark that content may have been refreshed from Connect */
        if (target.kind !== 'document' && target.bodyHtml) {
          target.wordSync = 'synced';
          target.connectSyncStatus = 'sync-success';
          target.modifiedBy = ME;
          target.modifiedAt = stamp();
        }
        box.querySelector('#ocStatus').innerHTML = `Imported from <b>${esc(c.workspaceName)}</b> at ${esc(c.lastDownloadAt)} (simulates Connect Integration Import).`;
        const impBtn = box.querySelector('[data-oc="download"]');
        if (impBtn) { impBtn.disabled = false; impBtn.removeAttribute('title'); }
        if (typeof onChange === 'function') onChange(target);
        KS.toast(`Connect Import completed for “${target.title || scopeLabel}”.`);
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
