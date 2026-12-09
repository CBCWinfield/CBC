/* The Interactive Bible (/interactive-bible/, in the menu): one person's journey at a time, like a flight
   tracker. Step by step (the default) shows the stop you're on and the one you just left, joined by a bright line, with
   the way before as a faint dotted line; "Show all stops" draws the whole journey. Back and Next on the map move one
   stop; "Play" walks it. Each stop's card says what happened there, where to read it, who wrote that book and to whom,
   and under "More about this stop": when, the time of year (Hebrew month and ours), the province or kingdom then, who
   ruled, and where it is today. "Read this story" opens it in the Bible pop-up (/kids/bible-pop.js, data-look="pop");
   coming from the Bible app's About map (?back=KJV/ACT/16) adds "Back to the Bible app". One menu picks whose journey to follow:
   the timeline, the main people, everyone else (more: true), then the angels. A first-time visitor sees one line of welcome
   that fades away. The journeys are bible/journeys.js; the book facts bible/book-info.js. The address keeps the
   place: /interactive-bible/#paul-12 is Paul's 12th stop. Leaflet and OpenStreetMap's tiles; with no map, the stops are
   still listed. */
(function () {
  'use strict';
  var J = window.HTG_JOURNEYS || {},
    INFO = window.HTG_BOOK_INFO || {},
    L = window.L,
    $ = function (s) {
      return document.querySelector(s);
    };
  var NAMES = {
    GEN: 'Genesis',
    EXO: 'Exodus',
    LEV: 'Leviticus',
    NUM: 'Numbers',
    DEU: 'Deuteronomy',
    JOS: 'Joshua',
    RUT: 'Ruth',
    '1SA': '1 Samuel',
    '2SA': '2 Samuel',
    '1KI': '1 Kings',
    '2KI': '2 Kings',
    EZR: 'Ezra',
    NEH: 'Nehemiah',
    JON: 'Jonah',
    ZEC: 'Zechariah',
    JUD: 'Jude',
    JOB: 'Job',
    HEB: 'Hebrews',
    ISA: 'Isaiah',
    ROM: 'Romans',
    '1CO': '1 Corinthians',
    '2CO': '2 Corinthians',
    '1TH': '1 Thessalonians',
    '1TI': '1 Timothy',
    JDG: 'Judges',
    JER: 'Jeremiah',
    EZK: 'Ezekiel',
    GAL: 'Galatians',
    COL: 'Colossians',
    '2TI': '2 Timothy',
    TIT: 'Titus',
    '1PE': '1 Peter',
    '2JN': '2 John',
    '3JN': '3 John',
    PSA: 'Psalm',
    EST: 'Esther',
    DAN: 'Daniel',
    REV: 'Revelation',
    MAT: 'Matthew',
    MRK: 'Mark',
    LUK: 'Luke',
    JHN: 'John',
    ACT: 'Acts',
  };
  var BACK = (function () {
    var m = /[?&]back=([^&#]+)/.exec(location.search),
      v = m && decodeURIComponent(m[1]);
    return v && /^[\w-]{2,20}\/[1-3A-Z]{3}\/\d{1,3}$/.test(v) ? v : '';
  })();
  var MAIN = [
    'adam',
    'noah',
    'abraham',
    'jacob',
    'joseph',
    'moses',
    'david',
    'elijah',
    'jesus',
    'peter',
    'paul',
    'john',
  ];
  // the Twelve in the order of Matthew 10:2-4, and Matthias, chosen to take Judas's place (Acts 1:26): together in the
  // picker (1 Dec 2026, Pastor Anthony: "are we missing some disciples")
  var TWELVE = [
    'peter',
    'andrew',
    'james',
    'john',
    'philipa',
    'nathanael',
    'thomas',
    'matthew',
    'jamesa',
    'thaddaeus',
    'simonz',
    'judas',
    'matthias',
  ];
  var MORE = [
    'seth',
    'enoch',
    'isaac',
    'lot',
    'joshua',
    'ruth',
    'samson',
    'samuel',
    'solomon',
    'elisha',
    'jonah',
    'jeremiah',
    'ezekiel',
    'daniel',
    'esther',
    'exile',
    'isaiah',
    'mary',
    'johnb',
    'andrew',
    'james',
    'philipa',
    'nathanael',
    'matthew',
    'thomas',
    'judas',
    'magdalene',
    'jamesb',
    'jude',
    'stephen',
    'philip',
    'silas',
    'priscilla',
    'jamesa',
    'thaddaeus',
    'simonz',
    'matthias',
    'gabriel',
    'michael',
    'satan',
    'barnabas',
    'mark',
    'luke',
    'timothy',
  ];
  Object.keys(J).forEach(function (id) {
    if (MAIN.indexOf(id) < 0 && MORE.indexOf(id) < 0 && !J[id].timeline && !J[id].future && id !== 'christophany')
      MORE.push(id);
  });
  var FUTURE = ['antichrist', 'falseprophet', 'dragon', 'gog', 'witnesses'];
  var WIDE = window.matchMedia('(min-width: 900px)');
  // heartturnkids.org/bible-map/ uses this same map (.jm-kids): a little walker goes from stop to stop
  var KIDS = !!document.querySelector('.jm-kids');
  var walker = null;
  function walk(from, to) {
    if (!KIDS || !map) return;
    if (walker) map.removeLayer(walker);
    walker = L.marker(from, {
      icon: L.divIcon({
        className: '',
        html: '<span class="jm-walk" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30"><circle cx="13" cy="4" r="2.4" fill="#5b3fc4"/><path d="M12 7.5l-3 5 3 1.5-1 6M12 7.5l3 4 3 1M12.5 13l3.5 3 1 4.5M9 12.5l-3 1.5" fill="none" stroke="#5b3fc4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>',
        iconSize: [30, 30],
        iconAnchor: [15, 28],
      }),
      interactive: false,
      zIndexOffset: 3000,
    }).addTo(map);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return walker.setLatLng(to);
    var t0 = null,
      D = 1600;
    (function step(t) {
      if (!walker) return;
      t0 = t0 || t;
      var k = Math.min(1, (t - t0) / D);
      walker.setLatLng([from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]);
      if (k < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  var who = 'jesus',
    at = 0,
    map = null,
    layer = null,
    timer = null,
    ALL = false,
    moreOpen = false;
  try {
    moreOpen = localStorage.getItem('htg.mapmore') === '1';
  } catch (e) {
    /* private mode */
  }
  // each person has a colour of their own (Jesus red); some share, there are only so many colours
  var COLOR = {
    jesus: '#d62828',
    adam: '#8a6d3b',
    noah: '#1d8fe0',
    isaac: '#8f5bd6',
    lot: '#6d597a',
    solomon: '#d4a017',
    esther: '#c2185b',
    mary: '#3a6ea5',
    timothy: '#4895ef',
    philipa: '#2a9d8f',
    nathanael: '#8338ec',
    judas: '#555b6e',
    jamesb: '#9c6644',
    jude: '#b08968',
    magdalene: '#c9184a',
    stephen: '#e63946',
    silas: '#118ab2',
    priscilla: '#ff7b00',
    isaiah: '#3d5a80',
    seth: '#7b2cbf',
    enoch: '#5a189a',
    jamesa: '#7f5539',
    thaddaeus: '#606c38',
    simonz: '#bc4749',
    matthias: '#386641',
    satan: '#3d0c02',
    antichrist: '#4a0d0d',
    falseprophet: '#5c4d7d',
    dragon: '#7a0a0a',
    gog: '#6b4226',
    witnesses: '#2d6a4f',
    gabriel: '#e0a800',
    michael: '#1b4965',
    paul: '#1d6fd8',
    peter: '#0f9d8a',
    moses: '#e07a1d',
    abraham: '#7a4fd6',
    david: '#c9a227',
    elijah: '#b5179e',
    john: '#2b9348',
    jacob: '#8d5a3b',
    joseph: '#f4a261',
    joshua: '#3a86ff',
    ruth: '#e75480',
    samson: '#6b4f3a',
    samuel: '#5e60ce',
    elisha: '#9d4edd',
    jonah: '#0096c7',
    jeremiah: '#5c677d',
    ezekiel: '#4361ee',
    daniel: '#e76f51',
    exile: '#2a9d8f',
    johnb: '#a0522d',
    andrew: '#00a6a6',
    james: '#ef476f',
    matthew: '#588157',
    thomas: '#6a4c93',
    philip: '#1b998b',
    barnabas: '#bc6c25',
    mark: '#457b9d',
    luke: '#d4a017',
  };
  function legC(p, st) {
    var id = Object.keys(J).filter(function (k) {
      return J[k] === p;
    })[0];
    return (!p.timeline && COLOR[id]) || (p.legs[st.g] || p.legs[0]).c;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function refs(st) {
    return (Array.isArray(st.r) ? st.r : [st.r])
      .map(function (r) {
        var m = /^([1-3A-Z]{3}) (\d+):(\d+)$/.exec(r);
        return m && { b: m[1], c: +m[2], v: +m[3] };
      })
      .filter(Boolean);
  }
  function label(r) {
    return (NAMES[r.b] || r.b) + ' ' + r.c + ':' + r.v;
  }
  // ---------- choosing a person ----------
  function whoBar() {
    // one picker for everyone: the timeline, the main people in story order, everyone else, and the angels
    var SPIRIT = ['gabriel', 'michael', 'satan'];
    var opt = function (id) {
      return '<option value="' + id + '"' + (id === who ? ' selected' : '') + '>' + esc(J[id].name) + '</option>';
    };
    var has = function (id) {
      return J[id];
    };
    var sel = $('#jmPerson');
    // Jesus first, and the one shown unless a link asks for someone else
    sel.innerHTML =
      (J.jesus ? opt('jesus') : '') +
      // His Old Testament appearances, a journey of their own right under His life
      (J.christophany ? opt('christophany') : '') +
      (J.timeline
        ? '<optgroup label="The whole story">' +
          opt('timeline').replace('>Timeline<', '>Timeline: from Creation<') +
          '</optgroup>'
        : '') +
      '<optgroup label="Main people">' +
      MAIN.filter(has)
        .filter(function (id) {
          return id !== 'jesus' && TWELVE.indexOf(id) < 0;
        })
        .map(opt)
        .join('') +
      '</optgroup><optgroup label="The Twelve, and Matthias">' +
      TWELVE.filter(has).map(opt).join('') +
      '</optgroup><optgroup label="More people">' +
      MORE.filter(has)
        .filter(function (id) {
          return SPIRIT.indexOf(id) < 0 && TWELVE.indexOf(id) < 0;
        })
        .map(opt)
        .join('') +
      '</optgroup><optgroup label="Angels and the adversary">' +
      SPIRIT.filter(has).map(opt).join('') +
      '</optgroup>' +
      // the prophecies still to come, in a section of their own at the bottom
      (!KIDS && FUTURE.filter(has).length
        ? '<optgroup label="Prophecy: still to come">' + FUTURE.filter(has).map(opt).join('') + '</optgroup>'
        : '');
    sel.value = who;
    var lab = sel.closest('.jm-person');
    lab && lab.style.setProperty('--pc', (!J[who].timeline && COLOR[who]) || '#c9a227');
  }

  // ---------- the map underneath: modern (the default) or ancient ----------
  // Modern opens first (8 Dec 2026, Pastor Anthony: "automatically open it in modern map for their language"), and a tap
  // on Ancient switches, remembered for next time (htg.mapbase). Ancient: the Digital Atlas of the Roman Empire (Roman
  // roads, provinces and ancient names; CC BY 4.0) over a plain land-and-sea map with no modern borders or names.
  // Modern: OpenFreeMap's Liberty style (free, no key, no limits; OpenStreetMap data), its labels rewritten to each
  // place's name in the viewer's language (OSM's name:<lang>, which most countries, seas and cities have in all the
  // site's languages), else English, else the local name. The language is the one picked on the site (googtrans
  // cookie), else the browser's. Both plain maps are drawn by MapLibre; where it can't run (no WebGL), Esri's World
  // Street Map tiles stand in (labels in English or the local language: raster tiles can't change language).
  var BASE_DEFAULT = 'modern';
  var OSM = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
  var BASE = BASE_DEFAULT,
    baseLayers = [];
  try {
    BASE = /^(ancient|modern|google)$/.test(localStorage.getItem('htg.mapbase'))
      ? localStorage.getItem('htg.mapbase')
      : BASE_DEFAULT;
  } catch (e) {
    /* private mode */
  }
  function viewerLang() {
    var m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/),
      l = (m ? decodeURIComponent(m[1]) : navigator.language || 'en').toLowerCase().replace(/^iw$/, 'he'); // (Google's code for Hebrew)
    // OpenStreetMap keeps Chinese as name:zh (simplified) and name:zh-Hant (traditional)
    if (/^zh-(tw|hk|hant)/.test(l)) return 'zh-Hant';
    return l.split('-')[0] || 'en';
  }
  // outside files are pinned to the exact copy we tested (Subresource Integrity): a changed file is refused, not run
  function addScript(src, sri) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = src;
      if (sri) {
        s.integrity = sri;
        s.crossOrigin = 'anonymous';
      }
      s.onload = ok;
      s.onerror = no;
      document.head.appendChild(s);
    });
  }
  var GL = null;
  function maplibre() {
    if (GL) return GL;
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css';
    css.integrity = 'sha384-MinO0mNliZ3vwppuPOUnGa+iq619pfMhLVUXfC4LHwSCvF9H+6P/KO4Q7qBOYV5V';
    css.crossOrigin = 'anonymous';
    document.head.appendChild(css);
    GL = addScript(
      'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js',
      'sha384-SYKAG6cglRMN0RVvhNeBY0r3FYKNOJtznwA0v7B5Vp9tr31xAHsZC0DqkQ/pZDmj'
    )
      .then(function () {
        return addScript(
          'https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.0.22/leaflet-maplibre-gl.js',
          'sha384-4CB9Vtol9LN6lGgBCvmPLbUEZwilrqIvPieSRurgAXAB7FVJaLS9n8WyAIA5wjQ+'
        );
      })
      .then(function () {
        if (!L.maplibreGL || !window.maplibregl) throw new Error('no maplibre');
        // Arabic and Hebrew names (the labels in those languages, and the local names in Israel and the Arab lands)
        // need MapLibre's right-to-left plugin to join and order their letters; it loads only when such a name shows.
        // (Its worker loads it, so it can't carry an integrity hash: the version is pinned instead.)
        try {
          if (maplibregl.getRTLTextPluginStatus && maplibregl.getRTLTextPluginStatus() === 'unavailable')
            Promise.resolve(
              maplibregl.setRTLTextPlugin(
                'https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.min.js',
                true
              )
            ).catch(function () {});
        } catch (e) {
          /* the names show unjoined; the map still works */
        }
        var c = document.createElement('canvas');
        if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('no webgl');
      });
    return GL;
  }
  function vector(style, fix) {
    var lay = L.maplibreGL({
      style: style,
      attribution:
        '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">&copy; OpenMapTiles</a> Data from ' +
        OSM,
    });
    lay.on('add', function () {
      var g = lay.getMaplibreMap && lay.getMaplibreMap();
      if (!g) return;
      var go = function () {
        try {
          fix(g);
        } catch (e) {
          /* a style without that layer */
        }
      };
      if (g.isStyleLoaded()) go();
      g.on('style.load', go);
    });
    return lay;
  }
  // the two plain maps' styles, and what each needs once loaded (the 2D map and the 3D view share them)
  var STYLE = {
    modern: 'https://tiles.openfreemap.org/styles/liberty',
    ancient: 'https://tiles.openfreemap.org/styles/positron',
  };
  // modern: every name in the viewer's language, else English, else the local name
  function fixModern(g, lang) {
    g.getStyle().layers.forEach(function (ly) {
      if (ly.type === 'symbol' && ly.layout && ly.layout['text-field'])
        g.setLayoutProperty(
          ly.id,
          'text-field',
          ['coalesce', ['get', 'name:' + lang]].concat(lang === 'zh-Hant' ? [['get', 'name:zh']] : [], [
            ['get', 'name:en'],
            ['get', 'name_en'],
            ['get', 'name:latin'],
            ['get', 'name'],
          ])
        );
    });
  }
  // ancient: land and sea only, no modern names, roads, borders or buildings
  function fixAncient(g) {
    g.getStyle().layers.forEach(function (ly) {
      if (ly.type === 'symbol' || /boundary|road|highway|transport|building|aeroway|rail/.test(ly.id))
        g.setLayoutProperty(ly.id, 'visibility', 'none');
    });
  }
  // Creation starts on today's map, so you know where you are; from Day 4 the map you use takes over (unless you've
  // pressed Ancient/Modern yourself, now or before: then your choice stays)
  var PREV = '',
    PICK = BASE,
    picked = false;
  // a map style picked before (htg.mapbase) is the reader's choice: it holds from the first stop on
  try {
    picked = /^(ancient|modern|google)$/.test(localStorage.getItem('htg.mapbase'));
  } catch (e) {
    /* private mode */
  }
  function day4() {
    var st = (J.timeline && J.timeline.stops) || [];
    for (var i = 0; i < st.length; i++) if (/^Day 4/.test(st[i].n)) return i;
    return -1;
  }
  function wantBase(id, i) {
    return !picked && J[id] && J[id].timeline && i < day4() ? 'modern' : PICK;
  }
  function setBase(kind, auto) {
    if (!auto) {
      PICK = kind;
      picked = true;
      try {
        localStorage.setItem('htg.mapbase', kind);
      } catch (e) {
        /* private mode */
      }
    }
    if (kind === 'google' && !LIVE_OK) kind = BASE_DEFAULT;
    var was = BASE;
    if (kind === 'google' && was !== 'google') PREV = was;
    BASE = kind;
    document.querySelectorAll('[data-base]').forEach(function (b) {
      var on = b.getAttribute('data-base') === kind;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    document.documentElement.classList.toggle('jm-ancient', kind === 'ancient');
    gOn(kind === 'google');
    d3Base(kind, was);
    if (kind === 'google') return;
    if (auto && was && was !== kind) flash(kind);
    baseLayers.forEach(function (l) {
      map.removeLayer(l);
    });
    baseLayers = [];
    var lang = viewerLang();
    maplibre()
      .then(function () {
        if (BASE !== kind) return;
        if (kind === 'modern') {
          baseLayers.push(
            vector(STYLE.modern, function (g) {
              fixModern(g, lang);
            }).addTo(map)
          );
        } else {
          // land and sea only: no modern names, roads or borders
          baseLayers.push(vector(STYLE.ancient, fixAncient).addTo(map));
        }
        ancientTop(kind);
      })
      .catch(function () {
        if (BASE !== kind) return;
        if (kind === 'modern')
          baseLayers.push(
            L.tileLayer(
              'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
              { maxZoom: 12, attribution: 'Tiles &copy; Esri, HERE, Garmin, ' + OSM }
            ).addTo(map)
          );
        ancientTop(kind);
      });
  }
  // the map changing by itself: a short fade and one line saying what you're now looking at
  var flashT = 0;
  function flash(kind) {
    var root = document.documentElement,
      n = $('#jmFlash');
    root.classList.remove('jm-flash');
    void root.offsetWidth;
    root.classList.add('jm-flash');
    if (!n) return;
    n.textContent =
      kind === 'ancient'
        ? 'Now the old map: land and sea as the Bible’s first readers knew them, without today’s borders or names.'
        : 'Today’s map, so you can see where this is.';
    n.hidden = false;
    clearTimeout(flashT);
    flashT = setTimeout(function () {
      n.hidden = true;
      root.classList.remove('jm-flash');
    }, 5000);
  }
  var dare = null;
  function ancientTop(kind) {
    eraNow = 'unset';
    if (kind !== 'ancient') {
      dare = null;
      return eraMap();
    }
    baseLayers.push(
      (dare = L.tileLayer('https://dh.gu.se/tiles/imperium/{z}/{x}/{y}.png', {
        minNativeZoom: 4,
        maxNativeZoom: 11,
        maxZoom: 12,
        zIndex: 5,
        // while the camera sweeps in, the tiles already there grow with it, and the sharper ones fade in when it
        // arrives (27 Nov 2026: loading every level on the way made the map flash)
        updateWhenZooming: false,
        keepBuffer: 6,
        attribution:
          '<a href="https://imperium.ahlfeldt.se/" target="_blank" rel="noopener">Digital Atlas of the Roman Empire</a> (CC BY 4.0)',
      }).addTo(map))
    );
    eraMap();
  }

  // ---------- a map for the time: the ancient map shows the peoples and kingdoms of that age ----------
  // (Roman roads and provinces only from Pompey's conquest of Judea, 63 BC; before that, the land with the names the
  // Bible and history give for that time; before Babel, no names at all)
  var ERAS = [
    { to: -2418, n: 'The world before the nations', l: [] },
    {
      to: -1900,
      n: 'The nations of Genesis 10',
      // after Babel (Genesis 10-11): where Noah's grandsons' peoples settled, as later Scripture and the ancient
      // records place them (j: Japheth, h: Ham, s: Shem); a few are uncertain and placed where most scholars put them
      key: true,
      l: [
        ['Shinar (Babel)', 32.54, 44.42, 'h'],
        ['Erech', 31.32, 45.64, 'h'],
        ['Accad', 33.1, 44.1, 'h'],
        ['Nineveh', 36.36, 43.15, 's'],
        ['Asshur (Assyria)', 35.46, 43.26, 's'],
        ['Elam', 32.2, 48.6, 's'],
        ['Arphaxad', 37.3, 44.1, 's'],
        ['Lud (Lydia)', 38.7, 28.4, 's'],
        ['Aram (Syria)', 34.0, 37.4, 's'],
        ['Mash', 37.4, 40.6, 's'],
        ['Uz', 30.2, 37.4, 's'],
        ['Hazarmaveth', 15.9, 48.8, 's'],
        ['Uzal', 15.35, 44.2, 's'],
        ['Ophir', 20.5, 41.0, 's'],
        ['Cush (Nubia)', 19.0, 32.8, 'h'],
        ['Seba', 16.9, 33.9, 'h'],
        ['Havilah', 24.5, 44.0, 'h'],
        ['Raamah', 17.6, 44.6, 'h'],
        ['Sheba', 15.4, 46.2, 'h'],
        ['Dedan', 26.6, 37.9, 'h'],
        ['Sabtah', 14.6, 49.6, 'h'],
        ['Mizraim (Egypt)', 26.8, 30.8, 'h'],
        ['Canaan', 31.6, 35.05, 'h'],
        ['Pathrusim (Upper Egypt)', 25.0, 32.8, 'h'],
        ['Naphtuhim (the Delta)', 30.9, 30.6, 'h'],
        ['Lehabim (Libyans)', 30.9, 25.2, 'h'],
        ['Put (Libya)', 32.2, 15.0, 'h'],
        ['Caphtorim (Crete)', 35.2, 24.9, 'h'],
        ['Casluhim, the Philistines', 31.25, 33.3, 'h'],
        ['Sidon', 33.56, 35.37, 'h'],
        ['Heth (the Hittites)', 39.6, 34.4, 'h'],
        ['Jebusite', 31.78, 35.23, 'h'],
        ['Amorite', 32.4, 36.4, 'h'],
        ['Arvadite', 34.86, 35.86, 'h'],
        ['Hamathite', 35.13, 36.75, 'h'],
        ['Gomer', 39.0, 35.3, 'j'],
        ['Ashkenaz', 40.3, 45.6, 'j'],
        ['Riphath', 41.5, 33.4, 'j'],
        ['Togarmah', 38.7, 38.6, 'j'],
        ['Magog', 44.8, 41.0, 'j'],
        ['Madai (Media)', 35.2, 48.3, 'j'],
        ['Javan (Ionia)', 38.4, 27.0, 'j'],
        ['Elishah', 37.6, 22.4, 'j'],
        ['Tarshish', 37.2, -6.5, 'j'],
        ['Kittim (Cyprus)', 35.05, 33.4, 'j'],
        ['Rodanim (Rhodes)', 36.2, 28.0, 'j'],
        ['Tubal', 38.2, 36.4, 'j'],
        ['Meshech', 39.6, 31.8, 'j'],
        ['Tiras (Thrace)', 41.6, 26.4, 'j'],
        ['Ararat', 39.7, 44.3, ''],
      ],
    },
    {
      to: -1400,
      n: 'The world of the patriarchs and Egypt',
      l: [
        ['Egypt', 26.8, 30.8],
        ['Goshen', 30.75, 31.7],
        ['Canaan', 31.9, 34.9],
        ['Midian', 28.2, 35.6],
        ['Edom', 30.6, 35.6],
        ['Moab', 31.4, 35.85],
        ['Ammon', 31.95, 36.05],
        ['Amalek', 30.6, 34.4],
        ['Sinai', 29.4, 33.9],
        ['Hatti (the Hittites)', 39.6, 34.4],
        ['Mitanni', 36.6, 40.6],
        ['Babylon', 32.54, 44.42],
        ['Haran', 36.87, 39.03],
      ],
    },
    {
      to: -931,
      n: 'The judges and the kingdom of Israel',
      l: [
        ['Israel', 32.1, 35.25],
        ['Philistia', 31.6, 34.55],
        ['Phoenicia (Tyre, Sidon)', 33.5, 35.35],
        ['Moab', 31.4, 35.85],
        ['Ammon', 31.95, 36.05],
        ['Edom', 30.6, 35.6],
        ['Aram', 33.6, 36.6],
        ['Egypt', 26.8, 30.8],
        ['Assyria', 36.1, 43.2],
        ['Midian', 28.2, 35.6],
      ],
    },
    {
      to: -722,
      n: 'Israel and Judah, two kingdoms',
      l: [
        ['Israel', 32.45, 35.3],
        ['Judah', 31.5, 35.05],
        ['Aram (Damascus)', 33.55, 36.5],
        ['Philistia', 31.6, 34.55],
        ['Phoenicia', 33.5, 35.35],
        ['Moab', 31.4, 35.85],
        ['Ammon', 31.95, 36.05],
        ['Edom', 30.6, 35.6],
        ['Assyria', 36.1, 43.2],
        ['Egypt', 26.8, 30.8],
      ],
    },
    {
      to: -539,
      n: 'Assyria and Babylon',
      l: [
        ['Judah', 31.5, 35.05],
        ['Assyria', 36.1, 43.2],
        ['Babylonia', 32.5, 44.6],
        ['Egypt', 26.8, 30.8],
        ['Media', 35.2, 48.3],
        ['Elam', 32.2, 48.6],
        ['Edom', 30.6, 35.6],
        ['Moab', 31.4, 35.85],
        ['Ammon', 31.95, 36.05],
        ['Lydia', 38.7, 28.4],
      ],
    },
    {
      to: -332,
      n: 'The Persian Empire',
      l: [
        ['Persia', 29.9, 52.9],
        ['Media', 35.2, 48.3],
        ['Susa', 32.19, 48.4],
        ['Babylon', 32.54, 44.6],
        ['Yehud (Judah)', 31.6, 35.05],
        ['Samaria', 32.3, 35.25],
        ['Egypt', 26.8, 30.8],
        ['Ionia', 38.4, 27.4],
        ['Greece', 38.6, 22.4],
      ],
    },
    {
      to: -64,
      n: 'The Greek kingdoms',
      l: [
        ['Seleucid kingdom', 35.2, 40.5],
        ['Ptolemaic Egypt', 26.8, 30.8],
        ['Judea', 31.6, 35.05],
        ['Macedonia', 40.8, 22.4],
        ['Greece', 38.3, 22.4],
      ],
    },
  ];
  // before anything was made: no land, no names, nothing on the map
  var BLANK = { n: 'Before creation', l: [], blank: true };
  function eraOf(yr) {
    if (yr == null) {
      var st0 = J[who] && J[who].stops[at];
      if (st0 && /eternity past|before time/i.test(st0.w || '')) return BLANK;
      return J[who] && J[who].timeline && at === 0 ? ERAS[0] : null;
    }
    for (var i = 0; i < ERAS.length; i++) if (yr <= ERAS[i].to) return ERAS[i];
    return null; // Roman times: the Digital Atlas of the Roman Empire
  }
  var eraNow = 'unset',
    eraLayer = null;
  function eraMap() {
    if (!map) return;
    var st = J[who].stops[at],
      e = BASE === 'ancient' ? eraOf(st.yr) : null,
      key = BASE + ':' + (e ? e.n : 'roman');
    // before creation the old map is empty: no land, no sea
    map.getContainer().classList.toggle('jm-void', !!(e && e.blank));
    // ...and a line saying so, so the empty map doesn't look broken (29 Nov 2026)
    var vm = map.getContainer().querySelector('.jm-void-m');
    if (!vm) {
      vm = document.createElement('p');
      vm.className = 'jm-void-m';
      vm.innerHTML =
        '<b>Before creation: no land, no sea, nothing on the map yet.</b><span>“In the beginning was the Word, and the Word was with God, and the Word was God.” John 1:1</span>';
      map.getContainer().appendChild(vm);
    }
    vm.hidden = !(e && e.blank);
    document.documentElement.classList.toggle('jm-voidon', !!(e && e.blank));
    var b = $('#jmEra');
    if (b) {
      b.hidden = BASE !== 'ancient';
      b.innerHTML =
        'Old map: ' +
        esc(e ? e.n : 'The Roman world') +
        (e && e.key
          ? ' <span class="jm-era-key"><i class="jm-era-s">Shem</i> <i class="jm-era-h">Ham</i> <i class="jm-era-j">Japheth</i></span>'
          : '');
      b.title =
        e && e.key
          ? 'The peoples of Genesis 10, placed by Genesis 10 and later Scripture (Ezekiel 27 and 38, Jeremiah 51:27, 1 Chronicles 1) and the ancient records; a few are uncertain and sit where most Bible atlases put them'
          : 'The land and sea of Bible times, with the peoples and kingdoms of that age (no modern borders or names)';
    }
    if (key === eraNow) return;
    eraNow = key;
    if (eraLayer) map.removeLayer(eraLayer);
    eraLayer = null;
    if (dare) dare.setOpacity(BASE === 'ancient' && !e ? 1 : 0);
    if (!e) return;
    eraLayer = L.layerGroup(
      e.l.map(function (x) {
        return L.marker([x[1], x[2]], {
          icon: L.divIcon({
            className: '',
            html: '<span class="jm-era' + (x[3] ? ' jm-era-' + x[3] : '') + '">' + esc(x[0]) + '</span>',
            iconSize: [0, 0],
          }),
          interactive: false,
          keyboard: false,
          zIndexOffset: -1000,
        });
      })
    ).addTo(map);
    requestAnimationFrame(eraDeclutter);
  }
  // the old map's names never sit on one another: where two would touch, the one listed first shows
  function eraDeclutter() {
    if (!eraLayer || !map) return;
    var kept = [];
    eraLayer.eachLayer(function (m) {
      var el = m.getElement && m.getElement(),
        sp = el && el.querySelector('.jm-era');
      if (!sp) return;
      sp.style.visibility = '';
      var r = sp.getBoundingClientRect();
      if (!r.width) return;
      var hit = kept.some(function (k) {
        return r.left < k.right + 6 && r.right > k.left - 6 && r.top < k.bottom + 3 && r.bottom > k.top - 3;
      });
      if (hit) sp.style.visibility = 'hidden';
      else kept.push(r);
    });
  }
  // ---------- the stop's panel on a wide screen: a window that moves anywhere and resizes from any corner ----------
  // (kids/float-win.js: a grey box shows where it will go). It keeps clear of the Bible window, and the map's controls
  // and its framing keep clear of both (OCC: how much of the map's left and right they cover).
  var PANEL = { side: 'right', w: 0, h: 0 }; // how it was kept before it could float: where it starts
  try {
    var pv = JSON.parse(localStorage.getItem('htg.mappanel') || '{}');
    if (pv && (pv.side === 'left' || pv.side === 'right')) PANEL.side = pv.side;
    if (pv && pv.w >= 300 && pv.w <= 900) PANEL.w = Math.round(pv.w);
    if (pv && pv.h >= 260 && pv.h <= 2000) PANEL.h = Math.round(pv.h);
  } catch (e) {
    /* none kept */
  }
  var PW = null,
    OCC = { l: 0, r: 0 };
  function panelBounds() {
    var st = $('.jm-stage').getBoundingClientRect();
    return { x: st.left + 10, y: st.top + 10, w: st.width - 20, h: st.height - 20 };
  }
  function occlude() {
    var stage = $('.jm-stage');
    if (!stage) return;
    var st = stage.getBoundingClientRect(),
      mid = st.left + st.width / 2,
      l = 0,
      r = 0;
    if (WIDE.matches && window.HTGFloat)
      HTGFloat.rects().forEach(function (x) {
        var q = x.r;
        if (q.x >= st.right || q.x + q.w <= st.left || q.y >= st.bottom || q.y + q.h <= st.top) return;
        if (q.x + q.w / 2 > mid) r = Math.max(r, st.right - q.x);
        else l = Math.max(l, q.x + q.w - st.left);
      });
    var room = st.width - 320;
    if (l + r > room && l + r > 0) {
      l = Math.round((l * room) / (l + r));
      r = Math.round((r * room) / (l + r || 1));
    }
    OCC = { l: Math.max(0, Math.round(l)), r: Math.max(0, Math.round(r)) };
    var root = document.documentElement;
    root.style.setProperty('--jm-ol', OCC.l + 'px');
    root.style.setProperty('--jm-or', OCC.r + 'px');
    root.classList.toggle('jm-tight', WIDE.matches && st.width - OCC.l - OCC.r < 700);
  }
  function panelSync() {
    if (PW) PW.on(WIDE.matches && !document.documentElement.classList.contains('jm-hidepanel'));
    occlude();
  }
  function panelSetup() {
    var side = $('.jm-side'),
      stage = $('.jm-stage');
    if (!side || !stage || side.querySelector('.jm-move')) return;
    side.insertAdjacentHTML(
      'afterbegin',
      '<button type="button" class="jm-move" title="Drag to move this panel anywhere (tap to move it to the other side)" aria-label="Move this panel to the other side"><i aria-hidden="true"></i><span>Drag to move</span></button>'
    );
    var mv = side.querySelector('.jm-move');
    function go() {
      if (PW || !window.HTGFloat) return;
      PW = HTGFloat.make({
        el: side,
        grip: mv,
        key: 'htg.mappanel2',
        min: { w: 260, h: 200 },
        z: 600,
        bounds: panelBounds,
        def: function (b) {
          // a big window starts the panel as much wider as its text is bigger (--jm-z, maps.css)
          var z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--jm-z')) || 1,
            w = PANEL.w || Math.min(Math.round(386 * z), Math.round(b.w * 0.42));
          return {
            x: PANEL.side === 'left' ? b.x : b.x + b.w - w,
            y: b.y,
            w: w,
            h: PANEL.h ? Math.min(PANEL.h, b.h) : b.h,
          };
        },
      });
      mv.addEventListener('click', function () {
        if (mv.dataset.dragged || !PW.rect()) return;
        PW.mirror();
      });
      panelSync();
    }
    if (window.HTGFloat) go();
    else {
      var fs = document.createElement('script');
      fs.src = '/kids/float-win.js?v=4';
      fs.onload = go;
      document.head.appendChild(fs);
    }
    window.addEventListener('htgfloat', occlude);
    if (WIDE.addEventListener) WIDE.addEventListener('change', panelSync);
  }
  panelSetup();
  zoutSync();
  // ---------- the map ----------
  function opts(extra) {
    occlude();
    var o = WIDE.matches
      ? {
          paddingTopLeft: [OCC.l + 40, 110],
          paddingBottomRight: [OCC.r + 40, 100],
        }
      : document.documentElement.classList.contains('jm-phone')
        ? { paddingTopLeft: [30, 150], paddingBottomRight: [74, 170] } // right: clear of the tool rail
        : { paddingTopLeft: [24, 90], paddingBottomRight: [24, Math.round(window.innerHeight * 0.36) + 70] };
    for (var k in extra) o[k] = extra[k];
    return o;
  }
  // Going from one stop to the next (21 Nov 2026, Pastor Anthony: "show where the line came from then the line being
  // drawn ... zoomed out slightly so you can see it all"): the line grows from the stop before to this one
  var growTok = 0;
  function growLine(g, tok, done, half) {
    if (tok !== growTok || !g.line) return;
    // the line always travels, even where the phone is set to reduce motion (27 Nov 2026, Pastor Anthony: "not just a
    // line that appears instantly between 1 and 2"): it's one slow line, not the screen moving
    var t0 = 0,
      ms = 1700,
      halfDone = false;
    function step(t) {
      if (tok !== growTok) return;
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / ms),
        e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      g.line.setLatLngs([g.a, [g.a[0] + (g.b[0] - g.a[0]) * e, g.a[1] + (g.b[1] - g.a[1]) * e]]);
      if (!halfDone && k >= 0.4) {
        halfDone = true;
        if (half) half();
      }
      if (k < 1) requestAnimationFrame(step);
      else if (done) done();
    }
    requestAnimationFrame(step);
  }
  // more room around two stops than the panel alone needs
  // the zoom someone set with their fingers or the wheel (null until they do; Refresh forgets it)
  var UZ = null,
    progUntil = 0;
  function progMove() {
    progUntil = Date.now() + 1600;
  }
  function wider(o) {
    ['paddingTopLeft', 'paddingBottomRight'].forEach(function (k) {
      if (o[k]) o[k] = [o[k][0] + 50, o[k][1] + 50];
    });
    return o;
  }
  var moveTok = 0; // the newest map move; an older one's second step stands down
  // Stay zoomed out (30 Nov 2026, Pastor Anthony: "keep zoomed out while i travel the journey ... they can toggle back
  // to our normal viewing experience"): the whole journey stays in view and only the line and the dots move; the
  // camera moves only when a stop would fall outside the view. Kept for next time.
  var ZOUT = false,
    zoutFor = null;
  try {
    ZOUT = localStorage.getItem('htg.mapzoomout') === '1';
  } catch (e) {
    /* none kept */
  }
  function zoutSync() {
    var b = $('#jmZoomOut');
    if (!b) return;
    b.setAttribute('aria-pressed', String(ZOUT));
    b.title = ZOUT
      ? 'Staying zoomed out: tap to zoom in on each stop again'
      : 'Keep zoomed out while I travel the journey';
  }
  function setZout(on) {
    ZOUT = !!on;
    zoutFor = null;
    try {
      localStorage.setItem('htg.mapzoomout', ZOUT ? '1' : '0');
    } catch (e) {
      /* private browsing */
    }
    zoutSync();
    draw({ fly: true });
  }
  function draw(o) {
    o = o || {};
    var p = J[who];
    if (!map || CMP) return;
    d3Draw();
    if (layer) map.removeLayer(layer);
    layer = L.layerGroup().addTo(map);
    var grow = null,
      gtok = ++growTok;
    var seen = {},
      last = ALL ? p.stops.length - 1 : at;
    for (var i = 0; i <= last; i++) {
      var st = p.stops[i],
        leg = { c: legC(p, st), n: (p.legs[st.g] || p.legs[0]).n },
        now = i === at,
        prev = i === at - 1,
        faint = !ALL && i < at - 1;
      if (i) {
        var into = i === at;
        // the way into this stop is drawn as you watch, from the stop before (growLine below)
        var growing = into && !ALL && o.fit !== false;
        var ln = L.polyline(growing ? [p.stops[i - 1].ll, p.stops[i - 1].ll] : [p.stops[i - 1].ll, st.ll], {
          color: leg.c,
          weight: ALL ? 3 : into ? 4 : 2,
          opacity: ALL ? (i <= at ? 0.85 : 0.45) : into ? 1 : 0.28,
          dashArray: into && !ALL ? '10 8' : '1 8',
          lineCap: 'round',
          interactive: false,
        }).addTo(layer);
        if (growing) grow = { line: ln, a: p.stops[i - 1].ll, b: st.ll };
      }
      var key = st.ll.join(','),
        off = seen[key] || 0;
      seen[key] = off + 1;
      var size = faint ? 12 : 26,
        cls =
          'jm-d' +
          (now ? ' on' : '') +
          (faint ? ' faint' : '') +
          (ALL && i < at ? ' past' : '') +
          (prev ? ' prev' : ''),
        shift = ALL ? off * 14 : 0;
      L.marker(st.ll, {
        icon: L.divIcon({
          className: '',
          html:
            '<span class="' +
            cls +
            // the new stop's dot waits for the line to reach it, then pops in
            (now && i && !ALL && o.fit !== false && o.fly !== false && map._loaded ? ' jm-d-wait' : '') +
            '" style="--c:' +
            leg.c +
            '">' +
            (faint ? '' : i + 1) +
            '</span>',
          iconSize: [size, size],
          iconAnchor: [size / 2 - shift, size / 2],
        }),
        zIndexOffset: now ? 2000 : prev ? 1500 : i,
        title: i + 1 + '. ' + st.n,
      })
        .addTo(layer)
        .on(
          'click',
          (function (k) {
            return function () {
              stopPlay();
              pick(k, { fit: false });
            };
          })(i)
        );
    }
    if (KIDS && !ALL) at ? walk(p.stops[at - 1].ll, p.stops[at].ll) : walk(p.stops[0].ll, p.stops[0].ll);
    if (o.fit === false) return;
    var afterLine = null; // the glide in on the new stop (thenIn), as the line arrives
    var popIn = function () {
      document.querySelectorAll('#jmMap .jm-d-wait').forEach(function (d) {
        d.classList.remove('jm-d-wait');
        d.classList.add('jm-d-pop');
        setTimeout(function () {
          d.classList.remove('jm-d-pop');
        }, 600);
      });
    };
    if (grow)
      setTimeout(
        function () {
          // the line draws with the camera still (a map moving while a line grows draws it out of place); as it
          // reaches the new stop, the dot pops in and the camera glides in on it, in one movement
          growLine(grow, gtok, function () {
            popIn();
            if (afterLine) afterLine();
          });
        },
        o.fly !== false && map._loaded ? 1450 : 150
      );
    else setTimeout(popIn, 50);
    var pts = ALL
      ? p.stops.map(function (s) {
          return s.ll;
        })
      : at
        ? [p.stops[at - 1].ll, p.stops[at].ll]
        : [p.stops[0].ll];
    var fly = o.fly !== false && map._loaded,
      same = pts.length < 2 || (pts[0][0] === pts[1][0] && pts[0][1] === pts[1][1]);
    progMove();
    // from stop to stop, in two moves (26 Nov 2026, Pastor Anthony: "zoom out enough to show both spots, then zoom a
    // bit to the relevant zoom level"): out to both, a breath, then in on where they are now. A newer move cancels it.
    var mtok = ++moveTok,
      newLl = p.stops[at] && p.stops[at].ll,
      newA = p.stops[at] && p.stops[at].a;
    // stop to stop, in three beats (26 Nov 2026, Pastor Anthony: "the former stop needs to show ... the zoom far
    // enough to see the next stop ... then the line goes from the last stop to the new stop. Then the view stays once
    // zoomed in appropriately to the new stop"): out to both, the line draws, then a slow glide in on the new stop,
    // and it stays. A newer move, or their own hand on the map, stands it down.
    function thenIn(zTo) {
      if (!fly || ALL || same || !newLl) return;
      var go = function () {
        setTimeout(
          function () {
            if (mtok !== moveTok || ALL) return;
            var zf = map.getZoom(),
              z2 = Math.max(zf, Math.min(zTo, map.getMaxZoom ? map.getMaxZoom() : 18));
            var f = opts({}),
              tl = L.point(f.paddingTopLeft),
              br = L.point(f.paddingBottomRight),
              c = map.project(newLl, z2).add(br.subtract(tl).divideBy(2));
            progMove();
            setTimeout(progMove, 1500);
            // the camera goes the way the line is going, and arrives with it
            // the further in, the longer the sweep, so it never rushes (27 Nov 2026: "like Google Earth")
            map.flyTo(map.unproject(c, z2), z2, { duration: Math.min(3.4, 2.1 + 0.35 * Math.max(0, z2 - zf)) });
          },
          grow ? 0 : 350
        );
      };
      if (grow) afterLine = go;
      else map.once('moveend', go);
    }
    if (ZOUT && !ALL) {
      // the whole journey in view when the person changes (or the mode is turned on); after that the camera stays,
      // and only nudges over if a stop would be out of sight (under the panel or past the edge)
      var zo = opts({ maxZoom: 8 });
      if (zoutFor !== p || !map._loaded) {
        zoutFor = p;
        var whole = p.stops.map(function (s) {
          return s.ll;
        });
        if (fly) {
          zo.duration = 1.2;
          map.flyToBounds(whole, zo);
        } else map.fitBounds(whole, zo);
      } else if (newLl || pts[0])
        map.panInside(newLl || pts[0], {
          paddingTopLeft: zo.paddingTopLeft,
          paddingBottomRight: zo.paddingBottomRight,
        });
      return;
    }
    if (UZ != null && !ALL && map._loaded) {
      // they set the zoom themselves (26 Nov 2026, Pastor Anthony: "always keep the zoom they had prior"): kept, only
      // widened when it must be so both dots, where they came from and where they are, are in view
      var fz = wider(opts({})),
        tl = L.point(fz.paddingTopLeft),
        br = L.point(fz.paddingBottomRight),
        b = L.latLngBounds(same ? [pts[0], pts[0]] : pts),
        z = same ? UZ : Math.min(UZ, map.getBoundsZoom(b, false, tl.add(br)));
      var c = map
        .project(b.getNorthWest(), z)
        .add(map.project(b.getSouthEast(), z))
        .divideBy(2)
        .add(br.subtract(tl).divideBy(2));
      var to = map.unproject(c, z);
      if (fly) map.flyTo(to, z, { duration: 1.4 });
      else map.setView(to, z);
      if (z < UZ) thenIn(UZ); // back to the zoom they chose, on the new stop
      return;
    }
    if (!same) {
      // from one stop to the next: both in view, a little zoomed out, so where it came from shows too
      var fo = ALL ? opts({ maxZoom: 9 }) : wider(opts({ maxZoom: 7 }));
      if (fly) {
        fo.duration = 1.4;
        map.flyToBounds(pts, fo);
        thenIn(newA ? 7 : 9);
      } else map.fitBounds(pts, fo);
    } else {
      // one place: centre it in the open part of the map (left of the panel on a wide screen)
      var z = Math.max(map._loaded ? map.getZoom() : 0, 7);
      if (!map._loaded) map.setView(pts[0], z);
      var c = map.project(pts[0], z);
      if (WIDE.matches) c = c.add([210, -10]);
      var ll = map.unproject(c, z);
      if (fly) map.flyTo(ll, z, { duration: 0.8 });
      else map.setView(ll, z);
    }
  }

  // ---------- Listen: the passage read by a Dad (the recorded KJV chapters, with verse timings) ----------
  var CDN = 'https://pub-44f5f60797514485b227d3c7125fd029.r2.dev',
    ACC = 'https://heartturn-accounts.onrender.com',
    AIX = null,
    AU = null,
    auStop = null;
  function audioIx() {
    if (!AIX)
      AIX = fetch('/bible/audio/r2-index.json', { cache: 'no-cache' })
        .then(function (r) {
          if (!r.ok) throw new Error('none here');
          return r.json();
        })
        .catch(function () {
          // (on heartturnkids.org: the same list through the accounts server)
          return fetch(ACC + '/bible/audio-index').then(function (r) {
            return r.ok ? r.json() : {};
          });
        })
        .then(function (j) {
          return (j.eng_kjv || j.KJV || {}).anthony || null;
        })
        .catch(function () {
          return null;
        });
    return AIX;
  }
  // with no signal (or no recording), the device's own voice reads the verses instead (5 Dec 2026, Pastor Anthony:
  // "map offline won't read to you"); the recordings live online, the verse text is saved for offline use
  function speakOn(btn, b, c, v) {
    if (!window.speechSynthesis) {
      btn.firstChild.nodeValue = navigator.onLine === false ? 'Needs a connection' : 'Not recorded yet';
      btn.classList.remove('on');
      return;
    }
    chapterText(vPick, b, c)
      .catch(function () {
        return chapterText('TAB', b, c);
      })
      .then(function (vs) {
        if (!btn.classList.contains('on')) return;
        var txt = [];
        for (var n = v; n < v + 9 && vs[n]; n++) txt.push(vs[n]);
        if (!txt.length) throw new Error('no text');
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(txt.join(' '));
        u.lang = 'en-US';
        u.rate = 0.95;
        u.onend = u.onerror = function () {
          if (btn.classList.contains('on')) hearOff();
        };
        speechSynthesis.speak(u);
        btn.firstChild.nodeValue = 'Stop';
      })
      .catch(function () {
        btn.firstChild.nodeValue = 'Needs a connection';
        btn.classList.remove('on');
      });
  }
  function hearOff() {
    try {
      if (window.speechSynthesis) speechSynthesis.cancel();
    } catch (e) {
      /* fine */
    }
    if (AU) AU.pause();
    clearInterval(auStop);
    document.querySelectorAll('[data-hear]').forEach(function (b) {
      b.classList.remove('on');
      b.firstChild.nodeValue = 'Listen';
    });
  }
  function hear(btn) {
    if (btn.classList.contains('on')) return hearOff();
    hearOff();
    var b = btn.getAttribute('data-b'),
      c = +btn.getAttribute('data-c'),
      v = +btn.getAttribute('data-v');
    btn.classList.add('on');
    btn.firstChild.nodeValue = 'Loading…';
    if (navigator.onLine === false) return speakOn(btn, b, c, v);
    audioIx().then(function (r) {
      if (!r || !r.chapters || (r.chapters[b] || []).indexOf(c) < 0) return speakOn(btn, b, c, v);
      var vv = (r.vers && r.vers[b] && r.vers[b][c]) || 2,
        base = CDN + '/' + r.dir + '/' + b + '/' + c;
      fetch(base + '.json?v=' + vv)
        .then(function (x) {
          if (!x.ok) throw new Error('no timings');
          return x.json();
        })
        .catch(function () {
          return fetch(ACC + '/bible/audio-timings/' + r.dir + '/' + b + '/' + c).then(function (x) {
            return x.ok ? x.json() : {};
          });
        })
        .catch(function () {
          return {};
        })
        .then(function (t) {
          if (!btn.classList.contains('on')) return;
          var list = (t && t.verses) || [],
            at = function (n) {
              if (typeof list[0] === 'number') return list[n - 1];
              for (var i = 0; i < list.length; i++) if (list[i] && +list[i].v === n) return +list[i].start;
              return null;
            },
            from = at(v) || 0,
            to = at(v + 8);
          AU = AU || new Audio();
          AU.src = base + '.mp3?v=' + vv;
          AU.currentTime = 0;
          var go = function () {
            AU.currentTime = from;
            AU.play().catch(function () {
              if (btn.classList.contains('on')) speakOn(btn, b, c, v);
            });
          };
          AU.onerror = function () {
            if (btn.classList.contains('on')) speakOn(btn, b, c, v);
          };
          AU.addEventListener('loadedmetadata', go, { once: true });
          AU.load();
          AU.onended = hearOff;
          btn.firstChild.nodeValue = 'Stop';
          auStop = setInterval(function () {
            if (to != null && AU.currentTime >= to) hearOff();
          }, 300);
        });
    });
  }

  // ---------- others who stood here (any journey; "at the same time" when within about a year) ----------
  function others(st) {
    var out = [],
      seen = {};
    Object.keys(J).forEach(function (id) {
      if (id === who || J[id].timeline) return;
      J[id].stops.forEach(function (s2, k) {
        if (seen[id] || miles(s2.ll, st.ll) > 8) return;
        if (s2.n === st.n && s2.e === st.e) return;
        seen[id] = 1;
        out.push({ id: id, k: k, same: st.yr != null && s2.yr != null && Math.abs(s2.yr - st.yr) <= 1, yr: s2.yr });
      });
    });
    return out
      .sort(function (a, b) {
        return (b.same ? 1 : 0) - (a.same ? 1 : 0) || (a.yr || 0) - (b.yr || 0);
      })
      .slice(0, 6);
  }
  function era(yr) {
    return yr == null ? '' : yr < 0 ? -yr + ' BC' : 'AD ' + yr;
  }

  // ---------- the stop's verse, in The Accurate Bible or another version ----------
  var VERS = [
    ['TAB', 'The Accurate Bible'],
    ['KJV', 'King James Version'],
    ['BSB', 'Berean Standard Bible'],
    ['WEB', 'World English Bible'],
  ];
  var vPick = 'TAB';
  try {
    vPick = localStorage.getItem('htg.mapver') || 'TAB';
    if (!/^(TAB|KJV|BSB|WEB)$/.test(vPick)) vPick = 'TAB';
  } catch (e) {
    /* private mode */
  }
  var VC = {};
  function chapterText(tr, b, c) {
    var k = tr + b + c;
    if (VC[k]) return VC[k];
    var url =
      tr === 'TAB'
        ? 'https://heartturnglobal.org/bible/tab/' + b + '/' + c + '.json'
        : 'https://bible.helloao.org/api/' +
          { KJV: 'eng_kjv', BSB: 'BSB', WEB: 'ENGWEBP' }[tr] +
          '/' +
          b +
          '/' +
          c +
          '.json';
    if (tr === 'TAB' && /heartturnglobal\.org$/.test(location.hostname)) url = '/bible/tab/' + b + '/' + c + '.json';
    VC[k] = fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error('no chapter');
        return r.json();
      })
      .then(function (j) {
        var out = {};
        ((j.chapter && j.chapter.content) || []).forEach(function (it) {
          if (it.type !== 'verse') return;
          out[it.number] = it.content
            .map(function (x) {
              return typeof x === 'string' ? x : x && x.text ? x.text : '';
            })
            .join('')
            .replace(/\s+([,.;:!?])/g, '$1')
            .replace(/\s+/g, ' ')
            .trim();
        });
        return out;
      });
    VC[k].catch(function () {
      delete VC[k];
    });
    return VC[k];
  }
  function showVerse() {
    var box = $('#jmCard .jm-vs');
    if (!box) return;
    var b = box.getAttribute('data-b'),
      c = +box.getAttribute('data-c'),
      v = +box.getAttribute('data-v'),
      t = box.querySelector('.jm-vs-t');
    t.textContent = '…';
    chapterText(vPick, b, c)
      .then(function (vs) {
        if (!box.isConnected) return;
        t.textContent = vs[v] ? '“' + vs[v].replace(/^[“"]|[”"]$/g, '') + '”' : 'This verse isn’t in this version.';
      })
      .catch(function () {
        if (box.isConnected) t.textContent = 'This version couldn’t be loaded just now.';
      });
  }

  // ---------- my saved places: "Save this place" on any stop, kept on this device; download or print the list ----------
  var TRIP = [];
  try {
    TRIP = JSON.parse(localStorage.getItem('htg.trip') || '[]') || [];
  } catch (e) {
    TRIP = [];
  }
  // keep only well-formed places: the list is read back from this device, so check its shape before it's drawn
  TRIP = (Array.isArray(TRIP) ? TRIP : []).filter(function (x) {
    return (
      x &&
      typeof x.k === 'string' &&
      /^[a-z]+:\d{1,3}$/.test(x.k) &&
      Array.isArray(x.ll) &&
      isFinite(x.ll[0]) &&
      isFinite(x.ll[1]) &&
      ['n', 'now', 'ref', 'who'].every(function (f) {
        return x[f] == null || typeof x[f] === 'string';
      })
    );
  });
  function tripSave() {
    try {
      localStorage.setItem('htg.trip', JSON.stringify(TRIP));
    } catch (e) {
      /* private mode */
    }
    tripDraw();
  }
  function tripKey(id, i) {
    return id + ':' + i;
  }
  function tripHas(id, i) {
    return TRIP.some(function (x) {
      return x.k === tripKey(id, i);
    });
  }
  function country(now) {
    var parts = String(now || '')
      .replace(/\s*\(.*?\)\s*/g, ' ')
      .split(',');
    return parts[parts.length - 1].trim() || 'Other';
  }
  function tripToggle(id, i) {
    var k = tripKey(id, i);
    if (tripHas(id, i))
      TRIP = TRIP.filter(function (x) {
        return x.k !== k;
      });
    else {
      var st = J[id].stops[i],
        r = refs(st)[0];
      TRIP.push({
        k: k,
        n: st.n.replace(/ \(.*\)$/, ''),
        now: (st.d && st.d.now) || '',
        ll: st.ll,
        ref: r ? label(r) : '',
        who: J[id].name,
        a: !!st.a,
      });
    }
    tripSave();
    var b = $('#jmCard [data-save]');
    if (b) {
      var on = tripHas(who, at);
      b.classList.toggle('on', on);
      b.textContent = on ? 'Saved ✓' : 'Save this place';
    }
  }
  function gmaps(x) {
    return 'https://www.google.com/maps/search/?api=1&query=' + x.ll[0] + ',' + x.ll[1];
  }
  function tripGroups() {
    var g = {};
    TRIP.forEach(function (x) {
      (g[country(x.now)] = g[country(x.now)] || []).push(x);
    });
    return Object.keys(g)
      .sort()
      .map(function (c) {
        return [c, g[c]];
      });
  }
  function tripDraw() {
    var box = $('#jmTrip');
    if (!box) return;
    $('#jmTripN').textContent = TRIP.length ? ' (' + TRIP.length + ')' : '';
    if (!TRIP.length) {
      box.innerHTML =
        '<p class="jm-tr-none">Tap “Save this place” on any stop to start your list of places to visit someday.</p>';
      return;
    }
    box.innerHTML =
      tripGroups()
        .map(function (g) {
          return (
            '<p class="jm-tr-c">' +
            esc(g[0]) +
            '</p><ul>' +
            g[1]
              .map(function (x) {
                return (
                  '<li><b>' +
                  esc(x.n) +
                  '</b><small>' +
                  esc(x.now) +
                  (x.a ? ' (about here)' : '') +
                  ' · ' +
                  esc(x.ref) +
                  ' · ' +
                  esc(x.who) +
                  '</small><span><a href="' +
                  gmaps(x) +
                  '" target="_blank" rel="noopener">Open in Google Maps</a><button type="button" data-jump="' +
                  x.k +
                  '">See it</button><button type="button" data-unsave="' +
                  x.k +
                  '">Remove</button></span></li>'
                );
              })
              .join('') +
            '</ul>'
          );
        })
        .join('') +
      '<div class="jm-tr-go"><button type="button" class="jm-tb" data-trip="download">Download my list</button><button type="button" class="jm-tb" data-trip="print">Print my list</button></div>';
  }
  function tripText() {
    return (
      'My Bible places to visit\n(from heartturnglobal.org/interactive-bible)\n\n' +
      tripGroups()
        .map(function (g) {
          return (
            g[0].toUpperCase() +
            '\n' +
            g[1]
              .map(function (x) {
                return (
                  '- ' +
                  x.n +
                  '\n  Today: ' +
                  x.now +
                  (x.a ? ' (approximate)' : '') +
                  '\n  Bible: ' +
                  x.ref +
                  ' (' +
                  x.who +
                  ')\n  Map: ' +
                  gmaps(x) +
                  '\n  GPS: ' +
                  x.ll[0] +
                  ', ' +
                  x.ll[1]
                );
              })
              .join('\n')
          );
        })
        .join('\n\n') +
      '\n'
    );
  }
  function tripOut(how) {
    if (!TRIP.length) return;
    if (how === 'download') {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([tripText()], { type: 'text/plain' }));
      a.download = 'my-bible-places.txt';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 500);
      return;
    }
    var w = window.open('', '_blank');
    if (!w) return;
    w.document.write(
      '<!doctype html><title>My Bible places to visit</title><style>body{font:15px/1.5 Georgia,serif;margin:32px;color:#111}h1{font-size:24px}h2{font-size:17px;margin:22px 0 6px;border-bottom:1px solid #ccc}li{margin:0 0 10px}small{color:#555}</style><h1>My Bible places to visit</h1>' +
        tripGroups()
          .map(function (g) {
            return (
              '<h2>' +
              esc(g[0]) +
              '</h2><ul>' +
              g[1]
                .map(function (x) {
                  return (
                    '<li><b>' +
                    esc(x.n) +
                    '</b><br>Today: ' +
                    esc(x.now) +
                    (x.a ? ' (approximate)' : '') +
                    '<br><small>' +
                    esc(x.ref) +
                    ' · ' +
                    esc(x.who) +
                    ' · GPS ' +
                    x.ll[0] +
                    ', ' +
                    x.ll[1] +
                    '</small></li>'
                  );
                })
                .join('') +
              '</ul>'
            );
          })
          .join('') +
        '<p><small>From heartturnglobal.org/interactive-bible</small></p>'
    );
    w.document.close();
    w.focus();
    setTimeout(function () {
      w.print();
    }, 300);
  }
  // ---------- the stop card ----------
  // year 1 from Creation is 4173 BC on the chronology in bible/journeys.js
  function when(yr) {
    if (yr == null) return '';
    var am = yr < 0 ? 4174 + yr : 4173 + yr;
    return 'Year ' + am.toLocaleString('en-US') + ' from Creation · about ' + (yr < 0 ? -yr + ' BC' : 'AD ' + yr);
  }
  // how far from the stop before, as the crow flies
  function miles(a, b) {
    var R = 3958.8,
      r = Math.PI / 180,
      dLa = (b[0] - a[0]) * r,
      dLo = (b[1] - a[1]) * r,
      h =
        Math.sin(dLa / 2) * Math.sin(dLa / 2) +
        Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function far(i) {
    if (!i) return '';
    var p = J[who],
      m = miles(p.stops[i - 1].ll, p.stops[i].ll);
    if (m < 3) return '';
    var r5 = function (x) {
      return x < 50 ? Math.round(x) : Math.round(x / 5) * 5;
    };
    return (
      'About ' +
      r5(m).toLocaleString('en-US') +
      ' miles (' +
      r5(m * 1.609).toLocaleString('en-US') +
      ' km) from ' +
      p.stops[i - 1].n.replace(/ \(.*\)$/, '') +
      ', as the crow flies'
    );
  }
  function row(k, v) {
    return v ? '<div><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>' : '';
  }
  // ---------- photos: the place today and finds from its time (Wikimedia Commons, free licences, credited) ----------
  // bible/journey-photos.js is written by tools/photos/find.js; loaded only when a stop is shown, from wherever this
  // script came from (heartturnkids.org loads it from heartturnglobal.org)
  var ME = (function () {
    try {
      return new URL(document.currentScript.src).origin;
    } catch (e) {
      return '';
    }
  })();
  var phP = null;
  function photos() {
    if (window.HTG_JPHOTOS) return Promise.resolve(window.HTG_JPHOTOS);
    if (!phP)
      phP = new Promise(function (ok) {
        var s = document.createElement('script');
        s.src = ME + '/bible/journey-photos.js?v=' + Math.floor(Date.now() / 864e5);
        s.onload = function () {
          ok(window.HTG_JPHOTOS || {});
        };
        s.onerror = function () {
          ok({});
        };
        document.head.appendChild(s);
      });
    return phP;
  }
  var SAFE = /^https:\/\/(([a-z0-9-]+\.)*wikimedia\.org|images\.pexels\.com)\//;
  // the credit each licence asks for, as text: no links away from the map (every link is on the photo credits page)
  function creditText(f) {
    return 'Photo: ' + f.artist + (f.source === 'Pexels' ? ' · Pexels' : ' · ' + f.license + ' · Wikimedia Commons');
  }
  // ---------- finds and evidence (bible/journey-finds.js): what has been found at a place, or about a person ----------
  var fiP = null;
  function finds() {
    if (window.HTG_FINDS) return Promise.resolve(window.HTG_FINDS);
    if (!fiP)
      fiP = new Promise(function (ok) {
        var s = document.createElement('script');
        s.src = ME + '/bible/journey-finds.js?v=' + Math.floor(Date.now() / 864e5);
        s.onload = function () {
          ok(window.HTG_FINDS || []);
        };
        s.onerror = function () {
          ok([]);
        };
        document.head.appendChild(s);
      });
    return fiP;
  }
  var FST = {
    found: 'Found',
    site: 'You can visit',
    study: 'Being investigated now',
    debated: 'Debated',
    tradition: 'Long remembered here',
    witness: 'Early church witness',
  };
  var FORDER = { study: 0, found: 1, site: 2, debated: 3, tradition: 4, witness: 5 };
  // at this stop: the place matches, and either it is about this person or its time fits the stop's
  function findsAt(F, st) {
    var key = st.n.replace(/ \(.*\)$/, '').trim();
    return F.filter(function (f) {
      if ((f.at || []).indexOf(key) < 0) return false;
      if ((f.who || []).indexOf(who) >= 0) return true;
      return st.yr == null || !f.yr || (st.yr >= f.yr[0] && st.yr <= f.yr[1]);
    }).sort(function (a, b) {
      return FORDER[a.s] - FORDER[b.s];
    });
  }
  function findHtml(f, P) {
    var ph = P && P.artifacts && P.artifacts[f.id],
      img = ph && SAFE.test(ph.t || ph.src || '') ? ph.t || ph.src : '';
    return (
      '<article class="jm-fd-i">' +
      (img
        ? '<button type="button" class="jm-fd-p" data-fdp="' +
          esc(f.id) +
          '" aria-label="' +
          esc(f.n) +
          ': see the photo"><img src="' +
          esc(img) +
          '" alt="" loading="lazy" decoding="async"></button>'
        : '') +
      '<div><span class="jm-fd-s jm-fd-' +
      esc(f.s) +
      '">' +
      esc(FST[f.s] || '') +
      '</span><h4>' +
      esc(f.n) +
      '</h4><p>' +
      esc(f.a) +
      '</p>' +
      (f.where ? '<p class="jm-fd-w">Now in: ' + esc(f.where) + '</p>' : '') +
      (f.u && /^https:\/\//.test(f.u)
        ? '<a href="' +
          esc(f.u) +
          '" target="_blank" rel="noopener" data-webview data-wvt="' +
          esc(f.n) +
          '" data-wvs="' +
          esc(f.src || '') +
          '">' +
          (f.src ? 'Read more at ' + esc(f.src) : 'Read more') +
          ' ›</a>'
        : '') +
      '<div class="jm-fd-x" data-fdx="' +
      esc(f.id) +
      '"></div></div></article>'
    );
  }
  function fdPhoto(box, F, P) {
    box.querySelectorAll('[data-fdp]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-fdp'),
          f = F.filter(function (x) {
            return x.id === id;
          })[0],
          ph = P.artifacts[id];
        if (!f || !ph) return;
        GAL = [{ f: ph, label: f.n, about: f.a + (f.where ? ' Now in: ' + f.where + '.' : '') }];
        galOpen(0);
      });
    });
  }
  // ---------- each find, kept alive (accounts/finds.js): the latest news about it from trusted outlets, and photos
  // and videos visitors took there (shown once the team approves them), with a button to add yours ----------
  var FEED = null,
    feedAt = 0;
  function feedGet() {
    if (!FEED || Date.now() - feedAt > 10 * 60e3) {
      feedAt = Date.now();
      FEED = fetch(ACC + '/finds/feed')
        .then(function (r) {
          return r.ok ? r.json() : { news: {}, media: {} };
        })
        .catch(function () {
          return { news: {}, media: {} };
        });
    }
    return FEED;
  }
  var PUB = /^https:\/\/pub-[0-9a-f]+\.r2\.dev\//;
  function ago(t) {
    if (!t) return '';
    var d = new Date(t);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  // what visitors and the news engine have for one find or one place: the news (found by the server, or shared by a
  // visitor and approved), the photos and videos, and the two ways to add to it (24 Nov 2026: "a bit like wikipedia
  // in that they can contribute")
  function placeKey(st) {
    return st && st.ll ? (+st.ll[0]).toFixed(2) + ',' + (+st.ll[1]).toFixed(2) : '';
  }
  function extrasHtml(key, FD, tg) {
    var news = (FD.news && FD.news[key]) || [],
      media = ((FD.media && FD.media[key]) || []).filter(function (m) {
        return PUB.test(m.u || '');
      });
    var h =
      (KIDS
        ? '<div class="jm-fd-adds">'
        : '<div class="jm-fd-adds"><button type="button" class="jm-fd-add" data-fdadd="media">＋ Add a photo or video</button>' +
          '<button type="button" class="jm-fd-add" data-fdadd="news">＋ Add a news story</button>') +
      (tg.find
        ? '<button type="button" class="jm-fd-add jm-fd-sh" data-fdshare>Share</button>' +
          (KIDS || !window.HTGGroups
            ? ''
            : '<button type="button" class="jm-fd-add jm-fd-sh" data-fdgroup><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5"/></svg>With my group</button>')
        : '') +
      '</div>' +
      (news.length
        ? '<details class="jm-fd-news"' +
          (tg.place ? ' open' : '') +
          '><summary>' +
          (tg.place ? 'News about ' + esc(tg.pn) : 'Latest news') +
          ' (' +
          news.length +
          ')</summary><ul>' +
          news
            .map(function (n) {
              return /^https:\/\//.test(n.u)
                ? '<li><a href="' +
                    esc(n.u) +
                    '" target="_blank" rel="noopener" data-webview data-wvt="' +
                    esc(n.t) +
                    '" data-wvs="' +
                    esc(n.src || '') +
                    '">' +
                    esc(n.t) +
                    '</a>' +
                    (n.note ? '<span class="jm-fd-nn">' + esc(n.note) + '</span>' : '') +
                    '<small>' +
                    esc(n.src) +
                    (n.d ? ' · ' + esc(ago(n.d)) : '') +
                    (n.by ? ' · shared by ' + esc(n.by) + (n.n > 1 ? ' (' + n.n + ' places)' : '') : '') +
                    '</small></li>'
                : '';
            })
            .join('') +
          '</ul></details>'
        : '') +
      (media.length
        ? '<p class="jm-fd-vh">From visitors (' +
          media.length +
          ')</p><div class="jm-fd-m">' +
          media
            .map(function (m, k) {
              return (
                '<button type="button" data-fdm="' +
                k +
                '" aria-label="' +
                esc((m.k === 'video' ? 'Video' : 'Photo') + ' by ' + m.by + (m.cap ? ': ' + m.cap : '')) +
                '">' +
                (m.k === 'video'
                  ? '<video src="' + esc(m.u) + '#t=0.5" preload="metadata" muted playsinline></video><i>▶</i>'
                  : '<img src="' + esc(m.u) + '" alt="" loading="lazy" decoding="async">') +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      '';
    return { html: h, media: media };
  }
  function extrasWire(x, tg, media) {
    x.querySelectorAll('[data-fdm]').forEach(function (b) {
      b.addEventListener('click', function () {
        mvOpen(media, +b.getAttribute('data-fdm'));
      });
    });
    x.querySelectorAll('[data-fdshare]').forEach(function (b) {
      b.addEventListener('click', function () {
        shareIt(
          '/interactive-bible/f/' + encodeURIComponent(tg.find) + '/',
          (tg.name || 'A find') + ' · Interactive Bible',
          b
        );
      });
    });
    x.querySelectorAll('[data-fdgroup]').forEach(function (b) {
      b.addEventListener('click', function () {
        groupShare({
          k: 'find',
          t: tg.name || 'A find',
          s: 'A find from the Bible’s world',
          u: '/interactive-bible/#go=' + encodeURIComponent(tg.find),
        });
      });
    });
    x.querySelectorAll('[data-fdadd]').forEach(function (b) {
      b.addEventListener('click', function () {
        (b.getAttribute('data-fdadd') === 'news' ? newsOpen : upOpen)(tg);
      });
    });
  }
  function fdExtras(box, F) {
    if (!box) return;
    var fill = function (FD) {
      box.querySelectorAll('[data-fdx]').forEach(function (x) {
        var id = x.getAttribute('data-fdx'),
          f = (F || []).filter(function (y) {
            return y.id === id;
          })[0],
          tg = { find: id, name: f ? f.n : '' },
          r = extrasHtml(id, FD, tg);
        x.innerHTML = r.html;
        extrasWire(x, tg, r.media);
      });
    };
    // the buttons straight away; the news and photos when they come
    fill({ news: {}, media: {} });
    feedGet().then(fill);
  }
  // every stop, finds or not: "Add to this place"
  function fillContrib(i) {
    var st = J[who].stops[i],
      box = $('#jmCard [data-contrib]');
    fillActs(i);
    // heartturnkids.org: no adding photos or news, no groups (children aren't signed up to share with strangers)
    if (KIDS || !box || !st || !st.ll || /^Before Creation/.test(st.n)) return;
    var pn = st.n.replace(/\s*\([^)]*\)\s*$/, '') || st.n,
      tg = { place: placeKey(st), pn: pn, name: pn };
    var fill = function (FD) {
      if (at !== i) return;
      var r = extrasHtml('p:' + tg.place, FD, tg);
      box.innerHTML =
        '<p class="jm-ph-h">Help build this page</p><p class="jm-cb-t">Been to ' +
        esc(pn) +
        ' or seen news about it? Add it here.</p>' +
        r.html;
      box.hidden = false;
      extrasWire(box, tg, r.media);
    };
    fill({ news: {}, media: {} });
    feedGet().then(fill);
  }
  // the viewer: a visitor's photo or video, its caption and who took it, and a way to report it
  var MV = [],
    mvAt = 0;
  function mvOpen(list, k) {
    MV = list;
    var box = $('#jmMv');
    if (!box) {
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div class="jm-gal jm-mv" id="jmMv" role="dialog" aria-modal="true" aria-label="A visitor’s photo or video" hidden><figure><div class="jm-mv-b"></div><figcaption></figcaption></figure>' +
          '<button type="button" class="jm-gal-x" data-mv="x" aria-label="Close">×</button>' +
          '<button type="button" class="jm-gal-p" data-mv="p" aria-label="Previous">‹</button>' +
          '<button type="button" class="jm-gal-n" data-mv="n" aria-label="Next">›</button></div>'
      );
      box = $('#jmMv');
      box.addEventListener('click', function (e) {
        var a = e.target.closest('[data-mv]');
        if (a) {
          var v = a.getAttribute('data-mv');
          if (v === 'x') return mvClose();
          if (v === 'p' || v === 'n') return mvShow(mvAt + (v === 'n' ? 1 : -1));
          if (v === 'r') {
            var m = MV[mvAt];
            fetch(ACC + '/finds/report', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: m.id }),
            }).catch(function () {});
            a.outerHTML = '<span>Thank you. The team will look at it.</span>';
          }
          return;
        }
        if (e.target === box) mvClose();
      });
      document.addEventListener('keydown', function (e) {
        if (box.hidden) return;
        if (e.key === 'Escape') mvClose();
        else if (e.key === 'ArrowRight') mvShow(mvAt + 1);
        else if (e.key === 'ArrowLeft') mvShow(mvAt - 1);
      });
    }
    box.hidden = false;
    mvShow(k);
  }
  function mvShow(k) {
    var box = $('#jmMv');
    mvAt = (k + MV.length) % MV.length;
    var m = MV[mvAt];
    box.querySelector('.jm-mv-b').innerHTML =
      m.k === 'video'
        ? '<video src="' + esc(m.u) + '" controls autoplay playsinline preload="auto"></video>'
        : '<img src="' + esc(m.u) + '" alt="' + esc(m.cap || 'A visitor’s photo') + '">';
    box.querySelector('figcaption').innerHTML =
      (m.cap ? '<b>' + esc(m.cap) + '</b>' : '') +
      '<small>' +
      (m.k === 'video' ? 'Video' : 'Photo') +
      ' by ' +
      esc(m.by) +
      (m.n > 1 ? ' · has added ' + m.n + ' places' : '') +
      (m.at ? ' · ' + esc(ago(m.at)) : '') +
      ' · <button type="button" class="jm-mv-r" data-mv="r">Report</button></small>';
    box.querySelector('[data-mv="p"]').hidden = box.querySelector('[data-mv="n"]').hidden = MV.length < 2;
  }
  function mvClose() {
    var box = $('#jmMv');
    if (!box) return;
    var v = box.querySelector('video');
    v && v.pause();
    box.querySelector('.jm-mv-b').innerHTML = '';
    box.hidden = true;
  }
  // adding one: signed in (the same account as the Discussion and God's Word); a photo is made smaller on the phone
  // first, a video goes as it is (up to 400 MB); the team approves it before anyone else sees it
  var ACCT = null;
  function account() {
    try {
      var a = JSON.parse(localStorage.getItem('htg.chat') || '{}');
      return a && a.token ? a : ACCT;
    } catch (e) {
      return ACCT;
    }
  }
  function shrink(file) {
    return new Promise(function (ok) {
      if (!/^image\//.test(file.type) || !window.createImageBitmap) return ok(file);
      createImageBitmap(file)
        .then(function (bm) {
          var s = Math.min(1, 2400 / Math.max(bm.width, bm.height)),
            c = document.createElement('canvas');
          c.width = Math.round(bm.width * s);
          c.height = Math.round(bm.height * s);
          c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
          c.toBlob(
            function (b) {
              ok(b || file);
            },
            'image/jpeg',
            0.86
          );
        })
        .catch(function () {
          ok(file);
        });
    });
  }
  // sharing a news story about the find or the place: its link, its headline, a line on why it matters here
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
  // signing in (or a new free account) right here, then straight on to what they were adding: the map stays on the
  // same stop (24 Nov 2026). The same account as the Discussion and God's Word (accounts/chat.js).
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
  function newsOpen(tg) {
    var name = tg.name || tg.pn || '',
      box = upBox(),
      inn = box.querySelector('.jm-up-in'),
      a = account();
    if (!a)
      return signInFirst(inn, 'Share a news story', name, function () {
        newsOpen(tg);
      });
    inn.innerHTML =
      '<h3 id="jmUpH">Share a news story</h3><p class="jm-up-f">' +
      esc(name) +
      '</p><form>' +
      '<label>The story’s link<input name="url" type="url" inputmode="url" required placeholder="https://…"></label>' +
      '<label>Its headline<input name="title" maxlength="200" required></label>' +
      '<label>Why it matters here <small>(optional)</small><input name="note" maxlength="300"></label>' +
      '<p class="jm-up-note">News from museums, universities, excavation teams, archaeology magazines and trusted newspapers, please. The team looks at each one before it’s shown.</p>' +
      '<p class="jm-up-msg" role="status"></p><button type="submit" class="jm-up-go">Share it</button></form>';
    var form = inn.querySelector('form'),
      msg = inn.querySelector('.jm-up-msg');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var go = form.querySelector('.jm-up-go');
      go.disabled = true;
      msg.textContent = 'Sending…';
      var body = { url: form.url.value.trim(), title: form.title.value.trim(), note: form.note.value.trim() };
      if (tg.find) body.find = tg.find;
      else {
        body.place = tg.place;
        body.pn = tg.pn;
      }
      fetch(ACC + '/finds/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.token },
        body: JSON.stringify(body),
      })
        .then(function (r) {
          return r.json().then(function (j) {
            if (!r.ok) throw new Error(j.error || 'That didn’t go through. Try again.');
            inn.innerHTML =
              '<h3 id="jmUpH">Thank you!</h3><p>Your story is with the team. Once they’ve looked at it, it will be here for everyone who visits ' +
              esc(name || 'this place') +
              ' on the map.</p><button type="button" class="jm-up-go" data-upx>Done</button>';
          });
        })
        .catch(function (er) {
          go.disabled = false;
          msg.textContent = er.message || 'That didn’t go through. Try again.';
        });
    });
  }
  function upOpen(tg) {
    var name = tg.name || tg.pn || '',
      box = upBox(),
      a = account(),
      inn = box.querySelector('.jm-up-in');
    if (!a)
      return signInFirst(inn, 'Add your photo or video', name, function () {
        upOpen(tg);
      });
    inn.innerHTML =
      '<h3 id="jmUpH">Add your photo or video</h3><p class="jm-up-f">' +
      esc(name) +
      '</p><form><label class="jm-up-file"><input type="file" name="f" accept="image/jpeg,image/png,image/webp,image/heic,image/*,video/mp4,video/quicktime,video/webm" required><span>Choose a photo or video</span></label>' +
      '<label>A caption <small>(what it shows, and when you were there)</small><input name="cap" maxlength="240" placeholder="The steps of the pool, June 2026"></label>' +
      '<label class="jm-up-ck"><input type="checkbox" name="own" required> I took this myself at this place (or have the owner’s permission), anyone who can be recognized in it agreed, and I give Heart Turn Global permission to show and share it, as the <a href="/sharing-terms/" target="_blank" rel="noopener">sharing terms</a> say.</label>' +
      '<p class="jm-up-note">Only places and finds, please: no children, and no faces of people who didn’t agree. The team looks at every one before it’s shown. Videos up to 400 MB (about 3 minutes from a phone).</p>' +
      '<div class="jm-up-bar" hidden><i></i></div><p class="jm-up-msg" role="status"></p>' +
      '<button type="submit" class="jm-up-go">Send it</button></form>';
    var form = inn.querySelector('form'),
      msg = inn.querySelector('.jm-up-msg'),
      bar = inn.querySelector('.jm-up-bar'),
      fileIn = form.f;
    fileIn.addEventListener('change', function () {
      var f = fileIn.files[0];
      form.querySelector('.jm-up-file span').textContent = f ? f.name : 'Choose a photo or video';
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = fileIn.files[0];
      if (!f) return;
      var video = /^video\//.test(f.type) || /\.(mp4|mov|webm)$/i.test(f.name);
      if (video && f.size > 400e6) {
        msg.textContent = 'That video is too big (400 MB at most). Trim it on your phone and try again.';
        return;
      }
      var go = form.querySelector('.jm-up-go');
      go.disabled = true;
      msg.textContent = video ? 'Sending…' : 'Getting it ready…';
      (video ? Promise.resolve(f) : shrink(f)).then(function (blob) {
        var type = blob.type || (video ? (/\.mov$/i.test(f.name) ? 'video/quicktime' : 'video/mp4') : 'image/jpeg');
        if (!video && !/^image\/(jpeg|png|webp)$/.test(type)) type = 'image/jpeg';
        var x = new XMLHttpRequest();
        x.open(
          'POST',
          ACC +
            '/finds/upload?' +
            (tg.find
              ? 'find=' + encodeURIComponent(tg.find)
              : 'place=' + encodeURIComponent(tg.place) + '&pn=' + encodeURIComponent(tg.pn)) +
            '&kind=' +
            (video ? 'video' : 'photo') +
            '&cap=' +
            encodeURIComponent(form.cap.value.trim()) +
            '&terms=1'
        );
        x.setRequestHeader('Authorization', 'Bearer ' + a.token);
        x.setRequestHeader('Content-Type', type);
        bar.hidden = false;
        x.upload.onprogress = function (ev) {
          if (ev.lengthComputable) {
            bar.firstChild.style.width = Math.round((ev.loaded / ev.total) * 100) + '%';
            msg.textContent = 'Sending… ' + Math.round((ev.loaded / ev.total) * 100) + '%';
          }
        };
        x.onload = function () {
          var j = {};
          try {
            j = JSON.parse(x.responseText);
          } catch (er) {}
          if (x.status === 200) {
            inn.innerHTML =
              '<h3 id="jmUpH">Thank you!</h3><p>Your ' +
              (video ? 'video' : 'photo') +
              ' is with the team. Once they’ve looked at it, it will be here for everyone who visits ' +
              esc(name || 'this place') +
              ' on the map.</p><button type="button" class="jm-up-go" data-upx>Done</button>';
          } else {
            go.disabled = false;
            bar.hidden = true;
            msg.textContent = j.error || 'That didn’t go through. Try again.';
          }
        };
        x.onerror = function () {
          go.disabled = false;
          bar.hidden = true;
          msg.textContent = 'The connection dropped. Try again when you have signal.';
        };
        x.send(blob);
      });
    });
  }
  // ---------- the social side (24 Nov 2026): share a stop or a find, "I've been here", the latest from visitors ----------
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
  function beenMine(k) {
    try {
      return !!(JSON.parse(localStorage.getItem('htg.been') || '{}') || {})[k];
    } catch (e) {
      return false;
    }
  }
  function beenSet(k, pn) {
    try {
      var o = JSON.parse(localStorage.getItem('htg.been') || '{}') || {};
      o[k] = { at: Date.now(), pn: pn || '' };
      localStorage.setItem('htg.been', JSON.stringify(o));
    } catch (e) {}
  }
  function beenUnset(k) {
    try {
      var o = JSON.parse(localStorage.getItem('htg.been') || '{}') || {};
      delete o[k];
      localStorage.setItem('htg.been', JSON.stringify(o));
    } catch (e) {}
  }
  // ---------- plan a visit (27 Nov 2026, Pastor Anthony: "plan my holy land visit"): the places someone wants to
  // see, kept on this device, a tap away on every stop; the list opens from the stop, the tool rail or the passport,
  // and its places can be shown on the map as small stars (off unless they ask) ----------
  var PLANK = 'htg.visitplan',
    planLayer = null,
    planShow = false;
  try {
    planShow = localStorage.getItem(PLANK + '.map') === '1';
  } catch (e) {
    /* private browsing */
  }
  function planGet() {
    try {
      return JSON.parse(localStorage.getItem(PLANK) || '{}') || {};
    } catch (e) {
      return {};
    }
  }
  function planPut(o) {
    try {
      localStorage.setItem(PLANK, JSON.stringify(o));
    } catch (e) {
      /* private browsing: kept for this visit only */
    }
    planMarks();
  }
  function planList() {
    var o = planGet();
    return Object.keys(o)
      .map(function (k) {
        return { k: k, pn: o[k].pn, ll: o[k].ll, from: o[k].from || '', at: o[k].at || 0 };
      })
      .sort(function (a, b) {
        return a.at - b.at;
      });
  }
  function planMarks() {
    if (!map) return;
    if (planLayer) map.removeLayer(planLayer);
    planLayer = null;
    if (!planShow) return;
    planLayer = L.layerGroup(
      planList()
        .filter(function (x) {
          return x.ll;
        })
        .map(function (x) {
          return L.marker(x.ll, {
            icon: L.divIcon({
              className: '',
              html: '<span class="jm-planpin" title="' + esc(x.pn) + ' (on your visit plan)">★</span>',
              iconSize: [18, 18],
              iconAnchor: [9, 9],
            }),
            keyboard: false,
            zIndexOffset: -500,
          }).on('click', function () {
            location.hash = 'go=' + encodeURIComponent(x.k);
          });
        })
    ).addTo(map);
  }
  function planOpen() {
    var box = upBox(),
      inn = box.querySelector('.jm-up-in');
    function draw() {
      var list = planList();
      inn.innerHTML =
        '<h3 id="jmUpH">My Holy Land visit plan</h3>' +
        (list.length
          ? '<p class="jm-up-note">The places you want to see, in the order you added them. Tap one to see it on the map.</p><ol class="jm-plan">' +
            list
              .map(function (x) {
                return (
                  '<li><button type="button" class="jm-plan-go" data-plgo="' +
                  esc(x.k) +
                  '"><b>' +
                  esc(x.pn) +
                  '</b>' +
                  (x.from ? '<small>' + esc(x.from) + '</small>' : '') +
                  '</button><button type="button" class="jm-plan-x" data-plx="' +
                  esc(x.k) +
                  '" aria-label="Take ' +
                  esc(x.pn) +
                  ' off your plan" title="Take it off your plan">×</button></li>'
                );
              })
              .join('') +
            '</ol><div class="jm-fd-adds"><button type="button" class="jm-up-go" data-plshare>Share my plan</button><button type="button" class="jm-fd-add" data-plmap aria-pressed="' +
            planShow +
            '">' +
            (planShow ? 'Hide the stars on the map' : 'Show them on the map') +
            '</button></div>'
          : '<p class="jm-up-note">Nothing here yet. On any stop with a real place, tap <b>Plan to visit</b> and it’s kept here: your list for a trip to Israel, Jordan, Egypt, Turkey, Greece or Rome.</p>') +
        '<p class="jm-up-note muted">Kept on this device.</p><p class="jm-up-msg" role="status"></p>';
    }
    draw();
    inn.onclick = function (e) {
      var go = e.target.closest('[data-plgo]'),
        x = e.target.closest('[data-plx]');
      if (go) {
        box.hidden = true;
        location.hash = 'go=' + encodeURIComponent(go.getAttribute('data-plgo'));
        return;
      }
      if (x) {
        var o = planGet();
        delete o[x.getAttribute('data-plx')];
        planPut(o);
        draw();
        fillActs(at);
        return;
      }
      if (e.target.closest('[data-plmap]')) {
        planShow = !planShow;
        try {
          localStorage.setItem(PLANK + '.map', planShow ? '1' : '0');
        } catch (er) {
          /* private browsing */
        }
        planMarks();
        draw();
        return;
      }
      var sh = e.target.closest('[data-plshare]');
      if (sh) {
        var text =
          'My Holy Land visit plan:\n' +
          planList()
            .map(function (x, i) {
              return i + 1 + '. ' + x.pn;
            })
            .join('\n') +
          '\n\nPlanned on the Interactive Bible: https://www.heartturnglobal.org/interactive-bible/';
        if (navigator.share) navigator.share({ title: 'My Holy Land visit plan', text: text }).catch(function () {});
        else if (navigator.clipboard)
          navigator.clipboard.writeText(text).then(function () {
            inn.querySelector('.jm-up-msg').textContent = 'Copied: paste it in a message or email.';
          });
      }
    };
  }
  function fillActs(i) {
    var st = J[who].stops[i],
      box = $('#jmCard [data-acts]');
    if (!box || !st) return;
    var real = st.ll && !/^Before Creation/.test(st.n),
      pk = real ? placeKey(st) : '',
      key = 'p:' + pk,
      pn = st.n.replace(/\s*\([^)]*\)\s*$/, '') || st.n;
    var draw = function (n) {
      if (at !== i) return;
      var mine = beenMine(key);
      box.innerHTML =
        (real
          ? '<button type="button" class="jm-act jm-been' +
            (mine ? ' on' : '') +
            '" data-been aria-pressed="' +
            mine +
            '"' +
            (mine ? ' title="Tapped by mistake? Tap to take it back"' : '') +
            '>' +
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>' +
            (mine ? 'You’ve been here ✓' : 'I’ve been here') +
            (n ? ' <b>' + n + '</b>' : '') +
            (mine ? '<span class="jm-been-u">Undo</span>' : '') +
            '</button>'
          : '') +
        (real
          ? '<button type="button" class="jm-act jm-plan-b' +
            (planGet()[key] ? ' on' : '') +
            '" data-plan aria-pressed="' +
            !!planGet()[key] +
            '" title="' +
            (planGet()[key]
              ? 'On your visit plan: tap to see the plan'
              : 'Keep this place on your list of places to visit') +
            '"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/>' +
            (planGet()[key] ? '<path d="M9 10l2 2 4-4"/>' : '<path d="M12 7v6M9 10h6"/>') +
            '</svg>' +
            (planGet()[key] ? 'On my visit plan' : 'Plan to visit') +
            '</button>'
          : '') +
        '<button type="button" class="jm-act" data-stshare><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>Share</button>' +
        (KIDS || !window.HTGGroups
          ? ''
          : '<button type="button" class="jm-act jm-act-g" data-stgroup><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5"/></svg>With my group</button>');
      var bb = box.querySelector('[data-been]');
      bb &&
        bb.addEventListener('click', function () {
          var me = account(),
            hd = { 'Content-Type': 'application/json' },
            off = beenMine(key);
          if (me) hd.Authorization = 'Bearer ' + me.token;
          // tapped by mistake: tap again to take it back
          if (off) {
            beenUnset(key);
            draw(Math.max(0, (n || 0) - 1));
            fetch(ACC + '/finds/unbeen', { method: 'POST', headers: hd, body: JSON.stringify({ place: pk, pn: pn }) })
              .then(function (r) {
                return r.json();
              })
              .then(function (j) {
                if (j && typeof j.n === 'number') {
                  if (FEED)
                    FEED.then(function (FD) {
                      (FD.been = FD.been || {})[key] = j.n;
                    });
                  draw(j.n);
                }
              })
              .catch(function () {});
            return;
          }
          beenSet(key, pn);
          draw((n || 0) + 1);
          fetch(ACC + '/finds/been', {
            method: 'POST',
            headers: hd,
            body: JSON.stringify({ place: pk, pn: pn }),
          })
            .then(function (r) {
              return r.json();
            })
            .then(function (j) {
              if (j && j.n) {
                if (FEED)
                  FEED.then(function (FD) {
                    (FD.been = FD.been || {})[key] = j.n;
                  });
                draw(j.n);
              }
            })
            .catch(function () {});
        });
      var pb = box.querySelector('[data-plan]');
      pb &&
        pb.addEventListener('click', function () {
          var o = planGet();
          // already on it: the plan opens, with the place there to take off
          if (o[key]) return planOpen();
          o[key] = {
            pn: pn,
            ll: st.ll,
            from: (J[who].name || '') + (J[who].name ? ', stop ' + (i + 1) : ''),
            at: Date.now(),
          };
          planPut(o);
          draw(n);
          var t = $('#jmFlash');
          if (t) {
            t.innerHTML = '';
            t.appendChild(document.createTextNode(pn + ' is on your visit plan. '));
            var a = document.createElement('button');
            a.type = 'button';
            a.className = 'jm-flash-a';
            a.textContent = 'See my plan';
            a.addEventListener('click', planOpen);
            t.appendChild(a);
            t.hidden = false;
            clearTimeout(flashT);
            flashT = setTimeout(function () {
              t.hidden = true;
            }, 5000);
          }
        });
      var sg = box.querySelector('[data-stgroup]');
      sg &&
        sg.addEventListener('click', function () {
          groupShare({
            k: real ? 'place' : 'stop',
            t: pn,
            s: (J[who].name ? J[who].name + ' · ' : '') + (J[who].title || ''),
            u: real
              ? '/interactive-bible/#go=' + encodeURIComponent(key)
              : '/interactive-bible/#' + who + '-' + (i + 1),
          });
        });
      box.querySelector('[data-stshare]').addEventListener('click', function (e) {
        shareIt(
          '/interactive-bible/s/' + who + '/' + (i + 1) + '/',
          pn + ' · ' + (J[who].title || '') + ' · Interactive Bible',
          e.currentTarget
        );
      });
    };
    draw(0);
    if (real)
      feedGet().then(function (FD) {
        draw((FD.been && FD.been[key]) || 0);
      });
  }
  // a find or a place, wherever it is on the map: the stop to show it (this person's journey first)
  function goKey(key) {
    return finds().then(function (F) {
      var ids = [who].concat(
          Object.keys(J).filter(function (k) {
            return k !== who;
          })
        ),
        f =
          key.indexOf('p:') === 0
            ? null
            : F.filter(function (x) {
                return x.id === key;
              })[0];
      for (var a = 0; a < ids.length; a++) {
        var S = J[ids[a]].stops;
        for (var i = 0; i < S.length; i++) {
          var ok = f
            ? findsAt(F, S[i]).some(function (x) {
                return x.id === key;
              })
            : S[i].ll && 'p:' + placeKey(S[i]) === key;
          if (ok) {
            if (ids[a] === who) pick(i, { fly: true });
            else choose(ids[a], i);
            return true;
          }
        }
      }
      return false;
    });
  }
  // the latest from visitors, along the top: photos, videos and stories, each with its place; tap one to go there.
  // Nothing to show: an invitation to add a photo (nothing made up)
  function latestStrip() {
    var bar = $('#jmLatest');
    if (!bar) return;
    feedGet().then(function (FD) {
      var L = (FD.latest || []).filter(function (x) {
        return x.k === 'news' ? /^https:\/\//.test(x.u) : PUB.test(x.u || '');
      });
      bar.innerHTML =
        '<span class="jm-lt-h">From visitors</span>' +
        '<button type="button" class="jm-lt jm-lt-album" data-ltalbum><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="2"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-8 8"/></svg>Album</button>' +
        (L.length
          ? L.map(function (x, k) {
              return (
                '<button type="button" class="jm-lt" data-lt="' +
                k +
                '">' +
                (x.k === 'news'
                  ? '<i class="jm-lt-n" aria-hidden="true">📰</i>'
                  : x.k === 'video'
                    ? '<i class="jm-lt-v" aria-hidden="true">▶</i>'
                    : '<img src="' + esc(x.u) + '" alt="" loading="lazy">') +
                '<span><b>' +
                esc(x.by) +
                '</b> · ' +
                esc(x.name) +
                '</span></button>'
              );
            }).join('')
          : '<button type="button" class="jm-lt jm-lt-first" data-ltfirst>Been to a Bible place? Add a photo</button>');
      bar.hidden = false;
      phoneLatest(L.length);
      bar.querySelectorAll('[data-lt]').forEach(function (b) {
        b.addEventListener('click', function () {
          var x = L[+b.getAttribute('data-lt')];
          goKey(x.key).then(function () {
            if (x.k === 'news') window.open(x.u, '_blank', 'noopener');
            else mvOpen([x], 0);
          });
        });
      });
      bar.querySelector('[data-ltalbum]').addEventListener('click', function () {
        albumOpen();
      });
      var fb = bar.querySelector('[data-ltfirst]');
      fb &&
        fb.addEventListener('click', function () {
          var st = J[who].stops[at];
          if (!st || !st.ll || /^Before Creation/.test(st.n)) {
            var S = J[who].stops,
              k = 0;
            while (k < S.length && (!S[k].ll || /^Before Creation/.test(S[k].n))) k++;
            if (k >= S.length) return;
            pick(k, { fly: true });
            st = S[k];
          }
          var pn = st.n.replace(/\s*\([^)]*\)\s*$/, '') || st.n;
          upOpen({ place: placeKey(st), pn: pn, name: pn });
        });
    });
  }
  setTimeout(latestStrip, 800);
  // the album (26 Nov 2026, Pastor Anthony): every photo and video visitors have added, from every place, newest
  // first; tap one to see it, or go to its place on the map
  function albumOpen() {
    var box = upBox(),
      inn = box.querySelector('.jm-up-in');
    inn.parentNode.classList.add('jm-up-gp');
    inn.innerHTML = '<h3 id="jmUpH">The album</h3><p class="jm-up-msg">Opening…</p>';
    feedGet().then(function (FD) {
      var A = [];
      Object.keys(FD.media || {}).forEach(function (k) {
        (FD.media[k] || []).forEach(function (m) {
          if (PUB.test(m.u || '')) A.push(Object.assign({ key: m.key || k }, m));
        });
      });
      A.sort(function (a, b) {
        return (b.at || 0) - (a.at || 0);
      });
      inn.innerHTML =
        '<h3 id="jmUpH">The album</h3>' +
        '<p class="jm-al-lede">Photos and videos visitors have added from the Bible’s places.</p>' +
        (A.length
          ? '<div class="jm-al">' +
            A.map(function (m, i) {
              return (
                '<figure><button type="button" class="jm-al-p" data-al="' +
                i +
                '" aria-label="' +
                esc(
                  (m.k === 'video' ? 'Video' : 'Photo') + (m.name ? ' at ' + m.name : '') + (m.by ? ', by ' + m.by : '')
                ) +
                '">' +
                (m.k === 'video'
                  ? '<video src="' +
                    esc(m.u) +
                    '#t=0.5" preload="metadata" muted playsinline></video><i aria-hidden="true">▶</i>'
                  : '<img src="' + esc(m.u) + '" alt="" loading="lazy">') +
                '</button><figcaption>' +
                (m.name
                  ? '<button type="button" class="jm-al-go" data-algo="' + i + '">📍 ' + esc(m.name) + '</button>'
                  : '') +
                (m.by ? '<small>by ' + esc(m.by) + '</small>' : '') +
                '</figcaption></figure>'
              );
            }).join('') +
            '</div>'
          : '<p class="jm-gp-empty">Been to a Bible place? Add a photo.</p>') +
        '<div class="jm-fd-adds"><button type="button" class="jm-up-go" data-aladd>＋ Add a photo or video</button></div>';
      inn.querySelectorAll('[data-al]').forEach(function (b) {
        b.addEventListener('click', function () {
          mvOpen(A, +b.getAttribute('data-al'));
        });
      });
      inn.querySelectorAll('[data-algo]').forEach(function (b) {
        b.addEventListener('click', function () {
          $('#jmUp').hidden = true;
          goKey(A[+b.getAttribute('data-algo')].key);
        });
      });
      inn.querySelector('[data-aladd]').addEventListener('click', function () {
        $('#jmUp').hidden = true;
        var fb = $('#jmLatest [data-ltfirst]');
        if (fb) return fb.click();
        var st = J[who].stops[at];
        if (st && st.ll && !/^Before Creation/.test(st.n)) {
          var pn = st.n.replace(/\s*\([^)]*\)\s*$/, '') || st.n;
          upOpen({ place: placeKey(st), pn: pn, name: pn });
        }
      });
    });
  }

  // ---------- the passport (26 Nov 2026): the Bible places you've been and what you've added, and your trip group:
  // a church's Holy Land trip, a family, a class; one album of what they saw, at a link of its own ----------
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
  }
  // what this browser marked before signing in goes into the passport, once
  function syncBeen() {
    var o = {};
    try {
      o = JSON.parse(localStorage.getItem('htg.been') || '{}') || {};
    } catch (e) {}
    var L = Object.keys(o)
      .filter(function (k) {
        return k.indexOf('p:') === 0 && !(o[k] && o[k].synced);
      })
      .map(function (k) {
        return { place: k.slice(2), pn: (o[k] && o[k].pn) || '', at: (o[k] && o[k].at) || +o[k] || 0 };
      });
    if (!L.length) return Promise.resolve();
    return api('POST', '/finds/passport/sync', { places: L }).then(function () {
      L.forEach(function (x) {
        o['p:' + x.place] = { at: x.at, pn: x.pn, synced: 1 };
      });
      try {
        localStorage.setItem('htg.been', JSON.stringify(o));
      } catch (e) {}
    });
  }
  function passOpen(joinCode) {
    var box = upBox(),
      inn = box.querySelector('.jm-up-in');
    if (!account())
      return signInFirst(inn, joinCode ? 'Join the trip group' : 'Your Bible passport', '', function () {
        passOpen(joinCode);
      });
    inn.innerHTML = '<h3 id="jmUpH">Your Bible passport</h3><p class="jm-up-msg">Opening…</p>';
    syncBeen()
      .catch(function () {})
      .then(function () {
        return joinCode ? api('POST', '/finds/trip/join', { code: joinCode }) : null;
      })
      .then(function () {
        return api('GET', '/finds/passport');
      })
      .then(function (P) {
        passDraw(inn, P);
      })
      .catch(function (er) {
        inn.innerHTML = '<h3 id="jmUpH">Your Bible passport</h3><p class="jm-up-msg">' + esc(er.message) + '</p>';
      });
  }
  var passPic = null; // the passport's picture, made as soon as it opens, so Share can send it at once
  function passDraw(inn, P) {
    var T = P.trip,
      HP = window.HTGPassport;
    inn.parentNode.classList.add('jm-up-pp');
    passPic = null;
    if (HP && P.places.length)
      HP.file(P).then(function (f) {
        passPic = f;
      });
    inn.innerHTML =
      '<h3 id="jmUpH" class="vh">Your Bible passport</h3>' +
      (HP ? HP.html(P, { own: true }) : '<p class="jm-ps-n"><b>' + P.places.length + '</b> places</p>') +
      (P.waiting
        ? '<p class="jm-up-note">' +
          P.waiting +
          ' of your photos or stories ' +
          (P.waiting === 1 ? 'is' : 'are') +
          ' waiting for the team, and will show here once approved.</p>'
        : '') +
      (P.places.length
        ? '<div class="jm-ps-sh"><button type="button" class="jm-up-go" data-psshare>Share my passport</button>' +
          '<p class="jm-ps-pv">' +
          (P.pub
            ? 'Anyone with the link sees your first name, places and approved photos. <button type="button" class="jm-ps-lk" data-pspriv>Make it private</button>'
            : 'Private: only you can see it. Sharing makes a link that shows your first name, places and approved photos.') +
          '</p><div class="jm-ps-out"></div></div>'
        : '') +
      '<hr class="jm-ps-hr"><h4 class="jm-ps-h">Places to visit</h4><p class="jm-up-note">' +
      (planList().length
        ? planList().length + (planList().length === 1 ? ' place' : ' places') + ' on your visit plan. '
        : 'Tap <b>Plan to visit</b> on any stop to build a list for your trip. ') +
      '<button type="button" class="jm-ps-lk" data-psplan>My visit plan</button></p>' +
      '<hr class="jm-ps-hr"><h4 class="jm-ps-h">Trip group</h4>' +
      (T
        ? '<p><b>' +
          esc(T.name) +
          '</b> · ' +
          T.members.length +
          ' ' +
          (T.members.length === 1 ? 'person' : 'people') +
          ' (' +
          esc(T.members.slice(0, 8).join(', ')) +
          (T.members.length > 8 ? '…' : '') +
          ')<br><span class="muted">Code ' +
          esc(T.code) +
          '. Photos you add now go in the trip’s album too.</span></p>' +
          '<div class="jm-fd-adds"><button type="button" class="jm-up-go" data-trtalk>The group’s conversation</button><button type="button" class="jm-fd-add" data-trinv>Invite people</button>' +
          '<a class="jm-fd-add" href="/interactive-bible/trip/#' +
          esc(T.code) +
          '" target="_blank" rel="noopener">The trip’s album</a>' +
          '<button type="button" class="jm-fd-add" data-trleave>Leave the group</button></div>'
        : '<p class="jm-up-note">Going with your church, family or class? Start a group: everyone’s photos go in one album, with every place you saw.</p>' +
          '<form data-trnew class="jm-ps-f"><input name="name" maxlength="80" placeholder="Grace Church Holy Land 2027" aria-label="The trip’s name"><button type="submit" class="jm-fd-add">Start a trip group</button></form>' +
          '<form data-trjoin class="jm-ps-f"><input name="code" maxlength="6" placeholder="ABC123" aria-label="A trip code" autocapitalize="characters"><button type="submit" class="jm-fd-add">Join with a code</button></form>') +
      '<p class="jm-up-msg" role="status"></p>';
    var pl = inn.querySelector('[data-psplan]');
    if (pl) pl.addEventListener('click', planOpen);
    var msg = inn.querySelector('.jm-up-msg'),
      redo = function () {
        api('GET', '/finds/passport')
          .then(function (Q) {
            passDraw(inn, Q);
          })
          .catch(function (er) {
            msg.textContent = er.message;
          });
      };
    inn.querySelectorAll('[data-ppgo]').forEach(function (b) {
      b.addEventListener('click', function () {
        var x = P.places[+b.getAttribute('data-ppgo')];
        $('#jmUp').hidden = true;
        goKey(x.key);
      });
    });
    inn.querySelectorAll('[data-ppm]').forEach(function (b) {
      b.addEventListener('click', function () {
        mvOpen(P.media, +b.getAttribute('data-ppm'));
      });
    });
    var pv = inn.querySelector('[data-pspriv]');
    pv &&
      pv.addEventListener('click', function () {
        api('POST', '/finds/passport/settings', { pub: false }).then(redo, function (er) {
          msg.textContent = er.message;
        });
      });
    var sh = inn.querySelector('[data-psshare]');
    sh &&
      sh.addEventListener('click', function () {
        var url = 'https://www.heartturnglobal.org/interactive-bible/passport/#' + P.pid,
          text =
            'My Bible passport: ' + P.places.length + ' Bible place' + (P.places.length === 1 ? '' : 's') + ' so far.',
          out = inn.querySelector('.jm-ps-out');
        // the picture goes with the link (phones: the share sheet; computers: shown here to save, link copied)
        function send() {
          var f = passPic,
            // a share sheet that won't open (the tap was too long ago) shows the picture and link here instead
            no = function (e) {
              if (e && e.name !== 'AbortError') show();
            };
          if (f && navigator.canShare && navigator.canShare({ files: [f] }))
            return navigator
              .share({ files: [f], title: P.name + '’s Bible passport', text: text + ' ' + url })
              .catch(no);
          if (navigator.share)
            return navigator.share({ title: P.name + '’s Bible passport', text: text, url: url }).catch(no);
          show();
        }
        function show() {
          var f = passPic,
            u = f ? URL.createObjectURL(f) : '';
          out.innerHTML =
            (u ? '<img class="pp-card" src="' + u + '" alt="Your Bible passport card">' : '') +
            '<div class="jm-fd-adds">' +
            (u ? '<a class="jm-fd-add" href="' + u + '" download="bible-passport.png">Save the picture</a>' : '') +
            '<button type="button" class="jm-fd-add" data-pscopy>Copy the link</button></div>';
          out.querySelector('[data-pscopy]').addEventListener('click', function (e) {
            navigator.clipboard &&
              navigator.clipboard.writeText(url).then(function () {
                e.target.textContent = 'Link copied ✓';
              });
          });
        }
        if (P.pub) return send();
        sh.disabled = true;
        api('POST', '/finds/passport/settings', { pub: true })
          .then(function () {
            P.pub = true;
            sh.disabled = false;
            inn.querySelector('.jm-ps-pv').innerHTML =
              'Anyone with the link sees your first name, places and approved photos. <button type="button" class="jm-ps-lk" data-pspriv>Make it private</button>';
            inn.querySelector('[data-pspriv]').addEventListener('click', function () {
              api('POST', '/finds/passport/settings', { pub: false }).then(redo);
            });
            send();
          })
          .catch(function (er) {
            sh.disabled = false;
            msg.textContent = er.message;
          });
      });
    var tk = inn.querySelector('[data-trtalk]');
    tk &&
      tk.addEventListener('click', function () {
        groupsOpen('trip:' + T.id);
      });
    var inv = inn.querySelector('[data-trinv]');
    inv &&
      inv.addEventListener('click', function () {
        shareIt('/interactive-bible/?trip=' + T.code, 'Join “' + T.name + '” on the Interactive Bible', inv);
      });
    var lv = inn.querySelector('[data-trleave]');
    lv &&
      lv.addEventListener('click', function () {
        api('POST', '/finds/trip/leave').then(redo, function (er) {
          msg.textContent = er.message;
        });
      });
    [
      ['[data-trnew]', '/finds/trip/new', 'name'],
      ['[data-trjoin]', '/finds/trip/join', 'code'],
    ].forEach(function (f) {
      var form = inn.querySelector(f[0]);
      form &&
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var body = {};
          body[f[2]] = form[f[2]].value.trim();
          msg.textContent = 'One moment…';
          api('POST', f[1], body).then(redo, function (er) {
            msg.textContent = er.message;
          });
        });
    });
  }
  /* ---------- groups: assets/groups.js (the same Groups window as God's Word); the map's own ways for it ---------- */
  function groupsOpen(sel) {
    window.HTGGroups && window.HTGGroups.open(sel);
  }
  function groupShare(ref) {
    window.HTGGroups && window.HTGGroups.share(ref);
  }
  if (window.HTGGroups) {
    window.HTGGroups.hooks.go = function (key) {
      var b = $('#jmUp');
      if (b) b.hidden = true;
      goKey(key);
    };
    window.HTGGroups.hooks.trip = function () {
      passOpen();
    };
  }
  var psBtn = document.querySelector('[data-passport]');
  psBtn &&
    psBtn.addEventListener('click', function () {
      passOpen();
    });
  // an invitation link: /interactive-bible/?trip=ABC123
  (function () {
    var m = /[?&]trip=([A-Za-z0-9]{6})\b/.exec(location.search);
    if (m)
      setTimeout(function () {
        passOpen(m[1].toUpperCase());
      }, 1200);
    // /interactive-bible/?passport=1: the passport (from God's Word's "Start a trip group")
    else if (/[?&]passport=1\b/.test(location.search))
      setTimeout(function () {
        passOpen();
      }, 1200);
  })();
  function fillFinds(i) {
    var st = J[who].stops[i];
    Promise.all([finds(), photos()]).then(function (r) {
      var F = r[0],
        P = r[1],
        box = $('#jmCard [data-finds]');
      if (!box || at !== i) return;
      var L2 = findsAt(F, st);
      box.innerHTML = L2.length
        ? '<p class="jm-ph-h">Finds and evidence (' +
          L2.length +
          ')</p>' +
          L2.map(function (f) {
            return findHtml(f, P);
          }).join('')
        : '';
      box.hidden = !L2.length;
      fdPhoto(box, F, P);
      fdExtras(box, F);
    });
  }
  // the person's card: everything found about them, in one list
  function whoFinds() {
    var box = $('#jmWhoIs');
    if (!box) return;
    var id = who;
    Promise.all([finds(), photos()]).then(function (r) {
      var F = r[0],
        P = r[1];
      if (id !== who) return;
      var mine = F.filter(function (f) {
        return (f.who || []).indexOf(id) >= 0;
      }).sort(function (a, b) {
        return FORDER[a.s] - FORDER[b.s];
      });
      var old = box.querySelector('.jm-wi-f');
      old && old.remove();
      if (!mine.length) return;
      box.insertAdjacentHTML(
        'beforeend',
        // the list scrolls inside its own box, under a heading that stays put, with a close button top and bottom
        // (28 Nov 2026, Pastor Anthony: "once i expand it i can never close the finds and evidence")
        '<details class="jm-wi-f"><summary><span>Finds and evidence (' +
          mine.length +
          ')</span><span class="jm-wi-fx" aria-hidden="true">Close ×</span></summary><div class="jm-wi-fl">' +
          mine
            .map(function (f) {
              return findHtml(f, P);
            })
            .join('') +
          '<button type="button" class="jm-wi-fc" data-wifc>Close finds and evidence</button></div></details>'
      );
      var det = box.querySelector('.jm-wi-f');
      det.querySelector('[data-wifc]').addEventListener('click', function () {
        det.open = false;
        det.querySelector('summary').focus();
      });
      fdPhoto(box.querySelector('.jm-wi-f'), F, P);
      fdExtras(box.querySelector('.jm-wi-f'), F);
    });
  }
  var GAL = [],
    galAt = 0;
  function galOpen(n) {
    galAt = (n + GAL.length) % GAL.length;
    var g = GAL[galAt],
      box = $('#jmGal');
    if (!box) {
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div class="jm-gal" id="jmGal" role="dialog" aria-modal="true" aria-label="Photo" hidden><figure><img alt=""><figcaption></figcaption></figure>' +
          '<button type="button" class="jm-gal-x" data-gal="x" aria-label="Close">×</button>' +
          '<button type="button" class="jm-gal-p" data-gal="p" aria-label="Previous photo">‹</button>' +
          '<button type="button" class="jm-gal-n" data-gal="n" aria-label="Next photo">›</button></div>'
      );
      box = $('#jmGal');
      box.addEventListener('click', function (e) {
        var a = e.target.closest('[data-gal]');
        if (a) {
          var k = a.getAttribute('data-gal');
          if (k === 'x') galClose();
          else galOpen(galAt + (k === 'n' ? 1 : -1));
        } else if (e.target === box) galClose();
      });
    }
    var img = box.querySelector('img');
    img.src = g.f.src;
    img.alt = g.label;
    box.querySelector('figcaption').innerHTML =
      '<b>' +
      esc(g.label) +
      '</b>' +
      (g.about ? '<span>' + esc(g.about) + '</span>' : '') +
      '<small>' +
      esc(creditText(g.f)) +
      ' · ' +
      (galAt + 1) +
      ' of ' +
      GAL.length +
      '</small>';
    box.querySelectorAll('.jm-gal-p,.jm-gal-n').forEach(function (b) {
      b.hidden = GAL.length < 2;
    });
    box.hidden = false;
    box.querySelector('.jm-gal-x').focus();
  }
  function galClose() {
    var box = $('#jmGal');
    if (box) box.hidden = true;
  }
  document.addEventListener(
    'keydown',
    function (e) {
      var box = $('#jmGal');
      if (!box || box.hidden) return;
      if (e.key === 'Escape') galClose();
      else if (e.key === 'ArrowRight') galOpen(galAt + 1);
      else if (e.key === 'ArrowLeft') galOpen(galAt - 1);
      else return;
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );
  // a photo's own description when it reads as words, not a file name ("IMG_2924", "Korinth BW 2017-10-10")
  function goodLabel(t) {
    t = String(t || '');
    return t.length >= 6 &&
      t.length <= 110 &&
      /^[\x20-\x7E\u00C0-\u017F’‘“”–—]+$/.test(t) &&
      !/\d{4}-\d{2}-\d{2}|\d{6,}|IMG|DSC|_|\bBW\b|\(\d+\)|\.jpe?g/i.test(t)
      ? t
      : '';
  }
  function fillPhotos(i) {
    var st = J[who].stops[i],
      key = st.n.replace(/ \(.*\)$/, '').trim();
    Promise.all([photos(), finds()]).then(function (r) {
      var P = r[0];
      var box = $('#jmCard [data-ph]');
      if (!box || at !== i) return;
      var list = [],
        place = P.places && P.places[key];
      [].concat(place || []).forEach(function (f) {
        if (f && SAFE.test(f.src || ''))
          list.push({
            f: f,
            label: goodLabel(f.title) || key + ' today',
            about: st.d && st.d.now ? 'Today: ' + st.d.now : '',
          });
      });
      findsAt(window.HTG_FINDS || [], st).forEach(function (f) {
        var a = P.artifacts && P.artifacts[f.id];
        if (a && SAFE.test(a.src || ''))
          list.push({ f: a, label: f.n, about: f.a + (f.where ? ' Now in: ' + f.where + '.' : '') });
      });
      GAL = list;
      var mine = list;
      box.innerHTML = list.length
        ? '<p class="jm-ph-h">Photos (' +
          list.length +
          ')</p><div class="jm-ph-s">' +
          list
            .map(function (g, n) {
              return (
                '<button type="button" class="jm-ph-t" data-photo="' +
                n +
                '" aria-label="' +
                esc(g.label) +
                '"><img src="' +
                esc(g.f.t && SAFE.test(g.f.t) ? g.f.t : g.f.src) +
                '" alt="" loading="lazy" decoding="async"><span>' +
                esc(g.label) +
                '</span></button>'
              );
            })
            .join('') +
          '</div>'
        : '';
      box.hidden = !list.length;
      if (!list.length) svPhotos(box, st, i);
      box.querySelectorAll('[data-photo]').forEach(function (b) {
        b.addEventListener('click', function () {
          GAL = mine;
          galOpen(+b.getAttribute('data-photo'));
        });
      });
    });
  }
  // "See it today": Google's satellite view and Street View of the place (Maps Embed: free; the key works only on
  // heartturnglobal.org). Not on the kids site.
  var GKEY = 'AIzaSyCrC10SHeg_m3bs2fpEOs-LSyevyOT17pA',
    LIVE_OK = /(^|\.)heartturnglobal\.org$/.test(location.hostname),
    PANO = {};
  function pano(ll) {
    var k = ll[0].toFixed(4) + ',' + ll[1].toFixed(4);
    if (!PANO[k])
      PANO[k] = fetch(
        'https://maps.googleapis.com/maps/api/streetview/metadata?radius=1500&source=outdoor&location=' +
          k +
          '&key=' +
          GKEY
      )
        .then(function (r) {
          return r.json();
        })
        .then(function (j) {
          return j && j.status === 'OK' && j.pano_id ? j.pano_id : '';
        })
        .catch(function () {
          return '';
        });
    return PANO[k];
  }
  function liveOpen(src, title, credit) {
    var box = $('#jmLive');
    if (!box) {
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div class="jm-gal jm-live" id="jmLive" role="dialog" aria-modal="true" aria-label="View" hidden><figure><iframe title="" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><figcaption></figcaption></figure>' +
          '<button type="button" class="jm-gal-x jm-live-x" aria-label="Close"><span aria-hidden="true">×</span> Close</button></div>'
      );
      box = $('#jmLive');
      box.addEventListener('click', function (e) {
        if (e.target === box || e.target.closest('.jm-gal-x')) liveClose();
      });
    }
    var f = box.querySelector('iframe');
    f.src = src;
    f.title = title;
    box.querySelector('figcaption').innerHTML =
      '<b>' + esc(title) + '</b><small>' + (credit || 'Imagery: Google Maps') + '</small>';
    // full screen: the page behind stays still, and the phone's Back button closes it like the Close box
    if (box.hidden) {
      document.documentElement.classList.add('jm-live-on');
      try {
        history.pushState({ jmLive: 1 }, '');
      } catch (e) {}
    }
    box.hidden = false;
    box.querySelector('.jm-gal-x').focus();
  }
  function liveClose(fromBack) {
    var box = $('#jmLive');
    if (!box || box.hidden) return;
    box.hidden = true;
    box.querySelector('iframe').src = 'about:blank';
    document.documentElement.classList.remove('jm-live-on');
    if (!fromBack && history.state && history.state.jmLive) history.back();
  }
  window.addEventListener('popstate', function () {
    liveClose(true);
  });
  document.addEventListener(
    'keydown',
    function (e) {
      var box = $('#jmLive');
      if (box && !box.hidden && e.key === 'Escape') {
        liveClose();
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );
  // Finds and evidence, and their news (30 Nov 2026, Pastor Anthony: "pop those webpage links up in our own hosted on
  // screen browser ... just like a video they can close back down"): the page opens full screen in the same viewer as
  // the tours, its source named at the top with a link to open it in its own tab. Some sites don't allow being shown
  // inside another site (their choice, and they block it themselves): the link at the top is the way to them then.
  // A click with Ctrl, Cmd, Shift or the middle button still opens a new tab, as links do.
  // Only sites seen to allow it (tried 30 Nov 2026): the British Museum, UNESCO, the Israel Museum, Nature,
  // ScienceDirect, the Vatican, Live Science and Smithsonian refuse to be shown inside another site, so their links
  // open in a new tab as before.
  var FRAME_OK =
    /(^|\.)(biblicalarchaeology\.org|biblearchaeology\.org|cojs\.org|ccel\.org|deadseascrolls\.org\.il|blmj\.org|timesofisrael\.com|jpost\.com|haaretz\.com|christianitytoday\.com)$/i;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-webview]');
    if (!a || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var u = a.getAttribute('href') || '';
    if (!/^https:\/\//.test(u)) return;
    var host = '';
    try {
      host = new URL(u).hostname.replace(/^www\./, '');
    } catch (er) {
      return;
    }
    if (!FRAME_OK.test(host)) return; // a site that won't show inside ours: its own tab
    e.preventDefault();
    liveOpen(
      u,
      a.getAttribute('data-wvt') || a.textContent,
      'From ' +
        esc(a.getAttribute('data-wvs') || host) +
        ' · Page not showing? <a href="' +
        esc(u) +
        '" target="_blank" rel="noopener">Open it in a new tab ↗</a>'
    );
  });
  var NO_SV = 'Street View unavailable for this location',
    NO_ZOOM = 'Map zoom unavailable for this location';
  function svOpen(id, name, heading) {
    liveOpen(
      'https://www.google.com/maps/embed/v1/streetview?fov=80&pitch=5' +
        (heading != null ? '&heading=' + heading : '') +
        '&pano=' +
        encodeURIComponent(id) +
        '&key=' +
        GKEY,
      name + ' today: Street View'
    );
  }
  /* Tour it today (renamed from "Walk it today" 28 Nov; 28 Nov 2026, Pastor Anthony: "can we incorporate these journeys... link/credit properly"): real
     walks through Bible places filmed by others, played in their own players (YouTube's and Vimeo's embeds, which
     their owners allow) or opened on their own sites, each credited, nothing copied. On the stops near them, and in
     the tool rail. Not on the kids map (no outside videos for children). */
  // the walks themselves: bible-maps/walks.js (64 places, each with how near a stop must be to show it)
  var WALKS = window.HTG_WALKS || [];
  function kmTo(a, b) {
    var r = Math.PI / 180,
      x = (b[1] - a[1]) * r * Math.cos(((a[0] + b[0]) / 2) * r),
      y = (b[0] - a[0]) * r;
    return Math.sqrt(x * x + y * y) * 6371;
  }
  function walkSrc(w) {
    return w.yt
      ? 'https://www.youtube-nocookie.com/embed/' + w.yt + '?rel=0&start=' + (w.t || 0)
      : 'https://player.vimeo.com/video/' + w.vimeo;
  }
  function walkHome(w) {
    return (
      w.url ||
      (w.yt
        ? 'https://www.youtube.com/watch?v=' + w.yt + (w.t ? '&t=' + w.t + 's' : '')
        : 'https://vimeo.com/' + w.vimeo)
    );
  }
  function walkGo(w) {
    if (w.url) return window.open(w.url, '_blank', 'noopener');
    liveOpen(
      walkSrc(w),
      w.n,
      'Video: ' +
        esc(w.by) +
        ', on ' +
        esc(w.on) +
        ' · <a href="' +
        esc(walkHome(w)) +
        '" target="_blank" rel="noopener">Watch it there</a>'
    );
  }
  function walksNote() {
    return '<p class="jm-up-note">The Via Dolorosa is the route Christians have walked since the Middle Ages; the streets of Jesus’ day lie below today’s. These films belong to the people who made them and play in their own players.</p>';
  }
  function walksOpen() {
    var box = upBox(),
      inn = box.querySelector('.jm-up-in');
    inn.innerHTML =
      '<h3 id="jmUpH">Tour it today</h3><p class="jm-up-f">' +
      WALKS.length +
      ' filmed tours of the places of the Bible.</p><ul class="jm-walks">' +
      WALKS.map(function (w, n) {
        return (
          (n === 0 || WALKS[n - 1].g !== w.g ? '<li class="jm-walks-g">' + esc(w.g) + '</li>' : '') +
          '<li><button type="button" data-wk="' +
          w.k +
          '"><b>' +
          esc(w.n) +
          '</b><span>' +
          esc(w.d) +
          '</span><small>' +
          (w.url ? 'Opens ' : 'Plays here · ') +
          esc(w.by) +
          ', ' +
          esc(w.on) +
          '</small></button></li>'
        );
      }).join('') +
      '</ul>' +
      walksNote();
    inn.querySelectorAll('[data-wk]').forEach(function (b) {
      b.addEventListener('click', function () {
        var w = WALKS.filter(function (x) {
          return x.k === b.getAttribute('data-wk');
        })[0];
        if (!w) return;
        box.hidden = true;
        if (map && w.ll) map.flyTo(w.ll, 16, { duration: 1.2 });
        walkGo(w);
      });
    });
  }
  var wkBtn = document.querySelector('[data-walks]');
  if (wkBtn) {
    if (KIDS) wkBtn.remove();
    else wkBtn.addEventListener('click', walksOpen);
  }
  function fillWalk(i) {
    var st = J[who].stops[i],
      box = $('#jmCard [data-walk]');
    if (!box) return;
    if (KIDS || !st || !st.ll || /^Before Creation/.test(st.n) || (st.yr == null && /Still to come/.test(st.w || ''))) {
      box.hidden = true;
      return;
    }
    var name = st.n
        .replace(/ \(.*\)$/, '')
        .replace(/:.*$/, '')
        .trim(),
      near = WALKS.filter(function (w) {
        return kmTo(st.ll, w.ll) <= w.r;
      }).sort(function (a, b) {
        // the nearest first, and the narrow ones (a church, a pool) before the wide ones (a whole lake, a city)
        return kmTo(st.ll, a.ll) / a.r - kmTo(st.ll, b.ll) / b.r;
      });
    box.innerHTML =
      '<p class="jm-ph-h">Tour it today</p><div class="jm-live-b">' +
      near
        .slice(0, 3)
        .map(function (w) {
          return '<button type="button" data-wk="' + w.k + '">' + esc(w.n) + '</button>';
        })
        .join('') +
      (near.length ? '<button type="button" data-wkall>More tours</button>' : '') +
      '<a class="jm-walk-yt" href="https://www.youtube.com/results?search_query=' +
      encodeURIComponent(name + ' walking tour') +
      '" target="_blank" rel="noopener">Tour videos of ' +
      esc(name) +
      ' on YouTube</a></div>';
    box.hidden = false;
    box.querySelectorAll('[data-wk]').forEach(function (b) {
      b.addEventListener('click', function () {
        walkGo(
          WALKS.filter(function (x) {
            return x.k === b.getAttribute('data-wk');
          })[0]
        );
      });
    });
    var all = box.querySelector('[data-wkall]');
    all && all.addEventListener('click', walksOpen);
  }
  function fillLive(i) {
    var st = J[who].stops[i],
      box = $('#jmCard [data-live]');
    if (!box) return;
    if (!LIVE_OK || !st.ll || /^Before Creation/.test(st.n)) {
      box.hidden = true;
      return;
    }
    var ll = st.ll,
      name = st.n.replace(/ \(.*\)$/, '').trim();
    box.innerHTML =
      '<p class="jm-ph-h">See it today</p><div class="jm-live-b">' +
      '<button type="button" data-lv="3d">3D view</button>' +
      '<button type="button" data-lv="sat">From above (satellite)</button>' +
      '<button type="button" data-lv="sv">Street View</button>' +
      '<button type="button" data-lv="map">Explore on the Google map</button></div>' +
      '<p class="jm-lv-n" role="status" hidden></p>';
    box.hidden = false;
    var note = function (t) {
      var n = box.querySelector('.jm-lv-n');
      n.textContent = t;
      n.hidden = !t;
    };
    box.querySelector('[data-lv="sat"]').addEventListener('click', function () {
      liveOpen(
        'https://www.google.com/maps/embed/v1/view?maptype=satellite&zoom=' +
          (st.a ? 10 : 15) +
          '&center=' +
          ll[0] +
          ',' +
          ll[1] +
          '&key=' +
          GKEY,
        name + ' from above, today'
      );
    });
    box.querySelector('[data-lv="3d"]').addEventListener('click', function () {
      liveOpen('/bible-maps/3d/?ll=' + ll[0] + ',' + ll[1] + (st.a ? '&r=25000' : ''), name + ' in 3D, today');
    });
    box.querySelector('[data-lv="map"]').addEventListener('click', function () {
      setBase('google');
    });
    var sv = box.querySelector('[data-lv="sv"]');
    sv.addEventListener('click', function () {
      pano(ll).then(function (id) {
        if (id) {
          note('');
          svOpen(id, name);
        } else note(NO_SV);
      });
    });
    pano(ll).then(function (id) {
      if (!id && at === i) sv.classList.add('jm-lv-off');
    });
  }
  // Google's own map in place of the Bible map: satellite and labels, tilt, zoom as far as Google's imagery goes,
  // Street View (drag the little person), and this journey's stops on it. Only on heartturnglobal.org (the key).
  var GM = null,
    gLoad = null,
    gMarks = [],
    gLine = null,
    gNoteT = 0,
    gMax = null,
    gMaxAt = {};
  function gScript() {
    if (window.google && google.maps && google.maps.Map) return Promise.resolve();
    if (!gLoad)
      gLoad = new Promise(function (ok, no) {
        window.htgGmap = function () {
          Promise.all(
            ['maps', 'marker', 'streetView'].map(function (l) {
              return google.maps.importLibrary(l);
            })
          ).then(ok, no);
        };
        var sc = document.createElement('script');
        sc.src = 'https://maps.googleapis.com/maps/api/js?key=' + GKEY + '&v=weekly&loading=async&callback=htgGmap';
        sc.async = true;
        sc.onerror = function () {
          gLoad = null;
          no(new Error('Google Maps did not load'));
        };
        document.head.appendChild(sc);
      });
    return gLoad;
  }
  function gNote(t) {
    var n = $('#jmG .jm-gnote');
    if (!n) return;
    n.textContent = t;
    n.hidden = false;
    clearTimeout(gNoteT);
    gNoteT = setTimeout(function () {
      n.hidden = true;
    }, 4000);
  }
  // past the sharpest imagery Google has here: back to it, and say so
  function gZoomCheck() {
    if (!GM || !gMax || GM.getZoom() < 13) return;
    var c = GM.getCenter(),
      k = c.lat().toFixed(2) + ',' + c.lng().toFixed(2),
      z = GM.getZoom();
    var go = function (max) {
      if (max && GM.getZoom() > max) {
        GM.setZoom(max);
        gNote(NO_ZOOM);
      }
    };
    if (gMaxAt[k] !== undefined) return go(gMaxAt[k]);
    gMax.getMaxZoomAtLatLng(c, function (r) {
      gMaxAt[k] = r && r.status === 'OK' ? r.zoom : 0;
      if (GM.getZoom() === z) go(gMaxAt[k]);
    });
  }
  function gOn(on) {
    var el = $('#jmG');
    document.documentElement.classList.toggle('jm-google', !!on);
    if (!on) {
      if (el) el.hidden = true;
      return;
    }
    if (!el) {
      $('#jmMap').insertAdjacentHTML(
        'afterend',
        '<div class="jm-map jm-gmap" id="jmG" role="region" aria-label="Google map: satellite, 3D, zoom and Street View"><div class="jm-gm" id="jmGm"></div>' +
          '<div class="jm-g-tools" role="toolbar" aria-label="See it today">' +
          '<button type="button" class="jm-gt-p" data-g3d><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 3.5 7v10l8.5 4.5 8.5-4.5V7L12 2.5Z M3.8 7.2 12 11.5l8.2-4.3 M12 11.5V21.3"/></svg>3D view</button>' +
          '<button type="button" class="jm-gt-p jm-gt-sv" data-gsv aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.6" r="2.4"/><path d="M8.6 9.2h6.8l-.9 6.3h-1.6l-.5 6h-1.8l-.5-6H9.5l-.9-6.3Z"/></svg><span>Street View</span></button>' +
          '<button type="button" class="jm-gt-b" data-gback><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Bible map</button></div>' +
          '<p class="jm-gnote" role="status" hidden></p></div>'
      );
      el = $('#jmG');
      el.querySelector('[data-g3d]').addEventListener('click', function () {
        var c = GM && GM.getCenter();
        if (c) liveOpen('/bible-maps/3d/?ll=' + c.lat().toFixed(5) + ',' + c.lng().toFixed(5), 'Here in 3D, today');
      });
      // Street View right here, without opening a stop's card: the nearest street-level photos to the map's centre
      // (26 Nov 2026). Tapped again, or Google's own ×, goes back to the map.
      el.querySelector('[data-gsv]').addEventListener('click', function (e) {
        var b = e.currentTarget,
          pan = GM && GM.getStreetView();
        if (!pan) return;
        if (pan.getVisible()) return pan.setVisible(false);
        var c = GM.getCenter();
        b.classList.add('jm-gt-busy');
        pano([c.lat(), c.lng()]).then(function (id) {
          b.classList.remove('jm-gt-busy');
          if (!id) return gNote(NO_SV + '. Move the map nearer a road or town and try again.');
          pan.setPano(id);
          pan.setPov({ heading: 0, pitch: 5 });
          pan.setVisible(true);
        });
      });
      el.querySelector('[data-gback]').addEventListener('click', function () {
        setBase(PREV && PREV !== 'google' ? PREV : BASE_DEFAULT);
      });
    }
    el.hidden = false;
    gScript()
      .then(function () {
        if (!GM) {
          GM = new google.maps.Map($('#jmGm'), {
            mapTypeId: 'hybrid',
            center: { lat: 31.78, lng: 35.23 },
            zoom: 8,
            tilt: 45,
            gestureHandling: 'greedy',
            // phones: no Google buttons over ours (pinch to zoom; 3D and Street View are in the tool rail)
            streetViewControl: !PHONE(),
            fullscreenControl: !PHONE(),
            // the page's own bar is along the top and the stop's card on the right: Google's buttons on the left
            mapTypeControl: !PHONE(),
            mapTypeControlOptions: {
              mapTypeIds: ['hybrid', 'satellite', 'terrain', 'roadmap'],
              position: google.maps.ControlPosition.LEFT_BOTTOM,
              style: google.maps.MapTypeControlStyle.DROPDOWN_MENU,
            },
            rotateControl: !PHONE(),
            rotateControlOptions: { position: google.maps.ControlPosition.LEFT_CENTER },
            zoomControl: !PHONE(),
            zoomControlOptions: { position: google.maps.ControlPosition.LEFT_CENTER },
            streetViewControlOptions: { position: google.maps.ControlPosition.LEFT_CENTER },
            fullscreenControlOptions: { position: google.maps.ControlPosition.LEFT_BOTTOM },
            cameraControl: false,
            clickableIcons: false,
            // shops, cafés and bus stops off; churches, sites and places kept
            styles: [
              { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
              { featureType: 'poi.medical', stylers: [{ visibility: 'off' }] },
              { featureType: 'poi.school', stylers: [{ visibility: 'off' }] },
              { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
              { featureType: 'transit', stylers: [{ visibility: 'off' }] },
            ],
          });
          gMax = new google.maps.MaxZoomService();
          GM.addListener('zoom_changed', gZoomCheck);
          var pan = GM.getStreetView();
          pan.setOptions({
            addressControl: false,
            motionTracking: false,
            enableCloseButton: true,
            fullscreenControl: true,
          });
          pan.addListener('visible_changed', function () {
            var on = pan.getVisible(),
              b = $('#jmG [data-gsv]');
            $('#jmG').classList.toggle('jm-g-sv', on);
            if (b) {
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
              b.querySelector('span').textContent = on ? 'Back to the map' : 'Street View';
            }
          });
          pan.addListener('status_changed', function () {
            if (pan.getStatus() !== 'OK') {
              pan.setVisible(false);
              gNote(NO_SV);
            }
          });
        }
        gDraw();
      })
      .catch(function () {
        gNote('The Google map isn’t available right now');
      });
  }
  // the Google map, step by step like the Bible map (22 Nov 2026: it showed every stop of the journey at once, even
  // after Refresh): the stops so far, the earlier ones small and faint, the way into this stop bold from the stop
  // before; the stops still to come appear only with "All stops"
  function gDraw() {
    if (!GM || BASE !== 'google') return;
    gMarks.forEach(function (m) {
      m.setMap(null);
    });
    gMarks = [];
    (gLine || []).forEach(function (l) {
      l.setMap(null);
    });
    gLine = [];
    var p = J[who],
      cur = p.stops[at] || {},
      last = ALL ? p.stops.length - 1 : at,
      path = [];
    var ok = function (st) {
      return st && st.ll && !/^Before Creation/.test(st.n);
    };
    for (var i = 0; i <= last; i++) {
      var st = p.stops[i];
      if (!ok(st)) continue;
      var pos = { lat: st.ll[0], lng: st.ll[1] },
        on = i === at,
        prev = i === at - 1,
        faint = !ALL && i < at - 1,
        later = ALL && i > at;
      path.push(pos);
      var mk = new google.maps.Marker({
        position: pos,
        map: GM,
        title: i + 1 + '. ' + st.n,
        zIndex: on ? 1000 : prev ? 900 : i,
        opacity: later ? 0.6 : 1,
        label: faint ? null : { text: String(i + 1), color: '#fff', fontSize: on ? '13px' : '11px', fontWeight: '700' },
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: on ? 13 : faint ? 4 : 9,
          fillColor: on ? '#d64545' : legC(p, st) || p.c || '#0f3d7a',
          fillOpacity: faint ? 0.7 : 1,
          strokeColor: '#fff',
          strokeWeight: faint ? 1 : 2,
        },
      });
      (function (k) {
        mk.addListener('click', function () {
          pick(k, { list: true });
        });
      })(i);
      gMarks.push(mk);
    }
    // the way so far (or the whole journey with All stops), faint; the way into this stop, bold in its colour
    gLine.push(
      new google.maps.Polyline({ path: path, map: GM, strokeColor: '#ffffff', strokeOpacity: 0.4, strokeWeight: 2 })
    );
    var before = at > 0 ? p.stops[at - 1] : null;
    if (ok(cur) && ok(before))
      gLine.push(
        new google.maps.Polyline({
          path: [
            { lat: before.ll[0], lng: before.ll[1] },
            { lat: cur.ll[0], lng: cur.ll[1] },
          ],
          map: GM,
          strokeColor: legC(p, cur) || '#ffd166',
          strokeOpacity: 0.95,
          strokeWeight: 4,
        })
      );
    if (ok(cur)) {
      // both places first, then in on the new one (the same two moves as the Bible map)
      var gt = ++moveTok,
        inOn = function () {
          if (gt !== moveTok) return;
          GM.panTo({ lat: cur.ll[0], lng: cur.ll[1] });
          GM.setZoom(cur.a ? 10 : 16);
        };
      if (ok(before) && (before.ll[0] !== cur.ll[0] || before.ll[1] !== cur.ll[1])) {
        var gb = new google.maps.LatLngBounds();
        gb.extend({ lat: before.ll[0], lng: before.ll[1] });
        gb.extend({ lat: cur.ll[0], lng: cur.ll[1] });
        GM.fitBounds(gb, 70);
        google.maps.event.addListenerOnce(GM, 'idle', function () {
          setTimeout(inOn, 900);
        });
      } else inOn();
    }
  }
  // no photos of the place yet: what it looks like today from Google (Street View, three ways round; or from above)
  function svPhotos(box, st, i) {
    if (!LIVE_OK || !st.ll || /^Before Creation/.test(st.n)) return;
    var name = st.n.replace(/ \(.*\)$/, '').trim(),
      ll = st.ll;
    pano(ll).then(function (id) {
      if (at !== i) return;
      var img = function (u, label, attr) {
        return (
          '<button type="button" class="jm-ph-t" ' +
          attr +
          ' aria-label="' +
          esc(label) +
          '"><img src="' +
          u +
          '" alt="" loading="lazy" decoding="async" onerror="this.parentNode.remove()"><span>' +
          esc(label) +
          '</span></button>'
        );
      };
      var html = id
        ? [0, 120, 240]
            .map(function (h) {
              return img(
                'https://maps.googleapis.com/maps/api/streetview?size=640x400&fov=80&pitch=5&heading=' +
                  h +
                  '&pano=' +
                  encodeURIComponent(id) +
                  '&key=' +
                  GKEY,
                name + ' today (Street View)',
                'data-svh="' + h + '"'
              );
            })
            .join('')
        : img(
            'https://maps.googleapis.com/maps/api/staticmap?size=640x400&scale=2&maptype=satellite&zoom=' +
              (st.a ? 9 : 15) +
              '&center=' +
              ll[0] +
              ',' +
              ll[1] +
              '&key=' +
              GKEY,
            name + ' from above, today',
            'data-svsat'
          );
      box.innerHTML =
        '<p class="jm-ph-h">Today</p><div class="jm-ph-s">' +
        html +
        '</div><small class="jm-ph-c">Imagery: Google</small>';
      box.hidden = false;
      box.querySelectorAll('[data-svh]').forEach(function (b) {
        b.addEventListener('click', function () {
          svOpen(id, name, +b.getAttribute('data-svh'));
        });
      });
      var sat = box.querySelector('[data-svsat]');
      sat &&
        sat.addEventListener('click', function () {
          liveOpen(
            'https://www.google.com/maps/embed/v1/view?maptype=satellite&zoom=' +
              (st.a ? 10 : 15) +
              '&center=' +
              ll[0] +
              ',' +
              ll[1] +
              '&key=' +
              GKEY,
            name + ' from above, today'
          );
        });
    });
  }
  function card(i) {
    var p = J[who],
      st = p.stops[i],
      leg = { c: legC(p, st), n: (p.legs[st.g] || p.legs[0]).n },
      rs = refs(st),
      r = rs[0],
      bi = INFO[r.b] || {},
      d = st.d || {},
      also = rs.slice(1).map(label);
    return (
      '<div class="jm-c" style="--c:' +
      leg.c +
      '"><p class="jm-c-k"><span>' +
      (i + 1) +
      '</span>' +
      esc(p.title) +
      ' · ' +
      esc(leg.n) +
      '</p>' +
      (st.w
        ? '<p class="jm-c-y">' + esc(st.w) + '</p>'
        : st.yr != null
          ? '<p class="jm-c-y">' + when(st.yr) + '</p>'
          : '') +
      '<h2>' +
      esc(st.n) +
      (st.a && !/eternity past|before time/i.test(st.w || '') ? ' <small>(about here)</small>' : '') +
      '</h2>' +
      (st.a && !/eternity past|before time/i.test(st.w || '')
        ? '<p class="jm-c-a">About here: the Bible doesn’t name the exact spot, so the pin marks the area.</p>'
        : '') +
      '<p class="jm-c-e">' +
      esc(st.e || '') +
      '</p>' +
      // the story, then the verse; then what you can do and see (29 Nov 2026: "story and verse first")
      '<div class="jm-vs" data-b="' +
      r.b +
      '" data-c="' +
      r.c +
      '" data-v="' +
      r.v +
      '"><div class="jm-vs-h"><b>' +
      esc(label(r)) +
      '</b><label><span class="vh">Bible version</span><select class="jm-vsel">' +
      VERS.map(function (x) {
        return '<option value="' + x[0] + '"' + (x[0] === vPick ? ' selected' : '') + '>' + x[0] + '</option>';
      }).join('') +
      '</select></label></div><p class="jm-vs-t">…</p></div>' +
      '<div class="jm-acts" data-acts></div>' +
      '<div class="jm-ph" data-ph hidden></div>' +
      '<div class="jm-ph jm-cb" data-contrib hidden></div>' +
      '<div class="jm-ph jm-lv" data-live hidden></div>' +
      '<div class="jm-ph jm-lv" data-walk hidden></div>' +
      '<div class="jm-ph jm-fd" data-finds hidden></div>' +
      '<dl class="jm-c-f">' +
      '<div><dt>Where to read it</dt><dd>' +
      esc(label(r)) +
      (also.length ? ' <small>(also ' + esc(also.join(', ')) + ')</small>' : '') +
      '</dd></div>' +
      row('Distance', far(i)) +
      row(esc(NAMES[r.b] || r.b) + ' was written by', bi.a) +
      row('Written to', bi.w) +
      '</dl>' +
      '<details class="jm-more"' +
      (moreOpen ? ' open' : '') +
      '><summary>More about this stop</summary><dl class="jm-c-f">' +
      row('Dating', d.y) +
      row('Time of year', d.t) +
      row('Province or kingdom then', d.pv) +
      row('Who ruled', d.ru) +
      row('Where it is today', d.now) +
      '</dl></details>' +
      (st.pf
        ? '<div class="jm-pf"><p class="jm-pf-h">A promise kept</p>' +
          st.pf
            .map(function (f) {
              return '<p><b>' + esc(f.r) + '</b> <small>(' + esc(f.y) + ')</small><br>' + esc(f.t) + '</p>';
            })
            .join('') +
          '</div>'
        : '') +
      (function () {
        var o = others(st);
        return o.length
          ? '<div class="jm-ot"><p class="jm-ot-h">Others who stood here</p>' +
              o
                .map(function (x) {
                  return (
                    '<button type="button" class="jm-ot-b' +
                    (x.same ? ' same' : '') +
                    '" data-jump="' +
                    x.id +
                    ':' +
                    x.k +
                    '">' +
                    esc(J[x.id].name) +
                    ' <small>' +
                    (x.same ? 'at the same time' : esc(era(x.yr))) +
                    '</small></button>'
                  );
                })
                .join('') +
              '</div>'
          : '';
      })() +
      '<div class="jm-c-go"><button type="button" class="btn btn-line jm-save' +
      (tripHas(who, i) ? ' on' : '') +
      '" data-save>' +
      (tripHas(who, i) ? 'Saved ✓' : 'Save this place') +
      '</button><button type="button" class="btn btn-line jm-hear" data-hear data-b="' +
      r.b +
      '" data-c="' +
      r.c +
      '" data-v="' +
      r.v +
      '">Listen<small> · read by a Dad</small></button><button type="button" class="btn btn-sky" data-read="' +
      esc(label(r)) +
      '" data-href="/bible/#/KJV/' +
      r.b +
      '/' +
      r.c +
      '/' +
      r.v +
      '">Read this story</button>' +
      (BACK ? '<a class="btn btn-line jm-back" href="/bible/#/' + BACK + '">Back to the Bible app</a>' : '') +
      '</div></div>'
    );
  }
  // "Jesus’ 5th stop" (26 Nov 2026, Pastor Anthony): whose, and which, just above the stop counter
  function whose(p) {
    if (/’s? life$/.test(p.title || '')) return p.title.replace(/ life$/, '');
    var n = (p.name || '').replace(/\s*\([^)]*\)\s*$/, '');
    return n + (/s$/.test(n) ? '’' : '’s');
  }
  function nth(i) {
    var t = i % 100,
      u = i % 10;
    return i + (t >= 11 && t <= 13 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th');
  }
  // it flashes in the middle of the map for three seconds when the stop or the person changes, then goes
  var stopT = 0,
    stopWas = '';
  function stopLabel() {
    var p = J[who];
    if (!p) return;
    var t = ALL ? 'All of ' + whose(p) + ' ' + p.stops.length + ' stops' : whose(p) + ' ' + nth(at + 1) + ' stop';
    // phones: it stays, quietly, just above the stop counter (26 Nov 2026, Pastor Anthony: "where you had it for
    // mobile is perfect")
    if (PHONE()) {
      var pin = $('#jmStopP');
      if (!pin) {
        var nav = $('.jm-nav');
        if (!nav) return;
        pin = document.createElement('p');
        pin.id = 'jmStopP';
        pin.className = 'jm-stopp';
        pin.setAttribute('aria-hidden', 'true');
        nav.appendChild(pin);
      }
      pin.textContent = t;
      return;
    }
    // a wide screen: a flash in the middle of the map, three seconds, then gone
    if (t === stopWas) return;
    stopWas = t;
    var el = $('#jmStopN');
    if (!el) {
      var st = $('.jm-stage');
      if (!st) return;
      el = document.createElement('p');
      el.id = 'jmStopN';
      el.className = 'jm-stopn';
      el.setAttribute('aria-hidden', 'true'); // the stop counter already says it to a screen reader
      st.appendChild(el);
    }
    el.textContent = t;
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    clearTimeout(stopT);
    stopT = setTimeout(function () {
      el.classList.remove('on');
    }, 3000);
  }
  function navState() {
    var n = J[who].stops.length;
    stopLabel();
    $('#jmPos').textContent = (PHONE() ? '' : 'Stop ') + (at + 1) + (PHONE() ? ' / ' : ' of ') + n;
    var pv = $('#jmPeek'),
      here = $('#jmHere'),
      pn = (J[who].stops[at].n || '').replace(/\s*\([^)]*\)\s*$/, '');
    if (pv) pv.textContent = pn + ' · the story, photos and Scripture';
    if (here) {
      here.querySelector('b').textContent = pn;
      here.setAttribute('aria-label', pn + ': open the story, photos and Scripture');
    }
    $('#jmBack').disabled = at <= 0;
    $('#jmNext').disabled = at >= n - 1;
  }
  function pick(i, o) {
    o = o || {};
    var p = J[who];
    at = Math.max(0, Math.min(p.stops.length - 1, i));
    hearOff();
    $('#jmCard').innerHTML = card(at);
    showVerse();
    fillPhotos(at);
    fillLive(at);
    fillWalk(at);
    fillFinds(at);
    fillContrib(at);
    // a new stop: the person's finds list folds away so the stop is in view
    var wf = $('#jmWhoIs .jm-wi-f');
    if (wf) wf.open = false;
    var vsel = $('#jmCard .jm-vsel');
    vsel &&
      vsel.addEventListener('change', function () {
        vPick = vsel.value;
        try {
          localStorage.setItem('htg.mapver', vPick);
        } catch (e) {
          /* private mode */
        }
        showVerse();
      });
    var det = $('#jmCard details');
    det &&
      det.addEventListener('toggle', function () {
        moreOpen = det.open;
        try {
          localStorage.setItem('htg.mapmore', moreOpen ? '1' : '0');
        } catch (e) {
          /* private mode */
        }
      });
    document.querySelectorAll('.jm-s').forEach(function (el) {
      var on = +el.getAttribute('data-i') === at;
      el.classList.toggle('on', on);
      if (on && o.list !== false) {
        var ol = el.parentNode;
        ol.scrollTop = Math.max(0, el.offsetTop - ol.offsetTop - 60);
      }
    });
    navState();
    draw({ fit: o.fit, fly: o.fly });
    gDraw();
    var wb = wantBase(who, at);
    if (map && wb !== BASE) setBase(wb, true);
    eraMap();
    if (o.hash !== false) history.replaceState(null, '', '#' + who + '-' + (at + 1));
  }
  function list() {
    var p = J[who],
      seenLeg = -1;
    $('#jmList').innerHTML = p.stops
      .map(function (st, i) {
        var leg = { c: legC(p, st), n: (p.legs[st.g] || p.legs[0]).n },
          h = '';
        if (st.g !== seenLeg) {
          seenLeg = st.g;
          h = '<li class="jm-leg" style="--c:' + leg.c + '">' + esc(leg.n) + '</li>';
        }
        return (
          h +
          '<li class="jm-s" data-i="' +
          i +
          '" style="--c:' +
          leg.c +
          '"><button type="button" data-stop="' +
          i +
          '"><span>' +
          (i + 1) +
          '</span>' +
          esc(st.n) +
          '</button></li>'
        );
      })
      .join('');
    $('#jmTitle').textContent = p.title + ' · ' + p.stops.length + ' stops';
    var w = p.who;
    $('#jmWhoIs').innerHTML = w
      ? '<p class="jm-wi-n">' +
        esc(p.name) +
        '</p><p class="jm-wi-p">' +
        esc(w.p) +
        '</p><p class="jm-wi-l">' +
        esc(w.l) +
        '</p>' +
        (p.bk ? '<p class="jm-wi-b">Wrote: ' + esc(p.bk) + '</p>' : '') +
        // first mention in Scripture: not a stop on the map (he isn't there yet)
        (w.m ? '<p class="jm-wi-b">First mentioned: ' + esc(w.m) + '</p>' : '') +
        '<p class="jm-wi-r">' +
        esc(w.r) +
        '</p>'
      : '';
    $('#jmWhoIs').hidden = !w;
    if (w) whoFinds();
    $('#jmWhoIs').style.setProperty('--pc', (!p.timeline && COLOR[who]) || '#0f3d7a');
  }
  function choose(id, stop) {
    if (!J[id]) return;
    if (CMP) {
      CMP = null;
      document.documentElement.classList.remove('jm-comparing');
      if (cmpLayer) map.removeLayer(cmpLayer);
      cmpLayer = null;
      $('#jmCmp').hidden = true;
    }
    stopPlay();
    who = id;
    whoBar();
    list();
    pick(stop || 0, { fly: false });
  }
  function setAll(on) {
    ALL = on;
    stopLabel();
    if (on && walker) {
      map.removeLayer(walker);
      walker = null;
    }
    var b = $('#jmAll');
    b.textContent = on ? 'Step by step' : 'Show all stops';
    b.setAttribute('aria-pressed', String(on));
    var b2 = $('#jmAll2');
    if (b2) {
      b2.textContent = on ? 'Step by step' : 'All stops';
      b2.setAttribute('aria-pressed', String(on));
    }
    draw({ fly: true });
    gDraw();
  }
  // ---------- play ----------
  function stopPlay() {
    clearInterval(timer);
    timer = null;
    var b = $('#jmPlay');
    b.textContent = 'Play';
    b.setAttribute('aria-pressed', 'false');
  }
  function play() {
    if (timer) return stopPlay();
    if (ALL) setAll(false);
    if (at >= J[who].stops.length - 1) pick(0);
    $('#jmPlay').textContent = 'Pause';
    $('#jmPlay').setAttribute('aria-pressed', 'true');
    timer = setInterval(function () {
      if (at >= J[who].stops.length - 1) return stopPlay();
      pick(at + 1);
    }, 2800);
  }
  // ---------- the first-visit welcome ----------
  function intro() {
    var el = $('#jmIntro'),
      seen = false;
    try {
      seen = localStorage.getItem('htg.mapintro') === '1';
      localStorage.setItem('htg.mapintro', '1');
    } catch (e) {
      /* private mode */
    }
    if (seen || !el) return;
    el.hidden = false;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.classList.add('in');
      });
    });
    var gone = false,
      hide = function () {
        if (gone) return;
        gone = true;
        el.classList.remove('in');
        setTimeout(function () {
          el.hidden = true;
        }, 800);
      };
    setTimeout(hide, 6500);
    el.addEventListener('click', hide);
    document.addEventListener('keydown', hide, { once: true });
  }

  // ---------- the line of promise: Adam to Jesus (Luke 3:23–38; Matthew 1), in the panel, folded away ----------
  var LINE = [
    ['Adam', '^The garden of Eden'],
    ['Seth', '^Seth is born'],
    ['Enosh', '^People call'],
    ['Enoch', '^Enoch walks'],
    ['Methuselah', ''],
    ['Lamech', ''],
    ['Noah', '^Noah is born'],
    ['Shem', '^The mountains of Ararat'],
    ['Eber', '^Babel'],
    ['Terah', ''],
    ['Abraham', '^Abram is born'],
    ['Isaac', '^Isaac is born'],
    ['Jacob', '^Bethel'],
    ['Judah', ''],
    ['Boaz and Ruth', '^Bethlehem’s gate'],
    ['Jesse', ''],
    ['David', '^Bethlehem \\(anointed'],
    ['Solomon', '^Solomon builds'],
    ['Kings of Judah', '^The kingdom divides'],
    ['Zerubbabel', '^Home from Babylon'],
    ['Joseph and Mary', '^Nazareth \\(the angel'],
    ['Jesus', '^Bethlehem \\(born'],
  ];
  function lineHtml() {
    return LINE.map(function (x, i) {
      return (
        (i ? '<span class="jm-ln-a" aria-hidden="true">›</span>' : '') +
        (x[1]
          ? '<button type="button" class="jm-ln-b" data-line="' + esc(x[1]) + '">' + esc(x[0]) + '</button>'
          : '<span class="jm-ln-s">' + esc(x[0]) + '</span>')
      );
    }).join('');
  }
  // the page header's height, so the map fills exactly what's left of a phone's screen
  function hdr() {
    var st = $('.jm-stage');
    st &&
      document.documentElement.style.setProperty(
        '--jm-hdr',
        Math.round(st.getBoundingClientRect().top + window.scrollY) + 'px'
      );
  }
  hdr();
  window.addEventListener('resize', hdr);
  // ---------- on a phone the stop sits in a panel at the bottom: pull it up for more, down for the map ----------
  function sheet(up) {
    document.documentElement.classList.toggle('jm-sheet-up', up);
    var g = $('#jmGrab');
    if (g) {
      g.setAttribute('aria-expanded', String(up));
      var t = g.querySelector('.jm-grab-l');
      if (t) t.textContent = up ? 'Show more map' : 'More about this stop';
      else g.querySelector('span').textContent = up ? 'Show more map' : 'More about this stop';
      var h = $('#jmHere');
      if (h) h.setAttribute('aria-expanded', String(up));
    }
  }
  // ---------- hide the panel to see more map ----------
  function panel(show) {
    document.documentElement.classList.toggle('jm-hidepanel', !show);
    panelSync();
    var b = $('#jmShow');
    if (b) b.hidden = show;
    setTimeout(function () {
      map && map.invalidateSize();
    }, 250);
  }
  // ---------- an optional quiz on the journey you're following ----------
  var QZ = null;
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)),
        t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  function plain(n) {
    return n.replace(/ \(.*\)$/, '');
  }
  function quiz(cmd) {
    var box = $('#jmQuiz');
    if (cmd === 'close') {
      box.hidden = true;
      QZ = null;
      return;
    }
    if (cmd === 'start') {
      var p = J[who],
        pool = p.stops.filter(function (s) {
          return s.e;
        }),
        names = [];
      pool.forEach(function (s) {
        var n = plain(s.n);
        if (names.indexOf(n) < 0) names.push(n);
      });
      var qs = shuffle(pool.slice())
        .filter(function (s, i, a) {
          return (
            a.findIndex(function (x) {
              return plain(x.n) === plain(s.n);
            }) === i
          );
        })
        .slice(0, 5)
        .map(function (s) {
          var right = plain(s.n),
            wrong = shuffle(
              names.filter(function (n) {
                return n !== right;
              })
            ).slice(0, 3);
          return { s: s, right: right, opts: shuffle(wrong.concat(right)) };
        });
      if (names.length < 4 || qs.length < 3) return;
      QZ = { qs: qs, i: 0, score: 0, title: p.title };
      box.hidden = false;
    }
    if (!QZ) return;
    if (cmd && cmd.indexOf('pick:') === 0) {
      var q = QZ.qs[QZ.i],
        got = cmd.slice(5);
      if (q.done) return;
      q.done = got;
      if (got === q.right) QZ.score++;
    } else if (cmd === 'next') QZ.i++;
    var h;
    if (QZ.i >= QZ.qs.length) {
      h =
        '<p class="jm-q-k">' +
        esc(QZ.title) +
        '</p><h2>' +
        QZ.score +
        ' of ' +
        QZ.qs.length +
        '</h2><p>' +
        (QZ.score === QZ.qs.length
          ? 'Every one right. Well done!'
          : 'Good going. Follow the journey again and try once more.') +
        '</p><div class="jm-q-go"><button type="button" class="btn btn-sky" data-quiz="start">Try again</button><button type="button" class="btn btn-line" data-quiz="close">Back to the map</button></div>';
    } else {
      var q2 = QZ.qs[QZ.i];
      h =
        '<p class="jm-q-k">Question ' +
        (QZ.i + 1) +
        ' of ' +
        QZ.qs.length +
        '</p><h2>Where did this happen?</h2><p class="jm-q-e">' +
        esc(q2.s.e) +
        '</p><div class="jm-q-o">' +
        q2.opts
          .map(function (o) {
            var cls = q2.done ? (o === q2.right ? ' right' : o === q2.done ? ' wrong' : '') : '';
            return (
              '<button type="button" class="jm-q-b' +
              cls +
              '" data-quiz="pick:' +
              esc(o) +
              '"' +
              (q2.done ? ' disabled' : '') +
              '>' +
              esc(o) +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        (q2.done
          ? '<p class="jm-q-r">' +
            (q2.done === q2.right ? 'Yes!' : 'It was ' + esc(q2.right) + '.') +
            '</p><div class="jm-q-go"><button type="button" class="btn btn-sky" data-quiz="next">' +
            (QZ.i === QZ.qs.length - 1 ? 'See my score' : 'Next question') +
            '</button></div>'
          : '');
    }
    $('#jmQuizIn').innerHTML = h;
    var f = box.querySelector(q2 && q2.done ? '[data-quiz="next"]' : '.jm-q-b, [data-quiz="start"]');
    f && f.focus();
  }

  // ---------- compare: two to four people at once, and where their paths crossed ----------
  var CMP = null,
    cmpLayer = null;
  function cmpPick() {
    var box = $('#jmPickIn');
    var all = MAIN.concat(MORE).filter(function (id) {
      return J[id];
    });
    box.innerHTML =
      '<h2>Compare people</h2><p class="jm-q-k">Choose two to four. Their whole journeys show together, with the places their paths crossed.</p><div class="jm-pk">' +
      all
        .map(function (id) {
          var on = (CMP || [who]).indexOf(id) >= 0;
          return (
            '<label class="jm-pk-i" style="--pc:' +
            (COLOR[id] || '#0f3d7a') +
            '"><input type="checkbox" value="' +
            id +
            '"' +
            (on ? ' checked' : '') +
            '><span>' +
            esc(J[id].name) +
            '</span></label>'
          );
        })
        .join('') +
      '</div><div class="jm-q-go"><button type="button" class="btn btn-sky" data-cmp="go">Compare</button><button type="button" class="btn btn-line" data-cmp="close">Cancel</button></div><p class="jm-pk-n" id="jmPkN" aria-live="polite"></p>';
    $('#jmPick').hidden = false;
    var f = box.querySelector('input');
    f && f.focus();
  }
  function cmpChosen() {
    return [].slice.call(document.querySelectorAll('#jmPickIn input:checked')).map(function (x) {
      return x.value;
    });
  }
  function crossings(ids) {
    // every place two or more of them stood (within about 5 miles), with who and when
    var pts = [];
    ids.forEach(function (id) {
      J[id].stops.forEach(function (st, i) {
        pts.push({ id: id, i: i, st: st });
      });
    });
    var groups = [];
    pts.forEach(function (p) {
      var g = groups.filter(function (x) {
        return miles(x.ll, p.st.ll) <= 5;
      })[0];
      if (!g) groups.push((g = { ll: p.st.ll, n: p.st.n.replace(/ \(.*\)$/, ''), by: {} }));
      (g.by[p.id] = g.by[p.id] || []).push(p);
    });
    return groups
      .filter(function (g) {
        return Object.keys(g.by).length > 1;
      })
      .map(function (g) {
        // the name most of its stops use (Jerusalem, not "The upper room")
        var cnt = {};
        Object.keys(g.by).forEach(function (id) {
          g.by[id].forEach(function (p) {
            var n = p.st.n.replace(/ \(.*\)$/, '').replace(/^The /, 'The ');
            cnt[n] = (cnt[n] || 0) + 1;
          });
        });
        g.n = Object.keys(cnt).sort(function (a, b) {
          return cnt[b] - cnt[a] || a.length - b.length;
        })[0];
        var ys = [];
        Object.keys(g.by).forEach(function (id) {
          g.by[id].forEach(function (p) {
            if (p.st.yr != null) ys.push(p.st.yr);
          });
        });
        ys.sort(function (a, b) {
          return a - b;
        });
        var same = false;
        var ids2 = Object.keys(g.by);
        ids2.forEach(function (a) {
          ids2.forEach(function (b) {
            if (a < b)
              g.by[a].forEach(function (x) {
                g.by[b].forEach(function (y) {
                  if (x.st.yr != null && y.st.yr != null && Math.abs(x.st.yr - y.st.yr) <= 1) same = true;
                });
              });
          });
        });
        g.same = same;
        g.first = ys.length ? ys[0] : 99999;
        return g;
      })
      .sort(function (a, b) {
        return a.first - b.first;
      });
  }
  function cmpStart(ids) {
    if (BASE === 'google') setBase(PREV || BASE_DEFAULT);
    stopPlay();
    hearOff();
    CMP = ids;
    d3Close(); // Compare draws on the flat map
    $('#jmPick').hidden = true;
    document.documentElement.classList.add('jm-comparing');
    if (layer) map.removeLayer(layer);
    if (walker) {
      map.removeLayer(walker);
      walker = null;
    }
    if (cmpLayer) map.removeLayer(cmpLayer);
    cmpLayer = L.layerGroup().addTo(map);
    var all = [];
    ids.forEach(function (id) {
      var p = J[id],
        c = COLOR[id] || '#0f3d7a';
      p.stops.forEach(function (st, i) {
        all.push(st.ll);
        if (i)
          L.polyline([p.stops[i - 1].ll, st.ll], {
            color: c,
            weight: 3,
            opacity: 0.75,
            dashArray: '1 7',
            lineCap: 'round',
            interactive: false,
          }).addTo(cmpLayer);
        L.circleMarker(st.ll, { radius: 5, color: '#fff', weight: 1.5, fillColor: c, fillOpacity: 1 })
          .bindTooltip(esc(p.name) + ': ' + (i + 1) + '. ' + esc(st.n), { direction: 'top' })
          .addTo(cmpLayer);
      });
    });
    var cx = crossings(ids);
    var marks = [];
    cx.forEach(function (g, k) {
      var tip =
        '<b>' +
        esc(g.n) +
        '</b><br>' +
        Object.keys(g.by)
          .map(function (id) {
            return (
              esc(J[id].name) +
              ': ' +
              g.by[id]
                .map(function (p) {
                  return p.st.yr != null ? era(p.st.yr) : 'still to come';
                })
                .filter(function (x, i, a) {
                  return a.indexOf(x) === i;
                })
                .join(', ')
            );
          })
          .join('<br>');
      marks[k] = L.marker(g.ll, {
        icon: L.divIcon({
          className: '',
          html: '<span class="jm-x-m' + (g.same ? ' same' : '') + '"></span>',
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        }),
        zIndexOffset: 5000,
      })
        .bindTooltip(tip, { direction: 'top', offset: [0, -14] })
        .addTo(cmpLayer);
    });
    CMP.marks = marks;
    progMove();
    if (all.length) map.fitBounds(all, opts({ maxZoom: 8 }));
    var legend = ids
      .map(function (id) {
        return '<span class="jm-cm-k" style="--pc:' + (COLOR[id] || '#0f3d7a') + '">' + esc(J[id].name) + '</span>';
      })
      .join('');
    $('#jmCmp').innerHTML =
      '<div class="jm-c"><p class="jm-c-k jm-cm-top"><span>Comparing</span><button type="button" class="jm-cm-x" data-cmp="done" aria-label="Close the comparison and go back to the journey">Close ×</button></p><p class="jm-cm-l">' +
      legend +
      '</p><h2>Where their paths cross</h2>' +
      (cx.length
        ? '<ol class="jm-cx">' +
          cx
            .map(function (g, k) {
              return (
                '<li><button type="button" data-cx="' +
                k +
                '"><b>' +
                esc(g.n) +
                '</b>' +
                (g.same ? ' <span class="jm-cx-s">at the same time</span>' : '') +
                '<small>' +
                Object.keys(g.by)
                  .map(function (id) {
                    var y = g.by[id][0].st.yr;
                    return esc(J[id].name) + (y != null ? ' (' + era(y) + ')' : '');
                  })
                  .join(' · ') +
                '</small></button></li>'
              );
            })
            .join('') +
          '</ol>'
        : '<p>Their journeys never touch the same places on this map.</p>') +
      '<div class="jm-q-go"><button type="button" class="btn btn-line" data-cmp="pick">Change people</button><button type="button" class="btn btn-sky" data-cmp="done">Done comparing</button></div></div>';
    $('#jmCmp').hidden = false;
    $('#jmCmp').scrollIntoView && $('.jm-side').scrollTo && $('.jm-side').scrollTo(0, 0);
    // a way out that's always in sight: a button on the map, Escape, and the browser's (or phone's) Back
    // (29 Nov 2026, Pastor Anthony: "make sure someone can easily close the comparison or go back")
    var mx = $('#jmCmpOut');
    if (!mx) {
      mx = document.createElement('button');
      mx.type = 'button';
      mx.id = 'jmCmpOut';
      mx.className = 'jm-cmp-out';
      mx.setAttribute('data-cmp', 'done');
      map.getContainer().parentNode.appendChild(mx);
    }
    mx.innerHTML = '<span aria-hidden="true">×</span> Done comparing';
    mx.hidden = false;
    if (!(history.state && history.state.jmCmp)) history.pushState({ jmCmp: 1 }, '', location.href);
  }
  function cmpDone(fromBack) {
    if (!CMP) return;
    CMP = null;
    document.documentElement.classList.remove('jm-comparing');
    if (cmpLayer) map.removeLayer(cmpLayer);
    cmpLayer = null;
    $('#jmCmp').hidden = true;
    var mx = $('#jmCmpOut');
    if (mx) mx.hidden = true;
    pick(at);
    if (fromBack !== true && history.state && history.state.jmCmp) history.back();
  }
  window.addEventListener('popstate', function () {
    if (CMP) cmpDone(true);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && CMP && $('#jmPick').hidden) cmpDone();
  });
  function cmpCmd(c, t) {
    if (c === 'pick') return cmpPick();
    if (c === 'close') return ($('#jmPick').hidden = true);
    if (c === 'done') return cmpDone();
    if (c === 'go') {
      var ids = cmpChosen();
      if (ids.length < 2) return ($('#jmPkN').textContent = 'Choose at least two people.');
      if (ids.length > 4) return ($('#jmPkN').textContent = 'Choose up to four people.');
      return cmpStart(ids);
    }
  }
  // ---------- little helps (21 Nov 2026, Pastor Anthony: "a little informational pop-up ... when you hover ... so that
  // page is explained ... not obnoxious, particularly on mobile: subtle, sweet, but good") ----------
  // A computer: resting the pointer on a control shows one line about it for a couple of seconds (each line at most
  // three times on this device). A phone: on the first visit only, three lines, one after another, then never
  // again; any tap puts them away.
  var TIPS = [
    ['#jmPerson', 'Choose someone to follow through the Bible, stop by stop.'],
    ['.jm-base', 'Change the map: as it was in Bible times, as it is today, or Google’s 3D and Street View.'],
    ['[data-cmp="pick"]', 'Compare two people and see where their paths crossed.'],
    ['.jm-nb-reset', 'Refresh map: back to the first stop, the map cleared.'],
    ['#jmNext', 'Go to the next stop. The line draws from where they were.'],
    ['#jmBack', 'Back to the stop before.'],
    ['#jmAll2', 'See the whole journey at once.'],
    ['#jmGrab', 'Photos, finds and the Scripture for this stop.'],
    ['.hb-fab', 'Read the Bible beside the map.'],
    ['.hv-btn', 'Ask out loud, like “Show me Paul’s journeys.”'],
  ];
  var tipEl = null,
    tipT = 0,
    tipOn = null;
  function tipSeen(i, add) {
    var k = 'htg.jm.tips',
      o = {};
    try {
      o = JSON.parse(localStorage.getItem(k) || '{}') || {};
    } catch (e) {
      /* fine */
    }
    if (add) {
      o[i] = (o[i] || 0) + 1;
      try {
        localStorage.setItem(k, JSON.stringify(o));
      } catch (e) {
        /* fine */
      }
    }
    return o[i] || 0;
  }
  function tipHide() {
    clearTimeout(tipT);
    tipOn = null;
    if (tipEl) tipEl.classList.remove('on');
  }
  function tipShow(el, text, ms) {
    if (!el || !el.getBoundingClientRect) return;
    var r = el.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
    if (!tipEl) {
      tipEl = document.createElement('div');
      tipEl.className = 'jm-tip';
      tipEl.setAttribute('role', 'status');
      document.body.appendChild(tipEl);
    }
    tipEl.textContent = text;
    tipEl.classList.remove('on', 'up');
    tipEl.style.left = '0px';
    tipEl.style.top = '0px';
    var w = tipEl.offsetWidth,
      h = tipEl.offsetHeight,
      below = r.bottom + 10 + h < innerHeight - 8,
      x = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)),
      y = below ? r.bottom + 10 : r.top - h - 10;
    tipEl.style.left = x + 'px';
    tipEl.style.top = Math.max(8, y) + 'px';
    tipEl.style.setProperty('--ax', Math.max(14, Math.min(w - 14, r.left + r.width / 2 - x)) + 'px');
    tipEl.classList.toggle('up', !below);
    void tipEl.offsetWidth;
    tipEl.classList.add('on');
    clearTimeout(tipT);
    tipT = setTimeout(tipHide, ms || 2600);
  }
  function tipsStart() {
    var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    // the computer's own little tooltips would show as well: these take their place
    TIPS.forEach(function (t) {
      document.querySelectorAll(t[0]).forEach(function (el) {
        el.removeAttribute('title');
      });
    });
    if (fine) {
      var wait = 0;
      document.addEventListener('mouseover', function (e) {
        for (var i = 0; i < TIPS.length; i++) {
          var el = e.target.closest && e.target.closest(TIPS[i][0]);
          if (!el) continue;
          if (tipOn === el) return;
          clearTimeout(wait);
          var n = i;
          wait = setTimeout(function () {
            if (tipSeen(n) >= 3) return;
            tipSeen(n, true);
            tipOn = el;
            tipShow(el, TIPS[n][1], 2600);
          }, 450);
          return;
        }
        clearTimeout(wait);
      });
      document.addEventListener('mouseout', function (e) {
        if (tipOn && tipOn.contains(e.target) && !tipOn.contains(e.relatedTarget)) tipHide();
      });
      return;
    }
    // a phone, the first visit: three lines, one after another
    try {
      if (localStorage.getItem('htg.jm.tour')) return;
      localStorage.setItem('htg.jm.tour', '1');
    } catch (e) {
      return;
    }
    var steps = [0, 4, 7],
      k = 0,
      stop = false;
    function next() {
      if (stop || k >= steps.length) return tipHide();
      // after the first-visit welcome has gone
      var w = $('#jmIntro');
      if (w && !w.hidden) return setTimeout(next, 700);
      var t = TIPS[steps[k++]];
      var el = document.querySelector(t[0]);
      if (el) tipShow(el, t[1], 2600);
      setTimeout(next, el ? 3000 : 0);
    }
    var quit = function () {
      stop = true;
      tipHide();
      document.removeEventListener('touchstart', quit, true);
    };
    document.addEventListener('touchstart', quit, true);
    setTimeout(next, 1800);
  }
  setTimeout(tipsStart, 600);
  // ---------- phones (26 Nov 2026, Pastor Anthony: "mobile has a small viewing window ... open the map up without making
  // it feel like functionality was lost, just better organized"): the old-map line, From visitors and a tour on a
  // row of their own under the controls; From visitors pops up for five seconds and folds into its button; Back /
  // Next in one small pill whose middle opens All stops, Play and the list; the stop's panel down to a peek that
  // says what's in it; the voice button bottom left, the Bible bottom right ----------
  function PHONE() {
    return !!(window.matchMedia && window.matchMedia('(max-width: 899px)').matches);
  }
  var ROW3 = null;
  function phoneSetup() {
    if (!PHONE() || ROW3) return;
    document.documentElement.classList.add('jm-phone');
    var ctl = $('.jm-ctl');
    ROW3 = document.createElement('div');
    ROW3.className = 'jm-row3';
    ROW3.innerHTML =
      '<span class="jm-row3-e"></span>' +
      '<button type="button" class="jm-chip" id="jmLtBtn" aria-expanded="false" aria-controls="jmLatest" hidden>' +
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>' +
      '<span>From visitors</span></button>' +
      '<button type="button" class="jm-chip" id="jmTour" aria-label="Take a tour: how this map works">' +
      '<b aria-hidden="true">?</b><span>Tour</span></button>';
    var era = $('#jmEra');
    if (era) ROW3.querySelector('.jm-row3-e').appendChild(era);
    ctl.parentNode.insertBefore(ROW3, ctl.nextSibling);
    phoneBar(ctl);
    // where they are, at the top of the map, and the way into its story (26 Nov 2026: the panel's bar at the very
    // bottom hid under Safari's toolbar, and wasn't obvious)
    var here = document.createElement('button');
    here.type = 'button';
    here.id = 'jmHere';
    here.className = 'jm-here';
    here.setAttribute('aria-expanded', 'false');
    here.setAttribute('aria-controls', 'jmCard');
    here.innerHTML =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>' +
      '<b></b><span>The story ›</span>';
    ROW3.parentNode.insertBefore(here, ROW3.nextSibling);
    here.addEventListener('click', function () {
      sheet(!document.documentElement.classList.contains('jm-sheet-up'));
    });
    // the voice and Bible buttons sit on the screen, the stop counter on the map: line them up by where the counter
    // really is, as the page scrolls or the phone turns (26 Nov 2026: on a tall map they drifted above it)
    var lineUp = function () {
      var nav = $('.jm-nav');
      if (!nav || !PHONE()) return;
      var r = nav.getBoundingClientRect();
      ['.hv-btn', '.hb-fab'].forEach(function (q) {
        var b = $(q);
        if (!b || !b.offsetHeight) return;
        b.style.setProperty('top', Math.round(r.top + (r.height - b.offsetHeight) / 2) + 'px', 'important');
        b.style.setProperty('bottom', 'auto', 'important');
      });
      var rl = $('#jmRail');
      if (rl) window.dispatchEvent(new Event('jm-railfit'));
    };
    window.addEventListener('scroll', lineUp, { passive: true });
    window.addEventListener('resize', lineUp);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', lineUp);
    [300, 1200, 3000].forEach(function (t) {
      setTimeout(lineUp, t);
    });
    // the note on dates: at the foot of the stop's panel, not under the map
    var note = $('.jm-note'),
      side = $('.jm-side');
    if (note && side) side.appendChild(note);
    // the panel's peek: an arrow, and what's in it
    var g = $('#jmGrab');
    if (g && !$('#jmPeek')) {
      g.insertAdjacentHTML('beforeend', '<small class="jm-peek" id="jmPeek"></small>');
      var gs = g.querySelector('span');
      gs.innerHTML =
        '<b class="jm-grab-a" aria-hidden="true"></b><span class="jm-grab-l">' + gs.textContent + '</span>';
    }
    // dragged up it opens, dragged down it closes, the same as a tap (27 Nov 2026)
    if (g && !g.dataset.swipe) {
      g.dataset.swipe = '1';
      g.style.touchAction = 'none';
      var sw = null;
      g.addEventListener('pointerdown', function (e) {
        sw = { y: e.clientY, id: e.pointerId, done: false };
        try {
          g.setPointerCapture(e.pointerId);
        } catch (er) {
          /* old browser */
        }
      });
      g.addEventListener('pointermove', function (e) {
        if (!sw || e.pointerId !== sw.id || sw.done) return;
        var dy = e.clientY - sw.y,
          up = document.documentElement.classList.contains('jm-sheet-up');
        if (dy < -22 && !up) {
          sw.done = true;
          sheet(true);
        } else if (dy > 22 && up) {
          sw.done = true;
          sheet(false);
        }
      });
      var swEnd = function (e) {
        if (!sw || e.pointerId !== sw.id) return;
        if (sw.done) {
          g.dataset.dragged = '1';
          setTimeout(function () {
            delete g.dataset.dragged;
          }, 120);
        }
        sw = null;
      };
      g.addEventListener('pointerup', swEnd);
      g.addEventListener('pointercancel', swEnd);
    }
    // Back / Next: arrows; the middle opens the rest
    $('#jmBack').innerHTML = '‹<span class="jm-nb-t"> Back</span>';
    $('#jmNext').innerHTML = '<span class="jm-nb-t">Next </span>›';
    var pos = $('#jmPos');
    var more = document.createElement('button');
    more.type = 'button';
    more.className = 'jm-nb jm-nb-more';
    more.id = 'jmMore';
    more.setAttribute('aria-expanded', 'false');
    more.setAttribute('aria-controls', 'jmNavPop');
    more.setAttribute('aria-label', 'More ways through the journey');
    pos.parentNode.insertBefore(more, pos);
    more.appendChild(pos);
    more.insertAdjacentHTML('beforeend', '<i class="jm-more-a" aria-hidden="true"></i>');
    var pop = document.createElement('div');
    pop.className = 'jm-navpop';
    pop.id = 'jmNavPop';
    pop.hidden = true;
    pop.innerHTML =
      '<p class="jm-navpop-h">Move through the journey</p>' +
      '<button type="button" data-np="all"><b id="jmNpAll">All stops</b><small>The whole journey on the map at once</small></button>' +
      '<button type="button" data-np="play"><b id="jmNpPlay">Play</b><small>Goes stop by stop on its own</small></button>' +
      '<button type="button" data-np="list"><b>Every stop</b><small>The list, to jump to any one</small></button>';
    $('.jm-nav').appendChild(pop);
    var a2 = $('#jmAll2');
    if (a2) a2.hidden = true;
    phoneNavEvents(more, pop);
  }
  /* ---------- 3D (8 Dec 2026, Pastor Anthony: "on all versions, on the map dropdown or somewhere, put a 3D button which
     shows that exact spot in 3D currently"): the same place, at the same zoom, tilted, with the real hills and valleys
     under it (the Dead Sea rift, the hills of Judea, Galilee, Sinai), shaded, with a sky, and today's buildings standing
     up where the modern map has them. Pressed again (2D), the flat map comes back where the 3D view was left. The
     journey's line and stops lie on the ground; the stops can be tapped as on the flat map. Drag to move; right-drag,
     Ctrl-drag or two fingers to tilt and turn; the compass (or North up) turns it back. Kept per device (htg.map3d).
     The heights are the free AWS Terrain Tiles (Mapzen's Terrarium tiles from SRTM and others: no key, no limits);
     where WebGL can't run, the 3D button isn't shown. The 2D map keeps running underneath: each move it makes (Back,
     Next, Play) the 3D view follows. ---------- */
  var DEM = {
    type: 'raster-dem',
    tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
    encoding: 'terrarium',
    tileSize: 256,
    maxzoom: 15,
    attribution:
      '<a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a> (Mapzen, SRTM)',
  };
  var D3 = { on: false, g: null, marks: [], ok: true, want: false, tok: 0 };
  try {
    D3.want = localStorage.getItem('htg.map3d') === '1';
  } catch (e) {
    /* private mode */
  }
  (function () {
    try {
      var c = document.createElement('canvas');
      D3.ok = !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch (e) {
      D3.ok = false;
    }
  })();
  function d3Motion(ms) {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
  }
  // every 3D button says what it will do; none shows on Google's map (it has its own 3D) or without WebGL
  function d3Buttons() {
    var off = !D3.ok || !map || BASE === 'google';
    document.querySelectorAll('[data-3d]').forEach(function (b) {
      b.hidden = off;
      var t = b.getAttribute('data-3d');
      if (t === 'toggle') {
        b.setAttribute('aria-pressed', String(D3.on));
        b.classList.toggle('on', D3.on);
      } else if (t === 'flip') {
        b.textContent = D3.on ? '2D' : '3D';
        b.setAttribute('aria-label', D3.on ? 'Back to the flat map (2D)' : 'See this spot in 3D: hills and valleys');
        b.title = D3.on ? 'Back to the flat map' : 'See this spot in 3D';
      }
    });
    // phones: the rail's 3D button turns into 2D, with North up under it
    var r = $('#jmRail [data-rail="3d"]'),
      on3 = D3.on && BASE !== 'google';
    if (r) {
      r.hidden = !D3.ok || !map;
      r.setAttribute('aria-pressed', String(on3));
      r.classList.toggle('on', on3);
      var tx = r.querySelector('svg text');
      if (tx) tx.textContent = on3 ? '2D' : '3D';
      r.setAttribute(
        'aria-label',
        on3 ? '2D: back to the flat map' : '3D: See this spot in 3D: hills and valleys (tap again for 2D)'
      );
    }
    var nr = $('#jmRail [data-rail="north"]');
    if (nr) nr.hidden = !on3;
    document.documentElement.classList.toggle('jm-3d', D3.on);
  }
  function d3Toggle() {
    if (D3.on) d3Close({ remember: true });
    else d3Open({ remember: true });
  }
  function d3Remember(on) {
    D3.want = on;
    try {
      localStorage.setItem('htg.map3d', on ? '1' : '0');
    } catch (e) {
      /* private mode */
    }
  }
  function d3Note(t) {
    var n = $('#jm3d .jm-gnote');
    if (!n) return;
    n.textContent = t;
    n.hidden = false;
    setTimeout(function () {
      n.hidden = true;
    }, 5000);
  }
  function d3Open(o) {
    o = o || {};
    if (!D3.ok || !map || BASE === 'google' || D3.on) return;
    if (o.remember) d3Remember(true);
    D3.on = true;
    var tok = ++D3.tok;
    var el = $('#jm3d');
    if (!el) {
      $('#jmMap').insertAdjacentHTML(
        'afterend',
        '<div class="jm-map jm-3dmap" id="jm3d" role="region" aria-label="3D map: drag to move; right-drag, Ctrl-drag or two fingers to tilt and turn"><div class="jm-3dm" id="jm3dm"></div>' +
          '<div class="jm-g-tools jm-3d-tools" role="toolbar" aria-label="3D map">' +
          '<button type="button" class="jm-gt-b" data-3dnorth aria-label="Turn north up and look straight down the valley"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l4 9h-8l4-9Z" fill="currentColor"/><path d="M8 12l4 9 4-9"/></svg>North up</button>' +
          '<button type="button" class="jm-gt-p" data-3d="flip">2D</button></div>' +
          '<p class="jm-gnote" role="status" hidden></p></div>'
      );
      el = $('#jm3d');
      el.querySelector('[data-3d="flip"]').addEventListener('click', d3Toggle);
      el.querySelector('[data-3dnorth]').addEventListener('click', d3North);
    }
    el.hidden = false;
    d3Buttons();
    maplibre()
      .then(function () {
        if (tok !== D3.tok || !D3.on) return;
        var c = map.getCenter(),
          phone = PHONE();
        if (D3.g) D3.g.remove();
        // the 2D map's GL layer draws at Leaflet's zoom less one (512-pixel tiles): the same zoom, the same spot
        var g = (D3.g = new maplibregl.Map({
          container: 'jm3dm',
          style: STYLE[BASE] || STYLE.modern,
          center: [c.lng, c.lat],
          zoom: Math.max(0, map.getZoom() - 1),
          pitch: 0,
          bearing: 0,
          maxPitch: phone ? 70 : 78,
          maxZoom: 17,
          // phones draw at most twice the pixels (three times is slow with heights) and skip the smoothing
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          antialias: !phone,
          fadeDuration: 200,
          dragRotate: true,
          touchPitch: true,
          attributionControl: { compact: true },
        }));
        if (!phone) g.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-left');
        var lang = viewerLang();
        g.on('style.load', function () {
          try {
            if (BASE === 'ancient') fixAncient(g);
            else fixModern(g, lang);
          } catch (e) {
            /* a style without that layer */
          }
          d3Dress(g);
          d3Draw();
          // tilt into it from where the flat map was
          g.easeTo({ pitch: 60, duration: d3Motion(1400) });
        });
        g.on('moveend', d3Height);
        g.on('rotate', d3Compass);
        g.on('pitch', d3Compass);
        g.on('error', function (e) {
          // a missing tile is nothing; a broken GL context is: back to the flat map
          if (e && e.error && /webgl|context/i.test(String(e.error.message || ''))) {
            D3.ok = false;
            d3Close();
          }
        });
        window.HTGMap3D.map = g;
      })
      .catch(function () {
        if (tok !== D3.tok) return;
        D3.ok = false;
        d3Close();
      });
  }
  // the heights, the shading, the sky and the buildings, on whichever map style
  function d3Dress(g) {
    if (!g.getSource('htg-dem')) g.addSource('htg-dem', DEM);
    if (!g.getSource('htg-hill')) g.addSource('htg-hill', DEM);
    g.setTerrain({ source: 'htg-dem', exaggeration: d3Exag(g.getZoom()) });
    var layers = g.getStyle().layers,
      before;
    // the shading goes over the land and water, under roads, buildings and names
    for (var i = 0; i < layers.length; i++)
      if (
        layers[i].type === 'symbol' ||
        layers[i].type === 'fill-extrusion' ||
        /road|highway|tunnel|bridge|building|boundary|aeroway|rail|transit/.test(layers[i].id)
      ) {
        before = layers[i].id;
        break;
      }
    var anc = BASE === 'ancient';
    if (anc && !g.getSource('htg-dare'))
      // the old map's own drawing (the Digital Atlas of the Roman Empire), on the ground
      g.addSource('htg-dare', {
        type: 'raster',
        tiles: ['https://dh.gu.se/tiles/imperium/{z}/{x}/{y}.png'],
        tileSize: 256,
        minzoom: 4,
        maxzoom: 11,
        attribution:
          '<a href="https://imperium.ahlfeldt.se/" target="_blank" rel="noopener">Digital Atlas of the Roman Empire</a> (CC BY 4.0)',
      });
    if (anc && !g.getLayer('htg-dare'))
      g.addLayer({ id: 'htg-dare', type: 'raster', source: 'htg-dare', paint: { 'raster-opacity': 1 } }, before);
    if (!g.getLayer('htg-hill'))
      g.addLayer(
        {
          id: 'htg-hill',
          type: 'hillshade',
          source: 'htg-hill',
          paint: {
            'hillshade-exaggeration': anc ? 0.55 : 0.45,
            'hillshade-shadow-color': anc ? '#5a4526' : '#3d4a3a',
            'hillshade-highlight-color': '#fffdf5',
            'hillshade-accent-color': anc ? '#6b5330' : '#4b5a46',
          },
        },
        before
      );
    // today's buildings stand up when you're close (the modern style has their heights)
    if (
      !anc &&
      !layers.some(function (l) {
        return l.type === 'fill-extrusion';
      }) &&
      g.getSource('openmaptiles')
    )
      g.addLayer(
        {
          id: 'htg-bld3d',
          type: 'fill-extrusion',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 14,
          paint: {
            'fill-extrusion-color': '#e3dccf',
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': 0.85,
          },
        },
        layers.filter(function (l) {
          return l.type === 'symbol';
        })[0] &&
          layers.filter(function (l) {
            return l.type === 'symbol';
          })[0].id
      );
    if (g.setSky)
      try {
        g.setSky(
          anc
            ? {
                'sky-color': '#a9c4dc',
                'horizon-color': '#f3e6c8',
                'fog-color': '#efe3c6',
                'sky-horizon-blend': 0.6,
                'horizon-fog-blend': 0.7,
                'fog-ground-blend': 0.35,
              }
            : {
                'sky-color': '#6fa8dc',
                'horizon-color': '#eaf2f8',
                'fog-color': '#f1f4f2',
                'sky-horizon-blend': 0.55,
                'horizon-fog-blend': 0.65,
                'fog-ground-blend': 0.3,
              }
        );
      } catch (e) {
        /* an older MapLibre without a sky */
      }
    // the journey: its line on the ground, under the names
    if (!g.getSource('htg-way'))
      g.addSource('htg-way', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    [
      ['htg-way-faint', 'faint', [0.2, 3], 2],
      ['htg-way-all', 'all', [1], 3.5],
      ['htg-way-into', 'into', [2.5, 2], 5],
    ].forEach(function (x) {
      if (g.getLayer(x[0])) return;
      g.addLayer({
        id: x[0],
        type: 'line',
        source: 'htg-way',
        filter: ['==', ['get', 'k'], x[1]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'c'],
          'line-width': x[3],
          'line-opacity': ['get', 'o'],
          'line-dasharray': x[2],
        },
      });
    });
  }
  // the heights half as much again (1.5x); further out, more, so the hills still show from a whole land away
  function d3Exag(z) {
    return Math.round(Math.max(1.5, Math.min(2.6, 1.5 + (9 - z) * 0.4)) * 10) / 10;
  }
  function d3Height() {
    var g = D3.g;
    if (!g || !g.getTerrain || !g.getTerrain()) return;
    var x = d3Exag(g.getZoom());
    if (x !== g.getTerrain().exaggeration) g.setTerrain({ source: 'htg-dem', exaggeration: x });
  }
  // the journey as the flat map shows it: the stops so far (all of them with All stops), the way into this stop bold
  function d3Draw() {
    var g = D3.g;
    if (!D3.on || !g || !g.getSource || !g.getSource('htg-way')) return;
    D3.marks.forEach(function (m) {
      m.remove();
    });
    D3.marks = [];
    if (CMP) return;
    var p = J[who],
      last = ALL ? p.stops.length - 1 : at,
      feats = [],
      seen = {};
    for (var i = 0; i <= last; i++) {
      var st = p.stops[i],
        c = legC(p, st),
        now = i === at,
        prev = i === at - 1,
        faint = !ALL && i < at - 1;
      if (!st || !st.ll) continue;
      if (i && p.stops[i - 1].ll)
        feats.push({
          type: 'Feature',
          properties: {
            c: c,
            k: ALL ? 'all' : now ? 'into' : 'faint',
            o: ALL ? (i <= at ? 0.9 : 0.5) : now ? 1 : 0.45,
          },
          geometry: {
            type: 'LineString',
            coordinates: [
              [p.stops[i - 1].ll[1], p.stops[i - 1].ll[0]],
              [st.ll[1], st.ll[0]],
            ],
          },
        });
      var key = st.ll.join(','),
        off = seen[key] || 0;
      seen[key] = off + 1;
      var d = document.createElement('span');
      d.className =
        'jm-d' + (now ? ' on' : '') + (faint ? ' faint' : '') + (ALL && i < at ? ' past' : '') + (prev ? ' prev' : '');
      d.style.setProperty('--c', c);
      d.textContent = faint ? '' : String(i + 1);
      d.title = i + 1 + '. ' + st.n;
      d.setAttribute('role', 'button');
      d.setAttribute('tabindex', faint ? '-1' : '0');
      d.setAttribute('aria-label', 'Stop ' + (i + 1) + ': ' + st.n);
      (function (k) {
        var go = function (e) {
          e.stopPropagation();
          stopPlay();
          pick(k, { fit: false });
        };
        d.addEventListener('click', go);
        d.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            go(e);
          }
        });
      })(i);
      var w = document.createElement('div');
      w.className = 'jm-3dd';
      w.style.zIndex = now ? 3 : prev ? 2 : 1;
      w.appendChild(d);
      D3.marks.push(
        new maplibregl.Marker({ element: w, offset: [ALL ? off * 14 : 0, 0] }).setLngLat([st.ll[1], st.ll[0]]).addTo(g)
      );
    }
    g.getSource('htg-way').setData({ type: 'FeatureCollection', features: feats });
    d3Era();
  }
  // the old map's names for that age, standing on the ground like the flat map's
  function d3Era() {
    var g = D3.g;
    if (!g) return;
    var e = BASE === 'ancient' ? eraOf((J[who].stops[at] || {}).yr) : null;
    if (g.getLayer('htg-dare')) g.setPaintProperty('htg-dare', 'raster-opacity', BASE === 'ancient' && !e ? 1 : 0);
    if (!e || !e.l) return;
    e.l.forEach(function (x) {
      var s = document.createElement('span');
      s.className = 'jm-era' + (x[3] ? ' jm-era-' + x[3] : '');
      s.textContent = x[0];
      s.setAttribute('aria-hidden', 'true');
      D3.marks.push(new maplibregl.Marker({ element: s }).setLngLat([x[2], x[1]]).addTo(g));
    });
  }
  // each move of the flat map underneath (Back, Next, Play, a stop picked), the 3D view makes too, keeping its tilt
  function d3Follow() {
    if (!D3.on || !D3.g || !map) return;
    var c = map.getCenter();
    D3.g.flyTo({
      center: [c.lng, c.lat],
      zoom: Math.max(0, map.getZoom() - 1),
      duration: d3Motion(1800),
      essential: false,
    });
  }
  function d3North() {
    if (D3.g) D3.g.easeTo({ bearing: 0, pitch: 60, duration: d3Motion(700) });
  }
  // the needle on North up points north as the view turns
  function d3Compass() {
    if (!D3.g) return;
    document.querySelectorAll('#jm3d [data-3dnorth] svg, #jmRail [data-rail="north"] svg').forEach(function (b) {
      b.style.transform = 'rotate(' + -D3.g.getBearing() + 'deg)';
    });
  }
  // back to the flat map, where the 3D view was left
  function d3Close(o) {
    o = o || {};
    if (!D3.on) return;
    if (o.remember) d3Remember(false);
    D3.on = false;
    D3.tok++;
    var g = D3.g;
    D3.g = null;
    if (g && map) {
      try {
        var c = g.getCenter();
        map.setView([c.lat, c.lng], Math.min(map.getMaxZoom(), g.getZoom() + 1), { animate: false });
      } catch (e) {
        /* the flat map stays where it was */
      }
    }
    D3.marks = [];
    if (g)
      try {
        g.setTerrain(null);
        g.remove();
      } catch (e) {
        /* already gone */
      }
    window.HTGMap3D.map = null;
    var el = $('#jm3d');
    if (el) el.hidden = true;
    d3Buttons();
  }
  // a new map style while in 3D: the 3D view takes it; Google's map has its own 3D
  function d3Base(kind, was) {
    if (kind === 'google') {
      if (D3.on) d3Close();
      return d3Buttons();
    }
    if (D3.on && D3.g && was !== kind) {
      D3.marks.forEach(function (m) {
        m.remove();
      });
      D3.marks = [];
      D3.g.setStyle(STYLE[kind] || STYLE.modern, { diff: false });
    } else if (!D3.on && D3.want && was === 'google') d3Open();
    d3Buttons();
  }
  // tests and the page's own tools can find the 3D map
  window.HTGMap3D = {
    map: null,
    flat: function () {
      return map;
    },
    toggle: d3Toggle,
  };
  /* the phone's one row (26 Nov 2026, Pastor Anthony's screenshot: the controls wrapped onto three rows over the map):
     the map style folds into one pill ("Ancient ▾") that opens the three; Compare, Passport and Groups stay as round
     buttons; From visitors, Start over and the Tour go into ⋯. The row of chips under it and the From visitors
     pop-up are gone, so the map shows. */
  var BASEN = { ancient: 'Ancient', modern: 'Modern', google: 'Google' };
  function phoneBar(ctl) {
    var base = $('.jm-base');
    if (!base || $('#jmBaseBtn')) return;
    ROW3.hidden = true;
    var pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'jmBaseBtn';
    pill.className = 'jm-basebtn';
    pill.setAttribute('aria-expanded', 'false');
    pill.setAttribute('aria-controls', 'jmBaseMenu');
    base.id = 'jmBaseMenu';
    base.parentNode.insertBefore(pill, base);
    function label() {
      var on = base.querySelector('[data-base][aria-pressed="true"]'),
        k = on ? on.getAttribute('data-base') : BASE_DEFAULT,
        era = $('#jmEra'),
        n = (BASEN[k] || 'Map') + (D3.on && k !== 'google' ? ' 3D' : '');
      pill.innerHTML =
        '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg><span>' +
        n +
        '</span><i aria-hidden="true"></i>';
      pill.setAttribute('aria-label', 'Map style: ' + n + (era && !era.hidden ? ' (' + era.textContent + ')' : ''));
    }
    label();
    new MutationObserver(label).observe(base, {
      attributes: true,
      subtree: true,
      attributeFilter: ['aria-pressed', 'hidden'],
    });
    var era = $('#jmEra');
    if (era) {
      new MutationObserver(label).observe(era, { childList: true, characterData: true, subtree: true });
      base.appendChild(era); // "Old map: …" shows inside the menu, not over the map
    }
    function baseOpen(on) {
      document.documentElement.classList.toggle('jm-base-open', on);
      pill.setAttribute('aria-expanded', String(on));
    }
    pill.addEventListener('click', function (e) {
      e.stopPropagation();
      baseOpen(!document.documentElement.classList.contains('jm-base-open'));
    });
    base.addEventListener('click', function (e) {
      if (e.target.closest('[data-base],[data-3d]')) setTimeout(baseOpen.bind(null, false), 120);
    });
    phoneRail();
  }
  /* the tool rail (26 Nov 2026, Pastor Anthony: "a small menu on the far right of the map where each feature has a
     preview"): round buttons down the right edge of the map. Tap one and it does its thing; the top button opens
     them all with their names and what each does; a long press on one shows just its preview. 3D and Street View
     join it when the map is Google's. */
  var RAIL = [
    {
      k: 'passport',
      n: 'Passport',
      d: 'The Bible places you’ve been, your stamps and photos',
      i: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/>',
      go: function () {
        $('[data-passport]').click();
      },
    },
    {
      k: 'plan',
      n: 'Visit plan',
      d: 'The places you want to see on a trip to the Holy Land',
      i: '<path d="M6 3h12v18l-6-4-6 4z"/>',
      go: function () {
        planOpen();
      },
    },
    {
      k: 'groups',
      n: 'Groups',
      d: 'Study with others: find a group, talk it over, video calls',
      i: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5"/>',
      go: function () {
        $('[data-groups]').click();
      },
    },
    {
      k: 'compare',
      n: 'Compare',
      d: 'Two people at once: see where their paths crossed',
      i: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6h4a3 3 0 0 1 3 3v6.5M15.5 18h-4a3 3 0 0 1-3-3V8.5"/>',
      go: function () {
        $('[data-cmp="pick"]').click();
      },
    },
    {
      // our 3D (the hills and valleys under this spot; again for the flat map); on Google's map, Google's 3D
      k: '3d',
      n: '3D',
      d: 'See this spot in 3D: hills and valleys (tap again for 2D)',
      i: '<text x="12" y="16.2" text-anchor="middle" font-size="11.5" font-weight="800" font-family="system-ui,sans-serif" fill="currentColor" stroke="none">3D</text>',
      go: function () {
        if (BASE !== 'google') return d3Toggle();
        var b = $('#jmG [data-g3d]');
        b && b.click();
      },
    },
    {
      // in 3D only: turn it back to north, looking in
      k: 'north',
      n: 'North up',
      d: 'Turn the 3D view back to north',
      i: '<path d="M12 3l4 9h-8l4-9Z" fill="currentColor"/><path d="M8 12l4 9 4-9"/>',
      go: function () {
        d3North();
      },
    },
    {
      k: 'sv',
      g: 1,
      n: 'Street View',
      d: 'Stand there: street-level photos from today',
      i: '<circle cx="12" cy="4.6" r="2.2"/><path d="M8.8 9.2h6.4l-.9 6.2h-1.5l-.5 6h-1.6l-.5-6H9.7Z"/>',
      go: function () {
        var b = $('#jmG [data-gsv]');
        b && b.click();
      },
    },
    {
      k: 'walks',
      n: 'Tour it today',
      d: 'Filmed tours of Bible places: Jerusalem, Galilee, Bethlehem and 60 more',
      i: '<path d="M8.5 3.5c1.5 0 2.3 1.6 2.3 3.6S9.9 11 8.6 11 6.4 9.2 6.4 7.1s.6-3.6 2.1-3.6zM6.8 13.2h3.6l-.3 2.4a1.5 1.5 0 0 1-3 0zM15.5 8.5c1.5 0 2.1 1.6 2.1 3.6s-.9 3.9-2.2 3.9-2.2-1.8-2.2-3.9.8-3.6 2.3-3.6zM13.9 18.2h3.6l-.3 2.4a1.5 1.5 0 0 1-3 0z"/>',
      go: function () {
        walksOpen();
      },
    },
    {
      k: 'visitors',
      n: 'Album',
      d: 'Every photo and video visitors have added from Bible places',
      i: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
      go: function () {
        albumOpen();
      },
    },
    {
      k: 'tour',
      n: 'Tour',
      d: 'How this map works, in 30 seconds',
      i: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.7v.4"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
      go: function () {
        tour();
      },
    },
  ];
  function railIcon(i) {
    return (
      '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      i +
      '</svg>'
    );
  }
  function phoneRail() {
    if ($('#jmRail')) return;
    var rail = document.createElement('nav');
    rail.className = 'jm-rail';
    rail.id = 'jmRail';
    rail.setAttribute('aria-label', 'Map tools');
    rail.innerHTML =
      '<button type="button" class="jm-rail-all" aria-expanded="false" aria-label="Show what each tool does">' +
      railIcon('<path d="M4 6h16M4 12h16M4 18h16"/>') +
      '<span class="jm-rail-t"><b>Map tools</b><small>Tap one to use it</small></span></button>' +
      RAIL.filter(function (r) {
        return !(KIDS && r.k === 'walks');
      })
        .map(function (r) {
          return (
            '<button type="button" class="jm-rail-b" data-rail="' +
            r.k +
            '"' +
            (r.g ? ' data-rg hidden' : r.k === 'north' ? ' hidden' : '') +
            ' aria-label="' +
            esc(r.n + ': ' + r.d) +
            '">' +
            railIcon(r.i) +
            '<span class="jm-rail-t"><b>' +
            esc(r.n) +
            '</b><small>' +
            esc(r.d) +
            '</small></span></button>'
          );
        })
        .join('');
    ($('.jm-stage') || document.body).appendChild(rail);
    d3Buttons();
    var html = document.documentElement,
      allB = rail.querySelector('.jm-rail-all');
    function open(on) {
      rail.classList.toggle('jm-rail-open', on);
      allB.setAttribute('aria-expanded', String(on));
    }
    function peek(b, on) {
      rail.querySelectorAll('.jm-rail-peek').forEach(function (x) {
        if (x !== b) x.classList.remove('jm-rail-peek');
      });
      b.classList.toggle('jm-rail-peek', on);
    }
    allB.addEventListener('click', function (e) {
      e.stopPropagation();
      open(!rail.classList.contains('jm-rail-open'));
    });
    // a long press: just that one's preview, and nothing happens
    var pressT = 0,
      pressed = null,
      longed = false;
    rail.addEventListener(
      'touchstart',
      function (e) {
        var b = e.target.closest('.jm-rail-b');
        if (!b || rail.classList.contains('jm-rail-open')) return;
        longed = false;
        pressed = b;
        pressT = setTimeout(function () {
          longed = true;
          peek(b, true);
          setTimeout(function () {
            peek(b, false);
          }, 2600);
        }, 450);
      },
      { passive: true }
    );
    ['touchend', 'touchmove', 'touchcancel'].forEach(function (ev) {
      rail.addEventListener(
        ev,
        function () {
          clearTimeout(pressT);
        },
        { passive: true }
      );
    });
    rail.addEventListener('contextmenu', function (e) {
      if (e.target.closest('.jm-rail-b')) e.preventDefault();
    });
    rail.addEventListener('click', function (e) {
      var b = e.target.closest('.jm-rail-b');
      if (!b) return;
      e.stopPropagation();
      if (longed && b === pressed) {
        longed = false;
        return;
      }
      var r = RAIL.filter(function (x) {
        return x.k === b.getAttribute('data-rail');
      })[0];
      open(false);
      peek(b, false);
      r && r.go();
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#jmRail')) open(false);
    });
    // where it sits: under the controls, above the Bible button; 3D and Street View only on Google's map
    function place() {
      var st = $('.jm-stage'),
        ctl = $('.jm-ctl');
      if (!st || !ctl) return;
      var top = Math.max(ctl.getBoundingClientRect().bottom - st.getBoundingClientRect().top + 12, 60);
      rail.style.top = top + 'px';
      // it stops above the Bible button (bottom right), whatever the phone's height; past that it scrolls
      var fab = $('.hb-fab'),
        railTop = st.getBoundingClientRect().top + top,
        stopAt = fab && fab.offsetParent !== null ? fab.getBoundingClientRect().top - 14 : window.innerHeight - 160;
      rail.style.maxHeight = Math.max(stopAt - railTop, 150) + 'px';
      var g =
        html.classList.contains('jm-on-google') ||
        (($('.jm-base [data-base="google"][aria-pressed="true"]') || 0) && 1);
      rail.querySelectorAll('[data-rg]').forEach(function (x) {
        x.hidden = !g;
      });
    }
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('jm-railfit', place);
    new MutationObserver(place).observe($('.jm-base'), {
      attributes: true,
      subtree: true,
      attributeFilter: ['aria-pressed'],
    });
    setTimeout(place, 800);
    // something new from visitors: a dot on its button
    RAIL.visitorsDot = function (on) {
      var v = rail.querySelector('[data-rail="visitors"]');
      v && v.classList.toggle('jm-dot', !!on);
    };
  }
  function navPop(open) {
    var pop = $('#jmNavPop'),
      more = $('#jmMore');
    if (!pop) return;
    pop.hidden = !open;
    more.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('jm-navpop-on', open);
    if (open) {
      $('#jmNpAll').textContent = ALL ? 'Step by step' : 'All stops';
      $('#jmNpPlay').textContent =
        ($('#jmPlay') || {}).getAttribute && $('#jmPlay').getAttribute('aria-pressed') === 'true' ? 'Pause' : 'Play';
    }
  }
  function phoneNavEvents(more, pop) {
    more.addEventListener('click', function () {
      navPop(pop.hidden);
    });
    pop.addEventListener('click', function (e) {
      var b = e.target.closest('[data-np]');
      if (!b) return;
      var w = b.getAttribute('data-np');
      navPop(false);
      if (w === 'all') setAll(!ALL);
      else if (w === 'play') $('#jmPlay').click();
      else if (w === 'list') {
        sheet(true);
        var d = $('.jm-all');
        if (d) {
          d.open = true;
          setTimeout(function () {
            d.scrollIntoView({ block: 'start', behavior: 'smooth' });
          }, 300);
        }
      }
    });
    document.addEventListener('click', function (e) {
      if (!pop.hidden && !e.target.closest('.jm-nav')) navPop(false);
      if (document.documentElement.classList.contains('jm-lt-open') && !e.target.closest('#jmLatest,#jmLtBtn'))
        ltOpen(false);
    });
    $('#jmLtBtn').addEventListener('click', function () {
      ltOpen(!document.documentElement.classList.contains('jm-lt-open'));
    });
    $('#jmTour').addEventListener('click', tour);
  }
  function ltOpen(on) {
    var h = document.documentElement;
    h.classList.toggle('jm-lt-open', on);
    h.classList.remove('jm-lt-show');
    var b = $('#jmLtBtn');
    if (b) b.setAttribute('aria-expanded', String(on));
  }
  var ltShown = false;
  function phoneLatest(n) {
    if (!PHONE()) return;
    phoneSetup();
    var b = $('#jmLtBtn');
    if (!b) return;
    b.hidden = false;
    b.classList.toggle('jm-chip-n', n > 0);
    if ($('#jmRail')) {
      RAIL.visitorsDot && RAIL.visitorsDot(n > 0);
      return; // phones: no pop-up over the map; From visitors is in the tool rail
    }
    if (ltShown) return;
    ltShown = true;
    // the pop-up, once a visit, after the welcome; then it folds into its button
    var h = document.documentElement,
      go = function () {
        var w = $('#jmIntro');
        if (w && !w.hidden) return setTimeout(go, 700);
        h.classList.add('jm-lt-show');
        setTimeout(function () {
          if (!h.classList.contains('jm-lt-show')) return;
          h.classList.add('jm-lt-fold');
          setTimeout(function () {
            h.classList.remove('jm-lt-show', 'jm-lt-fold');
            b.classList.add('jm-chip-ping');
            setTimeout(function () {
              b.classList.remove('jm-chip-ping');
            }, 900);
          }, 450);
        }, 5000);
      };
    setTimeout(go, 1200);
  }
  // Tour: each part of the page in turn, one line about it
  function tour() {
    ltOpen(false);
    navPop(false);
    sheet(false);
    var steps = [
      ['#jmPerson', 'Choose someone to follow through the Bible, stop by stop.'],
      ['.jm-base', 'The map as it was in Bible times, as it is today, or Google’s 3D and Street View.'],
      ['#jmBaseBtn', 'The map as it was in Bible times, as it is today, or Google’s 3D and Street View.'],
      ['[data-cmp="pick"]', 'Compare people and see where their paths crossed.'],
      ['.jm-nb-reset', 'Refresh map: back to the first stop, the map cleared.'],
      ['[data-passport]', 'Your passport: the Bible places you’ve been.'],
      ['[data-groups]', 'Your groups: a class or a trip, and what they’ve shared.'],
      ['#jmLtBtn', 'Photos and news visitors have added from Bible places.'],
      [
        '.jm-rail-all',
        'Map tools: your passport, groups, compare, visitors’ photos, and more. Tap here to see what each does.',
      ],
      ['#jmNext', 'The next stop. The line draws from where they were.'],
      ['#jmMore', 'Tap the middle for all stops at once, Play, or the list.'],
      ['#jmGrab', 'Pull this up for the story, photos, finds and the Scripture.'],
      ['.hb-fab', 'Read the Bible beside the map.'],
      ['.hv-btn', 'Ask out loud, like “Show me Paul’s journeys.”'],
    ];
    var k = 0,
      stop = false;
    function next() {
      if (stop) return;
      while (k < steps.length) {
        var el = document.querySelector(steps[k][0]);
        if (el && el.offsetParent !== null) break;
        k++;
      }
      if (k >= steps.length) return end();
      var t = steps[k++];
      tipShow(document.querySelector(t[0]), t[1] + '  (' + k + '/' + steps.length + ')', 3200);
      setTimeout(next, 3400);
    }
    function end() {
      stop = true;
      tipHide();
      document.removeEventListener('pointerdown', quit, true);
    }
    var quit = function (e) {
      if (e.target.closest && e.target.closest('#jmTour')) return;
      end();
    };
    setTimeout(function () {
      document.addEventListener('pointerdown', quit, true);
    }, 50);
    next();
  }
  phoneSetup();
  // ---------- Refresh (19 Nov 2026, Pastor Anthony: "brings ... the journey back to step 1, wipes the slate clean, so
  // the map doesn't get stuck with a bunch of lines"): comparing, playing and all-stops off; the first stop, alone ----------
  function resetMap() {
    UZ = null;
    stopPlay();
    hearOff();
    if (CMP) {
      CMP = null;
      document.documentElement.classList.remove('jm-comparing');
      if (cmpLayer) map.removeLayer(cmpLayer);
      cmpLayer = null;
      $('#jmCmp').hidden = true;
    }
    var pk = $('#jmPick');
    if (pk) pk.hidden = true;
    if (walker) {
      map.removeLayer(walker);
      walker = null;
    }
    if (ALL) {
      ALL = false;
      [
        ['#jmAll', 'Show all stops'],
        ['#jmAll2', 'All stops'],
      ].forEach(function (x) {
        var b = $(x[0]);
        if (b) {
          b.textContent = x[1];
          b.setAttribute('aria-pressed', 'false');
        }
      });
    }
    pick(0, { fly: true });
  }
  // ---------- start ----------
  document.addEventListener('click', function (e) {
    var rs = e.target.closest && e.target.closest('[data-reset]');
    if (rs) return resetMap();
    var t =
      e.target.closest &&
      e.target.closest(
        '#jmAll2,#jmZoomOut,[data-who],[data-stop],[data-read],[data-hear],[data-jump],[data-base],[data-line],[data-quiz],[data-panel],[data-save],[data-unsave],[data-trip],[data-cmp],[data-cx],#jmGrab,#jmPlay,#jmAll,#jmBack,#jmNext'
      );
    if (!t) return;
    if (t.hasAttribute('data-hear')) return hear(t);
    if (t.hasAttribute('data-cmp')) return cmpCmd(t.getAttribute('data-cmp'), t);
    if (t.hasAttribute('data-cx')) {
      var mk = CMP && CMP.marks[+t.getAttribute('data-cx')];
      if (mk) {
        progMove();
        map.flyTo(mk.getLatLng(), Math.max(map.getZoom(), 8), { duration: 0.7 });
        mk.openTooltip();
      }
      return;
    }
    if (t.hasAttribute('data-save')) return tripToggle(who, at);
    if (t.hasAttribute('data-trip')) return tripOut(t.getAttribute('data-trip'));
    if (t.hasAttribute('data-unsave')) {
      var u = t.getAttribute('data-unsave').split(':');
      return tripToggle(u[0], +u[1]);
    }
    if (t.hasAttribute('data-base')) return setBase(t.getAttribute('data-base'));
    if (t.hasAttribute('data-panel')) return panel(t.getAttribute('data-panel') === 'show');
    if (t.id === 'jmGrab') {
      if (t.dataset.dragged) return;
      return sheet(!document.documentElement.classList.contains('jm-sheet-up'));
    }
    if (t.hasAttribute('data-quiz')) return quiz(t.getAttribute('data-quiz'));
    if (t.hasAttribute('data-jump')) {
      var jp = t.getAttribute('data-jump').split(':');
      return choose(jp[0], +jp[1]);
    }
    if (t.hasAttribute('data-line')) {
      var re = new RegExp(t.getAttribute('data-line'));
      var k = J.timeline.stops.findIndex
        ? J.timeline.stops.findIndex(function (s3) {
            return re.test(s3.n);
          })
        : -1;
      return k >= 0 && choose('timeline', k);
    }
    if (t.id === 'jmPlay') return play();
    if (t.id === 'jmAll' || t.id === 'jmAll2') return setAll(!ALL);
    if (t.id === 'jmZoomOut') return setZout(!ZOUT);
    if (t.hasAttribute('data-who')) return choose(t.getAttribute('data-who'));
    if (t.hasAttribute('data-read')) {
      var ref = t.getAttribute('data-read');
      if (window.HTKBible) window.HTKBible.open(ref);
      else location.href = t.getAttribute('data-href');
      return;
    }
    stopPlay();
    if (t.id === 'jmBack') return pick(at - 1);
    if (t.id === 'jmNext') return pick(at + 1);
    if (t.hasAttribute('data-stop')) return pick(+t.getAttribute('data-stop'), { list: false });
  });
  $('#jmPerson').addEventListener('change', function () {
    if (this.value && this.value !== who) choose(this.value);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!$('#jmQuiz').hidden) return quiz('close');
      if (!$('#jmPick').hidden) return ($('#jmPick').hidden = true);
      if (CMP) return cmpDone();
      if (document.documentElement.classList.contains('jm-hidepanel')) return panel(true);
    }
    if (e.target.closest && e.target.closest('input,select,textarea,button,a,.hb')) return;
    if (e.key === 'ArrowRight') {
      stopPlay();
      pick(at + 1);
    } else if (e.key === 'ArrowLeft') {
      stopPlay();
      pick(at - 1);
    }
  });
  // the Bible pop-up's Map button (bible/src/app/41-book-info.js): go to that chapter's stop, staying with the person
  // you're following when they're in it
  window.addEventListener('message', function (e) {
    if (!/^https:\/\/(www\.)?heartturnglobal\.org$/.test(e.origin) && e.origin !== location.origin) return;
    var q = e.data && e.data.htgMap;
    if (!q || !/^[1-3A-Z]{3}$/.test(q.b)) return;
    var inCh = function (id) {
      var st = J[id].stops;
      for (var i = 0; i < st.length; i++)
        if (
          refs(st[i]).some(function (r) {
            return r.b === q.b && r.c === +q.c;
          })
        )
          return i;
      return -1;
    };
    var k = J[who] && !J[who].timeline ? inCh(who) : -1;
    if (k >= 0) return pick(k);
    var best = null;
    Object.keys(J).forEach(function (id) {
      if (J[id].timeline || best) return;
      var i = inCh(id);
      if (i >= 0) best = [id, i];
    });
    if (MAIN.indexOf(who) < 0 || !best) {
      MAIN.concat(MORE).some(function (id) {
        var i = J[id] ? inCh(id) : -1;
        if (i >= 0) best = [id, i];
        return i >= 0;
      });
    }
    if (best) choose(best[0], best[1]);
  });
  // a link to another stop on this page (#paul-12) moves the map there
  window.addEventListener('hashchange', function () {
    var g = /^#go=(.+)$/.exec(location.hash);
    if (g) return goKey(decodeURIComponent(g[1]));
    var h = /^#([a-z]+)(?:-(\d+))?$/.exec(location.hash);
    if (!h || !J[h[1]]) return;
    var n = h[2] ? +h[2] - 1 : 0;
    if (h[1] !== who) choose(h[1], n);
    else pick(n);
  });
  var m = /^#([a-z]+)(?:-(\d+))?$/.exec(location.hash),
    start = m && J[m[1]] ? { id: m[1], stop: m[2] ? +m[2] - 1 : 0 } : { id: who, stop: 0 };
  who = start.id;
  if (L && L.map) {
    map = L.map('jmMap', { scrollWheelZoom: true, worldCopyJump: true, zoomControl: false, maxZoom: 12 });
    var uzTouch = false;
    map.on('zoomstart', function () {
      uzTouch = Date.now() > progUntil;
      if (uzTouch) moveTok++; // their own zoom: the glide in on the stop stands down
    });
    map.on('dragstart', function () {
      moveTok++; // their own hand on the map: the same
    });
    map.on('zoomend', function () {
      eraDeclutter();
      if (uzTouch) UZ = map.getZoom();
      uzTouch = false;
    });
    L.control.zoom({ position: 'bottomleft' }).addTo(map);
    // 3D, by the + and − (computers; phones have it in the map style menu and the tool rail)
    var C3 = L.Control.extend({
      onAdd: function () {
        var b = L.DomUtil.create('button', 'jm-3d-btn');
        b.type = 'button';
        b.setAttribute('data-3d', 'flip');
        b.textContent = '3D';
        L.DomEvent.disableClickPropagation(b);
        b.addEventListener('click', d3Toggle);
        return b;
      },
    });
    new C3({ position: 'bottomleft' }).addTo(map);
    map.on('moveend', d3Follow);
    planMarks();
    BASE = '';
    setBase(wantBase(start.id, start.stop), true);
  } else $('#jmMap').hidden = true;
  // and in the map style choices (on phones, the map style menu)
  document.querySelectorAll('.jm-base').forEach(function (g) {
    if (g.querySelector('[data-3d]')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'jm-base-3d';
    b.setAttribute('data-3d', 'toggle');
    b.setAttribute('aria-pressed', 'false');
    b.title = 'See this spot in 3D: hills and valleys';
    b.textContent = '3D';
    b.addEventListener('click', d3Toggle);
    var era = g.querySelector('#jmEra');
    g.insertBefore(b, era || null);
  });
  d3Buttons();
  document.querySelectorAll('[data-base="google"]').forEach(function (b) {
    b.hidden = !LIVE_OK;
  });
  whoBar();
  list();
  $('#jmLine').innerHTML = lineHtml();
  tripDraw();
  pick(start.stop, { fly: false, hash: false });
  // 3D chosen before on this device: it opens in 3D
  if (D3.want) d3Open();
  intro();
  // a shared find (#find-<id>, from /interactive-bible/f/<id>/): its stop, and the find in view
  // a place from a passport or a trip album (#go=<find or place key>)
  var gm = /^#go=(.+)$/.exec(location.hash);
  if (gm) goKey(decodeURIComponent(gm[1]));
  var fm = /^#find-([a-z0-9-]+)$/.exec(location.hash);
  if (fm)
    goKey(fm[1]).then(function (ok) {
      if (!ok) return;
      setTimeout(function () {
        var x = document.querySelector('#jmCard [data-fdx="' + fm[1] + '"]');
        x = x && x.closest('article');
        if (x) {
          x.scrollIntoView({ block: 'center', behavior: 'smooth' });
          x.classList.add('jm-fd-hl');
        }
      }, 900);
    });
})();
