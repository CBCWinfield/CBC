/* God's Word notifications, loaded by bible/sw.js with importScripts. Shows Web Push from the accounts server: the
   daily rhythm reminders (bible-push.js) and everything else the app tells people about (app-notify.js: replies,
   messages, prayer, the daily verse…), each with its own deep link and a tag, so a busy thread is one notification.
   A tap opens the app at that link, or focuses it if it's already open. */
(function () {
  'use strict';
  var RHYTHM_CACHE = 'htg-rhythm',
    RHYTHM_URL = '/bible/__rhythm.json';
  var ICON = '/bible/icons/icon-192.png',
    BADGE = '/bible/icons/badge-96.png'; // white on transparent: Android's status bar shows only its shape

  function saved() {
    return caches
      .open(RHYTHM_CACHE)
      .then(function (c) {
        return c.match(RHYTHM_URL);
      })
      .then(function (r) {
        return r ? r.json() : null;
      })
      .catch(function () {
        return null;
      });
  }
  // Without a payload: the moment whose time has most recently come today.
  function fromSaved(s) {
    var now = new Date(),
      min = now.getHours() * 60 + now.getMinutes(),
      best = null;
    var date =
      now.getFullYear() +
      '-' +
      String(now.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(now.getDate()).padStart(2, '0');
    ((s && s.moments) || []).forEach(function (m) {
      var mm = +m.time.slice(0, 2) * 60 + +m.time.slice(3);
      if (mm <= min && (!best || mm > best.mm)) best = { m: m, mm: mm };
    });
    if (!best)
      return {
        title: 'Time with God',
        body: 'A few quiet minutes in God’s Word.',
        url: '/bible/#today',
        tag: 'htg-rhythm',
      };
    var line = s.lines && s.lines[date] && s.lines[date][best.m.id];
    return {
      title: best.m.title,
      body: line || best.m.line,
      url: '/bible/#today/' + best.m.id,
      tag: 'htg-' + best.m.id,
    };
  }

  self.addEventListener('push', function (event) {
    var data = null;
    try {
      data = event.data ? event.data.json() : null;
    } catch (e) {
      data = null;
    }
    event.waitUntil(
      (data && data.title ? Promise.resolve(data) : saved().then(fromSaved)).then(function (d) {
        return self.registration.showNotification(d.title || 'Time with God', {
          body: d.body || (d.kind ? '' : 'A few quiet minutes in God’s Word.'),
          icon: ICON,
          badge: BADGE,
          tag: d.tag || 'htg-rhythm',
          renotify: false,
          data: { url: d.url || '/bible/#today' },
        });
      })
    );
  });

  self.addEventListener('notificationclick', function (event) {
    event.notification.close();
    var want = new URL(
      (event.notification.data && event.notification.data.url) || '/bible/#today',
      self.location.origin
    ).href;
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
        // the Prayer Wall's reminders (accounts/prayer-schedule.js), the Discussion, the Academy, Give: their own page,
        // focused if it's already open
        if (want.indexOf(self.location.origin + '/bible/') !== 0) {
          for (var j = 0; j < list.length; j++) if (list[j].url === want && 'focus' in list[j]) return list[j].focus();
          return self.clients.openWindow(want);
        }
        for (var i = 0; i < list.length; i++) {
          var c = list[i];
          if (c.url.indexOf(self.location.origin + '/bible/') === 0) {
            try {
              c.postMessage({ type: 'htg-open', url: want });
            } catch (e) {
              /* it will still be focused */
            }
            return c.focus();
          }
        }
        return self.clients.openWindow(want);
      })
    );
  });

  // The browser replaced the subscription (keys rotated): subscribe again and tell the server, keeping the rhythm.
  self.addEventListener('pushsubscriptionchange', function (event) {
    var old = event.oldSubscription;
    event.waitUntil(
      saved()
        .then(function (s) {
          if (!s || !s.key || !s.accounts) return null;
          var raw = atob(s.key.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.key.length + 3) % 4)),
            key = new Uint8Array(raw.length);
          for (var i = 0; i < raw.length; i++) key[i] = raw.charCodeAt(i);
          return self.registration.pushManager
            .subscribe({ userVisibleOnly: true, applicationServerKey: key })
            .then(function (sub) {
              return fetch(s.accounts + '/push/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  sub: sub.toJSON(),
                  tz: s.tz,
                  moments: s.moments,
                  lines: s.lines,
                  renew: old && old.endpoint,
                }),
              });
            });
        })
        .catch(function () {
          /* the app subscribes again the next time it opens */
        })
    );
  });
})();
