/* Keystone prototype – shared shell, components and helpers (vanilla JS). */
(function () {
  'use strict';

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KS = (window.KS = { esc });
  /* IME: ignore Enter while composing (Modern Web Guidance) */
  KS.isComposing = (e) => !!(e && (e.isComposing || e.keyCode === 229));

  /* ---------- Data helpers ---------- */
  KS.owners = [
    { name: 'Jennifer Park', initials: 'JP', cls: 'bg-light-success text-light-on-success' },
    { name: 'Sarah Chen', initials: 'SC', cls: 'bg-light-on-surface-variant text-light-on-primary' },
    { name: 'Michael Torres', initials: 'MT', cls: 'bg-brand-teal text-light-on-primary' },
    { name: 'Priya Nair', initials: 'PN', cls: 'bg-accent-purple text-light-on-primary' },
  ];
  KS.avatar = (name, size = 'w-6 h-6') => {
    const o = KS.owners.find((x) => x.name === name) || { initials: '?', cls: 'bg-light-surface-subtle text-light-on-surface' };
    return `<span title="${esc(name)}" class="${size} rounded-full ${o.cls} flex items-center justify-center text-label-sm shrink-0">${o.initials}</span>`;
  };
  KS.icon = (name, size = 18, extra = '') =>
    `<span class="material-symbols-outlined ${extra}" style="font-size:${size}px" aria-hidden="true">${name}</span>`;

  /* One chip palette for the whole product */
  const CHIP = {
    success: 'bg-light-success-container text-light-on-success-container',
    warning: 'bg-light-warning-container text-light-on-warning-container',
    info: 'bg-light-info-container text-light-on-info-container',
    error: 'bg-light-error-container text-light-on-error-container',
    purple: 'bg-[#F0E4FD] text-[#5B1E96]',
    paused: 'bg-[#E3EAF0] text-[#3F5361]',
    neutral: 'bg-light-surface-subtle border border-light-outline-subtle text-light-on-surface-variant',
    outline: 'border border-light-outline text-light-on-surface-variant',
  };
  KS.chip = (label, kind = 'neutral') =>
    `<span class="inline-flex items-center px-sm py-xs rounded-sm text-label-sm whitespace-nowrap ${CHIP[kind]}">${esc(label)}</span>`;
  const VERIF = { Verified: 'success', Unverified: 'warning', Paused: 'paused', Deactivated: 'neutral', 'Not set': 'outline' };
  const PKG = { Published: 'purple', Ready: 'success', 'In progress': 'info', Draft: 'neutral' };
  const RISK = { 'At risk': 'warning', Overdue: 'error', Blocked: 'error' };
  KS.verifChip = (v) => KS.chip(v, VERIF[v] || 'neutral');
  KS.pkgChip = (v) => KS.chip(v, PKG[v] || 'neutral');
  KS.riskChip = (v) => KS.chip(v, RISK[v] || 'warning');
  KS.VERIF_COLORS = { Verified: '#2A7D2A', Unverified: '#F3AD2E', Paused: '#546E7A', Deactivated: '#9E9E9E', 'Not set': '#D1D1D1' };

  KS.donut = (parts, label, size = 'w-14 h-14') => {
    const C = 2 * Math.PI * 14;
    const total = parts.reduce((a, p) => a + p.n, 0) || 1;
    let off = 0;
    const arcs = parts
      .filter((p) => p.n)
      .map((p) => {
        const len = (p.n / total) * C;
        const el = `<circle cx="18" cy="18" r="14" fill="none" stroke="${p.color}" stroke-width="4" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 18 18)"></circle>`;
        off += len;
        return el;
      })
      .join('');
    return `<svg viewBox="0 0 36 36" class="${size} shrink-0" role="img" aria-label="${esc(label)}"><circle cx="18" cy="18" r="14" fill="none" stroke="#E0E0E0" stroke-width="4"></circle>${arcs}</svg>`;
  };

  /* ---------- Toast ---------- */
  KS.toast = (msg, opts = {}) => {
    let host = document.getElementById('toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'toast-host';
      host.className = 'fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-sm pointer-events-none';
      document.body.appendChild(host);
    }
    const t = document.createElement('div');
    t.setAttribute('role', 'status');
    t.className = 'pointer-events-auto flex items-center gap-lg rounded-md bg-light-on-surface text-light-surface px-lg py-sm text-body-sm shadow-lg';
    t.innerHTML = `<span>${esc(msg)}</span>`;
    if (opts.action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'font-semibold text-[#B2C5FF] hover:underline';
      b.textContent = opts.action.label;
      b.addEventListener('click', () => { t.remove(); opts.action.onClick(); });
      t.appendChild(b);
    }
    host.appendChild(t);
    while (host.children.length > 3) host.firstElementChild.remove();
    setTimeout(() => t.remove(), opts.duration || 4500);
  };

  /* ---------- Dialog (native <dialog>, Modern Web Guidance) ---------- */
  if (!document.getElementById('ksDialogStyle')) {
    const st = document.createElement('style');
    st.id = 'ksDialogStyle';
    st.textContent = `
      dialog.ks-dialog {
        width: min(100% - 2rem, var(--ks-dlg-w, 28rem));
        max-height: min(90vh, 100%);
        margin: auto;
        padding: 0;
        border: 1px solid #D1D1D1;
        border-radius: 8px;
        background: #fff;
        color: #32373F;
        box-shadow: 0 20px 40px rgba(0,0,0,.18);
      }
      dialog.ks-dialog:modal { overscroll-behavior: contain; }
      dialog.ks-dialog::backdrop {
        background: rgba(0,0,0,.4);
        overflow: hidden;
        overscroll-behavior: contain;
      }
      html[data-theme="dark"] dialog.ks-dialog {
        background: #1C202B; color: #F0F3F8; border-color: #3A4359;
      }
      html[data-theme="dark"] dialog.ks-dialog::backdrop { background: rgba(0,0,0,.65); }
    `;
    document.head.appendChild(st);
  }
  KS.dialog = ({ title, body, confirm = 'Apply', cancel = 'Cancel', danger = false, size = 'max-w-md', onConfirm, onClose }) => {
    const id = 'dlg' + Math.random().toString(36).slice(2, 7);
    const width = ({ 'max-w-sm': '24rem', 'max-w-md': '28rem', 'max-w-lg': '32rem', 'max-w-xl': '36rem', 'max-w-2xl': '42rem', 'max-w-3xl': '48rem', 'max-w-4xl': '56rem', 'max-w-5xl': '64rem', 'max-w-6xl': '72rem', 'max-w-7xl': '80rem' })[size] || '28rem';
    const dlg = document.createElement('dialog');
    dlg.className = 'ks-dialog flex flex-col';
    dlg.style.setProperty('--ks-dlg-w', width);
    dlg.setAttribute('aria-labelledby', id);
    dlg.setAttribute('closedby', 'any'); /* progressive enhancement: light-dismiss when supported */
    dlg.innerHTML = `
      <div class="px-lg py-md border-b border-light-outline-subtle flex items-center justify-between shrink-0">
        <h2 id="${id}" class="text-title-md text-light-on-surface">${esc(title)}</h2>
        <button type="button" data-close aria-label="Close dialog" class="w-7 h-7 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle">${KS.icon('close')}</button>
      </div>
      <div class="px-lg py-md text-body-md text-light-on-surface flex-1 min-h-0 overflow-y-auto">${body}</div>
      <div class="px-lg py-md border-t border-light-outline-subtle flex justify-end gap-sm shrink-0">
        <button type="button" data-close ${danger ? 'autofocus' : ''} class="px-lg py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface hover:bg-light-surface-subtle">${esc(confirm === null ? 'Close' : cancel)}</button>
        ${confirm === null ? '' : `<button type="button" data-confirm ${danger ? '' : 'autofocus'} class="px-lg py-xs rounded-sm text-label-md text-light-on-primary ${danger ? 'bg-light-error hover:opacity-90' : 'bg-light-primary hover:bg-light-primary-hover'}">${esc(confirm)}</button>`}
      </div>`;
    const close = () => { if (dlg.open) dlg.close(); };
    dlg.addEventListener('close', () => { dlg.remove(); if (onClose) onClose(); });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) return close(); /* backdrop / light dismiss fallback */
      if (e.target.closest('[data-close]')) close();
    });
    const cBtn = dlg.querySelector('[data-confirm]');
    if (cBtn) {
      cBtn.addEventListener('click', () => {
        if (onConfirm && onConfirm(dlg) === false) return;
        close();
      });
    }
    const firstField = dlg.querySelector('select, input, textarea');
    if (firstField && !danger) {
      dlg.querySelectorAll('[autofocus]').forEach((el) => el.removeAttribute('autofocus'));
      firstField.setAttribute('autofocus', '');
    }
    document.body.appendChild(dlg);
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else { dlg.setAttribute('open', ''); } /* extremely old engines only */
    return dlg;
  };
  KS.selectField = (id, label, options, value) => `
    <label for="${id}" class="block text-label-md text-light-on-surface-variant mb-xs">${esc(label)}</label>
    <select id="${id}" class="w-full rounded-sm border border-light-outline bg-light-surface px-md py-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-0">
      ${options.map((o) => `<option value="${esc(o)}" ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}
    </select>`;

  /* ---------- States: per-package selection, due dates and reminders ---------- */
  KS.TODAY = '2026-12-03';
  KS.STATES = [
    { id: 'in-process', label: 'In process', icon: 'schedule' },
    { id: 'process-complete', label: 'Process complete', icon: 'check_circle' },
    { id: 'transmit-ready', label: 'Transmit ready', icon: 'send' },
    { id: 'transmit-success', label: 'Transmit success', icon: 'task_alt' },
    { id: 'transmit-failed', label: 'Transmit failed', icon: 'error_outline' },
    { id: 'verified', label: 'Verified', icon: 'verified_user' },
    { id: 'update-in-progress', label: 'Update in progress', icon: 'edit_note' },
    { id: 'review-pending', label: 'Review pending', icon: 'pending_actions' },
    { id: 'verification-in-progress', label: 'Verification in progress', icon: 'fact_check' },
    { id: 'review-in-progress', label: 'Review in progress', icon: 'rate_review' },
  ];
  KS.state = (id) => KS.STATES.find((s) => s.id === id);
  KS.REMINDERS = [['none', 'No reminder', null], ['due', 'On the due date', 0], ['1d', '1 day before', 1], ['3d', '3 days before', 3], ['7d', '1 week before', 7]];
  KS.NOTIFY = [['owners', 'Document owners'], ['creator', 'Package creator'], ['both', 'Owners and creator']];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  KS.fmtDate = (iso, short) => { if (!iso) return ''; const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]}${short ? '' : ' ' + y}`; };
  KS.addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return t.toISOString().slice(0, 10); };
  KS.reminderDate = (due, rem) => { const r = KS.REMINDERS.find((x) => x[0] === rem); return due && r && r[2] !== null ? KS.addDays(due, -r[2]) : ''; };
  KS.dueStatus = (due) => (!due ? '' : due < KS.TODAY ? 'overdue' : due === KS.TODAY ? 'today' : '');
  const blank = (id, on) => ({ id, on, due: '', reminder: 'none', notify: 'owners' });
  /* New packages start with the five core states and no dates */
  KS.defaultStates = () => KS.STATES.map((s, i) => blank(s.id, i < 5));
  /* The Q2 roll starts with every state, dated in a typical lifecycle */
  KS.rollStates = () => {
    const dates = ['2026-12-07', '2026-12-11', '2026-12-14', '2026-12-16', '2026-12-16', '2026-12-18', '2026-12-21', '2026-12-23', '2027-01-05', '2027-01-09'];
    const rem = ['1d', '3d', '3d', 'none', 'due', 'none', '7d', '3d', '1d', 'none'];
    return KS.STATES.map((s, i) => ({ id: s.id, on: true, due: dates[i], reminder: rem[i], notify: i % 3 === 0 ? 'both' : 'owners' }));
  };
  /* Dated states first (earliest due date first), then undated states in their default order */
  KS.orderStates = (cfg) =>
    cfg.map((c, i) => ({ ...c, idx: i })).filter((c) => c.on)
      .sort((a, b) => (a.due || '9999-99-99').localeCompare(b.due || '9999-99-99') || a.idx - b.idx);
  KS.stateSummary = (cfg) => {
    const o = KS.orderStates(cfg);
    const next = o.find((s) => s.due && s.due >= KS.TODAY);
    const nextTxt = next ? `Next due: ${KS.state(next.id).label}, ${KS.fmtDate(next.due, true)}` : (o.some((s) => s.due) ? 'No upcoming due dates' : 'No due dates set');
    return `<div class="flex flex-wrap items-center justify-between gap-sm">
      <p class="text-body-sm text-light-on-surface-variant"><strong class="font-semibold text-light-on-surface">${o.length} ${o.length === 1 ? 'state' : 'states'} in use</strong> · ordered by due date · ${esc(nextTxt)}</p>
      <button type="button" data-rules class="inline-flex items-center gap-xs text-label-md text-light-primary hover:underline">${KS.icon('rule', 16)}Edit state rules</button></div>`;
  };

  KS.stateRulesDialog = ({ cfg, counts = {}, onSave }) => {
    const rowHtml = (c) => {
      const s = KS.state(c.id), n = counts[c.id] || 0;
      return `<tr data-state="${c.id}" class="border-b border-light-outline-subtle last:border-b-0">
        <td class="p-md"><input type="checkbox" data-on ${c.on ? 'checked' : ''} aria-label="Use ${esc(s.label)} in this package" class="rounded-sm border-light-outline text-light-primary focus:ring-light-primary"></td>
        <td class="p-md"><span class="flex items-center gap-sm whitespace-nowrap">${KS.icon(s.icon, 18, 'text-light-on-surface-variant')}<span class="text-body-md">${esc(s.label)}</span>${n ? KS.chip(`${n} ${n === 1 ? 'item' : 'items'}`, 'neutral') : ''}</span></td>
        <td class="p-md"><input type="date" data-due value="${c.due}" aria-label="Due date for ${esc(s.label)}" class="rounded-sm border border-light-outline bg-light-surface px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0 disabled:bg-light-surface-subtle disabled:text-light-on-surface-disabled">
          <span data-dstatus class="block text-label-sm mt-xs"></span></td>
        <td class="p-md"><select data-rem aria-label="Reminder for ${esc(s.label)}" class="rounded-sm border border-light-outline bg-light-surface px-sm py-xs pr-8 text-body-sm focus:border-light-primary focus:ring-0 disabled:bg-light-surface-subtle disabled:text-light-on-surface-disabled">
          ${KS.REMINDERS.map(([v, l]) => `<option value="${v}" ${c.reminder === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <span data-remdate class="block text-label-sm text-light-on-surface-muted mt-xs"></span></td>
        <td class="p-md"><select data-notify aria-label="Notify for ${esc(s.label)}" class="rounded-sm border border-light-outline bg-light-surface px-sm py-xs pr-8 text-body-sm focus:border-light-primary focus:ring-0 disabled:bg-light-surface-subtle disabled:text-light-on-surface-disabled">
          ${KS.NOTIFY.map(([v, l]) => `<option value="${v}" ${c.notify === v ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
        <td class="p-md text-center tabular-nums text-body-md" data-order>—</td></tr>`;
    };
    const body = `<div class="flex flex-col gap-md">
      <p class="text-body-sm text-light-on-surface-variant">Choose the states this package uses, then set a due date and reminder for each. <strong class="text-light-on-surface">Due dates decide the order</strong> states appear on the Process control board; states without a date follow the dated ones.</p>
      <div class="flex items-center justify-end gap-md"><button type="button" data-sr-all class="text-label-md text-light-primary hover:underline">Select all</button>
        <button type="button" data-sr-none class="text-label-md text-light-primary hover:underline">Clear all</button>
        <button type="button" data-sr-cleardates class="text-label-md text-light-primary hover:underline">Clear dates</button></div>
      <div class="overflow-x-auto border border-light-outline-subtle rounded-sm"><table class="w-full text-left">
        <thead><tr class="border-b border-light-outline-subtle bg-light-surface-subtle text-label-md text-light-on-surface-variant">
          <th class="p-md w-10"><span class="sr-only">Use</span></th><th class="p-md">State</th><th class="p-md">Due date</th><th class="p-md">Reminder</th><th class="p-md">Notify</th><th class="p-md text-center">Order</th></tr></thead>
        <tbody>${cfg.map(rowHtml).join('')}</tbody></table></div>
      <p data-sr-preview class="text-body-sm text-light-on-surface-variant" aria-live="polite"></p>
      <p data-sr-warn class="hidden rounded-sm px-md py-sm text-body-sm" role="status"></p></div>`;
    const read = (box) => [...box.querySelectorAll('tr[data-state]')].map((tr) => ({ id: tr.dataset.state, on: tr.querySelector('[data-on]').checked,
      due: tr.querySelector('[data-due]').value, reminder: tr.querySelector('[data-rem]').value, notify: tr.querySelector('[data-notify]').value }));
    const box = KS.dialog({ title: 'State rules', size: 'max-w-4xl', confirm: 'Apply state rules', body,
      onConfirm: (b) => { const rows = read(b); if (!rows.some((r) => r.on)) { KS.toast('Select at least one state'); return false; } onSave(rows); } });
    const refresh = () => {
      const rows = read(box), order = KS.orderStates(rows);
      box.querySelectorAll('tr[data-state]').forEach((tr, i) => {
        const r = rows[i], pos = order.findIndex((o) => o.id === r.id);
        ['[data-due]', '[data-rem]', '[data-notify]'].forEach((s) => (tr.querySelector(s).disabled = !r.on));
        tr.classList.toggle('opacity-60', !r.on);
        tr.querySelector('[data-order]').textContent = r.on ? pos + 1 : '—';
        const ds = r.on ? KS.dueStatus(r.due) : '', el = tr.querySelector('[data-dstatus]');
        el.textContent = ds === 'overdue' ? 'Overdue' : ds === 'today' ? 'Due today' : '';
        el.className = `block text-label-sm mt-xs ${ds === 'overdue' ? 'text-light-error' : 'text-light-on-warning-container'}`;
        const rd = r.on ? KS.reminderDate(r.due, r.reminder) : '';
        tr.querySelector('[data-remdate]').textContent = rd ? `Reminds on ${KS.fmtDate(rd)}` : (r.on && r.reminder !== 'none' && !r.due ? 'Set a due date first' : '');
      });
      box.querySelector('[data-sr-preview]').innerHTML = order.length
        ? `<strong class="text-light-on-surface">Board order:</strong> ${order.map((o) => esc(KS.state(o.id).label)).join(' → ')}` : '';
      const moved = rows.filter((r) => !r.on).reduce((a, r) => a + (counts[r.id] || 0), 0), w = box.querySelector('[data-sr-warn]');
      if (!order.length) { w.className = 'rounded-sm px-md py-sm text-body-sm bg-light-error-container text-light-on-error-container'; w.textContent = 'Select at least one state.'; }
      else if (moved) { w.className = 'rounded-sm px-md py-sm text-body-sm bg-light-warning-container text-light-on-warning-container'; w.textContent = `${moved} ${moved === 1 ? 'item is' : 'items are'} in states you’ve turned off. ${moved === 1 ? 'It' : 'They'} will move to “${KS.state(order[0].id).label}”.`; }
      else w.className = 'hidden';
    };
    box.addEventListener('input', refresh);
    box.addEventListener('change', refresh);
    box.addEventListener('click', (e) => {
      if (e.target.closest('[data-sr-all]')) box.querySelectorAll('[data-on]').forEach((c) => (c.checked = true));
      else if (e.target.closest('[data-sr-none]')) box.querySelectorAll('[data-on]').forEach((c) => (c.checked = false));
      else if (e.target.closest('[data-sr-cleardates]')) box.querySelectorAll('[data-due]').forEach((c) => (c.value = ''));
      else return;
      refresh();
    });
    refresh();
  };

  /* ---------- Tags: package catalogue, applied per item ---------- */
  KS.tagsDialog = ({ catalog = [], items = [], selectedIds = [], onSave }) => {
    const sel = new Set(selectedIds);
    const selected = items.filter((i) => sel.has(i.id));
    const assign = new Map(items.map((i) => [i.id, new Set(i.tags || [])]));
    let tags = [...new Set([...(catalog || []), ...items.flatMap((i) => i.tags || [])])].sort((a, b) => a.localeCompare(b));
    const count = (t) => [...assign.values()].filter((s) => s.has(t)).length;
    const stateOf = (t) => {
      if (!selected.length) return 'na';
      const n = selected.filter((i) => assign.get(i.id).has(t)).length;
      return n === 0 ? 'off' : n === selected.length ? 'on' : 'mixed';
    };
    const row = (t) => {
      const n = count(t);
      const box = selected.length
        ? `<input type="checkbox" data-tag-on="${esc(t)}" ${stateOf(t) === 'on' ? 'checked' : ''} aria-label="Apply ${esc(t)} to the selected ${selected.length === 1 ? 'item' : 'items'}" class="rounded-sm border-light-outline text-light-primary focus:ring-light-primary">`
        : '';
      return `<li class="flex items-center gap-md px-md py-sm border-b border-light-outline-subtle last:border-b-0">
        ${box}<span class="flex-1 min-w-0 flex items-center gap-sm">${KS.chip(t, 'neutral')}<span class="text-body-sm text-light-on-surface-muted tabular-nums">${n} ${n === 1 ? 'item' : 'items'}</span></span>
        <button type="button" data-tag-remove="${esc(t)}" aria-label="Remove ${esc(t)} from this package" class="p-xs rounded-sm text-light-on-surface-variant hover:bg-light-surface-subtle">${KS.icon('close', 16)}</button></li>`;
    };
    const body = `<div class="flex flex-col gap-md">
      <p data-tag-note class="text-body-sm text-light-on-surface-variant"></p>
      <ul data-taglist class="border border-light-outline-subtle rounded-sm max-h-72 overflow-y-auto" aria-label="Tags on this package"></ul>
      <div class="flex items-center gap-sm">
        <input data-tag-input type="text" aria-label="New tag" placeholder="New tag, e.g. Q3 refresh" class="flex-1 rounded-sm border border-light-outline bg-light-surface px-md py-sm text-body-md focus:border-light-primary focus:ring-0">
        <button type="button" data-tag-add class="px-md py-sm rounded-sm border border-light-outline-subtle text-label-md text-light-primary hover:bg-light-primary-container">Add tag</button>
      </div>
      <p data-tag-err class="hidden text-body-sm text-light-error" role="status"></p></div>`;
    const box = KS.dialog({ title: 'Tags', size: 'max-w-lg', confirm: 'Apply tags', body,
      onConfirm: () => onSave({ catalog: tags.slice(), assignments: Object.fromEntries([...assign].map(([id, set]) => [id, [...set]])) }) });
    const paint = () => {
      const list = box.querySelector('[data-taglist]');
      list.innerHTML = tags.length ? tags.map(row).join('') : '<li class="px-md py-lg text-body-sm text-light-on-surface-variant">No tags on this package yet. Add one below.</li>';
      list.querySelectorAll('[data-tag-on]').forEach((c) => { c.indeterminate = stateOf(c.dataset.tagOn) === 'mixed'; });
      box.querySelector('[data-tag-note]').textContent = selected.length
        ? `Applying to ${selected.length} selected ${selected.length === 1 ? 'item' : 'items'}. A tick adds the tag to every selected item, and clearing it removes the tag from them. A dash means only some of the selection has that tag.`
        : 'No items selected. Add or remove tags for this package, then select items when you want to apply them.';
    };
    const err = (msg) => { const e = box.querySelector('[data-tag-err]'); e.textContent = msg; e.classList.toggle('hidden', !msg); };
    const add = () => {
      const input = box.querySelector('[data-tag-input]');
      const name = input.value.trim().replace(/\s+/g, ' ');
      if (!name) { err('Enter a tag name.'); input.focus(); return; }
      if (tags.some((t) => t.toLowerCase() === name.toLowerCase())) { err(`“${name}” is already a tag.`); input.focus(); return; }
      tags.push(name);
      selected.forEach((i) => assign.get(i.id).add(name));
      input.value = '';
      err('');
      paint();
      input.focus();
    };
    box.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-tag-remove]');
      if (rm) { const t = rm.dataset.tagRemove; tags = tags.filter((x) => x !== t); assign.forEach((set) => set.delete(t)); err(''); paint(); }
      else if (e.target.closest('[data-tag-add]')) add();
    });
    box.addEventListener('change', (e) => {
      const c = e.target.closest('[data-tag-on]');
      if (!c) return;
      selected.forEach((i) => { const set = assign.get(i.id); c.checked ? set.add(c.dataset.tagOn) : set.delete(c.dataset.tagOn); });
      paint();
    });
    box.querySelector('[data-tag-input]').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !KS.isComposing(e)) { e.preventDefault(); add(); } });
    paint();
  };

  /* ---------- Package actions inspector (identical on both pages) ---------- */
  KS.ACTIONS = {
    add: ['Add items', 'add'],
    remove: ['Remove selected', 'remove_circle_outline'],
    owners: ['Update owners', 'manage_accounts'],
    workflow: ['Run workflow', 'account_tree'],
    verify: ['Run verifications', 'fact_check'],
    batch: ['Run batch', 'playlist_play'],
    report: ['Package report (PDF)', 'picture_as_pdf'],
    rules: ['State rules', 'rule'],
    tags: ['Tags', 'sell'],
  };
  KS.GROUPS = [
    ['Items', ['add', 'remove']],
    ['Ownership', ['owners']],
    ['Process', ['workflow', 'verify', 'batch']],
    ['Reporting', ['report']],
    ['Package', ['rules', 'tags']],
  ];
  const open = { wf: false, tpl: false };
  /* The inspector shows one panel at a time: Package actions, AI assistant or Properties. The last two are in package-ai.js. */
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  KS._panel = 'actions';
  const PANELS = { actions: ['w-72', 'Package actions'], ai: ['w-[420px]', 'AI assistant'], props: ['w-80', 'Properties'] };
  KS.renderInspector = (cfg, focusSel) => {
    KS._cfg = cfg = cfg || KS._cfg;
    const el = document.getElementById('inspector');
    if (!el) return;
    const p = KS._panel, scroller = el.querySelector('[data-iscroll]'), top = scroller ? scroller.scrollTop : 0, same = el.dataset.panel === p;
    el.className = `${el.classList.contains('hidden') ? 'hidden ' : ''}${PANELS[p][0]} bg-light-surface border-l border-light-outline-subtle flex flex-col shrink-0 sticky top-0 self-start h-[calc(100vh-56px)]`;
    el.dataset.panel = p; el.setAttribute('aria-label', PANELS[p][1]);
    const done = () => {
      const sc = el.querySelector('[data-iscroll]'); if (sc && same) sc.scrollTop = top;
      if (focusSel) { const f = el.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
      KS.paintRail();
    };
    if (p !== 'actions' && window.KSPackageAI) { el.innerHTML = p === 'ai' ? window.KSPackageAI.aiPanel(cfg.ai) : window.KSPackageAI.propsPanel(cfg.props); return done(); }
    const on = (id) => cfg.enabled[id] !== false;
    const btn = (id, label, icon, note = '', tip = '') => {
      const ok = on(id);
      const hint = !ok && cfg.hints && cfg.hints[id] ? cfg.hints[id] : tip;
      return `<button type="button" data-action="${esc(id)}" ${ok ? '' : 'disabled aria-disabled="true"'} ${hint ? `title="${esc(hint)}"` : ''}
        class="w-full px-sm py-sm rounded-sm flex items-center gap-md text-left transition-colors duration-state-change ${ok ? 'text-light-on-surface hover:bg-light-surface-subtle' : 'text-light-on-surface-disabled cursor-not-allowed'}">
        ${KS.icon(icon, 18, ok ? 'text-light-on-surface-variant' : '')}<span class="text-body-md flex-1 min-w-0">${esc(label)}</span>${note ? `<span class="shrink-0 text-body-sm text-light-on-surface-variant tabular-nums">${esc(note)}</span>` : ''}</button>`;
    };
    const groups = KS.GROUPS.map(
      ([name, ids]) => `<div class="px-sm py-xs border-b border-light-outline-subtle last:border-b-0">
        <p class="px-sm pt-xs text-label-sm text-light-on-surface-muted">${name}</p>
        ${ids.map((id) => btn(id, KS.ACTIONS[id][0], KS.ACTIONS[id][1])).join('')}</div>`
    ).join('');
    const section = (key, title, inner) => `<div class="border-t border-light-outline-subtle">
        <button type="button" data-toggle="${key}" aria-expanded="${open[key]}" class="w-full px-lg py-md flex items-center justify-between hover:bg-light-surface-subtle">
          <span class="text-title-sm text-light-on-surface">${title}</span>${KS.icon(open[key] ? 'expand_less' : 'expand_more', 16, 'text-light-on-surface-variant')}</button>
        ${open[key] ? `<div class="px-sm pb-sm">${inner}</div>` : ''}</div>`;
    const wf = btn('wf:analyse', 'Analyse workflow', 'account_tree', '', 'Inspect workflow steps and history for an item in this package');
    const tpl = [['tpl:analyse', 'Analyse verification', 'analytics'], ['tpl:compliance', 'Generate Compliance Certificate', 'workspace_premium']]
      .map(([id, l, i]) => btn(id, l, i)).join('');
    el.innerHTML = `
      <div class="px-lg py-md border-b border-light-outline-subtle flex items-center justify-between shrink-0">
        <div class="flex items-center gap-sm">
          <h2 class="text-title-sm text-light-on-surface">Package actions</h2>
          <span class="px-xs py-0.5 rounded-xs bg-light-surface-subtle border border-light-outline-subtle text-label-sm text-light-on-surface-variant">BASIC</span>
        </div>
        <button type="button" data-action="close" aria-label="Close package actions" class="w-7 h-7 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle">${KS.icon('close')}</button>
      </div>
      <div class="px-lg py-sm bg-light-surface-subtle border-b border-light-outline-subtle text-body-sm text-light-on-surface-variant shrink-0" aria-live="polite">${cfg.acting}</div>
      <div data-iscroll class="flex-1 min-h-0 overflow-y-auto">
      <nav aria-label="Package actions" class="border-b border-light-outline-subtle">${groups}</nav>
      ${section('wf', 'Workflow Insights', wf)}${section('tpl', 'Verification Insights', tpl)}</div>`;
    done();
  };
  /* Right icon rail expand/collapse & unified rail styling (shared across all screens) */
  KS.rightRailOpen = () => { try { return localStorage.getItem('ks.rail.open') === '1'; } catch (e) { return false; } };
  KS.toggleRightRail = () => { const next = !KS.rightRailOpen(); try { localStorage.setItem('ks.rail.open', next ? '1' : '0'); } catch (e) {} return next; };
  KS.railCls = (wide, extra = '') => `${wide ? 'w-60' : 'w-14'} bg-light-surface border-l border-light-outline-subtle flex flex-col items-stretch py-sm gap-1 shrink-0 ${extra}`;
  KS.railItemCls = (on, wide, extra = '') => `relative w-full h-10 shrink-0 rounded-none flex items-center ${wide ? 'px-[18px] justify-start gap-md' : 'justify-center'} ${on ? 'bg-light-primary-container text-light-primary font-medium' : 'text-light-on-surface hover:bg-light-surface-subtle font-normal'} transition-colors duration-state-change ${extra}`;
  KS.railToggleBtn = (open) => `<button type="button" data-rail-toggle title="${open ? 'Collapse menu' : 'Expand menu'}" aria-label="${open ? 'Collapse menu' : 'Expand menu'}" aria-expanded="${open}" class="${KS.railItemCls(false, open, 'mt-auto shrink-0')}">${KS.icon(open ? 'chevron_left' : 'chevron_right', 20)}${open ? '<span class="text-[15px] truncate">Collapse</span>' : ''}</button>`;
  (() => {
    const st = document.createElement('style');
    st.textContent = '#ksLeftNav .material-symbols-outlined, #ksRightRail .material-symbols-outlined, #evRail .material-symbols-outlined, #rail .material-symbols-outlined, #rvTabs .material-symbols-outlined, [data-rail-toggle] .material-symbols-outlined, [data-ptab] .material-symbols-outlined { font-variation-settings: "FILL" 0, "wght" 300, "GRAD" 0, "opsz" 20; }';
    document.head.appendChild(st);
  })();

  /* The rail icons. The icon of the panel on show folds the inspector away; another icon swaps the panel. */
  KS.paintRail = () => {
    const el = document.getElementById('inspector'), open = !!el && !el.classList.contains('hidden');
    const rail = document.getElementById('ksRightRail'), wide = KS.rightRailOpen();
    if (rail) {
      rail.className = KS.railCls(wide, 'sticky top-0 self-start h-[calc(100vh-56px)]');
    }
    document.querySelectorAll('[data-ipanel]').forEach((b) => {
      const on = open && b.dataset.ipanel === KS._panel;
      b.setAttribute('aria-pressed', String(on));
      b.className = KS.railItemCls(on, wide);
      const lbl = b.querySelector('[data-rail-label]'); if (lbl) lbl.classList.toggle('hidden', !wide);
    });
    const help = rail && rail.querySelector('[data-stub="Help"]');
    if (help) {
      help.className = KS.railItemCls(false, wide, 'mt-auto');
      const lbl = help.querySelector('[data-rail-label]'); if (lbl) lbl.classList.toggle('hidden', !wide);
    }
    const tog = rail && rail.querySelector('[data-rail-toggle]');
    if (tog) tog.outerHTML = KS.railToggleBtn(wide).replace('mt-auto ', '');
  };
  KS.setPanel = (name) => {
    const el = document.getElementById('inspector'); if (!el) return;
    if (!el.classList.contains('hidden') && KS._panel === name) el.classList.add('hidden');
    else { KS._panel = name; el.classList.remove('hidden'); KS.renderInspector(); }
    KS.paintRail();
  };
  KS.toggleInspector = () => {
    const el = document.getElementById('inspector'); if (!el) return;
    el.classList.toggle('hidden'); KS.paintRail();
  };

  /* ---------- Shared package header bar ---------- */
  KS.toolbarShell = (left, right) => `
    <div class="px-xl py-md bg-light-surface border-b border-light-outline-subtle flex flex-wrap items-center justify-between gap-md">
      <div class="flex flex-wrap items-center gap-md min-w-0">${left}</div>
      <div class="flex items-center gap-sm">${right}</div>
    </div>`;
  KS.iconBtn = (id, icon, label, disabled = false, hint = '') =>
    `<button type="button" id="${id}" aria-label="${esc(label)}" title="${esc(hint || label)}" ${disabled ? 'disabled' : ''}
      class="p-xs rounded-sm border border-light-outline-subtle ${disabled ? 'text-light-on-surface-disabled cursor-not-allowed' : 'text-light-on-surface-variant hover:bg-light-surface-subtle'}">${KS.icon(icon)}</button>`;
  KS.primaryBtn = (id, label, icon) =>
    `<button type="button" id="${id}" class="inline-flex items-center justify-center gap-xs px-lg py-xs rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover transition-colors duration-state-change">
      ${icon ? KS.icon(icon, 16) : ''}<span class="text-label-md">${esc(label)}</span></button>`;

  /* ---------- Keystone sign-in ----------
     Served by the prototype server on this computer (server/start.sh), every page needs a signed-in
     Keystone session and sends you to login.html the first time you open it. Signing in is optional:
     "Continue with sample data" there is remembered (ks.sample), and the header keeps a Sign in link.
     A shared copy on the web, or a file opened directly, shows the sample data instead. */
  const served = /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname);
  const sampleChosen = () => { try { return localStorage.getItem('ks.sample') === '1'; } catch (e) { return false; } };
  KS.session = { served, me: null, check: null, menu: false, sample: sampleChosen() };
  const curRole = () => { try { return localStorage.getItem('ks.verif.role') || 'admin'; } catch (e) { return 'admin'; } };
  const curTheme = () => { try { return localStorage.getItem('ks.theme') === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; } };
  KS.applyTheme = (mode) => {
    const m = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = m;
    document.documentElement.classList.toggle('dark', m === 'dark');
    try { localStorage.setItem('ks.theme', m); } catch (e) {}
  };
  (() => {
    const st = document.createElement('style');
    st.id = 'ksThemeStyle';
    st.textContent = `
      html[data-theme="light"] { color-scheme: light; accent-color: #3560C1; }
      html[data-theme="dark"] { color-scheme: dark; accent-color: #8AB4FF; scrollbar-color: #6B7690 #161922; }
      html[data-theme="dark"] body,
      html[data-theme="dark"] .bg-light-surface { background-color: #161922 !important; color: #E6E9F0 !important; }
      html[data-theme="dark"] .bg-light-surface-wave,
      html[data-theme="dark"] [class*="bg-light-surface-wave/"] { background-color: #0F1219 !important; }
      html[data-theme="dark"] .bg-light-surface-subtle,
      html[data-theme="dark"] [class*="bg-light-surface-subtle/"] { background-color: #1E2330 !important; }
      html[data-theme="dark"] .bg-light-surface-hover,
      html[data-theme="dark"] .hover\\:bg-light-surface-subtle:hover,
      html[data-theme="dark"] [class*="hover:bg-light-surface-subtle/"]:hover { background-color: #262C3D !important; }
      html[data-theme="dark"] .bg-white { background-color: #1C202B !important; }
      html[data-theme="dark"] .bg-light-outline-subtle { background-color: #2E364A !important; }
      html[data-theme="dark"] .bg-light-outline,
      html[data-theme="dark"] .bg-light-on-surface-disabled { background-color: #47526D !important; }
      html[data-theme="dark"] .bg-brand-teal { background-color: #007673 !important; color: #FFFFFF !important; }
      html[data-theme="dark"] .text-light-on-surface { color: #F0F3F8 !important; }
      html[data-theme="dark"] .text-light-on-surface-variant { color: #C0C8DA !important; }
      html[data-theme="dark"] .text-light-on-surface-muted { color: #9EA8BE !important; }
      html[data-theme="dark"] .border-light-outline-subtle { border-color: #2E364A !important; }
      html[data-theme="dark"] .border-light-outline,
      html[data-theme="dark"] .border-light-outline-input { border-color: #47526D !important; }
      html[data-theme="dark"] .border-light-primary { border-color: #8AB4FF !important; }
      html[data-theme="dark"] .bg-light-primary-container,
      html[data-theme="dark"] [class*="bg-light-primary-container/"],
      html[data-theme="dark"] [aria-pressed="true"][class*="aria-pressed:bg-light-primary-container"],
      html[data-theme="dark"] [class*="bg-[#E0F3FE]"],
      html[data-theme="dark"] [class*="bg-[#E8F1FD]"] { background-color: #1D3157 !important; color: #C7DCFF !important; }
      html[data-theme="dark"] .text-light-on-primary-container { color: #C7DCFF !important; }
      html[data-theme="dark"] .bg-light-info-container,
      html[data-theme="dark"] [class*="bg-light-info-container/"],
      html[data-theme="dark"] [class*="bg-[#E3EAF0]"] { background-color: #1A2F52 !important; color: #C7DCFF !important; }
      html[data-theme="dark"] .text-light-on-info-container { color: #C7DCFF !important; }
      html[data-theme="dark"] .text-light-primary,
      html[data-theme="dark"] [class*="text-[#2B579A]"],
      html[data-theme="dark"] [class*="text-[#1E4E8C]"],
      html[data-theme="dark"] [class*="text-[#3560C1]"] { color: #8AB4FF !important; }
      html[data-theme="dark"] [class*="bg-[#F0E4FD]"] { background-color: #2E1D47 !important; color: #E9D5FF !important; }
      html[data-theme="dark"] [class*="text-[#5B1E96]"],
      html[data-theme="dark"] [class*="text-[#7A3FB5]"],
      html[data-theme="dark"] [class*="text-[#6B21A8]"] { color: #D8B4FE !important; }
      html[data-theme="dark"] .text-light-success,
      html[data-theme="dark"] [class*="text-[#2A7D2A]"] { color: #5CE08A !important; }
      html[data-theme="dark"] .text-light-warning,
      html[data-theme="dark"] [class*="text-[#B45309]"] { color: #FCD34D !important; }
      html[data-theme="dark"] .text-light-error { color: #FF8585 !important; }
      html[data-theme="dark"] .bg-light-success-container,
      html[data-theme="dark"] [class*="bg-light-success-container/"] { background-color: #163322 !important; color: #86EFAC !important; }
      html[data-theme="dark"] .text-light-on-success-container { color: #86EFAC !important; }
      html[data-theme="dark"] .bg-light-warning-container,
      html[data-theme="dark"] [class*="bg-light-warning-container/"] { background-color: #3B2B10 !important; color: #FDE68A !important; }
      html[data-theme="dark"] .text-light-on-warning-container { color: #FDE68A !important; }
      html[data-theme="dark"] .bg-light-error-container,
      html[data-theme="dark"] [class*="bg-light-error-container/"] { background-color: #3F161B !important; color: #FECACA !important; }
      html[data-theme="dark"] .text-light-on-error-container { color: #FECACA !important; }
      html[data-theme="dark"] img[src*="keystone-light.svg"] { filter: brightness(0) invert(1); }
      html[data-theme="dark"] input, html[data-theme="dark"] select, html[data-theme="dark"] textarea {
        background-color: #1E2330 !important; color: #F0F3F8 !important; border-color: #47526D !important;
      }
      html[data-theme="dark"] ::placeholder { color: #9EA8BE !important; opacity: 1; }
      html[data-theme="dark"] .ks-split-btn { background-color: #1E2330 !important; color: #C0C8DA !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-split-btn:hover { background-color: #262C3D !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-doc-title { background-color: #1C2333 !important; border-color: #3A4359 !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-doc-title.sel { background-color: #1D3157 !important; border-color: #8AB4FF !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .doc-badge { background-color: #1D3157 !important; color: #C7DCFF !important; }
      html[data-theme="dark"] .ks-toc,
      html[data-theme="dark"] .ks-sheet,
      html[data-theme="dark"] .ks-dvb,
      html[data-theme="dark"] .ks-box { background-color: #1E2330 !important; color: #F0F3F8 !important; border-color: #3A4359 !important; }
      html[data-theme="dark"] .ks-sheet-bar,
      html[data-theme="dark"] .ks-sheet-tabs,
      html[data-theme="dark"] .ks-dvb-head { background-color: #252C3D !important; color: #E6E9F0 !important; border-color: #3A4359 !important; }
      html[data-theme="dark"] .ks-sheet-bar .fx { background-color: #161922 !important; color: #E6E9F0 !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-sheet-bar .fx i { color: #86EFAC !important; }
      html[data-theme="dark"] .ks-sheet-grid > div { border-color: #3A4359 !important; }
      html[data-theme="dark"] .ks-sheet-grid .h { background-color: #252C3D !important; color: #C0C8DA !important; }
      html[data-theme="dark"] .ks-sheet-grid .c.top { background-color: #232938 !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-sheet-grid .c.on { background-color: #163322 !important; outline-color: #5CE08A !important; }
      html[data-theme="dark"] .ks-sheet-tabs button { background-color: #1E2330 !important; color: #C0C8DA !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-sheet-tabs button.on { background-color: #161922 !important; color: #86EFAC !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-toc li .n,
      html[data-theme="dark"] .ks-toc a { color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-toc-empty { color: #9EA8BE !important; }
      html[data-theme="dark"] .ks-box-num { color: #5CE0C8 !important; }
      html[data-theme="dark"] .ks-snode small button { color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-snode small button:hover { background-color: #1D3157 !important; }
      html[data-theme="dark"] .ks-page { background-color: #1C202B !important; color: #F0F3F8 !important; border-color: #2E364A !important; }
      html[data-theme="dark"] .ks-page a,
      html[data-theme="dark"] #msgRichBody a { color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-page caption,
      html[data-theme="dark"] .ks-page figcaption { color: #C0C8DA !important; }
      html[data-theme="dark"] .ks-page th { background-color: #232938 !important; color: #F0F3F8 !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-page td { background-color: #1C202B !important; color: #F0F3F8 !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-page [style*="background:#fff"],
      html[data-theme="dark"] .ks-page [style*="background: #fff"],
      html[data-theme="dark"] .ks-page [style*="background:#f"],
      html[data-theme="dark"] .ks-page [style*="background: #f"],
      html[data-theme="dark"] .ks-page [style*="background-color: rgb(255"],
      html[data-theme="dark"] .ks-page [style*="background-color:#fff"] { background-color: #1E2330 !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-snode { color: #F0F3F8 !important; border-bottom-color: #47526D !important; }
      html[data-theme="dark"] .ks-snode[data-level="1"] { border-bottom-color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-snode .n { color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-snode small { color: #9EA8BE !important; }
      html[data-theme="dark"] .ks-nav-active { background-color: #1D3157 !important; color: #F0F3F8 !important; box-shadow: inset 3px 0 0 #8AB4FF !important; }
      html[data-theme="dark"] .ks-sec > .ks-body { border-color: #2E364A !important; }
      html[data-theme="dark"] .ks-sec:not(.editing):hover > .ks-body { border-color: #47526D !important; }
      html[data-theme="dark"] .ks-sec.sel:not(.editing) > .ks-body { background-color: #22293A !important; border-color: #5C8DF6 !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-sec.lockedother > .ks-body,
      html[data-theme="dark"] .ks-sec.lockedother.sel > .ks-body,
      html[data-theme="dark"] .ks-sec.gblocked > .ks-body,
      html[data-theme="dark"] .ks-sec.gblocked.sel > .ks-body { background-color: #1E2430 !important; border-color: #4A5568 !important; color: #D8DFEC !important; }
      html[data-theme="dark"] .ks-sec > .ks-strip { background-color: #252B3B !important; color: #E6E9F0 !important; border-color: #47526D !important; }
      html[data-theme="dark"] .ks-sec.shared > .ks-strip { background-color: #1D3157 !important; color: #C7DCFF !important; border-color: #3B66B8 !important; }
      html[data-theme="dark"] .ks-sec.editing > .ks-strip { background-color: #3B2B10 !important; color: #FDE68A !important; border-color: #D99B26 !important; }
      html[data-theme="dark"] .ks-sec.editing > .ks-body { background-color: #1F2433 !important; border-color: #D99B26 !important; box-shadow: 0 0 0 3px rgba(217,155,38,.28) !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-sec.proposed > .ks-strip { background-color: #2E1D47 !important; color: #E9D5FF !important; border-color: #7C3AED !important; }
      html[data-theme="dark"] .ks-sec-add,
      html[data-theme="dark"] .ks-add-btn { color: #8AB4FF !important; border-color: #47526D !important; }
      html[data-theme="dark"] #canvas.spot { background-color: #0B0D13 !important; }
      html[data-theme="dark"] .ks-page.spot { background-color: #141720 !important; }
      html[data-theme="dark"] .ks-page.spot .ks-sec.editing { background-color: #1F2433 !important; box-shadow: 0 0 0 3px rgba(217,155,38,.45), 0 14px 36px rgba(0,0,0,.55) !important; }
      html[data-theme="dark"] .ks-dv { background-color: #222838 !important; border-color: #4A5568 !important; color: #F0F3F8 !important; }
      html[data-theme="dark"] .ks-dv.selected { background-color: #1D3157 !important; border-color: #8AB4FF !important; }
      html[data-theme="dark"] .ks-cond { background-color: #231B33 !important; border-left-color: #A855F7 !important; }
      html[data-theme="dark"] .ks-cond-head { background-color: #31234A !important; color: #E9D5FF !important; }
      html[data-theme="dark"] .ks-field { background-color: #1D3157 !important; color: #C7DCFF !important; border-color: #3B66B8 !important; }
      html[data-theme="dark"] .ks-field.selected { background-color: #3560C1 !important; color: #FFFFFF !important; }
      html[data-theme="dark"] mark.ks-cmt { background-color: #4A3510 !important; color: #FEF08A !important; border-bottom-color: #FCD34D !important; }
      html[data-theme="dark"] body.ks-tracking ins { background-color: #163322 !important; color: #86EFAC !important; }
      html[data-theme="dark"] body.ks-tracking del { background-color: #3F161B !important; color: #FECACA !important; }
    `;
    document.head.appendChild(st);
    KS.applyTheme(curTheme());
  })();
  const themeMenuHtml = () => { const th = curTheme(); return `<div class="flex flex-col gap-xs border-t border-light-outline-subtle pt-sm"><span class="text-label-sm text-light-on-surface-muted px-sm">Appearance</span><div class="grid grid-cols-2 gap-xs px-sm" role="group" aria-label="Appearance">${[['light', 'light_mode', 'Light'], ['dark', 'dark_mode', 'Dark']].map(([v, ic, l]) => `<button type="button" data-theme-pick="${v}" aria-pressed="${th === v}" class="inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm border text-label-sm ${th === v ? 'bg-light-primary-container border-light-primary text-light-primary' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'}">${KS.icon(ic, 15)}${l}</button>`).join('')}</div></div>`; };
  const roleMenuHtml = () => { const r = curRole(); return `<div class="flex flex-col gap-xs"><span class="text-label-sm text-light-on-surface-muted px-sm">View as</span><div class="grid grid-cols-2 gap-xs px-sm" role="group" aria-label="View as">${[['verifier', 'Verifier'], ['admin', 'Administrator']].map(([v, l]) => `<button type="button" data-role="${v}" aria-pressed="${r === v}" class="px-sm py-xs rounded-sm border text-label-sm ${r === v ? 'bg-light-primary-container border-light-primary text-light-primary' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'}">${l}</button>`).join('')}</div></div>`; };
  const personaHtml = (menu) => `<div class="relative"><button type="button" data-session-toggle aria-haspopup="true" aria-expanded="${!!menu}" class="flex items-center gap-sm rounded-sm px-sm py-xs hover:bg-light-surface-subtle">${KS.avatar('Jennifer Park', 'w-7 h-7')}<span class="text-body-sm">Jennifer Park</span>${KS.icon(menu ? 'expand_less' : 'expand_more', 16, 'text-light-on-surface-variant')}</button>${menu ? `<div role="menu" aria-label="User menu" class="absolute right-0 top-full mt-xs z-40 w-64 bg-light-surface border border-light-outline rounded-md shadow-lg p-md flex flex-col gap-sm">${roleMenuHtml()}${themeMenuHtml()}</div>` : ''}</div>`;
  KS.session.paint = () => {
    const el = document.getElementById('sessionArea');
    if (!el) return;
    const { me, check, menu } = KS.session;
    if (!me) {
      const next = served ? '?next=' + encodeURIComponent(location.pathname.replace(/^\//, '') + location.search) : '';
      /* Only the local server offers a sign-in. People using the shared web copy, or files, see sample data with no sign-in option. */
      el.innerHTML = served && !KS.session.sample ? '' : `<div class="flex items-center gap-md"><span class="inline-flex items-center gap-xs text-label-sm text-light-on-surface-muted" title="${served ? 'This page shows sample data. Sign in to Keystone to use your own system.' : 'This page shows sample data.'}">${KS.icon('dataset', 14)}Sample data</span>${served ? `<a href="login.html${next}" class="text-label-md text-light-primary hover:underline">Sign in to Keystone</a>` : ''}${personaHtml(menu)}</div>`;
      return;
    }
    const user = (check && check.user) || {};
    const name = user.name || me.username || 'Signed in';
    const customer = check && check.customer && check.customer.name;
    const ini = name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?';
    const exp = new Date(me.expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const row = (k, v) => `<div class="flex justify-between gap-md text-body-sm"><dt class="text-light-on-surface-variant">${k}</dt><dd class="text-right min-w-0 break-words">${esc(v)}</dd></div>`;
    el.innerHTML = `<button type="button" data-session-toggle aria-haspopup="true" aria-expanded="${menu}" aria-label="Keystone account: ${esc(name)} on ${esc(me.system)}" class="flex items-center gap-sm rounded-sm px-sm py-xs hover:bg-light-surface-subtle">
        <span class="w-7 h-7 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center text-label-sm">${esc(ini)}</span>
        <span class="text-left leading-tight"><span class="block text-body-sm">${esc(name)}</span><span class="block text-label-sm text-light-on-surface-muted">${esc(me.system)}</span></span>
        ${KS.icon(menu ? 'expand_less' : 'expand_more', 16, 'text-light-on-surface-variant')}</button>
      ${menu ? `<div role="menu" aria-label="Keystone account" class="absolute right-0 top-full mt-xs z-40 w-72 bg-light-surface border border-light-outline rounded-md shadow-lg p-md flex flex-col gap-md">
        <dl class="flex flex-col gap-xs">${row('System', me.system)}${row('Address', me.env_url.replace(/^https?:\/\//, ''))}${row('Signed in as', me.username)}${customer ? row('Customer', customer) : ''}${row('Method', me.auth_method)}${row('Session until', exp)}</dl>
        ${roleMenuHtml()}${themeMenuHtml()}<div class="flex flex-col gap-xs border-t border-light-outline-subtle pt-sm">
          <a role="menuitem" href="${esc(me.env_url)}/ecc/" target="_blank" rel="noopener" class="px-sm py-sm rounded-sm flex items-center gap-md text-body-md hover:bg-light-surface-subtle">${KS.icon('open_in_new', 18, 'text-light-on-surface-variant')}Open Keystone</a>
          <button role="menuitem" type="button" data-session-signout class="w-full text-left px-sm py-sm rounded-sm flex items-center gap-md text-body-md hover:bg-light-surface-subtle">${KS.icon('logout', 18, 'text-light-on-surface-variant')}Switch system or sign out</button>
        </div></div>` : ''}`;
  };
  KS.session.signOut = () => fetch('/api/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {}).finally(() => { location.href = 'login.html'; });
  if (served && !/\/login\.html$/.test(location.pathname) && !KS.session.sample) {
    const toLogin = () => location.replace('login.html?next=' + encodeURIComponent(location.pathname.replace(/^\//, '') + location.search));
    document.documentElement.style.visibility = 'hidden';
    KS.session.ready = fetch('/api/me', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('signed out'))))
      .then((me) => {
        KS.session.me = me;
        document.documentElement.style.visibility = '';
        KS.session.paint();
        /* Fill in the account's name and customer, and notice if Keystone has ended the session */
        fetch('/api/session/check', { credentials: 'same-origin' })
          .then((r) => (r.status === 401 ? toLogin() : r.ok ? r.json() : null))
          .then((c) => { if (c) { KS.session.check = c; KS.session.paint(); } })
          .catch(() => {});
      })
      .catch(toLogin);
  }

  /* ---------- Bell: notifications, and a home for minimised widgets ---------- */
  const NOTES = [['person', 'Priya Nair proposed a change to Fund Overview', 'Today, 9:40 am'], ['error', 'Verification failed: Growth Fund: TMD', 'Yesterday'], ['lock_open', 'Sarah Chen released the lock on Key Facts', '1 Dec']];
  KS.paintBell = () => {
    const b = document.querySelector('[data-bell]'); if (!b) return;
    const mins = KS.widgetsMinimised ? KS.widgetsMinimised() : [], held = mins.reduce((a, w) => a + (w.badge || 0), 0), n = NOTES.length + held;
    b.querySelector('[data-bell-badge]').textContent = n;
    b.setAttribute('aria-label', `Notifications (${NOTES.length} unread${mins.length ? `, ${mins.length} minimised ${mins.length === 1 ? 'widget' : 'widgets'} with ${held} items` : ''})`);
    if (KS._bell) KS.bellPaint();
  };
  KS.bellPaint = () => {
    const box = document.getElementById('bellMenu'); if (!box) return;
    const mins = KS.widgetsMinimised ? KS.widgetsMinimised() : [];
    box.innerHTML = `<div class="px-md py-sm border-b border-light-outline-subtle flex items-center justify-between"><h2 class="text-title-sm">Notifications</h2>${mins.length > 1 ? '<button type="button" data-bell-restore-all class="text-label-md text-light-primary hover:underline">Restore all</button>' : ''}</div>
      <div class="max-h-[60vh] overflow-y-auto">
      ${mins.length ? `<p class="px-md pt-sm pb-xs text-label-sm uppercase tracking-wider text-light-on-surface-muted">Minimised widgets</p>
        <ul>${mins.map((w) => `<li class="px-md py-sm flex items-center gap-sm hover:bg-light-surface-subtle">${KS.icon(w.icon, 20, w.iconCls)}<span class="flex-1 min-w-0"><span class="block text-body-md truncate">${esc(w.title)}</span><span class="block text-body-sm text-light-on-surface-muted">${w.badge === undefined ? 'Minimised' : `${w.badge} ${w.badge === 1 ? 'item' : 'items'} waiting`}</span></span>
          <button type="button" data-bell-restore="${w.key}" class="px-sm py-0.5 rounded-sm border border-light-outline text-label-md text-light-primary hover:bg-light-primary-container">Restore</button></li>`).join('')}</ul>` : `<p class="px-md py-sm text-body-sm text-light-on-surface-muted border-b border-light-outline-subtle">${KS.icon('info', 14)} Widgets you minimise wait here.</p>`}
      <p class="px-md pt-sm pb-xs text-label-sm uppercase tracking-wider text-light-on-surface-muted">Recent</p>
      <ul class="pb-xs">${NOTES.map(([ic, t, w]) => `<li class="px-md py-sm flex items-start gap-sm">${KS.icon(ic, 18, 'text-light-on-surface-variant mt-0.5')}<span class="flex-1 min-w-0"><span class="block text-body-md">${esc(t)}</span><span class="block text-body-sm text-light-on-surface-muted">${w}</span></span></li>`).join('')}</ul></div>`;
  };
  KS.bellClose = () => { const b = document.getElementById('bellMenu'); if (b) b.remove(); KS._bell = false; const t = document.querySelector('[data-bell]'); if (t) t.setAttribute('aria-expanded', 'false'); };
  KS.bellToggle = () => {
    if (KS._bell) return KS.bellClose();
    const t = document.querySelector('[data-bell]'), r = t.getBoundingClientRect(), box = document.createElement('div');
    box.id = 'bellMenu'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Notifications');
    box.className = 'fixed z-50 w-80 bg-light-surface border border-light-outline rounded-md shadow-lg'; box.style.top = r.bottom + 6 + 'px'; box.style.right = Math.max(8, window.innerWidth - r.right - 8) + 'px';
    document.body.appendChild(box); KS._bell = true; t.setAttribute('aria-expanded', 'true'); KS.bellPaint();
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && KS._bell) KS.bellClose(); });

  /* ---------- App shell ---------- */
  KS.mountShell = (active, opts = {}) => {
    document.body.className = 'bg-light-surface text-light-on-surface font-body antialiased';
    const nav = [['dashboard', 'Dashboard'], ['folder_open', 'Browse & find'], ['verified_user', 'Verifications'], ['inventory_2', 'Evidence library'],
      ['task_alt', 'My tasks'], ['work_outline', 'Portfolio management'], ['people_outline', 'Stakeholders'], ['edit_document', 'Editor'], ['edit_note', 'DTP editor'], ['pin_drop', 'Keyplan editor'], ['tune', 'Settings']];
    const hrefs = { Dashboard: 'dashboard.html', 'Browse & find': 'browse.html', Verifications: 'verifications.html', 'Evidence library': 'evidence-library.html', 'My tasks': 'my-tasks.html', 'Portfolio management': 'process-control.html', Stakeholders: 'stakeholders.html', Editor: 'editor.html', 'DTP editor': 'editor-dtp.html', 'Keyplan editor': 'editor-keyplan.html', Settings: 'settings.html' };
    const activeNav = ['Editor', 'DTP editor', 'Keyplan editor', 'Publishing', 'Dashboard', 'Browse & find', 'Verifications', 'Evidence library', 'My tasks', 'Stakeholders', 'Settings'].includes(active) ? active : 'Portfolio management';
    const navOpen = (() => { try { return localStorage.getItem('ks.nav.open') === '1'; } catch (e) { return false; } })();
    const navItemCls = (on, wide) => KS.railItemCls(on, wide);
    const leftNavCls = (wide) => wide
      ? 'fixed top-14 left-0 z-30 w-60 h-[calc(100vh-56px)] bg-light-surface border-r border-light-outline-subtle shadow-lg flex flex-col items-stretch pt-sm overflow-hidden'
      : 'sticky top-0 self-start w-14 h-[calc(100vh-56px)] bg-light-surface border-r border-light-outline-subtle flex flex-col items-stretch pt-sm overflow-hidden';
    const navHtml = nav.map(([ic, t]) => {
      if (hrefs[t]) {
        const on = t === activeNav;
        return `<a href="${hrefs[t]}" title="${t}" aria-label="${t}" data-nav-item data-on="${on ? '1' : ''}" ${on ? 'aria-current="page"' : ''} class="${navItemCls(on, navOpen)}">
          ${KS.icon(ic, 20)}<span data-nav-label class="${navOpen ? '' : 'hidden'} text-[15px] truncate">${t}</span></a>`;
      }
      return `<button type="button" data-stub="${esc(t)}" data-nav-item title="${esc(t)}" aria-label="${esc(t)}" class="${navItemCls(false, navOpen)}">${KS.icon(ic, 20)}<span data-nav-label class="${navOpen ? '' : 'hidden'} text-[15px] truncate">${esc(t)}</span></button>`;
    }).join('');
    const tab = (label, href, stub) => {
      const sel = active === label;
      return `<button role="tab" aria-selected="${sel}" tabindex="${sel ? 0 : -1}" ${href ? `data-href="${href}"` : `data-stub="${label}"`}
        class="pb-xs border-b-2 ${sel ? 'border-light-primary text-light-primary' : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'} transition-colors duration-state-change">
        <span class="text-label-lg">${label}</span></button>`;
    };
    document.getElementById('app').innerHTML = `
      <div class="${opts.bare ? 'h-screen overflow-hidden' : 'min-h-screen'} flex flex-col bg-light-surface">
        <header class="h-14 px-lg bg-light-surface border-b border-light-outline-subtle flex items-center justify-between shrink-0 z-20">
          <div class="flex items-center gap-sm">
            <a href="dashboard.html" class="inline-flex items-center shrink-0" aria-label="Objective Keystone home"><img src="assets/keystone-light.svg" alt="Objective Keystone" width="221" height="48" class="h-11 w-auto block" /></a>
            <button type="button" data-feedback aria-haspopup="dialog" aria-label="Share feedback" title="Share feedback" class="ml-xs p-xs rounded-sm text-light-on-surface-variant hover:bg-light-surface-subtle hover:text-light-primary">${KS.icon('lightbulb', 20)}</button>
          </div>
          <div class="flex items-center gap-xl">
            <button type="button" data-bell aria-haspopup="dialog" aria-expanded="false" aria-label="Notifications" class="relative p-xs rounded-sm text-light-on-surface-variant hover:bg-light-surface-subtle">${KS.icon('notifications', 20)}
              <span data-bell-badge class="absolute -top-0.5 -right-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-xs rounded-full bg-light-error text-light-on-error text-label-sm">3</span></button>
            <div id="sessionArea" class="relative"></div>
          </div>
        </header>
        <div class="flex-1 flex min-w-0 ${opts.bare ? 'min-h-0' : ''}">
          <div id="ksLeftNavSlot" class="w-14 shrink-0">
            <aside id="ksLeftNav" aria-label="Primary navigation" class="${leftNavCls(navOpen)}">
              <nav class="flex-1 min-h-0 overflow-y-auto flex flex-col items-stretch gap-0.5 w-full pb-sm">${navHtml}</nav>
              <button type="button" data-nav-toggle title="${navOpen ? 'Collapse menu' : 'Expand menu'}" aria-label="${navOpen ? 'Collapse menu' : 'Expand menu'}" aria-expanded="${navOpen}" class="${KS.railItemCls(false, navOpen, 'shrink-0 border-t border-light-outline-subtle')}">${KS.icon(navOpen ? 'chevron_left' : 'chevron_right', 20)}${navOpen ? '<span class="text-[15px] truncate">Collapse</span>' : ''}</button>
            </aside>
          </div>
          ${opts.bare ? '<main id="bareMain" class="flex-1 min-w-0 flex flex-col bg-light-surface"></main>' : `          <main class="flex-1 min-w-0 flex flex-col bg-light-surface">
            <div class="px-xl pt-sm bg-light-surface border-b border-light-outline-subtle">
              <div class="flex items-baseline gap-md min-w-0"><h1 class="font-headline text-title-lg whitespace-nowrap">Portfolio management</h1>
                <p class="text-body-sm text-light-on-surface-variant truncate" title="Assemble, track and publish disclosure packages.">Assemble, track and publish disclosure packages.</p></div>
              <div role="tablist" aria-label="Portfolio sections" class="flex items-end gap-xl mt-xs">
                ${tab('Process control', 'process-control.html')}${tab('Package builder', 'package-builder.html')}
              </div>
            </div>
            <div id="toolbar"></div>
            <div id="content" class="flex-1 p-lg bg-light-surface-wave"></div>
          </main>
          <aside id="inspector" aria-label="Package actions" class="w-72 bg-light-surface border-l border-light-outline-subtle flex flex-col shrink-0"></aside>
          <aside id="ksRightRail" aria-label="Inspector tools" class="${KS.railCls(KS.rightRailOpen(), 'sticky top-0 self-start h-[calc(100vh-56px)]')}">
            <button type="button" data-ipanel="actions" title="Package actions" aria-label="Package actions" aria-pressed="true" class="${KS.railItemCls(true, KS.rightRailOpen())}">${KS.icon('bolt', 20)}<span data-rail-label class="hidden text-[15px] truncate">Package actions</span></button>
            <button type="button" data-ipanel="ai" title="AI assistant" aria-label="AI assistant" aria-pressed="false" class="${KS.railItemCls(false, KS.rightRailOpen())}">${KS.icon('auto_awesome', 20)}<span data-rail-label class="hidden text-[15px] truncate">AI assistant</span></button>
            <button type="button" data-ipanel="props" title="Properties" aria-label="Properties" aria-pressed="false" class="${KS.railItemCls(false, KS.rightRailOpen())}">${KS.icon('info', 20)}<span data-rail-label class="hidden text-[15px] truncate">Properties</span></button>
            <button type="button" data-stub="Help" title="Help &amp; support" class="${KS.railItemCls(false, KS.rightRailOpen(), 'mt-auto')}">${KS.icon('help_outline', 20)}<span data-rail-label class="hidden text-[15px] truncate">Help &amp; support</span></button>
            ${KS.railToggleBtn(KS.rightRailOpen()).replace('mt-auto ', '')}
          </aside>`}
        </div>
      </div>`;

    KS.paintBell();
    KS.session.paint();
    if (!opts.bare) KS.paintRail();
    const paintLeftNav = (wide) => {
      const aside = document.getElementById('ksLeftNav'); if (!aside) return;
      aside.className = leftNavCls(wide);
      const navEl = aside.querySelector('nav');
      if (navEl) navEl.className = 'flex-1 min-h-0 overflow-y-auto flex flex-col items-stretch gap-0.5 w-full pb-sm';
      aside.querySelectorAll('[data-nav-item]').forEach((el) => {
        el.className = navItemCls(el.dataset.on === '1', wide);
        const lbl = el.querySelector('[data-nav-label]'); if (lbl) lbl.classList.toggle('hidden', !wide);
      });
      const tog = aside.querySelector('[data-nav-toggle]');
      if (tog) {
        tog.title = wide ? 'Collapse menu' : 'Expand menu';
        tog.setAttribute('aria-label', tog.title);
        tog.setAttribute('aria-expanded', String(wide));
        tog.className = KS.railItemCls(false, wide, 'shrink-0 border-t border-light-outline-subtle');
        tog.innerHTML = `${KS.icon(wide ? 'chevron_left' : 'chevron_right', 20)}${wide ? '<span class="text-[15px] truncate">Collapse</span>' : ''}`;
      }
    };
    /* Force the primary left nav open/closed. Pass { remember: false } to avoid changing the user's saved preference. */
    KS.setLeftNavOpen = (wide, opts = {}) => {
      if (opts.remember !== false) {
        try { localStorage.setItem('ks.nav.open', wide ? '1' : '0'); } catch (err) { /* ignore */ }
      }
      paintLeftNav(!!wide);
    };
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && KS.session.menu) { KS.session.menu = false; KS.session.paint(); } });
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-nav-toggle]')) {
        const next = !(() => { try { return localStorage.getItem('ks.nav.open') === '1'; } catch (err) { return false; } })();
        try { localStorage.setItem('ks.nav.open', next ? '1' : '0'); } catch (err) {}
        return paintLeftNav(next);
      }
      if (e.target.closest('#ksRightRail [data-rail-toggle]')) { KS.toggleRightRail(); return KS.paintRail(); }
      if (e.target.closest('[data-session-toggle]')) { KS.session.menu = !KS.session.menu; return KS.session.paint(); }
      if (e.target.closest('[data-session-signout]')) return KS.session.signOut();
      const tp = e.target.closest('[data-theme-pick]'); if (tp) { KS.applyTheme(tp.dataset.themePick); return KS.session.paint(); }
      const roleBtn = e.target.closest('[data-role]');
      if (roleBtn) {
        try { localStorage.setItem('ks.verif.role', roleBtn.dataset.role); } catch (err) {}
        KS.session.menu = false;
        setTimeout(() => KS.session.paint(), 0);
        window.dispatchEvent(new CustomEvent('ks-role-change', { detail: { role: roleBtn.dataset.role } }));
        return;
      }
      if (KS.session.menu && !e.target.closest('#sessionArea')) { KS.session.menu = false; KS.session.paint(); }
      const stub = e.target.closest('[data-stub]');
      const href = e.target.closest('[data-href]');
      if (e.target.closest('[data-bell]')) return KS.bellToggle();
      const br = e.target.closest('[data-bell-restore]'); if (br) return KS.widgetRestore(br.dataset.bellRestore);
      if (e.target.closest('[data-bell-restore-all]')) return KS.widgetsMinimised().forEach((w) => KS.widgetRestore(w.key));
      if (KS._bell && !e.target.closest('#bellMenu')) KS.bellClose();
      { const ip = e.target.closest('[data-ipanel]'); if (ip) return KS.setPanel(ip.dataset.ipanel); }
      if (stub) return KS.toast(`${stub.dataset.stub} isn't part of this prototype`);
      if (href) location.href = href.dataset.href;
    });
    const insp = document.getElementById('inspector');
    if (insp) insp.addEventListener('change', (e) => { if (window.KSPackageAI) window.KSPackageAI.onChange(e, KS._cfg); });
    if (insp) insp.addEventListener('toggle', (e) => { if (window.KSPackageAI) window.KSPackageAI.onToggle(e, KS._cfg); }, true);
    if (insp) insp.addEventListener('click', (e) => {
      if (window.KSPackageAI && window.KSPackageAI.onClick(e, KS._cfg)) return;
      const t = e.target.closest('[data-toggle]');
      if (t) { open[t.dataset.toggle] = !open[t.dataset.toggle]; return KS.renderInspector(); }
      const a = e.target.closest('[data-action]');
      if (!a || a.disabled) return;
      if (a.dataset.action === 'close') return KS.toggleInspector();
      KS._cfg.onAction(a.dataset.action);
    });
  };
  /* ---------- Feedback: the lightbulb in the top bar. The form is in feedback.js, loaded on first use. ---------- */
  const FEEDBACK_SRC = ((document.currentScript && document.currentScript.src) || 'shared/ks.js').replace(/ks\.js(\?.*)?$/, 'feedback.js');
  KS.openFeedback = () => {
    if (window.KSFeedback) return window.KSFeedback.open();
    const s = document.createElement('script');
    s.src = FEEDBACK_SRC; s.onload = () => window.KSFeedback.open();
    s.onerror = () => KS.toast('Feedback could not load. Check your connection and try again.');
    document.head.appendChild(s);
  };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-feedback]')) { e.preventDefault(); KS.openFeedback(); } });
})();
