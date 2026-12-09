/* God's Word Trivia (window.HTGTrivia): the Daily Challenge, Quick Play, Streak and Finish the verse, with leaderboards
   on the accounts server. The rules at the top of this file are shared with the server, which rescores every round. */
(function (root) {
  'use strict';

  /* ---------- the rules (shared with the server) ---------- */
  var CORE = (function () {
    var LEVELS = [1, 1, 2, 2, 2, 3, 3]; // the Daily Challenge: two easy, three medium, two hard
    var TIME = 20000,
      FAST = 3000,
      MIN_MS = 350;
    function hash(s) {
      var h = 2166136261;
      s = String(s);
      for (var i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    }
    function rng(seed) {
      var a = (typeof seed === 'number' ? seed : hash(seed)) >>> 0;
      return function () {
        a = (a + 0x6d2b79f5) >>> 0;
        var t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    function shuffle(list, r) {
      var a = list.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(r() * (i + 1)),
          t = a[i];
        a[i] = a[j];
        a[j] = t;
      }
      return a;
    }
    function sorted(bank) {
      return ((bank && bank.questions) || [])
        .filter(function (q) {
          return q && q.id && Array.isArray(q.a) && q.a.length >= 2 && q.correct >= 0 && q.correct < q.a.length;
        })
        .slice()
        .sort(function (x, y) {
          return x.id < y.id ? -1 : x.id > y.id ? 1 : 0;
        });
    }
    var cache = { bank: null, list: null, byId: null, pools: null, h: null };
    function prep(bank) {
      if (cache.bank === bank && cache.list) return cache;
      var list = sorted(bank),
        byId = {},
        pools = { 1: [], 2: [], 3: [] };
      list.forEach(function (q) {
        byId[q.id] = q;
        var l = q.level === 1 || q.level === 3 ? q.level : 2;
        pools[l].push(q.id);
      });
      [1, 2, 3].forEach(function (l) {
        pools[l] = shuffle(pools[l], rng('htg-daily-' + l));
      });
      cache = { bank: bank, list: list, byId: byId, pools: pools, h: null };
      return cache;
    }
    function bankHash(bank) {
      var c = prep(bank);
      if (c.h == null)
        c.h = hash(
          c.list
            .map(function (q) {
              return q.id + ':' + q.correct + ':' + (q.level || 2) + ':' + (q.cat || '');
            })
            .join('|')
        ).toString(36);
      return c.h;
    }
    function dayNumber(date) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
      if (!m) return 0;
      return Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(2026, 0, 1)) / 864e5);
    }
    // Today's 7: each level walks its own fixed order a few a day, so every question comes round before any repeats.
    function dailyIds(bank, date) {
      var c = prep(bank),
        d = dayNumber(date),
        want = { 1: 2, 2: 3, 3: 2 },
        out = [];
      [1, 2, 3].forEach(function (l) {
        var pool = c.pools[l],
          n = pool.length,
          k = want[l];
        for (var j = 0; j < k && j < n; j++) {
          var id = pool[(((d * k + j) % n) + n) % n];
          if (out.indexOf(id) < 0) out.push(id);
        }
      });
      if (out.length < LEVELS.length) {
        var all = shuffle(
          c.list.map(function (q) {
            return q.id;
          }),
          rng('htg-daily-fill-' + date)
        );
        for (var i = 0; i < all.length && out.length < LEVELS.length; i++)
          if (out.indexOf(all[i]) < 0) out.push(all[i]);
      }
      return out;
    }
    // A round's questions from its seed: Quick Play takes n; Streak is the whole pool, easy first, harder as it goes.
    function roundIds(bank, seed, o) {
      o = o || {};
      var c = prep(bank),
        r = rng('htg-round-' + seed);
      var fit = function (q) {
        return (!o.cat || o.cat === 'mixed' || q.cat === o.cat) && (!o.level || q.level === +o.level);
      };
      var pool = shuffle(
        c.list.filter(fit).map(function (q) {
          return q.id;
        }),
        r
      );
      if (o.mode === 'streak') {
        var by = { 1: [], 2: [], 3: [] };
        pool.forEach(function (id) {
          var q = c.byId[id],
            l = q.level === 1 || q.level === 3 ? q.level : 2;
          by[l].push(id);
        });
        var seq = [],
          want = function (i) {
            return i < 4 ? 1 : i < 12 ? 2 : 3;
          };
        while (by[1].length + by[2].length + by[3].length) {
          var l = want(seq.length),
            from = by[l].length ? by[l] : by[2].length ? by[2] : by[1].length ? by[1] : by[3];
          seq.push(from.shift());
        }
        return seq;
      }
      var n = o.n || 10;
      if (pool.length < n) {
        var more = shuffle(
          c.list
            .filter(function (q) {
              return pool.indexOf(q.id) < 0 && (!o.cat || o.cat === 'mixed' || q.cat === o.cat);
            })
            .map(function (q) {
              return q.id;
            }),
          r
        );
        pool = pool.concat(more);
      }
      if (pool.length < n) {
        var any = shuffle(
          c.list
            .filter(function (q) {
              return pool.indexOf(q.id) < 0;
            })
            .map(function (q) {
              return q.id;
            }),
          r
        );
        pool = pool.concat(any);
      }
      return pool.slice(0, n);
    }
    // The order the answers are shown in (the same for everyone with the same salt); answers are sent as the bank's own index.
    function optionOrder(q, salt) {
      return shuffle(
        q.a.map(function (_, i) {
          return i;
        }),
        rng(q.id + '|' + salt)
      );
    }
    function points(right, ms, timed) {
      if (!right) return 0;
      if (!timed) return 100;
      var t = Math.max(0, Math.min(1, (TIME - ms) / (TIME - FAST)));
      return 100 + Math.round(50 * t);
    }
    // Scores a set of answers (bank indexes, -1 for no answer) against the bank; null if a timing is impossible.
    function score(bank, ids, answers, ms, o) {
      o = o || {};
      var c = prep(bank),
        total = 0,
        right = 0,
        results = [];
      for (var i = 0; i < ids.length; i++) {
        var q = c.byId[ids[i]],
          a = answers[i],
          t = +ms[i] || 0;
        if (!q) return null;
        if (a !== -1 && a != null && (t < MIN_MS || t > TIME + 1500)) return null;
        var ok = a === q.correct && t <= TIME + 1500;
        if (o.streak && !ok) {
          results.push(false);
          break;
        }
        results.push(ok);
        if (ok) {
          right++;
          total += o.streak ? 0 : points(true, t, true);
        }
      }
      return { score: o.streak ? right : total, right: right, results: results };
    }
    return {
      LEVELS: LEVELS,
      TIME: TIME,
      MIN_MS: MIN_MS,
      hash: hash,
      rng: rng,
      shuffle: shuffle,
      prep: prep,
      bankHash: bankHash,
      dayNumber: dayNumber,
      dailyIds: dailyIds,
      roundIds: roundIds,
      optionOrder: optionOrder,
      points: points,
      score: score,
    };
  })();
  if (typeof module !== 'undefined' && module.exports) module.exports = CORE;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  /* ---------- the screens ---------- */
  var W = window,
    API = function () {
      return String(W.HTG_ACCOUNTS_URL || W.HTG_CHAT_API || 'https://heartturn-accounts.onrender.com').replace(
        /\/$/,
        ''
      );
    };
  var SITE = 'https://heartturnglobal.org/bible/#trivia';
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
  var REDUCED = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var API_ = null; // the app's HTGBX
  function bank() {
    return W.HTG_TRIVIA && Array.isArray(W.HTG_TRIVIA.questions) && W.HTG_TRIVIA.questions.length ? W.HTG_TRIVIA : null;
  }
  function today(d) {
    d = d || new Date();
    return (
      d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    );
  }
  function addDays(date, n) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date),
      d = new Date(+m[1], +m[2] - 1, +m[3] + n);
    return today(d);
  }
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function shortDate(date) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    return m ? MONTHS[+m[2] - 1] + ' ' + +m[3] : date;
  }

  /* what this device keeps: personal bests, the daily results, settings */
  var mem = null;
  function S() {
    if (mem) return mem;
    var s = null;
    try {
      s =
        API_ && API_.store
          ? API_.store.get('trivia', null)
          : JSON.parse(localStorage.getItem('htg.bible.trivia') || 'null');
    } catch (e) {
      s = null;
    }
    mem = Object.assign(
      {
        v: 1,
        daily: {},
        best: { quick: 0, streak: 0, verse: 0 },
        played: 0,
        right: 0,
        asked: 0,
        relaxed: false,
        sound: false,
        cat: 'mixed',
        level: 0,
      },
      s || {}
    );
    mem.best = Object.assign({ quick: 0, streak: 0, verse: 0 }, mem.best || {});
    mem.daily = mem.daily || {};
    return mem;
  }
  function save() {
    var s = S(),
      keys = Object.keys(s.daily).sort();
    while (keys.length > 120) delete s.daily[keys.shift()]; // keep about four months of Daily Challenges
    try {
      if (API_ && API_.store) API_.store.set('trivia', s);
      else localStorage.setItem('htg.bible.trivia', JSON.stringify(s));
    } catch (e) {
      /* this visit only */
    }
  }
  W.addEventListener('htg:bible-synced', function (e) {
    if (!e.detail || !e.detail.keys || e.detail.keys.indexOf('trivia') >= 0) {
      mem = null;
      redrawAll();
    }
  });
  function dailyStreak() {
    var s = S(),
      d = today(),
      n = 0;
    if (!s.daily[d] || !s.daily[d].done) d = addDays(d, -1);
    while (s.daily[d] && s.daily[d].done) {
      n++;
      d = addDays(d, -1);
    }
    return n;
  }

  /* the sign-in Bible Chat uses (the same account) */
  function account() {
    try {
      if (API_ && typeof API_.account === 'function') {
        var a = API_.account();
        if (a && a.token) return a;
      }
    } catch (e) {
      /* fall back */
    }
    try {
      var c = JSON.parse(localStorage.getItem('htg.chat') || 'null');
      if (c && c.token) return { token: c.token, name: c.me && c.me.user ? c.me.user.name : '' };
    } catch (e) {
      /* none */
    }
    return null;
  }
  function signIn() {
    if (API_ && typeof API_.signIn === 'function') API_.signIn();
    else toast('Sign in from Me, “Keep your notes on every device,” to join the leaderboard.');
  }
  function call(method, path, body, ms) {
    var a = account(),
      h = { 'Content-Type': 'application/json' };
    if (a) h.Authorization = 'Bearer ' + a.token;
    var ctl = W.AbortController ? new AbortController() : null,
      t = ctl
        ? setTimeout(function () {
            ctl.abort();
          }, ms || 45000)
        : null;
    return fetch(API() + path, {
      method: method,
      headers: h,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl ? ctl.signal : undefined,
    }).then(
      function (r) {
        return r
          .json()
          .catch(function () {
            return {};
          })
          .then(function (j) {
            if (t) clearTimeout(t);
            if (!r.ok)
              throw Object.assign(new Error(j.error || 'Something went wrong. Try again.'), { status: r.status });
            return j;
          });
      },
      function (e) {
        if (t) clearTimeout(t);
        throw Object.assign(new Error('offline'), { offline: true });
      }
    );
  }
  function toast(t) {
    if (API_ && API_.toast) API_.toast(t);
    else {
      var el = $('#tvToast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'tvToast';
        el.className = 'tv-toast';
        el.setAttribute('role', 'status');
        document.body.appendChild(el);
      }
      el.textContent = t;
      el.classList.add('on');
      clearTimeout(el._t);
      el._t = setTimeout(function () {
        el.classList.remove('on');
      }, 2600);
    }
  }

  /* gentle sounds, off unless turned on */
  var AC = null;
  function tone(kind) {
    if (!S().sound) return;
    try {
      AC = AC || new (W.AudioContext || W.webkitAudioContext)();
      var t0 = AC.currentTime;
      (kind === 'right'
        ? [523.25, 659.25, 783.99]
        : kind === 'done'
          ? [392, 523.25, 659.25, 783.99]
          : [311.13, 261.63]
      ).forEach(function (f, i) {
        var o = AC.createOscillator(),
          g = AC.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.12, t0 + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.09 + 0.28);
        o.connect(g);
        g.connect(AC.destination);
        o.start(t0 + i * 0.09);
        o.stop(t0 + i * 0.09 + 0.3);
      });
    } catch (e) {
      /* no sound here */
    }
  }

  /* ---------- books and references ---------- */
  var NAMES = {
    GEN: 'Genesis',
    EXO: 'Exodus',
    LEV: 'Leviticus',
    NUM: 'Numbers',
    DEU: 'Deuteronomy',
    JOS: 'Joshua',
    JDG: 'Judges',
    RUT: 'Ruth',
    '1SA': '1 Samuel',
    '2SA': '2 Samuel',
    '1KI': '1 Kings',
    '2KI': '2 Kings',
    '1CH': '1 Chronicles',
    '2CH': '2 Chronicles',
    EZR: 'Ezra',
    NEH: 'Nehemiah',
    EST: 'Esther',
    JOB: 'Job',
    PSA: 'Psalm',
    PRO: 'Proverbs',
    ECC: 'Ecclesiastes',
    SNG: 'Song of Solomon',
    ISA: 'Isaiah',
    JER: 'Jeremiah',
    LAM: 'Lamentations',
    EZK: 'Ezekiel',
    DAN: 'Daniel',
    HOS: 'Hosea',
    JOL: 'Joel',
    AMO: 'Amos',
    OBA: 'Obadiah',
    JON: 'Jonah',
    MIC: 'Micah',
    NAM: 'Nahum',
    HAB: 'Habakkuk',
    ZEP: 'Zephaniah',
    HAG: 'Haggai',
    ZEC: 'Zechariah',
    MAL: 'Malachi',
    MAT: 'Matthew',
    MRK: 'Mark',
    LUK: 'Luke',
    JHN: 'John',
    ACT: 'Acts',
    ROM: 'Romans',
    '1CO': '1 Corinthians',
    '2CO': '2 Corinthians',
    GAL: 'Galatians',
    EPH: 'Ephesians',
    PHP: 'Philippians',
    COL: 'Colossians',
    '1TH': '1 Thessalonians',
    '2TH': '2 Thessalonians',
    '1TI': '1 Timothy',
    '2TI': '2 Timothy',
    TIT: 'Titus',
    PHM: 'Philemon',
    HEB: 'Hebrews',
    JAS: 'James',
    '1PE': '1 Peter',
    '2PE': '2 Peter',
    '1JN': '1 John',
    '2JN': '2 John',
    '3JN': '3 John',
    JUD: 'Jude',
    REV: 'Revelation',
  };
  function refOf(s) {
    var m = /^([1-3A-Z]{3}) (\d+)(?::(\d+)(?:-(\d+))?)?$/.exec(String(s || '').trim());
    if (m) return { b: m[1], c: +m[2], v: m[3] ? +m[3] : 0, e: m[4] ? +m[4] : 0 };
    try {
      var p = API_ && API_.parseRef ? API_.parseRef(String(s || '')) : null;
      if (p && p.b && p.c) return { b: p.b, c: p.c, v: p.v || 0, e: p.e || 0 };
    } catch (e) {
      /* not a reference */
    }
    return null;
  }
  function refName(s) {
    var r = refOf(s);
    if (!r) return String(s || '');
    var n = API_ && API_.bookName ? API_.bookName(r.b) : NAMES[r.b] || r.b;
    if (r.b === 'PSA' && /^Psalms$/.test(n)) n = 'Psalm';
    return n + ' ' + r.c + (r.v ? ':' + r.v + (r.e && r.e > r.v ? '–' + r.e : '') : '');
  }
  function textOf(ref) {
    var r = refOf(ref);
    if (!r || !API_ || !API_.verseTexts) return Promise.resolve('');
    return API_.verseTexts([r]).then(
      function (t) {
        return (t && t[0]) || '';
      },
      function () {
        return '';
      }
    );
  }

  // Finish the verse: well-known verses; the stem and the ending come from the reader's own version.
  var VERSES = [
    'JHN 3:16',
    'PSA 23:1',
    'PRO 3:5',
    'ROM 8:28',
    'PHP 4:13',
    'ISA 40:31',
    'JOS 1:9',
    'MAT 11:28',
    'ROM 6:23',
    'EPH 2:8',
    '1JN 1:9',
    'PSA 119:105',
    'MAT 6:33',
    'JHN 14:6',
    'HEB 11:1',
    'ROM 12:2',
    'PSA 46:10',
    'ISA 41:10',
    '2CO 5:17',
    'MIC 6:8',
    'PSA 37:4',
    'ROM 10:9',
    'ACT 1:8',
    'JHN 11:25',
    '1PE 5:7',
    'PHP 4:6',
    'HEB 4:12',
    'ROM 5:8',
    'GAL 2:20',
    'JHN 1:1',
    'PSA 51:10',
    'PRO 22:6',
    'COL 3:23',
    'JAS 1:5',
    '2TI 3:16',
    'LAM 3:22',
    'MAT 5:16',
    'JHN 8:32',
    'PSA 139:14',
    'ISA 53:5',
  ];

  /* ---------- the game ---------- */
  var G = null; // the game being played
  var MODES = {
    daily: { name: 'Daily Challenge', timed: true },
    quick: { name: 'Quick Play', timed: true },
    streak: { name: 'Streak', timed: true },
    verse: { name: 'Finish the verse', timed: false },
  };
  function catsOf(b) {
    return ((b && b.categories) || []).filter(function (c) {
      return c && c.id;
    });
  }
  function catName(id) {
    var c = catsOf(bank()).filter(function (x) {
      return x.id === id;
    })[0];
    return c ? c.name : id === 'mixed' ? 'Everything' : '';
  }
  function findCat(re) {
    return (
      catsOf(bank()).filter(function (c) {
        return re.test(c.id + ' ' + c.name);
      })[0] || null
    );
  }
  var LEVEL_NAMES = { 0: 'Mixed', 1: 'Easy', 2: 'Medium', 3: 'Hard' };

  function startDaily() {
    var b = bank();
    if (!b) return toast('Trivia questions are on their way.');
    var d = today(),
      s = S();
    if (s.daily[d] && s.daily[d].done) {
      showResults(s.daily[d].result || null, true);
      return;
    }
    var ids = CORE.dailyIds(b, d);
    s.daily[d] = Object.assign(s.daily[d] || {}, { started: Date.now(), done: false });
    save(); // one try: leaving counts as finished
    play({
      mode: 'daily',
      ids: ids,
      salt: d,
      date: d,
      timed: true,
      ranked: true,
      title: 'Daily Challenge · ' + shortDate(d),
    });
  }
  function startRound(o) {
    var b = bank();
    if (!b) return toast('Trivia questions are on their way.');
    var s = S(),
      relaxed = s.relaxed || o.relaxed,
      acct = account(),
      mode = o.mode;
    var go = function (seed, round, note) {
      var ids = CORE.roundIds(b, seed, { mode: mode, cat: o.cat, level: o.level, n: 10 });
      if (!ids.length) return toast('There aren’t questions for that choice yet.');
      play({
        mode: mode,
        ids: ids,
        salt: String(seed),
        seed: seed,
        round: round,
        timed: !relaxed,
        ranked: !!round && !relaxed,
        cat: o.cat,
        level: o.level,
        note: note,
        title:
          mode === 'streak'
            ? 'Streak'
            : o.label ||
              (o.cat && o.cat !== 'mixed' ? catName(o.cat) : 'Quick Play') +
                (o.level ? ' · ' + LEVEL_NAMES[o.level] : ''),
      });
    };
    var local = function (why) {
      go(Math.floor(Math.random() * 1e9) + ':' + Date.now(), null, why);
    };
    if (relaxed) return local('Relaxed: no timer, just for fun.');
    if (!acct) return local('Playing for fun. Sign in to put scores on the leaderboard.');
    // a round from the server, so a score can be checked and posted; if it's slow (asleep), play now and keep it here
    var done = false,
      wait = setTimeout(function () {
        if (!done) {
          done = true;
          local('The leaderboard is waking up, so this round stays on this device.');
        }
      }, 4500);
    loading(true);
    call(
      'POST',
      '/trivia/round',
      { mode: mode, cat: o.cat || 'mixed', level: +o.level || 0, bank: CORE.bankHash(b) },
      15000
    ).then(
      function (j) {
        if (done) return;
        done = true;
        clearTimeout(wait);
        loading(false);
        go(j.seed, j.round, '');
      },
      function (e) {
        if (done) return;
        done = true;
        clearTimeout(wait);
        loading(false);
        local(
          e.status === 409
            ? 'The questions were just updated, so this round stays on this device. Refresh to post scores.'
            : e.status === 401
              ? 'Sign in again to post scores. This round stays on this device.'
              : 'Offline: this round stays on this device.'
        );
      }
    );
  }
  function startVerse() {
    if (!API_ || !API_.verseTexts) return toast('Finish the verse needs the Bible to be open.');
    var refs = CORE.shuffle(VERSES, CORE.rng(Date.now())).slice(0, 11);
    loading(true);
    Promise.all(refs.map(textOf)).then(
      function (texts) {
        loading(false);
        var items = refs
          .map(function (r, i) {
            return {
              ref: r,
              text: String(texts[i] || '')
                .replace(/\s+/g, ' ')
                .trim(),
            };
          })
          .filter(function (x) {
            return x.text.split(' ').length >= 8;
          });
        if (items.length < 4)
          return toast('The verses couldn’t be loaded just now. Check the connection and try again.');
        var qs = items.slice(0, 7).map(function (it, i) {
          var words = it.text.split(' '),
            cut = Math.max(3, Math.min(words.length - 3, Math.round(words.length * 0.55)));
          var tail = function (x) {
            var w = x.text.split(' '),
              k = Math.max(3, Math.min(w.length - 3, Math.round(w.length * 0.55)));
            return w.slice(k).join(' ');
          };
          var right = words.slice(cut).join(' '),
            others = items
              .filter(function (y) {
                return y !== it;
              })
              .map(tail)
              .filter(function (t) {
                return t && t !== right;
              });
          others = CORE.shuffle(others, CORE.rng(it.ref + Date.now())).slice(0, 3);
          var a = [right].concat(others);
          return {
            id: 'verse:' + it.ref,
            q: '“' + words.slice(0, cut).join(' ') + ' …”',
            a: a,
            correct: 0,
            ref: it.ref,
            why: 'Every word of it: “' + it.text + '”',
            cat: 'verse',
            level: 2,
            verse: true,
          };
        });
        play({
          mode: 'verse',
          ids: qs.map(function (q) {
            return q.id;
          }),
          qs: qs,
          salt: String(Date.now()),
          timed: false,
          ranked: false,
          title: 'Finish the verse',
          note: (API_.version ? API_.version().short : '') ? 'In the ' + API_.version().name + '.' : '',
        });
      },
      function () {
        loading(false);
        toast('The verses couldn’t be loaded just now.');
      }
    );
  }

  function qOf(id) {
    if (G && G.qs) {
      for (var i = 0; i < G.qs.length; i++) if (G.qs[i].id === id) return G.qs[i];
    }
    var c = CORE.prep(bank());
    return c.byId[id];
  }
  function play(o) {
    stopTimer();
    G = Object.assign({ i: 0, answers: [], ms: [], right: 0, points: 0, streak: 0, shownAt: 0 }, o);
    open();
    drawQuestion();
  }
  function open() {
    var el = $('#tvGame');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tvGame';
      el.className = 'tv tv-game';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Trivia');
      document.body.appendChild(el);
      el.addEventListener('click', onGameClick);
    }
    el.classList.toggle('tv-dark', isNight());
    el.hidden = false;
    document.documentElement.classList.add('tv-lock');
    return el;
  }
  function closeGame() {
    stopTimer();
    var el = $('#tvGame');
    if (el) el.hidden = true;
    document.documentElement.classList.remove('tv-lock');
    G = null;
    redrawAll();
  }
  function isNight() {
    try {
      return API_ && API_.night ? !!API_.night() : document.body.classList.contains('bx-dark');
    } catch (e) {
      return false;
    }
  }
  var COLORS = ['c1', 'c2', 'c3', 'c4'];
  function drawQuestion() {
    var el = $('#tvGame'),
      q = qOf(G.ids[G.i]);
    if (!q) {
      finish();
      return;
    }
    var order = q.verse
      ? CORE.shuffle([0, 1, 2, 3].slice(0, q.a.length), CORE.rng(q.id + G.salt))
      : CORE.optionOrder(q, G.salt);
    G.order = order;
    G.locked = false;
    var total = G.mode === 'streak' ? '' : ' of ' + G.ids.length;
    el.innerHTML =
      '<div class="tv-stage">' +
      '<header class="tv-top"><button type="button" class="tv-x" data-tv="quit" aria-label="Leave the game">' +
      X +
      '</button>' +
      '<div class="tv-prog" aria-hidden="true"><i style="width:' +
      (G.mode === 'streak' ? Math.min(100, G.i * 4) : (G.i / G.ids.length) * 100) +
      '%"></i></div>' +
      '<b class="tv-pts" aria-live="polite">' +
      (G.mode === 'streak' ? '🔥 ' + G.streak : G.points + ' pts') +
      '</b></header>' +
      '<div class="tv-qhead"><span class="tv-tag">' +
      esc(G.title) +
      '</span><span class="tv-count">Question ' +
      (G.i + 1) +
      total +
      '</span></div>' +
      (G.timed ? '<div class="tv-timer" role="timer" aria-label="Time left"><i id="tvTime"></i></div>' : '') +
      '<h2 class="tv-q' +
      (q.verse ? ' tv-qverse' : '') +
      '" id="tvQ" tabindex="-1">' +
      esc(q.q) +
      '</h2>' +
      '<div class="tv-answers" role="group" aria-labelledby="tvQ">' +
      order
        .map(function (orig, k) {
          return (
            '<button type="button" class="tv-a ' +
            COLORS[k] +
            '" data-a="' +
            orig +
            '" aria-label="Answer ' +
            (k + 1) +
            ': ' +
            esc(q.a[orig]) +
            '"><span class="tv-k" aria-hidden="true">' +
            (k + 1) +
            '</span><span class="tv-at">' +
            esc(q.a[orig]) +
            '</span></button>'
          );
        })
        .join('') +
      '</div>' +
      (G.i === 0 && G.note ? '<p class="tv-note">' + esc(G.note) + '</p>' : '') +
      '<div class="tv-after" id="tvAfter" aria-live="polite" hidden></div>' +
      '</div>';
    G.shownAt = performance.now();
    setTimeout(function () {
      var h = $('#tvQ');
      if (h) h.focus({ preventScroll: true });
    }, 30);
    if (G.timed) startTimer();
  }
  var TT = null;
  function startTimer() {
    var bar = $('#tvTime'),
      t0 = G.shownAt;
    var tick = function () {
      if (!G || G.locked) return;
      var left = Math.max(0, CORE.TIME - (performance.now() - t0)),
        f = left / CORE.TIME;
      if (bar) {
        bar.style.transform = 'scaleX(' + f + ')';
        bar.className = f < 0.25 ? 'low' : f < 0.5 ? 'mid' : '';
      }
      if (left <= 0) {
        answer(-1);
        return;
      }
      TT = requestAnimationFrame(tick);
    };
    TT = requestAnimationFrame(tick);
  }
  function stopTimer() {
    if (TT) cancelAnimationFrame(TT);
    TT = null;
  }
  function answer(a) {
    if (!G || G.locked) return;
    G.locked = true;
    stopTimer();
    var q = qOf(G.ids[G.i]),
      ms = Math.round(performance.now() - G.shownAt),
      ok = a === q.correct;
    if (a === -1) ms = CORE.TIME + 1;
    G.answers.push(a);
    G.ms.push(ms);
    var got = ok ? (G.mode === 'streak' ? 1 : CORE.points(true, ms, G.timed)) : 0;
    if (ok) {
      G.right++;
      G.points += G.mode === 'streak' ? 0 : got;
      G.streak++;
    }
    var el = $('#tvGame');
    $$('.tv-a', el).forEach(function (b) {
      var v = +b.getAttribute('data-a');
      b.disabled = true;
      if (v === q.correct) b.classList.add('right');
      else if (v === a) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    tone(ok ? 'right' : 'wrong');
    var pts = $('.tv-pts', el);
    if (pts) pts.textContent = G.mode === 'streak' ? '🔥 ' + G.streak : G.points + ' pts';
    var last = G.mode === 'streak' ? !ok : G.i + 1 >= G.ids.length;
    var after = $('#tvAfter');
    after.hidden = false;
    after.className = 'tv-after ' + (ok ? 'ok' : 'no'); // shown first, then filled, so a screen reader hears it
    after.innerHTML =
      '<p class="tv-verdict ' +
      (ok ? 'ok' : 'no') +
      '">' +
      (ok
        ? G.mode === 'streak'
          ? 'Right! Keep going.'
          : 'Right!' + (G.timed ? ' +' + got : '')
        : a === -1
          ? 'Time’s up.'
          : 'Not quite.') +
      '</p>' +
      (ok ? '' : '<p class="tv-ans">The answer: <b>' + esc(q.a[q.correct]) + '</b></p>') +
      (q.why ? '<p class="tv-why">' + esc(q.why) + '</p>' : '') +
      (q.ref
        ? '<div class="tv-ref"><button type="button" class="tv-link" data-tv="readhere" data-ref="' +
          esc(q.ref) +
          '" aria-expanded="false">Read ' +
          esc(refName(q.ref)) +
          '</button><blockquote class="tv-vtext" hidden></blockquote></div>'
        : '') +
      '<button type="button" class="tv-next" data-tv="next">' +
      (last ? 'See how you did' : 'Next') +
      ' <span aria-hidden="true">→</span></button>';
    setTimeout(function () {
      var n = $('.tv-next', el);
      if (n) n.focus({ preventScroll: true });
      if (W.innerWidth > 760) after.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
    }, 40);
  }
  function next() {
    if (!G) return;
    if (G.mode === 'streak' ? G.answers[G.answers.length - 1] !== qOf(G.ids[G.i]).correct : G.i + 1 >= G.ids.length) {
      finish();
      return;
    }
    G.i++;
    if (G.mode === 'streak' && G.i >= G.ids.length) {
      finish();
      return;
    }
    drawQuestion();
  }
  function quit() {
    if (!G) return closeGame();
    if (
      (G.mode === 'daily' || G.answers.length) &&
      !confirm(
        G.mode === 'daily'
          ? 'Leave the Daily Challenge? It counts as played, with the questions left unanswered.'
          : 'Leave this game?'
      )
    )
      return;
    if (G.mode === 'daily') {
      while (G.answers.length < G.ids.length) {
        G.answers.push(-1);
        G.ms.push(CORE.TIME + 1);
      }
      finish();
      return;
    }
    closeGame();
  }

  function squares(results) {
    return results
      .map(function (r) {
        return r ? '🟩' : '🟥';
      })
      .join('');
  }
  function finish() {
    stopTimer();
    var g = G,
      s = S(),
      results = g.answers.map(function (a, i) {
        return a === qOf(g.ids[i]).correct;
      });
    s.played++;
    s.right += g.right;
    s.asked += g.answers.length;
    var res = {
      mode: g.mode,
      title: g.title,
      right: g.right,
      of: g.mode === 'streak' ? g.right : g.ids.length,
      points: g.points,
      streak: g.mode === 'streak' ? g.right : 0,
      results: results,
      ids: g.ids.slice(0, g.answers.length),
      answers: g.answers.slice(),
      date: g.date || today(),
      ranked: g.ranked,
      timed: g.timed,
      posted: false,
      rank: null,
    };
    if (g.mode === 'quick' && g.points > s.best.quick) {
      s.best.quick = g.points;
      res.best = true;
    }
    if (g.mode === 'streak' && g.right > s.best.streak) {
      s.best.streak = g.right;
      res.best = true;
    }
    if (g.mode === 'verse' && g.right > s.best.verse) {
      s.best.verse = g.right;
      res.best = true;
    }
    if (g.mode === 'daily') {
      s.daily[g.date] = { done: true, result: res, answers: g.answers, ms: g.ms, pending: true };
    }
    save();
    // the app counts 'trivia' as today's Daily Challenge, so only that game records it
    try {
      if (g.mode === 'daily' && API_ && API_.activity) API_.activity('trivia', { mode: g.mode, right: g.right });
    } catch (e) {
      /* the streak is the app's */
    }
    tone('done');
    showResults(res, false, g);
    if (g.mode === 'daily') postDaily(g.date);
    else if (g.ranked && g.round) postRound(g, res);
  }
  function postDaily(date) {
    var s = S(),
      d = s.daily[date];
    if (!d || !d.pending) return Promise.resolve();
    var b = bank();
    if (!b || !account()) return Promise.resolve();
    return call('POST', '/trivia/daily', { date: date, answers: d.answers, ms: d.ms, bank: CORE.bankHash(b) }).then(
      function (j) {
        d.pending = false;
        d.posted = true;
        if (d.result) {
          d.result.posted = true;
          d.result.rank = j.rank;
          d.result.points = j.score;
        }
        save();
        BOARD.data = {};
        paintResultRank(Object.assign({ mode: 'daily' }, j));
      },
      function (e) {
        if (e.status === 409 || e.status === 400) {
          d.pending = false;
          d.note = e.message;
          save();
          paintResultRank({ error: e.message });
        } else paintResultRank({ waiting: true });
      }
    );
  }
  function postRound(g, res) {
    call('POST', '/trivia/score', { round: g.round, answers: g.answers, ms: g.ms }).then(
      function (j) {
        res.posted = true;
        res.rank = j.rank || null;
        BOARD.data = {};
        paintResultRank(Object.assign({ mode: g.mode }, j));
      },
      function (e) {
        paintResultRank(e.offline ? { waiting: true, noRetry: true } : { error: e.message });
      }
    );
  }
  function paintResultRank(j) {
    var el = $('#tvRank');
    if (!el) return;
    if (j.error) el.innerHTML = '<span class="tv-dim">' + esc(j.error) + '</span>';
    else if (j.waiting)
      el.innerHTML =
        '<span class="tv-dim">' +
        (j.noRetry
          ? 'The leaderboard couldn’t be reached, so this score stays on this device.'
          : 'We’ll post your score as soon as we’re back online.') +
        '</span>';
    else if (j.mode === 'streak')
      el.innerHTML = 'Saved. Your best streak: <b>' + ((j.best && j.best.streak) || j.score || 0) + '</b>';
    else if (j.mode === 'quick')
      el.innerHTML =
        j.counted === false
          ? '<span class="tv-dim">Practice round: today’s first three Quick Plays count toward All time.</span>'
          : 'Added to your All time score' +
            (j.rank ? ': <b>#' + j.rank + '</b>' + (j.players ? ' of ' + j.players : '') : '');
    else
      el.innerHTML = j.rank
        ? '<b>#' + j.rank + '</b> on today’s leaderboard' + (j.players ? ' of ' + j.players : '')
        : 'Posted to the leaderboard';
    redrawAll(true);
  }
  function verdictLine(r) {
    if (r.mode === 'streak')
      return r.right >= 15
        ? 'What a run!'
        : r.right >= 7
          ? 'Well done!'
          : r.right
            ? 'Good start. Go again?'
            : 'Try again; the next one’s yours.';
    var f = r.of ? r.right / r.of : 0;
    return f === 1
      ? 'Perfect!'
      : f >= 0.8
        ? 'Excellent!'
        : f >= 0.6
          ? 'Well done!'
          : f >= 0.4
            ? 'Good effort!'
            : 'Keep at it!';
  }
  var ENCOURAGE = [
    '“Thy word have I hid in mine heart, that I might not sin against thee.” Psalm 119:11',
    '“Study to shew thyself approved unto God.” 2 Timothy 2:15',
    '“The entrance of thy words giveth light.” Psalm 119:130',
    '“Search the scriptures.” John 5:39',
    '“Thy word is a lamp unto my feet, and a light unto my path.” Psalm 119:105',
  ];
  function showResults(r, already, g) {
    var el = open();
    if (!r) {
      el.innerHTML =
        '<div class="tv-stage tv-done"><header class="tv-top"><button type="button" class="tv-x" data-tv="close" aria-label="Close">' +
        X +
        '</button></header><h2 class="tv-big">You’ve played today’s challenge</h2><p class="tv-sub">Come back tomorrow for seven new questions.</p><button type="button" class="tv-next" data-tv="close">Done</button></div>';
      return;
    }
    var review = (r.ids || [])
      .map(function (id, i) {
        var q = qOf(id);
        if (!q) return '';
        var ok = r.results[i];
        return (
          '<li class="' +
          (ok ? 'ok' : 'no') +
          '"><span class="tv-rk" aria-label="' +
          (ok ? 'Right' : 'Missed') +
          '">' +
          (ok ? '✓' : '✗') +
          '</span><div><p>' +
          esc(q.q) +
          '</p><b>' +
          esc(q.a[q.correct]) +
          '</b>' +
          (q.ref
            ? ' <button type="button" class="tv-link" data-tv="open" data-ref="' +
              esc(q.ref) +
              '">' +
              esc(refName(q.ref)) +
              '</button>'
            : '') +
          '</div></li>'
        );
      })
      .join('');
    var head =
      r.mode === 'streak'
        ? '<p class="tv-big"><span aria-hidden="true">🔥</span> ' +
          r.right +
          '</p><p class="tv-sub">in a row' +
          (r.best ? ' · your best yet!' : ' · best ' + S().best.streak) +
          '</p>'
        : '<p class="tv-big">' +
          r.right +
          '<small>/' +
          r.of +
          '</small></p><p class="tv-sub">' +
          (r.mode === 'verse' ? 'verses finished' : r.points + ' points') +
          (r.best ? ' · your best yet!' : '') +
          '</p>';
    el.innerHTML =
      '<div class="tv-stage tv-done">' +
      (r.right && !REDUCED && !already ? confetti() : '') +
      '<header class="tv-top"><button type="button" class="tv-x" data-tv="close" aria-label="Close">' +
      X +
      '</button></header>' +
      '<p class="tv-tag">' +
      esc(r.title || '') +
      '</p><h2 class="tv-verdictbig">' +
      esc(verdictLine(r)) +
      '</h2>' +
      head +
      (r.mode !== 'streak' && r.results.length
        ? '<p class="tv-squares" aria-hidden="true">' + squares(r.results) + '</p>'
        : '') +
      '<p class="tv-rankline" id="tvRank">' +
      (r.mode === 'daily'
        ? r.posted
          ? r.rank
            ? '<b>#' + r.rank + '</b> on today’s leaderboard'
            : 'Posted to the leaderboard'
          : account()
            ? '<span class="tv-dim">Posting your score…</span>'
            : '<button type="button" class="tv-link" data-tv="signin">Sign in to join the leaderboard</button>'
        : r.ranked
          ? '<span class="tv-dim">Posting your score…</span>'
          : r.timed && !already && !account()
            ? '<button type="button" class="tv-link" data-tv="signin">Sign in to put scores on the leaderboard</button>'
            : '') +
      '</p>' +
      '<div class="tv-row">' +
      (r.mode === 'daily'
        ? '<button type="button" class="tv-next" data-tv="share">Share <span aria-hidden="true">↗</span></button>'
        : '<button type="button" class="tv-next" data-tv="again">Play again</button>') +
      '<button type="button" class="tv-ghost" data-tv="close">Done</button></div>' +
      (r.mode === 'daily' ? '<p class="tv-dim tv-tomorrow">Seven new questions tomorrow.</p>' : '') +
      '<p class="tv-enc">' +
      esc(ENCOURAGE[CORE.hash(r.title + r.right) % ENCOURAGE.length]) +
      '</p>' +
      (review
        ? '<details class="tv-review"' +
          (already ? ' open' : '') +
          '><summary>Look back at the answers</summary><ol>' +
          review +
          '</ol></details>'
        : '') +
      '</div>';
    el._last = { r: r, g: g };
    setTimeout(function () {
      var f = $('.tv-next', el);
      if (f) f.focus({ preventScroll: true });
    }, 40);
  }
  function confetti() {
    var out = '<div class="tv-confetti" aria-hidden="true">';
    for (var i = 0; i < 28; i++)
      out +=
        '<i style="--x:' +
        (Math.random() * 100).toFixed(1) +
        '%;--d:' +
        (Math.random() * 0.8).toFixed(2) +
        's;--c:' +
        ['#5BC2F7', '#F4B33F', '#5CCD78', '#FF8FB8', '#B79CFF'][i % 5] +
        ';--r:' +
        Math.round(Math.random() * 360) +
        'deg"></i>';
    return out + '</div>';
  }
  function shareDaily() {
    var s = S(),
      d = today(),
      r = s.daily[d] && s.daily[d].result;
    if (!r) return;
    var text =
      'God’s Word Daily · ' +
      shortDate(d) +
      '\n' +
      r.right +
      '/' +
      r.of +
      ' ' +
      squares(r.results) +
      (r.points ? ' · ' + r.points + ' pts' : '');
    if (navigator.share) {
      navigator.share({ title: 'God’s Word Daily Challenge', text: text, url: SITE }).catch(function () {});
      return;
    }
    var all = text + '\n' + SITE;
    if (navigator.clipboard && W.isSecureContext)
      navigator.clipboard.writeText(all).then(
        function () {
          toast('Copied. Paste it in a message or a post.');
        },
        function () {
          if (API_ && API_.share) API_.share({ kind: 'app', url: SITE });
        }
      );
    else if (API_ && API_.share) API_.share({ kind: 'app', url: SITE });
  }
  function onGameClick(e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-a')) {
      answer(+b.getAttribute('data-a'));
      return;
    }
    var k = b.getAttribute('data-tv');
    if (k === 'next') next();
    else if (k === 'quit') quit();
    else if (k === 'close') closeGame();
    else if (k === 'share') shareDaily();
    else if (k === 'signin') {
      closeGame();
      signIn();
    } else if (k === 'again') {
      var l = $('#tvGame')._last,
        g = l && l.g;
      if (g && g.mode === 'verse') startVerse();
      else if (g) startRound({ mode: g.mode, cat: g.cat, level: g.level });
      else closeGame();
    } else if (k === 'open') {
      var r = refOf(b.getAttribute('data-ref'));
      closeGame();
      if (r && API_ && API_.open) API_.open(r);
    } else if (k === 'readhere') {
      var box = b.nextElementSibling,
        on = box.hidden;
      box.hidden = !on;
      b.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (on && !box.textContent) {
        box.textContent = '…';
        textOf(b.getAttribute('data-ref')).then(function (t) {
          box.textContent = t
            ? '“' + t + '” ' + refName(b.getAttribute('data-ref'))
            : 'Open it in the Bible after the game.';
        });
      }
    }
  }
  document.addEventListener('keydown', function (e) {
    var el = $('#tvGame');
    if (!el || el.hidden || !G) {
      if (el && !el.hidden && e.key === 'Escape') closeGame();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      quit();
      return;
    }
    if (/^[1-4]$/.test(e.key) && !G.locked) {
      var b = $$('.tv-a', el)[+e.key - 1];
      if (b) {
        e.preventDefault();
        answer(+b.getAttribute('data-a'));
      }
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && G.locked && !e.target.closest('button')) {
      e.preventDefault();
      next();
    }
  });
  var loadingEl = null;
  function loading(on) {
    if (on) {
      if (!loadingEl) {
        loadingEl = document.createElement('div');
        loadingEl.className = 'tv-loading';
        loadingEl.setAttribute('role', 'status');
        loadingEl.innerHTML = '<span></span>Getting your questions…';
        document.body.appendChild(loadingEl);
      }
      loadingEl.hidden = false;
    } else if (loadingEl) loadingEl.hidden = true;
  }

  /* ---------- the leaderboard ---------- */
  var BOARD = { kind: 'daily', data: {}, at: {} };
  function loadBoard(kind, force) {
    var key = kind + '|' + today();
    if (!force && BOARD.data[key] && Date.now() - BOARD.at[key] < 60e3) return Promise.resolve(BOARD.data[key]);
    return call('GET', '/trivia/board?kind=' + kind + '&date=' + today(), null, 45000).then(function (j) {
      BOARD.data[key] = j;
      BOARD.at[key] = Date.now();
      return j;
    });
  }
  function boardHtml(j) {
    if (!j || !j.top || !j.top.length)
      return (
        '<p class="tv-empty">' +
        (BOARD.kind === 'daily'
          ? 'Nobody has posted today yet. Be the first!'
          : 'No scores yet. Play the Daily Challenge to get on the board.') +
        '</p>'
      );
    var me = j.me,
      admin = j.admin,
      rows = j.top
        .map(function (p) {
          return (
            '<li class="' +
            (p.me ? 'me' : '') +
            '"><span class="tv-pos">' +
            (p.rank <= 3 ? ['🥇', '🥈', '🥉'][p.rank - 1] : p.rank) +
            '</span><span class="tv-who">' +
            esc(p.name) +
            (p.me ? ' <em>(you)</em>' : '') +
            '</span><b>' +
            p.score.toLocaleString('en-US') +
            '</b>' +
            (admin && p.id
              ? '<button type="button" class="tv-hide" data-tvhide="' +
                esc(p.id) +
                '" aria-label="Hide ' +
                esc(p.name) +
                ' from the leaderboard">Hide</button>'
              : '') +
            '</li>'
          );
        })
        .join('');
    return (
      '<ol class="tv-list">' +
      rows +
      '</ol>' +
      (me &&
      me.rank &&
      !j.top.some(function (p) {
        return p.me;
      })
        ? '<p class="tv-merank">You’re <b>#' + me.rank + '</b> with ' + me.score.toLocaleString('en-US') + '</p>'
        : '')
    );
  }
  function paintBoard(box) {
    if (!box) return;
    var tabs =
      '<div class="tv-seg" role="tablist" aria-label="Leaderboard">' +
      [
        ['daily', 'Today'],
        ['week', 'This week'],
        ['all', 'All time'],
      ]
        .map(function (t) {
          return (
            '<button type="button" role="tab" data-tvboard="' +
            t[0] +
            '" aria-selected="' +
            (BOARD.kind === t[0]) +
            '">' +
            t[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>';
    var acct = account();
    box.innerHTML =
      '<div class="tv-boardh"><h3>Leaderboard</h3>' +
      tabs +
      '</div><div class="tv-boardb" aria-live="polite"><p class="tv-empty">Loading…</p></div>' +
      (acct
        ? ''
        : '<p class="tv-signin"><button type="button" class="tv-ghost" data-tvsignin>Sign in to join</button><span>Your first name and last initial show; nothing else.</span></p>') +
      '<p class="tv-fine">' +
      (BOARD.kind === 'daily'
        ? 'Today’s Daily Challenge.'
        : BOARD.kind === 'week'
          ? 'Daily Challenge points since Monday.'
          : 'Every Daily Challenge, plus the first three Quick Plays each day.') +
      '</p>';
    var body = $('.tv-boardb', box),
      kind = BOARD.kind;
    loadBoard(kind).then(
      function (j) {
        if (BOARD.kind === kind) body.innerHTML = boardHtml(j);
      },
      function (e) {
        if (BOARD.kind === kind)
          body.innerHTML =
            '<p class="tv-empty">' +
            (e.offline
              ? 'The leaderboard is waking up or you’re offline. <button type="button" class="tv-link" data-tvboard="' +
                kind +
                '">Try again</button>'
              : esc(e.message)) +
            '</p>';
      }
    );
  }

  /* ---------- the Trivia section ---------- */
  var ROOT = null,
    CARDS = [];
  var I = {
    bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
    fire: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2s5 4.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5S9 11 11 11c0-4 1-9 1-9zM9.5 16.5a2.5 2.5 0 0 0 5 0c0-1.5-1-2.5-2.5-4-1.5 1.5-2.5 2.5-2.5 4z"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5c3-1.5 5.5-1.5 8 0v15c-2.5-1.5-5-1.5-8 0zM20 5c-3-1.5-5.5-1.5-8 0v15c2.5-1.5 5-1.5 8 0z"/></svg>',
    talk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.5a8 8 0 0 1-11.7 7.1L4 20l1.3-4.3a8 8 0 1 1 15.2-4.2z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/></svg>',
    kids: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="3.5"/><path d="M5 21c0-4 3.1-7 7-7s7 3 7 7"/></svg>',
    trophy:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 13v4M8 21h8M9 17h6v4H9z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>',
  };
  var X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function dailyCardHtml(compact) {
    var b = bank(),
      s = S(),
      d = today(),
      day = s.daily[d],
      r = day && day.result,
      st = dailyStreak();
    if (!b)
      return '<div class="tv-daily"><p class="tv-tag">Daily Challenge</p><h3>Bible trivia is on its way</h3><p>Seven questions a day, every answer from Scripture.</p></div>';
    if (day && day.done && r) {
      return (
        '<div class="tv-daily done"><p class="tv-tag">' +
        I.sun +
        'Today’s challenge · ' +
        esc(shortDate(d)) +
        '</p>' +
        '<h3>' +
        r.right +
        ' of ' +
        r.of +
        ' <span class="tv-squares" aria-label="' +
        r.right +
        ' right">' +
        squares(r.results) +
        '</span></h3>' +
        '<p>' +
        (r.points ? r.points + ' points' : '') +
        (r.rank ? ' · <b>#' + r.rank + '</b> today' : day.pending && account() ? ' · posting…' : '') +
        (st > 1 ? ' · ' + st + ' days in a row' : '') +
        '</p>' +
        '<div class="tv-row"><button type="button" class="tv-next sm" data-tvgo="share">Share <span aria-hidden="true">↗</span></button><button type="button" class="tv-ghost sm" data-tvgo="review">See the answers</button></div></div>'
      );
    }
    return (
      '<div class="tv-daily"><p class="tv-tag">' +
      I.sun +
      'Today’s challenge · ' +
      esc(shortDate(d)) +
      '</p>' +
      '<h3>' +
      (compact
        ? 'Seven questions, about two minutes'
        : 'Seven questions. About two minutes. Every answer from Scripture.') +
      '</h3>' +
      (st
        ? '<p>' + st + ' day' + (st === 1 ? '' : 's') + ' in a row. Keep it going!</p>'
        : '<p>The same questions for everyone today. One try.</p>') +
      '<div class="tv-row"><button type="button" class="tv-next" data-tvgo="daily">Play today’s challenge <span aria-hidden="true">→</span></button></div></div>'
    );
  }
  function home() {
    if (!ROOT) return;
    var b = bank(),
      s = S();
    if (!b) {
      ROOT.innerHTML = '<div class="tv tv-home">' + dailyCardHtml() + '</div>';
      return;
    }
    var who = findCat(/who.?said|said/i),
      where = findCat(/where|place/i),
      kids = findCat(/kid|child/i);
    var tiles = [
      ['quick', I.bolt, 'Quick Play', '10 questions · pick a topic', 't1'],
      ['streak', I.fire, 'Streak', 'How far can you go?' + (s.best.streak ? ' Best: ' + s.best.streak : ''), 't2'],
      ['verse', I.book, 'Finish the verse', 'In your own Bible version', 't3'],
    ];
    if (who) tiles.push(['cat:' + who.id, I.talk, who.name, 'Match the words to the person', 't4']);
    if (where) tiles.push(['cat:' + where.id, I.pin, where.name, 'Places of the Bible', 't5']);
    if (kids) tiles.push(['kids:' + kids.id, I.kids, kids.name, 'Relaxed, no timer', 't6']);
    var acc = s.asked ? Math.round((s.right / s.asked) * 100) : 0;
    ROOT.innerHTML =
      '<div class="tv tv-home">' +
      dailyCardHtml() +
      '<h3 class="tv-h">Play</h3><div class="tv-modes">' +
      tiles
        .map(function (t) {
          return (
            '<button type="button" class="tv-tile ' +
            t[4] +
            '" data-tvgo="' +
            esc(t[0]) +
            '"><span class="tv-ti">' +
            t[1] +
            '</span><b>' +
            esc(t[2]) +
            '</b><small>' +
            esc(t[3]) +
            '</small></button>'
          );
        })
        .join('') +
      '</div>' +
      '<section class="tv-board" id="tvBoard"></section>' +
      '<section class="tv-me"><h3 class="tv-h">You</h3><div class="tv-stats">' +
      '<div><b>' +
      s.played +
      '</b><span>games</span></div><div><b>' +
      (s.asked ? acc + '%' : '–') +
      '</b><span>right</span></div><div><b>' +
      (s.best.quick || '–') +
      '</b><span>best Quick Play</span></div><div><b>' +
      (s.best.streak || '–') +
      '</b><span>best streak</span></div><div><b>' +
      dailyStreak() +
      '</b><span>days in a row</span></div></div>' +
      '<div class="tv-opts"><label class="tv-switch"><input type="checkbox" data-tvopt="relaxed"' +
      (s.relaxed ? ' checked' : '') +
      '><span></span>Relaxed: no timer, no leaderboard (good for kids)</label>' +
      '<label class="tv-switch"><input type="checkbox" data-tvopt="sound"' +
      (s.sound ? ' checked' : '') +
      '><span></span>Sounds</label></div></section>' +
      '</div>';
    paintBoard($('#tvBoard', ROOT));
  }
  function quickSetup() {
    var b = bank(),
      s = S(),
      cats = catsOf(b);
    var html =
      '<div class="tv tv-setup"><p class="tv-lab">Topic</p><div class="tv-chips" role="radiogroup" aria-label="Topic">' +
      [{ id: 'mixed', name: 'Everything' }]
        .concat(cats)
        .map(function (c) {
          return (
            '<button type="button" role="radio" data-tvcat="' +
            esc(c.id) +
            '" aria-checked="' +
            (s.cat === c.id) +
            '">' +
            esc(c.name) +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      '<p class="tv-lab">How hard?</p><div class="tv-seg" role="radiogroup" aria-label="How hard">' +
      [0, 1, 2, 3]
        .map(function (l) {
          return (
            '<button type="button" role="radio" data-tvlevel="' +
            l +
            '" aria-checked="' +
            (+s.level === l) +
            '">' +
            LEVEL_NAMES[l] +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      '<label class="tv-switch"><input type="checkbox" data-tvopt="relaxed"' +
      (s.relaxed ? ' checked' : '') +
      '><span></span>Relaxed: no timer, no leaderboard</label>' +
      '<button type="button" class="tv-next wide" data-tvgo="startquick">Start 10 questions <span aria-hidden="true">→</span></button></div>';
    if (API_ && API_.sheet) API_.sheet('Quick Play', html);
    else {
      var el = open();
      el.innerHTML =
        '<div class="tv-stage"><header class="tv-top"><button type="button" class="tv-x" data-tv="close" aria-label="Close">' +
        X +
        '</button></header><h2 class="tv-big sm">Quick Play</h2>' +
        html +
        '</div>';
    }
  }
  function closeSetup() {
    if (API_ && API_.closeSheet) API_.closeSheet();
  }
  function onClick(e) {
    var t = e.target;
    if (!t.closest) return;
    var go = t.closest('[data-tvgo]');
    if (go) {
      var k = go.getAttribute('data-tvgo');
      if (k === 'daily') startDaily();
      else if (k === 'review') {
        var s = S(),
          d = s.daily[today()];
        showResults(d && d.result, true);
      } else if (k === 'share') shareDaily();
      else if (k === 'quick') quickSetup();
      else if (k === 'startquick') {
        var s2 = S();
        closeSetup();
        var gm = $('#tvGame');
        if (gm && !gm.hidden && !G) closeGame();
        startRound({ mode: 'quick', cat: s2.cat, level: s2.level });
      } else if (k === 'streak') startRound({ mode: 'streak' });
      else if (k === 'verse') startVerse();
      else if (k.indexOf('cat:') === 0)
        startRound({ mode: 'quick', cat: k.slice(4), level: 0, label: catName(k.slice(4)) });
      else if (k.indexOf('kids:') === 0)
        startRound({ mode: 'quick', cat: k.slice(5), level: 0, relaxed: true, label: catName(k.slice(5)) });
      return;
    }
    var bd = t.closest('[data-tvboard]');
    if (bd) {
      BOARD.kind = bd.getAttribute('data-tvboard');
      paintBoard(bd.closest('.tv-board'));
      return;
    }
    if (t.closest('[data-tvsignin]')) {
      signIn();
      return;
    }
    var hide = t.closest('[data-tvhide]');
    if (hide) {
      if (!confirm('Hide this player from the leaderboards?')) return;
      call('POST', '/trivia/hide', { user: hide.getAttribute('data-tvhide'), hidden: true }).then(
        function () {
          BOARD.data = {};
          toast('Hidden from the leaderboards.');
          paintBoard(hide.closest('.tv-board'));
        },
        function (er) {
          toast(er.message);
        }
      );
      return;
    }
    var c = t.closest('[data-tvcat]');
    if (c) {
      S().cat = c.getAttribute('data-tvcat');
      save();
      $$('[data-tvcat]', c.parentNode).forEach(function (x) {
        x.setAttribute('aria-checked', x === c ? 'true' : 'false');
      });
      return;
    }
    var l = t.closest('[data-tvlevel]');
    if (l) {
      S().level = +l.getAttribute('data-tvlevel');
      save();
      $$('[data-tvlevel]', l.parentNode).forEach(function (x) {
        x.setAttribute('aria-checked', x === l ? 'true' : 'false');
      });
      return;
    }
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.tv, .bx-box')) onClick(e);
  });
  document.addEventListener('change', function (e) {
    var o = e.target.closest && e.target.closest('[data-tvopt]');
    if (!o) return;
    S()[o.getAttribute('data-tvopt')] = !!o.checked;
    save();
    $$('[data-tvopt="' + o.getAttribute('data-tvopt') + '"]').forEach(function (x) {
      x.checked = o.checked;
    });
    if (o.getAttribute('data-tvopt') === 'sound' && o.checked) tone('right');
  });
  function redrawAll(soft) {
    CARDS = CARDS.filter(function (c) {
      return document.contains(c);
    });
    CARDS.forEach(function (c) {
      c.innerHTML = '<div class="tv tv-card">' + dailyCardHtml(true) + '</div>';
    });
    if (ROOT && document.contains(ROOT) && !(soft && G)) home();
  }
  function retryPending() {
    var s = S();
    Object.keys(s.daily).forEach(function (d) {
      if (s.daily[d].pending && d >= addDays(today(), -1)) postDaily(d);
    });
  }
  W.addEventListener('focus', function () {
    if (ROOT || CARDS.length) retryPending();
  });
  var lastTok = null;
  function signedInNow() {
    var a = account(),
      t = a ? a.token : '';
    if (t === lastTok) return;
    lastTok = t;
    BOARD.data = {};
    retryPending();
    redrawAll(true);
  }
  W.addEventListener('storage', function (e) {
    if (e.key === 'htg.chat') signedInNow();
  });
  W.addEventListener('htg:bible-account', signedInNow);
  W.addEventListener('htg:bible-sync-status', function (e) {
    if (e.detail && e.detail.signedIn) signedInNow();
  });

  // mount(el, api)      the Trivia section of the Play tab
  // todayCard(el, api)  the Daily Challenge card for Today
  // stats()             { played, daily, best, bestQuick, bestStreak, dailyStreak }
  W.HTGTrivia = {
    mount: function (el, api) {
      API_ = api || W.HTGBX || API_;
      mem = null;
      ROOT = el;
      lastTok = (account() || {}).token || '';
      home();
      retryPending();
      if (account())
        call('GET', '/trivia/info', null, 45000).catch(function () {
          /* waking the server for the leaderboard */
        });
      if (API_ && API_.on && !W.HTGTrivia._hooked)
        try {
          W.HTGTrivia._hooked = true;
          API_.on('theme', function () {
            var g = $('#tvGame');
            if (g) g.classList.toggle('tv-dark', isNight());
          });
          API_.on('tab', function () {
            var g = $('#tvGame');
            if (g && !g.hidden) closeGame();
          });
        } catch (e) {
          /* fine */
        }
    },
    todayCard: function (el, api) {
      API_ = api || W.HTGBX || API_;
      if (CARDS.indexOf(el) < 0) CARDS.push(el);
      el.innerHTML = '<div class="tv tv-card">' + dailyCardHtml(true) + '</div>';
      retryPending();
    },
    stats: function () {
      var s = S();
      return {
        played: s.played,
        daily: Object.keys(s.daily).filter(function (d) {
          return s.daily[d] && s.daily[d].done;
        }).length,
        best: Math.max(s.best.quick || 0, s.best.streak || 0),
        bestQuick: s.best.quick || 0,
        bestStreak: s.best.streak || 0,
        dailyStreak: dailyStreak(),
      };
    },
    _core: CORE,
  };
})(this);
