/* heartturnglobal.org/fun/: games that make learning God's Word fun, for all ages (the grown-up cousin of Heart Turn
   Kids' activities): Quiz Show (a board of categories, points, teams), Verse Scramble, Word Search and Speed Round.
   Questions come from the Bible app's trivia bank (bible/trivia-bank.js, every answer checked against the KJV);
   the verses below are the King James Version (public domain). Nothing is sent anywhere; best scores stay on this
   device. */
(function () {
  'use strict';
  var root = document.getElementById('fun');
  if (!root) return;
  var T = window.HTG_TRIVIA || { categories: [], questions: [] };
  var VERSES = [
    [
      'John 3:16',
      'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
    ],
    ['Psalm 23:1', 'The LORD is my shepherd; I shall not want.'],
    [
      'Proverbs 3:5-6',
      'Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.',
    ],
    ['Philippians 4:13', 'I can do all things through Christ which strengtheneth me.'],
    [
      'Romans 8:28',
      'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.',
    ],
    [
      'Isaiah 40:31',
      'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.',
    ],
    [
      'Joshua 1:9',
      'Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.',
    ],
    [
      'Romans 6:23',
      'For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord.',
    ],
    [
      'Ephesians 2:8-9',
      'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God: Not of works, lest any man should boast.',
    ],
    ['Psalm 119:105', 'Thy word is a lamp unto my feet, and a light unto my path.'],
    [
      'Matthew 6:33',
      'But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.',
    ],
    [
      'John 14:6',
      'Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me.',
    ],
    [
      '1 John 1:9',
      'If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.',
    ],
    [
      'Romans 10:9',
      'That if thou shalt confess with thy mouth the Lord Jesus, and shalt believe in thine heart that God hath raised him from the dead, thou shalt be saved.',
    ],
    ['Hebrews 11:1', 'Now faith is the substance of things hoped for, the evidence of things not seen.'],
    [
      'Galatians 5:22-23',
      'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith, Meekness, temperance: against such there is no law.',
    ],
    [
      '2 Timothy 3:16',
      'All scripture is given by inspiration of God, and is profitable for doctrine, for reproof, for correction, for instruction in righteousness:',
    ],
    ['Psalm 46:1', 'God is our refuge and strength, a very present help in trouble.'],
    [
      'Matthew 28:19',
      'Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost:',
    ],
    ['Genesis 1:1', 'In the beginning God created the heaven and the earth.'],
    ['John 1:1', 'In the beginning was the Word, and the Word was with God, and the Word was God.'],
    [
      'Jeremiah 29:11',
      'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.',
    ],
    ['1 Corinthians 13:13', 'And now abideth faith, hope, charity, these three; but the greatest of these is charity.'],
    [
      'Micah 6:8',
      'He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?',
    ],
    ['Psalm 37:4', 'Delight thyself also in the LORD; and he shall give thee the desires of thine heart.'],
    [
      'Isaiah 53:5',
      'But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed.',
    ],
    ['Matthew 11:28', 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.'],
    [
      'Philippians 4:6',
      'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.',
    ],
    [
      'James 1:5',
      'If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.',
    ],
    [
      'Revelation 22:20',
      'He which testifieth these things saith, Surely I come quickly. Amen. Even so, come, Lord Jesus.',
    ],
    [
      'Acts 1:11',
      'Which also said, Ye men of Galilee, why stand ye gazing up into heaven? this same Jesus, which is taken up from you into heaven, shall so come in like manner as ye have seen him go into heaven.',
    ],
    [
      '1 Thessalonians 4:16',
      'For the Lord himself shall descend from heaven with a shout, with the voice of the archangel, and with the trump of God: and the dead in Christ shall rise first:',
    ],
  ];
  var WORDLISTS = [
    ['The fruit of the Spirit', ['LOVE', 'JOY', 'PEACE', 'GENTLENESS', 'GOODNESS', 'FAITH', 'MEEKNESS', 'TEMPERANCE']],
    [
      'The twelve apostles',
      ['PETER', 'ANDREW', 'JAMES', 'JOHN', 'PHILIP', 'THOMAS', 'MATTHEW', 'SIMON', 'JUDAS', 'BARTHOLOMEW'],
    ],
    ['Books of the Law', ['GENESIS', 'EXODUS', 'LEVITICUS', 'NUMBERS', 'DEUTERONOMY']],
    ['The Gospels and Acts', ['MATTHEW', 'MARK', 'LUKE', 'JOHN', 'ACTS', 'GOSPEL', 'CROSS', 'TOMB']],
    [
      'The armor of God',
      ['TRUTH', 'RIGHTEOUSNESS', 'PEACE', 'FAITH', 'SALVATION', 'SPIRIT', 'PRAYER', 'SHIELD', 'SWORD'],
    ],
    ['Christmas', ['BETHLEHEM', 'MANGER', 'SHEPHERDS', 'ANGELS', 'MARY', 'JOSEPH', 'STAR', 'WISEMEN', 'EMMANUEL']],
    ['Easter', ['CROSS', 'TOMB', 'RISEN', 'STONE', 'GARDEN', 'ANGEL', 'MAGDALENE', 'GLORY', 'LAMB']],
    ['The second coming', ['TRUMPET', 'CLOUDS', 'GLORY', 'KING', 'RETURN', 'WATCH', 'READY', 'HEAVEN', 'ANGELS']],
    ['Prophets', ['ISAIAH', 'JEREMIAH', 'EZEKIEL', 'DANIEL', 'HOSEA', 'JOEL', 'AMOS', 'JONAH', 'MICAH', 'MALACHI']],
  ];
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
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
  function best(k, v) {
    try {
      var b = JSON.parse(localStorage.getItem('htg.fun.best') || '{}');
      if (v != null && (!b[k] || v > b[k])) {
        b[k] = v;
        localStorage.setItem('htg.fun.best', JSON.stringify(b));
      }
      return b[k] || 0;
    } catch (e) {
      return 0;
    }
  }
  function refLabel(r) {
    return String(r || '');
  }
  var say = document.createElement('p');
  say.className = 'vh';
  say.setAttribute('aria-live', 'polite');
  document.body.appendChild(say);
  function announce(t) {
    say.textContent = '';
    setTimeout(function () {
      say.textContent = t;
    }, 30);
  }

  /* ---------- the menu ---------- */
  var GAMES = [
    [
      'live',
      'Play live with friends',
      'Bible trivia against friends, family or your small group, anywhere: the same question for everyone at once, and a leaderboard.',
      '📡',
    ],
    [
      'quiz',
      'Quiz Show',
      'A board of five categories and points from 100 to 500. Play alone, or up to four teams take turns.',
      '🏆',
    ],
    [
      'speed',
      'Speed Round',
      'Ten questions, fifteen seconds each. Answer fast for bonus points and keep your streak alive.',
      '⚡',
    ],
    ['scramble', 'Verse Scramble', 'A verse in pieces: put it back together in order. Easy, medium or hard.', '🧩'],
    [
      'search',
      'Word Search',
      'Find the hidden words of the fruit of the Spirit, the apostles, the prophets and more.',
      '🔎',
    ],
  ];
  function menu() {
    root.innerHTML =
      '<div class="fun-grid">' +
      GAMES.map(function (g) {
        var b = best(g[0]);
        return (
          '<button type="button" class="fun-card" data-game="' +
          g[0] +
          '"><span class="fun-em" aria-hidden="true">' +
          g[3] +
          '</span><b>' +
          esc(g[1]) +
          '</b><span>' +
          esc(g[2]) +
          '</span>' +
          (b ? '<small>Your best: ' + b + '</small>' : '') +
          '<span class="fun-go">Play</span></button>'
        );
      }).join('') +
      '</div><p class="fun-more">Want a new challenge every day? <a href="/bible/#play">The Daily Challenge and memory games are in God’s Word</a>. Teaching children? <a href="https://www.heartturnglobal.org/kids/bible-games-for-kids/">Heart Turn Kids has a game for every Bible story</a>.</p>';
  }
  function head(title, extra) {
    return (
      '<div class="fun-top"><button type="button" class="btn btn-line fun-back" data-back>← All games</button><h2 class="d-s">' +
      esc(title) +
      '</h2>' +
      (extra || '') +
      '</div>'
    );
  }
  function why(q) {
    return (
      '<p class="fun-why"><b>' +
      esc(q.a[q.correct]) +
      '.</b> ' +
      esc(q.why || '') +
      ' <a href="/bible/#/KJV/' +
      esc(String(q.ref).split(' ')[0]) +
      '/' +
      esc(String(q.ref).split(' ')[1].split(':')[0]) +
      '/' +
      esc(String(q.ref).split(':')[1].split('-')[0]) +
      '">' +
      esc(refLabel(q.ref)) +
      '</a></p>'
    );
  }

  /* ---------- Quiz Show ---------- */
  var Q = null;
  function quizNew(teams) {
    var cats = shuffle(
      T.categories.filter(function (c) {
        return (
          T.questions.filter(function (q) {
            return q.cat === c.id;
          }).length >= 5
        );
      })
    ).slice(0, 5);
    var board = cats.map(function (c) {
      var qs = T.questions.filter(function (q) {
          return q.cat === c.id;
        }),
        out = [];
      [1, 1, 2, 2, 3].forEach(function (lv, i) {
        var pool = shuffle(
          qs.filter(function (q) {
            return (q.level || 1) === lv && out.indexOf(q) < 0;
          })
        );
        if (!pool.length)
          pool = shuffle(
            qs.filter(function (q) {
              return out.indexOf(q) < 0;
            })
          );
        out.push(pool[0]);
      });
      return { c: c, qs: out, used: [false, false, false, false, false] };
    });
    var names = [];
    for (var i = 0; i < teams; i++) names.push(teams === 1 ? 'You' : 'Team ' + (i + 1));
    Q = { board: board, teams: names, score: names.map(() => 0), turn: 0, open: null };
    quizDraw();
  }
  function quizDraw() {
    var left = 0;
    Q.board.forEach(function (col) {
      col.used.forEach(function (u) {
        if (!u) left++;
      });
    });
    var scores =
      '<div class="fun-scores">' +
      Q.teams
        .map(function (t, i) {
          return (
            '<p class="fun-sc' +
            (i === Q.turn && Q.teams.length > 1 ? ' on' : '') +
            '"><span>' +
            esc(t) +
            '</span><b>' +
            Q.score[i] +
            '</b></p>'
          );
        })
        .join('') +
      '</div>';
    if (!left) {
      var top = Math.max.apply(null, Q.score),
        win = Q.teams.filter(function (t, i) {
          return Q.score[i] === top;
        });
      if (Q.teams.length === 1) best('quiz', top);
      root.innerHTML =
        head('Quiz Show') +
        scores +
        '<div class="fun-done"><p class="fun-big">' +
        (Q.teams.length === 1 ? top + ' points!' : esc(win.join(' and ')) + (win.length > 1 ? ' tie!' : ' wins!')) +
        '</p><p>“Thy word have I hid in mine heart.” Psalm 119:11</p><button type="button" class="btn btn-ink" data-quiz="' +
        Q.teams.length +
        '">Play again</button></div>';
      announce('Game over. ' + root.querySelector('.fun-big').textContent);
      return;
    }
    if (Q.open) {
      var o = Q.open,
        q = Q.board[o.c].qs[o.r];
      root.innerHTML =
        head('Quiz Show', scores) +
        '<div class="fun-q"><p class="fun-k">' +
        esc(Q.board[o.c].c.name) +
        ' · ' +
        (o.r + 1) * 100 +
        (Q.teams.length > 1 ? ' · ' + esc(Q.teams[Q.turn]) : '') +
        '</p><h3>' +
        esc(q.q) +
        '</h3><div class="fun-as">' +
        q.a
          .map(function (a, i) {
            var cls = o.picked == null ? '' : i === q.correct ? ' ok' : i === o.picked ? ' no' : '';
            return (
              '<button type="button" class="fun-a' +
              cls +
              '" data-qa="' +
              i +
              '"' +
              (o.picked != null ? ' disabled' : '') +
              '>' +
              esc(a) +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        (o.picked != null
          ? why(q) + '<button type="button" class="btn btn-ink" data-qnext>Back to the board</button>'
          : '') +
        '</div>';
      var f = root.querySelector(o.picked != null ? '[data-qnext]' : '[data-qa]');
      if (f) f.focus();
      return;
    }
    root.innerHTML =
      head('Quiz Show', scores) +
      '<div class="fun-board" role="grid" style="--cols:' +
      Q.board.length +
      '">' +
      Q.board
        .map(function (col) {
          return '<div class="fun-cat" role="columnheader">' + esc(col.c.name) + '</div>';
        })
        .join('') +
      [0, 1, 2, 3, 4]
        .map(function (r) {
          return Q.board
            .map(function (col, c) {
              return col.used[r]
                ? '<span class="fun-cell used" aria-label="Played"></span>'
                : '<button type="button" class="fun-cell" data-cell="' +
                    c +
                    ',' +
                    r +
                    '" aria-label="' +
                    esc(col.c.name) +
                    ' for ' +
                    (r + 1) * 100 +
                    '">' +
                    (r + 1) * 100 +
                    '</button>';
            })
            .join('');
        })
        .join('') +
      '</div>';
  }
  function quizStart() {
    root.innerHTML =
      head('Quiz Show') +
      '<div class="fun-pick"><p>How many are playing?</p>' +
      [1, 2, 3, 4]
        .map(function (n) {
          return (
            '<button type="button" class="btn ' +
            (n === 1 ? 'btn-ink' : 'btn-line') +
            '" data-quiz="' +
            n +
            '">' +
            (n === 1 ? 'Just me' : n + ' teams') +
            '</button>'
          );
        })
        .join('') +
      '</div>';
  }

  /* ---------- Speed Round ---------- */
  var S = null;
  function speedNew() {
    S = { qs: shuffle(T.questions).slice(0, 10), i: 0, score: 0, streak: 0, best: 0, t: 15, timer: 0, picked: null };
    speedDraw();
  }
  function speedTick() {
    clearInterval(S.timer);
    S.t = 15;
    S.timer = setInterval(function () {
      S.t--;
      var el = root.querySelector('.fun-time');
      if (el) {
        el.textContent = S.t + 's';
        el.style.setProperty('--p', S.t / 15);
      }
      if (S.t <= 0) {
        clearInterval(S.timer);
        speedPick(-1);
      }
    }, 1000);
  }
  function speedPick(i) {
    if (!S || S.picked != null) return;
    clearInterval(S.timer);
    var q = S.qs[S.i];
    S.picked = i;
    if (i === q.correct) {
      S.streak++;
      S.best = Math.max(S.best, S.streak);
      S.score += 100 + S.t * 10 + (S.streak > 1 ? 25 * (S.streak - 1) : 0);
      announce('Right! ' + S.score + ' points.');
    } else {
      S.streak = 0;
      announce(i < 0 ? 'Time’s up. The answer: ' + q.a[q.correct] : 'Not quite. The answer: ' + q.a[q.correct]);
    }
    speedDraw();
  }
  function speedDraw() {
    if (S.i >= S.qs.length) {
      var b = best('speed');
      best('speed', S.score);
      root.innerHTML =
        head('Speed Round') +
        '<div class="fun-done"><p class="fun-big">' +
        S.score +
        ' points</p><p>Longest streak: ' +
        S.best +
        (S.score > b ? ' · A new best!' : b ? ' · Your best: ' + b : '') +
        '</p><button type="button" class="btn btn-ink" data-game="speed">Play again</button></div>';
      return;
    }
    var q = S.qs[S.i];
    root.innerHTML =
      head(
        'Speed Round',
        '<div class="fun-scores"><p class="fun-sc on"><span>Question ' +
          (S.i + 1) +
          ' of 10</span><b>' +
          S.score +
          '</b></p>' +
          (S.streak > 1 ? '<p class="fun-sc"><span>Streak</span><b>' + S.streak + '🔥</b></p>' : '') +
          '</div>'
      ) +
      '<div class="fun-q"><p class="fun-time" style="--p:' +
      S.t / 15 +
      '" aria-hidden="true">' +
      S.t +
      's</p><h3>' +
      esc(q.q) +
      '</h3><div class="fun-as">' +
      q.a
        .map(function (a, i) {
          var cls = S.picked == null ? '' : i === q.correct ? ' ok' : i === S.picked ? ' no' : '';
          return (
            '<button type="button" class="fun-a' +
            cls +
            '" data-sa="' +
            i +
            '"' +
            (S.picked != null ? ' disabled' : '') +
            '>' +
            esc(a) +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      (S.picked != null ? why(q) + '<button type="button" class="btn btn-ink" data-snext>Next</button>' : '') +
      '</div>';
    if (S.picked == null) speedTick();
    var f = root.querySelector(S.picked != null ? '[data-snext]' : '[data-sa]');
    if (f) f.focus();
  }

  /* ---------- Verse Scramble ---------- */
  var V = null;
  function chunks(words, level) {
    var n = level === 'easy' ? 4 : level === 'medium' ? 2 : 1,
      out = [];
    for (var i = 0; i < words.length; i += n) out.push(words.slice(i, i + n).join(' '));
    return out;
  }
  function scrambleNew(level) {
    var v = VERSES[Math.floor(Math.random() * VERSES.length)],
      words = v[1].split(/\s+/),
      parts = chunks(words, level),
      pool = shuffle(
        parts.map(function (p, i) {
          return { t: p, i: i };
        })
      );
    V = { ref: v[0], parts: parts, pool: pool, got: [], level: level, miss: 0, start: Date.now() };
    scrambleDraw();
  }
  function scrambleDraw() {
    var done = V.got.length === V.parts.length;
    root.innerHTML =
      head(
        'Verse Scramble',
        '<div class="fun-lv" role="group" aria-label="How hard">' +
          ['easy', 'medium', 'hard']
            .map(function (l) {
              return (
                '<button type="button" class="btn btn-line' +
                (V.level === l ? ' on' : '') +
                '" data-level="' +
                l +
                '" aria-pressed="' +
                (V.level === l) +
                '">' +
                l[0].toUpperCase() +
                l.slice(1) +
                '</button>'
              );
            })
            .join('') +
          '</div>'
      ) +
      '<div class="fun-q"><p class="fun-k">' +
      esc(V.ref) +
      ' · KJV</p><p class="fun-built" aria-live="polite">' +
      (V.got.length
        ? V.got
            .map(function (i) {
              return '<span>' + esc(V.parts[i]) + '</span>';
            })
            .join(' ')
        : '<span class="muted">Tap the pieces in order…</span>') +
      '</p>' +
      (done
        ? '<div class="fun-done"><p class="fun-big">You did it!</p><p>' +
          (V.miss ? V.miss + ' wrong tap' + (V.miss === 1 ? '' : 's') : 'Not one wrong tap!') +
          ' · ' +
          Math.round((Date.now() - V.start) / 1000) +
          ' seconds</p><button type="button" class="btn btn-ink" data-level="' +
          V.level +
          '">Another verse</button></div>'
        : '<div class="fun-pool">' +
          V.pool
            .map(function (p, k) {
              return V.got.indexOf(p.i) >= 0
                ? ''
                : '<button type="button" class="fun-pc" data-pc="' + k + '">' + esc(p.t) + '</button>';
            })
            .join('') +
          '</div>') +
      '</div>';
    if (done) {
      best('scramble', (best('scramble') || 0) + 1);
      announce('Verse complete: ' + V.ref);
    }
  }
  function scrambleTap(k, btn) {
    var p = V.pool[k],
      next = V.got.length;
    if (p.i === next || V.parts[p.i] === V.parts[next]) {
      V.got.push(next);
      if (p.i !== next) {
        // the same words twice in a verse: either one counts
        var other = V.pool.filter(function (x) {
          return x.i === next;
        })[0];
        other.i = p.i;
        p.i = next;
      }
      scrambleDraw();
      var f = root.querySelector('[data-pc]');
      if (f) f.focus();
    } else {
      V.miss++;
      btn.classList.add('no');
      announce('Not that one yet.');
      setTimeout(function () {
        btn.classList.remove('no');
      }, 500);
    }
  }

  /* ---------- Word Search ---------- */
  var W = null;
  function searchNew(k) {
    var set = k != null ? WORDLISTS[k] : WORDLISTS[Math.floor(Math.random() * WORDLISTS.length)],
      words = set[1].slice(0, 10),
      size = Math.max(
        11,
        Math.max.apply(
          null,
          words.map((w) => w.length)
        ) + 1
      ),
      g = [],
      dirs = [
        [0, 1],
        [1, 0],
        [1, 1],
        [-1, 1],
      ],
      placed = [];
    for (var r = 0; r < size; r++) g.push(new Array(size).fill(''));
    shuffle(words).forEach(function (w) {
      for (var tries = 0; tries < 200; tries++) {
        var d = dirs[Math.floor(Math.random() * dirs.length)],
          r0 = Math.floor(Math.random() * size),
          c0 = Math.floor(Math.random() * size),
          ok = true,
          cells = [];
        for (var i = 0; i < w.length; i++) {
          var rr = r0 + d[0] * i,
            cc = c0 + d[1] * i;
          if (rr < 0 || cc < 0 || rr >= size || cc >= size || (g[rr][cc] && g[rr][cc] !== w[i])) {
            ok = false;
            break;
          }
          cells.push([rr, cc]);
        }
        if (!ok) continue;
        cells.forEach(function (x, i) {
          g[x[0]][x[1]] = w[i];
        });
        placed.push({ w: w, cells: cells, found: false });
        break;
      }
    });
    var A = 'ABCDEFGHIJKLMNOPRSTUWY';
    for (r = 0; r < size; r++)
      for (var c = 0; c < size; c++) if (!g[r][c]) g[r][c] = A[Math.floor(Math.random() * A.length)];
    W = { name: set[0], g: g, size: size, words: placed, first: null, start: Date.now(), k: WORDLISTS.indexOf(set) };
    searchDraw();
  }
  function searchDraw() {
    var found = {},
      left = W.words.filter(function (x) {
        return !x.found;
      }).length;
    W.words.forEach(function (x) {
      if (x.found)
        x.cells.forEach(function (cl) {
          found[cl[0] + ',' + cl[1]] = 1;
        });
    });
    root.innerHTML =
      head(
        'Word Search',
        '<label class="fun-sel">Words <select data-ws>' +
          WORDLISTS.map(function (s, i) {
            return '<option value="' + i + '"' + (i === W.k ? ' selected' : '') + '>' + esc(s[0]) + '</option>';
          }).join('') +
          '</select></label>'
      ) +
      '<div class="fun-ws"><div class="fun-wg" style="--n:' +
      W.size +
      '" role="grid" aria-label="' +
      esc(W.name) +
      ' word search: tap the first letter of a word, then its last">' +
      W.g
        .map(function (row, r) {
          return row
            .map(function (ch, c) {
              var k = r + ',' + c;
              return (
                '<button type="button" class="fun-l' +
                (found[k] ? ' got' : '') +
                (W.first && W.first[0] === r && W.first[1] === c ? ' first' : '') +
                '" data-l="' +
                k +
                '" aria-label="' +
                ch +
                ', row ' +
                (r + 1) +
                ', column ' +
                (c + 1) +
                '">' +
                ch +
                '</button>'
              );
            })
            .join('');
        })
        .join('') +
      '</div><div class="fun-wl"><p class="fun-k">' +
      esc(W.name) +
      '</p><ul>' +
      W.words
        .map(function (x) {
          return '<li' + (x.found ? ' class="got"' : '') + '>' + esc(x.w) + '</li>';
        })
        .join('') +
      '</ul><p class="muted">Tap a word’s first letter, then its last.</p>' +
      (left
        ? ''
        : '<div class="fun-done"><p class="fun-big">All found!</p><p>' +
          Math.round((Date.now() - W.start) / 1000) +
          ' seconds</p><button type="button" class="btn btn-ink" data-ws-new>Another</button></div>') +
      '</div></div>';
  }
  function searchTap(r, c) {
    if (!W.first) {
      W.first = [r, c];
      searchDraw();
      var b = root.querySelector('[data-l="' + r + ',' + c + '"]');
      if (b) b.focus();
      return;
    }
    var a = W.first;
    W.first = null;
    var hit = W.words.filter(function (x) {
      if (x.found) return false;
      var s = x.cells[0],
        e = x.cells[x.cells.length - 1];
      return (
        (s[0] === a[0] && s[1] === a[1] && e[0] === r && e[1] === c) ||
        (e[0] === a[0] && e[1] === a[1] && s[0] === r && s[1] === c)
      );
    })[0];
    if (hit) {
      hit.found = true;
      announce('Found ' + hit.w);
      if (
        !W.words.filter(function (x) {
          return !x.found;
        }).length
      )
        best('search', (best('search') || 0) + 1);
    }
    searchDraw();
    var b2 = root.querySelector('[data-l="' + r + ',' + c + '"]');
    if (b2) b2.focus();
  }

  /* ---------- taps ---------- */
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var d = b.dataset;
    if (d.back != null) {
      if (S) clearInterval(S.timer);
      S = null;
      menu();
      window.scrollTo(0, root.offsetTop - 90);
    } else if (d.game === 'live' && window.HTGLive) window.HTGLive.open(root, menu);
    else if (d.game === 'quiz') quizStart();
    else if (d.game === 'speed') speedNew();
    else if (d.game === 'scramble') scrambleNew('easy');
    else if (d.game === 'search') searchNew();
    else if (d.quiz) quizNew(+d.quiz);
    else if (d.cell) {
      var p = d.cell.split(',');
      Q.open = { c: +p[0], r: +p[1], picked: null };
      quizDraw();
    } else if (d.qa) {
      var o = Q.open,
        q = Q.board[o.c].qs[o.r];
      o.picked = +d.qa;
      if (o.picked === q.correct) {
        Q.score[Q.turn] += (o.r + 1) * 100;
        announce('Right! ' + (o.r + 1) * 100 + ' points.');
      } else announce('Not quite. The answer: ' + q.a[q.correct]);
      quizDraw();
    } else if (d.qnext != null) {
      Q.board[Q.open.c].used[Q.open.r] = true;
      Q.open = null;
      Q.turn = (Q.turn + 1) % Q.teams.length;
      quizDraw();
    } else if (d.sa) speedPick(+d.sa);
    else if (d.snext != null) {
      S.i++;
      S.picked = null;
      speedDraw();
    } else if (d.level) scrambleNew(d.level);
    else if (d.pc) scrambleTap(+d.pc, b);
    else if (d.l) {
      var x = d.l.split(',');
      searchTap(+x[0], +x[1]);
    } else if (d.wsNew != null) searchNew();
  });
  root.addEventListener('change', function (e) {
    if (e.target.matches('[data-ws]')) searchNew(+e.target.value);
  });
  // a link to a live game (/fun/#live/CODE) opens it
  if (/^#live/.test(location.hash) && window.HTGLive) window.HTGLive.open(root, menu);
  else menu();
})();
