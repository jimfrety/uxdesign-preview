/* AI assistant for the editors (prototype).
   Everything here is simulated with simple rules and a small hand-written phrase list. No text leaves the browser and no AI model is called.
   The aim is to show how the tools would sit in the editor and what the author would see and control.
   - AI assistant rail tab: Readability, Consistency checker, Similar content, Content creator chat
   - AI translation assistant, shown in the Translations tab (full editor only)
   Nothing changes in a document until the author accepts it, and every change is recorded as a tracked change when Track changes is on. */
window.KSEditorAI = (function () {
  'use strict';
  const DATA = () => window.KSEditorAIData || { REPO: [], TM: {} };

  /* ---------- Text helpers ---------- */
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const wordsOf = (t) => t.match(/[A-Za-z0-9'’%$.-]*[A-Za-z0-9][A-Za-z0-9'’%$.-]*/g) || [];
  const sentsOf = (t) => norm(t).split(/(?<=[.!?])\s+/).filter(Boolean);
  const syl = (w) => { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); const m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1; };
  const stats = (text) => {
    const t = norm(text), w = t.match(/[A-Za-z']+/g) || [], sn = Math.max(1, (t.match(/[.!?]+(\s|$)/g) || []).length || (w.length ? 1 : 0));
    const sy = w.reduce((a, x) => a + syl(x), 0);
    const g = w.length < 8 ? null : Math.max(1, Math.round(0.39 * (w.length / sn) + 11.8 * (sy / w.length) - 15.59));
    return { words: w.length, sentences: sn, grade: g, avgSentence: w.length ? Math.round((w.length / sn) * 10) / 10 : 0, longWords: w.filter((x) => syl(x) >= 3 && x.length >= 9).length };
  };
  /* Inline objects (data fields, links, comments, other people's changes) become placeholders while text is rewritten, so they are kept */
  const TOK = /\uE000(\d+)\uE001/g;
  const tokenise = (el) => { const els = []; let s = ''; el.childNodes.forEach((n) => { if (n.nodeType === 3) s += n.nodeValue; else if (n.nodeType === 1) { els.push(n); s += `\uE000${els.length - 1}\uE001`; } }); return { s: norm(s), els }; };
  const visible = (s, els) => s.replace(TOK, (m, i) => els[+i].textContent);
  const gradeTone = (g) => (g == null ? 'neutral' : g <= 8 ? 'success' : g <= 12 ? 'warning' : 'error');
  const STOP = new Set('a an the of and or to in on for at by with from as is are was were be been it its this that these those which who will would can could should may might has have had do does did not no we you your our their they them he she i if then than so such into over under about up down out more most other some any all each per also only very'.split(' '));
  const tokens = (t) => (t.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []).filter((x) => !STOP.has(x)).map((x) => x.replace(/(?:ing|ed|es|s)$/, ''));

  /* Plain words for readability suggestions */
  const SWAP = [
    ['utilise', 'use'], ['utilize', 'use'], ['utilising', 'using'], ['commence', 'start'], ['commencing', 'starting'], ['terminate', 'end'], ['subsequent to', 'after'], ['prior to', 'before'],
    ['in the event that', 'if'], ['in order to', 'to'], ['with regard to', 'about'], ['with respect to', 'about'], ['in respect of', 'for'], ['pursuant to', 'under'], ['notwithstanding', 'despite'],
    ['approximately', 'about'], ['demonstrate', 'show'], ['demonstrates', 'shows'], ['facilitate', 'help with'], ['endeavour to', 'try to'], ['ascertain', 'find out'], ['obtain', 'get'],
    ['additional', 'more'], ['sufficient', 'enough'], ['numerous', 'many'], ['remainder', 'rest'], ['assist', 'help'], ['purchase', 'buy'], ['require', 'need'], ['requirements', 'needs'],
    ['a number of', 'several'], ['at this point in time', 'now'], ['due to the fact that', 'because'], ['for the purpose of', 'to'], ['has the ability to', 'can'], ['minimise', 'reduce'], ['minimising', 'reducing'], ['intrusion of', 'impact of'], ['is able to', 'can'],
  ];
  const CONNECT = [['; ', ''], [', while ', 'Meanwhile, '], [', whereas ', 'In contrast, '], [', although ', 'However, '], [', but ', 'But '], [', which means ', 'This means '], [', and ', 'It also '], [' by limiting ', 'It does this by limiting '], [' unless ', 'Unless '], [', whether ', 'This applies whether ']];
  const simplify = (t) => {
    let s = norm(t);
    SWAP.forEach(([f, to]) => { s = s.replace(new RegExp('\\b' + f + '\\b', 'gi'), (m) => (m[0] === m[0].toUpperCase() ? cap(to) : to)); });
    return sentsOf(s).map(splitLong).join(' ');
  };
  function splitLong(sent) {
    if (wordsOf(sent).length <= 24 || /:\s*$/.test(sent)) return sent;
    let best = null;
    CONNECT.forEach(([con, rep]) => {
      let from = 0, i;
      while ((i = sent.indexOf(con, from)) >= 0) {
        from = i + 1;
        const a = sent.slice(0, i), b = sent.slice(i + con.length);
        if (wordsOf(a).length < 7 || wordsOf(b).length < 7) continue;
        const score = Math.abs(i - sent.length / 2);
        if (!best || score < best.score) best = { con, rep, a, b, score };
      }
    });
    if (!best) return sent;
    return best.a.replace(/[,;:\s]+$/, '') + '. ' + cap(best.rep + best.b);
  }

  /* Word level difference, used to highlight what an edit changes */
  const diffHtml = (a, b, esc) => {
    const A = a.split(' '), B = b.split(' ');
    const dp = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
    for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const keep = new Set();
    let i = 0, j = 0;
    while (i < A.length && j < B.length) { if (A[i] === B[j]) { keep.add(j); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
    return B.map((w, k) => (keep.has(k) ? esc(w) : `<mark class="bg-[#D5F0DB] text-light-on-surface rounded-sm px-0.5">${esc(w)}</mark>`)).join(' ');
  };

  /* ---------- Heading, spelling and number rules for the consistency checker ---------- */
  const SMALL = new Set(['a', 'an', 'the', 'of', 'and', 'or', 'to', 'in', 'on', 'for', 'at', 'by', 'with', 'from', 'as', 'is', 'vs']);
  const PROPER = new Set(['MyOrg', 'Keystone', 'Australia', 'Australian', 'Victoria', 'Victorian', 'Grampians', 'Council']);
  const headCase = (txt) => {
    const toks = txt.replace(/:\s*$/, '').split(/[\s-]+/).filter(Boolean);
    if (toks.length < 2) return null;
    const rest = toks.slice(1).filter((t) => !SMALL.has(t.toLowerCase()) && /^[A-Za-z]/.test(t) && !/^[A-Z]{2,}$/.test(t));
    if (!rest.length) return null;
    const n = rest.filter((t) => /^[A-Z]/.test(t)).length;
    return n === rest.length ? 'title' : n === 0 ? 'sentence' : null;
  };
  const toSentence = (txt) => { let k = 0; return txt.replace(/[A-Za-z][A-Za-z']*/g, (w) => { const first = k++ === 0; if (first || PROPER.has(w) || /^[A-Z]{2,}$/.test(w)) return w; return w.toLowerCase(); }); };
  const AUSPELL = [['organization', 'organisation'], ['organize', 'organise'], ['program', 'programme', 'skip'], ['color', 'colour'], ['center', 'centre'], ['favor', 'favour'], ['behavior', 'behaviour'], ['analyze', 'analyse'], ['optimize', 'optimise'], ['minimize', 'minimise'], ['maximize', 'maximise'], ['recognize', 'recognise'], ['license', 'licence', 'skip'], ['defense', 'defence'], ['fulfill', 'fulfil'], ['catalog', 'catalogue']];
  const NUMWORDS = { 'per cent': 'per cent', percent: 'per cent' };

  /* ---------- The module ---------- */
  function create(c) {
    const { page, S, $, esc, icon, chip, secEl, bodyOf, isEditing, lockItem, touch, flashEl, goItem, ME, DOC } = c;
    const head = (...a) => c.head(...a);
    const full = !!(S.ext && S.ext.transl && c.edition !== 'dtp');
    const REPO = () => DATA().REPO.filter((r) => !r.only || r.only === (c.edition === 'dtp' ? 'dtp' : 'full'));

    S.ai = {
      tool: 'read', target: 8, rw: null, cons: null, ignored: new Set(), openCmp: null,
      chat: [{ role: 'ai', text: 'Hi, I am your content assistant. Tell me what you need, or choose an idea below. I write a draft for you to check. Nothing goes into the document until you choose Insert.' }],
      tr: { target: '', scope: 'all', drafts: null, locale: '' },
    };

    /* ---------- Document access ---------- */
    /* System notes are generated by Keystone, so the assistant leaves them alone */
    const allSecs = () => [...page.querySelectorAll('section.ks-sec')].filter((s) => s.dataset.kind !== 'dataview' && !/^sn_/.test(s.dataset.sec));
    const selSec = () => {
      if (S.sel.kind === 'document') return null;
      const id = S.sel.secId || S.sel.id, s = id && secEl(id);
      return s && s.matches('section.ks-sec') ? s : null;
    };
    const textOf = (el) => { const k = el.cloneNode(true); k.querySelectorAll('del, .ks-cond-head, .ks-strip, style, script').forEach((x) => x.remove()); return norm(k.textContent); };
    const PROSE = 'p, li';
    const proseBlocks = (sec) => { const b = bodyOf(sec); return b ? [...b.querySelectorAll(PROSE)].filter((e) => !e.querySelector('p, li, ul, ol, table') && !e.closest('.ks-cond-head') && !e.closest('table') && textOf(e)) : []; };
    const proseText = (sec) => proseBlocks(sec).map(textOf).join(' ');
    const itemTitle = (sec) => sec.dataset.title || sec.dataset.sec;
    /* Items with the same title can sit under different document sections, for example Schedule 1 and Schedule 2 */
    const ctxOf = (sec) => { let e = sec.previousElementSibling; while (e && !(e.classList.contains('ks-snode') && e.dataset.level === '1')) e = e.previousElementSibling; return e ? e.dataset.title : ''; };
    const dupTitle = (sec) => allSecs().filter((x) => x.dataset.title === sec.dataset.title).length > 1;
    const itemLabel = (sec) => (dupTitle(sec) && ctxOf(sec) ? `${itemTitle(sec)} (${ctxOf(sec)})` : itemTitle(sec));
    const rerender = () => { const pb = $('panelBody'), top = pb ? pb.scrollTop : 0; c.renderPanel(); const n = $('panelBody'); if (n) n.scrollTop = top; };

    /* Make sure the author can change an item, locking it for them when needed */
    function ensureEditing(sec) {
      if (!sec) return false;
      if (isEditing(sec)) return true;
      lockItem(sec.dataset.sec); /* explains by itself when the item is locked by someone else or to a group */
      return isEditing(sec);
    }
    const stamp = (tag, text) => `<${tag} data-author="${esc(ME)}" data-t="now">${esc(text)}</${tag}>`;
    function setBlockHtml(el, html) {
      if (S.track) el.innerHTML = `<del data-author="${esc(ME)}" data-t="now">${el.innerHTML}</del><ins data-author="${esc(ME)}" data-t="now">${html}</ins>`; else el.innerHTML = html;
    }
    function replaceInBlock(el, from, to) {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('del') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
      let n;
      while ((n = w.nextNode())) {
        const i = n.nodeValue.indexOf(from);
        if (i < 0) continue;
        if (!S.track) { n.nodeValue = n.nodeValue.slice(0, i) + to + n.nodeValue.slice(i + from.length); return true; }
        const after = n.splitText(i + from.length), mid = n.splitText(i);
        const holder = document.createElement('span');
        holder.innerHTML = stamp('del', from) + stamp('ins', to);
        mid.replaceWith(...holder.childNodes);
        void after;
        return true;
      }
      return false;
    }
    function appendText(el, add) {
      if (S.track) { el.insertAdjacentHTML('beforeend', stamp('ins', add)); return true; }
      el.appendChild(document.createTextNode(add)); return true;
    }

    /* ---------- Small UI helpers ---------- */
    const btn = (a, label, ic, kind = 'secondary', extra = '', small = false) => `<button type="button" data-ai="${a}" ${extra} class="inline-flex items-center justify-center gap-xs ${small ? 'px-sm py-0.5' : 'px-md py-xs'} rounded-sm text-label-md disabled:opacity-40 disabled:cursor-not-allowed ${kind === 'primary' ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-hover' : kind === 'link' ? 'text-light-primary hover:underline' : 'border border-light-outline text-light-on-surface hover:bg-light-surface-subtle'}">${ic ? icon(ic, 16) : ''}${label}</button>`;
    const note = (t, ic = 'info') => `<p class="flex items-start gap-xs text-body-sm text-light-on-surface-variant mb-md">${icon(ic, 16, 'mt-0.5 shrink-0')}<span>${t}</span></p>`;
    const needItem = (t) => `<div class="rounded-md border border-dashed border-light-outline p-md text-body-sm text-light-on-surface-variant mb-md">${t}</div>`;
    const sectionHead = (t, extra = '') => `<div class="flex items-center justify-between mt-lg mb-xs"><h4 class="text-label-lg">${t}</h4>${extra}</div>`;

    /* =====================================================================
       1. Readability: assess, then suggest plainer wording
       ===================================================================== */
    function readHtml() {
      const sec = selSec(), tgt = S.ai.target;
      const grades = allSecs().map((s) => ({ s, st: stats(proseText(s)) })).filter((x) => x.st.words);
      const over = grades.filter((x) => x.st.grade != null && x.st.grade > tgt);
      const sel = `<div class="flex items-center gap-sm mb-md"><label for="aiTarget" class="text-label-md text-light-on-surface-variant">Target reading level</label>
        <select id="aiTarget" data-ai-sel="grade" class="rounded-sm border border-light-outline text-body-sm py-0.5 focus:border-light-primary focus:ring-0">${[6, 7, 8, 9, 10, 12].map((g) => `<option value="${g}" ${g === tgt ? 'selected' : ''}>Grade ${g}${g === 8 ? ' (general public)' : ''}</option>`).join('')}</select></div>`;
      let top = '';
      if (!sec) top = needItem('Select a content item to assess its reading level, or choose one from the list below.');
      else {
        const st = stats(proseText(sec));
        if (!st.words) top = needItem(`${esc(itemTitle(sec))} has no sentences to assess.`);
        else {
          const long = proseBlocks(sec).flatMap((b) => sentsOf(textOf(b))).filter((x) => wordsOf(x).length > 24).sort((a, b) => wordsOf(b).length - wordsOf(a).length).slice(0, 3);
          const ok = st.grade != null && st.grade <= tgt;
          top = `<div class="rounded-md border border-light-outline-subtle p-md mb-md">
            <div class="flex items-center justify-between gap-sm"><p class="text-body-md font-semibold truncate">${esc(itemTitle(sec))}</p>${st.grade == null ? chip('Too short to grade', 'neutral') : chip(`Grade ${st.grade}`, gradeTone(st.grade))}</div>
            <p class="text-body-sm text-light-on-surface-variant mt-xs">${st.grade == null ? 'Add a few more sentences to see a grade.' : ok ? `Meets your target of grade ${tgt}.` : `${st.grade - tgt} ${st.grade - tgt === 1 ? 'grade' : 'grades'} above your target of grade ${tgt}.`}</p>
            <dl class="grid grid-cols-[1fr_auto] gap-x-md gap-y-xs mt-sm text-body-sm"><dt class="text-light-on-surface-variant">Words</dt><dd>${st.words}</dd><dt class="text-light-on-surface-variant">Average sentence</dt><dd>${st.avgSentence} words</dd><dt class="text-light-on-surface-variant">Hard words (9+ letters, 3+ syllables)</dt><dd>${st.longWords}</dd></dl>
            ${long.length ? `<p class="text-label-md text-light-on-surface-variant mt-sm mb-xs">Longest sentences</p><ul class="flex flex-col gap-xs">${long.map((l) => `<li class="text-body-sm border-l-2 border-light-warning pl-sm"><span class="text-light-on-surface-variant">${wordsOf(l).length} words:</span> ${esc(l.length > 120 ? l.slice(0, 117) + '\u2026' : l)}</li>`).join('')}</ul>` : ''}
            <div class="mt-md">${btn('rw-run', 'Suggest plainer wording', 'auto_fix_high', 'primary', st.grade == null ? 'disabled' : '')}</div></div>`;
          const rw = S.ai.rw;
          if (rw && rw.secId === sec.dataset.sec) top += rewriteHtml(rw);
        }
      }
      const list = `${sectionHead('All content items', `<span class="text-body-sm text-light-on-surface-variant">${over.length} above target</span>`)}
        <ul class="flex flex-col">${grades.map(({ s, st }) => `<li><button type="button" data-ai="go" data-id="${s.dataset.sec}" class="w-full flex items-center justify-between gap-sm py-xs px-xs rounded-sm text-left hover:bg-light-surface-subtle"><span class="text-body-sm truncate" title="${esc(itemLabel(s))}">${esc(itemLabel(s))}</span>${st.grade == null ? chip('-', 'neutral') : chip(`Grade ${st.grade}`, st.grade <= tgt ? 'success' : st.grade <= tgt + 3 ? 'warning' : 'error')}</button></li>`).join('')}</ul>`;
      return sel + top + list;
    }
    function rewriteHtml(rw) {
      const pending = rw.items.filter((i) => i.state === 'pending');
      const done = rw.items.filter((i) => i.state === 'done').length;
      if (!rw.items.length) return rw.grade != null && rw.grade > S.ai.target
        ? `<div class="rounded-md bg-light-warning-container text-light-on-warning-container p-md text-body-sm mb-md">${icon('info', 18)} I could not find simple fixes. The sentences are already short and the words are specific. A writer will need to reword this item.</div>`
        : `<div class="rounded-md bg-light-success-container text-light-on-success-container p-md text-body-sm mb-md">${icon('check_circle', 18)} Nothing to simplify. The wording is already plain.</div>`;
      const g0 = stats(rw.items.map((i) => i.orig).join(' ')).grade, g1 = stats(rw.items.map((i) => i.nv).join(' ')).grade;
      return `<div class="mb-md"><div class="flex items-center justify-between mb-xs"><h4 class="text-label-lg">Suggestions (${pending.length} to review)</h4>
        ${pending.length ? btn('rw-all', 'Accept all', 'done_all', 'link', '', true) : ''}</div>
        <p class="text-body-sm text-light-on-surface-variant mb-sm">${g0 != null && g1 != null && g0 !== g1 ? `These changes take the paragraphs from grade ${g0} to about grade ${g1}.` : 'Shorter sentences and plainer words.'} Changed words are highlighted.${done ? ` ${done} accepted.` : ''}</p>
        <ul class="flex flex-col gap-sm">${rw.items.map((it, n) => {
          if (it.state === 'done') return `<li class="rounded-md bg-light-success-container text-light-on-success-container p-sm text-body-sm flex items-center gap-xs">${icon('check_circle', 16)} Accepted${S.track ? ' as a tracked change' : ''}.</li>`;
          if (it.state === 'skipped') return `<li class="rounded-md bg-light-surface-subtle p-sm text-body-sm text-light-on-surface-muted">Skipped.</li>`;
          if (it.state === 'stale') return `<li class="rounded-md bg-light-warning-container text-light-on-warning-container p-sm text-body-sm">This paragraph changed since the suggestion was made. Suggest again.</li>`;
          return `<li class="rounded-md border border-light-outline-subtle p-sm"><p class="text-body-sm text-light-on-surface-muted line-through decoration-light-outline">${esc(it.orig)}</p>
            <p class="text-body-sm mt-xs">${diffHtml(it.orig, it.nv, esc)}</p>
            <div class="flex items-center justify-between mt-sm"><span class="text-body-sm text-light-on-surface-variant">${it.g0 != null ? `Grade ${it.g0}` : ''}${it.g0 != null && it.g1 != null ? ' \u2192 ' : ''}${it.g1 != null ? `${it.g1}` : ''}</span>
            <span class="flex gap-xs">${btn('rw-skip', 'Skip', '', 'secondary', `data-i="${n}"`, true)}${btn('rw-accept', 'Accept', 'check', 'primary', `data-i="${n}"`, true)}</span></div></li>`;
        }).join('')}</ul></div>`;
    }
    function rwRun() {
      const sec = selSec(); if (!sec) return;
      const items = proseBlocks(sec).filter((el) => !el.querySelector('del')).map((el) => {
        const { s: src, els } = tokenise(el), next = simplify(src), orig = visible(src, els), nv = visible(next, els);
        return { el, html0: el.innerHTML, src, next, els, orig, nv, g0: stats(orig).grade, g1: stats(nv).grade, state: 'pending' };
      }).filter((i) => i.next !== i.src && wordsOf(i.orig).length >= 8);
      S.ai.rw = { secId: sec.dataset.sec, items, grade: stats(proseText(sec)).grade };
      rerender();
    }
    function rwApply(idxs) {
      const rw = S.ai.rw, sec = rw && secEl(rw.secId);
      if (!sec || !ensureEditing(sec)) return;
      const hit = [];
      idxs.forEach((i) => {
        const it = rw.items[i];
        if (!it || it.state !== 'pending') return;
        if (!it.el.isConnected || it.el.innerHTML !== it.html0) { it.state = 'stale'; return; }
        const html = esc(it.next).replace(TOK, (m, k) => it.els[+k].outerHTML);
        it.prev = it.el.innerHTML; setBlockHtml(it.el, html); it.html0 = it.el.innerHTML; it.state = 'done'; hit.push(it);
      });
      if (!hit.length) { rerender(); return; }
      touch(sec); if (c.updateReading) c.updateReading();
      rerender();
      KS.toast(`${hit.length} ${hit.length === 1 ? 'paragraph' : 'paragraphs'} rewritten in ${itemTitle(sec)}.`, {
        duration: 8000,
        action: { label: 'Undo', onClick: () => { hit.forEach((it) => { if (it.el.isConnected) { it.el.innerHTML = it.prev; it.html0 = it.prev; } it.state = 'pending'; }); touch(sec); if (c.updateReading) c.updateReading(); rerender(); } },
      });
    }

    /* =====================================================================
       2. Consistency checker
       ===================================================================== */
    function runChecks() {
      const out = [];
      const secs = allSecs();
      const add = (f) => out.push(f);
      /* Heading style: follow the style most headings use */
      const heads = [];
      secs.forEach((s) => [...bodyOf(s).querySelectorAll('h1, h2, h3, h4')].forEach((h) => { const t = textOf(h); const k = headCase(t); if (k) heads.push({ s, h, t, k }); }));
      const nT = heads.filter((x) => x.k === 'title').length, nS = heads.length - nT;
      if (heads.length >= 4 && nT && nS) {
        const major = nS >= nT ? 'sentence' : 'title';
        heads.filter((x) => x.k !== major).forEach((x) => {
          const to = major === 'sentence' ? toSentence(x.t.replace(/:\s*$/, '')) + (/:\s*$/.test(x.t) ? ':' : '') : x.t;
          if (to !== x.t) add({ rule: 'heading', secId: x.s.dataset.sec, el: x.h, from: x.t, to, mode: 'replace' });
        });
        out.headMsg = `${Math.max(nT, nS)} of ${heads.length} headings use ${nS >= nT ? 'sentence case (only the first word has a capital)' : 'title case'}.`;
      }
      /* Full stops at the end of paragraphs and list items */
      secs.forEach((s) => {
        const bl = proseBlocks(s).filter((e) => !e.closest('.ks-box, figure') && !/:\s*$/.test(textOf(e)) && wordsOf(textOf(e)).length >= 4);
        const stops = bl.filter((e) => /[.!?]$/.test(textOf(e))), bare = bl.filter((e) => !/[.!?)]$/.test(textOf(e)));
        if (bl.length >= 3 && stops.length >= 2 && bare.length && stops.length >= bare.length * 2) bare.forEach((e) => add({ rule: 'stop', secId: s.dataset.sec, el: e, from: textOf(e).slice(-28), to: '.', mode: 'append', text: textOf(e) }));
      });
      /* Australian spelling */
      secs.forEach((s) => proseBlocks(s).concat([...bodyOf(s).querySelectorAll('h1, h2, h3, h4')]).forEach((e) => {
        const t = textOf(e);
        AUSPELL.filter((r) => r[2] !== 'skip').forEach(([us, au]) => { const m = t.match(new RegExp('\\b' + us + '(s|d|ing)?\\b', 'i')); if (m) add({ rule: 'spell', secId: s.dataset.sec, el: e, from: m[0], to: m[0].replace(new RegExp(us, 'i'), (x) => (x[0] === x[0].toUpperCase() ? cap(au) : au)), mode: 'replace' }); });
        Object.keys(NUMWORDS).forEach((k) => { const m = t.match(new RegExp('\\b' + k + '\\b')); if (m && k === 'percent') add({ rule: 'spell', secId: s.dataset.sec, el: e, from: m[0], to: 'per cent', mode: 'replace' }); });
      }));
      /* Names and terms written two ways */
      const termVariants = [
        { id: 'factsheet', label: 'fact sheet', re: /\bfact[- ]?sheet\b/gi, pick: (m) => (/\s/.test(m) ? 'fact sheet' : /-/.test(m) ? 'fact-sheet' : 'factsheet'), canon: 'fact sheet' },
        { id: 'email', label: 'email', re: /\be-?mail\b/gi, pick: (m) => (/-/.test(m) ? 'e-mail' : 'email'), canon: 'email' },
        { id: 'online', label: 'online', re: /\bon-line\b/gi, pick: () => 'on-line', canon: 'online' },
      ];
      termVariants.forEach((tv) => {
        const hits = [];
        secs.forEach((s) => proseBlocks(s).forEach((e) => { const t = textOf(e); let m; tv.re.lastIndex = 0; while ((m = tv.re.exec(t))) hits.push({ s, e, m: m[0], form: tv.pick(m[0]) }); }));
        const forms = {}; hits.forEach((h) => { forms[h.form] = (forms[h.form] || 0) + 1; });
        const keys = Object.keys(forms);
        if (keys.length < 2) return;
        const major = keys.sort((a, b) => forms[b] - forms[a])[0];
        hits.filter((h) => h.form !== major).forEach((h) => add({ rule: 'term', secId: h.s.dataset.sec, el: h.e, from: h.m, to: tv.id === 'factsheet' ? (h.m[0] === h.m[0].toUpperCase() && /^[A-Z]/.test(h.m) ? cap(major) : major) : major, mode: 'replace', note: `Written ${keys.map((k) => `"${k}" (${forms[k]})`).join(' and ')}` }));
      });
      const order = new Map(secs.map((s, i) => [s.dataset.sec, i]));
      out.sort((a, b) => order.get(a.secId) - order.get(b.secId));
      out.forEach((f) => { f.key = `${f.rule}:${f.secId}:${f.from}`; });
      return out;
    }
    const RULES = [
      ['heading', 'Heading style', 'title'], ['spell', 'Spelling and wording', 'spellcheck'], ['term', 'Terms written two ways', 'compare_arrows'], ['stop', 'Full stops', 'more_horiz'],
    ];
    function consHtml() {
      const cs = S.ai.cons;
      const intro = `${note('Checks every content item in this document for headings, spelling, terms and full stops that do not match. It suggests the style most of your document already uses.')}
        <div class="mb-md">${btn('cons-run', cs ? 'Check again' : 'Check this document', 'rule', 'primary')}</div>`;
      if (!cs) return intro;
      const live = cs.findings.filter((f) => f.el.isConnected && !S.ai.ignored.has(f.key));
      const ign = cs.findings.filter((f) => S.ai.ignored.has(f.key)).length;
      if (!live.length) return `${intro}<div class="rounded-md bg-light-success-container text-light-on-success-container p-md text-body-sm">${icon('check_circle', 18)} No inconsistencies found in ${cs.count} content items.${ign ? ` ${ign} ignored.` : ''}</div>${ign ? `<p class="mt-sm">${btn('cons-reset', 'Show ignored', '', 'link', '', true)}</p>` : ''}`;
      const mine = live.filter((f) => { const s = secEl(f.secId); return s && isEditing(s); }).length;
      let html = `${intro}<div class="flex items-center justify-between mb-sm"><p class="text-body-md"><b>${live.length}</b> ${live.length === 1 ? 'issue' : 'issues'} in ${new Set(live.map((f) => f.secId)).size} ${new Set(live.map((f) => f.secId)).size === 1 ? 'item' : 'items'}</p>${ign ? btn('cons-reset', `Show ${ign} ignored`, '', 'link', '', true) : ''}</div>`;
      RULES.forEach(([id, label, ic]) => {
        const list = live.filter((f) => f.rule === id); if (!list.length) return;
        const why = id === 'heading' ? cs.headMsg : id === 'spell' ? 'Australian spelling is used in the rest of your documents.' : id === 'stop' ? 'Most paragraphs in these items end with a full stop.' : 'Pick one form and use it everywhere.';
        html += `<div class="rounded-md border border-light-outline-subtle mb-sm"><div class="flex items-center justify-between gap-sm px-sm py-xs border-b border-light-outline-subtle bg-light-surface-subtle rounded-t-md"><span class="flex items-center gap-xs text-label-lg">${icon(ic, 16)}${label} <span class="text-light-on-surface-variant font-normal">(${list.length})</span></span>${btn('cons-fix-rule', 'Fix all', '', 'link', `data-rule="${id}"`, true)}</div>
          ${why ? `<p class="px-sm pt-xs text-body-sm text-light-on-surface-variant">${esc(why)}</p>` : ''}
          <ul class="flex flex-col divide-y divide-light-outline-subtle">${list.map((f) => {
            const i = cs.findings.indexOf(f), s = secEl(f.secId);
            const rep = f.mode === 'append' ? `Add a full stop after "\u2026${esc(f.from.slice(-18))}"` : `<span class="line-through text-light-on-surface-muted">${esc(f.from)}</span> \u2192 <b>${esc(f.to)}</b>`;
            return `<li class="p-sm"><button type="button" data-ai="cons-go" data-i="${i}" class="text-label-md text-light-primary hover:underline text-left max-w-full break-words">${esc(itemLabel(s))}</button>
              <p class="text-body-sm mt-xs break-words">${rep}</p>${f.note ? `<p class="text-body-sm text-light-on-surface-muted">${esc(f.note)}</p>` : ''}
              <div class="flex gap-xs mt-xs">${btn('cons-fix', 'Fix', 'check', 'secondary', `data-i="${i}"`, true)}${btn('cons-ignore', 'Ignore', '', 'link', `data-i="${i}"`, true)}</div></li>`;
          }).join('')}</ul></div>`;
      });
      void mine;
      return html;
    }
    function consFix(list) {
      const secs = new Set(), prevSel = S.sel; let n = 0, blocked = 0, locked = 0;
      list.forEach((f) => {
        const sec = secEl(f.secId);
        if (!sec || !f.el.isConnected) return;
        const was = isEditing(sec);
        if (!ensureEditing(sec)) { blocked++; return; }
        if (!was) locked++;
        const ok = f.mode === 'append' ? appendText(f.el, f.to) : replaceInBlock(f.el, f.from, f.to);
        if (ok) { secs.add(sec); n++; }
      });
      secs.forEach((s) => touch(s));
      if (list.length > 1 && prevSel !== S.sel) c.setSel(prevSel);
      if (c.updateReading) c.updateReading();
      if (S.ai.cons) { const fresh = runChecks(); S.ai.cons.findings = fresh; S.ai.cons.headMsg = fresh.headMsg; }
      rerender();
      if (n) KS.toast(`${n} ${n === 1 ? 'fix' : 'fixes'} made${S.track ? ' as tracked changes' : ''}.${locked > 1 ? ` ${locked} items are now locked to you. Save or discard them when you are done.` : ''}${blocked ? ` ${blocked} skipped because you cannot edit those items.` : ''}`);
      else if (blocked) KS.toast('Those items cannot be edited by you right now, so nothing was changed.');
    }

    /* =====================================================================
       3. Similar content matcher
       ===================================================================== */
    function candidates(sec) {
      const q = proseText(sec), qt = tokens(q), qset = new Set(qt);
      if (qset.size < 4) return { weak: true, list: [] };
      const pool = [];
      allSecs().filter((s) => s !== sec).forEach((s) => pool.push({ kind: 'doc', id: s.dataset.sec, title: itemLabel(s), where: 'In this document', text: proseText(s), ver: s.dataset.ver }));
      REPO().forEach((r) => pool.push({ kind: 'repo', id: r.id, title: r.title, where: r.where, text: r.text, ver: r.ver, owner: r.owner, uses: r.uses, shared: r.shared }));
      const df = {}; pool.concat([{ text: q }]).forEach((p) => new Set(tokens(p.text)).forEach((t) => { df[t] = (df[t] || 0) + 1; }));
      const N = pool.length + 1, idf = (t) => Math.log(1 + N / (df[t] || 1));
      const list = pool.map((p) => {
        const pt = new Set(tokens(p.text)); if (!pt.size) return null;
        const shared = [...qset].filter((t) => pt.has(t));
        const num = shared.reduce((a, t) => a + idf(t), 0), den = [...qset].reduce((a, t) => a + idf(t), 0) * 0.5 + [...pt].reduce((a, t) => a + idf(t), 0) * 0.5;
        return { ...p, score: den ? num / den : 0, shared: new Set(shared) };
      }).filter((p) => p && p.score >= 0.18).sort((a, b) => b.score - a.score).slice(0, 5);
      return { weak: false, list };
    }
    const pct = (s) => Math.min(99, Math.round(s * 100 * 1.6));
    const mark = (text, shared) => text.replace(/[A-Za-z][A-Za-z'-]+/g, (w) => (shared.has(tokens(w)[0]) && tokens(w)[0] ? `\u0001${w}\u0002` : w));
    const markHtml = (text, shared) => esc(mark(text, shared)).replace(/\u0001/g, '<mark class="bg-[#FFE9A8] rounded-sm px-0.5">').replace(/\u0002/g, '</mark>');
    const bestSnippet = (text, shared) => {
      const ss = sentsOf(text); if (!ss.length) return '';
      const sc = ss.map((x) => ({ x, n: tokens(x).filter((t) => shared.has(t)).length })).sort((a, b) => b.n - a.n)[0].x;
      return sc.length > 170 ? sc.slice(0, 167) + '\u2026' : sc;
    };
    function simHtml() {
      const sec = selSec();
      if (!sec) return note('Finds content that says almost the same thing as the item you select, in this document and in the content library, so you can reuse it or tidy duplicates.') + needItem('Select a content item to look for similar content.');
      const { weak, list } = candidates(sec);
      let h = `${note(`Looks for content that says almost the same thing as <b>${esc(itemTitle(sec))}</b>. Matching here is by shared wording; a live version would also match on meaning.`)}`;
      if (weak) return h + needItem('This item has too little text to match. Add a sentence or two and try again.');
      if (!list.length) return h + `<div class="rounded-md bg-light-success-container text-light-on-success-container p-md text-body-sm">${icon('check_circle', 18)} Nothing similar found. This content looks unique.</div>`;
      h += `<ul class="flex flex-col gap-sm">${list.map((r, i) => {
        const p = pct(r.score);
        return `<li class="rounded-md border border-light-outline-subtle p-sm">
          <div class="flex items-start justify-between gap-sm"><p class="text-body-md font-semibold break-words min-w-0">${esc(r.title)}</p>${chip(`${p}% similar`, p >= 70 ? 'warning' : 'info')}</div>
          <p class="text-body-sm text-light-on-surface-variant">${esc(r.where)}${r.kind === 'repo' ? ` · v${esc(r.ver)}${r.owner ? ` · ${esc(r.owner)}` : ''}${r.uses ? ` · used in ${r.uses} documents` : ''}` : ` · v${esc(r.ver)}`}</p>
          <p class="text-body-sm mt-xs">${markHtml(bestSnippet(r.text, r.shared), r.shared)}</p>
          <div class="flex flex-wrap gap-xs mt-sm">${btn('sim-compare', 'Compare', 'difference', 'secondary', `data-i="${i}"`, true)}${r.kind === 'doc' ? btn('go', 'Go to item', 'arrow_forward', 'secondary', `data-id="${r.id}"`, true) : btn('sim-use', r.shared ? 'Use as shared content' : 'Insert a copy', r.shared ? 'link' : 'content_copy', 'secondary', `data-i="${i}"`, true)}</div></li>`;
      }).join('')}</ul>`;
      return h;
    }
    function compareDialog(i) {
      const sec = selSec(); if (!sec) return;
      const r = candidates(sec).list[i]; if (!r) return;
      const qset = new Set(tokens(proseText(sec)));
      KS.dialog({
        title: `Compare: ${itemTitle(sec)} and ${r.title}`, confirm: null, size: 'max-w-3xl',
        body: `<p class="text-body-sm text-light-on-surface-variant mb-md">Shared wording is highlighted. ${pct(r.score)}% similar.</p>
          <div class="grid grid-cols-2 gap-md"><div><p class="text-label-md text-light-on-surface-variant mb-xs">${esc(itemTitle(sec))} (this document)</p><div class="rounded-md border border-light-outline-subtle p-md text-body-md">${markHtml(proseText(sec), r.shared)}</div></div>
          <div><p class="text-label-md text-light-on-surface-variant mb-xs">${esc(r.title)} (${esc(r.where)})</p><div class="rounded-md border border-light-outline-subtle p-md text-body-md">${markHtml(r.text, qset)}</div></div></div>`,
      });
    }
    function simUse(i) {
      const sec = selSec(); if (!sec) return;
      const r = candidates(sec).list[i]; if (!r) return;
      if (r.shared) {
        KS.dialog({
          title: `Use ${r.title} as shared content`, confirm: 'Use shared content',
          body: `<p class="text-body-md mb-md">This replaces the text in <b>${esc(itemTitle(sec))}</b> with a link to the library item <b>${esc(r.title)}</b> (v${esc(r.ver)}), which is owned by ${esc(r.owner || 'the content team')} and used in ${r.uses || 0} other documents.</p><p class="text-body-sm text-light-on-surface-variant">In this prototype the link is not created. The step shows where it would happen.</p>`,
          onConfirm: () => KS.toast(`Prototype only: ${itemTitle(sec)} would now link to ${r.title}.`),
        });
        return;
      }
      if (!ensureEditing(sec)) return;
      const b = bodyOf(sec);
      const html = `<p>${S.track ? stamp('ins', r.text) : esc(r.text)}</p>`;
      b.insertAdjacentHTML('beforeend', html); touch(sec);
      KS.toast(`A copy of ${r.title} was added to the end of ${itemTitle(sec)}.`);
      rerender();
    }

    /* =====================================================================
       4. Content creator chat
       ===================================================================== */
    const IDEAS = full
      ? [['Write a fund overview', 'Write a fund overview'], ['Explain our fees in plain English', 'Explain our fees in plain English'], ['Write a performance disclaimer', 'Write a past performance disclaimer'], ['Draft the market commentary', 'Draft the market commentary']]
      : [['Draft an objective', 'Draft an objective for this clause'], ['Decision guidelines', 'Write decision guidelines'], ['Permit requirements', 'List what a permit is not required for'], ['Application requirements', 'List the application requirements']];
    const ideaChips = () => `<div class="flex flex-wrap gap-xs mb-md">${IDEAS.map(([l, q]) => `<button type="button" data-ai="chat-idea" data-q="${esc(q)}" class="px-sm py-0.5 rounded-full border border-light-outline text-body-sm text-light-on-surface hover:bg-light-surface-subtle">${esc(l)}</button>`).join('')}</div>`;
    function reply(q) {
      const t = q.toLowerCase(), sec = selSec(), txt = sec ? proseText(sec) : '';
      const draft = (text, blocks, extra) => ({ role: 'ai', text, blocks, extra });
      const needSec = () => draft('Select a content item first, so I know which text to work with.');
      if (/simpl|plain|easier|readab/.test(t)) {
        if (!sec) return needSec();
        const bl = proseBlocks(sec).map((e) => simplify(textOf(e)));
        if (!bl.length) return draft(`${itemTitle(sec)} has no text to simplify.`);
        return draft(`Here is a plainer version of ${itemTitle(sec)}. It reads at about grade ${stats(bl.join(' ')).grade || '-'}, down from ${stats(txt).grade || '-'}.`, bl.map((x) => ({ tag: 'p', text: x })));
      }
      if (/shorten|shorter|trim|condense|summar/.test(t)) {
        if (!sec) return needSec();
        const bl = proseBlocks(sec).map((e) => sentsOf(textOf(e))[0]).filter(Boolean);
        if (!bl.length) return draft(`${itemTitle(sec)} has no text to shorten.`);
        const before = wordsOf(txt).length, after = wordsOf(bl.join(' ')).length;
        return draft(`A shorter version of ${itemTitle(sec)}: ${after} words instead of ${before}. It keeps the lead sentence of each paragraph.`, bl.map((x) => ({ tag: 'p', text: x })));
      }
      if (/bullet|list this|as a list/.test(t)) {
        if (!sec) return needSec();
        const ss = proseBlocks(sec).flatMap((e) => sentsOf(textOf(e)));
        if (ss.length < 2) return draft('There is not enough text here to make a list.');
        return draft(`Here is ${itemTitle(sec)} as a list.`, [{ tag: 'ul', items: ss }]);
      }
      if (full) {
        if (/overview|about the fund|describe the fund|objective/.test(t)) return draft('Here is a draft overview. Check the objective and the asset classes against the product disclosure statement.', [{ tag: 'h2', text: 'Fund overview' }, { tag: 'p', text: 'This fund aims to grow your money faster than inflation over the medium term while limiting the risk of large losses. It spreads your money across Australian and international shares, property, bonds and cash. We review the mix every quarter.' }]);
        if (/fee|cost|charge/.test(t)) return draft('Here is a plain English explanation of the fees. Check the figures against the current fee schedule.', [{ tag: 'h2', text: 'Fees at a glance' }, { tag: 'p', text: 'The management fee pays for running the fund. It is taken from the fund before unit prices are set, so you do not pay it separately.' }, { tag: 'p', text: 'The buy-sell spread is a small cost when you buy or sell units. It goes back to the fund, not to MyOrg.' }]);
        if (/disclaim|past performance|warning|general advice/.test(t)) return draft('Here is a disclaimer in the standard form. Compliance must approve any change to it.', [{ tag: 'p', text: 'Past performance is not a reliable indicator of future performance. Returns are shown after fees and before tax. This information is general only. It does not take your objectives, financial situation or needs into account.' }]);
        if (/commentary|market|review|outlook/.test(t)) return draft('Here is a skeleton for this month. Fill in the [bracketed] parts with this month\u2019s facts.', [{ tag: 'h3', text: 'Market review' }, { tag: 'p', text: 'Markets were [up, down or mixed] over the month. [Name the main driver, such as inflation data or interest rates.] The fund\u2019s [growth or defensive] assets [helped or held back] returns.' }, { tag: 'h3', text: 'Outlook' }, { tag: 'p', text: 'We expect [describe the outlook]. We will review the asset mix at the next quarterly meeting.' }]);
      } else {
        if (/objective/.test(t)) return draft('Here is a draft objective. Replace the bracketed words with the value this clause protects.', [{ tag: 'p', text: 'To protect the [landscape, heritage or environmental] values of the area.' }, { tag: 'p', text: 'To make sure that new buildings and works respect the character of the area.' }, { tag: 'p', text: 'To encourage land use that is suited to the area.' }]);
        if (/decision|guideline/.test(t)) return draft('Here are draft decision guidelines. Check them against the planning scheme.', [{ tag: 'ul', items: ['The effect of the proposed use or development on the character of the area.', 'The effect on any nearby heritage place.', 'The need to remove native vegetation, and how that will be offset.', 'Whether the proposal can be served by existing roads, power and water.'] }]);
        if (/permit|exempt|not required/.test(t)) return draft('Here is a draft exemption list. Check each item against the planning scheme.', [{ tag: 'p', text: 'A permit is not required to:' }, { tag: 'ul', items: ['Build a fence that is less than 1.5 metres high.', 'Put up a small shed that is under 10 square metres.', 'Plant a garden.', 'Collect firewood for use at the property.'] }]);
        if (/application|requirement|submit/.test(t)) return draft('Here is a draft list of application requirements.', [{ tag: 'p', text: 'An application must include:' }, { tag: 'ul', items: ['A site plan that shows existing buildings, trees and boundaries.', 'A description of the proposed use or development.', 'A statement that explains how the proposal meets the objectives.', 'The title of the land.'] }]);
      }
      return draft('I can write a first draft for you, or rework the item you have selected. Try "Write a fund overview", or select an item and ask me to simplify it, shorten it, or turn it into a list.');
    }
    const blocksHtml = (bl) => bl.map((b) => (b.tag === 'ul' ? `<ul class="list-disc pl-lg">${b.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : b.tag === 'p' ? `<p>${esc(b.text)}</p>` : `<p class="font-semibold">${esc(b.text)}</p>`)).join('');
    const blocksText = (bl) => bl.map((b) => (b.tag === 'ul' ? b.items.map((x) => '- ' + x).join('\n') : b.text)).join('\n\n');
    function chatHtml() {
      const msgs = S.ai.chat.map((m, i) => {
        if (m.role === 'you') return `<li class="self-end max-w-[85%] rounded-md bg-light-primary-container text-body-sm p-sm break-words">${esc(m.text)}</li>`;
        return `<li class="max-w-full rounded-md border border-light-outline-subtle p-sm"><p class="text-body-sm break-words">${esc(m.text)}</p>
          ${m.blocks ? `<div class="mt-sm rounded-md bg-light-surface-subtle p-sm text-body-sm flex flex-col gap-xs">${blocksHtml(m.blocks)}</div>
          <div class="flex flex-wrap gap-xs mt-sm">${btn('chat-insert', 'Insert', 'add', 'primary', `data-i="${i}"`, true)}${btn('chat-copy', 'Copy', 'content_copy', 'secondary', `data-i="${i}"`, true)}</div>` : ''}</li>`;
      }).join('');
      const sec = selSec();
      return `<div class="flex flex-col h-full">
        <p class="text-body-sm text-light-on-surface-variant mb-sm">${sec ? `Working with <b>${esc(itemTitle(sec))}</b>. Ask me to simplify, shorten or list it, or ask for new content.` : 'Ask for new content, or select an item and ask me to rework it.'}</p>
        ${S.ai.chat.length <= 1 ? ideaChips() : ''}
        <ul class="flex flex-col gap-sm mb-md" aria-live="polite">${msgs}</ul>
        <form data-ai-form="chat" class="flex gap-xs items-end mt-auto sticky bottom-0 bg-light-surface pt-xs"><label for="aiChatIn" class="sr-only">Ask the content assistant</label>
          <textarea id="aiChatIn" rows="2" placeholder="Ask for a draft\u2026" class="flex-1 rounded-sm border border-light-outline text-body-sm focus:border-light-primary focus:ring-0 resize-none"></textarea>
          <button type="submit" aria-label="Send" class="h-9 w-9 shrink-0 rounded-sm bg-light-primary text-light-on-primary flex items-center justify-center hover:bg-light-primary-hover">${icon('send', 18)}</button></form>
        ${S.ai.chat.length > 1 ? `<p class="mt-xs">${btn('chat-clear', 'Clear conversation', '', 'link', '', true)}</p>` : ''}</div>`;
    }
    function chatSend(q) {
      q = norm(q); if (!q) return;
      S.ai.chat.push({ role: 'you', text: q }, reply(q));
      rerender();
      const pb = $('panelBody'); if (pb) pb.scrollTop = pb.scrollHeight;
      const ta = $('aiChatIn'); if (ta) ta.focus();
    }
    function chatInsert(i) {
      const m = S.ai.chat[i]; if (!m || !m.blocks) return;
      const sec = selSec();
      if (!sec) return KS.toast('Select the content item to put this in, then choose Insert.');
      if (!ensureEditing(sec)) return;
      const b = bodyOf(sec);
      const mk = (tag, inner) => `<${tag}>${inner}</${tag}>`;
      const html = m.blocks.map((x) => (x.tag === 'ul' ? mk('ul', x.items.map((y) => mk('li', S.track ? stamp('ins', y) : esc(y))).join('')) : mk(x.tag, S.track ? stamp('ins', x.text) : esc(x.text)))).join('');
      b.insertAdjacentHTML('beforeend', html); touch(sec); if (c.updateReading) c.updateReading();
      KS.toast(`Draft added to the end of ${itemTitle(sec)}${S.track ? ' as a tracked change' : ''}. Check it before you save.`);
      rerender();
    }

    /* =====================================================================
       5. AI translation assistant (Translations tab)
       ===================================================================== */
    const SEG = 'h1, h2, h3, h4, p, li, th, td';
    function segmentsOf(sec) {
      const b = bodyOf(sec); if (!b) return [];
      const tm = (DATA().TM || {})[S.ai.tr.locale] || {};
      return [...b.querySelectorAll(SEG)].filter((e) => !e.querySelector(SEG + ', table, ul, ol') && !e.closest('.ks-cond-head')).map((e) => {
        const src = textOf(e); if (!src) return null;
        const onlyField = e.children.length === 1 && e.firstElementChild.classList.contains('ks-field') && norm(e.textContent) === norm(e.firstElementChild.textContent);
        if (onlyField) return { src, out: src, status: 'keep', note: 'Data field: filled from your data at publish' };
        if (/^[\d\s.,%\u2013\-/$()+]*(\s*(pa|p\.a\.))?$/i.test(src)) return { src, out: src, status: 'keep', note: 'Numbers and units' };
        const out = tm[src];
        return out ? { src, out, status: 'ai' } : { src, out: '', status: 'none' };
      }).filter(Boolean);
    }
    const nums = (t) => (t.match(/\d[\d.,]*/g) || []).map((x) => x.replace(/[.,]$/, '')).sort().join('|');
    const needsTr = (t, sec) => sec.dataset.kind !== 'dataview' && t.items[sec.dataset.sec] !== sec.dataset.ver;
    function trTarget() { const tr = S.ext.transl; return tr.find((x) => x.id === S.ai.tr.target) || tr[0]; }
    function trRun() {
      const t = trTarget(); if (!t) return;
      S.ai.tr.locale = t.locale;
      const item = selSec();
      let secs;
      if (S.ai.tr.scope === 'item' && item) {
        if (item.dataset.kind === 'dataview') return KS.toast('Data views are filled from your data at publish. They have no text to translate.');
        if (!needsTr(t, item)) return KS.toast(`${itemTitle(item)} is already up to date in ${t.lang}.`);
        secs = [item];
      } else secs = allSecs().filter((s) => needsTr(t, s));
      S.ai.tr.drafts = { id: t.id, locale: t.locale, items: secs.map((s) => ({ secId: s.dataset.sec, ver: s.dataset.ver, segs: segmentsOf(s), fields: s.querySelectorAll('.ks-field').length, state: 'pending' })) };
      rerender();
    }
    function trAccept(secIds) {
      const d = S.ai.tr.drafts, t = S.ext.transl.find((x) => x.id === (d && d.id)); if (!t) return;
      let n = 0;
      d.items.filter((i) => i.state === 'pending' && secIds.includes(i.secId)).forEach((i) => {
        t.items[i.secId] = i.ver; i.state = 'accepted'; n++;
      });
      if (n && t.state === 'New') t.state = 'In progress';
      if (n) KS.toast(`${n} ${n === 1 ? 'item' : 'items'} added to ${t.lang} as an AI draft. A translator should review ${n === 1 ? 'it' : 'them'} before publishing.`, { duration: 7000 });
      c.renderRail();
      rerender();
    }
    function trCard(i, tm) {
      const sec = secEl(i.secId); if (!sec) return '';
      const ai = i.segs.filter((x) => x.status === 'ai'), none = i.segs.filter((x) => x.status === 'none'), keep = i.segs.filter((x) => x.status === 'keep');
      const bad = ai.filter((x) => nums(x.src) !== nums(x.out));
      if (i.state === 'accepted') return `<li class="rounded-md bg-light-success-container text-light-on-success-container p-sm text-body-sm flex items-center gap-xs">${icon('check_circle', 16)} ${esc(itemTitle(sec))}: added as an AI draft.</li>`;
      return `<li class="rounded-md border border-light-outline-subtle p-sm">
        <div class="flex items-start justify-between gap-sm"><p class="text-body-md font-semibold break-words min-w-0">${esc(itemTitle(sec))}</p><div class="flex gap-xs shrink-0">${chip(`${ai.length} drafted`, ai.length ? 'purple' : 'neutral')}${none.length ? chip(`${none.length} for a translator`, 'warning') : ''}</div></div>
        <p class="text-body-sm text-light-on-surface-variant mt-xs">${keep.length ? `${keep.length} ${keep.length === 1 ? 'segment' : 'segments'} kept as is (numbers and data fields). ` : ''}${i.fields ? `${i.fields} data ${i.fields === 1 ? 'field stays' : 'fields stay'} linked to your data.` : ''}</p>
        <p class="text-body-sm mt-xs flex items-center gap-xs ${bad.length ? 'text-light-on-warning-container' : 'text-light-on-success-container'}">${icon(bad.length ? 'warning_amber' : 'check_circle', 14)}${bad.length ? `${bad.length} ${bad.length === 1 ? 'draft changes' : 'drafts change'} a number. Check ${bad.length === 1 ? 'it' : 'them'}.` : 'All numbers match the source.'}</p>
        <details class="mt-xs"><summary class="text-label-md text-light-primary cursor-pointer hover:underline">Review ${i.segs.length} ${i.segs.length === 1 ? 'segment' : 'segments'}</summary>
          <ul class="mt-xs flex flex-col gap-xs">${i.segs.map((x) => `<li class="rounded-sm bg-light-surface-subtle p-xs text-body-sm"><p class="text-light-on-surface-muted">${esc(x.src)}</p>${x.status === 'none' ? `<p class="text-light-on-warning-container flex items-center gap-xs">${icon('person', 14)}Needs a translator</p>` : `<p ${x.status === 'keep' ? 'class="text-light-on-surface-variant"' : ''}>${esc(x.out)}${x.status === 'keep' ? ` <span class="text-light-on-surface-muted">(${esc(x.note)})</span>` : ''}</p>`}</li>`).join('')}</ul></details>
        <div class="mt-sm">${btn('tr-accept', 'Accept AI draft', 'check', 'primary', `data-id="${i.secId}"`, true)}</div></li>`;
    }
    function translationAssistant() {
      if (!full) return '';
      const tr = S.ext.transl; if (!tr.length) return '';
      const t = trTarget(); S.ai.tr.target = t.id;
      const item = selSec(), d = S.ai.tr.drafts && S.ai.tr.drafts.id === t.id ? S.ai.tr.drafts : null;
      const supported = !!(DATA().TM || {})[t.locale];
      const pending = d ? d.items.filter((i) => i.state === 'pending') : [];
      const scopeAll = allSecs().filter((s) => needsTr(t, s)).length;
      return `<div class="mt-lg pt-md border-t border-light-outline-subtle" data-ai-tr>
        <div class="flex items-center gap-xs mb-xs">${icon('auto_awesome', 18, 'text-light-primary')}<h4 class="text-label-lg">AI translation assistant</h4>${chip('Prototype', 'purple')}</div>
        <p class="text-body-sm text-light-on-surface-variant mb-md">Drafts the items that are missing or out of date, so a translator starts from a draft instead of a blank page. Numbers and data fields are kept as they are. Nothing is added until you accept it.</p>
        <div class="flex flex-col gap-sm mb-md">
          <div><label for="aiTrTarget" class="block text-label-md text-light-on-surface-variant mb-xs">Translated copy</label><select id="aiTrTarget" data-ai-sel="trtarget" class="w-full rounded-sm border border-light-outline text-body-sm focus:border-light-primary focus:ring-0">${tr.map((x) => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>${esc(x.lang)}</option>`).join('')}</select></div>
          <div><label for="aiTrScope" class="block text-label-md text-light-on-surface-variant mb-xs">Translate</label><select id="aiTrScope" data-ai-sel="trscope" class="w-full rounded-sm border border-light-outline text-body-sm focus:border-light-primary focus:ring-0"><option value="all" ${S.ai.tr.scope === 'all' ? 'selected' : ''}>All items that need it (${scopeAll})</option><option value="item" ${S.ai.tr.scope === 'item' ? 'selected' : ''} ${item ? '' : 'disabled'}>${item ? `Selected item: ${esc(itemTitle(item))}` : 'Selected item (select one first)'}</option></select></div>
        </div>
        ${supported ? '' : `<p class="rounded-md bg-light-warning-container text-light-on-warning-container p-sm text-body-sm mb-md">This prototype can only draft French and Chinese (Simplified). For ${esc(t.lang)} every segment is passed to a translator.</p>`}
        ${btn('tr-run', 'Draft translation', 'translate', 'primary', scopeAll || S.ai.tr.scope === 'item' ? '' : 'disabled')}
        ${!scopeAll && S.ai.tr.scope === 'all' ? `<p class="text-body-sm text-light-on-surface-variant mt-xs">${esc(t.lang)} is up to date. Every item matches its source version.</p>` : ''}
        ${d ? `<div class="mt-md"><div class="flex items-center justify-between mb-xs"><h5 class="text-label-lg">Drafts for ${esc(t.lang)}${pending.length ? ` (${pending.length})` : ''}</h5>${pending.length > 1 ? btn('tr-accept-all', 'Accept all', 'done_all', 'link', '', true) : ''}</div>
          ${d.items.length ? `<ul class="flex flex-col gap-sm">${d.items.map((i) => trCard(i)).join('')}</ul>` : '<p class="text-body-sm text-light-on-surface-muted">Nothing needs translating.</p>'}
          <p class="mt-sm text-body-sm text-light-on-surface-muted">Terms such as MyOrg and Keystone stay in English. Always have a translator review AI drafts for tone and legal accuracy before you publish.</p></div>` : ''}</div>`;
    }

    /* =====================================================================
       Panel and events
       ===================================================================== */
    const TOOLS = [['read', 'menu_book', 'Readability'], ['cons', 'rule', 'Consistency'], ['sim', 'difference', 'Similar content'], ['chat', 'forum', 'Content creator']];
    function panelBody() {
      const tool = S.ai.tool, sec = selSec();
      const body = tool === 'read' ? readHtml() : tool === 'cons' ? consHtml() : tool === 'sim' ? simHtml() : chatHtml();
      return `${head('auto_awesome', 'AI assistant', sec ? esc(itemTitle(sec)) : esc(DOC.name))}
        <p class="rounded-md bg-light-info-container text-light-on-info-container p-sm text-body-sm mb-md">Prototype: suggestions are made with simple rules, not a live AI model. You decide what goes into the document.</p>
        <div role="tablist" aria-label="AI tools" class="grid grid-cols-2 gap-xs mb-md">${TOOLS.map(([id, ic, label]) => `<button type="button" role="tab" id="aiTab-${id}" aria-selected="${id === tool}" data-ai="tool" data-tool="${id}" class="inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm border text-label-md ${id === tool ? 'bg-light-primary-container text-light-primary border-light-primary' : 'border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle'}">${icon(ic, 16)}${label}</button>`).join('')}</div>
        <div role="tabpanel" aria-labelledby="aiTab-${tool}">${body}</div>`;
    }

    const panel = $('panel');
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ai]'); if (!b || b.disabled || !panel.contains(b)) return;
      const a = b.dataset.ai, i = +b.dataset.i;
      if (a === 'tool') { S.ai.tool = b.dataset.tool; return rerender(); }
      if (a === 'go') return goItem(b.dataset.id);
      if (a === 'rw-run') return rwRun();
      if (a === 'rw-accept') return rwApply([i]);
      if (a === 'rw-all') return rwApply(S.ai.rw.items.map((_, n) => n));
      if (a === 'rw-skip') { S.ai.rw.items[i].state = 'skipped'; return rerender(); }
      if (a === 'cons-run') { const f = runChecks(); S.ai.ignored = new Set(); S.ai.cons = { findings: f, headMsg: f.headMsg, count: allSecs().length }; return rerender(); }
      if (a === 'cons-reset') { S.ai.ignored = new Set(); return rerender(); }
      const cs = S.ai.cons;
      if (a === 'cons-go') { const f = cs.findings[i]; return f.el.isConnected ? flashEl(f.el) : null; }
      if (a === 'cons-ignore') { S.ai.ignored.add(cs.findings[i].key); return rerender(); }
      if (a === 'cons-fix') return consFix([cs.findings[i]]);
      if (a === 'cons-fix-rule') return consFix(cs.findings.filter((f) => f.rule === b.dataset.rule && !S.ai.ignored.has(f.key)));
      if (a === 'sim-compare') return compareDialog(i);
      if (a === 'sim-use') return simUse(i);
      if (a === 'chat-idea') return chatSend(b.dataset.q);
      if (a === 'chat-insert') return chatInsert(i);
      if (a === 'chat-copy') { const m = S.ai.chat[i]; const txt = blocksText(m.blocks); return (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => KS.toast('Draft copied.'), () => KS.toast('Copy is not available in this browser. Select the text and copy it.')); }
      if (a === 'chat-clear') { S.ai.chat.length = 1; return rerender(); }
      if (a === 'tr-run') return trRun();
      if (a === 'tr-accept') return trAccept([b.dataset.id]);
      if (a === 'tr-accept-all') return trAccept(S.ai.tr.drafts.items.map((x) => x.secId));
    });
    panel.addEventListener('change', (e) => {
      const t = e.target.closest('[data-ai-sel]'); if (!t) return;
      const k = t.dataset.aiSel;
      if (k === 'grade') { S.ai.target = +t.value; S.ai.rw = null; }
      if (k === 'trtarget') { S.ai.tr.target = t.value; S.ai.tr.drafts = null; }
      if (k === 'trscope') { S.ai.tr.scope = t.value; S.ai.tr.drafts = null; }
      rerender();
    });
    panel.addEventListener('submit', (e) => {
      if (!e.target.matches('[data-ai-form="chat"]')) return;
      e.preventDefault(); chatSend(e.target.querySelector('textarea').value);
    });
    panel.addEventListener('keydown', (e) => {
      if (e.target.id === 'aiChatIn' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); chatSend(e.target.value); }
    });

    return { panelBody, translationAssistant, _segments: (id) => segmentsOf(secEl(id)), _stats: stats, _simplify: simplify, _runChecks: runChecks, _reply: reply, _candidates: (id) => candidates(secEl(id)), setLocale: (l) => { S.ai.tr.locale = l; } };
  }
  return { create };
})();
