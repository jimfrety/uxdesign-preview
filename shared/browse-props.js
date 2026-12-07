/* Browse: the Properties panel for one item.
   Opens from the row menu (Properties, Used by, Certificates, Owners) and sits in a right-hand panel with a
   vertical icon rail on its far right edge, as in the editor. Four tabs, in the editor's rail order:
   - Properties    the basic details (Keystone calls this tab Basic; here it is Properties)
   - Used by      where the item is used. Shared content: the documents it sits in and what an edit would do to
                  them (as in the editor's Impact tab). Documents and files: the packages they are in.
   - Certificates the verification certificate for the item: whether one has been issued, what it covers, who
                  verified it, and when it runs out. A certificate can be downloaded, or verification requested.
   - Owners       the same Owners panel as the editor: user and group owners, owner types, group minimum,
                  where workflow sends tasks, and a log of owner changes (data and wording from owners.js)
   All of it is sample data. KSBrowseProps.create({ items, fmt, fileIcon, clsChip, statusChip, openItem, toggleFav,
   copyPath, onChange }) returns { open(item, tab, trigger), close(), refresh(), ownersOf(item), primaryOwner(item) }. */
(() => {
  'use strict';
  const KS = window.KS, KSO = window.KSO, { esc, icon, chip } = KS;

  /* Same order as the editor's right-hand rail */
  const TABS = [['props', 'info', 'Properties'], ['usedby', 'hub', 'Used by'], ['cert', 'verified_user', 'Certificates'], ['owners', 'manage_accounts', 'Owners']];
  const KEY_ROLES = ['reviewer', 'approver'];
  const hash = (s) => [...String(s)].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
  const hex = (seed, len = 64) => { let x = hash(seed), out = ''; while (out.length < len) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; out += x.toString(16).padStart(8, '0'); } return out.slice(0, len); };
  const NOW = () => new Date().toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase().replace(/\./g, '');
  const ME = KSO.ME;

  /* Documents that shared content sits in: the same sample list the editor's Impact tab uses */
  const DOCS = [
    ['MyOrg Monthly Fact Sheet: Balanced', 'Published', true], ['MyOrg Monthly Fact Sheet: Conservative Balanced', 'Published', true],
    ['MyOrg Monthly Fact Sheet Foundation Document', 'Draft', false], ['Balanced Fund: Short Form PDS', 'Published', true], ['Conservative Balanced: Short Form PDS', 'Published', false],
    ['Member Booklet 2026', 'Draft', false], ['Quarterly Investor Update Q4', 'Scheduled 12 Dec', false], ['Adviser Product Guide', 'Published', false],
    ['Website: Investment options', 'Published', false], ['Onboarding Pack: NZ', 'Draft', false], ['Onboarding Pack: AU', 'Draft', false],
    ['Annual Report 2026 (working)', 'Draft', false], ['Retirement Income Guide', 'Published', false], ['Investor Newsletter: January', 'Draft', false],
  ].map(([name, state, verified]) => ({ name, state, verified }));
  const docsFor = (n) => Array.from({ length: n }, (_, i) => DOCS[i] || { name: `Other document ${i + 1}`, state: 'Draft', verified: false });
  /* Items whose use is fixed by the other sample screens */
  const USED_FIXED = {
    9801202: [{ name: 'Amendment C49arat', state: 'Draft', verified: false }],
    9801203: [{ name: 'Amendment C49arat', state: 'Draft', verified: false }],
    9801600: [{ name: 'Amendment C49arat', state: 'Draft', verified: false }],
  };
  const PACKAGES = [
    { id: 'roll', name: 'Disclosure roll — Q2 2026', state: 'Published', docs: 12, href: 'process-control.html?package=roll' },
    { id: 'facts', name: 'Monthly fact sheets — December 2026', state: 'Ready', docs: 6 },
    { id: 'exhib', name: 'Amendment C49arat — exhibition pack', state: 'Draft', docs: 4 },
  ];
  const PKG_FIXED = { 2749165: ['facts'], 2749166: ['facts'], 9801592: ['exhib'], 9801600: ['exhib'] };
  const SEED_OF = { 2749165: 'doc', 2749142: 'overview', 2749151: 'facts', 2749171: 'structure' };

  function create(cfg) {
    const { items, fmt, fileIcon, clsChip, statusChip } = cfg;
    const own = {}, ownLog = {}, certs = {}, certLog = {};
    let el = null, cur = null, tab = 'props', trigger = null, showAll = false;
    const $ = (s) => el.querySelector(s);

    /* ---------- Data ---------- */
    const isShared = (it) => it.cat === 'Content' || it.cat === 'Clause banks';
    function ownersOf(it) {
      if (own[it.id]) return own[it.id];
      const seed = SEED_OF[it.id] && KSO.SEED[SEED_OF[it.id]];
      if (seed) return (own[it.id] = JSON.parse(JSON.stringify(seed)));
      const people = [...new Set([...KSO.PEOPLE.map((p) => p.name), ...items.map((i) => i.owner)])].filter((n) => n !== it.owner);
      const other = people[hash(it.id) % people.length], list = [{ kind: 'user', name: it.owner, type: 'author' }];
      if (it.status === 'Approved' || it.status === 'Locked') list.push({ kind: 'user', name: other, type: 'approver' });
      if (it.status === 'In review') list.push({ kind: 'user', name: other, type: 'reviewer' });
      if (it.cat === 'Clause banks' || it.cat === 'Master shells') list.push({ kind: 'group', id: 'g-legal', type: 'reviewer', min: 1 });
      return (own[it.id] = list);
    }
    const primaryOwner = (it) => {
      const l = ownersOf(it), a = l.find((x) => x.kind === 'user' && x.type === 'author') || l.find((x) => x.kind === 'user') || l[0];
      return a ? KSO.label(a) : 'No owner';
    };
    const version = (it) => { const m = /\bv(\d+(?:\.\d+)*)/.exec(it.meta); return m ? `v${m[1]}` : `v${1 + (hash(it.id) % 3)}.${hash(it.id + 'm') % 10}`; };

    function usedBy(it) {
      if (isShared(it)) {
        const m = /Used in (\d+) documents?/.exec(it.meta), n = m ? +m[1] : 2 + (hash(it.id) % 9);
        const rows = USED_FIXED[it.id] || docsFor(n);
        return { kind: 'documents', rows };
      }
      const ids = PKG_FIXED[it.id] || (it.status === 'Draft' && !it.fav ? [] : PACKAGES.filter((p, i) => (hash(it.id) >> i) % 3 === 0).map((p) => p.id));
      return { kind: 'packages', rows: ids.map((id) => PACKAGES.find((p) => p.id === id)) };
    }

    /* The verification certificate. Approved and locked items have one that lasts a year from the day it was issued. */
    function certOf(it) {
      if (certs[it.id]) return certs[it.id];
      const l = ownersOf(it), verifier = l.find((a) => a.kind === 'user' && a.type === 'approver') || l.find((a) => a.kind === 'user' && a.type === 'reviewer') || l.find((a) => a.kind === 'user');
      const by = verifier ? verifier.name : it.owner;
      if (it.status === 'Draft') return { state: 'none' };
      if (it.status === 'In review') return { state: 'pending', by, requested: KS.addDays(KS.TODAY, -(1 + (hash(it.id) % 4))), requestedBy: it.owner };
      const issued = KS.addDays(it.modified, 1), until = KS.addDays(issued, 365), left = Math.round((Date.parse(until) - Date.parse(KS.TODAY)) / 86400000);
      const checks = 8 + (hash(it.id) % 7);
      return { state: left < 0 ? 'expired' : left <= 30 ? 'expiring' : 'valid', by, issued, until, left, checks, id: `KS-CRT-${(/^\d+$/.test(it.id) ? it.id : String(hash(it.id))).slice(-6).padStart(6, '0')}-${String(1 + (hash(it.id) % 9)).padStart(2, '0')}`, fp: hex(it.id + it.modified), requested: KS.addDays(issued, -2), requestedBy: it.owner };
    }
    const CERT_LABEL = { valid: ['Valid', 'success'], expiring: ['Expires soon', 'warning'], expired: ['Expired', 'error'], pending: ['Pending verification', 'info'], none: ['Not issued', 'neutral'] };
    const certChip = (c) => chip(CERT_LABEL[c.state][0], CERT_LABEL[c.state][1]);

    /* ---------- Pieces (the same look as the editor's side panel) ---------- */
    const kv = (k, v) => `<div class="flex justify-between gap-md text-body-sm py-xs border-b border-light-outline-subtle"><dt class="text-light-on-surface-variant">${k}</dt><dd class="text-right min-w-0 break-words">${v}</dd></div>`;
    const pbtn = (act, label, ic, kind = 'secondary', extra = '') => `<button type="button" data-pact="${act}" ${extra} class="w-full inline-flex items-center justify-center gap-xs px-md py-xs rounded-sm text-label-md ${kind === 'primary' ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-hover' : 'border border-light-outline text-light-on-surface hover:bg-light-surface-subtle'}">${ic ? icon(ic, 16) : ''}${label}</button>`;
    const head = (ic, title, sub) => `<div class="flex items-start gap-sm mb-md">${icon(ic, 22, 'text-light-primary mt-0.5')}<div class="min-w-0"><h3 class="text-title-sm break-words">${title}</h3>${sub ? `<p class="text-body-sm text-light-on-surface-variant">${sub}</p>` : ''}</div></div>`;
    const linkBtn = (tabId, label) => `<button type="button" data-ptab="${tabId}" class="text-light-primary hover:underline text-right">${label}</button>`;
    const avatar = (name, size = 'w-6 h-6') => {
      if (KS.owners.some((o) => o.name === name)) return KS.avatar(name, size);
      const ini = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
      return `<span title="${esc(name)}" class="${size} rounded-full bg-[#E3EAF0] text-[#3F5361] flex items-center justify-center text-label-sm shrink-0">${ini}</span>`;
    };

    /* ----- Properties ----- */
    function propsBody(it) {
      const o = ownersOf(it), u = usedBy(it), c = certOf(it);
      return `${head('info', 'Properties', esc(it.name))}
        ${it.issue ? `<div class="rounded-md bg-light-error-container text-light-on-error-container p-sm text-body-sm mb-md flex gap-xs">${icon('error', 16, 'mt-0.5')}<span><b>Issue:</b> ${esc(it.issue)}</span></div>` : ''}
        <dl class="mb-md">${kv('Name', esc(it.name))}${kv('Location', `<span class="font-mono text-mono-sm break-all">${esc(it.folder)}</span>`)}${kv('File type', esc(it.type))}${kv('Category', esc(it.cat))}
          ${kv('ID', `<span class="font-mono text-mono-sm">${esc(it.id.length > 4 ? it.id : 'KS-' + it.id.toUpperCase())}</span>`)}${kv('Version', version(it))}
          ${kv('Classification', clsChip(it.cls))}${kv('Status', statusChip(it.status))}${kv('Date modified', esc(fmt(it.modified)))}
          ${kv('Used by', linkBtn('usedby', u.rows.length ? `${u.rows.length} ${u.kind === 'packages' ? (u.rows.length === 1 ? 'package' : 'packages') : (u.rows.length === 1 ? 'document' : 'documents')}` : 'Nothing'))}
          ${kv('Certificates', linkBtn('cert', certChip(c)))}
          ${kv('Owners', linkBtn('owners', `<span class="inline-flex items-center gap-xs">${ownerStack(it, 'w-4 h-4')}${esc(primaryOwner(it))}${o.length > 1 ? ` +${o.length - 1}` : ''}</span>`))}</dl>
        <div class="flex flex-col gap-sm">${pbtn('open', 'Open', 'open_in_new', 'primary')}${pbtn('fav', it.fav ? 'Remove from favourites' : 'Add to favourites', it.fav ? 'star' : 'star_outline')}${pbtn('path', 'Copy path', 'link')}</div>`;
    }

    /* ----- Owners (same panel as the editor) ----- */
    function ownerStack(it, size = 'w-5 h-5') {
      const list = ownersOf(it), users = list.filter((a) => a.kind === 'user'), groups = list.filter((a) => a.kind === 'group'), ring = `${size} ring-2 ring-white -ml-1.5`;
      const faces = users.slice(0, 3).map((a, i) => avatar(a.name, i ? ring : size)).join('')
        + groups.slice(0, 2).map((a) => `<span title="${esc(KSO.label(a))}" class="${users.length ? ring : size} rounded-full bg-[#E3EAF0] text-[#3F5361] flex items-center justify-center shrink-0">${icon('groups', 12)}</span>`).join('');
      return `<span class="inline-flex items-center pl-1.5">${faces || icon('person_off', 14)}</span>`;
    }
    function ownerRow(a, i) {
      const g = a.kind === 'group' ? KSO.group(a.id) : null, mine = KSO.holds(a), name = KSO.label(a);
      const opts = [['', 'Not set'], ...KSO.TYPES.map((t) => [t.id, t.name])];
      return `<li class="rounded-md border p-sm ${mine ? 'border-light-primary bg-light-primary-container' : 'border-light-outline-subtle'}">
        <div class="flex items-center gap-sm">
          ${g ? `<span class="w-6 h-6 rounded-full bg-[#E3EAF0] text-[#3F5361] flex items-center justify-center shrink-0">${icon('groups', 14)}</span>` : avatar(a.name, 'w-6 h-6')}
          <div class="min-w-0 flex-1"><p class="text-body-md truncate">${esc(name)}${mine && !g ? ' <span class="text-label-sm text-light-primary">(you)</span>' : ''}</p>
            ${g ? `<p class="text-body-sm text-light-on-surface-muted truncate" title="${esc(g.members.join(', '))}">${g.members.length} members${mine ? ', including you' : ''}</p>` : ''}</div>
          <button type="button" data-pact="rm-owner" data-i="${i}" aria-label="Remove ${esc(name)} as an owner" title="Remove owner" class="w-7 h-7 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container">${icon('delete_outline', 18)}</button></div>
        <div class="mt-xs flex flex-wrap items-center gap-sm">
          <label class="flex items-center gap-xs text-body-sm text-light-on-surface-variant">Type
            <select data-own-type="${i}" class="rounded-sm border border-light-outline bg-light-surface pl-sm pr-xl py-0.5 text-body-sm focus:border-light-primary focus:ring-0">${opts.map(([v, l]) => `<option value="${v}" ${(a.type || '') === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
          ${g ? `<label class="flex items-center gap-xs text-body-sm text-light-on-surface-variant" title="How many members of the group must act on a task sent to it">Group minimum
            <input type="number" min="1" max="9999" value="${a.min}" data-own-min="${i}" class="w-16 rounded-sm border border-light-outline px-sm py-0.5 text-body-sm tabular-nums focus:border-light-primary focus:ring-0"></label>` : ''}
        </div>
        ${g && a.min > g.members.length ? `<p class="mt-xs text-body-sm text-light-on-warning-container">${icon('warning_amber', 14)} The minimum is higher than the ${g.members.length} members, so tasks to this group cannot complete.</p>` : ''}</li>`;
    }
    function routingRows(it) {
      const list = ownersOf(it), out = [];
      KSO.TYPES.forEach((t) => {
        const who = list.filter((a) => a.type === t.id);
        if (who.length) out.push(`<li class="flex items-start gap-sm py-xs border-b border-light-outline-subtle">${icon(t.icon, 16, 'text-light-primary mt-0.5')}<div class="min-w-0"><p class="text-label-md">${esc(t.name)}</p>
          <p class="text-body-sm text-light-on-surface-variant break-words">${who.map((a) => (a.kind === 'group' ? `${esc(KSO.label(a))} (${a.min} of ${KSO.group(a.id).members.length} must act)` : esc(a.name))).join(', ')}</p></div></li>`);
        else if (KEY_ROLES.includes(t.id)) out.push(`<li class="flex items-start gap-sm py-xs border-b border-light-outline-subtle">${icon('warning_amber', 16, 'text-light-warning mt-0.5')}<div class="min-w-0"><p class="text-label-md">${esc(t.name)}</p>
          <p class="text-body-sm text-light-on-warning-container">No ${esc(t.name.toLowerCase())} set. ${esc(t.name)} steps use the workflow's default assignee.</p></div></li>`);
      });
      const unset = list.filter((a) => !a.type);
      if (unset.length) out.push(`<li class="flex items-start gap-sm py-xs">${icon('help_outline', 16, 'text-light-on-surface-muted mt-0.5')}<div class="min-w-0"><p class="text-label-md">Not set</p><p class="text-body-sm text-light-on-surface-variant">${unset.map((a) => esc(KSO.label(a))).join(', ')} are owners, but workflow cannot route by role to them.</p></div></li>`);
      return out.join('');
    }
    function ownersBody(it) {
      const list = ownersOf(it), idx = list.map((a, i) => [a, i]), groups = idx.filter(([a]) => a.kind === 'group'), users = idx.filter(([a]) => a.kind === 'user');
      const log = ownLog[it.id] || [], mine = [...new Set(KSO.myRoles(list).map((a) => KSO.typeName(a.type)))];
      return `${head('manage_accounts', 'Owners', esc(it.name))}
        <p class="text-body-sm text-light-on-surface-variant mb-md">Owners are the people or groups responsible for this ${it.cat === 'Content' || it.cat === 'Clause banks' ? 'content item' : 'item'}. Workflow reads the owner type to decide who gets a task. You can change owners without locking the item.</p>
        ${mine.length ? `<p class="rounded-sm bg-light-primary-container text-light-on-primary-container px-sm py-xs text-body-sm mb-md">${icon('person', 14)} You are <b>${esc(mine.join(', '))}</b> here, so related workflow tasks come to you.</p>` : ''}
        <h4 class="text-label-lg mb-xs flex items-center gap-xs">${icon('groups', 16)}Group owners <span class="text-light-on-surface-muted font-normal">${groups.length}</span></h4>
        <ul class="flex flex-col gap-sm mb-md">${groups.map(([a, i]) => ownerRow(a, i)).join('') || '<li class="text-body-sm text-light-on-surface-muted">No group owners.</li>'}</ul>
        <h4 class="text-label-lg mb-xs flex items-center gap-xs">${icon('person', 16)}User owners <span class="text-light-on-surface-muted font-normal">${users.length}</span></h4>
        <ul class="flex flex-col gap-sm mb-md">${users.map(([a, i]) => ownerRow(a, i)).join('') || '<li class="text-body-sm text-light-on-surface-muted">No user owners.</li>'}</ul>
        <div class="mb-lg">${pbtn('add-owner', 'Add owner', 'person_add', 'primary')}</div>
        <h4 class="text-label-lg mb-xs">Where workflow sends tasks</h4>
        <ul class="mb-lg">${routingRows(it) || '<li class="text-body-sm text-light-on-surface-muted py-xs">Add an owner with a type and workflow can route to it.</li>'}</ul>
        <h4 class="text-label-lg mb-xs">Owner changes</h4>
        ${log.length ? `<ol class="flex flex-col">${log.map((l) => `<li class="py-xs border-b border-light-outline-subtle text-body-sm"><p class="break-words">${esc(l.what)}</p><p class="text-light-on-surface-muted">${esc(l.when)}</p></li>`).join('')}</ol>` : '<p class="text-body-sm text-light-on-surface-muted">No owner changes yet. Each change is recorded with who made it and when.</p>'}`;
    }
    const logOwner = (it, what) => { (ownLog[it.id] = ownLog[it.id] || []).unshift({ what, when: `${fmt(KS.TODAY)}, ${NOW()}` }); };
    const ownersChanged = (it) => { cfg.onChange(); paint(); };
    function addOwnerDialog(it) {
      const list = ownersOf(it), has = (t) => list.some((a) => a.type === t);
      const defType = KEY_ROLES.map((t) => KSO.type(t)).find((t) => !has(t.id));
      const names = [...new Set([...KSO.PEOPLE.map((p) => p.name), ...items.map((i) => i.owner)])].sort();
      const box = KS.dialog({
        title: `Add owner to ${it.name}`, confirm: 'Add owner',
        body: `<fieldset class="mb-md"><legend class="text-label-md text-light-on-surface-variant mb-xs">Owner is a</legend>
            <div class="flex gap-lg"><label class="flex items-center gap-xs text-body-md"><input type="radio" name="okind" value="user" checked class="text-light-primary focus:ring-0">User</label>
            <label class="flex items-center gap-xs text-body-md"><input type="radio" name="okind" value="group" class="text-light-primary focus:ring-0">Group</label></div></fieldset>
          <div id="oUserWrap">${KS.selectField('oUser', 'User', names)}</div>
          <div id="oGroupWrap" class="hidden">${KS.selectField('oGroup', 'Group', KSO.GROUPS.map((x) => x.name))}</div>
          <div class="mt-md">${KS.selectField('oType', 'Owner type', ['Not set', ...KSO.TYPES.map((t) => t.name)], defType ? defType.name : 'Not set')}</div>
          <div id="oMinWrap" class="hidden mt-md"><label for="oMin" class="block text-label-md text-light-on-surface-variant mb-xs">Group minimum</label>
            <input id="oMin" type="number" min="1" max="9999" value="1" class="w-24 rounded-sm border border-light-outline px-md py-sm text-body-md tabular-nums focus:border-light-primary focus:ring-0">
            <p class="mt-xs text-body-sm text-light-on-surface-variant">How many members of the group must act on a task sent to it.</p></div>
          <p id="oErr" role="alert" class="hidden mt-md rounded-sm bg-light-error-container text-light-on-error-container px-sm py-xs text-body-sm"></p>
          <p class="mt-md text-body-sm text-light-on-surface-variant">Workflow routes by owner type, for example approval tasks go to the Approver.</p>`,
        onConfirm: (b) => {
          const kind = b.querySelector('input[name="okind"]:checked').value, tName = b.querySelector('#oType').value, type = (KSO.TYPES.find((t) => t.name === tName) || {}).id || null;
          const err = (m) => { const e = b.querySelector('#oErr'); e.textContent = m; e.classList.remove('hidden'); return false; };
          let a;
          if (kind === 'user') {
            const name = b.querySelector('#oUser').value;
            if (list.some((x) => x.kind === 'user' && x.name === name && (x.type || null) === type)) return err(`${name} is already an owner with this type.`);
            a = { kind: 'user', name, type };
          } else {
            const g = KSO.GROUPS.find((x) => x.name === b.querySelector('#oGroup').value), min = Math.round(+b.querySelector('#oMin').value);
            if (list.some((x) => x.kind === 'group' && x.id === g.id)) return err(`${g.name} is already an owner. Change its type in the list instead.`);
            if (!(min >= 1 && min <= 9999)) return err('Group minimum must be between 1 and 9999.');
            a = { kind: 'group', id: g.id, type, min };
          }
          list.push(a); logOwner(it, `${ME} added ${KSO.label(a)} as ${KSO.typeName(a.type)}`); ownersChanged(it);
          KS.toast(`${KSO.label(a)} added as ${KSO.typeName(a.type)}`);
        },
      });
      box.addEventListener('change', (e) => {
        if (e.target.name !== 'okind') return;
        const g = e.target.value === 'group';
        box.querySelector('#oUserWrap').classList.toggle('hidden', g); box.querySelector('#oGroupWrap').classList.toggle('hidden', !g); box.querySelector('#oMinWrap').classList.toggle('hidden', !g);
      });
    }
    function removeOwner(it, i) {
      const list = ownersOf(it), a = list[i]; if (!a) return;
      list.splice(i, 1); logOwner(it, `${ME} removed ${KSO.label(a)} (${KSO.typeName(a.type)})`); ownersChanged(it);
      KS.toast(`${KSO.label(a)} removed as an owner`, { action: { label: 'Undo', onClick: () => { list.splice(i, 0, a); logOwner(it, `${ME} restored ${KSO.label(a)} (${KSO.typeName(a.type)})`); ownersChanged(it); } } });
    }

    /* ----- Used by ----- */
    function docRow(d) {
      const note = d.verified ? 'Verification resets' : d.state === 'Published' ? 'Needs republishing' : d.state.startsWith('Scheduled') ? `${d.state.replace('Scheduled', 'Goes out')} with the new text` : 'Picks up the change';
      const kind = d.verified ? 'warning' : d.state === 'Published' ? 'info' : 'neutral';
      return `<li class="py-sm flex items-start justify-between gap-md"><div class="min-w-0"><p class="text-body-md truncate">${esc(d.name)}</p><p class="text-body-sm text-light-on-surface-muted">${esc(d.state)}${d.verified ? ' · Verified' : ''}</p></div>${chip(note, kind)}</li>`;
    }
    function pkgRow(p) {
      const body = `<span class="min-w-0 text-left"><span class="block text-body-md truncate">${esc(p.name)}</span><span class="block text-body-sm text-light-on-surface-muted">${p.docs} documents</span></span>${KS.pkgChip(p.state)}`;
      return `<li class="py-sm"><button type="button" data-pact="open-pkg" data-pkg="${p.id}" class="w-full flex items-start justify-between gap-md rounded-sm hover:bg-light-surface-subtle text-left">${body}</button></li>`;
    }
    function usedByBody(it) {
      const u = usedBy(it), n = u.rows.length;
      if (u.kind === 'packages') {
        if (!n) return `${head('hub', 'Used by', `${esc(it.name)} is not in any package.`)}<p class="text-body-sm text-light-on-surface-variant">Nothing depends on it, so removing it would not change a package. Add it to a package in the package builder to publish it.</p>`;
        const pub = u.rows.filter((p) => p.state === 'Published').length;
        return `${head('hub', 'Used by', `${esc(it.name)} is in ${n} ${n === 1 ? 'package' : 'packages'}.`)}
          <div class="grid grid-cols-2 gap-sm mb-md">${[['Packages', n], ['Published', pub]].map(([k, v]) => `<div class="rounded-md border border-light-outline-subtle p-sm"><p class="text-headline-md tabular-nums">${v}</p><p class="text-body-sm text-light-on-surface-variant">${k}</p></div>`).join('')}</div>
          <h4 class="text-label-lg mb-xs">Packages it is in</h4><ul class="divide-y divide-light-outline-subtle">${u.rows.map(pkgRow).join('')}</ul>
          ${pub ? `<p class="mt-md text-body-sm text-light-on-surface-variant">${icon('info', 14)} A published package needs republishing after this ${it.cat === 'Templates' ? 'template' : 'item'} changes.</p>` : ''}`;
      }
      const ver = u.rows.filter((d) => d.verified).length, pub = u.rows.filter((d) => d.state === 'Published').length, sch = u.rows.filter((d) => d.state.startsWith('Scheduled')).length;
      const shown = showAll ? u.rows : u.rows.slice(0, 8);
      return `${head('hub', 'Used by', `${esc(it.name)} is used in ${n} ${n === 1 ? 'document' : 'documents'}. Edits apply in all of them.`)}
        <div class="grid grid-cols-2 gap-sm mb-md">${[['Documents', n], ['Verified', ver], ['Published', pub], ['Scheduled', sch]].map(([k, v]) => `<div class="rounded-md border border-light-outline-subtle p-sm"><p class="text-headline-md tabular-nums">${v}</p><p class="text-body-sm text-light-on-surface-variant">${k}</p></div>`).join('')}</div>
        <h4 class="text-label-lg mb-xs">Where it is used</h4>
        <ul class="divide-y divide-light-outline-subtle">${shown.map(docRow).join('')}</ul>
        ${n > 8 ? `<button type="button" data-pact="toggle-all" aria-expanded="${showAll}" class="mt-sm text-label-md text-light-primary hover:underline">${showAll ? 'Show fewer' : `Show all ${n}`}</button>` : ''}
        ${ver ? `<p class="mt-md rounded-sm bg-light-warning-container text-light-on-warning-container px-sm py-xs text-body-sm">${icon('warning_amber', 14)} Editing this resets verification in ${ver} ${ver === 1 ? 'document' : 'documents'}.</p>` : ''}`;
    }

    /* ----- Certificate ----- */
    const certHistory = (it, c) => {
      const ev = [];
      if (c.issued) ev.push([`Certificate ${c.id} issued`, c.issued], [`Verified by ${c.by}`, c.issued], [`Verification requested by ${c.requestedBy}`, c.requested]);
      else if (c.state === 'pending') ev.push([`Verification requested by ${c.requestedBy}`, c.requested]);
      return [...(certLog[it.id] || []), ...ev.map(([what, iso]) => ({ what, when: fmt(iso) }))];
    };
    function certBody(it) {
      const c = certOf(it), sub = `${esc(it.name)} · ${version(it)}`;
      const hist = certHistory(it, c);
      const histHtml = hist.length ? `<h4 class="text-label-lg mt-lg mb-xs">History</h4><ol class="flex flex-col">${hist.map((l) => `<li class="py-xs border-b border-light-outline-subtle text-body-sm"><p class="break-words">${esc(l.what)}</p><p class="text-light-on-surface-muted">${esc(l.when)}</p></li>`).join('')}</ol>` : '';
      if (c.state === 'none') return `${head('verified_user', 'Certificates', sub)}
        <div class="rounded-md border border-dashed border-light-outline p-md text-center mb-md">${icon('gpp_maybe', 32, 'text-light-on-surface-muted')}<p class="text-title-sm mt-xs">No certificate yet</p>
          <p class="text-body-sm text-light-on-surface-variant mt-xs">A certificate is issued when the item has been verified. ${esc(it.name)} is a draft, so it has not been through verification.</p></div>
        ${pbtn('request-verif', 'Request verification', 'how_to_reg', 'primary')}${histHtml}`;
      if (c.state === 'pending') return `${head('verified_user', 'Certificates', sub)}
        <div class="rounded-md bg-light-info-container text-light-on-info-container p-sm text-body-sm mb-md flex gap-xs">${icon('hourglass_top', 16, 'mt-0.5')}<span>Waiting for <b>${esc(c.by)}</b> to verify. The certificate is issued when they do.</span></div>
        <dl class="mb-md">${kv('Status', certChip(c))}${kv('Asked of', esc(c.by))}${kv('Requested', esc(fmt(c.requested)))}${kv('Requested by', esc(c.requestedBy))}</dl>
        <div class="flex flex-col gap-sm">${pbtn('remind', 'Send a reminder', 'notifications')}${pbtn('cancel-verif', 'Cancel the request', 'close')}</div>${histHtml}`;
      const bad = c.state === 'expired', soon = c.state === 'expiring';
      return `${head('verified_user', 'Certificates', sub)}
        ${bad ? `<div class="rounded-md bg-light-error-container text-light-on-error-container p-sm text-body-sm mb-md flex gap-xs">${icon('error', 16, 'mt-0.5')}<span>This certificate ran out on ${esc(fmt(c.until))}. The item needs to be verified again.</span></div>`
        : soon ? `<div class="rounded-md bg-light-warning-container text-light-on-warning-container p-sm text-body-sm mb-md flex gap-xs">${icon('warning_amber', 16, 'mt-0.5')}<span>Runs out in ${c.left} ${c.left === 1 ? 'day' : 'days'}, on ${esc(fmt(c.until))}.</span></div>` : ''}
        <div class="rounded-md border-2 ${bad ? 'border-light-error' : 'border-light-success'} p-md mb-md text-center">
          ${icon(bad ? 'gpp_bad' : 'verified_user', 36, bad ? 'text-light-error' : 'text-light-success')}
          <p class="text-label-md text-light-on-surface-variant mt-xs">Verification certificate</p>
          <p class="text-title-sm break-words">${esc(it.name)}</p>
          <p class="font-mono text-mono-sm text-light-on-surface-variant mt-xs">${esc(c.id)}</p><div class="mt-xs">${certChip(c)}</div></div>
        <dl class="mb-md">${kv('Issued', esc(fmt(c.issued)))}${kv(bad ? 'Ran out' : 'Valid until', esc(fmt(c.until)))}${kv('Covers', `Version ${version(it).slice(1)}`)}
          ${kv('Verified by', `<span class="inline-flex items-center gap-xs">${avatar(c.by, 'w-4 h-4')}${esc(c.by)}</span>`)}${kv('Checks passed', `${c.checks} of ${c.checks}`)}
          ${kv('Fingerprint', `<button type="button" data-pact="copy-fp" title="Copy the full fingerprint (SHA-256)" class="font-mono text-mono-sm text-light-primary hover:underline">${c.fp.slice(0, 16)}…</button>`)}</dl>
        <p class="text-body-sm text-light-on-surface-variant mb-md">The fingerprint is a record of the exact content that was verified. If the content changes, the certificate no longer matches it and the item needs to be verified again.</p>
        <div class="flex flex-col gap-sm">${bad || soon ? pbtn('request-verif', 'Request re-verification', 'how_to_reg', 'primary') : ''}${pbtn('download', 'Download certificate', 'download', bad || soon ? 'secondary' : 'primary')}</div>${histHtml}`;
    }

    /* ---------- Panel ---------- */
    function counts(it) { return { owners: ownersOf(it).length, usedby: usedBy(it).rows.length }; }
    function paint(focusSel) {
      if (!el || !cur) return;
      const it = cur, n = counts(it);
      const body = { props: propsBody, owners: ownersBody, usedby: usedByBody, cert: certBody }[tab](it);
      $('[data-ptitle]').innerHTML = `${fileIcon(it)}<div class="min-w-0"><h2 id="bp-title" class="text-title-md truncate" title="${esc(it.name)}">${esc(it.name)}</h2><p class="text-body-sm text-light-on-surface-muted truncate">${esc(it.meta)}</p></div>`;
      $('[data-ptabs]').innerHTML = TABS.map(([id, ic, label]) => {
        const on = id === tab, badge = id === 'owners' ? n.owners : id === 'usedby' ? n.usedby : 0;
        return `<button type="button" role="tab" id="bp-tab-${id}" data-ptab="${id}" aria-selected="${on}" aria-controls="bp-body" aria-label="${label}" title="${label}" tabindex="${on ? 0 : -1}" class="relative w-8 h-8 rounded-sm flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary ${on ? 'bg-light-primary-container text-light-primary' : 'text-light-on-surface-variant hover:bg-light-surface-subtle'}">${icon(ic, 20)}${badge ? `<span class="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-0.5 rounded-full bg-light-primary text-light-on-primary text-label-sm flex items-center justify-center">${badge}</span>` : ''}</button>`;
      }).join('');
      const bodyEl = $('#bp-body'); bodyEl.setAttribute('aria-labelledby', `bp-tab-${tab}`); bodyEl.innerHTML = body;
      if (focusSel) { const f = el.querySelector(focusSel); if (f) f.focus(); }
    }
    function build() {
      el = document.createElement('aside');
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'false'); el.setAttribute('aria-labelledby', 'bp-title');
      el.className = 'fixed top-0 right-0 bottom-0 z-30 flex flex-row max-w-full bg-light-surface border-l border-light-outline shadow-xl';
      el.innerHTML = `<div class="w-[360px] max-w-[calc(100vw-44px)] min-w-0 flex flex-col min-h-0">
        <div class="px-lg py-md border-b border-light-outline-subtle flex items-start gap-md">
          <div data-ptitle class="flex-1 min-w-0 flex items-center gap-md"></div>
          <button type="button" data-pclose aria-label="Close the properties panel" title="Close" class="w-8 h-8 shrink-0 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('close', 18)}</button></div>
        <div id="bp-body" role="tabpanel" tabindex="0" class="flex-1 min-h-0 overflow-y-auto p-lg"></div></div>
        <div data-ptabs role="tablist" aria-orientation="vertical" aria-label="Item details" class="w-11 shrink-0 border-l border-light-outline-subtle flex flex-col items-center py-sm gap-xs"></div>`;
      el.addEventListener('click', (e) => {
        const t = (s) => e.target.closest(s); let b; const it = cur;
        if (t('[data-pclose]')) return close();
        if ((b = t('[data-ptab]'))) { tab = b.dataset.ptab; showAll = false; paint(`#bp-tab-${tab}`); return; }
        if (!(b = t('[data-pact]'))) return;
        const a = b.dataset.pact;
        if (a === 'open') return cfg.openItem(it);
        if (a === 'fav') { cfg.toggleFav(it); return paint('[data-pact="fav"]'); }
        if (a === 'path') return cfg.copyPath(it);
        if (a === 'add-owner') return addOwnerDialog(it);
        if (a === 'rm-owner') return removeOwner(it, +b.dataset.i);
        if (a === 'toggle-all') { showAll = !showAll; return paint('[data-pact="toggle-all"]'); }
        if (a === 'open-pkg') { const p = PACKAGES.find((x) => x.id === b.dataset.pkg); if (p.href) { location.href = p.href; return; } return KS.toast(`${p.name} isn't part of this prototype's sample packages`); }
        if (a === 'copy-fp') { try { navigator.clipboard.writeText(certOf(it).fp); } catch (err) { /* clipboard not available */ } return KS.toast('Fingerprint copied'); }
        if (a === 'download') {
          const c = certOf(it), text = ['VERIFICATION CERTIFICATE', '', `Item: ${it.name}`, `Location: ${it.folder}`, `Certificate: ${c.id}`, `Version: ${version(it)}`, `Issued: ${fmt(c.issued)}`, `Valid until: ${fmt(c.until)}`, `Verified by: ${c.by}`, `Checks passed: ${c.checks} of ${c.checks}`, `Fingerprint (SHA-256): ${c.fp}`, '', 'Sample data from the Keystone prototype.'].join('\n');
          try { const a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a2.download = `${c.id}.txt`; document.body.appendChild(a2); a2.click(); a2.remove(); } catch (err) { /* download not available */ }
          return KS.toast(`Certificate ${c.id} downloaded`);
        }
        if (a === 'request-verif') {
          const was = certOf(it), by = was.by || ownersOf(it).find((x) => x.kind === 'user' && (x.type === 'approver' || x.type === 'reviewer'))?.name || KSO.PEOPLE[1].name;
          certs[it.id] = { state: 'pending', by, requested: KS.TODAY, requestedBy: ME };
          (certLog[it.id] = certLog[it.id] || []).unshift({ what: `${ME} requested verification from ${by}`, when: `${fmt(KS.TODAY)}, ${NOW()}` });
          paint('[data-pact="remind"]'); return KS.toast(`Verification requested from ${by}`);
        }
        if (a === 'remind') return KS.toast(`Reminder sent to ${certOf(it).by}`);
        if (a === 'cancel-verif') {
          certs[it.id] = { state: 'none' };
          (certLog[it.id] = certLog[it.id] || []).unshift({ what: `${ME} cancelled the verification request`, when: `${fmt(KS.TODAY)}, ${NOW()}` });
          paint('[data-pact="request-verif"]'); return KS.toast('Verification request cancelled');
        }
      });
      el.addEventListener('change', (e) => {
        const t = e.target, it = cur; if (!it) return;
        if (t.dataset.ownType !== undefined) {
          const i = +t.dataset.ownType, a = ownersOf(it)[i], from = KSO.typeName(a.type); a.type = t.value || null;
          logOwner(it, `${ME} changed ${KSO.label(a)} from ${from} to ${KSO.typeName(a.type)}`); cfg.onChange(); paint(`[data-own-type="${i}"]`); KS.toast(`${KSO.label(a)} is now ${KSO.typeName(a.type)}`);
        } else if (t.dataset.ownMin !== undefined) {
          const i = +t.dataset.ownMin, a = ownersOf(it)[i], v = Math.round(+t.value);
          if (!(v >= 1 && v <= 9999)) { t.value = a.min; return KS.toast('Group minimum must be between 1 and 9999.'); }
          logOwner(it, `${ME} changed the group minimum for ${KSO.label(a)} from ${a.min} to ${v}`); a.min = v; cfg.onChange(); paint(`[data-own-min="${i}"]`);
        }
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); return close(); }
        if (e.target.getAttribute('role') === 'tab' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          const i = TABS.findIndex((x) => x[0] === tab), j = (i + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : TABS.length - 1)) % TABS.length;
          tab = TABS[j][0]; showAll = false; paint(`#bp-tab-${tab}`); e.preventDefault();
        }
      });
      document.body.appendChild(el);
    }
    function open(it, to = 'props', from) {
      if (!el) build();
      if (cur !== it) showAll = false;
      cur = it; tab = to; if (from) trigger = from;
      paint(`#bp-tab-${tab}`);
    }
    function close() {
      if (!el) return;
      const id = cur && cur.id; el.remove(); el = null; cur = null; showAll = false;
      const back = (trigger && document.contains(trigger) ? trigger : (id && document.querySelector(`[data-more="${id}"]`))); trigger = null;
      if (back) back.focus();
    }
    const refresh = () => { if (el && cur) paint(); };
    return { open, close, refresh, ownersOf, primaryOwner, isOpen: () => !!el };
  }

  window.KSBrowseProps = { create };
})();
