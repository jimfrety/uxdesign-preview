/* Workflow and tasks in the editor.
   The Workflow tab shows what is happening to the content that is selected:
     - workflows running on it (which step, who has it, when it is due, what has already happened)
     - manual tasks that people have been given for it
   Select a content item to see its activities. Select the document to see the document's own activities and everything
   running on its items. Workflow routes each step to the owner of the matching owner type (see the Owners tab).
   Nothing here needs the content to be locked: workflow and tasks run beside editing. Sample data only. */
(function (g) {
  'use strict';
  const KS = g.KS, KSO = g.KSO, { esc, chip, icon, avatar } = KS;

  /* Workflows a customer has set up, and the owner type that each step goes to */
  const FLOWS = {
    'PDS annual review': ['Author update', 'Review', 'Approval', 'Compliance check', 'Publish'],
    'Regulatory change response': ['Impact assessment', 'Author update', 'Compliance check', 'Approval'],
    'TMD refresh': ['Author update', 'Review', 'Approval'],
  };
  const STEP_TYPE = { 'Author update': 'author', Review: 'reviewer', Approval: 'approver', 'Compliance check': 'compliance', 'Impact assessment': 'sme', Publish: 'approver' };
  const DEFAULT_ASSIGNEE = 'Michael Torres';
  const STEP_DAYS = 4;
  const DECISION = new Set(['Review', 'Approval', 'Compliance check']);

  const days = (iso) => Math.round((Date.parse(iso) - Date.parse(KS.TODAY)) / 86400000);
  function dueInfo(iso) {
    if (!iso) return { text: 'No due date', cls: 'text-light-on-surface-muted', sev: 3 };
    const d = days(iso);
    if (d < 0) return { text: `Overdue by ${-d} ${d === -1 ? 'day' : 'days'}`, cls: 'text-light-error font-semibold', sev: 0 };
    if (d === 0) return { text: 'Due today', cls: 'text-light-on-warning-container font-semibold', sev: 1 };
    if (d === 1) return { text: 'Due tomorrow', cls: 'text-light-on-warning-container font-semibold', sev: 1 };
    if (d <= 7) return { text: `Due in ${d} days`, cls: 'text-light-on-surface', sev: 2 };
    return { text: `Due ${KS.fmtDate(iso, true)}`, cls: 'text-light-on-surface-variant', sev: 2 };
  }
  const stamp = () => '3 Dec 2026, ' + new Date().toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);

  function create(ctx) {
    const { S, $, ME } = ctx;
    const panel = $('panel');

    /* ---------- Sample activity (what is already happening to this document) ---------- */
    const ev = (what, by, when, note) => ({ what, by, when, note });
    S.wf = {
      open: new Set(), showDone: false,
      flows: [
        { id: 'w1', flow: 'PDS annual review', target: 'overview', step: 1, state: 'running', started: { by: 'Priya Nair', when: '1 Dec 2026' }, due: '2026-12-07',
          assignee: { kind: 'user', name: 'Sarah Chen', type: 'reviewer' },
          history: [ev('Started', 'Priya Nair', '1 Dec 2026, 9:40 am'), ev('Author update completed', 'Jennifer Park', '2 Dec 2026, 3:12 pm', 'Updated the objective return wording.')] },
        { id: 'w2', flow: 'Regulatory change response', target: 'doc', step: 2, state: 'running', started: { by: 'Michael Torres', when: '27 Nov 2026' }, due: '2026-12-08',
          assignee: { kind: 'group', id: 'g-compliance', type: 'compliance', min: 2, done: ['Priya Nair'] },
          history: [ev('Started', 'Michael Torres', '27 Nov 2026, 11:05 am'), ev('Impact assessment completed', 'Sarah Chen', '28 Nov 2026, 4:30 pm', 'Fourteen documents use the changed clause.'), ev('Author update completed', 'Jennifer Park', '1 Dec 2026, 10:20 am'), ev('Compliance check: Priya Nair signed off', 'Priya Nair', '2 Dec 2026, 2:05 pm')] },
        { id: 'w3', flow: 'PDS annual review', target: 'perf', step: 2, state: 'running', started: { by: 'Michael Torres', when: '24 Nov 2026' }, due: '2026-12-02',
          assignee: { kind: 'user', name: 'Jennifer Park', type: 'approver' },
          history: [ev('Started', 'Michael Torres', '24 Nov 2026, 9:15 am'), ev('Author update completed', 'Michael Torres', '26 Nov 2026, 1:45 pm'), ev('Review completed', 'Sarah Chen', '1 Dec 2026, 11:30 am', 'Figures checked against the unit price report.')] },
        { id: 'w4', flow: 'TMD refresh', target: 'facts', step: 0, state: 'running', started: { by: 'Jennifer Park', when: '3 Dec 2026' }, due: '2026-12-10',
          assignee: { kind: 'user', name: 'Sarah Chen', type: 'author' },
          history: [ev('Started', 'Jennifer Park', '3 Dec 2026, 8:50 am')] },
        { id: 'w0', flow: 'TMD refresh', target: 'about', step: 3, state: 'done', started: { by: 'Priya Nair', when: '10 Nov 2026' }, due: '2026-11-17', finished: '14 Nov 2026',
          assignee: null, history: [ev('Started', 'Priya Nair', '10 Nov 2026, 9:00 am'), ev('Author update completed', 'Priya Nair', '11 Nov 2026'), ev('Review completed', 'Sarah Chen', '12 Nov 2026'), ev('Approval completed', 'Michael Torres', '14 Nov 2026', 'Approved.')] },
      ],
      tasks: [
        { id: 'k1', mw: 'm1', target: 'facts', title: 'Confirm Q4 fund size figures', notes: 'Check the figure against the registry report before the next save.', who: ME, by: 'Sarah Chen', due: '2026-12-03', status: 'Not started' },
        { id: 'k2', mw: 'm2', target: 'comm', title: 'Add a source for the market commentary', notes: '', who: ME, by: 'Sarah Chen', due: null, status: 'In progress' },
        { id: 'k3', target: 'alloc', title: 'Check the chart description reads well with a screen reader', notes: '', who: 'Priya Nair', by: ME, due: '2026-12-09', status: 'Not started' },
        { id: 'k4', target: 'doc', title: 'Confirm the publishing date with marketing', notes: 'They need two working days notice.', who: 'Michael Torres', by: ME, due: '2026-12-11', status: 'In progress' },
        { id: 'k0', target: 'about', title: 'Update the contact numbers', notes: '', who: 'Sarah Chen', by: 'Priya Nair', due: '2026-11-28', status: 'Done', doneBy: 'Sarah Chen', doneWhen: '28 Nov 2026, 10:10 am' },
      ],
    };

    /* ---------- Scope: what is selected ---------- */
    const scopeId = () => (S.sel.kind === 'document' ? 'doc' : (S.sel.secId || S.sel.id || 'doc'));
    const isDoc = () => scopeId() === 'doc';
    const inScope = (x) => isDoc() || x.target === scopeId();
    const titleOf = (t) => (t === 'doc' ? 'Whole document' : ctx.secEl(t) ? ctx.secEl(t).dataset.title : t);
    const itemIds = () => [...ctx.page.querySelectorAll('.ks-sec')].map((s) => s.dataset.sec);
    const running = () => S.wf.flows.filter((f) => f.state === 'running' && inScope(f));
    const finished = () => S.wf.flows.filter((f) => f.state !== 'running' && inScope(f));
    const openTasks = () => S.wf.tasks.filter((t) => t.status !== 'Done' && inScope(t));
    const doneTasks = () => S.wf.tasks.filter((t) => t.status === 'Done' && inScope(t));
    const count = () => running().length + openTasks().length;

    /* ---------- Who gets a step, and is it me ---------- */
    function assign(target, step) {
      const role = STEP_TYPE[step], owner = ctx.ownersOf(target).find((a) => a.type === role);
      if (!owner) return { kind: 'user', name: DEFAULT_ASSIGNEE, type: role, fallback: true };
      return owner.kind === 'user' ? { kind: 'user', name: owner.name, type: role } : { kind: 'group', id: owner.id, type: role, min: owner.min || 1, done: [] };
    }
    const mine = (a) => !!a && (a.kind === 'user' ? a.name === ME : KSO.isMember(a.id, ME) && !(a.done || []).includes(ME));
    const stepsOf = (f) => FLOWS[f.flow];
    const assigneeName = (a) => (a.kind === 'user' ? a.name : (KSO.group(a.id) || { name: a.id }).name);

    /* ---------- Rendering ---------- */
    const bar = (f) => {
      const steps = stepsOf(f);
      return `<ol class="flex gap-1 mt-sm" aria-label="Workflow steps">${steps.map((s, i) => {
        const done = f.state === 'done' || i < f.step, cur = f.state === 'running' && i === f.step;
        return `<li class="flex-1 min-w-0" title="${esc(s)}${done ? ' (done)' : cur ? ' (now)' : ''}"><span class="block h-1.5 rounded-full ${done ? 'bg-light-success' : cur ? 'bg-light-primary' : 'bg-light-outline-subtle'}"></span><span class="block mt-0.5 truncate text-label-sm ${cur ? 'text-light-primary font-semibold' : 'text-light-on-surface-muted'}">${esc(s)}</span></li>`;
      }).join('')}</ol>`;
    };
    const who = (a) => {
      const ty = a.type ? KSO.type(a.type) : null;
      if (a.kind === 'group') {
        const gr = KSO.group(a.id), n = (a.done || []).length;
        return `<span class="inline-flex items-center gap-xs min-w-0"><span class="w-6 h-6 rounded-full bg-[#E3EAF0] text-[#3F5361] flex items-center justify-center shrink-0">${icon('groups', 14)}</span><span class="truncate">${esc(gr.name)}</span></span>
          <span class="text-body-sm text-light-on-surface-muted">${n} of ${a.min} needed${n ? `, ${esc((a.done || []).join(', '))} done` : ''}${KSO.isMember(a.id, ME) ? '. You are a member' : ''}</span>${ty ? chip(ty.name, 'purple') : ''}`;
      }
      return `<span class="inline-flex items-center gap-xs min-w-0">${avatar(a.name, 'w-6 h-6')}<span class="truncate">${esc(a.name)}${a.name === ME ? ' (you)' : ''}</span></span>${ty ? chip(ty.name, 'purple') : ''}${a.fallback ? chip('Default assignee', 'warning') : ''}`;
    };
    const histRow = (h) => `<li class="py-xs"><p class="text-body-sm"><span class="font-semibold">${esc(h.what)}</span> <span class="text-light-on-surface-muted">· ${esc(h.by)}, ${esc(h.when)}</span></p>${h.note ? `<p class="text-body-sm text-light-on-surface-variant">${esc(h.note)}</p>` : ''}</li>`;
    const goBtn = (target) => (target === 'doc' ? '' : `<button type="button" data-wf="go" data-id="${esc(target)}" class="text-label-md text-light-primary hover:underline">${esc(titleOf(target))}</button>`);

    function flowCard(f) {
      const now = f.state === 'running', d = dueInfo(f.due), step = stepsOf(f)[f.step], my = now && mine(f.assignee), open = S.wf.open.has(f.id);
      const status = !now ? chip(f.state === 'done' ? 'Finished' : 'Cancelled', f.state === 'done' ? 'success' : 'neutral') : my ? chip('Your turn', 'info') : d.sev === 0 ? chip('Overdue', 'error') : chip('In progress', 'neutral');
      return `<li class="rounded-md border p-sm ${my ? 'border-light-primary bg-light-primary-container/40' : 'border-light-outline-subtle'}" data-flow="${f.id}">
        <div class="flex items-start justify-between gap-sm"><div class="min-w-0"><p class="text-title-sm break-words">${esc(f.flow)}</p>
          <p class="text-body-sm text-light-on-surface-variant">${isDoc() || f.target === 'doc' ? `On ${f.target === 'doc' ? 'the whole document' : `${goBtn(f.target)}`}` : 'On this content item'} · started ${esc(f.started.by)}, ${esc(f.started.when)}</p></div>${status}</div>
        ${bar(f)}
        ${now ? `<dl class="mt-sm flex flex-col gap-xs text-body-sm">
          <div class="flex items-start justify-between gap-sm"><dt class="text-light-on-surface-variant shrink-0">Step ${f.step + 1} of ${stepsOf(f).length}</dt><dd class="text-right font-semibold">${esc(step)}</dd></div>
          <div class="flex items-start justify-between gap-sm"><dt class="text-light-on-surface-variant shrink-0">With</dt><dd class="flex flex-wrap items-center justify-end gap-xs min-w-0">${who(f.assignee)}</dd></div>
          <div class="flex items-start justify-between gap-sm"><dt class="text-light-on-surface-variant shrink-0">Due</dt><dd class="${d.cls}">${esc(d.text)}${f.due ? ` <span class="text-light-on-surface-muted font-normal">(${esc(KS.fmtDate(f.due, true))})</span>` : ''}</dd></div></dl>
          <div class="mt-sm flex flex-wrap items-center gap-xs">
            ${my
              ? `<button type="button" data-wf="complete" data-id="${f.id}" class="px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover inline-flex items-center gap-xs">${icon('check', 16)}Complete step…</button>`
              : `<button type="button" data-wf="remind" data-id="${f.id}" class="px-md py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle inline-flex items-center gap-xs">${icon('notifications_active', 16)}Remind</button>`}
            <details class="relative">
              <summary class="list-none cursor-pointer inline-flex items-center gap-0.5 px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface-variant hover:bg-light-surface-subtle" aria-label="More workflow actions">${icon('more_horiz', 16)}</summary>
              <div class="absolute left-0 mt-1 z-20 min-w-[10rem] rounded-md border border-light-outline bg-light-surface shadow-md py-xs">
                <button type="button" data-wf="reassign" data-id="${f.id}" class="w-full text-left px-sm py-xs text-label-sm hover:bg-light-surface-subtle inline-flex items-center gap-xs">${icon('swap_horiz', 14)}Reassign…</button>
                <button type="button" data-wf="history" data-id="${f.id}" class="w-full text-left px-sm py-xs text-label-sm hover:bg-light-surface-subtle inline-flex items-center gap-xs">${icon(open ? 'expand_more' : 'history', 14)}${open ? 'Hide' : 'Show'} history</button>
                ${now ? `<button type="button" data-wf="cancel" data-id="${f.id}" class="w-full text-left px-sm py-xs text-label-sm text-light-error hover:bg-light-error-container inline-flex items-center gap-xs">${icon('cancel', 14)}Cancel workflow</button>` : ''}
              </div>
            </details>
          </div>`
        : `<p class="mt-sm text-body-sm text-light-on-surface-variant">${f.state === 'done' ? `Finished ${esc(f.finished)}.` : `Cancelled ${esc(f.cancelled || '')}.`}</p>
          ${f.history.length ? `<button type="button" data-wf="history" data-id="${f.id}" aria-expanded="${open}" class="mt-sm inline-flex items-center gap-xs text-label-md text-light-primary hover:underline">${icon(open ? 'expand_more' : 'chevron_right', 16)}${open ? 'Hide' : 'Show'} history (${f.history.length})</button>` : ''}`}
        ${open ? `<ul class="mt-xs border-t border-light-outline-subtle divide-y divide-light-outline-subtle">${f.history.slice().reverse().map(histRow).join('')}</ul>` : ''}</li>`;
    }

    function taskRow(t) {
      const d = dueInfo(t.due), done = t.status === 'Done', my = t.who === ME;
      return `<li class="rounded-md border p-sm ${my && !done ? 'border-light-primary bg-light-primary-container/40' : 'border-light-outline-subtle'}" data-task="${t.id}">
        <div class="flex items-start justify-between gap-sm"><div class="min-w-0"><p class="text-body-md font-semibold break-words ${done ? 'line-through text-light-on-surface-muted' : ''}">${esc(t.title)}</p>
          ${isDoc() && t.target !== 'doc' ? `<p class="text-body-sm text-light-on-surface-variant">On ${goBtn(t.target)}</p>` : isDoc() ? '<p class="text-body-sm text-light-on-surface-variant">On the whole document</p>' : ''}</div>
          ${done ? chip('Done', 'success') : my ? chip('Yours', 'info') : t.status === 'In progress' ? chip('In progress', 'neutral') : ''}</div>
        ${t.notes ? `<p class="text-body-sm text-light-on-surface-variant mt-xs">${esc(t.notes)}</p>` : ''}
        <p class="mt-xs flex flex-wrap items-center gap-x-sm gap-y-xs text-body-sm">${avatar(t.who, 'w-5 h-5')}<span>${esc(t.who)}${my ? ' (you)' : ''}</span>
          <span class="text-light-on-surface-muted">· from ${esc(t.by)}</span>${done ? `<span class="text-light-on-surface-muted">· done ${esc(t.doneWhen)}</span>` : `<span class="${d.cls}">· ${esc(d.text)}</span>`}</p>
        ${done ? '' : `<div class="mt-sm flex flex-wrap items-center gap-xs">
          ${my
            ? `<button type="button" data-wf="task-done" data-id="${t.id}" class="px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover inline-flex items-center gap-xs">${icon('check', 16)}Mark done</button>`
            : `<button type="button" data-wf="task-remind" data-id="${t.id}" class="px-md py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle inline-flex items-center gap-xs">${icon('notifications_active', 16)}Remind</button>`}
          <details class="relative">
            <summary class="list-none cursor-pointer inline-flex items-center gap-0.5 px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface-variant hover:bg-light-surface-subtle" aria-label="More task actions">${icon('more_horiz', 16)}</summary>
            <div class="absolute left-0 mt-1 z-20 min-w-[9rem] rounded-md border border-light-outline bg-light-surface shadow-md py-xs">
              <button type="button" data-wf="task-reassign" data-id="${t.id}" class="w-full text-left px-sm py-xs text-label-sm hover:bg-light-surface-subtle inline-flex items-center gap-xs">${icon('swap_horiz', 14)}Reassign…</button>
            </div>
          </details>
        </div>`}</li>`;
    }

    function panelBody() {
      const R = running(), T = openTasks(), F = finished(), D = doneTasks();
      const yours = R.filter((f) => mine(f.assignee)).length + T.filter((t) => t.who === ME).length;
      const late = R.filter((f) => dueInfo(f.due).sev === 0).length + T.filter((t) => dueInfo(t.due).sev === 0).length;
      const itemSel = !isDoc();
      const otherDoc = itemSel ? S.wf.flows.filter((f) => f.state === 'running' && f.target === 'doc').length + S.wf.tasks.filter((t) => t.status !== 'Done' && t.target === 'doc').length : 0;
      const empty = (msg) => `<p class="rounded-md border border-dashed border-light-outline-subtle px-sm py-md text-body-sm text-light-on-surface-muted">${msg}</p>`;
      return `${ctx.head('account_tree', 'Workflow and tasks', itemSel ? esc(titleOf(scopeId())) : `${esc(ctx.DOC.name)} and its items`)}
        <div class="flex flex-wrap items-center gap-xs mb-md" aria-live="polite">
          ${chip(`${R.length} ${R.length === 1 ? 'workflow' : 'workflows'} running`, R.length ? 'info' : 'neutral')}${chip(`${T.length} open ${T.length === 1 ? 'task' : 'tasks'}`, T.length ? 'info' : 'neutral')}
          ${yours ? chip(`${yours} ${yours === 1 ? 'needs' : 'need'} you`, 'warning') : ''}${late ? chip(`${late} overdue`, 'error') : ''}</div>
        <div class="grid grid-cols-2 gap-sm mb-md">
          <button type="button" data-wf="start" class="inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md whitespace-nowrap hover:bg-light-primary-hover">Start workflow…</button>
          <button type="button" data-wf="task-new" class="inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm border border-light-outline text-label-md whitespace-nowrap hover:bg-light-surface-subtle">Add task…</button></div>
        <h4 class="text-label-lg mb-xs">Workflows running (${R.length})</h4>
        ${R.length ? `<ul class="flex flex-col gap-sm mb-lg">${R.sort((a, b) => (mine(b.assignee) ? 1 : 0) - (mine(a.assignee) ? 1 : 0) || (a.due || '').localeCompare(b.due || '')).map(flowCard).join('')}</ul>` : `<div class="mb-lg">${empty(`No workflow is running on ${itemSel ? 'this content item' : 'this document'}. Choose Start workflow to send it for review or approval.`)}</div>`}
        <h4 class="text-label-lg mb-xs">Tasks (${T.length})</h4>
        ${T.length ? `<ul class="flex flex-col gap-sm mb-lg">${T.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999')).map(taskRow).join('')}</ul>` : `<div class="mb-lg">${empty(`No open tasks for ${itemSel ? 'this content item' : 'this document'}.`)}</div>`}
        ${itemSel && otherDoc ? `<p class="mb-md rounded-sm bg-light-info-container text-light-on-info-container px-sm py-xs text-body-sm flex items-start gap-xs">${icon('info', 16, 'mt-0.5 shrink-0')}<span>The whole document has ${otherDoc} more ${otherDoc === 1 ? 'activity' : 'activities'}. <button type="button" data-wf="doc" class="underline">Select the document</button> to see ${otherDoc === 1 ? 'it' : 'them'}.</span></p>` : ''}
        <div class="border-t border-light-outline-subtle pt-sm">
          <button type="button" data-wf="finished" aria-expanded="${S.wf.showDone}" class="inline-flex items-center gap-xs text-label-lg">${icon(S.wf.showDone ? 'expand_more' : 'chevron_right', 18)}Finished (${F.length + D.length})</button>
          ${S.wf.showDone ? `<div class="mt-sm">${F.length || D.length ? `<ul class="flex flex-col gap-sm">${F.map(flowCard).join('')}${D.map(taskRow).join('')}</ul>` : empty('Nothing has finished yet.')}</div>` : ''}</div>`;
    }

    /* ---------- Actions ---------- */
    const rerender = () => { ctx.renderPanel(); ctx.renderRail(); };
    const byId = (id) => S.wf.flows.find((f) => f.id === id);
    const taskById = (id) => S.wf.tasks.find((t) => t.id === id);
    const targetChoices = () => {
      const ids = itemIds(), cur = scopeId();
      const list = cur === 'doc' ? ['doc', ...ids] : [cur, 'doc', ...ids.filter((i) => i !== cur)];
      return list.map((t) => [t, t === 'doc' ? 'Whole document' : `${titleOf(t)}`]);
    };
    const ta = (id, label, ph = '') => `<label for="${id}" class="block text-label-md text-light-on-surface-variant mb-xs mt-md">${label}</label><textarea id="${id}" rows="3" placeholder="${esc(ph)}" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0"></textarea>`;
    const targetField = (id) => { const c = targetChoices(); return c.length > 1 ? KS.selectField(id, 'On', c.map((x) => x[1]), c[0][1]) : ''; };
    const pickTarget = (b, id) => { const el = b.querySelector('#' + id), c = targetChoices(); return el ? (c.find((x) => x[1] === el.value) || c[0])[0] : c[0][0]; };

    function startDialog() {
      const names = Object.keys(FLOWS);
      const box = KS.dialog({
        title: 'Start workflow', confirm: 'Start workflow', size: 'max-w-md',
        body: `${KS.selectField('wfFlow', 'Workflow', names, names[0])}<div class="mt-md">${targetField('wfOn')}</div>
          <p id="wfPreview" class="mt-md text-body-sm text-light-on-surface-variant"></p><p id="wfErr" class="text-body-sm text-light-error min-h-[1.25rem]" role="alert"></p>`,
        onConfirm: (b) => {
          const flow = b.querySelector('#wfFlow').value, target = pickTarget(b, 'wfOn');
          if (S.wf.flows.some((f) => f.state === 'running' && f.flow === flow && f.target === target)) { b.querySelector('#wfErr').textContent = `${flow} is already running on ${titleOf(target).toLowerCase() === 'whole document' ? 'the whole document' : titleOf(target)}.`; return false; }
          const f = { id: uid('w'), flow, target, step: 0, state: 'running', started: { by: ME, when: '3 Dec 2026' }, due: KS.addDays(KS.TODAY, STEP_DAYS), assignee: assign(target, FLOWS[flow][0]),
            history: [ev('Started', ME, stamp())] };
          S.wf.flows.push(f); S.wf.open.delete(f.id); rerender();
          KS.toast(`${flow} started. ${FLOWS[flow][0]} goes to ${assigneeName(f.assignee)}.`);
        },
      });
      const preview = () => {
        const flow = box.querySelector('#wfFlow').value, target = pickTarget(box, 'wfOn'), a = assign(target, FLOWS[flow][0]);
        box.querySelector('#wfPreview').innerHTML = `${esc(FLOWS[flow].join(' \u2192 '))}.<br>Step 1, ${esc(FLOWS[flow][0])}, goes to <b>${esc(assigneeName(a))}</b>${a.fallback ? ` (no ${esc(KSO.typeName(a.type))} is set on this content, so the default assignee is used)` : ` as ${esc(KSO.typeName(a.type))}`}. It is due ${esc(KS.fmtDate(KS.addDays(KS.TODAY, STEP_DAYS), true))}.`;
        box.querySelector('#wfErr').textContent = '';
      };
      box.addEventListener('change', preview); preview();
    }

    function completeDialog(f) {
      const step = stepsOf(f)[f.step], decision = DECISION.has(step), a = f.assignee, last = f.step === stepsOf(f).length - 1;
      const group = a.kind === 'group' && a.min > 1;
      KS.dialog({
        title: `${step}: ${f.flow}`, confirm: 'Complete step', size: 'max-w-md',
        body: `<p class="text-body-sm text-light-on-surface-variant">${esc(titleOf(f.target))}</p>
          ${decision ? `<fieldset class="mt-md"><legend class="block text-label-md text-light-on-surface-variant mb-xs">Outcome</legend>
            <label class="flex items-center gap-sm py-0.5 text-body-md"><input type="radio" name="wfOut" value="ok" checked class="text-light-primary focus:ring-0">${step === 'Approval' ? 'Approve' : step === 'Review' ? 'Reviewed, no further changes' : 'Passed'}</label>
            <label class="flex items-center gap-sm py-0.5 text-body-md"><input type="radio" name="wfOut" value="back" class="text-light-primary focus:ring-0">Return for changes</label></fieldset>` : ''}
          ${group ? `<p class="mt-sm text-body-sm text-light-on-surface-variant">${a.min} members of the group must act. ${(a.done || []).length} ${(a.done || []).length === 1 ? 'has' : 'have'} so far. The workflow moves on once ${a.min} have.</p>` : ''}
          ${last ? '<p class="mt-sm text-body-sm text-light-on-surface-variant">This is the last step. Completing it finishes the workflow.</p>' : ''}
          ${ta('wfNote', 'Comment (optional)', 'Anything the next person should know')}`,
        onConfirm: (b) => {
          const back = decision && b.querySelector('input[name="wfOut"]:checked').value === 'back', note = b.querySelector('#wfNote').value.trim();
          if (back) {
            const to = Math.max(0, stepsOf(f).findIndex((s) => STEP_TYPE[s] === 'author'));
            f.step = to; f.assignee = assign(f.target, stepsOf(f)[to]); f.due = KS.addDays(KS.TODAY, STEP_DAYS);
            f.history.push(ev(`${step}: returned for changes`, ME, stamp(), note)); rerender();
            return KS.toast(`Returned to ${stepsOf(f)[to]}. ${assigneeName(f.assignee)} has it.`);
          }
          if (group) {
            a.done = [...new Set([...(a.done || []), ME])];
            if (a.done.length < a.min) { f.history.push(ev(`${step}: ${ME} signed off`, ME, stamp(), note)); rerender(); return KS.toast(`Recorded. ${a.min - a.done.length} more ${a.min - a.done.length === 1 ? 'member' : 'members'} needed.`); }
          }
          f.history.push(ev(`${step} completed`, ME, stamp(), note));
          if (last) { f.state = 'done'; f.finished = '3 Dec 2026'; f.assignee = null; rerender(); return KS.toast(`${f.flow} finished.`); }
          f.step += 1; f.assignee = assign(f.target, stepsOf(f)[f.step]); f.due = KS.addDays(KS.TODAY, STEP_DAYS);
          rerender(); KS.toast(`${step} done. ${stepsOf(f)[f.step]} goes to ${assigneeName(f.assignee)}.`);
        },
      });
    }

    function reassignDialog(f) {
      const cur = assigneeName(f.assignee), people = KSO.PEOPLE.map((p) => p.name).filter((n) => n !== cur);
      KS.dialog({
        title: `Reassign ${stepsOf(f)[f.step]}`, confirm: 'Reassign',
        body: `<p class="text-body-sm text-light-on-surface-variant mb-md">${esc(f.flow)} on ${esc(titleOf(f.target))}. Now with ${esc(cur)}. The change is recorded in the history.</p>${KS.selectField('wfWho', 'Reassign to', people, people[0])}`,
        onConfirm: (b) => {
          const to = b.querySelector('#wfWho').value; f.assignee = { kind: 'user', name: to, type: f.assignee.type };
          f.history.push(ev(`Reassigned from ${cur} to ${to}`, ME, stamp())); rerender(); KS.toast(`${stepsOf(f)[f.step]} reassigned to ${to}.`);
        },
      });
    }

    function cancelDialog(f) {
      KS.dialog({
        title: 'Cancel this workflow?', confirm: 'Cancel workflow', cancel: 'Keep it', danger: true,
        body: `<p class="text-body-md">${esc(f.flow)} on ${esc(titleOf(f.target))} stops at ${esc(stepsOf(f)[f.step])}. The history is kept. The content is not changed.</p>`,
        onConfirm: () => {
          const snap = { step: f.step, assignee: f.assignee, due: f.due };
          f.state = 'cancelled'; f.cancelled = '3 Dec 2026'; f.history.push(ev('Cancelled', ME, stamp())); rerender();
          KS.toast(`${f.flow} cancelled.`, { action: { label: 'Undo', onClick: () => { Object.assign(f, snap, { state: 'running' }); f.history.pop(); rerender(); } } });
        },
      });
    }

    function taskDialog() {
      const people = KSO.PEOPLE.map((p) => p.name);
      KS.dialog({
        title: 'Add task', confirm: 'Add task', size: 'max-w-md',
        body: `<label for="tkTitle" class="block text-label-md text-light-on-surface-variant mb-xs">Task</label>
          <input id="tkTitle" type="text" placeholder="What needs doing?" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0">
          <p id="tkErr" class="text-body-sm text-light-error min-h-[1.25rem]" role="alert"></p>
          <div class="grid grid-cols-2 gap-md">${KS.selectField('tkWho', 'Assign to', people, ME)}
            <div><label for="tkDue" class="block text-label-md text-light-on-surface-variant mb-xs">Due date</label><input id="tkDue" type="date" class="w-full rounded-sm border border-light-outline text-body-md px-md py-sm focus:border-light-primary focus:ring-0"></div></div>
          <div class="mt-md">${targetField('tkOn')}</div>${ta('tkNotes', 'Notes (optional)')}`,
        onConfirm: (b) => {
          const title = b.querySelector('#tkTitle').value.trim(); if (!title) { b.querySelector('#tkErr').textContent = '* Enter what needs doing.'; b.querySelector('#tkTitle').focus(); return false; }
          const t = { id: uid('k'), target: pickTarget(b, 'tkOn'), title, notes: b.querySelector('#tkNotes').value.trim(), who: b.querySelector('#tkWho').value, by: ME, due: b.querySelector('#tkDue').value || null, status: 'Not started' };
          S.wf.tasks.push(t); rerender(); KS.toast(`Task added for ${t.who}.`);
        },
      });
    }

    function taskReassign(t) {
      const people = KSO.PEOPLE.map((p) => p.name).filter((n) => n !== t.who);
      KS.dialog({
        title: 'Reassign task', confirm: 'Reassign',
        body: `<p class="text-body-sm text-light-on-surface-variant mb-md">${esc(t.title)}. Now with ${esc(t.who)}.</p>${KS.selectField('tkTo', 'Reassign to', people, people[0])}`,
        onConfirm: (b) => { t.who = b.querySelector('#tkTo').value; rerender(); KS.toast(`Task reassigned to ${t.who}.`); },
      });
    }

    function goTo(id) { ctx.goItem(id); }

    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-wf]'); if (!b || S.panel !== 'workflow') return;
      const a = b.dataset.wf, f = b.dataset.id ? byId(b.dataset.id) : null, t = b.dataset.id ? taskById(b.dataset.id) : null;
      if (a === 'start') startDialog();
      else if (a === 'task-new') taskDialog();
      else if (a === 'go') goTo(b.dataset.id);
      else if (a === 'doc') ctx.goDocument();
      else if (a === 'finished') { S.wf.showDone = !S.wf.showDone; ctx.renderPanel(); }
      else if (a === 'history' && f) { if (S.wf.open.has(f.id)) S.wf.open.delete(f.id); else S.wf.open.add(f.id); ctx.renderPanel(); }
      else if (a === 'complete' && f) completeDialog(f);
      else if (a === 'reassign' && f) reassignDialog(f);
      else if (a === 'cancel' && f) cancelDialog(f);
      else if (a === 'remind' && f) { f.history.push(ev(`Reminder sent to ${assigneeName(f.assignee)}`, ME, stamp())); KS.toast(`Reminder sent to ${assigneeName(f.assignee)}.`); ctx.renderPanel(); }
      else if (a === 'task-done' && t) {
        t.status = 'Done'; t.doneBy = ME; t.doneWhen = stamp(); if (t.mw && KS.myWork.resolve) KS.myWork.resolve(t.mw);
        rerender(); KS.toast(`Done: ${t.title}`, { action: { label: 'Undo', onClick: () => { t.status = 'Not started'; if (t.mw && KS.myWork.unresolve) KS.myWork.unresolve(t.mw); rerender(); } } });
      }
      else if (a === 'task-remind' && t) KS.toast(`Reminder sent to ${t.who}.`);
      else if (a === 'task-reassign' && t) taskReassign(t);
    });

    return { panelBody, count, running, openTasks };
  }

  g.KSEditorWorkflow = { create, FLOWS, STEP_TYPE };
})(window);
