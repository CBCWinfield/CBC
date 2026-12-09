/* The Give pages' gift picker, "Change or stop a monthly gift", and the thank-you page's greeting: heartturnglobal.org
   /give/ and, as a copy the build makes (kids/give/give.js, from _build/seo_pages.js), heartturnkids.org/give/. Edit
   this file, not the copy. Stands on its own: site.js (heartturnglobal.org) is used when it is there, not needed.

   A gift is finished on Stripe, inside the page: the accounts server (accounts/giving.js, POST /give/checkout) makes a
   Checkout Session in embedded mode, and Stripe.js (js.stripe.com, loaded at the first Give) mounts Stripe's payment
   form in [data-give-pay]. If Stripe.js can't load, or the server has no publishable key, the server's answer is
   Stripe's hosted checkout instead, and the page goes there. data-give-site="htk" on [data-give] marks a Heart Turn
   Kids gift (metadata source=htk). */
(function () {
  'use strict';
  var $ = function (s, r) {
    return (r || document).querySelector(s);
  };
  var H = window.HTGSite || {};
  var EMAIL = H.EMAIL || 'info@heartturnglobal.org';
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function setErr(input, msg) {
    var box = document.getElementById(input.id + '-err');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) box.textContent = msg || '';
  }
  function notice(el, kind, html) {
    if (!el) return;
    el.className = el.className.replace(/\s*\b(ok|bad|wait)\b/g, '') + (kind ? ' ' + kind : '');
    el.innerHTML = html;
    el.setAttribute('role', kind === 'bad' ? 'alert' : 'status');
  }
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var card = $('[data-give]');
  var SITE = (card && card.getAttribute('data-give-site')) || 'htg';
  function money(n) {
    return '$' + (n === Math.floor(n) ? n.toLocaleString('en-US') : n.toFixed(2));
  }
  // POST to the accounts server: resolves with the reply, or rejects with { status, message } (status 0: no answer).
  // onSlow runs after 5 seconds (the free server may be waking up); it gives up after 70.
  function post(path, data, onSlow) {
    var ctl = window.AbortController ? new AbortController() : null,
      slowT = setTimeout(onSlow || function () {}, 5000),
      kill = setTimeout(function () {
        if (ctl) ctl.abort();
      }, 70000);
    function done() {
      clearTimeout(slowT);
      clearTimeout(kill);
    }
    return fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: ctl ? ctl.signal : undefined,
    })
      .then(
        function (r) {
          return r
            .json()
            .catch(function () {
              return {};
            })
            .then(function (j) {
              if (r.ok) return j;
              throw { status: r.status, message: j.error || '' };
            });
        },
        function () {
          throw { status: 0, message: '' };
        }
      )
      .then(
        function (j) {
          done();
          return j;
        },
        function (e) {
          done();
          throw e;
        }
      );
  }

  /* ---- Stripe.js, loaded once at the first Give ---- */
  var stripeJs = null;
  function loadStripe() {
    if (window.Stripe) return Promise.resolve(window.Stripe);
    if (stripeJs) return stripeJs;
    stripeJs = new Promise(function (res, rej) {
      var s = document.createElement('script'),
        t = setTimeout(function () {
          rej(new Error('Stripe.js took too long'));
        }, 15000);
      s.src = 'https://js.stripe.com/v3/';
      s.onload = function () {
        clearTimeout(t);
        if (window.Stripe) res(window.Stripe);
        else rej(new Error('no Stripe'));
      };
      s.onerror = function () {
        clearTimeout(t);
        rej(new Error('Stripe.js did not load'));
      };
      document.head.appendChild(s);
    });
    stripeJs.catch(function () {
      stripeJs = null; // try again next time
    });
    return stripeJs;
  }
  var stripes = {},
    mounted = null;
  var pay = $('[data-give-pay]'),
    payBox = $('#give-checkout');
  function closePay() {
    if (mounted) {
      try {
        mounted.destroy();
      } catch (e) {
        /* already gone */
      }
      mounted = null;
    }
    if (pay) pay.hidden = true;
    if (card) card.hidden = false;
  }
  function mount(j) {
    var stripe = stripes[j.publishableKey] || (stripes[j.publishableKey] = window.Stripe(j.publishableKey));
    closePay();
    return stripe
      .initEmbeddedCheckout({
        fetchClientSecret: function () {
          return Promise.resolve(j.clientSecret);
        },
      })
      .then(function (co) {
        mounted = co;
        if (card) card.hidden = true;
        pay.hidden = false;
        co.mount('#give-checkout');
        if (pay.scrollIntoView) pay.scrollIntoView({ block: 'start' });
        var back = $('[data-give-back]', pay);
        if (back) back.focus({ preventScroll: true });
      });
  }
  if (pay) {
    var backBtn = $('[data-give-back]', pay);
    if (backBtn)
      backBtn.addEventListener('click', function () {
        closePay();
        var go = $('[data-give-go]');
        if (go) go.focus();
      });
  }

  // Against card testing: the hidden field only bots fill in, and the time on the page (the server wants 3 s; a
  // person who is quicker than that just waits the rest).
  var LOADED = Date.now(),
    MIN_MS = 3100;
  // Start a gift: Stripe's form in the page when it can, else Stripe's own page. Resolves once it is showing.
  function checkout(data, onSlow) {
    var hp = document.getElementById('give-website');
    data.website = hp ? hp.value : '';
    data.site = SITE;
    var ready =
      pay && payBox
        ? loadStripe().then(
            function () {
              return true;
            },
            function () {
              return false;
            }
          )
        : Promise.resolve(false);
    var wait = new Promise(function (res) {
      setTimeout(res, Math.max(0, MIN_MS - (Date.now() - LOADED)));
    });
    return Promise.all([ready, wait])
      .then(function (r) {
        if (r[0]) data.ui = 'embedded';
        data.elapsed = Date.now() - LOADED;
        return post('/give/checkout', data, onSlow);
      })
      .then(function (j) {
        if (j.clientSecret && j.publishableKey && window.Stripe) return mount(j);
        if (j.url) {
          location.href = j.url;
          return new Promise(function () {}); // leaving the page
        }
        throw {};
      });
  }
  window.HTGGive = { post: post, checkout: checkout, close: closePay, API: API, SITE: SITE };

  var SUFFIX = { one_time: '', month: ' a month', year: ' a year' };
  // the card fee on top (2.9% + 30¢), as the server works it out
  function fee(n) {
    var c = Math.round(n * 100);
    return (Math.ceil((c + 30) / (1 - 0.029)) - c) / 100;
  }
  var slow = function (el) {
    return function () {
      notice(el, 'wait', 'Waking up our server. This can take up to a minute the first time…');
    };
  };
  function down(e) {
    return e && e.status && e.message
      ? esc(e.message)
      : 'Checkout didn’t open. Try again in a moment, or write to <a href="mailto:' +
          EMAIL +
          '">' +
          EMAIL +
          '</a> and we’ll help you give.';
  }

  /* ---- the gift picker ---- */
  if (card) {
    var state = { freq: 'one_time', amount: 50 };
    var segEl = $('[data-give-freq]', card),
      amtEl = $('[data-give-amounts]', card),
      otherWrap = $('[data-give-other]', card),
      other = $('#give-other', card),
      cover = $('#give-cover', card),
      coverText = $('[data-give-cover-amt]', card),
      go = $('[data-give-go]', card),
      out = $('#give-notice');
    var value = function () {
      return state.amount === 'other' ? Number(other.value) : state.amount;
    };
    var paint = function () {
      Array.prototype.forEach.call(segEl.querySelectorAll('button'), function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-f') === state.freq));
      });
      Array.prototype.forEach.call(amtEl.querySelectorAll('button'), function (b) {
        var a = b.getAttribute('data-a');
        b.setAttribute('aria-pressed', String(a === 'other' ? state.amount === 'other' : Number(a) === state.amount));
      });
      otherWrap.hidden = state.amount !== 'other';
      var v = value(),
        good = v >= 1;
      var total = good && cover && cover.checked ? Math.round((v + fee(v)) * 100) / 100 : v;
      if (coverText) coverText.textContent = good ? money(fee(v)) : 'about 3%';
      go.textContent = good ? 'Give ' + money(total) + SUFFIX[state.freq] : 'Choose an amount';
      go.disabled = !good;
    };
    segEl.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      state.freq = b.getAttribute('data-f');
      paint();
    });
    amtEl.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var a = b.getAttribute('data-a');
      state.amount = a === 'other' ? 'other' : Number(a);
      setErr(other, '');
      paint();
      if (a === 'other') other.focus();
    });
    other.addEventListener('input', paint);
    if (cover) cover.addEventListener('change', paint);
    go.addEventListener('click', function () {
      var v = value();
      if (state.amount === 'other') {
        if (!(v >= 1)) return setErr(other, 'Any amount from $1.');
        if (!/^\d+(\.\d{1,2})?$/.test(other.value.trim()))
          return setErr(other, 'Dollars and cents only, like 35 or 35.50.');
        if (v > 25000) return setErr(other, 'For a gift over $25,000, please write to us first at ' + EMAIL + '.');
        setErr(other, '');
      }
      go.disabled = true;
      go.textContent = 'Opening secure checkout…';
      checkout({ amount: v, frequency: state.freq, cover: !!(cover && cover.checked) }, slow(out))
        .then(function () {
          notice(out, '', '');
          paint();
        })
        .catch(function (e) {
          notice(out, 'bad', down(e));
          paint();
        });
    });
    paint();
  }

  /* ---- change or stop a monthly gift: Stripe's Billing Portal, by email ---- */
  var manage = $('[data-give-manage]');
  if (manage) {
    var mEmail = $('#manage-email', manage),
      mOut = $('#manage-notice'),
      mBtn = $('button', manage);
    manage.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = mEmail.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return setErr(mEmail, 'Enter the email address you gave with.');
      setErr(mEmail, '');
      mBtn.disabled = true;
      post('/give/portal', { email: v, site: SITE }, slow(mOut))
        .then(function (j) {
          notice(mOut, 'ok', esc(j.message || 'Check your inbox for the link.'));
        })
        .catch(function (e) {
          notice(
            mOut,
            'bad',
            e && e.status && e.message
              ? esc(e.message)
              : 'That didn’t go through. Write to <a href="mailto:' + EMAIL + '">' + EMAIL + '</a> and we’ll help.'
          );
        })
        .then(function () {
          mBtn.disabled = false;
        });
    });
  }

  /* ---- the thank-you page: “Thank you, Ann” ---- */
  var thanks = $('[data-thanks]');
  var sid = (location.search.match(/[?&]session=(cs_(?:test|live)_[A-Za-z0-9]{10,200})/) || [])[1];
  if (thanks && sid && window.fetch) {
    fetch(API + '/give/session?id=' + encodeURIComponent(sid))
      .then(function (r) {
        return r.ok ? r.json() : {};
      })
      .then(function (j) {
        if (!j || !j.found) return;
        var h = $('h1');
        if (h && j.first) h.textContent = 'Thank you, ' + j.first + '.';
        if (!(j.amount > 0)) return;
        window.dispatchEvent(new CustomEvent('htg-convert', { detail: 'give' })); // for assets/conv.js
        notice(
          thanks,
          'ok',
          'Success! Your ' +
            (j.frequency === 'month' ? 'monthly ' : j.frequency === 'year' ? 'yearly ' : '') +
            'gift of <b>' +
            money(j.amount) +
            '</b> went through. A receipt with these details is on its way by email.'
        );
        /* the receipt: amount, kind, date and Stripe's transaction number (text only, never markup) */
        var rows = [
          ['Amount', money(j.amount)],
          ['Gift', j.frequency === 'month' ? 'Monthly' : j.frequency === 'year' ? 'Yearly' : 'One time'],
          [
            'Date',
            j.date
              ? new Date(j.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
              : '',
          ],
          ['Transaction #', j.transaction || ''],
        ];
        var dl = document.createElement('dl');
        dl.className = 'receipt';
        rows.forEach(function (r) {
          if (!r[1]) return;
          var dt = document.createElement('dt');
          var dd = document.createElement('dd');
          dt.textContent = r[0];
          dd.textContent = r[1];
          dl.appendChild(dt);
          dl.appendChild(dd);
        });
        thanks.parentNode.insertBefore(dl, thanks.nextSibling);
      })
      .catch(function () {
        /* the page already says thank you */
      });
  }
})();
