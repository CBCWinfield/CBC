/* Listen to a few verses, read by Anthony (the KJV recordings on R2), on any page of heartturnglobal.org and
   heartturnkids.org: a verse page, a Bible lesson, a day of a study.
   A button  <button type="button" data-va="PHP 4:6-7;1PE 5:7">Listen</button>  plays those verses in order and
   lights up each verse while it plays (elements with data-va-v="PHP.4.6"). A button stays hidden until every chapter
   it needs has been recorded (with data-va-any, once any of them has: the others are skipped). Several buttons on a page share one player; one plays at a time.
   The list of recorded chapters and each chapter's verse times come through the accounts server (R2 itself may not
   let other sites read them); the recordings themselves play straight from R2.
   kids/verse-audio.js is a copy of this file, made by _build/seo_pages.js. */
(function () {
  'use strict';
  if (window.HTGVerseAudio) return;
  var API = String(window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/+$/, ''),
    CDN = 'https://pub-44f5f60797514485b227d3c7125fd029.r2.dev',
    V = 2, // as the Bible app (06-chapter.js AUDIO_V): a newer reading of a chapter replaces the old one
    LABEL = 'Listen, read by a Dad';
  var css =
    '[data-va]{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:8px 16px;border-radius:999px;border:1.5px solid currentColor;background:transparent;color:inherit;font:600 15px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer}' +
    '[data-va][hidden]{display:none}' +
    '[data-va] svg{width:16px;height:16px}' +
    '[data-va][aria-pressed="true"]{background:#0f1b2d;color:#fff;border-color:#0f1b2d}' +
    '.va-on{background:rgba(245,184,61,.28);border-radius:6px;transition:background .2s}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
  var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    ICON_PAUSE =
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
  function getJson(url, ms) {
    var c = window.AbortController ? new AbortController() : null,
      t =
        c &&
        setTimeout(function () {
          c.abort();
        }, ms || 8000);
    return fetch(url, { cache: 'no-cache', credentials: 'omit', signal: c && c.signal })
      .then(function (r) {
        if (t) clearTimeout(t);
        return r.ok ? r.json() : Promise.reject(r.status);
      })
      .catch(function (e) {
        if (t) clearTimeout(t);
        throw e;
      });
  }
  // which chapters Anthony has read: { JHN: [1, 2, …] } and where they are
  var IX = null;
  function index() {
    if (!IX)
      IX = getJson(API + '/bible/audio-index', 12000)
        .catch(function () {
          return getJson('/bible/audio/r2-index.json'); // the copy on heartturnglobal.org itself
        })
        .then(function (j) {
          var r = j && j.eng_kjv && j.eng_kjv.anthony;
          return r ? { dir: r.dir || 'kjv/anthony', ch: r.chapters || {} } : { dir: 'kjv/anthony', ch: {} };
        })
        .catch(function () {
          return { dir: 'kjv/anthony', ch: {} };
        });
    return IX;
  }
  var TIMES = {};
  function times(dir, b, c) {
    var k = b + '.' + c;
    if (!TIMES[k])
      TIMES[k] = getJson(API + '/bible/audio-timings/' + dir + '/' + b + '/' + c).then(function (j) {
        return (j && j.verses) || [];
      });
    TIMES[k].catch(function () {
      delete TIMES[k];
    });
    return TIMES[k];
  }
  // "PHP 4:6-7;ROM 7:24-8:2;PSA 23" → [{ b, c, v1, v2 }] (v2 0 = to the end of the chapter; one chapter each)
  function parse(s) {
    var out = [];
    String(s || '')
      .split(/\s*;\s*/)
      .forEach(function (p) {
        var m = /^([1-3A-Z]{3})\s+(\d+)(?::(\d+)(?:-(?:(\d+):)?(\d+))?)?$/.exec(p.trim());
        if (!m) return;
        var b = m[1],
          c = +m[2],
          v1 = m[3] ? +m[3] : 1,
          c2 = m[4] ? +m[4] : c,
          v2 = m[5] ? +m[5] : m[3] ? v1 : 0;
        if (c2 > c) {
          out.push({ b: b, c: c, v1: v1, v2: 0 });
          for (var x = c + 1; x < c2; x++) out.push({ b: b, c: x, v1: 1, v2: 0 });
          out.push({ b: b, c: c2, v1: 1, v2: v2 });
        } else out.push({ b: b, c: c, v1: v1, v2: v2 });
      });
    return out;
  }
  function has(ix, g) {
    return (ix.ch[g.b] || []).indexOf(g.c) >= 0;
  }
  function recorded(ix, segs, any) {
    return (
      segs.length &&
      (any
        ? segs.some(function (g) {
            return has(ix, g);
          })
        : segs.every(function (g) {
            return has(ix, g);
          }))
    );
  }
  var audio = null,
    P = null; // what is playing: { btn, segs, i, list, tok, paused }
  function mark(b, c, v) {
    var on = document.querySelectorAll('.va-on');
    for (var i = 0; i < on.length; i++) on[i].classList.remove('va-on');
    if (!b) return;
    var els = document.querySelectorAll('[data-va-v="' + b + '.' + c + '.' + v + '"]');
    for (var j = 0; j < els.length; j++) els[j].classList.add('va-on');
  }
  function label(btn, state) {
    if (!btn) return;
    btn.setAttribute('aria-pressed', state === 'idle' ? 'false' : 'true');
    btn.innerHTML =
      (state === 'playing' ? ICON_PAUSE : ICON_PLAY) +
      '<span>' +
      (state === 'playing' ? 'Pause' : state === 'paused' ? 'Play' : btn.getAttribute('data-va-label') || LABEL) +
      '</span>';
  }
  function stop() {
    if (audio) audio.pause();
    if (P) label(P.btn, 'idle');
    P = null;
    mark();
  }
  function playSeg(p) {
    if (P !== p) return;
    if (p.i >= p.segs.length) {
      var done = p.done;
      stop();
      if (done) done(true);
      return;
    }
    var g = p.segs[p.i];
    index()
      .then(function (ix) {
        if (!has(ix, g)) return { ix: ix, vs: [] }; // not recorded yet: on to the next
        return times(ix.dir, g.b, g.c).then(function (vs) {
          return { ix: ix, vs: vs };
        });
      })
      .then(function (x) {
        if (P !== p) return;
        var vs = x.vs.filter(function (t) {
          return t.v >= g.v1 && (!g.v2 || t.v <= g.v2);
        });
        if (!vs.length) {
          p.i++;
          playSeg(p);
          return;
        }
        p.list = vs;
        var src = CDN + '/' + x.ix.dir + '/' + g.b + '/' + g.c + '.mp3?v=' + V,
          go = function () {
            if (P !== p) return;
            audio.currentTime = vs[0].start;
            audio.play().catch(function () {
              var done = p.done;
              stop();
              if (done) done(false);
            });
          };
        if (audio.getAttribute('data-src') !== src) {
          audio.setAttribute('data-src', src);
          audio.src = src;
          audio.addEventListener('loadedmetadata', go, { once: true });
          audio.load();
        } else go();
      })
      .catch(function () {
        if (P !== p) return;
        var done = p.done;
        stop();
        if (done) done(false);
      });
  }
  function tick() {
    if (!P || !P.list || P.paused) return;
    var t = audio.currentTime,
      last = P.list[P.list.length - 1],
      g = P.segs[P.i];
    if (t >= last.end - 0.02) {
      audio.pause();
      P.i++;
      P.list = null;
      playSeg(P);
      return;
    }
    for (var i = P.list.length - 1; i >= 0; i--)
      if (t >= P.list[i].start - 0.05) {
        if (P.cur !== P.list[i].v) {
          P.cur = P.list[i].v;
          mark(g.b, g.c, P.cur);
        }
        break;
      }
  }
  function ensureAudio() {
    if (audio) return;
    audio = new Audio();
    audio.preload = 'auto';
    audio.addEventListener('timeupdate', tick);
    audio.addEventListener('ended', function () {
      if (!P) return;
      P.i++;
      P.list = null;
      playSeg(P);
    });
    audio.addEventListener('error', function () {
      var done = P && P.done;
      if (P) stop();
      if (done) done(false);
    });
  }
  function toggle(btn) {
    ensureAudio();
    if (P && P.btn === btn) {
      if (P.paused) {
        P.paused = false;
        audio.play().catch(function () {});
        label(btn, 'playing');
      } else {
        P.paused = true;
        audio.pause();
        label(btn, 'paused');
      }
      return;
    }
    stop();
    try {
      document.dispatchEvent(new CustomEvent('htg-va-play')); // the Bible app stops its own reading
    } catch (e) {
      /* fine */
    }
    P = { btn: btn, segs: parse(btn.getAttribute('data-va')), i: 0, list: null, paused: false };
    label(btn, 'playing');
    playSeg(P);
  }
  // show the buttons whose chapters are all recorded (now and for buttons added later, as the Bible app draws them)
  function scan(root) {
    var bs = (root || document).querySelectorAll('[data-va]:not([data-va-ok])');
    if (!bs.length) return;
    index().then(function (ix) {
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i];
        b.setAttribute('data-va-ok', '1');
        if (!b.getAttribute('data-va-label')) b.setAttribute('data-va-label', b.textContent.trim() || LABEL);
        b.hidden = !recorded(ix, parse(b.getAttribute('data-va')), b.hasAttribute('data-va-any'));
        if (!b.hidden) label(b, P && P.btn === b ? (P.paused ? 'paused' : 'playing') : 'idle');
      }
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-va]');
    if (!b) return;
    e.preventDefault();
    toggle(b);
  });
  document.addEventListener('htg-bible-listen', stop); // the Bible app started its own reading
  // a phone lets a page play sound only after a tap: the first tap readies the player, so a reading that starts on
  // its own later (a lesson's story, verse by verse) can be heard
  var unlocked = false;
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    ensureAudio();
    if (P || audio.getAttribute('data-src')) return;
    try {
      audio.muted = true;
      audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
      var pr = audio.play();
      var off = function () {
        audio.pause();
        audio.muted = false;
        audio.removeAttribute('src');
      };
      if (pr && pr.then) pr.then(off, off);
      else off();
    } catch (e) {
      audio.muted = false;
    }
  }
  document.addEventListener('pointerdown', unlock, { capture: true, once: true });
  document.addEventListener('touchend', unlock, { capture: true, once: true });
  var scanT = 0;
  if (window.MutationObserver)
    new MutationObserver(function () {
      if (!scanT)
        scanT = setTimeout(function () {
          scanT = 0;
          scan();
        }, 250);
    }).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', function () {
      scan();
    });
  else scan();
  // for other scripts (Heart Turn Kids' read aloud): play "MRK 4:37-39" read by Anthony, then done(true); done(false)
  // at once when it isn't recorded (or can't play), so they can read it another way
  function play(code, done) {
    var segs = parse(code);
    return index().then(function (ix) {
      if (!recorded(ix, segs)) {
        if (done) done(false);
        return false;
      }
      ensureAudio();
      stop();
      P = { btn: null, segs: segs, i: 0, list: null, paused: false, done: done };
      playSeg(P);
      return true;
    });
  }
  function pause() {
    if (P && audio && !P.paused) {
      P.paused = true;
      audio.pause();
    }
  }
  function resume() {
    if (P && audio && P.paused) {
      P.paused = false;
      audio.play().catch(function () {});
    }
  }
  function playing() {
    return !!(P && !P.paused);
  }
  window.HTGVerseAudio = {
    parse: parse,
    stop: stop,
    scan: scan,
    play: play,
    pause: pause,
    resume: resume,
    playing: playing,
    ready: function () {
      return index();
    },
  };
})();
