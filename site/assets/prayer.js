/* heartturnglobal.org/prayer/: the Prayer Wall (accounts/prayer.js).
   One column: the hero card (a verse for the week, praying now, open requests, prayers this week, answered), your
   own requests (a check-in when one is due: has God answered?), "How can we pray for you?" (a first name or none,
   for the wall or for the pastors and team only), the praise reports, then the requests: Newest, Needs prayer,
   I'm praying, Mine, Answered, and the kinds of request. On each: Pray (counted once), praying now, a word of
   encouragement (one of a few, or your own words when signed in), Share (a picture of the request), Report.
   Anyone can pray without an account; signed in (the Discussion and God's Word account, localStorage 'htg.chat')
   your prayer list and your requests follow you to every device and come by email on Mondays.
   This device remembers the keys of the requests it made; an email's link (#mine=id.key) opens one anywhere.
   No browser pop-ups: everything is confirmed on the page. */
(function () {
  'use strict';
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var SITE = 'https://heartturnglobal.org';
  var root = document.getElementById('pw');
  if (!root) return;
  var KEYS = 'htg.prayer.mine',
    PRAYED = 'htg.prayer.prayed',
    SEEN = 'htg.prayer.seen';
  function ls(k, v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k) || '{}') || {};
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      return {};
    }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(s, r) {
    return (r || document).querySelector(s);
  }
  function $$(s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  }
  function account() {
    try {
      var a = JSON.parse(localStorage.getItem('htg.chat') || '{}');
      return a && a.token ? a : null;
    } catch (e) {
      return null;
    }
  }
  function call(method, path, body) {
    var a = account();
    return fetch(API + path, {
      method: method,
      headers: Object.assign({ 'Content-Type': 'application/json' }, a ? { Authorization: 'Bearer ' + a.token } : {}),
      body: body ? JSON.stringify(body) : undefined,
    }).then(function (r) {
      return r.json().then(
        function (j) {
          if (r.status === 401 && a && /sign in again/i.test((j && j.error) || '')) {
            // an old sign-in: carry on as a guest
            try {
              localStorage.removeItem('htg.chat');
            } catch (e) {
              /* ignore */
            }
          }
          if (!r.ok) throw new Error((j && j.error) || 'Something went wrong. Try again.');
          return j;
        },
        function () {
          throw new Error('The prayer wall is waking up. Give it a moment and try again.');
        }
      );
    });
  }
  function ago(t) {
    var s = (Date.now() - t) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + 'm ago';
    if (s < 86400) return Math.round(s / 3600) + 'h ago';
    if (s < 86400 * 7) return Math.round(s / 86400) + 'd ago';
    return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  function day(t) {
    return new Date(t).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
  }
  function svg(p) {
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      p +
      '</svg>'
    );
  }
  var ICON = {
    pray: svg(
      '<path d="M12 3.5c-.9 1.6-1.4 3.6-1.4 5.6v4.2l-3.3 3.3a2 2 0 0 0 0 2.8l.3.3h4.4"/><path d="M12 3.5c.9 1.6 1.4 3.6 1.4 5.6v4.2l3.3 3.3a2 2 0 0 1 0 2.8l-.3.3H12"/><path d="M12 9v10.7"/>'
    ),
    heart: svg(
      '<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z"/>'
    ),
    chat: svg('<path d="M20 12.5a7.5 7.5 0 0 1-11 6.6L4 20.5l1.4-4.5A7.5 7.5 0 1 1 20 12.5z"/>'),
    flag: svg('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'),
    share: svg('<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
    lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>'),
    star: svg('<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/>'),
    more: svg('<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>'),
    dove: svg(
      '<path d="M3 13c3 0 5.5-1 7.5-3.5C12 7.5 13 5 16 4c1.6-.5 3.2.2 4 1.5L22 6l-2 .8c0 5.7-4.4 10.2-10 10.2H6l-3 3v-4l2-1"/><path d="M14 9.5c-.5 2-2 3.5-4 4"/>'
    ),
    send: svg('<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    bell: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
  };
  // a verse for each week (KJV, as the rest of the site)
  var VERSES = [
    ['Bear ye one another’s burdens, and so fulfil the law of Christ.', 'Galatians 6:2'],
    ['For where two or three are gathered together in my name, there am I in the midst of them.', 'Matthew 18:20'],
    [
      'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.',
      'Philippians 4:6',
    ],
    ['The effectual fervent prayer of a righteous man availeth much.', 'James 5:16'],
    ['Rejoice evermore. Pray without ceasing. In every thing give thanks.', '1 Thessalonians 5:16–18'],
    ['Casting all your care upon him; for he careth for you.', '1 Peter 5:7'],
    [
      'Call unto me, and I will answer thee, and shew thee great and mighty things, which thou knowest not.',
      'Jeremiah 33:3',
    ],
  ];
  // a prayer to pray, and a verse, for each kind of request
  var GUIDE = {
    healing: [
      'Lord Jesus, You are the Great Physician. Lay Your hand on this one, bring healing and strength, guide every doctor and nurse, and give Your peace that passes understanding.',
      '“I am the LORD that healeth thee.” Exodus 15:26',
    ],
    family: [
      'Father, You set the lonely in families. Mend what is broken here, soften hearts, bring every child home to You, and let love and forgiveness win.',
      '“As for me and my house, we will serve the LORD.” Joshua 24:15',
    ],
    salvation: [
      'Lord, You are not willing that any should perish. Open eyes to see Jesus, draw this soul to Yourself, and send someone with the good news at the right time.',
      '“Believe on the Lord Jesus Christ, and thou shalt be saved.” Acts 16:31',
    ],
    provision: [
      'Father, You feed the birds of the air. Meet every need here: work, rent, food and wisdom, and let this one see Your faithful hand.',
      '“My God shall supply all your need.” Philippians 4:19',
    ],
    grief: [
      'God of all comfort, draw near to this broken heart. Hold them in their sorrow, carry them through each day, and fill them with the hope of the resurrection.',
      '“Blessed are they that mourn: for they shall be comforted.” Matthew 5:4',
    ],
    peace: [
      'Prince of Peace, quiet every fear. Give strength for today, rest for the night, and a heart that trusts You in everything.',
      '“Thou wilt keep him in perfect peace, whose mind is stayed on thee.” Isaiah 26:3',
    ],
    guidance: [
      'Lord, You promise wisdom to all who ask. Make the way plain, open the right doors, close the wrong ones, and give courage to follow You.',
      '“In all thy ways acknowledge him, and he shall direct thy paths.” Proverbs 3:6',
    ],
    church: [
      'Lord of the harvest, bless this church and ministry. Give its leaders wisdom and strength, its people unity and love, and many coming to faith.',
      '“The gates of hell shall not prevail against it.” Matthew 16:18',
    ],
    other: [
      'Father, You know every need before we ask. Meet this one right where they are, and let them know they are not alone.',
      '“Cast all your care upon him; for he careth for you.” 1 Peter 5:7',
    ],
  };
  var CATS = {
    healing: 'Healing',
    family: 'Family',
    salvation: 'Salvation',
    provision: 'Work and provision',
    grief: 'Grief and comfort',
    peace: 'Peace and strength',
    guidance: 'Guidance',
    church: 'Church and ministry',
    other: 'Other',
  };
  var TABS = [
    ['new', 'All'],
    ['needs', 'Needs prayer'],
    ['praying', 'I’m praying'],
    ['mine', 'Mine'],
    ['answered', 'Answered'],
  ];
  var S = {
    list: [],
    more: false,
    cat: '',
    sort: 'new',
    stats: null,
    praise: [],
    notes: [],
    me: null,
    mine: [],
    open: {}, // which cards have their encouragement or menu open
    seen: 0,
  };
  try {
    S.seen = +localStorage.getItem(SEEN) || 0;
  } catch (e) {
    /* storage blocked */
  }

  function initials(name) {
    return (
      String(name || '')
        .split(/\s+/)
        .filter(Boolean)
        .map(function (w) {
          return w[0];
        })
        .slice(0, 2)
        .join('')
        .toUpperCase() || '?'
    );
  }
  function tone(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
    return 'pw-tone-' + (h % 6);
  }
  function avatar(r) {
    if (r.team) return '<span class="pw-av pw-av-team" aria-hidden="true">' + ICON.lock + '</span>';
    if (!r.name) return '<span class="pw-av pw-av-anon" aria-hidden="true">' + ICON.pray + '</span>';
    return '<span class="pw-av ' + tone(r.name + r.id) + '" aria-hidden="true">' + esc(initials(r.name)) + '</span>';
  }
  function prayedAt(id) {
    return ls(PRAYED)[id] || 0;
  }
  function iPray(r) {
    return !!(r.praying || prayedAt(r.id));
  }
  // How many are praying; by name only the viewer's own brothers and sisters (the server sends those names only to
  // them): "Ruth, Mark and 19 others are praying", or "21 praying".
  function count(r) {
    return Math.max(r.people || 0, (r.friends || []).length + (iPray(r) ? 1 : 0));
  }
  function prayingText(r) {
    var n = count(r),
      names = (iPray(r) ? ['You'] : []).concat(r.friends || []);
    if (!n) return r.answered ? 'Give thanks with them' : 'Be the first to pray';
    if (!names.length) return n + ' praying';
    var others = n - names.length,
      list =
        names.length === 1
          ? names[0]
          : others > 0
            ? names.join(', ')
            : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    if (others > 0) list += ' and ' + others + (others === 1 ? ' other' : ' others');
    return list + (names.length === 1 && others <= 0 && names[0] !== 'You' ? ' is praying' : ' are praying');
  }
  function faces(r) {
    var people = (iPray(r) ? [(S.me && S.me.name) || 'You'] : []).concat(r.friends || []),
      n = Math.min(3, count(r));
    if (!n) return '';
    var h = '<span class="pw-faces" aria-hidden="true">';
    for (var i = 0; i < n; i++)
      h += people[i]
        ? '<span class="pw-face ' +
          (i === 0 && iPray(r) ? 'is-me' : tone(people[i] + r.id)) +
          '">' +
          esc(initials(people[i])) +
          '</span>'
        : '<span class="pw-face pw-tone-' +
          ((r.id.charCodeAt(i % r.id.length) + i) % 6) +
          '">' +
          ICON.heart +
          '</span>';
    return h + '</span>';
  }

  /* ---------- a request ---------- */
  function card(r) {
    var mine = r.mine || !!ls(KEYS)[r.id],
      me = iPray(r),
      again = me && prayedAt(r.id) && Date.now() - prayedAt(r.id) > 6 * 3600e3,
      isNew = S.seen && r.at > S.seen && !mine && !r.answered,
      o = S.open[r.id] || '',
      nWords = (r.words || []).length,
      notes = Object.keys(r.notes || {})
        .map(function (k) {
          return S.notes[k]
            ? '<li>' +
                esc(S.notes[k].replace(/ (\d )?[A-Z][a-z]+ \d+:\d+$/, '').replace(/\.$/, '')) +
                (r.notes[k] > 1 ? ' <b>' + r.notes[k] + '</b>' : '') +
                '</li>'
            : '';
        })
        .join(''),
      name = r.name || 'A friend';
    return (
      '<article class="pw-card pw-k-' +
      esc(r.cat) +
      (r.answered ? ' is-answered' : '') +
      (r.team ? ' is-team' : '') +
      (isNew ? ' is-new' : '') +
      '" id="p-' +
      esc(r.id) +
      '" aria-labelledby="pn-' +
      esc(r.id) +
      '">' +
      (r.answered ? '<p class="pw-ribbon">' + ICON.star + ' Answered prayer</p>' : '') +
      '<header class="pw-head">' +
      avatar(r) +
      '<div class="pw-who"><strong id="pn-' +
      esc(r.id) +
      '">' +
      esc(name) +
      (mine ? ' <span class="pw-you">(you)</span>' : '') +
      '</strong><span class="pw-meta"><a href="#p-' +
      esc(r.id) +
      '" class="pw-time" title="' +
      esc(new Date(r.at).toLocaleString()) +
      '">' +
      esc(ago(r.at)) +
      '</a><span class="pw-dot" aria-hidden="true">·</span><span class="pw-cat">' +
      esc(r.catName) +
      '</span>' +
      (r.team ? '<span class="pw-lock">' + ICON.lock + ' Pastors &amp; team only</span>' : '') +
      '</span></div>' +
      (isNew ? '<span class="pw-new">New</span>' : '') +
      '<button type="button" class="pw-more" data-menu="' +
      esc(r.id) +
      '" aria-expanded="' +
      (o === 'menu') +
      '" aria-controls="pm-' +
      esc(r.id) +
      '" aria-label="More for ' +
      esc(name) +
      '’s request">' +
      ICON.more +
      '</button></header>' +
      '<div class="pw-menu" id="pm-' +
      esc(r.id) +
      '"' +
      (o === 'menu' ? '' : ' hidden') +
      '>' +
      menu(r, mine) +
      '</div>' +
      '<p class="pw-body">' +
      esc(r.text) +
      '</p>' +
      (r.answered
        ? '<div class="pw-praise"><p class="pw-praise-k">Praise report · ' +
          esc(day(r.answered.at)) +
          '</p><p>' +
          esc(r.answered.text) +
          '</p></div>'
        : '') +
      (r.now && !r.answered
        ? '<p class="pw-live"><span class="pw-pulse" aria-hidden="true"></span>' +
          (r.now === 1 ? 'Someone is praying right now' : r.now + ' are praying right now') +
          '</p>'
        : '') +
      (notes ? '<ul class="pw-notes" aria-label="Words of encouragement">' + notes + '</ul>' : '') +
      '<footer class="pw-bar">' +
      '<button type="button" class="pw-pray' +
      (me && !again ? ' is-on' : '') +
      '" data-pray="' +
      esc(r.id) +
      '" aria-pressed="' +
      (me && !again) +
      '">' +
      ICON.pray +
      '<span class="pw-pray-l">' +
      (again ? 'Pray again' : me ? 'Prayed' : r.answered ? 'Give thanks' : 'Pray') +
      '</span><span class="pw-pray-n">' +
      (r.prayed || '') +
      '</span></button>' +
      '<span class="pw-praying">' +
      faces(r) +
      '<span>' +
      esc(prayingText(r)) +
      '</span></span>' +
      '<span class="pw-acts">' +
      (r.team
        ? ''
        : '<button type="button" class="pw-ic" data-share="' +
          esc(r.id) +
          '" aria-label="Share ' +
          esc(name) +
          '’s request">' +
          ICON.share +
          '</button>') +
      '<button type="button" class="pw-enc-b" data-enc="' +
      esc(r.id) +
      '" aria-expanded="' +
      (o === 'enc') +
      '" aria-controls="pe-' +
      esc(r.id) +
      '">' +
      ICON.chat +
      '<span>' +
      (nWords ? nWords + (nWords === 1 ? ' word' : ' words') : 'Encourage') +
      '</span></button></span></footer>' +
      '<div class="pw-enc" id="pe-' +
      esc(r.id) +
      '"' +
      (o === 'enc' ? '' : ' hidden') +
      '>' +
      encourage(r) +
      '</div></article>'
    );
  }
  function menu(r, mine) {
    var h = '';
    if (mine) h += '<button type="button" data-manage="' + esc(r.id) + '">' + ICON.dove + ' Update my request</button>';
    if (S.me && S.me.team)
      h +=
        '<button type="button" class="pw-warn" data-hide="' +
        esc(r.id) +
        '">' +
        ICON.x +
        ' Hide from the wall (team)</button>';
    if (!mine) h += '<button type="button" data-rep="' + esc(r.id) + '">' + ICON.flag + ' Report this request</button>';
    // block whoever asked (signed in, and only a request made with an account): theirs go from sight everywhere
    if (!mine && r.canBlock)
      h += '<button type="button" data-block="' + esc(r.id) + '">' + ICON.x + ' Block this person</button>';
    return h + '<p class="pw-menu-say" role="status"></p>';
  }
  function encourage(r) {
    var words = (r.words || [])
      .map(function (w) {
        return (
          '<li class="pw-word' +
          (w.held ? ' is-held' : '') +
          '"><span class="pw-av pw-av-sm ' +
          tone(w.name + w.id) +
          '" aria-hidden="true">' +
          esc(initials(w.name)) +
          '</span><div class="pw-bubble"><p class="pw-word-h"><strong>' +
          esc(w.name) +
          '</strong> <span>' +
          esc(ago(w.at)) +
          '</span>' +
          (w.held ? ' <span class="pw-held">Waiting for our team</span>' : '') +
          '</p><p>' +
          esc(w.text) +
          '</p>' +
          (w.canRemove
            ? '<button type="button" class="pw-link" data-wdel="' +
              esc(w.id) +
              '" data-for="' +
              esc(r.id) +
              '">Remove</button>'
            : '<button type="button" class="pw-link" data-wrep="' +
              esc(w.id) +
              '" data-for="' +
              esc(r.id) +
              '">Report</button>') +
          (w.canBlock
            ? ' <button type="button" class="pw-link" data-wblock="' +
              esc(w.id) +
              '" data-for="' +
              esc(r.id) +
              '">Block this person</button>'
            : '') +
          '</div></li>'
        );
      })
      .join('');
    return (
      (words ? '<ul class="pw-words">' + words + '</ul>' : '') +
      '<p class="pw-enc-k">Send a word</p><div class="pw-chips" role="group" aria-label="Choose a word of encouragement">' +
      S.notes
        .map(function (n, i) {
          return '<button type="button" data-note="' + i + '" data-for="' + esc(r.id) + '">' + esc(n) + '</button>';
        })
        .join('') +
      '</div>' +
      (S.me
        ? '<form class="pw-reply" data-word="' +
          esc(r.id) +
          '"><label class="vh" for="pw-w-' +
          esc(r.id) +
          '">Write your own words of encouragement</label><textarea id="pw-w-' +
          esc(r.id) +
          '" rows="1" maxlength="300" placeholder="Or write your own: a word, a verse…" required aria-describedby="pw-rl-' +
          esc(r.id) +
          '"></textarea><button type="submit" class="pw-send" aria-label="Send">' +
          ICON.send +
          '</button></form><p class="pw-hint" id="pw-rl-' +
          esc(r.id) +
          '">Two requirements: respect and love. Our team reads anything reported.</p>'
        : '<p class="pw-hint"><button type="button" class="pw-link" data-signin>Sign in</button> to write your own words.</p>') +
      '<p class="pw-enc-say" role="status"></p>'
    );
  }

  /* ---------- the page ---------- */
  function heroStats() {
    var st = S.stats || { week: 0, requests: 0, answered: 0, now: 0 };
    return (
      (st.now
        ? '<div class="pw-stat is-live"><dt><span class="pw-pulse" aria-hidden="true"></span>Praying now</dt><dd>' +
          st.now.toLocaleString() +
          '</dd></div>'
        : '') +
      '<div class="pw-stat"><dt>Open requests</dt><dd>' +
      st.requests.toLocaleString() +
      '</dd></div><div class="pw-stat"><dt>Prayers this week</dt><dd>' +
      st.week.toLocaleString() +
      '</dd></div><div class="pw-stat"><dt>Answered</dt><dd>' +
      st.answered.toLocaleString() +
      '</dd></div>'
    );
  }
  function drawMe() {
    var a = S.me;
    $('#pwMe').innerHTML = a
      ? '<span class="pw-av pw-av-sm ' +
        tone(a.name || 'me') +
        '" aria-hidden="true">' +
        esc(initials(a.name || 'Me')) +
        '</span><p>Signed in as <b>' +
        esc(a.name || 'you') +
        '</b>' +
        (a.team ? ' · <span class="pw-lock">' + ICON.lock + ' team</span>' : '') +
        '. Your prayer list follows you, and comes by email on Monday mornings. <a href="/account/notifications/">Email settings</a></p>' +
        '<label class="pw-quiet"><input type="checkbox" data-pquiet' +
        (a.quiet ? ' checked' : '') +
        '> <span>Pray quietly: don’t show my name to my brothers and sisters</span></label>'
      : '<span class="pw-av pw-av-sm pw-av-anon" aria-hidden="true">' +
        ICON.user +
        '</span><p>Anyone can pray here, no account needed. <b>Sign in</b> to keep your prayer list on every device, get it by email on Mondays, and write your own words of encouragement.</p><button type="button" class="btn btn-line pw-sm" data-signin>Sign in</button>';
    loadSched();
    var f = $('#pwForm');
    if (f) {
      $('#pw-name-row').hidden = !!a;
      $('#pw-email-row').hidden = !!a;
      $('#pw-text').placeholder = 'How can we pray for you' + (a && a.name ? ', ' + a.name : '') + '?';
    }
  }
  function drawMine() {
    var box = $('#pwMine'),
      due = S.mine.filter(function (r) {
        return r.checkin;
      });
    var waiting = S.mine.filter(function (r) {
      return r.held && !r.checkin;
    });
    box.hidden = !due.length && !waiting.length;
    box.innerHTML =
      due.map(checkinCard).join('') +
      waiting
        .map(function (r) {
          return (
            '<div class="pw-wait"><span class="pw-av pw-av-sm pw-av-anon" aria-hidden="true">' +
            ICON.dove +
            '</span><p><b>Your request is with our team.</b> They’ll read it and put it on the wall shortly. “' +
            esc(r.text.length > 90 ? r.text.slice(0, 90) + '…' : r.text) +
            '”</p></div>'
          );
        })
        .join('');
  }
  function checkinCard(r) {
    var weeks = Math.max(1, Math.round((Date.now() - r.at) / (7 * 864e5)));
    return (
      '<section class="pw-check" aria-labelledby="ck-' +
      esc(r.id) +
      '"><span class="pw-check-ic" aria-hidden="true">' +
      ICON.dove +
      '</span><div><h2 id="ck-' +
      esc(r.id) +
      '">Has God answered your prayer?</h2><p class="pw-check-q">“' +
      esc(r.text.length > 160 ? r.text.slice(0, 160) + '…' : r.text) +
      '”</p><p class="pw-meta">You shared this ' +
      (weeks === 1 ? 'about a week' : weeks + ' weeks') +
      ' ago' +
      (r.prayed ? ' · ' + r.prayed + ' prayed' : '') +
      '.</p>' +
      answerForm(r) +
      '</div></section>'
    );
  }
  function answerForm(r) {
    return (
      '<form class="pw-ans" data-answer="' +
      esc(r.id) +
      '"><label for="pa-' +
      esc(r.id) +
      '">Yes! Share a praise report</label><textarea class="input" id="pa-' +
      esc(r.id) +
      '" rows="3" maxlength="700" placeholder="Tell everyone what God did. It will encourage someone else." required></textarea>' +
      '<div class="pw-ans-b"><button type="submit" class="btn btn-dawn pw-sm">' +
      ICON.star +
      ' Yes, it’s answered</button><button type="button" class="btn btn-line pw-sm" data-still="' +
      esc(r.id) +
      '">Still praying</button><button type="button" class="pw-link" data-down="' +
      esc(r.id) +
      '">Take it down</button></div><p class="pw-ans-say" role="status"></p></form>'
    );
  }
  function drawPraise() {
    var p = S.praise || [],
      box = $('#pwPraise');
    box.hidden = !p.length || S.sort === 'answered';
    box.innerHTML = p.length
      ? '<div class="pw-sec-h"><h2>' +
        ICON.star +
        ' Praise reports</h2><button type="button" class="pw-link" data-sort="answered">See all</button></div><ul class="pw-praise-row">' +
        p
          .map(function (r) {
            return (
              '<li><a href="#p-' +
              esc(r.id) +
              '" data-goto="' +
              esc(r.id) +
              '"><p class="pw-praise-k">' +
              esc(r.catName) +
              ' · ' +
              esc(day(r.answered.at)) +
              '</p><p class="pw-praise-t">“' +
              esc(r.answered.text.length > 150 ? r.answered.text.slice(0, 150) + '…' : r.answered.text) +
              '”</p><p class="pw-praise-w">' +
              esc(r.name || 'A friend') +
              (r.prayed ? ' · ' + r.prayed + ' prayed' : '') +
              '</p></a></li>'
            );
          })
          .join('') +
        '</ul>'
      : '';
  }
  function draw() {
    $('#pwStats').innerHTML = heroStats();
    drawPraise();
    var nPraying = Object.keys(ls(PRAYED)).length;
    if (S.me && S.me.praying) nPraying = Math.max(nPraying, S.me.praying.length);
    $('#pwTabs').innerHTML = TABS.map(function (t) {
      return (
        '<button type="button" data-sort="' +
        t[0] +
        '" aria-pressed="' +
        (S.sort === t[0]) +
        '">' +
        (t[0] === 'answered' ? ICON.star : '') +
        esc(t[1]) +
        (t[0] === 'mine' && S.mine.length ? '<span class="pw-n">' + S.mine.length + '</span>' : '') +
        '</button>'
      );
    }).join('');
    $('#pwCats').innerHTML =
      '<button type="button" data-cat=""' +
      ' aria-pressed="' +
      !S.cat +
      '">Every kind</button>' +
      Object.keys(CATS)
        .map(function (k) {
          return (
            '<button type="button" class="pw-k-' +
            k +
            '" data-cat="' +
            k +
            '" aria-pressed="' +
            (S.cat === k) +
            '"><i aria-hidden="true"></i>' +
            esc(CATS[k]) +
            '</button>'
          );
        })
        .join('');
    var wall = $('#pwWall');
    var empty = {
      new: ['The wall is quiet.', 'Be the first to share a request. Brothers and sisters are ready to pray with you.'],
      needs: ['Every request has been prayed for.', 'Thank you. Check back soon, or share a request of your own.'],
      praying: [
        'Your prayer list is empty.',
        'Tap Pray on any request and it will be here' + (S.me ? ', and in your Monday email.' : '.'),
      ],
      mine: [
        'You haven’t shared a request yet.',
        'Whatever is on your heart, big or small, we’d love to pray with you.',
      ],
      answered: ['No answered prayers yet.', 'When God answers a request, it’s celebrated here.'],
    }[S.sort];
    wall.innerHTML = S.list.length
      ? S.list.map(card).join('')
      : '<div class="pw-empty"><span aria-hidden="true">' +
        ICON.dove +
        '</span><h2>' +
        esc(empty[0]) +
        '</h2><p>' +
        esc(empty[1]) +
        '</p></div>';
    $('#pwMore').hidden = !S.more || S.sort === 'mine';
  }

  function load(more) {
    var wall = $('#pwWall');
    if (S.sort === 'mine') {
      S.list = S.mine.filter(function (r) {
        return !S.cat || r.cat === S.cat;
      });
      S.more = false;
      draw();
      return Promise.resolve();
    }
    var q =
      '?sort=' +
      S.sort +
      (S.cat ? '&cat=' + S.cat : '') +
      (S.sort === 'praying' ? '&ids=' + encodeURIComponent(Object.keys(ls(PRAYED)).slice(-80).join(',')) : '') +
      (more && S.list.length ? '&before=' + S.list[S.list.length - 1].at : '');
    if (!more) wall.setAttribute('aria-busy', 'true');
    return call('GET', '/prayer/wall' + q).then(
      function (j) {
        S.list = more ? S.list.concat(j.list) : j.list;
        S.more = j.more;
        S.stats = j.stats;
        S.praise = j.praise || [];
        S.notes = j.notes || S.notes;
        var was = !!S.me;
        S.me = j.me;
        if (was !== !!S.me) drawMe();
        if (S.me && S.me.praying) {
          // the account's list, remembered here too
          var p = ls(PRAYED);
          S.me.praying.forEach(function (id) {
            if (!p[id]) p[id] = 1;
          });
          ls(PRAYED, p);
        }
        wall.removeAttribute('aria-busy');
        draw();
      },
      function (e) {
        wall.removeAttribute('aria-busy');
        wall.innerHTML =
          '<div class="pw-empty"><h2>The wall didn’t open</h2><p>' +
          esc(e.message) +
          '</p><button type="button" class="btn btn-line pw-sm" data-retry>Try again</button></div>';
      }
    );
  }
  function loadMine() {
    var keys = ls(KEYS);
    if (!Object.keys(keys).length && !account()) {
      S.mine = [];
      return Promise.resolve();
    }
    return call('POST', '/prayer/mine', { keys: keys }).then(
      function (j) {
        S.mine = j.list;
        var k = ls(KEYS);
        j.list.forEach(function (r) {
          if (r.key) k[r.id] = r.key;
        });
        ls(KEYS, k);
        drawMine();
      },
      function () {
        S.mine = [];
      }
    );
  }
  function say(msg) {
    var n = $('#pwSay');
    n.textContent = '';
    setTimeout(function () {
      n.textContent = msg;
    }, 30);
  }
  function find(id) {
    return (
      S.list.filter(function (r) {
        return r.id === id;
      })[0] ||
      S.mine.filter(function (r) {
        return r.id === id;
      })[0] ||
      S.praise.filter(function (r) {
        return r.id === id;
      })[0]
    );
  }
  function redraw(id) {
    var r = find(id),
      el = document.getElementById('p-' + id);
    if (!r || !el) return;
    var focus = document.activeElement && el.contains(document.activeElement) ? document.activeElement : null,
      sel = focus
        ? focus.getAttribute('data-pray')
          ? '[data-pray]'
          : focus.getAttribute('data-enc')
            ? '[data-enc]'
            : focus.getAttribute('data-menu')
              ? '[data-menu]'
              : null
        : null;
    el.outerHTML = card(r);
    if (sel) {
      var f = $(sel, document.getElementById('p-' + id));
      if (f) f.focus();
    }
  }
  function goTo(id) {
    var el = document.getElementById('p-' + id);
    if (el) {
      el.scrollIntoView({ block: 'center' });
      el.classList.add('pw-flash');
      var h = $('.pw-time', el);
      if (h) h.focus({ preventScroll: true });
      return true;
    }
    return false;
  }

  function pray(id, btn) {
    var p = ls(PRAYED),
      r = find(id);
    if (p[id] && Date.now() - p[id] < 6 * 3600e3) {
      say('You prayed for this today. Thank you.');
      return Promise.resolve();
    }
    p[id] = Date.now();
    ls(PRAYED, p);
    if (btn) btn.classList.add('pw-pop');
    return call('POST', '/prayer/pray', { id: id }).then(
      function (j) {
        S.stats = j.stats;
        [S.list, S.mine, S.praise].forEach(function (l) {
          l.forEach(function (x) {
            if (x.id === id) {
              x.prayed = j.prayed;
              x.people = j.people;
              x.friends = j.friends || [];
              x.now = j.now;
              if (S.me) x.praying = true;
            }
          });
        });
        if (S.me && S.me.praying && S.me.praying.indexOf(id) < 0) S.me.praying.push(id);
        redraw(id);
        $('#pwStats').innerHTML = heroStats();
        say(
          (r && r.answered ? 'Amen. Thank you for giving thanks. ' : 'Thank you for praying. ') +
            j.prayed +
            (j.prayed === 1 ? ' has' : ' have') +
            ' prayed for this.'
        );
      },
      function (e) {
        var q = ls(PRAYED);
        delete q[id];
        ls(PRAYED, q);
        say(e.message);
      }
    );
  }

  /* ---------- Pray for someone now ---------- */
  var NOW = [];
  function dlgOpen(d) {
    if (!d.open) {
      if (d.showModal) d.showModal();
      else d.setAttribute('open', '');
    }
  }
  function prayNow() {
    var pool = S.list.filter(function (r) {
      return !iPray(r) && !r.answered && NOW.indexOf(r.id) < 0;
    });
    if (!pool.length)
      pool = S.list.filter(function (r) {
        return !r.answered;
      });
    if (!pool.length) {
      say('There are no requests to pray for right now.');
      return;
    }
    pool.sort(function (a, z) {
      return (a.prayed || 0) - (z.prayed || 0);
    });
    var r = pool[Math.floor(Math.random() * Math.min(5, pool.length))],
      g = GUIDE[r.cat] || GUIDE.other;
    NOW.push(r.id);
    call('POST', '/prayer/now', { id: r.id }).catch(function () {});
    var d = $('#pwNow');
    $('#pwNowBody').innerHTML =
      '<p class="pw-eye">' +
      esc(r.catName) +
      '</p><h2 id="pwNowH">Pray with us</h2><blockquote class="pw-nt"><p>' +
      esc(r.text) +
      '</p><cite>' +
      esc(r.name || 'A friend') +
      '</cite></blockquote>' +
      '<p class="pw-g">' +
      esc(g[0]) +
      ' In Jesus’ name, amen.</p><p class="pw-v">' +
      esc(g[1]) +
      '</p>' +
      '<div class="pw-nb"><button type="button" class="btn btn-dawn" data-amen="' +
      esc(r.id) +
      '">' +
      ICON.pray +
      ' Amen, I prayed</button><button type="button" class="btn btn-line" data-another>Another request</button></div>';
    dlgOpen(d);
    var f = $('[data-amen]', d);
    if (f) f.focus();
  }

  /* ---------- your own request ---------- */
  function manage(id, fromLink) {
    var r = find(id);
    var d = $('#pwManage');
    if (!r) {
      $('#pwManageBody').innerHTML =
        '<p>That request isn’t on the wall any more. It may have been taken down.</p><div class="pw-nb"><button type="button" class="btn btn-line" data-close>Back to the wall</button></div>';
      dlgOpen(d);
      return;
    }
    $('#pwManageBody').innerHTML =
      '<blockquote class="pw-nt"><p>' +
      esc(r.text) +
      '</p><cite>' +
      esc(r.name || 'Anonymous') +
      ' · ' +
      esc(ago(r.at)) +
      (r.team ? ' · Pastors and team only' : '') +
      '</cite></blockquote>' +
      (r.held ? '<p class="notice wait">Our team will read it and put it on the wall shortly.</p>' : '') +
      '<p class="pw-meta">' +
      esc(prayingText(r)) +
      '.</p>' +
      (r.answered
        ? '<div class="pw-praise"><p class="pw-praise-k">Your praise report · ' +
          esc(day(r.answered.at)) +
          '</p><p>' +
          esc(r.answered.text) +
          '</p></div><div class="pw-nb"><button type="button" class="pw-link" data-down="' +
          esc(r.id) +
          '">Take it down</button></div><p class="pw-ans-say" role="status"></p>'
        : answerForm(r)) +
      (fromLink && !S.me
        ? '<p class="pw-hint"><button type="button" class="pw-link" data-quiet="' +
          esc(r.id) +
          '">No more emails about this request</button></p>'
        : '');
    dlgOpen(d);
  }
  function afterMine(id, msg) {
    return loadMine().then(function () {
      return load().then(function () {
        say(msg);
      });
    });
  }

  /* ---------- sign in (the Discussion and God's Word account) ---------- */
  function signIn() {
    var d = $('#pwSign');
    $('#pwSignSay').textContent = '';
    $('#pwSignSay').className = 'notice';
    dlgOpen(d);
    $('#pw-se').focus();
  }

  /* ---------- a prayer schedule (accounts/prayer-schedule.js): reminders at the times you choose ---------- */
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var SC = { open: false, data: null, draft: null, busy: false };
  function myTz() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Chicago';
    } catch (e) {
      return 'America/Chicago';
    }
  }
  function tzList(cur) {
    var l = [];
    try {
      l = Intl.supportedValuesOf('timeZone');
    } catch (e) {
      l = [
        'America/New_York',
        'America/Chicago',
        'America/Denver',
        'America/Phoenix',
        'America/Los_Angeles',
        'America/Anchorage',
        'Pacific/Honolulu',
        'Europe/London',
        'Africa/Lagos',
        'Africa/Nairobi',
        'Asia/Kolkata',
        'Asia/Manila',
        'Australia/Sydney',
      ];
    }
    if (l.indexOf(cur) < 0) l = [cur].concat(l);
    return l;
  }
  // a sentence's end, without a second period after "p.m."
  function dot(x) {
    return /\.$/.test(x) ? x : x + '.';
  }
  function t12(tm) {
    var h = +tm.slice(0, 2),
      m = tm.slice(3);
    if (tm === '12:00') return 'noon';
    return (h % 12 || 12) + (m === '00' ? '' : ':' + m) + (h < 12 ? ' a.m.' : ' p.m.');
  }
  function canPush() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }
  function schedLine() {
    var d = SC.data && SC.data.schedule;
    if (!S.me) return 'Choose times to pray, and we’ll remind you with a few requests.';
    if (!d || !d.on) return 'Off. Choose times to pray, and we’ll remind you with a few requests.';
    if (d.paused) return dot('Paused. ' + d.times.map(t12).join(', '));
    return (
      d.times.map(t12).join(', ') +
      (d.days.length === 7
        ? ', every day'
        : ' on ' +
          d.days
            .map(function (x) {
              return DAYS[x].slice(0, 3);
            })
            .join(', ')) +
      (d.nextText ? '. Next: ' + dot(d.nextText) : '.')
    );
  }
  function drawSched() {
    var box = $('#schedule');
    if (!box) return;
    var d = SC.draft,
      on = SC.data && SC.data.schedule && SC.data.schedule.on,
      paused = on && SC.data.schedule.paused;
    var h =
      '<div class="pw-sched-top"><span class="pw-sched-ic" aria-hidden="true">' +
      ICON.bell +
      '</span><div><h2 id="pwSchedH">Prayer schedule' +
      (on ? (paused ? ' <span class="pw-chip-s is-paused">Paused</span>' : ' <span class="pw-chip-s">On</span>') : '') +
      '</h2><p>' +
      esc(schedLine()) +
      '</p></div>' +
      (S.me
        ? '<button type="button" class="btn btn-line pw-sm" data-sched-open aria-expanded="' +
          SC.open +
          '" aria-controls="pwSchedEd">' +
          (SC.open ? 'Close' : on ? 'Change' : 'Set up') +
          '</button>'
        : '<button type="button" class="btn btn-line pw-sm" data-signin>Sign in</button>') +
      '</div>';
    if (S.me && SC.open && d) {
      var presets = (SC.data && SC.data.presets) || [];
      h +=
        '<form class="pw-sched-ed" id="pwSchedEd" novalidate><fieldset><legend>When</legend><div class="pw-chips-row">' +
        presets
          .map(function (p) {
            var has = d.times.indexOf(p.time) >= 0;
            return (
              '<button type="button" class="pw-tog" data-preset="' +
              p.time +
              '" aria-pressed="' +
              has +
              '">' +
              esc(p.name) +
              ' <span>' +
              esc(t12(p.time)) +
              '</span></button>'
            );
          })
          .join('') +
        '</div><ul class="pw-times" aria-label="Your times">' +
        d.times
          .map(function (t) {
            return (
              '<li>' +
              esc(t12(t)) +
              '<button type="button" data-untime="' +
              t +
              '" aria-label="Remove ' +
              esc(t12(t)) +
              '">' +
              ICON.x +
              '</button></li>'
            );
          })
          .join('') +
        '</ul><div class="pw-addtime"><label for="pw-newtime">Another time</label><input class="input" type="time" id="pw-newtime" step="300"><button type="button" class="btn btn-line pw-sm" data-addtime>Add</button></div></fieldset>' +
        '<fieldset><legend>Days</legend><div class="pw-days">' +
        DAYS.map(function (n, i) {
          return (
            '<label class="pw-day"><input type="checkbox" name="day" value="' +
            i +
            '"' +
            (d.days.indexOf(i) >= 0 ? ' checked' : '') +
            '><span><abbr title="' +
            n +
            '">' +
            n.slice(0, 3) +
            '</abbr></span></label>'
          );
        }).join('') +
        '</div></fieldset>' +
        '<label class="pw-f" for="pw-tz">Time zone<select class="input" id="pw-tz">' +
        tzList(d.tz)
          .map(function (z) {
            return '<option' + (z === d.tz ? ' selected' : '') + '>' + esc(z) + '</option>';
          })
          .join('') +
        '</select></label><p class="pw-hint">' +
        (d.tz === myTz() ? 'Found from this device.' : 'This device says ' + esc(myTz()) + '.') +
        '</p>' +
        '<fieldset><legend>How</legend><label class="check"><input type="checkbox" id="pw-sem"' +
        (d.email ? ' checked' : '') +
        '> <span>By email</span></label>' +
        (SC.data && SC.data.push && SC.data.push.ready && canPush()
          ? '<label class="check"><input type="checkbox" id="pw-spu"' +
            (d.push ? ' checked' : '') +
            '> <span>A notification on this device</span></label>'
          : '') +
        '</fieldset><div class="pw-nb"><button type="submit" class="btn btn-dawn pw-sm">' +
        (on ? 'Save changes' : 'Turn on reminders') +
        '</button>' +
        (on
          ? '<button type="button" class="btn btn-line pw-sm" data-spause>' +
            (paused ? 'Resume' : 'Pause') +
            '</button><button type="button" class="btn btn-line pw-sm" data-stest>Send me one now</button><button type="button" class="pw-link" data-soff>Turn off</button>'
          : '') +
        '</div><p class="notice" id="pwSchedSay" role="status"></p></form>';
    }
    box.innerHTML = h;
  }
  function schedSay(msg, ok) {
    var n = $('#pwSchedSay');
    if (n) {
      n.className = 'notice ' + (ok ? 'ok' : 'bad');
      n.textContent = msg;
    } else say(msg);
  }
  function loadSched() {
    if (!S.me) {
      SC.data = null;
      drawSched();
      return Promise.resolve();
    }
    return call('GET', '/prayer/schedule').then(
      function (j) {
        SC.data = j;
        drawSched();
      },
      function () {
        drawSched();
      }
    );
  }
  function draftFrom() {
    var d = (SC.data && SC.data.schedule) || null;
    SC.draft = {
      times: d && d.times && d.times.length ? d.times.slice() : ['07:00'],
      days: d && d.days ? d.days.slice() : [0, 1, 2, 3, 4, 5, 6],
      tz: (d && d.tz) || myTz(),
      email: d ? d.email : true,
      push: d ? d.push : false,
    };
  }
  function readDraft() {
    var f = $('#pwSchedEd');
    if (!f) return;
    SC.draft.days = $$('input[name=day]', f)
      .filter(function (x) {
        return x.checked;
      })
      .map(function (x) {
        return +x.value;
      });
    SC.draft.tz = $('#pw-tz').value;
    SC.draft.email = $('#pw-sem').checked;
    var pu = $('#pw-spu');
    SC.draft.push = pu ? pu.checked : SC.draft.push;
  }
  // this browser's push subscription, through God's Word's service worker (the same keys as its reminders)
  function pushSub() {
    var key;
    return call('GET', '/push/key')
      .then(function (j) {
        key = j.key;
        return Notification.requestPermission();
      })
      .then(function (perm) {
        if (perm !== 'granted')
          throw new Error(
            'Notifications are blocked for this site. Allow them in your browser’s settings, or use email.'
          );
        return navigator.serviceWorker.register('/bible/sw.js', { scope: '/bible/' });
      })
      .then(function () {
        return navigator.serviceWorker.getRegistration('/bible/');
      })
      .then(function (reg) {
        var wait = function () {
          return reg.active
            ? reg
            : new Promise(function (ok) {
                setTimeout(function () {
                  ok(navigator.serviceWorker.getRegistration('/bible/').then(wait));
                }, 300);
              });
        };
        return wait();
      })
      .then(function (reg) {
        return reg.pushManager.getSubscription().then(function (old) {
          if (old) return old;
          var raw = atob(key.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((key.length + 3) % 4)),
            k = new Uint8Array(raw.length);
          for (var i = 0; i < raw.length; i++) k[i] = raw.charCodeAt(i);
          return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
        });
      })
      .then(function (sub) {
        return sub.toJSON();
      });
  }
  function saveSched(body, msg) {
    if (SC.busy) return;
    SC.busy = true;
    var wantPush = body.push;
    delete body.push;
    var go = function (b) {
      return call('PUT', '/prayer/schedule', b).then(function (j) {
        SC.busy = false;
        SC.data = j;
        draftFrom();
        drawSched();
        var sc = j.schedule;
        schedSay(
          msg ||
            (sc.on ? 'Saved. ' + (sc.nextText ? 'Your next reminder: ' + dot(sc.nextText) : '') : 'Reminders are off.'),
          true
        );
        say(msg || 'Your prayer schedule is saved.');
      });
    };
    var had = SC.data && SC.data.schedule && SC.data.schedule.push;
    var p =
      wantPush === true && !had
        ? pushSub().then(function (sub) {
            body.sub = sub;
            return go(body);
          })
        : wantPush === false && had
          ? ((body.sub = null), go(body))
          : go(body);
    return p.catch(function (e) {
      SC.busy = false;
      schedSay(e.message);
    });
  }
  /* ---------- the page ---------- */
  var V = VERSES[Math.floor(Date.now() / (7 * 864e5)) % VERSES.length];
  root.innerHTML =
    '<div class="pw-col">' +
    '<section class="pw-hero" aria-labelledby="pwH"><div class="pw-sky" aria-hidden="true"></div><h1 id="pwH">Prayer Wall</h1>' +
    '<blockquote class="pw-verse"><p>“' +
    esc(V[0]) +
    '”</p><cite>' +
    esc(V[1]) +
    '</cite></blockquote><dl class="pw-stats" id="pwStats" aria-live="polite"></dl>' +
    '<div class="pw-cta"><a class="btn btn-dawn" href="#ask" data-ask>Ask for prayer</a><button type="button" class="btn pw-ghost" data-now>' +
    ICON.pray +
    ' Pray for someone now</button></div></section>' +
    '<div class="pw-me" id="pwMe"></div>' +
    '<section class="pw-sched" id="schedule" aria-labelledby="pwSchedH"></section>' +
    '<div class="pw-mine" id="pwMine" hidden></div>' +
    '<form class="pw-compose" id="pwForm" novalidate aria-labelledby="pwAskH"><h2 id="pwAskH" class="vh">Ask for prayer</h2>' +
    '<label class="vh" for="pw-text">How can we pray for you?</label><textarea id="pw-text" name="text" rows="3" maxlength="900" required placeholder="How can we pray for you?"></textarea>' +
    '<div class="pw-row" id="pw-name-row"><label class="pw-f"><span>Your first name <span class="muted">(or leave it empty)</span></span><input class="input" name="name" maxlength="40" autocomplete="given-name"></label></div>' +
    '<div class="pw-row pw-row-2"><label class="pw-f">Kind of request<select class="input" name="cat" id="pw-cat"></select></label>' +
    '<div class="pw-f" id="pw-email-row"><label for="pw-email">Email <span class="muted">(optional, never shown)</span></label><input class="input" id="pw-email" name="email" type="email" autocomplete="email" aria-describedby="pwEmailHint"></div></div>' +
    '<div class="pw-toggles"><label class="pw-pill"><input type="checkbox" name="anon"><span>' +
    ICON.user +
    ' Post anonymously</span></label><label class="pw-pill"><input type="checkbox" name="team"><span>' +
    ICON.lock +
    ' Pastors &amp; team only</span></label><button type="submit" class="btn btn-dawn pw-share">Share request</button></div>' +
    '<p class="pw-hint" id="pwEmailHint">We’ll let you know how many have prayed, and check in about your request now and then: has God answered? Please share only first names, and nothing private about anyone else. Two requirements here: respect and love.</p>' +
    '<div class="hp" aria-hidden="true" style="position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
    '<p class="notice" id="pwAskNote" role="status"></p></form>' +
    '<section class="pw-praise-box" id="pwPraise" aria-label="Praise reports" hidden></section>' +
    '<nav class="pw-filter" aria-label="Show requests"><div class="pw-tabs" id="pwTabs" role="group" aria-label="Which requests"></div><div class="pw-cats" id="pwCats" role="group" aria-label="Kind of request"></div></nav>' +
    '<div class="pw-list" id="pwWall" aria-busy="true" aria-live="polite"><div class="pw-empty"><p>Opening the wall…</p></div></div>' +
    '<p class="pw-morew"><button type="button" class="btn btn-line" id="pwMore" hidden>Show more requests</button></p>' +
    '<p class="pw-foot">Every request is read with care, and the wall is kept with respect and love. If you are in danger, call 911. If you are thinking about ending your life, call or text 988. Want someone to pray with you? Write to <a href="mailto:info@heartturnglobal.org">info@heartturnglobal.org</a>.</p>' +
    '</div>' +
    '<p class="vh" id="pwSay" aria-live="polite"></p>' +
    '<dialog class="pw-dlg" id="pwNow" aria-labelledby="pwNowH"><div class="pw-form"><button type="button" class="pw-x" data-close aria-label="Close">' +
    ICON.x +
    '</button><div id="pwNowBody"></div></div></dialog>' +
    '<dialog class="pw-dlg" id="pwManage" aria-labelledby="pwManageH"><div class="pw-form"><button type="button" class="pw-x" data-close aria-label="Close">' +
    ICON.x +
    '</button><h2 id="pwManageH">Your request</h2><div id="pwManageBody"></div></div></dialog>' +
    '<dialog class="pw-dlg" id="pwSign" aria-labelledby="pwSignH"><form class="pw-form" id="pwSignForm" novalidate><button type="button" class="pw-x" data-close aria-label="Close">' +
    ICON.x +
    '</button><h2 id="pwSignH">Sign in</h2><p class="muted">With your Heart Turn Global account: the same one as the Discussion and God’s Word.</p>' +
    '<label class="pw-f" for="pw-se">Email<input class="input" id="pw-se" name="email" type="email" autocomplete="email" required></label>' +
    '<label class="pw-f" for="pw-sp">Password<input class="input" id="pw-sp" name="password" type="password" autocomplete="current-password" required></label>' +
    '<div class="pw-nb"><button type="submit" class="btn btn-ink">Sign in</button><a class="btn btn-line" href="/bible/#me">Make a free account</a></div>' +
    '<p class="pw-hint">Forgot your password? Choose “Forgot your password?” when you sign in to <a href="/study/">the Discussion</a>.</p><p class="notice" id="pwSignSay" role="status"></p></form></dialog>';

  $('#pw-cat').innerHTML = Object.keys(CATS)
    .map(function (k) {
      return '<option value="' + k + '"' + (k === 'other' ? ' selected' : '') + '>' + CATS[k] + '</option>';
    })
    .join('');
  // the textarea grows with what's written
  root.addEventListener('input', function (e) {
    var t = e.target;
    if (t.tagName === 'TEXTAREA' && (t.id === 'pw-text' || t.closest('.pw-reply'))) {
      t.style.height = 'auto';
      t.style.height = Math.min(t.scrollHeight + 2, 320) + 'px';
    }
  });

  function armed(b, label, go) {
    if (b.classList.contains('armed')) return go();
    b.classList.add('armed');
    b.setAttribute('data-was', b.innerHTML);
    b.innerHTML = label;
    setTimeout(function () {
      if (b.isConnected && b.classList.contains('armed')) {
        b.classList.remove('armed');
        b.innerHTML = b.getAttribute('data-was');
      }
    }, 6000);
  }
  function note(el, sel, msg, cls) {
    var n = el && $(sel, el.closest('article, form, .pw-form, section') || document);
    if (n) {
      n.textContent = msg;
      n.className = n.className.replace(/ ?\b(ok|bad)\b/g, '') + (cls ? ' ' + cls : '');
    } else say(msg);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button, a[data-ask], a[data-goto]');
    if (!b || !root.contains(b)) return;
    var d = b.dataset,
      id;
    if (d.schedOpen != null) {
      SC.open = !SC.open;
      if (SC.open) draftFrom();
      drawSched();
      var fb = $('#schedule [data-sched-open]');
      if (fb) fb.focus();
    } else if (d.preset || d.untime || d.addtime != null) {
      readDraft();
      var tt = d.preset || d.untime,
        at = SC.draft.times.indexOf(tt);
      if (d.addtime != null) {
        tt = $('#pw-newtime').value;
        if (!/^\d\d:\d\d$/.test(tt)) return schedSay('Choose a time first.');
        at = SC.draft.times.indexOf(tt);
        if (at < 0) SC.draft.times.push(tt);
      } else if (at >= 0) SC.draft.times.splice(at, 1);
      else SC.draft.times.push(tt);
      SC.draft.times.sort();
      drawSched();
      var back = d.preset ? $('[data-preset="' + d.preset + '"]') : $('#pw-newtime');
      if (back) back.focus();
    } else if (d.spause != null) {
      var ps = SC.data.schedule.paused;
      saveSched({ paused: !ps }, ps ? 'Reminders are back on.' : 'Paused. Nothing will come until you resume.');
    } else if (d.soff != null) {
      armed(b, 'Yes, turn them off', function () {
        saveSched({ on: false }, 'Reminders are off. Your times are kept if you turn them back on.');
      });
    } else if (d.stest != null) {
      call('POST', '/prayer/schedule/test').then(
        function () {
          schedSay('Sent. Check your email' + (SC.data.schedule.push ? ' and this device' : '') + '.', true);
        },
        function (er) {
          schedSay(er.message);
        }
      );
    } else if (d.ask != null) {
      e.preventDefault();
      var t = $('#pw-text');
      t.scrollIntoView({ block: 'center' });
      t.focus({ preventScroll: true });
    } else if (d.goto) {
      e.preventDefault();
      if (!goTo(d.goto)) {
        S.sort = 'answered';
        load().then(function () {
          goTo(d.goto);
        });
      }
    } else if (d.now != null || d.another != null) prayNow();
    else if (d.close != null) b.closest('dialog').close();
    else if (d.signin != null) signIn();
    else if (d.retry != null) load();
    else if (d.cat != null) {
      S.cat = d.cat;
      load();
    } else if (d.sort) {
      S.sort = d.sort;
      S.open = {};
      load().then(function () {
        var tb = $('[data-sort="' + S.sort + '"]', $('#pwTabs'));
        if (tb && d.sort && b.closest('#pwTabs')) tb.focus();
      });
    } else if (d.pray) pray(d.pray, b);
    else if (d.amen) {
      id = d.amen;
      pray(id, null).then(function () {
        $('#pwNowBody').innerHTML =
          '<div class="pw-thanks">' +
          ICON.pray +
          '<h2 id="pwNowH">Thank you for praying</h2><p>Your prayer was counted, and the one who asked will hear that someone prayed.</p><div class="pw-nb"><button type="button" class="btn btn-dawn" data-another>Pray for another</button><button type="button" class="btn btn-line" data-close>Back to the wall</button></div></div>';
        $('[data-another]', $('#pwNow')).focus();
      });
    } else if (d.enc || d.menu) {
      id = d.enc || d.menu;
      var which = d.enc ? 'enc' : 'menu';
      S.open[id] = S.open[id] === which ? '' : which;
      redraw(id);
      if (S.open[id] === 'enc') {
        var first = $('#pe-' + id + ' [data-note]');
        if (first) first.focus();
      }
    } else if (d.note != null) {
      call('POST', '/prayer/encourage', { id: d.for, note: +d.note }).then(
        function (j) {
          var r = find(d.for);
          if (r) r.notes = j.notes;
          S.open[d.for] = '';
          redraw(d.for);
          say('Your word of encouragement was sent.');
        },
        function (er) {
          note(b, '.pw-enc-say', er.message, 'bad');
        }
      );
    } else if (d.wdel) {
      armed(b, 'Remove it?', function () {
        call('POST', '/prayer/word/remove', { id: d.for, wid: d.wdel }).then(
          function (j) {
            var r = find(d.for);
            if (r) r.words = j.words;
            redraw(d.for);
            say('Removed.');
          },
          function (er) {
            note(b, '.pw-enc-say', er.message, 'bad');
          }
        );
      });
    } else if (d.wrep) {
      armed(b, 'Report it?', function () {
        call('POST', '/prayer/word/report', { id: d.for, wid: d.wrep }).then(function () {
          b.outerHTML = '<span class="pw-done">Reported. Thank you.</span>';
        });
      });
    } else if (d.block || d.wblock) {
      armed(b, d.wblock ? 'Block them?' : ICON.x + ' Yes, block this person', function () {
        call('POST', '/prayer/block', d.wblock ? { id: d.for, wid: d.wblock } : { id: d.block }).then(
          function () {
            say('Blocked. You won’t see their requests or words, here or in the Community.');
            load();
          },
          function (er) {
            note(b, d.wblock ? '.pw-enc-say' : '.pw-menu-say', er.message, 'bad');
          }
        );
      });
    } else if (d.rep) {
      armed(b, ICON.flag + ' Yes, report it to our team', function () {
        call('POST', '/prayer/report', { id: d.rep }).then(function () {
          b.outerHTML = '<span class="pw-done">Reported. Our team will look at it. Thank you.</span>';
        });
      });
    } else if (d.hide) {
      armed(b, ICON.x + ' Yes, hide it', function () {
        call('POST', '/admin/prayer/act', { id: d.hide, act: 'hide' }).then(
          function () {
            var el = document.getElementById('p-' + d.hide);
            if (el) el.remove();
            S.list = S.list.filter(function (r) {
              return r.id !== d.hide;
            });
            say('Hidden from the wall. You can show it again in the dashboard’s Prayer Wall tab.');
          },
          function (er) {
            note(b, '.pw-menu-say', er.message, 'bad');
          }
        );
      });
    } else if (d.share) {
      var r = find(d.share),
        Sh = window.HTGBibleShare,
        url = SITE + '/prayer/#p-' + d.share;
      if (!r) return;
      var o = r.answered
        ? {
            kind: 'words',
            title: r.name || 'A friend',
            kicker: 'Answered prayer',
            head: 'Share this praise report',
            text: r.answered.text,
            url: url,
            style: 'dawn',
          }
        : {
            kind: 'words',
            title: r.name || 'A friend',
            kicker: 'Pray with me',
            head: 'Share this prayer request',
            text: r.text,
            url: url,
            style: 'dusk',
          };
      if (Sh && Sh.open) Sh.open(o);
      else if (navigator.share) navigator.share({ title: 'Pray with me', url: url }).catch(function () {});
      else if (navigator.clipboard)
        navigator.clipboard.writeText(url).then(function () {
          say('Link copied.');
        });
    } else if (d.manage) manage(d.manage);
    else if (d.still) {
      call('POST', '/prayer/still', { id: d.still, key: ls(KEYS)[d.still] }).then(
        function (j) {
          var dl = b.closest('dialog');
          if (dl) dl.close();
          afterMine(d.still, dot('We’ll keep praying with you. We’ll check in again around ' + j.nextText));
        },
        function (er) {
          note(b, '.pw-ans-say', er.message, 'bad');
        }
      );
    } else if (d.down) {
      armed(b, 'Yes, take it down', function () {
        call('POST', '/prayer/remove', { id: d.down, key: ls(KEYS)[d.down] }).then(
          function () {
            var k = ls(KEYS);
            delete k[d.down];
            ls(KEYS, k);
            var dl = b.closest('dialog');
            if (dl) dl.close();
            afterMine(d.down, 'Your request was taken down.');
          },
          function (er) {
            note(b, '.pw-ans-say', er.message, 'bad');
          }
        );
      });
    } else if (d.quiet) {
      call('POST', '/prayer/quiet', { id: d.quiet, key: ls(KEYS)[d.quiet] }).then(function () {
        b.outerHTML = '<span class="pw-done">Done. No more emails about this request.</span>';
      });
    }
  });
  root.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.id === 'pwSchedEd') {
      e.preventDefault();
      readDraft();
      var dr = SC.draft;
      if (!dr.times.length) return schedSay('Choose at least one time to pray.');
      if (!dr.days.length) return schedSay('Choose at least one day.');
      if (!dr.email && !dr.push) return schedSay('Choose email or a notification, or both.');
      saveSched({ on: true, paused: false, times: dr.times, days: dr.days, tz: dr.tz, email: dr.email, push: dr.push });
      return;
    }
    if (f.matches('[data-word]')) {
      e.preventDefault();
      var id = f.getAttribute('data-word'),
        ta = $('textarea', f);
      if (!ta.value.trim()) return ta.focus();
      call('POST', '/prayer/word', { id: id, text: ta.value }).then(
        function (j) {
          var r = find(id);
          if (r) r.words = j.words;
          redraw(id);
          var s = $('#pe-' + id + ' .pw-enc-say');
          if (s)
            s.textContent = j.held
              ? 'Thank you. Our team will read it before it shows.'
              : 'Sent. Thank you for encouraging them.';
        },
        function (er) {
          note(f, '.pw-enc-say', er.message, 'bad');
        }
      );
    } else if (f.matches('[data-answer]')) {
      e.preventDefault();
      var aid = f.getAttribute('data-answer'),
        t = $('textarea', f);
      if (t.value.trim().length < 4) {
        note(f, '.pw-ans-say', 'Tell us how God answered, in a few words.', 'bad');
        return t.focus();
      }
      call('POST', '/prayer/answered', { id: aid, key: ls(KEYS)[aid], text: t.value }).then(
        function (j) {
          var dl = f.closest('dialog');
          if (dl) dl.close();
          S.sort = 'answered';
          afterMine(
            aid,
            'Praise God! Your praise report is on the wall' +
              (j.told ? ', and the ' + j.told + ' who prayed will hear the good news.' : '.')
          ).then(function () {
            goTo(aid);
          });
        },
        function (er) {
          note(f, '.pw-ans-say', er.message, 'bad');
        }
      );
    }
  });
  root.addEventListener('change', function (e) {
    if (!e.target.matches('[data-pquiet]')) return;
    var on = e.target.checked;
    call('PUT', '/prayer/me', { quiet: on }).then(
      function (j) {
        if (S.me) S.me.quiet = j.quiet;
        say(
          j.quiet
            ? 'You’re praying quietly: your name isn’t shown to anyone.'
            : 'Your brothers and sisters can see when you pray.'
        );
      },
      function (er) {
        e.target.checked = !on;
        say(er.message);
      }
    );
  });
  $('#pwMore').addEventListener('click', function () {
    load(true);
  });
  $('#pwForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target,
      btn = $('button[type=submit]', f),
      n = $('#pwAskNote');
    if (f.text.value.trim().length < 8) {
      n.className = 'notice bad';
      n.textContent = 'Tell us a little of what we can pray for.';
      f.text.setAttribute('aria-invalid', 'true');
      return f.text.focus();
    }
    f.text.removeAttribute('aria-invalid');
    btn.disabled = true;
    n.className = 'notice';
    n.textContent = 'Sending…';
    call('POST', '/prayer/request', {
      text: f.text.value,
      name: S.me ? '' : f.name.value,
      anon: f.anon.checked,
      team: f.team.checked,
      cat: f.cat.value,
      email: S.me ? '' : f.email.value.trim(),
      website: f.website.value,
    }).then(
      function (j) {
        btn.disabled = false;
        var k = ls(KEYS),
          team = f.team.checked;
        k[j.id] = j.key;
        ls(KEYS, k);
        f.reset();
        f.text.style.height = '';
        n.className = 'notice ok';
        n.textContent = team
          ? 'Thank you. Only Pastor Anthony and the team can see your request, and we are praying for you.'
          : j.shown
            ? 'Your request is on the wall. Brothers and sisters are praying with you.'
            : 'Thank you. Our team will read it and put it on the wall shortly. We’re praying for you.';
        S.sort = 'new';
        S.cat = '';
        loadMine().then(function () {
          load().then(function () {
            if (j.shown) goTo(j.id);
          });
        });
      },
      function (er) {
        btn.disabled = false;
        n.className = 'notice bad';
        n.textContent = er.message;
      }
    );
  });
  $('#pwSignForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target,
      n = $('#pwSignSay');
    n.className = 'notice';
    n.textContent = 'Signing in…';
    call('POST', '/chat/login', { email: f.email.value.trim(), password: f.password.value }).then(
      function (j) {
        try {
          localStorage.setItem('htg.chat', JSON.stringify({ token: j.token, me: j.me }));
        } catch (er) {
          /* this visit only */
        }
        f.reset();
        $('#pwSign').close();
        loadMine().then(function () {
          load().then(function () {
            drawMe();
            say('You’re signed in. Your prayer list follows you now.');
          });
        });
      },
      function (er) {
        n.className = 'notice bad';
        n.textContent = er.message;
      }
    );
  });

  // links from emails and other pages: #ask, #now, #praying, #p-<id>, #mine=<id>.<key>, #quiet=<id>.<key>
  var h = location.hash.slice(1),
    link = /^(mine|quiet|schedule-off)=([\w-]+)\.([\w-]+)$/.exec(h);
  if (link) {
    var k = ls(KEYS);
    k[link[2]] = link[3];
    ls(KEYS, k);
    history.replaceState(null, '', location.pathname);
  }
  if (h === 'praying') S.sort = 'praying';
  drawMe();
  var prev = S.seen;
  Promise.all([loadMine(), load()]).then(function () {
    try {
      localStorage.setItem(SEEN, String(Date.now()));
    } catch (e) {
      /* ignore */
    }
    S.seen = prev;
    if (link && link[1] === 'schedule-off')
      call('POST', '/prayer/schedule/off', { id: link[2], tok: link[3] }).then(
        function () {
          var n = $('#pwAskNote');
          n.className = 'notice ok';
          n.textContent = 'Your prayer reminders are off. Sign in any time to turn them back on.';
          if (SC.data && SC.data.schedule) SC.data.schedule.on = false;
          drawSched();
          $('#schedule').scrollIntoView({ block: 'center' });
          say('Your prayer reminders are off.');
        },
        function (er) {
          say(er.message);
        }
      );
    else if (h === 'schedule') {
      if (S.me) {
        SC.open = true;
        loadSched().then(function () {
          draftFrom();
          drawSched();
          $('#schedule').scrollIntoView({ block: 'start' });
        });
      } else $('#schedule').scrollIntoView({ block: 'start' });
    } else if (link && link[1] === 'mine') manage(link[2], true);
    else if (link && link[1] === 'quiet')
      call('POST', '/prayer/quiet', { id: link[2], key: link[3] }).then(
        function () {
          say('Done. No more emails about this request.');
          var n = $('#pwAskNote');
          n.className = 'notice ok';
          n.textContent = 'Done. You won’t get any more emails about that request.';
          n.scrollIntoView({ block: 'center' });
        },
        function (er) {
          say(er.message);
        }
      );
    else if (h === 'ask') $('[data-ask]').click();
    else if (h === 'now') prayNow();
    else {
      var m = /^p-(.+)$/.exec(h);
      if (m && !goTo(m[1])) {
        S.sort = 'answered';
        load().then(function () {
          if (!goTo(m[1])) {
            S.sort = 'new';
            load();
          }
        });
      }
    }
  });
})();
