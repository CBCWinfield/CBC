/* Heart Turn Global: the site text editor in the page. A page of heartturnglobal.org opened with ?edit loads this
   (a one-line check in the page, so visitors never download it). It asks the accounts server whether the person
   signed in on this browser (the dashboard's sign-in) may edit the site; only then does anything change on the page.

   Every text the build marked data-edit="…" can be clicked and changed in place: plain text, with bold, italic and
   links (Ctrl/Cmd+B, Ctrl/Cmd+I, the toolbar's link button). Scripture (data-lock) shows a lock and can't be edited.
   Save & publish sends the changes to the accounts server (accounts/site-editor.js), which checks them, publishes
   them and keeps them through every rebuild. window.HTG_ADMIN_API points it at another server for tests. */
(function () {
  'use strict';
  if (window.__htgEditor) return;
  window.__htgEditor = true;
  const API = (window.HTG_ADMIN_API || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  const me = document.currentScript;
  const V = (/[?&]v=(\w+)/.exec((me && me.src) || '') || [])[1] || '1';
  const PENDING = 'htge.pending'; // published a moment ago, not live yet: { key: { from, to, at } }
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = (s) =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  let token = null;
  try {
    token = (JSON.parse(localStorage.getItem('htg.chat')) || {}).token || null;
  } catch (e) {
    token = null;
  }

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/assets/editor.css?v=' + V;
  document.head.appendChild(css);

  /* ---------- the bar ---------- */
  const exitUrl = (() => {
    const u = new URL(location.href);
    u.searchParams.delete('edit');
    return u.pathname + (u.search === '?' ? '' : u.search) + u.hash;
  })();
  const bar = document.createElement('div');
  bar.className = 'htge-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Site editor');
  bar.innerHTML =
    '<div class="htge-what"><span class="htge-dot" aria-hidden="true"></span><span class="htge-label">Editing</span><span class="htge-sep" aria-hidden="true">·</span><span data-count>Checking your sign-in…</span><span class="htge-sep htge-st-sep" aria-hidden="true" hidden>·</span><span class="htge-status" role="status"></span></div>' +
    '<button class="htge-btn htge-go" type="button" data-save disabled>Save &amp; publish</button>' +
    '<button class="htge-btn" type="button" data-discard disabled>Discard</button>' +
    '<a class="htge-btn htge-dash" href="/admin/#site">Dashboard</a>' +
    '<a class="htge-x" href="' +
    esc(exitUrl) +
    '" aria-label="Stop editing" title="Stop editing">×</a>';
  const tip = document.createElement('div');
  tip.className = 'htge-tip';
  tip.setAttribute('role', 'status');
  const mount = () => {
    document.body.appendChild(bar);
    document.body.appendChild(tip);
    document.documentElement.classList.add('htge-on');
  };
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
  const countEl = bar.querySelector('[data-count]'),
    statusEl = bar.querySelector('.htge-status'),
    saveBtn = bar.querySelector('[data-save]'),
    discardBtn = bar.querySelector('[data-discard]');
  let tipT = null;
  function say(text, kind, ms) {
    statusEl.textContent = text || '';
    statusEl.className = 'htge-status' + (kind ? ' ' + kind : '');
    bar.querySelector('.htge-st-sep').hidden = !text;
    tip.textContent = text || '';
    clearTimeout(tipT);
    if (text) tipT = setTimeout(() => (tip.textContent = ''), ms || Math.max(3500, text.length * 70));
  }
  function stop(message) {
    countEl.textContent = message;
    saveBtn.hidden = discardBtn.hidden = true;
  }

  /* ---------- talking to the server ---------- */
  function api(method, path, body) {
    const h = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return fetch(API + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }).then(
      (r) =>
        r
          .json()
          .catch(() => ({}))
          .then((j) => {
            if (!r.ok)
              throw Object.assign(new Error(j.error || 'Something went wrong. Try again.'), { status: r.status });
            return j;
          }),
      () => {
        throw new Error('We couldn’t reach the server just now. Check your connection and try again.');
      }
    );
  }

  /* ---------- what an edited text may hold: text, bold, italic, line breaks, links (as the server keeps it) ---------- */
  const LINK_OK = /^(https?:\/\/[^\s<>"'`]+|mailto:[^\s<>"'`]+|\/(?!\/)[^\s<>"'`]*|#[\w-]*)$/i;
  const KEEP = { B: 'b', STRONG: 'strong', I: 'i', EM: 'em' };
  // as the server writes text: only & < > escaped, and a no-break space kept visible as &nbsp;
  const escText = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\u00a0/g, '&nbsp;');
  function clean(node) {
    let out = '';
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) out += escText(n.nodeValue.replace(/[\t\n\r ]+/g, ' '));
      else if (n.nodeType !== 1) return;
      else if (n.tagName === 'BR') out += '<br>';
      else if (KEEP[n.tagName]) {
        const x = clean(n);
        if (x) out += '<' + KEEP[n.tagName] + '>' + x + '</' + KEEP[n.tagName] + '>';
      } else if (n.tagName === 'A') {
        const href = (n.getAttribute('href') || '').trim(),
          x = clean(n);
        out += LINK_OK.test(href) ? '<a href="' + esc(href) + '">' + x + '</a>' : x;
      } else if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(n.tagName)) return;
      else {
        // a <span style="font-weight:bold"> or a <div> a browser made: keep what it means
        const st = n.getAttribute('style') || '';
        let x = clean(n);
        if (/font-weight:\s*(bold|[6-9]00)/.test(st)) x = '<b>' + x + '</b>';
        if (/font-style:\s*italic/.test(st)) x = '<i>' + x + '</i>';
        out += (/^(DIV|P)$/.test(n.tagName) && out ? ' ' : '') + x;
      }
    });
    return out;
  }
  const norm = (html) => {
    const t = document.createElement('div');
    t.innerHTML = html;
    return clean(t)
      .replace(/^(\s|<br>)+|(\s|<br>)+$/g, '')
      .replace(/\s*<br>\s*/g, '<br>');
  };
  const textOf = (html) => {
    const t = document.createElement('div');
    t.innerHTML = html;
    return t.textContent.replace(/\s+/g, ' ').trim();
  };

  /* ---------- the texts on this page ---------- */
  const items = []; // { el, key, base (as published), was (when editing began) }
  const byKey = {};
  let active = null;
  function pending() {
    try {
      const p = JSON.parse(sessionStorage.getItem(PENDING)) || {};
      for (const k of Object.keys(p)) if (Date.now() - p[k].at > 10 * 60e3) delete p[k];
      return p;
    } catch (e) {
      return {};
    }
  }
  function setPending(p) {
    try {
      sessionStorage.setItem(PENDING, JSON.stringify(p));
    } catch (e) {
      /* this visit only */
    }
  }
  const changed = () => items.filter((i) => norm(i.el.innerHTML) !== i.base);
  function count() {
    const n = changed().length;
    countEl.textContent = n === 0 ? 'No changes' : n === 1 ? '1 change' : n + ' changes';
    bar.classList.toggle('dirty', n > 0);
    saveBtn.disabled = discardBtn.disabled = n === 0 || saving;
    items.forEach((i) => i.el.classList.toggle('htge-changed', norm(i.el.innerHTML) !== i.base));
  }

  /* ---------- the toolbar over the text being edited ---------- */
  const tools = document.createElement('div');
  tools.className = 'htge-tools';
  tools.setAttribute('role', 'toolbar');
  tools.setAttribute('aria-label', 'Text');
  tools.innerHTML =
    '<button type="button" data-cmd="bold" title="Bold (Ctrl+B)" aria-label="Bold"><b>B</b></button>' +
    '<button type="button" data-cmd="italic" title="Italic (Ctrl+I)" aria-label="Italic"><i>I</i></button>' +
    '<button type="button" data-cmd="link" title="Link (Ctrl+K)" aria-label="Link"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg></button>' +
    '<button type="button" class="htge-done" data-cmd="done">Done</button>';
  tools.addEventListener('mousedown', (e) => e.preventDefault()); // keep the selection in the text
  tools.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !active) return;
    const cmd = b.getAttribute('data-cmd');
    if (cmd === 'done') return finish();
    if (cmd === 'link') return link();
    document.execCommand(cmd);
    count();
  });
  function place() {
    if (!active) return;
    const r = active.el.getBoundingClientRect();
    const h = 40,
      w = tools.offsetWidth || 190;
    let top = r.top + window.scrollY - h - 10;
    if (r.top - h - 10 < 60) top = r.bottom + window.scrollY + 10;
    const left = Math.max(
      8,
      Math.min(r.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - w - 8)
    );
    tools.style.top = top + 'px';
    tools.style.left = left + 'px';
  }
  function link() {
    const sel = window.getSelection();
    const a = sel.anchorNode && sel.anchorNode.parentElement && sel.anchorNode.parentElement.closest('a');
    const inside = a && active.el.contains(a) && a !== active.el ? a : null;
    const now = inside ? inside.getAttribute('href') : '';
    const url = window.prompt(
      'Link to (https://…, mailto:… or a page here such as /give/). Leave it empty to remove the link.',
      now || 'https://'
    );
    if (url == null) return;
    const u = url.trim();
    if (!u || u === 'https://') {
      if (inside) {
        const r = document.createRange();
        r.selectNodeContents(inside);
        sel.removeAllRanges();
        sel.addRange(r);
      }
      document.execCommand('unlink');
    } else if (!LINK_OK.test(u)) {
      say('A link can only start with https://, http://, mailto: or / (a page on this site).', 'bad');
      return;
    } else if (inside) inside.setAttribute('href', u);
    else if (sel.isCollapsed) document.execCommand('insertHTML', false, '<a href="' + esc(u) + '">' + esc(u) + '</a>');
    else document.execCommand('createLink', false, u);
    count();
  }

  /* ---------- editing one text ---------- */
  function caretAt(x, y) {
    let r = null;
    if (document.caretRangeFromPoint) r = document.caretRangeFromPoint(x, y);
    else if (document.caretPositionFromPoint) {
      const p = document.caretPositionFromPoint(x, y);
      if (p) {
        r = document.createRange();
        r.setStart(p.offsetNode, p.offset);
      }
    }
    if (r && active && active.el.contains(r.startContainer)) {
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
    }
  }
  function start(it, e) {
    if (active && active.el === it.el) return;
    if (active) finish();
    active = it;
    it.was = it.el.innerHTML;
    it.el.classList.add('htge-active');
    it.el.classList.remove('htge-conflict');
    it.el.setAttribute('contenteditable', 'true');
    it.el.setAttribute('spellcheck', 'true');
    it.el.focus({ preventScroll: true });
    if (e) caretAt(e.clientX, e.clientY);
    document.body.appendChild(tools);
    place();
  }
  function finish(revert) {
    if (!active) return;
    const it = active;
    active = null;
    if (revert) it.el.innerHTML = it.was;
    else {
      const n = norm(it.el.innerHTML);
      if (!textOf(n)) {
        it.el.innerHTML = it.was;
        say('A text can’t be left empty, so it was put back.', 'bad');
      } else if (n !== norm(it.was)) it.el.innerHTML = n;
    }
    it.el.removeAttribute('contenteditable');
    it.el.removeAttribute('spellcheck');
    it.el.classList.remove('htge-active');
    if (tools.parentNode) tools.remove();
    count();
  }
  const lockBadge = document.createElement('div');
  lockBadge.className = 'htge-lock';
  lockBadge.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Scripture · can’t be edited';
  let lockTapped = 0;
  function showLock(el) {
    const r = el.getBoundingClientRect();
    document.body.appendChild(lockBadge);
    const w = lockBadge.offsetWidth;
    lockBadge.style.top = Math.max(r.top + window.scrollY - lockBadge.offsetHeight - 6, window.scrollY + 58) + 'px';
    lockBadge.style.left =
      Math.max(
        8,
        Math.min(r.right + window.scrollX - w, window.scrollX + document.documentElement.clientWidth - w - 8)
      ) + 'px';
  }

  function wire() {
    document.addEventListener(
      'click',
      (e) => {
        if (e.target.closest('.htge-bar, .htge-tools')) return;
        const el = e.target.closest('[data-edit]');
        if (el && byKey[el.getAttribute('data-edit')]) {
          e.preventDefault();
          e.stopPropagation();
          start(byKey[el.getAttribute('data-edit')], e);
          return;
        }
        const lock = e.target.closest('[data-lock]');
        if (lock) {
          e.preventDefault();
          showLock(lock);
          lockTapped = Date.now(); // on a phone, a tap shows it: keep it a moment
          say('Scripture is never edited here.', '', 2500);
          return;
        }
        if (lockBadge.parentNode) lockBadge.remove();
        if (active) finish();
        // a link to another page of the site: keep editing there
        const a = e.target.closest('a[href]');
        if (a && !e.defaultPrevented && !a.target && !e.metaKey && !e.ctrlKey) {
          const u = new URL(a.href, location.href);
          if (
            u.origin === location.origin &&
            u.pathname !== location.pathname &&
            !/^\/(bible|study|admin)\//.test(u.pathname)
          ) {
            e.preventDefault();
            u.searchParams.set('edit', '');
            location.href = u.pathname + '?' + u.searchParams.toString().replace(/edit=(&|$)/, 'edit$1') + u.hash;
          }
        }
      },
      true
    );
    // a form on the page doesn't send while editing
    document.addEventListener('submit', (e) => e.preventDefault(), true);
    document.addEventListener('keydown', (e) => {
      if (!active || !active.el.contains(e.target)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        finish(true);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) document.execCommand('insertLineBreak');
        else finish();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        link();
      } else if (e.key === ' ' && active.el.tagName === 'BUTTON') {
        e.preventDefault(); // a space in a button's text, not a press of the button
        document.execCommand('insertText', false, ' ');
      }
    });
    document.addEventListener('paste', (e) => {
      if (!active || !active.el.contains(e.target)) return;
      e.preventDefault();
      const t = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
      document.execCommand('insertText', false, t.replace(/\s+/g, ' '));
    });
    document.addEventListener('drop', (e) => {
      if (active && active.el.contains(e.target)) e.preventDefault();
    });
    document.addEventListener('input', (e) => {
      if (active && active.el.contains(e.target)) count();
    });
    document.addEventListener('focusout', () => {
      setTimeout(() => {
        if (active && !active.el.contains(document.activeElement) && !tools.contains(document.activeElement)) finish();
      }, 0);
    });
    document.addEventListener('mouseover', (e) => {
      const lock = e.target.closest && e.target.closest('[data-lock]');
      if (lock) showLock(lock);
      else if (lockBadge.parentNode && Date.now() - lockTapped > 2000) lockBadge.remove();
    });
    window.addEventListener('resize', place);
    window.addEventListener('beforeunload', (e) => {
      if (changed().length) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
    saveBtn.addEventListener('click', save);
    discardBtn.addEventListener('click', () => {
      if (active) finish();
      const n = changed().length;
      if (!n || !window.confirm('Discard ' + (n === 1 ? 'this change' : 'these ' + n + ' changes') + '?')) return;
      changed().forEach((i) => (i.el.innerHTML = i.base));
      count();
      say('Discarded.');
    });
  }

  let saving = false;
  function save() {
    if (active) finish();
    const list = changed();
    if (!list.length || saving) return;
    saving = true;
    count();
    say('Publishing…');
    api('POST', '/admin/site/save', {
      page: location.pathname,
      changes: list.map((i) => ({ key: i.key, base: i.base, html: norm(i.el.innerHTML) })),
    }).then(
      (j) => {
        saving = false;
        const p = pending();
        (j.saved || []).forEach((s) => {
          const it = byKey[s.key];
          if (!it) return;
          p[s.key] = { from: it.base, to: s.html, at: Date.now() };
          it.base = s.html;
          it.el.innerHTML = s.html;
          it.el.classList.remove('htge-conflict');
        });
        setPending(p);
        (j.conflicts || []).forEach((c) => {
          const it = byKey[c.key];
          if (!it) return;
          it.el.classList.add('htge-conflict');
          it.el.title = c.why + (c.current != null ? ' It now reads: “' + textOf(c.current) + '”.' : '');
        });
        count();
        if (j.conflicts && j.conflicts.length)
          say(
            (j.published ? 'Published, live in about a minute. ' : '') +
              (j.conflicts.length === 1 ? 'One text' : j.conflicts.length + ' texts') +
              ' (in red) changed since you opened the page and weren’t saved. Reload the page to edit them again.',
            'bad',
            9000
          );
        else say(j.published ? 'Published, live in about a minute.' : j.message || 'Saved.', 'ok', 6000);
      },
      (err) => {
        saving = false;
        count();
        say(err.message, 'bad', 9000);
      }
    );
  }

  /* ---------- first, is this person allowed? ---------- */
  function begin() {
    const els = $$('[data-edit]');
    if (!els.length) return stop('This page can’t be edited here.');
    if (!token) {
      stop('Sign in on the dashboard first.');
      bar.querySelector('.htge-dash').textContent = 'Sign in';
      bar.querySelector('.htge-dash').href = '/admin/';
      return;
    }
    api('GET', '/admin/site/me').then(
      () => {
        const p = pending();
        let still = 0;
        els.forEach((el) => {
          const key = el.getAttribute('data-edit');
          if (byKey[key]) return;
          let base = norm(el.innerHTML);
          // published a moment ago but not live yet: show (and edit from) what was published
          if (p[key] && p[key].from === base) {
            el.innerHTML = p[key].to;
            base = norm(p[key].to);
            still++;
          }
          const it = { el, key, base };
          items.push(it);
          byKey[key] = it;
        });
        wire();
        count();
        say(
          still
            ? 'Your last changes are still going live; they’re shown here.'
            : 'Click any text to change it. Scripture can’t be edited.',
          '',
          5000
        );
      },
      (err) =>
        stop(
          err.status === 401
            ? 'Your sign-in has run out. Sign in on the dashboard again.'
            : err.status === 403
              ? 'Your account can’t edit the site.'
              : err.message
        )
    );
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin);
  else begin();
})();
