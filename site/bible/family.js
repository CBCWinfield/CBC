/* The Community (window.HTGFamily): one big church family in God's Word, in the Bible app's Community tab (it was
   called Family; #family still opens it).
   - Joining: sign in, then one step: your photo, the name you go by, your church, and "I am 13 or older".
   - The feed: a composer ("Share a verse, a prayer, or what God is showing you") that says where a post goes
     (Everyone, brothers and sisters, or only your church), then posts newest first: a verse as a designed card
     (bible/share.js draws it), a reflection, a prayer request, a Bible Chat study or a plan to join. Amen, Praying
     for prayer requests, comments with one level of replies, Share. "Load more" (and on by itself as you scroll).
   - Profiles: photo (cropped square here, 256 px), name, church, a line about you, recent posts, plans.
   - Churches: a church's page with its own feed only its members read, its members, and "For our church": plans its
     admins give everyone, read together. Ask to join, or come in by the church's invite link.
   - Brothers and sisters (by invite code, or by asking from a profile), and plans read together (who's read today, a
     thread for each day; a public plan has a page anyone can open: heartturnglobal.org/bible/join/<code>/).
   - Safety: report a post, comment or profile, block someone (both ways), admins look after their church.
   On a phone it's one column with a switch at the top (Feed · My church · People · Plans); on a wide screen the
   feed sits between your profile and your church. It talks to the accounts server's /family/ routes
   (accounts/community.js). Without an account, or while the server can't be reached, the tab says so and the rest
   of the Bible app works as ever. */
(function () {
  'use strict';
  if (window.HTGFamily) return;
  var W = window,
    D = document,
    SITE = 'https://heartturnglobal.org/bible/';
  function server() {
    return String(W.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/+$/, '');
  }
  var A = null, // the app (window.HTGBX)
    EL = null; // the Community tab's box

  /* ---------- small helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(s, r) {
    return (r || EL).querySelector(s);
  }
  // Bible references in what people write ("John 3:16", "1 Cor 13:4-7") become buttons that open the verse in the
  // Bible (in the main view, also from the Community window). The words are escaped first; only a reference the app
  // itself can read becomes a button.
  var REF_RE =
    /\b((?:[1-3] ?)?[A-Z][a-z]{1,15}\.?(?: of [A-Z][a-z]+| [A-Z][a-z]+)?) (\d{1,3}):(\d{1,3})(?:[-\u2013](\d{1,3}))?\b/g;
  function refOk(ref) {
    try {
      return !!(A && A.parseRef && A.parseRef(ref));
    } catch (e) {
      return false;
    }
  }
  function withRefs(t) {
    return esc(t).replace(REF_RE, function (m) {
      return refOk(m)
        ? '<button type="button" class="fm-ref" data-fm="read" data-ref="' + m + '">' + m + '</button>'
        : m;
    });
  }
  function $$(s, r) {
    return Array.prototype.slice.call((r || EL).querySelectorAll(s));
  }
  // the app's icons, and a few of the Community's own
  var MY = {
    globe:
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    church:
      '<path d="M12 2v4M10 4h4"/><path d="M5 21V11l7-5 7 5v10"/><path d="M3 21h18"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
    camera:
      '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    block: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    link: '<path d="M10 13.5a4.5 4.5 0 0 0 6.4.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10.5a4.5 4.5 0 0 0-6.4-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',
  };
  function ic(name) {
    if (MY[name]) return '<svg class="bx-ic" viewBox="0 0 24 24" aria-hidden="true">' + MY[name] + '</svg>';
    return A && A.icons && A.icons.I[name] ? A.icons.ic(A.icons.I[name]) : '';
  }
  function toast(t) {
    if (A && A.toast) A.toast(t);
  }
  // Invite a friend and New to the faith (bible/newfaith.js): its HTML, where it has some
  function nf(fn, x) {
    var N = W.HTGNewFaith;
    try {
      return N && typeof N[fn] === 'function' ? N[fn](x) || '' : '';
    } catch (e) {
      return '';
    }
  }
  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  // this device's own notes (not synced: htg.family.*, not htg.bible.*)
  function local(k, v) {
    try {
      if (arguments.length > 1) localStorage.setItem('htg.family.' + k, JSON.stringify(v));
      else return JSON.parse(localStorage.getItem('htg.family.' + k) || 'null');
    } catch (e) {
      return null;
    }
  }
  function acct() {
    try {
      var a = A && A.account ? A.account() : null;
      return a && a.token ? a : null;
    } catch (e) {
      return null;
    }
  }
  function first(name) {
    return String(name || '').split(' ')[0];
  }
  function initials(name) {
    var p = String(name || '?')
      .trim()
      .split(/\s+/);
    return ((p[0] || '?').charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase();
  }
  function hue(id) {
    var h = 0;
    for (var i = 0; i < String(id).length; i++) h = (h * 31 + String(id).charCodeAt(i)) % 360;
    return h;
  }
  function photoUrl(id) {
    return id ? server() + '/family/photo?id=' + encodeURIComponent(id) : '';
  }
  // a person's (or a church's) picture: their photo, or their initials on a color of their own
  function av(x, size, square) {
    x = x || {};
    var cls = 'fm-av' + (square ? ' is-sq' : '') + ' s' + (size || 40);
    var inner = x.photo
      ? '<img src="' + esc(photoUrl(x.photo)) + '" alt="" loading="lazy" decoding="async" width="256" height="256">'
      : esc(initials(x.name));
    return (
      '<span class="' +
      cls +
      '" style="--fm-h:' +
      hue(x.id || x.name || '') +
      '" aria-hidden="true">' +
      inner +
      '</span>'
    );
  }
  function ago(ms) {
    var s = (Date.now() - ms) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min';
    if (s < 86400) return Math.floor(s / 3600) + ' h';
    if (s < 7 * 86400) return Math.floor(s / 86400) === 1 ? 'yesterday' : Math.floor(s / 86400) + ' days';
    return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  function when(ms) {
    return (
      '<time datetime="' +
      new Date(ms).toISOString() +
      '" title="' +
      esc(new Date(ms).toLocaleString()) +
      '">' +
      esc(ago(ms)) +
      '</time>'
    );
  }
  function dayLabel(s) {
    if (!s) return '';
    var d = new Date(s + 'T12:00:00');
    if (s === todayKey()) return 'today';
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }
  // "You and Ben said Amen", "Anna, Ben and 2 more are praying": who, never a count to race
  function names(x, kind) {
    if (!x) return '';
    var n = (x.mine ? ['you'] : []).concat(x.names || []);
    if (!n.length) return '';
    if (x.more) n.push(x.more + ' more');
    var list = n.length === 1 ? n[0] : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
    list = list.charAt(0).toUpperCase() + list.slice(1);
    if (kind === 'amen') return list + ' said Amen';
    return list + (n.length === 1 && !x.mine ? ' is praying' : ' are praying');
  }
  function plural(n, one, many) {
    return n + ' ' + (n === 1 ? one : many);
  }
  function churchLine(c) {
    if (!c) return '';
    return c.name + (c.city ? ', ' + c.city : '');
  }

  /* ---------- talking to the server ---------- */
  function call(method, path, body) {
    var a = acct(),
      h = { 'Content-Type': 'application/json' };
    if (a) h.Authorization = 'Bearer ' + a.token;
    var ctl = W.AbortController ? new AbortController() : null,
      stop = setTimeout(function () {
        if (ctl) ctl.abort();
      }, 25e3);
    return fetch(server() + path, {
      method: method,
      headers: h,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl ? ctl.signal : undefined,
      cache: 'no-store',
    })
      .then(
        function (r) {
          return r
            .json()
            .catch(function () {
              return null;
            })
            .then(function (j) {
              // no answer in JSON (a page from a host that's asleep or suspended) counts as the server being away
              if (!j) throw Object.assign(new Error('away'), { down: true, status: r.status });
              if (!r.ok)
                throw Object.assign(new Error(j.error || 'Something went wrong. Try again.'), {
                  status: r.status,
                  down: r.status >= 500,
                });
              return j;
            });
        },
        function () {
          throw Object.assign(new Error('offline'), { down: true });
        }
      )
      .finally(function () {
        clearTimeout(stop);
      });
  }
  var AWAY = 'We can’t reach the community right now. Try again in a moment.';
  function oops(e) {
    toast(e && e.down ? AWAY : (e && e.message) || 'Something went wrong. Try again.');
    if (e && e.status === 401) signedOut();
  }

  /* ---------- what is known ---------- */
  var S = {
    phase: 'out', // out | connecting | down | ready
    visible: false,
    joined: false,
    view: 'pane', // pane | person | edit | church | newchurch | group
    pane: 'feed', // feed | church | people | plans
    me: null,
    profile: null,
    friends: [],
    asks: [],
    blocked: [],
    nudges: [],
    invites: [],
    groups: [],
    churches: [],
    pending: [],
    assigned: [],
    suggest: [],
    admin: false,
    reports: null,
    fresh: 0, // newer posts waiting at the top of the feed
    open: {}, // post id → all its comments are showing
    cbox: {}, // post id → its comment box is open
    reply: {}, // post id → the comment being answered
    nudged: {},
    add: null, // { code, person?, err? } someone's invite link
    g: null, // { code, data?, day, err? } a plan read together, open
    person: null, // { id, data?, err? } a profile, open
    churchId: '', // the church page that's open (or the one My church shows)
    invite: null, // { code, err? } a church's invite link
    pick: '', // the plan chosen in "Start a plan together"
    draft: { kind: 'reflection', text: '', verse: null, style: 'night', study: '', aud: 'all' },
    studies: null,
    find: { q: '', list: null }, // finding a church
    loadedAt: 0,
    retry: 0,
    msg: '',
  };
  var F = {}, // feeds: 'all' | 'c:<church id>' | 'u:<person id>' → { posts, more, loaded, busy, err }
    CH = {}; // church id → { data, err, tab }
  var retryT = null,
    pollT = null;
  function signedOut(msg) {
    S.phase = 'out';
    S.msg = msg || '';
    S.joined = false;
    draw();
  }
  function applyMe(j) {
    S.me = j.me;
    S.joined = !!j.joined;
    S.profile = j.profile || null;
    S.friends = j.friends || [];
    S.asks = j.asks || [];
    S.blocked = j.blocked || [];
    S.nudges = j.nudges || [];
    S.invites = j.invites || [];
    S.groups = j.groups || [];
    S.churches = j.churches || [];
    S.pending = j.pending || [];
    S.assigned = j.assigned || [];
    S.suggest = j.suggest || [];
    S.admin = !!j.admin;
    S.msgs = j.msgs ? j.msgs.unread || 0 : 0;
    if (msgs()) msgs().unread(S.msgs);
    S.meAt = Date.now();
    if (S.churchId && S.view !== 'church' && !mine(S.churchId)) S.churchId = '';
    if (!S.churchId && S.churches[0]) S.churchId = primary();
    if (S.view === 'church' && !S.invite && mine(S.churchId)) {
      S.view = 'pane'; // your own church opens in My church
      S.pane = 'church';
    }
  }
  function mine(cid) {
    return S.churches.filter(function (c) {
      return c.id === cid;
    })[0];
  }
  // the church people see first: the one on their profile if they belong to it, else their first
  function primary() {
    var p = S.profile && S.profile.shown;
    if (p && p.id && mine(p.id)) return p.id;
    return S.churches[0] ? S.churches[0].id : '';
  }
  function meFace() {
    var p = S.profile || {};
    return {
      id: S.me ? S.me.id : '',
      name: p.name || (S.me && S.me.name) || '',
      photo: p.photo || '',
      church: p.shown,
    };
  }
  // Load everything (or quietly refresh it); while the server is away, try again: 4 s, 8 s, 15 s, 30 s, then each minute.
  function load(quiet) {
    clearTimeout(retryT);
    if (!acct()) {
      signedOut();
      return Promise.resolve();
    }
    if (!quiet || S.phase !== 'ready') {
      S.phase = 'connecting';
      draw();
    }
    return call('GET', '/family/me?today=' + todayKey())
      .then(function (j) {
        applyMe(j);
        return S.joined ? feedGet('all') : null;
      })
      .then(
        function () {
          S.retry = 0;
          S.fresh = 0;
          S.loadedAt = Date.now();
          S.phase = 'ready';
          local('on', 1);
          draw();
          if (!S.joined) return;
          if (S.admin) loadReports();
          if (S.add && !S.add.person) lookupAdd();
          if (S.g) loadGroup();
          if (S.view === 'person' && S.person) loadPerson();
          if (S.invite) loadInvite();
          else if ((S.view === 'church' || S.pane === 'church') && S.churchId) loadChurch(S.churchId);
          report();
          seen();
          poll();
          takeAssigned();
        },
        function (e) {
          if (e.status === 401) return signedOut('Your sign-in has expired. Please sign in again.');
          S.phase = 'down';
          S.msg = e.down ? '' : e.message;
          draw();
          var wait = [4, 8, 15, 30][S.retry] || 60;
          S.retry++;
          if (S.visible) retryT = setTimeout(load, wait * 1e3);
        }
      );
  }
  function feedKeyQ(key) {
    if (key === 'all') return '';
    return (key.charAt(0) === 'c' ? 'church=' : 'by=') + encodeURIComponent(key.slice(2));
  }
  function feedGet(key, older) {
    var f = F[key] || (F[key] = { posts: [], more: false, loaded: false });
    var q = feedKeyQ(key);
    if (older && f.posts.length) q += (q ? '&' : '') + 'before=' + f.posts[f.posts.length - 1].at;
    f.busy = true;
    return call('GET', '/family/wall' + (q ? '?' + q : '')).then(
      function (j) {
        f.posts = older ? f.posts.concat(j.posts || []) : j.posts || [];
        f.more = !!j.more;
        f.loaded = true;
        f.busy = false;
        f.err = '';
        return f;
      },
      function (e) {
        f.busy = false;
        f.err = e.down ? AWAY : e.message;
        throw e;
      }
    );
  }
  // every minute and a half while the tab is open: new posts wait under a button, so nothing jumps while reading
  function poll() {
    clearTimeout(pollT);
    pollT = setTimeout(function () {
      if (!S.visible || S.phase !== 'ready' || !S.joined || D.hidden) return poll();
      call('GET', '/family/wall').then(
        function (j) {
          var f = F.all,
            top = f && f.posts[0] ? f.posts[0].at : 0;
          var n = (j.posts || []).filter(function (p) {
            return p.at > top && !p.by.me;
          }).length;
          if (n !== S.fresh) {
            S.fresh = n;
            part('fmFresh', freshHtml());
            if (EL) EL.dispatchEvent(new CustomEvent('fm:fresh', { bubbles: true, detail: { n: n } }));
          }
          poll();
        },
        function () {
          poll();
        }
      );
    }, 90e3);
  }
  function seen() {
    if (
      S.nudges.some(function (n) {
        return !n.seen;
      })
    )
      call('POST', '/family/seen', {}).catch(function () {});
  }
  // a church's plans for its members: start them here (in Plans, from the day the church chose) and read together
  function takeAssigned() {
    if (!A || !A.startPlan) return;
    S.assigned.forEach(function (g) {
      call('POST', '/family/group/join', { code: g.code, today: todayKey() }).then(
        function () {
          var ok = A.startPlan(g.planId, g.def, g.start);
          toast(
            (g.church ? g.church.name : 'Your church') +
              ' added “' +
              g.name +
              '” to your Plans' +
              (ok ? '' : '. It will be there once the app has it.')
          );
          S.meAt = 0;
          ensureMe().then(function () {
            if (S.phase === 'ready') drawRails();
          });
        },
        function () {}
      );
    });
    S.assigned = [];
  }

  /* ---------- quietly, from anywhere in the app: progress in plans read together, and the shared streak ---------- */
  function ensureMe() {
    if (S.meAt && Date.now() - S.meAt < 10 * 60e3) return Promise.resolve();
    return call('GET', '/family/me?today=' + todayKey()).then(applyMe);
  }
  function report(id, day) {
    if (!acct() || !A) return;
    var sent = local('sent') || {},
      t = todayKey(),
      plans = A.plans ? A.plans() : [];
    S.groups.forEach(function (g) {
      var p = plans.filter(function (x) {
        return x.id === g.planId;
      })[0];
      var done = id != null ? id === g.planId : p && p.kind === 'reading' && p.done;
      var k = g.code + '|' + t;
      if (!done || sent[k]) return;
      call('POST', '/family/group/progress', { code: g.code, day: day != null ? day : p ? p.day : 0, today: t }).then(
        function () {
          sent[k] = 1;
          Object.keys(sent).forEach(function (x) {
            if (x.slice(-10) < t) delete sent[x];
          });
          local('sent', sent);
        },
        function () {}
      );
    });
    pushStats();
  }
  function pushStats() {
    if (!S.me || !S.me.share || !A) return;
    var st = A.streak ? A.streak() : { cur: 0, today: false },
      stats = {
        streak: st.cur,
        today: !!st.today,
        day: todayKey(),
        plans: (A.plans ? A.plans() : []).slice(0, 3).map(function (p) {
          return p.name;
        }),
      },
      was = local('stats') || {};
    var s = JSON.stringify(stats);
    if (was.s === s && Date.now() - was.at < 6 * 3600e3) return;
    call('PUT', '/family/me', { stats: stats }).then(
      function () {
        local('stats', { s: s, at: Date.now() });
      },
      function () {}
    );
  }
  function onActivity(x) {
    if (!acct() || !local('on')) return;
    ensureMe().then(
      function () {
        if (x && x.kind === 'plan' && x.detail) report(x.detail.id, x.detail.day);
        else pushStats();
      },
      function () {}
    );
  }

  /* ---------- drawing ---------- */
  function part(id, html) {
    var n = D.getElementById(id);
    if (n) n.innerHTML = html;
  }
  function draw() {
    if (!EL) return;
    var body,
      full = S.phase === 'ready' && S.joined;
    if (S.g && !full) body = '<div class="fm-solo">' + groupHtml() + '</div>';
    else if (S.phase === 'out') body = joinHtml();
    else if (S.phase === 'connecting') body = waitHtml();
    else if (S.phase === 'down') body = downHtml();
    else if (!S.joined) body = joinHtml();
    else body = shellHtml();
    if (!$('.fm'))
      EL.innerHTML =
        '<div class="fm"><p class="vh" id="fmNet" role="status" aria-live="polite"></p><div id="fmBody"></div></div>';
    var say = S.g ? '' : S.phase === 'connecting' ? 'Connecting…' : S.phase === 'down' ? AWAY : '';
    if ($('#fmNet').textContent !== say) $('#fmNet').textContent = say;
    $('#fmBody').innerHTML = body;
    after();
  }
  function after() {
    var g = $('.fm-grid'),
      inMsgs = S.view === 'pane' && S.pane === 'messages' && !!msgs();
    if (g) g.classList.toggle('is-msgs', inMsgs);
    if (inMsgs && $('#fmMsgs'))
      msgs().mount($('#fmMsgs'), {
        open: S.msgConv || '',
        route: function (h, push) {
          S.msgConv = h.split('/')[2] || '';
          addr(h, push);
        },
        unread: function (n) {
          if (S.msgs === n) return;
          S.msgs = n;
          part('fmSeg', segHtml());
          if ($('#fmLeft')) part('fmLeft', leftHtml());
        },
        person: function (id) {
          openPerson(id, true);
        },
        blocked: function () {
          F = {};
          load(true);
        },
      });
    else if (msgs()) msgs().hide();
    var now = paneNow();
    $$('.fm-nav [data-pane]').forEach(function (x) {
      x.setAttribute('aria-pressed', String(x.getAttribute('data-pane') === now));
    });
    paintCards();
    watchMore();
    focusPost();
  }
  function focusPost() {
    if (!S.focusPost) return;
    var el = D.getElementById('fmP-' + S.focusPost);
    if (!el) return;
    var post = el.closest('.fm-post') || el;
    S.focusPost = '';
    post.classList.add('fm-flash');
    setTimeout(function () {
      post.scrollIntoView({ block: 'center' });
    }, 30);
    setTimeout(function () {
      post.classList.remove('fm-flash');
    }, 2600);
  }
  function drawMain(focusSel) {
    if (!$('#fmMain')) return draw();
    part('fmMain', mainHtml());
    part('fmSeg', segHtml());
    after();
    if (focusSel) {
      var f = $(focusSel);
      if (f) f.focus();
    }
  }
  function drawRails() {
    if (!$('#fmMain')) return;
    part('fmLeft', leftHtml());
    part('fmRight', rightHtml());
    part('fmSeg', segHtml());
  }
  function toMainTop() {
    var m = $('#fmMain') || EL;
    var box = S.pip && EL.closest ? EL.closest('[data-fm-scroll]') : null;
    if (box) {
      var y = m.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 8;
      if (box.scrollTop > y) box.scrollTop = Math.max(0, y);
      return;
    }
    var top = m.getBoundingClientRect().top + W.scrollY - 120;
    if (W.scrollY > top) W.scrollTo(0, Math.max(0, top));
  }

  /* signed out, or signed in and not in the Community yet: the join flow */
  function joinHtml() {
    var signed = !!acct(),
      p = S.profile || {},
      nm = p.name || (S.me && S.me.name) || (acct() && acct().name) || '';
    var pending = S.add
      ? '<p class="fm-note">' +
        ic('people') +
        '<span>Someone sent you their invite. Join, and you can read and pray together.</span></p>'
      : S.invite
        ? '<p class="fm-note">' +
          ic('church') +
          '<span>You have an invite to a church’s page. Join to see it.</span></p>'
        : S.draft.verse
          ? '<p class="fm-note">' + ic('people') + '<span>Join to post ' + esc(S.draft.verse.ref) + '.</span></p>'
          : '';
    var faces = ['Grace', 'Daniel', 'Ruth', 'Samuel', 'Esther']
      .map(function (n) {
        return av({ id: n + '7', name: n + ' ' + n.charAt(1) }, 44);
      })
      .join('');
    var top =
      '<div class="fm-join-hero"><div class="fm-join-faces" aria-hidden="true">' +
      faces +
      '</div><p class="fm-kick">' +
      ic('people') +
      'The Community</p><h2 id="fmJoinH">Join the Community</h2>' +
      '<p class="fm-join-lede">One big church family in God’s Word: share a verse or a prayer request, find your church, and read plans together.</p></div>';
    var body;
    if (!signed) {
      body =
        '<ul class="fm-points">' +
        '<li>' +
        ic('heart') +
        '<span><b>A feed that builds up.</b> Verses as beautiful cards, prayer requests, what God is showing you. Say Amen, and pray for each other.</span></li>' +
        '<li>' +
        ic('church') +
        '<span><b>Your church, together.</b> Your church’s own page and private feed, and the plans your church reads together.</span></li>' +
        '<li>' +
        ic('plan') +
        '<span><b>Brothers and sisters.</b> Read a plan with friends, see who’s read today, and keep each other going.</span></li>' +
        '</ul>' +
        (S.msg ? '<p class="fm-note fm-warn">' + esc(S.msg) + '</p>' : '') +
        '<div class="fm-crow"><button type="button" class="bx-btn bx-go fm-big-btn" data-fm="signin" data-mode="join">' +
        ic('people') +
        'Create a free account</button><button type="button" class="bx-btn fm-quiet" data-fm="signin">I have an account: sign in</button></div>' +
        '<p class="fm-small">Free. Making an account takes a minute; the Bible, your plans and your journal all work without one.</p>' +
        nf('joinNote');
    } else {
      var me = { id: S.me ? S.me.id : '', name: nm, photo: p.photo };
      body =
        '<form class="fm-joinf" data-fm-form="join" novalidate>' +
        '<div class="fm-joinf-me"><div class="fm-photo-pick">' +
        av(me, 88) +
        '<label class="fm-photo-btn" title="Add a photo">' +
        ic('camera') +
        '<span class="vh">Add a photo</span><input type="file" accept="image/jpeg,image/png,image/webp,image/*" data-fm="photo-file"></label></div>' +
        '<div class="fm-joinf-f"><label class="fm-lab" for="fmJName">Your name</label><input class="bx-field" id="fmJName" name="name" maxlength="60" autocomplete="name" value="' +
        esc(nm) +
        '" required><p class="fm-small">The name your church family knows you by.</p></div></div>' +
        churchPickHtml('j') +
        '<label class="fm-check fm-age"><input type="checkbox" name="age13" required><span><b>I’m 13 or older and agree to the <a href="/sharing-terms/#community-rules" target="_blank" rel="noopener">Community rules</a>.</b> The Community is for teens and adults. (We never show anyone’s age.)</span></label>' +
        '<div class="fm-crow"><button type="submit" class="bx-btn bx-go fm-big-btn">' +
        ic('people') +
        'Join the Community</button></div>' +
        '<p class="fm-small">' +
        ic('lock') +
        'Your email address is never shown. Be kind: posts can be reported, and people can be blocked.</p></form>';
    }
    return (
      '<section class="bx-card fm-welcome fm-join" aria-labelledby="fmJoinH">' + pending + top + body + '</section>'
    );
  }
  // choosing a church: one on the platform (search), or typed as a name and a town
  function churchPickHtml(k) {
    var pr = S.profile || {},
      ch = pr.church || null,
      typed = ch && !ch.id ? ch : null;
    var chosen =
      ch && ch.id
        ? '<div class="fm-chosen" data-id="' +
          esc(ch.id) +
          '">' +
          av({ id: ch.id, name: ch.name }, 36, true) +
          '<span><b>' +
          esc(ch.name) +
          '</b><small>' +
          esc(ch.city || '') +
          '</small></span><button type="button" class="fm-tiny" data-fm="church-unpick">Change</button></div>'
        : '';
    return (
      '<fieldset class="fm-chpick" data-k="' +
      k +
      '"><legend class="fm-lab">Your church <span class="fm-opt">(if you like)</span></legend>' +
      '<input type="hidden" name="churchId" value="' +
      esc(ch && ch.id ? ch.id : '') +
      '">' +
      '<div class="fm-chpick-chosen">' +
      chosen +
      '</div>' +
      '<div class="fm-chpick-find"' +
      (chosen ? ' hidden' : '') +
      '><div class="fm-search">' +
      ic('search') +
      '<label class="vh" for="fmChQ' +
      k +
      '">Church name</label><input class="bx-field" id="fmChQ' +
      k +
      // one box: it searches the churches already here, and whatever is typed is used when nothing is picked
      '" data-fm="church-q" name="churchName" maxlength="100" autocomplete="off" placeholder="Church name" value="' +
      esc(typed ? typed.name : '') +
      '"></div>' +
      '<ul class="fm-chres" id="fmChRes' +
      k +
      '" aria-live="polite"></ul>' +
      '<label class="vh" for="fmChC' +
      k +
      '">Town or city</label><input class="bx-field fm-chcity" id="fmChC' +
      k +
      '" name="churchCity" maxlength="80" placeholder="Town, State (if you like)" value="' +
      esc(typed ? typed.city : '') +
      '"><p class="fm-small">Pick it if it shows up; if it doesn’t, just keep what you typed.</p></div></fieldset>'
    );
  }
  function waitHtml() {
    return '<section class="bx-card fm-wait" aria-busy="true"><span class="fm-spin" aria-hidden="true"></span><p>Connecting to your church family…</p></section>';
  }
  function downHtml() {
    return (
      '<section class="bx-card fm-down" aria-labelledby="fmDownH">' +
      ic('cloud') +
      '<h3 id="fmDownH">Can’t reach the community right now</h3>' +
      '<p>' +
      esc(S.msg || 'We’ll keep trying. Your Bible, plans, notes and journal all work as usual.') +
      '</p>' +
      '<button type="button" class="bx-btn" data-fm="retry">Try again now</button>' +
      '</section>'
    );
  }

  /* the shell: the switch (phones), your profile and the ways in (left), what's open (middle), your church (right) */
  var PANES = [
    ['feed', 'Feed', 'home'],
    ['church', 'My church', 'church'],
    ['people', 'People', 'people'],
    ['plans', 'Plans', 'plan'],
    ['messages', 'Messages', 'chat'], // bible/messages.js
  ];
  function msgs() {
    var X = W.HTGMessages;
    return X && typeof X.mount === 'function' ? X : null;
  }
  function paneNow() {
    if (S.view === 'pane') return S.pane;
    if (S.view === 'church' || S.view === 'newchurch') return 'church';
    if (S.view === 'group') return 'plans';
    if (S.view === 'person' || S.view === 'edit') return S.person && S.person.id === (S.me && S.me.id) ? '' : 'people';
    return '';
  }
  function shellHtml() {
    return (
      '<nav class="fm-seg" id="fmSeg" aria-label="Community">' +
      segHtml() +
      '</nav>' +
      '<div class="fm-grid"><aside class="fm-left" id="fmLeft" aria-label="You">' +
      leftHtml() +
      '</aside><div class="fm-main" id="fmMain">' +
      mainHtml() +
      '</div><aside class="fm-right" id="fmRight" aria-label="Your church and people">' +
      rightHtml() +
      '</aside></div>'
    );
  }
  function counts(k) {
    if (k === 'messages') return S.msgs || 0;
    if (k === 'people') return S.asks.length;
    if (k === 'plans') return S.invites.length;
    if (k === 'church')
      return S.churches.reduce(function (n, c) {
        return n + (c.asks || 0);
      }, 0);
    return 0;
  }
  function segHtml() {
    var now = paneNow();
    return PANES.map(function (x) {
      var n = counts(x[0]);
      if (x[0] === 'messages')
        return msgs()
          ? '<button type="button" class="fm-seg-msg" data-fm="pane" data-pane="messages" aria-pressed="' +
              (now === 'messages') +
              '" aria-label="Messages' +
              (n ? ', ' + n + ' unread' : '') +
              '" title="Messages">' +
              ic('chat') +
              (n ? '<i class="fm-dot" aria-hidden="true">' + (n > 99 ? '99+' : n) + '</i>' : '') +
              '</button>'
          : '';
      return (
        '<button type="button" data-fm="pane" data-pane="' +
        x[0] +
        '" aria-pressed="' +
        (now === x[0]) +
        '">' +
        esc(x[1]) +
        (n ? ' <i class="fm-dot" aria-label="' + n + ' new">' + n + '</i>' : '') +
        '</button>'
      );
    }).join('');
  }
  function leftHtml() {
    var m = meFace(),
      now = paneNow();
    return (
      '<section class="bx-card fm-mecard"><button type="button" class="fm-mecard-b" data-fm="person" data-id="' +
      esc(m.id) +
      '">' +
      av(m, 64) +
      '<span><b>' +
      esc(m.name) +
      '</b><small>' +
      esc(m.church ? churchLine(m.church) : 'Add your church') +
      '</small></span></button><button type="button" class="bx-btn fm-wide" data-fm="edit">' +
      ic('pen') +
      'Edit profile</button></section>' +
      '<nav class="fm-nav" aria-label="Community">' +
      PANES.map(function (x) {
        var n = counts(x[0]);
        if (x[0] === 'messages' && !msgs()) return '';
        return (
          '<button type="button" data-fm="pane" data-pane="' +
          x[0] +
          '" aria-pressed="' +
          (now === x[0]) +
          '">' +
          ic(x[2]) +
          '<span>' +
          esc(x[1]) +
          '</span>' +
          (n ? '<i class="fm-dot">' + n + '</i>' : '') +
          '</button>'
        );
      }).join('') +
      '</nav>' +
      (S.churches.length
        ? '<section class="fm-rail-sec"><h3 class="fm-rail-h">Your churches</h3><ul class="fm-mini">' +
          S.churches
            .map(function (c) {
              return (
                '<li><button type="button" data-fm="church" data-id="' +
                esc(c.id) +
                '">' +
                av(c, 32, true) +
                '<span><b>' +
                esc(c.name) +
                '</b><small>' +
                esc(plural(c.count, 'member', 'members')) +
                (c.admin ? ' · admin' : '') +
                '</small></span></button></li>'
              );
            })
            .join('') +
          '</ul></section>'
        : '') +
      '<button type="button" class="fm-link-btn" data-fm="newchurch">' +
      ic('plus') +
      'Start a church page</button>'
    );
  }
  function rightHtml() {
    var c = mine(S.churchId) || S.churches[0],
      out = '';
    if (c) {
      var plans = S.groups.filter(function (g) {
        return g.church && g.church.id === c.id;
      });
      out +=
        '<section class="bx-card fm-chcard"><div class="fm-chcard-cov" style="--fm-h:' +
        hue(c.id) +
        '"></div>' +
        av(c, 56, true) +
        '<p class="fm-kick">Your church</p><h3>' +
        esc(c.name) +
        '</h3><p class="fm-small">' +
        esc(c.city) +
        ' · ' +
        esc(plural(c.count, 'member', 'members')) +
        '</p>' +
        (plans.length
          ? '<div class="fm-chcard-plan"><span class="fm-kick">' +
            ic('plan') +
            'For our church</span><b>' +
            esc(plans[0].name) +
            '</b><small>' +
            readTodayText(plans[0]) +
            '</small></div>'
          : '') +
        '<button type="button" class="bx-btn fm-wide" data-fm="church" data-id="' +
        esc(c.id) +
        '">Open ' +
        esc(c.name) +
        '</button></section>';
    } else {
      out +=
        '<section class="bx-card fm-chcard is-empty">' +
        ic('church') +
        '<h3>Find your church</h3><p class="fm-small">Join your church’s page for its own feed, and the plans you read together.</p><button type="button" class="bx-btn bx-go fm-wide" data-fm="pane" data-pane="church">Find your church</button></section>';
    }
    if (S.asks.length)
      out +=
        '<section class="bx-card fm-rail-card"><h3 class="fm-rail-h">Asking to be brothers and sisters</h3>' +
        asksHtml(3) +
        '</section>';
    if (S.suggest.length)
      out +=
        '<section class="bx-card fm-rail-card"><h3 class="fm-rail-h">People from your church</h3>' +
        suggestHtml(4) +
        '</section>';
    // study groups (assets/groups.js): classes and groups anyone can find, meeting by video every week
    if (window.HTGGroups)
      out +=
        '<section class="bx-card fm-rail-card fm-gpcard"><h3 class="fm-rail-h">Study groups</h3>' +
        '<p class="fm-small">Study the Bible with Christians anywhere: groups that meet by video every week, or start your own.</p>' +
        '<div class="fm-gpbtns"><button type="button" class="bx-btn bx-go" data-gpopen="find">Find a group</button>' +
        '<button type="button" class="bx-btn" data-gpopen="mine">Your groups</button></div></section>';
    var gs = S.groups.filter(function (g) {
      return !g.church;
    });
    out +=
      '<section class="bx-card fm-rail-card"><h3 class="fm-rail-h">Plans together</h3>' +
      (gs.length
        ? '<ul class="fm-mini">' +
          gs
            .slice(0, 4)
            .map(function (g) {
              return (
                '<li><button type="button" data-fm="open-group" data-code="' +
                esc(g.code) +
                '"><span class="fm-mini-ic">' +
                ic('plan') +
                '</span><span><b>' +
                esc(g.name) +
                '</b><small>' +
                readTodayText(g) +
                '</small></span></button></li>'
              );
            })
            .join('') +
          '</ul>'
        : '<p class="fm-small">Read a plan with brothers and sisters, and see who’s read today.</p>') +
      '<button type="button" class="fm-link-btn" data-fm="pane" data-pane="plans">' +
      ic('plus') +
      'Start a plan together</button></section>';
    if (S.admin) out += '<section class="bx-card fm-rail-card fm-admin" id="fmAdmin">' + adminHtml() + '</section>';
    return out;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-gpopen]');
    if (!b || !window.HTGGroups) return;
    b.getAttribute('data-gpopen') === 'find' ? window.HTGGroups.find() : window.HTGGroups.open();
  });
  function readTodayText(g) {
    var read = (g.members || []).filter(function (m) {
      return m.today;
    }).length;
    if (g.readToday != null && !g.members) read = g.readToday;
    if (g.start && g.start > todayKey()) return 'Starts ' + dayLabel(g.start);
    return plural(g.count, 'reading', 'reading') + ' · ' + (read ? read + ' read today' : 'no one yet today');
  }

  /* what's open in the middle */
  function mainHtml() {
    if (S.view === 'group' && S.g) return groupHtml();
    if (S.view === 'person' && S.person) return personHtml();
    if (S.view === 'edit') return editHtml();
    if (S.view === 'newchurch') return newChurchHtml();
    if (S.view === 'church' && S.churchId) return churchHtml(S.churchId);
    if (S.pane === 'church') {
      if (S.churches.length) {
        if (!S.churchId || !mine(S.churchId)) S.churchId = primary();
        return churchHtml(S.churchId);
      }
      return findChurchHtml();
    }
    if (S.pane === 'messages' && msgs()) return '<h2 class="vh">Messages</h2><div id="fmMsgs"></div>';
    if (S.pane === 'people') return peopleHtml();
    if (S.pane === 'plans') return plansHtml();
    return feedPaneHtml();
  }
  // play together: live Bible trivia against each other (heartturnglobal.org/fun/#live), and the other games
  function playHtml() {
    // a button folds it to one line (and opens it again); this device remembers which
    var min = !!local('playMin');
    return (
      '<div class="bx-card fm-play' +
      (min ? ' is-min' : '') +
      '"><span class="fm-play-em" aria-hidden="true">📡</span><div class="fm-play-b"><b>Play Bible trivia live, against each other</b>' +
      (min
        ? ''
        : '<p class="fm-small">Make a game, send the code to friends, family or your small group, and everyone gets the same question at once.</p>' +
          '<p class="fm-play-go"><a class="bx-btn bx-go" href="/fun/#live">Play live</a> <a class="bx-btn" href="/fun/">All the Bible games</a> <a class="bx-btn" href="#play">Memory verses and the Daily Challenge</a></p>') +
      '</div><button type="button" class="fm-play-x" data-fm="playmin" aria-expanded="' +
      (min ? 'false' : 'true') +
      '" aria-label="' +
      (min ? 'Show Bible trivia live' : 'Minimize Bible trivia live') +
      '" title="' +
      (min ? 'Show' : 'Minimize') +
      '">' +
      (min ? '+' : '−') +
      '</button></div>'
    );
  }
  function feedPaneHtml() {
    return (
      '<h2 class="vh">Feed</h2>' +
      '<div id="fmAdd">' +
      addHtml() +
      '</div><div id="fmNudges">' +
      nudgesHtml() +
      '</div>' +
      composeHtml('') +
      '<div id="fmNfRow">' +
      nf('communityRow') +
      '</div>' +
      '<div id="fmFresh">' +
      freshHtml() +
      '</div><div class="fm-feed" id="fmFeed-all">' +
      feedHtml('all') +
      '</div>'
    );
  }
  function addHtml() {
    var a = S.add;
    if (!a) return '';
    var p = a.person,
      inner;
    if (a.err) inner = '<p>' + esc(a.err) + '</p>';
    else if (!p) inner = '<p>Looking up the invite…</p>';
    else if (p.me) inner = '<p>This is your own invite link. Send it to someone you’d like to read with.</p>';
    else if (p.friend) inner = '<p><b>' + esc(p.name) + '</b> is already one of your brothers and sisters.</p>';
    else
      inner =
        '<p>' +
        av(p, 40) +
        '<span>Add <b>' +
        esc(p.name) +
        '</b> to your brothers and sisters? You’ll see each other’s posts and can read plans together.</span></p>' +
        '<div class="fm-crow"><button type="button" class="bx-btn bx-go" data-fm="add-yes">' +
        ic('plus') +
        'Add ' +
        esc(first(p.name)) +
        '</button><button type="button" class="bx-btn" data-fm="add-no">Not now</button></div>';
    return (
      '<section class="bx-card fm-addcard" aria-label="An invite">' +
      inner +
      (p && !p.me && !p.friend && !a.err
        ? ''
        : '<button type="button" class="bx-btn fm-x" data-fm="add-no" aria-label="Close">' + ic('x') + '</button>') +
      '</section>'
    );
  }
  function nudgesHtml() {
    var list = S.nudges.filter(function (n) {
      return !n.seen;
    });
    if (!list.length) return '';
    return (
      '<ul class="fm-nudges" aria-label="From your brothers and sisters">' +
      list
        .slice(0, 5)
        .map(function (n) {
          return (
            '<li>' +
            av(n.from, 32) +
            '<span>' +
            (n.kind === 'pray'
              ? '<b>' + esc(first(n.from.name)) + '</b> is praying for you.'
              : n.kind === 'faith'
                ? '<b>' + esc(first(n.from.name)) + '</b> decided to follow Jesus! Only you were told. Welcome them.'
                : n.kind === 'talk'
                  ? '<b>' + esc(first(n.from.name)) + '</b> has some questions about faith and would like to talk.'
                  : '<b>' + esc(first(n.from.name)) + '</b> says: keep going! You’re not reading alone.') +
            ' ' +
            when(n.at) +
            '</span></li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }
  function freshHtml() {
    return S.fresh
      ? '<button type="button" class="fm-fresh" data-fm="fresh">' +
          ic('prev') +
          esc(plural(S.fresh, 'new post', 'new posts')) +
          '</button>'
      : '';
  }

  /* the composer */
  var KINDS = [
    ['verse', 'Verse', 'book'],
    ['prayer', 'Prayer request', 'pray'],
    ['study', 'Study', 'study'],
  ];
  function styles() {
    var Sh = W.HTGBibleShare;
    return Sh && typeof Sh.styles === 'function' ? Sh.styles() : [];
  }
  function audOf(cid) {
    if (cid) return 'church:' + cid;
    var a = S.draft.aud || 'all';
    if (a.indexOf('church:') === 0 && !mine(a.slice(7))) a = 'all';
    return a;
  }
  function audLabel(a) {
    if (a === 'friends') return 'Brothers & sisters';
    if (a.indexOf('church:') === 0) {
      var c = mine(a.slice(7));
      return 'Only ' + (c ? c.name : 'your church');
    }
    return 'Everyone';
  }
  function audIcon(a) {
    return a === 'friends' ? 'people' : a.indexOf('church:') === 0 ? 'church' : 'globe';
  }
  function composeHtml(cid) {
    var d = S.draft,
      k = d.kind,
      aud = audOf(cid),
      ph =
        k === 'prayer'
          ? 'What can we pray for?'
          : k === 'verse'
            ? 'Add a few words about this verse (if you like)'
            : k === 'study'
              ? 'Why share this study? (if you like)'
              : 'Share a verse, a prayer, or what God is showing you';
    var h =
      '<form class="bx-card fm-comp" data-fm-form="post" data-church="' +
      esc(cid || '') +
      '" aria-label="Write a post" novalidate>' +
      '<div class="fm-comp-row">' +
      av(meFace(), 44) +
      '<label class="vh" for="fmText">' +
      esc(ph) +
      '</label><textarea class="fm-text" id="fmText" name="text" rows="2" maxlength="' +
      (k === 'prayer' ? 800 : 1200) +
      '" placeholder="' +
      esc(ph) +
      '">' +
      esc(d.text) +
      '</textarea></div>';
    if (k === 'prayer')
      h += '<p class="fm-comp-tag is-pray">' + ic('pray') + 'Prayer request: people can tap “Praying”.</p>';
    if (k === 'verse') {
      var st = styles();
      h +=
        '<div class="fm-vpick"><label class="fm-lab" for="fmRef">Verse</label><div class="fm-row"><input class="bx-field" id="fmRef" name="ref" autocomplete="off" placeholder="John 3:16 or Psalm 23:1-3" value="' +
        esc(d.verse ? d.verse.ref : '') +
        '"><button type="button" class="bx-btn" data-fm="lookup">Find</button></div>' +
        '<p class="fm-small">Or choose verses while you read, then tap Post.</p>' +
        (d.verse
          ? cardHtml(
              { id: 'draft', verse: Object.assign({ style: d.style }, d.verse) },
              'draft|' + d.style + '|' + d.verse.ref
            ) +
            (st.length
              ? '<div class="fm-styles" role="group" aria-label="Card style">' +
                st
                  .map(function (s) {
                    return (
                      '<button type="button" data-fm="style" data-style="' +
                      esc(s.id) +
                      '" aria-pressed="' +
                      (d.style === s.id) +
                      '"><i style="background:' +
                      esc(s.swatch) +
                      '"></i>' +
                      esc(s.name) +
                      '</button>'
                    );
                  })
                  .join('') +
                '</div>'
              : '')
          : '') +
        '</div>';
    }
    if (k === 'study') {
      var list = S.studies || [];
      h +=
        '<div class="fm-vpick"><label class="fm-lab" for="fmStudy">Study from Bible Chat</label>' +
        (S.studies === null
          ? '<p class="fm-small" id="fmStudy">Loading the studies…</p>'
          : list.length
            ? '<select class="bx-field" id="fmStudy" name="study">' +
              list
                .map(function (p) {
                  return (
                    '<option value="' +
                    esc(p.slug) +
                    '"' +
                    (d.study === p.slug ? ' selected' : '') +
                    '>' +
                    esc(p.title) +
                    '</option>'
                  );
                })
                .join('') +
              '</select>'
            : '<p class="fm-small" id="fmStudy">The studies couldn’t load just now.</p>') +
        '</div>';
    }
    var opts = [['all', 'Everyone in the Community']].concat([['friends', 'Brothers & sisters only']]).concat(
      S.churches.map(function (c) {
        return ['church:' + c.id, 'Only ' + c.name];
      })
    );
    h +=
      '<div class="fm-comp-bar"><div class="fm-kinds" role="group" aria-label="Add to your post">' +
      KINDS.map(function (x) {
        return (
          '<button type="button" data-fm="kind" data-kind="' +
          x[0] +
          '" aria-pressed="' +
          (k === x[0]) +
          '">' +
          ic(x[2]) +
          '<span>' +
          x[1] +
          '</span></button>'
        );
      }).join('') +
      '</div><div class="fm-comp-go">' +
      (cid
        ? '<span class="fm-aud is-fixed" title="Only members of this church see it">' +
          ic('lock') +
          '<span>' +
          esc(audLabel(aud)) +
          '</span></span>'
        : '<label class="fm-aud" title="Who sees it">' +
          ic(audIcon(aud)) +
          '<span class="vh">Who sees it</span><select id="fmAud" name="aud">' +
          opts
            .map(function (o) {
              return (
                '<option value="' + esc(o[0]) + '"' + (o[0] === aud ? ' selected' : '') + '>' + esc(o[1]) + '</option>'
              );
            })
            .join('') +
          '</select></label>') +
      '<button type="submit" class="bx-btn bx-go fm-post-btn">Post</button></div></div></form>';
    return h;
  }

  /* posts */
  function feedHtml(key) {
    var f = F[key];
    if (!f || (!f.loaded && f.busy) || (!f.loaded && !f.err)) return skeletonHtml();
    if (f.err && !f.posts.length)
      return (
        '<div class="bx-card fm-empty"><p>' +
        esc(f.err) +
        '</p><button type="button" class="bx-btn" data-fm="feed-retry" data-feed="' +
        esc(key) +
        '">Try again</button></div>'
      );
    if (!f.posts.length) return emptyHtml(key);
    return (
      f.posts
        .map(function (p) {
          return postHtml(p, key);
        })
        .join('') +
      (f.more
        ? '<button type="button" class="bx-btn fm-more" data-fm="older" data-feed="' +
          esc(key) +
          '"' +
          (f.busy ? ' disabled' : '') +
          '>' +
          (f.busy ? 'Loading…' : 'Load more') +
          '</button>'
        : f.posts.length > 4
          ? '<p class="fm-end">' + ic('check') + 'You’re all caught up</p>'
          : '')
    );
  }
  function skeletonHtml() {
    var one =
      '<div class="bx-card fm-skel" aria-hidden="true"><div class="fm-skel-h"><i class="o"></i><span><i></i><i></i></span></div><i></i><i></i><i class="s"></i></div>';
    return '<div aria-busy="true" aria-label="Loading posts">' + one + one + '</div>';
  }
  function emptyHtml(key) {
    if (key.charAt(0) === 'c')
      return '<div class="bx-card fm-empty"><h3>Share with your church</h3><p>A verse, a prayer request, a word of thanks.</p></div>';
    if (key.charAt(0) === 'u') return '<div class="bx-card fm-empty"><p>No posts yet.</p></div>';
    return (
      '<div class="bx-card fm-empty"><h3>Welcome to the Community</h3><p>Share a verse or a prayer request above, find your church, or add a brother or sister. Posts will be here, newest first.</p><div class="fm-crow"><button type="button" class="bx-btn" data-fm="pane" data-pane="church">' +
      ic('church') +
      'Find your church</button><button type="button" class="bx-btn" data-fm="pane" data-pane="people">' +
      ic('people') +
      'Add brothers and sisters</button></div></div>'
    );
  }
  function cardHtml(p, key) {
    var v = p.verse;
    return (
      '<figure class="fm-card" data-style="' +
      esc(v.style) +
      '"><img alt="" width="1080" height="1080" data-fm-card="' +
      esc(key || p.id + '|' + v.style) +
      '" hidden><blockquote class="fm-card-t"><p>' +
      esc(v.text) +
      '</p><footer><cite>' +
      esc(v.ref) +
      '</cite>' +
      (v.ver ? ' <small>' + esc(v.ver) + '</small>' : '') +
      '</footer></blockquote></figure>'
    );
  }
  function nameBtn(x, cls) {
    return (
      '<button type="button" class="fm-name' +
      (cls ? ' ' + cls : '') +
      '" data-fm="person" data-id="' +
      esc(x.id) +
      '">' +
      esc(x.name) +
      '</button>'
    );
  }
  function postHtml(p, key) {
    var hid = 'fmP-' + p.id,
      body = '',
      inChurch = key && key.charAt(0) === 'c';
    if (p.kind === 'prayer') body += '<p class="fm-tag is-pray">' + ic('pray') + 'Prayer request</p>';
    if (p.text)
      body +=
        '<p class="fm-words' +
        (p.text.length < 140 && !p.verse && !p.study && !p.plan ? ' fm-big' : '') +
        '">' +
        withRefs(p.text) +
        '</p>';
    if (p.verse) {
      body += cardHtml(p);
      if (refOk(p.verse.ref))
        body +=
          '<p class="fm-readref"><button type="button" class="fm-ref" data-fm="read" data-ref="' +
          esc(p.verse.ref) +
          '">' +
          ic('book') +
          'Read ' +
          esc(p.verse.ref) +
          '</button></p>';
    }
    if (p.study)
      body +=
        '<a class="fm-link" href="' +
        esc(p.study.url) +
        '" target="_blank" rel="noopener"><span class="fm-kick">' +
        ic('study') +
        'Bible Chat study</span><b>' +
        esc(p.study.title) +
        '</b><span>' +
        esc(p.study.excerpt) +
        '</span></a>';
    if (p.plan) {
      var mineG = S.groups.some(function (g) {
        return g.code === p.plan.code;
      });
      body += p.plan.gone
        ? '<div class="fm-planc"><span class="fm-kick">' +
          ic('plan') +
          'Reading plan</span><b>' +
          esc(p.plan.name) +
          '</b><span>This plan has ended.</span></div>'
        : '<div class="fm-planc"><span class="fm-kick">' +
          ic('plan') +
          'Read it together</span><b>' +
          esc(p.plan.name) +
          '</b><span>' +
          p.plan.days +
          ' days · ' +
          p.plan.count +
          (p.plan.count === 1 ? ' reading' : ' reading together') +
          '</span><button type="button" class="bx-btn' +
          (mineG ? '' : ' bx-go') +
          '" data-fm="open-group" data-code="' +
          esc(p.plan.code) +
          '">' +
          (mineG ? 'Open' : 'Join') +
          '</button></div>';
    }
    var aud = p.aud === 'church' ? 'church:' + (p.church ? p.church.id : '') : p.aud || 'friends';
    var audTxt =
      p.aud === 'church' ? (p.church ? 'Only ' + p.church.name : 'Church only') : audLabel(p.aud || 'friends');
    var meta =
      (p.by.church
        ? '<span class="fm-pch">' + esc(p.by.church.name) + '</span><span aria-hidden="true">·</span>'
        : '') +
      when(p.at) +
      (inChurch
        ? ''
        : '<span aria-hidden="true">·</span><span class="fm-paud" title="' +
          esc('Who sees it: ' + audTxt) +
          '">' +
          ic(audIcon(aud)) +
          '<span class="vh">' +
          esc('Shared with ' + audTxt) +
          '</span></span>');
    var who = [names(p.amen, 'amen'), names(p.pray, 'pray')].filter(Boolean),
      cn = p.comments.length;
    var canShare = p.kind === 'verse' || p.kind === 'study' || p.kind === 'plan' || p.by.me;
    return (
      '<article class="bx-card fm-post' +
      (p.hidden ? ' is-hidden' : '') +
      '" id="' +
      hid +
      '" data-post="' +
      esc(p.id) +
      '" aria-labelledby="' +
      hid +
      '-h">' +
      '<header class="fm-ph"><button type="button" class="fm-avb" data-fm="person" data-id="' +
      esc(p.by.id) +
      '" tabindex="-1" aria-hidden="true">' +
      av(p.by, 44) +
      '</button><div class="fm-phw"><h3 id="' +
      hid +
      '-h">' +
      nameBtn(p.by) +
      (p.kind === 'plan' ? ' <span class="fm-did">is starting a plan</span>' : '') +
      '</h3><p class="fm-meta">' +
      meta +
      '</p></div>' +
      menuHtml(p) +
      '</header>' +
      (p.hidden ? '<p class="fm-note fm-warn">Hidden while it’s looked at. Only you can see it.</p>' : '') +
      '<div class="fm-pb">' +
      body +
      '</div>' +
      (who.length || cn
        ? '<div class="fm-tally">' +
          (who.length ? '<span class="fm-who">' + who.map(esc).join(' · ') + '</span>' : '<span></span>') +
          (cn
            ? '<button type="button" class="fm-ccount" data-fm="comments">' +
              esc(plural(cn, 'comment', 'comments')) +
              '</button>'
            : '') +
          '</div>'
        : '') +
      '<div class="fm-acts">' +
      '<button type="button" class="fm-act" data-fm="react" data-kind="amen" aria-pressed="' +
      !!p.amen.mine +
      '">' +
      ic('heart') +
      '<span>Amen</span></button>' +
      (p.kind === 'prayer' || (p.pray && p.pray.mine)
        ? '<button type="button" class="fm-act" data-fm="react" data-kind="pray" aria-pressed="' +
          !!p.pray.mine +
          '"><span class="fm-emo" aria-hidden="true">🙏</span><span>Praying</span></button>'
        : '') +
      '<button type="button" class="fm-act" data-fm="comment-open" aria-controls="' +
      hid +
      '-c">' +
      ic('chat') +
      '<span>Comment</span></button>' +
      (canShare
        ? '<button type="button" class="fm-act" data-fm="share">' + ic('share') + '<span>Share</span></button>'
        : '') +
      '</div>' +
      '<div class="fm-cmts" id="' +
      hid +
      '-c">' +
      cmtsHtml(p) +
      '</div></article>'
    );
  }
  function cmtsHtml(p) {
    var ids = {};
    p.comments.forEach(function (c) {
      ids[c.id] = 1;
    });
    var top = p.comments.filter(function (c) {
        return !c.re || !ids[c.re];
      }),
      kids = {};
    p.comments.forEach(function (c) {
      if (c.re && ids[c.re]) (kids[c.re] = kids[c.re] || []).push(c);
    });
    var all = !!S.open[p.id],
      shown = all ? top : top.slice(-2),
      hidden = top.length - shown.length;
    var box = S.cbox[p.id] || p.comments.length;
    var out = '';
    if (hidden)
      out +=
        '<button type="button" class="fm-cmore" data-fm="comments">View ' +
        (hidden === 1 ? '1 more comment' : hidden + ' more comments') +
        '</button>';
    if (shown.length)
      out +=
        '<ul class="fm-cl">' +
        shown
          .map(function (c) {
            var rs = kids[c.id] || [];
            return (
              '<li>' +
              cmtHtml(c) +
              (rs.length || S.reply[p.id] === c.id
                ? '<ul class="fm-rl">' +
                  rs
                    .map(function (r) {
                      return '<li>' + cmtHtml(r) + '</li>';
                    })
                    .join('') +
                  (S.reply[p.id] === c.id
                    ? '<li>' + cformHtml(p, c.id, 'Reply to ' + first(c.by.me ? 'yourself' : c.by.name) + '…') + '</li>'
                    : '') +
                  '</ul>'
                : '') +
              '</li>'
            );
          })
          .join('') +
        '</ul>';
    if (box) out += cformHtml(p, '', 'Write a comment…');
    return out;
  }
  function cmtHtml(c) {
    return (
      '<div class="fm-c' +
      (c.hidden ? ' is-hidden' : '') +
      '" data-cmt="' +
      esc(c.id) +
      '">' +
      '<button type="button" class="fm-avb" data-fm="person" data-id="' +
      esc(c.by.id) +
      '" tabindex="-1" aria-hidden="true">' +
      av(c.by, 32) +
      '</button><div class="fm-cb"><div class="fm-bub">' +
      nameBtn(c.by) +
      '<p>' +
      withRefs(c.text) +
      '</p></div><div class="fm-cm">' +
      when(c.at) +
      (c.hidden ? '<em>hidden</em>' : '') +
      '<button type="button" data-fm="reply" data-id="' +
      esc(c.re || c.id) +
      '">Reply</button>' +
      (c.mine ? '<button type="button" data-fm="del-cmt" data-id="' + esc(c.id) + '">Delete</button>' : '') +
      (!c.by.me ? '<button type="button" data-fm="report-cmt" data-id="' + esc(c.id) + '">Report</button>' : '') +
      '</div></div></div>'
    );
  }
  function cformHtml(p, re, ph) {
    var fid = 'fmP-' + p.id + '-i' + (re ? '-' + re : '');
    return (
      '<form class="fm-cform" data-fm-form="comment" data-re="' +
      esc(re) +
      '">' +
      av(meFace(), 32) +
      '<label class="vh" for="' +
      esc(fid) +
      '">' +
      esc(ph) +
      '</label><input class="bx-field" id="' +
      esc(fid) +
      '" name="text" maxlength="500" autocomplete="off" placeholder="' +
      esc(ph) +
      '"><button type="submit" class="fm-send" aria-label="Send">' +
      ic('send') +
      '</button></form>'
    );
  }
  function menuHtml(p) {
    var items = p.mine ? '<button type="button" data-fm="del-post">' + ic('trash') + 'Delete post</button>' : '';
    if (!p.by.me && p.by.dm && msgs())
      items +=
        '<button type="button" data-fm="message" data-id="' +
        esc(p.by.id) +
        '">' +
        ic('chat') +
        'Message ' +
        esc(first(p.by.name)) +
        '</button>';
    if (!p.by.me)
      items +=
        '<button type="button" data-fm="report-post">' +
        ic('flag') +
        'Report post</button><button type="button" data-fm="block" data-id="' +
        esc(p.by.id) +
        '" data-name="' +
        esc(p.by.name) +
        '">' +
        ic('block') +
        'Block ' +
        esc(first(p.by.name)) +
        '</button>';
    return items
      ? '<details class="fm-menu"><summary aria-label="More for this post">' +
          ic('more') +
          '</summary><div class="fm-menu-b">' +
          items +
          '</div></details>'
      : '';
  }

  /* a profile */
  function personHtml() {
    var x = S.person,
      d = x.data;
    var top =
      '<div class="fm-bar"><button type="button" class="bx-btn" data-fm="back">' + ic('prev') + 'Back</button></div>';
    if (x.err) return top + '<section class="bx-card fm-down"><p>' + esc(x.err) + '</p></section>';
    if (!d)
      return (
        top + '<section class="bx-card fm-prof fm-skel-prof" aria-busy="true"><div class="fm-cover"></div></section>'
      );
    var p = d.person,
      acts = '';
    if (p.me) acts = '<button type="button" class="bx-btn" data-fm="edit">' + ic('pen') + 'Edit profile</button>';
    else {
      acts += p.friend
        ? '<span class="fm-pill is-ok">' + ic('check') + 'Brother or sister</span>'
        : p.asksMe
          ? '<button type="button" class="bx-btn bx-go" data-fm="ask" data-id="' +
            esc(p.id) +
            '">' +
            ic('check') +
            'Accept</button>'
          : p.asked
            ? '<span class="fm-pill">' + ic('check') + 'Asked</span>'
            : '<button type="button" class="bx-btn bx-go" data-fm="ask" data-id="' +
              esc(p.id) +
              '">' +
              ic('plus') +
              'Add as brother/sister</button>';
      if (p.canMessage && msgs())
        acts +=
          '<button type="button" class="bx-btn" data-fm="message" data-id="' +
          esc(p.id) +
          '">' +
          ic('chat') +
          'Message</button>';
      acts +=
        '<details class="fm-menu"><summary aria-label="More for ' +
        esc(p.name) +
        '">' +
        ic('more') +
        '</summary><div class="fm-menu-b"><button type="button" data-fm="report-user" data-id="' +
        esc(p.id) +
        '">' +
        ic('flag') +
        'Report profile</button><button type="button" data-fm="block" data-id="' +
        esc(p.id) +
        '" data-name="' +
        esc(p.name) +
        '">' +
        ic('block') +
        'Block ' +
        esc(first(p.name)) +
        '</button></div></details>';
    }
    var since = p.since
      ? 'In the Community since ' + new Date(p.since).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
      : '';
    return (
      top +
      '<section class="bx-card fm-prof" aria-labelledby="fmProfH"><div class="fm-cover" style="--fm-h:' +
      hue(p.id) +
      '"></div><div class="fm-prof-in">' +
      av(p, 112) +
      '<div class="fm-prof-t"><h2 id="fmProfH">' +
      esc(p.name) +
      '</h2>' +
      (p.church
        ? '<p class="fm-prof-ch">' +
          ic('church') +
          (p.church.id
            ? '<button type="button" class="fm-name" data-fm="church" data-id="' +
              esc(p.church.id) +
              '">' +
              esc(churchLine(p.church)) +
              '</button>'
            : '<span>' + esc(churchLine(p.church)) + '</span>') +
          '</p>'
        : '') +
      (p.place ? '<p class="fm-prof-ch">' + ic('pin') + '<span>' + esc(p.place) + '</span></p>' : '') +
      (p.about ? '<p class="fm-prof-about">' + esc(p.about) + '</p>' : '') +
      (p.me ? privateNote() : '') +
      (since ? '<p class="fm-small">' + esc(since) + '</p>' : '') +
      '</div><div class="fm-prof-acts">' +
      acts +
      '</div></div></section>' +
      (d.plans && d.plans.length
        ? '<section class="bx-card fm-rail-card"><h3 class="fm-rail-h">' +
          esc(p.me ? 'Your plans' : first(p.name) + '’s plans') +
          '</h3><ul class="fm-mini">' +
          d.plans
            .map(function (g) {
              return (
                '<li><button type="button" data-fm="open-group" data-code="' +
                esc(g.code) +
                '"><span class="fm-mini-ic">' +
                ic('plan') +
                '</span><span><b>' +
                esc(g.name) +
                '</b><small>' +
                (g.done ? 'Finished · ' : '') +
                g.days +
                ' days · ' +
                esc(plural(g.count, 'reading', 'reading')) +
                '</small></span></button></li>'
              );
            })
            .join('') +
          '</ul></section>'
        : '') +
      '<h3 class="fm-sec-h">' +
      esc(p.me ? 'Your timeline' : first(p.name) + '’s timeline') +
      '</h3><div class="fm-feed" id="fmFeed-u:' +
      esc(p.id) +
      '">' +
      feedHtml('u:' + p.id) +
      '</div>'
    );
  }
  function loadPerson() {
    var x = S.person;
    if (!x) return;
    call('GET', '/family/profile?id=' + encodeURIComponent(x.id)).then(
      function (j) {
        if (S.person !== x) return;
        x.data = j;
        F['u:' + x.id] = { posts: j.posts || [], more: (j.posts || []).length >= 10, loaded: true };
        if (S.view === 'person') drawMain();
      },
      function (e) {
        if (S.person !== x) return;
        x.err = e.down ? AWAY : e.message;
        if (S.view === 'person') drawMain();
      }
    );
  }
  function openPerson(id, push) {
    if (!id) return;
    S.person = { id: id, data: null };
    S.view = 'person';
    drawMain();
    addr('#community/u/' + id, push);
    toMainTop();
    loadPerson();
  }

  /* editing your profile */
  function editHtml() {
    var p = S.profile || {},
      m = meFace();
    return (
      '<div class="fm-bar"><button type="button" class="bx-btn" data-fm="back">' +
      ic('prev') +
      'Back</button></div>' +
      '<form class="bx-card fm-edit" data-fm-form="profile" aria-labelledby="fmEditH" novalidate><h2 id="fmEditH">Your profile</h2>' +
      '<div class="fm-joinf-me"><div class="fm-photo-pick">' +
      av(m, 112) +
      '<label class="fm-photo-btn" title="Change photo">' +
      ic('camera') +
      '<span class="vh">Change photo</span><input type="file" accept="image/jpeg,image/png,image/webp,image/*" data-fm="photo-file"></label></div>' +
      '<div class="fm-joinf-f"><p class="fm-small">A clear photo of your face helps your church family know you. It’s cropped square. Only a photo of yourself (or one you have permission to use): <a href="/sharing-terms/" target="_blank" rel="noopener">Sharing terms</a>.</p>' +
      (p.photo
        ? '<button type="button" class="fm-tiny" data-fm="photo-del">' + ic('trash') + 'Remove photo</button>'
        : '') +
      (p.hidden ? '<p class="fm-note fm-warn">Your photo and about were hidden after a report.</p>' : '') +
      '</div></div>' +
      '<label class="fm-lab" for="fmEName">Your name</label><input class="bx-field" id="fmEName" name="name" maxlength="60" autocomplete="name" value="' +
      esc(m.name) +
      '">' +
      '<label class="fm-lab" for="fmEAbout">About you <span class="fm-opt">(if you like)</span></label><textarea class="bx-field fm-ta" id="fmEAbout" name="about" rows="3" maxlength="300" placeholder="A line about you: your family, a verse you love, how you came to faith">' +
      esc(p.about || '') +
      '</textarea>' +
      '<label class="fm-lab" for="fmEPlace">Your town <span class="fm-opt">(if you like)</span></label><input class="bx-field" id="fmEPlace" name="place" maxlength="80" autocomplete="address-level2" placeholder="Town, State" value="' +
      esc(p.place || '') +
      '">' +
      churchPickHtml('e') +
      '<fieldset class="fm-privacy"><legend class="fm-lab">' +
      ic('lock') +
      'What others see</legend><p class="fm-small">Your posts and comments show only your name and photo. On your profile, show:</p>' +
      '<label class="fm-check"><input type="checkbox" name="showPlace"' +
      (p.show && p.show.place ? ' checked' : '') +
      '><span>My town and state</span></label>' +
      '<label class="fm-check"><input type="checkbox" name="showChurch"' +
      (p.show && p.show.church ? ' checked' : '') +
      '><span>My church</span></label></fieldset>' +
      '<div class="fm-crow"><button type="submit" class="bx-btn bx-go">' +
      ic('check') +
      'Save</button><button type="button" class="bx-btn" data-fm="back">Cancel</button></div></form>'
    );
  }
  // on your own profile: what only you can see there
  function privateNote() {
    var pr = S.profile || {},
      sh = pr.show || {},
      hid = [];
    if (pr.place && !sh.place) hid.push('your town');
    if ((pr.church || pr.shown) && !sh.church) hid.push('your church');
    if (!hid.length) return '';
    return (
      '<p class="fm-small">' +
      ic('lock') +
      'Only you see ' +
      hid.join(' and ') +
      ' here. <button type="button" class="fm-tiny" data-fm="edit">Show or hide</button></p>'
    );
  }
  function openEdit(push) {
    S.view = 'edit';
    drawMain('#fmEName');
    addr('#community/me', push);
    toMainTop();
  }

  /* churches */
  function churchRow(c) {
    var btn = c.member
      ? '<button type="button" class="bx-btn" data-fm="church" data-id="' + esc(c.id) + '">Open</button>'
      : c.asked
        ? '<span class="fm-pill">' + ic('check') + 'Asked</span>'
        : '<button type="button" class="bx-btn" data-fm="church-join" data-id="' + esc(c.id) + '">Ask to join</button>';
    return (
      '<li class="fm-crow-i"><button type="button" class="fm-crow-b" data-fm="church" data-id="' +
      esc(c.id) +
      '">' +
      av(c, 48, true) +
      '<span><b>' +
      esc(c.name) +
      '</b><small>' +
      esc(c.city) +
      ' · ' +
      esc(plural(c.count, 'member', 'members')) +
      '</small></span></button>' +
      btn +
      '</li>'
    );
  }
  function findChurchHtml() {
    var f = S.find;
    return (
      '<section class="bx-card fm-find" aria-labelledby="fmFindH"><p class="fm-kick">' +
      ic('church') +
      'My church</p><h2 id="fmFindH">Find your church</h2><p class="fm-small">Join your church’s page: its own feed only members see, its people, and the plans you read together.</p>' +
      '<div class="fm-search">' +
      ic('search') +
      '<label class="vh" for="fmFindQ">Find your church</label><input class="bx-field" id="fmFindQ" data-fm="find-q" autocomplete="off" placeholder="Church name or town" value="' +
      esc(f.q) +
      '"></div><ul class="fm-chlist" id="fmFindRes" aria-live="polite">' +
      findResHtml() +
      '</ul>' +
      (S.pending.length
        ? '<h3 class="fm-rail-h">Waiting for an answer</h3><ul class="fm-chlist">' +
          S.pending.map(churchRow).join('') +
          '</ul>'
        : '') +
      '<div class="fm-find-new"><p><b>Your church isn’t here?</b> Start its page: you’ll look after it, and invite your church with a link.</p><button type="button" class="bx-btn bx-go" data-fm="newchurch">' +
      ic('plus') +
      'Start a church page</button></div></section>'
    );
  }
  function findResHtml() {
    var l = S.find.list;
    if (l === null) return '<li class="fm-small">Looking…</li>';
    if (!l.length) return S.find.q ? '<li class="fm-small">No church by that name yet.</li>' : '';
    return l.map(churchRow).join('');
  }
  var findT = null;
  function findChurches(q, out) {
    clearTimeout(findT);
    findT = setTimeout(function () {
      call('GET', '/family/churches?q=' + encodeURIComponent(q)).then(
        function (j) {
          out(j.churches || []);
        },
        function () {
          out([]);
        }
      );
    }, 220);
  }
  function newChurchHtml() {
    return (
      '<div class="fm-bar"><button type="button" class="bx-btn" data-fm="back">' +
      ic('prev') +
      'Back</button></div>' +
      '<form class="bx-card fm-edit" data-fm-form="newchurch" aria-labelledby="fmNewChH" novalidate><p class="fm-kick">' +
      ic('church') +
      'A church’s page</p><h2 id="fmNewChH">Start a church page</h2>' +
      '<p class="fm-small">You’ll be its admin: you say yes to people who ask to join, can make others admins, and choose plans for your church to read together. Its feed is only for its members.</p>' +
      '<label class="fm-lab" for="fmNcName">Church name</label><input class="bx-field" id="fmNcName" name="name" maxlength="100" required placeholder="Grace Community Church">' +
      '<label class="fm-lab" for="fmNcCity">Town or city, and state</label><input class="bx-field" id="fmNcCity" name="city" maxlength="80" required placeholder="Tulsa, OK">' +
      '<label class="fm-lab" for="fmNcSite">Website <span class="fm-opt">(if you like)</span></label><input class="bx-field" id="fmNcSite" name="site" maxlength="200" inputmode="url" placeholder="gracechurch.org">' +
      '<label class="fm-check"><input type="checkbox" name="open"><span><b>Anyone with the invite link can join</b> without waiting for an admin to say yes. You can change this later.</span></label>' +
      '<div class="fm-crow"><button type="submit" class="bx-btn bx-go">' +
      ic('check') +
      'Start the page</button></div></form>'
    );
  }
  var CH_TABS = [
    ['posts', 'Posts'],
    ['members', 'Members'],
    ['plans', 'For our church'],
    ['requests', 'Requests'],
    ['settings', 'Settings'],
  ];
  function churchHtml(cid) {
    var x = CH[cid] || (CH[cid] = { data: null, tab: 'posts' }),
      d = x.data;
    var back =
      S.view === 'church' && !(S.pane === 'church' && mine(cid))
        ? '<div class="fm-bar"><button type="button" class="bx-btn" data-fm="back">' +
          ic('prev') +
          'Back</button></div>'
        : '';
    var switcher =
      S.churches.length > 1 && mine(cid)
        ? '<div class="fm-chips" role="group" aria-label="Your churches">' +
          S.churches
            .map(function (c) {
              return (
                '<button type="button" data-fm="church" data-id="' +
                esc(c.id) +
                '" aria-pressed="' +
                (c.id === cid) +
                '">' +
                av(c, 24, true) +
                esc(c.name) +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        : '';
    if (x.err) return back + '<section class="bx-card fm-down"><p>' + esc(x.err) + '</p></section>';
    if (!d) {
      var c0 = mine(cid);
      return (
        back +
        switcher +
        '<section class="bx-card fm-chh" aria-busy="true"><div class="fm-cover" style="--fm-h:' +
        hue(cid) +
        '"></div>' +
        (c0 ? '<div class="fm-chh-in">' + av(c0, 88, true) + '<div><h2>' + esc(c0.name) + '</h2></div></div>' : '') +
        '</section>' +
        skeletonHtml()
      );
    }
    var c = d.church,
      tabs = CH_TABS.filter(function (t) {
        if (!c.member) return false;
        if (t[0] === 'requests' || t[0] === 'settings') return c.admin;
        return true;
      });
    if (
      !tabs.some(function (t) {
        return t[0] === x.tab;
      })
    )
      x.tab = 'posts';
    var acts = '';
    if (c.member) {
      if (c.admin)
        acts += '<button type="button" class="bx-btn bx-go" data-fm="church-invite">' + ic('share') + 'Invite</button>';
      acts +=
        '<details class="fm-menu"><summary aria-label="More for this church">' +
        ic('more') +
        '</summary><div class="fm-menu-b">' +
        (c.site ? '<a href="' + esc(c.site) + '" target="_blank" rel="noopener">' + ic('link') + 'Website</a>' : '') +
        '<button type="button" data-fm="church-leave">' +
        ic('x') +
        'Leave this church</button></div></details>';
    } else if (c.asked) acts = '<span class="fm-pill">' + ic('check') + 'Asked to join: an admin will say yes</span>';
    else
      acts =
        '<button type="button" class="bx-btn bx-go" data-fm="church-join" data-id="' +
        esc(c.id) +
        '">' +
        ic('plus') +
        (d.viaCode && c.open ? 'Join ' + esc(c.name) : 'Ask to join') +
        '</button>';
    var head =
      '<section class="bx-card fm-chh" aria-labelledby="fmChH"><div class="fm-cover" style="--fm-h:' +
      hue(c.id) +
      '"></div><div class="fm-chh-in">' +
      av(c, 88, true) +
      '<div class="fm-chh-t"><h2 id="fmChH">' +
      esc(c.name) +
      '</h2><p class="fm-small">' +
      esc(c.city) +
      ' · ' +
      esc(plural(c.count, 'member', 'members')) +
      (c.site
        ? ' · <a href="' +
          esc(c.site) +
          '" target="_blank" rel="noopener">' +
          esc(c.site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')) +
          '</a>'
        : '') +
      '</p></div><div class="fm-chh-acts">' +
      acts +
      '</div></div>' +
      (tabs.length
        ? '<nav class="fm-tabs" aria-label="' +
          esc(c.name) +
          '">' +
          tabs
            .map(function (t) {
              var n = t[0] === 'requests' ? (d.requests || []).length : t[0] === 'members' ? c.count : 0;
              return (
                '<button type="button" data-fm="chtab" data-tab="' +
                t[0] +
                '" aria-pressed="' +
                (x.tab === t[0]) +
                '">' +
                esc(t[1]) +
                (n && t[0] === 'requests' ? ' <i class="fm-dot">' + n + '</i>' : '') +
                '</button>'
              );
            })
            .join('') +
          '</nav>'
        : '') +
      '</section>';
    var body;
    if (!c.member)
      body =
        '<section class="bx-card fm-lockcard">' +
        ic('lock') +
        '<h3>For ' +
        esc(c.name) +
        '’s members</h3><p class="fm-small">' +
        (c.asked
          ? 'You’ve asked to join. When an admin says yes, you’ll see the church’s posts, its people and the plans you read together.'
          : 'The church’s posts, members and plans are for its members. Ask to join, and an admin will say yes.') +
        '</p>' +
        (c.admins && c.admins.length
          ? '<p class="fm-small">Looked after by ' +
            c.admins
              .map(function (a) {
                return esc(a.name);
              })
              .join(', ') +
            '</p>'
          : '') +
        '</section>';
    else if (x.tab === 'members') body = membersHtml(d);
    else if (x.tab === 'plans') body = churchPlansHtml(d);
    else if (x.tab === 'requests') body = requestsHtml(d);
    else if (x.tab === 'settings') body = settingsHtml(d);
    else
      body =
        composeHtml(c.id) + '<div class="fm-feed" id="fmFeed-c:' + esc(c.id) + '">' + feedHtml('c:' + c.id) + '</div>';
    return back + switcher + head + '<div id="fmChBody">' + body + '</div>';
  }
  function membersHtml(d) {
    var c = d.church;
    return (
      '<section class="bx-card"><h3 class="fm-rail-h">' +
      esc(plural(c.count, 'member', 'members')) +
      '</h3><ul class="fm-people">' +
      (d.members || [])
        .map(function (m) {
          var adm =
            c.admin && !m.me
              ? '<details class="fm-menu"><summary aria-label="More for ' +
                esc(m.name) +
                '">' +
                ic('more') +
                '</summary><div class="fm-menu-b"><button type="button" data-fm="ch-admin" data-id="' +
                esc(m.id) +
                '" data-on="' +
                !m.admin +
                '">' +
                (m.admin ? 'Stop being an admin' : 'Make an admin') +
                '</button><button type="button" data-fm="ch-remove" data-id="' +
                esc(m.id) +
                '" data-name="' +
                esc(m.name) +
                '">Remove from the church</button></div></details>'
              : '';
          return (
            '<li class="fm-person"><button type="button" class="fm-crow-b" data-fm="person" data-id="' +
            esc(m.id) +
            '">' +
            av(m, 44) +
            '<span class="fm-pi"><b>' +
            esc(m.me ? m.name + ' (you)' : m.name) +
            '</b>' +
            (m.admin ? '<small class="fm-adm">Admin</small>' : m.friend ? '<small>Brother or sister</small>' : '') +
            '</span></button>' +
            adm +
            '</li>'
          );
        })
        .join('') +
      '</ul></section>'
    );
  }
  function churchPlansHtml(d) {
    var c = d.church,
      plans = d.plans || [];
    var list = plans.length
      ? plans
          .map(function (g) {
            var faces = (g.members || []).filter(function (m) {
              return m.today;
            });
            return (
              '<article class="bx-card fm-cplan"><p class="fm-kick">' +
              ic('plan') +
              'For our church</p><h3>' +
              esc(g.name) +
              '</h3><p class="fm-small">' +
              g.days +
              ' days · ' +
              (g.start > todayKey() ? 'starts ' : 'started ') +
              esc(dayLabel(g.start)) +
              ' · ' +
              esc(readTodayText(g)) +
              '</p>' +
              (g.members && g.members.length
                ? '<ul class="fm-faces">' +
                  g.members
                    .slice(0, 12)
                    .map(function (m) {
                      return (
                        '<li class="' +
                        (m.today ? 'is-read' : '') +
                        '">' +
                        av(m, 36) +
                        '<span><b>' +
                        esc(m.me ? 'You' : first(m.name)) +
                        '</b><small>' +
                        (m.today ? 'Read today' : 'Day ' + (m.day + 1)) +
                        '</small></span>' +
                        (m.today ? '<i class="fm-tick" aria-hidden="true">' + ic('check') + '</i>' : '') +
                        '</li>'
                      );
                    })
                    .join('') +
                  '</ul>'
                : g.readers && g.readers.length
                  ? '<p class="fm-readers">' + esc(g.readers.join(', ')) + '</p>'
                  : '') +
              '<div class="fm-crow">' +
              (g.member
                ? '<button type="button" class="bx-btn" data-fm="open-group" data-code="' +
                  esc(g.code) +
                  '">Open</button>'
                : '<button type="button" class="bx-btn bx-go" data-fm="cplan-join" data-code="' +
                  esc(g.code) +
                  '">' +
                  ic('plus') +
                  'Read it with us</button>') +
              (c.admin
                ? '<button type="button" class="fm-tiny" data-fm="cplan-del" data-code="' +
                  esc(g.code) +
                  '">' +
                  ic('trash') +
                  'Remove</button>'
                : '') +
              '</div>' +
              (faces.length ? '' : '') +
              '</article>'
            );
          })
          .join('')
      : '<section class="bx-card fm-empty"><p>' +
        (c.admin
          ? 'Choose a plan or study for your church below. Everyone in the church gets it in their Plans, from the day you choose, and you’ll see each other read.'
          : 'When your church’s admins choose a plan for everyone, it will be here and in your Plans.') +
        '</p></section>';
    var form = '';
    if (c.admin) {
      var cat = A && A.catalog ? A.catalog() : [];
      form =
        '<form class="bx-card fm-newg" data-fm-form="cplan"><h3 class="fm-rail-h">Give your church a plan</h3>' +
        '<label class="fm-lab" for="fmCpSel">Plan or study</label><select class="bx-field" id="fmCpSel" name="plan">' +
        '<optgroup label="Reading plans">' +
        cat
          .filter(function (p) {
            return p.kind === 'reading';
          })
          .map(planOpt)
          .join('') +
        '</optgroup><optgroup label="Studies">' +
        cat
          .filter(function (p) {
            return p.kind === 'study';
          })
          .map(planOpt)
          .join('') +
        '</optgroup></select>' +
        '<label class="fm-lab" for="fmCpDay">It starts</label><input class="bx-field" type="date" id="fmCpDay" name="start" value="' +
        todayKey() +
        '" min="' +
        todayKey(new Date(Date.now() - 30 * 864e5)) +
        '">' +
        '<button type="submit" class="bx-btn bx-go">' +
        ic('people') +
        'Give it to ' +
        esc(c.name) +
        '</button></form>';
    }
    return list + form;
  }
  function planOpt(p) {
    return '<option value="' + esc(p.id) + '"' + (S.pick === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>';
  }
  function requestsHtml(d) {
    var r = d.requests || [];
    return (
      '<section class="bx-card"><h3 class="fm-rail-h">Asking to join</h3>' +
      (r.length
        ? '<ul class="fm-people">' +
          r
            .map(function (m) {
              return (
                '<li class="fm-person" data-person="' +
                esc(m.id) +
                '"><button type="button" class="fm-crow-b" data-fm="person" data-id="' +
                esc(m.id) +
                '">' +
                av(m, 44) +
                '<span class="fm-pi"><b>' +
                esc(m.name) +
                '</b><small>' +
                esc(m.church && m.church.id !== d.church.id ? churchLine(m.church) : 'Asked ' + ago(m.at)) +
                '</small></span></button><div class="fm-pbtn"><button type="button" class="bx-btn bx-go" data-fm="ch-approve" data-id="' +
                esc(m.id) +
                '" data-ok="1">Approve</button><button type="button" class="bx-btn" data-fm="ch-approve" data-id="' +
                esc(m.id) +
                '" data-ok="">Decline</button></div></li>'
              );
            })
            .join('') +
          '</ul>'
        : '<p class="fm-small">No one is waiting. Share your church’s invite link with your church family.</p>') +
      '</section>'
    );
  }
  function settingsHtml(d) {
    var c = d.church;
    return (
      '<form class="bx-card fm-edit" data-fm-form="church"><h3 class="fm-rail-h">The church’s page</h3>' +
      '<div class="fm-joinf-me"><div class="fm-photo-pick">' +
      av(c, 88, true) +
      '<label class="fm-photo-btn" title="Change the photo or logo">' +
      ic('camera') +
      '<span class="vh">Change the photo or logo</span><input type="file" accept="image/jpeg,image/png,image/webp,image/*" data-fm="church-photo"></label></div><p class="fm-small">A logo or a photo of your church, cropped square. Only one your church owns or lets you use: <a href="/sharing-terms/" target="_blank" rel="noopener">Sharing terms</a>.</p></div>' +
      '<label class="fm-lab" for="fmCsName">Name</label><input class="bx-field" id="fmCsName" name="name" maxlength="100" value="' +
      esc(c.name) +
      '"><label class="fm-lab" for="fmCsCity">Town or city, and state</label><input class="bx-field" id="fmCsCity" name="city" maxlength="80" value="' +
      esc(c.city) +
      '"><label class="fm-lab" for="fmCsSite">Website</label><input class="bx-field" id="fmCsSite" name="site" maxlength="200" value="' +
      esc(c.site) +
      '">' +
      '<label class="fm-check"><input type="checkbox" name="open"' +
      (c.open ? ' checked' : '') +
      '><span><b>Anyone with the invite link can join</b> without waiting for an admin to say yes</span></label>' +
      '<button type="submit" class="bx-btn bx-go">' +
      ic('check') +
      'Save</button></form>' +
      '<section class="bx-card fm-invite"><h3 class="fm-rail-h">Invite your church</h3><p class="fm-small">' +
      (c.open
        ? 'Anyone with this link joins straight away.'
        : 'People with this link ask to join; you say yes under Requests.') +
      '</p><p class="fm-code-l">' +
      esc(c.link || '') +
      '</p><div class="fm-crow"><button type="button" class="bx-btn bx-go" data-fm="church-invite">' +
      ic('share') +
      'Send the link</button><button type="button" class="bx-btn" data-fm="church-copy">' +
      ic('copy') +
      'Copy</button><button type="button" class="bx-btn" data-fm="church-code">New link</button></div></section>' +
      '<section class="bx-card"><h3 class="fm-rail-h">Reported in ' +
      esc(c.name) +
      '</h3>' +
      repsHtml(d.reports || []) +
      '</section>' +
      '<section class="bx-card fm-danger"><h3 class="fm-rail-h">Close this page</h3><p class="fm-small">Its posts, plans and member list go for good.</p><button type="button" class="bx-btn" data-fm="church-del">' +
      ic('trash') +
      'Delete the church’s page</button></section>'
    );
  }
  function loadChurch(cid) {
    var x = CH[cid] || (CH[cid] = { data: null, tab: 'posts' });
    return call('GET', '/family/church?id=' + encodeURIComponent(cid) + '&today=' + todayKey()).then(
      function (j) {
        x.data = j;
        x.err = '';
        var key = 'c:' + cid;
        if (j.church.member && !(F[key] && F[key].loaded))
          feedGet(key).then(
            function () {
              if (S.churchId === cid) (part('fmFeed-' + key, feedHtml(key)), after());
            },
            function () {
              if (S.churchId === cid) part('fmFeed-' + key, feedHtml(key));
            }
          );
        if (S.churchId === cid) drawMain();
      },
      function (e) {
        x.err = e.down ? AWAY : e.message;
        if (S.churchId === cid) drawMain();
      }
    );
  }
  function openChurch(cid, push) {
    S.churchId = cid;
    S.invite = null;
    if (mine(cid)) {
      S.view = 'pane';
      S.pane = 'church';
    } else S.view = 'church';
    drawMain();
    addr('#community/church/' + cid, push);
    toMainTop();
    loadChurch(cid);
  }
  function loadInvite() {
    var v = S.invite;
    call('GET', '/family/church?code=' + encodeURIComponent(v.code) + '&today=' + todayKey()).then(
      function (j) {
        if (S.invite !== v) return;
        var cid = j.church.id;
        CH[cid] = { data: j, tab: 'posts' };
        S.churchId = cid;
        S.view = 'church';
        drawMain();
      },
      function (e) {
        if (S.invite !== v) return;
        S.view = 'church';
        S.churchId = '_invite';
        CH._invite = { err: e.down ? AWAY : e.message };
        drawMain();
      }
    );
  }

  /* brothers and sisters */
  function asksHtml(max) {
    return (
      '<ul class="fm-people">' +
      S.asks
        .slice(0, max || 50)
        .map(function (a) {
          return (
            '<li class="fm-person"><button type="button" class="fm-crow-b" data-fm="person" data-id="' +
            esc(a.id) +
            '">' +
            av(a, 40) +
            '<span class="fm-pi"><b>' +
            esc(a.name) +
            '</b>' +
            (a.church ? '<small>' + esc(a.church.name) + '</small>' : '') +
            '</span></button><div class="fm-pbtn"><button type="button" class="bx-btn bx-go fm-sm" data-fm="ask" data-id="' +
            esc(a.id) +
            '">Accept</button><button type="button" class="bx-btn fm-sm" data-fm="ask-no" data-id="' +
            esc(a.id) +
            '">Not now</button></div></li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }
  function suggestHtml(max) {
    return (
      '<ul class="fm-people">' +
      S.suggest
        .slice(0, max || 8)
        .map(function (a) {
          var asked = S.nudged['ask' + a.id];
          return (
            '<li class="fm-person"><button type="button" class="fm-crow-b" data-fm="person" data-id="' +
            esc(a.id) +
            '">' +
            av(a, 40) +
            '<span class="fm-pi"><b>' +
            esc(a.name) +
            '</b><small>' +
            esc(a.why || '') +
            '</small></span></button>' +
            (asked
              ? '<span class="fm-pill">' + ic('check') + 'Asked</span>'
              : '<button type="button" class="bx-btn fm-sm" data-fm="ask" data-id="' +
                esc(a.id) +
                '" aria-label="Add ' +
                esc(a.name) +
                ' as a brother or sister">' +
                ic('plus') +
                'Add</button>') +
            '</li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }
  function peopleHtml() {
    var me = S.me || {};
    return (
      '<h2 class="vh">People</h2>' +
      nf('peopleCard') +
      (S.asks.length
        ? '<section class="bx-card"><h3 class="fm-rail-h">Asking to be brothers and sisters</h3>' +
          asksHtml() +
          '</section>'
        : '') +
      (S.suggest.length
        ? '<section class="bx-card"><h3 class="fm-rail-h">People from your church</h3>' + suggestHtml() + '</section>'
        : '') +
      '<section class="bx-card" aria-labelledby="fmPeopleH" id="fmPeople"><h3 class="fm-rail-h" id="fmPeopleH">Your brothers &amp; sisters' +
      (S.friends.length ? ' <span class="fm-n">' + S.friends.length + '</span>' : '') +
      '</h3>' +
      (S.friends.length
        ? '<ul class="fm-people">' + S.friends.map(friendHtml).join('') + '</ul>'
        : '<p class="fm-small">No one yet. Invite a friend, add someone from your church, or tap “Add as brother/sister” on someone’s profile.</p>') +
      '<label class="fm-check"><input type="checkbox" data-fm="share-toggle"' +
      (me.share ? ' checked' : '') +
      '><span>Let my brothers and sisters see my streak and the plans I’m reading</span></label></section>' +
      '<section class="bx-card fm-invite"><h3 class="fm-rail-h">Add a brother/sister</h3><div class="fm-invite-g"><div><p class="fm-small">Your code</p><b class="fm-code">' +
      esc(me.code || '') +
      '</b></div><div class="fm-crow"><button type="button" class="bx-btn" data-fm="invite-copy">' +
      ic('copy') +
      'Copy link</button></div></div>' +
      '<form class="fm-addf" data-fm-form="add"><label class="fm-lab" for="fmCode">Someone sent you their code?</label><div class="fm-row"><input class="bx-field" id="fmCode" name="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="K7M2QX"><button type="submit" class="bx-btn">Add</button></div></form>' +
      '<details class="fm-fine"><summary>Need a new code?</summary><p>Your old code and invite link stop working. Brothers and sisters you have stay.</p><button type="button" class="bx-btn" data-fm="newcode">Make a new code</button></details></section>' +
      (S.blocked.length
        ? '<section class="bx-card"><details class="fm-fine"><summary>Blocked (' +
          S.blocked.length +
          ')</summary><ul class="fm-blocked">' +
          S.blocked
            .map(function (b) {
              return (
                '<li><span>' +
                esc(b.name) +
                '</span><button type="button" class="fm-tiny" data-fm="unblock" data-id="' +
                esc(b.id) +
                '">Unblock</button></li>'
              );
            })
            .join('') +
          '</ul></details></section>'
        : '') +
      (S.admin ? '<section class="bx-card fm-admin fm-admin-m">' + adminHtml() + '</section>' : '')
    );
  }
  function friendHtml(f) {
    var s = f.stats,
      line = s
        ? [
            s.streak ? s.streak + (s.streak === 1 ? ' day' : ' days') + ' in a row' : '',
            s.plans && s.plans[0] ? 'reading ' + s.plans[0] : '',
            s.today ? 'with God today' : '',
          ]
            .filter(Boolean)
            .join(' · ')
        : f.church
          ? f.church.name
          : '';
    var sent = function (k) {
      return S.nudged[f.id + k];
    };
    return (
      '<li class="fm-person" data-person="' +
      esc(f.id) +
      '"><button type="button" class="fm-crow-b" data-fm="person" data-id="' +
      esc(f.id) +
      '">' +
      av(f, 44) +
      '<span class="fm-pi"><b>' +
      esc(f.name) +
      '</b>' +
      (line
        ? '<small>' + (s && s.today ? ic('flame') : '') + esc(line.charAt(0).toUpperCase() + line.slice(1)) + '</small>'
        : '') +
      '</span></button><div class="fm-pbtn">' +
      '<button type="button" class="fm-tiny" data-fm="nudge" data-kind="pray"' +
      (sent('pray') ? ' disabled' : '') +
      ' aria-label="Tell ' +
      esc(first(f.name)) +
      ' you’re praying for them">' +
      ic('pray') +
      (sent('pray') ? 'Sent' : 'Praying') +
      '</button><button type="button" class="fm-tiny" data-fm="nudge" data-kind="keep"' +
      (sent('keep') ? ' disabled' : '') +
      ' aria-label="Encourage ' +
      esc(first(f.name)) +
      ' to keep going">' +
      ic('flame') +
      (sent('keep') ? 'Sent' : 'Keep going') +
      '</button>' +
      '<details class="fm-menu"><summary aria-label="More for ' +
      esc(f.name) +
      '">' +
      ic('more') +
      '</summary><div class="fm-menu-b">' +
      '<button type="button" data-fm="unfriend" data-id="' +
      esc(f.id) +
      '" data-name="' +
      esc(f.name) +
      '">Remove</button><button type="button" data-fm="block" data-id="' +
      esc(f.id) +
      '" data-name="' +
      esc(f.name) +
      '">Block</button></div></details></div></li>'
    );
  }

  /* plans together */
  function plansHtml() {
    var cat = A && A.catalog ? A.catalog() : [];
    var act = cat.filter(function (p) {
      return p.active;
    });
    var churchGs = S.groups.filter(function (g) {
        return g.church;
      }),
      gs = S.groups.filter(function (g) {
        return !g.church;
      });
    var gl = function (list) {
      return (
        '<ul class="fm-groups">' +
        list
          .map(function (g) {
            return (
              '<li><button type="button" class="fm-gbtn" data-fm="open-group" data-code="' +
              esc(g.code) +
              '"><span class="fm-mini-ic">' +
              ic(g.church ? 'church' : 'plan') +
              '</span><span><b>' +
              esc(g.name) +
              '</b><small>' +
              esc(g.church ? g.church.name : g.public ? 'Public' : 'Brothers and sisters') +
              ' · ' +
              esc(readTodayText(g)) +
              '</small></span></button></li>'
            );
          })
          .join('') +
        '</ul>'
      );
    };
    return (
      '<h2 class="vh">Plans</h2>' +
      (churchGs.length
        ? '<section class="bx-card"><h3 class="fm-rail-h">' +
          ic('church') +
          'For your church</h3>' +
          gl(churchGs) +
          '</section>'
        : '') +
      '<section class="bx-card" aria-labelledby="fmPlansH" id="fmPlans"><h3 class="fm-rail-h" id="fmPlansH">' +
      ic('plan') +
      'Plans together</h3>' +
      (S.invites.length
        ? '<ul class="fm-invs" aria-label="Invitations">' +
          S.invites
            .map(function (x) {
              return (
                '<li><span><b>' +
                esc(first(x.from.name)) +
                '</b> invited you to read <b>' +
                esc(x.name) +
                '</b></span><button type="button" class="bx-btn bx-go" data-fm="open-group" data-code="' +
                esc(x.code) +
                '">See it</button></li>'
              );
            })
            .join('') +
          '</ul>'
        : '') +
      (gs.length
        ? gl(gs)
        : '<p class="fm-small">Read a plan with your brothers and sisters: you’ll see who has read today, and talk about each day’s reading.</p>') +
      '</section>' +
      '<form class="bx-card fm-newg" data-fm-form="group"><h3 class="fm-rail-h">Start a plan together</h3><label class="fm-lab" for="fmPlanSel">Plan or study</label>' +
      '<select class="bx-field" id="fmPlanSel" name="plan">' +
      (act.length ? '<optgroup label="Plans you’re reading">' + act.map(planOpt).join('') + '</optgroup>' : '') +
      '<optgroup label="Reading plans">' +
      cat
        .filter(function (p) {
          return !p.active && p.kind === 'reading';
        })
        .map(planOpt)
        .join('') +
      '</optgroup><optgroup label="Studies">' +
      cat
        .filter(function (p) {
          return !p.active && p.kind === 'study';
        })
        .map(planOpt)
        .join('') +
      '</optgroup></select>' +
      '<label class="fm-check"><input type="checkbox" name="public"><span><b>Public.</b> It gets its own page, and anyone with the link can see it and join.</span></label>' +
      '<label class="fm-check"><input type="checkbox" name="tell" checked><span>Tell my brothers and sisters in the feed</span></label>' +
      '<button type="submit" class="bx-btn bx-go">' +
      ic('people') +
      'Start together</button></form>'
    );
  }

  /* the pastor's reports */
  function repsHtml(r) {
    if (r === null) return '<p class="fm-small">Loading…</p>';
    if (!r.length) return '<p class="fm-small">Nothing reported. Thank God.</p>';
    return (
      '<ul class="fm-reps">' +
      r
        .map(function (x) {
          return (
            '<li data-rep="' +
            esc(x.id) +
            '"><small>' +
            esc(x.where) +
            ' · ' +
            esc(x.by.name) +
            ' · reported by ' +
            x.count +
            (x.hidden ? ' · hidden' : '') +
            '</small><p>' +
            esc(x.text) +
            '</p>' +
            (x.why.length ? '<p class="fm-small">“' + esc(x.why.join('”, “')) + '”</p>' : '') +
            '<div class="fm-crow"><button type="button" class="bx-btn fm-sm" data-fm="mod" data-act="hide">Hide it</button><button type="button" class="bx-btn fm-sm" data-fm="mod" data-act="keep">It’s fine: show it</button></div></li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }
  function adminHtml() {
    var r = S.reports;
    return (
      '<h3 class="fm-rail-h">' +
      ic('lock') +
      'Reports' +
      (r && r.length ? ' (' + r.length + ')' : '') +
      '</h3>' +
      repsHtml(r)
    );
  }
  function loadReports() {
    call('GET', '/family/admin').then(
      function (j) {
        S.reports = j.reports || [];
        part('fmAdmin', adminHtml());
        $$('.fm-admin-m').forEach(function (n) {
          n.innerHTML = adminHtml();
        });
      },
      function () {}
    );
  }

  /* a plan read together: who's reading, who has read today, and each day's talk */
  function groupHtml() {
    var g = S.g,
      d = g.data,
      top =
        '<div class="bx-bar2 fm-gbar"><button type="button" class="bx-btn" data-fm="back">' +
        ic('prev') +
        'Community</button><span class="bx-spacer"></span>' +
        (d && d.member && msgs() && S.joined
          ? '<button type="button" class="bx-btn" data-fm="plan-chat" data-code="' +
            esc(g.code) +
            '">' +
            ic('chat') +
            'Group chat</button>'
          : '') +
        (d && (d.member || d.group.public) && !d.group.church
          ? '<button type="button" class="bx-btn" data-fm="gshare">' + ic('share') + 'Invite with a link</button>'
          : '') +
        '</div>';
    if (g.err)
      return (
        top + '<section class="bx-card fm-down"><h3>This plan isn’t open to you</h3><p>' + esc(g.err) + '</p></section>'
      );
    if (!d) return top + waitHtml();
    var x = d.group;
    var head =
      '<header class="fm-gh"><span class="fm-kick">' +
      ic(x.church ? 'church' : 'plan') +
      (x.church ? 'For ' + esc(x.church.name) : x.public ? 'A public plan' : 'A plan for brothers and sisters') +
      '</span><h2>' +
      esc(x.name) +
      '</h2>' +
      (x.about ? '<p>' + esc(x.about) + '</p>' : '') +
      '<p class="fm-small">' +
      x.days +
      ' days · ' +
      (x.church ? 'from ' + esc(dayLabel(x.start)) : 'started by ' + esc(x.by)) +
      ' · ' +
      x.count +
      ' reading</p></header>';
    if (!d.member) {
      var canJoin = d.canJoin || (!acct() && x.public);
      return (
        top +
        '<section class="bx-card fm-group fm-preview">' +
        head +
        (x.readers && x.readers.length
          ? '<p class="fm-readers">' +
            esc(x.readers.join(', ')) +
            (x.count > x.readers.length ? ' and ' + (x.count - x.readers.length) + ' more' : '') +
            (x.readToday ? ' · ' + x.readToday + ' read today' : '') +
            '</p>'
          : '') +
        (canJoin
          ? '<div class="fm-crow"><button type="button" class="bx-btn bx-go" data-fm="join">' +
            ic('plus') +
            (acct() ? 'Join this plan' : 'Sign in to join') +
            '</button></div><p class="fm-small">' +
            (x.public
              ? 'You’ll see who’s reading and talk about each day with them.'
              : x.church
                ? 'Read with ' + esc(x.church.name) + '.'
                : 'Shared with ' + esc(first(x.by)) + '’s brothers and sisters.') +
            '</p>'
          : '') +
        '</section>'
      );
    }
    var meM = (x.members || []).filter(function (m) {
        return m.me;
      })[0],
      day = g.day,
      t = d.talk || { items: [] };
    return (
      top +
      '<section class="bx-card fm-group">' +
      head +
      '<div class="fm-gtoday"><h3>Today</h3><ul class="fm-faces">' +
      x.members
        .map(function (m) {
          return (
            '<li class="' +
            (m.today ? 'is-read' : '') +
            '">' +
            av(m, 36) +
            '<span><b>' +
            esc(m.me ? 'You' : first(m.name)) +
            '</b><small>' +
            (m.today ? 'Read today' : 'Day ' + (m.day + 1)) +
            '</small></span>' +
            (m.today ? '<i class="fm-tick" aria-hidden="true">' + ic('check') + '</i>' : '') +
            '</li>'
          );
        })
        .join('') +
      '</ul><div class="fm-crow"><button type="button" class="bx-btn bx-go" data-fm="gopen">' +
      ic('book') +
      'Open today’s reading</button>' +
      (meM && !meM.today
        ? '<button type="button" class="bx-btn" data-fm="gdone">' + ic('check') + 'I’ve read today</button>'
        : '') +
      '</div></div>' +
      '<section class="fm-talk" aria-labelledby="fmTalkH"><div class="fm-talkh"><h3 id="fmTalkH">Talk about day ' +
      (day + 1) +
      '</h3><div class="fm-daynav"><button type="button" class="bx-btn ic" data-fm="day" data-day="' +
      (day - 1) +
      '"' +
      (day > 0 ? '' : ' disabled') +
      ' aria-label="The day before">' +
      ic('prev') +
      '</button><label class="vh" for="fmDay">Day</label><select class="bx-field" id="fmDay" data-fm="daysel">' +
      Array.apply(null, Array(x.days))
        .map(function (_, i) {
          return '<option value="' + i + '"' + (i === day ? ' selected' : '') + '>Day ' + (i + 1) + '</option>';
        })
        .join('') +
      '</select><button type="button" class="bx-btn ic" data-fm="day" data-day="' +
      (day + 1) +
      '"' +
      (day < x.days - 1 ? '' : ' disabled') +
      ' aria-label="The next day">' +
      ic('next') +
      '</button></div></div>' +
      '<div id="fmTalk">' +
      talkHtml(t.items) +
      '</div>' +
      '<form class="fm-cform" data-fm-form="talk">' +
      av(meFace(), 32) +
      '<label class="vh" for="fmTalkI">Write about day ' +
      (day + 1) +
      '</label><input class="bx-field" id="fmTalkI" name="text" maxlength="600" autocomplete="off" placeholder="What stood out to you today?"><button type="submit" class="fm-send" aria-label="Send">' +
      ic('send') +
      '</button></form></section>' +
      ownerHtml(x) +
      '</section>'
    );
  }
  function talkHtml(items) {
    if (!items.length) return '<p class="fm-small">Share what this day’s reading showed you.</p>';
    return (
      '<ul class="fm-cl">' +
      items
        .map(function (c) {
          return (
            '<li><div class="fm-c" data-talk="' +
            esc(c.id) +
            '">' +
            av(c.by, 32) +
            '<div class="fm-cb"><div class="fm-bub">' +
            nameBtn(c.by) +
            '<p>' +
            esc(c.text) +
            '</p></div><div class="fm-cm">' +
            when(c.at) +
            (c.hidden ? '<em>hidden</em>' : '') +
            (c.mine
              ? '<button type="button" data-fm="del-talk" data-id="' + esc(c.id) + '">Delete</button>'
              : '<button type="button" data-fm="report-talk" data-id="' + esc(c.id) + '">Report</button>') +
            '</div></div></div></li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }
  function ownerHtml(x) {
    var out = '<div class="fm-gown">';
    if (x.starter && !x.church) {
      out +=
        '<label class="fm-check"><input type="checkbox" data-fm="gpublic"' +
        (x.public ? ' checked' : '') +
        '><span><b>Public.</b> The plan gets its own page; anyone with the link can see it, join and talk.</span></label>';
    }
    var ids = (x.members || []).map(function (m) {
      return m.id;
    });
    var can = x.church
      ? []
      : S.friends.filter(function (f) {
          return ids.indexOf(f.id) < 0;
        });
    if (can.length)
      out +=
        '<details class="fm-fine"><summary>Invite brothers and sisters</summary><form data-fm-form="ginvite"><fieldset><legend class="vh">Who to invite</legend>' +
        can
          .map(function (f) {
            return (
              '<label class="fm-check"><input type="checkbox" name="to" value="' +
              esc(f.id) +
              '"><span>' +
              esc(f.name) +
              '</span></label>'
            );
          })
          .join('') +
        '</fieldset><button type="submit" class="bx-btn">Invite</button></form></details>';
    out +=
      '<div class="fm-crow"><button type="button" class="bx-btn" data-fm="gleave">Leave this plan</button>' +
      (x.starter
        ? '<button type="button" class="bx-btn" data-fm="gend">' + ic('trash') + 'End it for everyone</button>'
        : '') +
      '</div></div>';
    return out;
  }
  function loadGroup() {
    var g = S.g;
    if (!g) return;
    var q = '/family/group?code=' + encodeURIComponent(g.code) + '&today=' + todayKey();
    if (g.day != null) q += '&day=' + g.day;
    else {
      // start on the day this person is on in that plan, when they read it
      var p = myPlan(g.data && g.data.group.planId);
      if (p) q += '&day=' + (g.day = p.day);
    }
    call('GET', q).then(
      function (j) {
        if (S.g !== g) return;
        g.data = j;
        g.err = '';
        if (g.day == null) {
          var p = myPlan(j.group.planId);
          if (p && j.member && p.day) {
            g.day = p.day;
            return loadGroup();
          }
          g.day = j.talk ? j.talk.day : 0;
        }
        redrawGroup();
      },
      function (e) {
        if (S.g !== g) return;
        if (e.down) g.err = AWAY;
        else if (e.status === 401) g.err = 'Sign in to see this plan. It’s shared with brothers and sisters.';
        else g.err = e.message;
        redrawGroup();
        if (e.status === 401) {
          var c = $('.fm-down', EL);
          if (c)
            c.insertAdjacentHTML(
              'beforeend',
              '<button type="button" class="bx-btn bx-go" data-fm="signin">' + ic('me') + 'Sign in</button>'
            );
        }
      }
    );
  }
  function redrawGroup() {
    if ($('#fmMain') && S.view === 'group') drawMain();
    else draw();
  }
  function myPlan(id) {
    if (!id || !A || !A.plans) return null;
    return (
      A.plans().filter(function (p) {
        return p.id === id;
      })[0] || null
    );
  }
  function openGroup(code, push) {
    S.g = { code: String(code).toUpperCase(), data: null, day: null };
    S.add = null;
    S.view = 'group';
    if ($('#fmMain')) drawMain();
    else draw();
    addr('#join/' + S.g.code, push);
    loadGroup();
    toMainTop();
  }

  /* ---------- the verse cards: drawn one at a time on one canvas, kept as pictures ---------- */
  var CARDS = {},
    drawing = Promise.resolve(),
    canvas = null;
  function postFind(id) {
    for (var k in F) {
      var p = F[k].posts.filter(function (x) {
        return x.id === id;
      })[0];
      if (p) return p;
    }
    return null;
  }
  function cardSource(key) {
    var id = key.split('|')[0];
    if (id === 'draft') return S.draft.verse && Object.assign({ style: S.draft.style }, S.draft.verse);
    var p = postFind(id);
    return p && p.verse;
  }
  function paintCards() {
    var Sh = W.HTGBibleShare;
    if (!EL || !Sh || typeof Sh.draw !== 'function') return;
    $$('img[data-fm-card]').forEach(function (img) {
      var key = img.getAttribute('data-fm-card');
      if (CARDS[key]) return show(img, CARDS[key]);
      var v = cardSource(key);
      if (!v) return;
      drawing = drawing.then(function () {
        if (CARDS[key]) return show(img, CARDS[key]);
        canvas = canvas || D.createElement('canvas');
        return Sh.draw(
          canvas,
          { kind: 'verse', title: v.ref, text: v.text, version: { short: v.ver } },
          v.style,
          'square'
        )
          .then(function () {
            return new Promise(function (ok) {
              canvas.toBlob(
                function (b) {
                  ok(b ? URL.createObjectURL(b) : '');
                },
                'image/jpeg',
                0.9
              );
            });
          })
          .then(function (url) {
            if (!url) return;
            CARDS[key] = url;
            $$('img[data-fm-card="' + key.replace(/"/g, '\\"') + '"]').forEach(function (i) {
              show(i, url);
            });
          })
          .catch(function () {
            /* the words stay as they are */
          });
      });
    });
    function show(img, url) {
      img.src = url;
      img.hidden = false;
      img.parentNode.classList.add('is-drawn');
    }
  }
  // "Load more" loads by itself as it comes into view
  var moreObs = null;
  function watchMore() {
    if (!W.IntersectionObserver || !EL) return;
    if (!moreObs)
      moreObs = new IntersectionObserver(
        function (es) {
          es.forEach(function (e) {
            if (e.isIntersecting && !e.target.disabled && S.visible) e.target.click();
          });
        },
        { rootMargin: '400px 0px' }
      );
    $$('.fm-more[data-fm="older"]').forEach(function (b) {
      moreObs.observe(b);
    });
  }

  /* ---------- photos: cropped square and made small here, before they're sent ---------- */
  function cropPhoto(file) {
    return new Promise(function (ok, no) {
      if (!file || !/^image\//.test(file.type)) return no(new Error('Choose a photo.'));
      if (file.size > 25e6) return no(new Error('That photo is very large. Try another one.'));
      var url = URL.createObjectURL(file),
        img = new Image();
      img.onload = function () {
        var s = Math.min(img.naturalWidth, img.naturalHeight);
        if (!s) return no(new Error('That photo couldn’t be read.'));
        var cv = D.createElement('canvas');
        cv.width = cv.height = 256;
        var g = cv.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 256, 256);
        URL.revokeObjectURL(url);
        var out = cv.toDataURL('image/webp', 0.86);
        if (out.indexOf('data:image/webp') !== 0) out = cv.toDataURL('image/jpeg', 0.88); // no WebP here
        if (out.length > 390e3) out = cv.toDataURL('image/jpeg', 0.7);
        ok(out);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        no(new Error('That photo couldn’t be read. Try a JPEG or PNG.'));
      };
      img.src = url;
    });
  }
  function previewPhoto(input, dataUrl) {
    var box = input.closest('.fm-photo-pick'),
      a = box && box.querySelector('.fm-av');
    if (a) a.innerHTML = '<img src="' + esc(dataUrl) + '" alt="">';
  }
  function sendPhoto(dataUrl, church) {
    return call('POST', '/family/photo', church ? { image: dataUrl, church: church } : { image: dataUrl });
  }

  /* ---------- what people do ---------- */
  function postOf(el) {
    var a = el.closest('[data-post]'),
      id = a && a.getAttribute('data-post');
    return id ? postFind(id) : null;
  }
  function feedOf(el) {
    var f = el.closest('.fm-feed');
    return f ? f.id.replace(/^fmFeed-/, '') : 'all';
  }
  function swapPost(p, focusSel) {
    Object.keys(F).forEach(function (k) {
      F[k].posts = F[k].posts.map(function (x) {
        return x.id === p.id ? p : x;
      });
    });
    var a = D.getElementById('fmP-' + p.id);
    if (!a) return;
    a.outerHTML = postHtml(p, feedOf(a));
    paintCards();
    if (focusSel) {
      var f = $('#fmP-' + p.id + ' ' + focusSel);
      if (f) f.focus();
    }
  }
  function dropPost(p) {
    Object.keys(F).forEach(function (k) {
      F[k].posts = F[k].posts.filter(function (x) {
        return x.id !== p.id;
      });
    });
    var a = D.getElementById('fmP-' + p.id);
    if (a) a.parentNode.removeChild(a);
  }
  function sharePost(p) {
    var Sh = W.HTGBibleShare;
    var o =
      p.kind === 'verse'
        ? {
            kind: 'verse',
            title: p.verse.ref,
            text: p.verse.text,
            version: { short: p.verse.ver },
            url: p.verse.url,
            style: p.verse.style,
          }
        : p.kind === 'study'
          ? {
              kind: 'page',
              url: p.study.url,
              page: { title: p.study.title, h1: p.study.title, desc: p.study.excerpt, img: '/assets/share.png' },
            }
          : p.kind === 'plan'
            ? {
                kind: 'plan',
                url: SITE + '#join/' + p.plan.code,
                plan: { id: p.plan.code, name: p.plan.name, about: p.plan.days + ' days in God’s Word' },
              }
            : {
                kind: 'words',
                title: first(p.by.name) || 'A friend',
                kicker: p.kind === 'prayer' ? 'Pray with me' : 'A reflection',
                head: p.kind === 'prayer' ? 'Share your prayer request' : 'Share your reflection',
                text: p.text,
                url: SITE,
                style: p.kind === 'prayer' ? 'dusk' : 'dawn',
              };
    if (Sh && typeof Sh.open === 'function') Sh.open(o);
    else if (A && A.share) A.share(o);
  }
  function inviteText() {
    return (
      'Join me in the Community in God’s Word (it’s free): we can pray for each other and read plans together. Add me with my code ' +
      S.me.code +
      ': ' +
      S.me.link
    );
  }
  function copy(text, done, fallback) {
    if (navigator.clipboard && W.isSecureContext)
      navigator.clipboard.writeText(text).then(
        function () {
          toast(done);
        },
        function () {
          toast(fallback || text);
        }
      );
    else toast(fallback || text);
  }
  function lookupAdd() {
    var a = S.add;
    call('GET', '/family/who?code=' + encodeURIComponent(a.code)).then(
      function (j) {
        if (S.add !== a) return;
        a.person = j.person;
        part('fmAdd', addHtml());
      },
      function (e) {
        if (S.add !== a) return;
        a.err = e.down ? AWAY : e.message;
        part('fmAdd', addHtml());
      }
    );
  }
  function addFriend(code, btn) {
    if (btn) btn.disabled = true;
    return call('POST', '/family/friend', { code: code, today: todayKey() }).then(
      function (j) {
        toast(first(j.friend.name) + ' is one of your brothers and sisters now');
        S.add = null;
        addr('#community');
        return load(true);
      },
      function (e) {
        if (btn) btn.disabled = false;
        oops(e);
      }
    );
  }
  function askFriend(id, btn) {
    if (btn) btn.disabled = true;
    call('POST', '/family/friend', { user: id, today: todayKey() }).then(
      function (j) {
        S.nudged['ask' + id] = 1;
        if (j.friend) {
          toast(first(j.friend.name) + ' is one of your brothers and sisters now');
          S.asks = S.asks.filter(function (a) {
            return a.id !== id;
          });
          S.meAt = 0;
          ensureMe().then(drawRails, function () {});
        } else toast('Asked. You’ll be brothers and sisters when they say yes.');
        if (S.person && S.person.id === id) loadPerson();
        if (S.view === 'pane' && S.pane === 'people') drawMain();
        else drawRails();
      },
      function (e) {
        if (btn) btn.disabled = false;
        oops(e);
      }
    );
  }
  function studiesLoad() {
    if (S.studies !== null) return;
    fetch('/study/posts.json', { cache: 'no-cache' })
      .then(function (r) {
        return r.json();
      })
      .then(
        function (j) {
          S.studies = (j.posts || []).filter(function (p) {
            return p.slug && p.title;
          });
        },
        function () {
          S.studies = [];
        }
      )
      .then(function () {
        if (S.draft.kind === 'study') redrawCompose();
      });
  }
  function redrawCompose(focus) {
    var f = $('.fm-comp');
    if (!f) return;
    f.outerHTML = composeHtml(f.getAttribute('data-church') || '');
    paintCards();
    if (focus) {
      var x = $(focus);
      if (x) x.focus();
    }
  }
  function lookup() {
    var inp = $('#fmRef'),
      ref = inp ? inp.value.trim() : '';
    if (!ref || !A) return;
    var r = A.parseRef(ref);
    if (!r) return toast('Try a reference like John 3:16 or Psalm 23:1-3');
    var v = A.version();
    A.verseTexts([r]).then(function (t) {
      if (!t[0]) return toast('That verse couldn’t load just now. Check your connection.');
      S.draft.verse = {
        ref: A.refLabel(r),
        text: t[0],
        ver: v.short,
        url: SITE + '#/' + encodeURIComponent(v.id) + '/' + r.b + '/' + r.c + (r.v ? '/' + r.v : ''),
      };
      redrawCompose('[data-fm="style"][aria-pressed="true"]');
    });
  }
  function submitPost(f) {
    var d = S.draft,
      cid = f.getAttribute('data-church') || '',
      btn = f.querySelector('[type="submit"]'),
      aud = audOf(cid),
      body = { kind: d.kind, text: d.text };
    if (aud.indexOf('church:') === 0) {
      body.aud = 'church';
      body.church = aud.slice(7);
    } else body.aud = aud;
    if (d.kind === 'verse') {
      if (!d.verse) return toast('Choose a verse first: type a reference and tap Find.');
      body.verse = Object.assign({ style: d.style }, d.verse);
    }
    if (d.kind === 'study') {
      var sel = $('#fmStudy');
      if (!sel || !sel.value) return toast('Choose a study to share.');
      body.study = { slug: sel.value };
    }
    if ((d.kind === 'reflection' || d.kind === 'prayer') && !d.text.trim())
      return toast(d.kind === 'prayer' ? 'Write what we can pray for.' : 'Write a few words first.');
    btn.disabled = true;
    call('POST', '/family/post', body).then(
      function (j) {
        var key = body.church ? 'c:' + body.church : 'all';
        if (F[key]) F[key].posts.unshift(j.post);
        S.draft = {
          kind: d.kind === 'verse' || d.kind === 'study' ? 'reflection' : d.kind,
          text: '',
          verse: null,
          style: d.style,
          study: '',
          aud: cid ? d.aud : d.aud,
        };
        redrawCompose();
        part('fmFeed-' + key, feedHtml(key));
        paintCards();
        var c = body.church && mine(body.church);
        toast(
          c && !cid
            ? 'Posted to ' + c.name
            : d.kind === 'prayer'
              ? 'Posted. Your church family can pray with you now.'
              : 'Posted'
        );
      },
      function (e) {
        btn.disabled = false;
        oops(e);
      }
    );
  }
  function confirmIt(text) {
    return W.confirm ? W.confirm(text) : true;
  }
  function addr(h, push) {
    if (A && A.address) A.address(h, push);
  }
  function goPane(pane, push) {
    if (pane === 'messages' && S.pane !== 'messages' && push) S.msgConv = '';
    S.view = 'pane';
    S.pane = pane;
    S.g = null;
    S.invite = null;
    if (pane === 'church') {
      if (!mine(S.churchId)) S.churchId = primary();
      if (S.churchId) loadChurch(S.churchId);
      else if (S.find.list === null || !S.find.q) {
        S.find.list = null;
        findChurches('', function (l) {
          S.find.list = l;
          part('fmFindRes', findResHtml());
        });
      }
    }
    drawMain();
    addr(paneHash(), push);
    toMainTop();
  }
  function paneHash() {
    if (S.pane === 'messages') return '#community/messages' + (S.msgConv ? '/' + S.msgConv : '');
    return S.pane === 'feed' ? '#community' : '#community/' + S.pane;
  }
  function back() {
    if (history.length > 1 && S.cameIn) return history.back();
    goPane(S.pane || 'feed', true);
  }

  function onClick(e) {
    var b = e.target.closest('[data-fm]');
    if (!b || b.tagName === 'SELECT' || (b.tagName === 'INPUT' && b.type !== 'button' && b.type !== 'submit')) return;
    var k = b.getAttribute('data-fm'),
      p = postOf(b);
    if (k === 'read') {
      // a Bible reference: the verse opens in the Bible itself (from the Community window too, which stays open)
      var rr = A && A.parseRef ? A.parseRef(b.getAttribute('data-ref')) : null;
      if (rr && A.open) A.open(rr);
      return;
    }
    var menu = b.closest('details.fm-menu');
    if (menu) menu.open = false;
    if (k === 'playmin') {
      local('playMin', !local('playMin'));
      var root = b.closest('.fm-play').parentNode;
      $$('.fm-play', D).forEach(function (c) {
        c.outerHTML = playHtml(); // the Community tab and its picture-in-picture window both
      });
      var nb = $('.fm-play-x', root);
      if (nb) nb.focus();
      return;
    }
    if (k === 'signin') {
      if (A && A.signIn)
        A.signIn(b.getAttribute('data-mode') === 'join' ? { mode: 'join', ctx: 'community' } : { ctx: 'community' });
      return;
    }
    if (k === 'retry') return load();
    if (k === 'pane') return goPane(b.getAttribute('data-pane'), true);
    if (k === 'message' && msgs()) return msgs().dm(b.getAttribute('data-id'));
    if (k === 'plan-chat' && msgs()) return msgs().openPlan(b.getAttribute('data-code'));
    if (k === 'person') return openPerson(b.getAttribute('data-id'), true);
    if (k === 'edit') return openEdit(true);
    if (k === 'back') {
      if (S.view === 'group') {
        S.g = null;
        S.view = 'pane';
        if (S.phase !== 'ready') {
          addr('#community', true);
          return load();
        }
        return goPane(S.pane, true);
      }
      return goPane(S.pane, true);
    }
    if (k === 'church') return openChurch(b.getAttribute('data-id'), true);
    if (k === 'newchurch') {
      S.view = 'newchurch';
      drawMain('#fmNcName');
      addr('#community/church/new', true);
      return toMainTop();
    }
    if (k === 'church-unpick') {
      var fs = b.closest('.fm-chpick');
      fs.querySelector('[name="churchId"]').value = '';
      fs.querySelector('.fm-chpick-chosen').innerHTML = '';
      fs.querySelector('.fm-chpick-find').hidden = false;
      fs.querySelector('[data-fm="church-q"]').focus();
      return;
    }
    if (k === 'church-pick') {
      var fs2 = b.closest('.fm-chpick');
      fs2.querySelector('[name="churchId"]').value = b.getAttribute('data-id');
      fs2.querySelector('.fm-chpick-chosen').innerHTML =
        '<div class="fm-chosen">' +
        b.querySelector('.fm-av').outerHTML +
        '<span><b>' +
        esc(b.getAttribute('data-name')) +
        '</b><small>' +
        esc(b.getAttribute('data-city')) +
        '</small></span><button type="button" class="fm-tiny" data-fm="church-unpick">Change</button></div>';
      fs2.querySelector('.fm-chpick-find').hidden = true;
      return;
    }
    if (k === 'kind') {
      var nk = b.getAttribute('data-kind');
      S.draft.kind = S.draft.kind === nk ? 'reflection' : nk;
      if (S.draft.kind === 'study') studiesLoad();
      redrawCompose('[data-fm="kind"][data-kind="' + nk + '"]');
      return;
    }
    if (k === 'style') {
      S.draft.style = b.getAttribute('data-style');
      redrawCompose('[data-fm="style"][data-style="' + S.draft.style + '"]');
      return;
    }
    if (k === 'lookup') return lookup();
    if (k === 'older' || k === 'feed-retry') {
      var key = b.getAttribute('data-feed');
      b.disabled = true;
      feedGet(key, k === 'older').then(
        function () {
          part('fmFeed-' + key, feedHtml(key));
          after();
        },
        function (er) {
          b.disabled = false;
          oops(er);
        }
      );
      return;
    }
    if (k === 'fresh') {
      b.disabled = true;
      feedGet('all').then(function () {
        S.fresh = 0;
        part('fmFresh', '');
        if (EL) EL.dispatchEvent(new CustomEvent('fm:fresh', { bubbles: true, detail: { n: 0 } }));
        part('fmFeed-all', feedHtml('all'));
        after();
      }, oops);
      return;
    }
    if (k === 'react' && p) {
      var kind = b.getAttribute('data-kind');
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); // at once, then the server's word
      call('POST', '/family/react', { post: p.id, kind: kind }).then(
        function (j) {
          swapPost(j.post, '[data-fm="react"][data-kind="' + kind + '"]');
        },
        function (er) {
          swapPost(p);
          oops(er);
        }
      );
      return;
    }
    if (k === 'comments' && p) {
      S.open[p.id] = !S.open[p.id];
      S.cbox[p.id] = true;
      part('fmP-' + p.id + '-c', cmtsHtml(p));
      return;
    }
    if (k === 'comment-open' && p) {
      S.cbox[p.id] = true;
      if (!$('#fmP-' + p.id + '-i')) part('fmP-' + p.id + '-c', cmtsHtml(p));
      var ci = $('#fmP-' + p.id + '-i');
      if (ci) ci.focus();
      return;
    }
    if (k === 'reply' && p) {
      var rid = b.getAttribute('data-id');
      S.reply[p.id] = rid;
      S.open[p.id] =
        S.open[p.id] ||
        !p.comments.slice(-2).some(function (c) {
          return c.id === rid || c.re === rid;
        });
      part('fmP-' + p.id + '-c', cmtsHtml(p));
      var ri = $('#fmP-' + p.id + '-i-' + rid);
      if (ri) ri.focus();
      return;
    }
    if (k === 'share' && p) return sharePost(p);
    if (k === 'del-post' && p) {
      if (!confirmIt('Delete this post? It can’t be brought back.')) return;
      call('DELETE', '/family/post?id=' + encodeURIComponent(p.id)).then(function () {
        dropPost(p);
        toast('Deleted');
      }, oops);
      return;
    }
    if (k === 'report-post' && p) {
      var why = W.prompt ? W.prompt('What’s wrong with this post? (optional)', '') : '';
      if (why === null) return;
      call('POST', '/family/report', { post: p.id, why: why || '' }).then(function () {
        dropPost(p);
        toast('Thank you. It’s hidden for you, and it will be looked at.');
      }, oops);
      return;
    }
    if ((k === 'del-cmt' || k === 'report-cmt') && p) {
      var cid = b.getAttribute('data-id');
      if (k === 'del-cmt' && !confirmIt('Delete this comment?')) return;
      (k === 'del-cmt'
        ? call('DELETE', '/family/comment?post=' + encodeURIComponent(p.id) + '&id=' + encodeURIComponent(cid))
        : call('POST', '/family/report', { post: p.id, comment: cid }).then(function () {
            toast('Thank you. It will be looked at.');
            return null;
          })
      ).then(function (j) {
        if (j && j.post) swapPost(j.post);
      }, oops);
      return;
    }
    if (k === 'report-user') {
      var w2 = W.prompt ? W.prompt('What’s wrong with this profile? (optional)', '') : '';
      if (w2 === null) return;
      call('POST', '/family/report', { user: b.getAttribute('data-id'), why: w2 || '' }).then(function () {
        toast('Thank you. It will be looked at.');
      }, oops);
      return;
    }
    if (k === 'block') {
      var nm = b.getAttribute('data-name');
      if (!confirmIt('Block ' + nm + '? You won’t see each other’s posts, comments, profiles or messages.')) return;
      call('POST', '/family/block', { user: b.getAttribute('data-id') }).then(function () {
        toast(nm + ' is blocked');
        F = {};
        if (S.view === 'person') S.view = 'pane';
        load(true);
      }, oops);
      return;
    }
    if (k === 'unblock') {
      call('DELETE', '/family/block?id=' + encodeURIComponent(b.getAttribute('data-id'))).then(function () {
        toast('Unblocked.');
        F = {};
        load(true);
      }, oops);
      return;
    }
    if (k === 'unfriend') {
      var n2 = b.getAttribute('data-name');
      if (!confirmIt('Remove ' + n2 + ' from your brothers and sisters?')) return;
      call('DELETE', '/family/friend?id=' + encodeURIComponent(b.getAttribute('data-id'))).then(function () {
        load(true);
      }, oops);
      return;
    }
    if (k === 'ask') return askFriend(b.getAttribute('data-id'), b);
    if (k === 'ask-no') {
      var aid = b.getAttribute('data-id');
      call('DELETE', '/family/ask?id=' + encodeURIComponent(aid)).then(function () {
        S.asks = S.asks.filter(function (a) {
          return a.id !== aid;
        });
        if (S.view === 'pane' && S.pane === 'people') drawMain();
        drawRails();
      }, oops);
      return;
    }
    if (k === 'nudge') {
      var li = b.closest('[data-person]'),
        to = li && li.getAttribute('data-person'),
        nk2 = b.getAttribute('data-kind');
      b.disabled = true;
      call('POST', '/family/nudge', { to: to, kind: nk2 }).then(
        function () {
          S.nudged[to + nk2] = 1;
          var f = S.friends.filter(function (x) {
            return x.id === to;
          })[0];
          toast(
            nk2 === 'pray'
              ? first(f && f.name) + ' will know you’re praying for them'
              : 'Sent. ' + first(f && f.name) + ' will see your encouragement.'
          );
          if (S.pane === 'people' && S.view === 'pane') drawMain();
        },
        function (er) {
          b.disabled = false;
          oops(er);
        }
      );
      return;
    }
    if (k === 'invite') {
      if (W.HTGNewFaith && typeof W.HTGNewFaith.invite === 'function') return W.HTGNewFaith.invite();
      if (navigator.share)
        navigator
          .share({ title: 'Join me in the Community', text: inviteText(), url: S.me.link })
          .catch(function () {});
      else copy(inviteText(), 'Your invite is copied. Paste it in a message.', 'Your code is ' + S.me.code);
      return;
    }
    if (k === 'invite-copy')
      return copy(
        W.HTGNewFaith ? W.HTGNewFaith.linkFor(S.me.code) : S.me.link,
        'Link copied. Send it to someone you’d like to read with.',
        'Your code is ' + S.me.code
      );
    if (k === 'newcode') {
      call('POST', '/family/code', {}).then(function (j) {
        S.me = j.me;
        drawMain();
        toast('Your new code is ' + j.me.code);
      }, oops);
      return;
    }
    if (k === 'add-yes' && S.add) return addFriend(S.add.code, b);
    if (k === 'add-no') {
      S.add = null;
      part('fmAdd', '');
      addr('#community');
      return;
    }
    if (k === 'mod') {
      var rep = b.closest('[data-rep]').getAttribute('data-rep');
      call('POST', '/family/moderate', { report: rep, action: b.getAttribute('data-act') }).then(function () {
        if (S.reports)
          S.reports = S.reports.filter(function (x) {
            return x.id !== rep;
          });
        var x = CH[S.churchId];
        if (x && x.data && x.data.reports)
          x.data.reports = x.data.reports.filter(function (y) {
            return y.id !== rep;
          });
        var li2 = b.closest('[data-rep]');
        if (li2) li2.parentNode.removeChild(li2);
        part('fmAdmin', adminHtml());
        toast(b.getAttribute('data-act') === 'hide' ? 'Hidden' : 'Shown again');
      }, oops);
      return;
    }
    if (k === 'open-group') return openGroup(b.getAttribute('data-code'), true);
    churchClick(k, b) || groupClick(k, b);
  }
  function churchData() {
    var x = CH[S.churchId];
    return x && x.data;
  }
  function churchClick(k, b) {
    if (k === 'church-join') {
      var id = b.getAttribute('data-id'),
        d0 = CH[id] && CH[id].data,
        body = { id: id };
      if (d0 && d0.viaCode && S.invite) body.code = S.invite.code;
      b.disabled = true;
      call('POST', '/family/church/join', body).then(
        function (j) {
          toast(
            j.church.member
              ? 'Welcome to ' + j.church.name + '!'
              : 'Asked. An admin of ' + j.church.name + ' will say yes.'
          );
          S.invite = null;
          S.find.list = (S.find.list || []).map(function (c) {
            return c.id === id ? Object.assign(c, { asked: j.church.asked, member: j.church.member }) : c;
          });
          S.meAt = 0;
          ensureMe().then(
            function () {
              drawRails();
              if (j.church.member) openChurch(id, false);
              else if (S.view === 'church' || S.pane === 'church')
                (loadChurch(id).then(null, function () {}), drawMain());
            },
            function () {}
          );
        },
        function (e) {
          b.disabled = false;
          oops(e);
        }
      );
      return true;
    }
    var d = churchData();
    if (!d) return false;
    var c = d.church;
    if (k === 'chtab') {
      CH[S.churchId].tab = b.getAttribute('data-tab');
      drawMain('[data-fm="chtab"][data-tab="' + CH[S.churchId].tab + '"]');
      return true;
    }
    if (k === 'church-invite') {
      var text = 'Join ' + c.name + ' in the Community in God’s Word (it’s free): ' + c.link;
      if (navigator.share) navigator.share({ title: 'Join ' + c.name, text: text, url: c.link }).catch(function () {});
      else copy(c.link, 'Link copied. Send it to your church family.', c.link);
      return true;
    }
    if (k === 'church-copy') {
      copy(c.link, 'Link copied. Send it to your church family.', c.link);
      return true;
    }
    if (k === 'church-code') {
      if (!confirmIt('Make a new invite link? The old one stops working.')) return true;
      call('POST', '/family/church/code', { id: c.id }).then(function (j) {
        d.church = j.church;
        drawMain();
        toast('A new link is ready');
      }, oops);
      return true;
    }
    if (k === 'church-leave') {
      if (!confirmIt('Leave ' + c.name + '? You won’t see its posts and plans any more.')) return true;
      call('POST', '/family/church/leave', { id: c.id }).then(function () {
        toast('You left ' + c.name);
        delete CH[c.id];
        delete F['c:' + c.id];
        S.churchId = '';
        S.meAt = 0;
        ensureMe().then(function () {
          goPane('church', false);
          drawRails();
        });
      }, oops);
      return true;
    }
    if (k === 'church-del') {
      if (!confirmIt('Delete ' + c.name + '’s page for everyone? Its posts and plans go too.')) return true;
      call('DELETE', '/family/church?id=' + encodeURIComponent(c.id)).then(function () {
        toast('The page is closed');
        delete CH[c.id];
        S.churchId = '';
        S.meAt = 0;
        ensureMe().then(function () {
          goPane('church', false);
          drawRails();
        });
      }, oops);
      return true;
    }
    if (k === 'ch-approve') {
      var uid = b.getAttribute('data-id'),
        yes = !!b.getAttribute('data-ok');
      call('POST', '/family/church/approve', { id: c.id, user: uid, ok: yes }).then(function () {
        d.requests = (d.requests || []).filter(function (r) {
          return r.id !== uid;
        });
        toast(yes ? 'Welcomed' : 'Declined');
        loadChurch(c.id);
        S.meAt = 0;
        ensureMe().then(drawRails, function () {});
      }, oops);
      return true;
    }
    if (k === 'ch-admin') {
      var on = b.getAttribute('data-on') === 'true';
      call('POST', '/family/church/admin', { id: c.id, user: b.getAttribute('data-id'), admin: on }).then(function () {
        toast(on ? 'They can look after the church’s page now' : 'No longer an admin');
        loadChurch(c.id);
      }, oops);
      return true;
    }
    if (k === 'ch-remove') {
      if (!confirmIt('Remove ' + b.getAttribute('data-name') + ' from ' + c.name + '?')) return true;
      call(
        'DELETE',
        '/family/church/member?id=' +
          encodeURIComponent(c.id) +
          '&user=' +
          encodeURIComponent(b.getAttribute('data-id'))
      ).then(function () {
        loadChurch(c.id);
      }, oops);
      return true;
    }
    if (k === 'cplan-join') {
      var g = (d.plans || []).filter(function (x) {
        return x.code === b.getAttribute('data-code');
      })[0];
      if (!g) return true;
      b.disabled = true;
      call('POST', '/family/group/join', { code: g.code, today: todayKey() }).then(
        function () {
          if (A && A.startPlan) A.startPlan(g.planId, g.def, g.start);
          toast('“' + g.name + '” is in your Plans. You’re reading it with ' + c.name + '.');
          S.meAt = 0;
          ensureMe().then(drawRails, function () {});
          loadChurch(c.id);
        },
        function (e) {
          b.disabled = false;
          oops(e);
        }
      );
      return true;
    }
    if (k === 'cplan-del') {
      if (!confirmIt('Remove this plan from ' + c.name + '? Its progress and talk go too.')) return true;
      call(
        'DELETE',
        '/family/church/plan?id=' +
          encodeURIComponent(c.id) +
          '&code=' +
          encodeURIComponent(b.getAttribute('data-code'))
      ).then(function () {
        loadChurch(c.id);
      }, oops);
      return true;
    }
    return false;
  }
  function groupClick(k, b) {
    var g = S.g,
      d = g && g.data;
    if (!d) return;
    var x = d.group;
    if (k === 'gshare') {
      var Sh = W.HTGBibleShare,
        o = { kind: 'plan', url: x.url, plan: { id: x.code, name: x.name, about: x.about } };
      if (Sh && Sh.open) Sh.open(o);
      else if (A && A.share) A.share(o);
      return;
    }
    if (k === 'join') {
      if (!acct()) {
        if (A && A.signIn) A.signIn();
        return;
      }
      b.disabled = true;
      call('POST', '/family/group/join', { code: x.code, today: todayKey() }).then(
        function () {
          var ok = A && A.startPlan ? A.startPlan(x.planId, x.def, x.church ? x.start : '') : false;
          toast(
            ok
              ? 'You’re reading “' + x.name + '” together'
              : 'You joined. This plan will be in Plans once the app has it.'
          );
          g.data = null;
          g.day = null;
          loadGroup();
          S.meAt = 0;
          ensureMe().then(
            function () {},
            function () {}
          );
        },
        function (e) {
          b.disabled = false;
          oops(e);
        }
      );
      return;
    }
    if (k === 'day') {
      g.day = Math.max(0, Math.min(x.days - 1, +b.getAttribute('data-day')));
      loadGroup();
      return;
    }
    if (k === 'gopen') {
      if (A && A.startPlan && !myPlan(x.planId)) A.startPlan(x.planId, x.def, x.church ? x.start : '');
      var p = myPlan(x.planId);
      if (p && p.kind === 'reading' && p.readings && p.readings[0]) {
        var r =
          p.readings.filter(function (y) {
            return !y.done;
          })[0] || p.readings[0];
        A.open({ b: r.b, c: r.c, v: r.v, e: r.e });
      } else location.hash = '#plan/' + x.planId + (p ? '/' + (p.day + 1) : '');
      return;
    }
    if (k === 'gdone') {
      var mp = myPlan(x.planId);
      call('POST', '/family/group/progress', { code: x.code, day: mp ? mp.day : g.day || 0, today: todayKey() }).then(
        function (j) {
          d.group = j.group;
          redrawGroup();
          toast('Marked read today. Well done!');
        },
        oops
      );
      return;
    }
    if (k === 'del-talk' || k === 'report-talk') {
      var id = b.getAttribute('data-id');
      (k === 'del-talk'
        ? call(
            'DELETE',
            '/family/group/talk?code=' + encodeURIComponent(x.code) + '&day=' + g.day + '&id=' + encodeURIComponent(id)
          )
        : call('POST', '/family/report', { group: x.code, day: g.day, talk: id }).then(function () {
            toast('Thank you. It will be looked at.');
            return null;
          })
      ).then(function (j) {
        if (j && j.talk) {
          d.talk = j.talk;
          part('fmTalk', talkHtml(j.talk.items));
        }
      }, oops);
      return;
    }
    if (k === 'gleave' || k === 'gend') {
      if (
        !confirmIt(
          k === 'gend'
            ? 'End “' + x.name + '” for everyone? Its talk goes too. Your own plan keeps going in Plans.'
            : 'Leave “' + x.name + '”? Your own plan keeps going in Plans.'
        )
      )
        return;
      (k === 'gend'
        ? call('DELETE', '/family/group?code=' + encodeURIComponent(x.code))
        : call('POST', '/family/group/leave', { code: x.code })
      ).then(function () {
        S.g = null;
        S.view = 'pane';
        S.pane = 'plans';
        addr('#community/plans', true);
        toast(k === 'gend' ? 'The plan has ended' : 'You left the plan');
        load(true);
      }, oops);
    }
  }
  function onSubmit(e) {
    var f = e.target.closest('[data-fm-form]');
    if (!f) return;
    e.preventDefault();
    var kind = f.getAttribute('data-fm-form'),
      btn = f.querySelector('[type="submit"]');
    if (kind === 'post') return submitPost(f);
    if (kind === 'join') return submitJoin(f, btn);
    if (kind === 'profile') return submitProfile(f, btn);
    if (kind === 'newchurch') {
      var nm = f.elements.name.value.trim(),
        city = f.elements.city.value.trim();
      if (nm.length < 3) return (toast('Write the church’s name.'), f.elements.name.focus());
      if (!city) return (toast('Add the town or city.'), f.elements.city.focus());
      btn.disabled = true;
      call('POST', '/family/church', {
        name: nm,
        city: city,
        site: f.elements.site.value,
        open: f.elements.open.checked,
      }).then(
        function (j) {
          toast(j.church.name + '’s page is ready. Invite your church with its link.');
          CH[j.church.id] = { data: null, tab: 'settings' };
          S.meAt = 0;
          ensureMe().then(function () {
            drawRails();
            openChurch(j.church.id, true);
          });
        },
        function (er) {
          btn.disabled = false;
          oops(er);
        }
      );
      return;
    }
    if (kind === 'church') {
      var d = churchData();
      if (!d) return;
      btn.disabled = true;
      call('PUT', '/family/church', {
        id: d.church.id,
        name: f.elements.name.value,
        city: f.elements.city.value,
        site: f.elements.site.value,
        open: f.elements.open.checked,
      }).then(
        function (j) {
          d.church = j.church;
          toast('Saved');
          S.meAt = 0;
          ensureMe().then(drawRails, function () {});
          drawMain();
        },
        function (er) {
          btn.disabled = false;
          oops(er);
        }
      );
      return;
    }
    if (kind === 'cplan') {
      var cd = churchData(),
        pid = f.elements.plan.value,
        cat = (A && A.catalog ? A.catalog() : []).filter(function (x) {
          return x.id === pid;
        })[0];
      if (!cd || !cat) return;
      btn.disabled = true;
      call('POST', '/family/church/plan', {
        id: cd.church.id,
        plan: { id: cat.id, name: cat.name, about: cat.about, days: cat.days, kind: cat.kind, def: cat.def },
        start: f.elements.start.value || todayKey(),
        today: todayKey(),
      }).then(
        function (j) {
          toast('“' + cat.name + '” is for ' + cd.church.name + ' now. Everyone gets it in their Plans.');
          call('POST', '/family/group/join', { code: j.group.code, today: todayKey() }).then(function () {
            if (A && A.startPlan) A.startPlan(cat.id, cat.def, j.group.start);
            S.meAt = 0;
            ensureMe().then(drawRails, function () {});
            loadChurch(cd.church.id);
          }, oops);
        },
        function (er) {
          btn.disabled = false;
          oops(er);
        }
      );
      return;
    }
    if (kind === 'add') {
      var code = f.elements.code.value.replace(/[^A-Za-z0-9]/g, '');
      if (code.length < 4) return toast('Type the code your brother or sister sent you.');
      return addFriend(code, btn);
    }
    if (kind === 'comment') {
      var p = postOf(f),
        t = f.elements.text.value.trim(),
        re = f.getAttribute('data-re') || '';
      if (!p || !t) return;
      btn.disabled = true;
      call('POST', '/family/comment', re ? { post: p.id, text: t, re: re } : { post: p.id, text: t }).then(
        function (j) {
          S.cbox[p.id] = true;
          delete S.reply[p.id];
          swapPost(j.post, re ? '' : '.fm-cmts > .fm-cform input');
        },
        function (er) {
          btn.disabled = false;
          oops(er);
        }
      );
      return;
    }
    if (kind === 'talk') {
      var g = S.g,
        tt = f.elements.text.value.trim();
      if (!g || !g.data || !tt) return;
      btn.disabled = true;
      call('POST', '/family/group/talk', { code: g.code, day: g.day || 0, text: tt }).then(
        function (j) {
          g.data.talk = j.talk;
          part('fmTalk', talkHtml(j.talk.items));
          f.elements.text.value = '';
          btn.disabled = false;
          f.elements.text.focus();
        },
        function (er) {
          btn.disabled = false;
          oops(er);
        }
      );
      return;
    }
    if (kind === 'group') {
      var id = f.elements.plan.value,
        cat2 = (A && A.catalog ? A.catalog() : []).filter(function (x) {
          return x.id === id;
        })[0];
      if (!cat2) return;
      btn.disabled = true;
      call('POST', '/family/group', {
        plan: { id: cat2.id, name: cat2.name, about: cat2.about, days: cat2.days, kind: cat2.kind, def: cat2.def },
        public: f.elements.public.checked,
        tell: f.elements.tell.checked,
        today: todayKey(),
      }).then(
        function (j) {
          if (A && A.startPlan && !cat2.active) A.startPlan(cat2.id);
          toast('“' + cat2.name + '” is ready. Invite your brothers and sisters.');
          S.groups.unshift(j.group);
          S.meAt = 0;
          openGroup(j.group.code, true);
          feedGet('all').then(null, function () {});
        },
        function (er) {
          btn.disabled = false;
          oops(er);
        }
      );
      return;
    }
    if (kind === 'ginvite') {
      var to = $$('input[name="to"]:checked', f).map(function (x) {
        return x.value;
      });
      if (!to.length) return toast('Choose who to invite.');
      btn.disabled = true;
      call('POST', '/family/group/invite', { code: S.g.code, to: to }).then(
        function (j) {
          toast(j.invited === 1 ? 'Invitation sent' : j.invited + ' invitations sent');
          f.reset();
          btn.disabled = false;
        },
        function (er) {
          btn.disabled = false;
          oops(er);
        }
      );
    }
  }
  var pendingPhoto = ''; // chosen in the join step, sent once joined
  function churchFrom(f) {
    var id = f.elements.churchId ? f.elements.churchId.value : '';
    if (id) return { id: id };
    var n = (f.elements.churchName && f.elements.churchName.value.trim()) || '';
    return n ? { name: n, city: (f.elements.churchCity && f.elements.churchCity.value.trim()) || '' } : null;
  }
  function submitJoin(f, btn) {
    var name = f.elements.name.value.trim();
    if (name.length < 2) {
      toast('Write the name you go by.');
      return f.elements.name.focus();
    }
    if (!f.elements.age13.checked) {
      toast('Please confirm you are 13 or older and agree to the Community rules.');
      return f.elements.age13.focus();
    }
    btn.disabled = true;
    var ch = churchFrom(f);
    // came by a friend's invite link: joining with it makes you brothers and sisters (they asked by sending it)
    var invited = (S.add && S.add.code) || nf('pendingInvite');
    call(
      'POST',
      '/family/join',
      invited ? { age13: true, rules: true, invite: invited, today: todayKey() } : { age13: true, rules: true }
    )
      .then(function (j) {
        if (j && j.friend) {
          S.add = null;
          nf('clearInvite');
          addr('#community');
          setTimeout(function () {
            toast('You and ' + first(j.friend.name) + ' are brothers and sisters now');
          }, 1800);
        }
        var b = { name: name };
        if (ch) b.church = ch;
        return call('PUT', '/family/profile', b);
      })
      .then(function () {
        return pendingPhoto ? sendPhoto(pendingPhoto).catch(oops) : null;
      })
      .then(
        function () {
          pendingPhoto = '';
          toast(
            ch && ch.id
              ? 'Welcome to the Community! Your church’s admins will say yes to you soon.'
              : 'Welcome to the Community!'
          );
          S.view = 'pane';
          S.pane = 'feed';
          return load();
        },
        function (e) {
          btn.disabled = false;
          oops(e);
        }
      );
  }
  function submitProfile(f, btn) {
    var name = f.elements.name.value.trim();
    if (name.length < 2) {
      toast('Write the name you go by.');
      return f.elements.name.focus();
    }
    btn.disabled = true;
    var ch = churchFrom(f);
    call('PUT', '/family/profile', {
      name: name,
      about: f.elements.about.value,
      place: f.elements.place.value,
      show: { place: f.elements.showPlace.checked, church: f.elements.showChurch.checked },
      church: ch,
    }).then(
      function (j) {
        S.profile = j.profile;
        toast(ch && ch.id && !mine(ch.id) ? 'Saved. You’ve asked to join your church.' : 'Saved');
        S.meAt = 0;
        F = {};
        ensureMe().then(function () {
          drawRails();
          openPerson(S.me.id, false);
          feedGet('all').then(null, function () {});
        });
      },
      function (e) {
        btn.disabled = false;
        oops(e);
      }
    );
  }
  function onChange(e) {
    var t = e.target,
      k = t.getAttribute && t.getAttribute('data-fm');
    if (k === 'photo-file' || k === 'church-photo') {
      var file = t.files && t.files[0];
      if (!file) return;
      cropPhoto(file).then(
        function (url) {
          previewPhoto(t, url);
          if (S.phase === 'ready' && !S.joined) {
            pendingPhoto = url;
            return;
          }
          var cd = k === 'church-photo' && churchData();
          sendPhoto(url, cd ? cd.church.id : '').then(function (j) {
            if (cd) {
              cd.church.photo = j.photo;
              toast('The church’s photo is updated');
            } else {
              if (S.profile) S.profile.photo = j.photo;
              toast('Your photo is updated');
            }
            S.meAt = 0;
            ensureMe().then(drawRails, function () {});
          }, oops);
        },
        function (er) {
          toast(er.message);
        }
      );
      t.value = '';
      return;
    }
    if (k === 'share-toggle') {
      call('PUT', '/family/me', { share: t.checked }).then(
        function (j) {
          S.me = j.me;
          local('stats', null);
          pushStats();
          toast(
            t.checked ? 'Your brothers and sisters can see your streak and plans' : 'Your streak and plans are private'
          );
        },
        function (er) {
          t.checked = !t.checked;
          oops(er);
        }
      );
    } else if (k === 'gpublic' && S.g && S.g.data) {
      call('PUT', '/family/group', { code: S.g.code, public: t.checked, today: todayKey() }).then(
        function (j) {
          S.g.data.group = j.group;
          redrawGroup();
          toast(
            j.group.public
              ? 'Public. Its page will be ready to share in a minute or two.'
              : 'Only brothers and sisters can join now'
          );
        },
        function (er) {
          t.checked = !t.checked;
          oops(er);
        }
      );
    } else if (k === 'daysel' && S.g) {
      S.g.day = +t.value;
      loadGroup();
    } else if (t.id === 'fmAud') {
      S.draft.aud = t.value;
      var lab = t.closest('.fm-aud');
      if (lab) lab.querySelector('.bx-ic').outerHTML = ic(audIcon(t.value));
    } else if (t.id === 'fmStudy') S.draft.study = t.value;
    else if (t.id === 'fmPlanSel' || t.id === 'fmCpSel') S.pick = t.value;
  }
  function onInput(e) {
    var t = e.target,
      k = t.getAttribute && t.getAttribute('data-fm');
    if (t.id === 'fmText') {
      S.draft.text = t.value;
      t.style.height = 'auto';
      t.style.height = Math.min(320, t.scrollHeight + 2) + 'px';
    } else if (k === 'find-q') {
      S.find.q = t.value.trim();
      S.find.list = null;
      part('fmFindRes', findResHtml());
      findChurches(S.find.q, function (l) {
        if (S.find.q !== t.value.trim()) return;
        S.find.list = l;
        part('fmFindRes', findResHtml());
      });
    } else if (k === 'church-q') {
      var fs = t.closest('.fm-chpick'),
        res = fs.querySelector('.fm-chres'),
        q = t.value.trim();
      if (!q) return (res.innerHTML = '');
      if (S.phase === 'ready' && !S.joined) {
        res.innerHTML = '';
        return;
      }
      findChurches(q, function (l) {
        if (t.value.trim() !== q) return;
        res.innerHTML = l.length
          ? l
              .slice(0, 6)
              .map(function (c) {
                return (
                  '<li><button type="button" class="fm-crow-b" data-fm="church-pick" data-id="' +
                  esc(c.id) +
                  '" data-name="' +
                  esc(c.name) +
                  '" data-city="' +
                  esc(c.city) +
                  '">' +
                  av(c, 36, true) +
                  '<span><b>' +
                  esc(c.name) +
                  '</b><small>' +
                  esc(c.city) +
                  ' · ' +
                  esc(plural(c.count, 'member', 'members')) +
                  '</small></span></button></li>'
                );
              })
              .join('')
          : '<li class="fm-small">New here: we’ll add it as you typed it.</li>';
      });
    }
  }
  function onKey(e) {
    if (e.key === 'Enter' && e.target.id === 'fmRef') {
      e.preventDefault();
      lookup();
    }
    if (e.key === 'Escape') {
      var m = e.target.closest && e.target.closest('details.fm-menu[open]');
      if (m) {
        m.open = false;
        m.querySelector('summary').focus();
      }
    }
  }

  /* ---------- for the app ---------- */
  function mount(el, api) {
    A = api || W.HTGBX || null;
    EL = el;
    el.addEventListener('click', onClick);
    el.addEventListener('submit', onSubmit);
    el.addEventListener('change', onChange);
    el.addEventListener('input', onInput);
    el.addEventListener('keydown', onKey);
    D.addEventListener('click', function (e) {
      // a menu closes when you tap elsewhere
      $$('details.fm-menu[open]').forEach(function (m) {
        if (!m.contains(e.target)) m.open = false;
      });
    });
    load();
  }
  // where the address points: #community, #community/feed|church|people|plans, #community/u/<id>, #community/me,
  // #community/church/<id>, #community/church/new, #community/c/<church invite code>, #community/add/<code>
  function parse(path) {
    // …/p/<post id> at the end: that post, brought into view and lit up (the Community box on the other tabs links here)
    var fp = /^(.*?)\/?\bp\/([\w-]{1,40})$/.exec(String(path || ''));
    if (fp) {
      S.focusPost = fp[2];
      path = fp[1];
    }
    var m = String(path || '')
      .replace(/^\/+/, '')
      .split('/');
    if (!m[0] || m[0] === 'feed') return { kind: 'pane', pane: 'feed' };
    if (m[0] === 'church' && m[1] === 'new') return { kind: 'newchurch' };
    if (m[0] === 'church' && m[1]) return { kind: 'church', id: m[1] };
    if (/^(church|people|plans)$/.test(m[0])) return { kind: 'pane', pane: m[0] };
    if (m[0] === 'messages') return { kind: 'pane', pane: 'messages', conv: m[1] || '' };
    if (m[0] === 'u' && m[1]) return { kind: 'person', id: m[1] };
    if (m[0] === 'me') return { kind: 'edit' };
    if (m[0] === 'c' && m[1]) return { kind: 'invite', code: m[1] };
    if (m[0] === 'add' && m[1]) return { kind: 'add', code: m[1] };
    return { kind: 'pane', pane: 'feed' };
  }
  // show(route): each time the tab opens (route from the address, or null)
  function show(r) {
    S.visible = true;
    if (r && r.kind === 'path') r = parse(r.path);
    if (r && r.kind === 'family') r = { kind: 'pane', pane: 'feed' };
    var ready = S.phase === 'ready' && S.joined;
    if (r && r.kind === 'add') {
      S.g = null;
      S.view = 'pane';
      S.pane = 'feed';
      S.add = { code: r.code.toUpperCase() };
      draw();
      if (ready) lookupAdd();
    } else if (r && r.kind === 'join') {
      if (!S.g || S.g.code !== r.code.toUpperCase()) openGroup(r.code, false);
    } else if (r && r.kind === 'invite') {
      S.g = null;
      S.invite = { code: r.code };
      S.view = 'church';
      S.churchId = '';
      draw();
      if (ready) loadInvite();
    } else if (r && r.kind === 'person') {
      S.g = null;
      if (ready) openPerson(r.id, false);
      else ((S.person = { id: r.id }), (S.view = 'person'));
    } else if (r && r.kind === 'edit') {
      S.g = null;
      S.view = 'edit';
      if (ready) draw();
    } else if (r && r.kind === 'newchurch') {
      S.g = null;
      S.view = 'newchurch';
      if (ready) draw();
    } else if (r && r.kind === 'church') {
      S.g = null;
      S.churchId = r.id;
      S.view = mine(r.id) ? 'pane' : 'church';
      if (mine(r.id)) S.pane = 'church';
      if (ready) {
        draw();
        loadChurch(r.id);
      }
    } else if (r && r.kind === 'pane') {
      S.g = null;
      S.view = 'pane';
      S.pane = r.pane;
      if (r.pane === 'messages') S.msgConv = r.conv || '';
      if (ready) goPane(r.pane, false);
    } else if (!r && ready && S.view === 'pane' && S.pane === 'messages') drawMain(); // back to the tab: Messages again
    if (S.phase === 'down' || (S.phase === 'out' && acct())) load();
    else if (S.phase === 'ready' && Date.now() - S.loadedAt > 60e3) load(true);
    else if (!r && EL && !$('#fmBody')) draw();
  }
  // pip(on): the Community is in the floating Community window (bible/src/app/36-pip.js), over the other tabs. It stays
  // live there (new posts are looked for), and scrolls inside the window instead of the page.
  function pip(on) {
    S.pip = !!on;
    S.visible = S.pip || !!(A && A.view && A.view() === 'family');
    if (!S.visible) clearTimeout(retryT);
  }
  // how many newer posts wait at the top of the feed (the window's badge)
  function fresh() {
    return S.fresh || 0;
  }
  function hash() {
    if (S.view === 'group' && S.g) return '#join/' + S.g.code;
    if (S.view === 'person' && S.person) return '#community/u/' + S.person.id;
    if (S.view === 'edit') return '#community/me';
    if (S.view === 'newchurch') return '#community/church/new';
    if (S.view === 'church' && S.invite) return '#community/c/' + S.invite.code;
    if (S.view === 'church' && S.churchId) return '#community/church/' + S.churchId;
    return paneHash();
  }
  function compose(o) {
    S.draft = {
      kind: 'verse',
      text: '',
      verse: o && o.verse,
      style: S.draft.style || 'night',
      study: '',
      aud: S.draft.aud || 'all',
    };
    S.g = null;
    S.view = 'pane';
    S.pane = 'feed';
    if (A && A.openTab) A.openTab('family');
    draw();
    var t = $('#fmText');
    if (t) {
      t.focus();
      t.scrollIntoView({ block: 'center' });
    }
  }
  // a chat open in Messages (bible/messages.js opens it here, from anywhere in the app)
  function messages(id) {
    S.msgConv = id || '';
    S.g = null;
    S.view = 'pane';
    S.pane = 'messages';
    if (A && A.openTab) A.openTab('family');
    if (S.phase === 'ready' && S.joined) {
      if ($('#fmMain')) drawMain();
      else draw();
      addr(paneHash(), true);
    }
  }
  function together(id) {
    S.pick = id;
    S.g = null;
    S.view = 'pane';
    S.pane = 'plans';
    if (A && A.openTab) A.openTab('family');
    draw();
    var s = $('#fmPlanSel');
    if (s) {
      s.focus();
      s.scrollIntoView({ block: 'center' });
    }
  }

  // The app's events: the tab showing, someone signing in or out, time with God (for plans read together).
  function wire() {
    var api = W.HTGBX;
    if (!api || typeof api.on !== 'function') return setTimeout(wire, 300);
    if (!A) A = api;
    api.on('tab', function (name) {
      S.visible = name === 'family' || !!S.pip;
      if (!S.visible) clearTimeout(retryT);
    });
    api.on('account', function (a) {
      if (!EL) return;
      if (a && a.token) load();
      else {
        F = {};
        CH = {};
        S.groups = [];
        S.churches = [];
        S.me = null;
        S.profile = null;
        signedOut();
      }
    });
    api.on('activity', onActivity);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', wire);
  else setTimeout(wire, 0);

  // mount(el, api)   the Community tab
  // show(route)      the tab opens: null, { kind: 'path', path } (after #community), or { kind: 'join' | 'add', code }
  // hash()           its address: #community… or #join/<code>
  // compose({ verse: { ref, text, ver, url } })   chosen verses, ready to post as a card
  // together(planId) start that plan with brothers and sisters
  // messages(convId) Messages, with that chat open (or the list)
  // pip(on)          the Community is in the floating Community window (or back in its tab)
  // fresh()          how many newer posts wait at the top of the feed
  W.HTGFamily = W.HTGCommunity = {
    mount: mount,
    show: show,
    hash: hash,
    compose: compose,
    together: together,
    messages: messages,
    pip: pip,
    fresh: fresh,
  };
})();
