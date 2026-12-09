/* The home page (/): the search box opens the Bible app's search on those words
   (/bible/#search=words, 37-start.js), and a returning reader sees the chapter they were reading. */
(function () {
  'use strict';
  var form = document.querySelector('[data-hn-search]');
  if (form)
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = form.q.value.trim();
      location.href = q ? '/bible/#search=' + encodeURIComponent(q) : '/bible/';
    });

  // the Bible app keeps where you were reading in this browser (htg.bible.state)
  var NAMES =
    'GEN Genesis|EXO Exodus|LEV Leviticus|NUM Numbers|DEU Deuteronomy|JOS Joshua|JDG Judges|RUT Ruth|1SA 1 Samuel|2SA 2 Samuel|1KI 1 Kings|2KI 2 Kings|1CH 1 Chronicles|2CH 2 Chronicles|EZR Ezra|NEH Nehemiah|EST Esther|JOB Job|PSA Psalm|PRO Proverbs|ECC Ecclesiastes|SNG Song of Songs|ISA Isaiah|JER Jeremiah|LAM Lamentations|EZK Ezekiel|DAN Daniel|HOS Hosea|JOL Joel|AMO Amos|OBA Obadiah|JON Jonah|MIC Micah|NAM Nahum|HAB Habakkuk|ZEP Zephaniah|HAG Haggai|ZEC Zechariah|MAL Malachi|MAT Matthew|MRK Mark|LUK Luke|JHN John|ACT Acts|ROM Romans|1CO 1 Corinthians|2CO 2 Corinthians|GAL Galatians|EPH Ephesians|PHP Philippians|COL Colossians|1TH 1 Thessalonians|2TH 2 Thessalonians|1TI 1 Timothy|2TI 2 Timothy|TIT Titus|PHM Philemon|HEB Hebrews|JAS James|1PE 1 Peter|2PE 2 Peter|1JN 1 John|2JN 2 John|3JN 3 John|JUD Jude|REV Revelation';
  var BOOK = {};
  NAMES.split('|').forEach(function (x) {
    BOOK[x.slice(0, 3)] = x.slice(4);
  });
  var st = null;
  try {
    st = JSON.parse(localStorage.getItem('htg.bible.state') || 'null');
  } catch (e) {
    /* private mode */
  }
  // which Bible the search reads (8 Dec 2026, Pastor Anthony: "the search doesn't say which Bible translation it
  // uses"): the version this reader last read in the Bible app, or the KJV. A licensed version (the ESV) is never
  // searched whole, so the KJV is searched in its place (bible/src/app/13-search.js searchVerNote).
  var sver = document.querySelector('[data-hn-sver]'),
    tr = st && typeof st.tr === 'string' ? st.tr : 'KJV';
  if (sver && tr !== 'KJV') {
    var keep = function (k) {
        try {
          return JSON.parse(localStorage.getItem(k) || 'null');
        } catch (e) {
          return null;
        }
      },
      lic = keep('htg.bible.lic') || [],
      known = { TAB: 'The Accurate Bible', BSB: 'Berean Standard Bible' },
      list = (keep('htg.bible.vers2') || {}).list || [],
      name = known[tr],
      isLic = /^(ESV|NASB|NIV|NKJV)$/.test(tr) && tr;
    lic.forEach(function (x) {
      if (x && x.id === tr) isLic = x.short || tr;
    });
    list.forEach(function (x) {
      if (x && x.id === tr && x.name) name = name || String(x.name);
    });
    sver.textContent = isLic
      ? 'Searches the King James Version (the ' + isLic + ' can’t be searched whole here).'
      : 'Searches the ' + (name || tr) + ', the Bible you last read in.';
  }
  var box = document.querySelector('[data-hn-resume]');
  if (box && st && BOOK[st.b] && st.c > 0) {
    var a = document.createElement('a');
    a.href = '/bible/#/' + encodeURIComponent(st.tr || 'KJV') + '/' + st.b + '/' + st.c;
    a.textContent = BOOK[st.b] + ' ' + st.c;
    box.textContent = 'Pick up where you left off: ';
    box.appendChild(a);
    box.hidden = false;
  }
})();

/* Tour it today in the hero (1 Dec 2026): YouTube's player loads only when someone presses play */
(function () {
  var b = document.querySelector('[data-hx-tour]');
  if (!b) return;
  b.addEventListener('click', function () {
    var f = document.createElement('iframe');
    f.src =
      'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-hx-tour') + '?autoplay=1&rel=0&playsinline=1';
    f.title = b.getAttribute('aria-label');
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    var fig = b.closest('.hx-tour');
    fig.classList.add('playing');
    b.replaceWith(f);
    f.focus();
  });
})();
