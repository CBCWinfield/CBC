/* Heart Turn Global: starting the Bible in your own voice (/hear-your-voice-read-the-bible/). Free to begin (since
   14 Nov 2026): the form asks the accounts server for a free start (POST /vb/checkout, accounts/voicebible.js), which
   emails a private link to the recording page (/your-voice-bible/, assets/voicebible.js). There they hear Psalm 23 in
   their voice three ways, and the whole Bible is a $250 donation. Whether starts are open, and the amount, come from
   GET /vb/info. */
(function () {
  'use strict';
  var form = document.getElementById('vbBuy');
  if (!form) return;
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var out = document.getElementById('vbBuyNote'),
    btn = form.querySelector('button[type=submit]'),
    LABEL = btn.textContent;
  var money = function (c) {
    return '$' + (c / 100).toFixed(c % 100 ? 2 : 0);
  };
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function say(kind, html) {
    out.className = 'notice ' + kind;
    out.innerHTML = html;
    out.setAttribute('role', kind === 'bad' ? 'alert' : 'status');
  }
  function err(name, msg) {
    var el = form.elements[name],
      box = document.getElementById('b-' + name + '-err');
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) box.textContent = msg || '';
    return !msg;
  }
  var open = true;
  fetch(API + '/vb/info')
    .then(function (r) {
      return r.json();
    })
    .then(function (j) {
      if (j.total)
        [].forEach.call(document.querySelectorAll('[data-vb="total"]'), function (el) {
          el.textContent = money(j.total);
        });
      if (!j.ready || !j.open) {
        open = false;
        btn.textContent = 'Opening soon';
        btn.disabled = true;
        say('wait', 'This opens very soon. Send us a note below and we’ll tell you the day it does.');
      }
    })
    .catch(function () {
      /* the server may be waking up: the start says so if it is still asleep */
    });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (btn.disabled || !open) return;
    var name = form.elements.name.value.trim(),
      email = form.elements.email.value.trim();
    var ok = err('name', name ? '' : 'Enter your name.');
    ok = err('email', EMAIL_RE.test(email) ? '' : 'Enter an email address like name@example.com.') && ok;
    ok =
      err(
        'own',
        form.elements.own.checked ? '' : 'Check this: the voice must be your own, and you must be 18 or older.'
      ) && ok;
    ok = err('terms', form.elements.terms.checked ? '' : 'Read and agree to the terms first.') && ok;
    if (!ok) return form.querySelector('[aria-invalid=true]').focus();
    btn.disabled = true;
    btn.textContent = 'Sending your link…';
    fetch(API + '/vb/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name, email: email, own: true, terms: true, plan: 'free' }),
    })
      .then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok) throw j;
          return j;
        });
      })
      .then(
        function () {
          say(
            'good',
            '<b>Check your email.</b> We sent your private recording link to ' +
              esc(email) +
              '. Open it on the phone or computer you’ll record with. (Not there in a few minutes? Look in spam.)'
          );
          btn.textContent = 'Link sent';
        },
        function (x) {
          say('bad', esc((x && x.error) || 'That didn’t go through. Try again in a moment.'));
          btn.disabled = false;
          btn.textContent = LABEL;
        }
      );
  });
})();
