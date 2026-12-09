/* Keep listening on every page (8 Dec 2026, Pastor Anthony: "don't automatically stop playing audio just because
   someone clicks into another section, in the app and on the website. Once they go to other pages while listening,
   leave a heads-up volume/play/pause button in case they want to stop it.")
   The Bible app's Listen (bible/src/app/21-listening.js) keeps what is playing here as the page closes: the version,
   the chapter, the verse and the second it was at, the pace, the recording and its verse times. On the next page of
   the site (any page: the build puts this file on every page, kids/move.js on the kids pages) a small player picks
   it up and plays on from that second: "Now playing: John 3", Pause/Play, and ✕ to stop. It goes on verse by verse
   and, when "keep reading" is on, chapter to chapter, as the Bible app does. A tap on the chapter's name opens the
   Bible app there, still playing. If the browser won't play without a tap, Play shows large: "Tap to keep listening".
   The lock screen's controls (Media Session) work on it too. Nothing shows inside a frame, or after 30 minutes.
   On /bible/ itself the Bible app picks the reading up in its own player (37-start.js), so nothing is drawn here.
   Kept in localStorage ('htg.nowPlaying') and sessionStorage, the same object both. */
(function () {
  'use strict';
  if (window.HTGNowPlaying) return;
  var KEY = 'htg.nowPlaying',
    TTL = 30 * 60 * 1000,
    API = String(window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/+$/, ''),
    CDN = 'https://pub-44f5f60797514485b227d3c7125fd029.r2.dev';
  function get() {
    var s = null;
    try {
      s = JSON.parse(sessionStorage.getItem(KEY) || 'null') || JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch (e) {
      s = null;
    }
    if (!s || !s.src || !s.b || !s.c || !(Date.now() - (s.at || 0) < TTL)) return null;
    return s;
  }
  function save(s) {
    s.at = Date.now();
    var j = JSON.stringify(s);
    try {
      sessionStorage.setItem(KEY, j);
    } catch (e) {
      /* private mode */
    }
    try {
      localStorage.setItem(KEY, j);
    } catch (e) {
      /* private mode */
    }
  }
  function clear() {
    try {
      sessionStorage.removeItem(KEY);
      localStorage.removeItem(KEY);
    } catch (e) {
      /* fine */
    }
  }
  window.HTGNowPlaying = { get: get, save: save, clear: clear };
  var framed = true;
  try {
    framed = window.top !== window.self;
  } catch (e) {
    framed = true;
  }
  if (framed || /^\/bible\//.test(location.pathname)) return;
  var S = get();
  if (!S) return;

  // the books, for the chapter after this one: "code name chapters"
  var BOOKS = (
    'GEN Genesis 50|EXO Exodus 40|LEV Leviticus 27|NUM Numbers 36|DEU Deuteronomy 34|JOS Joshua 24|JDG Judges 21|' +
    'RUT Ruth 4|1SA 1~Samuel 31|2SA 2~Samuel 24|1KI 1~Kings 22|2KI 2~Kings 25|1CH 1~Chronicles 29|' +
    '2CH 2~Chronicles 36|EZR Ezra 10|NEH Nehemiah 13|EST Esther 10|JOB Job 42|PSA Psalm 150|PRO Proverbs 31|' +
    'ECC Ecclesiastes 12|SNG Song~of~Songs 8|ISA Isaiah 66|JER Jeremiah 52|LAM Lamentations 5|EZK Ezekiel 48|' +
    'DAN Daniel 12|HOS Hosea 14|JOL Joel 3|AMO Amos 9|OBA Obadiah 1|JON Jonah 4|MIC Micah 7|NAM Nahum 3|' +
    'HAB Habakkuk 3|ZEP Zephaniah 3|HAG Haggai 2|ZEC Zechariah 14|MAL Malachi 4|MAT Matthew 28|MRK Mark 16|' +
    'LUK Luke 24|JHN John 21|ACT Acts 28|ROM Romans 16|1CO 1~Corinthians 16|2CO 2~Corinthians 13|' +
    'GAL Galatians 6|EPH Ephesians 6|PHP Philippians 4|COL Colossians 4|1TH 1~Thessalonians 5|' +
    '2TH 2~Thessalonians 3|1TI 1~Timothy 6|2TI 2~Timothy 4|TIT Titus 3|PHM Philemon 1|HEB Hebrews 13|' +
    'JAS James 5|1PE 1~Peter 5|2PE 2~Peter 3|1JN 1~John 5|2JN 2~John 1|3JN 3~John 1|JUD Jude 1|REV Revelation 22'
  )
    .split('|')
    .map(function (x) {
      var p = x.split(' ');
      return { b: p[0], name: p[1].replace(/~/g, ' '), n: +p[2] };
    });
  function book(b) {
    for (var i = 0; i < BOOKS.length; i++) if (BOOKS[i].b === b) return i;
    return -1;
  }
  function label(s) {
    var i = book(s.b);
    return (i >= 0 ? BOOKS[i].name : s.b) + ' ' + s.c;
  }
  function nextOf(b, c) {
    var i = book(b);
    if (i < 0) return null;
    if (c < BOOKS[i].n) return { b: b, c: c + 1 };
    return BOOKS[i + 1] ? { b: BOOKS[i + 1].b, c: 1 } : null;
  }
  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function getJson(url) {
    return fetch(url, { cache: 'no-cache', credentials: 'omit' }).then(function (r) {
      return r.ok ? r.json() : Promise.reject(r.status);
    });
  }
  // which chapters are recorded, as the Bible app reads it (06-chapter.js ownAudio): R2's list, through the accounts
  // server, then the copy on this site
  var IX = null;
  function index() {
    if (!IX)
      IX = getJson(CDN + '/index.json')
        .catch(function () {
          return getJson(API + '/bible/audio-index');
        })
        .catch(function () {
          return getJson('/bible/audio/r2-index.json');
        })
        .catch(function () {
          return {};
        });
    return IX;
  }
  // the next chapter's recording, by the same reader in the same version, or null
  function nextChapter(s) {
    var n = nextOf(s.b, s.c);
    if (!n) return Promise.resolve(null);
    return index().then(function (ix) {
      var t = (ix && (ix[s.vid] || ix[s.tr])) || {},
        r = t[s.reader];
      // the reader is kept by name ("Anthony"); the list is by its key ("anthony")
      if (!r)
        Object.keys(t).forEach(function (k) {
          if (!r && t[k] && (k.toLowerCase() === String(s.reader).toLowerCase() || t[k].name === s.reader)) r = t[k];
        });
      if (!r || (r.chapters && (r.chapters[n.b] || []).indexOf(n.c) < 0)) return null;
      var vv = (r.vers && r.vers[n.b] && r.vers[n.b][n.c]) || 2,
        base = CDN + '/' + r.dir + '/' + n.b + '/' + n.c;
      return { b: n.b, c: n.c, src: base + '.mp3?v=' + vv, tm: base + '.json?v=' + vv };
    });
  }

  var css =
    '.htg-np{position:fixed;z-index:8990;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:4px;max-width:min(420px,calc(100vw - 32px));padding:5px 5px 5px 6px;border-radius:999px;background:#fff;color:#0f1d2b;border:1px solid #d6e1e9;box-shadow:0 10px 30px rgba(11,26,42,.22);font:600 14px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '.htg-np[hidden]{display:none}' +
    '.htg-np button,.htg-np a{flex:none;display:inline-grid;place-items:center;min-width:44px;min-height:44px;border:0;border-radius:999px;background:none;color:inherit;font:inherit;cursor:pointer;text-decoration:none}' +
    '.htg-np .np-pp{background:#1d5fb3;color:#fff}' +
    '.htg-np .np-pp:hover{background:#174f97}' +
    '.htg-np .np-x:hover,.htg-np .np-go:hover{background:rgba(29,95,179,.1)}' +
    '.htg-np svg{width:20px;height:20px;fill:currentColor}' +
    '.htg-np .np-x svg{fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}' +
    '.htg-np .np-go{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:2px 10px;text-align:left}' +
    '.htg-np .np-go small{font-size:11.5px;font-weight:600;color:#4b5d6e}' +
    '.htg-np .np-go b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800}' +
    '.htg-np button:focus-visible,.htg-np a:focus-visible{outline:3px solid #5bc2f7;outline-offset:1px}' +
    '.htg-np.np-tap .np-pp{min-width:auto;padding:0 16px 0 12px;gap:6px;display:inline-flex;align-items:center;font-weight:800}' +
    '.htg-np.np-tap{box-shadow:0 0 0 3px rgba(91,194,247,.6),0 10px 30px rgba(11,26,42,.22)}' +
    // a phone, and the app: across the screen (always just above the microphone and the app's tabs: place())
    '@media (max-width:600px){.htg-np{left:10px;right:10px;max-width:none}}' +
    'html.in-app .htg-np{left:10px;right:10px;max-width:640px;margin:0 auto}' +
    '@media (prefers-color-scheme:dark){.htg-np{background:#0f1d2b;color:#eef4f8;border-color:#1c3954;box-shadow:0 10px 30px rgba(0,0,0,.5)}.htg-np .np-go small{color:#a9bccb}.htg-np .np-pp{background:#5bc2f7;color:#0b1a2a}.htg-np .np-pp:hover{background:#84d2fa}.htg-np .np-x:hover,.htg-np .np-go:hover{background:rgba(91,194,247,.15)}}' +
    '@media print{.htg-np{display:none}}';
  var I_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    I_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    I_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  // in the app, the app's own player (ios-bible bridge.js), which has kept playing from the page before
  // (in the app, a new one for each chapter: the app's player is already on the next one when this page follows it)
  var N = window.HTGNative && window.HTGNative.audio;
  function makePlayer() {
    return (
      (N &&
        typeof N.element === 'function' &&
        N.element(function () {
          return { title: label(S), subtitle: S.credit || 'Read by a Dad', artwork: '/bible/icons/icon-512.png' };
        })) ||
      new Audio()
    );
  }
  var a = makePlayer(),
    box = null,
    times = null,
    blocked = false,
    going = false, // playing (as far as this page knows)
    my = 0;
  function verseAt(t) {
    if (!times) return S.verse || 0;
    var v = times[0] ? times[0].v : 0;
    for (var i = 0; i < times.length; i++) if (times[i].start <= t + 0.05) v = times[i].v;
    return v;
  }
  function bibleHref() {
    return '/bible/#/' + encodeURIComponent(S.tr || 'KJV') + '/' + S.b + '/' + S.c;
  }
  function draw() {
    if (!box) {
      var st = document.createElement('style');
      st.textContent = css;
      document.head.appendChild(st);
      box = document.createElement('div');
      box.className = 'htg-np';
      box.setAttribute('role', 'region');
      box.setAttribute('aria-label', 'Now playing');
      box.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('[data-np]');
        if (!t) return;
        var k = t.getAttribute('data-np');
        if (k === 'pp') {
          if (!going) play();
          else {
            pause();
            keep();
          }
          draw();
        } else if (k === 'x') stop();
        else if (k === 'go') keep(); // the Bible app plays on from here (it reads what was kept as this page closes)
      });
      document.body.appendChild(box);
    }
    var playing = going,
      name = label(S),
      v = verseAt(a.currentTime || S.t || 0);
    box.classList.toggle('np-tap', blocked && !playing);
    box.innerHTML =
      '<button type="button" class="np-pp" data-np="pp" aria-label="' +
      (playing ? 'Pause ' : 'Play ') +
      esc(name) +
      '">' +
      (playing ? I_PAUSE : I_PLAY) +
      (blocked && !playing ? '<span>Tap to keep listening</span>' : '') +
      '</button>' +
      '<a class="np-go" data-np="go" href="' +
      esc(bibleHref()) +
      '" aria-label="Now playing: ' +
      esc(name + (v ? ':' + v : '')) +
      '. Open it in the Bible"><small>' +
      (playing ? 'Now playing' : 'Paused') +
      '</small><b>' +
      esc(name + (v ? ':' + v : '')) +
      '</b></a>' +
      '<button type="button" class="np-x" data-np="x" aria-label="Stop listening">' +
      I_X +
      '</button>';
    place();
    media();
  }
  // just above what sits at the bottom of the screen: the microphone (left or right, by page), the app's tabs, the
  // kids pages' Bible button
  function place() {
    if (!box) return;
    var top = window.innerHeight;
    ['.hv-btn', '.htg-tabs', '.hb-fab'].forEach(function (q) {
      var e = document.querySelector(q);
      if (!e) return;
      var r = e.getBoundingClientRect();
      if (r.height && r.top > window.innerHeight * 0.5 && r.top < top) top = r.top;
    });
    box.style.bottom = top < window.innerHeight ? window.innerHeight - top + 10 + 'px' : '';
  }
  window.addEventListener('resize', function () {
    place();
  });
  function media() {
    var ms = navigator.mediaSession;
    if (!ms) return;
    try {
      if (window.MediaMetadata)
        ms.metadata = new MediaMetadata({
          title: label(S) + (S.tr ? ' (' + S.tr + ')' : ''),
          artist: S.credit || 'Read by a Dad',
          album: 'Heart Turn Global Bible',
          artwork: [{ src: '/bible/icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
        });
      ms.playbackState = going ? 'playing' : 'paused';
      ms.setActionHandler('play', function () {
        play();
      });
      ms.setActionHandler('pause', function () {
        pause();
        draw();
      });
      ms.setActionHandler('stop', stop);
      ms.setActionHandler('nexttrack', function () {
        chapterEnd(true);
      });
    } catch (e) {
      /* an older browser: no lock screen controls */
    }
  }
  function pause() {
    a.pause();
    going = false;
    S.playing = false;
  }
  function play() {
    S.playing = true;
    var p = a.play();
    going = true;
    if (p && p.then)
      p.then(
        function () {
          blocked = false;
          going = true;
          draw();
        },
        function () {
          // the browser wants a tap first
          blocked = true;
          going = false;
          S.playing = true; // still meant to be playing: the next page tries again
          draw();
        }
      );
    draw();
  }
  function load(at) {
    var me = ++my;
    times = null;
    if (N && a.src && a.src !== S.src) {
      a = makePlayer();
      wire(a);
    }
    a.src = S.src;
    a.preload = 'auto';
    a.playbackRate = S.rate || 1;
    a.muted = !!S.silent;
    var seek = function () {
      if (me !== my) return;
      try {
        if (at > 0) a.currentTime = at;
      } catch (e) {
        /* not seekable yet */
      }
    };
    if (a.readyState >= 1) seek();
    else a.addEventListener('loadedmetadata', seek, { once: true });
    if (at > 0) seek(); // where the player lets it be set at once
    if (S.tm)
      getJson(S.tm)
        .then(function (j) {
          if (me === my) times = (j && j.verses) || null;
          draw();
        })
        .catch(function () {});
  }
  function chapterEnd(skip) {
    if (!S.keep && !skip) return stop();
    nextChapter(S).then(function (n) {
      if (!n) return stop();
      S.b = n.b;
      S.c = n.c;
      S.src = n.src;
      S.tm = n.tm;
      S.t = 0;
      S.verse = 1;
      keep();
      load(0);
      play();
    });
  }
  function keep() {
    S.t = a.currentTime || S.t || 0;
    S.verse = verseAt(S.t);
    S.playing = going || !!(blocked && S.playing); // a page the browser kept quiet is still meant to play
    save(S);
  }
  function stop() {
    my++;
    going = false;
    a.pause();
    clear();
    S = null;
    if (box) box.remove();
    box = null;
    if (navigator.mediaSession)
      try {
        navigator.mediaSession.playbackState = 'none';
        navigator.mediaSession.metadata = null;
      } catch (e) {
        /* fine */
      }
    window.removeEventListener('pagehide', onHide);
  }
  function onHide() {
    if (S) keep();
  }
  var lastV = 0;
  function wire(x) {
    x.addEventListener('timeupdate', function () {
      if (x !== a || !S || !box) return;
      var v = verseAt(a.currentTime);
      if (v !== lastV) {
        lastV = v;
        draw();
      }
    });
    x.addEventListener('ended', function () {
      if (x !== a || !S) return;
      if (!N) return chapterEnd(false);
      // in the app, its player goes on by itself to the chapters queued ahead (even while this page slept): follow it
      N.state().then(
        function (d) {
          if (!S) return;
          if (follow(d)) {
            save(S);
            load(0);
            play();
            topUp();
          } else chapterEnd(false);
        },
        function () {
          if (S) chapterEnd(false);
        }
      );
    });
    x.addEventListener('playing', function () {
      if (x !== a) return;
      going = true;
      blocked = false;
      if (S && box) draw();
    });
    x.addEventListener('pause', function () {
      if (x !== a || a.ended || !S) return;
      going = false;
      if (box) draw();
    });
    if (N)
      x.addEventListener('playing', function () {
        if (x === a) topUp();
      });
  }
  wire(a);
  window.addEventListener('pagehide', onHide);
  // a few verses played on this page (assets/verse-audio.js) pause the chapter
  document.addEventListener('htg-va-play', function () {
    if (S && going) {
      pause();
      draw();
    }
  });
  // The app's player (build 110) reads on by itself through the chapters queued ahead, each with its chapter as meta
  // ({ b, c, tr, reader, tm }; data in build 109): what it plays now, taken as this page's chapter. True if it moved.
  function itemChapter(it) {
    var m = it && (it.meta || it.data);
    if (typeof m === 'string')
      try {
        m = JSON.parse(m);
      } catch (e) {
        m = null;
      }
    return m && typeof m === 'object' && book(m.b) >= 0 && +m.c > 0 ? m : null;
  }
  function follow(d) {
    if (!S || !d || !/^(playing|loading|paused)$/.test(d.state) || !d.item) return false;
    var m = itemChapter(d.item);
    if (!m || (m.tr && S.tr && m.tr !== S.tr) || (m.b === S.b && +m.c === +S.c)) return false;
    S.b = m.b;
    S.c = +m.c;
    S.src = d.item.url;
    S.tm = m.tm || S.tm.replace(/\/[1-3]?[A-Z]{2,3}\/\d+\.json/, '/' + m.b + '/' + m.c + '.json');
    S.t = +d.time || 0;
    S.verse = 1;
    S.playing = d.state !== 'paused';
    return true;
  }
  // Keep listening: the next chapters' recordings, queued in the app so it reads on with the screen locked (the Bible
  // queues them as Listen starts; this tops the queue up to 3 ahead as each chapter begins)
  var busy = false;
  function topUp() {
    if (!N || !S || !S.keep || busy || !a.session || typeof N.append !== 'function') return;
    busy = true;
    N.state()
      .then(function (d) {
        if (!d || d.session !== a.session || !d.items || !d.items.length) return;
        var need = 3 - ((+d.count || d.items.length) - (+d.index || 0) - 1),
          last = itemChapter(d.items[d.items.length - 1]),
          out = [];
        if (need <= 0 || !last || (last.tr && last.tr !== S.tr)) return;
        var s = { b: last.b, c: +last.c, vid: S.vid, tr: S.tr, reader: S.reader };
        var more = function () {
          if (out.length >= need) return out;
          return nextChapter(s).then(function (n) {
            if (!n) return out;
            var meta = { b: n.b, c: n.c, tr: S.tr, reader: S.reader, tm: n.tm };
            out.push({
              url: n.src,
              title: label(n),
              subtitle: (S.credit || 'Read by a Dad') + ' · ' + S.tr,
              artwork: new URL('/bible/icons/icon-512.png', location.href).href,
              startAt: 0,
              meta: meta,
              data: meta,
            });
            s.b = n.b;
            s.c = n.c;
            return more();
          });
        };
        return Promise.resolve(more()).then(function (items) {
          if (items.length && S) return N.append({ items: items });
        });
      })
      .then(
        function () {
          busy = false;
        },
        function () {
          busy = false;
        }
      );
  }
  // back in front: the app's events of the time asleep come in, and 'ended' follows the chapter it is on
  document.addEventListener('visibilitychange', function () {
    if (N && S && document.visibilityState === 'visible') N.state().catch(function () {});
  });
  function begin() {
    if (!N || typeof N.state !== 'function') return start();
    // what the app plays now may be chapters on from what the page before kept
    N.state().then(
      function (d) {
        if (follow(d)) save(S);
        start();
      },
      function () {
        start();
      }
    );
  }
  function start() {
    if (!S) return;
    // what was playing goes on from the second it was at; what was paused waits for Play
    load(+S.t || 0);
    draw();
    if (S.playing !== false) play();
    // the microphone arrives a moment after the page (assets/voice.js): make room for it
    setTimeout(place, 600);
    setTimeout(place, 2000);
  }
  if (document.body) begin();
  else document.addEventListener('DOMContentLoaded', begin);
})();
