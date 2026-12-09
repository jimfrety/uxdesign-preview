/* Dashboard widget frame and chart pieces.

   Every widget has two views that share one card:
     Summary  a graphic you can read at a glance (numbers, bars, a ring). Clicking a part of it opens the details already filtered.
     Details  the full list, with filters and actions.
   The header button switches between them. A widget open in Details takes the full width and moves below the others.

     KS.widgetCard({ key, title, icon, iconCls, badge, sub, chips, summary, body, footer, flat })
     KS.widgetState(key)            { expanded, set(bool), toggle() }, remembered between visits
     KS.widgetBind(el, key, render) wires the header button
     KS.widgetGrid(el, [{ key, id, span, mount }])
   Chart pieces: KS.kpi, KS.stackBar, KS.barRows, KS.gauge */
(function () {
  'use strict';
  const KS = window.KS, { esc, icon } = KS;

  const COLORS = { error: '#D0000A', warning: '#F3AD2E', info: '#3560C1', success: '#2A7D2A', purple: '#9C33F7', neutral: '#9E9E9E', slate: '#546E7A' };
  KS.COLORS = COLORS;

  KS.widgetState = (key) => ({
    get expanded() { return localStorage.getItem('ks.widget.' + key + '.open') === '1'; },
    set(v) { localStorage.setItem('ks.widget.' + key + '.open', v ? '1' : '0'); },
    toggle() { this.set(!this.expanded); },
    /* Minimised widgets leave the page and wait under the bell in the top bar */
    get min() { return localStorage.getItem('ks.widget.' + key + '.min') === '1'; },
    setMin(v) { localStorage.setItem('ks.widget.' + key + '.min', v ? '1' : '0'); },
  });
  /* Every widget on the page, by key: { title, icon, iconCls, badge, el, render } */
  KS._w = {};
  const changed = () => { if (KS.paintBell) KS.paintBell(); document.dispatchEvent(new CustomEvent('ks:widgets')); };
  KS.widgetsMinimised = () => Object.entries(KS._w).filter(([k, w]) => w.title && KS.widgetState(k).min).map(([key, w]) => ({ key, ...w }));
  KS.widgetMinimise = (key) => {
    const w = KS._w[key]; KS.widgetState(key).setMin(true); if (w && w.render) w.render(w.el); changed();
    KS.toast(`${w ? w.title : 'Widget'} is minimised. Bring it back from the bell at the top right.`, { action: { label: 'Undo', onClick: () => KS.widgetRestore(key) }, duration: 6000 });
    const b = document.querySelector('[data-bell]'); if (b) { b.classList.remove('ks-bell-ping'); void b.offsetWidth; b.classList.add('ks-bell-ping'); }
  };
  KS.widgetRestore = (key) => {
    const w = KS._w[key]; KS.widgetState(key).setMin(false); if (w && w.render) w.render(w.el); changed();
  };
  const bellCss = document.createElement('style');
  bellCss.textContent = '@keyframes ksping{0%{transform:scale(1)}30%{transform:scale(1.35)}60%{transform:scale(.95)}100%{transform:scale(1)}} .ks-bell-ping{animation:ksping .8s ease 2}';
  document.head.appendChild(bellCss);

  KS.widgetCard = ({ key, title, icon: ic, iconCls = 'text-light-primary', badge, sub, chips = '', summary = '', body = '', footer = '', slim = false, headExtra = '', meta = '', flat = false, href = '', hrefLabel = 'Open' }) => {
    /* flat: always shows its body (no Summary/Details switch). It can still be minimised to the bell. */
    const open = flat ? false : KS.widgetState(key).expanded;
    KS._w[key] = Object.assign(KS._w[key] || {}, { title, icon: ic, iconCls, badge });
    if (!slim && KS.widgetState(key).min) return '';
    const html = `
    <section aria-label="${esc(title)}" data-wkey="${key}" class="bg-light-surface border border-light-outline-subtle rounded-md flex flex-col min-w-0 w-full">
      <header class="px-lg pt-lg pb-md flex items-start justify-between gap-md">
        <div class="flex flex-wrap items-center gap-x-md gap-y-xs min-w-0">
          <div class="flex items-center gap-sm">${icon(ic, 18, iconCls)}<h2 class="text-title-md">${esc(title)}</h2>
            ${badge === undefined ? '' : `<span class="inline-flex items-center justify-center min-w-4 h-4 px-xs rounded-full text-label-sm tabular-nums text-light-on-primary bg-light-primary" aria-label="${badge} items">${badge}</span>`}</div>
          ${sub ? `<p class="text-body-sm text-light-on-surface-variant">${esc(sub)}</p>` : ''}${open ? chips : ''}
        </div>
        <div class="shrink-0 flex flex-wrap items-center justify-end gap-xs">
          ${open ? '' : headExtra}${!open && meta ? `<span class="text-body-sm text-light-on-surface-variant tabular-nums">${esc(meta)}</span>` : ''}
          ${!slim && href ? `<a href="${href}" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-primary hover:bg-light-primary-container" title="Go to ${esc(hrefLabel)}">${esc(hrefLabel)}${icon('arrow_forward', 16)}</a>` : ''}
          ${flat ? '' : `<button type="button" data-wexpand data-wkey="${key}" aria-expanded="${open}" aria-label="${open ? 'Show summary of' : 'Show details of'} ${esc(title)}" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm text-label-md text-light-primary hover:bg-light-primary-container">${open ? 'Summary' : 'Details'}${icon(open ? 'unfold_less' : 'unfold_more', 18)}</button>`}
          ${slim ? '' : `<button type="button" data-wmin data-wkey="${key}" aria-label="Minimise ${esc(title)}" title="Minimise. It waits under the bell at the top right." class="w-8 h-8 rounded-sm flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('remove', 20)}</button>`}</div>
      </header>
      ${open || flat ? body + footer : `<div class="px-lg pb-lg flex-1 flex flex-col gap-md">${summary || `<div class="-mx-lg -mb-lg">${body}</div>`}</div>`}
    </section>`;
    /* In a narrow panel, tighten the side padding */
    return slim ? html.replace(/\b(px|pl|pr)-lg\b/g, '$1-md').replace(/-mx-lg/g, '-mx-md') : html;
  };

  KS.widgetBind = (el, key, render) => {
    KS._w[key] = Object.assign(KS._w[key] || {}, { el, render }); changed();
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-wmin]')) return KS.widgetMinimise(key);
      if (!e.target.closest('[data-wexpand]')) return;
      KS.widgetState(key).toggle(); render(el);
    });
  };

  /* A number you can click. Opens the details filtered to this number. */
  /* Tiles have a 2px coloured top edge: red overdue, amber due today, blue this week, grey the rest (the Stitch dashboard design) */
  const KPI_EDGE = { error: COLORS.error, warning: COLORS.warning, info: COLORS.info, success: COLORS.success, purple: COLORS.purple, neutral: '#D1D1D1', slate: '#D1D1D1' };
  const KPI_TEXT = { error: 'text-light-on-error-container', warning: 'text-light-on-warning-container' };
  KS.kpi = ({ label, value, tone = 'neutral', attrs = '', hint = '' }) => `<button type="button" ${attrs} ${value ? '' : 'disabled'} class="text-left rounded-sm border border-light-outline-subtle bg-light-surface p-md hover:border-light-primary hover:bg-light-surface-subtle disabled:opacity-50 disabled:hover:border-light-outline-subtle disabled:hover:bg-light-surface disabled:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary" style="border-top:2px solid ${KPI_EDGE[tone] || KPI_EDGE.neutral}">
      <span class="block text-headline-md tabular-nums text-light-on-surface">${value}</span>
      <span class="block text-body-sm ${KPI_TEXT[tone] || 'text-light-on-surface-variant'} mt-xs">${esc(label)}</span>${hint ? `<span class="block text-label-sm text-light-on-surface-muted">${esc(hint)}</span>` : ''}</button>`;

  /* The "Most urgent" strip at the foot of a summary: title, optional tag, and an action button */
  KS.urgentRow = ({ title, tag = '', action = '' }) => `<div class="mt-auto px-md py-sm rounded-sm bg-light-surface-subtle border border-light-outline-subtle flex items-center justify-between gap-md">
      <div class="flex items-center gap-sm min-w-0"><span class="text-label-sm text-light-on-surface-variant shrink-0">Most urgent</span><span class="text-title-sm text-light-on-surface truncate">${title}</span>${tag}</div>${action}</div>`;
  KS.urgentBtn = (attrs, label, tag = 'button', href = '') => `<${tag} ${tag === 'a' ? `href="${href}"` : 'type="button"'} ${attrs} class="px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-sm hover:bg-light-primary-hover shrink-0 whitespace-nowrap">${label}</${tag}>`;

  /* parts: [{ n, color, label }] */
  KS.stackBar = (parts, label = '') => {
    const total = parts.reduce((a, p) => a + p.n, 0) || 1;
    return `<div class="flex h-3 rounded-full overflow-hidden bg-light-surface-subtle" role="img" aria-label="${esc(label || parts.map((p) => `${p.n} ${p.label}`).join(', '))}">${parts.filter((p) => p.n).map((p) => `<span style="width:${(p.n / total) * 100}%;background:${p.color}" title="${p.n} ${esc(p.label)}"></span>`).join('')}</div>
      <ul class="mt-sm flex flex-wrap gap-x-lg gap-y-xs text-body-sm text-light-on-surface-variant">${parts.map((p) => `<li class="flex items-center gap-xs"><span class="w-2.5 h-2.5 rounded-full" style="background:${p.color}"></span>${esc(p.label)} <b class="tabular-nums text-light-on-surface">${p.n}</b></li>`).join('')}</ul>`;
  };

  /* rows: [{ label, n, color, attrs }]. Each row is a button that opens the details. */
  KS.barRows = (rows) => {
    const max = Math.max(1, ...rows.map((r) => r.n));
    return `<ul class="flex flex-col gap-xs">${rows.map((r) => `<li><button type="button" ${r.attrs || ''} ${r.n ? '' : 'disabled'} class="w-full flex items-center gap-sm py-0.5 rounded-sm text-left hover:bg-light-surface-subtle disabled:opacity-50 disabled:hover:bg-transparent disabled:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">
        <span class="w-32 shrink-0 text-body-sm text-light-on-surface-variant truncate" title="${esc(r.label)}">${esc(r.label)}</span>
        <span class="flex-1 h-2 rounded-full bg-light-surface-subtle overflow-hidden"><span class="block h-full rounded-full" style="width:${(r.n / max) * 100}%;background:${r.color}"></span></span>
        <span class="w-6 text-right font-mono text-mono-sm tabular-nums">${r.n}</span></button></li>`).join('')}</ul>`;
  };

  /* A ring with a big number in the middle */
  KS.gauge = ({ pct, color = COLORS.success, label = '', size = 'w-24 h-24' }) => {
    const C = 2 * Math.PI * 14, len = (Math.max(0, Math.min(100, pct)) / 100) * C;
    return `<div class="relative shrink-0 ${size}" role="img" aria-label="${pct}% ${esc(label)}">
      <svg viewBox="0 0 36 36" class="w-full h-full"><circle cx="18" cy="18" r="14" fill="none" stroke="#E0E0E0" stroke-width="3.5"></circle>
        <circle cx="18" cy="18" r="14" fill="none" stroke="${color}" stroke-width="3.5" stroke-dasharray="${len} ${C - len}" transform="rotate(-90 18 18)"></circle></svg>
      <span class="absolute inset-0 flex flex-col items-center justify-center"><span class="text-title-sm tabular-nums">${pct}%</span></span></div>`;
  };

  const SPAN = { 4: 'xl:col-span-4', 5: 'xl:col-span-5', 6: 'xl:col-span-6', 7: 'xl:col-span-7', 8: 'xl:col-span-8', 12: 'xl:col-span-12' };
  /* One column on narrow screens, twelve from 1280px. A widget open in Details takes the full width, below the rest.
     Minimised widgets leave the grid. With { hideWhenEmpty: true } the whole grid goes when every widget is minimised;
     otherwise a short note says where they went. */
  KS.widgetGrid = (el, widgets, opts = {}) => {
    el.className = (opts.cls || '') + ' grid grid-cols-1 xl:grid-cols-12 gap-lg items-stretch';
    el.innerHTML = widgets.map((w) => `<div id="${w.id}" class="min-w-0 flex"></div>`).join('') + '<div data-wnote class="hidden col-span-full flex-col gap-xs"></div>';
    const seen = new Set();
    const place = () => {
      const isOpen = (w) => KS.widgetState(w.key).expanded;
      const isMin = (w) => KS.widgetState(w.key).min;
      [...widgets.filter((w) => !isOpen(w)), ...widgets.filter(isOpen)].forEach((w) => {
        const node = document.getElementById(w.id);
        node.className = `min-w-0 ${isMin(w) ? 'hidden' : 'flex'} ${SPAN[isOpen(w) ? 12 : w.span] || SPAN[12]}`;
        el.insertBefore(node, el.querySelector('[data-wnote]'));
      });
      const mins = widgets.filter(isMin), note = el.querySelector('[data-wnote]');
      note.classList.toggle('hidden', !mins.length); note.classList.toggle('flex', !!mins.length);
      note.innerHTML = mins.map((w) => {
        const title = (KS._w[w.key] && KS._w[w.key].title) || 'Panel';
        return `<div class="flex items-center gap-sm text-body-sm text-light-on-surface-variant">${icon('notifications', 18)}<span>${esc(title)} is minimised. It waits under the bell at the top right.</span><button type="button" data-wrestore="${w.key}" class="text-label-md text-light-primary hover:underline">Restore</button></div>`;
      }).join('');
    };
    widgets.forEach((w) => w.mount(document.getElementById(w.id)));
    place();
    widgets.forEach((w) => { if (KS.widgetState(w.key).expanded) seen.add(w.key); });
    el.addEventListener('click', (e) => {
      const r = e.target.closest('[data-wrestore]'); if (r) { KS.widgetRestore(r.dataset.wrestore); return; }
      if (e.target.closest('[data-wrestore-all]')) { widgets.forEach((w) => KS.widgetRestore(w.key)); return; }
      place();
      const opened = widgets.find((w) => KS.widgetState(w.key).expanded && !seen.has(w.key) && !KS.widgetState(w.key).min);
      seen.clear(); widgets.forEach((w) => { if (KS.widgetState(w.key).expanded) seen.add(w.key); });
      if (opened) document.getElementById(opened.id).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    document.addEventListener('ks:widgets', place);
  };
})();
