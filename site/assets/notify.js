/* heartturnglobal.org/account/notifications/: what a signed-in person is told about, and how (accounts/notify.js).
   Signed in through the shared Heart Turn account (localStorage 'htg.chat', the same as the Discussion and God's Word). */
(function () {
  'use strict';
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var box = document.getElementById('nt');
  if (!box) return;
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function who() {
    try {
      var a = JSON.parse(localStorage.getItem('htg.chat') || '{}');
      return a && a.token ? a : null;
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
    }).then(function (r) {
      return r.json().then(
        function (j) {
          if (!r.ok) throw new Error((j && j.error) || 'Something went wrong. Try again.');
          return j;
        },
        function () {
          throw new Error('The server is waking up. Try again in a minute.');
        }
      );
    });
  }
  var S = null,
    codeSent = false;
  function say(msg, ok) {
    var n = box.querySelector('[data-nt-say]');
    if (!n) return;
    n.className = 'notice' + (msg ? (ok ? ' ok' : ' bad') : '');
    n.textContent = msg || '';
  }
  function render() {
    if (!S) return;
    var rows = S.topics
      .map(function (t) {
        var p = S.prefs[t.id] || {};
        return (
          '<tr><th scope="row"><b>' +
          esc(t.name) +
          '</b><br><small class="muted">' +
          esc(t.about) +
          '</small></th><td><label class="nt-sw"><input type="checkbox" data-t="' +
          esc(t.id) +
          '" data-c="email"' +
          (p.email ? ' checked' : '') +
          '><span class="vh">Email me: ' +
          esc(t.name) +
          '</span></label></td><td><label class="nt-sw"><input type="checkbox" data-t="' +
          esc(t.id) +
          '" data-c="text"' +
          (p.text ? ' checked' : '') +
          (S.sms && S.phoneOk ? '' : ' disabled') +
          '><span class="vh">Text me: ' +
          esc(t.name) +
          '</span></label></td></tr>'
        );
      })
      .join('');
    var phoneNote = !S.sms
      ? 'Texts are coming soon. Add your number now and you can turn them on when they’re ready.'
      : S.phoneOk
        ? 'Confirmed. Reply STOP to any text to end them.'
        : S.phone
          ? 'Confirm this number with a code before we text it.'
          : 'Add your number to get texts.';
    box.innerHTML =
      '<p class="notice" data-nt-say role="status" aria-live="polite"></p>' +
      '<form class="nt-form" data-nt-form><h2 class="d-s">Where we reach you</h2>' +
      '<p class="f">Email<br><b>' +
      esc(S.email) +
      '</b></p>' +
      '<label class="f">Mobile phone <span class="muted">(optional)</span><input class="input" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" value="' +
      esc(S.phone) +
      '" aria-describedby="ntPhone"></label><p class="hint" id="ntPhone">' +
      esc(phoneNote) +
      '</p>' +
      (S.sms && S.phone && !S.phoneOk
        ? '<div class="row"><button type="button" class="btn btn-line" data-nt-code>' +
          (codeSent ? 'Send a new code' : 'Text me a code') +
          '</button>' +
          (codeSent
            ? '<label class="f">The 6-digit code<input class="input" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label><button type="button" class="btn btn-ink" data-nt-verify>Confirm</button>'
            : '') +
          '</div>'
        : '') +
      '<h2 class="d-s">What we tell you about</h2>' +
      '<div class="nt-wrap"><table class="nt-table"><thead><tr><th scope="col">News</th><th scope="col">Email</th><th scope="col">Text</th></tr></thead><tbody>' +
      rows +
      '</tbody></table></div>' +
      '<div class="row"><button class="btn btn-ink" type="submit">Save my choices</button></div>' +
      '<p class="hint">We never share your email or number, and the Community never shows them.</p></form>';
  }
  function collect() {
    var f = box.querySelector('[data-nt-form]'),
      prefs = {};
    S.topics.forEach(function (t) {
      prefs[t.id] = {
        email: !!f.querySelector('[data-t="' + t.id + '"][data-c="email"]').checked,
        text: !!f.querySelector('[data-t="' + t.id + '"][data-c="text"]').checked,
      };
    });
    return { prefs: prefs, phone: f.phone.value.trim() };
  }
  box.addEventListener('submit', function (e) {
    e.preventDefault();
    var b = e.target.querySelector('button[type=submit]');
    b.disabled = true;
    call('PUT', '/me/notify', collect()).then(
      function (j) {
        S = j;
        render();
        say('Saved.', true);
      },
      function (er) {
        b.disabled = false;
        say(er.message);
      }
    );
  });
  box.addEventListener('click', function (e) {
    if (e.target.closest('[data-nt-code]')) {
      var v = collect();
      call('PUT', '/me/notify', v)
        .then(function () {
          return call('POST', '/me/notify/phone', { phone: v.phone });
        })
        .then(
          function () {
            codeSent = true;
            S.phone = v.phone;
            render();
            say('We texted you a code.', true);
            var i = box.querySelector('[name=code]');
            if (i) i.focus();
          },
          function (er) {
            say(er.message);
          }
        );
    }
    if (e.target.closest('[data-nt-verify]')) {
      call('POST', '/me/notify/verify', { code: box.querySelector('[name=code]').value }).then(
        function (j) {
          S = j;
          codeSent = false;
          render();
          say('Your number is confirmed. Choose what to get by text.', true);
        },
        function (er) {
          say(er.message);
        }
      );
    }
  });
  if (!who()) {
    box.innerHTML =
      '<p>Sign in first, with the same account you use for the Discussion and God’s Word.</p><p><a class="btn btn-ink" href="/bible/#me">Sign in</a> <a class="btn btn-line" href="/study/">The Discussion</a></p>';
    return;
  }
  call('GET', '/me/notify').then(
    function (j) {
      S = j;
      render();
    },
    function (er) {
      box.innerHTML = '<p class="notice bad">' + esc(er.message) + '</p>';
    }
  );
})();
