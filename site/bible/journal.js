/* God's Word Journal (window.HTGJournal): the prayer list, guided prayer time, and journal entries and SOAP studies.
   Stored with api.store under 'prayers' and 'journal'. Every quotation of Scripture in this file is the KJV. */
(function () {
  'use strict';
  if (window.HTGJournal) return;

  /* ---------- small helpers ---------- */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ESC[c];
    });
  }
  function $(s, el) {
    return (el || document).querySelector(s);
  }
  function $$(s, el) {
    return Array.prototype.slice.call((el || document).querySelectorAll(s));
  }
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function dayKey(d) {
    d = d || new Date();
    return (
      d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    );
  }
  function dayOfYear(d) {
    d = d || new Date();
    return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  }
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function niceDate(iso, withYear) {
    if (!iso) return '';
    var d = new Date(String(iso).length <= 10 ? iso + 'T12:00:00' : iso);
    if (isNaN(d)) return '';
    var now = new Date(),
      t = dayKey(d),
      today = dayKey(now),
      y = new Date(now);
    y.setDate(y.getDate() - 1);
    if (t === today) return 'Today';
    if (t === dayKey(y)) return 'Yesterday';
    if (now - d < 6 * 864e5 && now > d) return DAYS[d.getDay()];
    return (
      MONTHS[d.getMonth()] +
      ' ' +
      d.getDate() +
      (withYear || d.getFullYear() !== now.getFullYear() ? ', ' + d.getFullYear() : '')
    );
  }
  function paras(t) {
    return String(t || '')
      .split(/\n{2,}/)
      .map(function (p) {
        return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>';
      })
      .join('');
  }
  var reduce = false;
  try {
    reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {
    /* default */
  }

  // The app gives us its API when it mounts us; until then (or for tests) window.HTGBX.
  var API = null;
  function api() {
    return API || window.HTGBX || null;
  }
  function store() {
    var a = api();
    return a && a.store;
  }
  function load(key, fallback) {
    try {
      var s = store();
      if (s) {
        var v = s.get(key, null);
        if (v) return v;
      }
    } catch (e) {
      /* none */
    }
    return JSON.parse(JSON.stringify(fallback));
  }
  function save(key, value) {
    try {
      var s = store();
      if (s) s.set(key, value);
    } catch (e) {
      /* this visit only */
    }
  }
  function toast(t) {
    var a = api();
    if (a && a.toast) a.toast(t);
  }
  function night() {
    var a = api();
    try {
      if (a && a.night) return !!a.night();
    } catch (e) {
      /* fall through */
    }
    return document.body.classList.contains('bx-dark');
  }
  function speak(t, end) {
    var a = api();
    if (a && a.speak) {
      try {
        a.speak(t, end);
        return true;
      } catch (e) {
        /* none */
      }
    }
    return false;
  }
  function hush() {
    var a = api();
    if (a && a.stopSpeaking)
      try {
        a.stopSpeaking();
      } catch (e) {
        /* none */
      }
  }
  function refOf(x) {
    var a = api();
    if (!x) return null;
    if (typeof x === 'string') {
      x = x
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/\s+/g, ' ')
        .trim();
      var r = a && a.parseRef ? a.parseRef(x) : null;
      return r ? { b: r.b, c: r.c, v: r.v || 0, e: r.e || 0 } : null;
    }
    if (x.b) return { b: x.b, c: +x.c || 1, v: +x.v || 0, e: +x.e || 0 };
    return null;
  }
  function label(r) {
    var a = api();
    if (!r) return '';
    try {
      if (a && a.refLabel) return a.refLabel(r);
    } catch (e) {
      /* fall through */
    }
    return (
      (a && a.bookName ? a.bookName(r.b) : r.b) +
      ' ' +
      r.c +
      (r.v ? ':' + r.v + (r.e && r.e > r.v ? '–' + r.e : '') : '')
    );
  }
  function textsFor(refs) {
    var a = api();
    if (!a || !a.verseTexts)
      return Promise.resolve(
        refs.map(function () {
          return '';
        })
      );
    return a.verseTexts(refs).catch(function () {
      return refs.map(function () {
        return '';
      });
    });
  }
  function openRef(r) {
    var a = api();
    if (a && a.open && r) {
      closeModal();
      a.open(r);
    }
  }

  var I = {
    pray: '<path d="M12 3c-1.2 2.6-1.8 5-1.8 7.6V15l-3.7 2.4a1.5 1.5 0 0 0-.5 2L7 21h4.5l.5-6M12 3c1.2 2.6 1.8 5 1.8 7.6V15l3.7 2.4a1.5 1.5 0 0 1 .5 2L17 21h-4.5l-.5-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    book: '<path d="M4 5h11a3 3 0 0 1 3 3v12H7a3 3 0 0 1-3-3z"/><path d="M8 9h6M8 13h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    speak: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    next: '<path d="M9 18l6-6-6-6"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    pause: '<rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/>',
    play: '<path d="M8 5v14l11-7z"/>',
    note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>',
    link: '<path d="M10 13.5a4.5 4.5 0 0 0 6.4.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10.5a4.5 4.5 0 0 0-6.4-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',
  };
  function ic(d, cls) {
    return '<svg class="hj-ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  }

  /* ---------- Scripture for the prayer time (KJV, word for word) ---------- */
  function V(b, c, v, e, t) {
    return { r: { b: b, c: c, v: v, e: e || 0 }, kjv: t };
  }
  var PRAISE = [
    V(
      'PSA',
      100,
      4,
      0,
      'Enter into his gates with thanksgiving, and into his courts with praise: be thankful unto him, and bless his name.'
    ),
    V('PSA', 145, 3, 0, 'Great is the LORD, and greatly to be praised; and his greatness is unsearchable.'),
    V('PSA', 103, 1, 0, 'Bless the LORD, O my soul: and all that is within me, bless his holy name.'),
    V(
      'REV',
      4,
      11,
      0,
      'Thou art worthy, O Lord, to receive glory and honour and power: for thou hast created all things, and for thy pleasure they are and were created.'
    ),
    V('PSA', 34, 1, 0, 'I will bless the LORD at all times: his praise shall continually be in my mouth.'),
    V('PSA', 95, 6, 0, 'O come, let us worship and bow down: let us kneel before the LORD our maker.'),
    V('PSA', 96, 4, 0, 'For the LORD is great, and greatly to be praised: he is to be feared above all gods.'),
  ];
  var CONFESS = V(
    '1JN',
    1,
    9,
    0,
    'If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.'
  );
  var THANKS = [
    V('1TH', 5, 18, 0, 'In every thing give thanks: for this is the will of God in Christ Jesus concerning you.'),
    V('PSA', 107, 1, 0, 'O give thanks unto the LORD, for he is good: for his mercy endureth for ever.'),
    V('PSA', 118, 24, 0, 'This is the day which the LORD hath made; we will rejoice and be glad in it.'),
  ];
  var ASK = V(
    'JHN',
    14,
    13,
    14,
    'And whatsoever ye shall ask in my name, that will I do, that the Father may be glorified in the Son. If ye shall ask any thing in my name, I will do it.'
  );
  var LISTEN = [
    V(
      'PSA',
      46,
      10,
      0,
      'Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth.'
    ),
    V(
      'ISA',
      26,
      3,
      0,
      'Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee.'
    ),
    V('MAT', 11, 28, 0, 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.'),
    V(
      'PRO',
      3,
      5,
      6,
      'Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.'
    ),
    V(
      'JOS',
      1,
      9,
      0,
      'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.'
    ),
    V(
      'ISA',
      40,
      31,
      0,
      'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.'
    ),
    V(
      'JHN',
      15,
      5,
      0,
      'I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.'
    ),
    V(
      'PSA',
      62,
      8,
      0,
      'Trust in him at all times; ye people, pour out your heart before him: God is a refuge for us. Selah.'
    ),
  ];
  var FAITHFUL = V(
    'LAM',
    3,
    22,
    23,
    'It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.'
  );
  var FOR_ALL = V(
    '1TI',
    2,
    1,
    0,
    'I exhort therefore, that, first of all, supplications, prayers, intercessions, and giving of thanks, be made for all men;'
  );
  var BOLD = V(
    'HEB',
    4,
    16,
    0,
    'Let us therefore come boldly unto the throne of grace, that we may obtain mercy, and find grace to help in time of need.'
  );
  var WORDS = V(
    'PSA',
    19,
    14,
    0,
    'Let the words of my mouth, and the meditation of my heart, be acceptable in thy sight, O LORD, my strength, and my redeemer.'
  );
  function pick(list, salt) {
    return list[(dayOfYear() + (salt || 0)) % list.length];
  }

  var CATS = ['Family', 'Friends', 'Church', 'Health', 'Salvation', 'Work', 'Missions', 'Thanks', 'Other'];
  var CAT_NOTE = { Salvation: 'That they would come to know Jesus', Thanks: 'Giving thanks' };

  /* ---------- data ---------- */
  function prayersData() {
    var d = load('prayers', { v: 1, list: [], meta: {} });
    if (!Array.isArray(d.list)) d.list = [];
    d.meta = d.meta || {};
    return d;
  }
  function journalData() {
    var d = load('journal', { v: 1, list: [], meta: {} });
    if (!Array.isArray(d.list)) d.list = [];
    d.meta = d.meta || {};
    return d;
  }
  function savePrayers(d) {
    save('prayers', d);
    refreshAll();
  }
  function saveJournal(d) {
    save('journal', d);
    refreshAll();
  }
  function open(d) {
    return d.list.filter(function (p) {
      return !p.answered;
    });
  }
  function answeredList(d) {
    return d.list
      .filter(function (p) {
        return p.answered;
      })
      .sort(function (a, z) {
        return String(z.answered.at).localeCompare(String(a.answered.at));
      });
  }
  // How many to pray for today: three at least, enough that every request comes up within a week, at most seven.
  function howMany(n) {
    return Math.min(n, Math.min(7, Math.max(3, Math.ceil(n / 7))));
  }
  // Today's requests: the ones prayed for longest ago (never first), kept the same all day.
  function todays(d) {
    var list = open(d),
      want = howMany(list.length),
      today = dayKey(),
      m = d.meta.today;
    if (m && m.day === today && Array.isArray(m.ids)) {
      var kept = m.ids
        .map(function (id) {
          return list.filter(function (p) {
            return p.id === id;
          })[0];
        })
        .filter(Boolean);
      if (kept.length >= Math.min(want, list.length) || kept.length === list.length) return kept;
    }
    var ranked = list.slice().sort(function (a, z) {
      return (
        String(a.lastPrayed || '').localeCompare(String(z.lastPrayed || '')) ||
        String(a.created).localeCompare(String(z.created))
      );
    });
    var pickd = ranked.slice(0, want);
    d.meta.today = {
      day: today,
      ids: pickd.map(function (p) {
        return p.id;
      }),
    };
    save('prayers', d);
    return pickd;
  }
  function namesLine(list) {
    var n = list.map(function (p) {
      return p.who;
    });
    if (!n.length) return '';
    if (n.length === 1) return n[0];
    if (n.length === 2) return n[0] + ' and ' + n[1];
    return n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
  }

  /* ---------- the modal (forms, a verse to pray, an entry) ---------- */
  var modal = null,
    lastFocus = null;
  function openModal(title, html, o) {
    o = o || {};
    closeModal(true);
    lastFocus = document.activeElement;
    modal = document.createElement('div');
    modal.className = 'hj-modal' + (night() ? ' hj-dark' : '') + (o.wide ? ' hj-wide' : '');
    modal.innerHTML =
      '<div class="hj-scrim" data-hj-close></div><section class="hj-box" role="dialog" aria-modal="true" aria-labelledby="hjMH"><header class="hj-box-h"><h2 id="hjMH">' +
      esc(title) +
      '</h2><button type="button" class="hj-x" data-hj-close aria-label="Close">' +
      ic(I.x) +
      '</button></header><div class="hj-box-b">' +
      html +
      '</div></section>';
    document.body.appendChild(modal);
    document.documentElement.classList.add('hj-lock');
    modal.addEventListener('click', onClick);
    modal.addEventListener('input', onInput);
    modal.addEventListener('submit', onSubmit);
    var mine = modal;
    setTimeout(function () {
      if (modal !== mine) return;
      var f = $(o.focus || 'input:not([type=hidden]), textarea, button.hj-main', mine);
      if (f && window.innerWidth > 640) f.focus();
      else {
        var x = $('.hj-x', mine);
        if (x) x.focus();
      }
    }, 40);
    return $('.hj-box-b', modal);
  }
  function closeModal(quiet) {
    if (!modal) return;
    hush();
    modal.remove();
    modal = null;
    document.documentElement.classList.remove('hj-lock');
    if (!quiet && lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
  }

  /* ---------- prayer requests: add, edit, answer ---------- */
  function catChips(cur) {
    return (
      '<div class="hj-chips" role="radiogroup" aria-label="Kind of prayer">' +
      CATS.map(function (c) {
        return (
          '<button type="button" class="hj-chip" role="radio" aria-checked="' +
          (c === cur) +
          '" data-hj-cat="' +
          c +
          '">' +
          c +
          '</button>'
        );
      }).join('') +
      '</div>'
    );
  }
  function verseField(id, cur, lab) {
    return (
      '<label class="hj-f"><span>' +
      esc(lab) +
      ' <em>(optional)</em></span><input class="hj-in" id="' +
      id +
      '" data-hj-ref autocomplete="off" placeholder="e.g. Philippians 4:6" value="' +
      esc(cur ? label(cur) : '') +
      '"></label><div class="hj-refprev" data-hj-prev-for="' +
      id +
      '" aria-live="polite"></div>'
    );
  }
  function editPrayer(id, preset) {
    var d = prayersData(),
      p = id
        ? d.list.filter(function (x) {
            return x.id === id;
          })[0]
        : null;
    preset = preset || {};
    var cur = p || {
      who: preset.who || '',
      notes: preset.notes || '',
      cat: preset.cat || '',
      verse: preset.verse || null,
    };
    var box = openModal(
      p ? 'Edit prayer' : 'Add a prayer',
      '<form class="hj-form" data-hj-form="prayer" data-id="' +
        esc(p ? p.id : '') +
        '">' +
        '<label class="hj-f"><span>Who or what are you praying for?</span><input class="hj-in" name="who" required maxlength="80" placeholder="e.g. Mom’s surgery, my neighbor Dan, our church" value="' +
        esc(cur.who) +
        '"></label>' +
        '<div class="hj-f"><span id="hjCatL">Kind <em>(optional)</em></span>' +
        catChips(cur.cat) +
        '</div>' +
        '<label class="hj-f"><span>Notes <em>(optional)</em></span><textarea class="hj-in" name="notes" rows="3" maxlength="1000" placeholder="What to ask for, or how to pray">' +
        esc(cur.notes) +
        '</textarea></label>' +
        verseField('hjPV', cur.verse, 'A Scripture to pray') +
        '<div class="hj-row"><button type="submit" class="hj-btn hj-main">' +
        ic(I.check) +
        (p ? 'Save' : 'Add to my prayers') +
        '</button>' +
        (p
          ? '<button type="button" class="hj-btn hj-ghost hj-danger" data-hj-del="' + esc(p.id) + '">Remove</button>'
          : '') +
        '</div></form>'
    );
    if (cur.verse) previewRef($('#hjPV', box));
  }
  function answerPrayer(id) {
    var d = prayersData(),
      p = d.list.filter(function (x) {
        return x.id === id;
      })[0];
    if (!p) return;
    openModal(
      'God answered',
      '<p class="hj-lede">Write down how God answered your prayer for <b>' +
        esc(p.who) +
        '</b>, so you can look back and remember His faithfulness.</p>' +
        '<form class="hj-form" data-hj-form="answer" data-id="' +
        esc(p.id) +
        '">' +
        '<label class="hj-f"><span>How did God answer?</span><textarea class="hj-in" name="how" rows="4" maxlength="1500" placeholder="e.g. The surgery went well and she is home recovering.">' +
        esc(p.answered ? p.answered.how : '') +
        '</textarea></label>' +
        '<label class="hj-f"><span>When</span><input class="hj-in" type="date" name="at" value="' +
        esc(p.answered ? p.answered.at : dayKey()) +
        '" max="' +
        dayKey() +
        '"></label>' +
        '<div class="hj-row"><button type="submit" class="hj-btn hj-main hj-gold">' +
        ic(I.star) +
        'Mark answered</button></div></form>' +
        verseCard(FAITHFUL, 'hj-faith')
    );
    fillVerses(modal);
  }
  var prevT = null;
  function previewRef(input) {
    if (!input) return;
    var out = $('[data-hj-prev-for="' + input.id + '"]', input.closest('form') || document);
    if (!out) return;
    var v = input.value.trim(),
      r = v ? refOf(v) : null;
    if (!v) {
      out.innerHTML = '';
      return;
    }
    if (!r) {
      out.innerHTML = '<span class="hj-dim">Type a reference like John 3:16.</span>';
      return;
    }
    out.innerHTML = '<span class="hj-dim">' + esc(label(r)) + '…</span>';
    var want = v;
    textsFor([r]).then(function (t) {
      if (input.value.trim() !== want) return;
      out.innerHTML =
        '<blockquote class="hj-q"><span>' + esc(t[0] || '') + '</span><cite>' + esc(label(r)) + '</cite></blockquote>';
    });
  }

  /* ---------- a verse, shown in the reader's version (the KJV until it loads, or if it can't) ---------- */
  function verseCard(x, cls) {
    return (
      '<blockquote class="hj-q' +
      (cls ? ' ' + cls : '') +
      '" data-hj-verse="' +
      esc(JSON.stringify(x.r)) +
      '"><span>' +
      esc(x.kjv) +
      '</span><cite>' +
      esc(label(x.r)) +
      '</cite></blockquote>'
    );
  }
  function fillVerses(root) {
    var a = api();
    if (!root || !a || !a.verseTexts) return;
    var v = a.version ? a.version() : null;
    if (v && v.id === 'KJV') return; // already the KJV
    var els = $$('[data-hj-verse]', root);
    if (!els.length) return;
    var refs = els.map(function (el) {
      try {
        return JSON.parse(el.getAttribute('data-hj-verse'));
      } catch (e) {
        return null;
      }
    });
    textsFor(refs.filter(Boolean)).then(function (ts) {
      var k = 0;
      els.forEach(function (el, i) {
        if (!refs[i]) return;
        var t = ts[k++];
        if (t) {
          var s = $('span', el);
          if (s) s.textContent = t;
          var c = $('cite', el);
          if (c && v) c.textContent = label(refs[i]) + ' · ' + v.short;
        }
      });
    });
  }

  /* ---------- prayer time ---------- */
  var PT = null;
  function steps() {
    var d = prayersData(),
      list = todays(d);
    return [
      {
        k: 'come',
        h: 'Come near to God',
        p: 'Find a quiet place. Take a breath. You can come to your Father through Jesus, any time, just as you are.',
        v: BOLD,
      },
      {
        k: 'praise',
        h: 'Praise',
        p: 'Begin with who God is. Praise Him for His greatness, His goodness, and His love in Jesus Christ.',
        v: pick(PRAISE),
      },
      {
        k: 'confess',
        h: 'Confess',
        p: 'Tell the Lord honestly where you have sinned. Turn from it. The blood of Jesus covers it all, and He forgives.',
        v: CONFESS,
      },
      {
        k: 'thanks',
        h: 'Give thanks',
        p: 'Thank Him for three things from today, big or small. Thank Him for the cross and the empty tomb.',
        v: pick(THANKS, 2),
      },
      {
        k: 'ask',
        h: 'Ask',
        p: list.length
          ? 'Bring these needs to your Father, in Jesus’ name.'
          : 'Pray for your family, your church and its pastor, and someone who needs to know Jesus.',
        v: ASK,
        list: list,
      },
      {
        k: 'listen',
        h: 'Listen and read',
        p: 'God speaks to us through His Word. Read this slowly, twice. What does it show you about Him? What will you do with it today?',
        v: pick(LISTEN, 4),
      },
      { k: 'amen', h: 'Amen', p: 'Close in Jesus’ name.', v: WORDS },
    ];
  }
  var KICK = {
    come: 'Prayer time',
    praise: 'Worship',
    confess: 'Repent and be forgiven',
    thanks: 'Gratitude',
    ask: 'Pray for others',
    listen: 'God’s Word',
    amen: 'Close',
  };
  function startPrayer(o) {
    o = o || {};
    stopPrayer(true);
    PT = {
      i: 0,
      steps: steps(),
      mins: 0,
      left: 0,
      t: null,
      paused: false,
      done: false,
      from: document.activeElement,
      speaking: false,
      verse: o.verse || null,
    };
    if (PT.verse)
      PT.steps.splice(5, 1, {
        k: 'listen',
        h: 'Pray this verse',
        p: 'Pray these words back to God. Thank Him for what they show you of Him, and ask Him to make them true in your life, in Jesus’ name.',
        v: PT.verse,
      });
    var el = document.createElement('div');
    el.className = 'hj-pt' + (night() ? ' hj-dark' : '');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Prayer time');
    document.body.appendChild(el);
    document.documentElement.classList.add('hj-lock');
    PT.el = el;
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        stopPrayer();
      } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) {
        e.preventDefault();
        go(e.key === 'ArrowRight' ? 1 : -1);
      }
    });
    drawPT();
  }
  function stopPrayer(quiet) {
    if (!PT) return;
    clearInterval(PT.t);
    hush();
    var from = PT.from;
    PT.el.remove();
    PT = null;
    document.documentElement.classList.remove('hj-lock');
    if (!quiet && from && from.focus && document.contains(from)) from.focus();
  }
  function fmt(s) {
    s = Math.max(0, Math.ceil(s));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function tick() {
    if (!PT || PT.paused || !PT.mins) return;
    PT.left -= 1;
    var t = $('.hj-pt-time', PT.el),
      bar = $('.hj-pt-bar i', PT.el);
    if (t) t.textContent = PT.left > 0 ? fmt(PT.left) : 'Time’s up';
    if (bar) bar.style.width = Math.min(100, (1 - PT.left / (PT.mins * 60)) * 100) + '%';
    if (PT.left <= 0) {
      clearInterval(PT.t);
      PT.t = null;
      chime();
      var n = $('.hj-pt-note', PT.el);
      if (n) n.textContent = 'Your time is up. Stay as long as you like.';
    }
  }
  function chime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ac = new AC(),
        now = ac.currentTime;
      [523.25, 659.25, 783.99].forEach(function (f, i) {
        var o = ac.createOscillator(),
          g = ac.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now + i * 0.18);
        g.gain.exponentialRampToValueAtTime(0.08, now + i * 0.18 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.18 + 1.6);
        o.connect(g);
        g.connect(ac.destination);
        o.start(now + i * 0.18);
        o.stop(now + i * 0.18 + 1.7);
      });
      setTimeout(function () {
        try {
          ac.close();
        } catch (e) {
          /* closed */
        }
      }, 2500);
    } catch (e) {
      /* no sound here */
    }
  }
  function setTimer(m) {
    PT.mins = m;
    PT.left = m * 60;
    PT.paused = false;
    clearInterval(PT.t);
    PT.t = null;
    if (m) PT.t = setInterval(tick, 1000);
  }
  function go(dir) {
    if (!PT) return;
    var n = PT.i + dir;
    if (n < 0 || n >= PT.steps.length) return;
    hush();
    PT.speaking = false;
    PT.i = n;
    if (PT.steps[n].k === 'amen' && !PT.done) amen();
    drawPT(true);
  }
  // Amen: today's requests are prayed for, and today counts.
  function amen() {
    PT.done = true;
    var d = prayersData(),
      today = dayKey(),
      ids = (
        PT.steps.filter(function (s) {
          return s.k === 'ask';
        })[0].list || []
      ).map(function (p) {
        return p.id;
      });
    d.list.forEach(function (p) {
      if (ids.indexOf(p.id) >= 0) {
        p.lastPrayed = today;
        p.count = (p.count || 0) + 1;
      }
    });
    d.meta.prayed = d.meta.prayed || [];
    if (d.meta.prayed.indexOf(today) < 0) d.meta.prayed.push(today);
    d.meta.prayed = d.meta.prayed.slice(-400);
    d.meta.times = (d.meta.times || 0) + 1;
    save('prayers', d);
    var a = api(),
      res = null;
    try {
      if (a && a.activity) res = a.activity('pray', { requests: ids.length });
    } catch (e) {
      /* none */
    }
    PT.res = res || null;
    refreshAll();
  }
  function drawPT(focusTop) {
    var s = PT.steps[PT.i],
      last = PT.i === PT.steps.length - 1,
      first = PT.i === 0;
    var dots = PT.steps
      .map(function (x, i) {
        return '<i class="' + (i === PT.i ? 'on' : i < PT.i ? 'past' : '') + '" title="' + esc(x.h) + '"></i>';
      })
      .join('');
    var timer =
      first && !PT.mins
        ? '<div class="hj-pt-timer" role="group" aria-label="A gentle timer (optional)"><span>Timer</span>' +
          [0, 3, 5, 10]
            .map(function (m) {
              return (
                '<button type="button" data-hj-min="' +
                m +
                '" aria-pressed="' +
                (PT.mins === m) +
                '">' +
                (m ? m + ' min' : 'None') +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        : PT.mins
          ? '<div class="hj-pt-clock"><span class="hj-pt-time" aria-label="Time left">' +
            (PT.left > 0 ? fmt(PT.left) : 'Time’s up') +
            '</span><button type="button" class="hj-pt-mini" data-hj-pause aria-label="' +
            (PT.paused ? 'Resume the timer' : 'Pause the timer') +
            '">' +
            ic(PT.paused ? I.play : I.pause) +
            '</button><span class="hj-pt-bar"><i style="width:' +
            Math.min(100, (1 - PT.left / (PT.mins * 60)) * 100) +
            '%"></i></span></div>'
          : '';
    var ask =
      s.k === 'ask'
        ? s.list.length
          ? '<ul class="hj-pt-list">' +
            s.list
              .map(function (p) {
                return (
                  '<li><div class="hj-item-h"><b>' +
                  esc(p.who) +
                  '</b>' +
                  (p.cat ? '<span class="hj-tag">' + esc(p.cat) + '</span>' : '') +
                  '</div>' +
                  (p.notes ? '<p>' + esc(p.notes) + '</p>' : '') +
                  (p.verse ? '<p class="hj-pt-vref">' + ic(I.book) + esc(label(p.verse)) + '</p>' : '') +
                  '</li>'
                );
              })
              .join('') +
            '</ul>'
          : '<p class="hj-pt-empty">' +
            verseCard(FOR_ALL, 'hj-small') +
            '</p><button type="button" class="hj-btn hj-ghost" data-hj-add>' +
            ic(I.plus) +
            'Add someone to pray for</button>'
        : '';
    var amenHtml =
      s.k === 'amen'
        ? '<div class="hj-pt-amen"><span class="hj-pt-heart" aria-hidden="true">' +
          ic(I.heart) +
          '</span><p class="hj-pt-big">Amen.</p><p>' +
          (PT.res && PT.res.streak > 1
            ? 'That’s ' + PT.res.streak + ' days in a row with God. Keep going.'
            : 'Thank you for spending time with your Father today.') +
          '</p>' +
          (s.list && s.list.length ? '' : '') +
          '<div class="hj-row hj-center"><button type="button" class="hj-btn hj-main" data-hj-close-pt>Done</button><button type="button" class="hj-btn hj-ghost" data-hj-journal-pt>' +
          ic(I.pen) +
          'Write in my journal</button></div></div>'
        : '';
    PT.el.innerHTML =
      '<div class="hj-pt-in">' +
      '<header class="hj-pt-top"><div class="hj-pt-dots" aria-hidden="true">' +
      dots +
      '</div><span class="hj-pt-step">' +
      (PT.i + 1) +
      ' of ' +
      PT.steps.length +
      '</span><button type="button" class="hj-x" data-hj-close-pt aria-label="Close prayer time">' +
      ic(I.x) +
      '</button></header>' +
      '<main class="hj-pt-main" tabindex="-1">' +
      '<p class="hj-pt-k">' +
      esc(KICK[s.k] || 'Prayer time') +
      '</p>' +
      '<h2 class="hj-pt-h">' +
      esc(first ? s.h : s.h === 'Amen' ? 'In Jesus’ name' : s.h) +
      '</h2>' +
      (s.k !== 'amen' ? '<p class="hj-pt-p">' + esc(s.p) + '</p>' : '') +
      (s.k !== 'amen' ? verseCard(s.v, 'hj-pt-q') : '') +
      ask +
      amenHtml +
      timer +
      '<p class="hj-pt-note" aria-live="polite"></p>' +
      '</main>' +
      '<footer class="hj-pt-nav">' +
      '<button type="button" class="hj-btn hj-ghost" data-hj-go="-1"' +
      (first ? ' disabled' : '') +
      '>' +
      ic(I.back) +
      'Back</button>' +
      (s.k !== 'amen'
        ? '<button type="button" class="hj-btn hj-ghost hj-icon" data-hj-say aria-pressed="' +
          PT.speaking +
          '" aria-label="' +
          (PT.speaking ? 'Stop reading aloud' : 'Read this aloud') +
          '">' +
          ic(PT.speaking ? I.stop : I.speak) +
          '</button>'
        : '<span></span>') +
      (last
        ? '<span></span>'
        : '<button type="button" class="hj-btn hj-main" data-hj-go="1">' +
          (first ? 'Begin' : PT.steps[PT.i + 1].k === 'amen' ? 'Amen' : 'Next') +
          ic(I.next) +
          '</button>') +
      '</footer></div>';
    fillVerses(PT.el);
    if (focusTop !== false) {
      var m = $('.hj-pt-main', PT.el);
      if (m)
        setTimeout(function () {
          if (PT) {
            var b = $('[data-hj-go="1"]', PT.el) || $('[data-hj-close-pt].hj-main', PT.el);
            (b || m).focus({ preventScroll: true });
          }
        }, 30);
    }
  }
  function sayStep() {
    if (!PT) return;
    if (PT.speaking) {
      hush();
      PT.speaking = false;
      drawPT(false);
      return;
    }
    var s = PT.steps[PT.i],
      q = $('.hj-pt-q span', PT.el),
      t = s.h + '. ' + s.p + ' ' + (q ? q.textContent : s.v.kjv) + ' ' + label(s.v.r) + '.';
    if (s.k === 'ask' && s.list.length) t += ' Pray for ' + namesLine(s.list) + '.';
    var my = PT.i;
    if (
      speak(t, function () {
        if (PT && PT.i === my) {
          PT.speaking = false;
          var b = $('[data-hj-say]', PT.el);
          if (b) {
            b.setAttribute('aria-pressed', 'false');
            b.innerHTML = ic(I.speak);
            b.setAttribute('aria-label', 'Read this aloud');
          }
        }
      })
    ) {
      PT.speaking = true;
      var b = $('[data-hj-say]', PT.el);
      if (b) {
        b.setAttribute('aria-pressed', 'true');
        b.innerHTML = ic(I.stop);
        b.setAttribute('aria-label', 'Stop reading aloud');
      }
    } else toast('Reading aloud isn’t available here');
  }

  /* ---------- journal: an entry, or a SOAP study ---------- */
  function chipList(list) {
    return (list || [])
      .map(function (r, i) {
        return (
          '<span class="hj-vchip"><button type="button" class="hj-vgo" data-hj-open="' +
          esc(JSON.stringify(r)) +
          '">' +
          esc(label(r)) +
          '</button><button type="button" class="hj-vx" data-hj-unlink="' +
          i +
          '" aria-label="Remove ' +
          esc(label(r)) +
          '">' +
          ic(I.x) +
          '</button></span>'
        );
      })
      .join('');
  }
  var EDIT = null; // the entry being written: { id, verses }
  function editEntry(id, o) {
    o = o || {};
    var d = journalData(),
      e = id
        ? d.list.filter(function (x) {
            return x.id === id;
          })[0]
        : null;
    var soap = o.soap || (e && e.soap) ? true : false;
    var cur = e || {
      title: '',
      text: '',
      verses: o.ref ? [o.ref] : [],
      soap: soap ? { ref: o.ref || null, s: o.text || '', o: '', a: '', p: '' } : null,
    };
    EDIT = { id: e ? e.id : null, verses: (cur.verses || []).slice(), soapRef: cur.soap ? cur.soap.ref : null };
    var html;
    if (cur.soap) {
      var sr = cur.soap.ref;
      html =
        '<form class="hj-form hj-soap" data-hj-form="soap">' +
        '<p class="hj-lede">A simple way to study one passage: read it, notice what it says, live it out, and pray it back to God.</p>' +
        '<label class="hj-f"><span>Title</span><input class="hj-in" name="title" maxlength="120" placeholder="' +
        esc(sr ? label(sr) : 'e.g. Romans 8:28') +
        '" value="' +
        esc(cur.title) +
        '"></label>' +
        '<div class="hj-soap-step"><b class="hj-s-l">S</b><div><h3>Scripture</h3><p class="hj-dim">Write out the verse, or choose one.</p>' +
        verseField('hjSV', sr, 'The verse') +
        '<textarea class="hj-in hj-serif" name="s" rows="3" placeholder="The words of the verse">' +
        esc(cur.soap.s) +
        '</textarea></div></div>' +
        '<div class="hj-soap-step"><b class="hj-s-l">O</b><div><h3>Observation</h3><p class="hj-dim">What does it say? What does it show you about God, about Jesus, about people?</p><textarea class="hj-in" name="o" rows="4">' +
        esc(cur.soap.o) +
        '</textarea></div></div>' +
        '<div class="hj-soap-step"><b class="hj-s-l">A</b><div><h3>Application</h3><p class="hj-dim">How will you believe or live this out today? Be specific.</p><textarea class="hj-in" name="a" rows="4">' +
        esc(cur.soap.a) +
        '</textarea></div></div>' +
        '<div class="hj-soap-step"><b class="hj-s-l">P</b><div><h3>Prayer</h3><p class="hj-dim">Write a prayer back to God from this verse.</p><textarea class="hj-in" name="p" rows="4">' +
        esc(cur.soap.p) +
        '</textarea></div></div>' +
        '<div class="hj-row"><button type="submit" class="hj-btn hj-main">' +
        ic(I.check) +
        'Save</button>' +
        (e
          ? '<button type="button" class="hj-btn hj-ghost hj-danger" data-hj-delentry="' +
            esc(e.id) +
            '">Delete</button>'
          : '') +
        '</div></form>';
    } else {
      html =
        '<form class="hj-form" data-hj-form="entry">' +
        '<label class="hj-f"><span>Title</span><input class="hj-in" name="title" maxlength="120" placeholder="' +
        esc(niceDate(dayKey(), true)) +
        '" value="' +
        esc(cur.title) +
        '"></label>' +
        '<label class="hj-f"><span>What is God showing you?</span><textarea class="hj-in hj-big" name="text" rows="9" maxlength="20000" placeholder="Write freely. A thought from today’s reading, a prayer, something you’re thankful for.">' +
        esc(cur.text) +
        '</textarea></label>' +
        '<div class="hj-f"><span>Verses <em>(optional)</em></span><div class="hj-vchips" data-hj-chips>' +
        chipList(EDIT.verses) +
        '</div><div class="hj-addv"><input class="hj-in" id="hjEV" data-hj-ref autocomplete="off" placeholder="Add a verse, e.g. Psalm 23"><button type="button" class="hj-btn hj-ghost" data-hj-link>' +
        ic(I.plus) +
        'Add</button></div><div class="hj-refprev" data-hj-prev-for="hjEV" aria-live="polite"></div></div>' +
        '<div class="hj-row"><button type="submit" class="hj-btn hj-main">' +
        ic(I.check) +
        'Save</button>' +
        (e
          ? '<button type="button" class="hj-btn hj-ghost hj-danger" data-hj-delentry="' +
            esc(e.id) +
            '">Delete</button>'
          : '') +
        '</div></form>';
    }
    var box = openModal(
      e ? (cur.soap ? 'SOAP study' : 'Journal entry') : cur.soap ? 'New SOAP study' : 'New journal entry',
      html,
      { wide: true, focus: cur.soap && !sr ? '#hjSV' : 'textarea' }
    );
    if (cur.soap && sr) {
      var inp = $('#hjSV', box);
      previewRef(inp);
      if (!cur.soap.s)
        textsFor([sr]).then(function (t) {
          var ta = $('textarea[name=s]', box);
          if (ta && !ta.value) ta.value = t[0] || '';
        });
    }
  }
  function saveEntry(form, kind) {
    var d = journalData(),
      now = new Date().toISOString(),
      f = form.elements,
      e =
        EDIT && EDIT.id
          ? d.list.filter(function (x) {
              return x.id === EDIT.id;
            })[0]
          : null;
    var rec = e || { id: uid(), at: now };
    rec.up = now;
    if (kind === 'soap') {
      var r = refOf(f.hjSV ? f.hjSV.value : '') || (EDIT && EDIT.soapRef) || null;
      rec.soap = { ref: r, s: f.s.value.trim(), o: f.o.value.trim(), a: f.a.value.trim(), p: f.p.value.trim() };
      rec.title = f.title.value.trim() || (r ? label(r) : 'SOAP study');
      rec.verses = r ? [r] : [];
      rec.text = '';
      if (!rec.soap.s && !rec.soap.o && !rec.soap.a && !rec.soap.p) {
        toast('Write something first');
        return;
      }
    } else {
      rec.title = f.title.value.trim();
      rec.text = f.text.value.trim();
      rec.verses = (EDIT && EDIT.verses) || [];
      if (!rec.text && !rec.title) {
        toast('Write something first');
        return;
      }
      if (!rec.title) rec.title = niceDate(dayKey(), true);
    }
    if (!e) d.list.unshift(rec);
    var first = d.meta.lastDay !== dayKey();
    d.meta.lastDay = dayKey();
    saveJournal(d);
    closeModal();
    var a = api();
    if (first && a && a.activity)
      try {
        a.activity('journal', { id: rec.id });
      } catch (er) {
        /* none */
      }
    toast('Saved in your journal');
  }
  function viewEntry(id) {
    var d = journalData(),
      e = d.list.filter(function (x) {
        return x.id === id;
      })[0];
    if (!e) return;
    var body = e.soap
      ? ['s', 'o', 'a', 'p']
          .map(function (k) {
            var t = e.soap[k];
            if (!t) return '';
            return (
              '<div class="hj-soap-view"><b class="hj-s-l">' +
              k.toUpperCase() +
              '</b><div><h3>' +
              { s: 'Scripture', o: 'Observation', a: 'Application', p: 'Prayer' }[k] +
              '</h3>' +
              (k === 's'
                ? '<blockquote class="hj-q"><span>' +
                  esc(t) +
                  '</span>' +
                  (e.soap.ref ? '<cite>' + esc(label(e.soap.ref)) + '</cite>' : '') +
                  '</blockquote>'
                : paras(t)) +
              '</div></div>'
            );
          })
          .join('')
      : '<div class="hj-prose">' + paras(e.text) + '</div>';
    openModal(
      e.title || 'Journal entry',
      '<p class="hj-meta">' +
        esc(niceDate(e.at, true)) +
        (e.up && e.up.slice(0, 10) !== e.at.slice(0, 10) ? ' · edited ' + esc(niceDate(e.up)) : '') +
        '</p>' +
        body +
        ((e.verses || []).length
          ? '<div class="hj-vchips hj-read">' +
            e.verses
              .map(function (r) {
                return (
                  '<button type="button" class="hj-vgo" data-hj-open="' +
                  esc(JSON.stringify(r)) +
                  '">' +
                  ic(I.book) +
                  esc(label(r)) +
                  '</button>'
                );
              })
              .join('') +
            '</div>'
          : '') +
        '<div class="hj-row"><button type="button" class="hj-btn hj-main" data-hj-editentry="' +
        esc(e.id) +
        '">' +
        ic(I.edit) +
        'Edit</button></div>',
      { wide: true, focus: '[data-hj-editentry]' }
    );
  }

  /* ---------- pray this verse ---------- */
  function prayVerse(ref, text) {
    var r = refOf(ref);
    if (!r) return;
    var x = { r: r, kjv: String(text || '').trim() };
    openModal(
      'Pray this verse',
      '<blockquote class="hj-q hj-q-big"><span>' +
        esc(x.kjv || '…') +
        '</span><cite>' +
        esc(label(r)) +
        '</cite></blockquote>' +
        '<p class="hj-lede">Pray these words back to God. Thank Him for what they show you of Him, confess where you have fallen short, and ask Him to make them true in your life, in Jesus’ name.</p>' +
        '<div class="hj-row"><button type="button" class="hj-btn hj-main" data-hj-praynow="' +
        esc(JSON.stringify(r)) +
        '" data-text="' +
        esc(x.kjv) +
        '">' +
        ic(I.pray) +
        'Pray now</button><button type="button" class="hj-btn hj-ghost" data-hj-addverse="' +
        esc(JSON.stringify(r)) +
        '">' +
        ic(I.plus) +
        'Add to my prayers</button></div>'
    );
    if (!x.kjv)
      textsFor([r]).then(function (t) {
        if (modal) {
          var s = $('.hj-q span', modal);
          if (s) s.textContent = t[0] || '';
          var b = $('[data-hj-praynow]', modal);
          if (b) b.setAttribute('data-text', t[0] || '');
        }
      });
  }
  function journalVerse(ref, text) {
    var r = refOf(ref);
    if (!r) return;
    editEntry(null, { soap: true, ref: r, text: String(text || '').trim() });
  }

  /* ---------- the Journal tab ---------- */
  var ROOTS = [],
    CARDS = [],
    TAB = 'prayer',
    QUERY = '';
  try {
    TAB = localStorage.getItem('htg.bible.journal.tab') || 'prayer';
  } catch (e) {
    /* default */
  }
  function mount(el, a) {
    if (a) API = a;
    if (!el) return;
    if (ROOTS.indexOf(el) < 0) {
      ROOTS.push(el);
      el.addEventListener('click', onClick);
      el.addEventListener('input', onInput);
    }
    draw(el);
    if (a && a.on && !mount.hooked) {
      mount.hooked = true;
      try {
        a.on('theme', refreshAll);
        a.on('tab', function () {
          closeModal(true);
        });
        a.on('data', function (k) {
          if (k === 'prayers' || k === 'journal') refreshAll();
        });
      } catch (e) {
        /* no events */
      }
    }
  }
  function draw(el) {
    var d = prayersData(),
      j = journalData(),
      list = open(d),
      ans = answeredList(d),
      tl = todays(d);
    el.classList.add('hj');
    el.classList.toggle('hj-dark', night());
    if (TAB === 'notes' && !window.HTGNotes) TAB = 'journal';
    var seg =
      '<div class="hj-seg" role="tablist" aria-label="Journal sections">' +
      '<button type="button" role="tab" id="hjTabP" aria-controls="hjPaneP" aria-selected="' +
      (TAB === 'prayer') +
      '" data-hj-tab="prayer">' +
      ic(I.pray) +
      'Prayer</button>' +
      '<button type="button" role="tab" id="hjTabJ" aria-controls="hjPaneJ" aria-selected="' +
      (TAB === 'journal') +
      '" data-hj-tab="journal">' +
      ic(I.pen) +
      'Journal</button>' +
      (window.HTGNotes
        ? '<button type="button" role="tab" id="hjTabN" aria-controls="hjPaneN" aria-selected="' +
          (TAB === 'notes') +
          '" data-hj-tab="notes">' +
          ic(I.note) +
          'Notes</button>'
        : '') +
      '</div>';
    var prayer =
      '<section class="hj-pane" id="hjPaneP" role="tabpanel" aria-labelledby="hjTabP"' +
      (TAB !== 'prayer' ? ' hidden' : '') +
      '>' +
      '<div class="hj-hero"><div><p class="hj-k">Prayer time</p><h2>Come near to God</h2><p>' +
      (tl.length
        ? 'Praise, confess, give thanks, and pray for <b>' + esc(namesLine(tl)) + '</b> today.'
        : 'Praise, confess, give thanks, ask, and listen. About five quiet minutes with your Father.') +
      '</p></div>' +
      '<button type="button" class="hj-btn hj-main hj-big-btn" data-hj-start>' +
      ic(I.pray) +
      'Start prayer time</button></div>' +
      '<div class="hj-head"><h3>My prayers <span class="hj-count">' +
      list.length +
      '</span></h3><button type="button" class="hj-btn hj-ghost" data-hj-add>' +
      ic(I.plus) +
      'Add a prayer</button></div>' +
      (list.length
        ? '<ul class="hj-list">' +
          list
            .slice()
            .sort(function (x, y) {
              var ix = tl.indexOf(x),
                iy = tl.indexOf(y);
              return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy);
            })
            .map(function (p) {
              var today = tl.some(function (x) {
                return x.id === p.id;
              });
              return (
                '<li class="hj-item' +
                (today ? ' is-today' : '') +
                '"><div class="hj-item-t"><div class="hj-item-h"><b>' +
                esc(p.who) +
                '</b>' +
                (p.cat ? '<span class="hj-tag">' + esc(p.cat) + '</span>' : '') +
                (today ? '<span class="hj-tag hj-tag-sky">Today</span>' : '') +
                '</div>' +
                (p.notes ? '<p>' + esc(p.notes) + '</p>' : '') +
                (p.verse
                  ? '<button type="button" class="hj-vgo" data-hj-open="' +
                    esc(JSON.stringify(p.verse)) +
                    '">' +
                    ic(I.book) +
                    esc(label(p.verse)) +
                    '</button>'
                  : '') +
                '<small>' +
                (p.lastPrayed
                  ? 'Prayed ' + esc(niceDate(p.lastPrayed)) + (p.count > 1 ? ' · ' + p.count + ' times' : '')
                  : 'Added ' + esc(niceDate(p.created))) +
                '</small></div>' +
                '<div class="hj-item-a"><button type="button" class="hj-btn hj-ghost hj-sm" data-hj-answer="' +
                esc(p.id) +
                '">' +
                ic(I.check) +
                'Answered</button><button type="button" class="hj-btn hj-ghost hj-icon hj-sm" data-hj-edit="' +
                esc(p.id) +
                '" aria-label="Edit ' +
                esc(p.who) +
                '">' +
                ic(I.edit) +
                '</button></div></li>'
              );
            })
            .join('') +
          '</ul>'
        : '<div class="hj-empty"><p><b>Who can you pray for?</b> Add a name, a need, or something to thank God for. Each day a few come up in your prayer time, so everyone is prayed for over the week.</p>' +
          verseCard(FOR_ALL, 'hj-small') +
          '</div>') +
      '<div class="hj-head hj-faith-h"><h3>God is faithful <span class="hj-count">' +
      ans.length +
      '</span></h3></div>' +
      verseCard(FAITHFUL, 'hj-faith') +
      (ans.length
        ? '<ul class="hj-list hj-ans">' +
          ans
            .map(function (p) {
              return (
                '<li class="hj-item"><div class="hj-item-t"><b>' +
                ic(I.star, 'hj-gold-ic') +
                esc(p.who) +
                '</b><small>Answered ' +
                esc(niceDate(p.answered.at, true)) +
                '</small>' +
                (p.answered.how ? '<p class="hj-how">' + esc(p.answered.how) + '</p>' : '') +
                '</div>' +
                '<div class="hj-item-a"><button type="button" class="hj-btn hj-ghost hj-sm" data-hj-answer="' +
                esc(p.id) +
                '">' +
                ic(I.edit) +
                'Edit</button><button type="button" class="hj-btn hj-ghost hj-sm" data-hj-unanswer="' +
                esc(p.id) +
                '">Pray again</button></div></li>'
              );
            })
            .join('') +
          '</ul>'
        : '<p class="hj-dim hj-pad">When God answers a prayer, mark it Answered and write how. Your answered prayers gather here, a record of His faithfulness to look back on.</p>') +
      '</section>';
    var q = QUERY.trim().toLowerCase(),
      entries = j.list.filter(function (e) {
        if (!q) return true;
        var hay = [
          e.title,
          e.text,
          e.soap ? [e.soap.s, e.soap.o, e.soap.a, e.soap.p].join(' ') : '',
          (e.verses || []).map(label).join(' '),
        ]
          .join(' ')
          .toLowerCase();
        return q.split(/\s+/).every(function (w) {
          return hay.indexOf(w) >= 0;
        });
      });
    var journal =
      '<section class="hj-pane" id="hjPaneJ" role="tabpanel" aria-labelledby="hjTabJ"' +
      (TAB !== 'journal' ? ' hidden' : '') +
      '>' +
      '<div class="hj-two"><button type="button" class="hj-card-btn" data-hj-new>' +
      ic(I.pen) +
      '<b>New entry</b><span>Write what God is teaching you.</span></button>' +
      '<button type="button" class="hj-card-btn hj-soap-btn" data-hj-soap><span class="hj-soap-mark" aria-hidden="true">S·O·A·P</span><b>SOAP study</b><span>Scripture, Observation, Application, Prayer: study one verse.</span></button></div>' +
      (j.list.length
        ? '<label class="hj-search">' +
          ic(I.search) +
          '<span class="vh">Search my journal</span><input type="search" class="hj-in" data-hj-q placeholder="Search my journal" value="' +
          esc(QUERY) +
          '"></label>'
        : '') +
      (j.list.length
        ? entries.length
          ? '<ul class="hj-entries">' +
            entries
              .map(function (e) {
                var snip = e.soap ? e.soap.o || e.soap.a || e.soap.p || e.soap.s : e.text;
                return (
                  '<li><button type="button" class="hj-entry" data-hj-view="' +
                  esc(e.id) +
                  '"><span class="hj-entry-d">' +
                  esc(niceDate(e.at)) +
                  (e.soap ? ' · SOAP' : '') +
                  '</span><b>' +
                  esc(e.title || 'Untitled') +
                  '</b><span class="hj-entry-s">' +
                  esc(String(snip || '').slice(0, 180)) +
                  '</span>' +
                  ((e.verses || []).length
                    ? '<span class="hj-entry-v">' + ic(I.book) + esc(e.verses.map(label).join(' · ')) + '</span>'
                    : '') +
                  '</button></li>'
                );
              })
              .join('') +
            '</ul>'
          : '<p class="hj-dim hj-pad">Nothing in your journal matches “' + esc(QUERY) + '”.</p>'
        : '<div class="hj-empty"><p><b>Your journal is a place to remember.</b> Write what God shows you in His Word, your prayers, and what He has done. Try a SOAP study on a verse you love.</p>' +
          verseCard(WORDS, 'hj-small') +
          '</div>') +
      '</section>';
    el.innerHTML =
      '<div class="hj-wrap">' +
      seg +
      prayer +
      journal +
      (window.HTGNotes
        ? '<section class="hj-pane" id="hjPaneN" role="tabpanel" aria-labelledby="hjTabN"' +
          (TAB !== 'notes' ? ' hidden' : '') +
          '><div data-hn-root></div></section>'
        : '') +
      '<p class="hj-foot">Your prayers, journal and notes are kept on this device' +
      (window.HTGSync ? ', and in your account if you sign in to sync' : '') +
      '.</p></div>';
    fillVerses(el);
    var nr = $('[data-hn-root]', el);
    if (nr)
      try {
        window.HTGNotes.draw(nr, !!night());
      } catch (er) {
        /* notes couldn't draw */
      }
  }
  function todayCard(el, a) {
    if (a) API = a;
    if (!el) return;
    if (CARDS.indexOf(el) < 0) {
      CARDS.push(el);
      el.addEventListener('click', onClick);
    }
    var d = prayersData(),
      tl = todays(d),
      ans = answeredList(d)[0],
      prayedToday = (d.meta.prayed || []).indexOf(dayKey()) >= 0;
    el.classList.add('hj-today');
    el.classList.toggle('hj-dark', night());
    el.innerHTML =
      '<div class="hj-tc"><span class="hj-tc-ic" aria-hidden="true">' +
      ic(prayedToday ? I.check : I.pray) +
      '</span><div class="hj-tc-t"><p class="hj-k">Prayer</p>' +
      '<h3>' +
      (prayedToday
        ? 'You prayed today'
        : tl.length
          ? 'Pray for ' + (tl.length === 1 ? '1 person' : tl.length + ' people') + ' today'
          : 'Spend a few minutes in prayer') +
      '</h3>' +
      '<p>' +
      (tl.length ? esc(namesLine(tl)) : 'Praise, confess, give thanks, ask, and listen.') +
      '</p></div>' +
      '<div class="hj-tc-a"><button type="button" class="hj-btn hj-main" data-hj-start>' +
      ic(I.pray) +
      (prayedToday ? 'Pray again' : 'Start prayer time') +
      '</button>' +
      (!d.list.length
        ? '<button type="button" class="hj-btn hj-ghost" data-hj-add>' + ic(I.plus) + 'Add a prayer</button>'
        : '') +
      '</div></div>' +
      (ans
        ? '<div class="hj-tc-ans">' +
          ic(I.star, 'hj-gold-ic') +
          '<p><b>God answered:</b> ' +
          esc(ans.who) +
          (ans.answered.how
            ? '. ' + esc(ans.answered.how.slice(0, 140)) + (ans.answered.how.length > 140 ? '…' : '')
            : '') +
          ' <span class="hj-dim">(' +
          esc(niceDate(ans.answered.at)) +
          ')</span></p></div>'
        : '');
  }
  function refreshAll() {
    ROOTS = ROOTS.filter(function (el) {
      return document.contains(el);
    });
    CARDS = CARDS.filter(function (el) {
      return document.contains(el);
    });
    ROOTS.forEach(function (el) {
      var f = document.activeElement,
        isQ = f && f.hasAttribute && f.hasAttribute('data-hj-q') && el.contains(f),
        pos = isQ ? f.selectionStart : 0;
      draw(el);
      if (isQ) {
        var n = $('[data-hj-q]', el);
        if (n) {
          n.focus();
          try {
            n.setSelectionRange(pos, pos);
          } catch (e) {
            /* fine */
          }
        }
      }
    });
    CARDS.forEach(function (el) {
      todayCard(el);
    });
  }

  /* ---------- events ---------- */
  function onClick(e) {
    var t = e.target,
      b = t.closest('button, [data-hj-close]');
    if (!b) return;
    var d = b.dataset;
    if (d.hjClose != null) {
      closeModal();
      return;
    }
    if (d.hjClosePt != null) {
      stopPrayer();
      return;
    }
    if (d.hjTab) {
      TAB = d.hjTab;
      try {
        localStorage.setItem('htg.bible.journal.tab', TAB);
      } catch (er) {
        /* fine */
      }
      refreshAll();
      var nb = $('[data-hj-tab="' + TAB + '"]', b.closest('.hj'));
      if (nb) nb.focus();
      return;
    }
    if (d.hjStart != null) {
      closeModal(true);
      startPrayer();
      return;
    }
    if (d.hjAdd != null) {
      editPrayer(null);
      return;
    }
    if (d.hjEdit) {
      editPrayer(d.hjEdit);
      return;
    }
    if (d.hjAnswer) {
      answerPrayer(d.hjAnswer);
      return;
    }
    if (d.hjUnanswer) {
      var pd = prayersData();
      pd.list.forEach(function (p) {
        if (p.id === d.hjUnanswer) delete p.answered;
      });
      savePrayers(pd);
      toast('Back on your prayer list');
      return;
    }
    if (d.hjDel) {
      var dd = prayersData();
      dd.list = dd.list.filter(function (p) {
        return p.id !== d.hjDel;
      });
      savePrayers(dd);
      closeModal();
      toast('Removed');
      return;
    }
    if (d.hjCat) {
      $$('[data-hj-cat]', b.parentNode).forEach(function (x) {
        x.setAttribute('aria-checked', x === b && x.getAttribute('aria-checked') !== 'true' ? 'true' : 'false');
      });
      return;
    }
    if (d.hjMin != null) {
      setTimer(+d.hjMin);
      $$('[data-hj-min]', PT.el).forEach(function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      if (+d.hjMin) {
        go(1);
      }
      return;
    }
    if (d.hjPause != null) {
      PT.paused = !PT.paused;
      b.innerHTML = ic(PT.paused ? I.play : I.pause);
      b.setAttribute('aria-label', PT.paused ? 'Resume the timer' : 'Pause the timer');
      return;
    }
    if (d.hjGo) {
      go(+d.hjGo);
      return;
    }
    if (d.hjSay != null) {
      sayStep();
      return;
    }
    if (d.hjJournalPt != null) {
      stopPrayer(true);
      editEntry(null);
      return;
    }
    if (d.hjNew != null) {
      editEntry(null);
      return;
    }
    if (d.hjSoap != null) {
      editEntry(null, { soap: true });
      return;
    }
    if (d.hjView) {
      viewEntry(d.hjView);
      return;
    }
    if (d.hjEditentry) {
      editEntry(d.hjEditentry);
      return;
    }
    if (d.hjDelentry) {
      if (!window.confirm('Delete this journal entry?')) return;
      var jd = journalData();
      jd.list = jd.list.filter(function (x) {
        return x.id !== d.hjDelentry;
      });
      saveJournal(jd);
      closeModal();
      toast('Deleted');
      return;
    }
    if (d.hjOpen) {
      var r;
      try {
        r = JSON.parse(d.hjOpen);
      } catch (er) {
        r = null;
      }
      if (PT) stopPrayer(true);
      openRef(r);
      return;
    }
    if (d.hjLink != null) {
      var inp = $('#hjEV', modal),
        rr = inp && refOf(inp.value.trim());
      if (!rr) {
        toast('Type a reference like John 3:16');
        if (inp) inp.focus();
        return;
      }
      EDIT.verses.push(rr);
      $('[data-hj-chips]', modal).innerHTML = chipList(EDIT.verses);
      inp.value = '';
      previewRef(inp);
      inp.focus();
      return;
    }
    if (d.hjUnlink != null) {
      EDIT.verses.splice(+d.hjUnlink, 1);
      $('[data-hj-chips]', modal).innerHTML = chipList(EDIT.verses);
      return;
    }
    if (d.hjPraynow) {
      var pr;
      try {
        pr = JSON.parse(d.hjPraynow);
      } catch (er) {
        pr = null;
      }
      var txt = d.text || '';
      closeModal(true);
      if (pr) startPrayer({ verse: { r: pr, kjv: txt } });
      if (PT) {
        PT.i = 5;
        drawPT();
      }
      return;
    }
    if (d.hjAddverse) {
      var ar;
      try {
        ar = JSON.parse(d.hjAddverse);
      } catch (er) {
        ar = null;
      }
      editPrayer(null, { verse: ar });
      return;
    }
  }
  function onInput(e) {
    var t = e.target;
    if (t.hasAttribute('data-hj-q')) {
      QUERY = t.value;
      refreshAll();
      return;
    }
    if (t.hasAttribute('data-hj-ref')) {
      clearTimeout(prevT);
      prevT = setTimeout(function () {
        previewRef(t);
      }, 350);
    }
  }
  function onSubmit(e) {
    var f = e.target,
      k = f.getAttribute('data-hj-form');
    if (!k) return;
    e.preventDefault();
    if (k === 'prayer') {
      var d = prayersData(),
        id = f.getAttribute('data-id'),
        p = id
          ? d.list.filter(function (x) {
              return x.id === id;
            })[0]
          : null;
      var who = f.elements.who.value.trim();
      if (!who) {
        f.elements.who.focus();
        return;
      }
      var catEl = $('[data-hj-cat][aria-checked="true"]', f),
        cat = catEl ? catEl.getAttribute('data-hj-cat') : '';
      var vr = f.elements.hjPV ? refOf(f.elements.hjPV.value.trim()) : null;
      if (f.elements.hjPV && f.elements.hjPV.value.trim() && !vr) {
        toast('That verse reference wasn’t recognized');
        f.elements.hjPV.focus();
        return;
      }
      var rec = p || { id: uid(), created: dayKey() };
      rec.who = who;
      rec.cat = cat || '';
      rec.notes = f.elements.notes.value.trim();
      rec.verse = vr || null;
      if (!p) d.list.push(rec);
      if (!p && d.meta.today && d.meta.today.day === dayKey() && d.meta.today.ids.length < howMany(open(d).length))
        d.meta.today.ids.push(rec.id);
      savePrayers(d);
      closeModal();
      toast(p ? 'Saved' : 'Added to your prayers');
      if (PT) {
        var ask = PT.steps.filter(function (x) {
          return x.k === 'ask';
        })[0];
        ask.list = todays(prayersData());
        ask.p = ask.list.length ? 'Bring these needs to your Father, in Jesus’ name.' : ask.p;
        drawPT(false);
      }
      return;
    }
    if (k === 'answer') {
      var ad = prayersData(),
        ap = ad.list.filter(function (x) {
          return x.id === f.getAttribute('data-id');
        })[0];
      if (!ap) return;
      ap.answered = { at: f.elements.at.value || dayKey(), how: f.elements.how.value.trim() };
      savePrayers(ad);
      closeModal();
      toast('Praise God! Added to “God is faithful.”');
      return;
    }
    if (k === 'entry' || k === 'soap') saveEntry(f, k);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal) {
      e.preventDefault();
      closeModal();
    }
  });

  function stats() {
    var d = prayersData(),
      j = journalData();
    return {
      prayers: open(d).length,
      answered: answeredList(d).length,
      entries: j.list.length,
      prayerTimes: d.meta.times || 0,
    };
  }

  // mount(el, api), todayCard(el, api), prayVerse(ref, text), journalVerse(ref, text),
  // stats() -> { prayers, answered, entries }
  window.HTGJournal = {
    mount: mount,
    todayCard: todayCard,
    prayVerse: prayVerse,
    journalVerse: journalVerse,
    stats: stats,
    startPrayer: function () {
      startPrayer();
    },
    addPrayer: function (preset) {
      editPrayer(null, preset);
    },
  };
})();
