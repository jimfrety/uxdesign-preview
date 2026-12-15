/* Dashboard widget: "Needs your attention"
   Shows the person what is waiting for them, and why it reached them.
   Work arrives by three routes, all driven by owner information:
     - directly: someone assigned a manual task to you
     - by owner type: workflow routed a task to the Approver (or Reviewer, Author...) of the content, and you hold that type
     - by group: the task went to a group you belong to, which may need several members to act
   Mount it on any dashboard: KS.myWork.mount(element). Depends on KS and KSO. */
(function () {
  'use strict';
  const KS = window.KS, KSO = window.KSO;
  const { esc, chip, icon, avatar } = KS;

  /* ---------- Sample work for the signed-in person (Keystone: /people/users/{id}/tasks and /verifications) ---------- */
  const via = {
    owner: (type) => ({ kind: 'owner', type }),
    group: (id, type, min, done) => ({ kind: 'group', id, type, min, done }),
    direct: (by) => ({ kind: 'direct', by }),
  };
  const SOURCES = {
    workflow: { label: 'Workflow', icon: 'account_tree', tab: 'Workflow' },
    manual: { label: 'Manual task', icon: 'assignment_ind', tab: 'Manual tasks' },
    owner: { label: 'As owner', icon: 'manage_accounts', tab: 'As owner' },
  };
  const SEED = [
    { id: 't1', source: 'workflow', title: 'Approve updated privacy clause', content: 'Privacy Statement (2027 refresh)', parent: 'Growth Fund: Short Form PDS', flow: 'PDS annual review', step: 'Approval', via: via.owner('approver'), due: '2026-12-01', status: 'Not started', by: 'Priya Nair' },
    { id: 't2', source: 'workflow', title: 'Review fees and costs wording', content: 'Fees and costs clause bank', parent: 'Balanced Fund: Short Form PDS', flow: 'PDS annual review', step: 'Review', via: via.owner('reviewer'), due: '2026-12-04', status: 'In progress', by: 'Sarah Chen' },
    { id: 't3', source: 'workflow', title: 'Compliance check on warnings clause', content: 'Warnings clause bank', parent: 'Conservative Fund: PDS', flow: 'Regulatory change response', step: 'Compliance check', via: via.group('g-compliance', 'compliance', 2, 1), due: '2026-12-08', status: 'Not started', by: 'Michael Torres' },
    { id: 't4', source: 'workflow', title: 'Update distribution conditions', content: 'Distribution conditions clause bank', parent: 'Balanced Fund: TMD', flow: 'TMD refresh', step: 'Author update', via: via.owner('author'), due: '2026-12-10', status: 'In progress', by: 'Sarah Chen' },
    { id: 'm1', source: 'manual', title: 'Confirm Q4 fund size figures', content: 'Key Facts', parent: 'MyOrg Monthly Fact Sheet Foundation Document', via: via.direct('Sarah Chen'), due: '2026-12-03', status: 'Not started', by: 'Sarah Chen', item: 'facts' },
    { id: 'm2', source: 'manual', title: 'Add a source for the market commentary', content: 'Fund Commentary', parent: 'MyOrg Monthly Fact Sheet Foundation Document', via: via.direct('Sarah Chen'), due: null, status: 'In progress', by: 'Sarah Chen', item: 'comm' },
    { id: 'm3', source: 'manual', title: 'Prepare briefing notes for the board pack', content: 'Climate Disclosure Report 2025', parent: 'Disclosure roll: Q2 2026', via: via.group('g-funds', null, 1, 0), due: '2026-12-12', status: 'Not started', by: 'Michael Torres' },
    { id: 'o1', source: 'owner', title: 'Review date reached: Performance', content: 'Performance', parent: 'MyOrg Monthly Fact Sheet Foundation Document', via: via.owner('approver'), due: '2026-12-02', status: 'Not started', by: 'Keystone', item: 'perf', note: 'The review date you set has passed. Confirm the content is still correct, or update it.' },
    { id: 'o2', source: 'owner', title: 'Proposed change waiting for approval', content: 'Fund Overview', parent: 'MyOrg Monthly Fact Sheet Foundation Document', via: via.owner('approver'), due: '2026-12-05', status: 'Not started', by: 'Priya Nair', item: 'overview', note: 'Priya Nair proposed changing the objective return. It applies in 14 documents once approved.' },
  ];

  /* ---------- State, kept while the page is open ---------- */
  let CFG = { key: 'attn', compact: false, slim: false, openLabel: 'Open', onOpen: null };
  const st = { sum: 'urgency', tab: 'all', role: 'all', due: 'all', via: 'all', showAll: false, gone: new Map() };
  const days = (iso) => Math.round((Date.parse(iso) - Date.parse(KS.TODAY)) / 86400000);
  const open = () => SEED.filter((t) => !st.gone.has(t.id));
  const sorted = (list) => list.slice().sort((a, b) => {
    const da = a.due ? days(a.due) : 9999, db = b.due ? days(b.due) : 9999;
    return da - db || a.title.localeCompare(b.title);
  });
  const bucket = (t) => { if (!t.due) return 'later'; const d = days(t.due); return d < 0 ? 'overdue' : d === 0 ? 'today' : d <= 7 ? 'week' : 'later'; };
  const BUCKETS = { overdue: 'Overdue', today: 'Due today', week: 'Due this week', later: 'Later or no date' };
  const VIAS = { direct: 'Assigned to me', owner: 'By my owner type', group: 'Via my groups' };
  const matches = (t) => (st.tab === 'all' || t.source === st.tab) && (st.role === 'all' || (t.via.type || 'none') === st.role)
    && (st.due === 'all' || bucket(t) === st.due) && (st.via === 'all' || t.via.kind === st.via);

  function due(t) {
    if (!t.due) return { text: 'No due date', cls: 'text-light-on-surface-muted', sev: 3 };
    const d = days(t.due);
    if (d < 0) return { text: `Overdue by ${-d} ${d === -1 ? 'day' : 'days'}`, cls: 'text-light-error font-semibold', sev: 0, icon: 'event_busy' };
    if (d === 0) return { text: 'Due today', cls: 'text-light-on-warning-container font-semibold', sev: 1, icon: 'schedule' };
    if (d === 1) return { text: 'Due tomorrow', cls: 'text-light-on-warning-container font-semibold', sev: 1, icon: 'schedule' };
    if (d <= 7) return { text: `Due in ${d} days`, cls: 'text-light-on-surface', sev: 2, icon: 'schedule' };
    return { text: `Due ${KS.fmtDate(t.due, true)}`, cls: 'text-light-on-surface-variant', sev: 2 };
  }

  /* Why this reached you: the owner information behind the task */
  function why(t) {
    const v = t.via;
    if (v.kind === 'owner') {
      const ty = KSO.type(v.type);
      return `<span class="inline-flex items-center gap-xs">${icon(ty.icon, 14, 'text-light-primary')}Routed to you as <b>${esc(ty.name)}</b> of this content</span>`;
    }
    if (v.kind === 'group') {
      const g = KSO.group(v.id), ty = v.type ? KSO.type(v.type) : null;
      return `<span class="inline-flex items-center gap-xs">${icon('groups', 14, 'text-light-primary')}Sent to <b>${esc(g.name)}</b>${ty ? ` as ${esc(ty.name)}` : ''}. You are a member. ${v.min} of ${g.members.length} must act${v.done ? `, ${v.done} done` : ''}.</span>`;
    }
    return `<span class="inline-flex items-center gap-xs">${icon('person', 14, 'text-light-primary')}Assigned to you by <b>${esc(v.by)}</b></span>`;
  }

  /* ---------- Rendering ---------- */
  function render(el) {
    const all = sorted(open()), list = all.filter(matches), LIMIT = 4;
    const overdue = all.filter((t) => t.due && days(t.due) < 0).length;
    const week = all.filter((t) => t.due && days(t.due) >= 0 && days(t.due) <= 7).length;
    const viaGroup = all.filter((t) => t.via.kind === 'group').length;
    const count = (f) => all.filter(f).length;
    const tabs = [['all', 'All', all.length], ...Object.entries(SOURCES).map(([k, s]) => [k, s.tab, count((t) => t.source === k)])];
    const roles = KSO.TYPES.map((ty) => [ty.id, ty.name, count((t) => t.via.type === ty.id)]).filter((r) => r[2]);
    const chips = `<div class="flex flex-wrap items-center gap-xs">${overdue ? chip(`${overdue} overdue`, 'error') : ''}${week ? chip(`${week} due this week`, 'warning') : ''}${viaGroup ? chip(`${viaGroup} via my groups`, 'info') : ''}</div>`;
    const urgent = all[0];
    const dueTag = (t) => { const d = due(t); return d.sev === 0 ? `<span class="px-sm py-0.5 rounded-sm bg-light-error-container text-light-on-error-container text-label-sm shrink-0">Overdue ${-days(t.due)}d</span>` : `<span class="text-body-sm shrink-0 ${d.cls}">${esc(d.text)}</span>`; };
    /* Summary shows one breakdown at a time, chosen from the tabs in the header (the Stitch dashboard design) */
    const SUMTABS = [['urgency', 'By due date'], ['kind', 'By kind'], ['source', 'How it reached you']];
    if (CFG.compact || !SUMTABS.some(([k]) => k === st.sum)) st.sum = 'urgency';
    const sumTabs = CFG.compact ? '' : `<div role="tablist" aria-label="Attention breakdown" class="inline-flex rounded-sm border border-light-outline-subtle overflow-hidden">${SUMTABS.map(([k, l], i) => `<button type="button" role="tab" aria-selected="${st.sum === k}" data-w-sumtab="${k}" class="px-sm py-xs text-label-sm ${i < 2 ? 'border-r border-light-outline-subtle' : ''} ${st.sum === k ? 'bg-light-primary-container text-light-primary' : 'bg-light-surface text-light-on-surface-variant hover:bg-light-surface-subtle'}">${l}</button>`).join('')}</div>`;
    const panel = st.sum === 'kind' ? KS.barRows(Object.entries(SOURCES).map(([k, s]) => ({ label: s.tab, n: count((t) => t.source === k), color: KS.COLORS.info, attrs: `data-w-kind="${k}"` })))
      : st.sum === 'source' ? KS.barRows(Object.entries(VIAS).map(([k, l]) => ({ label: l, n: count((t) => t.via.kind === k), color: KS.COLORS.purple, attrs: `data-w-via="${k}"` })))
      : `<div class="grid grid-cols-2 ${CFG.slim ? '' : 'sm:grid-cols-4'} gap-sm">${['overdue', 'today', 'week', 'later'].map((k) => KS.kpi({ label: BUCKETS[k], value: all.filter((t) => bucket(t) === k).length, tone: { overdue: 'error', today: 'warning', week: 'info', later: 'neutral' }[k], attrs: `data-w-due="${k}"` })).join('')}</div>`;
    const summary = all.length ? `<div id="att-panel" role="tabpanel">${panel}</div>
      ${KS.urgentRow({ title: esc(urgent.title), tag: dueTag(urgent), action: KS.urgentBtn(`data-w-open="${urgent.id}"`, esc(CFG.openLabel)) })}` : '';
    const card = (body, footer) => KS.widgetCard({ key: CFG.key, title: 'Needs your attention', icon: 'notification_important', iconCls: 'text-light-error', badge: all.length, chips, headExtra: sumTabs, summary, body, footer, slim: CFG.slim, href: 'editor.html', hrefLabel: 'Open editor' });

    if (!all.length) { el.innerHTML = card(`<div class="px-lg pb-lg flex items-center gap-sm text-body-md text-light-on-surface-variant">${icon('check_circle', 20, 'text-light-success')}You are all caught up. Nothing is waiting for you.</div>`); return; }

    const tabBtn = ([k, l, n]) => `<button type="button" role="tab" aria-selected="${st.tab === k}" data-w-tab="${k}" class="pb-sm border-b-2 whitespace-nowrap text-label-lg ${st.tab === k ? 'border-light-primary text-light-primary' : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'}">${esc(l)} <span class="tabular-nums text-light-on-surface-muted font-normal">${n}</span></button>`;
    const roleSel = `<label class="flex items-center gap-xs text-body-sm text-light-on-surface-variant pb-sm" title="Show only work that reached you through this owner type">Role
      <select data-w-role-sel aria-label="Filter by your owner type" class="rounded-sm border border-light-outline bg-light-surface pl-sm pr-xl py-0.5 text-body-sm text-light-on-surface focus:border-light-primary focus:ring-0">
        <option value="all">All roles (${all.length})</option>${roles.map(([k, l, n]) => `<option value="${k}" ${st.role === k ? 'selected' : ''}>${esc(l)} (${n})</option>`).join('')}</select></label>`;

    const shown = st.showAll ? list : list.slice(0, LIMIT);
    const rows = shown.map((t) => {
      const src = SOURCES[t.source], d = due(t), sevBar = d.sev === 0 ? '#D0000A' : d.sev === 1 ? '#F3AD2E' : 'transparent';
      const ty = t.via.type ? KSO.type(t.via.type) : null;
      return `<li class="relative py-sm pl-lg pr-lg flex ${CFG.slim ? 'flex-col' : 'items-start'} gap-md" data-task="${t.id}">
        <span class="absolute left-0 top-sm bottom-sm w-1 rounded-r-sm" style="background:${sevBar}" aria-hidden="true"></span>
        <span class="shrink-0 w-8 h-8 rounded-sm bg-light-surface-subtle text-light-on-surface-variant flex items-center justify-center" title="${esc(src.label)}">${icon(src.icon, 18)}</span>
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-sm"><p class="text-title-sm text-light-on-surface">${esc(t.title)}</p>${ty ? chip(ty.name, 'purple') : ''}${t.via.kind === 'group' ? chip('Group task', 'info') : ''}</div>
          <p class="text-body-sm text-light-on-surface-variant truncate" title="${esc(t.content)} in ${esc(t.parent)}${t.flow ? ', ' + esc(t.flow) + ', ' + esc(t.step) : ''}"><span class="font-semibold">${esc(t.content)}</span> <span class="text-light-on-surface-muted">in ${esc(t.parent)}${t.flow ? ' · ' + esc(t.flow) + ', ' + esc(t.step) : ''}</span></p>
          <p class="text-body-sm text-light-on-surface-variant">${why(t)}</p>
          ${t.note ? `<p class="text-body-sm text-light-on-surface-muted">${esc(t.note)}</p>` : ''}
        </div>
        <div class="${CFG.slim ? 'w-full' : 'shrink-0 w-40 text-right'}">
          <p class="text-body-sm ${d.cls} flex items-center ${CFG.slim ? 'justify-start' : 'justify-end'} gap-xs">${d.icon ? icon(d.icon, 14) : ''}${esc(d.text)}</p>
          <p class="text-body-sm text-light-on-surface-muted truncate">${esc(t.status)}${t.by && t.by !== 'Keystone' ? ` · ${esc(t.by)}` : ''}</p>
          <div class="mt-xs flex items-center ${CFG.slim ? 'justify-start' : 'justify-end'} gap-xs">
            <button type="button" data-w-reassign="${t.id}" class="px-md py-0.5 rounded-sm border border-light-outline-subtle text-label-md text-light-primary hover:bg-light-primary-container">Reassign</button>
            <button type="button" data-w-open="${t.id}" class="px-md py-0.5 rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${esc(CFG.openLabel)}</button></div>
        </div></li>`;
    }).join('');

    const body = `<div class="px-lg border-y border-light-outline-subtle flex flex-wrap items-end justify-between gap-md">
        <div role="tablist" aria-label="Kinds of work" class="flex flex-wrap items-center gap-lg pt-xs">${tabs.map(tabBtn).join('')}</div>${roleSel}</div>
      ${st.due !== 'all' || st.via !== 'all' ? `<div class="px-lg py-xs flex flex-wrap items-center gap-xs bg-light-surface-subtle text-body-sm"><span class="text-light-on-surface-variant">Showing</span>
        ${st.due !== 'all' ? `<button type="button" data-w-clear="due" class="inline-flex items-center gap-xs px-sm py-0.5 rounded-full border border-light-primary bg-light-primary-container text-light-primary text-label-sm">${esc(BUCKETS[st.due])} ${icon('close', 14)}</button>` : ''}
        ${st.via !== 'all' ? `<button type="button" data-w-clear="via" class="inline-flex items-center gap-xs px-sm py-0.5 rounded-full border border-light-primary bg-light-primary-container text-light-primary text-label-sm">${esc(VIAS[st.via])} ${icon('close', 14)}</button>` : ''}</div>` : ''}
      ${list.length ? `<ul class="divide-y divide-light-outline-subtle" aria-live="polite">${rows}</ul>`
        : `<p class="px-lg py-lg text-body-md text-light-on-surface-variant">${icon('check_circle', 18, 'text-light-success')} Nothing here. Try another tab or role.</p>`}`;
    const footer = `<footer class="mt-auto px-lg py-sm border-t border-light-outline-subtle flex items-center justify-between gap-md">
        <span class="inline-flex items-center gap-xs text-body-sm text-light-on-surface-muted" title="Work reaches you three ways: assigned to you directly, routed to you by your owner type on the content, or sent to a group you belong to. Owner types are set in the Owners panel of each content item.">${icon('info', 14)}How work reaches you</span>
        ${list.length > LIMIT ? `<button type="button" data-w="more" class="text-label-md text-light-primary hover:underline">${st.showAll ? 'Show fewer' : `Show all ${list.length}`}</button>` : ''}</footer>`;
    el.innerHTML = card(body, footer);
  }

  function reassign(el, id) {
    const t = SEED.find((x) => x.id === id);
    KS.dialog({
      title: `Reassign: ${t.title}`, confirm: 'Reassign',
      body: `<p class="text-body-sm text-light-on-surface-variant mb-md">${esc(t.content)} in ${esc(t.parent)}. The task goes to the person you choose, and the change is recorded.</p>
        ${KS.selectField('rePerson', 'Reassign to', KSO.PEOPLE.filter((p) => p.name !== KSO.ME).map((p) => p.name))}`,
      onConfirm: (b) => {
        const who = b.querySelector('#rePerson').value;
        st.gone.set(id, who); render(el);
        KS.toast(`Reassigned to ${who}`, { action: { label: 'Undo', onClick: () => { st.gone.delete(id); render(el); } } });
      },
    });
  }

  function openTask(t) {
    if (CFG.onOpen && CFG.onOpen(t) !== false) return;
    if (t.item) { location.href = `editor.html?item=${t.item}`; return; }
    KS.toast(`${t.content} is not part of this prototype's sample document`);
  }

  function mount(el, opts) {
    CFG = Object.assign({ key: 'attn', compact: false, slim: false, openLabel: 'Open', onOpen: null }, opts || {});
    render(el); KS.widgetBind(el, CFG.key, render);
    el.addEventListener('change', (e) => { if (e.target.matches('[data-w-role-sel]')) { st.role = e.target.value; st.showAll = false; render(el); } });
    el.addEventListener('click', (e) => {
      const q = (s) => e.target.closest(s);
      let b;
      const drill = () => { KS.widgetState(CFG.key).set(true); st.showAll = false; render(el); };
      if ((b = q('[data-w-sumtab]'))) { st.sum = b.dataset.wSumtab; render(el); }
      else if ((b = q('[data-w-due]'))) { st.due = b.dataset.wDue; st.via = 'all'; st.tab = 'all'; st.role = 'all'; drill(); }
      else if ((b = q('[data-w-via]'))) { st.via = b.dataset.wVia; st.due = 'all'; st.tab = 'all'; st.role = 'all'; drill(); }
      else if ((b = q('[data-w-clear]'))) { st[b.dataset.wClear] = 'all'; st.showAll = false; render(el); }
      else if ((b = q('[data-w-kind]'))) { st.tab = b.dataset.wKind; st.due = 'all'; st.via = 'all'; st.role = 'all'; drill(); }
      else if ((b = q('[data-w-tab]'))) { st.tab = b.dataset.wTab; st.showAll = false; render(el); }
      else if ((b = q('[data-w="more"]'))) { st.showAll = !st.showAll; render(el); }
      else if ((b = q('[data-w-open]'))) openTask(SEED.find((t) => t.id === b.dataset.wOpen));
      else if ((b = q('[data-w-reassign]'))) reassign(el, b.dataset.wReassign);
    });
  }

  /* The editor's Workflow tab completes a task here too, so the two lists agree */
  /* For the dashboard's triage bar: how many tasks are overdue and which is most urgent */
  const urgentNow = () => { const l = sorted(open()), over = l.filter((t) => t.due && days(t.due) < 0); return { overdue: over.length, top: over[0] || null, days: over[0] ? -days(over[0].due) : 0 }; };
  KS.myWork = { mount, urgent: urgentNow, openTask: (id) => openTask(SEED.find((t) => t.id === id)), count: () => open().length, resolve: (id) => st.gone.set(id, 'done'), unresolve: (id) => st.gone.delete(id) };
})();
