/* Editor side panels: the Contents panel on the left and the context panel on the right can each be
   collapsed and resized. A handle sits between each panel and the document.
   - Drag the handle, or focus it and use the Left and Right arrow keys, to change the width.
   - Double-click the handle, or press Home, to go back to the default width.
   - Use the round button on the handle, or press Enter on the handle, to collapse or expand the panel.
   - When the right panel is collapsed, choosing one of its tabs opens it again.
   Widths and collapsed state are remembered in this browser. */
(() => {
  const SIZES = { left: { def: 288, min: 200, max: 560 }, right: { def: 320, min: 260, max: 640 } };
  const MIN_CENTRE = 380;

  const style = document.createElement('style');
  style.textContent = `
    .ks-split { position:relative; flex:none; width:5px; margin:0 -2px; z-index:6; cursor:col-resize; touch-action:none; outline:none; }
    .ks-split::after { content:''; position:absolute; top:0; bottom:0; left:1px; right:1px; background:transparent; transition:background .15s; }
    .ks-split:hover::after, .ks-split.ks-drag::after, .ks-split:focus-visible::after { background:#3560C1; }
    .ks-split-btn { position:absolute; top:14px; left:-8px; z-index:7; width:21px; height:21px; border-radius:50%; border:1px solid #CFD1D2; background:#fff; color:#4B5563; display:flex; align-items:center; justify-content:center; cursor:pointer; padding:0; box-shadow:0 1px 2px rgba(0,0,0,.12); }
    .ks-split-btn:hover { background:#F2F5FA; color:#1D2127; } .ks-split-btn:focus-visible { outline:2px solid #3560C1; outline-offset:2px; }
    body.ks-dragging { cursor:col-resize; user-select:none; } body.ks-dragging iframe { pointer-events:none; }`;
  document.head.appendChild(style);

  function mount(opts = {}) {
    const storeKey = 'ks.panels.' + (opts.key || 'editor');
    const tree = document.getElementById('tree'), panel = document.getElementById('panel'), rail = document.getElementById('rail');
    if (!tree || !panel) return;
    let st = { left: SIZES.left.def, right: SIZES.right.def, leftOpen: true, rightOpen: true };
    try { st = Object.assign(st, JSON.parse(localStorage.getItem(storeKey) || '{}')); } catch (e) { /* storage not available */ }
    const save = () => { try { localStorage.setItem(storeKey, JSON.stringify(st)); } catch (e) { /* ignore */ } };

    const names = { left: 'Contents panel', right: 'Context panel' };
    const make = (side) => {
      const h = document.createElement('div');
      h.className = 'ks-split ks-split-' + side; h.setAttribute('role', 'separator'); h.setAttribute('aria-orientation', 'vertical'); h.tabIndex = 0;
      h.setAttribute('aria-label', `Resize the ${names[side].toLowerCase()}. Press Enter to collapse or expand it.`);
      h.setAttribute('aria-controls', side === 'left' ? 'tree' : 'panel');
      h.setAttribute('aria-valuemin', SIZES[side].min); h.setAttribute('aria-valuemax', SIZES[side].max);
      h.innerHTML = '<button type="button" class="ks-split-btn"><span class="material-symbols-outlined" style="font-size:16px" aria-hidden="true"></span></button>';
      return h;
    };
    const hl = make('left'), hr = make('right');
    tree.after(hl); panel.before(hr);
    const els = { left: tree, right: panel }, hs = { left: hl, right: hr };

    /* Keep room for the document: the panels never squeeze it below MIN_CENTRE */
    const clamp = (side, w) => {
      const other = (rail ? rail.offsetWidth : 0) + (side === 'left' ? (st.rightOpen ? st.right : 0) : (st.leftOpen ? st.left : 0)) + 10;
      const room = (hl.parentElement ? hl.parentElement.clientWidth : window.innerWidth) - other - MIN_CENTRE;
      return Math.round(Math.max(SIZES[side].min, Math.min(SIZES[side].max, Math.max(SIZES[side].min, room), w)));
    };
    const paint = () => {
      ['left', 'right'].forEach((side) => {
        const open = st[side + 'Open'], el = els[side], h = hs[side], btn = h.querySelector('button');
        el.style.width = st[side] + 'px'; el.style.display = open ? '' : 'none';
        h.setAttribute('aria-valuenow', open ? st[side] : 0);
        h.style.cursor = open ? 'col-resize' : 'default';
        btn.setAttribute('aria-expanded', String(open));
        btn.setAttribute('aria-label', `${open ? 'Collapse' : 'Expand'} the ${names[side].toLowerCase()}`);
        btn.title = `${open ? 'Collapse' : 'Expand'} the ${names[side].toLowerCase()}`;
        btn.firstElementChild.textContent = (side === 'left') === open ? 'chevron_left' : 'chevron_right';
      });
    };
    const setOpen = (side, open, opts = {}) => {
      st[side + 'Open'] = open;
      if (open) st[side] = clamp(side, st[side]);
      paint();
      if (!opts.ephemeral) save();
    };
    const setWidth = (side, w) => { st[side] = clamp(side, w); paint(); };

    ['left', 'right'].forEach((side) => {
      const h = hs[side], sign = side === 'left' ? 1 : -1;
      h.querySelector('button').addEventListener('click', (e) => { e.stopPropagation(); setOpen(side, !st[side + 'Open']); });
      h.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button') || !st[side + 'Open'] || e.button !== 0) return;
        e.preventDefault(); h.setPointerCapture(e.pointerId); h.classList.add('ks-drag'); document.body.classList.add('ks-dragging');
        const x0 = e.clientX, w0 = st[side];
        const move = (ev) => setWidth(side, w0 + sign * (ev.clientX - x0));
        const up = () => { h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); h.classList.remove('ks-drag'); document.body.classList.remove('ks-dragging'); save(); };
        h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
      });
      h.addEventListener('dblclick', (e) => { if (e.target.closest('button') || !st[side + 'Open']) return; setWidth(side, SIZES[side].def); save(); });
      h.addEventListener('keydown', (e) => {
        if (e.target !== h) return;
        const open = st[side + 'Open'], step = e.shiftKey ? 48 : 16;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return setOpen(side, !open); }
        if (!open) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); setWidth(side, st[side] + sign * step); save(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); setWidth(side, st[side] - sign * step); save(); }
        else if (e.key === 'Home') { e.preventDefault(); setWidth(side, SIZES[side].def); save(); }
      });
    });

    /* Choosing a tab on the right-hand rail opens the right panel again */
    if (rail) rail.addEventListener('click', (e) => { if (!st.rightOpen && e.target.closest('button, [data-tab]')) setOpen('right', true); });
    window.addEventListener('resize', () => { st.left = clamp('left', st.left); st.right = clamp('right', st.right); paint(); });
    /* Styles may not be applied yet when this runs, so the first paint uses the saved widths and room for the document is checked once the page has loaded */
    const range = (side, w) => Math.max(SIZES[side].min, Math.min(SIZES[side].max, w));
    st.left = range('left', st.left); st.right = range('right', st.right); paint();
    const fit = () => { st.left = clamp('left', st.left); st.right = clamp('right', st.right); paint(); };
    if (document.readyState === 'complete') fit(); else window.addEventListener('load', () => setTimeout(fit, 50));

    /* Side-by-side view: fold both panels away for the time being, then put them back as they were. Neither is remembered. */
    let held = null;
    const suspend = () => { if (held) return; held = { leftOpen: st.leftOpen, rightOpen: st.rightOpen }; st.leftOpen = false; st.rightOpen = false; paint(); };
    const resume = () => { if (!held) return; st.leftOpen = held.leftOpen; st.rightOpen = held.rightOpen; held = null; fit(); };
    window.KSPanels.api = {
      open: (side, open = true, opts = {}) => setOpen(side, open, opts),
      state: () => ({ ...st }),
      suspend,
      resume,
    };
  }

  window.KSPanels = { mount };
})();
