/* God's Word daily rhythm (window.HTGRhythm): up to three short moments with God a day, their reminders (Web Push
   and a calendar file) and Design your study. Stored under api.store keys 'rhythm' and 'push' (never synced). */
(function () {
  'use strict';
  if (window.HTGRhythm) return;

  var VC =
    'GEN:31,25,24,26,32,22,24,22,29,32,32,20,18,24,21,16,27,33,38,18,34,24,20,67,34,35,46,22,35,43,55,32,20,31,29,43,36,30,23,23,57,38,34,34,28,34,31,22,33,26|' +
    'EXO:22,25,22,31,23,30,25,32,35,29,10,51,22,31,27,36,16,27,25,26,36,31,33,18,40,37,21,43,46,38,18,35,23,35,35,38,29,31,43,38|' +
    'LEV:17,16,17,35,19,30,38,36,24,20,47,8,59,57,33,34,16,30,37,27,24,33,44,23,55,46,34|' +
    'NUM:54,34,51,49,31,27,89,26,23,36,35,16,33,45,41,50,13,32,22,29,35,41,30,25,18,65,23,31,40,16,54,42,56,29,34,13|' +
    'DEU:46,37,29,49,33,25,26,20,29,22,32,32,18,29,23,22,20,22,21,20,23,30,25,22,19,19,26,68,29,20,30,52,29,12|' +
    'JOS:18,24,17,24,15,27,26,35,27,43,23,24,33,15,63,10,18,28,51,9,45,34,16,33|' +
    'JDG:36,23,31,24,31,40,25,35,57,18,40,15,25,20,20,31,13,31,30,48,25|RUT:22,23,18,22|' +
    '1SA:28,36,21,22,12,21,17,22,27,27,15,25,23,52,35,23,58,30,24,42,15,23,29,22,44,25,12,25,11,31,13|' +
    '2SA:27,32,39,12,25,23,29,18,13,19,27,31,39,33,37,23,29,33,43,26,22,51,39,25|' +
    '1KI:53,46,28,34,18,38,51,66,28,29,43,33,34,31,34,34,24,46,21,43,29,53|' +
    '2KI:18,25,27,44,27,33,20,29,37,36,21,21,25,29,38,20,41,37,37,21,26,20,37,20,30|' +
    '1CH:54,55,24,43,26,81,40,40,44,14,47,40,14,17,29,43,27,17,19,8,30,19,32,31,31,32,34,21,30|' +
    '2CH:17,18,17,22,14,42,22,18,31,19,23,16,22,15,19,14,19,34,11,37,20,12,21,27,28,23,9,27,36,27,21,33,25,33,27,23|' +
    'EZR:11,70,13,24,17,22,28,36,15,44|NEH:11,20,32,23,19,19,73,18,38,39,36,47,31|EST:22,23,15,17,14,14,10,17,32,3|' +
    'JOB:22,13,26,21,27,30,21,22,35,22,20,25,28,22,35,22,16,21,29,29,34,30,17,25,6,14,23,28,25,31,40,22,33,37,16,33,24,41,30,24,34,17|' +
    'PSA:6,12,8,8,12,10,17,9,20,18,7,8,6,7,5,11,15,50,14,9,13,31,6,10,22,12,14,9,11,12,24,11,22,22,28,12,40,22,13,17,13,11,5,26,17,11,9,14,20,23,19,9,6,7,23,13,11,11,17,12,8,12,11,10,13,20,7,35,36,5,24,20,28,23,10,12,20,72,13,19,16,8,18,12,13,17,7,18,52,17,16,15,5,23,11,13,12,9,9,5,8,28,22,35,45,48,43,13,31,7,10,10,9,8,18,19,2,29,176,7,8,9,4,8,5,6,5,6,8,8,3,18,3,3,21,26,9,8,24,13,10,7,12,15,21,10,20,14,9,6|' +
    'PRO:33,22,35,27,23,35,27,36,18,32,31,28,25,35,33,33,28,24,29,30,31,29,35,34,28,28,27,28,27,33,31|' +
    'ECC:18,26,22,16,20,12,29,17,18,20,10,14|SNG:17,17,11,16,16,13,13,14|' +
    'ISA:31,22,26,6,30,13,25,22,21,34,16,6,22,32,9,14,14,7,25,6,17,25,18,23,12,21,13,29,24,33,9,20,24,17,10,22,38,22,8,31,29,25,28,28,25,13,15,22,26,11,23,15,12,17,13,12,21,14,21,22,11,12,19,12,25,24|' +
    'JER:19,37,25,31,31,30,34,22,26,25,23,17,27,22,21,21,27,23,15,18,14,30,40,10,38,24,22,17,32,24,40,44,26,22,19,32,21,28,18,16,18,22,13,30,5,28,7,47,39,46,64,34|' +
    'LAM:22,22,66,22,22|' +
    'EZK:28,10,27,17,17,14,27,18,11,22,25,28,23,23,8,63,24,32,14,49,32,31,49,27,17,21,36,26,21,26,18,32,33,31,15,38,28,23,29,49,26,20,27,31,25,24,23,35|' +
    'DAN:21,49,30,37,31,28,28,27,27,21,45,13|HOS:11,23,5,19,15,11,16,14,17,15,12,14,16,9|JOL:20,32,21|' +
    'AMO:15,16,15,13,27,14,17,14,15|OBA:21|JON:17,10,10,11|MIC:16,13,12,13,15,16,20|NAM:15,13,19|HAB:17,20,19|' +
    'ZEP:18,15,20|HAG:15,23|ZEC:21,13,10,14,11,15,14,23,17,12,17,14,9,21|MAL:14,17,18,6|' +
    'MAT:25,23,17,25,48,34,29,34,38,42,30,50,58,36,39,28,27,35,30,34,46,46,39,51,46,75,66,20|' +
    'MRK:45,28,35,41,43,56,37,38,50,52,33,44,37,72,47,20|' +
    'LUK:80,52,38,44,39,49,50,56,62,42,54,59,35,35,32,31,37,43,48,47,38,71,56,53|' +
    'JHN:51,25,36,54,47,71,53,59,41,42,57,50,38,31,27,33,26,40,42,31,25|' +
    'ACT:26,47,26,37,42,15,60,40,43,48,30,25,52,28,41,40,34,28,41,38,40,30,35,27,27,32,44,31|' +
    'ROM:32,29,31,25,21,23,25,39,33,21,36,21,14,23,33,27|1CO:31,16,23,21,13,20,40,13,27,33,34,31,13,40,58,24|' +
    '2CO:24,17,18,18,21,18,16,24,15,18,33,21,14|GAL:24,21,29,31,26,18|EPH:23,22,21,32,33,24|PHP:30,30,21,23|' +
    'COL:29,23,25,18|1TH:10,20,13,18,28|2TH:12,17,18|1TI:20,15,16,16,25,21|2TI:18,26,17,22|TIT:16,15,15|PHM:25|' +
    'HEB:14,18,19,16,14,20,28,13,28,39,40,29,25|JAS:27,26,18,17,20|1PE:25,25,22,19,14|2PE:21,22,18|1JN:10,29,24,21,21|' +
    '2JN:13|3JN:14|JUD:25|REV:20,29,22,11,14,17,17,13,21,11,19,17,18,20,8,21,18,24,21,15,27,21';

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
  var API = null;
  function api() {
    return API || window.HTGBX || null;
  }
  function useApi(a) {
    if (a) API = a;
    return api();
  }
  var memStore = {};
  function sget(k, d) {
    var a = api();
    try {
      if (a && a.store) {
        var v = a.store.get(k, d);
        return v == null ? d : v;
      }
    } catch (e) {
      /* fall through */
    }
    try {
      var raw = localStorage.getItem('htg.bible.' + k);
      return raw == null ? (k in memStore ? memStore[k] : d) : JSON.parse(raw);
    } catch (e) {
      return k in memStore ? memStore[k] : d;
    }
  }
  function sset(k, v) {
    memStore[k] = v;
    var a = api();
    try {
      if (a && a.store) {
        a.store.set(k, v);
        return;
      }
    } catch (e) {
      /* fall through */
    }
    try {
      localStorage.setItem('htg.bible.' + k, JSON.stringify(v));
    } catch (e) {
      /* this visit only */
    }
  }
  function ACCOUNTS() {
    return String(window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/+$/, '');
  }
  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function addDays(d, n) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
    return x;
  }
  function doy(d) {
    d = d || new Date();
    return Math.round(
      (new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12) - new Date(d.getFullYear(), 0, 0, 12)) / 864e5
    );
  }
  function minsOf(t) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(t || ''));
    return m ? +m[1] * 60 + +m[2] : 0;
  }
  function nowMins() {
    var d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }
  function clock(t) {
    var m = minsOf(t),
      h = Math.floor(m / 60),
      mm = m % 60;
    return (h % 12 || 12) + ':' + pad(mm) + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  function toast(t) {
    var a = api();
    if (a && a.toast) a.toast(t);
  }
  function reduced() {
    try {
      return matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      return false;
    }
  }

  /* ---------- the books and their verses ---------- */
  var CH = {},
    ORDER = [];
  VC.split('|').forEach(function (p) {
    var i = p.indexOf(':'),
      code = p.slice(0, i);
    ORDER.push(code);
    CH[code] = p
      .slice(i + 1)
      .split(',')
      .map(Number);
  });
  var NT0 = ORDER.indexOf('MAT');
  function bookName(code) {
    var a = api();
    try {
      if (a && a.bookName) {
        var n = a.bookName(code);
        if (n && n !== code) return n;
      }
    } catch (e) {
      /* below */
    }
    var B = window.HTGBible && window.HTGBible.BOOKS;
    if (B) for (var i = 0; i < B.length; i++) if (B[i][1] === code) return B[i][0];
    return code;
  }
  function verses(b, c) {
    return (CH[b] && CH[b][c - 1]) || 0;
  }
  // 'PHP 1:1-11', 'PSA 23', 'MAT 5-7', 'REV 19:11-20:6', and names ('Psalm 23', '1 John 1:9') through the app.
  function parse(r) {
    var m = /^([1-3A-Z]{3}) (\d+)(?::(\d+))?(?:-(?:(\d+):)?(\d+))?$/.exec(String(r || '').trim());
    if (m && CH[m[1]]) {
      var b = m[1],
        c1 = +m[2];
      if (!m[3]) {
        var c2 = m[5] ? +m[5] : c1;
        return { b: b, c: c1, v: 1, c2: c2, e: verses(b, c2) };
      }
      var v1 = +m[3],
        cc = m[4] ? +m[4] : c1,
        v2 = m[5] ? +m[5] : v1;
      return { b: b, c: c1, v: v1, c2: cc, e: v2 };
    }
    var a = api(),
      x = null;
    try {
      x = a && a.parseRef ? a.parseRef(r) : null;
    } catch (e) {
      x = null;
    }
    if (!x && window.HTGBible) {
      var y = window.HTGBible.parse(String(r || ''));
      if (y) x = { b: y.b, c: y.c1, v: y.v1, e: y.c2 === y.c1 ? y.v2 : null, c2: y.c2 };
    }
    if (!x || !CH[x.b]) return null;
    var vv = x.v || 1,
      c2x = x.c2 || x.c,
      ee = x.e || (x.v ? x.v : verses(x.b, c2x));
    return { b: x.b, c: x.c, v: vv, c2: c2x, e: ee };
  }
  // Every verse of a passage, as [{ b, c, v }]
  function each(p) {
    var out = [];
    for (var c = p.c; c <= (p.c2 || p.c); c++) {
      var from = c === p.c ? p.v : 1,
        to = c === (p.c2 || p.c) ? p.e : verses(p.b, c);
      for (var v = from; v <= to; v++) out.push({ b: p.b, c: c, v: v });
    }
    return out;
  }
  function label(p) {
    var n = p.b === 'PSA' && (p.c2 || p.c) === p.c ? 'Psalm' : bookName(p.b),
      dash = '–';
    if ((p.c2 || p.c) !== p.c)
      return p.v === 1 && p.e === verses(p.b, p.c2)
        ? n + ' ' + p.c + dash + p.c2
        : n + ' ' + p.c + ':' + p.v + dash + p.c2 + ':' + p.e;
    if (p.v === 1 && p.e === verses(p.b, p.c)) return n + ' ' + p.c;
    return n + ' ' + p.c + ':' + p.v + (p.e > p.v ? dash + p.e : '');
  }
  function code(p) {
    if ((p.c2 || p.c) !== p.c)
      return p.v === 1 && p.e === verses(p.b, p.c2)
        ? p.b + ' ' + p.c + '-' + p.c2
        : p.b + ' ' + p.c + ':' + p.v + '-' + p.c2 + ':' + p.e;
    if (p.v === 1 && p.e === verses(p.b, p.c)) return p.b + ' ' + p.c;
    return p.b + ' ' + p.c + ':' + p.v + (p.e > p.v ? '-' + p.e : '');
  }
  function count(p) {
    return each(p).length;
  }
  // The passage's verses in the reader's own version: [{ n, t }]
  function fetchVerses(p) {
    var a = api(),
      list = each(p);
    if (!a || !a.verseTexts)
      return Promise.resolve(
        list.map(function (x) {
          return { c: x.c, n: x.v, t: '' };
        })
      );
    return a
      .verseTexts(
        list.map(function (x) {
          return { b: x.b, c: x.c, v: x.v };
        })
      )
      .then(
        function (ts) {
          return list.map(function (x, i) {
            return { c: x.c, n: x.v, t: String((ts && ts[i]) || '').trim() };
          });
        },
        function () {
          return list.map(function (x) {
            return { c: x.c, n: x.v, t: '' };
          });
        }
      );
  }

  /* ---------- what a moment can hold ---------- */
  var MOMENTS = [
    {
      id: 'morning',
      name: 'Morning',
      when: 'with breakfast',
      title: 'Breakfast with God',
      time: '07:00',
      what: 'devotion',
      len: 2,
    },
    { id: 'midday', name: 'Midday', when: 'at lunch', title: 'Lunch with God', time: '12:00', what: 'psalm', len: 2 },
    {
      id: 'evening',
      name: 'Evening',
      when: 'before bed',
      title: 'Bedtime with God',
      time: '21:00',
      what: 'pray',
      len: 5,
    },
  ];
  var WHATS = [
    { id: 'devotion', label: 'Today’s devotion', short: 'Devotion' },
    { id: 'reading', label: 'Today’s reading', short: 'Reading' },
    { id: 'psalm', label: 'A Psalm or Proverb', short: 'Psalm or Proverb' },
    { id: 'pray', label: 'Pray', short: 'Pray' },
    { id: 'memorize', label: 'Memory review', short: 'Memory review' },
  ];
  var LENS = [2, 5, 10];
  var ICON = {
    morning:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18M5.5 18a6.5 6.5 0 0 1 13 0M12 3v4M4.2 8.2l2.1 2.1M19.8 8.2l-2.1 2.1M1.5 14h2.5M20 14h2.5"/></svg>',
    midday:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>',
    evening:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    listen:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h11a3 3 0 0 1 3 3v12H7a3 3 0 0 1-3-3z"/><path d="M8 9h6M8 13h6"/></svg>',
    spark:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/></svg>',
  };
  function momentDef(id) {
    return MOMENTS.filter(function (m) {
      return m.id === id;
    })[0];
  }
  function whatDef(id) {
    return (
      WHATS.filter(function (w) {
        return w.id === id;
      })[0] || WHATS[0]
    );
  }

  /* ---------- the person's rhythm ---------- */
  function state() {
    var s = sget('rhythm', null);
    if (!s || typeof s !== 'object') s = {};
    s.v = 1;
    s.moments = s.moments || {};
    MOMENTS.forEach(function (m) {
      var x = s.moments[m.id] || {};
      s.moments[m.id] = {
        on: !!x.on,
        time: /^\d{1,2}:\d{2}$/.test(x.time || '') ? x.time : m.time,
        what: whatDef(x.what || m.what).id,
        len: LENS.indexOf(+x.len) >= 0 ? +x.len : m.len,
      };
    });
    s.done = s.done || {};
    return s;
  }
  function save(s, why) {
    var keep = {},
      cut = dayKey(addDays(new Date(), -14));
    Object.keys(s.done || {}).forEach(function (d) {
      if (d >= cut) keep[d] = s.done[d];
    });
    s.done = keep;
    sset('rhythm', s);
    if (why !== 'done') {
      saveForWorker(s);
      laterPushSync();
    }
    redrawAll();
  }
  function onMoments(s) {
    return MOMENTS.filter(function (m) {
      return s.moments[m.id].on;
    });
  }
  function doneToday(s, id) {
    return !!(s.done[dayKey()] || {})[id];
  }

  /* ---------- today's content for a moment ---------- */
  // A Psalm by length (short ones for 2 minutes), and Proverbs by the day of the month.
  var PS2 = [
    'PSA 1',
    'PSA 23',
    'PSA 121',
    'PSA 100',
    'PSA 4',
    'PSA 13',
    'PSA 15',
    'PSA 67',
    'PSA 93',
    'PSA 117',
    'PSA 123',
    'PSA 125',
    'PSA 127',
    'PSA 128',
    'PSA 130',
    'PSA 131',
    'PSA 133',
    'PSA 134',
    'PSA 3',
    'PSA 11',
    'PSA 70',
    'PSA 150',
    'PSA 46:1-7',
    'PSA 8',
  ];
  var PS5 = [
    'PSA 23',
    'PSA 46',
    'PSA 27:1-8',
    'PSA 16',
    'PSA 19:1-14',
    'PSA 24',
    'PSA 32',
    'PSA 34:1-10',
    'PSA 42',
    'PSA 62',
    'PSA 63',
    'PSA 84',
    'PSA 90:1-12',
    'PSA 91',
    'PSA 95',
    'PSA 96',
    'PSA 98',
    'PSA 103:1-14',
    'PSA 111',
    'PSA 113',
    'PSA 121',
    'PSA 138',
    'PSA 139:1-12',
    'PSA 145:1-13',
    'PSA 146',
    'PSA 147:1-11',
    'PSA 148',
    'PSA 40:1-10',
    'PSA 51:1-12',
    'PSA 86:1-13',
  ];
  var PS10 = [
    'PSA 27',
    'PSA 34',
    'PSA 37:1-24',
    'PSA 40',
    'PSA 51',
    'PSA 86',
    'PSA 91',
    'PSA 103',
    'PSA 107:1-22',
    'PSA 116',
    'PSA 118:1-24',
    'PSA 119:1-24',
    'PSA 119:97-120',
    'PSA 136',
    'PSA 139',
    'PSA 145',
    'PSA 18:1-24',
    'PSA 33',
    'PSA 63',
    'PSA 84',
    'PSA 90',
    'PSA 104:1-24',
    'PSA 31:1-24',
    'PSA 25',
  ];
  function psalmFor(date, len) {
    var d = doy(date),
      list = len >= 10 ? PS10 : len >= 5 ? PS5 : PS2;
    if (d % 2 === 1) return { kind: 'psalm', p: parse(list[Math.floor(d / 2) % list.length]) };
    var ch = Math.min(31, date.getDate()),
      cap = len >= 10 ? 99 : len >= 5 ? 12 : 6,
      n = verses('PRO', ch);
    return { kind: 'proverb', p: { b: 'PRO', c: ch, v: 1, c2: ch, e: Math.min(n, cap) } };
  }
  // The same devotion the Today tab shows (app.js: the usable devotions, by day of the year).
  function devotionFor(date) {
    var list = Array.isArray(window.HTG_DEVOTIONS)
      ? window.HTG_DEVOTIONS.filter(function (d) {
          return d && d.title && parse(d.ref);
        })
      : [];
    if (!list.length) return null;
    date = date || new Date();
    return list[Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 864e5) % list.length];
  }
  function readingFor() {
    var a = api(),
      out = [];
    try {
      var plans = a && a.plans ? a.plans() : [];
      (plans || []).forEach(function (pl) {
        var items = pl.today || pl.readings || pl.todays || pl.refs || [];
        if (!Array.isArray(items)) items = [items];
        items.forEach(function (x) {
          var r = typeof x === 'string' ? x : x && (x.r || x.ref || x.code || x.label);
          var p =
            x && x.b && x.c
              ? { b: x.b, c: x.c, v: x.v || 1, c2: x.c2 || x.c, e: x.e || (x.v ? x.v : verses(x.b, x.c2 || x.c)) }
              : parse(r);
          if (p) out.push({ plan: pl.name || pl.title || 'your plan', id: pl.id, p: p });
        });
      });
    } catch (e) {
      out = [];
    }
    return out;
  }
  function memorizeDue() {
    try {
      return window.HTGMemorize && window.HTGMemorize.due ? +window.HTGMemorize.due() || 0 : 0;
    } catch (e) {
      return 0;
    }
  }
  // The words that describe a moment on a given day ("2 minutes in Psalm 23"); without a day, words for any day.
  function lineFor(m, cfg, date) {
    var len = cfg.len + ' minutes',
      today = date && dayKey(date) === dayKey();
    if (cfg.what === 'devotion') {
      var dv = date && devotionFor(date);
      return dv ? len + ': ' + dv.title : len + ' with today’s devotion';
    }
    if (cfg.what === 'psalm') {
      if (!date) return len + ' in a Psalm or Proverb';
      return len + ' in ' + label(psalmFor(date, cfg.len).p);
    }
    if (cfg.what === 'reading') {
      var r = today ? readingFor() : [];
      return r.length ? len + ' in ' + label(r[0].p) : len + ' in today’s reading';
    }
    if (cfg.what === 'pray') return len + ' of prayer';
    if (cfg.what === 'memorize') return 'Your memory verses, ' + len;
    return len + ' in God’s Word';
  }
  var KIND = { devotion: 'devotion', reading: 'plan', psalm: 'read', pray: 'pray', memorize: 'memorize' };

  /* ---------- the moment's flow: one thing at a time ---------- */
  var OBS = [
    'What does this show you about God?',
    'What word or phrase stands out to you, and why?',
    'What does this teach you about Jesus?',
    'Is there a promise here to hold on to today?',
    'Is there something here to obey today?',
    'What does this show you about your own heart?',
    'What would change if you truly believed this today?',
  ];
  var PRAYS = [
    'Turn one verse into a prayer, in your own words.',
    'Thank God for what this shows you about Him.',
    'Ask God to help you live this out today.',
    'Pray this for someone you love.',
  ];
  function prayerSteps(len) {
    var per = len >= 10 ? 'about 2 minutes' : len >= 5 ? 'about a minute' : 'a few moments';
    return [
      {
        h: 'Praise',
        ref: 'PSA 100:4',
        lead: 'Begin with who God is.',
        p: 'Tell Him what you love about Him: His faithfulness, His mercy, His holiness, His love.',
        time: per,
      },
      {
        h: 'Confess',
        ref: '1JN 1:9',
        lead: 'Come honestly.',
        p: 'Name anything that stands between you and Him, and receive His forgiveness in Christ.',
        time: per,
      },
      {
        h: 'Thank',
        ref: '1TH 5:18',
        lead: 'Count your blessings.',
        p: 'Thank Him for three good gifts from today, big or small.',
        time: per,
      },
      {
        h: 'Ask',
        ref: 'PHP 4:6',
        lead: 'Bring your requests.',
        p: 'Pray for the people on your heart, and for what you need. Nothing is too small for Him.',
        time: per,
        people: true,
      },
      {
        h: 'Close',
        ref: 'JHN 14:13',
        lead: 'Pray in Jesus’ name.',
        p: 'Rest in His care, and trust Him with what you asked.',
        time: 'a moment',
      },
    ];
  }
  function peopleToPray() {
    var p = sget('prayers', null),
      out = [];
    try {
      var list = Array.isArray(p)
        ? p
        : p && Array.isArray(p.list)
          ? p.list
          : p && Array.isArray(p.items)
            ? p.items
            : p && p.requests
              ? p.requests
              : [];
      list
        .filter(function (x) {
          return x && !x.answered && !x.answeredAt;
        })
        .slice(0, 3)
        .forEach(function (x) {
          var t = x.who || x.title || x.name || x.text;
          if (t) out.push(String(t).slice(0, 60));
        });
    } catch (e) {
      /* none */
    }
    return out;
  }
  var FLOW = null;
  function openMoment(id) {
    var s = state(),
      m = momentDef(id);
    if (!m) return;
    if (FLOW && FLOW.id === id) return;
    var cfg = s.moments[id],
      today = new Date();
    closeFlow();
    var box = document.createElement('div');
    box.className = 'rh-flow';
    box.setAttribute('data-m', id);
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'rhFlowH');
    box.innerHTML =
      '<div class="rh-flow-in"><header class="rh-flow-top"><span class="rh-flow-ic">' +
      ICON[id] +
      '</span><div><h2 id="rhFlowH">' +
      esc(m.title) +
      '</h2><p>' +
      esc(cfg.len + ' minutes · ' + whatDef(cfg.what).label) +
      '</p></div><button type="button" class="rh-x" data-rh="close" aria-label="Close">' +
      ICON.x +
      '</button></header>' +
      '<div class="rh-dots" aria-hidden="true"></div><div class="rh-step" aria-live="polite"></div><footer class="rh-flow-f"><button type="button" class="rh-btn rh-ghost" data-rh="back">Back</button><button type="button" class="rh-btn rh-main" data-rh="next">Begin</button></footer></div>';
    document.body.appendChild(box);
    document.documentElement.classList.add('rh-lock');
    FLOW = { id: id, m: m, cfg: cfg, box: box, steps: [], i: 0, opener: document.activeElement };
    box.addEventListener('click', flowClick);
    buildSteps(FLOW, today).then(function () {
      if (FLOW && FLOW.box === box) drawStep();
    });
    box.querySelector('.rh-step').innerHTML = '<p class="rh-soft">Getting your moment ready…</p>';
    setTimeout(function () {
      var b = box.querySelector('[data-rh="next"]');
      if (b) b.focus();
    }, 40);
  }
  function closeFlow(keepHash) {
    var a = api();
    try {
      if (a && a.stopSpeaking) a.stopSpeaking();
    } catch (e) {
      /* none */
    }
    if (!FLOW) return;
    var f = FLOW;
    FLOW = null;
    f.box.remove();
    document.documentElement.classList.remove('rh-lock');
    if (!keepHash && /^#today\/(morning|midday|evening)/.test(location.hash)) {
      try {
        history.replaceState(null, '', '#today');
      } catch (e) {
        /* the address stays */
      }
    }
    if (f.opener && f.opener.focus && document.contains(f.opener)) f.opener.focus();
  }
  function stillStep() {
    return {
      kind: 'still',
      h: 'Be still',
      ref: 'PSA 46:10',
      p: 'Take a slow breath. Put your phone face down after this, if you can. God is here, and He is glad you came.',
    };
  }
  function buildSteps(F, date) {
    var cfg = F.cfg,
      steps = [stillStep()],
      len = cfg.len,
      d = doy(date);
    var obs = OBS[d % OBS.length],
      pr = PRAYS[(d + 1) % PRAYS.length];
    var done = function () {
      steps.push({ kind: 'amen' });
      F.steps = steps;
    };
    if (cfg.what === 'devotion') {
      var dv = devotionFor(date);
      if (dv) {
        var dp = parse(dv.ref);
        steps.push({
          kind: 'read',
          h: dv.title,
          p: dp,
          wide: len >= 10 ? 6 : len >= 5 ? 3 : 0,
          hl: dv.key ? parse(dv.key) : null,
        });
        steps.push({ kind: 'think', h: 'Think about it', text: dv.thought });
        steps.push({ kind: 'pray', h: 'Pray', text: dv.pray, act: dv.act });
        done();
        return loadReads(steps);
      }
      cfg = { what: 'psalm', len: len }; // no devotions loaded: a Psalm instead
    }
    if (cfg.what === 'reading') {
      var r = readingFor();
      if (r.length) {
        r.slice(0, 2).forEach(function (x) {
          steps.push({ kind: 'read', h: 'Today in ' + x.plan, p: x.p, plan: x.id });
        });
        steps.push({ kind: 'think', h: 'Think about it', text: obs });
        steps.push({ kind: 'pray', h: 'Pray', text: pr });
        done();
        return loadReads(steps);
      }
      steps.push({ kind: 'noplan' });
      cfg = { what: 'psalm', len: len };
    }
    if (cfg.what === 'psalm') {
      var ps = psalmFor(date, len);
      steps.push({ kind: 'read', h: ps.kind === 'proverb' ? 'Wisdom for today' : 'A Psalm for today', p: ps.p });
      steps.push({ kind: 'think', h: 'Think about it', text: obs });
      steps.push({ kind: 'pray', h: 'Pray', text: pr });
      done();
      return loadReads(steps);
    }
    if (cfg.what === 'pray') {
      prayerSteps(len).forEach(function (x) {
        steps.push({ kind: 'prayer', h: x.h, ref: x.ref, lead: x.lead, text: x.p, time: x.time, people: x.people });
      });
      done();
      return loadReads(steps);
    }
    if (cfg.what === 'memorize') {
      steps.push({ kind: 'memorize', due: memorizeDue() });
      done();
      return loadReads(steps);
    }
    done();
    return loadReads(steps);
  }
  // Fetch every passage and single-verse quote the steps show, in the reader's version.
  function loadReads(steps) {
    var jobs = steps
      .map(function (st) {
        if (st.kind === 'read' && st.p) {
          var p = st.p;
          if (st.wide) {
            var w = st.wide;
            p = {
              b: p.b,
              c: p.c,
              v: Math.max(1, p.v - w),
              c2: p.c2 || p.c,
              e: Math.min(verses(p.b, p.c2 || p.c), p.e + w),
            };
            st.key = st.p;
            st.p = p;
          }
          return fetchVerses(p).then(function (vs) {
            st.vs = vs;
          });
        }
        if (st.ref) {
          var q = parse(st.ref);
          if (!q) return null;
          st.rp = q;
          return fetchVerses(q).then(function (vs) {
            st.quote = vs
              .map(function (x) {
                return x.t;
              })
              .join(' ');
          });
        }
        return null;
      })
      .filter(Boolean);
    return Promise.all(jobs).catch(function () {
      /* the words will show without the verse */
    });
  }
  function drawStep() {
    var F = FLOW;
    if (!F) return;
    var st = F.steps[F.i],
      box = F.box,
      el = $('.rh-step', box),
      last = F.i === F.steps.length - 1;
    $('.rh-dots', box).innerHTML = F.steps
      .map(function (x, i) {
        return '<i class="' + (i < F.i ? 'on' : i === F.i ? 'now' : '') + '"></i>';
      })
      .join('');
    var nextLabel = F.i === 0 ? 'Begin' : last ? 'Amen' : 'Next';
    var html = '';
    if (st.kind === 'still')
      html = '<p class="rh-kick">' + esc(st.h) + '</p>' + quote(st) + '<p class="rh-lead">' + esc(st.p) + '</p>';
    else if (st.kind === 'read') {
      var key = st.key,
        vs = st.vs || [],
        hasText = vs.some(function (x) {
          return x.t;
        });
      html =
        '<p class="rh-kick">' +
        esc(st.h) +
        '</p><h3 class="rh-ref">' +
        esc(label(key || st.p)) +
        '</h3>' +
        (hasText
          ? '<div class="rh-text">' +
            vs
              .map(function (x) {
                var hl = st.hl || key,
                  mark = hl && x.c === hl.c && x.n >= hl.v && x.n <= hl.e;
                return '<span class="rh-v' + (mark ? ' key' : '') + '"><sup>' + x.n + '</sup>' + esc(x.t) + '</span> ';
              })
              .join('') +
            '</div>'
          : '<p class="rh-soft">The verses couldn’t load just now. Open it in the Bible instead.</p>') +
        '<div class="rh-row"><button type="button" class="rh-chip" data-rh="listen">' +
        ICON.listen +
        'Listen</button><button type="button" class="rh-chip" data-rh="open">' +
        ICON.book +
        'Open in the Bible</button></div>';
    } else if (st.kind === 'think')
      html =
        '<p class="rh-kick">' +
        esc(st.h) +
        '</p><p class="rh-big">' +
        esc(st.text) +
        '</p><p class="rh-soft">Take a moment with it. There’s no hurry.</p>';
    else if (st.kind === 'pray')
      html =
        '<p class="rh-kick">' +
        esc(st.h) +
        '</p><p class="rh-big">' +
        esc(st.text) +
        '</p>' +
        (st.act ? '<div class="rh-act"><b>Today</b><span>' + esc(st.act) + '</span></div>' : '');
    else if (st.kind === 'prayer') {
      var ppl = st.people ? peopleToPray() : [];
      html =
        '<p class="rh-kick">' +
        esc(st.h) +
        ' <span>' +
        esc(st.time) +
        '</span></p><p class="rh-lead">' +
        esc(st.lead) +
        '</p>' +
        quote(st) +
        '<p class="rh-big">' +
        esc(st.text) +
        '</p>' +
        (ppl.length
          ? '<ul class="rh-people">' +
            ppl
              .map(function (n) {
                return '<li>' + esc(n) + '</li>';
              })
              .join('') +
            '</ul>'
          : '') +
        '<div class="rh-row"><button type="button" class="rh-chip" data-rh="listen">' +
        ICON.listen +
        'Read it to me</button></div>';
    } else if (st.kind === 'memorize') {
      html =
        '<p class="rh-kick">Memory review</p>' +
        (st.due
          ? '<p class="rh-big">' +
            st.due +
            ' verse' +
            (st.due === 1 ? ' is' : 's are') +
            ' ready for review.</p><p class="rh-lead">A few minutes now, and God’s Word stays with you all day.</p>'
          : '<p class="rh-big">Nothing is waiting for review today.</p><p class="rh-lead">Add a verse to start memorizing, or review the ones you know.</p>') +
        '<div class="rh-row"><button type="button" class="rh-btn rh-main" data-rh="memorize">' +
        (st.due ? 'Review now' : 'Open Memorize') +
        '</button></div>';
    } else if (st.kind === 'noplan') {
      html =
        '<p class="rh-kick">Today’s reading</p><p class="rh-big">You don’t have a reading plan yet.</p><p class="rh-lead">Here is a Psalm for today. Choose a plan, or design your own, any time.</p><div class="rh-row"><button type="button" class="rh-chip" data-rh="plans">Choose a plan</button><button type="button" class="rh-chip" data-rh="design">Design my own</button></div>';
    } else if (st.kind === 'amen') {
      html =
        '<p class="rh-kick">Amen</p><p class="rh-big">Go in peace.</p><blockquote class="rh-q"><p>“The LORD bless thee, and keep thee: the LORD make his face shine upon thee, and be gracious unto thee”</p><cite>Numbers 6:24–25</cite></blockquote>';
    }
    el.innerHTML = html;
    $('[data-rh="back"]', box).hidden = F.i === 0;
    var nb = $('[data-rh="next"]', box);
    nb.textContent = nextLabel;
    nb.classList.toggle('rh-amen', last);
    if (!reduced()) {
      el.classList.remove('rh-in');
      void el.offsetWidth;
      el.classList.add('rh-in');
    }
    el.scrollTop = 0;
  }
  function quote(st) {
    return st.quote
      ? '<blockquote class="rh-q"><p>“' + esc(st.quote) + '”</p><cite>' + esc(label(st.rp)) + '</cite></blockquote>'
      : '';
  }
  function flowClick(e) {
    var F = FLOW;
    if (!F) return;
    if (e.target === F.box) {
      closeFlow();
      return;
    }
    var b = e.target.closest('[data-rh]');
    if (!b) return;
    var k = b.getAttribute('data-rh'),
      a = api(),
      st = F.steps[F.i];
    if (k === 'close') {
      closeFlow();
      return;
    }
    if (k === 'back') {
      if (F.i > 0) {
        F.i--;
        stop();
        drawStep();
      }
      return;
    }
    if (k === 'next') {
      stop();
      if (F.i < F.steps.length - 1) {
        F.i++;
        drawStep();
        $('[data-rh="next"]', F.box).focus();
        return;
      }
      finishMoment(F);
      return;
    }
    if (k === 'listen') {
      var text =
        st.kind === 'read'
          ? (st.vs || [])
              .map(function (x) {
                return x.t;
              })
              .join(' ')
          : [st.quote, st.text].filter(Boolean).join('. ');
      if (a && a.speak && text) {
        if (b.getAttribute('aria-pressed') === 'true') {
          stop();
          return;
        }
        b.setAttribute('aria-pressed', 'true');
        a.speak(text, function () {
          b.setAttribute('aria-pressed', 'false');
        });
      }
      return;
    }
    if (k === 'open' && st.p) {
      var key = st.key || st.p;
      closeFlow(true);
      if (a && a.open) a.open({ b: key.b, c: key.c, v: key.v, e: key.c2 === key.c ? key.e : null });
      return;
    }
    if (k === 'memorize') {
      markDone(F.id);
      closeFlow(true);
      try {
        if (window.HTGMemorize && window.HTGMemorize.start) window.HTGMemorize.start();
        else if (a && a.openTab) a.openTab('memorize');
      } catch (er) {
        if (a && a.openTab) a.openTab('memorize');
      }
      return;
    }
    if (k === 'plans') {
      closeFlow(true);
      if (a && a.openTab) a.openTab('plans');
      return;
    }
    if (k === 'design') {
      closeFlow(true);
      openDesigner();
      return;
    }
  }
  function stop() {
    var a = api();
    try {
      if (a && a.stopSpeaking) a.stopSpeaking();
    } catch (e) {
      /* none */
    }
    if (FLOW)
      $$('[data-rh="listen"]', FLOW.box).forEach(function (x) {
        x.setAttribute('aria-pressed', 'false');
      });
  }
  function markDone(id) {
    var s = state(),
      k = dayKey();
    s.done[k] = s.done[k] || {};
    s.done[k][id] = Date.now();
    save(s, 'done');
  }
  function finishMoment(F) {
    markDone(F.id);
    var a = api();
    try {
      if (a && a.activity) a.activity(KIND[F.cfg.what] || 'read', { moment: F.id });
    } catch (e) {
      /* the moment still counts here */
    }
    closeFlow();
    toast('Amen. ' + F.m.title + ' is done for today.');
  }

  /* ---------- the card on Today ---------- */
  var CARDS = [];
  function todayCard(el, a) {
    useApi(a);
    if (!el) return;
    if (CARDS.indexOf(el) < 0) CARDS.push(el);
    el.classList.add('rh-card-host');
    var s = state();
    if (!s.setup) {
      el.innerHTML =
        '<div class="rh-card rh-card-new"><div class="rh-trio" aria-hidden="true">' +
        ICON.morning +
        ICON.midday +
        ICON.evening +
        '</div><h3>Set your daily rhythm</h3><p>A few minutes with God at breakfast, lunch, or bedtime, right where your day already is.</p><button type="button" class="rh-btn rh-main" data-rhc="setup">Set it up</button></div>';
    } else {
      var on = onMoments(s),
        info = nextInfo(s),
        next = info && info.m;
      if (!on.length)
        el.innerHTML =
          '<div class="rh-card"><h3>Your daily rhythm</h3><p>No moments are on right now.</p><button type="button" class="rh-btn rh-ghost" data-rhc="setup">Choose your moments</button></div>';
      else {
        var chips =
          '<div class="rh-mini">' +
          on
            .map(function (m) {
              var d = doneToday(s, m.id);
              return (
                '<button type="button" class="rh-pill' +
                (d ? ' done' : '') +
                '" data-rhc="open" data-id="' +
                m.id +
                '" aria-label="' +
                esc(m.title + (d ? ', done' : ', at ' + clock(s.moments[m.id].time))) +
                '">' +
                (d ? ICON.check : ICON[m.id]) +
                '<span>' +
                esc(m.name) +
                '</span></button>'
              );
            })
            .join('') +
          '</div>';
        if (!next)
          el.innerHTML =
            '<div class="rh-card rh-card-done"><h3>All done for today</h3><p>“This is the day which the LORD hath made; we will rejoice and be glad in it.” Psalm 118:24</p>' +
            chips +
            '</div>';
        else {
          var cfg = s.moments[next.id],
            kick =
              info.kind === 'now'
                ? 'Ready now'
                : info.kind === 'next'
                  ? 'Next · ' + esc(clock(cfg.time))
                  : 'Whenever you’re ready';
          el.innerHTML =
            '<div class="rh-card"><div class="rh-next" data-id="' +
            next.id +
            '"><span class="rh-next-ic">' +
            ICON[next.id] +
            '</span><div class="rh-next-t"><p class="rh-kick">' +
            kick +
            '</p><h3>' +
            esc(next.title) +
            '</h3><p>' +
            esc(lineFor(next, cfg, new Date())) +
            '</p></div><button type="button" class="rh-btn rh-main" data-rhc="open" data-id="' +
            next.id +
            '">Start</button></div>' +
            chips +
            '</div>';
        }
      }
    }
    if (!el._rh) {
      el._rh = 1;
      el.addEventListener('click', cardClick);
    }
  }
  // What the card offers: a moment whose time came in the last three hours ("Ready now"), else the next one today,
  // else one that was missed earlier ("Whenever you're ready").
  function nextInfo(s) {
    var on = onMoments(s).filter(function (m) {
      return !doneToday(s, m.id);
    });
    if (!on.length) return null;
    var now = nowMins(),
      at = function (m) {
        return minsOf(s.moments[m.id].time);
      };
    on.sort(function (x, y) {
      return at(x) - at(y);
    });
    var due = on.filter(function (m) {
      return at(m) <= now && now - at(m) <= 180;
    });
    if (due.length) return { m: due[due.length - 1], kind: 'now' };
    var ahead = on.filter(function (m) {
      return at(m) > now;
    });
    if (ahead.length) return { m: ahead[0], kind: 'next' };
    return { m: on[on.length - 1], kind: 'missed' };
  }
  function nextMoment(s) {
    var x = nextInfo(s);
    return x ? x.m : null;
  }
  function cardClick(e) {
    var b = e.target.closest('[data-rhc]');
    if (!b) return;
    var k = b.getAttribute('data-rhc');
    if (k === 'setup') quickSetup();
    if (k === 'open') openMoment(b.getAttribute('data-id'));
  }

  /* ---------- quick setup: three taps ---------- */
  function quickSetup() {
    var s = state(),
      firstTime = !s.setup;
    if (firstTime)
      MOMENTS.forEach(function (m) {
        s.moments[m.id].on = false;
      });
    var box = sheetOpen('When do you want to meet with God?');
    function draw() {
      box.body.innerHTML =
        '<p class="rh-soft">Tap the moments you want. You can change the time and what each one holds later.</p><div class="rh-pick">' +
        MOMENTS.map(function (m) {
          var c = s.moments[m.id];
          return (
            '<button type="button" class="rh-pickc' +
            (c.on ? ' on' : '') +
            '" data-q="toggle" data-id="' +
            m.id +
            '" aria-pressed="' +
            c.on +
            '"><span class="rh-pick-ic">' +
            ICON[m.id] +
            '</span><b>' +
            esc(m.name) +
            '</b><small>' +
            esc(m.when) +
            ' · ' +
            esc(clock(c.time)) +
            '</small><i class="rh-tick">' +
            ICON.check +
            '</i></button>'
          );
        }).join('') +
        '</div>' +
        remindRow() +
        '<div class="rh-row rh-end"><button type="button" class="rh-btn rh-main" data-q="done">Done</button></div>';
    }
    draw();
    box.body.addEventListener('click', function (e) {
      var b = e.target.closest('[data-q]');
      if (!b) return;
      var k = b.getAttribute('data-q');
      if (k === 'toggle') {
        var id = b.getAttribute('data-id');
        s.moments[id].on = !s.moments[id].on;
        draw();
        return;
      }
      if (k === 'remind') {
        s.wantRemind = !s.wantRemind;
        draw();
        return;
      }
      if (k === 'done') {
        s.setup = true;
        save(s);
        sheetClose(box);
        var want = s.wantRemind && onMoments(s).length;
        delete s.wantRemind;
        sset('rhythm', s);
        if (want)
          enableReminders().then(function (ok) {
            if (!ok) offerCalendar();
          });
        else if (onMoments(s).length) toast('Your rhythm is set. Find it on Today.');
      }
    });
    function remindRow() {
      var sup = pushSupport();
      if (s.wantRemind == null) s.wantRemind = sup === 'yes';
      if (sup === 'yes')
        return (
          '<button type="button" class="rh-remind' +
          (s.wantRemind ? ' on' : '') +
          '" data-q="remind" aria-pressed="' +
          !!s.wantRemind +
          '">' +
          ICON.bell +
          '<span><b>Remind me</b><small>A gentle notification around each time</small></span><i class="rh-switch" aria-hidden="true"></i></button>'
        );
      return (
        '<p class="rh-soft rh-small">' +
        (sup === 'ios-install'
          ? 'On iPhone, reminders work once God’s Word is on your Home Screen. You can also add your moments to your calendar in Me.'
          : 'You can add your moments to your calendar in Me.') +
        '</p>'
      );
    }
  }

  /* ---------- the settings in Me ---------- */
  var MOUNTS = [];
  function mount(el, a) {
    useApi(a);
    if (!el) return;
    if (MOUNTS.indexOf(el) < 0) MOUNTS.push(el);
    var s = state(),
      sup = pushSupport(),
      push = sget('push', null),
      pushOn = !!(s.remind && push && push.endpoint),
      msg = el._rhMsg || '';
    el.classList.add('rh-set');
    el.innerHTML =
      '<div class="rh-sec-h"><h3>My daily rhythm</h3><p>Little moments with God, right where your day already is.</p></div>' +
      MOMENTS.map(function (m) {
        var c = s.moments[m.id];
        return (
          '<div class="rh-mo' +
          (c.on ? ' on' : '') +
          '" data-id="' +
          m.id +
          '"><div class="rh-mo-h"><span class="rh-mo-ic">' +
          ICON[m.id] +
          '</span><span class="rh-mo-t"><b>' +
          esc(m.name) +
          '</b><small>' +
          esc(m.when) +
          '</small></span>' +
          '<label class="rh-tog"><input type="checkbox" data-m="on"' +
          (c.on ? ' checked' : '') +
          ' aria-label="' +
          esc(m.title) +
          '"><i aria-hidden="true"></i></label></div>' +
          (c.on
            ? '<div class="rh-mo-b"><label class="rh-time"><span>Time</span><input type="time" data-m="time" value="' +
              esc(c.time) +
              '"></label>' +
              '<div class="rh-opts" role="group" aria-label="What it holds">' +
              WHATS.map(function (w) {
                return (
                  '<button type="button" class="rh-opt" data-m="what" data-v="' +
                  w.id +
                  '" aria-pressed="' +
                  (c.what === w.id) +
                  '">' +
                  esc(w.short) +
                  '</button>'
                );
              }).join('') +
              '</div>' +
              '<div class="rh-opts rh-lens" role="group" aria-label="How long">' +
              LENS.map(function (n) {
                return (
                  '<button type="button" class="rh-opt" data-m="len" data-v="' +
                  n +
                  '" aria-pressed="' +
                  (c.len === n) +
                  '">' +
                  n +
                  ' min</button>'
                );
              }).join('') +
              '</div>' +
              '<button type="button" class="rh-link" data-m="try">Try it now</button></div>'
            : '') +
          '</div>'
        );
      }).join('') +
      '<div class="rh-rem"><h4>Reminders</h4>' +
      remindHtml(sup, pushOn, onMoments(s).length) +
      (msg ? '<p class="rh-msg" role="status">' + esc(msg) + '</p>' : '') +
      '</div>' +
      '<div class="rh-designrow"><div><b>Design your own study</b><small>A book, a topic, or a theme, in bite-size days.</small></div><button type="button" class="rh-btn rh-ghost" data-m="design">Design a study</button></div>';
    if (!el._rh) {
      el._rh = 1;
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-m]');
        if (!b || b.tagName === 'INPUT') return;
        var k = b.getAttribute('data-m'),
          row = b.closest('[data-id]'),
          id = row && row.getAttribute('data-id'),
          st = state();
        if (k === 'what' || k === 'len') {
          st.moments[id][k] = k === 'len' ? +b.getAttribute('data-v') : b.getAttribute('data-v');
          st.setup = true;
          save(st);
          return;
        }
        if (k === 'try') {
          openMoment(id);
          return;
        }
        if (k === 'design') {
          openDesigner();
          return;
        }
        if (k === 'push-on') {
          el._rhMsg = '';
          enableReminders(el);
          return;
        }
        if (k === 'push-off') {
          disableReminders().then(function () {
            el._rhMsg = 'Reminders are off on this device.';
            redrawAll();
          });
          return;
        }
        if (k === 'cal') {
          downloadCalendar();
          return;
        }
      });
      el.addEventListener('change', function (e) {
        var t = e.target,
          row = t.closest('[data-id]'),
          id = row && row.getAttribute('data-id'),
          st = state();
        if (!id) return;
        if (t.getAttribute('data-m') === 'on') {
          st.moments[id].on = t.checked;
          st.setup = true;
          save(st);
        }
        if (t.getAttribute('data-m') === 'time' && /^\d{1,2}:\d{2}$/.test(t.value)) {
          st.moments[id].time = t.value;
          st.setup = true;
          save(st);
        }
      });
    }
  }
  function remindHtml(sup, pushOn, n) {
    var s = state(),
      times = onMoments(s)
        .map(function (m) {
          return clock(s.moments[m.id].time);
        })
        .join(', ');
    var cal =
      '<button type="button" class="rh-btn rh-ghost" data-m="cal"' +
      (n ? '' : ' disabled') +
      '>' +
      ICON.cal +
      'Add to my calendar</button>';
    if (!n) return '<p class="rh-soft">Turn on a moment above to get reminders.</p>';
    if (sup === 'yes') {
      return pushOn
        ? '<p class="rh-status on">' +
            ICON.bell +
            '<span>Reminders are on for this device, around ' +
            esc(times) +
            '.</span></p><div class="rh-row"><button type="button" class="rh-btn rh-ghost" data-m="push-off">Turn reminders off</button>' +
            cal +
            '</div>'
        : '<p class="rh-soft">Get a gentle notification around each time.</p><div class="rh-row"><button type="button" class="rh-btn rh-main" data-m="push-on">' +
            ICON.bell +
            'Turn on reminders</button>' +
            cal +
            '</div>';
    }
    if (sup === 'ios-install')
      return (
        '<p class="rh-soft">On iPhone and iPad, notifications work once God’s Word is on your Home Screen: tap the Share button, then Add to Home Screen, and open it from there. Until then, add your moments to your calendar.</p><div class="rh-row">' +
        cal +
        '</div>'
      );
    if (sup === 'blocked')
      return (
        '<p class="rh-soft">Notifications are blocked for this site in your browser’s settings. You can allow them there, or add your moments to your calendar.</p><div class="rh-row">' +
        cal +
        '</div>'
      );
    return (
      '<p class="rh-soft">This browser can’t show reminders, but your calendar can.</p><div class="rh-row">' +
      cal +
      '</div>'
    );
  }
  function redrawAll() {
    CARDS = CARDS.filter(function (el) {
      return document.contains(el);
    });
    CARDS.forEach(function (el) {
      todayCard(el);
    });
    MOUNTS = MOUNTS.filter(function (el) {
      return document.contains(el);
    });
    MOUNTS.forEach(function (el) {
      mount(el);
    });
  }

  /* ---------- a small sheet of our own ---------- */
  function sheetOpen(title) {
    var box = document.createElement('div');
    box.className = 'rh-sheet';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', title);
    box.innerHTML =
      '<div class="rh-sheet-in"><header class="rh-sheet-h"><h2>' +
      esc(title) +
      '</h2><button type="button" class="rh-x" data-sh="close" aria-label="Close">' +
      ICON.x +
      '</button></header><div class="rh-sheet-b"></div></div>';
    document.body.appendChild(box);
    document.documentElement.classList.add('rh-lock');
    var o = { box: box, body: $('.rh-sheet-b', box), opener: document.activeElement };
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.closest('[data-sh="close"]')) sheetClose(o);
    });
    o.key = function (e) {
      if (e.key === 'Escape') sheetClose(o);
    };
    document.addEventListener('keydown', o.key);
    setTimeout(function () {
      var f = $('button, input, select', o.body) || $('[data-sh="close"]', box);
      if (f) f.focus();
    }, 40);
    return o;
  }
  function sheetClose(o) {
    if (!o || !o.box.parentNode) return;
    o.box.remove();
    document.removeEventListener('keydown', o.key);
    if (!FLOW && !$('.rh-sheet')) document.documentElement.classList.remove('rh-lock');
    if (o.opener && o.opener.focus && document.contains(o.opener)) o.opener.focus();
  }

  /* ---------- reminders: Web Push ---------- */
  function isIOS() {
    return (
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    );
  }
  function standalone() {
    try {
      // the store apps and the installed app (html.in-app, bible/src/app/33b-app-shell.js) never ask to be added
      return (
        document.documentElement.classList.contains('in-app') ||
        navigator.standalone === true ||
        matchMedia('(display-mode: standalone)').matches
      );
    } catch (e) {
      return false;
    }
  }
  function pushSupport() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext)
      return isIOS() && !standalone() ? 'ios-install' : 'no';
    if (!('PushManager' in window) || !('Notification' in window))
      return isIOS() && !standalone() ? 'ios-install' : 'no';
    if (Notification.permission === 'denied') return 'blocked';
    return 'yes';
  }
  function b64ToBytes(s) {
    s = String(s).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var raw = atob(s),
      out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function withTimeout(p, ms) {
    return Promise.race([
      p,
      new Promise(function (ok, no) {
        setTimeout(function () {
          no(new Error('timeout'));
        }, ms);
      }),
    ]);
  }
  function swReg() {
    var sw = navigator.serviceWorker;
    return sw
      .getRegistration('/bible/')
      .then(function (r) {
        return r || sw.register('/bible/sw.js', { scope: '/bible/' });
      })
      .then(function () {
        return withTimeout(sw.ready, 15000);
      });
  }
  function post(path, body) {
    var h = { 'Content-Type': 'application/json' },
      N = window.HTGNotify;
    // signed in: the server links this device to the account, for the app's other notifications (34c-notifications.js)
    try {
      var tk = path === '/push/subscribe' && N && N.token && N.token();
      if (tk) h.Authorization = 'Bearer ' + tk;
    } catch (e) {
      /* without it */
    }
    return fetch(ACCOUNTS() + path, {
      method: 'POST',
      headers: h,
      body: JSON.stringify(body),
    }).then(function (r) {
      return r
        .json()
        .catch(function () {
          return {};
        })
        .then(function (j) {
          if (!r.ok) throw new Error(j.error || 'The reminder server answered ' + r.status);
          return j;
        });
    });
  }
  // The moment times and the words for the next two weeks, for the server and for the worker.
  function plan(s) {
    var moments = onMoments(s).map(function (m) {
      var c = s.moments[m.id];
      return { id: m.id, time: c.time, title: m.title, line: lineFor(m, c, null) };
    });
    var lines = {};
    for (var i = 0; i < 14; i++) {
      var d = addDays(new Date(), i),
        k = dayKey(d);
      lines[k] = {};
      onMoments(s).forEach(function (m) {
        lines[k][m.id] = lineFor(m, s.moments[m.id], d);
      });
    }
    var tz = 'America/Chicago';
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz;
    } catch (e) {
      /* default */
    }
    return { moments: moments, lines: lines, tz: tz };
  }
  function saveForWorker(s) {
    try {
      if (!('caches' in window)) return;
      var p = plan(s || state()),
        push = sget('push', null) || {};
      caches
        .open('htg-rhythm')
        .then(function (c) {
          return c.put(
            '/bible/__rhythm.json',
            new Response(
              JSON.stringify({
                moments: p.moments,
                lines: p.lines,
                tz: p.tz,
                accounts: ACCOUNTS(),
                key: push.key || null,
              }),
              { headers: { 'Content-Type': 'application/json' } }
            )
          );
        })
        .catch(function () {
          /* the payload carries the words anyway */
        });
    } catch (e) {
      /* none */
    }
  }
  var waking = null;
  function enableReminders(el) {
    var s = state();
    if (pushSupport() !== 'yes') {
      if (el) {
        el._rhMsg = '';
        redrawAll();
      }
      return Promise.resolve(false);
    }
    if (el) {
      el._rhMsg = 'Asking your browser…';
      redrawAll();
    }
    var slow = setTimeout(function () {
      if (el) {
        el._rhMsg = 'Waking the reminder server. This can take half a minute the first time…';
        redrawAll();
      }
    }, 3500);
    return Notification.requestPermission()
      .then(function (perm) {
        if (perm !== 'granted')
          throw new Error(
            perm === 'denied'
              ? 'Notifications are blocked for this site. You can allow them in your browser’s settings, or add your moments to your calendar.'
              : 'Reminders need your permission. Try again when you’re ready.'
          );
        return Promise.all([
          swReg(),
          fetch(ACCOUNTS() + '/push/key').then(function (r) {
            return r.json().then(function (j) {
              if (!r.ok || !j.key) throw new Error(j.error || 'Reminders aren’t ready on the server yet.');
              return j.key;
            });
          }),
        ]);
      })
      .then(function (x) {
        var reg = x[0],
          key = x[1];
        return reg.pushManager
          .getSubscription()
          .then(function (sub) {
            var same =
              sub &&
              sub.options &&
              sub.options.applicationServerKey &&
              btoaBytes(new Uint8Array(sub.options.applicationServerKey)) === btoaBytes(b64ToBytes(key));
            if (sub && !same)
              return sub.unsubscribe().then(
                function () {
                  return null;
                },
                function () {
                  return null;
                }
              );
            return sub;
          })
          .then(function (sub) {
            return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
          })
          .then(function (sub) {
            var p = plan(state());
            return post('/push/subscribe', { sub: sub.toJSON(), tz: p.tz, moments: p.moments, lines: p.lines }).then(
              function () {
                sset('push', { endpoint: sub.endpoint, key: key, at: Date.now(), synced: dayKey() });
                var st = state();
                st.remind = true;
                save(st, 'done');
                saveForWorker(st);
                return true;
              }
            );
          });
      })
      .then(
        function () {
          clearTimeout(slow);
          if (el) el._rhMsg = 'Reminders are on. We’ll nudge you around each time.';
          else toast('Reminders are on. We’ll nudge you around each time.');
          redrawAll();
          return true;
        },
        function (e) {
          clearTimeout(slow);
          var m =
            e && e.message === 'timeout'
              ? 'The reminder service didn’t answer. Try again in a minute, or add your moments to your calendar.'
              : (e && e.message) || 'Reminders couldn’t be turned on here.';
          if (/push service|AbortError|not supported|registration/i.test(m))
            m = 'This browser couldn’t set up reminders. You can add your moments to your calendar instead.';
          if (el) el._rhMsg = m;
          else toast(m);
          redrawAll();
          return false;
        }
      );
  }
  function btoaBytes(u8) {
    var s = '';
    for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
    return btoa(s).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  }
  function disableReminders() {
    var st = state();
    st.remind = false;
    save(st, 'done');
    var push = sget('push', null) || {};
    var p =
      'serviceWorker' in navigator
        ? navigator.serviceWorker
            .getRegistration('/bible/')
            .then(function (reg) {
              return reg && reg.pushManager ? reg.pushManager.getSubscription() : null;
            })
            .then(function (sub) {
              var ep = (sub && sub.endpoint) || push.endpoint,
                N = window.HTGNotify,
                keep = !!(N && N.deviceOn && N.deviceOn()); // the app's other notifications still use this device
              return Promise.all([
                sub && !keep ? sub.unsubscribe().catch(function () {}) : null,
                ep ? post('/push/unsubscribe', { endpoint: ep }).catch(function () {}) : null,
              ]);
            })
            .catch(function () {})
        : Promise.resolve();
    return p.then(function () {
      sset('push', null);
    });
  }
  // Keep the server's copy of the moments and words fresh: after a change, and once a day when the app opens.
  var pushT = null;
  function laterPushSync() {
    clearTimeout(pushT);
    pushT = setTimeout(pushSync, 1500);
  }
  function pushSync() {
    var s = state(),
      push = sget('push', null);
    if (!s.remind || !push || !push.endpoint || pushSupport() !== 'yes' || Notification.permission !== 'granted')
      return Promise.resolve(false);
    return navigator.serviceWorker
      .getRegistration('/bible/')
      .then(function (reg) {
        return reg && reg.pushManager.getSubscription();
      })
      .then(function (sub) {
        if (!sub) return enableReminders(null);
        var p = plan(s);
        return post('/push/subscribe', {
          sub: sub.toJSON(),
          tz: p.tz,
          moments: p.moments,
          lines: p.lines,
          renew: push.endpoint !== sub.endpoint ? push.endpoint : undefined,
        }).then(function () {
          push.endpoint = sub.endpoint;
          push.synced = dayKey();
          sset('push', push);
          return true;
        });
      })
      .catch(function () {
        return false;
      });
  }

  /* ---------- reminders: a calendar file (works everywhere) ---------- */
  function icsText(s) {
    var esc2 = function (t) {
      return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    };
    // Lines longer than 75 bytes fold onto the next line, which starts with a space (RFC 5545).
    var fold = function (line) {
      var out = [],
        cur = '',
        n = 0,
        max = 75;
      Array.from(line).forEach(function (ch) {
        var b = unescape(encodeURIComponent(ch)).length;
        if (n + b > max) {
          out.push(cur);
          cur = ' ';
          n = 1;
          max = 75;
        }
        cur += ch;
        n += b;
      });
      out.push(cur);
      return out.join('\r\n');
    };
    var stamp = new Date()
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d+Z$/, 'Z'),
      start = addDays(new Date(), 0),
      ymd = start.getFullYear() + pad(start.getMonth() + 1) + pad(start.getDate());
    var L = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      "PRODID:-//Heart Turn Global//God's Word//EN",
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:Time with God',
    ];
    onMoments(s).forEach(function (m) {
      var c = s.moments[m.id],
        hm = c.time.replace(':', '').padStart(4, '0'),
        url =
          (location.protocol === 'https:' ? location.origin : 'https://heartturnglobal.org') + '/bible/#today/' + m.id;
      L.push(
        'BEGIN:VEVENT',
        'UID:htg-rhythm-' + m.id + '@heartturnglobal.org',
        'DTSTAMP:' + stamp,
        'DTSTART:' + ymd + 'T' + hm + '00',
        'DURATION:PT' + c.len + 'M',
        'RRULE:FREQ=DAILY',
        'SUMMARY:' + esc2(m.title),
        'DESCRIPTION:' + esc2(lineFor(m, c, null) + '. Open God’s Word: ' + url),
        'URL:' + url,
        'TRANSP:TRANSPARENT',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:' + esc2(m.title),
        'TRIGGER:PT0M',
        'END:VALARM',
        'END:VEVENT'
      );
    });
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }
  function downloadCalendar() {
    var s = state();
    if (!onMoments(s).length) {
      toast('Turn on a moment first.');
      return;
    }
    var a = api(),
      text = icsText(s);
    var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' }),
      link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'time-with-god.ics';
    document.body.appendChild(link);
    link.click();
    setTimeout(function () {
      URL.revokeObjectURL(link.href);
      link.remove();
    }, 3000);
    s.cal = Date.now();
    save(s, 'done');
    toast('Open the file to add your moments to your calendar. They repeat every day.');
    return text;
  }
  function offerCalendar() {
    /* the settings in Me always offer the calendar; nothing to interrupt here */
  }

  /* ---------- Design your study ---------- */
  var THEMES = [
    {
      id: 'jesus',
      name: 'The life of Jesus',
      about: 'From the manger to the empty tomb: His words and His works.',
      items: [
        ['LUK 1:26-38', 'The angel comes to Mary'],
        ['LUK 2:1-20', 'Born in Bethlehem'],
        ['MAT 3:13-17', 'His baptism'],
        ['MAT 4:1-11', 'Tempted, yet without sin'],
        ['JHN 2:1-11', 'Water into wine'],
        ['MRK 1:29-39', 'A day of healing and prayer'],
        ['MAT 5:1-12', 'The Beatitudes'],
        ['MRK 4:35-41', 'Peace, be still'],
        ['JHN 6:1-14', 'Five loaves and two fishes'],
        ['MAT 14:22-33', 'Walking on the water'],
        ['LUK 15:1-24', 'Lost and found'],
        ['JHN 11:17-44', 'I am the resurrection'],
        ['MAT 17:1-9', 'Transfigured'],
        ['LUK 19:1-10', 'Zacchaeus'],
        ['MAT 21:1-11', 'The King comes riding'],
        ['JHN 13:1-17', 'He washes their feet'],
        ['MAT 26:36-46', 'Gethsemane'],
        ['LUK 23:32-49', 'The cross'],
        ['JHN 20:1-18', 'He is risen'],
        ['LUK 24:13-35', 'The road to Emmaus'],
        ['JHN 21:1-19', 'Lovest thou me?'],
        ['ACT 1:1-11', 'He ascends, and will come again'],
      ],
    },
    {
      id: 'comfort',
      name: 'Psalms of comfort',
      about: 'For hard days: the Psalms God’s people have leaned on for three thousand years.',
      items: [
        ['PSA 23', 'The LORD is my shepherd'],
        ['PSA 46', 'God is our refuge'],
        ['PSA 121', 'My help cometh from the LORD'],
        ['PSA 27', 'The LORD is my light'],
        ['PSA 34:1-18', 'He delivered me from all my fears'],
        ['PSA 91', 'Under His wings'],
        ['PSA 103:1-14', 'Forget not all his benefits'],
        ['PSA 139:1-18', 'Thou knowest me'],
        ['PSA 62', 'My soul waiteth upon God'],
        ['PSA 42', 'Why art thou cast down?'],
        ['PSA 16', 'Fulness of joy'],
        ['PSA 40:1-5', 'He heard my cry'],
      ],
    },
    {
      id: 'proverbs',
      name: 'Proverbs for daily life',
      about: 'Wisdom for words, work, money, and friendship.',
      items: [
        ['PRO 1:1-9', 'The fear of the LORD'],
        ['PRO 2:1-11', 'Seeking wisdom'],
        ['PRO 3:1-12', 'Trust in the LORD'],
        ['PRO 3:13-26', 'Wisdom’s worth'],
        ['PRO 4:20-27', 'Keep thy heart'],
        ['PRO 6:6-11', 'Go to the ant'],
        ['PRO 10:1-12', 'Words and ways'],
        ['PRO 12:15-25', 'A wise tongue'],
        ['PRO 15:1-7', 'A soft answer'],
        ['PRO 16:1-9', 'The LORD directs our steps'],
        ['PRO 17:17-28', 'A friend loveth at all times'],
        ['PRO 22:1-9', 'A good name'],
        ['PRO 27:1-10', 'Faithful friends'],
        ['PRO 31:10-31', 'A woman that feareth the LORD'],
      ],
    },
    {
      id: 'sermon',
      name: 'The Sermon on the Mount',
      about: 'Jesus’ own teaching on the life of His kingdom.',
      items: [
        ['MAT 5:1-12', 'Blessed are they'],
        ['MAT 5:13-20', 'Salt and light'],
        ['MAT 5:21-37', 'From the heart'],
        ['MAT 5:38-48', 'Love your enemies'],
        ['MAT 6:1-15', 'When ye pray'],
        ['MAT 6:16-34', 'Treasure in heaven'],
        ['MAT 7:1-12', 'Ask, seek, knock'],
        ['MAT 7:13-29', 'Built on the rock'],
      ],
    },
    {
      id: 'heroes',
      name: 'Heroes of faith',
      about: 'The men and women of Hebrews 11, and the God they trusted.',
      items: [
        ['HEB 11:1-7', 'What faith is'],
        ['GEN 6:9-22', 'Noah builds the ark'],
        ['GEN 12:1-9', 'Abraham goes out'],
        ['GEN 22:1-14', 'God will provide'],
        ['HEB 11:8-19', 'Looking for a city'],
        ['EXO 3:1-12', 'Moses at the bush'],
        ['HEB 11:23-29', 'Moses chose God’s people'],
        ['JOS 2:1-14', 'Rahab hides the spies'],
        ['JOS 6:1-20', 'The walls fall down'],
        ['JDG 7:1-22', 'Gideon’s three hundred'],
        ['1SA 17:32-50', 'David and Goliath'],
        ['DAN 6:10-23', 'Daniel in the lions’ den'],
        ['HEB 11:32-40', 'Of whom the world was not worthy'],
        ['HEB 12:1-3', 'Looking unto Jesus'],
      ],
    },
    {
      id: 'fruit',
      name: 'The fruit of the Spirit',
      about: 'What the Holy Spirit grows in a life that abides in Christ.',
      items: [
        ['GAL 5:16-26', 'Walk in the Spirit'],
        ['1CO 13:1-13', 'The greatest is love'],
        ['JHN 15:1-17', 'Abide in Me'],
        ['PHP 4:4-9', 'Rejoice in the Lord'],
        ['COL 3:12-17', 'Put on kindness'],
        ['EPH 4:29-32', 'Kind and tenderhearted'],
        ['JAS 1:2-8', 'Let patience have her perfect work'],
        ['2PE 1:3-8', 'Add to your faith'],
        ['TIT 2:11-14', 'Grace teaches us'],
        ['ROM 12:9-21', 'Love in action'],
      ],
    },
    {
      id: 'prayer',
      name: 'Prayer',
      about: 'Learning to pray from Jesus and the Scriptures.',
      items: [
        ['MAT 6:5-15', 'Our Father'],
        ['LUK 11:1-13', 'Lord, teach us to pray'],
        ['PHP 4:6-7', 'Be careful for nothing'],
        ['1TH 5:16-18', 'Pray without ceasing'],
        ['JAS 5:13-18', 'The prayer of faith'],
        ['PSA 51:1-12', 'A clean heart'],
        ['ROM 8:26-28', 'The Spirit helps'],
        ['LUK 18:1-8', 'Always pray, and not faint'],
        ['MAT 26:36-46', 'Not my will'],
        ['JHN 17:1-26', 'Jesus prays for us'],
        ['EPH 6:18-20', 'Praying always'],
        ['1JN 5:14-15', 'He heareth us'],
      ],
    },
    {
      id: 'return',
      name: 'The Lord’s return',
      about: 'Our blessed hope: Jesus Christ is coming again.',
      items: [
        ['JHN 14:1-6', 'A place for you'],
        ['ACT 1:9-11', 'This same Jesus'],
        ['1TH 4:13-18', 'Caught up together'],
        ['1CO 15:50-58', 'At the last trump'],
        ['MAT 24:29-44', 'Be ready'],
        ['TIT 2:11-14', 'The blessed hope'],
        ['2PE 3:8-14', 'The day of the Lord'],
        ['1JN 3:1-3', 'We shall be like Him'],
        ['REV 1:4-8', 'He cometh with clouds'],
        ['REV 19:11-16', 'King of kings'],
        ['REV 21:1-7', 'All things new'],
        ['REV 22:12-21', 'Even so, come, Lord Jesus'],
      ],
    },
  ];
  var TARGET = { 2: 5, 5: 12, 10: 25 };
  // Segments in reading order: [{ p, title }]
  function segmentsFor(pick) {
    if (pick.kind === 'book')
      return (CH[pick.id] || []).map(function (n, i) {
        return { p: { b: pick.id, c: i + 1, v: 1, c2: i + 1, e: n } };
      });
    if (pick.kind === 'theme') {
      var th = THEMES.filter(function (t) {
        return t.id === pick.id;
      })[0];
      return th
        ? th.items
            .map(function (x) {
              return { p: parse(x[0]), title: x[1] };
            })
            .filter(function (x) {
              return x.p;
            })
        : [];
    }
    if (pick.kind === 'own')
      return (pick.items || [])
        .map(function (x) {
          return { p: parse(x[0]), title: x[1] || '' };
        })
        .filter(function (x) {
          return x.p;
        });
    if (pick.kind === 'topic') {
      var tp = topicOf(pick.id);
      return tp
        ? (tp.refs || [])
            .map(function (x) {
              return { p: parse(x.r || x), title: x.why || '' };
            })
            .filter(function (x) {
              return x.p;
            })
        : [];
    }
    return [];
  }
  function topicOf(id) {
    var L = window.HTG_LIBRARY && window.HTG_LIBRARY.topics;
    return L
      ? L.filter(function (t) {
          return t.id === id;
        })[0]
      : null;
  }
  // Split a passage that spans chapters into one segment per chapter.
  function perChapter(seg) {
    var p = seg.p;
    if ((p.c2 || p.c) === p.c) return [seg];
    var out = [];
    for (var c = p.c; c <= p.c2; c++)
      out.push({
        p: { b: p.b, c: c, v: c === p.c ? p.v : 1, c2: c, e: c === p.c2 ? p.e : verses(p.b, c) },
        title: seg.title,
      });
    return out;
  }
  // Pack segments into days of about `target` verses. Books: whole short chapters together, long ones split evenly.
  // Themes and topics: each passage whole unless it is long (stories stay together), a few short ones to a day.
  function pack(segs, target, kind, len) {
    var days = [],
      cur = null,
      roomy = Math.round(target * 1.35),
      book = kind === 'book';
    var over = book ? roomy : Math.round(target * 2.2),
      size0 = book ? target : target * 1.5;
    var maxParts = kind === 'topic' ? { 2: 1, 5: 2, 10: 3 }[len] || 2 : 99;
    function flush() {
      if (cur) {
        days.push(cur);
        cur = null;
      }
    }
    segs.forEach(function (seg) {
      perChapter(seg).forEach(function (sg) {
        var n = count(sg.p);
        if (n <= over) {
          var fits =
            cur &&
            cur.parts.length < maxParts &&
            (kind === 'topic' ? true : cur.n + n <= roomy) &&
            (!book || cur.parts[cur.parts.length - 1].p.b === sg.p.b);
          if (fits) {
            cur.parts.push(sg);
            cur.n += n;
            return;
          }
          flush();
          cur = { parts: [sg], n: n };
          return;
        }
        flush();
        var k = Math.max(2, Math.round(n / size0)),
          size = n / k,
          start = sg.p.v;
        for (var i = 0; i < k; i++) {
          var from = start + Math.round(i * size),
            to = i === k - 1 ? sg.p.e : start + Math.round((i + 1) * size) - 1;
          days.push({
            parts: [{ p: { b: sg.p.b, c: sg.p.c, v: from, c2: sg.p.c, e: to }, title: sg.title, part: i + 1, of: k }],
            n: to - from + 1,
          });
        }
      });
    });
    flush();
    return days;
  }
  // Exactly `n` days. A book is cut by verses, at a chapter break when one is near; a theme or topic keeps each passage whole.
  function exactDays(segs, n, kind) {
    var days = [];
    if (kind === 'book') {
      var all = [];
      segs.forEach(function (sg) {
        each(sg.p).forEach(function (x) {
          all.push(x);
        });
      });
      var T = all.length,
        per = T / n,
        cuts = [0],
        starts = [];
      all.forEach(function (x, i) {
        if (x.v === 1) starts.push(i);
      });
      for (var i = 1; i < n; i++) {
        var ideal = Math.round((T * i) / n),
          best = ideal,
          gap = Infinity;
        starts.forEach(function (st) {
          var g = Math.abs(st - ideal);
          if (g < gap) {
            gap = g;
            best = st;
          }
        });
        var cut = gap <= per * 0.3 ? best : ideal;
        cut = Math.min(Math.max(cut, cuts[cuts.length - 1] + 1), T - (n - i));
        cuts.push(cut);
      }
      cuts.push(T);
      for (var d = 0; d < n; d++) {
        var slice = all.slice(cuts[d], cuts[d + 1]),
          parts = [];
        slice.forEach(function (x) {
          var last = parts[parts.length - 1];
          if (last && last.p.c === x.c) last.p.e = x.v;
          else parts.push({ p: { b: x.b, c: x.c, v: x.v, c2: x.c, e: x.v } });
        });
        days.push({ parts: parts, n: slice.length });
      }
      return days;
    }
    var w = segs.map(function (sg) {
        return count(sg.p);
      }),
      tot = w.reduce(function (a, b) {
        return a + b;
      }, 0),
      at = 0,
      k = 0;
    for (var j = 0; j < n; j++) {
      var goal = (tot * (j + 1)) / n,
        group = { parts: [], n: 0 };
      while (
        k < segs.length &&
        (group.parts.length === 0 || (segs.length - k > n - j - 1 && Math.abs(at + w[k] - goal) <= Math.abs(at - goal)))
      ) {
        group.parts.push(segs[k]);
        group.n += w[k];
        at += w[k];
        k++;
      }
      days.push(group);
    }
    while (k < segs.length) {
      days[days.length - 1].parts.push(segs[k]);
      days[days.length - 1].n += w[k];
      k++;
    }
    return days;
  }
  // Passages that run on from one another read as one ("MAT 5:1-20", "PSA 117-118").
  function refsOf(day) {
    var out = [];
    day.parts.forEach(function (sg) {
      var p = { b: sg.p.b, c: sg.p.c, v: sg.p.v, c2: sg.p.c2 || sg.p.c, e: sg.p.e },
        q = out[out.length - 1];
      var joins =
        q &&
        q.b === p.b &&
        ((q.c2 === p.c && q.e + 1 === p.v) || (q.e === verses(q.b, q.c2) && p.c === q.c2 + 1 && p.v === 1));
      if (joins) {
        q.c2 = p.c2;
        q.e = p.e;
      } else out.push(p);
    });
    return out;
  }
  function pickInfo(pick) {
    if (pick.kind === 'book') return { name: bookName(pick.id) };
    if (pick.kind === 'own')
      return {
        name: pick.name || titleCase(pick.theme),
        about:
          'A study on ' +
          String(pick.theme || pick.name || '').toLowerCase() +
          ', with passages chosen with the help of Nave’s Topical Bible (1896).',
      };
    if (pick.kind === 'theme') {
      var th =
        THEMES.filter(function (t) {
          return t.id === pick.id;
        })[0] || {};
      return { name: th.name || '', about: th.about };
    }
    var tp = topicOf(pick.id) || {};
    return { name: tp.title || tp.label || '', about: tp.intro };
  }
  // Other ways to finish: in 7, 14, 21 or 30 days, when that is shorter and still a sensible daily reading.
  function finishOptions(pick, len) {
    var segs = segmentsFor(pick),
      total = segs.reduce(function (a, x) {
        return a + count(x.p);
      }, 0),
      full = days0(pick, len).length,
      out = [];
    [7, 14, 21, 30].forEach(function (n) {
      if (n >= full || total / n > 50 || (pick.kind === 'book' ? total / n < 3 : n >= segs.length)) return;
      var mins = Math.round(total / n / 2.5);
      if (mins >= 2) out.push({ n: n, mins: mins });
    });
    return out;
  }
  function days0(pick, len, mode) {
    var segs = segmentsFor(pick);
    if (mode && mode !== 'done' && +mode > 0) return exactDays(segs, +mode, pick.kind);
    return pack(segs, TARGET[len] || 12, pick.kind, len);
  }
  var APP = [
    'What is one thing you can do today because of this?',
    'Where does your life need this truth right now?',
    'Is there something to confess, an example to follow, or a promise to trust?',
    'Who could you encourage with this today?',
    'What would change if you really believed this today?',
  ];
  function buildPlan(pick, len, mode, startTomorrow) {
    var days = days0(pick, len, mode),
      info = pickInfo(pick),
      what = info.name;
    var verseTotal = days.reduce(function (a, d) {
      return a + d.n;
    }, 0);
    var mins = mode && mode !== 'done' ? Math.max(1, Math.round(verseTotal / days.length / 2.5)) : len;
    var name = pick.kind === 'book' ? what + ' in ' + days.length + ' day' + (days.length === 1 ? '' : 's') : what;
    var start = startTomorrow ? addDays(new Date(), 1) : new Date();
    var intro = [
      'You designed this study: ' +
        what +
        ', ' +
        days.length +
        ' day' +
        (days.length === 1 ? '' : 's') +
        ', about ' +
        mins +
        ' minutes a day.',
    ];
    if (info.about) intro.push(info.about);
    intro.push(
      'Each day is short on purpose. Read slowly, listen for what God is saying in His Word, and carry one thing with you into your day.'
    );
    return {
      id: 'my-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name,
      kind: 'study',
      mine: true,
      about:
        what + ': ' + days.length + ' day' + (days.length === 1 ? '' : 's') + ', about ' + mins + ' minutes a day.',
      intro: intro,
      at: Date.now(),
      made: new Date().toISOString(),
      start: dayKey(start),
      source:
        pick.kind === 'own'
          ? { kind: 'own', id: 'own', theme: pick.theme, items: pick.items, len: len, mode: mode || 'done' }
          : { kind: pick.kind, id: pick.id, len: len, mode: mode || 'done' },
      days: days.map(function (d, i) {
        var refs = refsOf(d),
          first = d.parts[0],
          title;
        if (pick.kind === 'book') title = refs.map(label).join(', ');
        else {
          var names = [];
          d.parts.forEach(function (x) {
            var t = x.title || label(x.p);
            if (names.indexOf(t) < 0) names.push(t);
          });
          title =
            names.length > 2 ? names[0] + ' · ' + names[1] + ' and ' + (names.length - 2) + ' more' : names.join(' · ');
          if (first.of) title += ' (' + first.part + ' of ' + first.of + ')';
        }
        return {
          t: title,
          r: refs.map(code),
          n: 'Read it slowly, maybe twice. Ask yourself: ' + OBS[i % OBS.length],
          q: APP[(i + 2) % APP.length] + ' Then pray: ' + PRAYS[(i + 1) % PRAYS.length],
        };
      }),
    };
  }
  function addPlan(plan) {
    var a = api();
    try {
      if (a && a.addPlan) {
        a.addPlan(plan);
        return;
      }
    } catch (e) {
      /* save it ourselves */
    }
    var list = sget('myplans', []);
    if (!Array.isArray(list)) list = [];
    list.unshift(plan);
    sset('myplans', list);
    toast('Saved in Plans, under Your studies.');
  }
  /* ---------- search, and a study on a theme of your own ---------- */
  // Words that mean much the same thing to someone looking for help: each group is searched together.
  var SYN = [
    'worry worried anxiety anxious fear afraid fearful care cares stress stressed panic nervous overwhelmed',
    'money finances finance financial giving give generosity generous tithe tithing riches rich wealth debt poverty poor stewardship liberality beneficence',
    'marriage married marry husband wife wives spouse wedding',
    'grief grieving mourning mourn loss bereavement sorrow comfort afflictions affliction afflicted',
    'parenting parent parents children child kids son daughter father mother family',
    'patience patient longsuffering waiting wait',
    'anger angry wrath temper',
    'forgiveness forgive forgiving forgiven pardon',
    'work working business labor diligence industry employment employer employee',
    'lonely loneliness alone isolated',
    'sick sickness illness ill healing heal disease health',
    'doubt doubting unbelief',
    'joy happy happiness gladness rejoice rejoicing',
    'peace calm rest',
    'love loving charity',
    'pride proud humility humble meekness',
    'lust purity pure chastity temptation tempted',
    'prayer pray praying',
    'trust trusting faith',
    'courage brave boldness bold strength',
    'wisdom wise guidance decision decisions direction',
    'friend friends friendship',
    'addiction drunkenness drinking alcohol drunk',
    'thanks thankful thankfulness gratitude grateful thanksgiving',
    'leader leaders leadership rulers ruler',
    'salvation saved save gospel',
    'death dying die heaven resurrection',
    'depression depressed despondency discouraged discouragement sad sadness hopeless',
    'lying lies liar honesty honest integrity truth',
    'envy jealousy jealous covetousness',
    'contentment content satisfied',
    'persecution persecuted suffering suffer',
    'young youth teen teenager',
    'old age elderly aging',
    'widow widows fatherless orphan orphans',
    'gossip talebearer slander',
  ];
  var STOP =
    ' a an and the of in on at to for with my our your his her their me us we i is are be being when while during about through how what why from into as by or not no do does it its this that ';
  function stem(w) {
    w = String(w || '')
      .toLowerCase()
      .replace(/['’]s?$/, '');
    if (w.length > 4 && /ies$/.test(w)) w = w.slice(0, -3) + 'y';
    else if (w.length > 6 && /ness$/.test(w)) w = w.slice(0, -4);
    else if (w.length > 5 && /ing$/.test(w)) w = w.slice(0, -3);
    else if (w.length > 4 && /ed$/.test(w)) w = w.slice(0, -2);
    else if (w.length > 4 && /[^s]es$/.test(w)) w = w.slice(0, -2);
    else if (w.length > 3 && /[^su]s$/.test(w)) w = w.slice(0, -1);
    if (w.length > 3 && /e$/.test(w)) w = w.slice(0, -1);
    return w;
  }
  function wordsOf(s) {
    return String(s || '')
      .toLowerCase()
      .split(/[^a-z0-9’']+/)
      .filter(function (w) {
        return w && STOP.indexOf(' ' + w + ' ') < 0;
      });
  }
  var SYNMAP = null;
  function synOf(st) {
    if (!SYNMAP) {
      SYNMAP = {};
      SYN.forEach(function (g) {
        var ss = g.split(' ').map(stem);
        ss.forEach(function (x) {
          (SYNMAP[x] = SYNMAP[x] || []).push(ss);
        });
      });
    }
    var out = [];
    (SYNMAP[st] || []).forEach(function (ss) {
      ss.forEach(function (x) {
        if (x !== st && out.indexOf(x) < 0) out.push(x);
      });
    });
    return out;
  }
  // The query as terms: { stem: weight } (the words typed weigh 1, words that mean the same weigh 0.6)
  function termsOf(q) {
    var t = {};
    wordsOf(q).forEach(function (w) {
      var s = stem(w);
      if (s.length < 2) return;
      t[s] = 1;
      synOf(s).forEach(function (x) {
        if (!t[x]) t[x] = 0.5;
      });
    });
    return t;
  }
  // How well some words fit the terms: a whole word, or (for longer words) the start of one
  function fit(terms, text) {
    var ws = wordsOf(text).map(stem),
      score = 0;
    Object.keys(terms).forEach(function (k) {
      var best = 0;
      ws.forEach(function (w) {
        if (w === k) best = 1;
        else if (!best && k.length >= 4 && w.length > k.length && w.indexOf(k) === 0) best = 0.7;
      });
      score += best * terms[k];
    });
    return score;
  }
  function overlaps(a, b) {
    if (!a || !b || a.b !== b.b) return false;
    var a1 = a.c * 1000 + a.v,
      a2 = (a.c2 || a.c) * 1000 + a.e,
      b1 = b.c * 1000 + b.v,
      b2 = (b.c2 || b.c) * 1000 + b.e;
    return a1 <= b2 && b1 <= a2;
  }
  // Everything the designer offers, for the search box: [{ kind, id, name, about, n, score }]
  function searchAll(q) {
    q = String(q || '').trim();
    if (!q) return [];
    var terms = termsOf(q),
      ref = /\d/.test(q) ? parse(q) : null,
      out = [];
    function add(kind, id, name, about, keys, refs, n) {
      var s = fit(terms, name) * 3 + fit(terms, keys) * 1.2 + fit(terms, about) * 0.8;
      if (ref)
        refs.forEach(function (r) {
          if (overlaps(parse(r), ref)) s += 3;
        });
      if (s > 0.5) out.push({ kind: kind, id: id, name: name, about: about, n: n, score: s });
    }
    THEMES.forEach(function (t) {
      add(
        'theme',
        t.id,
        t.name,
        t.about,
        t.id +
          ' ' +
          t.items
            .map(function (x) {
              return x[1];
            })
            .join(' '),
        t.items.map(function (x) {
          return x[0];
        }),
        t.items.length
      );
    });
    var T = (window.HTG_LIBRARY && window.HTG_LIBRARY.topics) || [];
    T.forEach(function (t) {
      var refs = (t.refs || []).map(function (x) {
        return x.r || x;
      });
      add(
        'topic',
        t.id,
        t.title || t.label,
        t.intro || '',
        t.id +
          ' ' +
          t.label +
          ' ' +
          (t.group || '') +
          ' ' +
          (t.refs || [])
            .map(function (x) {
              return x.why || '';
            })
            .join(' '),
        refs,
        refs.length
      );
    });
    return out.sort(function (a, b) {
      return b.score - a.score;
    });
  }

  // Nave's Topical Bible (1896): an index of names, and one file per letter, fetched only when someone makes a theme
  var NV = { idx: null, sh: {} };
  function nvGet(f) {
    return fetch('/bible/naves/' + f).then(function (r) {
      if (!r.ok) throw new Error('naves ' + r.status);
      return r.json();
    });
  }
  function nvIndex() {
    return NV.idx
      ? Promise.resolve(NV.idx)
      : nvGet('index.json').then(function (j) {
          NV.idx = j;
          return j;
        });
  }
  function nvShard(name) {
    var c = name.charAt(0).toLowerCase();
    if (!(c >= 'a' && c <= 'z')) c = 'z';
    return NV.sh[c]
      ? Promise.resolve(NV.sh[c])
      : nvGet(c + '.json').then(function (j) {
          NV.sh[c] = j;
          return j;
        });
  }
  function nice(s) {
    s = String(s || '').trim();
    if (s === s.toUpperCase())
      s = s.toLowerCase().replace(/(^|[\s(\-])([a-z])/g, function (m, a, b) {
        return a + b.toUpperCase();
      });
    return s;
  }
  function titleCase(s) {
    var small = ' a an and as at but by for in of on or the to with ';
    return String(s || '')
      .trim()
      .replace(/\s+/g, ' ')
      .split(' ')
      .map(function (w, i) {
        var l = w.toLowerCase();
        if (i && small.indexOf(' ' + l + ' ') >= 0) return l;
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .join(' ');
  }
  function nvRefs(s) {
    var out = [],
      book = null;
    String(s || '')
      .split(';')
      .forEach(function (x) {
        x = x.trim();
        var m = /^([1-3A-Z]{3}) (.+)$/.exec(x);
        if (m) {
          book = m[1];
          x = m[2];
        }
        if (book && x) out.push(book + ' ' + x);
      });
    return out;
  }
  var GENERIC =
    /^(general|general scriptures|general scriptures concerning|scriptures relating to|see the following|instances of|concerning)$/i;
  // A study from a theme someone typed: { cands: [{ r, t, s, k }], topics: [names] }, best first
  function ownCands(theme) {
    var terms = termsOf(theme),
      cands = [],
      used = [],
      // each word typed is its own idea ("patience", "parenting"): the study gives each a fair share
      ideas = wordsOf(theme).map(termsOf);
    if (!Object.keys(terms).length) return Promise.resolve({ cands: [], topics: [] });
    function idea(text) {
      var bi = 0,
        bs = 0;
      ideas.forEach(function (tm, i) {
        var f = fit(tm, text);
        if (f > bs) {
          bs = f;
          bi = i;
        }
      });
      return bi;
    }
    function put(r, t, s, k, g) {
      var p = parse(r);
      if (!p || !CH[p.b] || p.c > CH[p.b].length || (p.c2 || p.c) > CH[p.b].length) return;
      var n = count(p);
      if (!n || n > 40) return;
      s *= n === 1 ? 0.65 : n <= 3 ? 0.9 : n <= 25 ? 1.2 : 0.9;
      for (var i = 0; i < cands.length; i++) {
        var c = cands[i];
        if (overlaps(c.p, p)) {
          // the same passage again: it counts for more; keep the longer of the two
          c.s += s * 0.6;
          if (n > c.n && n <= 25) {
            c.p = p;
            c.n = n;
            c.r = code(p);
          }
          return;
        }
      }
      cands.push({ p: p, n: n, r: code(p), t: t, s: s, k: k, g: g });
    }
    // the app's own topics first: chosen and checked by hand
    ((window.HTG_LIBRARY && window.HTG_LIBRARY.topics) || []).forEach(function (t) {
      var s = fit(terms, t.label + ' ' + t.title + ' ' + t.id) * 1.4 + fit(terms, t.intro) * 0.2;
      if (s >= 0.65)
        (t.refs || []).forEach(function (x) {
          put(x.r || x, x.why || '', s * 1.3, 'lib:' + t.id, idea(t.label + ' ' + t.title + ' ' + t.id));
        });
    });
    return nvIndex().then(function (idx) {
      var names = {};
      idx.n.forEach(function (x) {
        names[x[0]] = x;
      });
      var scored = [];
      idx.n.forEach(function (x) {
        var nm = x[0],
          s = fit(terms, nm);
        if (s <= 0) return;
        var len = wordsOf(nm).length;
        s = s / Math.sqrt(Math.max(1, len - 0.5));
        scored.push({ name: nm, s: s });
      });
      scored.sort(function (a, b) {
        return b.s - a.s;
      });
      var top = scored.slice(0, 7).filter(function (x) {
        return x.s >= 0.5;
      });
      // a topic that only points elsewhere ("ANXIETY: see CARE"): read the one it points to
      var want = [];
      top.forEach(function (x) {
        var row = names[x.name] || [];
        if (row[1]) want.push({ name: x.name, s: x.s, g: idea(x.name) });
        else if (x.s >= 0.9)
          row.slice(2, 4).forEach(function (to) {
            if (names[to] && names[to][1]) want.push({ name: to, s: x.s * 0.9, g: idea(x.name) });
          });
      });
      var seen = {};
      want = want.filter(function (w) {
        if (seen[w.name]) return false;
        seen[w.name] = 1;
        return true;
      });
      return Promise.all(
        want.map(function (w) {
          return nvShard(w.name).then(
            function (sh) {
              return { w: w, entries: sh[w.name] || [] };
            },
            function () {
              return { w: w, entries: [] };
            }
          );
        })
      ).then(function (list) {
        list.forEach(function (x) {
          if (!x.entries.length) return;
          used.push(nice(x.w.name));
          var head = '';
          x.entries.forEach(function (e) {
            if (!e[2]) head = e[0];
            var refs = nvRefs(e[1]);
            if (!refs.length) return;
            var lab = e[0],
              f = 1 + fit(terms, lab) * 0.5 + (e[2] ? fit(terms, head) * 0.25 : 0);
            if (
              /general|exhort|remedy|promise|commanded|enjoined|instances|exemplified|precepts/i.test(head + ' ' + lab)
            )
              f *= 1.15;
            if (/wicked|sinners|ungodly|heathen|idolat|defile|ceremonial|unrighteous|enemies/i.test(head + ' ' + lab))
              f *= 0.4;
            var subj = titleCase(nice(x.w.name).toLowerCase()),
              t;
            if (!lab || GENERIC.test(lab)) t = subj;
            else if (/\b(of|to|for|in|by|on|with|from|concerning|relating to|the)$/i.test(lab) || !/\s/.test(lab))
              t = subj + ': ' + (lab === lab.toUpperCase() ? lab.toLowerCase() : lab);
            else if (e[2] && lab.length < 26) t = nice(lab) + ' (' + subj.toLowerCase() + ')';
            else
              t = nice(lab).replace(/^[a-z]/, function (c) {
                return c.toUpperCase();
              });
            refs.forEach(function (r) {
              // a whole chapter only when the entry is about just that (a story), not a long list
              if (!/:/.test(r) && refs.length > 3) return;
              put(r, t, (x.w.s * f) / Math.sqrt(1 + refs.length / 12), x.w.name, x.w.g);
            });
          });
        });
        cands.sort(function (a, b) {
          return b.s - a.s;
        });
        return { cands: cands, topics: used };
      });
    });
  }
  var OWN_N = { 2: 8, 5: 12, 10: 15 };
  // The passages for a length: the best ones, a few from each topic and book, then in Bible order
  function ownPick(cands, len) {
    var n = OWN_N[len] || 12,
      pool = cands.slice(),
      out = [],
      byK = {},
      byB = {},
      byG = {};
    while (out.length < n && pool.length) {
      var bi = 0,
        bs = -1;
      pool.forEach(function (c, i) {
        var s = c.s * Math.pow(0.8, byK[c.k] || 0) * Math.pow(0.6, byB[c.p.b] || 0) * Math.pow(0.55, byG[c.g] || 0);
        if (s > bs) {
          bs = s;
          bi = i;
        }
      });
      var c = pool.splice(bi, 1)[0];
      out.push(c);
      byK[c.k] = (byK[c.k] || 0) + 1;
      byB[c.p.b] = (byB[c.p.b] || 0) + 1;
      byG[c.g] = (byG[c.g] || 0) + 1;
    }
    return canon(
      out.map(function (c) {
        return [c.r, c.t];
      })
    );
  }
  function canon(items) {
    return items.slice().sort(function (a, b) {
      var p = parse(a[0]),
        q = parse(b[0]);
      return ORDER.indexOf(p.b) - ORDER.indexOf(q.b) || p.c - q.c || p.v - q.v;
    });
  }
  function rough(s) {
    var C = window.HTGClean;
    return !!(C && C.rough(s));
  }
  var CLEAN_MSG = 'Let’s keep study names clean and kind. Try another wording.';
  var DESIGNER = null;
  function freshD() {
    return { step: 1, tab: 'theme', pick: null, len: 5, mode: 'done', tomorrow: false, q: '', cover: '' };
  }
  /* ---------- a cover photo for the study: one of the hand-picked photos (assets/photos.json, from Pexels) ---------- */
  function photoList() {
    return ((window.HTG_PHOTOS || {}).photos || []).filter(function (x) {
      return x && /^\d+$/.test(x.id);
    });
  }
  function photoSrc(id, w) {
    return 'https://images.pexels.com/photos/' + id + '/pexels-photo-' + id + '.jpeg?auto=compress&cs=tinysrgb&w=' + w;
  }
  // the photo whose subject shares the most words with the study's name (else the quiet default, an open Bible)
  function suggestCover(name) {
    var words = String(name || '')
        .toLowerCase()
        .match(/[a-z]{4,}/g),
      best = null,
      top = 0;
    if (words)
      photoList().forEach(function (x) {
        var hay = (x.name + ' ' + x.subject).toLowerCase(),
          n = words.filter(function (w) {
            return hay.indexOf(w.replace(/s$/, '')) >= 0;
          }).length;
        if (n > top) {
          top = n;
          best = x;
        }
      });
    return best ? best.id : (window.HTG_PHOTOS || {}).default || '';
  }
  function coverPicker(D, name) {
    var list = photoList();
    if (!list.length) return '';
    if (!D.cover) D.cover = suggestCover(name);
    return (
      '<h4 class="rh-bh" id="rhdCoverH">Choose a cover photo</h4><div class="rh-covers" role="radiogroup" aria-labelledby="rhdCoverH">' +
      list
        .map(function (x) {
          var on = x.id === D.cover;
          return (
            '<button type="button" class="rh-cover' +
            (on ? ' on' : '') +
            '" role="radio" aria-checked="' +
            on +
            '" data-d="cover" data-v="' +
            esc(x.id) +
            '" title="' +
            esc(x.name) +
            '"><img src="' +
            esc(photoSrc(x.id, 280)) +
            '" alt="' +
            esc(x.alt) +
            '" loading="lazy" decoding="async"><span>' +
            esc(x.name) +
            '</span></button>'
          );
        })
        .join('') +
      '</div><p class="rh-soft rh-cover-note">Free photos from Pexels, chosen for studies like yours.</p>'
    );
  }
  function resultsHtml(q) {
    q = String(q || '').trim();
    if (!q) return { list: '', count: '' };
    var r = searchAll(q).slice(0, 8);
    var list =
      '<div class="rh-themes">' +
      r
        .map(function (x) {
          return (
            '<button type="button" class="rh-theme" data-d="pick" data-k="' +
            x.kind +
            '" data-v="' +
            esc(x.id) +
            '"><b>' +
            esc(x.name) +
            '</b><small>' +
            esc(x.about.length > 120 ? x.about.slice(0, 117).replace(/\s+\S*$/, '') + '…' : x.about) +
            '</small><span>' +
            (x.kind === 'theme' ? 'Popular theme' : 'Topic') +
            ' · ' +
            x.n +
            ' readings</span></button>'
          );
        })
        .join('') +
      '<button type="button" class="rh-theme rh-ownb" data-d="ownq"><b>Make your own theme</b><small>A study on “' +
      esc(q) +
      '”, with passages from a topical index of the whole Bible</small><span>Your own</span></button></div>';
    return {
      list: list,
      count: r.length
        ? r.length + ' stud' + (r.length === 1 ? 'y' : 'ies') + ' found for “' + q + '”'
        : 'No studies found for “' + q + '”. You can make your own.',
    };
  }
  function ownMsgHtml(D) {
    var f = D.ownFew;
    if (!f) return '';
    var sug = searchAll(f.theme).slice(0, 4);
    return (
      '<div class="rh-few"><p>' +
      (f.cands.length
        ? 'We found only ' + f.cands.length + ' passage' + (f.cands.length === 1 ? '' : 's') + ' for “'
        : 'We couldn’t find passages for “') +
      esc(f.theme) +
      '” yet. Try a broader word' +
      (sug.length ? ', or one of these studies:' : ', like “hope”, “prayer” or “trust”.') +
      '</p>' +
      (sug.length
        ? '<div class="rh-topics">' +
          sug
            .map(function (x) {
              return (
                '<button type="button" class="rh-topic" data-d="pick" data-k="' +
                x.kind +
                '" data-v="' +
                esc(x.id) +
                '">' +
                esc(x.name) +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      '<p><button type="button" class="rh-link" data-d="ownhand">Choose the passages myself</button></p></div>'
    );
  }
  function goOwn(D, theme, cands) {
    D.own = { theme: theme, title: titleCase(theme), cands: cands, edited: false };
    D.pick = { kind: 'own', id: 'own', theme: theme, name: D.own.title, items: ownPick(cands, D.len) };
    D.ownFew = null;
    D.step = 2;
    D.mode = 'done';
  }
  function startOwn(el, theme) {
    var D = el._rhd;
    theme = String(theme || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60);
    D.tab = 'own';
    D.ownQ = theme;
    D.ownErr = '';
    D.ownFew = null;
    if (theme.length < 2) D.ownErr = 'Type a theme, like “patience” or “grief”.';
    else if (rough(theme)) D.ownErr = CLEAN_MSG;
    if (D.ownErr) {
      D.focus = '#rhdOwn';
      designer(el);
      return;
    }
    D.busy = true;
    D.focus = '#rhdOwn';
    designer(el);
    ownCands(theme).then(
      function (res) {
        D.busy = false;
        if (el._rhd !== D || D.step !== 1) return;
        if (res.cands.length < 3) {
          D.ownFew = { theme: theme, cands: res.cands };
          D.focus = '.rh-few button';
        } else goOwn(D, theme, res.cands);
        designer(el);
      },
      function () {
        D.busy = false;
        if (el._rhd !== D) return;
        D.ownErr = 'The topical index couldn’t load just now. Check your connection, then try again.';
        D.focus = '#rhdOwn';
        designer(el);
      }
    );
  }
  function ownEditor(D) {
    var items = D.pick.items || [];
    return (
      '<div class="rh-ownedit"><label class="rh-lbl" for="rhdTitle">Title</label><input id="rhdTitle" class="rh-in" type="text" maxlength="60" autocomplete="off" aria-describedby="rhdTitleE" value="' +
      esc(D.own.title) +
      '"><p class="rh-err" id="rhdTitleE" role="alert">' +
      esc(D.titleErr || '') +
      '</p><h4 class="rh-bh" id="rhdPh">Passages (' +
      items.length +
      ')</h4>' +
      (items.length
        ? '<ul class="rh-plist" aria-labelledby="rhdPh">' +
          items
            .map(function (x, i) {
              var p = parse(x[0]),
                l = p ? label(p) : x[0];
              return (
                '<li><span><b>' +
                esc(l) +
                '</b>' +
                (x[1] ? '<small>' + esc(x[1]) + '</small>' : '') +
                '</span><button type="button" class="rh-rm" data-d="rm" data-v="' +
                i +
                '" aria-label="Remove ' +
                esc(l) +
                '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>'
              );
            })
            .join('') +
          '</ul>'
        : '<p class="rh-soft">No passages yet. Add one below.</p>') +
      '<form class="rh-add" data-f="add" novalidate><label class="rh-lbl" for="rhdAdd">Add a passage</label><div class="rh-inrow"><input id="rhdAdd" class="rh-in" type="text" maxlength="40" autocomplete="off" placeholder="Psalm 23 or James 1:2-4" aria-describedby="rhdAddE"><button type="submit" class="rh-btn rh-ghost">Add</button></div><p class="rh-err" id="rhdAddE" role="alert">' +
      esc(D.addErr || '') +
      '</p></form><p class="rh-soft rh-small">Passages chosen with the help of Nave’s Topical Bible (1896; data compiled by Brady Stephenson, CC BY 4.0). Remove any you like, or add your own.</p></div>'
    );
  }
  function designer(el, a) {
    useApi(a);
    if (!el) return;
    var D = el._rhd || (el._rhd = freshD());
    el.classList.add('rh-des');
    var tabs = [
      ['theme', 'Popular'],
      ['book', 'A book'],
    ]
      .concat(window.HTG_LIBRARY && window.HTG_LIBRARY.topics ? [['topic', 'A topic']] : [])
      .concat([['own', 'Your own']]);
    var stepper =
      '<ol class="rh-steps" aria-label="Steps">' +
      ['What', 'How long', 'Finish']
        .map(function (t, i) {
          return (
            '<li class="' +
            (D.step === i + 1 ? 'now' : D.step > i + 1 ? 'on' : '') +
            '"><b>' +
            (i + 1) +
            '</b>' +
            t +
            '</li>'
          );
        })
        .join('') +
      '</ol>';
    var body = '';
    if (D.step === 1) {
      var R0 = resultsHtml(D.q);
      body =
        '<h3 class="rh-q-h">What would you like to study?</h3>' +
        '<div class="rh-search"><label class="rh-lbl" for="rhdQ">Search themes and topics</label><input id="rhdQ" class="rh-in" type="search" maxlength="60" autocomplete="off" placeholder="Try worry, marriage or Psalm 23" value="' +
        esc(D.q || '') +
        '"></div><p class="rh-scount rh-soft rh-small" id="rhdQn" aria-live="polite">' +
        esc(R0.count) +
        '</p><div class="rh-sres">' +
        R0.list +
        '</div><div class="rh-browse"' +
        (String(D.q || '').trim() ? ' hidden' : '') +
        '><div class="rh-tabs" role="tablist">' +
        tabs
          .map(function (t) {
            return (
              '<button type="button" role="tab" class="rh-tab" data-d="tab" data-v="' +
              t[0] +
              '" aria-selected="' +
              (D.tab === t[0]) +
              '">' +
              t[1] +
              '</button>'
            );
          })
          .join('') +
        '</div>';
      if (D.tab === 'theme')
        body +=
          '<div class="rh-themes">' +
          THEMES.map(function (t) {
            var n = t.items.length;
            return (
              '<button type="button" class="rh-theme" data-d="pick" data-k="theme" data-v="' +
              t.id +
              '"><b>' +
              esc(t.name) +
              '</b><small>' +
              esc(t.about) +
              '</small><span>' +
              n +
              ' readings</span></button>'
            );
          }).join('') +
          '</div>';
      if (D.tab === 'book')
        body += ['Old Testament', 'New Testament']
          .map(function (h, j) {
            return (
              '<h4 class="rh-bh">' +
              h +
              '</h4><div class="rh-books">' +
              ORDER.slice(j ? NT0 : 0, j ? ORDER.length : NT0)
                .map(function (b) {
                  return (
                    '<button type="button" class="rh-book" data-d="pick" data-k="book" data-v="' +
                    b +
                    '">' +
                    esc(bookName(b)) +
                    '</button>'
                  );
                })
                .join('') +
              '</div>'
            );
          })
          .join('');
      if (D.tab === 'topic') {
        var T = window.HTG_LIBRARY.topics;
        body +=
          '<div class="rh-topics">' +
          T.map(function (t) {
            return (
              '<button type="button" class="rh-topic" data-d="pick" data-k="topic" data-v="' +
              esc(t.id) +
              '">' +
              esc(t.label || t.title) +
              '</button>'
            );
          }).join('') +
          '</div>';
      }
      if (D.tab === 'own')
        body +=
          '<form class="rh-own" data-f="own" novalidate><label class="rh-lbl" for="rhdOwn">Your theme</label><small class="rh-soft" id="rhdOwnH">Anything on your heart, like patience in parenting, grief or starting a business. We’ll find the passages.</small><div class="rh-inrow"><input id="rhdOwn" class="rh-in" type="text" maxlength="60" autocomplete="off" aria-describedby="rhdOwnH rhdOwnE" value="' +
          esc(D.ownQ || '') +
          '"><button type="submit" class="rh-btn rh-main"' +
          (D.busy ? ' disabled' : '') +
          '>' +
          (D.busy ? 'Finding…' : 'Find passages') +
          '</button></div><p class="rh-err" id="rhdOwnE" role="alert">' +
          esc(D.ownErr || '') +
          '</p><div class="rh-ownmsg" aria-live="polite">' +
          (D.busy ? '<p class="rh-soft">Finding passages…</p>' : ownMsgHtml(D)) +
          '</div></form>';
      body +=
        '<p class="rh-soft rh-small">Or <button type="button" class="rh-link" data-d="plans">choose a popular plan</button>, like Read the Bible in a Year.</p></div>';
    } else if (D.step === 2) {
      body =
        '<h3 class="rh-q-h">How long each day?</h3><p class="rh-soft">' +
        esc(pickName(D.pick)) +
        '</p><div class="rh-lenpick">' +
        [
          [2, 'A few verses', 'Perfect for a busy day'],
          [5, 'A short passage', 'Read, think, pray'],
          [10, 'A deeper read', 'Room to linger'],
        ]
          .map(function (x) {
            return (
              '<button type="button" class="rh-lenc' +
              (D.len === x[0] ? ' on' : '') +
              '" data-d="len" data-v="' +
              x[0] +
              '"><b>' +
              x[0] +
              ' minutes</b><span>' +
              x[1] +
              '</span><small>' +
              x[2] +
              '</small></button>'
            );
          })
          .join('') +
        '</div>' +
        '<div class="rh-row rh-end"><button type="button" class="rh-btn rh-ghost" data-d="back">Back</button><button type="button" class="rh-btn rh-main" data-d="next">Next</button></div>';
    } else {
      var own = D.pick.kind === 'own',
        none = own && !(D.pick.items || []).length,
        fo = none ? [] : finishOptions(D.pick, D.len);
      if (
        D.mode !== 'done' &&
        !fo.some(function (o) {
          return String(o.n) === D.mode;
        })
      )
        D.mode = 'done';
      var p = none ? null : buildPlan(D.pick, D.len, D.mode, D.tomorrow),
        full = none ? 0 : D.mode === 'done' ? p.days.length : days0(D.pick, D.len).length;
      var opts = [
        ['done', 'Until it’s done', full + ' day' + (full === 1 ? '' : 's') + ', ' + D.len + ' minutes a day'],
      ].concat(
        fo.map(function (o) {
          return [
            String(o.n),
            'In ' + o.n + ' days',
            'about ' + o.mins + ' minute' + (o.mins === 1 ? '' : 's') + ' a day',
          ];
        })
      );
      body =
        (own
          ? '<h3 class="rh-q-h">Your study</h3>' + ownEditor(D) + '<h4 class="rh-bh">When should it finish?</h4>'
          : '<h3 class="rh-q-h">When should it finish?</h3><p class="rh-soft">' + esc(pickName(D.pick)) + '</p>') +
        '<div class="rh-modes">' +
        opts
          .map(function (o) {
            return (
              '<button type="button" class="rh-mode' +
              (D.mode === o[0] ? ' on' : '') +
              '" data-d="mode" data-v="' +
              o[0] +
              '"><b>' +
              esc(o[1]) +
              '</b><small>' +
              esc(o[2]) +
              '</small></button>'
            );
          })
          .join('') +
        '</div>' +
        coverPicker(D, own ? D.own && (D.own.title || D.own.theme) : pickName(D.pick)) +
        '<div class="rh-start" role="group" aria-label="Start"><button type="button" class="rh-opt" data-d="when" data-v="0" aria-pressed="' +
        !D.tomorrow +
        '">Start today</button><button type="button" class="rh-opt" data-d="when" data-v="1" aria-pressed="' +
        D.tomorrow +
        '">Start tomorrow</button></div>' +
        (p
          ? '<div class="rh-preview"><b>' +
            esc(p.name) +
            '</b><span>' +
            esc(p.about) +
            '</span><ol>' +
            p.days
              .slice(0, 3)
              .map(function (d) {
                return '<li><b>' + esc(d.t) + '</b></li>';
              })
              .join('') +
            (p.days.length > 3 ? '<li class="more">and ' + (p.days.length - 3) + ' more</li>' : '') +
            '</ol></div>'
          : '') +
        '<div class="rh-row rh-end"><button type="button" class="rh-btn rh-ghost" data-d="back">Back</button><button type="button" class="rh-btn rh-main" data-d="create"' +
        (none ? ' disabled' : '') +
        '>Create my study</button></div>';
    }
    el.innerHTML = stepper + '<div class="rh-dbody">' + body + '</div>';
    if (!el._rhdc) {
      el._rhdc = 1;
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-d]');
        if (!b) return;
        var k = b.getAttribute('data-d'),
          v = b.getAttribute('data-v'),
          D2 = el._rhd;
        if (k === 'tab') D2.tab = v;
        else if (k === 'ownq') {
          var q0 = D2.q;
          D2.q = '';
          startOwn(el, q0);
          return;
        } else if (k === 'ownhand') {
          goOwn(D2, D2.ownFew ? D2.ownFew.theme : D2.ownQ, D2.ownFew ? D2.ownFew.cands : []);
        } else if (k === 'rm') {
          var its = D2.pick.items || [];
          its.splice(+v, 1);
          D2.own.edited = true;
          D2.focus = its.length ? '.rh-rm[data-v="' + Math.min(+v, its.length - 1) + '"]' : '#rhdAdd';
        } else if (k === 'pick') {
          D2.pick = { kind: b.getAttribute('data-k'), id: v };
          D2.cover = ''; // suggested again for this pick
          D2.step = 2;
          D2.mode = 'done';
        } else if (k === 'len') {
          D2.len = +v;
        } else if (k === 'next') {
          D2.step = 3;
          if (D2.pick.kind === 'own' && !D2.own.edited) D2.pick.items = ownPick(D2.own.cands, D2.len);
        } else if (k === 'back') D2.step = Math.max(1, D2.step - 1);
        else if (k === 'mode') D2.mode = v;
        else if (k === 'when') D2.tomorrow = v === '1';
        else if (k === 'cover') {
          D2.cover = v;
          $$('.rh-cover', el).forEach(function (c) {
            var on = c.getAttribute('data-v') === v;
            c.classList.toggle('on', on);
            c.setAttribute('aria-checked', String(on));
          });
          return; // the strip keeps its place
        } else if (k === 'plans') {
          if (DESIGNER) sheetClose(DESIGNER);
          var a2 = api();
          if (a2 && a2.openTab) a2.openTab('plans');
          return;
        } else if (k === 'create') {
          if (D2.pick.kind === 'own') {
            var tt = String(D2.own.title || '')
              .replace(/\s+/g, ' ')
              .trim();
            D2.titleErr = rough(tt) ? CLEAN_MSG : '';
            if (D2.titleErr) {
              D2.focus = '#rhdTitle';
              designer(el);
              return;
            }
            D2.pick.name = tt || titleCase(D2.own.theme);
            if (!(D2.pick.items || []).length) return;
          }
          var plan = buildPlan(D2.pick, D2.len, D2.mode, D2.tomorrow);
          if (D2.cover) plan.cover = D2.cover;
          el._rhd = freshD();
          if (DESIGNER && DESIGNER.body === el) sheetClose(DESIGNER);
          else designer(el);
          addPlan(plan);
          return;
        }
        var hf = !!D2.focus;
        designer(el);
        var f = $('.rh-dbody button', el);
        if (f && k !== 'tab' && !hf) f.focus();
      });
      el.addEventListener('input', function (e) {
        var D2 = el._rhd,
          t = e.target;
        if (t.id === 'rhdQ') {
          D2.q = t.value;
          var R = resultsHtml(D2.q),
            br = $('.rh-browse', el);
          $('.rh-sres', el).innerHTML = R.list;
          $('#rhdQn', el).textContent = R.count;
          if (br) br.hidden = !!D2.q.trim();
        } else if (t.id === 'rhdTitle' && D2.own) {
          D2.own.title = t.value;
          D2.pick.name = t.value.trim() || titleCase(D2.own.theme);
          var pb = $('.rh-preview > b', el);
          if (pb) pb.textContent = D2.pick.name;
        } else if (t.id === 'rhdOwn') D2.ownQ = t.value;
      });
      el.addEventListener('submit', function (e) {
        var f = e.target.getAttribute('data-f'),
          D2 = el._rhd;
        if (!f) return;
        e.preventDefault();
        if (f === 'own') {
          if (!D2.busy) startOwn(el, $('#rhdOwn', el).value);
          return;
        }
        if (f === 'add') {
          var raw = $('#rhdAdd', el).value.trim(),
            p = raw ? parse(raw) : null,
            its = D2.pick.items || (D2.pick.items = []);
          D2.addErr = '';
          if (!raw) D2.addErr = 'Type a reference, like Psalm 23 or John 3:16-18.';
          else if (!p || p.c > CH[p.b].length || (p.c2 || p.c) > CH[p.b].length || !(p.e >= 1) || !count(p))
            D2.addErr = 'We couldn’t read “' + raw + '”. Try Psalm 23 or John 3:16-18.';
          else if (count(p) > 80) D2.addErr = 'That’s a long passage. Try a chapter or less.';
          else if (
            its.some(function (x) {
              return overlaps(parse(x[0]), p);
            })
          )
            D2.addErr = label(p) + ' is already in your study.';
          else {
            its.push([code(p), '']);
            D2.pick.items = canon(its);
            D2.own.edited = true;
          }
          D2.focus = '#rhdAdd';
          designer(el);
          if (D2.addErr) $('#rhdAdd', el).value = raw;
        }
      });
    }
    if (D.focus) {
      var ff = $(D.focus, el);
      D.focus = null;
      if (ff) ff.focus();
    }
  }
  function pickName(p) {
    if (!p) return '';
    if (p.kind === 'book') return bookName(p.id);
    if (p.kind === 'own') return p.name || titleCase(p.theme);
    if (p.kind === 'theme')
      return (
        (
          THEMES.filter(function (t) {
            return t.id === p.id;
          })[0] || {}
        ).name || ''
      );
    var t = topicOf(p.id);
    return t ? t.title || t.label : '';
  }
  function openDesigner() {
    var o = sheetOpen('Design your study');
    DESIGNER = o;
    var el = document.createElement('div');
    o.body.appendChild(el);
    designer(el);
    o.body = el;
  }

  /* ---------- the address: #today/<moment>, and notification taps ---------- */
  function fromAddress() {
    var m = /^#today\/(morning|midday|evening)$/.exec(location.hash);
    if (m && (!FLOW || FLOW.id !== m[1])) openMoment(m[1]);
    else if (!m && FLOW) closeFlow(true);
  }
  window.addEventListener('hashchange', fromAddress);
  var tries = 0;
  function whenReady() {
    if (window.HTGBX) {
      useApi(window.HTGBX);
      fromAddress();
      refreshDaily();
    } else if (++tries < 200) setTimeout(whenReady, 150);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', whenReady);
  else setTimeout(whenReady, 0);
  try {
    if ('serviceWorker' in navigator)
      navigator.serviceWorker.addEventListener('message', function (e) {
        var d = e.data || {};
        if (d.type === 'htg-open' && d.url) {
          try {
            var u = new URL(d.url, location.href);
            if (u.hash) {
              if (location.hash === u.hash) fromAddress();
              else location.hash = u.hash;
            }
          } catch (er) {
            /* none */
          }
        }
      });
  } catch (e) {
    /* no workers */
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && FLOW && !$('.rh-sheet')) {
      closeFlow();
      return;
    }
    if (e.key !== 'Tab') return;
    // Keep the keyboard inside the dialog that is open (the newest one)
    var boxes = $$('.rh-flow, .rh-sheet'),
      box = boxes[boxes.length - 1];
    if (!box) return;
    var f = $$(
      'button:not([disabled]):not([hidden]), input, select, a[href], [tabindex]:not([tabindex="-1"])',
      box
    ).filter(function (x) {
      return x.offsetParent !== null;
    });
    if (!f.length) return;
    var first = f[0],
      last = f[f.length - 1];
    if (!box.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  // Once a day: fresh words for the worker and the server (the days ahead change: new devotions, new psalms).
  function refreshDaily() {
    var s = state();
    if (!s.setup) return;
    saveForWorker(s);
    var push = sget('push', null);
    if (s.remind && push && push.synced !== dayKey()) pushSync();
  }
  // Another device changed the rhythm (sync): redraw, and give this device's reminders the new times.
  window.addEventListener('htg:bible-synced', function (e) {
    var k = (e.detail && e.detail.keys) || [];
    redrawAll();
    if (k.indexOf('rhythm') >= 0) {
      saveForWorker(state());
      laterPushSync();
    }
  });

  // todayCard(el, api)  the card on Today
  // mount(el, api)      the rhythm settings in Me
  // designer(el, api)   Design your study, drawn into el; openDesigner() opens it in a sheet
  // openMoment(id)      'morning' | 'midday' | 'evening'
  window.HTGRhythm = {
    todayCard: todayCard,
    mount: mount,
    designer: designer,
    openDesigner: openDesigner,
    openMoment: openMoment,
    quickSetup: quickSetup,
    state: state,
    nextMoment: function () {
      return nextMoment(state());
    },
    _test: {
      searchAll: searchAll,
      ownCands: ownCands,
      ownPick: ownPick,
      termsOf: termsOf,
      fit: fit,
      parse: parse,
      label: label,
      code: code,
      each: each,
      buildPlan: buildPlan,
      pack: pack,
      exactDays: exactDays,
      finishOptions: finishOptions,
      segmentsFor: segmentsFor,
      THEMES: THEMES,
      icsText: function () {
        return icsText(state());
      },
      lineFor: lineFor,
      psalmFor: psalmFor,
      plan: function () {
        return plan(state());
      },
      verses: verses,
      CH: CH,
      ORDER: ORDER,
    },
  };
})();
