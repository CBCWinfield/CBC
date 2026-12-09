/* Language button: a globe and the language's short name ("EN", "ES", "عربي") in the header of every page, on the
   website and in the app; it opens the language list. The page is translated with Google Translate. The choice is
   kept in Google's own "googtrans" cookie, so every page opens in it until changed.
   (8 Dec 2026, Pastor Anthony: "I see the language toggle on the kids part. What about the rest of the pages?")
   Where it goes: any element marked data-lang-slot gets the button (the site's header, the kids headers). Inside the
   store apps the website's header is hidden, so the button goes at the top of the page instead: in the app's bar along
   the top on wide screens, in the Bible's own top bar on a phone (bible/src/app/07-page.js), and in a slim bar at the
   top of the site's other pages on a phone. The app's More page has a Language row too.
   window.HTGLang.open() shows the list, .set(code) picks one, .current() is the one in use, .fill() puts the button
   in any new slot; the 'htg:lang' event (detail.code) says a language was picked. assets/app-tabs.js loads this file
   on any page of the app that doesn't already have it. */
(function () {
  'use strict';
  var LANGS = [
    ['en', 'English'],
    ['es', 'Español'],
    ['zh-CN', '中文 (简体)'],
    ['zh-TW', '中文 (繁體)'],
    ['ko', '한국어'],
    ['vi', 'Tiếng Việt'],
    ['tl', 'Tagalog'],
    ['ar', 'العربية'],
    ['he', 'עברית'],
    ['fr', 'Français'],
    ['pt', 'Português'],
    ['ru', 'Русский'],
    ['uk', 'Українська'],
    ['hi', 'हिन्दी'],
    ['ja', '日本語'],
    ['de', 'Deutsch'],
    ['ht', 'Kreyòl ayisyen'],
    ['sw', 'Kiswahili'],
  ];

  // Google's own code for a language where it differs from ours: Hebrew is "iw" to Google Translate's page widget, and
  // a googtrans cookie of /en/he makes it do nothing at all (9 Dec 2026, Pastor Anthony: Hebrew left the site in
  // English but the logo). The cookie holds Google's code; everything else here, and every page, uses ours.
  var GOOGLE = { he: 'iw' };
  var OURS = { iw: 'he', fil: 'tl', zh: 'zh-CN', 'zh-cn': 'zh-CN', 'zh-tw': 'zh-TW' };
  function ours(code) {
    return OURS[code] || OURS[String(code).toLowerCase()] || code;
  }
  function cookieCode() {
    var m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }
  // a language passed in the address (?lang=he), for a page framed by another site that can't keep a cookie here
  var PARAM = '';
  try {
    PARAM = ours(new URLSearchParams(location.search).get('lang') || '');
  } catch (e) {
    PARAM = '';
  }
  function current() {
    var c = cookieCode();
    return c ? ours(c) : ENGLISH[PARAM] ? PARAM : 'en';
  }

  // the language's name in English (Google translates these into the language picked, so each is readable there too)
  var ENGLISH = {
    en: 'English',
    es: 'Spanish',
    'zh-CN': 'Chinese (Simplified)',
    'zh-TW': 'Chinese (Traditional)',
    ko: 'Korean',
    vi: 'Vietnamese',
    tl: 'Tagalog',
    ar: 'Arabic',
    he: 'Hebrew',
    fr: 'French',
    pt: 'Portuguese',
    ru: 'Russian',
    uk: 'Ukrainian',
    hi: 'Hindi',
    ja: 'Japanese',
    de: 'German',
    ht: 'Haitian Creole',
    sw: 'Swahili',
  };
  // the button's short name for each language, and the word "Language" in it (the button's name for screen readers,
  // in the language in use: Google doesn't translate aria-labels)
  var SHORT = {
    en: 'EN',
    es: 'ES',
    'zh-CN': '简体',
    'zh-TW': '繁體',
    ko: '한국어',
    vi: 'VI',
    tl: 'TL',
    ar: 'عربي',
    he: 'עברית',
    fr: 'FR',
    pt: 'PT',
    ru: 'RU',
    uk: 'UK',
    hi: 'हिन्दी',
    ja: '日本語',
    de: 'DE',
    ht: 'HT',
    sw: 'SW',
  };
  var WORD = {
    en: 'Language',
    es: 'Idioma',
    'zh-CN': '语言',
    'zh-TW': '語言',
    ko: '언어',
    vi: 'Ngôn ngữ',
    tl: 'Wika',
    ar: 'اللغة',
    he: 'שפה',
    fr: 'Langue',
    pt: 'Idioma',
    ru: 'Язык',
    uk: 'Мова',
    hi: 'भाषा',
    ja: '言語',
    de: 'Sprache',
    ht: 'Lang',
    sw: 'Lugha',
  };
  var RTL = /^(ar|he)$/;
  function nameOf(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === code) return LANGS[i][1];
    return code;
  }

  function setCookie(lang) {
    var host = location.hostname.replace(/^www\./, '');
    var value = lang === 'en' ? '' : '/en/' + (GOOGLE[lang] || lang);
    var expires = lang === 'en' ? '; expires=Thu, 01 Jan 1970 00:00:00 GMT' : '; max-age=31536000';
    [host, '.' + host, ''].forEach(function (d) {
      document.cookie = 'googtrans=' + value + '; path=/' + (d ? '; domain=' + d : '') + expires;
    });
  }

  // Google's own bar across the top, its pop-ups and its yellow highlight never show, on any page (the site's CSS says
  // so too; this covers the pages without it, such as the kids lesson pages, and the app). The language picker's look
  // is here as well, so it is the same everywhere it opens.
  var CSS =
    '.goog-te-banner-frame,body>.skiptranslate,#goog-gt-tt,.goog-te-balloon-frame,.goog-tooltip,.goog-te-spinner-pos,' +
    '.VIpgJd-ZVi9od-ORHb-OEVmcd,.VIpgJd-ZVi9od-aZ2wEe-wOHMyf,.VIpgJd-yAWNEb-L7lbkb{display:none!important}' +
    'body{top:0!important}html.translated-ltr,html.translated-rtl{margin-top:0!important}' +
    'font[style*="background-color"]{background:none!important;box-shadow:none!important}' +
    // Arabic and Hebrew: the small player that keeps the Bible playing on other pages (assets/now-playing.js) and the
    // Bible's "Back to verse N" read right to left too
    'html[data-lang-dir="rtl"] .htg-np,html[data-lang-dir="rtl"] #bxFollow{direction:rtl}' +
    // the language list: a sheet over the page, every language one tap
    '.htg-lang-dlg{box-sizing:border-box;width:min(560px,calc(100vw - 16px));max-height:min(720px,calc(100dvh - 32px));margin:auto;padding:0;border:0;border-radius:24px;background:#fff;color:#0f1d2b;box-shadow:0 30px 80px -20px rgba(11,26,42,.55);font:500 16px/1.35 "Sofia Sans","Segoe UI",system-ui,-apple-system,sans-serif;overflow:hidden}' +
    '.htg-lang-dlg[open]{display:flex;flex-direction:column}' +
    '.htg-lang-dlg::backdrop{background:rgba(11,26,42,.55)}' +
    '.htg-lang-dlg:not([open]){display:none}' +
    '.htg-lang-dlg.htg-lang-fallback{position:fixed;inset:0;z-index:2147483000}' +
    '.htg-lang-hd{display:flex;align-items:flex-start;gap:12px;padding:18px 16px 12px 18px}' +
    '.htg-lang-hd svg{flex:none;width:28px;height:28px;margin-top:2px;color:#0a6896}' +
    '.htg-lang-hd div{flex:1;min-width:0}' +
    '.htg-lang-hd h2{margin:0;font:800 24px/1.15 "Sofia Sans","Segoe UI",system-ui,sans-serif;letter-spacing:-.01em;color:inherit}' +
    '.htg-lang-hd p{margin:4px 0 0;color:#4b5d6e;font-size:14.5px}' +
    '.htg-lang-x{flex:none;display:grid;place-items:center;width:44px;height:44px;margin:-6px -8px 0 0;border:0;border-radius:50%;background:#f1f5f8;color:inherit;font:inherit;cursor:pointer}' +
    '.htg-lang-x:hover{background:#e4f4fd}' +
    '.htg-lang-x svg{width:20px;height:20px}' +
    '.htg-lang-ls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0;padding:4px 14px 18px;list-style:none;overflow:auto;-webkit-overflow-scrolling:touch}' +
    '.htg-lang-ls li{display:flex;min-width:0}' +
    '.htg-lang-o{flex:1;display:flex;align-items:center;gap:8px;min-width:0;min-height:56px;margin:0;padding:8px 10px 8px 12px;border:1px solid #d6e1e9;border-radius:16px;background:#fff;color:inherit;font:inherit;text-align:start;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.htg-lang-o:hover{border-color:#0a6896}' +
    '.htg-lang-o span{display:grid;gap:1px;flex:1;min-width:0}' +
    '.htg-lang-o b{justify-self:start;font-weight:800;font-size:16.5px;overflow-wrap:break-word;unicode-bidi:isolate}' +
    '.htg-lang-o small{color:#4b5d6e;font-size:13px;overflow-wrap:break-word}' +
    '.htg-lang-o i{flex:none;width:20px;height:20px;border-radius:50%;border:2px solid #c3d2de}' +
    '.htg-lang-o[aria-current="true"]{border-color:#0a6896;background:#e4f4fd}' +
    '.htg-lang-o[aria-current="true"] i{border:0;background:#0a6896 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27white%27 stroke-width=%273%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 12.5 4 4 8-9%27/%3E%3C/svg%3E") center/16px no-repeat}' +
    '.htg-lang-o:focus-visible,.htg-lang-x:focus-visible{outline:3px solid #0a6896;outline-offset:2px}' +
    '@media (max-width:380px){.htg-lang-ls{grid-template-columns:1fr}}' +
    '@media (min-width:1100px),(min-height:1000px) and (min-width:761px){.htg-lang-dlg{width:min(720px,calc(100vw - 48px));font-size:17px}.htg-lang-ls{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:6px 26px 28px}.htg-lang-hd{padding:26px 26px 14px}.htg-lang-hd h2{font-size:28px}.htg-lang-o{min-height:64px}.htg-lang-o b{font-size:18px}}' +
    '.htg-lang-dlg.htg-dark,html[data-theme="dark"] .htg-lang-dlg,html:has(.bx-night) .htg-lang-dlg{background:#0b1a2a;color:#e8eef3}' +
    '.htg-lang-dlg.htg-dark .htg-lang-hd p,.htg-lang-dlg.htg-dark .htg-lang-o small,html[data-theme="dark"] .htg-lang-dlg .htg-lang-hd p,html[data-theme="dark"] .htg-lang-dlg .htg-lang-o small,html:has(.bx-night) .htg-lang-dlg .htg-lang-hd p,html:has(.bx-night) .htg-lang-dlg .htg-lang-o small{color:#a9bed0}' +
    '.htg-lang-dlg.htg-dark .htg-lang-o,html[data-theme="dark"] .htg-lang-dlg .htg-lang-o,html:has(.bx-night) .htg-lang-dlg .htg-lang-o{background:#10243b;border-color:#24405f}' +
    '.htg-lang-dlg.htg-dark .htg-lang-o[aria-current="true"],html[data-theme="dark"] .htg-lang-dlg .htg-lang-o[aria-current="true"],html:has(.bx-night) .htg-lang-dlg .htg-lang-o[aria-current="true"]{background:#16324a;border-color:#5bc2f7}' +
    '.htg-lang-dlg.htg-dark .htg-lang-x,html[data-theme="dark"] .htg-lang-dlg .htg-lang-x,html:has(.bx-night) .htg-lang-dlg .htg-lang-x{background:#16324a}' +
    '.htg-lang-dlg.htg-dark .htg-lang-hd svg,html[data-theme="dark"] .htg-lang-dlg .htg-lang-hd svg,html:has(.bx-night) .htg-lang-dlg .htg-lang-hd svg{color:#5bc2f7}' +
    '@media (prefers-color-scheme:dark){html:not([data-theme="light"]) .htg-lang-dlg:not(.htg-light){background:#0b1a2a;color:#e8eef3}' +
    'html:not([data-theme="light"]) .htg-lang-dlg:not(.htg-light) .htg-lang-hd p,html:not([data-theme="light"]) .htg-lang-dlg:not(.htg-light) .htg-lang-o small{color:#a9bed0}' +
    'html:not([data-theme="light"]) .htg-lang-dlg:not(.htg-light) .htg-lang-o{background:#10243b;border-color:#24405f}' +
    'html:not([data-theme="light"]) .htg-lang-dlg:not(.htg-light) .htg-lang-o[aria-current="true"]{background:#16324a;border-color:#5bc2f7}' +
    'html:not([data-theme="light"]) .htg-lang-dlg:not(.htg-light) .htg-lang-x{background:#16324a}' +
    'html:not([data-theme="light"]) .htg-lang-dlg:not(.htg-light) .htg-lang-hd svg{color:#5bc2f7}}' +
    // the button: the same on every page (the site's header, the kids headers, the app); its colour is the header's
    '.htg-lang-btn{box-sizing:border-box;position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:44px;height:44px;margin:0;padding:0 14px 0 12px;border:1px solid currentColor;border-radius:999px;background:transparent;color:inherit;font-family:var(--ui,inherit);font-size:14.5px;font-weight:800;line-height:1;letter-spacing:.04em;white-space:nowrap;text-transform:none;cursor:pointer;flex:none;-webkit-tap-highlight-color:transparent;transition:background-color .15s}' +
    '.htg-lang-btn svg{display:block;flex:none;width:18px;height:18px}' +
    '.htg-lang-btn .lang-code{display:block;unicode-bidi:isolate}' +
    '.htg-lang-btn .lang-code-w{letter-spacing:0;font-size:14.5px}' +
    '.htg-lang-btn:hover{background:rgba(127,160,190,.18)}' +
    '.htg-lang-btn:focus-visible{outline:3px solid #5bc2f7;outline-offset:2px}' +
    '.lang-slot:not(:empty){display:inline-flex}' +
    // the app, wide screens: at the end of the tab bar along the top; the tabs stay centred while there is room
    '.htg-tabs-lang{display:none}' +
    '@media (min-width:761px){.htg-tabs-in.htg-tabs-has-lang::before{content:"";flex:1 1 0;min-width:0}' +
    '.htg-tabs-lang{flex:1 1 0;display:flex;justify-content:flex-end;align-items:center;min-width:max-content;margin-inline-start:6px}' +
    '.htg-tabs .htg-lang-btn{color:#0f1d2b;border-color:#c3d2de;background:#fff}' +
    '.htg-tabs .htg-lang-btn:hover{background:#f6f8fa}' +
    '.htg-tabs .htg-lang-btn:focus-visible{outline-color:#0a6896}' +
    '.htg-tabs.htg-dark .htg-lang-btn,html[data-theme="dark"] .htg-tabs:not(.htg-light) .htg-lang-btn{color:#e8eef3;border-color:#2c4a6b;background:#10243b}' +
    '.htg-tabs.htg-dark .htg-lang-btn:focus-visible,html[data-theme="dark"] .htg-tabs:not(.htg-light) .htg-lang-btn:focus-visible{outline-color:#5bc2f7}}' +
    '@media (min-width:761px) and (prefers-color-scheme:dark){html:not([data-theme="light"]) .htg-tabs:not(.htg-light) .htg-lang-btn{color:#e8eef3;border-color:#2c4a6b;background:#10243b}' +
    'html:not([data-theme="light"]) .htg-tabs:not(.htg-light) .htg-lang-btn:focus-visible{outline-color:#5bc2f7}}' +
    // the app, phones, the site's pages: a slim bar at the top, the logo and the button, on the page's own night blue
    '.htg-app-top{display:none}' +
    '@media (max-width:760px){html.in-app .htg-app-top{position:relative;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:12px;box-sizing:border-box;min-height:64px;padding:10px max(16px,env(safe-area-inset-right)) 6px max(20px,env(safe-area-inset-left));color:#fff}' +
    'html.in-app .htg-app-top.htg-app-top-solid{background:#0f3d7a}' +
    'html.in-app .htg-app-top .logo{display:block;height:38px;color:#fff}' +
    'html.in-app .htg-app-top .logo svg{display:block;height:100%;width:auto}' +
    '.htg-app-top-lang{display:flex;margin-inline-start:auto}' +
    '.htg-app-top .htg-lang-btn{border-color:rgba(255,255,255,.55)}}' +
    // (Arabic and Hebrew: the page itself is dir="rtl", so the bar's logo is on the right and the button on the left)
    // the app, phones, the Bible: in its top bar, at the end of the first row, beside Compare
    '.bx-bar-in>.bx-langbtn{display:none}' +
    // (its look is the bar's own buttons' (bx-btn): the globe above the short name, like the tools under it, so the
    // chapter's name keeps its room; the same height, the target reaching 44px above and below)
    '@media (max-width:760px){html.in-app .bx-bar-in>.bx-langbtn{display:flex;grid-row:1;grid-column:5;justify-self:end;align-self:center}' +
    'html.in-app .bx-bar-in>.bx-langbtn .htg-lang-btn{flex-direction:column;gap:1px;width:auto;min-width:40px;height:38px;min-height:38px;padding:0 5px;border-radius:14px;font-size:10.5px;letter-spacing:.03em;border:1px solid var(--line,#d6e1e9);background:var(--white,#fff);color:var(--ink,#0f1d2b)}' +
    'html.in-app .bx-bar-in>.bx-langbtn .htg-lang-btn .lang-code-w{font-size:10px;letter-spacing:0}' +
    'html.in-app .bx-bar-in>.bx-langbtn .htg-lang-btn svg{width:15px;height:15px}' +
    'html.in-app .bx-bar-in>.bx-langbtn .htg-lang-btn::after{content:"";position:absolute;inset:-3px 0}' +
    'html.in-app .bx-bar-in>.bx-langbtn .htg-lang-btn:hover{border-color:var(--sky-ink,#0a6896)}' +
    'html.in-app .bx-night .bx-bar-in>.bx-langbtn .htg-lang-btn{background:#132a40;border-color:#24394d;color:#e8eef3}}' +
    // the narrowest phones (320px): the first row is full, so it ends the search row instead
    '@media (max-width:359px){html.in-app .bx-bar-in>.bx-row3{grid-column:1/6}' +
    'html.in-app .bx-bar-in>.bx-langbtn{grid-row:auto;grid-column:6;order:3;justify-self:stretch}' +
    'html.in-app .bx-bar-in>.bx-langbtn .htg-lang-btn{width:100%;min-width:34px;padding:0 1px;border-radius:12px}' +
    'html.in-app .bx-bar-in>.bx-langbtn .htg-lang-btn .lang-code-w{font-size:9.5px}}' +
    '@media (prefers-reduced-motion:reduce){.htg-lang-btn{transition:none}}' +
    '@media print{.htg-lang-btn,.htg-app-top,.htg-tabs-lang{display:none!important}}' +
    '@media print{.htg-lang-dlg{display:none!important}}';
  function css() {
    if (document.getElementById('htgLangCss')) return;
    var st = document.createElement('style');
    st.id = 'htgLangCss';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  var GLOBE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>';

  // Pick a language: the cookie, then the page again in it (Google translates as the page loads)
  function choose(code) {
    if (!ENGLISH[code]) return;
    if (code === current()) return;
    setCookie(code);
    try {
      window.dispatchEvent(new CustomEvent('htg:lang', { detail: { code: code } }));
    } catch (e) {
      /* very old browser */
    }
    location.reload();
  }

  // The list of languages, as a sheet over the page (the app's More page opens it; anything can: HTGLang.open())
  var dlg = null,
    back = null;
  function close() {
    if (!dlg) return;
    if (dlg.close && dlg.open) dlg.close();
    else dlg.removeAttribute('open');
  }
  function open(opts) {
    css();
    opts = opts || {};
    var cur = current();
    if (dlg && dlg.parentNode) dlg.parentNode.removeChild(dlg);
    dlg = document.createElement('dialog');
    dlg.className = 'htg-lang-dlg';
    dlg.id = 'htgLangDlg';
    dlg.setAttribute('aria-labelledby', 'htgLangH');
    if (opts.look === 'dark') dlg.classList.add('htg-dark');
    if (opts.look === 'light') dlg.classList.add('htg-light');
    if (RTL.test(cur)) dlg.setAttribute('dir', 'rtl');
    dlg.innerHTML =
      '<div class="htg-lang-hd">' +
      GLOBE +
      '<div><h2 id="htgLangH">Language</h2><p>The app and the website show in the language you pick.</p></div>' +
      '<button type="button" class="htg-lang-x" aria-label="Close" data-lang-close><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<ul class="htg-lang-ls" aria-labelledby="htgLangH">' +
      LANGS.map(function (l) {
        var here = l[0] === cur;
        return (
          '<li><button type="button" class="htg-lang-o" data-lang="' +
          l[0] +
          '"' +
          (here ? ' aria-current="true"' : '') +
          '><span><b class="notranslate" lang="' +
          l[0] +
          '">' +
          l[1] +
          '</b>' +
          (l[0] !== 'en' ? '<small>' + ENGLISH[l[0]] + '</small>' : '') +
          '</span><i aria-hidden="true"></i></button></li>'
        );
      }).join('') +
      '</ul>';
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || (e.target.closest && e.target.closest('[data-lang-close]'))) return close();
      var b = e.target.closest && e.target.closest('[data-lang]');
      if (!b) return;
      if (b.getAttribute('data-lang') === cur) return close();
      choose(b.getAttribute('data-lang'));
    });
    dlg.addEventListener('close', function () {
      if (back && back.focus) back.focus();
      back = null;
    });
    back = document.activeElement;
    document.body.appendChild(dlg);
    if (dlg.showModal) dlg.showModal();
    else {
      dlg.classList.add('htg-lang-fallback');
      dlg.setAttribute('open', '');
      document.addEventListener('keydown', function esc(e) {
        if (e.key !== 'Escape') return;
        document.removeEventListener('keydown', esc);
        close();
      });
    }
    var on = dlg.querySelector('[aria-current="true"]') || dlg.querySelector('[data-lang]');
    if (on) on.focus();
    return dlg;
  }

  function loadGoogle() {
    var holder = document.createElement('div');
    holder.id = 'google_translate_element';
    holder.hidden = true;
    document.body.appendChild(holder);
    window.htgTranslateInit = function () {
      new window.google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false }, holder.id);
    };
    var s = document.createElement('script');
    s.src = 'https://translate.google.com/translate_a/element.js?cb=htgTranslateInit';
    s.async = true;
    document.head.appendChild(s);
  }

  // The button: the globe and the short name of the language in use; its name for screen readers ("Language:
  // English", "Idioma: Español") is in that language. A slot's data-lang-slot value adds classes (the Bible's bar:
  // bx-btn, its own buttons' look).
  function nonLatin(t) {
    return /[^\u0000-\u024f]/.test(t);
  }
  function label(b, code) {
    var short = SHORT[code] || code.slice(0, 2).toUpperCase();
    var c = b.querySelector('.lang-code');
    c.textContent = short;
    c.setAttribute('lang', code);
    c.classList.toggle('lang-code-w', nonLatin(short));
    var name = (WORD[code] || WORD.en) + ': ' + nameOf(code);
    b.setAttribute('aria-label', name);
    b.setAttribute('title', name);
    b.setAttribute('lang', code);
    b.setAttribute('dir', RTL.test(code) ? 'rtl' : 'ltr');
    b.setAttribute('data-lang-now', code);
  }
  function button(slot) {
    if (slot.querySelector('.htg-lang-btn')) return;
    css();
    var b = document.createElement('button');
    b.type = 'button';
    b.className = ('lang-pick htg-lang-btn ' + (slot.getAttribute('data-lang-slot') || '')).trim();
    b.setAttribute('aria-haspopup', 'dialog');
    b.innerHTML = GLOBE + '<span class="lang-code notranslate"></span>';
    label(b, current());
    b.addEventListener('click', function () {
      open({ look: slot.getAttribute('data-lang-look') || '' });
    });
    slot.appendChild(b);
  }
  // a language picked: every button says so at once (the page then opens again in it)
  window.addEventListener('htg:lang', function (e) {
    var code = e && e.detail && e.detail.code;
    if (!code || !ENGLISH[code]) return;
    [].forEach.call(document.querySelectorAll('.htg-lang-btn'), function (b) {
      label(b, code);
    });
  });

  // Inside the app (html.in-app, set by every page's head; the kids pages have their own headers with the button):
  // the website's header is hidden, so the button goes at the top of the page
  function inApp() {
    return document.documentElement.classList.contains('in-app');
  }
  function appPlaces() {
    if (!inApp() || !document.body) return;
    // wide screens: the app's tab bar along the top (assets/app-tabs.js; the Bible's own copy, #bxNav)
    [].forEach.call(document.querySelectorAll('.htg-tabs .htg-tabs-in'), function (row) {
      if (row.querySelector('.htg-tabs-lang')) return;
      var s = document.createElement('span');
      s.className = 'htg-tabs-lang';
      s.setAttribute('data-lang-slot', '');
      row.appendChild(s);
      row.classList.add('htg-tabs-has-lang');
    });
    // phones, the site's pages (not the Bible, whose own top bar has it): a slim bar with the logo where the website's
    // header would be
    var head = document.querySelector('.site-head');
    if (head && !/^\/bible\/(index\.html)?$/.test(location.pathname) && !document.getElementById('htgAppTop')) {
      var bar = document.createElement('div');
      bar.className = 'htg-app-top';
      bar.id = 'htgAppTop';
      var logo = head.querySelector('.logo');
      if (logo) {
        var l = logo.cloneNode(true);
        l.removeAttribute('id');
        bar.appendChild(l);
      }
      var s2 = document.createElement('span');
      s2.className = 'htg-app-top-lang';
      s2.setAttribute('data-lang-slot', '');
      bar.appendChild(s2);
      if (!(head.parentNode.classList && head.parentNode.classList.contains('on-night')))
        bar.classList.add('htg-app-top-solid');
      head.parentNode.insertBefore(bar, head.nextSibling);
    }
  }
  // every slot on the page gets its button (again after something new is drawn: the Bible's bar, the app's tabs)
  function fill() {
    appPlaces();
    [].forEach.call(document.querySelectorAll('[data-lang-slot]'), button);
  }

  // Printing in another language: wait until the translation of newly drawn pages (sheets, plans) goes quiet.
  window.HTGLang = {
    code: current,
    current: current,
    name: function (code) {
      return nameOf(code || current());
    },
    rtl: function (code) {
      return RTL.test(code || current());
    },
    list: function () {
      return LANGS.map(function (l) {
        return { code: l[0], name: l[1], english: ENGLISH[l[0]] };
      });
    },
    open: open,
    close: close,
    set: choose,
    fill: fill,
    short: function (code) {
      code = code || current();
      return SHORT[code] || code;
    },
    settle: function (root, max) {
      return new Promise(function (res) {
        if (current() === 'en' || !window.MutationObserver || !root) return res();
        var quiet,
          done = false;
        var mo = new MutationObserver(function () {
          clearTimeout(quiet);
          quiet = setTimeout(finish, 700);
        });
        function finish() {
          if (done) return;
          done = true;
          mo.disconnect();
          clearTimeout(hard);
          res();
        }
        mo.observe(root, { subtree: true, childList: true, characterData: true });
        quiet = setTimeout(finish, 1500);
        var hard = setTimeout(finish, max || 6000);
      });
    },
  };

  // The logo in the language picked: the same heart and cross, with the site's name in that language, from logo/<lang>.svg
  // beside this file: Heart Turn Global's (assets/logo/, drawn by _build/logo_langs.js) or Heart Turn Kids' (kids/logo/,
  // _build/logo_kids_langs.js; this file is copied there by build.py). Only our own logos are swapped (the heart's outline
  // is in them), never another site's. The Kids app's top bar takes it from window.HTK_LANG_LOGO (kids/app.js logoHTML),
  // told by 'htk:langlogo'.
  var LOGO_LANGS = /^(es|pt|fr|de|tl|vi|ru|uk|ht|sw|zh-CN|zh-TW|ko|ja|ar|he|hi)$/;
  var HERE = document.currentScript && document.currentScript.src;
  function langLogo(lang) {
    if (!LOGO_LANGS.test(lang) || !window.fetch || !HERE) return;
    var ours = function (s) {
      return s.innerHTML.indexOf('M246 125L246 380') >= 0;
    };
    // Heart Turn Global: the svg inside the logo link; Heart Turn Kids' lesson pages: the svg that is the logo (the wide
    // one and the stacked one: the first is swapped, the other goes)
    var olds = [].filter.call(document.querySelectorAll('.logo svg, .foot-logo svg'), ours),
      kids = [].filter.call(document.querySelectorAll('.brand svg.logo'), ours),
      app = document.getElementById('brandLogo');
    if (!olds.length && !kids.length && !app) return;
    fetch(new URL('logo/' + lang + '.svg?v=1', HERE).href)
      .then(function (r) {
        return r.ok ? r.text() : '';
      })
      .then(function (t) {
        if (!/^<svg/.test(t)) return;
        var make = function (cls) {
          var box = document.createElement('div');
          box.innerHTML = t;
          var svg = box.firstElementChild;
          svg.removeAttribute('role');
          svg.setAttribute('aria-hidden', 'true');
          svg.setAttribute('focusable', 'false');
          svg.setAttribute('class', (cls + ' notranslate').trim());
          return svg;
        };
        olds.forEach(function (old) {
          old.parentNode.replaceChild(make(old.getAttribute('class') || ''), old);
        });
        kids.forEach(function (old, i) {
          if (i) old.parentNode.removeChild(old);
          else old.parentNode.replaceChild(make('logo logo-lang'), old);
        });
        if (app) {
          window.HTK_LANG_LOGO = t;
          try {
            window.dispatchEvent(new CustomEvent('htk:langlogo'));
          } catch (e) {
            /* very old browser: the English logo stays */
          }
        }
      })
      .catch(function () {});
  }

  // pages drawn before this file ran (the Bible app's More) can now show the language row
  try {
    window.dispatchEvent(new CustomEvent('htg:langready'));
  } catch (e) {
    /* very old browser */
  }

  // Arabic and Hebrew read right to left: Google turns the words, and the app's own bars and grids (the tab bar, More,
  // the language list) turn with them, by this mark (data-lang-dir="rtl" on <html>)
  // A cookie in our own code where Google's differs (/en/he, set before 9 Dec 2026), or a language passed in the address
  // (?lang=he: a page framed by another site, heartturnkids.org <-> heartturnglobal.org, whose cookie this site can't
  // read): the cookie is set in Google's code before Google's script reads it, so the page turns on this load.
  (function () {
    var want = ENGLISH[PARAM] ? PARAM : '',
      c = cookieCode();
    if (want && want !== (c ? ours(c) : 'en')) setCookie(want);
    else if (c && GOOGLE[ours(c)] && c !== GOOGLE[ours(c)]) setCookie(ours(c));
  })();
  // The page's own marks, for every section alike: its language (lang), its direction (dir="rtl" for Arabic and
  // Hebrew; Google's translated-rtl class only names it), and data-lang / data-lang-dir for the site's own CSS
  function marks() {
    var h = document.documentElement,
      code = current();
    if (code === 'en') return;
    h.setAttribute('data-lang', code);
    if (RTL.test(code)) {
      h.setAttribute('data-lang-dir', 'rtl');
      if (h.getAttribute('dir') !== 'rtl') h.setAttribute('dir', 'rtl');
    }
  }
  marks();

  function start() {
    fill();
    if (current() !== 'en') {
      css();
      marks();
      loadGoogle();
      langLogo(current());
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
