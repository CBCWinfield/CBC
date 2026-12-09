/* Heart Turn Global: words that don't belong in a study's name or on a church family's wall (profanity, slurs and
   sexual slang). One file, two copies that must stay the same: bible/clean.js (the app: window.HTGClean) and
   accounts/clean.js (the server: require('./clean')); tests/community.js checks they match.
   Whole words only, after undoing the usual disguises: case, accents, leetspeak (sh1t, $hit, @ss), letters
   repeated (fuuuck), and letters spaced or dotted apart (f u c k, f.u.c.k). Words the Bible itself uses, as the
   KJV does, are left alone: ass (a donkey), hell, damnation, damned, bastard (Deut 23:2), whore, harlot, piss
   (2 Kings 18:27), cock (the rooster), Shittim (the wood), Dick and Fanny (names), and plain words like sex,
   sexual, rape and pornography (a study on healing or freedom may need them). */
(function (root) {
  'use strict';
  // stem: the ways it may end. Each letter may be repeated (f+u+c+k+), so 'boobs' never matches 'bobs'.
  var WORDS = {
    fuck: ['', 's', 'ed', 'er', 'ers', 'ing', 'in', 'face', 'head', 'wit', 'tard', 'off', 'up', 'boy', 'buddy'],
    fuk: ['', 's', 'ed', 'er', 'ing', 'in'],
    fck: ['', 's', 'ed', 'er', 'ing', 'in'],
    fcuk: ['', 's', 'ed', 'er', 'ing'],
    phuck: ['', 's', 'ed', 'er', 'ing'],
    fuq: [''],
    motherfuck: ['er', 'ers', 'ing', 'in', 'a', 'as'],
    shit: ['', 's', 'ty', 'tier', 'ting', 'ted', 'head', 'heads', 'hole', 'faced', 'show', 'load', 'bag'],
    bullshit: ['', 's', 'ting'],
    horseshit: [''],
    cunt: ['', 's', 'y'],
    twat: ['', 's'],
    wank: ['', 's', 'er', 'ers', 'ing', 'ed'],
    cocksuck: ['er', 'ers', 'ing'],
    asshole: ['', 's'],
    arsehole: ['', 's'],
    dickhead: ['', 's'],
    bitch: ['', 'es', 'y', 'ing', 'ed'],
    slut: ['', 's', 'ty'],
    goddamn: ['', 'ed', 'it'],
    goddam: [''],
    nigger: ['', 's'],
    nigga: ['', 's', 'z'],
    faggot: ['', 's'],
    fag: ['', 's'],
    retard: ['', 's', 'ed'],
    kike: ['', 's'],
    spic: ['', 's'],
    wetback: ['', 's'],
    tranny: [''],
    trannies: [''],
    dyke: ['', 's'],
    gook: ['', 's'],
    beaner: ['', 's'],
    raghead: ['', 's'],
    porn: ['', 'o', 'os', 'y', 'hub'],
    pussy: [''],
    pussies: [''],
    dildo: ['', 's'],
    blowjob: ['', 's'],
    handjob: ['', 's'],
    rimjob: ['', 's'],
    jizz: [''],
    boob: ['s', 'ies'],
    tit: ['s', 'ties', 'ty'],
    milf: ['', 's'],
    horny: [''],
    orgasm: ['', 's', 'ic'],
    gangbang: ['', 's'],
    hentai: [''],
    xxx: [''],
    cum: ['shot', 'slut'],
  };
  var LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '|': 'l' };
  function rx(stem, ends) {
    var p = function (w) {
      return w.replace(/./g, function (c) {
        return c + '+';
      });
    };
    return '(?:' + p(stem) + '(?:' + ends.map(p).join('|') + '))';
  }
  var RE = new RegExp(
    '^(?:' +
      Object.keys(WORDS)
        .map(function (k) {
          return rx(k, WORDS[k]);
        })
        .join('|') +
      ')$'
  );
  function bad(tok) {
    return !!tok && RE.test(tok);
  }
  // The text as words: lower case, accents off, leetspeak read as letters; with '1' and '|' also tried as 'l'.
  function variants(s) {
    var t = String(s == null ? '' : s)
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase();
    var a = t.replace(/[0134578@$!|9]/g, function (c) {
        return LEET[c];
      }),
      b = t.replace(/[1|]/g, 'l').replace(/[034578@$!9]/g, function (c) {
        return LEET[c];
      });
    return a === b ? [a] : [a, b];
  }
  function rough(s) {
    return variants(s).some(function (t) {
      var toks = t.split(/[^a-z]+/).filter(Boolean);
      if (toks.some(bad)) return true;
      // letters spaced or dotted apart: runs of one-letter words read together ("f u c k", "s.h.i.t")
      var run = '';
      for (var i = 0; i <= toks.length; i++) {
        var w = toks[i];
        if (w && w.length === 1) run += w;
        else {
          if (run.length >= 3 && bad(run)) return true;
          run = '';
        }
      }
      return false;
    });
  }
  var api = {
    rough: rough,
    message: 'Let’s keep study names clean and kind. Try another wording.',
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HTGClean = api;
})(typeof window !== 'undefined' ? window : this);
