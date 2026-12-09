/* heartturnglobal.org/link/?c=CODE: signing in on the TV with the phone (accounts/tv-link.js). The Apple TV shows a
   code and a QR code for this page; here the person, signed in (the shared Heart Turn account in localStorage
   'htg.chat', the same as God's Word and the Discussion), taps Approve. Signing in uses God's Word's own sign-in
   (bible/sync.js, HTGSync.signIn). Below: the TVs signed in to this account, each with Sign out. */
(function () {
  'use strict';
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var box = document.getElementById('tvl');
  if (!box) return;
  box.innerHTML = '<div data-tvl-main></div><div data-tvl-list></div>';
  var main = box.querySelector('[data-tvl-main]'),
    list = box.querySelector('[data-tvl-list]');
  var ALPHA = /[^ABCDEFGHJKMNPQRSTUVWXYZ23456789]/g;
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clean(s) {
    return String(s || '')
      .toUpperCase()
      .replace(/[\s-]/g, '')
      .replace(ALPHA, '')
      .slice(0, 6);
  }
  function show(code) {
    return code.length === 6 ? code.slice(0, 3) + ' ' + code.slice(3) : code;
  }
  function who() {
    try {
      var a = JSON.parse(localStorage.getItem('htg.chat') || '{}');
      return a && a.token ? { token: a.token, name: (a.me && a.me.user && a.me.user.name) || '' } : null;
    } catch (e) {
      return null;
    }
  }
  function call(method, path, body) {
    var w = who();
    return fetch(API + path, {
      method: method,
      headers: Object.assign({ 'Content-Type': 'application/json' }, w ? { Authorization: 'Bearer ' + w.token } : {}),
      body: body ? JSON.stringify(body) : undefined,
    }).then(
      function (r) {
        return r.json().then(
          function (j) {
            if (!r.ok)
              throw Object.assign(new Error((j && j.error) || 'Something went wrong. Try again.'), {
                status: r.status,
              });
            return j;
          },
          function () {
            throw new Error('The server is waking up. Try again in a minute.');
          }
        );
      },
      function () {
        throw new Error('Couldn’t reach the server. Check your connection and try again.');
      }
    );
  }

  var S = {
    code: clean(new URLSearchParams(location.search).get('c')),
    done: '',
    msg: '',
    bad: false,
    busy: false,
    tvs: null,
  };

  function render() {
    var w = who();
    var h = '';
    if (S.done) {
      h +=
        '<div class="tvl-card tvl-done" role="status"><p class="tvl-big">Your TV is signed in</p><p>Your TV is now signed in as <b>' +
        esc(S.done) +
        '</b>. It will pick up where you stopped reading, and show today’s reading from your plans. You can put your phone away.</p></div>';
    } else if (!S.code) {
      h +=
        '<form class="tvl-card" data-tvl-code><h2 class="d-s">Enter the code on your TV</h2>' +
        '<p>Open Heart Turn on your TV and choose <b>Sign in with your phone</b>. Type the six letters and numbers it shows.</p>' +
        '<label class="tvl-label" for="tvlCode">Code</label><input id="tvlCode" class="tvl-input" name="code" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" maxlength="7" inputmode="text" required>' +
        '<p><button class="btn btn-ink" type="submit">Next</button></p></form>';
    } else {
      h +=
        '<div class="tvl-card"><h2 class="d-s">Sign in on your TV?</h2>' +
        '<p class="tvl-code" aria-label="Code ' +
        esc(S.code.split('').join(' ')) +
        '">' +
        esc(show(S.code)) +
        '</p><p class="muted">Check that this is the code on your own TV. Your TV will see your reading place and your reading plans.</p>';
      if (w) {
        h +=
          '<p class="tvl-acts"><button class="btn btn-ink" type="button" data-tvl-ok' +
          (S.busy ? ' disabled' : '') +
          '>' +
          (S.busy ? 'Approving…' : 'Approve') +
          '</button> <button class="btn btn-line" type="button" data-tvl-other>A different code</button></p>' +
          '<p class="muted tvl-who">Signed in as <b>' +
          esc(w.name || 'you') +
          '</b>.</p>';
      } else {
        h +=
          '<p>Sign in first, with the same account you use for God’s Word, then approve.</p>' +
          '<p class="tvl-acts"><button class="btn btn-ink" type="button" data-tvl-in>Sign in</button> <button class="btn btn-line" type="button" data-tvl-other>A different code</button></p>';
      }
      h += '</div>';
    }
    h +=
      '<p class="notice' +
      (S.msg ? (S.bad ? ' bad' : ' ok') : '') +
      '" data-tvl-say role="status" aria-live="polite">' +
      esc(S.msg) +
      '</p>';
    // keep the keyboard's place: the same button has focus after the page is redrawn
    var f = document.activeElement,
      keep = f && box.contains(f) && f.tagName === 'BUTTON' ? f.outerHTML.match(/data-tvl-[a-z]+(="[^"]*")?/) : null;
    main.innerHTML = h;
    if (keep) {
      var again = box.querySelector('[' + keep[0] + ']');
      if (again) again.focus();
    }
    renderList();
  }
  function renderList() {
    var w = who(),
      h = '';
    if (w && S.tvs && S.tvs.length) {
      h +=
        '<section class="tvl-card tvl-list" aria-labelledby="tvlTvs"><h2 class="d-s" id="tvlTvs">Your TVs</h2><ul>' +
        S.tvs
          .map(function (d) {
            return (
              '<li><span><b>' +
              esc(d.name) +
              '</b><br><small class="muted">Signed in ' +
              esc(new Date(d.created).toLocaleDateString()) +
              '</small></span><button class="btn btn-line" type="button" data-tvl-out="' +
              esc(d.id) +
              '" aria-label="Sign out ' +
              esc(d.name) +
              ', signed in ' +
              esc(new Date(d.created).toLocaleDateString()) +
              '">Sign out</button></li>'
            );
          })
          .join('') +
        '</ul></section>';
    }
    if (list.innerHTML !== h) list.innerHTML = h;
  }
  function say(msg, bad) {
    S.msg = msg || '';
    S.bad = !!bad;
    render();
  }
  function loadTvs() {
    if (!who()) return;
    call('GET', '/tv/devices').then(
      function (j) {
        S.tvs = j.devices || [];
        renderList();
      },
      function () {
        /* the list is extra: the approve still works */
      }
    );
  }
  function signIn() {
    if (!window.HTGSync) return say('Sign-in couldn’t load. Refresh the page and try again.', true);
    window.HTGSync.signIn().then(function (a) {
      if (a) {
        say('');
        loadTvs();
      } else render();
    });
  }
  function approve() {
    if (S.busy) return;
    S.busy = true;
    say('');
    call('POST', '/tv/link/approve', { code: S.code }).then(
      function () {
        S.busy = false;
        S.done = (who() || {}).name || 'you';
        S.msg = '';
        render();
        loadTvs();
      },
      function (e) {
        S.busy = false;
        if (e.status === 401) {
          // the sign-in on this phone ran out: sign in again, then approve
          if (window.HTGSync) window.HTGSync.signOut();
          else localStorage.removeItem('htg.chat');
          say('Please sign in again, then approve.', true);
          return;
        }
        say(e.message, true);
      }
    );
  }

  box.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-tvl-ok')) approve();
    else if (t.hasAttribute('data-tvl-in')) signIn();
    else if (t.hasAttribute('data-tvl-other')) {
      S.code = '';
      S.msg = '';
      render();
      var i = document.getElementById('tvlCode');
      if (i) i.focus();
    } else if (t.hasAttribute('data-tvl-out')) {
      t.disabled = true;
      call('POST', '/tv/devices/forget', { id: t.getAttribute('data-tvl-out') }).then(
        function (j) {
          S.tvs = j.devices || [];
          say('That TV is signed out.');
        },
        function (err) {
          t.disabled = false;
          say(err.message, true);
        }
      );
    }
  });
  box.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-tvl-code]');
    if (!f) return;
    e.preventDefault();
    var c = clean(f.elements.code.value);
    if (c.length !== 6) return say('The code has six letters and numbers. Check it on your TV.', true);
    S.code = c;
    S.msg = '';
    render();
    var ok = box.querySelector('[data-tvl-ok], [data-tvl-in]');
    if (ok) ok.focus();
  });
  window.addEventListener('htg:bible-account', function () {
    render();
    loadTvs();
  });
  render();
  loadTvs();
})();
