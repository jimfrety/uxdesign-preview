/* Preview publish: an HTML rendition of what the document looks like when it is published.
   Used by both editors. An Edit | Preview switch in the document header (buttons with data-view="edit" and
   data-view="preview") swaps the editing area for the preview, so the menu and document header stay in place.

   It shows what the content looks like: fonts, headings, clause numbers, lists, tables, captions and figures.
   It does not show page layout (pagination, margins, headers and footers), because a PDF can't be made instantly.
   Styling comes from Baseline.pdf and baseline2.pdf: Times New Roman 11pt body, Arial bold headings, the clause
   number and amendment tag in the left margin, square bullets, DTP's charcoal table style, and captions above
   tables and figures.

   The preview is built from the current page, so it includes unsaved edits. Tracked changes show as accepted,
   comments are left out, and dynamic content (fields, conditions, data views) is resolved for the chosen variant. */
(() => {
  const css = `
    #pvOverlay { position:absolute; inset:0; z-index:15; display:flex; flex-direction:column; background:#E9ECF1; }
    #pvOverlay .pv-bar { flex:none; display:flex; align-items:center; flex-wrap:wrap; gap:6px 12px; padding:8px 16px; background:#1D2127; color:#fff; font:600 14px/20px system-ui,sans-serif; }
    #pvOverlay .pv-bar small { font-weight:400; color:#C5CAD3; font-size:12px; }
    #pvOverlay .pv-bar .sp { flex:1; }
    #pvOverlay .pv-bar label { display:inline-flex; align-items:center; gap:8px; font:400 13px/20px system-ui,sans-serif; }
    #pvOverlay .pv-bar select { border:1px solid #6B7280; border-radius:4px; background:#fff; color:#1D2127; font:400 13px/20px system-ui,sans-serif; padding:2px 28px 2px 8px; }
    #pvOverlay .pv-scroll { flex:1; overflow:auto; padding:24px 16px 48px; }
    #pvOverlay .pv-scroll:focus-visible { outline:2px solid #3560C1; outline-offset:-2px; }
    .pv-doc { box-sizing:content-box; width:425.2pt; max-width:100%; margin:0 auto; padding:36px 40px 56px 108pt; background:#fff; color:#000; box-shadow:0 1px 6px rgba(0,0,0,.2); font:11pt/13.2pt "Times New Roman", Times, serif; }
    .pv-doc p { margin:0 0 5.5pt; }
    .pv-doc .pv-h1, .pv-doc .pv-h2, .pv-doc .pv-note, .pv-doc .pv-sub { font-family:Arial, Helvetica, sans-serif; font-weight:700; }
    .pv-doc .pv-h1 { position:relative; margin:24pt 0 5.5pt; font-size:11pt; line-height:13.2pt; }
    .pv-doc .pv-h2 { position:relative; margin:6pt 0 5.3pt; font-size:11pt; line-height:13.2pt; }
    .pv-doc > :first-child { margin-top:0; }
    .pv-doc .pv-note { margin:0 0 5.5pt; }
    .pv-doc .pv-sub { margin:0 0 5.5pt; font-size:10pt; }
    .pv-gut { position:absolute; left:-68.9pt; top:0; width:60pt; font:700 11pt/13.2pt Arial, Helvetica, sans-serif; }
    .pv-tag { display:block; font:700 6pt/7pt Arial, Helvetica, sans-serif; margin-top:.6pt; }
    .pv-h1 > .pv-tag { position:absolute; left:-68.9pt; top:1.8pt; margin:0; }
    .pv-doc ul, .pv-doc ol { margin:0 0 5.5pt; padding:0; list-style:none; counter-reset:pvn; }
    .pv-doc li { position:relative; padding-left:14.2pt; }
    .pv-doc li > ul, .pv-doc li > ol { margin:0; }
    .pv-doc ul > li::before { content:""; position:absolute; left:0; top:5pt; width:2.4pt; height:2.4pt; background:#000; }
    .pv-doc ul ul > li::before { background:none; border:.6pt solid #000; width:1.8pt; height:1.8pt; }
    .pv-doc ol > li { counter-increment:pvn; }
    .pv-doc ol > li::before { content:counter(pvn) "."; position:absolute; left:0; }
    .pv-doc ol ol > li::before { content:counter(pvn, lower-alpha) "."; }
    .pv-doc table { border-collapse:collapse; width:100%; margin:0 0 5.5pt; font-size:10pt; line-height:12pt; }
    .pv-doc th, .pv-doc td { border:.5pt solid #000; padding:2.5pt 4pt; text-align:left; vertical-align:top; }
    .pv-doc th { font:700 10pt/12pt Arial, Helvetica, sans-serif; background:#E6E6E6; }
    .pv-doc .pv-cap { margin:5pt 0 7pt; font:700 10pt/12pt Arial, Helvetica, sans-serif; color:#231F20; }
    .pv-doc table.dtp { margin:0 0 11pt; font:9pt/13.2pt Arial, Helvetica, sans-serif; color:#231F20; }
    .pv-doc table.dtp th { background:#231F20; color:#fff; border:0; padding:6.4pt 4.5pt 2.6pt; font:700 9pt/13.2pt Arial, Helvetica, sans-serif; }
    .pv-doc table.dtp td { border:0; border-bottom:.6pt solid #000; padding:6.4pt 4.5pt 2.6pt; }
    .pv-doc table.dtp tr:last-child td { border-bottom:1.5pt solid #231F20; }
    .pv-doc figure { margin:0 0 11pt; } .pv-doc figure img { display:block; max-width:100%; height:auto !important; } .pv-doc figure svg { max-width:100%; height:auto; }
    .pv-doc .pv-box { border:.5pt solid #231F20; padding:6pt 8pt 1pt; margin:0 0 11pt; }
    .pv-doc .pv-toc p { margin:0 0 2pt; } .pv-doc .pv-toc .pv-l2 { padding-left:14pt; }
    .pv-doc table[data-linked] { outline:0; }
    .pv-doc b, .pv-doc strong { font-weight:700; } .pv-doc i, .pv-doc em { font-style:italic; }`;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  const NUM = /^(\d+(?:\.\d+)*)\s+(.*)$/;
  const tidy = (s) => (s || '').replace(/\s+/g, ' ').trim();

  /* cfg: page, S, $, esc, icon, docName(), and optionally
       variants [{ id, name }], defaultVariant(), fieldValue(fieldId, variantId), condShows(el, variantId), hide [element ids to hide while previewing] */
  function create(cfg) {
    const { page, S, $, esc } = cfg;
    const variants = cfg.variants && cfg.variants.length ? cfg.variants : null;
    let variant = null;

    /* ----- Turn one content item into publishable HTML ----- */
    function clean(body, vid) {
      const c = body.cloneNode(true);
      const text = (el, sel) => { const n = el.querySelector(sel); return n ? tidy(n.textContent) : ''; };
      /* Dynamic content: conditions are kept or dropped for the variant, fields become their value, data views lose their label bar */
      c.querySelectorAll('.ks-cond').forEach((cd) => {
        if (cfg.condShows && !cfg.condShows(cd, vid)) return cd.remove();
        const inner = cd.querySelector(':scope > .ks-cond-body'); cd.replaceWith(...(inner ? inner.childNodes : []));
      });
      c.querySelectorAll('.ks-field').forEach((f) => f.replaceWith(document.createTextNode(cfg.fieldValue ? cfg.fieldValue(f.dataset.field, vid) : f.textContent)));
      c.querySelectorAll('.ks-dvb').forEach((d) => { d.querySelectorAll('.ks-dvb-head').forEach((h) => h.remove()); d.replaceWith(...d.childNodes); });
      c.querySelectorAll('.ks-dv').forEach((d) => { const first = d.firstElementChild; if (first && first.tagName === 'DIV') first.remove(); d.replaceWith(...d.childNodes); });
      /* Review marks: changes publish as accepted, comments are left out */
      c.querySelectorAll('del, .ks-strip, .ks-cmark, .ks-bookmark').forEach((d) => d.remove());
      c.querySelectorAll('ins, mark').forEach((u) => u.replaceWith(...u.childNodes));
      /* Boxes, contents lists and spreadsheets */
      c.querySelectorAll('.ks-box').forEach((b) => {
        const t = b.querySelector('.ks-box-title'), title = t ? tidy(`${text(t, '.ks-box-num')} ${text(t, '.ks-box-name')}`) : '';
        const box = document.createElement('div'); box.className = 'pv-box';
        if (title) { const p = document.createElement('p'); p.className = 'pv-sub'; p.textContent = title; box.appendChild(p); }
        [...b.childNodes].filter((n) => n !== t).forEach((n) => box.appendChild(n)); b.replaceWith(box);
      });
      c.querySelectorAll('.ks-toc').forEach((tc) => {
        const box = document.createElement('div'); box.className = 'pv-toc pv-box';
        const t = tidy(text(tc, '.ks-toc-title')); if (t) { const p = document.createElement('p'); p.className = 'pv-sub'; p.textContent = t; box.appendChild(p); }
        tc.querySelectorAll('li').forEach((li) => {
          const n = li.querySelector('.n'), p = document.createElement('p');
          p.textContent = tidy((n && tc.dataset.style !== 'plain' ? n.textContent + '  ' : '') + li.textContent.replace(n ? n.textContent : '', ''));
          if (li.classList.contains('l2')) p.className = 'pv-l2'; box.appendChild(p);
        });
        tc.replaceWith(box);
      });
      c.querySelectorAll('.ks-sheet').forEach((sh) => {
        const g = sh.querySelector('.ks-sheet-grid'), n = g ? +((g.getAttribute('style') || '').match(/repeat\((\d+)/) || [])[1] || 0 : 0;
        const cells = g ? [...g.querySelectorAll('.c')].map((x) => x.textContent) : [];
        if (!n || !cells.length) return sh.remove();
        const rows = []; for (let i = 0; i < cells.length; i += n) rows.push(cells.slice(i, i + n));
        const tb = document.createElement('table');
        tb.innerHTML = rows.map((r, i) => `<tr>${r.map((x) => `<${i ? 'td' : 'th'}>${esc(x)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('');
        sh.replaceWith(tb);
      });
      /* Editing attributes and editor classes go. Column widths and image sizes stay. */
      c.querySelectorAll('[contenteditable], [data-cid], [class], [style]').forEach((e) => {
        ['contenteditable', 'data-cid'].forEach((a) => e.removeAttribute(a));
        if (!/^pv-/.test(e.getAttribute('class') || '')) e.removeAttribute('class');
        if (!/^(TABLE|TH|TD|COL|IMG|svg)$/i.test(e.tagName)) e.removeAttribute('style');
      });
      /* Captions publish above the table or figure, in the caption style */
      c.querySelectorAll('table, figure').forEach((el) => {
        const cap = [...el.children].find((k) => /^(CAPTION|FIGCAPTION)$/.test(k.tagName));
        if (cap) { const p = document.createElement('p'); p.className = 'pv-cap'; p.textContent = tidy((cap.dataset.label || '') + cap.textContent); cap.remove(); el.before(p); }
        if (el.tagName === 'TABLE') el.className = el.dataset.ts || '';
      });
      return c;
    }

    /* ----- The whole document ----- */
    function documentHtml(vid) {
      const name = cfg.docName(), ref = (name.match(/\bC\d+\w*$/i) || [''])[0];
      const tag = ref ? `<span class="pv-tag">${esc(ref)}</span>` : '';
      const out = [];
      [...page.children].forEach((ch) => {
        if (ch.classList.contains('ks-snode')) {
          const title = ch.dataset.title || '';
          if (ch.dataset.level === '1') return out.push(`<div class="pv-h1" role="heading" aria-level="1">${ref ? tag : (ch.dataset.num ? `<div class="pv-gut">${esc(ch.dataset.num)}</div>` : '')}${esc(title)}</div>`);
          const m = title.match(NUM);
          return out.push(`<div class="pv-h2" role="heading" aria-level="2"><div class="pv-gut">${esc(m ? m[1] : ch.dataset.num || '')}${tag}</div>${esc(m ? m[2] : title)}</div>`);
        }
        const bodyEl = ch.classList.contains('ks-sec') && ch.querySelector('.ks-body'); if (!bodyEl) return;
        [...clean(bodyEl, vid).children].forEach((el) => {
          if (/^H[1-6]$/.test(el.tagName)) return out.push(`<p class="pv-sub">${el.innerHTML}</p>`);
          if (el.tagName === 'P' && /^\s*System Note:/i.test(el.textContent)) return out.push(`<p class="pv-note">${esc(el.textContent.trim())}</p>`);
          out.push(el.outerHTML);
        });
      });
      return out.join('');
    }

    /* ----- The Edit | Preview switch ----- */
    function close() {
      const o = document.getElementById('pvOverlay'); if (!o) return;
      document.removeEventListener('keydown', o._esc, true); o.remove();
    }
    function show() {
      close();
      if (variants && (!variant || !variants.some((v) => v.id === variant))) variant = cfg.defaultVariant ? cfg.defaultVariant() : variants[0].id;
      const o = document.createElement('div');
      o.id = 'pvOverlay'; o.setAttribute('role', 'region'); o.setAttribute('aria-label', 'Published preview');
      const picker = variants ? `<label>Publish as <select id="pvVariant" aria-label="Publish as">${variants.map((v) => `<option value="${esc(v.id)}" ${v.id === variant ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>` : '';
      o.innerHTML = `<div class="pv-bar"><span>Published preview</span><small>HTML rendition in the published style. Page layout is not shown.${S.dirty && S.dirty.size ? ' Includes unsaved changes.' : ''}</small><span class="sp"></span>${picker}</div>
        <div class="pv-scroll" tabindex="0" aria-label="Published output"><article class="pv-doc"></article></div>`;
      const paint = () => { o.querySelector('.pv-doc').innerHTML = documentHtml(variant); };
      paint();
      if (variants) o.querySelector('#pvVariant').addEventListener('change', (e) => { variant = e.target.value; paint(); });
      $('bodyRow').appendChild(o);
      o._esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setView('edit'); } };
      document.addEventListener('keydown', o._esc, true);
      o.querySelector('.pv-scroll').focus({ preventScroll: true });
    }
    function setView(view, focusBtn = true) {
      const toPreview = view === 'preview';
      document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
      (cfg.hide || []).forEach((id) => { const el = document.getElementById(id); if (el) el.classList.toggle('hidden', toPreview); });
      const banner = document.getElementById('banner'); if (banner) banner.style.display = toPreview ? 'none' : '';
      if (toPreview) show(); else close();
      const btn = document.querySelector(`[data-view="${view}"]`); if (focusBtn && btn) btn.focus();
    }
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
    return { setView, isPreview: () => !!document.getElementById('pvOverlay') };
  }

  window.KSPreview = { create };
})();
