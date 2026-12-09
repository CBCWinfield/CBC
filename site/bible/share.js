/* God's Word share sheet (window.HTGBibleShare): the device's share menu, copy, text, email, Facebook and a QR code,
   and for a verse a picture drawn on a canvas. Elements with data-bible-share or data-site-share open it. */
(function () {
  'use strict';
  if (window.HTGBibleShare) return;
  var SITE = 'https://heartturnglobal.org/bible/';
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var mem = {};
  function get(k) {
    try {
      var v = localStorage.getItem(k);
      if (v != null) return v;
    } catch (e) {
      /* blocked */
    }
    return mem[k] == null ? null : mem[k];
  }
  function put(k, v) {
    mem[k] = v;
    try {
      localStorage.setItem(k, v);
    } catch (e) {
      /* this visit only */
    }
  }
  // Shared links always carry the real address, wherever the Bible was opened.
  function publicUrl(u) {
    var x = new URL(u || SITE, location.href);
    if (LOCAL || x.host !== 'heartturnglobal.org') {
      var y = new URL(O && O.kind === 'page' ? 'https://heartturnglobal.org' + x.pathname : SITE);
      y.hash = x.hash;
      y.search = x.search;
      return y.toString();
    }
    return x.toString();
  }

  /* ---------- icons and the mark ---------- */
  var I = function (d, fill) {
    return (
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="' +
      (fill ? 'currentColor' : 'none') +
      '" stroke="' +
      (fill ? 'none' : 'currentColor') +
      '" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      d +
      '</svg>'
    );
  };
  var IC = {
    share: I('<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
    link: I(
      '<path d="M10 13.5a4.5 4.5 0 0 0 6.4.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10.5a4.5 4.5 0 0 0-6.4-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>'
    ),
    sms: I('<path d="M20.5 11.5a8 8 0 0 1-11.7 7.1L4 20l1.3-4.3a8 8 0 1 1 15.2-4.2z"/>'),
    mail: I('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>'),
    fb: I(
      '<path d="M13.6 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5V21z"/>',
      true
    ),
    qr: I(
      '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2"/><path d="M14 14h2.6v2.6H14zM20.5 14v.01M14 20.5h.01M17.6 20.5h2.9v-2.9"/>'
    ),
    pic: I(
      '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/>'
    ),
    save: I('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19h14"/>'),
    check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    x: I('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  };
  var MARK_D = [
    'M246 125L246 380C246 396 236 404 222 404C205 404 160 380 120 345C60 295 6 230 6 140C6 62 62 6 128 6C194 6 242 52 246 125ZM143 135L246 135L246 172L143 172Z',
    'M285 10C352 12 396 62 396 128L396 135L285 135Z',
    'M285 172L396 172C390 240 340 300 285 345Z',
  ];
  var MARK =
    '<svg viewBox="0 0 402 410" aria-hidden="true"><g fill="currentColor"><path fill-rule="evenodd" d="' +
    MARK_D[0] +
    '"/><path d="' +
    MARK_D[1] +
    '"/><path d="' +
    MARK_D[2] +
    '"/></g></svg>';

  /* ---------- what each kind of share says ---------- */
  var O = null; // what is being shared
  // The page itself, from what its head already says for search engines and link previews.
  function pageInfo() {
    var meta = function (sel, at) {
      var m = document.querySelector(sel);
      return m ? m.getAttribute(at || 'content') || '' : '';
    };
    var title = (meta('meta[property="og:title"]') || document.title).replace(/\s*\|\s*Heart Turn Global\s*$/, '');
    var h1 = document.querySelector('main h1, .page-title h1, h1');
    return {
      url: meta('link[rel="canonical"]', 'href') || location.href,
      title: title,
      desc: meta('meta[name="description"]'),
      img: (meta('meta[property="og:image"]') || '/assets/share.png').replace(
        /^https:\/\/(www\.)?heartturnglobal\.org/,
        ''
      ),
      h1: h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : title,
    };
  }
  var GOSPEL =
    'Heart Turn Global shares the gospel of Jesus Christ beyond the walls of the church: videos, studies, God’s Word to read and hear, and Bible lessons for kids, all free.';
  function texts() {
    var url = publicUrl(O.url),
      v = O.version || {},
      short = v.short || v.id || '';
    if (O.kind === 'page') {
      var pi = O.page,
        home = new URL(url).pathname === '/',
        name = home ? 'Heart Turn Global' : pi.title;
      return {
        url: url,
        head: home ? 'Share Heart Turn Global' : 'Share this page',
        lede: home ? 'Send the good news of Jesus Christ to someone you love. Everything here is free.' : pi.h1,
        title: home ? 'Heart Turn Global' : pi.title + ' | Heart Turn Global',
        text: pi.desc || GOSPEL,
        sms: home
          ? 'I thought of you. ' + GOSPEL + ' ' + url
          : 'I thought of you when I read this: “' + name + '” ' + url,
        subject: home ? 'Heart Turn Global: the gospel of Jesus Christ, free' : name,
        body: (pi.desc ? pi.desc + '\n\n' : '') + url + '\n\n' + GOSPEL,
        copy: url,
        copied: 'Link copied. Paste it in a message, an email, or a post.',
        card: home ? 'Spreading the gospel beyond the walls of the church' : name,
        img: pi.img,
      };
    }
    if (O.kind === 'verse') {
      var quote = '“' + String(O.text || '').trim() + '” ' + O.title + (short ? ' (' + short + ')' : '');
      return {
        url: url,
        head: 'Share this verse',
        lede: O.title + (short ? ' · ' + (v.name || short) : ''),
        title: O.title + (short ? ' (' + short + ')' : ''),
        text: quote,
        sms: quote + '\n\n' + url,
        subject: O.title + (short ? ' (' + short + ')' : ''),
        body:
          quote +
          '\n\nRead the whole chapter here: ' +
          url +
          '\n\nShared from the Heart Turn Global Bible: free to read, hear, and study.',
        copy: quote + '\n' + url,
        copied: 'The verse and its link are copied.',
      };
    }
    if (O.kind === 'words') {
      var said = String(O.text || '').trim() + ' (' + O.title + ')';
      return {
        url: url,
        head: O.head || 'Share this',
        lede: O.kicker ? O.kicker.charAt(0) + O.kicker.slice(1).toLowerCase() + ' · ' + O.title : O.title,
        title: (O.kicker || 'From ' + O.title) + ' | Heart Turn Global',
        text: said,
        sms: said + '\n\n' + url,
        subject: O.kicker || 'From ' + O.title,
        body: said + '\n\n' + url + '\n\nShared from the Heart Turn Global Bible: free to read, hear, and study.',
        copy: said + '\n' + url,
        copied: 'The words and the link are copied.',
      };
    }
    if (O.kind === 'plan' && O.plan) {
      var p = O.plan;
      return {
        url: url,
        head: 'Share this plan',
        lede: 'Invite someone to read “' + p.name + '” with you.',
        title: p.name + ' | Heart Turn Global Bible',
        text: p.name + ': ' + (p.about || 'a reading plan in the Heart Turn Global Bible.'),
        sms: 'I’m reading “' + p.name + '” in the Heart Turn Global Bible. Want to read it with me? It’s free: ' + url,
        subject: 'Read “' + p.name + '” with me',
        body:
          'I’m reading “' +
          p.name +
          '” in the Heart Turn Global Bible and thought you might like to read it with me.\n\n' +
          (p.about ? p.about + '\n\n' : '') +
          'It’s free, with the passages for each day right there, notes you can keep, and the Bible read aloud:\n' +
          url,
        copy: url,
        copied: 'Link copied. Paste it in a message, an email, or a post.',
        card: p.name,
        cardSub: 'A reading plan · heartturnglobal.org/bible',
      };
    }
    return {
      url: url,
      head: 'Share God’s Word',
      lede: 'Read, hear, and study God’s Word, free. Send it to someone you love.',
      title: 'God’s Word, free | Heart Turn Global',
      text: 'Read, hear, and study the whole Bible free: the KJV, BSB, and hundreds more versions, read aloud, with search, cross references, the Hebrew and Greek, notes, and reading plans.',
      sms:
        'I’ve been reading the Bible here and thought of you. It’s free: every chapter in the KJV, BSB, and hundreds more versions, read aloud too: ' +
        url,
      subject: 'A free Bible you can read, hear, and study',
      body:
        'I wanted to share this with you: the whole Bible, free, from Heart Turn Global.\n\nRead any chapter in the King James Version, the Berean Standard Bible, or hundreds of other versions. Listen to it read aloud, search every verse, compare versions side by side, see the Hebrew and Greek, and keep your own highlights, notes, and reading plans.\n\nNo sign-up, no cost:\n' +
        url,
      copy: url,
      copied: 'Link copied. Paste it in a message, an email, or a post.',
      card: 'God’s Word: read it, hear it, study it',
      cardSub: 'heartturnglobal.org/bible',
    };
  }

  /* ---------- the verse picture ---------- */
  var SHAPES = { square: [1080, 1080, 'Square'], tall: [1080, 1350, 'Tall'], story: [1080, 1920, 'Story'] };
  var STYLES = {
    night: {
      name: 'Night',
      bg: ['#0B1A2A', '#10263C'],
      glow: [
        ['rgba(30,68,102,1)', 0.85, 1.12, 1.05],
        ['rgba(244,179,63,.16)', 0.5, 1.06, 0.62],
      ],
      arch: ['rgba(91,194,247,.20)', 'rgba(91,194,247,.035)'],
      edge: 'rgba(234,243,250,.16)',
      rainbow: 0.2,
      text: '#EAF3FA',
      quote: '#5BC2F7',
      ref: '#5BC2F7',
      soft: '#A9BED0',
      mark: '#5BC2F7',
      swatch: 'linear-gradient(160deg,#0B1A2A,#1E4466)',
    },
    dawn: {
      name: 'Dawn',
      bg: ['#FFF3DA', '#F6C063'],
      glow: [
        ['rgba(255,255,255,.75)', 0.5, 1.08, 0.7],
        ['rgba(255,214,140,.55)', 0.15, -0.05, 0.8],
      ],
      arch: ['rgba(255,255,255,.62)', 'rgba(255,255,255,.12)'],
      edge: 'rgba(107,69,0,.16)',
      rainbow: 0.2,
      text: '#2E1D02',
      quote: '#C07A12',
      ref: '#6B4500',
      soft: '#7A5A22',
      mark: '#0A6896',
      swatch: 'linear-gradient(160deg,#FFF3DA,#F4B33F)',
    },
    paper: {
      name: 'Paper',
      bg: ['#F6F8FA', '#E8F1F7'],
      glow: [['rgba(228,244,253,.9)', 0.5, 0, 0.9]],
      arch: ['#E4F4FD', '#FFFFFF'],
      fill: '#FFFFFF',
      edge: '#D6E1E9',
      rainbow: 0.22,
      text: '#0F1D2B',
      quote: '#5BC2F7',
      ref: '#0A6896',
      soft: '#4B5D6E',
      mark: '#5BC2F7',
      swatch: 'linear-gradient(160deg,#FFFFFF,#E4F4FD)',
    },
    garden: {
      name: 'Garden',
      bg: ['#0F2A1F', '#1C4632'],
      glow: [
        ['rgba(123,211,137,.30)', 0.5, 1.1, 0.95],
        ['rgba(255,224,102,.18)', 0.82, 0.06, 0.6],
      ],
      arch: ['rgba(168,230,189,.20)', 'rgba(168,230,189,.04)'],
      edge: 'rgba(232,245,236,.18)',
      rainbow: 0.16,
      text: '#EEF8F1',
      quote: '#FFE066',
      ref: '#A8E6BD',
      soft: '#B9D6C2',
      mark: '#7BD389',
      swatch: 'linear-gradient(160deg,#0F2A1F,#2E6B4A)',
    },
    dusk: {
      name: 'Dusk',
      bg: ['#2A1838', '#7A3B57'],
      glow: [
        ['rgba(255,179,71,.34)', 0.5, 1.12, 0.9],
        ['rgba(181,139,216,.30)', 0.15, 0.05, 0.75],
      ],
      arch: ['rgba(255,214,190,.20)', 'rgba(255,214,190,.04)'],
      edge: 'rgba(255,236,226,.18)',
      rainbow: 0.18,
      text: '#FFF4EE',
      quote: '#FFB347',
      ref: '#FFD3B0',
      soft: '#E6C3CF',
      mark: '#FFB347',
      swatch: 'linear-gradient(160deg,#2A1838,#C0605E)',
    },
    linen: {
      name: 'Linen',
      bg: ['#F7F1E6', '#EADFCB'],
      glow: [['rgba(255,255,255,.8)', 0.5, 0.1, 0.8]],
      arch: ['#FFFDF8', '#F7F1E6'],
      fill: '#FFFDF8',
      edge: '#D9CBB0',
      rainbow: 0.12,
      text: '#2B2116',
      quote: '#A2231D',
      ref: '#7A2E1D',
      soft: '#6E5B44',
      mark: '#A2231D',
      swatch: 'linear-gradient(160deg,#FFFDF8,#E3D3B5)',
    },
  };
  var PIC = (function () {
    var s = {};
    try {
      s = JSON.parse(get('htg.bible.pic') || '{}') || {};
    } catch (e) {
      /* defaults */
    }
    return { style: STYLES[s.style] ? s.style : 'night', shape: SHAPES[s.shape] ? s.shape : 'tall' };
  })();
  var FONTS = {
    read: '"Source Serif 4", "Iowan Old Style", Georgia, serif',
    disp: '"Sofia Sans Extra Condensed", "Arial Narrow", sans-serif',
    ui: '"Sofia Sans", "Segoe UI", system-ui, sans-serif',
  };
  var fontsP = null;
  function fontsReady() {
    if (!fontsP) {
      var want = [
        'italic 400 60px "Source Serif 4"',
        '400 60px "Source Serif 4"',
        '800 48px "Sofia Sans Extra Condensed"',
        '700 30px "Sofia Sans"',
        '600 30px "Sofia Sans"',
      ];
      var all =
        document.fonts && document.fonts.load
          ? Promise.all(
              want.map(function (f) {
                return document.fonts.load(f).catch(function () {});
              })
            )
          : Promise.resolve();
      fontsP = Promise.race([
        all,
        new Promise(function (ok) {
          setTimeout(ok, 2500);
        }),
      ]);
    }
    return fontsP;
  }
  function archPath(g, x, y, w, h) {
    var r = w / 2;
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + r);
    g.arc(x + r, y + r, r, Math.PI, 0);
    g.lineTo(x + w, y + h);
    g.closePath();
  }
  function wrapLines(g, text, w) {
    var out = [];
    String(text)
      .split(/\n+/)
      .forEach(function (para) {
        var words = para.split(/\s+/).filter(Boolean),
          line = '';
        words.forEach(function (word) {
          var t = line ? line + ' ' + word : word;
          if (line && g.measureText(t).width > w) {
            out.push(line);
            line = word;
          } else line = t;
        });
        if (line) out.push(line);
      });
    return out;
  }
  // The largest size whose lines fit the box, with the lines evened out (no lone word on the last line).
  function fitText(g, text, box, italic, maxPx, minPx) {
    var font = function (px) {
      return (italic ? 'italic ' : '') + '400 ' + px + 'px ' + FONTS.read;
    };
    for (var px = maxPx; px >= minPx; px -= 2) {
      g.font = font(px);
      var lh = Math.round(px * 1.34),
        lines = wrapLines(g, text, box.w);
      if (lines.length * lh <= box.h) {
        if (lines.length > 1) {
          var lo = box.w * 0.55,
            hi = box.w;
          for (var k = 0; k < 14; k++) {
            var mid = (lo + hi) / 2;
            if (wrapLines(g, text, mid).length > lines.length) lo = mid;
            else hi = mid;
          }
          lines = wrapLines(g, text, Math.min(box.w, hi + 2));
        }
        return { px: px, lh: lh, lines: lines, font: font(px) };
      }
    }
    // Too long even small: keep what fits and end it with an ellipsis (the reference says where the rest is).
    g.font = font(minPx);
    var lh2 = Math.round(minPx * 1.34),
      all = wrapLines(g, text, box.w),
      max = Math.max(1, Math.floor(box.h / lh2)),
      keep = all.slice(0, max);
    if (all.length > max) {
      var last = keep[max - 1] + '…';
      while (g.measureText(last).width > box.w && last.indexOf(' ') > 0) last = last.replace(/\s+\S+…$/, '…');
      keep[max - 1] = last.replace(/[,;:.]…$/, '…');
    }
    return { px: minPx, lh: lh2, lines: keep, font: font(minPx), cut: all.length > max };
  }
  function spaced(g, px) {
    if ('letterSpacing' in g) g.letterSpacing = px + 'px';
  }
  function drawPicture(cv, o, style, shape) {
    var S = STYLES[style],
      dims = SHAPES[shape],
      W = dims[0],
      H = dims[1],
      v = o.version || {};
    cv.width = W;
    cv.height = H;
    var g = cv.getContext('2d');
    // the ground: a gradient with soft light, like the site's night bands (or morning, or paper)
    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, S.bg[0]);
    bg.addColorStop(1, S.bg[1]);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    S.glow.forEach(function (gl) {
      var rg = g.createRadialGradient(W * gl[1], H * gl[2], 0, W * gl[1], H * gl[2], W * gl[3]);
      rg.addColorStop(0, gl[0]);
      rg.addColorStop(1, gl[0].replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
    });
    // the arch
    var pad = 84,
      foot = shape === 'square' ? 150 : 176,
      ax = pad,
      aw = W - pad * 2,
      ay = shape === 'story' ? 210 : shape === 'tall' ? 96 : 72,
      ah = H - ay - foot,
      r = aw / 2;
    g.save();
    archPath(g, ax, ay, aw, ah);
    var af = g.createLinearGradient(0, ay, 0, ay + ah);
    af.addColorStop(0, S.arch[0]);
    af.addColorStop(1, S.arch[1]);
    if (S.fill) {
      g.fillStyle = S.fill;
      g.fill();
      var wash = g.createLinearGradient(0, ay, 0, ay + ah * 0.6);
      wash.addColorStop(0, S.arch[0]);
      wash.addColorStop(1, S.arch[0].charAt(0) === '#' ? S.arch[0] + '00' : 'rgba(228,244,253,0)');
      g.fillStyle = wash;
      g.fill();
    } else {
      g.fillStyle = af;
      g.fill();
    }
    g.clip();
    // a faint rainbow just inside the curve, strongest at the top and fading down the sides (as on the site's arches)
    var rb = document.createElement('canvas');
    rb.width = W;
    rb.height = H;
    var q = rb.getContext('2d'),
      cx = ax + r,
      cy = ay + r;
    var ring = q.createRadialGradient(cx, cy, 0, cx, cy, r);
    [
      [0, 'rgba(0,0,0,0)'],
      [0.76, 'rgba(0,0,0,0)'],
      [0.785, '#B58BD8'],
      [0.79, '#7B8CDE'],
      [0.83, '#5BC2F7'],
      [0.87, '#7BD389'],
      [0.91, '#FFE066'],
      [0.95, '#FFB347'],
      [0.985, '#FF7A7A'],
      [1, 'rgba(255,122,122,0)'],
    ].forEach(function (s) {
      ring.addColorStop(s[0], s[1]);
    });
    q.fillStyle = ring;
    q.beginPath();
    q.arc(cx, cy, r, 0, Math.PI * 2);
    q.fill();
    q.globalCompositeOperation = 'destination-in';
    var mk = q.createLinearGradient(0, ay, 0, ay + aw);
    mk.addColorStop(0, '#000');
    mk.addColorStop(0.26, '#000');
    mk.addColorStop(0.5, 'rgba(0,0,0,0)');
    q.fillStyle = mk;
    q.fillRect(0, 0, W, H);
    g.globalAlpha = S.rainbow;
    g.drawImage(rb, 0, 0);
    g.globalAlpha = 1;
    g.restore();
    g.save();
    archPath(g, ax + 1, ay + 1, aw - 2, ah - 2);
    g.lineWidth = 2;
    g.strokeStyle = S.edge;
    g.stroke();
    g.restore();
    // the words and the reference under them, centred together in the arch
    var words = String(o.text || '')
      .replace(/\s+/g, ' ')
      .trim();
    var T0 = ay + r * 0.66,
      B0 = ay + ah - 64,
      refH = 54,
      gap = 44;
    var box = { w: aw - 150, h: B0 - T0 - refH - gap };
    var italic = o.kind !== 'words' && words.length <= 170,
      maxPx =
        (shape === 'story' ? 90 : shape === 'tall' ? 82 : 74) *
        (words.length < 20 ? 1.9 : words.length < 40 ? 1.5 : words.length < 90 ? 1.2 : 1);
    var t = fitText(g, words, box, italic, Math.round(maxPx), 34);
    var groupH = t.lines.length * t.lh + gap + refH,
      gTop = T0 + Math.max(0, (B0 - T0 - groupH) / 2);
    // the opening quotation mark, just above the words (in the crown of the arch for a long passage); for someone's
    // own words (a reflection, a prayer request) a small label there instead, such as PRAY WITH ME
    g.fillStyle = S.quote;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    spaced(g, 0);
    if (o.kind === 'words') {
      g.font = '800 40px ' + FONTS.disp;
      spaced(g, 6);
      g.fillText(String(o.kicker || '').toUpperCase(), cx, Math.max(ay + r * 0.5, gTop - 34));
      spaced(g, 0);
    } else {
      g.font = 'italic 400 ' + Math.round(r * 0.46) + 'px ' + FONTS.read;
      g.fillText('“', cx, Math.max(ay + r * 0.52, gTop - 18));
    }
    g.fillStyle = S.text;
    g.font = t.font;
    g.textBaseline = 'middle';
    if (v.dir === 'rtl') g.direction = 'rtl';
    t.lines.forEach(function (ln, i) {
      g.fillText(ln, cx, gTop + t.lh / 2 + i * t.lh);
    });
    g.direction = 'ltr';
    // the reference and the version
    var refY = gTop + t.lines.length * t.lh + gap + Math.round(refH * 0.8);
    g.textBaseline = 'alphabetic';
    g.font = '800 54px ' + FONTS.disp;
    spaced(g, 3);
    var ref = (o.kind === 'words' ? '— ' : '') + String(o.title || '').toUpperCase(),
      ver = o.kind === 'words' ? '' : (v.short || v.id || '').toUpperCase(),
      refW = g.measureText(ref).width;
    g.font = '700 30px ' + FONTS.ui;
    spaced(g, 4);
    var verW = ver ? g.measureText(ver).width + 28 : 0;
    var startX = cx - (refW + verW) / 2;
    g.textAlign = 'left';
    g.fillStyle = S.ref;
    g.font = '800 54px ' + FONTS.disp;
    spaced(g, 3);
    g.fillText(ref, startX, refY);
    if (ver) {
      g.fillStyle = S.soft;
      g.font = '700 30px ' + FONTS.ui;
      spaced(g, 4);
      g.fillText(ver, startX + refW + 28, refY);
    }
    spaced(g, 0);
    // Heart Turn Global, small, under the arch
    var fy = ay + ah + (H - ay - ah) / 2,
      ms = 46,
      label = 'heartturnglobal.org/bible';
    g.font = '700 31px ' + FONTS.ui;
    spaced(g, 1);
    var lw = g.measureText(label).width,
      mx = cx - (ms + 18 + lw) / 2;
    g.save();
    g.translate(mx, fy - ms / 2);
    g.scale(ms / 402, ms / 410);
    g.fillStyle = S.mark;
    MARK_D.forEach(function (d, i) {
      var p = new Path2D(d);
      if (i === 0) g.fill(p, 'evenodd');
      else g.fill(p);
    });
    g.restore();
    g.fillStyle = S.soft;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(label, mx + ms + 18, fy + 2);
    spaced(g, 0);
    return { cut: !!t.cut };
  }
  function pictured() {
    return !!O && (O.kind === 'verse' || O.kind === 'words');
  }
  function fileName() {
    return (
      (String(O.title || 'verse')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'verse') +
      '-' +
      ((O.version && O.version.short) || '').toLowerCase().replace(/[^a-z0-9]+/g, '') +
      '.jpg'
    );
  }
  var picBlob = null,
    picFile = null,
    picUrl = '',
    picSeq = 0;
  function redraw() {
    if (!dlg || !O || !pictured()) return;
    var cv = $('#hbCanvas'),
      my = ++picSeq;
    $$('[data-hb-style]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-hb-style') === PIC.style));
    });
    $$('[data-hb-shape]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-hb-shape') === PIC.shape));
    });
    var save = $('#hbSave'),
      share = $('#hbSharePic');
    save.classList.add('is-wait');
    share.disabled = true;
    fontsReady().then(function () {
      if (my !== picSeq) return;
      var res = drawPicture(cv, O, PIC.style, PIC.shape);
      cv.setAttribute(
        'aria-label',
        'Shareable picture: ' +
          (O.kicker ? O.kicker.toLowerCase() + ' from ' : '') +
          O.title +
          ': ' +
          String(O.text || '').slice(0, 300)
      );
      $('#hbCut').hidden = !res.cut;
      cv.toBlob(
        function (b) {
          if (my !== picSeq || !b) return;
          picBlob = b;
          if (picUrl) URL.revokeObjectURL(picUrl);
          picUrl = URL.createObjectURL(b);
          try {
            picFile = new File([b], fileName(), { type: 'image/jpeg' });
          } catch (e) {
            picFile = null;
          }
          save.href = picUrl;
          save.download = fileName();
          save.classList.remove('is-wait');
          var canFiles = !!(
            picFile &&
            navigator.canShare &&
            (function () {
              try {
                return navigator.canShare({ files: [picFile] });
              } catch (e) {
                return false;
              }
            })()
          );
          share.hidden = !canFiles;
          share.disabled = false;
        },
        'image/jpeg',
        0.93
      );
    });
  }

  /* ---------- the sheet ---------- */
  var dlg = null,
    opener = null,
    sayT = null;
  function $(s) {
    return dlg.querySelector(s);
  }
  function $$(s) {
    return Array.prototype.slice.call(dlg.querySelectorAll(s));
  }
  function previewImg() {
    return new URL('/bible/share.png', location.href).toString();
  }
  function build() {
    css();
    dlg = document.createElement('dialog');
    dlg.className = 'hb';
    dlg.id = 'hbSheet';
    dlg.setAttribute('aria-labelledby', 'hbTitle');
    dlg.setAttribute('aria-describedby', 'hbLede');
    dlg.innerHTML =
      '<div class="hb-in">' +
      '<header class="hb-top"><span class="hb-mark">' +
      MARK +
      '</span><div><h2 id="hbTitle"></h2><p id="hbLede"></p></div>' +
      '<button type="button" class="hb-x" data-hb="close" aria-label="Close">' +
      IC.x +
      '</button></header>' +
      '<div class="hb-pic" id="hbPic" hidden>' +
      '<div class="hb-stage"><canvas id="hbCanvas" width="1080" height="1350" role="img"></canvas></div>' +
      '<p class="hb-cut" id="hbCut" hidden>The passage is long, so the picture ends with “…”. The full text goes with the link.</p>' +
      '<div class="hb-pick"><div class="hb-seg" role="group" aria-label="Picture style">' +
      Object.keys(STYLES)
        .map(function (k) {
          return (
            '<button type="button" data-hb-style="' +
            k +
            '" aria-pressed="false"><i style="background:' +
            STYLES[k].swatch +
            '"></i>' +
            STYLES[k].name +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      '<div class="hb-seg" role="group" aria-label="Picture shape">' +
      Object.keys(SHAPES)
        .map(function (k) {
          var d = SHAPES[k];
          return (
            '<button type="button" data-hb-shape="' +
            k +
            '" aria-pressed="false"><b style="aspect-ratio:' +
            d[0] +
            '/' +
            d[1] +
            '"></b>' +
            d[2] +
            '</button>'
          );
        })
        .join('') +
      '</div></div>' +
      '<div class="hb-picgo"><button type="button" class="hb-main" id="hbSharePic" data-hb="sharepic" hidden>' +
      IC.share +
      'Share picture</button><a class="hb-main hb-alt" id="hbSave" data-hb="save" href="#" download>' +
      IC.save +
      'Save picture</a></div>' +
      '</div>' +
      '<a class="hb-card" id="hbCard" target="_blank" rel="noopener"><img src="' +
      esc(previewImg()) +
      '" alt="" width="1200" height="630" loading="lazy"><span><b id="hbCardT"></b><small id="hbHost"></small></span></a>' +
      '<button type="button" class="hb-native" data-hb="native" hidden>' +
      IC.share +
      '<span id="hbNativeL">Share with…</span></button>' +
      '<div class="hb-grid" role="group" aria-label="Ways to share">' +
      '<button type="button" class="hb-opt" data-hb="copy"><span class="hb-ic hb-c1">' +
      IC.link +
      '</span><span class="hb-lb" id="hbCopyL">Copy link</span></button>' +
      '<a class="hb-opt" data-hb="sms" id="hbSms"><span class="hb-ic hb-c2">' +
      IC.sms +
      '</span><span class="hb-lb">Text</span></a>' +
      '<a class="hb-opt" data-hb="email" id="hbMail"><span class="hb-ic hb-c3">' +
      IC.mail +
      '</span><span class="hb-lb">Email</span></a>' +
      '<a class="hb-opt" data-hb="facebook" id="hbFb" target="_blank" rel="noopener"><span class="hb-ic hb-c4">' +
      IC.fb +
      '</span><span class="hb-lb">Facebook</span></a>' +
      '<button type="button" class="hb-opt" data-hb="qr" aria-expanded="false" aria-controls="hbQr"><span class="hb-ic hb-c5">' +
      IC.qr +
      '</span><span class="hb-lb">QR code</span></button>' +
      '</div>' +
      '<p class="hb-say" id="hbSay" role="status" aria-live="polite"></p>' +
      '<div class="hb-qr" id="hbQr" hidden><div class="hb-qr-box" id="hbQrBox"></div><div class="hb-qr-txt"><b>Scan to open it</b><p>Put it on a slide, in the bulletin, or on a flyer.</p><a class="hb-qr-save" data-hb="qrsave" id="hbQrSave" download="heart-turn-bible-qr.png" hidden>Save the QR code</a></div></div>' +
      '<div class="hb-url"><label for="hbUrl">The link</label><input id="hbUrl" readonly spellcheck="false"></div>' +
      '</div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', onClick);
    dlg.addEventListener('close', function () {
      document.documentElement.classList.remove('hb-lock');
      if (opener && opener.focus && document.contains(opener)) opener.focus();
      opener = null;
    });
  }
  function fill() {
    var t = texts(),
      u = new URL(t.url),
      verse = pictured();
    dlg.classList.toggle('hb-dark', document.body.classList.contains('bx-dark'));
    dlg.classList.toggle('hb-verse', verse);
    $('#hbTitle').textContent = t.head;
    $('#hbLede').textContent = t.lede;
    $('#hbUrl').value = t.url;
    $('#hbPic').hidden = !verse;
    $('#hbCard').hidden = verse;
    $('#hbCard').href = t.url;
    $('#hbCardT').textContent = t.card || '';
    $('#hbCard img').src = new URL(t.img || previewImg(), location.href).toString();
    $('#hbHost').textContent = t.cardSub || u.host + u.pathname.replace(/\/$/, '');
    $('#hbSms').href = 'sms:?&body=' + encodeURIComponent(t.sms);
    $('#hbMail').href = 'mailto:?subject=' + encodeURIComponent(t.subject) + '&body=' + encodeURIComponent(t.body);
    $('#hbFb').href =
      'https://www.facebook.com/sharer/sharer.php?u=' +
      encodeURIComponent(t.url) +
      (verse ? '&quote=' + encodeURIComponent(t.text) : '');
    $('#hbCopyL').textContent = O.kind === 'verse' ? 'Copy verse' : O.kind === 'words' ? 'Copy words' : 'Copy link';
    $('#hbNativeL').textContent = O.kind === 'verse' ? 'Share the verse and link…' : 'Share with…';
    $('[data-hb="native"]').hidden = !canNative();
    var qr = $('#hbQr');
    qr.hidden = true;
    $('[data-hb="qr"]').setAttribute('aria-expanded', 'false');
    $('[data-hb="qr"]').classList.remove('is-on');
    if (verse) redraw();
  }
  function open(opts, from) {
    O = Object.assign({ kind: 'app' }, opts || {});
    if ((O.kind === 'verse' || O.kind === 'words') && !O.text) O.kind = 'app';
    if (O.style && STYLES[O.style]) PIC.style = O.style; // the style a post was made in (kept only if chosen here)
    if (O.kind === 'page') {
      O.page = Object.assign(pageInfo(), O.page || {});
      if (!O.url) O.url = O.page.url;
    }
    if (!O.url) O.url = SITE;
    if (!dlg) build();
    opener = from || document.activeElement;
    fill();
    say('');
    document.documentElement.classList.add('hb-lock');
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
      dlg.classList.add('hb-plain');
    }
    var first = pictured()
      ? $('[data-hb-style="' + PIC.style + '"]')
      : canNative()
        ? $('[data-hb="native"]')
        : $('[data-hb="copy"]');
    if (first) first.focus();
  }
  function close() {
    if (!dlg) return;
    if (typeof dlg.close === 'function' && dlg.open) dlg.close();
    else {
      dlg.removeAttribute('open');
      document.documentElement.classList.remove('hb-lock');
      if (opener && opener.focus) opener.focus();
    }
  }
  function say(t) {
    var s = $('#hbSay');
    clearTimeout(sayT);
    s.innerHTML = t ? IC.check + '<span>' + esc(t) + '</span>' : '';
    if (t)
      sayT = setTimeout(function () {
        s.innerHTML = '';
      }, 5000);
  }
  function onClick(e) {
    if (e.target === dlg) {
      close();
      return;
    } // the dimmed backdrop
    var st = e.target.closest('[data-hb-style]'),
      sh = e.target.closest('[data-hb-shape]');
    if (st || sh) {
      if (st) PIC.style = st.getAttribute('data-hb-style');
      if (sh) PIC.shape = sh.getAttribute('data-hb-shape');
      put('htg.bible.pic', JSON.stringify(PIC));
      redraw();
      return;
    }
    var b = e.target.closest('[data-hb]');
    if (!b) return;
    var k = b.getAttribute('data-hb');
    if (k === 'close') close();
    else if (k === 'native') shareNative();
    else if (k === 'sharepic') sharePicture();
    else if (k === 'save') {
      if (!picBlob) {
        e.preventDefault();
        return;
      }
      say('Picture saved');
    } else if (k === 'copy') copyIt(b);
    else if (k === 'qr') toggleQr(b);
    else if (k === 'qrsave') {
      if (!b.getAttribute('href')) {
        e.preventDefault();
        return;
      }
      say('QR code saved');
    } else if (k === 'sms' || k === 'email' || k === 'facebook')
      say(
        k === 'facebook'
          ? 'Facebook opened in a new tab'
          : k === 'sms'
            ? 'Your messages app is opening'
            : 'Your email is opening'
      );
  }
  // the iPhone app's own share sheet (window.HTGNative, ios-bible/), else the browser's
  function canNative() {
    return !!((window.HTGNative && typeof window.HTGNative.share === 'function') || navigator.share);
  }
  function shareNative() {
    var t = texts(),
      N = window.HTGNative;
    (N && typeof N.share === 'function'
      ? Promise.resolve(N.share({ title: t.title, text: t.text, url: t.url })).then(function (r) {
          if (r && r.shared === false) throw new Error('closed');
        })
      : navigator.share({ title: t.title, text: t.text, url: t.url })
    ).then(
      function () {
        say('Shared. Thank you!');
      },
      function () {
        /* closed without sharing */
      }
    );
  }
  // The picture itself, to the device's share menu (prepared ahead, so the tap still counts as the person's own)
  function sharePicture() {
    if (!picFile) return;
    var t = texts();
    navigator.share({ files: [picFile], title: t.title, text: t.text + '\n' + t.url }).then(
      function () {
        say('Shared. Thank you!');
      },
      function (err) {
        if (err && err.name !== 'AbortError') say('This device couldn’t share the picture. Save it instead.');
      }
    );
  }
  function copyIt(b) {
    var t = texts(),
      what = t.copy;
    var done = function (ok) {
      if (ok) {
        say(t.copied);
        var lb = b.querySelector('.hb-lb'),
          was = lb.textContent;
        lb.textContent = 'Copied';
        setTimeout(function () {
          lb.textContent = was;
        }, 2400);
      } else {
        var i = $('#hbUrl');
        i.value = t.url;
        i.focus();
        i.select();
        say('Select the link above and copy it.');
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext !== false)
      navigator.clipboard.writeText(what).then(
        function () {
          done(true);
        },
        function () {
          done(legacyCopy(what));
        }
      );
    else done(legacyCopy(what));
  }
  function legacyCopy(s) {
    var a = document.createElement('textarea');
    a.value = s;
    a.setAttribute('readonly', '');
    a.style.position = 'fixed';
    a.style.opacity = '0';
    dlg.appendChild(a);
    a.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    a.remove();
    return ok;
  }
  function toggleQr(b) {
    var box = $('#hbQr'),
      show = box.hidden;
    box.hidden = !show;
    b.setAttribute('aria-expanded', String(show));
    b.classList.toggle('is-on', show);
    if (show) drawQr();
  }
  function drawQr() {
    var el = $('#hbQrBox'),
      url = texts().url;
    if (el.getAttribute('data-for') === url) return;
    var go = function () {
      el.innerHTML = '';
      try {
        new window.QRCode(el, {
          text: url,
          width: 168,
          height: 168,
          colorDark: '#0B1A2A',
          colorLight: '#FFFFFF',
          correctLevel: window.QRCode.CorrectLevel.M,
        });
        el.setAttribute('data-for', url);
        setTimeout(qrFile, 80);
      } catch (e) {
        el.textContent = 'The QR code couldn’t be drawn here.';
      }
    };
    if (window.QRCode) return go();
    el.innerHTML = '<span class="hb-qr-wait">Drawing the code…</span>';
    var s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    s.integrity = 'sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU'; // pinned to the copy we tested
    s.crossOrigin = 'anonymous';
    s.onload = go;
    s.onerror = function () {
      el.textContent = 'The QR code couldn’t load. Check your connection.';
    };
    document.head.appendChild(s);
  }
  // The saved picture gets a white border so it scans on a dark slide too.
  function qrFile() {
    var c = $('#hbQrBox canvas'),
      a = $('#hbQrSave');
    if (!c || !a) return;
    try {
      var pad = 24,
        out = document.createElement('canvas');
      out.width = c.width + pad * 2;
      out.height = c.height + pad * 2;
      var g = out.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, out.width, out.height);
      g.drawImage(c, pad, pad);
      a.href = out.toDataURL('image/png');
      a.hidden = false;
    } catch (e) {
      /* drawing only */
    }
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-bible-share]');
    if (!b) return;
    e.preventDefault();
    open({ kind: 'app' }, b);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-site-share]');
    if (!b) return;
    e.preventDefault();
    open(/^\/bible\//.test(location.pathname) ? { kind: 'app' } : { kind: 'page' }, b);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dlg && dlg.classList.contains('hb-plain') && dlg.hasAttribute('open')) close();
  });

  /* ---------- the sheet's look: the main site's (light), or Night ---------- */
  function css() {
    if (document.getElementById('hb-css')) return;
    var s = document.createElement('style');
    s.id = 'hb-css';
    s.textContent = [
      '.hb{--hb-bg:#FFFFFF;--hb-ink:#0F1D2B;--hb-muted:#4B5D6E;--hb-line:#D6E1E9;--hb-soft:#F2F6F9;--hb-sky:#5BC2F7;--hb-link:#0A6896;--hb-main:#0B1A2A;--hb-on-main:#FFFFFF;',
      'border:0;padding:0;margin:auto;width:min(480px,calc(100% - 32px));max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;border-radius:26px;background:var(--hb-bg);color:var(--hb-ink);',
      'font:400 16px/1.5 "Sofia Sans","Segoe UI",system-ui,sans-serif;box-shadow:0 40px 90px -30px rgba(2,8,14,.6),0 0 0 1px var(--hb-line)}',
      '.hb.hb-verse{width:min(520px,calc(100% - 32px))}',
      '.hb.hb-dark{--hb-bg:#0F1D2B;--hb-ink:#E8EEF3;--hb-muted:#A9BED0;--hb-line:#24394D;--hb-soft:#132A40;--hb-link:#5BC2F7;--hb-main:#5BC2F7;--hb-on-main:#04263A;color-scheme:dark}',
      '.hb::backdrop{background:rgba(3,9,15,.62);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}',
      '.hb-plain{position:fixed;inset:0;z-index:90;margin:auto;height:fit-content}',
      'html.hb-lock{overflow:hidden}',
      '.hb[open]{animation:hb-pop .3s cubic-bezier(.2,.8,.2,1)}',
      '@keyframes hb-pop{from{opacity:0;transform:translateY(12px) scale(.985)}}',
      '.hb-in{position:relative;display:grid;gap:16px;padding:24px 22px 22px}',
      '.hb-in::before{content:"";position:absolute;left:22px;right:22px;top:0;height:4px;border-radius:0 0 4px 4px;background:linear-gradient(90deg,#B58BD8,#7B8CDE 18%,#5BC2F7 36%,#7BD389 54%,#FFE066 70%,#FFB347 85%,#FF7A7A);opacity:.85}',
      '.hb-top{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:start}',
      '.hb-mark{width:36px;height:38px;color:var(--hb-sky);margin-top:3px}.hb-mark svg{width:100%;height:100%;display:block}',
      '.hb-top h2{margin:0;font:800 30px/1 "Sofia Sans Extra Condensed","Arial Narrow",sans-serif;letter-spacing:.005em}',
      '.hb-top p{margin:5px 0 0;color:var(--hb-muted);font-size:15px;line-height:1.4}',
      '.hb-x{width:40px;height:40px;margin:-6px -8px 0 0;border-radius:50%;border:0;background:transparent;color:var(--hb-muted);display:grid;place-items:center;cursor:pointer}',
      '.hb-x:hover{background:var(--hb-soft);color:var(--hb-ink)}',
      '.hb-pic{display:grid;gap:12px}.hb-pic[hidden]{display:none}',
      '.hb-stage{display:grid;place-items:center;padding:14px;border-radius:20px;background:var(--hb-soft);border:1px solid var(--hb-line)}',
      '.hb-stage canvas{display:block;width:auto;height:auto;max-width:100%;max-height:min(380px,44dvh);border-radius:12px;box-shadow:0 18px 40px -18px rgba(2,8,14,.55)}',
      '.hb-cut{margin:-4px 0 0;font-size:13px;color:var(--hb-muted);text-align:center}.hb-cut[hidden]{display:none}',
      '.hb-pick{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}',
      '.hb-seg{display:inline-flex;flex-wrap:wrap;justify-content:center;gap:3px;padding:3px;border-radius:22px;background:var(--hb-soft);border:1px solid var(--hb-line)}',
      '.hb-seg button{display:inline-flex;align-items:center;gap:7px;border:0;background:none;color:var(--hb-ink);border-radius:999px;padding:7px 12px;font:700 13.5px/1 "Sofia Sans",system-ui,sans-serif;cursor:pointer}',
      '.hb-seg button[aria-pressed="true"]{background:var(--hb-bg);box-shadow:0 1px 4px rgba(2,8,14,.18)}',
      '.hb-seg i{width:16px;height:16px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}.hb-dark .hb-seg i{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.4)}',
      '.hb-seg b{height:15px;border:2px solid currentColor;border-radius:3px;opacity:.75}',
      '.hb-picgo{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}',
      '.hb-main{display:flex;align-items:center;justify-content:center;gap:9px;min-height:52px;border:0;border-radius:16px;background:var(--hb-main);color:var(--hb-on-main);font:800 16px/1 "Sofia Sans",system-ui,sans-serif;cursor:pointer;text-decoration:none}',
      '.hb-main[hidden]{display:none}.hb-main:hover{filter:brightness(1.1)}.hb-main:disabled,.hb-main.is-wait{opacity:.55;pointer-events:none}',
      '.hb-main.hb-alt{background:var(--hb-bg);color:var(--hb-ink);box-shadow:inset 0 0 0 1.5px var(--hb-line)}',
      '.hb-card{display:grid;grid-template-columns:132px minmax(0,1fr);align-items:center;gap:14px;padding:8px 14px 8px 8px;border-radius:18px;border:1px solid var(--hb-line);background:var(--hb-soft);color:inherit;text-decoration:none}',
      '.hb-card[hidden]{display:none}',
      '.hb-card img{width:100%;height:auto;aspect-ratio:1200/630;object-fit:cover;border-radius:11px;display:block;background:#0B1A2A}',
      '.hb-card span{display:grid;gap:2px;min-width:0}.hb-card b{font:800 15.5px/1.25 "Sofia Sans",system-ui,sans-serif}',
      '.hb-card small{font-size:13px;color:var(--hb-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.hb-native{display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;border:0;border-radius:16px;background:var(--hb-main);color:var(--hb-on-main);font:800 16px/1 "Sofia Sans",system-ui,sans-serif;cursor:pointer}',
      '.hb-verse .hb-native{background:var(--hb-bg);color:var(--hb-ink);box-shadow:inset 0 0 0 1.5px var(--hb-line)}',
      '.hb-native[hidden]{display:none}.hb-native:hover{filter:brightness(1.1)}',
      '.hb-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}',
      '.hb-opt{display:grid;justify-items:center;gap:7px;padding:8px 2px 6px;border:0;border-radius:16px;background:transparent;color:inherit;text-decoration:none;font:inherit;cursor:pointer}',
      '.hb-opt:hover{background:var(--hb-soft)}',
      '.hb-ic{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;color:#0B1A2A;transition:transform .18s}',
      '.hb-opt:hover .hb-ic{transform:translateY(-2px)}.hb-opt.is-on .hb-ic{box-shadow:0 0 0 3px var(--hb-bg),0 0 0 5px currentColor}',
      '.hb-c1{background:#5BC2F7}.hb-c2{background:#7BD389}.hb-c3{background:#F4B33F}.hb-c4{background:#1877F2;color:#fff}.hb-c5{background:#B58BD8;color:#fff}',
      '.hb-lb{font:700 12.5px/1.15 "Sofia Sans",system-ui,sans-serif;text-align:center}',
      '.hb-say{margin:-6px 0 0;display:flex;align-items:center;justify-content:center;gap:6px;font:700 14px/1.3 "Sofia Sans",system-ui,sans-serif;color:var(--hb-link)}',
      '.hb-say:empty{display:none}.hb-say svg{width:18px;height:18px;flex:none}',
      '.hb-qr{display:grid;grid-template-columns:auto minmax(0,1fr);gap:16px;align-items:center;padding:14px;border-radius:18px;border:1px solid var(--hb-line)}',
      '.hb-qr[hidden]{display:none}',
      '.hb-qr-box{width:188px;height:188px;padding:10px;border-radius:14px;background:#fff;display:grid;place-items:center;font-size:13px;color:#4B5D6E;text-align:center}',
      '.hb-qr-box img,.hb-qr-box canvas{display:block;width:168px;height:168px}',
      '.hb-qr-txt{display:grid;gap:6px;align-content:center}.hb-qr-txt b{font:800 16px/1.25 "Sofia Sans",system-ui,sans-serif}.hb-qr-txt p{margin:0;color:var(--hb-muted);font-size:14.5px}',
      '.hb-qr-save{justify-self:start;margin-top:4px;color:var(--hb-link);font:800 14.5px/1.2 "Sofia Sans",system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px}',
      '.hb-qr-save[hidden]{display:none}',
      '.hb-url{display:grid;gap:6px}.hb-url label{font:700 13px/1 "Sofia Sans",system-ui,sans-serif;color:var(--hb-muted)}',
      '.hb-url input{width:100%;min-width:0;height:44px;padding:0 14px;border-radius:12px;border:1px solid var(--hb-line);background:var(--hb-soft);color:var(--hb-ink);font:600 14px/1 "Sofia Sans",system-ui,sans-serif}',
      '.hb-url input:focus{outline:3px solid var(--hb-sky);outline-offset:1px}',
      '.hb :focus-visible{outline:3px solid var(--hb-sky);outline-offset:2px}',
      '@media (max-width:560px){.hb,.hb.hb-verse{width:100%;max-width:100%;margin:auto 0 0;border-radius:24px 24px 0 0;max-height:94dvh}.hb[open]{animation-name:hb-up}',
      '.hb-in{padding:22px 16px calc(18px + env(safe-area-inset-bottom,0px));gap:14px}.hb-in::before{left:16px;right:16px}.hb-card{grid-template-columns:104px minmax(0,1fr)}',
      '.hb-stage{padding:10px}.hb-stage canvas{max-height:min(300px,35dvh)}.hb-seg button{padding:7px 10px}',
      '.hb-ic{width:50px;height:50px}.hb-qr{grid-template-columns:1fr;justify-items:center;text-align:center}.hb-qr-txt{justify-items:center}.hb-qr-save{justify-self:center}}',
      '@keyframes hb-up{from{transform:translateY(100%)}}',
      '@media (prefers-reduced-motion:reduce){.hb[open]{animation:none}.hb-ic{transition:none}}',
    ].join('\n');
    document.head.appendChild(s);
  }

  // open({ kind: 'app' })
  // open({ kind: 'verse', title, text, url, version: { id, short, name, notice, dir } })
  // open({ kind: 'words', title: who said it, kicker: 'PRAY WITH ME', text, url })  someone's own words, as a picture
  // open({ ..., style })  starts on that picture style
  // open({ kind: 'plan', url, plan: { id, name, about } })
  // open({ kind: 'page' })  the current page, from its title, description, picture and address
  // close()
  window.HTGBibleShare = {
    open: function (opts) {
      open(opts);
    },
    close: close,
    // draw(canvas, o, style, shape) -> Promise { cut }: the picture alone, once the fonts are in (the Family wall's cards)
    draw: function (cv, o, style, shape) {
      return fontsReady().then(function () {
        return drawPicture(cv, o, STYLES[style] ? style : 'night', SHAPES[shape] ? shape : 'square');
      });
    },
    // styles() -> [{ id, name, swatch }]
    styles: function () {
      return Object.keys(STYLES).map(function (k) {
        return { id: k, name: STYLES[k].name, swatch: STYLES[k].swatch };
      });
    },
    _draw: drawPicture,
  };
})();
