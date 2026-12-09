/* Preview publish: an HTML rendition of what the document looks like when it is published.
   Used by both editors. An Edit | Preview switch in the document header (buttons with data-view="edit" and
   data-view="preview") swaps the editing area for the preview, so the menu and document header stay in place.

   It shows what the content looks like: fonts, headings, clause numbers, lists, tables, captions and figures.
   It does not show page layout (pagination, margins, headers and footers), because a PDF can't be made instantly.
   Styling comes from Baseline.pdf and baseline2.pdf: Times New Roman 11pt body, Arial bold headings, the clause
   number and amendment tag in the left margin, square bullets, DTP's charcoal table style, and captions above
   tables and figures.

   The preview is built from the current page, so it includes unsaved edits.
   Three views: Edit, Split (editor on the left, a live preview on the right, side panels folded away) and Preview (full width).
   In Split the preview refreshes as you type and scrolls to the content item you are working in. Tracked changes show as accepted,
   comments are left out, and dynamic content (fields, conditions, data views) is resolved for the chosen variant.

   Two published styles: 'baseline' (the DTP planning scheme, from Baseline.pdf) and 'myorg' (the MyOrg monthly fact sheet,
   from MyOrg.pdf). Choose with cfg.theme. The MyOrg style covers text, images and tables only: Noto Sans Light 9pt body,
   14pt blue headings, ExtraBold 10pt blue sub-headings, a two-column "label" table and a banded table with a blue header row,
   framed images, and a pale blue box for important information. Layout (columns, cover banner, header and footer) is not previewed. */
(() => {
  const css = `
    #pvOverlay { position:absolute; inset:0; z-index:15; display:flex; flex-direction:column; background:#E9ECF1; }
    #pvOverlay.pv-split { position:relative; inset:auto; z-index:auto; flex:1 1 0; min-width:0; border-left:1px solid #C5CAD3; }
    #pvOverlay.pv-split .pv-scroll { padding:16px 12px 40px; }
    #pvOverlay.pv-split .pv-doc, #pvOverlay.pv-split .pv-doc.pv-myorg { width:auto; max-width:none; box-sizing:border-box; }
    #pvOverlay.pv-split .pv-doc:not(.pv-myorg) { padding-left:108pt; }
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
    /* MyOrg published style (MyOrg.pdf): Noto Sans, blue #006DDB headings, #005A95 table headers */
    .pv-doc.pv-myorg { width:480pt; padding:36px 48px 56px; font:300 9pt/11.7pt "Noto Sans", system-ui, "Segoe UI", Arial, sans-serif; color:#121313; }
    .pv-myorg p { margin:0 0 5.5pt; }
    .pv-myorg .pv-h { margin:16pt 0 6pt; font:300 14pt/17pt "Noto Sans", system-ui, "Segoe UI", Arial, sans-serif; color:#006DDB; }
    .pv-myorg > .pv-h:first-child { margin-top:0; }
    .pv-myorg .pv-sub { margin:8pt 0 5.5pt; font:800 10pt/12pt "Noto Sans", system-ui, "Segoe UI", Arial, sans-serif; color:#005A95; }
    .pv-myorg .pv-cap { margin:8pt 0 5pt; font:600 9pt/11pt "Noto Sans", system-ui, "Segoe UI", Arial, sans-serif; color:#006DDB; }
    .pv-myorg b, .pv-myorg strong { font-weight:600; }
    .pv-myorg ul > li::before { background:#121313; border:0; width:3pt; height:3pt; top:4.4pt; border-radius:50%; }
    .pv-myorg ul ul > li::before { background:none; border:.6pt solid #121313; width:2.4pt; height:2.4pt; }
    .pv-myorg figure { margin:0 0 11pt; }
    .pv-myorg figure img, .pv-myorg figure svg { border:.75pt solid #D9D9D9; padding:6pt; box-sizing:border-box; background:#fff; }
    .pv-myorg table { margin:0 0 11pt; font:300 8pt/10pt "Noto Sans", system-ui, "Segoe UI", Arial, sans-serif; color:#000; }
    .pv-myorg th, .pv-myorg td { border:0; padding:2.5pt 5pt; vertical-align:top; background:none; font:300 8pt/10pt "Noto Sans", system-ui, "Segoe UI", Arial, sans-serif; }
    .pv-myorg th { font-weight:500; }
    .pv-myorg table.pv-tl { border-top:1px solid #000; }
    .pv-myorg table.pv-tl th { width:40%; background:#005A95; color:#fff; text-align:left; }
    .pv-myorg table.pv-tl th, .pv-myorg table.pv-tl td { border-bottom:1px solid #000; }
    .pv-myorg table.pv-tb th { background:#005A95; color:#fff; text-align:center; }
    .pv-myorg table.pv-tb td { text-align:center; border-bottom:1px solid rgba(0,0,0,.4); }
    .pv-myorg table.pv-tb th:first-child, .pv-myorg table.pv-tb td:first-child { text-align:left; }
    .pv-myorg table.pv-tb tr.pv-alt td { background:#DBDBDB; }
    .pv-myorg .pv-box { background:#C5E5F6; border:0; padding:9pt 10pt 4pt; font-size:8pt; line-height:12pt; }
    .pv-myorg .pv-box p { margin:0 0 4pt; } .pv-myorg .pv-box .pv-sub { margin:0 0 4pt; }
    .pv-myorg .pv-toc { background:none; border:.75pt solid #D9D9D9; font-size:9pt; line-height:11.7pt; }
    .pv-doc b, .pv-doc strong { font-weight:700; }
    /* PSO (Victorian Planning Schemes Online) preview style */
    .pv-pso-wrap { max-width:1180px; margin:0 auto; background:#fff; box-shadow:0 1px 6px rgba(0,0,0,.15); font:400 15px/1.55 Arial, Helvetica, system-ui, sans-serif; color:#1A1A1A; }
    .pv-pso-tabs { display:flex; justify-content:center; align-items:center; gap:24px; padding:10px 16px; background:#EBF1F6; border-bottom:1px solid #D5E0EA; font:700 14px/20px Arial, Helvetica, sans-serif; color:#1A1A1A; }
    .pv-pso-tabs span { padding:6px 14px; border-radius:4px; }
    .pv-pso-tabs span.on { background:#fff; border:2px solid #0052A3; color:#0052A3; }
    .pv-pso-grid { display:grid; grid-template-columns:280px 1fr; min-height:640px; }
    #pvOverlay.pv-split .pv-pso-grid { grid-template-columns:1fr; }
    #pvOverlay.pv-split .pv-pso-side { display:none; }
    .pv-pso-side { background:#EBF1F6; border-right:1px solid #D5E0EA; padding:14px 12px; display:flex; flex-direction:column; gap:12px; }
    .pv-pso-search { background:#fff; border:1px solid #C5D0DA; border-radius:4px; padding:8px 10px; font-size:13px; color:#555; }
    .pv-pso-links { font:700 12px/1.6 Arial, Helvetica, sans-serif; color:#017D7D; }
    .pv-pso-tree { background:#95CFD0; border-left:4px solid #017D7D; border-radius:4px; overflow:hidden; }
    .pv-pso-tree button { display:block; width:100%; text-align:left; padding:10px 12px; border:0; border-bottom:1px solid rgba(0,0,0,.18); background:transparent; color:#111; font:600 12px/1.35 Arial, Helvetica, sans-serif; cursor:pointer; }
    .pv-pso-tree button:hover { background:rgba(1,125,125,.15); }
    .pv-pso-tree button.on { background:linear-gradient(90deg, #95CFD0 0%, #017D7D 100%); color:#0B2E2E; }
    .pv-pso-tree button.l2 { padding-left:22px; font-weight:500; }
    .pv-pso-tree button small { display:block; font-size:10px; font-weight:400; opacity:.75; margin-top:2px; }
    .pv-pso-main { padding:28px 36px 48px; }
    .pv-pso-sec { display:grid; grid-template-columns:108px 1fr; gap:24px; margin-bottom:28px; align-items:start; }
    .pv-pso-gut { text-align:right; font-size:13px; line-height:1.45; color:#333; }
    .pv-pso-num { display:block; text-align:center; background:#ECEEF0; color:#1A1A1A; font-weight:700; font-size:14px; padding:4px 8px; border-radius:2px; margin-bottom:6px; }
    .pv-pso-body h1, .pv-pso-body .pv-h1 { margin:0 0 12px; font:700 22px/1.25 Arial, Helvetica, sans-serif; color:#1A1A1A; text-transform:uppercase; }
    .pv-pso-body h2, .pv-pso-body .pv-h2 { margin:0 0 10px; font:700 18px/1.3 Arial, Helvetica, sans-serif; color:#1A1A1A; }
    .pv-pso-body .pv-sub { margin:14px 0 8px; font:700 15px/1.4 Arial, Helvetica, sans-serif; color:#1A1A1A; }
    .pv-pso-body p { margin:0 0 12px; }
    .pv-pso-body ul { margin:0 0 14px; padding:0; list-style:none; }
    .pv-pso-body ul > li { position:relative; padding-left:20px; margin-bottom:8px; }
    .pv-pso-body ul > li::before { content:""; position:absolute; left:2px; top:8px; width:6px; height:6px; background:#5D748B; }
    .pv-pso-body ol { margin:0 0 14px; padding-left:22px; }
    .pv-pso-body ol > li { margin-bottom:8px; }
    .pv-pso-body table { border-collapse:collapse; width:100%; margin:12px 0 16px; font-size:14px; line-height:1.45; }
    .pv-pso-body th { background:#017D7D; color:#fff; font-weight:700; padding:8px 10px; text-align:left; border:1px solid #017D7D; }
    .pv-pso-body td { padding:8px 10px; border:1px solid #D5E0EA; vertical-align:top; }
    .pv-pso-body .pv-cap { font:700 14px/1.4 Arial, Helvetica, sans-serif; color:#017D7D; margin:12px 0 6px; }
    .pv-pso-body .pv-note { font-style:italic; color:#4A5568; background:#F4F7FA; border-left:3px solid #017D7D; padding:8px 12px; margin:10px 0; }
    .pv-pso-body figure { margin:12px 0 16px; } .pv-pso-body figure img, .pv-pso-body figure svg { max-width:100%; height:auto; }
 .pv-doc i, .pv-doc em { font-style:italic; }`;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  const NUM = /^(\d+(?:\.\d+)*)\s+(.*)$/;
  const tidy = (s) => (s || '').replace(/\s+/g, ' ').trim();

  /* cfg: page, S, $, esc, icon, docName(), and optionally
       variants [{ id, name }], defaultVariant(), fieldValue(fieldId, variantId), condShows(el, variantId), hide [element ids to hide while previewing] */
  function create(cfg) {
    const { page, S, $, esc } = cfg;
    const variants = cfg.variants && cfg.variants.length ? cfg.variants : null;
    const formats = cfg.formats && cfg.formats.length ? cfg.formats : null;
    let fmt = formats ? formats[0].id : (cfg.theme || 'baseline');
    const myorg = cfg.theme === 'myorg';
    if (myorg && !document.getElementById('pvFonts')) { // Noto Sans for the MyOrg style; the preview falls back to the system font offline
      const l = document.createElement('link'); l.id = 'pvFonts'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans:wght@300;500;600;800&display=swap'; document.head.appendChild(l);
    }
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
        const t = b.querySelector('.ks-box-title'), title = t ? tidy(myorg ? text(t, '.ks-box-name') : `${text(t, '.ks-box-num')} ${text(t, '.ks-box-name')}`) : '';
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
        if (el.tagName === 'TABLE') el.className = myorg ? '' : (el.dataset.ts || '');
      });
      if (myorg) c.querySelectorAll('table').forEach((t) => {
        const rows = [...t.rows];
        /* A table whose rows each start with a header cell is a label table (Key Facts). Anything else has a header row and bands. */
        const label = rows.length && rows.every((r) => r.cells[0] && r.cells[0].tagName === 'TH' && [...r.cells].slice(1).every((x) => x.tagName === 'TD'));
        t.className = label ? 'pv-tl' : 'pv-tb';
        if (!label) rows.forEach((r, i) => { if (i > 0 && i % 2 === 0) r.className = 'pv-alt'; });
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
          if (myorg) return; // the published fact sheet shows the content headings, not the structure's grouping headings
          const title = ch.dataset.title || '';
          if (ch.dataset.level === '1') return out.push(`<div class="pv-h1" role="heading" aria-level="1">${ref ? tag : (ch.dataset.num ? `<div class="pv-gut">${esc(ch.dataset.num)}</div>` : '')}${esc(title)}</div>`);
          const m = title.match(NUM);
          return out.push(`<div class="pv-h2" role="heading" aria-level="2"><div class="pv-gut">${esc(m ? m[1] : ch.dataset.num || '')}${tag}</div>${esc(m ? m[2] : title)}</div>`);
        }
        const bodyEl = ch.classList.contains('ks-sec') && ch.querySelector('.ks-body'); if (!bodyEl) return;
        const first = out.length; // the first element of each content item carries its id, so Split can scroll to it
        [...clean(bodyEl, vid).children].forEach((el) => {
          if (myorg && /^H[12]$/.test(el.tagName)) return out.push(`<p class="pv-h" role="heading" aria-level="2">${el.innerHTML}</p>`);
          if (/^H[1-6]$/.test(el.tagName)) return out.push(`<p class="pv-sub">${el.innerHTML}</p>`);
          if (el.tagName === 'P' && /^\s*System Note:/i.test(el.textContent)) return out.push(`<p class="pv-note">${esc(el.textContent.trim())}</p>`);
          out.push(el.outerHTML);
        });
        if (out.length > first && ch.dataset.sec) out[first] = out[first].replace(/^<([a-zA-Z0-9]+)/, `<$1 data-sec="${esc(ch.dataset.sec)}"`);
      });
      return out.join('');
    }


    function psoHtml(vid) {
      const name = cfg.docName(), ref = (name.match(/\bC\d+\w*$/i) || ['C49arat'])[0];
      const dateStr = '03/12/2026';
      const nav = [], secs = [];
      let cur = null;
      const flush = () => { if (cur) { secs.push(cur); cur = null; } };
      [...page.children].forEach((ch) => {
        if (ch.classList.contains('ks-snode')) {
          flush();
          const title = ch.dataset.title || '', num = ch.dataset.num || '', lvl = ch.dataset.level || '1';
          const m = title.match(NUM);
          const code = m ? m[1] : num || '42.03';
          const heading = m ? m[2] : title;
          const sid = 'pso-' + secs.length;
          nav.push({ sid, code, heading, lvl });
          cur = { sid, code, heading, lvl, html: [], secId: '' };
          return;
        }
        const bodyEl = ch.classList.contains('ks-sec') && ch.querySelector('.ks-body'); if (!bodyEl) return;
        if (!cur) {
          const title = ch.dataset.title || 'Clause';
          const m = title.match(NUM);
          const sid = 'pso-' + secs.length;
          nav.push({ sid, code: m ? m[1] : '', heading: m ? m[2] : title, lvl: '2' });
          cur = { sid, code: m ? m[1] : '', heading: m ? m[2] : title, lvl: '2', html: [], secId: ch.dataset.sec || '' };
        } else if (!cur.secId && ch.dataset.sec) {
          cur.secId = ch.dataset.sec;
        }
        [...clean(bodyEl, vid).children].forEach((el) => {
          if (/^H[1-6]$/.test(el.tagName)) return cur.html.push(`<p class="pv-sub">${el.innerHTML}</p>`);
          if (el.tagName === 'P' && /^\s*System Note:/i.test(el.textContent)) return cur.html.push(`<p class="pv-note">${esc(el.textContent.trim())}</p>`);
          cur.html.push(el.outerHTML);
        });
      });
      flush();
      const tree = nav.map((n, i) => `<button type="button" data-pso-go="${n.sid}" class="${n.lvl === '2' ? 'l2 ' : ''}${i === 0 ? 'on' : ''}">${esc(n.code ? n.code + '  ' : '')}${esc(n.heading)}<small>LPP</small></button>`).join('');
      const body = secs.map((sc) => `<section id="${sc.sid}" ${sc.secId ? `data-sec="${esc(sc.secId)}"` : ''} class="pv-pso-sec">
        <div class="pv-pso-gut">${sc.code ? `<span class="pv-pso-num">${esc(sc.code)}</span>` : ''}<div>${dateStr}</div><div>${esc(ref)}</div></div>
        <div class="pv-pso-body"><div class="${sc.lvl === '1' ? 'pv-h1' : 'pv-h2'}" role="heading" aria-level="${sc.lvl}">${esc(sc.heading)}</div>${sc.html.join('')}</div>
      </section>`).join('');
      return `<div class="pv-pso-wrap">
        <div class="pv-pso-tabs"><span class="on">Ordinance</span><span>Maps</span><span>Incorporated documents</span><span>Amendments</span><span>Histories</span></div>
        <div class="pv-pso-grid">
          <aside class="pv-pso-side">
            <div class="pv-pso-search">keyword, clause number or amendment number</div>
            <div class="pv-pso-links"><div>Advanced search options &rarr;</div><div>Download planning scheme and amendment list &#9662;</div></div>
            <div class="pv-pso-tree">${tree}</div>
          </aside>
          <div class="pv-pso-main">${body}</div>
        </div>
      </div>`;
    }

    /* ----- The Edit | Preview switch ----- */
    let split = false;
    const close = () => {
      const o = document.getElementById('pvOverlay'); if (!o) return;
      document.removeEventListener('keydown', o._esc, true); if (o._mo) o._mo.disconnect(); if (o._off) o._off(); clearTimeout(o._t); o.remove();
    };
    function show(side) {
      close();
      if (variants && (!variant || !variants.some((v) => v.id === variant))) variant = cfg.defaultVariant ? cfg.defaultVariant() : variants[0].id;
      const o = document.createElement('div');
      o.id = 'pvOverlay'; o.setAttribute('role', 'region'); o.setAttribute('aria-label', side ? 'Live published preview' : 'Published preview');
      if (side) o.classList.add('pv-split');
      const picker = variants ? `<label>Publish as <select id="pvVariant" aria-label="Publish as">${variants.map((v) => `<option value="${esc(v.id)}" ${v.id === variant ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>` : '';
      const fmtPicker = formats ? `<label>Format <select id="pvFormat" aria-label="Preview format">${formats.map((f) => `<option value="${esc(f.id)}" ${f.id === fmt ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label>` : '';
      const note = side ? 'Updates as you type.' : `HTML rendition in the ${myorg ? 'MyOrg' : 'published'} style. Page layout is not shown.${S.dirty && S.dirty.size ? ' Includes unsaved changes.' : ''}`;
      o.innerHTML = `<div class="pv-bar"><span>${side ? 'Live preview' : 'Published preview'}</span><small>${note}</small><span class="sp"></span>${fmtPicker}${picker}</div>
        <div class="pv-scroll" tabindex="0" aria-label="Published output"><div id="pvHost"></div></div>`;
      const sc = o.querySelector('.pv-scroll');
      const paint = () => {
        const top = sc.scrollTop, host = o.querySelector('#pvHost');
        if (fmt === 'pso') {
          host.innerHTML = psoHtml(variant);
          host.querySelectorAll('[data-pso-go]').forEach((b) => b.addEventListener('click', () => {
            host.querySelectorAll('[data-pso-go]').forEach((x) => x.classList.remove('on'));
            b.classList.add('on');
            const tgt = host.querySelector('#' + b.dataset.psoGo);
            if (tgt) tgt.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }));
        } else {
          host.innerHTML = `<article class="pv-doc${myorg ? ' pv-myorg' : ''}">${documentHtml(variant)}</article>`;
        }
        sc.scrollTop = top;
      };
      paint();
      if (variants) o.querySelector('#pvVariant').addEventListener('change', (e) => { variant = e.target.value; paint(); });
      if (formats) o.querySelector('#pvFormat').addEventListener('change', (e) => { fmt = e.target.value; paint(); });
      if (side) {
        /* Beside the document: between the editing column and the right panel */
        const right = document.getElementById('panel'); const handle = $('bodyRow').querySelector('.ks-split-right');
        ($('bodyRow')).insertBefore(o, handle || right || null);
        /* Redraw shortly after the document changes (typing, formatting, table edits, accepting changes) */
        const later = () => { clearTimeout(o._t); o._t = setTimeout(paint, 250); };
        o._mo = new MutationObserver(later);
        o._mo.observe(page, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style', 'data-ts', 'src', 'width', 'height', 'data-numbering', 'data-caption'] });
        /* Scroll the preview to the content item being worked in */
        let lastSec = null;
        const follow = (e) => {
          const sec = e.target.closest && e.target.closest('.ks-sec'); if (!sec || !sec.dataset.sec || sec.dataset.sec === lastSec) return;
          lastSec = sec.dataset.sec;
          const t = [...o.querySelectorAll('[data-sec]')].find((x) => x.dataset.sec === lastSec); if (!t) return;
          sc.scrollTo({ top: Math.max(0, t.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 16), behavior: 'smooth' });
        };
        page.addEventListener('focusin', follow); page.addEventListener('click', follow);
        o._off = () => { page.removeEventListener('focusin', follow); page.removeEventListener('click', follow); };
        return;
      }
      $('bodyRow').appendChild(o);
      o._esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setView('edit'); } };
      document.addEventListener('keydown', o._esc, true);
      sc.focus({ preventScroll: true });
    }
    function setView(view, focusBtn = true) {
      const toPreview = view === 'preview', toSplit = view === 'split';
      document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
      (cfg.hide || []).forEach((id) => { const el = document.getElementById(id); if (el) el.classList.toggle('hidden', toPreview); });
      const banner = document.getElementById('banner'); if (banner) banner.style.display = toPreview ? 'none' : '';
      /* Side by side needs the width, so the Contents and context panels fold away and come back afterwards */
      const api = window.KSPanels && window.KSPanels.api;
      if (api) { if (toSplit) api.suspend(); else api.resume(); }
      split = toSplit;
      if (toPreview) show(false); else if (toSplit) show(true); else close();
      const btn = document.querySelector(`[data-view="${view}"]`); if (focusBtn && btn) btn.focus();
    }
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
    return { setView, isPreview: () => !!document.getElementById('pvOverlay'), isSplit: () => split };
  }

  window.KSPreview = { create };
})();
