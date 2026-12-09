/* heartturnglobal.org/fun/#live: Bible trivia played live against friends (accounts/live-games.js).
   Make a game and share its code (or its link, /fun/#live/CODE), or join with one; the host starts; everyone gets
   the same question at once. The page asks the server for the game about once a second. */
(function () {
  'use strict';
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var L = { code: '', t: '', st: null, timer: 0, root: null, back: null };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function call(method, path, body) {
    return fetch(API + path, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    }).then(function (r) {
      return r.json().then(
        function (j) {
          if (!r.ok) throw Object.assign(new Error((j && j.error) || 'Something went wrong.'), { status: r.status });
          return j;
        },
        function () {
          throw new Error('The game server is waking up. Try again in a moment.');
        }
      );
    });
  }
  function saved() {
    try {
      return JSON.parse(sessionStorage.getItem('htg.live') || 'null');
    } catch (e) {
      return null;
    }
  }
  function keep() {
    try {
      sessionStorage.setItem('htg.live', JSON.stringify({ code: L.code, t: L.t }));
    } catch (e) {
      /* fine */
    }
  }
  function myName() {
    try {
      return localStorage.getItem('htg.live.name') || '';
    } catch (e) {
      return '';
    }
  }
  function head(sub) {
    return (
      '<div class="fun-top"><button type="button" class="btn btn-line fun-back" data-lback>← All games</button><h2 class="d-s">Play live</h2>' +
      (sub || '') +
      '</div>'
    );
  }
  function start() {
    var cats = (window.HTG_TRIVIA && window.HTG_TRIVIA.categories) || [];
    L.root.innerHTML =
      head() +
      '<div class="lv-start"><form class="lv-card" data-lmake><h3>Start a game</h3><p class="muted">You’ll get a code to send to friends, family or your small group. Up to 30 can play, anywhere.</p>' +
      '<label class="lv-f">Your name<input class="input" name="name" maxlength="20" required value="' +
      esc(myName()) +
      '" autocomplete="given-name"></label>' +
      '<label class="lv-f">Questions about<select class="input" name="cat"><option value="">Everything</option>' +
      cats
        .map(function (c) {
          return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>';
        })
        .join('') +
      '</select></label><label class="lv-f">How many<select class="input" name="rounds"><option>5</option><option selected>10</option><option>15</option><option>20</option></select></label>' +
      '<button class="btn btn-ink" type="submit">Make the game</button></form>' +
      '<form class="lv-card" data-ljoin><h3>Join a game</h3><p class="muted">Someone sent you a code? Type it here.</p>' +
      '<label class="lv-f">The code<input class="input lv-code" name="code" maxlength="5" required autocapitalize="characters" autocomplete="off" spellcheck="false" value="' +
      esc(L.want || '') +
      '"></label>' +
      '<label class="lv-f">Your name<input class="input" name="name" maxlength="20" required value="' +
      esc(myName()) +
      '" autocomplete="given-name"></label>' +
      '<button class="btn btn-ink" type="submit">Join</button></form></div><p class="notice" id="lvNote" role="status"></p>';
    var f = L.root.querySelector(L.want ? '[data-ljoin] [name=name]' : '[data-lmake] [name=name]');
    if (f) f.focus();
  }
  function poll() {
    clearTimeout(L.timer);
    if (!L.code) return;
    call('GET', '/live/state?code=' + encodeURIComponent(L.code) + '&t=' + encodeURIComponent(L.t)).then(
      function (st) {
        var changed = !L.st || L.st.phase !== st.phase || L.st.i !== st.i;
        L.st = st;
        draw(changed);
        L.timer = setTimeout(poll, st.phase === 'done' ? 4000 : 900);
      },
      function (e) {
        if (e.status === 404) {
          leave();
          L.root.querySelector('#lvNote') || start();
          var n = L.root.querySelector('#lvNote');
          if (n) n.textContent = e.message;
          return;
        }
        L.timer = setTimeout(poll, 2000);
      }
    );
  }
  function board(st, top) {
    return (
      '<ol class="lv-board">' +
      st.players
        .slice(0, top || 30)
        .map(function (p, i) {
          return (
            '<li class="' +
            (p.me ? 'me' : '') +
            '"><span class="lv-rank">' +
            (i + 1) +
            '</span><b>' +
            esc(p.name) +
            (p.host ? ' <small>host</small>' : '') +
            '</b>' +
            (st.phase === 'reveal' && p.last ? '<span class="lv-plus">+' + p.last + '</span>' : '') +
            (p.streak > 1 ? '<span class="lv-streak">' + p.streak + ' in a row</span>' : '') +
            '<span class="lv-score">' +
            p.score.toLocaleString() +
            '</span></li>'
          );
        })
        .join('') +
      '</ol>'
    );
  }
  function draw(changed) {
    var st = L.st;
    if (!st) return;
    var link = location.origin + '/fun/#live/' + st.code;
    if (st.phase === 'lobby') {
      L.root.innerHTML =
        head() +
        '<div class="lv-lobby"><p class="fun-k">The code</p><p class="lv-big" aria-label="The code: ' +
        esc(st.code.split('').join(' ')) +
        '">' +
        esc(st.code) +
        '</p>' +
        '<p>Friends join at <b>heartturnglobal.org/fun</b> with this code, or with the link.</p>' +
        '<div class="lv-row"><button type="button" class="btn btn-line" data-lcopy="' +
        esc(link) +
        '">Copy the link</button>' +
        (navigator.share
          ? '<button type="button" class="btn btn-line" data-lshare="' + esc(link) + '">Send it</button>'
          : '') +
        '</div><h3>' +
        st.players.length +
        ' playing</h3><ul class="lv-names">' +
        st.players
          .map(function (p) {
            return '<li' + (p.me ? ' class="me"' : '') + '>' + esc(p.name) + '</li>';
          })
          .join('') +
        '</ul>' +
        (st.host
          ? '<button type="button" class="btn btn-ink lv-go" data-lstart>Start the game (' +
            st.rounds +
            ' questions)</button>'
          : '<p class="muted">Waiting for the host to start…</p>') +
        '</div><p class="notice" id="lvNote" role="status"></p>';
      return;
    }
    if (st.phase === 'done') {
      var w = st.players[0],
        me = st.players.filter(function (p) {
          return p.me;
        })[0];
      L.root.innerHTML =
        head() +
        '<div class="lv-done"><p class="fun-k">Game over</p><p class="lv-big">' +
        esc(w ? w.name : '') +
        ' wins!</p>' +
        (me
          ? '<p>You came ' + ordinal(st.players.indexOf(me) + 1) + ' with ' + me.score.toLocaleString() + ' points.</p>'
          : '') +
        board(st, 10) +
        '<p class="fun-why">“Study to shew thyself approved unto God.” 2 Timothy 2:15</p>' +
        (st.host
          ? '<button type="button" class="btn btn-ink" data-lagain>Play again with everyone</button>'
          : '<p class="muted">The host can start another game.</p>') +
        ' <button type="button" class="btn btn-line" data-lleave>Leave</button></div>';
      return;
    }
    var q = st.q,
      secs = Math.ceil(st.left / 1000);
    if (!changed && st.phase === 'question') {
      // only the clock and how many have answered change while a question is open
      var c = L.root.querySelector('.lv-clock');
      if (c) {
        c.textContent = secs + 's';
        c.style.setProperty('--p', st.left / 15000);
      }
      var a = L.root.querySelector('.lv-ans');
      if (a) a.textContent = st.answered + ' of ' + st.players.length + ' answered';
      return;
    }
    L.root.innerHTML =
      head(
        '<div class="fun-scores"><p class="fun-sc on"><span>Question ' +
          (st.i + 1) +
          ' of ' +
          st.rounds +
          '</span></p></div>'
      ) +
      '<div class="lv-play"><div class="fun-q">' +
      (st.phase === 'question'
        ? '<p class="lv-clock" style="--p:' + st.left / 15000 + '" aria-hidden="true">' + secs + 's</p>'
        : '') +
      '<h3>' +
      esc(q.q) +
      '</h3><div class="fun-as">' +
      q.a
        .map(function (x, i) {
          var cls =
            st.phase === 'reveal'
              ? i === q.correct
                ? ' ok'
                : i === st.mine
                  ? ' no'
                  : ''
              : i === st.mine
                ? ' picked'
                : '';
          return (
            '<button type="button" class="fun-a' +
            cls +
            '" data-la="' +
            i +
            '"' +
            (st.phase === 'reveal' || st.mine != null ? ' disabled' : '') +
            '>' +
            esc(x) +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      (st.phase === 'reveal'
        ? '<p class="fun-why"><b>' +
          esc(q.a[q.correct]) +
          '.</b> ' +
          esc(q.why) +
          ' <span class="muted">' +
          esc(q.ref) +
          '</span></p>' +
          '<p class="lv-res">' +
          (st.mine === q.correct ? 'Right!' : st.mine == null ? 'Time ran out.' : 'Not this time.') +
          ' Next question in a moment…</p>'
        : '<p class="lv-ans muted" aria-live="polite">' + st.answered + ' of ' + st.players.length + ' answered</p>') +
      '</div><div class="lv-side"><h3>Scores</h3>' +
      board(st, 10) +
      '</div></div>';
    if (st.phase === 'question' && st.mine == null) {
      var b = L.root.querySelector('[data-la]');
      if (b) b.focus();
    }
  }
  function ordinal(n) {
    var s = ['th', 'st', 'nd', 'rd'],
      v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  function leave() {
    clearTimeout(L.timer);
    L.code = L.t = '';
    L.st = null;
    try {
      sessionStorage.removeItem('htg.live');
    } catch (e) {
      /* fine */
    }
    if (/^#live/.test(location.hash)) history.replaceState(null, '', location.pathname);
  }
  function note(t) {
    var n = L.root.querySelector('#lvNote');
    if (n) n.textContent = t;
  }
  function joined(j) {
    L.code = j.code;
    L.t = j.token;
    L.st = j.state;
    keep();
    history.replaceState(null, '', location.pathname + '#live/' + j.code);
    draw(true);
    poll();
  }
  function open(root, back) {
    L.root = root;
    L.back = back;
    var m = /^#live\/([A-Za-z]{5})$/.exec(location.hash),
      s = saved();
    L.want = m ? m[1].toUpperCase() : '';
    if (s && s.code && (!L.want || s.code === L.want)) {
      L.code = s.code;
      L.t = s.t;
      L.root.innerHTML = head() + '<p class="muted">Finding your game…</p>';
      poll();
      return;
    }
    start();
  }
  document.addEventListener('submit', function (e) {
    if (!L.root || !L.root.contains(e.target)) return;
    var f = e.target;
    if (!f.matches('[data-lmake],[data-ljoin]')) return;
    e.preventDefault();
    var name = f.name.value.trim();
    try {
      localStorage.setItem('htg.live.name', name);
    } catch (x) {
      /* fine */
    }
    var btn = f.querySelector('[type=submit]');
    btn.disabled = true;
    (f.matches('[data-lmake]')
      ? call('POST', '/live/create', { name: name, cat: f.cat.value, rounds: +f.rounds.value })
      : call('POST', '/live/join', { name: name, code: f.code.value.trim().toUpperCase() })
    ).then(joined, function (er) {
      btn.disabled = false;
      note(er.message);
    });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button');
    if (!b || !L.root || !L.root.contains(b)) return;
    var d = b.dataset;
    if (d.lback != null || d.lleave != null) {
      leave();
      if (L.back) L.back();
    } else if (d.lstart != null)
      call('POST', '/live/start', { code: L.code, t: L.t }).then(
        function (st) {
          L.st = st;
          draw(true);
        },
        function (er) {
          note(er.message);
        }
      );
    else if (d.lagain != null)
      call('POST', '/live/again', { code: L.code, t: L.t }).then(function (st) {
        L.st = st;
        draw(true);
        poll();
      });
    else if (d.la != null && L.st && L.st.phase === 'question' && L.st.mine == null) {
      L.st.mine = +d.la;
      draw(true);
      call('POST', '/live/answer', { code: L.code, t: L.t, a: +d.la }).then(function (st) {
        var ch = st.phase !== L.st.phase;
        L.st = st;
        if (ch) draw(true);
      });
    } else if (d.lcopy) {
      try {
        navigator.clipboard.writeText(d.lcopy);
        b.textContent = 'Copied';
      } catch (x) {
        /* fine */
      }
    } else if (d.lshare)
      navigator
        .share({ title: 'Play Bible trivia with me', text: 'Join my Bible trivia game, code ' + L.code, url: d.lshare })
        .catch(function () {});
  });
  window.HTGLive = { open: open, leave: leave };
})();
