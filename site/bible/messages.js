/* Messages in the Community (window.HTGMessages): one to one with brothers and sisters (and people from your church),
   group chats, and a chat for each plan read together. In the Community's Messages view (#community/messages):
   conversations on the left and the open one on the right; on a phone the list, and a chat full screen with Back.
   - A message: words (links made safe), a verse card (opens in the reader), or a note from Notes. Amen, a heart and
     praying hands. Unread counts, "Seen" in a one to one chat, Load earlier. Enter sends, Shift+Enter is a new line.
   - While a chat is open it asks for anything new every 5 seconds (every 30 when the page is hidden), and new messages
     from others are read out to screen readers (that chat only).
   - From anywhere in the app: discuss({ verse }) or discuss({ note }) asks who to send it to (a person, a group, or a
     new group), sends it as the first message, and opens the chat. dm(user), openPlan(code) open a chat.
   - Safety: report a message or the conversation, mute, leave, block (from a one to one). The privacy note says it
     plainly: private to the people in the chat, never public, not end-to-end encrypted, stored to run the service.
   It talks to the accounts server's /msg/ routes (accounts/messages.js). */
(function () {
  'use strict';
  if (window.HTGMessages) return;
  var W = window,
    D = document,
    SITE = 'https://heartturnglobal.org/bible/';
  var MAX = 2000;
  function server() {
    return String(W.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/+$/, '');
  }
  function app() {
    return W.HTGBX || null;
  }
  function acct() {
    try {
      var a = app() && app().account ? app().account() : null;
      return a && a.token ? a : null;
    } catch (e) {
      return null;
    }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(t) {
    if (app() && app().toast) app().toast(t);
  }
  var IC = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    group:
      '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c2.4.2 4.2 1.8 4.7 4.8"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    book: '<path d="M4 5c3-1.5 5.5-1.5 8 0v15c-2.5-1.5-5-1.5-8 0zM20 5c-3-1.5-5.5-1.5-8 0v15c2.5-1.5 5-1.5 8 0z"/>',
    note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    plan: '<path d="M7 3v4M17 3v4"/><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  };
  function ic(n) {
    return '<svg class="bx-ic" viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>';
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
  function av(x, size) {
    x = x || {};
    return (
      '<span class="fm-av s' +
      (size || 40) +
      '" style="--fm-h:' +
      hue(x.id || x.name || '') +
      '" aria-hidden="true">' +
      (x.photo
        ? '<img src="' +
          esc(server() + '/family/photo?id=' + encodeURIComponent(x.photo)) +
          '" alt="" loading="lazy" decoding="async" width="256" height="256">'
        : esc(initials(x.name))) +
      '</span>'
    );
  }
  // a conversation's picture: the person, a plan, or the first two faces of a group
  function convAv(c, size) {
    if (c.kind === 'dm') return av(c.people[0] || { name: c.name, id: c.with }, size);
    if (c.kind === 'plan')
      return (
        '<span class="fm-av s' +
        size +
        ' msg-av-ic" style="--fm-h:' +
        hue(c.id) +
        '" aria-hidden="true">' +
        ic('plan') +
        '</span>'
      );
    var a = c.people[0],
      b = c.people[1];
    if (!a) return '<span class="fm-av s' + size + ' msg-av-ic" aria-hidden="true">' + ic('group') + '</span>';
    return '<span class="msg-av2 s' + size + '" aria-hidden="true">' + av(a, 32) + (b ? av(b, 32) : '') + '</span>';
  }
  function first(n) {
    return String(n || '').split(' ')[0];
  }
  function plural(n, one, many) {
    return n + ' ' + (n === 1 ? one : many);
  }
  function clock(ms) {
    return new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
  function dayOf(ms) {
    var d = new Date(ms);
    return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
  }
  function dayName(ms) {
    var now = new Date(),
      d = new Date(ms);
    if (dayOf(ms) === dayOf(now.getTime())) return 'Today';
    if (dayOf(ms) === dayOf(now.getTime() - 864e5)) return 'Yesterday';
    if (now - d < 6 * 864e5) return d.toLocaleDateString(undefined, { weekday: 'long' });
    return d.toLocaleDateString(undefined, {
      month: 'long',
      day: 'numeric',
      year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    });
  }
  function short(ms) {
    var s = (Date.now() - ms) / 1000;
    if (s < 60) return 'now';
    if (dayOf(ms) === dayOf(Date.now())) return clock(ms);
    if (s < 6 * 86400) return new Date(ms).toLocaleDateString(undefined, { weekday: 'short' });
    return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  // the words, escaped first, then web links made into links that open on their own (and nothing else)
  function linkify(t) {
    return esc(t)
      .replace(/\bhttps?:\/\/[^\s<]+/g, function (u) {
        var trail = /(?:[.,!?;:)\]]|&quot;|&#39;)+$/.exec(u);
        trail = trail ? trail[0] : '';
        u = u.slice(0, u.length - trail.length);
        return '<a href="' + u + '" target="_blank" rel="noopener noreferrer nofollow ugc">' + u + '</a>' + trail;
      })
      .replace(/\n/g, '<br>');
  }

  /* ---------- talking to the server ---------- */
  function call(method, path, body) {
    var a = acct(),
      h = { 'Content-Type': 'application/json' };
    if (!a) return Promise.reject(Object.assign(new Error('Sign in to use Messages.'), { status: 401 }));
    h.Authorization = 'Bearer ' + a.token;
    var ctl = W.AbortController ? new AbortController() : null,
      stop = setTimeout(function () {
        if (ctl) ctl.abort();
      }, 20e3);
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
              if (!j) throw Object.assign(new Error(AWAY), { down: true, status: r.status });
              if (!r.ok)
                throw Object.assign(new Error(j.error || 'Something went wrong. Try again.'), { status: r.status });
              return j;
            });
        },
        function () {
          throw Object.assign(new Error(AWAY), { down: true });
        }
      )
      .finally(function () {
        clearTimeout(stop);
      });
  }
  var AWAY = 'We can’t reach Messages right now. Try again in a moment.';
  function oops(e) {
    toast((e && e.message) || 'Something went wrong. Try again.');
  }

  /* ---------- what is known ---------- */
  var M = {
    host: null, // the Messages view's box (in the Community)
    o: {}, // { route(hash, push), unread(n), person(id) }
    list: null, // conversations, newest first
    listErr: '',
    people: null, // who you can write to
    open: '', // the conversation that's open
    th: {}, // id → { conv, msgs, people, rev, more, err, busy }
    unread: 0,
    q: '',
  };
  var listT = null,
    pollT = null;
  function setUnread(n) {
    n = +n || 0;
    if (n === M.unread) return;
    M.unread = n;
    if (M.o.unread) M.o.unread(n);
  }
  function listGet() {
    return call('GET', '/msg/list').then(
      function (j) {
        M.list = j.convs || [];
        M.listErr = '';
        setUnread(j.unread);
        return M.list;
      },
      function (e) {
        M.listErr = e.message;
        throw e;
      }
    );
  }
  function peopleGet() {
    if (M.people) return Promise.resolve(M.people);
    return call('GET', '/msg/people').then(function (j) {
      M.people = j.people || [];
      setTimeout(function () {
        M.people = null; // asked for again after a while (new brothers and sisters)
      }, 5 * 60e3);
      return M.people;
    });
  }
  function convIn(c) {
    if (!c) return;
    var t = M.th[c.id] || (M.th[c.id] = { msgs: [], people: {}, rev: 0, more: false });
    t.conv = c;
    if (M.list) {
      var i = M.list.findIndex(function (x) {
        return x.id === c.id;
      });
      var short = {};
      for (var k in c) short[k] = c[k];
      if (i >= 0) M.list[i] = Object.assign(M.list[i], short);
    }
  }
  // the view is on the page and showing (not on another tab of the app)
  function live() {
    return !!(M.host && D.body.contains(M.host) && M.host.getClientRects().length);
  }
  // in the floating Community window (over the other tabs): a chat stays inside the window
  function inPip() {
    return !!(M.host && M.host.closest && M.host.closest('.bx-pip'));
  }

  /* ---------- drawing the view ---------- */
  function $(s, r) {
    return (r || M.host || D).querySelector(s);
  }
  function draw() {
    if (!live()) return;
    var open = M.open && M.th[M.open];
    M.host.innerHTML =
      '<div class="msg" data-open="' +
      (open ? 1 : 0) +
      '"><section class="msg-list bx-card" aria-labelledby="msgListH"><header class="msg-lh"><h2 id="msgListH">Messages</h2>' +
      '<button type="button" class="bx-btn ic msg-new" data-msg="new" aria-label="New message" title="New message">' +
      ic('plus') +
      '</button><button type="button" class="bx-btn msg-newg" data-msg="newgroup">' +
      ic('group') +
      '<span>New group</span></button></header>' +
      '<div class="msg-convs" id="msgConvs">' +
      listHtml() +
      '</div>' +
      privacyHtml() +
      '</section><section class="msg-th bx-card" id="msgTh" aria-label="Conversation">' +
      (open ? threadHtml(M.open) : emptyThreadHtml()) +
      '</section></div>';
    fit();
    if (open) {
      paintBody(true);
      lockPage(true);
    } else lockPage(false);
  }
  // on a wide screen the list and the chat fill the window below where they start (the composer always in view)
  function fit() {
    var el = M.host && M.host.querySelector('.msg');
    if (!el) return;
    if (W.matchMedia && W.matchMedia('(max-width: 760px)').matches) {
      el.style.height = '';
      return;
    }
    var top = Math.max(70, el.getBoundingClientRect().top);
    el.style.height = Math.max(480, Math.round(W.innerHeight - top - 16)) + 'px';
  }
  function privacyHtml() {
    return (
      '<p class="msg-priv">' +
      ic('lock') +
      '<span>Private to the people in each chat, never public. Not end-to-end encrypted: Heart Turn Global stores messages to run the service (and reads any that are reported).</span></p>'
    );
  }
  function listHtml() {
    if (M.list === null)
      return M.listErr
        ? '<p class="msg-quiet">' +
            esc(M.listErr) +
            ' <button type="button" class="fm-tiny" data-msg="retry">Try again</button></p>'
        : '<ul class="msg-cl msg-skel" aria-hidden="true"><li></li><li></li><li></li></ul>';
    if (!M.list.length)
      return (
        '<div class="msg-none">' +
        ic('chat') +
        '<p><b>No messages yet</b>Write to a brother or sister, or start a group to pray and read together.</p>' +
        '<button type="button" class="bx-btn bx-go" data-msg="new">' +
        ic('plus') +
        'New message</button></div>'
      );
    return (
      '<ul class="msg-cl">' +
      M.list
        .map(function (c) {
          var last = c.last ? (c.kind !== 'dm' || c.last.by === 'You' ? c.last.by + ': ' : '') + c.last.t : '';
          return (
            '<li><button type="button" class="msg-row' +
            (c.unread && !c.muted ? ' is-unread' : '') +
            '" data-msg="open" data-id="' +
            esc(c.id) +
            '" aria-current="' +
            (c.id === M.open ? 'true' : 'false') +
            '">' +
            convAv(c, 48) +
            '<span class="msg-rw"><span class="msg-rh"><b>' +
            esc(c.name) +
            '</b>' +
            (c.last
              ? '<time datetime="' + new Date(c.last.at).toISOString() + '">' + esc(short(c.last.at)) + '</time>'
              : '') +
            '</span><span class="msg-rs">' +
            (c.kind === 'plan' ? '<i class="msg-tag">Plan</i>' : '') +
            '<span>' +
            esc(last || (c.kind === 'dm' ? 'Say hello' : plural(c.count, 'person', 'people'))) +
            '</span>' +
            (c.muted ? '<i class="msg-muted" title="Muted">Muted</i>' : '') +
            (c.unread && !c.muted
              ? '<i class="fm-dot" aria-label="' + c.unread + ' unread">' + (c.unread > 99 ? '99+' : c.unread) + '</i>'
              : '') +
            '</span></span></button></li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }
  function emptyThreadHtml() {
    return (
      '<div class="msg-pick">' +
      ic('chat') +
      '<h3>Choose a conversation</h3><p>Or start one: talk over a verse, pray for each other, read a plan together.</p></div>'
    );
  }
  function subOf(c) {
    if (c.kind === 'dm') {
      var p = c.people[0];
      return p && p.church ? p.church.name : 'Brother or sister';
    }
    if (c.kind === 'plan') return 'Plan chat · ' + plural(c.count, 'reader', 'readers');
    return plural(c.count, 'person', 'people');
  }
  function threadHtml(id) {
    var t = M.th[id],
      c = t.conv;
    return (
      '<header class="msg-th-h"><button type="button" class="bx-btn ic msg-back" data-msg="back" aria-label="Back to messages">' +
      ic('back') +
      '</button>' +
      (c.kind === 'dm' && c.with
        ? '<button type="button" class="msg-who" data-msg="person" data-id="' + esc(c.with) + '">'
        : '<button type="button" class="msg-who" data-msg="info">') +
      convAv(c, 40) +
      '<span><b id="msgThH">' +
      esc(c.name) +
      '</b><small>' +
      esc(subOf(c)) +
      (c.muted ? ' · Muted' : '') +
      '</small></span></button><button type="button" class="bx-btn ic" data-msg="info" aria-label="About this chat" title="About this chat">' +
      ic('info') +
      '</button></header>' +
      '<div class="msg-body" id="msgBody" tabindex="-1" role="region" aria-labelledby="msgThH"></div>' +
      '<p class="vh" id="msgLive" aria-live="polite" aria-atomic="false"></p>' +
      composerHtml(c)
    );
  }
  function composerHtml(c) {
    if (c.kind === 'dm' && c.can === false) return '<p class="msg-closed">You can’t send messages here any more.</p>';
    return (
      '<form class="msg-comp" id="msgComp" data-msg-form="send"><div class="msg-vref" id="msgVref" hidden><label class="vh" for="msgRef">A verse to send</label>' +
      '<input id="msgRef" class="bx-field" autocomplete="off" placeholder="A verse, e.g. Romans 8:28"><button type="button" class="bx-btn bx-small" data-msg="vref-go">Add</button>' +
      '<button type="button" class="bx-btn ic bx-small" data-msg="vref-x" aria-label="Cancel">' +
      ic('x') +
      '</button></div><div class="msg-vchip" id="msgVchip" hidden></div>' +
      '<div class="msg-crow"><button type="button" class="bx-btn ic msg-addv" data-msg="vref" aria-label="Add a verse" title="Add a verse">' +
      ic('book') +
      '</button><label class="vh" for="msgText">Message</label><textarea id="msgText" rows="1" maxlength="' +
      MAX +
      '" placeholder="Message" enterkeyhint="send" aria-describedby="msgHint"></textarea>' +
      '<button type="submit" class="bx-btn ic bx-go msg-send" aria-label="Send">' +
      ic('send') +
      '</button></div><p class="vh" id="msgHint">Enter sends. Shift and Enter starts a new line.</p></form>'
    );
  }
  function reHtml(m) {
    var out = '',
      re = m.re || {};
    [
      ['amen', 'Amen', 'Amen'],
      ['heart', '❤️', 'Love'],
      ['pray', '🙏', 'Praying'],
    ].forEach(function (k) {
      var x = re[k[0]];
      if (!x || !x.n) return;
      var who = (x.mine ? ['You'] : []).concat(x.names || []);
      out +=
        '<button type="button" class="msg-re' +
        (k[0] === 'amen' ? ' is-word' : '') +
        '" data-msg="react" data-kind="' +
        k[0] +
        '" aria-pressed="' +
        !!x.mine +
        '" title="' +
        esc(k[2] + ': ' + who.join(', ')) +
        '" aria-label="' +
        esc(k[2] + ', ' + x.n + (x.mine ? ', including you' : '')) +
        '">' +
        esc(k[1]) +
        (x.n > 1 || k[0] !== 'amen' ? ' <b>' + x.n + '</b>' : '') +
        '</button>';
    });
    return out ? '<div class="msg-res">' + out + '</div>' : '';
  }
  function bubbleHtml(m) {
    if (m.del) return '<div class="msg-b is-del">Message removed</div>';
    var b = '';
    if (m.verse)
      b +=
        '<figure class="msg-verse"><blockquote><p>' +
        esc(m.verse.text) +
        '</p></blockquote><figcaption><b>' +
        esc(m.verse.ref) +
        '</b>' +
        (m.verse.ver ? ' <small>' + esc(m.verse.ver) + '</small>' : '') +
        '<button type="button" class="msg-open" data-msg="read" data-ref="' +
        esc(m.verse.ref) +
        '" data-url="' +
        esc(m.verse.url || '') +
        '">' +
        ic('book') +
        'Read in the Bible</button></figcaption></figure>';
    if (m.note)
      b +=
        '<div class="msg-note"><p class="msg-note-h">' +
        ic('note') +
        '<b>' +
        esc(m.note.title) +
        '</b></p><div class="msg-note-t' +
        ((m.text || '').length > 420 ? ' is-long' : '') +
        '">' +
        linkify(m.text || '') +
        '</div>' +
        ((m.text || '').length > 420
          ? '<button type="button" class="fm-tiny" data-msg="more-note" aria-expanded="false">Show all</button>'
          : '') +
        '</div>';
    else if (m.text) b += '<p class="msg-t">' + linkify(m.text) + '</p>';
    return (
      '<div class="msg-b' +
      (m.verse || m.note ? ' has-card' : '') +
      (m.hidden ? ' is-hidden' : '') +
      '">' +
      b +
      (m.hidden ? '<small class="msg-hid">Hidden while it’s looked at</small>' : '') +
      '</div>'
    );
  }
  function toolsHtml(m) {
    if (m.del || m.pending) return '';
    return (
      '<details class="msg-menu"><summary aria-label="React or more">' +
      ic('more') +
      '</summary><div class="msg-menu-b" role="group" aria-label="React"><span class="msg-reacts">' +
      '<button type="button" data-msg="react" data-kind="amen">Amen</button><button type="button" data-msg="react" data-kind="heart" aria-label="Love">❤️</button><button type="button" data-msg="react" data-kind="pray" aria-label="Praying">🙏</button></span>' +
      (m.mine
        ? '<button type="button" class="msg-mi" data-msg="del">Delete</button>'
        : '<button type="button" class="msg-mi" data-msg="report">Report</button>') +
      '</div></details>'
    );
  }
  function bodyHtml(id) {
    var t = M.th[id],
      c = t.conv,
      group = c.kind !== 'dm',
      out = '';
    if (t.err && !t.msgs.length) return '<p class="msg-quiet">' + esc(t.err) + '</p>';
    if (t.more)
      out +=
        '<div class="msg-earlier"><button type="button" class="bx-btn bx-small" data-msg="earlier"' +
        (t.busy ? ' disabled' : '') +
        '>Load earlier</button></div>';
    else if (t.loaded && t.msgs.length)
      out +=
        '<p class="msg-start">' +
        esc(c.kind === 'dm' ? 'The start of your messages with ' + first(c.name) : 'The start of ' + c.name) +
        '</p>';
    if (!t.loaded) return '<ul class="msg-skel msg-skel-th" aria-hidden="true"><li></li><li></li><li></li></ul>';
    if (!t.msgs.length)
      out +=
        '<div class="msg-hello">' +
        convAv(c, 64) +
        '<p><b>' +
        esc(c.name) +
        '</b>' +
        esc(
          c.kind === 'plan'
            ? 'Talk over the readings with everyone reading this plan.'
            : 'Say hello, share a verse, or ask how you can pray.'
        ) +
        '</p></div>';
    var lastMine = 0;
    t.msgs.forEach(function (m) {
      if (m.mine && !m.pending && !m.del) lastMine = m.n;
    });
    var prev = null;
    t.msgs.forEach(function (m, i) {
      var next = t.msgs[i + 1];
      if (!prev || dayOf(prev.at) !== dayOf(m.at))
        out += '<p class="msg-day"><span>' + esc(dayName(m.at)) + '</span></p>';
      var startRun = !prev || prev.by !== m.by || m.at - prev.at > 5 * 60e3 || dayOf(prev.at) !== dayOf(m.at);
      var endRun = !next || next.by !== m.by || next.at - m.at > 5 * 60e3 || dayOf(next.at) !== dayOf(m.at);
      var who = t.people[m.by] || { id: m.by, name: 'Someone' };
      out +=
        '<div class="msg-m' +
        (m.mine ? ' is-mine' : '') +
        (startRun ? ' is-start' : '') +
        (endRun ? ' is-end' : '') +
        (m.pending ? ' is-pending' : '') +
        '" id="msgM-' +
        m.n +
        '" data-n="' +
        m.n +
        '">' +
        (!m.mine && group
          ? '<span class="msg-mav">' +
            (endRun
              ? '<button type="button" class="msg-avb" data-msg="person" data-id="' +
                esc(m.by) +
                '" tabindex="-1" aria-hidden="true">' +
                av(who, 32) +
                '</button>'
              : '') +
            '</span>'
          : '') +
        '<div class="msg-col">' +
        (!m.mine && group && startRun ? '<p class="msg-by">' + esc(who.name) + '</p>' : '') +
        '<span class="vh">' +
        esc(m.mine ? 'You' : who.name) +
        ', ' +
        esc(clock(m.at)) +
        ': </span>' +
        bubbleHtml(m) +
        reHtml(m) +
        (endRun
          ? '<p class="msg-time"><time datetime="' +
            new Date(m.at).toISOString() +
            '">' +
            esc(m.pending ? (m.failed ? 'Not sent' : 'Sending…') : clock(m.at)) +
            '</time>' +
            (m.mine && c.kind === 'dm' && m.n === lastMine && c.seen >= m.n ? ' · Seen' : '') +
            '</p>'
          : '') +
        '</div>' +
        toolsHtml(m) +
        '</div>';
      prev = m;
    });
    return out;
  }
  // the messages, keeping the place: at the bottom stays at the bottom, older ones come in above without a jump
  function paintBody(toEnd, keepFromBottom) {
    var b = $('#msgBody');
    if (!b || !M.open || !M.th[M.open]) return;
    var atEnd = b.scrollHeight - b.scrollTop - b.clientHeight < 80,
      fromBottom = b.scrollHeight - b.scrollTop;
    b.innerHTML = bodyHtml(M.open);
    if (keepFromBottom) b.scrollTop = b.scrollHeight - fromBottom;
    else if (toEnd || atEnd) b.scrollTop = b.scrollHeight;
  }
  function paintList() {
    var l = $('#msgConvs');
    if (l) l.innerHTML = listHtml();
  }
  function paintHead() {
    var th = $('#msgTh');
    if (!th || !M.open || !M.th[M.open]) return;
    var h = th.querySelector('.msg-th-h');
    var tmp = D.createElement('div');
    tmp.innerHTML = threadHtml(M.open);
    if (h) h.replaceWith(tmp.querySelector('.msg-th-h'));
  }
  // a chat full screen on a phone: the page behind it stays still
  function lockPage(on) {
    var phone = W.matchMedia && W.matchMedia('(max-width: 760px)').matches;
    D.documentElement.classList.toggle('msg-lock', !!(on && phone && live() && !inPip()));
  }

  /* ---------- opening a chat, and keeping it fresh ---------- */
  function openConv(id, push, focus) {
    if (!id) return;
    var t = M.th[id] || (M.th[id] = { msgs: [], people: {}, rev: 0, more: false });
    M.open = id;
    if (M.o.route) M.o.route('#community/messages/' + id, push);
    if (!t.conv) {
      var c = (M.list || []).filter(function (x) {
        return x.id === id;
      })[0];
      if (c) t.conv = c;
    }
    if (t.conv) draw();
    fetchConv(id, true).then(function () {
      if (!t.conv) return;
      if (!$('#msgBody')) draw();
      paintHead();
      paintBody(true);
      paintList();
      if (focus !== false) {
        var x = $('#msgText');
        if (x && !(W.matchMedia && W.matchMedia('(pointer: coarse)').matches)) x.focus();
      }
    });
    poll();
  }
  function closeConv(push) {
    M.open = '';
    clearTimeout(pollT);
    if (M.o.route) M.o.route('#community/messages', push);
    draw();
  }
  function merge(t, msgs) {
    var byN = {};
    t.msgs.forEach(function (m) {
      if (!m.pending) byN[m.n] = m;
    });
    msgs.forEach(function (m) {
      byN[m.n] = m;
    });
    var pend = t.msgs.filter(function (m) {
      return m.pending;
    });
    t.msgs = Object.keys(byN)
      .map(function (k) {
        return byN[k];
      })
      .sort(function (a, z) {
        return a.n - z.n;
      })
      .concat(pend);
  }
  function lastN(t) {
    var n = 0;
    t.msgs.forEach(function (m) {
      if (!m.pending && m.n > n) n = m.n;
    });
    return n;
  }
  function fetchConv(id, first) {
    var t = M.th[id],
      vis = !D.hidden && live() && M.open === id;
    var q = '/msg/conv?id=' + encodeURIComponent(id) + (vis ? '&read=1' : '');
    if (!first && t.loaded) q += '&rev=' + t.rev + '&after=' + lastN(t);
    return call('GET', q).then(
      function (j) {
        if (j.same) return false;
        var before = lastN(t);
        Object.assign(t.people, j.people || {});
        convIn(j.conv);
        if (first || !t.loaded) {
          t.msgs = (j.msgs || []).concat(
            t.msgs.filter(function (m) {
              return m.pending;
            })
          );
          t.more = !!j.more;
        } else merge(t, j.msgs || []);
        t.rev = j.rev;
        t.loaded = true;
        t.err = '';
        if (vis && j.conv) {
          j.conv.unread = 0;
          if (M.list) {
            var row = M.list.filter(function (x) {
              return x.id === id;
            })[0];
            if (row) row.unread = 0;
            setUnread(
              M.list.reduce(function (n, x) {
                return n + (x.muted ? 0 : x.unread || 0);
              }, 0)
            );
          }
        }
        if (!first && before) announce(t, before);
        return true;
      },
      function (e) {
        t.err = e.message;
        if (e.status === 404) {
          t.loaded = true;
          t.gone = true;
          if (M.list)
            M.list = M.list.filter(function (x) {
              return x.id !== id;
            });
        }
        throw e;
      }
    );
  }
  // new messages from others in the open chat, read out once (only that chat, never on first opening it)
  function announce(t, before) {
    var news = t.msgs.filter(function (m) {
      return m.n > before && !m.mine && !m.pending && !m.del;
    });
    var el = $('#msgLive');
    if (!news.length || !el) return;
    var m = news[news.length - 1],
      who = (t.people[m.by] || {}).name || 'Someone';
    el.textContent =
      (news.length > 1 ? news.length + ' new messages. ' : '') +
      who +
      ': ' +
      (m.verse ? m.verse.ref + '. ' : '') +
      String(m.text || '').slice(0, 200);
  }
  // every 5 s while a chat is open and the page is showing; every 30 s while hidden; not at all once it's closed
  function poll() {
    clearTimeout(pollT);
    pollT = setTimeout(
      function () {
        if (!live() || !M.open || !acct()) return;
        var id = M.open;
        fetchConv(id, false).then(
          function (changed) {
            var t = M.th[id],
              b = $('#msgBody'),
              busy = b && (b.querySelector('details[open]') || (b.contains(D.activeElement) && D.activeElement !== b));
            if (t && (changed || t.later) && M.open === id) {
              // not while a message's menu is open or a button in the chat has focus: next time
              t.later = !!busy;
              if (!busy) {
                paintBody(false);
                paintHead();
              }
            }
            poll();
          },
          function (e) {
            if (e.status === 404 && M.open === id) {
              toast('That conversation isn’t open to you any more.');
              closeConv(false);
              return;
            }
            poll();
          }
        );
      },
      D.hidden ? 30e3 : 5e3
    );
  }
  // the list: on opening, every 20 s while the view shows, and after sending
  function listLoop() {
    clearTimeout(listT);
    listT = setTimeout(function () {
      if (!live() || !acct()) return;
      if (D.hidden) return listLoop();
      listGet().then(
        function () {
          paintList();
          listLoop();
        },
        function () {
          listLoop();
        }
      );
    }, 20e3);
  }
  D.addEventListener('visibilitychange', function () {
    if (!D.hidden && live() && M.open) {
      // back to the page: catch up at once
      fetchConv(M.open, false).then(function (ch) {
        if (ch) paintBody(false);
        poll();
      }, poll);
    }
  });

  /* ---------- sending ---------- */
  var pendingVerse = null; // a verse added in the composer
  function send(form) {
    var id = M.open,
      t = M.th[id],
      ta = $('#msgText'),
      text = ta ? ta.value.trim() : '';
    if (!t || (!text && !pendingVerse)) return;
    if (text.length > MAX) return toast('That’s a little long. Keep it under ' + MAX + ' characters.');
    var body = { id: id, text: text };
    if (pendingVerse) body.verse = pendingVerse;
    var tmp = {
      n: lastN(t) + 0.5,
      pending: true,
      mine: true,
      by: 'me',
      at: Date.now(),
      text: text,
      verse: pendingVerse,
      re: {},
    };
    t.msgs.push(tmp);
    ta.value = '';
    grow(ta);
    var v = pendingVerse;
    setVerse(null);
    paintBody(true);
    sendBody(t, body, tmp).catch(function (e) {
      t.msgs = t.msgs.filter(function (m) {
        return m !== tmp;
      });
      if (M.open === id) {
        paintBody(false);
        var x = $('#msgText');
        if (x && !x.value) {
          x.value = text;
          grow(x);
        }
        if (v) setVerse(v);
      }
      oops(e);
    });
  }
  function sendBody(t, body, tmp) {
    return call('POST', '/msg/send', body).then(function (j) {
      if (tmp)
        t.msgs = t.msgs.filter(function (m) {
          return m !== tmp;
        });
      Object.assign(t.people, j.people || {});
      merge(t, [j.msg]);
      if (j.conv) {
        var keep = t.conv;
        j.conv.people = keep ? keep.people : j.conv.people;
        convIn(Object.assign({}, keep || {}, j.conv, { people: (keep || j.conv).people }));
      }
      if (M.open === t.conv.id) paintBody(true);
      listGet().then(paintList, function () {});
      return j;
    });
  }
  function grow(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(160, ta.scrollHeight) + 'px';
  }
  function setVerse(v) {
    pendingVerse = v;
    var c = $('#msgVchip');
    if (!c) return;
    c.hidden = !v;
    c.innerHTML = v
      ? ic('book') +
        '<span><b>' +
        esc(v.ref) +
        '</b> ' +
        esc(v.text.slice(0, 90)) +
        (v.text.length > 90 ? '…' : '') +
        '</span><button type="button" class="bx-btn ic bx-small" data-msg="vchip-x" aria-label="Remove the verse">' +
        ic('x') +
        '</button>'
      : '';
  }
  // a verse typed by its reference, in the reader's version
  function verseFrom(ref) {
    var A = app();
    var r = A && A.parseRef ? A.parseRef(ref) : null;
    if (!r) return Promise.reject(new Error('We couldn’t find that verse. Try “John 3:16”.'));
    var v = A.version ? A.version() : { id: 'BSB', short: 'BSB' };
    return A.verseTexts([r]).then(function (t) {
      if (!t || !t[0]) throw new Error('That verse couldn’t be loaded just now.');
      return {
        ref: A.refLabel(r),
        text: String(t[0]).replace(/\s+/g, ' ').trim().slice(0, 1500),
        ver: v.short,
        url: SITE + '#/' + encodeURIComponent(v.id) + '/' + r.b + '/' + r.c + (r.v ? '/' + r.v : ''),
      };
    });
  }

  /* ---------- the dialog: who to send to, a new group, people to add, about a chat ---------- */
  var G = null; // { mode: pick | group | add | info, payload?, id?, sel: {}, q, name, err, busy }
  function dlgEl() {
    var d = D.getElementById('msgDlg');
    if (!d) {
      d = D.createElement('dialog');
      d.id = 'msgDlg';
      d.className = 'bx-pg msg-dlg';
      d.setAttribute('aria-labelledby', 'msgDlgH');
      (D.getElementById('bx') || D.body).appendChild(d);
      d.addEventListener('click', dlgClick);
      d.addEventListener('input', dlgInput);
      d.addEventListener('submit', dlgSubmit);
      d.addEventListener('close', function () {
        G = null;
      });
      d.addEventListener('click', function (e) {
        if (e.target === d) d.close(); // a tap outside closes it
      });
    }
    return d;
  }
  function dlgOpen(g) {
    G = Object.assign({ sel: {}, q: '', name: '', err: '' }, g);
    var d = dlgEl();
    dlgDraw();
    if (!d.open) {
      if (d.showModal) d.showModal();
      else d.setAttribute('open', '');
    }
    if (G.mode !== 'info')
      peopleGet().then(dlgDraw, function (e) {
        if (G) {
          G.err = e.message;
          dlgDraw();
        }
      });
    if (G.mode === 'pick' && M.list === null) listGet().then(dlgDraw, function () {});
    setTimeout(function () {
      var f = d.querySelector('[data-autofocus]');
      if (f) f.focus();
    }, 30);
  }
  function dlgClose() {
    var d = D.getElementById('msgDlg');
    if (d && d.open) d.close();
    G = null;
  }
  function payloadHtml(p) {
    if (!p) return '';
    if (p.verse)
      return (
        '<figure class="msg-verse msg-dlg-pv"><blockquote><p>' +
        esc(p.verse.text.slice(0, 280)) +
        (p.verse.text.length > 280 ? '…' : '') +
        '</p></blockquote><figcaption><b>' +
        esc(p.verse.ref) +
        '</b> <small>' +
        esc(p.verse.ver || '') +
        '</small></figcaption></figure>'
      );
    if (p.note)
      return (
        '<div class="msg-note msg-dlg-pv"><p class="msg-note-h">' +
        ic('note') +
        '<b>' +
        esc(p.note.title) +
        '</b></p><div class="msg-note-t is-long">' +
        esc(String(p.note.text || '').slice(0, 300)) +
        '</div></div>'
      );
    return '';
  }
  function match(x) {
    var q = G.q.trim().toLowerCase();
    return !q || String(x.name).toLowerCase().indexOf(q) >= 0;
  }
  function personRow(p, mode) {
    var sub = p.friend ? 'Brother or sister' : p.from ? 'From ' + p.from : p.church ? p.church.name : '';
    if (mode === 'check')
      return (
        '<li><label class="msg-prow">' +
        '<input type="checkbox" data-msgd="sel" value="' +
        esc(p.id) +
        '"' +
        (G.sel[p.id] ? ' checked' : '') +
        '>' +
        av(p, 40) +
        '<span><b>' +
        esc(p.name) +
        '</b><small>' +
        esc(sub) +
        '</small></span><i class="msg-check" aria-hidden="true">' +
        ic('check') +
        '</i></label></li>'
      );
    return (
      '<li><button type="button" class="msg-prow" data-msgd="to-person" data-id="' +
      esc(p.id) +
      '"' +
      (G.busy ? ' disabled' : '') +
      '>' +
      av(p, 40) +
      '<span><b>' +
      esc(p.name) +
      '</b><small>' +
      esc(sub) +
      '</small></span></button></li>'
    );
  }
  function dlgDraw() {
    if (!G) return;
    var d = dlgEl(),
      h = '',
      title = '';
    var ppl = M.people;
    if (G.mode === 'pick') {
      title = G.payload ? (G.payload.verse ? 'Discuss with…' : 'Send to…') : 'New message';
      var groups = (M.list || []).filter(function (c) {
        return c.kind !== 'dm' && match(c);
      });
      h +=
        payloadHtml(G.payload) +
        (G.payload
          ? '<label class="fm-lab" for="msgDlgSay">Add a few words <span class="fm-opt">(optional)</span></label><textarea id="msgDlgSay" class="msg-say" rows="2" maxlength="1000" data-msgd="say" placeholder="What stood out to you?">' +
            esc(G.say || '') +
            '</textarea>'
          : '') +
        '<div class="msg-find">' +
        ic('search') +
        '<label class="vh" for="msgDlgQ">Find a person or group</label><input id="msgDlgQ" type="search" data-msgd="q" autocomplete="off" placeholder="Find a person or group" value="' +
        esc(G.q) +
        '"' +
        (G.payload ? '' : ' data-autofocus') +
        '></div>' +
        '<button type="button" class="msg-prow msg-prow-new" data-msgd="to-new">' +
        '<span class="fm-av s40 msg-av-ic" aria-hidden="true">' +
        ic('group') +
        '</span><span><b>Start a new group</b><small>Choose brothers and sisters, and give it a name</small></span></button>' +
        (groups.length
          ? '<h3 class="msg-dh">Groups and plans</h3><ul class="msg-pl">' +
            groups
              .map(function (c) {
                return (
                  '<li><button type="button" class="msg-prow" data-msgd="to-conv" data-id="' +
                  esc(c.id) +
                  '"' +
                  (G.busy ? ' disabled' : '') +
                  '>' +
                  convAv(c, 40) +
                  '<span><b>' +
                  esc(c.name) +
                  '</b><small>' +
                  esc(subOf(c)) +
                  '</small></span></button></li>'
                );
              })
              .join('') +
            '</ul>'
          : '') +
        '<h3 class="msg-dh">People</h3>' +
        (ppl === null
          ? G.err
            ? '<p class="msg-quiet">' + esc(G.err) + '</p>'
            : '<ul class="msg-skel msg-pl" aria-hidden="true"><li></li><li></li></ul>'
          : ppl.filter(match).length
            ? '<ul class="msg-pl">' +
              ppl
                .filter(match)
                .map(function (p) {
                  return personRow(p, 'go');
                })
                .join('') +
              '</ul>'
            : '<p class="msg-quiet">' +
              (ppl.length
                ? 'No one by that name.'
                : 'Add brothers and sisters (or join your church) and you can write to them here.') +
              '</p>');
    } else if (G.mode === 'group' || G.mode === 'add') {
      var inConv = {};
      if (G.mode === 'add' && M.th[G.id])
        (M.th[G.id].conv.people || []).forEach(function (p) {
          inConv[p.id] = 1;
        });
      var can = (ppl || []).filter(function (p) {
        return !inConv[p.id];
      });
      var n = Object.keys(G.sel).length;
      title = G.mode === 'add' ? 'Add people' : 'New group';
      h +=
        payloadHtml(G.payload) +
        '<form data-msgd-form="' +
        G.mode +
        '">' +
        (G.mode === 'group'
          ? '<label class="fm-lab" for="msgDlgName">Group name</label><input id="msgDlgName" class="bx-field msg-in" maxlength="60" required data-msgd="name" placeholder="e.g. Tuesday prayer" value="' +
            esc(G.name) +
            '" data-autofocus>'
          : '') +
        '<fieldset class="msg-fs"><legend class="fm-lab">' +
        (G.mode === 'group' ? 'Who’s in it' : 'Choose who to add') +
        '</legend><div class="msg-find">' +
        ic('search') +
        '<label class="vh" for="msgDlgQ2">Find a person</label><input id="msgDlgQ2" type="search" data-msgd="q" autocomplete="off" placeholder="Find a person" value="' +
        esc(G.q) +
        '"' +
        (G.mode === 'add' ? ' data-autofocus' : '') +
        '></div>' +
        (ppl === null
          ? '<ul class="msg-skel msg-pl" aria-hidden="true"><li></li><li></li></ul>'
          : can.length
            ? '<ul class="msg-pl">' +
              can
                .filter(function (p) {
                  return match(p) || G.sel[p.id];
                })
                .map(function (p) {
                  return personRow(p, 'check');
                })
                .join('') +
              '</ul>'
            : '<p class="msg-quiet">' +
              (G.mode === 'add'
                ? 'Everyone you can add is already here.'
                : 'Add brothers and sisters first, then start a group with them.') +
              '</p>') +
        '</fieldset>' +
        (G.err ? '<p class="msg-err" role="alert">' + esc(G.err) + '</p>' : '') +
        '<div class="msg-dacts"><button type="button" class="bx-btn" data-msgd="cancel">Cancel</button><button type="submit" class="bx-btn bx-go"' +
        (n && !G.busy ? '' : ' disabled') +
        '>' +
        (G.mode === 'add' ? 'Add ' + (n ? n : '') : 'Create group' + (n ? ' (' + (n + 1) + ')' : '')) +
        '</button></div></form>';
    } else if (G.mode === 'info') {
      var t = M.th[G.id],
        c = t && t.conv;
      if (!c) return dlgClose();
      title = c.kind === 'dm' ? c.name : c.kind === 'plan' ? 'Plan chat' : 'About this group';
      h +=
        '<div class="msg-info-top">' +
        convAv(c, 64) +
        '<p><b>' +
        esc(c.name) +
        '</b><small>' +
        esc(subOf(c)) +
        '</small></p></div>';
      if (c.owner)
        h +=
          '<form class="msg-rename" data-msgd-form="rename"><label class="fm-lab" for="msgDlgRn">Group name</label><div class="fm-row"><input id="msgDlgRn" class="bx-field msg-in" maxlength="60" required value="' +
          esc(c.name) +
          '"><button type="submit" class="bx-btn">Save</button></div></form>';
      if (c.kind !== 'dm')
        h +=
          '<h3 class="msg-dh">' +
          esc(plural(c.count, 'person', 'people')) +
          '</h3><ul class="msg-pl"><li><div class="msg-prow is-me"><span class="msg-you">You</span></div></li>' +
          (c.people || [])
            .map(function (p) {
              return (
                '<li class="msg-mem"><button type="button" class="msg-prow" data-msgd="person" data-id="' +
                esc(p.id) +
                '">' +
                av(p, 40) +
                '<span><b>' +
                esc(p.name) +
                '</b><small>' +
                esc(p.church ? p.church.name : '') +
                '</small></span></button>' +
                (c.owner
                  ? '<button type="button" class="fm-tiny" data-msgd="remove" data-id="' +
                    esc(p.id) +
                    '" data-name="' +
                    esc(p.name) +
                    '">Remove</button>'
                  : '') +
                '</li>'
              );
            })
            .join('') +
          '</ul>' +
          (c.owner
            ? '<button type="button" class="fm-link-btn" data-msgd="add">' + ic('plus') + 'Add people</button>'
            : c.by
              ? '<p class="fm-small">Started by ' + esc(c.by) + '.</p>'
              : '');
      h +=
        '<div class="msg-info-acts">' +
        (c.kind === 'dm'
          ? '<button type="button" class="bx-btn" data-msgd="person" data-id="' +
            esc(c.with) +
            '">View profile</button>'
          : '') +
        '<button type="button" class="bx-btn" data-msgd="mute" aria-pressed="' +
        !!c.muted +
        '">' +
        (c.muted ? 'Unmute' : 'Mute') +
        '</button>' +
        (c.kind !== 'dm'
          ? '<button type="button" class="bx-btn" data-msgd="leave">' +
            (c.kind === 'plan' ? 'Leave this chat' : 'Leave group') +
            '</button>'
          : '') +
        '<button type="button" class="bx-btn" data-msgd="report-conv">Report conversation</button>' +
        (c.kind === 'dm'
          ? '<button type="button" class="bx-btn fm-danger" data-msgd="block" data-id="' +
            esc(c.with) +
            '" data-name="' +
            esc(c.name) +
            '">Block ' +
            esc(first(c.name)) +
            '</button>'
          : '') +
        '</div>' +
        (c.kind === 'plan'
          ? '<p class="fm-small">Everyone reading this plan is in its chat. Leaving the plan leaves the chat too.</p>'
          : '') +
        privacyHtml();
    }
    d.innerHTML =
      '<div class="msg-dlg-in"><header class="msg-dlg-h"><h2 id="msgDlgH">' +
      esc(title) +
      '</h2><button type="button" class="bx-btn ic" data-msgd="cancel" aria-label="Close">' +
      ic('x') +
      '</button></header><div class="msg-dlg-b">' +
      h +
      '</div></div>';
  }
  function dlgInput(e) {
    var k = e.target.getAttribute('data-msgd');
    if (!G) return;
    if (k === 'q') {
      G.q = e.target.value;
      var pos = e.target.selectionStart;
      var idq = e.target.id;
      dlgDraw();
      var f = D.getElementById(idq);
      if (f) {
        f.focus();
        try {
          f.setSelectionRange(pos, pos);
        } catch (er) {
          /* a search box */
        }
      }
    } else if (k === 'say') G.say = e.target.value;
    else if (k === 'name') G.name = e.target.value;
    else if (k === 'sel') {
      if (e.target.checked) G.sel[e.target.value] = 1;
      else delete G.sel[e.target.value];
      var btn = dlgEl().querySelector('button[type="submit"]'),
        n = Object.keys(G.sel).length;
      if (btn) {
        btn.disabled = !n;
        btn.textContent = G.mode === 'add' ? 'Add ' + (n ? n : '') : 'Create group' + (n ? ' (' + (n + 1) + ')' : '');
      }
    }
  }
  // send what was chosen (a verse, a note) as the first message, then open the chat
  function deliver(conv) {
    var g = G,
      p = g && g.payload;
    convIn(conv);
    if (
      M.list &&
      !M.list.some(function (x) {
        return x.id === conv.id;
      })
    )
      M.list.unshift(conv);
    if (!p) {
      dlgClose();
      return go(conv.id);
    }
    var t = M.th[conv.id];
    var body = { id: conv.id };
    if (p.verse) {
      body.verse = p.verse;
      body.text = (g.say || '').trim();
    } else if (p.note) {
      body.note = { title: p.note.title };
      body.text = String(p.note.text || '').slice(0, 4000);
    }
    var say = !p.verse && (g.say || '').trim();
    return sendBody(t, body)
      .then(function () {
        if (say) return sendBody(t, { id: conv.id, text: say });
      })
      .then(
        function () {
          dlgClose();
          toast('Sent to ' + conv.name);
          go(conv.id);
        },
        function (e) {
          if (G) {
            G.busy = false;
            G.err = e.message;
            dlgDraw();
          }
          oops(e);
        }
      );
  }
  function dlgClick(e) {
    var b = e.target.closest('[data-msgd]');
    if (!b || !G || b.tagName === 'INPUT' || b.tagName === 'TEXTAREA') return;
    var k = b.getAttribute('data-msgd'),
      g = G;
    if (k === 'cancel') return dlgClose();
    if (k === 'to-new') {
      G.mode = 'group';
      G.q = '';
      dlgDraw();
      var nm = D.getElementById('msgDlgName');
      if (nm) nm.focus();
      return;
    }
    if (k === 'to-person' || k === 'to-conv') {
      if (G.busy) return;
      G.busy = true;
      var id = b.getAttribute('data-id');
      var got =
        k === 'to-conv'
          ? Promise.resolve({
              conv: (M.list || []).filter(function (x) {
                return x.id === id;
              })[0],
            })
          : call('POST', '/msg/dm', { user: id });
      got.then(
        function (j) {
          if (G === g) deliver(j.conv);
        },
        function (er) {
          if (G === g) {
            G.busy = false;
            dlgDraw();
          }
          oops(er);
        }
      );
      return;
    }
    if (k === 'person') {
      dlgClose();
      if (M.o.person) M.o.person(b.getAttribute('data-id'));
      return;
    }
    var c = G.id && M.th[G.id] && M.th[G.id].conv;
    if (!c) return;
    if (k === 'add') {
      G.mode = 'add';
      G.sel = {};
      G.q = '';
      dlgDraw();
      peopleGet().then(dlgDraw, function () {});
      return;
    }
    if (k === 'remove') {
      if (!confirmIt('Remove ' + b.getAttribute('data-name') + ' from this group?')) return;
      return change({ id: c.id, remove: [b.getAttribute('data-id')] });
    }
    if (k === 'mute')
      return change({ id: c.id, mute: !c.muted }, c.muted ? 'Unmuted' : 'Muted. It won’t add to your unread count.');
    if (k === 'leave') {
      if (
        !confirmIt(c.kind === 'plan' ? 'Leave this plan’s chat? You keep reading the plan.' : 'Leave “' + c.name + '”?')
      )
        return;
      call('POST', '/msg/leave', { id: c.id }).then(function () {
        dlgClose();
        if (M.list)
          M.list = M.list.filter(function (x) {
            return x.id !== c.id;
          });
        delete M.th[c.id];
        toast('You left ' + c.name);
        closeConv(true);
      }, oops);
      return;
    }
    if (k === 'report-conv') {
      var why = W.prompt ? W.prompt('What’s wrong in this conversation? (optional)', '') : '';
      if (why === null) return;
      call('POST', '/msg/report', { id: c.id, why: why || '' }).then(function () {
        toast('Thank you. Our moderator will look at it.');
      }, oops);
      return;
    }
    if (k === 'block') {
      var nm2 = b.getAttribute('data-name');
      if (!confirmIt('Block ' + nm2 + '? You won’t see each other’s posts, comments, profiles or messages.')) return;
      call('POST', '/family/block', { user: b.getAttribute('data-id') }).then(function () {
        dlgClose();
        toast(nm2 + ' is blocked');
        if (M.list)
          M.list = M.list.filter(function (x) {
            return x.id !== c.id;
          });
        delete M.th[c.id];
        closeConv(true);
        if (M.o.blocked) M.o.blocked();
      }, oops);
    }
  }
  function change(body, said) {
    return call('PUT', '/msg/conv', body).then(
      function (j) {
        convIn(j.conv);
        if (said) toast(said);
        if (G && G.mode !== 'info') G.mode = 'info';
        dlgDraw();
        paintHead();
        paintList();
        return j;
      },
      function (e) {
        if (G) {
          G.busy = false;
          G.err = e.message;
          dlgDraw();
        }
        oops(e);
      }
    );
  }
  function dlgSubmit(e) {
    var f = e.target.closest('[data-msgd-form]');
    if (!f || !G) return;
    e.preventDefault();
    var k = f.getAttribute('data-msgd-form'),
      g = G;
    var ids = Object.keys(G.sel);
    if (k === 'group') {
      var name = (D.getElementById('msgDlgName') || {}).value || G.name;
      if (!String(name).trim()) {
        G.err = 'Give the group a name.';
        return dlgDraw();
      }
      if (!ids.length) return;
      G.busy = true;
      call('POST', '/msg/group', { name: name, people: ids }).then(
        function (j) {
          if (G !== g) return;
          M.list = M.list || [];
          deliver(j.conv);
        },
        function (er) {
          if (G !== g) return;
          G.busy = false;
          G.err = er.message;
          dlgDraw();
        }
      );
    } else if (k === 'add') {
      if (!ids.length) return;
      G.busy = true;
      change({ id: G.id, add: ids }, 'Added');
    } else if (k === 'rename') {
      change({ id: G.id, name: D.getElementById('msgDlgRn').value }, 'Saved');
    }
  }
  function confirmIt(t) {
    return W.confirm ? W.confirm(t) : true;
  }

  /* ---------- the view's own taps and keys ---------- */
  function onClick(e) {
    var b = e.target.closest('[data-msg]');
    if (!b) return;
    var k = b.getAttribute('data-msg');
    var menu = b.closest('details.msg-menu');
    if (menu && k !== undefined && b.tagName !== 'SUMMARY') menu.open = false;
    var mEl = b.closest('.msg-m'),
      n = mEl ? +mEl.getAttribute('data-n') : 0,
      t = M.open && M.th[M.open];
    if (k === 'open') return openConv(b.getAttribute('data-id'), true);
    if (k === 'back') return closeConv(true);
    if (k === 'retry') {
      M.list = null;
      M.listErr = '';
      paintList();
      return listGet().then(paintList, paintList);
    }
    if (k === 'new') return dlgOpen({ mode: 'pick' });
    if (k === 'newgroup') return dlgOpen({ mode: 'group' });
    if (k === 'info' && t) return dlgOpen({ mode: 'info', id: M.open });
    if (k === 'person') {
      if (M.o.person) M.o.person(b.getAttribute('data-id'));
      return;
    }
    if (k === 'read') {
      var A = app(),
        ref = b.getAttribute('data-ref');
      if (A && A.open && A.open(ref)) return;
      var u = b.getAttribute('data-url');
      if (u && u.indexOf(SITE) === 0) location.hash = u.slice(SITE.length);
      return;
    }
    if (k === 'more-note') {
      var nt = b.previousElementSibling,
        open = nt.classList.toggle('is-long');
      b.textContent = open ? 'Show all' : 'Show less';
      b.setAttribute('aria-expanded', String(!open));
      return;
    }
    if (k === 'earlier' && t) {
      var firstN = t.msgs.length ? t.msgs[0].n : 0;
      t.busy = true;
      b.disabled = true;
      call('GET', '/msg/conv?id=' + encodeURIComponent(M.open) + '&before=' + firstN).then(
        function (j) {
          t.busy = false;
          Object.assign(t.people, j.people || {});
          t.msgs = (j.msgs || []).concat(t.msgs);
          t.more = !!j.more;
          paintBody(false, true);
        },
        function (er) {
          t.busy = false;
          b.disabled = false;
          oops(er);
        }
      );
      return;
    }
    if (k === 'react' && t && n) {
      var id = M.open;
      call('POST', '/msg/react', { id: id, n: n, kind: b.getAttribute('data-kind') }).then(function (j) {
        merge(M.th[id], [j.msg]);
        if (M.open === id) paintBody(false);
      }, oops);
      return;
    }
    if (k === 'report' && t && n) {
      var why = W.prompt ? W.prompt('What’s wrong with this message? (optional)', '') : '';
      if (why === null) return;
      call('POST', '/msg/report', { id: M.open, n: n, why: why || '' }).then(function () {
        toast('Thank you. Our moderator will look at it.');
      }, oops);
      return;
    }
    if (k === 'del' && t && n) {
      if (!confirmIt('Delete this message for everyone?')) return;
      var id2 = M.open;
      call('DELETE', '/msg/message?id=' + encodeURIComponent(id2) + '&n=' + n).then(function () {
        M.th[id2].msgs.forEach(function (m) {
          if (m.n === n) {
            for (var x in m) if (!/^(n|by|at|mine)$/.test(x)) delete m[x];
            m.del = true;
          }
        });
        paintBody(false);
      }, oops);
      return;
    }
    if (k === 'vref') {
      var box = $('#msgVref');
      box.hidden = !box.hidden;
      if (!box.hidden) $('#msgRef').focus();
      return;
    }
    if (k === 'vref-x') {
      $('#msgVref').hidden = true;
      $('#msgText').focus();
      return;
    }
    if (k === 'vref-go') return addVerse();
    if (k === 'vchip-x') {
      setVerse(null);
      $('#msgText').focus();
    }
  }
  function addVerse() {
    var inp = $('#msgRef');
    if (!inp || !inp.value.trim()) return;
    verseFrom(inp.value.trim()).then(
      function (v) {
        setVerse(v);
        inp.value = '';
        $('#msgVref').hidden = true;
        $('#msgText').focus();
      },
      function (e) {
        toast(e.message);
      }
    );
  }
  function onKey(e) {
    if (e.target.id === 'msgText' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      send();
    } else if (e.target.id === 'msgRef' && e.key === 'Enter') {
      e.preventDefault();
      addVerse();
    } else if (e.key === 'Escape' && M.open && W.matchMedia && W.matchMedia('(max-width: 760px)').matches) {
      closeConv(true);
    }
  }
  function onSubmit(e) {
    if (e.target.getAttribute('data-msg-form') !== 'send') return;
    e.preventDefault();
    send();
  }
  function onInput(e) {
    if (e.target.id === 'msgText') grow(e.target);
  }
  W.addEventListener('resize', function () {
    if (!live()) return;
    lockPage(!!M.open);
    fit();
  });

  /* ---------- for the Community and the rest of the app ---------- */
  // mount(el, { open, route, unread, person, blocked }): the Messages view, inside the Community
  function mount(el, o) {
    if (M.host === el && el.querySelector('.msg')) {
      M.o = o || M.o; // already showing here
      return;
    }
    if (M.host !== el) {
      el.addEventListener('click', onClick);
      el.addEventListener('keydown', onKey);
      el.addEventListener('submit', onSubmit);
      el.addEventListener('input', onInput);
    }
    M.host = el;
    M.o = o || {};
    var want = (o && o.open) || '';
    M.open = want && M.th[want] && M.th[want].conv ? want : '';
    draw();
    if (want) openConv(want, false, false);
    listGet().then(paintList, paintList);
    listLoop();
  }
  // the Community's own refresh brings the unread count
  function unread(n) {
    if (n != null) setUnread(n && n.unread != null ? n.unread : n);
    return M.unread;
  }
  // open a chat in the Community (from anywhere)
  function go(id) {
    var F = W.HTGFamily;
    if (F && F.messages) F.messages(id);
    else if (live()) openConv(id, true);
  }
  function ready() {
    if (acct()) return true;
    toast('Sign in and join the Community to message brothers and sisters.');
    var A = app();
    if (A && A.openTab) A.openTab('family');
    return false;
  }
  function dm(user) {
    if (!ready()) return Promise.resolve();
    return call('POST', '/msg/dm', { user: user }).then(function (j) {
      convIn(j.conv);
      go(j.conv.id);
    }, oops);
  }
  function openPlan(code) {
    if (!ready()) return Promise.resolve();
    return call('POST', '/msg/plan', { code: code }).then(function (j) {
      convIn(j.conv);
      go(j.conv.id);
    }, oops);
  }
  // discuss({ verse: { ref, text, ver, url } }) | discuss({ note: { title, text } }): who to send it to
  function discuss(payload) {
    if (!ready()) return;
    dlgOpen({ mode: 'pick', payload: payload || null });
  }
  function current() {
    return live() ? M.open : '';
  }
  function hide() {
    clearTimeout(pollT);
    clearTimeout(listT);
    D.documentElement.classList.remove('msg-lock');
  }
  W.addEventListener('hashchange', function () {
    setTimeout(function () {
      if (!live()) hide();
    }, 50);
  });
  (function wire() {
    var A = app();
    if (!A || typeof A.on !== 'function') return setTimeout(wire, 400);
    A.on('tab', function (name) {
      if (name !== 'family' && !inPip()) hide();
    });
    A.on('account', function (a) {
      if (!a || !a.token) {
        M.list = null;
        M.people = null;
        M.th = {};
        M.open = '';
        setUnread(0);
      }
    });
  })();

  W.HTGMessages = {
    mount: mount,
    unread: unread,
    dm: dm,
    openPlan: openPlan,
    discuss: discuss,
    current: current,
    hide: hide,
    open: go,
  };
})();
