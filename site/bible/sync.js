/* God's Word sync (window.HTGSync): an opt-in account that sends each changed 'htg.bible.<key>' to the accounts
   server and applies newer changes from other devices, key by key. Caches and voice notes stay on the device. */
(function () {
  'use strict';
  if (window.HTGSync) return;
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var P = 'htg.bible.',
    AUTH = 'htg.chat',
    META = P + 'sync';
  var NEVER = { vers: 1, vers2: 1, removed: 1, comm: 1, sync: 1, push: 1 }; // caches, sync's own bookkeeping, this device's push subscription
  var NAME_RE = /^[a-z][a-z0-9_-]{0,39}$/;
  var PUSH_WAIT = window.HTG_SYNC_PUSH_MS || 2500,
    PULL_EVERY = window.HTG_SYNC_PULL_MS || 4 * 60e3,
    WAKE_AFTER = 2500,
    GIVE_UP = 75e3;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function LS() {
    try {
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }
  var proto = window.Storage && Storage.prototype,
    rawSet = proto && proto.setItem,
    rawRemove = proto && proto.removeItem;
  function lsGet(k) {
    var s = LS();
    try {
      return s ? s.getItem(k) : null;
    } catch (e) {
      return null;
    }
  }
  function lsSet(k, v) {
    var s = LS();
    try {
      if (s) rawSet.call(s, k, v);
      return true;
    } catch (e) {
      return false;
    }
  }
  function lsRemove(k) {
    var s = LS();
    try {
      if (s) rawRemove.call(s, k);
    } catch (e) {
      /* gone already */
    }
  }
  function json(s, d) {
    try {
      var v = JSON.parse(s);
      return v == null ? d : v;
    } catch (e) {
      return d;
    }
  }
  function hash(s) {
    if (s == null) return '-';
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36) + ':' + s.length;
  }
  function now() {
    return Date.now();
  }

  /* ---------- who is signed in (shared with Bible Chat) ---------- */
  function who() {
    var a = json(lsGet(AUTH), {});
    return a && a.token && a.me && a.me.user ? { token: a.token, user: a.me.user, me: a.me } : null;
  }
  function keepWho(token, me) {
    if (token) lsSet(AUTH, JSON.stringify({ token: token, me: me }));
    else lsRemove(AUTH);
    try {
      window.dispatchEvent(new CustomEvent('htg:bible-account', { detail: { signedIn: !!token } }));
    } catch (e) {
      /* old browser */
    }
  }
  function account() {
    var w = who();
    return w ? { token: w.token, name: w.user.name || '' } : null;
  }

  /* ---------- what this device knows ---------- */
  // M: at[key] when the key last changed (here or arriving), sent[key] the change the server has, h[key] a hash of
  // its text (to notice changes), uid the account this device last synced with, last the last good sync.
  var M = (function () {
    var m = json(lsGet(META), {});
    return { at: m.at || {}, sent: m.sent || {}, h: m.h || {}, uid: m.uid || '', last: m.last || 0 };
  })();
  function saveMeta() {
    lsSet(META, JSON.stringify(M));
  }
  function names() {
    var s = LS(),
      out = [];
    if (!s) return out;
    try {
      for (var i = 0; i < s.length; i++) {
        var k = s.key(i);
        if (k && k.indexOf(P) === 0) {
          var n = k.slice(P.length);
          if (NAME_RE.test(n) && !NEVER[n]) out.push(n);
        }
      }
    } catch (e) {
      /* storage closed */
    }
    return out;
  }
  // Notice what changed since the last look: new or edited keys, and removed ones.
  function scan() {
    var seen = {},
      changed = false,
      t = now();
    names().forEach(function (n) {
      seen[n] = 1;
      var h = hash(lsGet(P + n));
      if (M.h[n] !== h) {
        M.h[n] = h;
        M.at[n] = t;
        changed = true;
      }
    });
    Object.keys(M.h).forEach(function (n) {
      if (!seen[n] && M.h[n] !== '-') {
        M.h[n] = '-';
        M.at[n] = t;
        changed = true;
      }
    });
    if (changed) {
      saveMeta();
      if (who()) pushSoon();
    }
    return changed;
  }
  var scanT = null;
  function scanSoon() {
    clearTimeout(scanT);
    scanT = setTimeout(scan, 250);
  }
  var applying = false;
  if (proto && rawSet) {
    // Writes by any of the app's code are noticed right away (the periodic look catches anything else).
    proto.setItem = function (k) {
      rawSet.apply(this, arguments);
      try {
        if (!applying && typeof k === 'string' && k.indexOf(P) === 0 && k !== META && this === LS()) scanSoon();
      } catch (e) {
        /* only a hint */
      }
    };
    proto.removeItem = function (k) {
      rawRemove.apply(this, arguments);
      try {
        if (!applying && typeof k === 'string' && k.indexOf(P) === 0 && k !== META && this === LS()) scanSoon();
      } catch (e) {
        /* only a hint */
      }
    };
  }
  window.addEventListener('htg:bible-data', scanSoon);
  window.addEventListener('storage', function (e) {
    if (!e.key || (e.key.indexOf(P) === 0 && e.key !== META)) scanSoon();
    if (e.key === AUTH) {
      paint();
      if (who()) syncNow();
    }
  });

  /* ---------- talking to the server ---------- */
  var S = { state: 'idle', error: '', busy: false, retry: 0 };
  function setState(state, error) {
    S.state = state;
    S.error = error || '';
    paint();
    try {
      window.dispatchEvent(new CustomEvent('htg:bible-sync-status', { detail: status() }));
    } catch (e) {
      /* old browser */
    }
  }
  function call(method, path, body) {
    var w = who(),
      h = { 'Content-Type': 'application/json' };
    if (w) h.Authorization = 'Bearer ' + w.token;
    var ctl = window.AbortController ? new AbortController() : null,
      wake = setTimeout(function () {
        if (S.busy) setState('waking');
      }, WAKE_AFTER),
      stop = setTimeout(function () {
        if (ctl) ctl.abort();
      }, GIVE_UP);
    return fetch(API + path, {
      method: method,
      headers: h,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl ? ctl.signal : undefined,
      cache: 'no-store',
    })
      .then(
        function (r) {
          return r
            .json()
            .catch(function () {
              return {};
            })
            .then(function (j) {
              if (!r.ok)
                throw Object.assign(new Error(j.error || 'Something went wrong. Try again.'), { status: r.status });
              return j;
            });
        },
        function () {
          throw Object.assign(new Error('offline'), { offline: true });
        }
      )
      .finally(function () {
        clearTimeout(wake);
        clearTimeout(stop);
      });
  }

  // Put two versions of one key together the first time a device joins: the account's wins where both differ,
  // and anything only one of them has is kept (objects key by key, lists item by item).
  function isObj(x) {
    return x && typeof x === 'object' && !Array.isArray(x);
  }
  function together(a, b) {
    if (isObj(a) && isObj(b)) {
      var o = {};
      Object.keys(a).forEach(function (k) {
        o[k] = a[k];
      });
      Object.keys(b).forEach(function (k) {
        o[k] = k in a ? together(a[k], b[k]) : b[k];
      });
      return o;
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      var seen = {},
        out = a.slice();
      a.forEach(function (x) {
        seen[JSON.stringify(x)] = 1;
      });
      b.forEach(function (x) {
        var k = JSON.stringify(x);
        if (!seen[k]) {
          seen[k] = 1;
          out.push(x);
        }
      });
      return out;
    }
    return a;
  }
  // Where this device is reading, and how it lays the text out, stay this device's own: another device's (or an old
  // copy on the account) never moves it (6 Dec 2026, Pastor Anthony: "everytime that happens it seems im back at
  // exodus 20"). Everything else in the reading settings still follows the account.
  var HERE_ONLY = ['b', 'c', 'vbv', 'view', 'tr2'];
  function keepHere(n, v, mine) {
    if (n !== 'state' || v == null || mine == null) return v;
    var a = json(v, null),
      m = json(mine, null);
    if (!isObj(a) || !isObj(m)) return v;
    HERE_ONLY.forEach(function (k) {
      if (k in m) a[k] = m[k];
      else delete a[k];
    });
    return JSON.stringify(a);
  }
  // The server's newer keys, written here (without counting them as changes made here).
  function apply(data, join) {
    var changed = [],
      t = now();
    applying = true;
    try {
      Object.keys(data || {}).forEach(function (n) {
        if (!NAME_RE.test(n) || NEVER[n]) return;
        var x = data[n],
          mine = lsGet(P + n),
          localAt = M.at[n] || 0;
        if (x && x.v != null) x = { v: keepHere(n, x.v, mine), at: x.at };
        if (join && x.v != null && mine != null && hash(mine) !== hash(x.v)) {
          var merged = JSON.stringify(together(json(x.v, null), json(mine, null)));
          if (merged !== 'null' && lsSet(P + n, merged)) {
            M.h[n] = hash(merged);
            M.at[n] = t;
            M.sent[n] = 0;
            changed.push(n);
          }
          return;
        }
        if (!join && x.at <= localAt) return;
        if (join && x.v == null) {
          // removed on another device: a joining device keeps (and sends) its own copy
          if (mine == null) {
            M.at[n] = Math.max(localAt, x.at);
            M.sent[n] = x.at;
          } else {
            M.at[n] = t;
            M.sent[n] = 0;
          }
          return;
        }
        if (x.v == null) {
          if (mine != null) {
            lsRemove(P + n);
            changed.push(n);
          }
          M.h[n] = '-';
        } else {
          if (mine !== x.v) {
            lsSet(P + n, x.v);
            changed.push(n);
          }
          M.h[n] = hash(x.v);
        }
        M.at[n] = x.at;
        M.sent[n] = x.at;
      });
    } finally {
      applying = false;
    }
    saveMeta();
    if (changed.length) {
      try {
        window.dispatchEvent(new CustomEvent('htg:bible-synced', { detail: { keys: changed } }));
      } catch (e) {
        /* old browser */
      }
    }
    return changed;
  }
  function pending() {
    return Object.keys(M.at).filter(function (n) {
      return !NEVER[n] && NAME_RE.test(n) && (M.at[n] || 0) > (M.sent[n] || 0);
    });
  }

  var pushT = null,
    pullT = null,
    retryT = null,
    run = null,
    again = ''; // again: 'pull' or 'push', what was asked for while a sync ran
  function pushSoon() {
    clearTimeout(pushT);
    pushT = setTimeout(function () {
      syncNow(true);
    }, PUSH_WAIT);
  }
  // One sync: (the first time on this device for this account) bring the account's data and put it together with
  // this device's; then send what changed here; the reply brings back anything newer from other devices.
  function syncNow(pushOnly) {
    if (run) {
      if (!pushOnly) again = 'pull';
      else if (!again) again = 'push';
      return run;
    }
    var w = who();
    if (!w) {
      setState('idle');
      return Promise.resolve();
    }
    S.busy = true;
    if (S.state !== 'waking') setState('syncing');
    scan();
    var join = M.uid !== w.user.id;
    if (join) {
      M.sent = {};
      names().forEach(function (n) {
        M.at[n] = M.at[n] || now();
      });
      saveMeta();
    }
    var step =
      join || !pushOnly
        ? call('GET', '/bible/data').then(function (j) {
            apply(j.data, join);
            if (join) {
              M.uid = w.user.id;
              saveMeta();
            }
          })
        : Promise.resolve();
    run = step
      .then(function () {
        var keys = pending();
        if (!keys.length) return null;
        var data = {};
        keys.forEach(function (n) {
          data[n] = { v: lsGet(P + n), at: M.at[n] };
        });
        var sentAt = {};
        keys.forEach(function (n) {
          sentAt[n] = M.at[n];
        });
        return call('PUT', '/bible/data', { data: data }).then(function (j) {
          keys.forEach(function (n) {
            if (M.at[n] === sentAt[n]) M.sent[n] = sentAt[n];
          });
          saveMeta();
          apply(j.data, false);
        });
      })
      .then(
        function () {
          M.last = now();
          saveMeta();
          S.retry = 0;
          S.busy = false;
          setState('idle');
        },
        function (e) {
          S.busy = false;
          if (e.status === 401) {
            keepWho(null);
            M.uid = '';
            saveMeta();
            setState('idle', 'You were signed out. Sign in again to keep syncing.');
            return;
          }
          if (e.status === 413 || e.status === 400) {
            setState('error', e.message);
            return;
          }
          if (e.offline) {
            // the server didn't answer: offline only if the site itself can't be reached either (32-offline.js)
            (window.HTGReallyOffline ? window.HTGReallyOffline() : Promise.resolve(navigator.onLine === false)).then(
              function (off) {
                if (off) setState('offline');
                else
                  setState(
                    'error',
                    'Couldn’t reach the sync server just now. Your changes are kept here, and it will try again.'
                  );
              }
            );
          } else setState('error', e.message || 'Syncing didn’t work just now. It will try again.');
          S.retry = Math.min(S.retry + 1, 6);
          clearTimeout(retryT);
          retryT = setTimeout(
            function () {
              syncNow();
            },
            [15, 30, 60, 120, 240, 300][S.retry - 1] * 1000
          );
        }
      )
      .then(function () {
        run = null;
        if (again) {
          var full = again === 'pull';
          again = '';
          return syncNow(!full);
        }
      });
    return run;
  }
  function pullLoop() {
    clearTimeout(pullT);
    pullT = setTimeout(function () {
      if (who() && document.visibilityState !== 'hidden') syncNow();
      pullLoop();
    }, PULL_EVERY);
  }
  var lastFocus = 0;
  function onBack() {
    if (!who() || now() - lastFocus < 30e3) return;
    lastFocus = now();
    syncNow();
  }
  window.addEventListener('focus', onBack);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') onBack();
  });
  window.addEventListener('online', function () {
    if (who()) syncNow();
  });
  setInterval(function () {
    if (who() && document.visibilityState !== 'hidden') scan();
  }, 5000);

  /* ---------- the panel ---------- */
  var mounts = [],
    view = { mode: '', msg: '', confirm: false };
  function ago(t) {
    if (!t) return 'not yet';
    var s = Math.round((now() - t) / 1000);
    if (s < 45) return 'just now';
    if (s < 90) return 'a minute ago';
    var m = Math.round(s / 60);
    if (m < 60) return m + ' minutes ago';
    var h = Math.round(m / 60);
    if (h < 24) return h === 1 ? 'an hour ago' : h + ' hours ago';
    return new Date(t).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
  }
  function line() {
    if (S.state === 'syncing') return '<span class="bs-dot on"></span>Syncing…';
    if (S.state === 'waking')
      return '<span class="bs-dot on"></span>Waking the server… It rests when no one is using it, so the first sync can take up to a minute.';
    if (S.state === 'offline')
      return '<span class="bs-dot off"></span>You’re offline. Your changes are kept here and will sync when you’re back online.';
    if (S.state === 'error') return '<span class="bs-dot err"></span>' + esc(S.error);
    return (
      '<span class="bs-dot ok"></span>Synced ' +
      esc(ago(M.last)) +
      (pending().length ? ' · ' + pending().length + ' change' + (pending().length === 1 ? '' : 's') + ' waiting' : '')
    );
  }
  var ICON =
    '<svg class="bs-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15.5A4.5 4.5 0 0 0 16 9a6 6 0 0 0-11.6 2A4 4 0 0 0 6 19h12.5"/><path d="M12 12v7M9 16l3 3 3-3"/></svg>';
  function html() {
    var w = who();
    if (w) {
      var u = w.user;
      return (
        '<div class="bs bs-in">' +
        ICON +
        '<div class="bs-main"><h3 class="bs-h">Your notes are on every device</h3>' +
        '<p class="bs-who">Signed in as <b>' +
        esc(u.name || '') +
        '</b>' +
        (u.email ? ' · ' + esc(u.email) : '') +
        '</p>' +
        '<p class="bs-line" role="status" aria-live="polite">' +
        line() +
        '</p>' +
        (view.msg ? '<p class="bs-msg">' + esc(view.msg) + '</p>' : '') +
        (view.confirm
          ? '<div class="bs-confirm"><p><b>Erase everything saved in your account?</b> Each device keeps its own copy, and this device stops syncing.</p><div class="bs-row"><button type="button" class="bs-btn bs-danger" data-bs="erase-yes">Erase it</button><button type="button" class="bs-btn" data-bs="erase-no">Keep it</button></div></div>'
          : '<div class="bs-row"><button type="button" class="bs-btn bs-main-btn" data-bs="now"' +
            (S.busy ? ' disabled' : '') +
            '>Sync now</button><button type="button" class="bs-btn" data-bs="out">Sign out</button></div>' +
            '<p class="bs-small">Private to you: nothing here is shared or made public. Voice notes stay on the device they were recorded on. Signing out also signs you out of Bible Chat. <a href="/account/notifications/">Notification settings</a> · <button type="button" class="bs-link" data-bs="erase">Erase my synced data</button></p>') +
        '</div></div>'
      );
    }
    var form = '';
    if (view.mode === 'in')
      form =
        '<form class="bs-form" data-bs-form="in"><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required minlength="8"></label><div class="bs-row"><button class="bs-btn bs-main-btn" type="submit">Sign in</button><button type="button" class="bs-btn" data-bs="cancel">Cancel</button></div><p class="bs-small"><button type="button" class="bs-link" data-bs="forgot">Forgot your password?</button></p><div class="bs-new"><span>New here?</span><button type="button" class="bs-btn bs-new-btn" data-bs="join">Create a free account</button></div></form>';
    if (view.mode === 'join')
      form =
        '<form class="bs-form" data-bs-form="join"><label>Your name<input name="name" autocomplete="name" required maxlength="60"></label><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password<input name="password" type="password" autocomplete="new-password" required minlength="8" aria-describedby="bsPwHint"></label><span class="bs-hint" id="bsPwHint">At least 8 characters.</span><label>Mobile phone (optional)<input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="20"></label><label class="bs-check"><input type="checkbox" name="notify" checked> <span>Email me when someone replies to me or sends me a message. You can change this any time.</span></label><label class="bs-hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label><div class="bs-row"><button class="bs-btn bs-main-btn" type="submit">Create my account</button><button type="button" class="bs-btn" data-bs="cancel">Cancel</button></div><p class="bs-small">Already have one (Bible Chat or Heart Turn Kids)? <button type="button" class="bs-link" data-bs="in">Sign in</button></p></form>';
    if (view.mode === 'forgot')
      form =
        '<form class="bs-form" data-bs-form="forgot"><label>Email<input name="email" type="email" autocomplete="email" required></label><div class="bs-row"><button class="bs-btn bs-main-btn" type="submit">Email me a link</button><button type="button" class="bs-btn" data-bs="in">Back</button></div></form>';
    return (
      '<div class="bs bs-out">' +
      ICON +
      (view.ctx === 'community'
        ? '<div class="bs-main"><h3 class="bs-h">' +
          (view.mode === 'in' ? 'Sign in to the Community' : 'Create your free account') +
          '</h3><p class="bs-text">One free account for the Community, your notes on every device, and the Discussion.</p>'
        : '<div class="bs-main"><h3 class="bs-h">Keep your notes on every device</h3>' +
          '<p class="bs-text">Sign in and your highlights, notes, bookmarks, plans, memory verses, prayers, and journal follow you to your phone, tablet, and computer. It’s the same free account as Bible Chat.</p>') +
      (view.msg ? '<p class="bs-msg" role="status">' + esc(view.msg) + '</p>' : '') +
      (form ||
        '<div class="bs-row"><button type="button" class="bs-btn bs-main-btn" data-bs="join">Create a free account</button><button type="button" class="bs-btn" data-bs="in">Sign in</button></div>') +
      '<p class="bs-small">Private to you: nothing you sync is shared or made public. Without an account, everything stays on this device.</p></div></div>'
    );
  }
  function paint() {
    mounts = mounts.filter(function (m) {
      return document.contains(m.el);
    });
    mounts.forEach(function (m) {
      var f = document.activeElement,
        inForm = f && m.el.contains(f) && f.form;
      if (inForm) {
        var ln = m.el.querySelector('.bs-line');
        if (ln) ln.innerHTML = line();
        return;
      } // don't wipe what someone is typing
      m.el.innerHTML = html();
    });
  }
  function focusFirst(el) {
    setTimeout(function () {
      var i = el.querySelector('.bs-form input:not([tabindex="-1"])');
      if (i) i.focus();
    }, 30);
  }
  function onClick(m, e) {
    var b = e.target.closest('[data-bs]');
    if (!b) return;
    var k = b.getAttribute('data-bs');
    if (k === 'in' || k === 'join' || k === 'forgot') {
      view.mode = k;
      view.msg = '';
      m.el.innerHTML = html();
      focusFirst(m.el);
      return;
    }
    if (k === 'cancel') {
      view.mode = '';
      view.msg = '';
      m.el.innerHTML = html();
      if (asking && m.el.closest && m.el.closest('.bs-dlg')) {
        var d = m.el.closest('.bs-dlg');
        d.querySelector('.bs-x').click();
      }
      return;
    }
    if (k === 'now') {
      view.msg = '';
      syncNow();
      return;
    }
    if (k === 'out') {
      signOut(false);
      if (m.api && m.api.toast) m.api.toast('Signed out');
      return;
    }
    if (k === 'erase') {
      view.confirm = true;
      m.el.innerHTML = html();
      return;
    }
    if (k === 'erase-no') {
      view.confirm = false;
      m.el.innerHTML = html();
      return;
    }
    if (k === 'erase-yes') {
      b.disabled = true;
      call('DELETE', '/bible/data').then(
        function () {
          keepWho(null);
          M.uid = '';
          M.sent = {};
          saveMeta();
          view = {
            mode: '',
            msg: 'Your synced data is erased, and this device has stopped syncing. Everything is still here on this device.',
            confirm: false,
          };
          setState('idle');
        },
        function (er) {
          view.confirm = false;
          view.msg = er.offline
            ? 'You’re offline, so nothing was erased. Try again when you’re back online.'
            : er.message;
          paint();
        }
      );
    }
  }
  function onSubmit(m, e) {
    var f = e.target.closest('[data-bs-form]');
    if (!f) return;
    e.preventDefault();
    var kind = f.getAttribute('data-bs-form'),
      v = {};
    Array.prototype.forEach.call(f.elements, function (x) {
      if (x.name) v[x.name] = x.type === 'checkbox' ? x.checked : x.value;
    });
    var btn = f.querySelector('button[type="submit"]');
    btn.disabled = true;
    var was = btn.textContent;
    btn.textContent = 'One moment…';
    var slow = setTimeout(function () {
      btn.textContent = 'Waking the server…';
    }, WAKE_AFTER);
    var done = function () {
      clearTimeout(slow);
      btn.disabled = false;
      btn.textContent = was;
    };
    if (kind === 'forgot') {
      call('POST', '/chat/forgot', { email: v.email }).then(
        function () {
          done();
          view = {
            mode: 'in',
            msg: 'If that email has an account, a link to choose a new password is on its way. Choose it there, then come back here and sign in.',
            confirm: false,
          };
          m.el.innerHTML = html();
        },
        function (er) {
          done();
          view.msg = er.offline ? 'We couldn’t reach the server. Check your connection and try again.' : er.message;
          m.el.innerHTML = html();
        }
      );
      return;
    }
    var path = kind === 'join' ? '/chat/signup' : '/chat/login',
      body =
        kind === 'join'
          ? {
              name: v.name,
              email: v.email,
              password: v.password,
              phone: v.phone || '',
              notify: v.notify,
              website: v.website || '',
            }
          : { email: v.email, password: v.password };
    call('POST', path, body).then(
      function (j) {
        done();
        keepWho(j.token, j.me);
        view = { mode: '', msg: '', confirm: false };
        if (m.api && m.api.toast)
          m.api.toast(
            kind === 'join'
              ? 'Welcome, ' + j.me.user.name + '! Your notes will now sync.'
              : 'Signed in. Syncing your notes…'
          );
        paint();
        syncNow();
        pullLoop();
      },
      function (er) {
        done();
        view.msg = er.offline ? 'We couldn’t reach the server. Check your connection and try again.' : er.message;
        var keep = {};
        Array.prototype.forEach.call(f.elements, function (x) {
          if (x.name && x.type !== 'password') keep[x.name] = x.value;
        });
        m.el.innerHTML = html();
        Object.keys(keep).forEach(function (n) {
          var i = m.el.querySelector('.bs-form [name="' + n + '"]');
          if (i) i.value = keep[n];
        });
      }
    );
  }
  function mount(el, api) {
    if (!el) return;
    mounts = mounts.filter(function (m) {
      return m.el !== el;
    });
    var m = { el: el, api: api || window.HTGBX || null };
    if (!el._bsBound) {
      el.addEventListener('click', function (e) {
        onClick(m, e);
      });
      el.addEventListener('submit', function (e) {
        onSubmit(m, e);
      });
      el._bsBound = true;
    }
    mounts.push(m);
    el.innerHTML = html();
  }
  function status() {
    var w = who();
    return {
      signedIn: !!w,
      name: w ? w.user.name : '',
      email: w ? w.user.email : '',
      lastSync: M.last || 0,
      state: S.state,
      error: S.error,
      pending: pending().length,
    };
  }
  setInterval(function () {
    if (who() && S.state === 'idle') {
      mounts.forEach(function (m) {
        var ln = m.el.querySelector('.bs-line');
        if (ln) ln.innerHTML = line();
      });
    }
  }, 30e3);

  // Sign-in on request (the trivia leaderboard, reminders): the panel if it's on screen, else a small window of its own.
  var asking = null;
  // opts: { mode: 'join' } opens straight on "Create your account"; { ctx: 'community' } words it for the Community
  function signIn(opts) {
    opts = opts || {};
    if (who()) return Promise.resolve(account());
    if (asking) return asking.promise;
    var live = mounts.filter(function (m) {
      return document.contains(m.el) && m.el.offsetParent !== null && !(m.el.closest && m.el.closest('.bs-dlg'));
    })[0];
    var dlg = null;
    asking = {};
    asking.promise = new Promise(function (resolve) {
      asking.resolve = resolve;
    });
    var finish = function (v) {
      var a = asking;
      asking = null;
      window.removeEventListener('htg:bible-account', onAcct);
      if (dlg) {
        try {
          if (dlg.open) dlg.close();
        } catch (e) {
          /* closed */
        }
        dlg.remove();
      }
      if (a) a.resolve(v);
    };
    var onAcct = function (e) {
      if (e.detail && e.detail.signedIn)
        setTimeout(
          function () {
            finish(account());
          },
          live ? 0 : 900
        );
    };
    window.addEventListener('htg:bible-account', onAcct);
    view.mode = opts.mode === 'join' ? 'join' : 'in';
    view.ctx = opts.ctx || '';
    view.msg = '';
    if (live) {
      live.el.innerHTML = html();
      live.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      focusFirst(live.el);
      return asking.promise;
    }
    dlg = document.createElement('dialog');
    dlg.className = 'bs-dlg' + (document.body.classList.contains('bx-dark') ? ' bx-night' : '');
    dlg.setAttribute('aria-label', 'Sign in');
    dlg.innerHTML = '<button type="button" class="bs-x" aria-label="Close">✕</button><div class="bs-dlg-in"></div>';
    document.body.appendChild(dlg);
    dlg.querySelector('.bs-x').addEventListener('click', function () {
      finish(null);
    });
    dlg.addEventListener('cancel', function (e) {
      e.preventDefault();
      finish(null);
    });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) finish(null);
    });
    mount(dlg.querySelector('.bs-dlg-in'), window.HTGBX || null);
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    focusFirst(dlg);
    return asking.promise;
  }

  // mount(el, api)  the account panel on the Me screen
  // status()        { signedIn, name, email, lastSync, state, error }
  // syncNow()
  // signIn()        -> Promise { token, name }, or null if closed
  // account()       { token, name } or null
  // signOut(forget)
  // Events: 'htg:bible-synced' { keys }, 'htg:bible-sync-status', 'htg:bible-account' { signedIn }.
  // signOut(forget)  signs this device out; forget (the account was deleted) also clears what this device remembers
  // of syncing with it, so nothing is sent again
  function signOut(forget) {
    keepWho(null);
    M.uid = '';
    if (forget) {
      M.sent = {};
      M.last = 0;
    }
    saveMeta();
    view = { mode: '', msg: forget ? '' : 'Signed out. Everything stays on this device.', confirm: false };
    setState('idle');
  }
  window.HTGSync = {
    mount: mount,
    status: status,
    signOut: signOut,
    syncNow: function () {
      return syncNow();
    },
    signIn: signIn,
    account: account,
  };

  // Start: notice what's here, and if signed in, sync.
  function start() {
    scan();
    if (who()) {
      syncNow();
      pullLoop();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else setTimeout(start, 0);
})();
