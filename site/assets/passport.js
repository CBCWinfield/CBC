/* The Bible passport (26 Nov 2026): one look everywhere it shows, in the Interactive Bible's passport window
   (bible-maps/maps.js) and on the page people share (assets/together.js), and the picture made from it to share
   (a 1080×1350 PNG, drawn here on a canvas, so it needs no server). window.HTGPassport = { html, card, file }.
   A passport with no stamps yet shows three example stamps, marked EXAMPLE, so people see what it becomes. */
(function () {
  'use strict';
  var INKS = ['#b3261e', '#1d4e89', '#2e6b3a', '#6b2f86', '#9a5200', '#0f5f6b'];
  var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  var MARK =
    'M246 125L246 380C246 396 236 404 222 404C205 404 160 380 120 345C60 295 6 230 6 140C6 62 62 6 128 6C194 6 242 52 246 125ZM143 135L246 135L246 172L143 172Z M285 10C352 12 396 62 396 128L396 135L285 135Z M285 172L396 172C390 240 340 300 285 345Z';
  var EXAMPLE = [
    { name: 'Jerusalem', at: Date.UTC(2026, 3, 5, 12) },
    { name: 'Bethlehem', at: Date.UTC(2026, 3, 7, 12) },
    { name: 'Sea of Galilee', at: Date.UTC(2026, 3, 9, 12) },
  ];
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function hash(s) {
    var x = 2166136261;
    for (var i = 0; i < s.length; i++) {
      x ^= s.charCodeAt(i);
      x = Math.imul(x, 16777619);
    }
    return x >>> 0;
  }
  function day(t) {
    var d = new Date(t || Date.now());
    return ('0' + d.getDate()).slice(-2) + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear();
  }
  // each place always gets the same stamp: its shape, ink and tilt come from its name
  function look(name) {
    var h = hash(String(name));
    return { shape: ['c', 'r', 'o'][h % 3], ink: INKS[(h >>> 3) % INKS.length], rot: ((h >>> 7) % 15) - 7 };
  }
  var EMBLEM =
    '<svg class="pp-emb" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="60" cy="60" r="49" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 3"/><g transform="translate(33 32) scale(.135)" fill="currentColor"><path fill-rule="evenodd" d="' +
    MARK +
    '"/></g></svg>';
  function stamp(x, k, ex) {
    var L = look(x.name);
    return (
      '<' +
      (ex ? 'div' : 'button type="button" data-ppgo="' + k + '"') +
      ' class="pp-st pp-st-' +
      L.shape +
      '" style="--ink:' +
      L.ink +
      ';--rot:' +
      L.rot +
      'deg"' +
      (ex ? '' : ' aria-label="' + esc(x.name) + ', ' + esc(day(x.at)) + '. Open it on the map"') +
      '><span class="pp-st-k">✦ Entry ✦</span><b>' +
      esc(x.name) +
      '</b><span class="pp-st-d">' +
      esc(day(x.at)) +
      '</span><span class="pp-st-k">Bible passport</span></' +
      (ex ? 'div' : 'button') +
      '>'
    );
  }
  function plural(n, one, many) {
    return n + ' ' + (n === 1 ? one : many);
  }
  /* the passport, as HTML. o.own: it's the person's own (the empty stamp says where the next one comes from) */
  function html(P, o) {
    o = o || {};
    var L = P.places || [],
      // each keeps its place in P.media, so a tap opens the right one
      M = (P.media || [])
        .map(function (m, k) {
          return { m: m, k: k };
        })
        .filter(function (x) {
          return /^https:\/\//.test(x.m.u || '');
        }),
      ex = !L.length;
    return (
      '<div class="pp">' +
      '<div class="pp-cover">' +
      EMBLEM +
      '<p class="pp-t">Bible Passport</p><p class="pp-s">Interactive Bible · Heart Turn Global</p>' +
      '<div class="pp-id"><div><span>Holder</span><b>' +
      esc(P.name || 'You') +
      '</b></div>' +
      (P.no ? '<div><span>No.</span><i>' + esc(P.no) + '</i></div>' : '') +
      (P.since ? '<div><span>Issued</span><i>' + esc(day(P.since)) + '</i></div>' : '') +
      '</div><div class="pp-stats"><span><b>' +
      L.length +
      '</b>' +
      (L.length === 1 ? 'place' : 'places') +
      '</span><span><b>' +
      M.length +
      '</b>' +
      (M.length === 1 ? 'photo' : 'photos') +
      '</span><span><b>' +
      (P.stories || 0) +
      '</b>' +
      (P.stories === 1 ? 'story' : 'stories') +
      '</span></div></div>' +
      '<div class="pp-page' +
      (ex ? ' pp-ex' : '') +
      '"><div class="pp-ph"><span>Entries</span><span>' +
      (ex ? 'Example' : plural(L.length, 'stamp', 'stamps')) +
      '</span></div><div class="pp-stamps">' +
      (ex ? EXAMPLE : L)
        .map(function (x, k) {
          return stamp(x, k, ex);
        })
        .join('') +
      (o.own || ex
        ? '<div class="pp-st pp-next"><span>' + (ex ? 'Your first stamp' : 'Your next stamp') + '</span></div>'
        : '') +
      '</div>' +
      (ex
        ? '<p class="pp-exn"><b>This is an example.</b> ' +
          (o.own
            ? 'Tap “I’ve been here” on any place you’ve visited, and its stamp goes here.'
            : 'Stamps show here as places are visited.') +
          '</p>'
        : '') +
      '</div>' +
      (M.length
        ? '<div class="pp-page pp-photos"><div class="pp-ph"><span>Photographs</span><span>' +
          plural(M.length, 'photo', 'photos') +
          '</span></div><div class="pp-pics">' +
          M.map(function (x) {
            var m = x.m,
              k = x.k,
              r = (hash(m.u) % 7) - 3;
            return (
              '<button type="button" data-ppm="' +
              k +
              '" style="--rot:' +
              r +
              'deg" aria-label="' +
              esc((m.k === 'video' ? 'Video' : 'Photo') + ' at ' + (m.name || '')) +
              '">' +
              (m.k === 'video'
                ? '<video src="' + esc(m.u) + '#t=0.5" preload="metadata" muted playsinline></video><i>▶</i>'
                : '<img src="' + esc(m.u) + '" alt="" loading="lazy">') +
              '<small>' +
              esc(m.name || '') +
              '</small></button>'
            );
          }).join('') +
          '</div></div>'
        : '') +
      '</div>'
    );
  }

  /* ---------- the picture to share: 1080×1350 (portrait, for messages and posts) or 1200×630 (link previews) ---------- */
  function fonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load("800 100px 'Sofia Sans Extra Condensed'"),
      document.fonts.load("700 40px 'Sofia Sans'"),
      document.fonts.load("italic 400 60px 'Source Serif 4'"),
    ]).catch(function () {});
  }
  var DISP = "'Sofia Sans Extra Condensed', 'Arial Narrow', sans-serif",
    UI = "'Sofia Sans', 'Segoe UI', system-ui, sans-serif",
    SERIF = "'Source Serif 4', Georgia, serif";
  function spaced(c, px) {
    try {
      c.letterSpacing = px + 'px';
    } catch (e) {}
  }
  function fit(c, text, max, size, weight, family) {
    var s = size;
    do {
      c.font = weight + ' ' + s + 'px ' + family;
      s -= 2;
    } while (c.measureText(text).width > max && s > 12);
  }
  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function drawStamp(c, x, cx, cy, size) {
    var L = look(x.name),
      w = size,
      h = L.shape === 'c' ? size : size * 0.78;
    c.save();
    c.translate(cx, cy);
    c.rotate((L.rot * Math.PI) / 180);
    c.globalAlpha = 0.88;
    c.strokeStyle = c.fillStyle = L.ink;
    function shape(inset, lw) {
      c.lineWidth = lw;
      if (L.shape === 'c') {
        c.beginPath();
        c.arc(0, 0, w / 2 - inset, 0, Math.PI * 2);
      } else if (L.shape === 'o') {
        c.beginPath();
        c.ellipse(0, 0, w / 2 - inset, h / 2 - inset, 0, 0, Math.PI * 2);
      } else rrect(c, -w / 2 + inset, -h / 2 + inset, w - inset * 2, h - inset * 2, 14);
      c.stroke();
    }
    shape(2, 5);
    shape(11, 1.6);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    spaced(c, 3);
    c.font = '700 ' + Math.round(size * 0.075) + 'px ' + UI;
    c.fillText('✦ ENTRY ✦', 0, -h * 0.25);
    spaced(c, 2);
    c.font = '700 ' + Math.round(size * 0.058) + 'px ' + UI;
    c.fillText('BIBLE PASSPORT', 0, h * 0.25);
    spaced(c, 1);
    var nm = String(x.name).toUpperCase();
    fit(c, nm, w * (L.shape === 'r' ? 0.8 : 0.72), Math.round(size * 0.2), '800', DISP);
    c.fillText(nm, 0, -h * 0.04);
    spaced(c, 2);
    c.font = '700 ' + Math.round(size * 0.085) + 'px ' + UI;
    c.fillText(x.more ? x.more : day(x.at), 0, h * 0.13);
    c.restore();
    spaced(c, 0);
  }
  function grain(c, w, h, seed, alpha) {
    var s = seed || 7;
    c.save();
    c.fillStyle = 'rgba(255,255,255,' + alpha + ')';
    for (var i = 0; i < (w * h) / 260; i++) {
      s = (s * 16807) % 2147483647;
      var px = s % w;
      s = (s * 16807) % 2147483647;
      c.fillRect(px, s % h, 1.5, 1.5);
    }
    c.restore();
  }
  function cover(c, x, y, w, h, P, big) {
    var g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#0c2240');
    g.addColorStop(1, '#173d6b');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    grain(c, w, h, 11, 0.035);
    var gold = c.createLinearGradient(x, y, x + w, y);
    gold.addColorStop(0, '#c9a14a');
    gold.addColorStop(0.5, '#f1d58a');
    gold.addColorStop(1, '#c9a14a');
    c.strokeStyle = gold;
    c.lineWidth = 3;
    c.strokeRect(x + 30, y + 30, w - 60, h - 60);
    c.lineWidth = 1;
    c.strokeRect(x + 40, y + 40, w - 80, h - 80);
    var cx = x + w / 2,
      ey = y + (big ? 150 : 150),
      r = big ? 78 : 62;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx, ey, r, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([3, 5]);
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(cx, ey, r - 10, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.save();
    var sc = (r * 1.05) / 402;
    c.translate(cx - 201 * sc, ey - 205 * sc);
    c.scale(sc, sc);
    c.fillStyle = gold;
    try {
      c.fill(new Path2D(MARK), 'evenodd');
    } catch (e) {}
    c.restore();
    c.fillStyle = gold;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    spaced(c, big ? 10 : 8);
    c.font = '800 ' + (big ? 104 : 74) + 'px ' + DISP;
    c.fillText('BIBLE PASSPORT', cx + (big ? 5 : 4), ey + r + (big ? 112 : 84));
    spaced(c, 4);
    c.font = '700 ' + (big ? 24 : 18) + 'px ' + UI;
    c.globalAlpha = 0.85;
    c.fillText('INTERACTIVE BIBLE · HEART TURN GLOBAL', cx + 2, ey + r + (big ? 156 : 116));
    c.globalAlpha = 1;
    spaced(c, 0);
    c.fillStyle = '#fbf3dd';
    fit(c, P.name || 'Your name', w - 140, big ? 72 : 54, 'italic 400', SERIF);
    c.fillText(P.name || 'Your name', cx, ey + r + (big ? 250 : 190));
    c.fillStyle = gold;
    spaced(c, 3);
    c.font = '700 ' + (big ? 26 : 20) + 'px ' + UI;
    var L = (P.places || []).length,
      M = (P.media || []).length;
    c.fillText(
      (L ? L + (L === 1 ? ' PLACE' : ' PLACES') : 'STAMPS COLLECTED HERE') +
        (M ? '  ·  ' + M + (M === 1 ? ' PHOTO' : ' PHOTOS') : ''),
      cx,
      ey + r + (big ? 300 : 230)
    );
    spaced(c, 0);
  }
  function page(c, x, y, w, h, P, cols, rows) {
    c.save();
    c.shadowColor = 'rgba(0,0,0,.35)';
    c.shadowBlur = 24;
    c.shadowOffsetY = 8;
    c.fillStyle = '#f6eedb';
    rrect(c, x, y, w, h, 18);
    c.fill();
    c.restore();
    c.save();
    rrect(c, x, y, w, h, 18);
    c.clip();
    c.strokeStyle = 'rgba(29, 78, 137, .07)';
    c.lineWidth = 1;
    for (var i = -12; i < h / 10; i++) {
      c.beginPath();
      for (var px = 0; px <= w; px += 8) {
        var py = y + i * 14 + Math.sin(px / 38 + i * 0.7) * 6;
        px ? c.lineTo(x + px, py) : c.moveTo(x, py);
      }
      c.stroke();
    }
    c.restore();
    c.fillStyle = '#7a6a45';
    c.textAlign = 'left';
    spaced(c, 4);
    c.font = '800 20px ' + UI;
    c.fillText('ENTRIES', x + 30, y + 42);
    c.textAlign = 'right';
    var L = (P.places || []).slice(),
      ex = !L.length;
    c.fillText(ex ? 'EXAMPLE' : L.length + (L.length === 1 ? ' STAMP' : ' STAMPS'), x + w - 30, y + 42);
    spaced(c, 0);
    if (ex) L = EXAMPLE;
    var n = cols * rows;
    if (L.length > n) L = L.slice(0, n - 1).concat([{ name: 'And more', more: '+' + (L.length - n + 1) + ' MORE' }]);
    var cw = (w - 40) / cols,
      ch = (h - 70) / rows,
      size = Math.min(cw, ch) * 0.86;
    var at = function (k) {
      return [x + 20 + cw * (k % cols) + cw / 2, y + 60 + ch * Math.floor(k / cols) + ch / 2];
    };
    L.forEach(function (s, k) {
      var p = at(k);
      drawStamp(c, s, p[0], p[1], size);
    });
    // the example keeps a place for the first real stamp
    if (ex && L.length < n) {
      var q = at(L.length);
      c.save();
      c.strokeStyle = c.fillStyle = 'rgba(122,106,69,.6)';
      c.setLineDash([8, 8]);
      c.lineWidth = 3;
      c.beginPath();
      c.arc(q[0], q[1], size / 2 - 4, 0, Math.PI * 2);
      c.stroke();
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      spaced(c, 3);
      c.font = '800 ' + Math.round(size * 0.075) + 'px ' + UI;
      c.fillText('YOUR FIRST', q[0], q[1] - size * 0.06);
      c.fillText('STAMP', q[0], q[1] + size * 0.06);
      spaced(c, 0);
      c.restore();
    }
  }
  function card(P, landscape) {
    return fonts().then(function () {
      var cv = document.createElement('canvas'),
        W = landscape ? 1200 : 1080,
        H = landscape ? 630 : 1350;
      cv.width = W;
      cv.height = H;
      var c = cv.getContext('2d');
      if (landscape) {
        // the cover on the left half, an open page on the right
        var bg = c.createLinearGradient(600, 0, W, H);
        bg.addColorStop(0, '#0a1d37');
        bg.addColorStop(1, '#12325a');
        c.fillStyle = bg;
        c.fillRect(600, 0, 600, H);
        page(c, 630, 40, 540, 550, P, 2, 2);
        cover(c, 0, 0, 600, H, P, false);
      } else {
        cover(c, 0, 0, W, H, P, true);
        page(c, 70, 640, W - 140, 590, P, 3, 2);
        c.fillStyle = '#e9cf86';
        c.textAlign = 'center';
        spaced(c, 3);
        c.font = '700 28px ' + UI;
        c.fillText('HEARTTURNGLOBAL.ORG/INTERACTIVE-BIBLE', W / 2, H - 62);
        spaced(c, 0);
      }
      return new Promise(function (ok) {
        cv.toBlob(ok, 'image/png');
      });
    });
  }
  // the picture as a File, ready for navigator.share
  function file(P) {
    return card(P).then(function (b) {
      try {
        return new File([b], 'bible-passport.png', { type: 'image/png' });
      } catch (e) {
        return b;
      }
    });
  }
  window.HTGPassport = { html: html, card: card, file: file, example: EXAMPLE };
})();
