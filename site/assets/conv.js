/* Heart Turn Global and Heart Turn Kids: Google Ads conversions, for the Ad Grants account (Google requires them).
   Only for a visitor who arrived by clicking one of our ads (gclid, gbraid or wbraid on the address), for 90 days
   after; for everyone else this does nothing at all: no request, no tag, no cookie. The conversion ID and labels are
   set in the dashboard's Ads Studio (accounts/marketing.js, GET /site/ads-config); until they are, nothing loads.

   What counts (each once a page): signup (newsletter, voice form), plan (a reading plan started), listen (Anthony's
   reading played: the Bible app or a verse page), give (the thank-you page), sheet (a coloring sheet, lesson PDF or
   VBS file downloaded or printed), lesson (a kids lesson read halfway down). Pages say so with
   window.dispatchEvent(new CustomEvent('htg-convert', { detail: 'signup' })). Kids pages have a copy (kids/conv.js). */
(function () {
  'use strict';
  var KEY = 'htg.ads',
    DAYS = 90;
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  function get(k, store) {
    try {
      return JSON.parse(store.getItem(k));
    } catch (e) {
      return null;
    }
  }
  function put(k, v, store) {
    try {
      store.setItem(k, JSON.stringify(v));
    } catch (e) {
      /* private browsing: this visit only */
    }
  }
  // never inside the Heart Turn Global app (iPhone, iPad and Android): no tracking there at all
  if (
    /HTGApp\//.test(navigator.userAgent) ||
    document.documentElement.classList.contains('in-app') ||
    /[?&]app=1(&|$)/.test(location.search)
  )
    return;
  var fromAd = /[?&](gclid|gbraid|wbraid)=[^&#]+/.test(location.search);
  var mark = get(KEY, window.localStorage);
  if (fromAd) put(KEY, (mark = { at: Date.now() }), window.localStorage);
  if (!mark || Date.now() - mark.at > DAYS * 864e5) return;

  var cfg = null,
    queue = [],
    sent = {};
  function fire(name) {
    if (sent[name]) return;
    if (!cfg) return queue.push(name);
    var label = cfg.labels && cfg.labels[name];
    if (!label) return;
    sent[name] = 1;
    window.gtag('event', 'conversion', { send_to: cfg.id + '/' + label });
  }
  function start(c) {
    if (!c || !/^AW-\d{6,14}$/.test(c.id || '')) return;
    cfg = c;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', c.id, { allow_ad_personalization_signals: false });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(c.id);
    document.head.appendChild(s);
    queue.splice(0).forEach(fire);
  }
  var cached = get(KEY + '.cfg', window.sessionStorage);
  if (cached && Date.now() - cached.at < 3600e3) start(cached.c);
  else if (window.fetch)
    fetch(API + '/site/ads-config')
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (c) {
        if (!c) return;
        put(KEY + '.cfg', { at: Date.now(), c: c }, window.sessionStorage);
        start(c);
      })
      .catch(function () {});

  window.addEventListener('htg-convert', function (e) {
    if (typeof e.detail === 'string') fire(e.detail);
  });
  // Anthony's reading, played (the Bible app's Listen, a verse page's Listen)
  window.addEventListener('htg-bible-listen', function () {
    fire('listen');
  });
  window.addEventListener('htg-va-play', function () {
    fire('listen');
  });
  // a sheet or file downloaded, or a page printed
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[download], a[href$=".pdf"], [data-print], [data-download]');
    if (a) fire('sheet');
  });
  window.addEventListener('beforeprint', function () {
    fire('sheet');
  });
  // a kids lesson read halfway down
  if (/heartturnkids\.org$/.test(location.hostname) || /^\/kids\//.test(location.pathname))
    window.addEventListener(
      'scroll',
      function onScroll() {
        var h = document.documentElement;
        if (
          h.scrollTop + innerHeight > h.scrollHeight * 0.5 &&
          /lesson|curriculum|vbs/.test(location.pathname + location.hash)
        ) {
          fire('lesson');
          window.removeEventListener('scroll', onScroll);
        }
      },
      { passive: true }
    );
})();
