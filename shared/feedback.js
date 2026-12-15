/* Prototype feedback: the lightbulb in the top bar.
   Loaded on first use by KS.openFeedback (shared/ks.js), so no page needs its own script tag.

   A person picks a kind (Idea, Problem, Question or Praise), writes their feedback and sends it.
   Each item is saved with the screen they were on, when, and an optional name.

   Where it is kept: the prototype is a static site with no server, so feedback is saved in the browser it was
   written in (localStorage, key "ks.feedback"). The admin page (feedback.html) lists it, tracks status,
   and exports CSV or JSON. To also send every item somewhere you can read from anywhere (a Zapier Catch Hook,
   Formspree, a Google Apps Script), paste its address into ENDPOINT below. */
(function () {
  'use strict';
  const KS = window.KS, { esc, icon } = KS;

  /* The Web app URL from feedback-sheet/Code.gs (ends in /exec). Empty: feedback stays in the browser. */
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbz5ODN1X4hSx6yU5I3BSsnF0nA12wxFJqVBF261wmdEuNq7lFDmwbbmlb76_V7ftR3d9Q/exec';
  /* The link to the feedback sheet, shown on the admin page. */
  const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1qujW-RoanbgpPr5gge93mzYxUubVpvejIgQZrheIH1w/edit?gid=0#gid=0';
  /* Must match READ_KEY in feedback-sheet/Code.gs. The web app checks it before returning the rows. */
  const READ_KEY = ''; /* admin read key removed from the public copy */

  const KEY = 'ks.feedback', NAME_KEY = 'ks.feedback.name', ADMIN_KEY = 'ks.feedback.admin', STATUS_KEY = 'ks.feedback.status';
  const KINDS = [['Idea', 'lightbulb', 'info'], ['Problem', 'bug_report', 'error'], ['Question', 'help_outline', 'warning'], ['Praise', 'thumb_up', 'success']];
  const STATUSES = ['New', 'Reviewed', 'Done'];
  const TONE = {
    info: 'bg-light-info-container text-light-on-info-container', error: 'bg-light-error-container text-light-on-error-container',
    warning: 'bg-light-warning-container text-light-on-warning-container', success: 'bg-light-success-container text-light-on-success-container',
  };

  const all = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const save = (list) => localStorage.setItem(KEY, JSON.stringify(list));
  /* A status chosen on the admin page. It stays in this browser and is not written back to the sheet. */
  const overrides = () => { try { const o = JSON.parse(localStorage.getItem(STATUS_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
  const saveOverrides = (o) => localStorage.setItem(STATUS_KEY, JSON.stringify(o));
  const statusOf = (id, fallback) => { const o = overrides()[id]; if (STATUSES.includes(o)) return o; const local = all().find((x) => x.id === id); if (local && STATUSES.includes(local.status)) return local.status; return STATUSES.includes(fallback) ? fallback : 'New'; };
  const setStatus = (id, status) => { const o = overrides(); o[id] = status; saveOverrides(o); const list = all(), f = list.find((x) => x.id === id); if (f) { f.status = status; save(list); } };
  const clearLocal = () => { save([]); localStorage.removeItem(STATUS_KEY); };
  const isAdmin = () => localStorage.getItem(ADMIN_KEY) === '1';
  const setAdmin = () => localStorage.setItem(ADMIN_KEY, '1');
  const kindOf = (k) => KINDS.find((x) => x[0] === k) || KINDS[0];

  const screenOf = () => (document.title.split('·')[0] || document.title || 'Unknown screen').trim();
  const pathOf = () => (location.pathname.split('/').pop() || 'index.html') + location.search + location.hash;
  const when = (iso) => { const d = new Date(iso); return isNaN(d.getTime()) ? String(iso || '') : d.toLocaleString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }); };

  /* A readable block, for pasting into a message */
  const textOf = (it) => `Keystone prototype feedback\nType: ${it.kind}\nScreen: ${it.screen} (${it.path})\nFrom: ${it.name || 'Not given'}\nWhen: ${when(it.at)}\n\n${it.text}`;

  const copy = (text) => {
    const fallback = () => { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) { /* nothing more to try */ } t.remove(); };
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(fallback);
    fallback(); return Promise.resolve();
  };

  /* Also send to the service in ENDPOINT, if there is one. Fire and forget: the item is already saved here. */
  const send = (it) => {
    if (!ENDPOINT) return;
    try { fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(Object.fromEntries(Object.entries(it).map(([k, v]) => [k, String(v)]))) }).catch(() => {}); } catch (e) { /* the saved copy is enough */ }
  };

  /* Status as typed in the sheet. Accepts the key (New, Reviewed, Done) or the label shown to users (Received, Being looked at, Done). Anything else counts as New. */
  const STATUS_WORDS = { new: 'New', received: 'New', reviewed: 'Reviewed', 'being looked at': 'Reviewed', done: 'Done' };
  const statusFromSheet = (v) => STATUS_WORDS[String(v || '').trim().toLowerCase()] || 'New';

  /* The rows in the feedback sheet, newest not guaranteed. Null when there is no endpoint. Rejects when the sheet cannot be read. */
  const loadSheet = () => {
    if (!ENDPOINT || !READ_KEY) return Promise.resolve(null);
    return fetch(`${ENDPOINT}?action=list&key=${encodeURIComponent(READ_KEY)}`)
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error((data && data.error) || 'Not a list');
        return data.filter((f) => f && f.id).map((f) => ({
          id: String(f.id), at: String(f.at || ''), kind: KINDS.some((k) => k[0] === f.kind) ? f.kind : 'Idea',
          text: String(f.text || ''), name: String(f.name || ''), screen: String(f.screen || ''),
          path: String(f.path || ''), window: String(f.window || ''), status: statusFromSheet(f.status),
          response: String(f.response || ''),
        }));
      });
  };

  /* The public board: the sheet rows the team has left on it, with the status and response they wrote. No names, no key. Null when there is no endpoint. Rejects when it cannot be read. */
  const loadBoard = () => {
    if (!ENDPOINT) return Promise.resolve(null);
    return fetch(`${ENDPOINT}?action=board`)
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error((data && data.error) || 'Not a list');
        return data.filter((f) => f && f.id).map((f) => ({
          id: String(f.id), at: String(f.at || ''), kind: KINDS.some((k) => k[0] === f.kind) ? f.kind : 'Idea',
          text: String(f.text || ''), screen: String(f.screen || ''), status: statusFromSheet(f.status),
          response: String(f.response || ''),
        }));
      });
  };

  const add = ({ kind, text, name }) => {
    const it = { id: 'fb-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: new Date().toISOString(), kind, text, name: name || '', screen: screenOf(), path: pathOf(), window: `${innerWidth} x ${innerHeight}`, status: 'New' };
    save([it, ...all()]); send(it); document.dispatchEvent(new CustomEvent('ks:feedback')); return it;
  };

  /* ---------- The form ---------- */
  const formBody = () => {
    const n = all().length, nm = localStorage.getItem(NAME_KEY) || '';
    return `<p class="text-body-md text-light-on-surface-variant mb-md">Tell us what works, what does not, or what you would change. It is saved with the screen you are on.</p>
      <fieldset class="mb-md"><legend class="block text-label-md text-light-on-surface-variant mb-xs">What kind of feedback is it?</legend>
        <div class="flex flex-wrap gap-xs">${KINDS.map(([k, ic], i) => `<label class="cursor-pointer"><input type="radio" name="fbKind" value="${k}" class="peer sr-only" ${i === 0 ? 'checked' : ''}>
          <span class="inline-flex items-center gap-xs px-md py-xs rounded-full border border-light-outline-subtle text-label-md text-light-on-surface-variant hover:bg-light-surface-subtle peer-checked:bg-light-primary-container peer-checked:text-light-primary peer-checked:border-light-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-light-primary">${icon(ic, 16)}${k}</span></label>`).join('')}</div></fieldset>
      <label for="fbText" class="block text-label-md text-light-on-surface-variant mb-xs">Your feedback</label>
      <textarea id="fbText" rows="5" maxlength="2000" placeholder="For example: the filter bar was hard to find, or it would help to see this at a glance." class="w-full rounded-sm border border-light-outline bg-light-surface px-md py-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-0"></textarea>
      <p data-fb-err role="alert" class="hidden text-body-sm text-light-error mt-xs"></p>
      <div class="mt-md"><label for="fbName" class="block text-label-md text-light-on-surface-variant mb-xs">Your name (optional)</label>
        <input id="fbName" type="text" maxlength="80" value="${esc(nm)}" autocomplete="name" class="w-full rounded-sm border border-light-outline bg-light-surface px-md py-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-0"></div>
      <p class="mt-md text-body-sm text-light-on-surface-muted flex items-start gap-xs">${icon('info', 14, 'mt-0.5 shrink-0')}<span>Sent with the screen you are on (<b class="font-semibold">${esc(screenOf())}</b>) and your window size.</span></p>
      <p class="mt-sm text-body-sm"><a href="feedback-board.html" class="text-light-primary hover:underline">See what others have said and what we have done</a></p>
      ${isAdmin() ? `<p class="mt-xs text-body-sm"><a href="feedback.html" class="text-light-primary hover:underline">View all feedback (${n})</a></p>` : ''}`;
  };

  const thanksBody = (it) => `<div class="flex flex-col items-center text-center gap-sm py-md">
      ${icon('check_circle', 40, 'text-light-success')}
      <h3 class="text-title-md">Thank you, your feedback is saved</h3>
      <p class="text-body-md text-light-on-surface-variant max-w-sm">${ENDPOINT ? 'It was also sent to the prototype team.' : 'It is saved in this browser only. To make sure the prototype owner sees it, copy it and send it on.'}</p>
      <div class="flex flex-wrap justify-center gap-sm mt-sm">
        <button type="button" data-fb-copy="${esc(it.id)}" class="inline-flex items-center gap-xs px-md py-xs rounded-sm border border-light-outline text-label-md text-light-primary hover:bg-light-primary-container">${icon('content_copy', 16)}Copy feedback</button>
        <button type="button" data-fb-again class="inline-flex items-center gap-xs px-md py-xs rounded-sm border border-light-outline text-label-md text-light-primary hover:bg-light-primary-container">${icon('add', 16)}Add more feedback</button></div>
      <a href="feedback-board.html" class="text-body-sm text-light-primary hover:underline mt-xs">See what others have said and what we have done</a>
      ${isAdmin() ? '<a href="feedback.html" class="text-body-sm text-light-primary hover:underline">View all feedback</a>' : ''}</div>`;

  const open = () => {
    const box = KS.dialog({ title: 'Share feedback', confirm: 'Send feedback', cancel: 'Cancel', size: 'max-w-lg', body: formBody(),
      onConfirm: (b) => {
        const text = b.querySelector('#fbText').value.trim(), err = b.querySelector('[data-fb-err]');
        if (!text) { err.textContent = 'Write your feedback first.'; err.classList.remove('hidden'); b.querySelector('#fbText').focus(); return false; }
        const name = b.querySelector('#fbName').value.trim();
        localStorage.setItem(NAME_KEY, name);
        const it = add({ kind: b.querySelector('input[name=fbKind]:checked').value, text, name });
        b.querySelector('.overflow-y-auto').innerHTML = thanksBody(it);
        b.querySelector('[data-confirm]').style.display = 'none';
        b.querySelector('[data-close]:not([aria-label])').textContent = 'Close';
        const first = b.querySelector('[data-fb-copy]'); if (first) first.focus({ preventScroll: true });
        return false;
      } });
    const t = box.querySelector('#fbText'); if (t) t.focus({ preventScroll: true });
    box.addEventListener('input', (e) => { if (e.target.id === 'fbText') box.querySelector('[data-fb-err]').classList.add('hidden'); });
    box.addEventListener('click', (e) => {
      const c = e.target.closest('[data-fb-copy]');
      if (c) { const it = all().find((x) => x.id === c.dataset.fbCopy); if (it) copy(textOf(it)).then(() => KS.toast('Feedback copied')); return; }
      if (e.target.closest('[data-fb-again]')) { box.querySelector('[data-close]').click(); setTimeout(open, 0); }
    });
    return box;
  };

  window.KSFeedback = { open, all, save, add, copy, textOf, when, kindOf, KINDS, STATUSES, TONE, ENDPOINT, SHEET_URL, READ_KEY, isAdmin, setAdmin, overrides, saveOverrides, statusOf, setStatus, clearLocal, loadSheet, loadBoard };
})();
