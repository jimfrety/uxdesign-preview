/* Group lock: restrict who may edit a content item to the members of one group.
   - It is separate from the edit lock. The edit lock is held by one person while they type.
     A group lock stays on the item until someone removes it, and only the group's members can take the edit lock.
   - Everyone else can still read the item, comment on it and see its history.
   - Members of the group, and admins, can change the group or remove the lock. Each change is recorded in the item's history.
   Used by editor.html and editor-dtp.html. Groups come from shared/owners.js. */
window.KSEditorGroupLock = (function () {
  'use strict';
  const create = (c) => {
    const { S, esc, icon, chip, avatar, secEl, isEditing, lockedByOther, ME, seed } = c;
    S.glocks = Object.assign({}, seed || {});

    const grpOf = (g) => (g ? KSO.group(g.group) : null);
    const of = (sec) => (sec ? S.glocks[sec.dataset.sec] || null : null);
    const mine = (g) => !!g && KSO.isMember(g.group, ME);
    const name = (sec) => { const g = of(sec); return g ? (grpOf(g) || { name: g.group }).name : ''; };
    /* True when the item is group locked and you are not in the group: you can read it, not edit it. */
    const blocked = (sec) => { const g = of(sec); return !!g && !mine(g); };
    const stamp = () => `3 Dec 2026, ${c.NOW()}`;

    /* Classes and a data attribute that the page styles read */
    const paint = (sec) => {
      const g = of(sec);
      sec.classList.toggle('glocked', !!g);
      sec.classList.toggle('gblocked', blocked(sec));
      sec.dataset.glockName = g ? name(sec) : '';
    };

    const again = (sec) => { paint(sec); c.paintStrip(sec); c.refresh(); c.updateRibbon(); };

    function set(sec, next, what, title) {
      const id = sec.dataset.sec, prev = S.glocks[id] || null;
      if (next) S.glocks[id] = next; else delete S.glocks[id];
      c.histOf(id).unshift({ event: true, icon: next ? 'lock_person' : 'lock_open', title, by: ME, when: stamp(), what });
      again(sec);
      KS.toast(`${sec.dataset.title}: ${what}`, {
        duration: 6000,
        action: { label: 'Undo', onClick: () => { if (prev) S.glocks[id] = prev; else delete S.glocks[id]; c.histOf(id).shift(); again(sec); } },
      });
    }

    function lockTo(sec, groupId) {
      const grp = KSO.group(groupId); if (!grp) return KS.toast('Choose a group first.');
      const g = of(sec);
      if (g && g.group === groupId) return KS.toast(`${sec.dataset.title} is already locked to ${grp.name}.`);
      const apply = () => set(sec, { group: groupId, by: ME, when: stamp() },
        g ? `lock moved from ${name(sec)} to ${grp.name}.` : `locked to ${grp.name}. Only its ${grp.members.length} members can edit it.`,
        g ? 'Group lock changed' : 'Locked to a group');
      if (grp.members.includes(ME)) return apply();
      KS.dialog({
        title: `Lock ${sec.dataset.title} to ${grp.name}`, confirm: 'Lock anyway', danger: true,
        body: `<div class="rounded-md bg-light-warning-container text-light-on-warning-container p-md text-body-sm mb-md">${icon('warning_amber', 18)} <b>You are not a member of ${esc(grp.name)}.</b> Once it is locked you can read this item but not edit it. An admin, or a member of the group, can change the lock later.</div>
          <p class="text-body-md">Members who can edit: ${grp.members.map(esc).join(', ')}.</p>`,
        onConfirm: apply,
      });
    }

    function unlock(sec) {
      const g = of(sec); if (!g) return;
      set(sec, null, `group lock on ${name(sec)} removed. Anyone with access can edit it again.`, 'Group lock removed');
    }

    /* Properties panel */
    const row = (sec) => {
      const g = of(sec);
      return `<div class="flex justify-between gap-md text-body-sm py-xs border-b border-light-outline-subtle"><dt class="text-light-on-surface-variant">Group lock</dt><dd class="text-right min-w-0 break-words">${g ? chip(`Locked to ${name(sec)}`, 'paused') : chip('None', 'neutral')}</dd></div>`;
    };

    const panel = (sec) => {
      const id = sec.dataset.sec, g = of(sec), grp = grpOf(g);
      const busy = isEditing(sec) ? 'You are editing this item. Save or discard first, then you can change who it is locked to.'
        : lockedByOther(sec) ? `${esc(sec.dataset.lock)} is editing this item. You can change the group lock once they save or discard.` : '';
      const manage = !g || mine(g) || S.admin;
      const opts = (sel) => `<option value="">Choose a group</option>${KSO.GROUPS.map((x) => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(x.name)} (${x.members.length} members)</option>`).join('')}`;
      const btn = (act, label, ic, primary) => `<button type="button" data-act="${act}" data-sec="${id}" class="w-full inline-flex items-center justify-center gap-xs px-md py-xs rounded-sm text-label-md ${primary ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-hover' : 'border border-light-outline text-light-on-surface hover:bg-light-surface-subtle'}">${icon(ic, 16)}${label}</button>`;
      const select = `<label for="glockSel" class="block text-label-md text-light-on-surface-variant mb-xs">${g ? 'Move the lock to another group' : 'Group that can edit'}</label>
        <select id="glockSel" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0 mb-sm">${opts(g ? g.group : '')}</select>`;
      let body;
      if (g) {
        body = `<div class="rounded-sm bg-light-surface-subtle p-sm mb-sm text-body-sm">
            <p class="flex items-center gap-xs text-label-lg">${icon('lock_person', 16)}${esc(name(sec))}</p>
            <ul class="flex flex-wrap gap-xs my-xs">${(grp ? grp.members : []).map((m) => `<li class="inline-flex items-center gap-xs rounded-full border border-light-outline-subtle bg-light-surface pl-0.5 pr-sm py-0.5">${avatar(m, 'w-4 h-4')}${esc(m)}</li>`).join('')}</ul>
            <p class="text-light-on-surface-muted">Locked by ${esc(g.by)}, ${esc(g.when)}.</p>
            <p class="mt-xs ${mine(g) ? 'text-light-on-success-container' : 'text-light-on-warning-container'}">${mine(g) ? 'You are a member, so you can edit this item.' : 'You are not a member, so this item is read-only for you.'}</p></div>`;
        if (busy) body += `<p class="text-body-sm text-light-on-surface-variant">${busy}</p>`;
        else if (manage) body += `${select}<div class="flex flex-col gap-sm">${btn('lock-group', mine(g) ? 'Change group' : 'Change group (admin)', 'swap_horiz')}${btn('unlock-group', mine(g) ? 'Remove group lock' : 'Remove group lock (admin)', 'lock_open')}</div>`;
        else body += '<p class="text-body-sm text-light-on-surface-variant">Only members of this group, or an admin, can change the lock.</p>';
      } else if (busy) body = `<p class="text-body-sm text-light-on-surface-variant">${busy}</p>`;
      else body = `${select}${btn('lock-group', 'Lock to group', 'lock_person', true)}`;
      return `<section aria-label="Lock to a group" class="rounded-md border border-light-outline-subtle p-sm mb-md">
        <h4 class="text-label-lg mb-xs flex items-center gap-xs">${icon('lock_person', 18)}Lock to a group</h4>
        <p class="text-body-sm text-light-on-surface-variant mb-sm">Only the members of the group can edit this content item. Everyone else can still read and comment on it.</p>${body}</section>`;
    };

    /* Returns true when it handled the action */
    const act = (name2, a) => {
      if (name2 !== 'lock-group' && name2 !== 'unlock-group') return false;
      const sec = secEl(a.dataset.sec); if (!sec) return true;
      if (name2 === 'unlock-group') { unlock(sec); return true; }
      const sel = document.getElementById('glockSel');
      lockTo(sec, sel ? sel.value : '');
      return true;
    };

    return { of, blocked, name, paint, row, panel, act };
  };
  return { create };
})();
