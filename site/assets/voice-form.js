/* Heart Turn Global: the "hear your voice read the whole Bible" form (/hear-your-voice-read-the-bible/). Sent to the
   accounts server (POST /voice-interest, accounts/marketing.js): it lands in the dashboard's People, tagged
   voice-reader, and the ministry is emailed at once. */
(function () {
  'use strict';
  var form = document.querySelector('form[data-form="voice"]');
  if (!form) return;
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var out = document.getElementById('voice-notice'),
    b = form.querySelector('button[type=submit]');
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function err(name, msg) {
    var el = form.elements[name],
      box = document.getElementById(el.id + '-err');
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) box.textContent = msg || '';
    return !msg;
  }
  function say(kind, html) {
    out.className = 'notice ' + kind;
    out.innerHTML = html;
    out.setAttribute('role', kind === 'bad' ? 'alert' : 'status');
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (b.disabled) return;
    var v = function (n) {
      return form.elements[n].value.trim();
    };
    var ok = err('name', v('name') ? '' : 'Enter your name.');
    ok = err('email', EMAIL_RE.test(v('email')) ? '' : 'Enter an email address like name@example.com.') && ok;
    if (!ok) return form.querySelector('[aria-invalid=true]').focus();
    b.disabled = true;
    b.textContent = 'Sending…';
    var slow = setTimeout(function () {
      say('wait', 'Still sending. Our server can take a moment to wake up.');
    }, 5000);
    var data = {
      name: v('name'),
      email: v('email'),
      phone: v('phone'),
      church: v('church'),
      city: v('city'),
      who: form.elements.who.value,
      note: v('note'),
      updates: form.elements.updates.checked,
      website: v('website'),
    };
    fetch(API + '/voice-interest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
      .then(function (r) {
        return r
          .json()
          .catch(function () {
            return {};
          })
          .then(function (j) {
            if (!r.ok) throw { status: r.status, message: j.error || '' };
          });
      })
      .then(
        function () {
          clearTimeout(slow);
          form.hidden = true;
          say(
            'ok',
            '<strong>Thank you, ' +
              esc(data.name.split(' ')[0]) +
              '.</strong> Pastor Anthony will write to you at ' +
              esc(data.email) +
              ' with how it works.'
          );
          out.scrollIntoView({ block: 'center' });
          window.dispatchEvent(new CustomEvent('htg-convert', { detail: 'signup' }));
        },
        function (x) {
          clearTimeout(slow);
          say(
            'bad',
            x && (x.status === 400 || x.status === 429)
              ? esc(x.message)
              : 'That didn’t send. Try again in a moment, or email <a href="mailto:info@heartturnglobal.org?subject=Hearing%20my%20voice%20read%20the%20Bible">info@heartturnglobal.org</a>.'
          );
          b.disabled = false;
          b.textContent = 'I’m interested';
        }
      );
  });
})();
