/* Study groups, on every page that loads this (26 Nov 2026): the Interactive Bible (bible-maps/maps.js) and God's Word
   (bible/): a Heart Turn Academy class, a study group anyone can find, or a trip group. Share a stop, a find or a
   verse with them ("With my group"), talk it over, see when the group meets and join its video call. The server side
   is accounts/classes.js (classes and groups) and accounts/finds.js (trip groups); people are told about new messages,
   requests and meetings as they chose (accounts/notify.js, /account/notifications/).

     window.HTGGroups.open(sel)       the Groups window ('class:<id>' or 'trip:<id>' to open on one)
     window.HTGGroups.find()          Find a group
     window.HTGGroups.share(ref)      { k: 'verse'|'stop'|'place'|'find', t, s, u: '/bible/#…' or '/interactive-bible/#…' }
     window.HTGGroups.hooks           a page's own ways: go(key, url) to a place on its map, trip() to start a trip group
   It opens on a link: #groups, #groups=find, #groups=class:<id>. Looks: assets/groups.css. */
(function () {
  'use strict';
  if (window.HTGGroups) return;
  var ACC = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var $ = function (q) {
    return document.querySelector(q);
  };
  var ACCT = null;
  var hooks = {};
  // a page's own way, if it has one; otherwise the plain one
  function hook(name, a, b) {
    if (hooks[name]) return hooks[name](a, b);
    if (name === 'go') location.href = b;
    if (name === 'trip') location.href = '/interactive-bible/?passport=1';
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function account() {
    try {
      var a = JSON.parse(localStorage.getItem('htg.chat') || '{}');
      return a && a.token ? a : ACCT;
    } catch (e) {
      return ACCT;
    }
  }
  function upBox() {
    var box = $('#jmUp');
    if (!box) {
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div class="jm-up" id="jmUp" role="dialog" aria-modal="true" aria-labelledby="jmUpH" hidden><div class="jm-up-c"><button type="button" class="jm-up-x" data-upx aria-label="Close">×</button><div class="jm-up-in"></div></div></div>'
      );
      box = $('#jmUp');
      box.addEventListener('click', function (e) {
        if (e.target === box || e.target.closest('[data-upx]')) box.hidden = true;
      });
    }
    box.querySelector('.jm-up-c').classList.remove('jm-up-pp', 'jm-up-gp');
    box.hidden = false;
    return box;
  }
  function signInFirst(inn, what, name, then) {
    var mode = 'in';
    function draw() {
      inn.innerHTML =
        '<h3 id="jmUpH">' +
        what +
        '</h3><p class="jm-up-f">' +
        esc(name || '') +
        '</p><p>' +
        (mode === 'in'
          ? 'Sign in with your Heart Turn Global account (the same one as the Discussion and God’s Word).'
          : 'A free account takes a moment. Your first name shows with what you add.') +
        '</p><form novalidate>' +
        (mode === 'new'
          ? '<label>Your name<input name="name" autocomplete="name" maxlength="60" required></label>'
          : '') +
        '<label>Email<input name="email" type="email" autocomplete="email" required></label>' +
        '<label>Password' +
        (mode === 'new' ? ' <small>(8 characters or more)</small>' : '') +
        '<input name="password" type="password" autocomplete="' +
        (mode === 'new' ? 'new-password' : 'current-password') +
        '" required></label>' +
        '<input name="website" tabindex="-1" autocomplete="off" class="vh" aria-hidden="true">' +
        '<p class="jm-up-msg" role="status"></p><button type="submit" class="jm-up-go">' +
        (mode === 'in' ? 'Sign in' : 'Make my free account') +
        '</button> <button type="button" class="jm-up-sw" data-sw>' +
        (mode === 'in' ? 'New here? Make a free account' : 'I have an account: sign in') +
        '</button>' +
        (mode === 'in'
          ? '<p class="jm-up-note">Forgot your password? Choose “Forgot your password?” when you sign in to <a href="/study/" target="_blank" rel="noopener">the Discussion</a>.</p>'
          : '') +
        '</form>';
      var form = inn.querySelector('form'),
        msg = inn.querySelector('.jm-up-msg');
      inn.querySelector('[data-sw]').addEventListener('click', function () {
        mode = mode === 'in' ? 'new' : 'in';
        draw();
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var go = form.querySelector('.jm-up-go');
        go.disabled = true;
        msg.textContent = mode === 'in' ? 'Signing in…' : 'Making your account…';
        var body = { email: form.email.value.trim(), password: form.password.value };
        if (mode === 'new') {
          body.name = form.name.value.trim();
          body.website = form.website.value;
        }
        fetch(ACC + (mode === 'in' ? '/chat/login' : '/chat/signup'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
          .then(function (r) {
            return r.json().then(function (j) {
              if (!r.ok || !j.token) throw new Error(j.error || 'That didn’t go through. Try again.');
              try {
                localStorage.setItem('htg.chat', JSON.stringify({ token: j.token, me: j.me }));
              } catch (er) {
                ACCT = { token: j.token, me: j.me }; // this visit only
              }
              then();
            });
          })
          .catch(function (er) {
            go.disabled = false;
            msg.textContent = er.message || 'That didn’t go through. Try again.';
          });
      });
      var first = form.querySelector('input');
      first && first.focus();
    }
    draw();
  }
  function shareIt(path, title, btn) {
    var url = 'https://www.heartturnglobal.org' + path;
    if (navigator.share) {
      navigator.share({ title: title, url: url }).catch(function () {});
      return;
    }
    var done = function () {
      if (!btn) return;
      var t = btn.textContent;
      btn.textContent = 'Link copied';
      setTimeout(function () {
        btn.textContent = t;
      }, 2000);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () {});
    else prompt('Copy this link', url);
  }
  function api(method, path, body) {
    var a = account(),
      h = { 'Content-Type': 'application/json' };
    if (a) h.Authorization = 'Bearer ' + a.token;
    return fetch(ACC + path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined }).then(
      function (r) {
        return r.json().then(function (j) {
          if (!r.ok) throw new Error(j.error || 'That didn’t go through. Try again.');
          return j;
        });
      }
    );
  } /* ---------- groups (26 Nov 2026): a Heart Turn Academy class or a trip group, here on the map. Share a stop or a
     find with them ("With my group"), and talk it over in the Groups window; the same conversation shows in the
     Academy's class page (accounts/classes.js, accounts/finds.js). ---------- */
  function myGroups() {
    return Promise.all([
      api('GET', '/classes/mine').catch(function () {
        return { classes: [] };
      }),
      api('GET', '/finds/passport').catch(function () {
        return {};
      }),
    ]).then(function (r) {
      var G = (r[0].classes || []).map(function (k) {
        return {
          kind: 'class',
          id: k.id,
          name: k.name,
          sub: k.course
            ? k.course + ' · ' + k.title
            : { open: 'Public group', ask: 'Listed group' }[k.vis] || 'Private group',
          n: k.members,
          fresh: Math.max(0, k.posts - k.seen) + (k.asks || 0),
          last: k.last || 0,
        };
      });
      var T = r[1].trip;
      if (T)
        G.push({
          kind: 'trip',
          id: T.id,
          name: T.name,
          sub: 'Trip group · code ' + T.code,
          n: T.members.length,
          fresh: 0,
          last: T.talk && T.talk.length ? T.talk[T.talk.length - 1].at : 0,
          trip: T,
        });
      return G.sort(function (a, b) {
        return b.last - a.last;
      });
    });
  }
  function noGroups() {
    return (
      '<div class="jm-gp-none"><p><b>You’re not in a group yet.</b> Join Christians from anywhere studying the Bible together, start your own, or bring your church’s small group, family or trip here.</p>' +
      '<div class="jm-fd-adds"><button type="button" class="jm-up-go" data-gpfind>Find a group</button>' +
      '<button type="button" class="jm-fd-add" data-gpnew>Start a group</button>' +
      '<button type="button" class="jm-fd-add" data-gptrip>Start a trip group</button></div></div>'
    );
  }
  function wireNone(inn) {
    var t = inn.querySelector('[data-gptrip]');
    t &&
      t.addEventListener('click', function () {
        hook('trip');
      });
    inn.querySelectorAll('[data-gpfind]').forEach(function (b) {
      b.addEventListener('click', function () {
        groupsFind();
      });
    });
    inn.querySelectorAll('[data-gpnew]').forEach(function (b) {
      b.addEventListener('click', function () {
        groupNew();
      });
    });
  }
  /* ---------- meeting times: a weekday and a time in the leader's time zone, shown in each person's own ---------- */
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function zParts(t, tz) {
    var o = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(new Date(t))
      .forEach(function (x) {
        o[x.type] = x.value;
      });
    return o;
  }
  function zOff(t, tz) {
    var o = zParts(t, tz);
    return Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour % 24, +o.minute, +o.second) - Math.floor(t / 1000) * 1000;
  }
  // the start of the next meeting (or of this one, if it's on now)
  function nextMeet(m) {
    if (!m) return 0;
    try {
      var now = Date.now(),
        hm = m.time.split(':'),
        W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      for (var d = -1; d < 9; d++) {
        var o = zParts(now + d * 864e5, m.tz);
        if (W.indexOf(o.weekday) !== m.day) continue;
        var g = Date.UTC(+o.year, +o.month - 1, +o.day, +hm[0], +hm[1]),
          t = g - zOff(g, m.tz);
        if (t + (m.mins || 60) * 6e4 > now) return t;
      }
    } catch (e) {}
    return 0;
  }
  function meetText(m) {
    var t = nextMeet(m);
    if (!t) return '';
    var live = Date.now() >= t;
    return (
      (live ? '<b class="jm-gp-live">Meeting now</b> · ' : '') +
      'Every ' +
      new Date(t).toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' }) +
      ' <small>(your time)</small>' +
      (live ? '' : ' · next ' + new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))
    );
  }
  function icsFor(g, V) {
    var m = V.meets,
      t = nextMeet(m);
    if (!t) return '';
    var o = zParts(t, m.tz),
      pad = function (n) {
        return ('0' + n).slice(-2);
      },
      local = o.year + o.month + o.day + 'T' + pad(+o.hour % 24) + o.minute + '00',
      stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''),
      esc2 = function (x) {
        return String(x)
          .replace(/([,;\\])/g, '\\$1')
          .replace(/\n/g, '\\n');
      };
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Heart Turn Global//Groups//EN',
      'BEGIN:VEVENT',
      'UID:' + V.id + '@heartturnglobal.org',
      'DTSTAMP:' + stamp,
      'DTSTART;TZID=' + m.tz + ':' + local,
      'DURATION:PT' + (m.mins || 60) + 'M',
      'RRULE:FREQ=WEEKLY',
      'SUMMARY:' + esc2(V.name),
      'DESCRIPTION:' +
        esc2(
          'Video call: ' + V.call + '\nGroup: https://www.heartturnglobal.org/interactive-bible/#groups=class:' + V.id
        ),
      'URL:' + V.call,
      'LOCATION:' + esc2(V.call),
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
  }
  var VISN = {
    code: ['Private', 'Only people you send the code to'],
    ask: ['Listed: ask to join', 'Anyone can find it and ask; you let them in'],
    open: ['Public', 'Anyone can find it and join'],
  };
  // the group's settings: used to start one, and by its leader later
  function groupForm(V, isNew) {
    V = V || {};
    var m = V.meets || {},
      tz = m.tz || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    return (
      '<form class="jm-gp-set" data-tz="' +
      esc(tz) +
      '"><label>Name<input name="name" maxlength="80" required value="' +
      esc(V.name || '') +
      '" placeholder="Romans on Tuesday nights"></label>' +
      '<label>What it’s about <small>(optional)</small><textarea name="desc" rows="3" maxlength="600" placeholder="We read a chapter a week and talk it over. Everyone welcome.">' +
      esc(V.desc || '') +
      '</textarea></label><fieldset class="jm-gp-vis"><legend>Who can join</legend>' +
      ['code', 'ask', 'open']
        .map(function (v) {
          return (
            '<label><input type="radio" name="vis" value="' +
            v +
            '"' +
            ((V.vis || (isNew ? 'ask' : 'code')) === v ? ' checked' : '') +
            '><span><b>' +
            VISN[v][0] +
            '</b><small>' +
            VISN[v][1] +
            '</small></span></label>'
          );
        })
        .join('') +
      '</fieldset><fieldset class="jm-gp-when"><legend>When it meets <small>(optional)</small></legend><div>' +
      '<select name="day" aria-label="Day"><option value="">No set time</option>' +
      DAYS.map(function (d, i) {
        return '<option value="' + i + '"' + (m.day === i ? ' selected' : '') + '>' + d + 's</option>';
      }).join('') +
      '</select><input type="time" name="time" value="' +
      esc(m.time || '19:00') +
      '" aria-label="Time"><select name="mins" aria-label="How long">' +
      [30, 45, 60, 90, 120]
        .map(function (n) {
          return (
            '<option value="' +
            n +
            '"' +
            ((m.mins || 60) === n ? ' selected' : '') +
            '>' +
            (n < 60 ? n + ' min' : n / 60 + ' hr') +
            '</option>'
          );
        })
        .join('') +
      '</select></div><small>Your time zone: ' +
      esc(tz.replace(/_/g, ' ')) +
      '. Everyone sees it in their own.</small></fieldset>' +
      '<label>Video call link <small>(optional: Zoom, Google Meet, Teams or Whereby. Leave it empty and the group gets its own free video room.)</small><input name="link" type="url" inputmode="url" placeholder="https://zoom.us/j/…" value="' +
      esc(V.link || '') +
      '"></label>' +
      '<label class="jm-gp-adult" hidden><input type="checkbox" name="adult"' +
      (V.vis && V.vis !== 'code' ? ' checked' : '') +
      '> I’m 18 or older. Listed and public groups are for adults, and I’ll lead this one with care.</label>' +
      '<button type="submit" class="jm-up-go">' +
      (isNew ? 'Start the group' : 'Save') +
      '</button><p class="jm-up-msg" role="status"></p></form>'
    );
  }
  function wireForm(f, send) {
    var adult = f.querySelector('.jm-gp-adult'),
      sync = function () {
        adult.hidden = f.vis.value === 'code';
      };
    f.querySelectorAll('[name="vis"]').forEach(function (r) {
      r.addEventListener('change', sync);
    });
    sync();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('.jm-up-msg');
      if (f.vis.value !== 'code' && !f.adult.checked) return (msg.textContent = 'Tick the box to list the group.');
      var body = {
        name: f.name.value.trim(),
        desc: f.desc.value.trim(),
        vis: f.vis.value,
        link: f.link.value.trim(),
        meets:
          f.day.value === ''
            ? null
            : { day: +f.day.value, time: f.time.value || '19:00', tz: f.getAttribute('data-tz'), mins: +f.mins.value },
      };
      f.querySelector('[type="submit"]').disabled = true;
      msg.textContent = 'One moment…';
      send(body).catch(function (er) {
        f.querySelector('[type="submit"]').disabled = false;
        msg.textContent = er.message;
      });
    });
  }
  function groupNew() {
    var box = upBox(),
      inn = box.querySelector('.jm-up-in');
    inn.parentNode.classList.add('jm-up-gp');
    if (!account())
      return signInFirst(inn, 'Start a group', '', function () {
        groupNew();
      });
    inn.innerHTML =
      '<button type="button" class="jm-gp-back" data-gpback>‹ Your groups</button><h3 id="jmUpH">Start a group</h3>' +
      '<p class="jm-gp-lede">A Bible study, a prayer group, a book of the Bible together: you lead it, and it can meet by video every week. For an Academy course, start it on the <a href="/heartturnacademy/#together">Study Together</a> tab.</p>' +
      groupForm(null, true);
    inn.querySelector('[data-gpback]').addEventListener('click', function () {
      groupsOpen();
    });
    wireForm(inn.querySelector('form'), function (body) {
      return api('POST', '/classes/new', body).then(function (V) {
        groupsOpen('class:' + V.id);
      });
    });
  }
  // Find a group: the listed ones, newest talk first; join a public one, ask to join a listed one
  function groupsFind() {
    var box = upBox(),
      inn = box.querySelector('.jm-up-in');
    inn.parentNode.classList.add('jm-up-gp');
    inn.innerHTML =
      '<button type="button" class="jm-gp-back" data-gpback>‹ Your groups</button><h3 id="jmUpH">Find a group</h3>' +
      '<p class="jm-gp-lede">Christians from anywhere, studying the Bible together. Public groups are open to all; listed ones ask the leader. Groups are for adults (18+).</p>' +
      '<div class="jm-gp-search"><input type="search" placeholder="Search: Romans, prayer, women, Spanish…" aria-label="Search groups"><button type="button" class="jm-fd-add" data-gpnew>＋ Start a group</button></div>' +
      '<div class="jm-gp-found"><p class="jm-up-msg">Looking…</p></div>';
    inn.querySelector('[data-gpback]').addEventListener('click', function () {
      groupsOpen();
    });
    inn.querySelector('[data-gpnew]').addEventListener('click', function () {
      groupNew();
    });
    var out = inn.querySelector('.jm-gp-found'),
      qi = inn.querySelector('input'),
      T = 0;
    function look() {
      api('GET', '/classes/browse?q=' + encodeURIComponent(qi.value.trim()))
        .then(function (j) {
          out.innerHTML = j.groups.length
            ? j.groups
                .map(function (g) {
                  return (
                    '<article class="jm-gp-card" data-gid="' +
                    esc(g.id) +
                    '"><div class="jm-gp-ct"><b>' +
                    esc(g.name) +
                    '</b><span class="jm-gp-badge jm-gp-' +
                    esc(g.vis) +
                    '">' +
                    (g.vis === 'open' ? 'Public' : 'Ask to join') +
                    '</span></div>' +
                    (g.course ? '<small class="jm-gp-cc">' + esc(g.course + ' · ' + g.title) + '</small>' : '') +
                    (g.desc ? '<p>' + esc(g.desc) + '</p>' : '') +
                    '<p class="jm-gp-meta">' +
                    g.members +
                    ' ' +
                    (g.members === 1 ? 'person' : 'people') +
                    (g.leader ? ' · led by ' + esc(g.leader) : '') +
                    (g.meets ? '<br>' + meetText(g.meets) : '') +
                    '</p><div class="jm-gp-act">' +
                    (g.mine
                      ? '<button type="button" class="jm-up-go" data-gpgo>Open</button>'
                      : g.asked
                        ? '<span class="jm-gp-asked">Asked ✓ The leader will let you in.</span>'
                        : g.vis === 'open'
                          ? '<button type="button" class="jm-up-go" data-gpjoin>Join</button>'
                          : '<button type="button" class="jm-up-go" data-gpask>Ask to join</button>') +
                    '</div></article>'
                  );
                })
                .join('')
            : '<p class="jm-gp-empty">' +
              (qi.value.trim() ? 'Nothing matches that. Try another word, or ' : 'Lead one for others to join: ') +
              '<button type="button" class="jm-ps-lk" data-gpnew2>start a group</button>.</p>';
          var n2 = out.querySelector('[data-gpnew2]');
          n2 &&
            n2.addEventListener('click', function () {
              groupNew();
            });
          out.querySelectorAll('.jm-gp-card').forEach(function (c) {
            var id = c.getAttribute('data-gid'),
              act = c.querySelector('.jm-gp-act');
            var go = c.querySelector('[data-gpgo]');
            go &&
              go.addEventListener('click', function () {
                groupsOpen('class:' + id);
              });
            var jn = c.querySelector('[data-gpjoin]');
            jn &&
              jn.addEventListener('click', function () {
                if (!account())
                  return signInFirst(inn, 'Join the group', '', function () {
                    groupsFind();
                  });
                jn.disabled = true;
                api('POST', '/classes/join', { id: id }).then(
                  function () {
                    groupsOpen('class:' + id);
                  },
                  function (er) {
                    jn.disabled = false;
                    act.insertAdjacentHTML('beforeend', '<small>' + esc(er.message) + '</small>');
                  }
                );
              });
            var ak = c.querySelector('[data-gpask]');
            ak &&
              ak.addEventListener('click', function () {
                if (!account())
                  return signInFirst(inn, 'Ask to join', '', function () {
                    groupsFind();
                  });
                act.innerHTML =
                  '<form class="jm-gp-askf"><textarea name="note" rows="2" maxlength="300" placeholder="Say hello to the leader (optional)"></textarea><button type="submit" class="jm-up-go">Send my request</button></form>';
                act.querySelector('form').addEventListener('submit', function (e) {
                  e.preventDefault();
                  api('POST', '/classes/ask', { id: id, note: e.target.note.value.trim() }).then(
                    function () {
                      act.innerHTML = '<span class="jm-gp-asked">Asked ✓ The leader will let you in.</span>';
                    },
                    function (er) {
                      act.insertAdjacentHTML('beforeend', '<small>' + esc(er.message) + '</small>');
                    }
                  );
                });
              });
          });
        })
        .catch(function (er) {
          out.innerHTML = '<p class="jm-up-msg">' + esc(er.message) + '</p>';
        });
    }
    qi.addEventListener('input', function () {
      clearTimeout(T);
      T = setTimeout(look, 350);
    });
    look();
  }
  function refCard(r, tag) {
    return (
      '<' +
      (tag || 'a') +
      ' class="jm-gp-ref jm-gp-ref-' +
      esc(r.k) +
      '" ' +
      (tag === 'div' ? '' : 'href="' + esc(r.u) + '" data-gpref="' + esc(r.u) + '"') +
      '><span class="jm-gp-rk">' +
      ({ find: 'Find', place: 'Place', stop: 'Stop', verse: 'Verse' }[r.k] || 'Shared') +
      '</span><b>' +
      esc(r.t) +
      '</b>' +
      (r.s ? '<small>' + esc(r.s) + '</small>' : '') +
      '</' +
      (tag || 'a') +
      '>'
    );
  }
  // a shared stop, find or verse: on this page if it's this page's (the map's own way to a place), otherwise its link
  function openRef(u) {
    var m = /#go=(.+)$/.exec(u),
      same = u.split('#')[0] === location.pathname;
    $('#jmUp').hidden = true;
    if (m && same && hooks.go) return hooks.go(decodeURIComponent(m[1]), u);
    location.href = u;
  }
  // "With my group": pick the group, add a thought if you like, send
  function groupShare(ref) {
    var box = upBox(),
      inn = box.querySelector('.jm-up-in');
    if (!account())
      return signInFirst(inn, 'Share with your group', ref.t, function () {
        groupShare(ref);
      });
    inn.innerHTML =
      '<h3 id="jmUpH">Share with your group</h3>' + refCard(ref, 'div') + '<p class="jm-up-msg">One moment…</p>';
    myGroups()
      .then(function (G) {
        if (!G.length) {
          inn.innerHTML = '<h3 id="jmUpH">Share with your group</h3>' + refCard(ref, 'div') + noGroups();
          return wireNone(inn);
        }
        inn.innerHTML =
          '<h3 id="jmUpH">Share with your group</h3>' +
          refCard(ref, 'div') +
          '<form class="jm-gp-f"><fieldset class="jm-gp-pick"><legend>Send it to</legend>' +
          G.map(function (g, k) {
            return (
              '<label><input type="checkbox" name="g" value="' +
              k +
              '"' +
              (k === 0 ? ' checked' : '') +
              '><span><b>' +
              esc(g.name) +
              '</b><small>' +
              esc(g.sub) +
              '</small></span></label>'
            );
          }).join('') +
          '</fieldset><label class="jm-gp-note">What stood out to you? <small>(optional)</small><textarea name="text" rows="3" maxlength="2000" placeholder="Look at this: it’s where…"></textarea></label>' +
          '<button type="submit" class="jm-up-go">Share it</button><p class="jm-up-msg" role="status"></p></form>';
        var f = inn.querySelector('form'),
          msg = f.querySelector('.jm-up-msg');
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var pick = [].slice.call(f.querySelectorAll('[name="g"]:checked')).map(function (c) {
            return G[+c.value];
          });
          if (!pick.length) return (msg.textContent = 'Choose a group.');
          var text = f.text.value.trim();
          f.querySelector('[type="submit"]').disabled = true;
          msg.textContent = 'Sharing…';
          Promise.all(
            pick.map(function (g) {
              return g.kind === 'class'
                ? api('POST', '/classes/post', { id: g.id, text: text, ref: ref })
                : api('POST', '/finds/trip/post', { text: text, ref: ref });
            })
          )
            .then(function () {
              inn.innerHTML =
                '<h3 id="jmUpH">Shared ✓</h3><p>' +
                esc(ref.t) +
                ' is in ' +
                esc(
                  pick
                    .map(function (g) {
                      return g.name;
                    })
                    .join(' and ')
                ) +
                '’s conversation.</p><p class="jm-up-note">🔔 <a href="/account/notifications/">Choose how you hear about replies</a> (email or text).</p><div class="jm-fd-adds"><button type="button" class="jm-up-go" data-gpopen>See the conversation</button>' +
                '<button type="button" class="jm-fd-add" data-upx>Back to the map</button></div>';
              inn.querySelector('[data-gpopen]').addEventListener('click', function () {
                groupsOpen(pick[0].kind + ':' + pick[0].id);
              });
            })
            .catch(function (er) {
              f.querySelector('[type="submit"]').disabled = false;
              msg.textContent = er.message;
            });
        });
      })
      .catch(function (er) {
        inn.querySelector('.jm-up-msg').textContent = er.message;
      });
  }
  // a study group's meeting, video call, and (for its leader) requests and settings
  function classExtras(V) {
    var mt = meetText(V.meets);
    return (
      '<div class="jm-gp-meet">' +
      (mt ? '<p>' + mt + '</p>' : '') +
      '<div class="jm-fd-adds"><a class="jm-up-go jm-gp-call" href="' +
      esc(V.call) +
      '" target="_blank" rel="noopener">' +
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5 21.5 7v10l-6-3.5"/></svg>Join the video call</a>' +
      (V.meets ? '<button type="button" class="jm-fd-add" data-gpics>Add to my calendar</button>' : '') +
      (V.lead ? '<button type="button" class="jm-fd-add" data-gpset>Group settings</button>' : '') +
      '</div>' +
      (V.own
        ? ''
        : '<small class="jm-gp-callnote">A free video room just for this group (Jitsi Meet): no account needed to join.</small>') +
      '<small class="jm-gp-callnote">🔔 <a href="/account/notifications/">Get new messages and a reminder an hour before, by email or text</a></small>' +
      '</div>' +
      (V.lead && V.requests && V.requests.length
        ? '<div class="jm-gp-reqs"><b>Asking to join (' +
          V.requests.length +
          ')</b>' +
          V.requests
            .map(function (r) {
              return (
                '<div class="jm-gp-req"><span><b>' +
                esc(r.name) +
                '</b>' +
                (r.note ? ': “' + esc(r.note) + '”' : '') +
                '</span><button type="button" class="jm-up-go" data-gpok="' +
                esc(r.id) +
                '">Let in</button><button type="button" class="jm-fd-add" data-gpno="' +
                esc(r.id) +
                '">Decline</button></div>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      '<div class="jm-gp-setbox" hidden></div>'
    );
  }
  function wireClassExtras(talk, g, V, draw) {
    var ic = talk.querySelector('[data-gpics]');
    ic &&
      ic.addEventListener('click', function () {
        var u = URL.createObjectURL(new Blob([icsFor(g, V)], { type: 'text/calendar' })),
          a = document.createElement('a');
        a.href = u;
        a.download =
          V.name
            .replace(/[^\w ]+/g, '')
            .trim()
            .replace(/\s+/g, '-')
            .toLowerCase() + '.ics';
        document.body.appendChild(a);
        a.click();
        a.remove();
      });
    var st = talk.querySelector('[data-gpset]');
    st &&
      st.addEventListener('click', function () {
        var sb = talk.querySelector('.jm-gp-setbox');
        sb.hidden = !sb.hidden;
        if (sb.hidden) return;
        sb.innerHTML =
          groupForm(V, false) +
          '<p class="jm-gp-code">Invite code <b>' +
          esc(V.code) +
          '</b> · <button type="button" class="jm-ps-lk" data-gpinv>Share an invitation</button></p>';
        wireForm(sb.querySelector('form'), function (body) {
          body.id = g.id;
          return api('POST', '/classes/settings', body).then(function (V2) {
            g.name = V2.name;
            draw(g, V2);
          });
        });
        sb.querySelector('[data-gpinv]').addEventListener('click', function (e) {
          shareIt('/heartturnacademy/#join=' + V.code, 'Join “' + V.name + '” on Heart Turn Global', e.currentTarget);
        });
      });
    talk.querySelectorAll('[data-gpok],[data-gpno]').forEach(function (b) {
      b.addEventListener('click', function () {
        var ok = b.hasAttribute('data-gpok');
        api('POST', '/classes/ask/act', { id: g.id, ask: b.getAttribute(ok ? 'data-gpok' : 'data-gpno'), ok: ok }).then(
          function (V2) {
            draw(g, V2);
          }
        );
      });
    });
  }
  // the Groups window: each group's conversation, with what people shared from the map
  function groupsOpen(sel) {
    var box = upBox(),
      inn = box.querySelector('.jm-up-in');
    inn.parentNode.classList.add('jm-up-gp');
    if (!account())
      return signInFirst(inn, 'Your groups', '', function () {
        groupsOpen(sel);
      });
    inn.innerHTML = '<h3 id="jmUpH">Your groups</h3><p class="jm-up-msg">Opening…</p>';
    myGroups()
      .then(function (G) {
        if (!G.length) {
          inn.innerHTML = '<h3 id="jmUpH">Your groups</h3>' + noGroups();
          return wireNone(inn);
        }
        var cur =
          G.filter(function (g) {
            return g.kind + ':' + g.id === sel;
          })[0] || G[0];
        function load(g) {
          cur = g;
          var talk = inn.querySelector('.jm-gp-talk');
          talk.innerHTML = '<p class="jm-up-msg">Opening…</p>';
          inn.querySelectorAll('[data-gpk]').forEach(function (b) {
            b.setAttribute('aria-pressed', b.getAttribute('data-gpk') === g.kind + ':' + g.id ? 'true' : 'false');
          });
          (g.kind === 'class'
            ? api('GET', '/classes/view?id=' + encodeURIComponent(g.id))
            : api('GET', '/finds/passport').then(function (P) {
                return P.trip || { talk: [] };
              })
          )
            .then(function (V) {
              draw(g, V);
            })
            .catch(function (er) {
              talk.innerHTML = '<p class="jm-up-msg">' + esc(er.message) + '</p>';
            });
        }
        function draw(g, V) {
          var talk = inn.querySelector('.jm-gp-talk'),
            L = (V.talk || []).slice().reverse();
          talk.innerHTML =
            '<div class="jm-gp-hd"><div><b>' +
            esc(g.name) +
            '</b><small>' +
            esc(g.sub) +
            ' · ' +
            g.n +
            ' ' +
            (g.n === 1 ? 'person' : 'people') +
            '</small></div>' +
            (g.kind === 'class'
              ? V.course
                ? '<a class="jm-fd-add" href="/heartturnacademy/#class=' + esc(g.id) + '">Open the class</a>'
                : ''
              : '<a class="jm-fd-add" href="/interactive-bible/trip/#' +
                esc(g.trip.code) +
                '" target="_blank" rel="noopener">The album</a>') +
            '</div>' +
            (g.kind === 'class' ? classExtras(V) : '') +
            '<form class="jm-gp-post"><textarea name="text" rows="2" maxlength="2000" placeholder="Write to ' +
            esc(g.name) +
            '…" aria-label="A message to the group"></textarea><button type="submit" class="jm-up-go">Send</button></form>' +
            '<p class="jm-gp-tip">Tip: tap <b>With my group</b> on any stop or find to bring it here.</p>' +
            (L.length
              ? '<ol class="jm-gp-list">' +
                L.map(function (p) {
                  return (
                    '<li><div class="jm-gp-who"><b>' +
                    esc(p.name) +
                    '</b><small>' +
                    esc(when(p.at)) +
                    '</small>' +
                    (p.can
                      ? '<button type="button" class="jm-gp-rm" data-gprm="' + esc(p.id) + '">Remove</button>'
                      : '') +
                    (p.report && !p.can
                      ? '<button type="button" class="jm-gp-rm" data-gprep="' + esc(p.id) + '">Report</button>'
                      : '') +
                    '</div>' +
                    (p.text ? '<p>' + esc(p.text).replace(/\n/g, '<br>') + '</p>' : '') +
                    (p.ref ? refCard(p.ref) : '') +
                    '</li>'
                  );
                }).join('') +
                '</ol>'
              : '<p class="jm-gp-empty">Share a stop or a find, or say hello.</p>');
          var f = talk.querySelector('.jm-gp-post');
          f.addEventListener('submit', function (e) {
            e.preventDefault();
            var text = f.text.value.trim();
            if (!text) return;
            f.querySelector('button').disabled = true;
            (g.kind === 'class'
              ? api('POST', '/classes/post', { id: g.id, text: text })
              : api('POST', '/finds/trip/post', { text: text })
            ).then(
              function (V2) {
                draw(g, V2);
              },
              function (er) {
                f.querySelector('button').disabled = false;
                toastMsg(er.message);
              }
            );
          });
          talk.querySelectorAll('[data-gprm]').forEach(function (b) {
            b.addEventListener('click', function () {
              if (!b.classList.contains('armed')) {
                b.classList.add('armed');
                b.textContent = 'Yes, remove';
                return;
              }
              (g.kind === 'class'
                ? api('POST', '/classes/post/remove', { id: g.id, post: b.getAttribute('data-gprm') })
                : api('POST', '/finds/trip/post/remove', { post: b.getAttribute('data-gprm') })
              ).then(function (V2) {
                draw(g, V2);
              });
            });
          });
          if (g.kind === 'class') wireClassExtras(talk, g, V, draw);
          talk.querySelectorAll('[data-gprep]').forEach(function (b) {
            b.addEventListener('click', function () {
              if (!b.classList.contains('armed')) {
                b.classList.add('armed');
                b.textContent = 'Report it to the team?';
                return;
              }
              api('POST', '/classes/report', { id: g.id, post: b.getAttribute('data-gprep') }).then(function (V2) {
                draw(g, V2);
              });
            });
          });
          talk.querySelectorAll('[data-gpref]').forEach(function (a) {
            a.addEventListener('click', function (e) {
              e.preventDefault();
              openRef(a.getAttribute('data-gpref'));
            });
          });
        }
        inn.innerHTML =
          '<div class="jm-gp-top"><h3 id="jmUpH">Your groups</h3><div><button type="button" class="jm-fd-add" data-gpfind>Find a group</button><button type="button" class="jm-fd-add" data-gpnew>＋ Start</button></div></div>' +
          (G.length > 1
            ? '<div class="jm-gp-tabs" role="group" aria-label="Choose a group">' +
              G.map(function (g) {
                return (
                  '<button type="button" data-gpk="' +
                  esc(g.kind + ':' + g.id) +
                  '" aria-pressed="false">' +
                  esc(g.name) +
                  (g.fresh ? ' <i>' + g.fresh + '</i>' : '') +
                  '</button>'
                );
              }).join('') +
              '</div>'
            : '') +
          '<div class="jm-gp-talk"></div>';
        wireNone(inn);
        inn.querySelectorAll('[data-gpk]').forEach(function (b) {
          b.addEventListener('click', function () {
            load(
              G.filter(function (g) {
                return g.kind + ':' + g.id === b.getAttribute('data-gpk');
              })[0]
            );
          });
        });
        load(cur);
      })
      .catch(function (er) {
        inn.querySelector('.jm-up-msg').textContent = er.message;
      });
  }
  function when(t) {
    try {
      return new Date(t).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch (e) {
      return '';
    }
  }
  function toastMsg(t) {
    var m = $('#jmUp .jm-up-msg');
    if (m) m.textContent = t;
  }
  window.HTGGroups = {
    open: groupsOpen,
    find: groupsFind,
    start: groupNew,
    share: groupShare,
    hooks: hooks,
  };
  // opened from a link: #groups, #groups=find, #groups=class:<id>
  function fromHash() {
    var g = /^#groups(?:=(.+))?$/.exec(location.hash);
    if (g) g[1] === 'find' ? groupsFind() : groupsOpen(g[1] ? decodeURIComponent(g[1]) : undefined);
  }
  window.addEventListener('hashchange', fromHash);
  setTimeout(fromHash, 900);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-groups]');
    if (b) groupsOpen();
  });
})();
