/* Heart Turn Global: page behaviour on every page of heartturnglobal.org: the menu, taking events off once they
   have ended, and the newsletter and Serve forms. The Give page adds give.js. */
(function () {
  'use strict';
  var $ = function (s, r) {
      return (r || document).querySelector(s);
    },
    $$ = function (s, r) {
      return [].slice.call((r || document).querySelectorAll(s));
    };
  var EMAIL = 'info@heartturnglobal.org';
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- menu ---------- */
  var head = $('.site-head'),
    btn = $('.menu-btn'),
    nav = $('#site-nav');
  if (btn && nav) {
    /* the open menu goes to the top of the page itself (26 Nov 2026): in God's Word the header sits inside the app,
       which clips it and can hide it, so on iPhone the menu opened to nothing. Out there nothing can cover it; it
       carries its own logo and Close button, in the same places, and goes back when it closes. */
    var home = { parent: nav.parentNode, next: nav.nextSibling },
      top = null;
    var portal = function (open) {
      if (open) {
        if (!top) {
          top = document.createElement('div');
          top.className = 'nav-top';
          var lg = $('.logo', head);
          if (lg) top.appendChild(lg.cloneNode(true));
          var x = btn.cloneNode(true);
          x.removeAttribute('id');
          x.removeAttribute('aria-controls');
          x.setAttribute('aria-expanded', 'true');
          x.firstChild.nodeValue = 'Close ';
          x.addEventListener('click', function () {
            setOpen(false);
            btn.focus();
          });
          top.appendChild(x);
        }
        // the copies exactly over the real ones
        var place = function (orig, copy) {
          if (!orig || !copy) return;
          var r = orig.getBoundingClientRect();
          copy.style.cssText =
            'position:absolute;margin:0;left:' +
            r.left +
            'px;top:' +
            r.top +
            'px;width:' +
            r.width +
            'px;height:' +
            r.height +
            'px';
        };
        place($('.logo', head), top.querySelector('.logo'));
        place(btn, top.querySelector('.menu-btn'));
        nav.insertBefore(top, nav.firstChild);
        document.body.appendChild(nav);
      } else {
        if (top && top.parentNode) top.parentNode.removeChild(top);
        home.parent.insertBefore(nav, home.next && home.next.parentNode === home.parent ? home.next : null);
      }
    };
    var setOpen = function (open) {
      portal(open);
      nav.classList.toggle('open', open);
      head.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.firstChild.nodeValue = open ? 'Close ' : 'Menu ';
      document.documentElement.style.overflow = open ? 'hidden' : '';
      if (open) {
        var first = nav.querySelector('a:not(.logo)');
        if (first) first.focus({ preventScroll: true });
      }
    };
    btn.addEventListener('click', function () {
      setOpen(!nav.classList.contains('open'));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        setOpen(false);
        btn.focus();
      }
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
  }

  /* ---------- events ---------- */
  // The pages are built with every upcoming date (_build/events.json); whatever has ended since is taken off here.
  var now = Date.now();
  $$('[data-end]').forEach(function (el) {
    if (Date.parse(el.getAttribute('data-end')) <= now) el.parentNode.removeChild(el);
  });
  // A weekly event's date badge follows its next date.
  $$('.event .chips').forEach(function (chips) {
    var next = chips.querySelector('li'),
      card = chips.closest('.event');
    if (!next) return card.parentNode.removeChild(card);
    $('[data-mon]', card).textContent = next.getAttribute('data-mon');
    $('[data-day]', card).textContent = next.getAttribute('data-day');
  });
  var evList = $('[data-events]'),
    evEmpty = $('[data-events-empty]');
  if (evList && evEmpty) evEmpty.hidden = !!evList.querySelector('.event');

  /* ---------- forms ---------- */
  // The newsletter and Serve forms go to Heart Turn Global's own server (accounts/site-forms.js). It may be waking
  // up (that takes up to a minute), or down: then the visitor is told how to reach us by email instead.
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function setErr(input, msg) {
    var box = $('#' + input.id + '-err');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) box.textContent = msg || '';
  }
  function notice(el, kind, html) {
    el.className = el.className.replace(/\s*\b(ok|bad|wait)\b/g, '') + ' ' + kind;
    el.innerHTML = html;
    el.setAttribute('role', kind === 'bad' ? 'alert' : 'status');
  }
  function mailLink(subject, body) {
    return (
      '<a href="mailto:' +
      EMAIL +
      '?subject=' +
      encodeURIComponent(subject) +
      (body ? '&amp;body=' + encodeURIComponent(body) : '') +
      '">' +
      EMAIL +
      '</a>'
    );
  }
  // POST to the server: resolves with the reply, or rejects with { status, message } (status 0: no answer at all).
  function post(path, data, onSlow) {
    var ctl = window.AbortController ? new AbortController() : null,
      slow = setTimeout(onSlow, 5000),
      kill = setTimeout(function () {
        if (ctl) ctl.abort();
      }, 70000);
    data.page = location.pathname;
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
          clearTimeout(slow);
          clearTimeout(kill);
          return j;
        },
        function (e) {
          clearTimeout(slow);
          clearTimeout(kill);
          throw e;
        }
      );
  }
  // The server's own words for a problem with what was typed; otherwise, how to reach us by email.
  function trouble(e, fallback) {
    return e.status === 400 || e.status === 429 ? esc(e.message) : fallback;
  }

  // Newsletter (in every footer)
  $$('form[data-form="newsletter"]').forEach(function (form) {
    var email = form.querySelector('input[type=email]'),
      agree = form.querySelector('input[type=checkbox]'),
      hp = form.querySelector('input[name=website]'),
      out = form.querySelector('.notice'),
      b = form.querySelector('button[type=submit]');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (b.disabled) return;
      var addr = email.value.trim();
      setErr(email, EMAIL_RE.test(addr) ? '' : 'Enter an email address like name@example.com.');
      setErr(agree, agree.checked ? '' : 'Check the box to subscribe.');
      if (email.getAttribute('aria-invalid') === 'true') return email.focus();
      if (!agree.checked) return agree.focus();
      b.disabled = true;
      b.textContent = 'Subscribing…';
      notice(out, '', '');
      post('/newsletter', { email: addr, website: hp ? hp.value : '' }, function () {
        notice(out, 'wait', 'Still working on it. Our server can take a moment to wake up.');
      })
        .then(function () {
          form.querySelector('.news-row').hidden = true;
          agree.closest('.check').hidden = true;
          notice(out, 'ok', 'You’re subscribed. News from Heart Turn Global will come to ' + esc(addr) + '.');
          window.dispatchEvent(new CustomEvent('htg-convert', { detail: 'signup' })); // for assets/conv.js
        })
        .catch(function (e) {
          notice(
            out,
            'bad',
            trouble(
              e,
              'That didn’t go through. Try again in a moment, or email ' +
                mailLink('Add me to the newsletter', 'Please add ' + addr + ' to the Heart Turn Global newsletter.') +
                ' to be added.'
            )
          );
        })
        .then(function () {
          b.disabled = false;
          b.textContent = 'Subscribe';
        });
    });
  });

  // Serve
  var serve = $('form[data-form="serve"]');
  if (serve) {
    serve.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var f = function (n) {
          return serve.elements[n];
        },
        val = function (n) {
          return f(n).value.trim();
        },
        out = $('#serve-notice'),
        b = serve.querySelector('button[type=submit]');
      if (b.disabled) return;
      var bad = null;
      ['first_name', 'last_name', 'email', 'phone', 'help'].forEach(function (n) {
        var v = val(n),
          msg = '';
        if (!v) msg = 'This one is required.';
        else if (n === 'email' && !EMAIL_RE.test(v)) msg = 'Enter an email address like name@example.com.';
        else if (n === 'phone' && v.replace(/[^0-9]/g, '').length < 10) msg = 'Enter a phone number with area code.';
        setErr(f(n), msg);
        if (msg && !bad) bad = f(n);
      });
      if (bad) return bad.focus();
      b.disabled = true;
      b.textContent = 'Sending…';
      notice(out, '', '');
      var data = {
        first_name: val('first_name'),
        last_name: val('last_name'),
        email: val('email'),
        phone: val('phone'),
        help: val('help'),
        website: f('website') ? val('website') : '',
      };
      post('/serve', data, function () {
        notice(out, 'wait', 'Still sending. Our server can take a moment to wake up.');
      })
        .then(function () {
          serve.hidden = true;
          notice(
            out,
            'ok',
            '<strong>Thank you, ' +
              esc(data.first_name) +
              '.</strong> Your note is with the Heart Turn Global team, and we will be in touch soon.'
          );
          out.scrollIntoView({ block: 'center' });
        })
        .catch(function (e) {
          notice(
            out,
            'bad',
            trouble(
              e,
              'Your note didn’t send. Try again in a moment, or email it to ' +
                mailLink(
                  'I’d like to serve',
                  data.help + '\n\n' + data.first_name + ' ' + data.last_name + '\n' + data.email + '\n' + data.phone
                ) +
                '.'
            )
          );
        })
        .then(function () {
          b.disabled = false;
          b.textContent = 'Send to the team';
        });
    });
  }

  /* ---------- the menu's Prayer Wall: how many new requests since your last visit ----------
     Only for someone who has opened the wall before (assets/prayer.js keeps when, 'htg.prayer.seen'); asked of the
     accounts server at most every 10 minutes. */
  (function () {
    var link = $('#site-nav a[href="/prayer/"]');
    if (!link || /^\/prayer\//.test(location.pathname)) return;
    var seen = 0,
      kept = null;
    try {
      seen = +localStorage.getItem('htg.prayer.seen') || 0;
      kept = JSON.parse(sessionStorage.getItem('htg.prayer.new') || 'null');
    } catch (e) {
      return;
    }
    if (!seen) return;
    function show(n) {
      if (!(n > 0)) return;
      var b = document.createElement('span');
      b.className = 'nav-badge';
      b.textContent = n > 99 ? '99+' : String(n);
      b.setAttribute('aria-hidden', 'true');
      link.appendChild(b);
      link.setAttribute('aria-label', 'Prayer Wall, ' + n + ' new ' + (n === 1 ? 'request' : 'requests'));
    }
    if (kept && kept.seen === seen && Date.now() - kept.at < 10 * 60e3) return show(kept.n);
    var api = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
    fetch(api + '/prayer/new?since=' + seen)
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (j) {
        if (!j) return;
        try {
          sessionStorage.setItem('htg.prayer.new', JSON.stringify({ seen: seen, at: Date.now(), n: j.n }));
        } catch (e) {
          /* ignore */
        }
        show(j.n);
      })
      .catch(function () {});
  })();

  // Offline (sw-site.js): the Interactive Bible, Study and the Heart Turn Academy keep working with no signal once
  // opened, and "Use it offline" saves all of them ahead (the pages, every Study post, the map of the Bible lands).
  // window.HTGOffline.save(status element) is also used by the Bible app's Take it with you.
  (function () {
    if (!('serviceWorker' in navigator) || !('caches' in window)) return;
    var AREA = /^\/(interactive-bible|study|heartturnacademy)(\/|$)/;
    var reg = null;
    function ready() {
      if (!reg)
        reg = navigator.serviceWorker.register('/sw-site.js', { scope: '/' }).catch(function () {
          reg = null;
        });
      return reg.then(function (r) {
        if (!r) throw new Error('no worker');
        if (r.active) return r.active;
        return new Promise(function (res) {
          var w = r.installing || r.waiting;
          if (!w) return res(null);
          w.addEventListener('statechange', function () {
            if (w.state === 'activated') res(w);
          });
        });
      });
    }
    function saved() {
      try {
        return localStorage.getItem('htg.siteOffline');
      } catch (e) {
        return null;
      }
    }
    function save(st, btn) {
      if (navigator.onLine === false) {
        if (st) st.textContent = 'You’re offline. Try again with a connection.';
        return;
      }
      if (btn) btn.disabled = true;
      if (st) st.textContent = 'Saving…';
      ready().then(
        function (w) {
          if (!w) throw new Error('no worker');
          var on = function (e) {
            var d = e.data || {};
            if (!d.htgOffline || !st) return;
            if (d.htgOffline === 'progress') st.textContent = 'Saving… ' + Math.round((d.done / d.total) * 100) + '%';
            if (d.htgOffline === 'done' || d.htgOffline === 'failed') {
              navigator.serviceWorker.removeEventListener('message', on);
              if (btn) btn.disabled = false;
              if (d.htgOffline === 'done') {
                try {
                  localStorage.setItem('htg.siteOffline', new Date().toISOString().slice(0, 10));
                } catch (er) {
                  /* fine */
                }
                st.textContent =
                  'Saved on this device: the Interactive Bible, Study and the Heart Turn Academy work with no signal.' +
                  (d.bad > 20 ? ' (A few pieces didn’t save; tap again with a better connection.)' : '');
              } else st.textContent = 'It couldn’t be saved just now. Try again.';
            }
          };
          navigator.serviceWorker.addEventListener('message', on);
          w.postMessage('save-site');
        },
        function () {
          if (btn) btn.disabled = false;
          if (st) st.textContent = 'This browser can’t save it for offline.';
        }
      );
    }
    window.HTGOffline = { save: save, saved: saved };
    // a site update cleared what this device had saved for offline: offer to save it again (5 Dec 2026, Pastor
    // Anthony: "offer the user to restore what they lost")
    if (saved())
      caches
        .has('htg-site-wiped')
        .then(function (w) {
          if (!w || document.querySelector('.htg-restore')) return;
          var d = document.createElement('div');
          d.className = 'htg-restore';
          d.setAttribute('role', 'status');
          d.style.cssText =
            'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:520px;margin:0 auto;background:#0b1a2a;color:#fff;border-radius:14px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.3);font:600 15px/1.4 system-ui,sans-serif';
          d.innerHTML =
            '<p style="margin:0 0 10px">A site update cleared what this device had saved for offline. Save it again?</p>' +
            '<button type="button" data-r="go" style="font:800 15px system-ui;padding:9px 16px;border:0;border-radius:999px;background:#f3c969;color:#0b1a2a;cursor:pointer">Save it again</button> ' +
            '<button type="button" data-r="no" style="font:700 15px system-ui;padding:9px 14px;border:1px solid rgba(255,255,255,.4);border-radius:999px;background:none;color:#fff;cursor:pointer">Not now</button>' +
            '<span class="htg-restore-st" aria-live="polite" style="display:block;margin-top:8px;font-weight:500"></span>';
          d.addEventListener('click', function (e) {
            var b = e.target.closest('[data-r]');
            if (!b) return;
            caches.delete('htg-site-wiped').catch(function () {});
            if (b.getAttribute('data-r') === 'no') return d.remove();
            save(d.querySelector('.htg-restore-st'), b);
            setTimeout(function () {
              d.remove();
            }, 60000);
          });
          document.body.appendChild(d);
        })
        .catch(function () {});
    if (!AREA.test(location.pathname)) return;
    ready().catch(function () {});
    // the button: under the stop on the map, under the notice in the Academy, under the title in Study
    function box() {
      var d = document.createElement('div');
      d.className = 'htg-offline';
      var when = saved();
      d.innerHTML =
        '<button type="button" class="btn btn-line" data-offline-save>' +
        (when ? 'Update for offline' : 'Use it offline') +
        '</button><span class="htg-offline-st" aria-live="polite">' +
        (when
          ? 'Saved on this device (' + when + ').'
          : 'Save the Interactive Bible, Study and the Academy on this device (about 250 MB) to use with no signal.') +
        '</span>';
      d.querySelector('button').addEventListener('click', function () {
        save(d.querySelector('.htg-offline-st'), this);
      });
      return d;
    }
    function place() {
      var at =
        document.querySelector('.jm-side') ||
        document.querySelector('.sem-notice') ||
        document.querySelector('.page-title .wrap');
      if (!at || document.querySelector('.htg-offline')) return;
      if (at.classList.contains('sem-notice')) at.parentNode.appendChild(box());
      else at.appendChild(box());
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place);
    else place();
  })();

  // For give.js (the Give page): the same error and notice helpers.
  window.HTGSite = { esc: esc, setErr: setErr, notice: notice, EMAIL: EMAIL };
})();
