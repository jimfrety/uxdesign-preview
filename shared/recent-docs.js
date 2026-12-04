/* Dashboard widget: Recent documents
   What you viewed, edited or created lately, so you can get back to it in one click.
   Keystone's own Recent gadget has the same three views (created, updated, viewed). */
(function () {
  'use strict';
  const KS = window.KS, { esc, chip, icon } = KS;

  const KIND = { document: ['description', 'Document'], clause: ['link', 'Reusable content'], package: ['inventory_2', 'Package'], image: ['image', 'Image'] };
  /* Times are 'YYYY-MM-DD HH:MM'. A blank means you have not done that to the item. */
  const SEED = [
    { id: 'r1', title: 'MyOrg Monthly Fact Sheet Foundation Document', kind: 'document', path: '\\Root\\00. CAB Demo\\', state: 'Draft', viewed: '2026-12-03 14:52', edited: '2026-12-03 14:40', created: '', editor: true },
    { id: 'r2', title: 'Balanced Fund: Short Form PDS', kind: 'document', path: '\\Root\\Product disclosure\\', state: 'Published', viewed: '2026-12-03 11:20', edited: '2026-12-02 16:05', created: '' },
    { id: 'r3', title: 'Fund Overview', kind: 'clause', path: '\\Root\\00. CAB Demo\\Shared\\', state: 'Draft', viewed: '2026-12-03 10:05', edited: '2026-12-01 09:30', created: '', editor: true, item: 'overview' },
    { id: 'r4', title: 'Privacy Statement (2027 refresh)', kind: 'clause', path: '\\Root\\Clause banks\\Privacy\\', state: 'Draft', viewed: '2026-12-02 15:30', edited: '2026-12-02 15:10', created: '2026-12-02 14:00' },
    { id: 'r5', title: 'Climate Disclosure Report 2025', kind: 'document', path: '\\Root\\Reports\\', state: 'Published', viewed: '2026-12-02 09:10', edited: '', created: '' },
    { id: 'r6', title: 'Disclosure roll: Q2 2026', kind: 'package', path: '\\Root\\Packages\\', state: 'Published', viewed: '2026-12-02 08:45', edited: '', created: '2026-12-02 08:30' },
    { id: 'r7', title: 'Quarterly Investor Update Q4', kind: 'document', path: '\\Root\\Investor comms\\', state: 'Scheduled', viewed: '2026-12-01 16:20', edited: '2026-11-30 11:15', created: '2026-11-20 10:00' },
    { id: 'r8', title: 'Member Booklet 2026', kind: 'document', path: '\\Root\\Member comms\\', state: 'Draft', viewed: '2026-11-30 13:40', edited: '', created: '' },
    { id: 'r9', title: 'Fund performance chart', kind: 'image', path: '\\Root\\Images\\Charts\\', state: 'Published', viewed: '2026-11-28 10:25', edited: '', created: '2026-11-28 10:20' },
    { id: 'r10', title: 'Adviser Product Guide', kind: 'document', path: '\\Root\\Adviser\\', state: 'Published', viewed: '2026-11-27 15:00', edited: '', created: '' },
  ];
  const TABS = [['viewed', 'Viewed', 'visibility'], ['edited', 'Edited', 'edit'], ['created', 'Created', 'add_circle_outline']];
  const STATE_CHIP = { Draft: 'warning', Published: 'purple', Scheduled: 'info' };
  const st = { tab: 'viewed', showAll: false };

  const when = (ts) => {
    const [d, t] = ts.split(' '), [h, m] = t.split(':').map(Number);
    const clock = `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
    const diff = Math.round((Date.parse(KS.TODAY) - Date.parse(d)) / 86400000);
    return diff === 0 ? `Today, ${clock}` : diff === 1 ? `Yesterday, ${clock}` : KS.fmtDate(d, true);
  };

  function render(el) {
    const LIMIT = 6;
    const list = SEED.filter((r) => r[st.tab]).sort((a, b) => b[st.tab].localeCompare(a[st.tab]));
    const shown = st.showAll ? list : list.slice(0, LIMIT);
    const tab = ([k, l]) => `<button type="button" role="tab" aria-selected="${st.tab === k}" data-rd-tab="${k}" class="px-md py-xs text-label-md ${st.tab === k ? 'bg-light-primary-container text-light-primary' : 'text-light-on-surface-variant hover:bg-light-surface-subtle'} ${k !== 'viewed' ? 'border-l border-light-outline' : ''}">${l}</button>`;
    const rows = shown.map((r) => {
      const [ic, kindName] = KIND[r.kind];
      return `<li><button type="button" data-rd-open="${r.id}" class="w-full text-left px-lg py-sm flex items-center gap-md hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">
        <span class="shrink-0 w-8 h-8 rounded-sm bg-light-surface-subtle text-light-on-surface-variant flex items-center justify-center" title="${esc(kindName)}">${icon(ic, 18)}</span>
        <span class="flex-1 min-w-0"><span class="block text-body-md text-light-on-surface truncate" title="${esc(r.title)}">${esc(r.title)}</span>
          <span class="block text-body-sm text-light-on-surface-muted truncate font-mono text-mono-sm" title="${esc(r.path)}">${esc(r.path)}</span></span>
        <span class="shrink-0 text-right"><span class="block text-body-sm text-light-on-surface-variant whitespace-nowrap">${esc(when(r[st.tab]))}</span>${chip(r.state, STATE_CHIP[r.state] || 'neutral')}</span></button></li>`;
    }).join('');
    /* Summary: what you touched each day for the last week, and the three most recent items */
    const EV = [['viewed', 'Viewed', KS.COLORS.slate], ['edited', 'Edited', KS.COLORS.info], ['created', 'Created', KS.COLORS.success]];
    const dayList = Array.from({ length: 7 }, (_, i) => KS.addDays(KS.TODAY, i - 6));
    const perDay = dayList.map((d) => ({ d, n: EV.map(([k]) => SEED.filter((r) => (r[k] || '').startsWith(d)).length) }));
    const maxDay = Math.max(1, ...perDay.map((x) => x.n.reduce((a, b) => a + b, 0)));
    const dow = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-AU', { weekday: 'short' });
    const chart = `<div class="flex items-end gap-sm h-20" role="img" aria-label="Items you touched each day this week: ${perDay.map((x) => `${dow(x.d)} ${x.n.reduce((a, b) => a + b, 0)}`).join(', ')}">
      ${perDay.map((x) => `<div class="flex-1 flex flex-col items-center justify-end gap-xs h-full" title="${esc(KS.fmtDate(x.d, true))}: ${x.n.reduce((a, b) => a + b, 0)} items">
        <div class="w-full flex flex-col-reverse rounded-t-sm overflow-hidden" style="height:${Math.round((x.n.reduce((a, b) => a + b, 0) / maxDay) * 56)}px">${EV.map(([, , c], i) => `<span style="flex:${x.n[i]};background:${c}"></span>`).join('')}</div>
        <span class="text-label-sm ${x.d === KS.TODAY ? 'text-light-primary font-semibold' : 'text-light-on-surface-muted'}">${dow(x.d).slice(0, 3)}</span></div>`).join('')}</div>
      <ul class="mt-xs flex gap-md text-label-sm text-light-on-surface-variant">${EV.map(([, l, c]) => `<li class="flex items-center gap-xs"><span class="w-2 h-2 rounded-full" style="background:${c}"></span>${l}</li>`).join('')}</ul>`;
    const recent = SEED.slice().sort((a, b) => b.viewed.localeCompare(a.viewed)).slice(0, 3);
    const tiles = `<div class="grid grid-cols-3 gap-sm mt-md">${recent.map((r) => `<button type="button" data-rd-open="${r.id}" class="text-left rounded-md border border-light-outline-subtle p-sm hover:border-light-primary hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">
        <span class="text-light-on-surface-variant">${icon(KIND[r.kind][0], 20)}</span>
        <span class="block text-body-sm text-light-on-surface font-semibold line-clamp-2 min-h-[2.5rem]" title="${esc(r.title)}">${esc(r.title)}</span>
        <span class="block text-label-sm text-light-on-surface-muted truncate">${esc(when(r.viewed))}</span></button>`).join('')}</div>`;
    el.innerHTML = KS.widgetCard({
      key: 'recent', title: 'Recent documents', icon: 'history', summary: `<p class="text-label-md text-light-on-surface-variant mb-xs">Your activity this week</p>${chart}${tiles}`,
      body: `<div class="px-lg pb-sm"><div role="tablist" aria-label="Recent documents" class="inline-flex rounded-sm border border-light-outline overflow-hidden">${TABS.map(tab).join('')}</div></div>
        <ul class="border-t border-light-outline-subtle divide-y divide-light-outline-subtle">${rows || '<li class="px-lg py-lg text-body-md text-light-on-surface-variant">Nothing here yet.</li>'}</ul>`,
      footer: list.length > LIMIT ? `<footer class="mt-auto px-lg py-sm border-t border-light-outline-subtle flex justify-end"><button type="button" data-rd="more" class="text-label-md text-light-primary hover:underline">${st.showAll ? 'Show fewer' : `Show all ${list.length}`}</button></footer>` : '',
    });
  }

  KS.recentDocs = {
    mount(el) {
      render(el); KS.widgetBind(el, 'recent', render);
      el.addEventListener('click', (e) => {
        const q = (s) => e.target.closest(s); let b;
        if ((b = q('[data-rd-tab]'))) { st.tab = b.dataset.rdTab; st.showAll = false; render(el); }
        else if (q('[data-rd="more"]')) { st.showAll = !st.showAll; render(el); }
        else if ((b = q('[data-rd-open]'))) {
          const r = SEED.find((x) => x.id === b.dataset.rdOpen);
          if (r.editor) location.href = r.item ? `editor.html?item=${r.item}` : 'editor.html';
          else if (r.kind === 'package') location.href = 'process-control.html';
          else KS.toast(`${r.title} is not part of this prototype's sample content`);
        }
      });
    },
  };
})();
