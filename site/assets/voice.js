/* Voice commands, on every page of heartturnglobal.org: the microphone button (bottom right) listens for one thing
   said, works out what it asks (HTGVoice.parse, below, with no page: tests/voice.js runs it on its own), and does it.
   On the Bible (/bible/) the app does the Bible's own commands (window.HTGVoiceApp, from bible/src/app/38-voice.js):
   play a passage, pause, stop, next and back, go to a verse, switch or compare versions, search, add to a note,
   highlight. Anywhere else, a Bible command opens the Bible and carries the command there (sessionStorage), and the
   site's own pages open by name ("go to Give", "open the Discussion").
   Speech is turned into words by the browser itself (the Web Speech API: Chrome, Edge, Safari); where a browser has
   none, there is no button. Nothing said is kept or sent anywhere by this site. */
(function () {
  'use strict';
  var BOOKS = [
    ['GEN', 'genesis'],
    ['EXO', 'exodus'],
    ['LEV', 'leviticus'],
    ['NUM', 'numbers'],
    ['DEU', 'deuteronomy'],
    ['JOS', 'joshua'],
    ['JDG', 'judges'],
    ['RUT', 'ruth'],
    ['1SA', '1 samuel'],
    ['2SA', '2 samuel'],
    ['1KI', '1 kings'],
    ['2KI', '2 kings'],
    ['1CH', '1 chronicles'],
    ['2CH', '2 chronicles'],
    ['EZR', 'ezra'],
    ['NEH', 'nehemiah'],
    ['EST', 'esther'],
    ['JOB', 'job'],
    ['PSA', 'psalms|psalm|the psalms'],
    ['PRO', 'proverbs|proverb'],
    ['ECC', 'ecclesiastes'],
    ['SNG', 'song of solomon|song of songs|songs'],
    ['ISA', 'isaiah'],
    ['JER', 'jeremiah'],
    ['LAM', 'lamentations'],
    ['EZK', 'ezekiel'],
    ['DAN', 'daniel'],
    ['HOS', 'hosea'],
    ['JOL', 'joel'],
    ['AMO', 'amos'],
    ['OBA', 'obadiah'],
    ['JON', 'jonah'],
    ['MIC', 'micah'],
    ['NAM', 'nahum'],
    ['HAB', 'habakkuk'],
    ['ZEP', 'zephaniah'],
    ['HAG', 'haggai'],
    ['ZEC', 'zechariah'],
    ['MAL', 'malachi'],
    ['MAT', 'matthew'],
    ['MRK', 'mark'],
    ['LUK', 'luke'],
    ['JHN', 'john'],
    ['ACT', 'acts|the acts'],
    ['ROM', 'romans'],
    ['1CO', '1 corinthians'],
    ['2CO', '2 corinthians'],
    ['GAL', 'galatians'],
    ['EPH', 'ephesians'],
    ['PHP', 'philippians'],
    ['COL', 'colossians'],
    ['1TH', '1 thessalonians'],
    ['2TH', '2 thessalonians'],
    ['1TI', '1 timothy'],
    ['2TI', '2 timothy'],
    ['TIT', 'titus'],
    ['PHM', 'philemon'],
    ['HEB', 'hebrews'],
    ['JAS', 'james'],
    ['1PE', '1 peter'],
    ['2PE', '2 peter'],
    ['1JN', '1 john'],
    ['2JN', '2 john'],
    ['3JN', '3 john'],
    ['JUD', 'jude'],
    ['REV', 'revelation|revelations'],
  ];
  // the name each book is said by, longest first (so "1 john" is found before "john")
  var NAMES = [];
  BOOKS.forEach(function (b) {
    b[1].split('|').forEach(function (n) {
      NAMES.push([n, b[0]]);
    });
  });
  NAMES.sort(function (a, z) {
    return z[0].length - a[0].length;
  });
  var ONES =
      'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
        ' '
      ),
    TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  // spoken numbers as digits ("one hundred nineteen" → 119, "three sixteen" → "3 16"), and "first John" → "1 john"
  function digits(s) {
    s = s
      .replace(/\b(first|1st)\s+(?=(samuel|kings|chronicles|corinthians|thessalonians|timothy|peter|john)\b)/g, '1 ')
      .replace(/\b(second|2nd)\s+(?=(samuel|kings|chronicles|corinthians|thessalonians|timothy|peter|john)\b)/g, '2 ')
      .replace(/\b(third|3rd)\s+(?=john\b)/g, '3 ');
    var ws = s.split(' '),
      out = [],
      n = null;
    var flush = function () {
      if (n != null) out.push(String(n));
      n = null;
    };
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i],
        k = ONES.indexOf(w);
      if (k >= 0) {
        // "three sixteen": a small number after one that is done is a new number ("twenty three", "one hundred
        // nineteen" are one number)
        if (n != null && !((n >= 100 && n % 100 === 0) || (n >= 20 && n % 10 === 0 && k < 10))) flush();
        n = (n || 0) + k;
      } else if (TENS[w] != null) {
        if (n != null && !(n >= 100 && n % 100 === 0)) flush();
        n = (n || 0) + TENS[w];
      } else if (w === 'hundred' && n != null) n *= 100;
      else if (
        w === 'and' &&
        n != null &&
        n >= 100 &&
        i + 1 < ws.length &&
        (ONES.indexOf(ws[i + 1]) >= 0 || TENS[ws[i + 1]] != null)
      )
        continue;
      else {
        flush();
        out.push(w);
      }
    }
    flush();
    return out.join(' ');
  }
  // what was said, plain: lower case, no punctuation but the colon, numbers as digits
  function plain(s) {
    s = String(s || '')
      .toLowerCase()
      .replace(/[’']/g, '')
      .replace(/(\d)\s*:\s*(\d)/g, '$1 $2')
      .replace(/\s*:\s+/g, ' saying ')
      .replace(/[^a-z0-9 ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    s = digits(s);
    return s
      .replace(/^(hey|ok|okay|please|can you|could you|would you|i want to|i want you to|lets|let us)\s+/g, '')
      .replace(/^(please)\s+/, '')
      .replace(/\s+please$/, '')
      .trim();
  }
  // a reference somewhere in the words: { b, c, v, e, at, len } (at: where it starts, len: how many characters)
  function findRef(s) {
    for (var i = 0; i < NAMES.length; i++) {
      var re = new RegExp(
          '(?:^|\\s)(' +
            NAMES[i][0].replace(/ /g, '\\s') +
            ')(?:\\s+chapter)?(?:\\s+(\\d+))?(?:\\s+(?:verse|verses|and)?\\s*(\\d+))?(?:\\s+(?:to|through|thru|dash)\\s+(\\d+))?(?=\\s|$)'
        ),
        m = re.exec(s);
      if (m) {
        var at = m.index + (m[0].charAt(0) === ' ' ? 1 : 0);
        return {
          b: NAMES[i][1],
          c: m[2] ? +m[2] : 1,
          v: m[3] ? +m[3] : 0,
          e: m[4] ? +m[4] : 0,
          bare: !m[2],
          at: at,
          len: m[0].trim().length,
        };
      }
    }
    return null;
  }
  // the whole of it a reference ("John 3 16", "the book of Psalms")
  function onlyRef(s) {
    var t = s.replace(/^(the book of|book of|the)\s+/, ''),
      r = findRef(t);
    return r && r.at === 0 && r.len === t.length ? r : null;
  }
  var COLORS = ['yellow', 'green', 'blue', 'pink', 'orange'];
  var PAGES = [
    ['/', 'home|home page|the home page|front page|start'],
    ['/give/', 'give|giving|donate|donation|the give page|offering|tithe online'],
    ['/study/', 'discussion|the discussion|discussions|forum|study|studies'],
    [
      '/kids/welcome/',
      'kids|heart turn kids|kids site|children|kids lessons|kids lesson|lessons for kids|bible lessons for kids|childrens lessons|childrens bible|kids bible',
    ],
    [
      '/interactive-bible/',
      'interactive bible|tour|bible tour|map|maps|bible map|bible maps|interactive map|interactive bible map',
    ],
    [
      '/heartturnacademy/',
      'academy|heart turn academy|heartturn academy|bible academy|berean academy|berean bible academy|courses|bible courses|classes',
    ],
    // the app's dashboard (everything in one place); a Bible without it opens Me instead (bible/src/app/38-voice.js)
    ['/bible/#more', 'more|dashboard|everything|all of it|the menu|menu|more options'],
    ['/events/', 'events|calendar'],
    ['/about/', 'about|about us'],
    ['/contact/', 'contact|contact us'],
    ['/serve/', 'serve|volunteer'],
    ['/bible/', 'bible|the bible|bible app'],
    ['/bible/#today', 'today'],
    ['/bible/#plans', 'plans|reading plans|my plans'],
    ['/bible/#journal', 'journal|my journal|study notes|my study notes'],
    ['/bible/#family', 'community|my community'],
    ['/bible/#me', 'me|my account|account|profile|settings|my settings|preferences'],
  ];
  function findPage(s) {
    s = s.replace(/^(the|my|our)\s+/, '').replace(/\s+(page|tab|section|screen|site|app)$/, '');
    for (var i = 0; i < PAGES.length; i++)
      if (
        ('|' + PAGES[i][1] + '|').indexOf('|' + s + '|') >= 0 ||
        ('|' + PAGES[i][1] + '|').indexOf('|the ' + s + '|') >= 0
      )
        return PAGES[i][0];
    return null;
  }
  // What was said, as a command: { act, ... }, or { act: 'unknown' }. The acts:
  //   play {ref?} · pause · stop · resume · next · back · nextch · prevch · go {ref} · page {url} · version {name}
  //   compare {name} · parallel {refs} (passages side by side) · compareoff · search {q} · note {topic, text} · highlight {color} · copy · share · vbv {on}
  //   night {on} · scrollup · scrolldown · top · help · faster · slower · mine {tab} (My Bible: marks, hl, notes)
  function parse(said) {
    var s = plain(said),
      m,
      r;
    if (!s) return { act: 'unknown', said: said };
    var cmd = function (o) {
      o.said = said;
      return o;
    };
    if (/^(help|what can i say|what can you do|commands|voice commands)$/.test(s)) return cmd({ act: 'help' });
    // listening
    if (/^(pause|pause it|pause reading|pause the reading|hold on|wait)$/.test(s)) return cmd({ act: 'pause' });
    if (/^(stop|stop it|stop reading|stop playing|stop listening|be quiet|quiet|silence|enough)$/.test(s))
      return cmd({ act: 'stop' });
    if (
      /^(resume|continue|keep going|go on|unpause|play|start|start reading|read|read it|read this|read to me|read it to me|read this to me|read it out loud|read aloud|read it aloud|read out loud|read the chapter|read me the chapter|read me this chapter|play it|play the chapter|listen|read this chapter|play this chapter)$/.test(
        s
      )
    )
      return cmd({
        act:
          s === 'resume' || s === 'continue' || s === 'keep going' || s === 'go on' || s === 'unpause'
            ? 'resume'
            : 'play',
      });
    // the pace of the reading
    if (
      /^(faster|go faster|read faster|play faster|speed up|speed it up|a little faster|a bit faster|quicker|faster please|increase the speed)$/.test(
        s
      )
    )
      return cmd({ act: 'faster' });
    if (
      /^(slower|go slower|read slower|play slower|slow down|slow it down|a little slower|a bit slower|decrease the speed)$/.test(
        s
      )
    )
      return cmd({ act: 'slower' });
    if (/^(next chapter|go to the next chapter|chapter forward|forward a chapter|turn the page)$/.test(s))
      return cmd({ act: 'nextch' });
    if (
      /^(previous chapter|last chapter|prior chapter|back a chapter|chapter back|go back a chapter|the chapter before)$/.test(
        s
      )
    )
      return cmd({ act: 'prevch' });
    if (/^(next|next verse|skip|skip ahead|forward|go forward|skip forward)$/.test(s)) return cmd({ act: 'next' });
    if (/^(back|previous|previous verse|go back|back up|rewind|last verse|verse back)$/.test(s))
      return cmd({ act: 'back' });
    // play / read / listen to a passage
    if (
      (m = /^(read to me|read me|listen to|start reading|start playing|play me|play|read)\s+(.+)$/.exec(s)) &&
      (r = findRef(m[2])) &&
      r.at === 0
    )
      return cmd({ act: 'play', ref: r });
    // passages side by side: "compare Matthew 24 with Mark 13 and Luke 21"
    if ((m = /^(?:compare|line up|lay out)\s+(.+)$/.exec(s))) {
      var ps = m[1].split(/\s+(?:with|and|against|versus|vs|beside|alongside)\s+|\s*,\s*/),
        refs = ps.map(onlyRef);
      if (ps.length >= 2 && refs.every(Boolean)) return cmd({ act: 'parallel', refs: refs });
    }
    // what they've kept: highlights, bookmarks (saved verses) and notes (My Bible, bible/src/app/14-my-bible.js)
    if (
      (m =
        /^(?:(?:show|open|show me|see|go to|take me to|bring up|pull up|view|where are|find)\s+)?(?:all\s+)?(?:of\s+)?(?:my|the|our)\s+(highlights|highlighted verses|highlighting|bookmarks|bookmarked verses|saved verses|saved|saved scriptures|favorite verses|favourite verses|favorites|verse notes|notes|bible notes|my bible)$/.exec(
          s
        )) ||
      (m = /^(?:show|open|show me|go to)\s+(my bible|highlights|bookmarks|saved verses)$/.exec(s))
    )
      return cmd({
        act: 'mine',
        tab: /^highlight/.test(m[1]) ? 'hl' : /notes$/.test(m[1]) ? 'notes' : 'marks',
      });
    // a page of the site by name, before anything that might take its name for a version ("open the Interactive Bible")
    if (
      (m =
        /^(?:go to|goto|open|open up|show me|show|take me to|bring up|pull up|jump to|navigate to|launch|start)(?: the)?\s+(.+)$/.exec(
          s
        )) &&
      !onlyRef(m[1]) &&
      !/\b(version|translation)\b/.test(s) &&
      (r = findPage(m[1]))
    )
      return cmd({ act: 'page', url: r });
    // versions
    if ((m = /^(?:stop comparing|compare off|one version|turn off compare|close compare)$/.exec(s)))
      return cmd({ act: 'compareoff' });
    if (
      (m =
        /^compare(?: it| this| versions)?(?: with| to| against)?(?: the)?\s+(.+?)(?:\s+version|\s+translation)?$/.exec(
          s
        ))
    )
      return cmd({ act: 'compare', name: m[1] });
    if (
      (m =
        /^(?:switch|change|set)(?: the| my)?(?: bible)?(?: versions?| translations?)?(?: over)?\s+to(?: the)?\s+(.+?)(?:\s+version|\s+translation|\s+bible)?$/.exec(
          s
        )) ||
      (m = /^(?:use|read in|read from|show me|open)(?: the)?\s+(.+?)\s+(?:version|translation|bible)$/.exec(s)) ||
      (m = /^(?:use|read in)(?: the)?\s+(.+)$/.exec(s))
    )
      if (!findPage(m[1]) || /version|translation|king|james|kjv|bsb|esv|niv|nasb|berean/.test(s))
        return cmd({ act: 'version', name: m[1] });
    // a note: "add a note to my study on tithing from this verse: give and it shall be given"
    if (
      (m = /^(?:add|make|write|start|take|put)(?: a| an)?(?: new)? note(?:s)?(.*)$/.exec(s)) ||
      (m = /^note(.*)$/.exec(s))
    ) {
      var rest = m[1].trim(),
        topic = '',
        text = '',
        tm;
      rest = rest.replace(/\b(?:from|on|for|about|with)\s+(?:this|the|that)\s+verse\b/, ' ').trim();
      if (
        (tm =
          /^(?:to|in|into|on)\s+(?:my|the)?\s*(?:study|note|notes|folder|studies)?\s*(?:on|about|of|for|called|named)?\s*(.+?)(?:\s+(?:saying|that says|says|and say|and write|write|reading|:)\s+(.*))?$/.exec(
            rest
          ))
      ) {
        topic = tm[1].replace(/\s+(study|note|notes|folder)$/, '').trim();
        text = (tm[2] || '').trim();
      } else if ((tm = /^(?:saying|that says|says|and write|write|reading)?\s*(.*)$/.exec(rest))) text = tm[1].trim();
      return cmd({ act: 'note', topic: topic, text: text });
    }
    if (
      (m = /^highlight(?: this| that| the)?(?: verse)?(?: in)?(?: (\w+))?$/.exec(s)) &&
      (!m[1] || COLORS.indexOf(m[1]) >= 0)
    )
      return cmd({ act: 'highlight', color: m[1] || 'yellow' });
    if (/^(copy|copy this|copy this verse|copy that verse|copy the verse)$/.test(s)) return cmd({ act: 'copy' });
    if (/^(share|share this|share this verse|share that verse|share the verse)$/.test(s)) return cmd({ act: 'share' });
    if ((m = /^(?:turn |switch )?(on|off)? ?verse by verse(?: mode)?(?: (on|off))?$/.exec(s)))
      return cmd({ act: 'vbv', on: (m[1] || m[2] || 'on') === 'on' });
    if ((m = /^(?:turn |switch )?(on|off)? ?(?:night|dark) mode(?: (on|off))?$/.exec(s)))
      return cmd({ act: 'night', on: (m[1] || m[2] || 'on') === 'on' });
    if (/^(light mode|day mode|turn off dark mode)$/.test(s)) return cmd({ act: 'night', on: false });
    if (/^(scroll down|page down|down|keep scrolling)$/.test(s)) return cmd({ act: 'scrolldown' });
    if (/^(scroll up|page up|up)$/.test(s)) return cmd({ act: 'scrollup' });
    if (/^(top|go to the top|back to the top|scroll to the top)$/.test(s)) return cmd({ act: 'top' });
    // search
    if (
      (m =
        /^(?:search(?: the bible)?(?: for)?|find(?: me)?(?: verses)?(?: about| on| for)?|look up|show me verses (?:about|on|for)|verses (?:about|on|for)|what does the bible say about|where does the bible talk about|where does it say)\s+(.+)$/.exec(
          s
        ))
    ) {
      r = onlyRef(m[1]);
      return r ? cmd({ act: 'go', ref: r }) : cmd({ act: 'search', q: m[1] });
    }
    // go somewhere: a verse, or a page of the site
    if (
      (m =
        /^(?:go to|goto|open|show me|show|take me to|turn to|bring up|pull up|jump to|navigate to)(?: the)?\s+(.+)$/.exec(
          s
        ))
    ) {
      r = onlyRef(m[1]);
      if (r) return cmd({ act: 'go', ref: r });
      var pg = findPage(m[1]);
      if (pg) return cmd({ act: 'page', url: pg });
      r = findRef(m[1]);
      if (r && r.at === 0) return cmd({ act: 'go', ref: r });
    }
    r = onlyRef(s);
    if (r) return cmd({ act: 'go', ref: r });
    var pg2 = findPage(s);
    if (pg2) return cmd({ act: 'page', url: pg2 });
    return { act: 'unknown', said: said };
  }
  var HTGVoice = { parse: parse, plain: plain, findRef: findRef };
  if (typeof window === 'undefined' || !window.document) {
    if (typeof module !== 'undefined') module.exports = HTGVoice;
    return;
  }
  window.HTGVoice = HTGVoice;

  /* ---------- the button and the listening ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var KEY = 'htg.voice.pending';
  var EXAMPLES = [
    '“Play John 3:16”',
    '“Pause” · “Next” · “Back” · “Stop”',
    '“Switch to King James”',
    '“Compare with the NIV”',
    '“Add a note to my study on tithing: give and it shall be given”',
    '“Search for verses about worry”',
    '“Go to Give”',
  ];
  function onBible() {
    return /^\/bible\//.test(location.pathname) && window.HTGVoiceApp;
  }
  function refPath(r) {
    return r.b + '/' + r.c + (r.v ? '/' + r.v : '');
  }
  function bibleUrl(r) {
    return '/bible/#/' + (r ? 'KJV/' + refPath(r) : 'bible');
  }
  // passages for Compare passages' address (bible/src/app/08-parallel-words.js: MAT24,MRK13.1-13)
  function parallelCode(refs) {
    return refs
      .map(function (r) {
        return r.b + r.c + (r.v ? '.' + r.v + (r.e > r.v ? '-' + r.e : '') : '');
      })
      .join(',');
  }
  HTGVoice.parallelCode = parallelCode;
  // inside the iPhone or Android app (html.in-app, set by every page's head; the store apps' "HTGApp/")
  function inApp() {
    return (
      !!window.HTGNative ||
      document.documentElement.classList.contains('in-app') ||
      /HTGApp\//.test(navigator.userAgent || '')
    );
  }
  // the same rules as the app's links (bible/src/app/33c-native.js): giving opens in Safari, never inside the app
  // (Apple's rule 3.1.1), and the paid Voice Bible is never opened from the app at all
  var NATIVE_OUT = /^\/(give|donate)(\/|$)/,
    NATIVE_NEVER = /^\/(your-voice-bible|hear-your-voice-read-the-bible|voice-bible-terms)(\/|$)/;
  // go to a page of the site; false when it isn't opened (the Voice Bible, in the app)
  function goTo(url) {
    var u;
    try {
      u = new URL(url, location.href);
    } catch (e) {
      return false;
    }
    // the kids' own site (heartturnkids.org) sends the main site's pages to the main site
    if (/(^|\.)heartturnkids\.org$/i.test(location.hostname) && url.charAt(0) === '/')
      u = new URL(url, 'https://www.heartturnglobal.org');
    if (inApp()) {
      if (NATIVE_NEVER.test(u.pathname)) return false;
      var N = window.HTGNative;
      if (NATIVE_OUT.test(u.pathname) && N && typeof N.openExternal === 'function') {
        var out = new URL(u.pathname + u.search + u.hash, 'https://www.heartturnglobal.org').href;
        Promise.resolve()
          .then(function () {
            return N.openExternal(out);
          })
          .catch(function () {
            location.href = out;
          });
        return true;
      }
    }
    location.href = u.href;
    return true;
  }
  HTGVoice.goTo = goTo;
  // a command for the Bible, said somewhere else: open the Bible and do it there
  function toBible(c) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ c: c, at: Date.now() }));
    } catch (e) {
      /* fine: it opens the passage anyway */
    }
    location.href = c.ref
      ? bibleUrl(c.ref)
      : c.act === 'parallel'
        ? '/bible/#parallel/' + parallelCode(c.refs)
        : '/bible/#bible';
  }
  // does a command; returns what to say back (or '' to say nothing)
  function run(c) {
    if (c.act === 'help') return 'help';
    if (c.act === 'page') {
      if (c.url.indexOf('/bible/#') === 0 && onBible()) {
        var h = c.url.slice(7);
        // the dashboard, where this Bible has one; else Me
        if (h === '#more' && window.HTGVoiceApp.has && !window.HTGVoiceApp.has('more')) h = '#me';
        location.hash = h;
        var name = { me: 'Me', family: 'Community', today: 'Today', plans: 'Plans', journal: 'Journal', more: 'More' }[
          h.slice(1)
        ];
        return 'Opening ' + (name || h.slice(1));
      }
      // the Bible's dashboard from another page: the Bible checks it has one when it opens (else Me)
      if (c.url === '/bible/#more')
        try {
          sessionStorage.setItem(KEY, JSON.stringify({ c: c, at: Date.now() }));
        } catch (e) {
          /* fine */
        }
      if (!goTo(c.url)) return 'That page isn’t in the app.';
      return NATIVE_OUT.test(c.url) && inApp() && window.HTGNative ? 'Opening Give in Safari…' : 'Opening…';
    }
    if (c.act === 'scrolldown' || c.act === 'scrollup') {
      window.scrollBy({ top: (c.act === 'scrolldown' ? 1 : -1) * window.innerHeight * 0.8, behavior: 'smooth' });
      return '';
    }
    if (c.act === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return '';
    }
    if (onBible()) return window.HTGVoiceApp.run(c);
    if (c.act === 'back' && !c.ref) {
      history.back();
      return '';
    }
    if (c.act === 'unknown') return '';
    // stop or pause what this page is playing (a verse read aloud, a video)
    if (c.act === 'stop' || c.act === 'pause') {
      // (the microphone has already paused it while listening: it stays paused)
      document.querySelectorAll('audio, video').forEach(function (m) {
        if (!m.paused) m.pause();
      });
      if (c.act === 'stop' && window.speechSynthesis && window.speechSynthesis.speaking)
        window.speechSynthesis.cancel();
      return c.act === 'stop' ? 'Stopped' : 'Paused';
    }
    if (/^(go|play|search|version|compare|parallel|note|nextch|prevch|mine)$/.test(c.act)) {
      toBible(c);
      return 'Opening the Bible…';
    }
    return 'That one works in the Bible. Say “open the Bible” first.';
  }
  // the command carried here from another page (no older than a minute), done once the Bible is ready
  HTGVoice.pending = function () {
    try {
      var p = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      sessionStorage.removeItem(KEY);
      return p && Date.now() - p.at < 60000 ? p.c : null;
    } catch (e) {
      return null;
    }
  };
  HTGVoice.run = run;
  // no speech recognition in this browser (or this app's web view): no button at all
  if (!SR) return;
  // a page that records with the microphone itself (the Voice Bible's recording page) has no voice button
  if (document.querySelector('[data-novoice]')) return;

  var css =
    '.hv-btn{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:9000;width:54px;height:54px;border-radius:50%;border:0;background:#0f1b2d;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.25);display:grid;place-items:center;cursor:pointer}' +
    '.hv-btn svg{width:24px;height:24px}' +
    '.hv-btn:focus-visible{outline:3px solid #f5b83d;outline-offset:3px}' +
    '.hv-btn.on{background:#d9342b;animation:hvp 1.2s ease-in-out infinite}' +
    '@keyframes hvp{50%{box-shadow:0 0 0 12px rgba(217,52,43,.18)}}' +
    'html.hv-bible .hv-btn{bottom:calc(84px + env(safe-area-inset-bottom))}' +
    '@media (min-width:761px){html.hv-bible .hv-btn{bottom:24px}}' +
    '.hv-card{position:fixed;right:16px;bottom:calc(80px + env(safe-area-inset-bottom));z-index:9001;width:min(340px,calc(100vw - 32px));padding:14px 16px;border-radius:16px;background:#fff;color:#0f1b2d;box-shadow:0 10px 34px rgba(0,0,0,.22);font:500 15px/1.45 system-ui,-apple-system,Segoe UI,sans-serif}' +
    'html.hv-bible .hv-card{bottom:calc(148px + env(safe-area-inset-bottom))}' +
    '@media (min-width:761px){html.hv-bible .hv-card{bottom:88px}}' +
    '.hv-card[hidden]{display:none}' +
    '.hv-k{margin:0 0 4px;font:800 12px/1.2 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#5a6b7d}' +
    '.hv-said{margin:0 0 6px;font-size:17px;font-weight:700;min-height:1.4em}' +
    '.hv-did{margin:0;color:#3a4b5d}' +
    '.hv-ex{margin:8px 0 0;padding:0;list-style:none;color:#3a4b5d;font-size:14px}' +
    '.hv-ex li{padding:2px 0}' +
    '.hv-set{margin-top:6px;padding:8px 14px;border:0;border-radius:999px;background:#0f1b2d;color:#fff;font:700 14px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer}' +
    '.hv-set:focus-visible{outline:3px solid #f5b83d;outline-offset:2px}' +
    '@media (prefers-color-scheme:dark){.hv-set{background:#f5b83d;color:#0f1b2d}}' +
    '.hv-x{position:absolute;top:8px;right:8px;width:30px;height:30px;border:0;border-radius:50%;background:transparent;font-size:16px;cursor:pointer;color:#5a6b7d}' +
    '@media (prefers-color-scheme:dark){.hv-card{background:#16222f;color:#eef3f8}.hv-did,.hv-ex{color:#b8c6d4}}' +
    '@media (prefers-reduced-motion:reduce){.hv-btn.on{animation:none}}' +
    '.hv-tip{position:fixed;right:80px;bottom:calc(24px + env(safe-area-inset-bottom));z-index:9000;display:flex;align-items:center;gap:6px;max-width:calc(100vw - 104px);padding:7px 6px 7px 12px;border-radius:999px;background:#0f1b2d;color:#fff;font:600 13.5px/1.3 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.22);opacity:0;transform:translateX(8px);transition:opacity .35s ease,transform .35s ease;pointer-events:none}' +
    '.hv-tip.on{opacity:1;transform:none;pointer-events:auto}' +
    '.hv-tip::after{content:"";position:absolute;right:-5px;top:50%;width:10px;height:10px;margin-top:-5px;background:#0f1b2d;transform:rotate(45deg)}' +
    '.hv-tip q{quotes:none;font-style:normal;color:#f5d27a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.hv-tip span{white-space:nowrap}' +
    '.hv-tip button{flex:none;width:24px;height:24px;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;font-size:12px;line-height:1;cursor:pointer}' +
    'html.hv-bible .hv-tip{bottom:calc(92px + env(safe-area-inset-bottom))}' +
    '@media (min-width:761px){html.hv-bible .hv-tip{bottom:32px}}' +
    '.hv-tip .hv-s{display:none}' +
    '@media (pointer:coarse){.hv-tip .hv-l{display:none}.hv-tip .hv-s{display:inline}}' +
    '@media (prefers-reduced-motion:reduce){.hv-tip{transition:none}}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
  if (/^\/bible\//.test(location.pathname)) document.documentElement.classList.add('hv-bible');
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'hv-btn';
  btn.setAttribute('aria-label', 'Voice command');
  btn.title = 'Voice command: say “play John 3:16”, “pause”, “switch to King James”…';
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  var card = document.createElement('div');
  card.className = 'hv-card';
  card.hidden = true;
  card.setAttribute('role', 'status');
  card.setAttribute('aria-live', 'polite');
  card.innerHTML =
    '<button type="button" class="hv-x" aria-label="Close">✕</button><p class="hv-k">Listening…</p><p class="hv-said"></p><p class="hv-did"></p><ul class="hv-ex"></ul>';
  document.body.appendChild(card);
  document.body.appendChild(btn);
  /* A small hint beside the button: "Click and say “Go to John chapter 7”" ("Tap and say" on a touch screen), a few examples in turn. It shows on the
     first few visits only, goes after a while, when the mouse has been over it a moment, or when closed, and never again
     once the microphone has been used or the hint closed. */
  var TIP_KEY = 'htg.voice.tip',
    tipSeen = { n: 0, off: false };
  try {
    tipSeen = Object.assign(tipSeen, JSON.parse(localStorage.getItem(TIP_KEY) || '{}'));
  } catch (e) {
    /* fine */
  }
  var saveTip = function () {
    try {
      localStorage.setItem(TIP_KEY, JSON.stringify(tipSeen));
    } catch (e) {
      /* fine */
    }
  };
  var TIPS = /^\/bible\//.test(location.pathname)
    ? ['“Go to John chapter 7”', '“Play Psalm 23”', '“Next chapter”', '“Switch to King James”']
    : ['“Go to John chapter 7”', '“Play Psalm 23”', '“Go to Give”', '“Open Study”'];
  var tip = document.createElement('div');
  tip.className = 'hv-tip';
  tip.setAttribute('role', 'note');
  tip.innerHTML =
    '<span class="hv-l">Click and say</span><span class="hv-s">Tap and say</span><q>' +
    TIPS[0] +
    '</q><button type="button" aria-label="Hide this tip">✕</button>';
  document.body.appendChild(tip);
  var tipT = [],
    tipI = 0;
  function tipHide(forever) {
    tipT.forEach(clearTimeout);
    tipT = [];
    tip.classList.remove('on');
    if (forever) {
      tipSeen.off = true;
      saveTip();
    }
  }
  function tipLater(fn, ms) {
    tipT.push(setTimeout(fn, ms));
  }
  if (!tipSeen.off && tipSeen.n < 4) {
    tipSeen.n++;
    saveTip();
    tipLater(function () {
      tip.classList.add('on');
      // the examples in turn, then gone
      var next = function () {
        tipI = (tipI + 1) % TIPS.length;
        tip.querySelector('q').textContent = TIPS[tipI];
        if (tipI) tipLater(next, 3500);
      };
      tipLater(next, 3500);
      tipLater(function () {
        tipHide(false);
      }, 15000);
    }, 2500);
  }
  tip.querySelector('button').addEventListener('click', function () {
    tipHide(true);
  });
  // the mouse in that corner for a moment: they've seen it
  var hoverT = 0;
  [tip, btn].forEach(function (el) {
    el.addEventListener('mouseenter', function () {
      clearTimeout(hoverT);
      hoverT = setTimeout(function () {
        tipHide(false);
      }, 1500);
    });
  });
  // above the Bible's listening bar while it shows (it sits along the bottom)
  var lift = function () {
    var bar = document.getElementById('bxPlay'),
      up = '';
    if (bar && !bar.hidden && getComputedStyle(bar).display !== 'none') {
      var r = bar.getBoundingClientRect();
      if (r.height) up = Math.round(window.innerHeight - r.top + 12) + 'px';
    }
    if (btn.style.bottom !== up) {
      btn.style.bottom = up;
      card.style.bottom = up ? 'calc(' + up + ' + 64px)' : '';
      tip.style.bottom = up ? 'calc(' + up + ' + 8px)' : '';
    }
  };
  if (/^\/bible\//.test(location.pathname)) setInterval(lift, 700);
  var rec = null,
    hideT = 0;
  function show(k, said, did, ex) {
    clearTimeout(hideT);
    card.hidden = false;
    card.querySelector('.hv-k').textContent = k;
    card.querySelector('.hv-said').textContent = said || '';
    card.querySelector('.hv-did').textContent = did || '';
    card.querySelector('.hv-ex').innerHTML = ex
      ? EXAMPLES.map(function (x) {
          return '<li>' + x + '</li>';
        }).join('')
      : '';
  }
  function hideSoon(ms) {
    clearTimeout(hideT);
    hideT = setTimeout(function () {
      card.hidden = true;
    }, ms || 3500);
  }
  card.querySelector('.hv-x').addEventListener('click', function () {
    card.hidden = true;
    if (rec) rec.abort();
  });
  function done(text) {
    var c = parse(text),
      out = '';
    try {
      out = run(c);
    } catch (e) {
      out = 'That didn’t work just now. Try again.';
    }
    if (out === 'help') {
      show('You can say', '', '', true);
      return;
    }
    if ((c.act === 'unknown' && !out) || out === false) {
      show('Heard', '“' + text + '”', 'I didn’t catch a command in that. Try:', true);
      return;
    }
    show('Heard', '“' + text + '”', out || 'Done.');
    hideSoon();
  }
  // what's playing on the page (the Bible being read) is paused while you speak, or a phone hears only that
  var IOS =
    /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function hush() {
    var was = [];
    document.querySelectorAll('audio, video').forEach(function (m) {
      if (!m.paused && !m.ended) {
        was.push(m);
        m.pause();
      }
    });
    var tts = window.speechSynthesis && window.speechSynthesis.speaking && !window.speechSynthesis.paused;
    if (tts) window.speechSynthesis.pause();
    return function () {
      was.forEach(function (m) {
        var p = m.play();
        if (p && p.catch) p.catch(function () {});
      });
      if (tts && window.speechSynthesis.paused) window.speechSynthesis.resume();
    };
  }
  var WHY = {
    'audio-capture':
      'Your microphone isn’t free: another app (a call, a recorder) may be using it. Close it and try again.',
    network: 'Voice commands need the internet to understand you. Check your connection and try again.',
    'language-not-supported':
      'Your phone’s voice recognition doesn’t offer US English. Add English in its keyboard or dictation settings.',
    'bad-grammar': 'That didn’t go through. Try again.',
  };
  function blocked() {
    if (inApp())
      return IOS
        ? 'Voice commands need the microphone. Allow it in Settings › Heart Turn (Microphone and Speech Recognition), then tap the microphone again.'
        : 'Voice commands need the microphone. Allow it in Settings › Apps › Heart Turn › Permissions › Microphone, then tap the microphone again.';
    return IOS
      ? 'On an iPhone: turn on Dictation (Settings › General › Keyboard › Enable Dictation), and in Settings › Safari › Microphone choose Ask or Allow. Then tap the microphone again.'
      : 'Allow the microphone for this site: tap the lock or ⓘ next to the address, choose Microphone › Allow, and tap the microphone again. Voice also needs Google’s speech service on (it comes with Chrome).';
  }
  // in the app, one button to its page in Settings (HTGNative.openSettings, ios-bible/App/Resources/bridge.js)
  function settingsBtn() {
    var N = window.HTGNative;
    if (!N || typeof N.openSettings !== 'function') return;
    var li = document.createElement('li'),
      b = document.createElement('button');
    b.type = 'button';
    b.className = 'hv-set';
    b.textContent = 'Open Settings';
    b.addEventListener('click', function () {
      Promise.resolve()
        .then(function () {
          return N.openSettings();
        })
        .catch(function () {});
    });
    li.appendChild(b);
    card.querySelector('.hv-ex').appendChild(li);
  }
  // A phone only lets a page play sound from a tap. "Play Revelation 1" is heard seconds after the tap on the
  // microphone, so the tap readies the page's player (window.HTG_PLAYER, which the Bible reads aloud with) by playing
  // a moment of silence on it; then the reading can start when the words are understood.
  var SILENT =
    'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
  function readyPlayer() {
    try {
      var p = window.HTG_PLAYER;
      if (p && !p.paused) return;
      if (p && p.src && p.src !== SILENT && !p.ended) return; // a reading paused (by the microphone): already allowed
      if (!p) {
        p = window.HTG_PLAYER = new Audio();
        p.setAttribute('playsinline', '');
      }
      p.src = SILENT;
      var r = p.play();
      if (r && r.then)
        r.then(
          function () {
            if (p.src === SILENT) p.pause();
          },
          function () {}
        );
    } catch (e) {
      /* fine: the reading starts with a tap on Play instead */
    }
  }
  btn.addEventListener('click', function () {
    tipHide(true);
    if (rec) {
      rec.stop();
      return;
    }
    readyPlayer();
    try {
      rec = new SR();
    } catch (e) {
      rec = null;
      show('Microphone', '', 'Voice commands aren’t available here. ' + blocked());
      return;
    }
    rec.lang = 'en-US';
    // the words as they come, so a command is carried out as soon as it's said (an iPhone may never send a final one)
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;
    var heard = '',
      final = '',
      err = '',
      gotSound = false,
      gotSpeech = false,
      began = Date.now(),
      me = rec,
      resume = hush(),
      // a phone that never hears anything still stops, and says so
      guard = setTimeout(function () {
        if (rec === me) {
          try {
            me.stop();
          } catch (e) {}
        }
      }, 9000),
      hardStop = setTimeout(function () {
        if (rec === me) {
          try {
            me.abort();
          } catch (e) {}
          finish();
        }
      }, 12000);
    btn.classList.add('on');
    btn.setAttribute('aria-pressed', 'true');
    show('Listening…', '', 'Say a command, like:', true);
    rec.onaudiostart = function () {
      gotSound = true;
    };
    rec.onspeechstart = function () {
      gotSound = true;
      gotSpeech = true;
      clearTimeout(guard);
      guard = setTimeout(function () {
        if (rec === me) {
          try {
            me.stop();
          } catch (e) {}
        }
      }, 7000);
    };
    rec.onresult = function (e) {
      heard = '';
      for (var i = 0; i < e.results.length; i++) {
        heard += e.results[i][0].transcript;
        if (e.results[i].isFinal) final = heard;
      }
      card.querySelector('.hv-said').textContent = heard;
      // a command it understands, and no more words for a moment: carried out now, without a second tap
      clearTimeout(settle);
      var c = parse(heard);
      if (c.act !== 'unknown')
        settle = setTimeout(
          function () {
            if (rec !== me || ended) return;
            try {
              me.stop();
            } catch (x) {}
            finish();
          },
          final ? 150 : c.act === 'go' || c.act === 'parallel' || c.act === 'search' || c.act === 'note' ? 1000 : 700
        );
    };
    rec.onerror = function (e) {
      err = e.error || 'error';
    };
    var ended = false,
      settle = 0;
    function finish() {
      if (ended) return;
      ended = true;
      clearTimeout(settle);
      clearTimeout(guard);
      clearTimeout(hardStop);
      btn.classList.remove('on');
      btn.removeAttribute('aria-pressed');
      if (rec === me) rec = null;
      var t = (final || heard).trim();
      // when it heard nothing, what happened goes to the log (the browser and the error), to find what's wrong
      if (!t || err)
        try {
          navigator.sendBeacon(
            'https://heartturn-accounts.onrender.com/voice/diag',
            new Blob(
              [
                JSON.stringify({
                  err: err,
                  sound: gotSound,
                  speech: gotSpeech,
                  heard: t.slice(0, 80),
                  ms: Date.now() - began,
                  ios: IOS,
                  page: location.pathname + location.hash,
                  ua: navigator.userAgent,
                }),
              ],
              { type: 'text/plain' }
            )
          );
        } catch (x) {}
      if (t) {
        var c = parse(t);
        // the reading goes on after a command that isn't about the reading
        if (!/^(play|pause|stop|resume|next|back|nextch|prevch|go|version|compare|parallel|page)$/.test(c.act))
          resume();
        done(t);
        return;
      }
      resume();
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        show('Voice is turned off', '', blocked());
        settingsBtn();
      } else if (WHY[err]) show('Microphone', '', WHY[err]);
      else if (err === 'aborted') card.hidden = true;
      else {
        show(
          'Didn’t hear anything',
          '',
          gotSound
            ? 'Tap the microphone and speak right away, close to the phone.'
            : 'The microphone didn’t send any sound. ' + blocked()
        );
        hideSoon(9000);
      }
    }
    rec.onend = finish;
    try {
      rec.start();
    } catch (e) {
      rec = null;
      ended = true;
      clearTimeout(guard);
      clearTimeout(hardStop);
      resume();
      btn.classList.remove('on');
      btn.removeAttribute('aria-pressed');
      if (e && e.name === 'NotAllowedError') {
        show('Voice is turned off', '', blocked());
        settingsBtn();
      } else show('Microphone', '', 'Voice couldn’t start. Tap the microphone again in a moment.');
    }
  });
})();
