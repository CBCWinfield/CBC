/* The pages people share (26 Nov 2026): a Bible passport (/interactive-bible/passport/#id), a trip group's album
   (/interactive-bible/trip/#CODE) and a Heart Turn Academy certificate (/heartturnacademy/certificate/#id).
   Each page has an element with data-together="passport|trip|cert"; this fills it from the accounts server
   (accounts/finds.js, accounts/classes.js). Only what its owner chose to show, or the team approved, is there. */
(function () {
  'use strict';
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var box = document.querySelector('[data-together]');
  if (!box) return;
  var kind = box.getAttribute('data-together'),
    id = decodeURIComponent((location.hash || '').slice(1));
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var PUB = /^https:\/\/pub-[0-9a-f]+\.r2\.dev\//;
  var date = function (t) {
    try {
      return new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    } catch (e) {
      return '';
    }
  };
  function oops(m) {
    box.innerHTML = '<div class="notice">' + esc(m) + '</div>';
  }
  function get(path) {
    return fetch(API + path).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error(j.error || 'That page couldn’t be opened.');
        return j;
      });
    });
  }
  // a place in the map: the stop that shows it
  var go = function (key) {
    return '/interactive-bible/#go=' + encodeURIComponent(key);
  };
  function places(L, counts) {
    return (
      '<ul class="tg-places">' +
      L.map(function (x) {
        return (
          '<li><a href="' +
          go(x.key) +
          '">📍 ' +
          esc(x.name) +
          '</a>' +
          (counts && x.n > 1 ? ' <small>' + x.n + ' in the group</small>' : '') +
          '</li>'
        );
      }).join('') +
      '</ul>'
    );
  }
  function album(M) {
    M = (M || []).filter(function (m) {
      return PUB.test(m.u || '');
    });
    if (!M.length) return '';
    return (
      '<div class="tg-album">' +
      M.map(function (m) {
        return (
          '<figure>' +
          (m.k === 'video'
            ? '<video src="' + esc(m.u) + '" controls preload="metadata" playsinline></video>'
            : '<a href="' +
              esc(m.u) +
              '" target="_blank" rel="noopener"><img src="' +
              esc(m.u) +
              '" alt="' +
              esc(m.cap || m.name) +
              '" loading="lazy"></a>') +
          '<figcaption><b>' +
          esc(m.name) +
          '</b>' +
          (m.cap ? ' · ' + esc(m.cap) : '') +
          '<small>' +
          (m.by ? 'by ' + esc(m.by) + ' · ' : '') +
          esc(date(m.at)) +
          '</small></figcaption></figure>'
        );
      }).join('') +
      '</div>'
    );
  }
  if (!id) return oops('This link is missing its last part. Ask the person who sent it for the whole link.');
  if (kind === 'passport')
    get('/finds/passport/view?id=' + encodeURIComponent(id))
      .then(function (P) {
        document.title = P.name + '’s Bible passport | Heart Turn Global';
        var HP = window.HTGPassport;
        box.innerHTML =
          '<div class="tg-pp">' +
          (HP ? HP.html(P) : places(P.places)) +
          '<div class="btn-row"><a class="btn btn-ink" href="/interactive-bible/">Start your own Bible passport</a></div>' +
          '<p class="tg-pp-n">Free on the Interactive Bible: follow the Bible’s people place by place, and stamp the ones you’ve visited.</p></div>';
        box.querySelectorAll('[data-ppgo]').forEach(function (b) {
          b.addEventListener('click', function () {
            location.href = go(P.places[+b.getAttribute('data-ppgo')].key);
          });
        });
        box.querySelectorAll('[data-ppm]').forEach(function (b) {
          b.addEventListener('click', function () {
            window.open(P.media[+b.getAttribute('data-ppm')].u, '_blank', 'noopener');
          });
        });
      })
      .catch(function (e) {
        oops(e.message);
      });
  else if (kind === 'trip')
    get('/finds/trip/view?code=' + encodeURIComponent(id))
      .then(function (T) {
        document.title = T.name + ' | Heart Turn Global';
        box.innerHTML =
          '<p class="kicker">Trip group</p><h1 class="d-l">' +
          esc(T.name) +
          '</h1><p class="lede">' +
          T.members.length +
          ' ' +
          (T.members.length === 1 ? 'person' : 'people') +
          (T.leader ? ', started by ' + esc(T.leader) : '') +
          ' · ' +
          T.places.length +
          ' Bible place' +
          (T.places.length === 1 ? '' : 's') +
          '</p>' +
          (T.places.length ? '<h2>Where they’ve been</h2>' + places(T.places, true) : '') +
          (T.media.length
            ? '<h2>The album</h2>' + album(T.media)
            : '<p>The album fills as the group adds photos.</p>') +
          '<div class="btn-row"><a class="btn btn-ink" href="/interactive-bible/?trip=' +
          encodeURIComponent(T.code) +
          '">Join this trip group</a><a class="btn btn-line" href="/interactive-bible/">Open the Interactive Bible</a></div>';
      })
      .catch(function (e) {
        oops(e.message);
      });
  else if (kind === 'cert')
    get('/classes/cert?id=' + encodeURIComponent(id))
      .then(function (C) {
        document.title = C.name + ' · ' + C.course + ' | Heart Turn Academy';
        box.innerHTML =
          '<div class="tg-cert"><p class="tg-cert-k">Certificate of completion</p><p class="tg-cert-i">Heart Turn Academy</p><p>This is to recognize that</p><p class="tg-cert-n">' +
          esc(C.name) +
          '</p><p>has completed the course</p><p class="tg-cert-c">' +
          esc(C.course) +
          ': ' +
          esc(C.title) +
          '</p><p>on ' +
          esc(date(C.date + 'T12:00:00')) +
          '</p><p class="tg-cert-f">Heart Turn Global · About 120 hours of self-directed study. Heart Turn Academy is free private Bible study, not an accredited school; this certificate records completion of the course and is not academic credit or a degree.</p></div>' +
          '<div class="btn-row"><a class="btn btn-ink" href="/heartturnacademy/#' +
          esc(C.course.replace(' ', '')) +
          '">Take this course, free</a></div>';
      })
      .catch(function (e) {
        oops(e.message);
      });
})();
