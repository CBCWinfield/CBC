/* New to the faith, and Invite a friend (window.HTGNewFaith), in God's Word.
   - New to the faith: seven short steps (bible/newfaith-content.js), one idea to a screen, over whatever tab is showing:
     #newfaith (the seven steps), #newfaith/<1-7> (a step), #newfaith/end ("Did you decide to follow Jesus today?").
     Works signed out. Where you are and the steps you've finished are kept in htg.bible.newfaith, so sync carries them
     to your other devices when you're signed in. The answer at the end is never kept or sent anywhere, and nothing about
     it is ever shown to anyone: no badge, no post. Only if you choose, "Let Ruth know" tells the friend who invited you.
   - Invite a friend: your own link (heartturnglobal.org/bible/#invite/<your code>), sent by the share sheet, a text, an
     email or a copy. Opened signed out, it welcomes your friend by your first name with two choices: "I'm new to the
     faith" (the steps) and "I already follow Jesus" (an account and the Community). Joining the Community with it makes
     you brothers and sisters (accounts/community.js: GET /family/invite, POST /family/join { invite }).
   - Cards: "New to the faith? Start here" and "Invite a friend" on Today, a way in at the top of Plans, and a row in
     the Community (bible/family.js asks for the HTML). */
(function () {
  'use strict';
  if (window.HTGNewFaith) return;
  var W = window,
    D = document,
    SITE = 'https://heartturnglobal.org/bible/';
  var C = W.HTG_NEWFAITH || { steps: [], end: {} },
    N = C.steps.length;
  var A = null; // the app (window.HTGBX)
  function api() {
    return A || W.HTGBX || null;
  }
  function server() {
    return String(W.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/+$/, '');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var I = {
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    prev: '<path d="M15 18l-6-6 6-6"/>',
    next: '<path d="M9 18l6-6-6-6"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    share: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    sms: '<path d="M4 5h16v11H9l-5 4z"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6.5L20.5 7"/>',
    people:
      '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>',
    church:
      '<path d="M12 2v4M10 4h4"/><path d="M5 21V11l7-5 7 5v10"/><path d="M3 21h18"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
    heart: '<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/>',
    ask: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.6V14M12 17.2v.1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    pray: '<path d="M12 3c-1 2-3 5-3 9v6l3 3 3-3v-6c0-4-2-7-3-9z"/>',
  };
  function ic(n) {
    return '<svg class="nf-ic" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || '') + '</svg>';
  }
  function toast(t) {
    var a = api();
    if (a && a.toast) a.toast(t);
  }
  function acct() {
    try {
      var a = api() && api().account ? api().account() : null;
      return a && a.token ? a : null;
    } catch (e) {
      return null;
    }
  }
  function call(method, path, body) {
    var a = acct(),
      h = { 'Content-Type': 'application/json' };
    if (a) h.Authorization = 'Bearer ' + a.token;
    var ctl = W.AbortController ? new AbortController() : null,
      stop = setTimeout(function () {
        if (ctl) ctl.abort();
      }, 20e3);
    return fetch(server() + path, {
      method: method,
      headers: h,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: ctl ? ctl.signal : undefined,
    }).then(
      function (r) {
        clearTimeout(stop);
        return r
          .json()
          .catch(function () {
            return {};
          })
          .then(function (j) {
            if (!r.ok) throw { status: r.status, message: j.error || '' };
            return j;
          });
      },
      function () {
        clearTimeout(stop);
        throw { status: 0, down: true };
      }
    );
  }

  /* ---------- what's kept ---------- */
  // htg.bible.newfaith (synced): { v: 1, done: { <step id>: ms }, step: 0-based, screen, at }
  // htg.nf.invite (this device only): { code, first, photo, at } the invite this person came by
  function getP() {
    var p = null;
    try {
      p = JSON.parse(localStorage.getItem('htg.bible.newfaith') || 'null');
    } catch (e) {
      p = null;
    }
    if (!p || typeof p !== 'object') p = {};
    if (!p.done || typeof p.done !== 'object') p.done = {};
    p.v = 1;
    p.step = Math.max(0, Math.min(N - 1, +p.step || 0));
    p.screen = Math.max(0, +p.screen || 0);
    return p;
  }
  function setP(p) {
    p.at = Date.now();
    var a = api();
    if (a && a.store) a.store.set('newfaith', p);
    else
      try {
        localStorage.setItem('htg.bible.newfaith', JSON.stringify(p));
      } catch (e) {
        /* this visit only */
      }
  }
  function doneCount(p) {
    p = p || getP();
    return C.steps.filter(function (s) {
      return p.done[s.id];
    }).length;
  }
  // the step to pick up at: where you were, or the first one not finished
  function nextStep(p) {
    p = p || getP();
    if (p.screen > 0 && !p.done[C.steps[p.step].id]) return p.step;
    for (var i = 0; i < N; i++) if (!p.done[C.steps[i].id]) return i;
    return -1;
  }
  function lget(k) {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null');
    } catch (e) {
      return null;
    }
  }
  function lset(k, v) {
    try {
      if (v == null) localStorage.removeItem(k);
      else localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      /* fine */
    }
  }
  function cleanCode(s) {
    return String(s || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 12);
  }
  function invited() {
    var x = lget('htg.nf.invite');
    return x && x.code && Date.now() - (x.at || 0) < 120 * 864e5 ? x : null;
  }

  /* ---------- the layer ---------- */
  var S = {
    open: false,
    mode: 'home', // home | step | end | landing
    step: 0,
    screen: 0,
    end: 'ask', // ask (the question) | yes | think | ask more (questions)
    land: null, // { code, inviter?, err?, busy }
    pushed: false,
    lastFocus: null,
  };
  var L = null; // the layer's element
  function night() {
    var a = api();
    try {
      if (a && a.night) return !!a.night();
    } catch (e) {
      /* below */
    }
    return D.body.classList.contains('bx-dark');
  }
  function layer() {
    if (L && D.body.contains(L)) return L;
    L = D.createElement('div');
    L.className = 'nf';
    L.id = 'nfLayer';
    L.setAttribute('role', 'dialog');
    L.setAttribute('aria-modal', 'true');
    L.setAttribute('aria-labelledby', 'nfH');
    L.hidden = true;
    D.body.appendChild(L);
    L.addEventListener('click', onClick);
    L.addEventListener('keydown', onKey);
    return L;
  }
  function stepsOf(i) {
    // a step's screens: its cover, its own screens, then think, pray, and read
    var s = C.steps[i];
    return [{ cover: true }].concat(s.screens).concat([{ think: true }, { pray: true }, { read: true }]);
  }
  function paint(focus) {
    var el = layer();
    el.classList.toggle('is-night', night());
    el.setAttribute('data-mode', S.mode);
    var html = '';
    if (S.mode === 'landing') html = landingHtml();
    else if (S.mode === 'home') html = homeHtml();
    else if (S.mode === 'end') html = endHtml();
    else html = stepHtml();
    // a redraw in place (focus === false) keeps still; moving to a new screen fades it in
    el.innerHTML = '<div class="nf-in' + (focus === false ? ' nf-still' : '') + '">' + html + '</div>';
    el.hidden = false;
    D.documentElement.classList.add('nf-on');
    hideChip();
    if (focus !== false) {
      var h = el.querySelector('#nfH');
      if (h) h.focus({ preventScroll: true });
      el.scrollTop = 0;
      var sc = el.querySelector('.nf-body');
      if (sc) sc.scrollTop = 0;
    }
  }
  function top(label, dots) {
    return (
      '<header class="nf-top"><button type="button" class="nf-tbtn nf-home" data-nf="home" aria-label="New to the faith: all steps">' +
      ic('sun') +
      '<span>' +
      esc(label) +
      '</span></button>' +
      (dots || '') +
      '<button type="button" class="nf-tbtn nf-close" data-nf="close" aria-label="Close">' +
      ic('x') +
      '</button></header>'
    );
  }
  function dotsHtml(n, at, label) {
    var d = '';
    for (var i = 0; i < n; i++) d += '<i class="' + (i < at ? 'is-past' : i === at ? 'is-now' : '') + '"></i>';
    return (
      '<div class="nf-dots" role="progressbar" aria-label="' +
      esc(label) +
      '" aria-valuemin="1" aria-valuemax="' +
      n +
      '" aria-valuenow="' +
      (at + 1) +
      '">' +
      d +
      '</div>'
    );
  }
  function verseHtml(v, big) {
    return (
      '<figure class="nf-verse' +
      (big ? ' is-key' : '') +
      '"><blockquote><p>' +
      esc(v[2]) +
      '</p></blockquote><figcaption><button type="button" class="nf-ref" data-nf="read" data-ref="' +
      esc(v[0]) +
      '" title="Read it in the Bible">' +
      esc(v[1]) +
      ' <span>KJV</span></button></figcaption></figure>'
    );
  }
  function paras(p) {
    return (p || [])
      .map(function (x) {
        return '<p>' + esc(x) + '</p>';
      })
      .join('');
  }

  /* the seven steps */
  function homeHtml() {
    var p = getP(),
      n = doneCount(p),
      nx = nextStep(p);
    var list = C.steps
      .map(function (s, i) {
        var done = !!p.done[s.id],
          now = i === nx;
        return (
          '<li><button type="button" class="nf-li' +
          (done ? ' is-done' : '') +
          (now ? ' is-now' : '') +
          '" data-nf="step" data-i="' +
          i +
          '"><span class="nf-li-n" aria-hidden="true">' +
          (done ? ic('check') : i + 1) +
          '</span><span class="nf-li-t"><b>' +
          esc(s.title) +
          '</b><small>' +
          esc(s.sub) +
          '</small></span><span class="vh">' +
          (done ? ' (finished)' : now ? ' (up next)' : '') +
          '</span>' +
          ic('next') +
          '</button></li>'
        );
      })
      .join('');
    var go =
      nx < 0
        ? '<button type="button" class="nf-go" data-nf="end">' + ic('heart') + 'The question at the end</button>'
        : '<button type="button" class="nf-go" data-nf="step" data-i="' +
          nx +
          '">' +
          (n || p.screen ? 'Continue: step ' + (nx + 1) : 'Start step 1') +
          ic('next') +
          '</button>';
    return (
      top('New to the faith') +
      '<div class="nf-body"><div class="nf-col nf-homec"><p class="nf-kick">' +
      ic('sun') +
      'New to the faith? Start here.</p><h2 id="nfH" tabindex="-1">The heart of the Christian faith, in seven short steps</h2>' +
      '<p class="nf-lede">Who God is, what went wrong, who Jesus is and what He did for you, and how to walk with Him. A few minutes each, at your own pace.' +
      (acct() ? '' : ' No account needed.') +
      '</p>' +
      (n ? '<p class="nf-prog"><b>' + n + ' of ' + N + '</b> steps finished</p>' : '') +
      '<ol class="nf-list">' +
      list +
      '</ol><div class="nf-cta">' +
      go +
      '</div><p class="nf-fine">Questions along the way? Ask in the <a href="/study/s/questions-and-answers/">Discussion</a>, or talk with a pastor at a local church.</p></div></div>'
    );
  }
  function stepHtml() {
    var s = C.steps[S.step],
      list = stepsOf(S.step),
      at = Math.min(S.screen, list.length - 1),
      sc = list[at],
      label = 'Step ' + (S.step + 1) + ' of ' + N,
      body = '';
    if (sc.cover)
      body =
        '<div class="nf-cover"><p class="nf-kick">' +
        esc(label) +
        '</p><h2 id="nfH" tabindex="-1">' +
        esc(s.title) +
        '</h2><p class="nf-lede">' +
        esc(s.sub) +
        '</p><p class="nf-min">' +
        ic('sun') +
        'About ' +
        minutes(s) +
        ' minutes</p></div>';
    else if (sc.key)
      body =
        '<p class="nf-kick">Key verse</p><h2 id="nfH" tabindex="-1" class="vh">Key verse: ' +
        esc(s.key[1]) +
        '</h2>' +
        verseHtml(s.key, true) +
        paras(sc.p);
    else if (sc.v)
      body =
        (sc.h
          ? '<h2 id="nfH" tabindex="-1">' + esc(sc.h) + '</h2>'
          : '<h2 id="nfH" tabindex="-1" class="vh">' + esc(sc.v[0][1]) + '</h2>') +
        sc.v
          .map(function (v) {
            return verseHtml(v);
          })
          .join('') +
        paras(sc.p);
    else if (sc.think)
      body =
        '<p class="nf-kick">' +
        ic('ask') +
        'Think about it</p><h2 id="nfH" tabindex="-1" class="nf-q">' +
        esc(s.think) +
        '</h2><p class="nf-soft">There’s no right answer to give, and no one is checking. You might write your thoughts in your Journal, or talk them over with someone you trust.</p>';
    else if (sc.pray)
      body =
        '<p class="nf-kick">' +
        ic('pray') +
        'Pray</p><h2 id="nfH" tabindex="-1">Talk with God</h2><p>' +
        esc(
          s.prayLead ||
            'Prayer is simply talking with God. You don’t need special words, and you can say it your own way. If it helps, you could pray something like this:'
        ) +
        '</p><blockquote class="nf-prayer"><p>' +
        esc(s.pray) +
        '</p></blockquote>' +
        (s.prayAfter ? '<p class="nf-soft">' + esc(s.prayAfter) + '</p>' : '');
    else if (sc.read)
      body =
        '<p class="nf-kick">' +
        ic('book') +
        'Read it in the Bible</p><h2 id="nfH" tabindex="-1">' +
        esc(s.read[1]) +
        '</h2><p>Read today’s passage for yourself, slowly. Then come back here: this step will be waiting.</p>' +
        '<button type="button" class="nf-read" data-nf="read" data-ref="' +
        esc(s.read[0]) +
        '">' +
        ic('book') +
        'Read ' +
        esc(s.read[1]) +
        '</button>' +
        '<div class="nf-keyline"><span>Today’s key verse</span><b>' +
        esc(s.key[1]) +
        '</b></div>';
    else body = (sc.h ? '<h2 id="nfH" tabindex="-1">' + esc(sc.h) + '</h2>' : '') + paras(sc.p);
    // a short aside under a screen, in smaller, quieter type
    if (sc.note) body += '<p class="nf-soft nf-note">' + esc(sc.note) + '</p>';
    var last = at === list.length - 1;
    var nav =
      '<nav class="nf-nav" aria-label="Step ' +
      (S.step + 1) +
      '">' +
      (at > 0
        ? '<button type="button" class="nf-back" data-nf="prev">' + ic('prev') + 'Back</button>'
        : '<button type="button" class="nf-back" data-nf="home">' + ic('prev') + 'All steps</button>') +
      (last
        ? '<button type="button" class="nf-go" data-nf="finish">' +
          ic('check') +
          (S.step === N - 1 ? 'Finish' : 'Done: on to step ' + (S.step + 2)) +
          '</button>'
        : '<button type="button" class="nf-go" data-nf="next">' +
          (at === 0 ? 'Begin' : 'Next') +
          ic('next') +
          '</button>') +
      '</nav>';
    return (
      top('New to the faith', dotsHtml(list.length, at, label + ', screen ' + (at + 1) + ' of ' + list.length)) +
      '<div class="nf-body"><div class="nf-col" data-screen="' +
      at +
      '">' +
      (sc.cover ? '' : '<p class="nf-where">' + esc(label + ' · ' + s.title) + '</p>') +
      body +
      '</div></div>' +
      nav
    );
  }
  function minutes(s) {
    var words = JSON.stringify(s).split(/\s+/).length;
    return Math.max(3, Math.min(5, Math.round(words / 160)));
  }

  /* the end: a gentle question */
  function endHtml() {
    var e = C.end,
      inv = invited(),
      who = inv && inv.first ? inv.first : '',
      body = '';
    if (S.end === 'ask') {
      body =
        '<div class="nf-cover"><p class="nf-kick">' +
        ic('heart') +
        'You’ve walked through all seven steps</p><h2 id="nfH" tabindex="-1">Did you decide to follow Jesus today?</h2>' +
        '<p class="nf-lede">Whatever your answer, you are welcome here. It stays with you: nothing is saved or shown to anyone.</p>' +
        '<div class="nf-choices">' +
        '<button type="button" class="nf-choice" data-nf="ans" data-a="yes">' +
        ic('heart') +
        '<span><b>Yes</b><small>I’ve put my trust in Jesus</small></span></button>' +
        '<button type="button" class="nf-choice" data-nf="ans" data-a="think">' +
        ic('sun') +
        '<span><b>I’m still thinking</b><small>I’m not ready to decide</small></span></button>' +
        '<button type="button" class="nf-choice" data-nf="ans" data-a="more">' +
        ic('ask') +
        '<span><b>I have questions</b><small>I’d like to talk it through</small></span></button>' +
        '</div></div>';
    } else {
      var x = S.end === 'yes' ? e.yes : S.end === 'think' ? e.think : e.ask;
      var acts = [];
      if (S.end === 'yes') {
        acts.push(
          who
            ? ['tell', 'heart', 'Let ' + who + ' know', 'Only if you want to: it goes to ' + who + ' alone.']
            : ['tell', 'heart', 'Tell a friend', 'Share the news with someone who’ll be glad.']
        );
        acts.push(['church', 'church', 'Find a church', 'And talk with the pastor about being baptized.']);
        acts.push(['john', 'book', 'Read the Gospel of John', 'One chapter a day, for 21 days.']);
        acts.push(['community', 'people', 'Join the Community', 'Brothers and sisters to pray and read with.']);
      } else if (S.end === 'think') {
        acts.push([
          'john',
          'book',
          'Read the Gospel of John',
          'One chapter a day, for 21 days: meet Jesus for yourself.',
        ]);
        acts.push(['home', 'sun', 'Go through the steps again', 'Any step, anytime.']);
        acts.push(['ans', 'ask', 'I have questions', 'Questions are welcome.', 'more']);
      } else {
        acts.push([
          'discuss',
          'ask',
          'Ask in the Discussion',
          'Questions and Answers: any question about the Bible or the faith.',
        ]);
        if (who) acts.push(['talk', 'people', 'Ask ' + who, 'Let ' + who + ' know you’d like to talk.']);
        acts.push(['church', 'church', 'Find a church near you', 'A pastor will be glad to talk with you.']);
        acts.push(['john', 'book', 'Read the Gospel of John', 'One chapter a day, for 21 days.']);
      }
      body =
        '<h2 id="nfH" tabindex="-1">' +
        esc(x.h) +
        '</h2>' +
        (x.v || [])
          .map(function (v) {
            return verseHtml(v);
          })
          .join('') +
        paras(x.p) +
        '<ul class="nf-acts">' +
        acts
          .map(function (a) {
            return (
              '<li><button type="button" class="nf-act" data-nf="' +
              a[0] +
              '"' +
              (a[4] ? ' data-a="' + a[4] + '"' : '') +
              '>' +
              ic(a[1]) +
              '<span><b>' +
              esc(a[2]) +
              '</b><small>' +
              esc(a[3]) +
              '</small></span>' +
              ic('next') +
              '</button></li>'
            );
          })
          .join('') +
        '</ul>';
    }
    return (
      top('New to the faith') +
      '<div class="nf-body"><div class="nf-col nf-endc">' +
      body +
      '</div></div>' +
      (S.end === 'ask'
        ? '<nav class="nf-nav"><button type="button" class="nf-back" data-nf="home">' +
          ic('prev') +
          'All steps</button></nav>'
        : '<nav class="nf-nav"><button type="button" class="nf-back" data-nf="end">' +
          ic('prev') +
          'Back</button></nav>')
    );
  }

  /* the invite link: "Ruth invited you" */
  function landingHtml() {
    var l = S.land || {},
      p = l.inviter,
      first = p && p.first ? p.first : '',
      a = acct();
    var face = p
      ? p.photo
        ? '<img src="' +
          esc(server() + '/family/photo?id=' + encodeURIComponent(p.photo)) +
          '" alt="" width="96" height="96">'
        : '<span>' + esc(first.charAt(0).toUpperCase()) + '</span>'
      : ic('heart');
    var head = l.busy
      ? '<h2 id="nfH" tabindex="-1">Welcome</h2><p class="nf-lede">Opening your invite…</p>'
      : '<h2 id="nfH" tabindex="-1">' +
        (first
          ? esc(first) + ' invited you to read the Bible together'
          : 'A friend invited you to read the Bible together') +
        '</h2><p class="nf-lede">God’s Word is a free Bible app: read and hear the whole Bible, follow short plans, and pray and read with brothers and sisters in the Community.</p>';
    var own = l.own
      ? '<p class="nf-note">This is your own invite link. Send it to a friend you’d like to read with.</p><div class="nf-cta"><button type="button" class="nf-go" data-nf="invite">' +
        ic('share') +
        'Invite a friend</button></div>'
      : '';
    return (
      '<header class="nf-top"><span class="nf-brand">' +
      ic('book') +
      'God’s Word</span><button type="button" class="nf-tbtn nf-close" data-nf="close" aria-label="Close">' +
      ic('x') +
      '</button></header><div class="nf-body"><div class="nf-col nf-land"><div class="nf-face' +
      (p && p.photo ? ' has-photo' : '') +
      '" aria-hidden="true">' +
      face +
      '</div>' +
      head +
      (own ||
        '<div class="nf-choices nf-two">' +
          '<button type="button" class="nf-choice is-new" data-nf="new">' +
          ic('sun') +
          '<span><b>I’m new to the faith</b><small>A simple start in seven short steps: who God is, who Jesus is, and what He has done for you. A few minutes at a time, no account needed.</small></span>' +
          ic('next') +
          '</button>' +
          '<button type="button" class="nf-choice" data-nf="follow">' +
          ic('people') +
          '<span><b>I already follow Jesus</b><small>' +
          (a ? 'Join the Community' : 'Create a free account and join the Community') +
          (first ? ' with ' + esc(first) + ': you’ll be brothers and sisters.' : '.') +
          '</small></span>' +
          ic('next') +
          '</button></div>') +
      '<p class="nf-fine"><button type="button" class="nf-link" data-nf="close">Just open the Bible</button></p></div></div>'
    );
  }
  function openLanding(code) {
    code = cleanCode(code);
    S.mode = 'landing';
    S.land = { code: code, busy: !!code };
    showLayer();
    if (!code) return;
    var keep = function (p) {
      lset('htg.nf.invite', { code: code, first: p ? p.first : '', photo: p ? p.photo : '', at: Date.now() });
    };
    call('GET', '/family/invite?code=' + encodeURIComponent(code)).then(
      function (j) {
        if (!S.land || S.land.code !== code) return;
        S.land.busy = false;
        S.land.inviter = j.inviter;
        keep(j.inviter);
        myCode().then(
          function (c) {
            if (c === code && S.land && S.land.code === code) {
              S.land.own = true;
              lset('htg.nf.invite', null);
              if (S.mode === 'landing') paint(false);
            }
          },
          function () {
            /* not known: the two choices stay */
          }
        );
        if (S.mode === 'landing') paint(false);
      },
      function (e) {
        if (!S.land || S.land.code !== code) return;
        S.land.busy = false;
        if (e.status !== 404) keep(null); // the server is away: keep the code for joining later
        if (S.mode === 'landing') paint(false);
      }
    );
  }

  /* ---------- opening, moving, closing ---------- */
  function showLayer() {
    if (!S.open) {
      S.lastFocus = D.activeElement;
      S.open = true;
    }
    paint();
  }
  function address(h, push) {
    var a = api();
    if (a && a.address) a.address(h, push);
    else
      try {
        history[push ? 'pushState' : 'replaceState'](null, '', h);
      } catch (e) {
        /* fine */
      }
  }
  function hashNow() {
    if (S.mode === 'landing') return '#invite' + (S.land && S.land.code ? '/' + S.land.code : '');
    if (S.mode === 'step') return '#newfaith/' + (S.step + 1);
    if (S.mode === 'end') return '#newfaith/end';
    return '#newfaith';
  }
  // open(where): 'home', a step (1-7), or 'end'; from a button in the app (a new step for the Back button)
  function open(where) {
    var was = S.open;
    go(where == null ? null : where);
    if (!was) S.pushed = true;
    address(hashNow(), !was);
  }
  function go(where) {
    var p = getP();
    if (where === 'end') {
      S.mode = 'end';
      S.end = 'ask';
    } else if (where === 'home') S.mode = 'home';
    else if (where == null) {
      // where you left off: the steps, or the step you're in the middle of
      var nx = nextStep(p);
      if (nx >= 0 && p.screen > 0) {
        S.mode = 'step';
        S.step = nx;
        S.screen = p.step === nx ? p.screen : 0;
      } else S.mode = 'home';
    } else {
      var i = Math.max(0, Math.min(N - 1, (+where || 1) - 1));
      S.mode = 'step';
      S.screen = p.step === i && !p.done[C.steps[i].id] ? Math.min(p.screen, stepsOf(i).length - 1) : 0;
      S.step = i;
    }
    showLayer();
  }
  function save() {
    var p = getP();
    p.step = S.step;
    p.screen = S.screen;
    setP(p);
  }
  function move(d) {
    var list = stepsOf(S.step);
    S.screen = Math.max(0, Math.min(list.length - 1, S.screen + d));
    save();
    paint();
  }
  function finish() {
    var p = getP(),
      n = S.step + 1;
    p.done[C.steps[S.step].id] = p.done[C.steps[S.step].id] || Date.now();
    if (S.step < N - 1) {
      p.step = S.step + 1;
      p.screen = 0;
      setP(p);
      S.step++;
      S.screen = 0;
      S.mode = 'step';
      paint();
    } else {
      p.screen = 0;
      setP(p);
      S.mode = 'end';
      S.end = 'ask';
      paint();
    }
    address(hashNow());
    toast(doneCount(p) === N ? 'All seven steps: well done.' : 'Step ' + n + ' done');
  }
  function close(noHash) {
    if (!S.open) return;
    S.open = false;
    if (L) {
      L.hidden = true;
      L.innerHTML = '';
    }
    D.documentElement.classList.remove('nf-on');
    var a = api();
    if (!noHash) {
      if (S.pushed && history.length > 1) {
        S.pushed = false;
        history.back();
      } else if (a && a.openTab) a.openTab((a.view && a.view()) || 'today');
    }
    S.pushed = false;
    if (S.lastFocus && S.lastFocus.focus && D.body.contains(S.lastFocus)) S.lastFocus.focus();
    if (a && a.view && a.view() === 'today') refreshCards();
  }
  // Read it in the Bible: the reader at the passage, and a way back to the step
  function readRef(ref) {
    var a = api(),
      back = S.mode === 'step' ? { step: S.step + 1 } : { end: 1 };
    S.open = false;
    if (L) {
      L.hidden = true;
      L.innerHTML = '';
    }
    D.documentElement.classList.remove('nf-on');
    S.pushed = false;
    if (a && a.open && a.open(ref)) showChip(back);
  }
  var chip = null;
  function showChip(back) {
    hideChip();
    chip = D.createElement('button');
    chip.type = 'button';
    chip.className = 'nf-chip' + (night() ? ' is-night' : '');
    chip.innerHTML =
      ic('prev') + '<span>' + (back.step ? 'Back to step ' + back.step : 'Back to New to the faith') + '</span>';
    chip.addEventListener('click', function () {
      hideChip();
      open(back.step || 'end');
    });
    D.body.appendChild(chip);
  }
  function hideChip() {
    if (chip && chip.parentNode) chip.parentNode.removeChild(chip);
    chip = null;
  }

  /* ---------- the end's next steps ---------- */
  function tellInviter(kind) {
    var inv = invited(),
      who = inv && inv.first ? inv.first : 'my friend';
    var text =
      kind === 'faith'
        ? 'I went through “New to the faith” in God’s Word, and I’ve decided to follow Jesus.'
        : 'I’ve been going through “New to the faith” in God’s Word, and I have some questions. Could we talk?';
    var fallback = function () {
      shareText(text, SITE);
    };
    if (!inv || !acct()) return fallback();
    // signed in, and brothers and sisters with the inviter: a private note to them alone
    call('GET', '/family/me')
      .then(function (j) {
        var by = j.invitedBy;
        var f =
          by ||
          (j.friends || []).filter(function (x) {
            return String(x.name || '').split(' ')[0] === inv.first;
          })[0];
        if (
          !f ||
          !(j.friends || []).some(function (x) {
            return x.id === f.id;
          })
        )
          return fallback();
        // questions: a message to them, where Messages is here (bible/messages.js)
        var M = W.HTGMessages;
        if (kind === 'talk' && M && typeof M.dm === 'function' && j.joined) {
          close(true);
          location.hash = '#community';
          return setTimeout(function () {
            M.dm(f.id);
          }, 300);
        }
        return call('POST', '/family/nudge', { to: f.id, kind: kind }).then(function () {
          toast(
            kind === 'faith'
              ? who + ' will see that you decided to follow Jesus. Only ' + who + '.'
              : who + ' will see that you’d like to talk.'
          );
        });
      })
      .catch(fallback);
  }
  function shareText(text, url) {
    if (navigator.share)
      navigator.share({ text: text, url: url }).catch(function () {
        /* closed */
      });
    else copy(text + ' ' + url, 'Copied. Paste it in a message.');
  }
  function copy(text, done) {
    if (navigator.clipboard && W.isSecureContext)
      navigator.clipboard.writeText(text).then(
        function () {
          toast(done);
        },
        function () {
          toast(text);
        }
      );
    else {
      var t = D.createElement('textarea');
      t.value = text;
      t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;opacity:0;top:0';
      D.body.appendChild(t);
      t.select();
      var ok = false;
      try {
        ok = D.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      D.body.removeChild(t);
      toast(ok ? done : text);
    }
  }
  function startJohn() {
    var a = api();
    close(true);
    if (a && a.startPlan && a.startPlan('jhn21')) {
      toast('The Gospel of John in 21 days is in your plans. Today: John 1.');
      if (a.openTab) a.openTab('today');
    } else if (a && a.open) a.open('JHN 1');
  }
  function toCommunity(path) {
    close(true);
    location.hash = '#community' + (path || '');
  }

  /* ---------- Invite a friend ---------- */
  var codeP = null;
  function myCode() {
    if (!acct()) return Promise.resolve('');
    if (!codeP)
      codeP = call('GET', '/family/me').then(
        function (j) {
          return (j.me && j.me.code) || '';
        },
        function (e) {
          codeP = null;
          throw e;
        }
      );
    return codeP;
  }
  function linkFor(code) {
    return SITE + '#invite' + (code ? '/' + code : '');
  }
  function message(link) {
    return (
      'I’ve been reading the Bible on God’s Word, a free app. Come read with me, and if you’re new to faith, there’s a simple start: ' +
      link
    );
  }
  // invite(): the sheet to send your own link (the device's share sheet, a text, an email, or copy)
  function invite() {
    var a = api();
    if (!a || !a.sheet) return shareText(message(linkFor('')), '');
    var box = a.sheet('Invite a friend', '<div class="nf-inv" id="nfInv"></div>');
    if (!box) return;
    var inv = box.querySelector('#nfInv') || box;
    var draw = function (code, note) {
      var link = linkFor(code),
        text = message(link),
        enc = encodeURIComponent(text);
      inv.innerHTML =
        '<p class="nf-inv-lede">Send a friend your own link. ' +
        (code ? 'When they join, you can read and pray together in the Community. ' : '') +
        'If they’re new to faith, there’s a simple start waiting for them.</p>' +
        '<div class="nf-inv-msg" aria-label="Your message"><p>' +
        esc(text) +
        '</p></div>' +
        (note ? '<p class="nf-inv-note">' + note + '</p>' : '') +
        '<div class="nf-inv-btns">' +
        (navigator.share
          ? '<button type="button" class="bx-btn bx-go" data-nfi="share">' + ic('share') + 'Share…</button>'
          : '') +
        '<a class="bx-btn" data-nfi="sms" href="sms:?&body=' +
        enc +
        '">' +
        ic('sms') +
        'Text</a><a class="bx-btn" data-nfi="email" href="mailto:?subject=' +
        encodeURIComponent('Come read the Bible with me') +
        '&body=' +
        enc +
        '">' +
        ic('mail') +
        'Email</a><button type="button" class="bx-btn" data-nfi="copy">' +
        ic('copy') +
        'Copy link</button></div>' +
        '<label class="nf-inv-lab" for="nfInvLink">Your link</label><input class="bx-field nf-inv-link" id="nfInvLink" readonly value="' +
        esc(link) +
        '">' +
        (code
          ? '<details class="nf-inv-fine"><summary>Make a new link</summary><p>Your old link and code stop working. The brothers and sisters you have stay.</p><button type="button" class="bx-btn" data-nfi="newcode">Make a new link</button></details>'
          : '') +
        '<p class="nf-inv-fine2">Already know someone in the Community? <button type="button" class="nf-link" data-nfi="add">Add a brother/sister</button></p>';
      inv.setAttribute('data-link', link);
      inv.onclick = function (e) {
        var b = e.target.closest('[data-nfi]');
        if (!b) return;
        var k = b.getAttribute('data-nfi');
        if (k === 'share') {
          navigator
            .share({ title: 'Come read the Bible with me', text: message(link).replace(' ' + link, ''), url: link })
            .catch(function () {
              /* closed */
            });
        } else if (k === 'copy') copy(link, 'Link copied. Send it to a friend.');
        else if (k === 'newcode') {
          if (W.confirm && !W.confirm('Make a new invite link? The old one stops working.')) return;
          b.disabled = true;
          call('POST', '/family/code', {}).then(
            function (j) {
              codeP = Promise.resolve(j.me.code);
              draw(j.me.code);
              toast('Your new link is ready');
            },
            function () {
              b.disabled = false;
              toast('That didn’t go through. Try again in a moment.');
            }
          );
        } else if (k === 'signin') {
          if (a.closeSheet) a.closeSheet();
          if (a.signIn) a.signIn({ mode: 'join', ctx: 'community' });
        } else if (k === 'add') {
          if (a.closeSheet) a.closeSheet();
          location.hash = '#community/people';
        }
      };
    };
    if (!acct()) {
      draw(
        '',
        'This link opens God’s Word for anyone. <button type="button" class="nf-link" data-nfi="signin">Sign in</button> to make it your own, so you’re brothers and sisters when your friend joins.'
      );
      return;
    }
    inv.innerHTML = '<p class="nf-inv-lede">Making your link…</p>';
    myCode().then(
      function (c) {
        draw(c);
      },
      function () {
        draw('', 'We couldn’t reach the Community just now, so this link isn’t your own yet. Try again in a moment.');
      }
    );
  }

  /* ---------- cards: Today, Plans, the Community ---------- */
  var cardEls = { main: null, side: null };
  function hidden() {
    return !!lget('htg.nf.hide');
  }
  function startCard(compact) {
    var p = getP(),
      n = doneCount(p),
      nx = nextStep(p),
      going = n > 0 || p.screen > 0;
    if (nx < 0) {
      return (
        '<div class="nf-card is-done' +
        (compact ? ' is-compact' : '') +
        '"><span class="nf-card-ic">' +
        ic('check') +
        '</span><div class="nf-card-t"><p class="nf-card-k">New to the faith</p><h3>All seven steps finished</h3><p>Go back to any step, or share it with a friend who’s exploring.</p></div>' +
        '<div class="nf-card-b"><button type="button" class="bx-btn" data-nf-open="home">See the steps</button></div></div>'
      );
    }
    var dots = '';
    for (var i = 0; i < N; i++)
      dots += '<i class="' + (p.done[C.steps[i].id] ? 'is-past' : i === nx ? 'is-now' : '') + '"></i>';
    return (
      '<div class="nf-card' +
      (compact ? ' is-compact' : '') +
      '"><span class="nf-card-ic">' +
      ic('sun') +
      '</span><div class="nf-card-t"><p class="nf-card-k">' +
      (going ? 'New to the faith · step ' + (nx + 1) + ' of ' + N : 'New to the faith? Start here.') +
      '</p><h3>' +
      esc(going ? C.steps[nx].title : 'The heart of the Christian faith, in seven short steps') +
      '</h3><p>' +
      (going
        ? esc(C.steps[nx].sub)
        : 'Who God is, who Jesus is, what He did for you, and how to walk with Him. A few minutes each' +
          (acct() ? '.' : ', no account needed.')) +
      '</p>' +
      (going ? '<div class="nf-mini" aria-hidden="true">' + dots + '</div>' : '') +
      '</div><div class="nf-card-b"><button type="button" class="bx-btn bx-go" data-nf-open="' +
      (going ? 'resume' : '1') +
      '">' +
      (going ? 'Continue' : 'Start') +
      '</button>' +
      (!compact && !going ? '<button type="button" class="nf-link nf-hide" data-nf-hide>Hide this</button>' : '') +
      '</div></div>'
    );
  }
  function inviteCard() {
    return (
      '<section class="bx-card nf-invcard"><p class="nf-card-k">' +
      ic('people') +
      'Read together</p><h3>Invite a friend</h3><p>Send a friend your own link to read the Bible with you. If they’re new to faith, there’s a simple start.</p>' +
      '<button type="button" class="bx-btn bx-go" data-nf-invite>' +
      ic('share') +
      'Invite a friend</button></section>'
    );
  }
  function todayCard(main, side, app) {
    if (app) A = app;
    cardEls.main = main;
    cardEls.side = side;
    refreshCards();
  }
  function refreshCards() {
    var p = getP(),
      m = cardEls.main,
      s = cardEls.side;
    if (m && D.body.contains(m)) {
      // finished, or hidden by someone who has walked with Jesus a while: not on Today
      var show = !hidden() && nextStep(p) >= 0;
      m.className = show ? 'nf-today' : '';
      m.innerHTML = show ? startCard(false) : '';
    }
    if (s && D.body.contains(s)) s.innerHTML = inviteCard();
  }
  function plansCard(el, app) {
    if (app) A = app;
    if (!el) return;
    el.className = 'nf-plans';
    el.innerHTML = startCard(true);
  }
  // for bible/family.js: a row under the composer, and the People pane's Invite a friend
  function communityRow() {
    return (
      '<div class="nf-crow"><button type="button" class="bx-btn bx-go" data-nf-invite>' +
      ic('share') +
      'Invite a friend</button><button type="button" class="bx-btn" data-fm="pane" data-pane="people">' +
      ic('plus') +
      'Add a brother/sister</button><button type="button" class="nf-link" data-nf-open="resume">' +
      ic('sun') +
      'New to the faith? Start here</button></div>'
    );
  }
  function peopleCard() {
    return (
      '<section class="bx-card nf-invcard is-people"><h3 class="fm-rail-h">Invite a friend</h3><p>Send a friend your own link. When they join, you can read and pray together. If they’re new to faith, there’s a simple start.</p>' +
      '<div class="nf-crow"><button type="button" class="bx-btn bx-go" data-nf-invite>' +
      ic('share') +
      'Invite a friend</button><button type="button" class="nf-link" data-nf-open="home">' +
      ic('sun') +
      'See New to the faith</button></div></section>'
    );
  }
  function joinNote() {
    return (
      '<p class="nf-joinnote"><button type="button" class="nf-link" data-nf-open="resume">' +
      ic('sun') +
      'New to the faith? Start here</button> <span>Seven short steps, no account needed.</span></p>'
    );
  }
  // the invite this person came by (for joining the Community), and done with it
  function pendingInvite() {
    var x = invited();
    return x ? x.code : '';
  }

  /* ---------- events ---------- */
  function onClick(e) {
    var b = e.target.closest('[data-nf]');
    if (!b) {
      if (e.target === L) return;
      return;
    }
    var k = b.getAttribute('data-nf');
    if (k === 'close') return close();
    if (k === 'home') {
      S.mode = 'home';
      paint();
      return address(hashNow());
    }
    if (k === 'step') {
      go(+b.getAttribute('data-i') + 1);
      return address(hashNow());
    }
    if (k === 'next') return move(1);
    if (k === 'prev') return move(-1);
    if (k === 'finish') return finish();
    if (k === 'read') return readRef(b.getAttribute('data-ref'));
    if (k === 'end') {
      S.mode = 'end';
      S.end = 'ask';
      paint();
      return address(hashNow());
    }
    if (k === 'ans') {
      S.end = b.getAttribute('data-a') === 'yes' ? 'yes' : b.getAttribute('data-a') === 'think' ? 'think' : 'more';
      return paint();
    }
    if (k === 'tell') return tellInviter('faith');
    if (k === 'talk') return tellInviter('talk');
    if (k === 'church') return toCommunity('/church');
    if (k === 'community') return toCommunity('');
    if (k === 'john') return startJohn();
    if (k === 'discuss') {
      location.href = '/study/s/questions-and-answers/';
      return;
    }
    if (k === 'invite') {
      close(true);
      address('#community');
      return invite();
    }
    if (k === 'new') {
      S.mode = 'step';
      var p = getP(),
        nx = nextStep(p);
      S.step = nx < 0 ? 0 : nx;
      S.screen = p.step === S.step ? p.screen : 0;
      if (nx < 0) S.mode = 'home';
      paint();
      return address(hashNow(), true);
    }
    if (k === 'follow') {
      var code = S.land && S.land.code,
        a = api();
      close(true);
      location.hash = code ? '#community/add/' + code : '#community';
      if (!acct() && a && a.signIn) a.signIn({ mode: 'join', ctx: 'community' });
      return;
    }
  }
  function onKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      return close();
    }
    if (S.mode === 'step' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) {
      if (e.key === 'ArrowRight' && S.screen < stepsOf(S.step).length - 1) {
        e.preventDefault();
        move(1);
      } else if (e.key === 'ArrowLeft' && S.screen > 0) {
        e.preventDefault();
        move(-1);
      }
    }
    if (e.key === 'Tab' && L) {
      // keep the focus inside
      var f = Array.prototype.slice
        .call(L.querySelectorAll('button, a[href], input, [tabindex="0"]'))
        .filter(function (x) {
          return !x.disabled && x.offsetParent !== null;
        });
      if (!f.length) return;
      if (e.shiftKey && D.activeElement === f[0]) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && D.activeElement === f[f.length - 1]) {
        e.preventDefault();
        f[0].focus();
      }
    }
  }
  // the cards' buttons, wherever they are (Today, Plans, the Community)
  D.addEventListener('click', function (e) {
    var b = e.target.closest('[data-nf-open], [data-nf-invite], [data-nf-hide]');
    if (!b || (L && L.contains(b))) return;
    if (b.hasAttribute('data-nf-invite')) return invite();
    if (b.hasAttribute('data-nf-hide')) {
      lset('htg.nf.hide', 1);
      refreshCards();
      toast('Hidden from Today. It’s always in Plans.');
      return;
    }
    var w = b.getAttribute('data-nf-open');
    open(w === 'resume' ? null : w === 'home' ? 'home' : w === 'end' ? 'end' : +w);
  });
  // the address moved off New to the faith (Back, a link): close it
  function onNav() {
    if (S.open && !/^#(newfaith|invite)\b/.test(location.hash)) close(true);
  }
  W.addEventListener('hashchange', onNav);
  W.addEventListener('popstate', onNav);
  function wire() {
    var a = W.HTGBX;
    if (!a || typeof a.on !== 'function') return setTimeout(wire, 300);
    if (!A) A = a;
    // only a real sign-in or sign-out redraws, and only the screens that show the account (the invite page and
    // the end); a sync that refreshes the same account (after each step is saved) must not redraw the step
    var wasIn = !!acct();
    a.on('account', function () {
      var nowIn = !!acct();
      if (nowIn === wasIn) return;
      wasIn = nowIn;
      codeP = null;
      if (S.open && (S.mode === 'landing' || S.mode === 'end' || S.mode === 'home')) paint(false);
    });
    a.on('tab', function () {
      if (!/^#(newfaith|invite)\b/.test(location.hash)) hideChipLater();
    });
  }
  // the way back stays while you read, and goes once you've moved on to another tab
  var chipT = 0;
  function hideChipLater() {
    var a = api();
    clearTimeout(chipT);
    chipT = setTimeout(function () {
      if (a && a.view && a.view() !== 'bible') hideChip();
    }, 50);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', wire);
  else setTimeout(wire, 0);

  // route(kind, arg, api): the app's address said #newfaith[/<step>|/end] or #invite[/<code>]
  function route(kind, arg, app) {
    if (app) A = app;
    if (A && A.closeSheet) A.closeSheet();
    if (kind === 'invite') {
      if (S.open && S.mode === 'landing' && S.land && S.land.code === cleanCode(arg)) return;
      return openLanding(arg);
    }
    if (arg === 'end') go('end');
    else if (/^\d+$/.test(arg)) go(+arg);
    else if (S.open && S.mode !== 'landing') {
      S.mode = 'home';
      paint();
    } else go('home');
  }

  W.HTGNewFaith = {
    route: route,
    open: open, // open() where you left off, open('home'), open(3), open('end')
    close: close,
    invite: invite,
    todayCard: todayCard,
    plansCard: plansCard,
    communityRow: communityRow,
    peopleCard: peopleCard,
    joinNote: joinNote,
    pendingInvite: pendingInvite,
    clearInvite: function () {
      lset('htg.nf.invite', null);
    },
    progress: function () {
      var p = getP();
      return { done: doneCount(p), of: N, step: p.step + 1, screen: p.screen };
    },
    linkFor: linkFor,
  };
})();
