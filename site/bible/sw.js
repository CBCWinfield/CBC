/* God's Word service worker (scope /bible/): network first for the page, cached app files refreshed in the background,
   and Bible data kept once fetched. The accounts server is never cached. */
'use strict';
try {
  importScripts('/bible/sw-push.js');
} catch (e) {
  /* without sw-push.js, everything but push reminders works */
}

var V = 'v3-199';
var SHELL = 'htg-gw-shell-' + V,
  RUN = 'htg-gw-run',
  DATA = 'htg-gw-data',
  FONTS = 'htg-gw-fonts';
var KEEP = [SHELL, RUN, DATA, FONTS, 'htg-bible-v1'];
var DATA_MAX = 600,
  FONTS_MAX = 40,
  RUN_MAX = 90;
var PRE = [
  '/bible/',
  '/bible/app.js',
  '/bible/bible.css',
  '/bible/app-shell.css',
  '/bible/plans.js',
  '/bible/share.js',
  '/kids/bible-api.js',
  '/assets/site.css',
  '/assets/in-app.css',
  '/assets/app-tabs.js',
  '/assets/site.js',
  '/assets/photos.js',
  '/assets/favicon.svg',
  '/bible/manifest.webmanifest',
  '/bible/icons/icon-192.png',
  '/bible/icons/badge-96.png',
  '/bible/icons/icon-512.png',
  '/bible/icons/apple-touch-icon.png',
  '/bible/library.js',
  '/bible/devotions.js',
  '/bible/memorize.js',
  '/bible/memorize.css',
  '/bible/journal.js',
  '/bible/journal.css',
  '/bible/sync.js',
  '/bible/sync.css',
  '/bible/trivia.js',
  '/bible/trivia.css',
  '/bible/trivia-bank.js',
  '/bible/clean.js',
  '/bible/rhythm.js',
  '/bible/rhythm.css',
  '/bible/family.js',
  '/bible/family.css',
  '/bible/messages.js',
  '/bible/messages.css',
  '/bible/look-kids.css',
  '/bible/notes.css',
  '/bible/newfaith-content.js',
  '/bible/newfaith.js',
  '/bible/newfaith.css',
];
var NEVER = /(^|\.)heartturn-accounts\.onrender\.com$/;

self.addEventListener('install', function (e) {
  // each file on its own, so one that isn't there yet doesn't stop the rest
  e.waitUntil(
    caches
      .open(SHELL)
      .then(function (c) {
        return Promise.all(
          PRE.map(function (u) {
            return fetch(u, { cache: 'reload' })
              .then(function (r) {
                if (r.ok) return c.put(u, r);
              })
              .catch(function () {
                /* later */
              });
          })
        );
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches
      .keys()
      .then(function (ks) {
        return Promise.all(
          ks
            .filter(function (k) {
              return /^htg-gw-/.test(k) && KEEP.indexOf(k) < 0;
            })
            .map(function (k) {
              return caches.delete(k);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});
self.addEventListener('message', function (e) {
  if (e.data === 'skip-waiting') self.skipWaiting();
  if (e.data === 'audio-kept') e.waitUntil(loadKept());
});

function trim(name, max) {
  return caches
    .open(name)
    .then(function (c) {
      return c.keys().then(function (ks) {
        if (ks.length <= max) return;
        return Promise.all(
          ks.slice(0, ks.length - max).map(function (k) {
            return c.delete(k);
          })
        );
      });
    })
    .catch(function () {
      /* fine */
    });
}
var trimT = {};
function trimSoon(name, max) {
  clearTimeout(trimT[name]);
  trimT[name] = setTimeout(function () {
    trim(name, max);
  }, 4000);
}
function offlinePage() {
  return new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>God’s Word · offline</title><style>body{margin:0;font:400 18px/1.55 system-ui,sans-serif;background:#0B1A2A;color:#E8EEF3;display:grid;place-items:center;min-height:100vh;padding:24px;box-sizing:border-box;text-align:center}h1{font-size:30px;margin:0 0 8px}p{margin:0 auto 18px;max-width:28em;color:#A9BED0}a{display:inline-block;background:#5BC2F7;color:#04263A;font-weight:800;text-decoration:none;padding:12px 22px;border-radius:999px}</style></head><body><main><h1>You’re offline</h1><p>God’s Word needs a connection the first time it opens. Once it has opened, it works without one.</p><a href="/bible/">Try again</a></main></body></html>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

// Our own recordings (R2): a chapter kept on this phone (Take it with you: 32-offline-audio.js, cache htg-audio-v1,
// kept under its address without ?v and marked X-HTG-V) plays from the phone: always offline, and online while it is
// the newest reading. The list of recordings (index.json) is fetched fresh and kept, for offline.
var AUD = 'htg-audio-v1',
  AUD_HOST = 'pub-44f5f60797514485b227d3c7125fd029.r2.dev';
function ranged(resp, range) {
  return resp.arrayBuffer().then(function (buf) {
    var len = buf.byteLength,
      m = /bytes=(\d*)-(\d*)/.exec(range || '') || [],
      a = m[1] ? +m[1] : m[2] ? Math.max(0, len - +m[2]) : 0,
      z = m[1] && m[2] ? Math.min(+m[2], len - 1) : len - 1;
    if (a >= len) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + len } });
    return new Response(buf.slice(a, z + 1), {
      status: 206,
      headers: {
        'Content-Type': resp.headers.get('Content-Type') || 'audio/mpeg',
        'Content-Range': 'bytes ' + a + '-' + z + '/' + len,
        'Content-Length': String(z - a + 1),
        'Accept-Ranges': 'bytes',
      },
    });
  });
}
// the addresses kept (read when the worker starts, and again when the page says it kept or removed some): a chapter
// not kept goes straight to the network, untouched, as before (the phone's player asks for parts of it)
var KEPT = null;
function loadKept() {
  return caches
    .open(AUD)
    .then(function (c) {
      return c.keys();
    })
    .then(function (ks) {
      var s = {};
      ks.forEach(function (k) {
        s[k.url] = 1;
      });
      KEPT = s;
    })
    .catch(function () {
      KEPT = KEPT || {};
    });
}
loadKept();
function keptAudio(e, req, url) {
  var key = url.origin + url.pathname,
    want = url.searchParams.get('v'),
    range = req.headers.get('range');
  var serve = function (hit) {
    return range ? ranged(hit, range) : hit;
  };
  e.respondWith(
    caches
      .open(AUD)
      .then(function (c) {
        return c.match(key);
      })
      .catch(function () {
        return null;
      })
      .then(function (hit) {
        if (hit && (!want || hit.headers.get('X-HTG-V') === want || navigator.onLine === false)) return serve(hit);
        return fetch(req).catch(function (er) {
          if (hit) return serve(hit);
          throw er;
        });
      })
  );
}
function audioIndexKept(e, req) {
  e.respondWith(
    fetch(req)
      .then(function (r) {
        if (r.ok) {
          var copy = r.clone();
          caches.open(AUD).then(function (c) {
            c.put('https://' + AUD_HOST + '/index.json', copy);
          });
        }
        return r;
      })
      .catch(function (er) {
        return caches
          .open(AUD)
          .then(function (c) {
            return c.match('https://' + AUD_HOST + '/index.json');
          })
          .then(function (hit) {
            if (hit) return hit;
            throw er;
          });
      })
  );
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try {
    url = new URL(req.url);
  } catch (er) {
    return;
  }
  if (url.hostname === AUD_HOST) {
    if (url.pathname === '/index.json') return audioIndexKept(e, req);
    if (/\.(mp3|json)$/.test(url.pathname)) {
      var k = url.origin + url.pathname;
      if ((KEPT && KEPT[k]) || (!KEPT && navigator.onLine === false)) return keptAudio(e, req, url);
    }
    return;
  }
  if (req.headers.has('range')) return;
  if (NEVER.test(url.hostname)) return; // the accounts server: always straight to the network, never kept
  if (/^\/bible\/licensed(\/|$)/.test(url.pathname) || url.hostname === 'pkg.api.bible') return; // Compare-only Bibles: never kept
  var same = url.origin === self.location.origin;

  // the page: the network first, the saved copy without a connection
  if (req.mode === 'navigate') {
    if (!same || url.pathname.indexOf('/bible/') !== 0) return;
    e.respondWith(
      fetch(req)
        .then(function (r) {
          if (r.ok) {
            var copy = r.clone();
            caches.open(SHELL).then(function (c) {
              c.put('/bible/', copy);
            });
          }
          return r;
        })
        .catch(function () {
          return caches
            .open(SHELL)
            .then(function (c) {
              return c.match('/bible/', { ignoreSearch: true });
            })
            .then(function (hit) {
              return hit || offlinePage();
            });
        })
    );
    return;
  }

  // the app's own files: the saved copy at once, refreshed in the background
  if (
    same &&
    /^\/(bible|kids|assets)\//.test(url.pathname) &&
    /\.(js|css|png|svg|webmanifest|json|jpg|webp|woff2?)$/.test(url.pathname) &&
    url.pathname !== '/bible/sw.js'
  ) {
    e.respondWith(
      caches.open(RUN).then(function (c) {
        return c.match(req).then(function (hit) {
          var net = fetch(req).then(function (r) {
            if (r.ok) {
              c.put(req, r.clone());
              trimSoon(RUN, RUN_MAX);
            }
            return r;
          });
          if (hit) {
            e.waitUntil(
              net.catch(function () {
                /* offline */
              })
            );
            return hit;
          }
          return net.catch(function () {
            // offline and never fetched with this version tag: the copy saved at install
            return caches
              .open(SHELL)
              .then(function (s) {
                return s.match(url.pathname, { ignoreSearch: true });
              })
              .then(function (x) {
                return x || c.match(req, { ignoreSearch: true });
              })
              .then(function (x) {
                if (x) return x;
                throw new Error('offline');
              });
          });
        });
      })
    );
    return;
  }

  // the fonts: kept once fetched
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(FONTS).then(function (c) {
        return c.match(req).then(function (hit) {
          var net = fetch(req).then(function (r) {
            if (r.ok || r.type === 'opaque') {
              c.put(req, r.clone());
              trimSoon(FONTS, FONTS_MAX);
            }
            return r;
          });
          if (hit) {
            if (url.hostname === 'fonts.googleapis.com')
              e.waitUntil(
                net.catch(function () {
                  /* offline */
                })
              );
            return hit;
          }
          return net;
        });
      })
    );
    return;
  }

  // Bible text and study data: kept once fetched (the list of versions is refreshed in the background)
  if (url.hostname === 'bible.helloao.org') {
    if (/\/complete\.json$/.test(url.pathname)) return; // a whole version: the page keeps it itself (Save for offline)
    if (!/\.json$/.test(url.pathname)) return; // audio and anything else: straight through
    var fresh = /available_(translations|commentaries)\.json$/.test(url.pathname);
    e.respondWith(
      caches.open(DATA).then(function (c) {
        return c.match(req).then(function (hit) {
          var net = fetch(req).then(function (r) {
            if (r.ok) {
              c.put(req, r.clone());
              trimSoon(DATA, DATA_MAX);
            }
            return r;
          });
          if (hit) {
            if (fresh)
              e.waitUntil(
                net.catch(function () {
                  /* offline */
                })
              );
            return hit;
          }
          return net;
        });
      })
    );
  }
});
