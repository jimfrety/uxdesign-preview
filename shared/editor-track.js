/* Track-changes helpers: markup the delta since the last saved version when tracking is turned on. */
(function () {
  'use strict';

  const KS = (window.KS = window.KS || {});

  const acceptedHtml = (html) => {
    const d = document.createElement('div');
    d.innerHTML = html || '';
    d.querySelectorAll('del').forEach((el) => el.remove());
    d.querySelectorAll('ins').forEach((el) => {
      while (el.firstChild) el.before(el.firstChild);
      el.remove();
    });
    return d.innerHTML;
  };

  const norm = (html) =>
    String(html || '')
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/>\s+</g, '><')
      .trim();

  const stampAttrs = (el, author, when) => {
    el.dataset.author = author;
    el.dataset.t = when;
    return el;
  };

  /* Token LCS → HTML with <ins>/<del>. Whitespace tokens stay outside the tags when possible. */
  const wordDiffMarkup = (oldText, newText, author, when) => {
    const A = String(oldText || '').split(/(\s+)/);
    const B = String(newText || '').split(/(\s+)/);
    const m = A.length;
    const n = B.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const parts = [];
    let i = 0;
    let j = 0;
    let delBuf = '';
    let insBuf = '';
    const flushDel = () => {
      if (!delBuf) return;
      const el = stampAttrs(document.createElement('del'), author, when);
      el.textContent = delBuf;
      parts.push(el.outerHTML);
      delBuf = '';
    };
    const flushIns = () => {
      if (!insBuf) return;
      const el = stampAttrs(document.createElement('ins'), author, when);
      el.textContent = insBuf;
      parts.push(el.outerHTML);
      insBuf = '';
    };
    while (i < m && j < n) {
      if (A[i] === B[j]) {
        flushDel();
        flushIns();
        parts.push(A[i].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        flushIns();
        delBuf += A[i++];
      } else {
        flushDel();
        insBuf += B[j++];
      }
    }
    while (i < m) {
      flushIns();
      delBuf += A[i++];
    }
    while (j < n) {
      flushDel();
      insBuf += B[j++];
    }
    flushDel();
    flushIns();
    return parts.join('');
  };

  const BLOCK_SEL = ':scope > p, :scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > ul, :scope > ol, :scope > blockquote, :scope > table, :scope > figure, :scope > .ks-cond, :scope > .ks-dv, :scope > .ks-field';

  const markupFromBaseline = (oldHtml, newHtml, author, when = 'now') => {
    const oldA = acceptedHtml(oldHtml);
    const newA = acceptedHtml(newHtml);
    if (norm(oldA) === norm(newA)) return null;

    const oldRoot = document.createElement('div');
    oldRoot.innerHTML = oldA;
    const newRoot = document.createElement('div');
    newRoot.innerHTML = newA;

    const oldBlocks = [...oldRoot.querySelectorAll(BLOCK_SEL)];
    const newBlocks = [...newRoot.querySelectorAll(BLOCK_SEL)];
    const useBlocks =
      oldBlocks.length &&
      oldBlocks.length === newBlocks.length &&
      oldBlocks.every((b, i) => b.tagName === newBlocks[i].tagName);

    if (useBlocks) {
      let changed = false;
      newBlocks.forEach((block, idx) => {
        const ot = oldBlocks[idx].textContent || '';
        const nt = block.textContent || '';
        if (ot === nt) return;
        changed = true;
        if (block.matches('ul, ol, table, figure, .ks-cond, .ks-dv')) {
          const del = stampAttrs(document.createElement('del'), author, when);
          del.innerHTML = oldBlocks[idx].outerHTML;
          const ins = stampAttrs(document.createElement('ins'), author, when);
          ins.innerHTML = block.outerHTML;
          block.replaceWith(del, ins);
        } else {
          block.innerHTML = wordDiffMarkup(ot, nt, author, when);
        }
      });
      return changed ? newRoot.innerHTML : null;
    }

    /* Structure diverged: keep readable accepted new text, mark removed baseline as deletions ahead of it. */
    const wrap = (tag, html) => {
      const el = stampAttrs(document.createElement(tag), author, when);
      el.innerHTML = html;
      return el.outerHTML;
    };
    if (!norm(oldA)) return wrap('ins', newA);
    if (!norm(newA)) return wrap('del', oldA);
    return wrap('del', oldA) + wrap('ins', newA);
  };

  /**
   * When Track changes turns on, surface every edit since the last version:
   * editing → compare to lock snapshot; saved → compare to previous history html.
   */
  const applySinceLastVersion = ({ page, bodyOf, isEditing, snaps, histOf, author, markDirty }) => {
    let n = 0;
    page.querySelectorAll('.ks-sec').forEach((sec) => {
      const id = sec.dataset.sec;
      const body = bodyOf(sec);
      if (!body) return;
      let baseline = null;
      if (isEditing(sec) && snaps[id] != null) baseline = snaps[id];
      else {
        const h = (histOf(id) || []).filter((x) => !x.event);
        if (h[1] && h[1].html != null) baseline = h[1].html;
      }
      if (baseline == null) return;
      const marked = markupFromBaseline(baseline, body.innerHTML, author);
      if (marked == null) return;
      body.innerHTML = marked;
      n++;
      if (isEditing(sec) && typeof markDirty === 'function') markDirty(sec);
    });
    return n;
  };

  KS.Track = { acceptedHtml, markupFromBaseline, applySinceLastVersion, wordDiffMarkup };
})();
