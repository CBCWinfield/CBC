/* Heart Turn Kids: the Bible button. On every page a round Bible button opens God's Word (heartturnglobal.org/bible/,
   in its kids look) in a sheet: on a phone it slides up nearly full screen, on a wide screen it is a panel at the right
   with the page still usable beside it. The sheet minimizes to a slim bar that shows the chapter ("John 3"), and closes.
   The Bible loads only the first time it is opened, and the chapter is remembered from page to page.
   Any element with data-bible-open="John 3:16" opens the Bible at that passage; so does HTKBible.open('John 3:16'). */
(function () {
  'use strict';
  if (window.HTKBible || !document.body) return;
  // data-look="pop" on the script tag: Heart Turn Global's own pages (the journeys map) get the Bible in its own colors
  var POP = !!(document.currentScript && document.currentScript.getAttribute('data-look') === 'pop');
  var SRC = POP ? location.origin + '/bible/?look=pop' : 'https://heartturnglobal.org/bible/?look=kids',
    ORIGIN = POP ? location.origin : 'https://heartturnglobal.org',
    KEY = POP ? 'htg.biblepop' : 'htk.bible',
    WIDE = window.matchMedia('(min-width: 900px)'),
    CALM = window.matchMedia('(prefers-reduced-motion: reduce)');
  var here = document.currentScript && document.currentScript.src;
  var mem = {};
  try {
    mem = JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {
    mem = {};
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(mem));
    } catch (e) {
      /* private browsing: remembered for this page only */
    }
  }

  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = here ? new URL('bible-pop.css?v=5', here).href : '/bible-pop.css?v=5';
  document.head.appendChild(css);

  var BOOK =
    '<svg class="hb-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5C4.7 20 4 19.3 4 18.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/><path d="M7 8h2M15 8h2"/></svg>';
  var DOWN =
    '<svg class="hb-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>';
  var UP =
    '<svg class="hb-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 15l6-6 6 6"/></svg>';
  var X =
    '<svg class="hb-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  var root = document.createElement('div');
  root.className = 'hb';
  root.setAttribute('data-state', 'closed');
  root.innerHTML =
    '<button type="button" class="hb-fab" aria-controls="hbSheet" aria-expanded="false" aria-label="Open the Bible">' +
    BOOK +
    '<span class="hb-fab-t">Bible</span></button>' +
    '<div class="hb-scrim" data-hb="min"></div>' +
    '<section class="hb-sheet" id="hbSheet" role="dialog" aria-labelledby="hbTitle">' +
    '<span class="hb-trap" tabindex="-1" data-trap="start"></span>' +
    '<header class="hb-head"><button type="button" class="hb-grab" data-hb="min" tabindex="-1" aria-label="Minimize the Bible"><i></i></button>' +
    '<h2 class="hb-title" id="hbTitle">' +
    BOOK +
    '<span>Bible</span><span class="hb-ref" data-hb-ref></span></h2>' +
    '<button type="button" class="hb-btn" data-hb="min" aria-label="Minimize the Bible" title="Minimize">' +
    DOWN +
    '</button><button type="button" class="hb-btn" data-hb="close" aria-label="Close the Bible" title="Close">' +
    X +
    '</button></header>' +
    '<div class="hb-body"><p class="hb-wait">Opening the Bible…</p></div>' +
    '<span class="hb-trap" tabindex="-1" data-trap="end"></span></section>' +
    '<div class="hb-bar"><button type="button" class="hb-bar-open" data-hb="open" aria-controls="hbSheet" aria-expanded="false">' +
    BOOK +
    '<span class="hb-ref" data-hb-ref></span>' +
    UP +
    '</button><button type="button" class="hb-btn hb-bar-x" data-hb="close" aria-label="Close the Bible" title="Close">' +
    X +
    '</button></div>';
  document.body.appendChild(root);

  var $ = function (s) {
    return root.querySelector(s);
  };
  var sheet = $('.hb-sheet'),
    body = $('.hb-body'),
    fab = $('.hb-fab'),
    barOpen = $('.hb-bar-open'),
    frame = null,
    ready = false,
    queued = null,
    state = 'closed';

  function label() {
    var l = mem.label || '';
    root.querySelectorAll('[data-hb-ref]').forEach(function (el) {
      el.textContent = l;
    });
    barOpen.setAttribute('aria-label', 'Show the Bible' + (l ? ', ' + l : ''));
  }
  label();

  function load(ref) {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.className = 'hb-frame';
    frame.title = 'The Bible';
    frame.setAttribute('allow', 'clipboard-write; web-share; fullscreen; autoplay');
    // the passage is sent once the Bible says it is ready: its own reader understands every way a passage is written
    // the page's language goes with it: the Bible opens in that language's version, with its book names
    // (heartturnkids.org keeps its own language cookie, which heartturnglobal.org can't read)
    var lang = '';
    try {
      lang = window.HTGLang && HTGLang.current ? HTGLang.current() : '';
      if (!lang)
        lang = decodeURIComponent(
          (document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/) || [])[1] || ''
        ).replace(/^iw$/, 'he');
    } catch (e) {
      lang = '';
    }
    frame.src = SRC + (lang && lang !== 'en' ? '&lang=' + encodeURIComponent(lang) : '') + (mem.hash || '#bible');
    if (ref) queued = ref;
    frame.addEventListener('load', function () {
      // the Bible says it is ready itself; this is the fallback when its message never comes
      setTimeout(function () {
        if (!ready) shown();
      }, 1500);
    });
    body.appendChild(frame);
  }
  function shown() {
    ready = true;
    root.classList.add('hb-ready');
    if (queued) go(queued);
    queued = null;
  }
  function go(ref) {
    if (!ready) {
      queued = ref;
      return;
    }
    try {
      frame.contentWindow.postMessage({ htkBible: 'go', ref: ref }, ORIGIN);
    } catch (e) {
      /* the Bible page is gone: nothing to tell */
    }
  }

  function set(next, o) {
    o = o || {};
    var was = state,
      wide = WIDE.matches;
    state = next;
    root.setAttribute('data-state', next);
    root.classList.toggle('hb-wide', wide);
    var open = next === 'open';
    sheet.setAttribute('aria-modal', open && !wide ? 'true' : 'false');
    root.querySelectorAll('.hb-trap').forEach(function (t) {
      t.tabIndex = open && !wide ? 0 : -1;
    });
    sheet.setAttribute('aria-hidden', open ? 'false' : 'true');
    fab.setAttribute('aria-expanded', open ? 'true' : 'false');
    barOpen.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.documentElement.classList.toggle('hb-lock', open && !wide);
    document.documentElement.classList.toggle('hb-side', open && wide);
    sheet.style.transform = '';
    floatSync();
    if (open) load(o.ref);
    mem.state = next;
    save();
    if (o.quiet) return;
    var inside = root.contains(document.activeElement) || document.activeElement === frame;
    if (open && was !== 'open') {
      setTimeout(
        function () {
          var b = sheet.querySelector('.hb-btn');
          if (b) b.focus();
        },
        CALM.matches ? 0 : 60
      );
    } else if (next === 'min' && inside) barOpen.focus();
    else if (next === 'closed' && inside) fab.focus();
  }
  // The lesson on screen (the app's lesson card or a lesson page marks its passage with data-bible-lesson). The first
  // time the Bible is opened on a lesson it goes straight to that lesson's passage; after that it stays wherever the
  // teacher took it, until they move to another lesson (or come back to this one on another day).
  function lessonRef() {
    var all = document.querySelectorAll('[data-bible-lesson]');
    for (var i = 0; i < all.length; i++)
      if (all[i].offsetParent !== null) return all[i].getAttribute('data-bible-lesson');
    return '';
  }
  function fresh(ref) {
    return ref && (ref !== mem.ctx || Date.now() - (mem.ctxAt || 0) > 6 * 3600e3);
  }
  function seen(ref) {
    mem.ctx = ref;
    mem.ctxAt = Date.now();
    save();
  }
  function open(ref, quiet) {
    var lesson = lessonRef();
    if (!ref && fresh(lesson)) ref = lesson;
    if (ref && ref === lesson) seen(lesson);
    if (ref) {
      mem.label = String(ref).replace(/:.*$/, '');
      label();
      if (frame) go(ref);
    }
    set('open', { ref: ref, quiet: quiet });
  }

  root.addEventListener('click', function (e) {
    var t = e.target.closest('[data-hb], .hb-fab');
    if (!t || t.dataset.dragged) return;
    var what = t.classList.contains('hb-fab') ? 'open' : t.getAttribute('data-hb');
    if (what === 'open') open();
    else if (what === 'min') set('min');
    else if (what === 'close') set('closed');
  });
  // links and buttons anywhere on the page: data-bible-open="John 3:16"
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-bible-open]');
    if (!t) return;
    e.preventDefault();
    open(t.getAttribute('data-bible-open') || '');
  });
  // the phone sheet: Tab stays inside it
  root.addEventListener('focusin', function (e) {
    var t = e.target.getAttribute && e.target.getAttribute('data-trap');
    if (!t) return;
    var f = t === 'start' ? frame : sheet.querySelector('.hb-btn');
    (f || sheet.querySelector('.hb-btn')).focus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || state === 'closed') return;
    if (state === 'open') set('min');
    else if (root.contains(document.activeElement)) set('closed');
    else return;
    e.preventDefault();
  });
  window.addEventListener('message', function (e) {
    if (!frame || e.source !== frame.contentWindow || e.origin !== ORIGIN) return;
    var d = e.data;
    if (!d || typeof d.htkBible !== 'string') return;
    if (d.label && typeof d.label === 'string' && d.label.length < 60) {
      mem.label = d.label;
      if (typeof d.hash === 'string' && /^#\/[\w-]+\/[1-3]?[A-Z]{2,3}\/\d+$/.test(d.hash)) mem.hash = d.hash;
      save();
      label();
    }
    if (d.htkBible === 'ready' && !ready) shown();
    if (d.htkBible === 'esc' && state === 'open') set('min');
  });
  WIDE.addEventListener('change', function () {
    if (state !== 'closed') set(state, { quiet: true });
  });

  // swipe the handle down to minimize
  var drag = null,
    head = $('.hb-head');
  head.addEventListener('pointerdown', function (e) {
    if (WIDE.matches || state !== 'open' || e.button > 0 || e.target.closest('.hb-btn')) return;
    drag = { y: e.clientY, dy: 0, id: e.pointerId, t: e.target.closest('.hb-grab') };
    try {
      head.setPointerCapture(e.pointerId); // the finger keeps the sheet even over the Bible's frame
    } catch (er) {
      /* an old browser: the drag ends at the frame */
    }
    sheet.classList.add('hb-dragging');
  });
  head.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dy = Math.max(0, e.clientY - drag.y);
    sheet.style.transform = 'translateY(' + drag.dy + 'px)';
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    sheet.classList.remove('hb-dragging');
    sheet.style.transform = '';
    if (d.dy > 8 && d.t) {
      // a drag, not a tap: the handle's click that follows is not a second minimize
      d.t.dataset.dragged = '1';
      setTimeout(function () {
        delete d.t.dataset.dragged;
      }, 50);
    }
    if (d.dy > Math.min(120, window.innerHeight * 0.18)) set('min');
  }
  head.addEventListener('pointerup', endDrag);
  head.addEventListener('pointercancel', endDrag);
  head.addEventListener('lostpointercapture', endDrag);

  // wide screens: a window that moves from the grip in its top bar and resizes from any corner or edge
  // (kids/float-win.js: a grey box shows where it will go); it starts at the right, the whole height
  var FW = null;
  function floatSync() {
    if (FW) FW.on(WIDE.matches && state === 'open');
  }
  function floatSet() {
    var mv = document.createElement('button');
    mv.type = 'button';
    mv.className = 'hb-move';
    mv.title = 'Drag to move the Bible anywhere (tap to move it to the other side)';
    mv.setAttribute('aria-label', 'Move the Bible to the other side');
    mv.innerHTML = '<i aria-hidden="true"></i>';
    head.insertBefore(mv, head.firstChild);
    FW = window.HTGFloat.make({
      el: sheet,
      grip: mv,
      key: KEY + '.win',
      min: { w: 280, h: 220 },
      z: 2147482000,
      bounds: function () {
        return { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
      },
      def: function (b) {
        var w = mem.w >= 320 && mem.w <= 1100 ? mem.w : Math.round(Math.min(460, Math.max(400, b.w * 0.34)));
        return { x: mem.side === 'left' ? 0 : b.w - w, y: 0, w: w, h: mem.h >= 300 ? Math.min(mem.h, b.h) : b.h };
      },
      // beside the page when it's at a side, the whole height (the page makes room for it there)
      onPlace: function (r) {
        var vw = window.innerWidth,
          vh = window.innerHeight,
          full = r.y <= 1 && r.h >= vh - 2,
          left = full && r.x <= 1,
          right = full && r.x + r.w >= vw - 1;
        root.classList.toggle('hb-free', !left && !right);
        root.classList.toggle('hb-left', left);
        document.documentElement.classList.toggle('hb-left', left);
        document.documentElement.classList.toggle('hb-side', state === 'open' && WIDE.matches && (left || right));
        [root, document.documentElement].forEach(function (el) {
          el.style.setProperty('--hb-w', r.w + 'px');
        });
      },
    });
    mv.addEventListener('click', function () {
      if (mv.dataset.dragged || !FW.rect()) return;
      FW.mirror();
    });
    floatSync();
  }
  if (window.HTGFloat) floatSet();
  else {
    var fs = document.createElement('script');
    fs.src = here ? new URL('float-win.js?v=4', here).href : '/kids/float-win.js?v=3';
    fs.onload = function () {
      if (window.HTGFloat) floatSet();
    };
    document.head.appendChild(fs);
  }
  WIDE.addEventListener &&
    WIDE.addEventListener('change', function () {
      root.classList.toggle('hb-wide', WIDE.matches);
      floatSync();
    });

  window.HTKBible = {
    open: open,
    minimize: function () {
      if (state === 'open') set('min');
    },
    close: function () {
      set('closed');
    },
    state: function () {
      return state;
    },
  };
  // from page to page: a minimized Bible stays a bar; an open one stays open beside the page on a wide screen, and
  // follows the teacher to a new lesson
  if (mem.state === 'min' || mem.state === 'open') {
    if (mem.state === 'open' && WIDE.matches) set('open', { quiet: true });
    else set('min', { quiet: true });
  }
  // inside the lessons app the lesson changes without a new page: an open Bible follows along
  function follow() {
    setTimeout(function () {
      var l = lessonRef();
      if (state === 'open' && fresh(l)) open(l, true);
    }, 500);
  }
  follow();
  window.addEventListener('hashchange', follow);
})();
