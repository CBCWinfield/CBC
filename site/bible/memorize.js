/* God's Word Memorize (window.HTGMemorize): the verse list and a daily practice scheduled by a Leitner system
   (reviews after 1, 2, 4, 7, 14, 30, 60 and 120 days; mastered from box 5). Stored under api.store('mem'). */
(function () {
  'use strict';
  if (window.HTGMemorize) return;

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
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)),
        t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function today() {
    return dayKey(window.HTGMemorize && HTGMemorize._now ? HTGMemorize._now() : new Date());
  }
  function addDays(key, n) {
    var p = key.split('-'),
      d = new Date(+p[0], +p[1] - 1, +p[2] + n, 12);
    return dayKey(d);
  }
  function daysBetween(a, b) {
    var pa = a.split('-'),
      pb = b.split('-');
    return Math.round((new Date(+pb[0], +pb[1] - 1, +pb[2], 12) - new Date(+pa[0], +pa[1] - 1, +pa[2], 12)) / 864e5);
  }
  function reduced() {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      return false;
    }
  }
  var I = {
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
    listen:
      '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    book: '<path d="M4 5c3-1.5 5.5-1.5 8 0v15c-2.5-1.5-5-1.5-8 0zM20 5c-3-1.5-5.5-1.5-8 0v15c2.5-1.5 5-1.5 8 0z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  };
  function ic(d, cls) {
    return '<svg class="mz-ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  }

  /* ---------- references ---------- */
  var CODES = [
    'GEN',
    'EXO',
    'LEV',
    'NUM',
    'DEU',
    'JOS',
    'JDG',
    'RUT',
    '1SA',
    '2SA',
    '1KI',
    '2KI',
    '1CH',
    '2CH',
    'EZR',
    'NEH',
    'EST',
    'JOB',
    'PSA',
    'PRO',
    'ECC',
    'SNG',
    'ISA',
    'JER',
    'LAM',
    'EZK',
    'DAN',
    'HOS',
    'JOL',
    'AMO',
    'OBA',
    'JON',
    'MIC',
    'NAM',
    'HAB',
    'ZEP',
    'HAG',
    'ZEC',
    'MAL',
    'MAT',
    'MRK',
    'LUK',
    'JHN',
    'ACT',
    'ROM',
    '1CO',
    '2CO',
    'GAL',
    'EPH',
    'PHP',
    'COL',
    '1TH',
    '2TH',
    '1TI',
    '2TI',
    'TIT',
    'PHM',
    'HEB',
    'JAS',
    '1PE',
    '2PE',
    '1JN',
    '2JN',
    '3JN',
    'JUD',
    'REV',
  ];
  var NAMES = [
    'Genesis',
    'Exodus',
    'Leviticus',
    'Numbers',
    'Deuteronomy',
    'Joshua',
    'Judges',
    'Ruth',
    '1 Samuel',
    '2 Samuel',
    '1 Kings',
    '2 Kings',
    '1 Chronicles',
    '2 Chronicles',
    'Ezra',
    'Nehemiah',
    'Esther',
    'Job',
    'Psalms',
    'Proverbs',
    'Ecclesiastes',
    'Song of Solomon',
    'Isaiah',
    'Jeremiah',
    'Lamentations',
    'Ezekiel',
    'Daniel',
    'Hosea',
    'Joel',
    'Amos',
    'Obadiah',
    'Jonah',
    'Micah',
    'Nahum',
    'Habakkuk',
    'Zephaniah',
    'Haggai',
    'Zechariah',
    'Malachi',
    'Matthew',
    'Mark',
    'Luke',
    'John',
    'Acts',
    'Romans',
    '1 Corinthians',
    '2 Corinthians',
    'Galatians',
    'Ephesians',
    'Philippians',
    'Colossians',
    '1 Thessalonians',
    '2 Thessalonians',
    '1 Timothy',
    '2 Timothy',
    'Titus',
    'Philemon',
    'Hebrews',
    'James',
    '1 Peter',
    '2 Peter',
    '1 John',
    '2 John',
    '3 John',
    'Jude',
    'Revelation',
  ];
  function bookName(code) {
    if (API && API.bookName) {
      var n = API.bookName(code);
      if (n && n !== code) return n;
    }
    var i = CODES.indexOf(code);
    return i >= 0 ? NAMES[i] : code;
  }
  // 'JHN 3:16', 'JHN 3:16-17', 'JHN.3.16', { b, c, v, e }, or (through the app) 'John 3:16'
  function toRef(x) {
    if (!x) return null;
    if (typeof x === 'object' && x.b)
      return x.v ? { b: x.b, c: +x.c, v: +x.v, e: x.e && +x.e > +x.v ? +x.e : 0 } : null;
    var s = String(x).trim(),
      m = s.match(/^([1-3A-Z]{3})[ .](\d+)[:.](\d+)(?:-(\d+))?$/);
    if (m && CODES.indexOf(m[1]) >= 0) return { b: m[1], c: +m[2], v: +m[3], e: m[4] && +m[4] > +m[3] ? +m[4] : 0 };
    if (API && API.parseRef) {
      var r = API.parseRef(s);
      if (r && r.b && r.v) return { b: r.b, c: +r.c, v: +r.v, e: r.e && +r.e > +r.v ? +r.e : 0 };
    }
    return null;
  }
  function idOf(r) {
    return r.b + '.' + r.c + '.' + r.v + (r.e ? '-' + r.e : '');
  }
  function refOf(id) {
    var m = String(id).match(/^([1-3A-Z]{3})\.(\d+)\.(\d+)(?:-(\d+))?$/);
    return m ? { b: m[1], c: +m[2], v: +m[3], e: m[4] ? +m[4] : 0 } : null;
  }
  function label(r) {
    if (API && API.refLabel) {
      try {
        var l = API.refLabel(r);
        if (l) return l;
      } catch (e) {
        /* our own */
      }
    }
    return bookName(r.b) + ' ' + r.c + ':' + r.v + (r.e ? '–' + r.e : '');
  }

  /* ---------- what is kept ---------- */
  var API = null,
    M = null;
  var STARTER = {
    id: 'start',
    name: 'Start here',
    about: 'Eight verses every believer should know by heart.',
    refs: ['JHN 3:16', 'ROM 3:23', 'ROM 6:23', 'EPH 2:8-9', 'PSA 119:11', 'PRO 3:5-6', 'PHP 4:13', '1JN 1:9'],
  };
  var EXTRA_REFS = [
    'PSA 23:1',
    'ISA 40:31',
    'JER 29:11',
    'MAT 6:33',
    'JHN 14:6',
    'ROM 8:28',
    'ROM 12:2',
    'GAL 2:20',
    'HEB 11:1',
    'JOS 1:9',
    '2TI 3:16',
    'ROM 5:8',
    'MAT 11:28',
    'PSA 46:1',
    '1PE 5:7',
    'JHN 1:1',
  ];
  function blank() {
    return { v: 1, verses: {}, order: [], texts: {}, days: {}, sound: true, done: {} };
  }
  function load() {
    var m = null;
    try {
      m = API && API.store ? API.store.get('mem', null) : JSON.parse(localStorage.getItem('htg.bible.mem') || 'null');
    } catch (e) {
      m = null;
    }
    if (!m || typeof m !== 'object' || !m.verses) m = blank();
    var b = blank();
    Object.keys(b).forEach(function (k) {
      if (m[k] == null) m[k] = b[k];
    });
    m.order = (m.order || []).filter(function (id) {
      return m.verses[id];
    });
    Object.keys(m.verses).forEach(function (id) {
      if (m.order.indexOf(id) < 0) m.order.push(id);
    });
    return m;
  }
  function save() {
    // the text cache can grow; keep only the current version's and the last one's
    try {
      if (API && API.store) API.store.set('mem', M);
      else localStorage.setItem('htg.bible.mem', JSON.stringify(M));
    } catch (e) {
      /* this visit only */
    }
  }
  function mem() {
    if (!M) M = load();
    return M;
  }
  function packs() {
    var L =
      window.HTG_LIBRARY && Array.isArray(window.HTG_LIBRARY.packs)
        ? window.HTG_LIBRARY.packs.filter(function (p) {
            return p && p.id && Array.isArray(p.refs) && p.refs.length;
          })
        : [];
    if (!L.length) return [STARTER];
    return L;
  }
  function verId() {
    try {
      return (API && API.version && API.version().id) || 'KJV';
    } catch (e) {
      return 'KJV';
    }
  }
  function verShort() {
    try {
      var v = API && API.version && API.version();
      return (v && (v.short || v.id)) || 'KJV';
    } catch (e) {
      return 'KJV';
    }
  }
  function textOf(id) {
    return mem().texts[verId() + '|' + id] || '';
  }
  // Fetch any missing verse text in the current version. Resolves when all asked are known (or failed).
  var pending = {}; // version|id -> the promise fetching it, so a second ask waits for the first
  function ensureTexts(ids) {
    var vid = verId(),
      wait = [],
      need = [];
    ids.forEach(function (id) {
      var k = vid + '|' + id;
      if (mem().texts[k]) return;
      if (pending[k]) wait.push(pending[k]);
      else need.push(id);
    });
    if (need.length && API && API.verseTexts) {
      var p = API.verseTexts(need.map(refOf))
        .then(
          function (texts) {
            need.forEach(function (id, i) {
              var t = String((texts || [])[i] || '')
                .replace(/\s+/g, ' ')
                .trim();
              if (t) M.texts[vid + '|' + id] = t;
            });
            // keep the texts of this version and one other, so the cache stays small
            var keep = {};
            keep[vid] = 1;
            var vs = Object.keys(M.texts)
              .map(function (k) {
                return k.split('|')[0];
              })
              .filter(function (v) {
                return v !== vid;
              });
            if (vs.length) keep[vs[vs.length - 1]] = 1;
            Object.keys(M.texts).forEach(function (k) {
              if (!keep[k.split('|')[0]]) delete M.texts[k];
            });
            save();
          },
          function () {
            /* tried; they show as not loaded */
          }
        )
        .then(function () {
          need.forEach(function (id) {
            delete pending[vid + '|' + id];
          });
        });
      need.forEach(function (id) {
        pending[vid + '|' + id] = p;
      });
      wait.push(p);
    }
    return Promise.all(wait);
  }

  /* ---------- the schedule ---------- */
  var GAP = [0, 1, 2, 4, 7, 14, 30, 60, 120],
    MASTER = 5;
  function isDue(x, t) {
    return x.due <= (t || today()) && x.last !== (t || today());
  }
  function dueIds() {
    var t = today();
    return mem()
      .order.filter(function (id) {
        return isDue(M.verses[id], t);
      })
      .sort(function (a, z) {
        return M.verses[a].due < M.verses[z].due
          ? -1
          : M.verses[a].due > M.verses[z].due
            ? 1
            : M.verses[a].box - M.verses[z].box;
      });
  }
  function todayPlan() {
    var due = dueIds(),
      rev = due.filter(function (id) {
        return M.verses[id].reps > 0;
      }),
      fresh = due.filter(function (id) {
        return !M.verses[id].reps;
      });
    var r = rev.slice(0, 5),
      f = fresh.slice(0, Math.max(rev.length ? 1 : 2, Math.min(2, 5 - r.length)));
    return { rev: r, fresh: f, ids: r.concat(f), more: Math.max(0, due.length - r.length - f.length) };
  }
  function planWords(tp) {
    var a = [];
    if (tp.rev.length) a.push(tp.rev.length + (tp.rev.length === 1 ? ' verse' : ' verses') + ' to review');
    if (tp.fresh.length)
      a.push(
        tp.fresh.length + ' new' + (tp.rev.length ? '' : tp.fresh.length === 1 ? ' verse to learn' : ' verses to learn')
      );
    return a.join(' and ');
  }
  function minutes(tp) {
    return Math.max(2, Math.round(tp.rev.length * 0.9 + tp.fresh.length * 1.6));
  }
  function addId(r, quiet) {
    if (!r) return false;
    var id = idOf(r),
      m = mem();
    if (m.verses[id]) return false;
    m.verses[id] = { id: id, added: Date.now(), box: 0, due: today(), last: '', reps: 0, lapses: 0, hist: [] };
    m.order.push(id);
    if (!quiet) save();
    return id;
  }
  // score 0..1 for one verse's review today
  function grade(id, score, counts) {
    var x = mem().verses[id];
    if (!x) return null;
    var t = today(),
      before = x.box;
    if (counts) {
      if (score >= 0.7) {
        x.box = Math.min(GAP.length - 1, x.box + 1);
        x.due = addDays(t, GAP[x.box]);
        x.reps++;
      } else if (score >= 0.4) {
        x.due = addDays(t, 1);
      } // not yet steady: same box, again tomorrow
      else {
        x.lapses++;
        x.box = x.box > 2 ? x.box - 2 : x.box > 0 ? 1 : 0;
        x.due = addDays(t, 1);
      }
      x.last = t;
    } else if (score < 0.4 && x.due > addDays(t, 1)) {
      x.due = addDays(t, 1);
    } // extra practice that went poorly: see it again soon
    x.hist = (x.hist || []).concat([[t, Math.round(score * 100) / 100]]).slice(-12);
    if (x.box >= MASTER && !x.mastered) x.mastered = t;
    if (x.box < MASTER && x.mastered && x.box < MASTER - 1) x.mastered = '';
    save();
    return { before: before, after: x.box };
  }
  function level(x) {
    return Math.min(MASTER, x.box);
  }
  function streakDays() {
    var d = mem().days,
      t = today(),
      n = 0,
      k = d[t] ? t : addDays(t, -1);
    while (d[k]) {
      n++;
      k = addDays(k, -1);
    }
    return n;
  }

  /* ---------- words ---------- */
  var STOP = {
    the: 1,
    and: 1,
    that: 1,
    for: 1,
    unto: 1,
    with: 1,
    his: 1,
    him: 1,
    they: 1,
    them: 1,
    but: 1,
    not: 1,
    all: 1,
    are: 1,
    was: 1,
    were: 1,
    shall: 1,
    thee: 1,
    thou: 1,
    thy: 1,
    you: 1,
    your: 1,
    from: 1,
    which: 1,
    this: 1,
    then: 1,
    have: 1,
    hath: 1,
    be: 1,
    is: 1,
    of: 1,
    to: 1,
    in: 1,
    a: 1,
    an: 1,
    it: 1,
    as: 1,
    by: 1,
    or: 1,
    on: 1,
    at: 1,
    so: 1,
    we: 1,
    he: 1,
    she: 1,
    me: 1,
    my: 1,
    our: 1,
    us: 1,
    ye: 1,
    i: 1,
    will: 1,
    also: 1,
    into: 1,
    upon: 1,
    there: 1,
    their: 1,
    these: 1,
    those: 1,
    who: 1,
    whom: 1,
    what: 1,
    when: 1,
    may: 1,
    can: 1,
    its: 1,
    has: 1,
    had: 1,
    did: 1,
    do: 1,
    does: 1,
    if: 1,
    no: 1,
    nor: 1,
    out: 1,
    up: 1,
  };
  function norm(w) {
    return String(w)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[’'`]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '');
  }
  function words(t) {
    return String(t)
      .replace(/[—–]/g, function (m) {
        return ' ' + m + ' ';
      })
      .split(/\s+/)
      .filter(function (w) {
        return w && /[\p{L}\p{N}]/u.test(w);
      });
  }
  function core(w) {
    var m = String(w).match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
    return m ? { pre: m[1], word: m[2], post: m[3] } : { pre: '', word: w, post: '' };
  }
  function lev(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var p = [],
      q,
      i,
      j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      q = [i];
      for (j = 1; j <= b.length; j++)
        q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = q;
    }
    return p[b.length];
  }
  function near(a, b) {
    if (a === b) return true;
    var n = Math.max(a.length, b.length);
    return n >= 4 && lev(a, b) <= (n >= 8 ? 2 : 1);
  }
  // how much of the verse was typed: words matched in order (forgiving), as 0..1, and which words were missed
  function compare(expected, typed) {
    var E = words(expected).map(norm).filter(Boolean),
      T = words(typed).map(norm).filter(Boolean),
      n = E.length,
      m = T.length,
      L = [],
      i,
      j;
    for (i = 0; i <= n; i++) {
      L[i] = [];
      for (j = 0; j <= m; j++) L[i][j] = 0;
    }
    for (i = n - 1; i >= 0; i--)
      for (j = m - 1; j >= 0; j--)
        L[i][j] = near(E[i], T[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var hit = {};
    i = 0;
    j = 0;
    while (i < n && j < m) {
      if (near(E[i], T[j])) {
        hit[i] = 1;
        i++;
        j++;
      } else if (L[i + 1][j] >= L[i][j + 1]) i++;
      else j++;
    }
    var got = Object.keys(hit).length,
      extra = Math.max(0, m - got);
    return { score: n ? Math.max(0, got / n - (0.5 * extra) / n) : 0, hit: hit };
  }
  // phrase chunks for Put it in order
  function chunks(t) {
    var ws = words(t),
      out = [],
      cur = [],
      size = ws.length <= 10 ? 2 : ws.length <= 24 ? 4 : 5;
    ws.forEach(function (w, i) {
      cur.push(w);
      var end = /[,;:.?!][’”'")]*$/.test(w),
        small = STOP[norm(w)] && !end,
        nextEnd = ws[i + 1] && /[,;:.?!][’”'")]*$/.test(ws[i + 1]);
      if (
        !small &&
        ((end && cur.length >= Math.max(2, size - 1)) || (cur.length >= size + 2 && !nextEnd) || cur.length >= size + 4)
      ) {
        out.push(cur.join(' '));
        cur = [];
      }
      if (i === ws.length - 1 && cur.length) {
        if (cur.length < 2 && out.length) out[out.length - 1] += ' ' + cur.join(' ');
        else out.push(cur.join(' '));
        cur = [];
      }
    });
    return out;
  }

  /* ---------- sounds (soft, optional) ---------- */
  var AC = null;
  function chime(kind) {
    if (!mem().sound) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var notes = kind === 'done' ? [523.25, 659.25, 783.99, 1046.5] : kind === 'ok' ? [659.25, 880] : [329.63];
      notes.forEach(function (f, i) {
        var o = AC.createOscillator(),
          g = AC.createGain(),
          t0 = AC.currentTime + i * (kind === 'done' ? 0.11 : 0.09);
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(kind === 'no' ? 0.05 : 0.08, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + (kind === 'no' ? 0.25 : 0.4));
        o.connect(g);
        g.connect(AC.destination);
        o.start(t0);
        o.stop(t0 + 0.45);
      });
    } catch (e) {
      /* no sound here */
    }
  }

  /* ---------- a practice session ---------- */
  var MODE = {
    read: 'Read and listen',
    gaps: 'Fill the gaps',
    first: 'First letters',
    order: 'Put it in order',
    type: 'Type it',
    match: 'Which reference?',
  };
  var S = null,
    LESSON = null;
  function plan(ids, opts) {
    // prompts per verse by how well it's known; new verses are introduced gently
    var lists = ids.map(function (id) {
      var x = M.verses[id],
        b = x.box,
        t = textOf(id),
        n = words(t).length,
        ms;
      if (b === 0 && !x.reps) ms = ['read', 'gaps', 'order'];
      else if (b <= 1) ms = ['gaps', 'order'];
      else if (b === 2) ms = [Math.random() < 0.5 ? 'gaps' : 'first', 'order'];
      else if (b === 3) ms = ['first', Math.random() < 0.5 ? 'type' : 'match'];
      else ms = [Math.random() < 0.6 ? 'type' : 'first'];
      if (b >= 2 && ids.length >= 1 && Math.random() < 0.45 && ms.indexOf('match') < 0) ms.push('match');
      if (n < 6)
        ms = ms.map(function (m) {
          return m === 'order' ? 'gaps' : m;
        });
      if (opts && opts.single) ms = b === 0 ? ['read', 'gaps', 'order', 'first'] : ['gaps', 'order', 'first', 'type'];
      return ms.map(function (m) {
        return { id: id, mode: m };
      });
    });
    // interleave, so the same verse doesn't come twice in a row when it can be helped
    var out = [],
      more = true,
      i = 0;
    while (more) {
      more = false;
      lists.forEach(function (l) {
        if (l[i]) {
          out.push(l[i]);
          more = true;
        }
      });
      i++;
    }
    // keep a session between 5 and 10 prompts: trim reviews from the end, never a verse's first prompt
    while (out.length > 10) {
      var k = out.length - 1;
      while (
        k > 0 &&
        !out.slice(0, k).some(function (q) {
          return q.id === out[k].id;
        })
      )
        k--; // the last prompt that isn't a verse's first
      out.splice(k > 0 ? k : out.length - 1, 1);
    }
    if (out.length < 5 && !(opts && opts.single)) {
      var pool = shuffle(ids),
        j = 0,
        extra = ['first', 'match', 'gaps', 'type'];
      while (out.length < 5 && pool.length) {
        var id = pool[j % pool.length],
          m = extra[((j / pool.length) | 0) % extra.length];
        if (!(m === 'match' && mem().order.length < 2) && words(textOf(id)).length >= 4) out.push({ id: id, mode: m });
        j++;
        if (j > 30) break;
      }
    }
    return out;
  }
  function pickForToday() {
    var t = today(),
      ids = todayPlan().ids;
    if (!ids.length) {
      // nothing due: a little extra practice with the verses that are least known
      ids = mem()
        .order.slice()
        .sort(function (a, z) {
          return M.verses[a].box - M.verses[z].box || (M.verses[a].last < M.verses[z].last ? -1 : 1);
        })
        .slice(0, 4);
      return { ids: ids, extra: true };
    }
    return { ids: ids, extra: false, t: t };
  }
  function start(opts) {
    opts = opts || {};
    var m = mem(),
      pick = opts.ids ? { ids: opts.ids, extra: !!opts.extra } : pickForToday();
    if (!pick.ids.length) {
      toast('Add a verse first.');
      return;
    }
    openLesson();
    $('.mz-stage', LESSON).innerHTML =
      '<div class="mz-wait"><span class="mz-dot"></span><span class="mz-dot"></span><span class="mz-dot"></span><p>Getting your verses ready…</p></div>';
    ensureTexts(pick.ids).then(function () {
      var ids = pick.ids.filter(function (id) {
        return textOf(id);
      });
      if (!ids.length) {
        $('.mz-stage', LESSON).innerHTML =
          '<div class="mz-q"><p class="mz-say">These verses couldn’t be loaded just now. Check the connection and try again.</p></div>';
        footer('Close', function () {
          closeLesson();
        });
        return;
      }
      var due = {};
      ids.forEach(function (id) {
        due[id] = !pick.extra && isDue(m.verses[id]);
      });
      S = {
        prompts: plan(ids, opts),
        i: 0,
        ids: ids,
        due: due,
        scores: {},
        left: {},
        results: [],
        single: !!opts.single,
        started: Date.now(),
      };
      S.prompts.forEach(function (p) {
        S.left[p.id] = (S.left[p.id] || 0) + 1;
      });
      show();
    });
  }
  // the app's message at the bottom, even before the Memorize tab has been opened (a verse added from the Bible)
  function toast(t) {
    var a = (API && API.toast) || (window.HTGBX && window.HTGBX.toast);
    if (a) a(t);
  }
  function openLesson() {
    closeLesson(true);
    LESSON = document.createElement('div');
    LESSON.className = 'mz-lesson' + (document.body.classList.contains('bx-dark') ? ' mz-dark' : '');
    LESSON.setAttribute('role', 'dialog');
    LESSON.setAttribute('aria-modal', 'true');
    LESSON.setAttribute('aria-label', 'Memorize practice');
    LESSON.innerHTML =
      '<div class="mz-top"><button type="button" class="mz-x" data-mz="quit" aria-label="Stop practicing">' +
      ic(I.x) +
      '</button><div class="mz-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div><button type="button" class="mz-x" data-mz="sound" aria-label="Sounds" aria-pressed="' +
      !!mem().sound +
      '">' +
      ic(mem().sound ? I.sound : I.mute) +
      '</button></div>' +
      '<div class="mz-stage" aria-live="polite"></div><div class="mz-foot"><div class="mz-fb" role="status"></div><button type="button" class="mz-go" data-mz="go">Continue</button></div>';
    document.body.appendChild(LESSON);
    document.documentElement.classList.add('mz-lock');
    LESSON.addEventListener('click', onLessonClick);
    LESSON.addEventListener('keydown', onLessonKey);
  }
  function closeLesson(quiet) {
    if (API && API.stopSpeaking)
      try {
        API.stopSpeaking();
      } catch (e) {
        /* none */
      }
    if (LESSON) {
      LESSON.remove();
      LESSON = null;
    }
    document.documentElement.classList.remove('mz-lock');
    if (!quiet) {
      S = null;
      refreshAll();
    }
  }
  function progress() {
    var p = S ? Math.round((S.i / S.prompts.length) * 100) : 0,
      bar = $('.mz-bar', LESSON);
    if (bar) {
      bar.firstChild.style.width = p + '%';
      bar.setAttribute('aria-valuenow', p);
    }
  }
  var GO = null;
  function footer(label, fn, tone, msg) {
    var f = $('.mz-foot', LESSON),
      b = $('.mz-go', LESSON);
    f.className = 'mz-foot' + (tone ? ' is-' + tone : '');
    $('.mz-fb', LESSON).innerHTML = msg || '';
    b.textContent = label;
    b.disabled = !fn;
    GO = fn;
    if (fn)
      setTimeout(function () {
        if (b && document.contains(b)) b.focus();
      }, 30);
  }
  function show() {
    if (!S) return;
    progress();
    if (S.i >= S.prompts.length) return finish();
    var p = S.prompts[S.i],
      t = textOf(p.id),
      r = refOf(p.id),
      stage = $('.mz-stage', LESSON);
    S.cur = { p: p, mist: 0, hints: 0, done: false };
    var head = '<p class="mz-mode">' + esc(MODE[p.mode]) + '</p>';
    var refH = '<p class="mz-ref">' + esc(label(r)) + ' <span>' + esc(verShort()) + '</span></p>';
    footer('Check', null);
    if (p.mode === 'read') {
      stage.innerHTML =
        '<div class="mz-q">' +
        head +
        refH +
        '<p class="mz-verse">' +
        esc(t) +
        '</p><button type="button" class="mz-chip mz-listen" data-mz="listen">' +
        ic(I.listen) +
        'Listen</button><p class="mz-tip">Read it slowly, out loud if you can. Then we’ll practice it.</p></div>';
      footer('I’ve read it', function () {
        score(null);
        next();
      });
      return;
    }
    if (p.mode === 'gaps') return gaps(stage, head, refH, p, t);
    if (p.mode === 'order') return order(stage, head, refH, p, t);
    if (p.mode === 'first') return first(stage, head, refH, p, t);
    if (p.mode === 'type') return type(stage, head, refH, p, t);
    if (p.mode === 'match') return match(stage, head, p, t);
  }
  function gaps(stage, head, refH, p, t) {
    var ws = words(t),
      box = M.verses[p.id].box,
      ratio = [0.25, 0.4, 0.55, 0.7, 0.8, 0.85][Math.min(5, box)];
    var cand = ws
      .map(function (w, i) {
        return i;
      })
      .filter(function (i) {
        var n = norm(core(ws[i]).word);
        return n.length >= 3 && !STOP[n];
      });
    if (cand.length < 2)
      cand = ws
        .map(function (w, i) {
          return i;
        })
        .filter(function (i) {
          return norm(ws[i]).length >= 2;
        });
    var k = Math.max(1, Math.min(8, Math.round(cand.length * ratio))),
      pick = shuffle(cand)
        .slice(0, k)
        .sort(function (a, z) {
          return a - z;
        });
    var others =
      S.ids
        .filter(function (id) {
          return id !== p.id;
        })
        .map(textOf)
        .join(' ') +
      ' ' +
      'mercy grace light heart faith peace truth spirit life word';
    var distract = shuffle(
      words(others)
        .map(function (w) {
          return core(w).word;
        })
        .filter(function (w) {
          var n = norm(w);
          return (
            n.length >= 3 &&
            !STOP[n] &&
            !pick.some(function (i) {
              return norm(core(ws[i]).word) === n;
            })
          );
        })
    );
    var bank = shuffle(
      pick
        .map(function (i) {
          return core(ws[i]).word;
        })
        .concat(
          distract
            .filter(function (w, i, a) {
              return a.indexOf(w) === i;
            })
            .slice(0, pick.length >= 3 ? 2 : 1)
        )
    );
    S.cur.blanks = pick;
    S.cur.at = 0;
    S.cur.ws = ws;
    showMe(function () {
      while (S.cur.at < S.cur.blanks.length) {
        var i = S.cur.blanks[S.cur.at],
          g = $('.mz-gap[data-gap="' + i + '"]', LESSON);
        g.textContent = core(ws[i]).word;
        g.classList.add('is-filled', 'is-shown');
        S.cur.at++;
      }
      $$('.mz-bank .mz-chip', LESSON).forEach(function (b) {
        b.disabled = true;
        b.classList.add('is-used');
      });
    });
    stage.innerHTML =
      '<div class="mz-q">' +
      head +
      refH +
      '<p class="mz-verse mz-gapped">' +
      ws
        .map(function (w, i) {
          var c = core(w);
          return pick.indexOf(i) >= 0
            ? esc(c.pre) +
                '<span class="mz-gap" data-gap="' +
                i +
                '" style="--w:' +
                Math.max(3, c.word.length) +
                'ch" aria-label="blank"></span>' +
                esc(c.post)
            : esc(w);
        })
        .join(' ') +
      '</p><div class="mz-bank" role="group" aria-label="Words to place">' +
      bank
        .map(function (w, i) {
          return (
            '<button type="button" class="mz-chip" data-word="' +
            esc(w) +
            '" data-i="' +
            i +
            '">' +
            esc(w) +
            '</button>'
          );
        })
        .join('') +
      '</div><p class="mz-tip">Tap the words in order to fill each blank.</p></div>';
    markNextGap();
  }
  // A way out when a person is stuck: show the answer, count it as still learning
  function showMe(reveal) {
    footer(
      'Show me',
      function () {
        reveal();
        score(0.3);
        footer('Continue', next, 'soft', '<b>Here it is.</b> Read it through once more; it will come back soon.');
      },
      'help'
    );
  }
  function markNextGap() {
    $$('.mz-gap', LESSON).forEach(function (g) {
      g.classList.toggle('is-next', +g.getAttribute('data-gap') === S.cur.blanks[S.cur.at]);
    });
  }
  function order(stage, head, refH, p, t) {
    var cs = chunks(t);
    if (cs.length < 3) {
      p.mode = 'gaps';
      return gaps(stage, '<p class="mz-mode">' + esc(MODE.gaps) + '</p>', refH, p, t);
    } // too short to split into phrases
    var sh = shuffle(
      cs.map(function (c, i) {
        return i;
      })
    );
    var tries = 0;
    while (
      sh.every(function (x, i) {
        return x === i;
      }) &&
      tries++ < 5
    )
      sh = shuffle(sh);
    S.cur.chunks = cs;
    S.cur.at = 0;
    showMe(function () {
      var built = $('.mz-built', LESSON),
        ph = $('.mz-built-ph', built);
      if (ph) ph.remove();
      while (S.cur.at < cs.length) {
        built.insertAdjacentHTML('beforeend', '<span class="mz-placed is-shown">' + esc(cs[S.cur.at]) + '</span> ');
        S.cur.at++;
      }
      $$('.mz-phrase', LESSON).forEach(function (b) {
        b.disabled = true;
        b.classList.add('is-used');
      });
    });
    stage.innerHTML =
      '<div class="mz-q">' +
      head +
      refH +
      '<div class="mz-built" aria-live="polite"><span class="mz-built-ph">Tap the phrases in order</span></div><div class="mz-bank mz-phrases" role="group" aria-label="Phrases">' +
      sh
        .map(function (i) {
          return '<button type="button" class="mz-chip mz-phrase" data-chunk="' + i + '">' + esc(cs[i]) + '</button>';
        })
        .join('') +
      '</div></div>';
  }
  function first(stage, head, refH, p, t) {
    var ws = words(t);
    S.cur.ws = ws;
    S.cur.shown = {};
    stage.innerHTML =
      '<div class="mz-q">' +
      head +
      refH +
      '<p class="mz-verse mz-letters">' +
      ws
        .map(function (w, i) {
          var c = core(w),
            f = c.word.charAt(0);
          return (
            esc(c.pre) +
            '<button type="button" class="mz-let" data-let="' +
            i +
            '" aria-label="Show word ' +
            (i + 1) +
            '">' +
            esc(f) +
            '</button>' +
            esc(c.post)
          );
        })
        .join(' ') +
      '</p><p class="mz-tip">Say the verse from the first letters. Tap a letter if you need that word.</p></div>';
    footer('Show the verse', function () {
      revealFirst();
    });
  }
  function revealFirst() {
    var ws = S.cur.ws;
    $$('.mz-let', LESSON).forEach(function (b) {
      var i = +b.getAttribute('data-let');
      b.textContent = core(ws[i]).word;
      b.classList.add('is-shown');
      b.disabled = true;
    });
    var hinted = Object.keys(S.cur.shown).length / Math.max(1, ws.length);
    $('.mz-foot', LESSON).className = 'mz-foot is-self';
    $('.mz-fb', LESSON).innerHTML =
      '<span class="mz-self-q">How did you do?</span><span class="mz-self">' +
      '<button type="button" class="mz-chip" data-self="1">I knew it</button><button type="button" class="mz-chip" data-self="0.6">Mostly</button><button type="button" class="mz-chip" data-self="0.2">Not yet</button></span>';
    var b = $('.mz-go', LESSON);
    b.disabled = true;
    b.textContent = 'Continue';
    GO = null;
    S.cur.capHint = hinted;
    setTimeout(function () {
      var f = $('[data-self="1"]', LESSON);
      if (f) f.focus();
    }, 30);
  }
  function type(stage, head, refH, p, t) {
    stage.innerHTML =
      '<div class="mz-q">' +
      head +
      refH +
      '<label class="mz-vh" for="mzType">Type the verse from memory</label><textarea class="mz-type" id="mzType" rows="5" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Type the verse from memory…"></textarea><p class="mz-tip">Don’t worry about capitals, punctuation, or a small typo.</p></div>';
    var ta = $('#mzType', LESSON);
    ta.addEventListener('input', function () {
      footer('Check', ta.value.trim() ? checkType : null);
    });
    setTimeout(function () {
      ta.focus();
    }, 60);
    footer('Check', null);
    function checkType() {
      var res = compare(t, ta.value),
        ws = words(t),
        s = res.score;
      ta.disabled = true;
      var shown =
        '<p class="mz-verse mz-answer">' +
        ws
          .map(function (w, i) {
            return res.hit[i] ? esc(w) : '<mark>' + esc(w) + '</mark>';
          })
          .join(' ') +
        '</p>';
      $('.mz-q', LESSON).insertAdjacentHTML('beforeend', shown);
      if (s >= 0.92) {
        chime('ok');
        score(1);
        footer('Continue', next, 'ok', ic(I.check) + '<b>Word for word.</b> Well done.');
      } else if (s >= 0.75) {
        chime('ok');
        score(0.7);
        footer('Continue', next, 'ok', '<b>So close.</b> The words you missed are marked.');
      } else {
        chime('no');
        score(0.3);
        footer('Continue', next, 'no', '<b>Keep going.</b> Read it once more; it’s coming.');
      }
    }
  }
  function match(stage, head, p, t) {
    var r = refOf(p.id),
      right = label(r),
      pool = mem()
        .order.filter(function (id) {
          return id !== p.id;
        })
        .map(function (id) {
          return label(refOf(id));
        });
    var extra = shuffle(EXTRA_REFS.concat(STARTER.refs))
      .map(function (s) {
        var x = toRef(s);
        return x ? label(x) : '';
      })
      .filter(Boolean);
    var opts = [right],
      all = shuffle(pool).concat(extra);
    all.forEach(function (l) {
      if (opts.length < 4 && opts.indexOf(l) < 0) opts.push(l);
    });
    opts = shuffle(opts);
    var short = words(t).length > 40 ? words(t).slice(0, 40).join(' ') + '…' : t;
    stage.innerHTML =
      '<div class="mz-q">' +
      head +
      '<p class="mz-verse">' +
      esc(short) +
      '</p><div class="mz-opts" role="group" aria-label="References">' +
      opts
        .map(function (o) {
          return '<button type="button" class="mz-opt" data-opt="' + esc(o) + '">' + esc(o) + '</button>';
        })
        .join('') +
      '</div></div>';
    S.cur.right = right;
  }
  function score(s) {
    var p = S.cur.p;
    if (S.cur.done) return;
    S.cur.done = true;
    if (s != null) (S.scores[p.id] = S.scores[p.id] || []).push(s);
  }
  function next() {
    var p = S.cur.p;
    S.left[p.id]--;
    if (S.left[p.id] <= 0) {
      // this verse is finished for today: record it now, so stopping early never loses it
      var sc = S.scores[p.id] || [],
        avg = sc.length
          ? sc.reduce(function (a, b) {
              return a + b;
            }, 0) / sc.length
          : 0.7;
      var g = grade(p.id, avg, S.due[p.id]);
      S.results.push({ id: p.id, score: avg, before: g ? g.before : 0, after: g ? g.after : 0, counted: S.due[p.id] });
    }
    S.i++;
    show();
  }
  var ENCOURAGE = [
    ['Thy word have I hid in mine heart, that I might not sin against thee.', 'Psalm 119:11'],
    ['Let the word of Christ dwell in you richly in all wisdom.', 'Colossians 3:16'],
    [
      'This book of the law shall not depart out of thy mouth; but thou shalt meditate therein day and night.',
      'Joshua 1:8',
    ],
    ['The grass withereth, the flower fadeth: but the word of our God shall stand for ever.', 'Isaiah 40:8'],
    ['Heaven and earth shall pass away, but my words shall not pass away.', 'Matthew 24:35'],
    ['But his delight is in the law of the LORD; and in his law doth he meditate day and night.', 'Psalm 1:2'],
    ['Thy word is a lamp unto my feet, and a light unto my path.', 'Psalm 119:105'],
  ];
  function finish() {
    var m = mem(),
      t = today();
    m.days[t] = (m.days[t] || 0) + 1;
    // keep a year of practice days
    Object.keys(m.days).forEach(function (k) {
      if (daysBetween(k, t) > 400) delete m.days[k];
    });
    save();
    var act = null;
    try {
      if (API && API.activity) act = API.activity('memorize', { verses: S.results.length });
    } catch (e) {
      /* none */
    }
    chime('done');
    var enc = ENCOURAGE[Math.floor(Math.random() * ENCOURAGE.length)],
      st = streakDays(),
      up = S.results.filter(function (r) {
        return r.counted && r.after > r.before;
      }).length;
    var mins = Math.max(1, Math.round((Date.now() - S.started) / 60000));
    $('.mz-bar', LESSON).firstChild.style.width = '100%';
    $('.mz-stage', LESSON).innerHTML =
      '<div class="mz-q mz-end">' +
      (reduced() ? '' : confetti()) +
      '<div class="mz-end-ic">' +
      ic(I.spark) +
      '</div><h2>Well done.</h2><p class="mz-end-sub">' +
      esc(
        S.results.length +
          (S.results.length === 1 ? ' verse' : ' verses') +
          ' practiced in about ' +
          mins +
          (mins === 1 ? ' minute' : ' minutes')
      ) +
      (up ? ' · ' + up + ' moved up' : '') +
      '</p>' +
      '<div class="mz-sum">' +
      S.results
        .map(function (r) {
          var x = m.verses[r.id];
          return (
            '<div class="mz-sum-row"><b>' +
            esc(label(refOf(r.id))) +
            '</b>' +
            dots(x ? level(x) : 0) +
            '<span class="mz-sum-n">' +
            (!r.counted ? 'Extra practice' : x && x.box >= MASTER ? 'Mastered' : 'Next: ' + esc(nextLabel(x))) +
            '</span></div>'
          );
        })
        .join('') +
      '</div>' +
      (st > 1 ? '<p class="mz-streak">' + st + ' days in a row hiding God’s Word in your heart</p>' : '') +
      '<blockquote class="mz-enc"><p>“' +
      esc(enc[0]) +
      '”</p><cite>' +
      esc(enc[1]) +
      ', KJV</cite></blockquote></div>';
    footer(
      'Done',
      function () {
        closeLesson();
      },
      'end'
    );
    S.finished = true;
  }
  function confetti() {
    var c = ['#5BC2F7', '#F4B33F', '#7BD389', '#FF8FB1', '#B58BD8'];
    var h = '<div class="mz-confetti" aria-hidden="true">';
    for (var i = 0; i < 28; i++)
      h +=
        '<i style="left:' +
        Math.round(Math.random() * 100) +
        '%;background:' +
        c[i % c.length] +
        ';animation-delay:' +
        (Math.random() * 0.6).toFixed(2) +
        's;--r:' +
        Math.round(Math.random() * 360) +
        'deg"></i>';
    return h + '</div>';
  }
  function dots(n) {
    var h = '<span class="mz-dots" aria-label="' + n + ' of ' + MASTER + '">';
    for (var i = 0; i < MASTER; i++) h += '<i' + (i < n ? ' class="on"' : '') + '></i>';
    return h + '</span>';
  }
  function nextLabel(x) {
    if (!x) return '';
    var t = today(),
      d = daysBetween(t, x.due);
    if (x.last === t && d <= 0) return 'tomorrow';
    if (d <= 0) return 'today';
    if (d === 1) return 'tomorrow';
    if (d < 7) return 'in ' + d + ' days';
    var p = x.due.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  function onLessonKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeLesson();
      return;
    }
    if (
      e.key === 'Enter' &&
      !e.shiftKey &&
      e.target.tagName !== 'TEXTAREA' &&
      GO &&
      !$('.mz-go', LESSON).disabled &&
      e.target.tagName !== 'BUTTON' &&
      !$('.mz-foot', LESSON).classList.contains('is-help')
    ) {
      e.preventDefault();
      GO();
    }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && e.target.tagName === 'TEXTAREA' && GO) {
      e.preventDefault();
      GO();
    }
  }
  function shake(el) {
    if (!el || reduced()) return;
    el.classList.remove('mz-shake');
    void el.offsetWidth;
    el.classList.add('mz-shake');
  }
  function onLessonClick(e) {
    var t = e.target.closest('button');
    if (!t) return;
    var d = t.dataset;
    if (d.mz === 'quit') {
      closeLesson();
      return;
    }
    if (d.mz === 'sound') {
      mem().sound = !mem().sound;
      save();
      t.setAttribute('aria-pressed', String(mem().sound));
      t.innerHTML = ic(mem().sound ? I.sound : I.mute);
      return;
    }
    if (d.mz === 'go') {
      if (GO) GO();
      return;
    }
    if (!S) return;
    if (d.mz === 'listen') {
      if (API && API.speak) {
        t.classList.add('is-on');
        API.speak(textOf(S.cur.p.id), function () {
          t.classList.remove('is-on');
        });
      }
      return;
    }
    var cur = S.cur;
    if (!cur || (cur.done && d.self == null)) return;
    if (d.word != null && cur.p.mode === 'gaps') {
      var want = cur.blanks[cur.at],
        w = core(cur.ws[want]).word;
      if (norm(d.word) === norm(w)) {
        var g = $('.mz-gap[data-gap="' + want + '"]', LESSON);
        g.textContent = w;
        g.classList.add('is-filled');
        g.classList.remove('is-next');
        t.disabled = true;
        t.classList.add('is-used');
        cur.at++;
        if (cur.at >= cur.blanks.length) {
          var s = Math.max(0, 1 - cur.mist / Math.max(2, cur.blanks.length));
          chime('ok');
          score(s);
          footer(
            'Continue',
            next,
            s >= 0.7 ? 'ok' : 'soft',
            s >= 0.99
              ? ic(I.check) + '<b>Perfect.</b>'
              : s >= 0.7
                ? ic(I.check) + '<b>Good.</b> Every word in place.'
                : '<b>You got there.</b> Say it once more to yourself.'
          );
        } else markNextGap();
      } else {
        cur.mist++;
        shake(t);
        chime('no');
        $('.mz-fb', LESSON).innerHTML = '<span class="mz-hint">Not that one. Try another word.</span>';
      }
      return;
    }
    if (d.chunk != null && cur.p.mode === 'order') {
      var i = +d.chunk;
      if (cur.chunks[i] === cur.chunks[cur.at]) {
        var built = $('.mz-built', LESSON),
          ph = $('.mz-built-ph', built);
        if (ph) ph.remove();
        built.insertAdjacentHTML('beforeend', '<span class="mz-placed">' + esc(cur.chunks[cur.at]) + '</span> ');
        t.disabled = true;
        t.classList.add('is-used');
        cur.at++;
        if (cur.at >= cur.chunks.length) {
          var s2 = Math.max(0, 1 - cur.mist / Math.max(2, cur.chunks.length));
          chime('ok');
          score(s2);
          footer(
            'Continue',
            next,
            s2 >= 0.7 ? 'ok' : 'soft',
            s2 >= 0.99 ? ic(I.check) + '<b>In perfect order.</b>' : ic(I.check) + '<b>That’s it.</b>'
          );
        } else $('.mz-fb', LESSON).innerHTML = '';
      } else {
        cur.mist++;
        shake(t);
        chime('no');
        $('.mz-fb', LESSON).innerHTML = '<span class="mz-hint">Not yet. What comes next?</span>';
      }
      return;
    }
    if (d.let != null && cur.p.mode === 'first') {
      var k = +d.let;
      cur.shown[k] = 1;
      t.textContent = core(cur.ws[k]).word;
      t.classList.add('is-shown');
      return;
    }
    if (d.self != null) {
      var v = +d.self,
        cap = cur.capHint > 0.3 ? 0.6 : 1;
      v = Math.min(v, cap);
      if (cur.done) return;
      score(v);
      chime(v >= 0.6 ? 'ok' : 'no');
      footer(
        'Continue',
        next,
        v >= 0.6 ? 'ok' : 'soft',
        v >= 1
          ? ic(I.check) + '<b>Wonderful.</b>'
          : v >= 0.6
            ? '<b>Good.</b> It will come back tomorrow to settle in.'
            : '<b>That’s all right.</b> We’ll practice it again soon.'
      );
      return;
    }
    if (d.opt != null && cur.p.mode === 'match') {
      var ok = d.opt === cur.right;
      $$('.mz-opt', LESSON).forEach(function (b) {
        b.disabled = true;
        if (b.getAttribute('data-opt') === cur.right) b.classList.add('is-right');
      });
      if (!ok) t.classList.add('is-wrong');
      chime(ok ? 'ok' : 'no');
      score(ok ? 1 : 0);
      footer(
        'Continue',
        next,
        ok ? 'ok' : 'no',
        ok ? ic(I.check) + '<b>Right.</b>' : '<b>It’s ' + esc(cur.right) + '.</b> Now you know.'
      );
    }
  }

  /* ---------- the Today card ---------- */
  var cards = [];
  function todayCard(el, api) {
    if (api) API = api;
    if (!el) return;
    if (cards.indexOf(el) < 0) {
      cards.push(el);
      el.addEventListener('click', onCardClick);
    }
    paintCard(el);
    ensureTexts(mem().order).then(function () {
      paintCard(el);
    });
  }
  function paintCard(el) {
    var m = mem(),
      due = dueIds().length,
      n = m.order.length;
    el.classList.add('mz-card');
    if (!n) {
      var p = packs()[0];
      el.innerHTML =
        '<div class="mz-card-ic">' +
        ic(I.heart) +
        '</div><div class="mz-card-t"><p class="mz-card-k">Memorize</p><h3>Hide God’s Word in your heart</h3><p>Start with “' +
        esc(p.name) +
        '”: ' +
        esc(p.about || p.refs.length + ' verses') +
        '</p></div><button type="button" class="mz-btn" data-mzc="pack" data-pack="' +
        esc(p.id) +
        '">Start</button>';
      return;
    }
    if (due) {
      var tp = todayPlan(),
        mins = minutes(tp),
        cnt = tp.ids.length;
      el.innerHTML =
        '<div class="mz-card-ic is-due">' +
        ic(I.heart) +
        '<b>' +
        cnt +
        '</b></div><div class="mz-card-t"><p class="mz-card-k">Memorize</p><h3>' +
        esc(
          planWords(tp).replace(/^./, function (c) {
            return c.toUpperCase();
          })
        ) +
        '</h3><p>About ' +
        mins +
        ' minutes' +
        streakNote() +
        '</p></div><button type="button" class="mz-btn" data-mzc="start">Start</button>';
      return;
    }
    el.innerHTML =
      '<div class="mz-card-ic is-done">' +
      ic(I.check) +
      '</div><div class="mz-card-t"><p class="mz-card-k">Memorize</p><h3>All caught up</h3><p>' +
      esc(n + (n === 1 ? ' verse' : ' verses')) +
      ' · next review ' +
      esc(nextReview()) +
      streakNote() +
      '</p></div><button type="button" class="mz-btn mz-btn-line" data-mzc="extra">Practice</button>';
  }
  function streakNote() {
    var s = streakDays();
    return s > 1 ? ' · ' + s + ' days in a row' : '';
  }
  function nextReview() {
    var m = mem(),
      t = today(),
      ds = m.order
        .map(function (id) {
          return m.verses[id].due;
        })
        .filter(function (d) {
          return d > t;
        })
        .sort();
    if (!ds.length) return 'tomorrow';
    var d = daysBetween(t, ds[0]);
    if (d <= 1) return 'tomorrow';
    if (d < 7) return 'in ' + d + ' days';
    var p = ds[0].split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  function onCardClick(e) {
    var b = e.target.closest('[data-mzc]');
    if (!b) return;
    var k = b.getAttribute('data-mzc');
    if (k === 'pack') {
      addPack(b.getAttribute('data-pack'));
      start();
      return;
    }
    if (k === 'start') {
      start();
      return;
    }
    if (k === 'extra') {
      start({ ids: practiceIds(), extra: true });
    }
  }
  function practiceIds() {
    var m = mem();
    return m.order
      .slice()
      .sort(function (a, z) {
        return m.verses[a].box - m.verses[z].box;
      })
      .slice(0, 4);
  }

  /* ---------- the Memorize tab ---------- */
  var TAB = null;
  function mount(el, api) {
    if (api) API = api;
    if (!el) return;
    TAB = el;
    if (!el._mz) {
      el._mz = true;
      el.addEventListener('click', onTabClick);
      el.addEventListener('submit', onTabSubmit);
      if (API && API.on) {
        try {
          API.on('data', function (key) {
            if (key === 'mem' && !S) {
              M = null;
              refreshAll();
            }
          });
          API.on('tab', function () {
            if (LESSON) closeLesson();
          });
        } catch (e) {
          /* none */
        }
      }
    }
    paintTab();
    ensureTexts(mem().order).then(paintTab);
  }
  function refreshAll() {
    if (TAB && document.contains(TAB)) paintTab();
    cards = cards.filter(function (c) {
      return document.contains(c);
    });
    cards.forEach(paintCard);
  }
  var openPack = null,
    confirmDel = null,
    menuFor = null,
    showAll = false;
  function paintTab() {
    var el = TAB;
    if (!el) return;
    var m = mem(),
      due = dueIds().length,
      n = m.order.length,
      mastered = m.order.filter(function (id) {
        return m.verses[id].box >= MASTER;
      }).length,
      st = streakDays();
    var hero;
    if (!n) {
      var p0 = packs()[0];
      hero =
        '<div class="mz-hero"><div class="mz-hero-t"><p class="mz-card-k">Begin here</p><h3>Hide God’s Word in your heart</h3><p>A few minutes a day is all it takes. Start with “' +
        esc(p0.name) +
        '”, or add any verse you love.</p></div><button type="button" class="mz-btn mz-btn-big" data-mzt="pack" data-pack="' +
        esc(p0.id) +
        '">Start with “' +
        esc(p0.name) +
        '”</button></div>';
    } else if (due) {
      var tp = todayPlan();
      hero =
        '<div class="mz-hero is-due"><div class="mz-hero-t"><p class="mz-card-k">Today</p><h3>' +
        esc(
          planWords(tp).replace(/^./, function (c) {
            return c.toUpperCase();
          })
        ) +
        '</h3><p>About ' +
        minutes(tp) +
        ' minutes. A little every day is how it sticks.' +
        (tp.more ? ' ' + tp.more + ' more wait for the days ahead.' : '') +
        '</p></div><button type="button" class="mz-btn mz-btn-big" data-mzt="start">' +
        ic(I.play) +
        'Start today’s practice</button></div>';
    } else {
      hero =
        '<div class="mz-hero is-done"><div class="mz-hero-t"><p class="mz-card-k">Today</p><h3>You’re all caught up</h3><p>Your next review is ' +
        esc(nextReview()) +
        '. Want to keep going?</p></div><button type="button" class="mz-btn mz-btn-big mz-btn-line" data-mzt="extra">Practice anyway</button></div>';
    }
    var shownN = 0;
    var list = m.order.slice().sort(function (a, z) {
      var A = m.verses[a],
        Z = m.verses[z],
        da = isDue(A),
        dz = isDue(Z);
      return da !== dz ? (da ? -1 : 1) : A.box - Z.box || A.added - Z.added;
    });
    var vers = list
      .map(function (id) {
        var x = m.verses[id],
          r = refOf(id),
          t = textOf(id),
          w = words(t),
          snip = w.length > 14 ? w.slice(0, 14).join(' ') + '…' : t;
        var tag =
          x.box >= MASTER
            ? '<span class="mz-tag is-m">' + ic(I.check) + 'Mastered</span>'
            : !x.reps
              ? '<span class="mz-tag is-n">New</span>'
              : isDue(x)
                ? '<span class="mz-tag is-d">Review today</span>'
                : '<span class="mz-tag">Next ' + esc(nextLabel(x)) + '</span>';
        var actions =
          confirmDel === id
            ? '<span class="mz-confirm">Remove this verse? <button type="button" class="mz-link is-bad" data-mzt="del" data-id="' +
              id +
              '">Remove</button> <button type="button" class="mz-link" data-mzt="keep">Keep it</button></span>'
            : '<span class="mz-acts"><button type="button" class="mz-btn mz-btn-sm" data-mzt="one" data-id="' +
              id +
              '">Practice</button><button type="button" class="mz-icon" data-mzt="menu" data-id="' +
              id +
              '" aria-label="More for ' +
              esc(label(r)) +
              '" aria-expanded="' +
              (menuFor === id) +
              '">' +
              ic(I.more) +
              '</button></span>' +
              (menuFor === id
                ? '<span class="mz-menu"><button type="button" class="mz-link" data-mzt="open" data-id="' +
                  id +
                  '">' +
                  ic(I.book) +
                  'Open in the Bible</button><button type="button" class="mz-link is-bad" data-mzt="ask" data-id="' +
                  id +
                  '">' +
                  ic(I.trash) +
                  'Remove</button></span>'
                : '');
        return (
          '<li class="mz-v' +
          (++shownN > 6 && !showAll ? ' is-folded' : '') +
          '"><div class="mz-v-h"><b>' +
          esc(label(r)) +
          '</b>' +
          dots(level(x)) +
          tag +
          '</div><p class="mz-v-t">' +
          (t ? esc(snip) : '<span class="mz-dim">Loading…</span>') +
          '</p>' +
          actions +
          '</li>'
        );
      })
      .join('');
    var ps = packs()
      .map(function (p) {
        var ids = p.refs.map(toRef).filter(Boolean).map(idOf),
          have = ids.filter(function (id) {
            return m.verses[id];
          }).length,
          all = have === ids.length && ids.length,
          open = openPack === p.id;
        return (
          '<div class="mz-pack' +
          (open ? ' is-open' : '') +
          '"><button type="button" class="mz-pack-h" data-mzt="peek" data-pack="' +
          esc(p.id) +
          '" aria-expanded="' +
          open +
          '"><b>' +
          esc(p.name) +
          '</b><span>' +
          esc(p.about || '') +
          '</span><small>' +
          ids.length +
          ' verses' +
          (have ? ' · ' + have + ' added' : '') +
          '</small></button>' +
          (open
            ? '<ul class="mz-pack-l">' +
              p.refs
                .map(function (s) {
                  var r = toRef(s);
                  if (!r) return '';
                  var id = idOf(r);
                  return (
                    '<li><span>' +
                    esc(label(r)) +
                    '</span>' +
                    (m.verses[id]
                      ? '<span class="mz-dim">' + ic(I.check) + 'Added</span>'
                      : '<button type="button" class="mz-link" data-mzt="addone" data-id="' +
                        id +
                        '">' +
                        ic(I.plus) +
                        'Add</button>') +
                    '</li>'
                  );
                })
                .join('') +
              '</ul>'
            : '') +
          '<div class="mz-pack-f">' +
          (all
            ? '<span class="mz-tag is-m">' + ic(I.check) + 'All added</span>'
            : '<button type="button" class="mz-btn mz-btn-sm" data-mzt="pack" data-pack="' +
              esc(p.id) +
              '">' +
              (have ? 'Add the rest' : 'Add this pack') +
              '</button>') +
          '</div></div>'
        );
      })
      .join('');
    el.innerHTML =
      '<div class="mz">' +
      '<header class="mz-head"><h2>Memorize</h2><blockquote><p>“Thy word have I hid in mine heart, that I might not sin against thee.”</p><cite>Psalm 119:11</cite></blockquote></header>' +
      hero +
      (n
        ? '<div class="mz-stats"><div><b>' +
          n +
          '</b><span>' +
          (n === 1 ? 'verse' : 'verses') +
          '</span></div><div><b>' +
          mastered +
          '</b><span>mastered</span></div><div><b>' +
          st +
          '</b><span>' +
          (st === 1 ? 'day in a row' : 'days in a row') +
          '</span></div></div>'
        : '') +
      '<section class="mz-sec"><div class="mz-sec-h"><h3>My verses</h3></div>' +
      '<form class="mz-add" data-mzf="add"><label class="mz-vh" for="mzAdd">Add a verse</label><input id="mzAdd" class="mz-input" type="text" inputmode="text" autocomplete="off" placeholder="Add a verse, like John 3:16 or Romans 8:28-29"><button type="submit" class="mz-btn">' +
      ic(I.plus) +
      'Add</button></form>' +
      '<p class="mz-add-msg" role="status" aria-live="polite"></p>' +
      (n
        ? '<ul class="mz-list">' +
          vers +
          '</ul>' +
          (n > 6
            ? '<button type="button" class="mz-link mz-more" data-mzt="all" aria-expanded="' +
              showAll +
              '">' +
              (showAll ? 'Show fewer' : 'Show all ' + n + ' verses') +
              '</button>'
            : '')
        : '<p class="mz-empty">Your verses will show here, with how well you know each one.</p>') +
      '</section>' +
      '<section class="mz-sec"><div class="mz-sec-h"><h3>Verse packs</h3><p>Hand-picked verses to learn together.</p></div><div class="mz-packs">' +
      ps +
      '</div></section>' +
      '<p class="mz-foot-n"><button type="button" class="mz-link" data-mzt="sound" aria-pressed="' +
      !!m.sound +
      '">' +
      ic(m.sound ? I.sound : I.mute) +
      (m.sound ? 'Sounds on' : 'Sounds off') +
      '</button> · Practice is saved on this device' +
      (window.HTGSync ? ' and synced when you’re signed in' : '') +
      '.</p>' +
      '</div>';
  }
  function onTabSubmit(e) {
    var f = e.target.closest('[data-mzf="add"]');
    if (!f) return;
    e.preventDefault();
    var inp = $('#mzAdd', f),
      r = toRef(inp.value),
      msg = $('.mz-add-msg', TAB);
    if (!r) {
      msg.textContent = 'Type a verse like John 3:16, or a few verses like Romans 8:28-29.';
      msg.className = 'mz-add-msg is-bad';
      inp.focus();
      return;
    }
    if (r.e && r.e - r.v > 5) {
      msg.textContent = 'That’s a lot to learn at once. Try up to six verses together.';
      msg.className = 'mz-add-msg is-bad';
      return;
    }
    var id = addId(r);
    if (!id) {
      msg.textContent = label(r) + ' is already in your verses.';
      msg.className = 'mz-add-msg';
      return;
    }
    inp.value = '';
    ensureTexts([id]).then(function () {
      paintTab();
      var m2 = $('.mz-add-msg', TAB);
      if (m2) {
        m2.textContent = textOf(id) ? label(r) + ' added. It’s ready to practice.' : label(r) + ' added.';
        m2.className = 'mz-add-msg is-ok';
      }
      refreshCards();
    });
  }
  function refreshCards() {
    cards = cards.filter(function (c) {
      return document.contains(c);
    });
    cards.forEach(paintCard);
  }
  function addPack(pid) {
    var p = packs().filter(function (x) {
      return x.id === pid;
    })[0];
    if (!p) return 0;
    var n = 0;
    p.refs.forEach(function (s) {
      if (addId(toRef(s), true)) n++;
    });
    save();
    ensureTexts(mem().order).then(function () {
      refreshAll();
    });
    return n;
  }
  function onTabClick(e) {
    var b = e.target.closest('[data-mzt]');
    if (!b) return;
    var k = b.getAttribute('data-mzt'),
      id = b.getAttribute('data-id');
    if (k === 'start') {
      start();
      return;
    }
    if (k === 'extra') {
      start({ ids: practiceIds(), extra: true });
      return;
    }
    if (k === 'pack') {
      var added = addPack(b.getAttribute('data-pack'));
      toast(added ? added + (added === 1 ? ' verse added' : ' verses added') : 'Already in your verses');
      if (!mem().order.length) return;
      if (b.classList.contains('mz-btn-big')) start();
      else paintTab();
      return;
    }
    if (k === 'peek') {
      var pid = b.getAttribute('data-pack');
      openPack = openPack === pid ? null : pid;
      paintTab();
      var again = $('[data-mzt="peek"][data-pack="' + pid + '"]', TAB);
      if (again) again.focus();
      return;
    }
    if (k === 'addone') {
      if (addId(refOf(id))) {
        ensureTexts([id]).then(refreshAll);
        paintTab();
        toast(label(refOf(id)) + ' added');
      }
      return;
    }
    if (k === 'one') {
      menuFor = null;
      start({ ids: [id], single: true, extra: !isDue(mem().verses[id]) });
      return;
    }
    if (k === 'menu') {
      menuFor = menuFor === id ? null : id;
      confirmDel = null;
      paintTab();
      return;
    }
    if (k === 'open') {
      menuFor = null;
      var r = refOf(id);
      if (API && API.open) API.open(r);
      return;
    }
    if (k === 'ask') {
      confirmDel = id;
      menuFor = null;
      paintTab();
      var del = $('[data-mzt="del"]', TAB);
      if (del) del.focus();
      return;
    }
    if (k === 'keep') {
      confirmDel = null;
      paintTab();
      return;
    }
    if (k === 'del') {
      var m = mem();
      delete m.verses[id];
      m.order = m.order.filter(function (x) {
        return x !== id;
      });
      Object.keys(m.texts).forEach(function (t) {
        if (t.split('|')[1] === id) delete m.texts[t];
      });
      confirmDel = null;
      save();
      paintTab();
      refreshCards();
      toast('Removed');
      return;
    }
    if (k === 'sound') {
      mem().sound = !mem().sound;
      save();
      paintTab();
      return;
    }
    if (k === 'all') {
      showAll = !showAll;
      paintTab();
    }
  }

  /* ---------- for the app ---------- */
  // mount(el, api)      the Memorize tab
  // todayCard(el, api)  the card on the Today screen
  // addVerse(ref)       { b, c, v, e }, 'John 3:16' or 'JHN 3:16'
  // due()               verses due today
  // stats()             { verses, mastered, streakDays }
  window.HTGMemorize = {
    mount: mount,
    todayCard: todayCard,
    addVerse: function (ref) {
      var r = toRef(ref);
      if (!r) return false;
      var id = addId(r);
      if (!id) {
        toast(label(r) + ' is already in your verses');
        return false;
      }
      ensureTexts([id]).then(refreshAll);
      refreshAll();
      toast(label(r) + ' added to Memorize. Practice it any time in Play.');
      return true;
    },
    has: function (ref) {
      var r = toRef(ref);
      return !!(r && mem().verses[idOf(r)]);
    },
    due: function () {
      return todayPlan().ids.length;
    }, // the verses in today's practice
    start: function (opts) {
      start(opts);
    },
    stats: function () {
      var m = mem();
      return {
        verses: m.order.length,
        mastered: m.order.filter(function (id) {
          return m.verses[id].box >= MASTER;
        }).length,
        streakDays: streakDays(),
      };
    },
    _now: null, // tests: a function returning the date to treat as today
    _state: function () {
      return S;
    }, // tests: the practice in progress
    _reload: function () {
      M = null;
      refreshAll();
    },
  };
})();
