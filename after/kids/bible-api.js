/* Heart Turn Kids: the whole Bible a chapter at a time, from the Free Use Bible API (bible.helloao.org, every whole
   English Bible, each with its own license notice).

     HTGBible.parse('Luke 2:8–9')         -> { book, b: 'LUK', c1: 2, v1: 8, c2: 2, v2: 9, part: false } or null
     HTGBible.chapter('KJV', 'LUK', 2)    -> Promise { verses: [{ v, text, head, br }], book, ch }; rejects with a reason
     HTGBible.passage('ENGWEBP', ref)     -> Promise the text of a reference (the films' captions)
     HTGBible.versions()                  -> Promise [{ id, short, name, notice, link }]: English, whole Bible
     HTGBible.info(id)                    -> what this device knows about a version (from the last list), or null
     HTGBible.next('LUK', 24) / prev(...) -> { b, ch } of the chapter after / before, or null
*/
(function () {
  'use strict';
  var API = window.HTG_BIBLE_API || 'https://bible.helloao.org/api';
  // name, USFM code, chapters, other names
  var BOOKS = [
    ['Genesis', 'GEN', 50],
    ['Exodus', 'EXO', 40],
    ['Leviticus', 'LEV', 27],
    ['Numbers', 'NUM', 36],
    ['Deuteronomy', 'DEU', 34],
    ['Joshua', 'JOS', 24],
    ['Judges', 'JDG', 21],
    ['Ruth', 'RUT', 4],
    ['1 Samuel', '1SA', 31],
    ['2 Samuel', '2SA', 24],
    ['1 Kings', '1KI', 22],
    ['2 Kings', '2KI', 25],
    ['1 Chronicles', '1CH', 29],
    ['2 Chronicles', '2CH', 36],
    ['Ezra', 'EZR', 10],
    ['Nehemiah', 'NEH', 13],
    ['Esther', 'EST', 10],
    ['Job', 'JOB', 42],
    ['Psalms', 'PSA', 150, ['Psalm']],
    ['Proverbs', 'PRO', 31],
    ['Ecclesiastes', 'ECC', 12],
    ['Song of Solomon', 'SNG', 8, ['Song of Songs', 'Song']],
    ['Isaiah', 'ISA', 66],
    ['Jeremiah', 'JER', 52],
    ['Lamentations', 'LAM', 5],
    ['Ezekiel', 'EZK', 48],
    ['Daniel', 'DAN', 12],
    ['Hosea', 'HOS', 14],
    ['Joel', 'JOL', 3],
    ['Amos', 'AMO', 9],
    ['Obadiah', 'OBA', 1],
    ['Jonah', 'JON', 4],
    ['Micah', 'MIC', 7],
    ['Nahum', 'NAM', 3],
    ['Habakkuk', 'HAB', 3],
    ['Zephaniah', 'ZEP', 3],
    ['Haggai', 'HAG', 2],
    ['Zechariah', 'ZEC', 14],
    ['Malachi', 'MAL', 4],
    ['Matthew', 'MAT', 28],
    ['Mark', 'MRK', 16],
    ['Luke', 'LUK', 24],
    ['John', 'JHN', 21],
    ['Acts', 'ACT', 28],
    ['Romans', 'ROM', 16],
    ['1 Corinthians', '1CO', 16],
    ['2 Corinthians', '2CO', 13],
    ['Galatians', 'GAL', 6],
    ['Ephesians', 'EPH', 6],
    ['Philippians', 'PHP', 4],
    ['Colossians', 'COL', 4],
    ['1 Thessalonians', '1TH', 5],
    ['2 Thessalonians', '2TH', 3],
    ['1 Timothy', '1TI', 6],
    ['2 Timothy', '2TI', 4],
    ['Titus', 'TIT', 3],
    ['Philemon', 'PHM', 1],
    ['Hebrews', 'HEB', 13],
    ['James', 'JAS', 5],
    ['1 Peter', '1PE', 5],
    ['2 Peter', '2PE', 3],
    ['1 John', '1JN', 5],
    ['2 John', '2JN', 1],
    ['3 John', '3JN', 1],
    ['Jude', 'JUD', 1],
    ['Revelation', 'REV', 22],
  ];
  var BY_NAME = {},
    BY_CODE = {};
  BOOKS.forEach(function (x, i) {
    var b = { name: x[0], code: x[1], chapters: x[2], i: i };
    BY_CODE[x[1]] = b;
    [x[0]].concat(x[3] || []).forEach(function (n) {
      BY_NAME[n.toLowerCase()] = b;
    });
  });

  // 'Luke 2:8–9', 'Exodus 7:14–10:29', 'Mark 14–16', 'Philemon 1–25', 'Mark 4:39a'
  function parse(ref) {
    var s = String(ref || '')
      .replace(/[–—]/g, '-')
      .trim();
    var m = s.match(
      /^((?:[1-3] )?[A-Za-z]+(?: of [A-Za-z]+)?)\s+(\d+)(?::(\d+)([ab])?)?(?:-(\d+)(?::(\d+))?([ab])?)?$/
    );
    var book = m && BY_NAME[m[1].toLowerCase()];
    if (!book) {
      // a book's name in the reader's language ('Juan 3:16', '1 Juan 4', a name with no space before the chapter)
      m = s.match(/^(.+?)\s*(\d+)(?:\s*[:：.,]\s*(\d+)([ab])?)?(?:\s*-\s*(\d+)(?:\s*[:：.,]\s*(\d+))?([ab])?)?$/);
      book = m && localBook(m[1]);
    }
    if (!book) return null;
    var c1 = +m[2],
      v1 = m[3] ? +m[3] : null,
      c2 = c1,
      v2 = v1;
    if (m[5]) {
      if (m[6]) {
        c2 = +m[5];
        v2 = +m[6];
      } else if (v1 != null) v2 = +m[5];
      else c2 = +m[5];
    }
    if (book.chapters === 1 && v1 == null) {
      v1 = c1;
      v2 = c2;
      c1 = c2 = 1;
    } // Philemon 1–25 is verses 1 to 25
    if (c1 > book.chapters || c2 < c1) return null;
    return {
      book: book.name,
      b: book.code,
      c1: c1,
      v1: v1,
      c2: Math.min(c2, book.chapters),
      v2: v2,
      part: !!(m[4] || m[7]),
    };
  }
  function next(b, ch) {
    var k = BY_CODE[b];
    if (!k) return null;
    if (ch < k.chapters) return { b: b, ch: ch + 1 };
    var n = BOOKS[k.i + 1];
    return n ? { b: n[1], ch: 1 } : null;
  }
  function prev(b, ch) {
    var k = BY_CODE[b];
    if (!k) return null;
    if (ch > 1) return { b: b, ch: ch - 1 };
    var p = BOOKS[k.i - 1];
    return p ? { b: p[1], ch: p[2] } : null;
  }

  /* ---------- the versions ---------- */
  // The KJV and BSB are built in for the captions (bible/*.json, text-bsb.js); their whole chapters come from the API.
  var API_ID = { KJV: 'eng_kjv', BSB: 'BSB' };
  var SKIP = { eng_kjv: 1, BSB: 1, eng_bsb: 1 }; // already listed as KJV and BSB
  // Only the 66 books: a version that carries the Apocrypha or any other added book is never offered.
  var ADDED_RE =
    /apocryph|deutero-?canon|septuagint|\blxx\b|brenton|with additions|maccabe|tobit|judith|sirach|ecclesiasticus|baruch|esdras|wisdom of solomon|enoch|jubilee/i;
  var REMOVED = { eng_kja: 1, eng_dra: 1 };
  // Never offered: Bibles and "scriptures" from groups outside historic, Nicene Christianity (they deny the Trinity
  // or Christ's full deity, or add to Scripture). The owner's rule, for both sites. Matched by id and by every name,
  // publisher and website field, in several languages; only clear matches, so no orthodox version is caught.
  //   Jehovah's Witnesses: New World Translation (any language), Emphatic Diaglott, Kingdom Interlinear, Watchtower
  //   Latter-day Saints: Joseph Smith Translation / Inspired Version, Book of Mormon, Doctrine and Covenants,
  //     Pearl of Great Price, LDS editions
  //   Christian Science (Science and Health), Unification Church, Christadelphian and Unitarian versions,
  //   The Clear Word (SDA paraphrase), Concordant Literal Version (universalist), Iglesia ni Cristo, The Way International
  var NOT_CHRISTIAN = [
    // Jehovah's Witnesses
    /new[\s-]*world[\s-]*translation/i,
    /traducci[oó]n\s+del\s+nuevo\s+mundo/i,
    /tradu[cç][aã]o\s+do\s+novo\s+mundo/i,
    /traduction\s+du\s+monde\s+nouveau/i,
    /neue[\s-]*welt[\s-]*[üu]e?bersetzung/i,
    /traduzione\s+del\s+nuovo\s+mondo/i,
    /nieuwe[\s-]*wereld[\s-]*vertaling/i,
    /przek[łl]ad\s+nowego\s+[śs]wiata/i,
    /перевод\s+нового\s+мира|переклад\s+нового\s+світу/i,
    /新世界訳|新世界译本|新世界譯本|신세계역/,
    /terjemahan\s+dunia\s+baru|bagong\s+sanlibutang\s+salin|tafsiri\s+ya\s+ulimwengu\s+mpya/i,
    /watch[\s-]*tower|wachtturm/i,
    /\bjeho?v[aáä]h?(?![a-z])|jeov[aá](?![a-z])/i, // Jehovah's Witnesses, Testigos de Jehová, Testemunhas de Jeová…
    /\bjw\.org\b|\bjw\.broadcasting/i,
    /diaglott|kingdom\s+interlinear/i,
    // Latter-day Saints
    /joseph\s+smith/i,
    /m[oó]rm[oó]n/i,
    /latter[\s-]*day\s+saint|\blds\b|[úu]ltimos\s+d[ií]as|letzten\s+tage|derniers\s+jours/i,
    /inspired\s+version|doctrine\s+(and|&)\s+covenants|pearl\s+of\s+great\s+price|churchofjesuschrist\.org/i,
    // others that deny the Trinity or Christ's full deity, or add to Scripture
    /science\s+and\s+health|christian\s+science|mary\s+baker\s+eddy/i,
    /unification\s+church|divine\s+principle|sun\s+myung\s+moon/i,
    /christadelph|\bunitarian/i,
    /\bclear\s+word\b/i,
    /\bconcordant\b/i,
    /iglesia\s+ni\s+cristo|the\s+way\s+international/i,
  ];
  // Their usual ids and abbreviations (after any language prefix such as spa_ or eng-), for links and old settings.
  var NOT_CHRISTIAN_IDS = {
    nwt: 1,
    nwt84: 1,
    nwt13: 1,
    nwtr: 1,
    nwtsb: 1,
    tnm: 1,
    tnm13: 1,
    nwu: 1,
    nwue: 1,
    kit: 1,
    diaglott: 1,
    jst: 1,
    jstv: 1,
    ldskjv: 1,
    kjvlds: 1,
    bom: 1,
    bofm: 1,
    pgp: 1,
    clv: 1,
    tcw: 1,
  };
  var FIELDS = [
    'id',
    'name',
    'englishName',
    'shortName',
    'short',
    'local',
    'website',
    'licenseUrl',
    'link',
    'publisher',
    'source',
    'copyright',
    'licenseNotice',
  ];
  function notChristianId(id) {
    var k = String(id || '')
      .toLowerCase()
      .replace(/^[a-z]{2,3}[_-](?=.)/, '')
      .replace(/[^a-z0-9]/g, '');
    return (
      !!NOT_CHRISTIAN_IDS[k] ||
      NOT_CHRISTIAN.some(function (re) {
        return re.test(String(id || ''));
      })
    );
  }
  // t: a version or commentary from the API (or as this site keeps it), or just an id
  function notChristian(t) {
    if (!t) return false;
    if (typeof t === 'string') return notChristianId(t);
    if (notChristianId(t.id)) return true;
    var text = FIELDS.map(function (f) {
      var x = t[f];
      return x == null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x);
    }).join(' \n ');
    return NOT_CHRISTIAN.some(function (re) {
      return re.test(text);
    });
  }
  // not offered at all: added books, a group outside the faith, or the ESV
  function gone(tr) {
    return !!tr && (!!REMOVED[tr] || notChristianId(tr));
  }
  function hasAdded(t) {
    return (
      (t.numberOfApocryphalBooks || 0) > 0 ||
      (t.totalNumberOfApocryphalChapters || 0) > 0 ||
      (t.numberOfBooks || 0) > 66 ||
      ADDED_RE.test([t.id, t.name, t.englishName, t.shortName].join(' '))
    );
  }
  var FIRST = [
    'ENGWEBP',
    'eng_asv',
    'eng_ylt',
    'eng_lsv',
    'eng_msb',
    'eng_gnv',
    'eng_bbe',
    'eng_dby',
    'eng_wbs',
    'eng_rv',
  ];
  var KEY = 'htg.bibles.v2',
    WEEK = 7 * 864e5,
    mem = null,
    listP = null;
  function stored() {
    if (mem) return mem;
    try {
      var j = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (j && Array.isArray(j.list)) mem = j;
    } catch (e) {
      /* none saved */
    }
    return mem;
  }
  function noticeOf(t, name) {
    var n = String(t.licenseNotice || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (n) return n;
    var pd = t.license && (t.license.publicDomain === true || t.license.isPublicDomain === true);
    return (
      'Scripture quotations are from the ' +
      name +
      (pd ? ' (public domain)' : '') +
      ', courtesy of its translators through eBible.org and the Free Use Bible API.'
    );
  }
  function fromCatalog(j) {
    var out = [];
    ((j && j.translations) || []).forEach(function (t) {
      if (t && t.id && (hasAdded(t) || notChristian(t))) REMOVED[t.id] = 1;
      if (
        !t ||
        !t.id ||
        SKIP[t.id] ||
        REMOVED[t.id] ||
        t.language !== 'eng' ||
        String(t.textDirection || 'ltr') !== 'ltr'
      )
        return;
      if (!(t.numberOfBooks >= 66 || t.totalNumberOfChapters >= 1189)) return; // the whole Bible: every story has its chapter
      var name = String(t.englishName || t.name || t.id)
        .replace(/\s+/g, ' ')
        .trim();
      out.push({
        id: t.id,
        short: String(t.shortName || t.id).slice(0, 12),
        name: name,
        notice: noticeOf(t, name),
        link: t.licenseUrl || t.website || '',
      });
    });
    var rank = function (x) {
      var k = FIRST.indexOf(x.id);
      return k < 0 ? 99 : k;
    };
    return out.sort(function (a, b) {
      return rank(a) - rank(b) || a.name.localeCompare(b.name);
    });
  }
  // a list kept on this device before a version was ruled out: never show it
  function kept(x) {
    return x && !gone(x.id) && !notChristian(x);
  }
  function versions() {
    var s = stored();
    if (s && Date.now() - s.at < WEEK) return Promise.resolve(s.list.filter(kept));
    if (!listP)
      listP = fetch(API + '/available_translations.json')
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.json();
        })
        .then(function (j) {
          var list = fromCatalog(j);
          if (!list.length) throw new Error('empty');
          mem = { at: Date.now(), list: list };
          try {
            localStorage.setItem(KEY, JSON.stringify(mem));
          } catch (e) {
            /* this visit only */
          }
          return list;
        })
        .catch(function () {
          listP = null;
          return s ? s.list.filter(kept) : [];
        });
    return listP;
  }
  function info(id) {
    var s = stored();
    return s && !gone(id)
      ? s.list.filter(function (x) {
          return x.id === id && kept(x);
        })[0] || null
      : null;
  }

  /* ---------- a chapter ---------- */
  // A verse's pieces as one string, the way the API's own simplified format builds it: strings and formatted text
  // as they are (they carry their own spacing), a new line for each line of poetry, footnotes left out.
  function flatten(content) {
    var text = '';
    var gap = function (n) {
      if (!text || /\s$/.test(text) || n == null) return false;
      if (typeof n === 'string') return n.length > 0 && !/^\s/.test(n);
      return n.text != null && typeof n.poem !== 'number' && n.text.length > 0 && !/^\s/.test(n.text);
    };
    var line = function () {
      text = text.replace(/[^\S\n]+$/, '') + '\n';
    };
    (content || []).forEach(function (p, i) {
      if (typeof p === 'string') {
        text += p;
        return;
      }
      if (!p || typeof p !== 'object') return;
      if (p.text != null) {
        if (typeof p.poem === 'number' && text && !/\n$/.test(text)) line();
        text += p.text;
        return;
      }
      if (p.lineBreak) {
        if (text && !/\n$/.test(text)) line();
        return;
      }
      if (p.noteId != null || p.heading != null) {
        if (gap(content[i + 1])) text += ' ';
      }
    });
    return text
      .replace(/[^\S\n]+\n/g, '\n')
      .replace(/[^\S\n]{2,}/g, ' ')
      .trim();
  }
  function fromApi(j, b, ch) {
    var c = j && j.chapter,
      out = [],
      head = null,
      br = true;
    if (!c || !Array.isArray(c.content)) throw new Error('bad chapter');
    c.content.forEach(function (x) {
      if (!x) return;
      if (x.type === 'heading') {
        var h = (x.content || [])
          .map(function (s) {
            return typeof s === 'string' ? s : (s && s.text) || '';
          })
          .join(' ')
          .trim();
        if (h) head = head ? head + ' · ' + h : h;
        br = true;
        return;
      }
      if (x.type === 'line_break') {
        br = true;
        return;
      }
      if (x.type === 'hebrew_subtitle') {
        var st = flatten(x.content);
        if (st) out.push({ v: 0, text: st, head: head, br: true, sub: true });
        head = null;
        br = true;
        return;
      }
      if (x.type !== 'verse') return;
      var t = flatten(x.content),
        last = out[out.length - 1];
      if (last && last.v === x.number) {
        last.text += (br ? '\n' : ' ') + t;
        br = false;
        return;
      }
      out.push({ v: +x.number, text: t, head: head, br: br });
      head = null;
      br = false;
    });
    if (!out.length) throw new Error('empty chapter');
    return { verses: out, b: b, ch: ch, book: BY_CODE[b].name };
  }
  var cache = {};
  function chapter(tr, b, ch) {
    if (gone(tr) || tr === 'ESV') tr = 'KJV'; // a version with added books or from outside the faith, or the ESV (not offered): the KJV
    var book = BY_CODE[b];
    if (!book || !(ch >= 1 && ch <= book.chapters)) return Promise.reject('That chapter isn’t in the Bible.');
    var k = tr + '|' + b + '|' + ch;
    if (cache[k]) return cache[k];
    var id = API_ID[tr] || tr;
    var p = fetch(API + '/' + encodeURIComponent(id) + '/' + b + '/' + ch + '.json')
      .then(
        function (r) {
          if (!r.ok)
            throw r.status === 404 ? 'This chapter isn’t in that version.' : 'The chapter couldn’t be loaded just now.';
          return r.json();
        },
        function () {
          throw 'The chapter couldn’t be loaded just now. Check the connection and try again.';
        }
      )
      .then(function (j) {
        return fromApi(j, b, ch);
      });
    cache[k] = p;
    p.catch(function () {
      delete cache[k];
    });
    return p;
  }
  // A reference's text, for a caption: the verses in the range, joined.
  function passage(tr, ref) {
    if (gone(tr)) tr = 'KJV';
    var r = parse(ref);
    if (!r || r.part) return Promise.reject('part of a verse');
    var chs = [];
    for (var c = r.c1; c <= r.c2; c++) chs.push(c);
    return Promise.all(
      chs.map(function (c) {
        return chapter(tr, r.b, c);
      })
    ).then(function (list) {
      var words = [];
      list.forEach(function (x) {
        x.verses.forEach(function (v) {
          if (!v.v) return;
          var after = r.v1 == null || x.ch > r.c1 || v.v >= r.v1,
            before = r.v2 == null || x.ch < r.c2 || v.v <= r.v2;
          if (after && before) words.push(v.text.replace(/\s*\n\s*/g, ' '));
        });
      });
      if (!words.length) throw 'not found';
      return words.join(' ');
    });
  }
  function bookName(b) {
    return BY_CODE[b] ? BY_CODE[b].name : b;
  }

  /* ---------- book names in the reader's language ---------- */
  // From a version's own books.json (the API's commonName, else its name): kept on this device for a month.
  // useNames(id, names) makes them the ones shown (localName) and understood (parse); the last set is kept too, so a
  // page in that language starts with them before anything loads.
  var LOC = { id: '', lang: '', n: null, by: {} };
  // a name as it is compared: no accents, no Arabic vowel marks, Arabic presentation forms as typed Arabic
  function foldName(x) {
    return String(x || '')
      .toLowerCase()
      .replace(/[\ufb50-\ufdff\ufe70-\ufeff]+/g, function (y) {
        return y.normalize('NFKC');
      })
      .normalize('NFD')
      .replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '');
  }
  function nameKey(x) {
    return foldName(x).replace(/[\s.·'’-]+/g, '');
  }
  function nameWords(x) {
    return foldName(x)
      .split(/[\s.·'’-]+/)
      .filter(Boolean);
  }
  function localBook(x) {
    var k = nameKey(x);
    if (!k) return null;
    var c = LOC.by[k];
    if (c) return BY_CODE[c];
    for (var n in BY_NAME) if (nameKey(n) === k) return BY_NAME[n];
    // the short name people say: 'Иоанна' for 'Евангелие от Иоанна', 'Римлянам' for 'Послание к Римлянам'
    // (9 Dec 2026): the end of exactly one book's name, never a numbered book's ('1-е послание Иоанна')
    var w = nameWords(x),
      hit = null;
    if (!LOC.n || !w.length || /^\d/.test(w[0]) || w.join('').length < 3) return null;
    for (var b in LOC.n) {
      var nw = nameWords(LOC.n[b]);
      if (nw.length <= w.length || /^\d/.test(nw[0])) continue;
      if (nw.slice(nw.length - w.length).join(' ') !== w.join(' ')) continue;
      if (hit && hit !== b) return null;
      hit = b;
    }
    return hit ? BY_CODE[hit] : null;
  }
  function localName(b) {
    return (LOC.n && LOC.n[b]) || bookName(b);
  }
  function ls(k, v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null');
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      /* this visit only */
    }
    return null;
  }
  function useNames(id, n, lang) {
    LOC = { id: n ? id : '', lang: n ? lang || langCode() : '', n: n || null, by: {} };
    if (n)
      Object.keys(n).forEach(function (c) {
        LOC.by[nameKey(n[c])] = c;
      });
    if (n) ls('htg.bnames.cur', { id: id, lang: LOC.lang, n: n });
    try {
      window.dispatchEvent(new CustomEvent('htg:booknames', { detail: { id: LOC.id } }));
    } catch (e) {
      /* an old browser */
    }
  }
  function cleanNames(j) {
    var n = {},
      k = 0;
    ((j && j.books) || []).forEach(function (x) {
      var nm = String((x && (x.commonName || x.name || x.shortName)) || '')
        .replace(/\s+/g, ' ')
        .trim();
      // a name in capitals ('JEAN', the French Louis Segond's books.json): as a name is written
      if (nm && nm === nm.toUpperCase() && nm !== nm.toLowerCase())
        nm = nm.toLowerCase().replace(/(^|[\s-])(\S)/g, function (a, sp, ch) {
          return sp + ch.toUpperCase();
        });
      if (x && BY_CODE[x.id] && nm && nm.length <= 40) {
        n[x.id] = nm;
        k++;
      }
    });
    return k ? n : null;
  }
  var namesP = {};
  // a version's book names: Promise { GEN: '…', … } or null
  function bookNames(id) {
    id = API_ID[id] || id;
    if (!id || gone(id)) return Promise.resolve(null);
    var kept = ls('htg.bnames.' + id);
    if (kept && kept.n && Date.now() - kept.at < 30 * 864e5) return Promise.resolve(kept.n);
    if (!namesP[id])
      namesP[id] = fetch(API + '/' + encodeURIComponent(id) + '/books.json')
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.json();
        })
        .then(function (j) {
          var n = cleanNames(j);
          if (n) ls('htg.bnames.' + id, { at: Date.now(), n: n });
          return n;
        })
        .catch(function () {
          delete namesP[id];
          return kept && kept.n ? kept.n : null;
        });
    return namesP[id];
  }
  // what is kept for a version, without waiting
  function namesNow(id) {
    var kept = ls('htg.bnames.' + (API_ID[id] || id));
    return kept && kept.n ? kept.n : null;
  }
  // The names for the site's language (its default version's, or the version given), made the ones in use:
  // Promise names or null (English).
  function langNames(id) {
    var code = langCode();
    if (code === 'en') {
      if (LOC.n) useNames('', null);
      return Promise.resolve(null);
    }
    return (id ? Promise.resolve({ def: id }) : langBible(code)).then(function (x) {
      if (!x.def) return null;
      return bookNames(x.def).then(function (n) {
        if (n && langCode() === code) useNames(x.def, n, code);
        return n;
      });
    });
  }

  /* ---------- the Bible in the reader's language ---------- */
  // Whatever language the site is in (assets/translate.js, HTGLang), that language's Bible opens, with its own book
  // names (8 Dec 2026, Pastor Anthony). LANG_BIBLES, one entry per site language, is written by _build/bible_langs.js:
  // cat, the catalogue's language codes; hint, the mainstream versions' names (preferred); avoid, the wrong script
  // (Chinese); def and more, the versions picked from the catalogue when the script last reached it (empty: picked
  // here from the live catalogue by the same rules). Every version still goes through notChristian and the 66 books.
  /* LANG_BIBLES:start (written by node _build/bible_langs.js; do not edit by hand) */
  // prettier-ignore
  var LANG_BIBLES = {"en":{"cat":["eng"]},"es":{"cat":["spa"],"hint":"reina|valera","avoid":"","def":"spa_r09","more":["spa_bes","spa_v2p","spa_onbv","spa_pdt","spa_rvg","spa_vbl"]},"zh-CN":{"cat":["cmn","zho"],"hint":"union|cuv|simplified|hans","avoid":"traditional|hant","def":"cmn_cu1","more":["cmn_wppy","cmn_swcb","cmn_cbs","cmn_csbs","cmn_cuvmps","cmn_cbt","cmn_cuv","cmn_cuvmpt","cmn_csbt"]},"zh-TW":{"cat":["cmn","zho"],"hint":"union|cuv|traditional|hant","avoid":"simplified|hans","def":"cmn_cuv","more":["cmn_wppy","cmn_swcb","cmn_csbt","cmn_cuvmpt","cmn_cbt","cmn_cu1","cmn_cuvmps","cmn_cbs","cmn_csbs"]},"ko":{"cat":["kor"],"hint":"revised|krv|korean bible","avoid":"","def":"kor_old","more":[]},"vi":{"cat":["vie"],"hint":"1925|1934|cadman|traditional","avoid":"","def":"vie_1934","more":["vie_vcb"]},"tl":{"cat":["tgl","fil"],"hint":"ang biblia|1905|adb","avoid":"","def":"tgl_wp","more":["tgl_bib","tgl_ulb"]},"ar":{"cat":["arb","ara"],"hint":"van ?dy|smith","avoid":"","def":"arb_vdv","more":["ARBNAV","arb_gna"]},"he":{"cat":["heb"],"hint":"modern|delitzsch","avoid":"","def":"heb_mod","more":[]},"fr":{"cat":["fra"],"hint":"segond|lsg|ostervald|martin","avoid":"","def":"fra_lsg","more":["fra_ost","fra_jnd"]},"pt":{"cat":["por"],"hint":"almeida","avoid":"","def":"por_blj","more":["por_onbv"]},"ru":{"cat":["rus"],"hint":"synodal","avoid":"","def":"rus_syn","more":[]},"uk":{"cat":["ukr"],"hint":"ogienko|ohienko|kulish","avoid":"","def":"ukr_pan","more":["ukr_ufb","ukr_1996"]},"hi":{"cat":["hin"],"hint":"irv|revised|old version","avoid":"","def":"HINIRV","more":["hin_cvb"]},"ja":{"cat":["jpn"],"hint":"kougo|colloquial|1955","avoid":"","def":"jpn_kou","more":["jpn_bun","jpn_meb"]},"de":{"cat":["deu"],"hint":"luther|elberfeld|schlachter","avoid":"","def":"deu_l12","more":["deu_elo","deu_tkw","deu_sch","deu_elbbk"]},"ht":{"cat":["hat"],"hint":"haitian","avoid":"","def":"hat_pds","more":["hat_bsa"]},"sw":{"cat":["swh","swa"],"hint":"union|suv","avoid":"","def":"swh_bib","more":["swh_onmm","swh_ulb"]}};
  /* LANG_BIBLES:end */
  function cookieLang() {
    var m = String(document.cookie || '').match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/);
    var c = m ? decodeURIComponent(m[1]) : 'en';
    return c === 'iw' ? 'he' : c; // the cookie holds Google's code for Hebrew (assets/translate.js)
  }
  // the language a host page passes to the Bible it frames (kids/bible-pop.js: heartturnkids.org's own cookie)
  function paramLang() {
    try {
      return (new URLSearchParams(location.search).get('lang') || '').replace(/^iw$/, 'he');
    } catch (e) {
      return '';
    }
  }
  // the site's language, if it has a Bible here; 'en' otherwise
  function langCode() {
    var c = 'en';
    try {
      c = paramLang() || (window.HTGLang && HTGLang.current ? HTGLang.current() : cookieLang());
    } catch (e) {
      c = 'en';
    }
    return LANG_BIBLES[c] ? c : 'en';
  }
  function isPd(t) {
    return !!(t && t.license && (t.license.publicDomain === true || t.license.isPublicDomain === true));
  }
  function txt(t) {
    return [t.id, t.name, t.englishName, t.shortName].join(' ');
  }
  function compact(t) {
    var name = String(t.englishName || t.name || t.id)
        .replace(/\s+/g, ' ')
        .trim(),
      local = String(t.name || '')
        .replace(/\s+/g, ' ')
        .trim();
    return {
      id: t.id,
      short: String(t.shortName || t.id).slice(0, 14),
      name: name,
      local: local !== name ? local : '',
      lang: t.language || '',
      dir: t.textDirection === 'rtl' ? 'rtl' : 'ltr',
      books: t.numberOfBooks || 0,
      pd: isPd(t),
    };
  }
  // A language's versions from the catalogue, best first: the whole Bible (66 books), then the right script, then
  // public domain, then a mainstream name; def is the first when it is the whole Bible ('' when there is none).
  function rankLang(code, translations) {
    var L = LANG_BIBLES[code];
    if (!L) return { def: '', list: [] };
    var hint = L.hint ? new RegExp(L.hint, 'i') : null,
      avoid = L.avoid ? new RegExp(L.avoid, 'i') : null;
    var list = (translations || [])
      .filter(function (t) {
        return (
          t &&
          t.id &&
          L.cat.indexOf(t.language) >= 0 &&
          !hasAdded(t) &&
          !notChristian(t) &&
          !REMOVED[t.id] &&
          !notChristianId(t.id)
        );
      })
      .map(function (t) {
        var whole = (t.numberOfBooks || 0) === 66,
          s =
            (whole ? 32 : 0) +
            (avoid && avoid.test(txt(t)) ? 0 : 16) +
            (isPd(t) ? 8 : 0) +
            (hint && hint.test(txt(t)) ? 4 : 0);
        return { t: t, s: s, ch: t.totalNumberOfChapters || 0 };
      })
      .sort(function (a, b) {
        return b.s - a.s || b.ch - a.ch || (a.t.id < b.t.id ? -1 : a.t.id > b.t.id ? 1 : 0);
      });
    var out = list.map(function (x) {
      return compact(x.t);
    });
    // the version pinned for the language (checked against the real catalogue) comes first while the catalogue has it
    var pin = L.def
      ? out.filter(function (v) {
          return v.id === L.def && v.books === 66;
        })[0]
      : null;
    if (pin)
      out = [pin].concat(
        out.filter(function (v) {
          return v !== pin;
        })
      );
    return { def: out.length && out[0].books === 66 ? out[0].id : '', list: out };
  }
  var LKEY = 'htg.bibles.lang1',
    lmem = null,
    lP = null;
  function lstored() {
    if (lmem) return lmem;
    try {
      var j = JSON.parse(localStorage.getItem(LKEY) || 'null');
      if (j && j.by) lmem = j;
    } catch (e) {
      /* none saved */
    }
    return lmem;
  }
  // every site language's versions from one catalogue (the Bible app hands its own over, so it's fetched once)
  function langFromCatalog(j) {
    var all = (j && j.translations) || [],
      by = {};
    if (!all.length) return null;
    Object.keys(LANG_BIBLES).forEach(function (c) {
      if (c !== 'en') by[c] = rankLang(c, all);
    });
    lmem = { at: Date.now(), by: by };
    try {
      localStorage.setItem(LKEY, JSON.stringify(lmem));
    } catch (e) {
      /* this visit only */
    }
    return lmem;
  }
  // what is known now, without waiting: the list kept on this device, else the versions pinned by the script
  function langNow(code) {
    code = code || langCode();
    if (code === 'en' || !LANG_BIBLES[code]) return { def: '', list: [] };
    var s = lstored(),
      x = s && s.by && s.by[code];
    if (x)
      return {
        def: x.def && !gone(x.def) ? x.def : '',
        list: x.list.filter(function (v) {
          return !gone(v.id) && !notChristian(v);
        }),
      };
    var L = LANG_BIBLES[code];
    return {
      def: L.def && !gone(L.def) ? L.def : '',
      list: [],
    };
  }
  // a language's default version and its other versions: Promise { def, list }
  function langBible(code) {
    code = code || langCode();
    if (code === 'en') return Promise.resolve({ def: '', list: [] });
    var s = lstored();
    if (s && Date.now() - s.at < 7 * 864e5) return Promise.resolve(langNow(code));
    if (!lP)
      lP = fetch(API + '/available_translations.json')
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.json();
        })
        .then(langFromCatalog)
        .catch(function () {
          lP = null;
        });
    return lP.then(function () {
      return langNow(code);
    });
  }
  window.HTGBible = {
    BOOKS: BOOKS,
    parse: parse,
    chapter: chapter,
    passage: passage,
    versions: versions,
    info: info,
    next: next,
    prev: prev,
    bookName: bookName,
    apiId: function (tr) {
      if (gone(tr)) tr = 'KJV';
      return tr === 'ESV' ? null : API_ID[tr] || tr; // the ESV isn't offered
    },
    removed: gone,
    // true for a version, commentary or other source from a group outside historic Christian faith (see NOT_CHRISTIAN)
    notChristian: notChristian,
    // the reader's language (see LANG_BIBLES)
    LANG_BIBLES: LANG_BIBLES,
    langCode: langCode,
    langNow: langNow,
    langBible: langBible,
    langFromCatalog: langFromCatalog,
    _rankLang: rankLang,
    _cleanNames: cleanNames,
    bookNames: bookNames,
    namesNow: namesNow,
    useNames: useNames,
    langNames: langNames,
    localName: localName,
    localBook: function (x) {
      var b = localBook(x);
      return b ? b.code : '';
    },
    namesId: function () {
      return LOC.id;
    },
    _flatten: flatten,
    _fromApi: fromApi,
    _fromCatalog: fromCatalog,
  };
  // a page in the reader's language starts with the book names kept from last time
  (function () {
    var code = langCode(),
      cur = code === 'en' ? null : ls('htg.bnames.cur');
    if (cur && cur.lang === code && cur.n && !gone(cur.id)) useNames(cur.id, cur.n, code);
  })();
})();
