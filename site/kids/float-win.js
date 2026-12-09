/* Floating windows on wide screens: the Bible pop-up (kids/bible-pop.js) and the Interactive Bible's stop panel
   (bible-maps/maps.js). Each moves from its grip and resizes from any corner or edge. While dragging, a grey box shows
   where it will go and how big it will be, and the window goes there when the mouse is let go (nothing inside
   jumps around on the way). Two windows on one page keep out of each other's way: the one just placed stays, and the
   other moves beside it, narrower if it has to, so both stay in view. Kept for next time (localStorage).
   window.HTGFloat.make({ el, grip, key, min: { w, h }, bounds(): {x,y,w,h}, def(bounds): {x,y,w,h}, z,
   onPlace(rect) }) returns { on(true|false), place(rect, save), rect(), front(), mirror() }. HTGFloat.rects() lists
   the windows open now; window 'htgfloat' fires whenever one moves. */
(function () {
  'use strict';
  if (window.HTGFloat) return;
  var wins = [],
    top = 0,
    st = document.createElement('style');
  st.textContent =
    '.htg-ff{position:fixed;pointer-events:none;margin:0;padding:0;border:0}' +
    '.htg-ff[hidden]{display:none}' +
    '.htg-fh{position:absolute;pointer-events:auto;touch-action:none}' +
    '.htg-fh-n,.htg-fh-s{left:22px;right:22px;height:14px;cursor:ns-resize}' +
    '.htg-fh-n{top:-7px}.htg-fh-s{bottom:-7px}' +
    '.htg-fh-e,.htg-fh-w{top:22px;bottom:22px;width:14px;cursor:ew-resize}' +
    '.htg-fh-e{right:-7px}.htg-fh-w{left:-7px}' +
    '.htg-fh-n:hover,.htg-fh-s:hover,.htg-fh-e:hover,.htg-fh-w:hover{background:rgba(91,194,247,.35);border-radius:7px}' +
    '.htg-fh-ne,.htg-fh-nw,.htg-fh-se,.htg-fh-sw{width:30px;height:30px}' +
    '.htg-fh-nw{left:-8px;top:-8px;cursor:nwse-resize}.htg-fh-se{right:-8px;bottom:-8px;cursor:nwse-resize}' +
    '.htg-fh-ne{right:-8px;top:-8px;cursor:nesw-resize}.htg-fh-sw{left:-8px;bottom:-8px;cursor:nesw-resize}' +
    // the corners always show a small grip, so it's plain the window can be resized from any of them
    '.htg-fh-se::after,.htg-fh-sw::after,.htg-fh-ne::after,.htg-fh-nw::after{content:"";position:absolute;width:11px;height:11px;' +
    'border:3px solid rgba(91,194,247,.95);border-radius:3px;opacity:.7;transition:opacity .15s,transform .15s;' +
    'filter:drop-shadow(0 0 1.5px rgba(255,255,255,.9))}' +
    '.htg-fh:hover::after,.htg-fh:focus-visible::after{opacity:1;transform:scale(1.25)}' +
    '.htg-fh-se::after{right:11px;bottom:11px;border-left:0;border-top:0}' +
    '.htg-fh-sw::after{left:11px;bottom:11px;border-right:0;border-top:0}' +
    '.htg-fh-ne::after{right:11px;top:11px;border-left:0;border-bottom:0}' +
    '.htg-fh-nw::after{left:11px;top:11px;border-right:0;border-bottom:0}' +
    '.htg-ghost{position:fixed;z-index:2147483000;pointer-events:none;box-sizing:border-box;border-radius:16px;' +
    'background:rgba(100,116,139,.2);border:2px dashed rgba(71,85,105,.75);box-shadow:0 0 0 1px rgba(255,255,255,.5) inset}' +
    'html.htg-fdrag iframe{pointer-events:none!important}' +
    'html.htg-fdrag,html.htg-fdrag *{user-select:none!important;-webkit-user-select:none!important}';
  document.head.appendChild(st);
  // the space kept between two windows side by side: wider than the two edge grips (7px each way) and the corner grips
  var GAP = 24;
  var ghost = document.createElement('div');
  ghost.className = 'htg-ghost';
  ghost.hidden = true;
  function clamp(r, b, min) {
    var w = Math.round(Math.max(Math.min(min.w, b.w), Math.min(r.w, b.w))),
      h = Math.round(Math.max(Math.min(min.h, b.h), Math.min(r.h, b.h)));
    return {
      x: Math.round(Math.min(Math.max(r.x, b.x), b.x + b.w - w)),
      y: Math.round(Math.min(Math.max(r.y, b.y), b.y + b.h - h)),
      w: w,
      h: h,
    };
  }
  function overlap(a, b) {
    var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x),
      h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 8 && h > 8 ? w * h : 0;
  }
  function changed() {
    try {
      window.dispatchEvent(new CustomEvent('htgfloat'));
    } catch (e) {
      /* very old browser */
    }
  }
  // the other open windows move beside this one, narrower if they must, so both stay in view
  function avoid(w) {
    wins.forEach(function (x) {
      if (x === w || !x.active || !x.r || !overlap(w.r, x.r)) return;
      var b = x.o.bounds(),
        left = w.r.x - b.x - GAP,
        right = b.x + b.w - (w.r.x + w.r.w) - GAP,
        toLeft = left >= right,
        room = Math.max(left, right),
        nw = Math.min(x.r.w, room);
      if (nw < Math.min(x.o.min.w, b.w)) return; // no room beside it: it stays behind the one just placed
      x.place({ x: toLeft ? w.r.x - GAP - nw : w.r.x + w.r.w + GAP, y: x.r.y, w: nw, h: x.r.h }, true, true);
    });
  }
  function make(o) {
    o.min = o.min || { w: 320, h: 260 };
    var w = { o: o, r: null, active: false, z: 0 },
      frame = document.createElement('div');
    frame.className = 'htg-ff';
    frame.hidden = true;
    ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].forEach(function (d) {
      var h = document.createElement('span');
      h.className = 'htg-fh htg-fh-' + d;
      h.setAttribute('data-dir', d);
      if (d.length === 2) {
        h.tabIndex = 0;
        h.setAttribute('role', 'separator');
        h.setAttribute('aria-label', 'Resize (arrow keys)');
        h.title = 'Drag to resize';
      }
      frame.appendChild(h);
    });
    document.body.appendChild(frame);
    if (!ghost.parentNode) document.body.appendChild(ghost);
    function saved() {
      try {
        var s = JSON.parse(localStorage.getItem(o.key) || 'null');
        if (s && s.w > 0 && s.h > 0) {
          var b = o.bounds();
          return { x: b.x + s.x, y: b.y + s.y, w: s.w, h: s.h };
        }
      } catch (e) {
        /* none kept */
      }
      return null;
    }
    function keep() {
      var b = o.bounds();
      try {
        localStorage.setItem(o.key, JSON.stringify({ x: w.r.x - b.x, y: w.r.y - b.y, w: w.r.w, h: w.r.h }));
      } catch (e) {
        /* private browsing */
      }
    }
    function show() {
      var r = w.r,
        s = o.el.style;
      s.position = 'fixed';
      s.left = r.x + 'px';
      s.top = r.y + 'px';
      s.width = r.w + 'px';
      s.height = r.h + 'px';
      s.right = 'auto';
      s.bottom = 'auto';
      s.maxHeight = 'none';
      s.maxWidth = 'none';
      s.margin = '0';
      var zi = (o.z || 1000) + w.z;
      s.zIndex = zi;
      frame.style.cssText =
        'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;z-index:' + (zi + 1);
      frame.hidden = false;
    }
    function hide() {
      [
        'position',
        'left',
        'top',
        'width',
        'height',
        'right',
        'bottom',
        'maxHeight',
        'maxWidth',
        'margin',
        'zIndex',
      ].forEach(function (k) {
        o.el.style[k] = '';
      });
      frame.hidden = true;
    }
    w.place = function (r, save, quiet) {
      w.r = clamp(r, o.bounds(), o.min);
      if (w.active) show();
      if (save) keep();
      if (o.onPlace) o.onPlace(w.r);
      if (!quiet) avoid(w);
      changed();
    };
    w.on = function (yes) {
      if (yes === w.active) {
        if (yes) w.place(w.r || saved() || o.def(o.bounds()), false, true);
        return;
      }
      w.active = !!yes;
      if (yes) {
        w.front();
        w.place(saved() || o.def(o.bounds()), false);
      } else {
        hide();
        changed();
      }
    };
    w.rect = function () {
      return w.active ? w.r : null;
    };
    w.front = function () {
      w.z = ++top;
      if (w.active && w.r) show();
    };
    // to the other side, the same size ("move" tapped instead of dragged)
    w.mirror = function () {
      var b = o.bounds();
      w.place({ x: b.x + (b.x + b.w - (w.r.x + w.r.w)), y: w.r.y, w: w.r.w, h: w.r.h }, true);
    };
    // dragging: the grey box follows; the window goes there on release
    var d = null;
    function start(kind, e, dir) {
      if (!w.active || e.button > 0) return;
      d = {
        kind: kind,
        dir: dir || '',
        x: e.clientX,
        y: e.clientY,
        r: w.r,
        g: w.r,
        id: e.pointerId,
        moved: false,
        el: e.currentTarget,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (er) {
        /* old browser */
      }
      document.documentElement.classList.add('htg-fdrag');
      window.addEventListener('pointermove', moveTo, true);
      window.addEventListener('pointerup', end, true);
      window.addEventListener('pointercancel', end, true);
      window.addEventListener('blur', end, true);
      w.front();
      e.preventDefault();
      e.stopPropagation();
    }
    function moveTo(e) {
      if (!d || e.pointerId !== d.id) return;
      // the button was let go somewhere the release never reached us: finish there
      if (e.pointerType === 'mouse' && e.buttons === 0) return end(e);
      var dx = e.clientX - d.x,
        dy = e.clientY - d.y,
        r = d.r,
        g;
      if (!d.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      d.moved = true;
      if (d.kind === 'move') g = { x: r.x + dx, y: r.y + dy, w: r.w, h: r.h };
      else {
        var x1 = r.x,
          y1 = r.y,
          x2 = r.x + r.w,
          y2 = r.y + r.h,
          mw = o.min.w,
          mh = o.min.h;
        if (/w/.test(d.dir)) x1 = Math.min(x2 - mw, r.x + dx);
        if (/e/.test(d.dir)) x2 = Math.max(x1 + mw, x2 + dx);
        if (/n/.test(d.dir)) y1 = Math.min(y2 - mh, r.y + dy);
        if (/s/.test(d.dir)) y2 = Math.max(y1 + mh, y2 + dy);
        var b = o.bounds();
        x1 = Math.max(b.x, x1);
        y1 = Math.max(b.y, y1);
        x2 = Math.min(b.x + b.w, x2);
        y2 = Math.min(b.y + b.h, y2);
        g = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
      }
      d.g = clamp(g, o.bounds(), o.min);
      ghost.style.cssText = 'left:' + d.g.x + 'px;top:' + d.g.y + 'px;width:' + d.g.w + 'px;height:' + d.g.h + 'px';
      ghost.hidden = false;
    }
    function end(e) {
      if (!d || (e.type !== 'blur' && e.pointerId !== d.id)) return;
      var was = d;
      d = null;
      window.removeEventListener('pointermove', moveTo, true);
      window.removeEventListener('pointerup', end, true);
      window.removeEventListener('pointercancel', end, true);
      window.removeEventListener('blur', end, true);
      try {
        if (was.el && was.el.hasPointerCapture && was.el.hasPointerCapture(was.id))
          was.el.releasePointerCapture(was.id);
      } catch (er) {
        /* old browser */
      }
      ghost.hidden = true;
      document.documentElement.classList.remove('htg-fdrag');
      if (was.moved) {
        if (was.el) {
          was.el.dataset.dragged = '1';
          setTimeout(function () {
            delete was.el.dataset.dragged;
          }, 80);
        }
        w.place(was.g, true);
      }
    }
    [].forEach.call(frame.children, function (h) {
      var dir = h.getAttribute('data-dir');
      h.addEventListener('pointerdown', function (e) {
        start('size', e, dir);
      });
      h.addEventListener('keydown', function (e) {
        var k = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
        if (!k || !w.r) return;
        e.preventDefault();
        var r = w.r,
          n = { x: r.x, y: r.y, w: r.w, h: r.h };
        if (/e/.test(dir)) n.w += k[0];
        if (/w/.test(dir)) {
          n.x += k[0];
          n.w -= k[0];
        }
        if (/s/.test(dir)) n.h += k[1];
        if (/n/.test(dir)) {
          n.y += k[1];
          n.h -= k[1];
        }
        w.place(n, true);
      });
    });
    if (o.grip) {
      o.grip.addEventListener('pointerdown', function (e) {
        start('move', e);
      });
    }
    o.el.addEventListener(
      'pointerdown',
      function () {
        if (w.active && w.z !== top) w.front();
      },
      true
    );
    wins.push(w);
    return w;
  }
  // the window got smaller or bigger: every open window kept inside it
  var t = 0;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () {
      wins.forEach(function (w) {
        if (w.active && w.r) w.place(w.r, false, true);
      });
    }, 120);
  });
  window.HTGFloat = {
    make: make,
    rects: function () {
      return wins
        .filter(function (w) {
          return w.active && w.r;
        })
        .map(function (w) {
          return { el: w.o.el, r: w.r };
        });
    },
  };
  changed();
})();
