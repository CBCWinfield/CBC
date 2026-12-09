/* The app's tab bar (7 Dec 2026, Pastor Anthony): inside the store apps (iPhone, iPad and Android) every page has the
   same five tabs at the bottom: Bible, Tour (the Interactive Bible), Kids, Academy and More (a page of everything else,
   in the Bible app: /bible/#more). One file draws them everywhere, with their look:
   - the Bible app (/bible/) loads it before bible/app.js and puts the tabs in its own tab row (bible/src/app/07-page.js);
   - every other page of the site loads it in the app from the line in its head (IN_APP_JS in _build/build.py);
   - the kids pages load it in the app from kids/move.js.
   On the website (any browser, not the app) nothing is drawn and nothing changes. Never inside a frame (the kids
   site's Bible sheet is the Bible app in a frame). */
(function () {
  'use strict';
  if (window.HTGAppTabs) return;
  var SVG = {
    bible: '<path d="M4 5c3-1.5 5.5-1.5 8 0v15c-2.5-1.5-5-1.5-8 0zM20 5c-3-1.5-5.5-1.5-8 0v15c2.5-1.5 5-1.5 8 0z"/>',
    tour: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    kids: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0"/><path d="M9.2 9.6h.01M14.8 9.6h.01"/>',
    academy:
      '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v5c3 2.4 8 2.4 11 0v-5"/><path d="M21.5 9v5.5"/>',
    more: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  };
  // [key, label, address, what the Bible app does with it (data-bxv)]
  var TABS = [
    ['bible', 'Bible', '/bible/#bible', 'bible'],
    ['tour', 'Tour', '/interactive-bible/', ''],
    ['kids', 'Kids', '/kids/welcome/', ''],
    ['academy', 'Academy', '/heartturnacademy/', ''],
    ['more', 'More', '/bible/#more', 'more'],
  ];
  // what a screen reader says after the name: hidden words, not an aria-label, so Google Translate turns them too
  var LABEL = { tour: ': the Interactive Bible', more: ': Today, Plans, Community, Journal and more' };
  var WAITING = '. Today’s devotion is waiting';
  var CSS =
    '.htg-tabs{position:fixed;left:0;right:0;bottom:0;z-index:55;margin:0;padding:0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);background:#fff;border-top:1px solid #d6e1e9;box-shadow:0 -10px 26px -20px rgba(11,26,42,.55);-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
    '.htg-tabs-in{display:flex;max-width:640px;margin:0 auto;padding:4px 4px 2px;gap:0}' +
    '.htg-tab{position:relative;flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:56px;padding:2px 1px;border-radius:14px;color:#4b5d6e;background:none;font:700 11px/1.1 "Sofia Sans","Segoe UI",system-ui,-apple-system,sans-serif;letter-spacing:-.01em;text-decoration:none;text-transform:none;-webkit-tap-highlight-color:transparent;cursor:pointer}' +
    '.htg-tab .htg-tab-n{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.htg-vh{position:absolute!important;width:1px!important;height:1px!important;margin:-1px!important;padding:0!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important;border:0!important}' +
    // another language (assets/translate.js): a longer name takes two short lines on a phone instead of being cut;
    // Arabic and Hebrew put the tabs right to left
    'html[data-lang] .htg-tab .htg-tab-n{white-space:normal;text-align:center;line-height:1.05;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}' +
    'html[data-lang-dir="rtl"] .htg-tabs-in{direction:rtl}' +
    'html[data-lang-dir="rtl"] .htg-tab.htg-dot::after{left:auto;right:calc(50% + 9px)}' +
    '.htg-tab svg{flex:none;width:22px;height:22px;padding:3px 15px;box-sizing:content-box;border-radius:999px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:background-color .15s}' +
    '.htg-tab:hover{color:#0f1d2b}' +
    '.htg-tab[aria-current="page"]{color:#0a6896}' +
    '.htg-tab[aria-current="page"] svg{background:#e4f4fd}' +
    '.htg-tab:focus-visible{outline:3px solid #0a6896;outline-offset:-3px}' +
    '.htg-tab.htg-dot::after{content:"";position:absolute;top:6px;left:calc(50% + 9px);width:8px;height:8px;border-radius:50%;background:#e8a317;box-shadow:0 0 0 2px #fff}' +
    '.htg-tabs.htg-dark,html[data-theme="dark"] .htg-tabs:not(.htg-light){background:#0b1a2a;border-color:#1c3954;box-shadow:0 -10px 26px -20px rgba(0,0,0,.8)}' +
    '.htg-tabs.htg-dark .htg-tab,html[data-theme="dark"] .htg-tabs:not(.htg-light) .htg-tab{color:#a9bed0}' +
    '.htg-tabs.htg-dark .htg-tab:hover,html[data-theme="dark"] .htg-tabs:not(.htg-light) .htg-tab:hover{color:#e8eef3}' +
    '.htg-tabs.htg-dark .htg-tab[aria-current="page"],html[data-theme="dark"] .htg-tabs:not(.htg-light) .htg-tab[aria-current="page"]{color:#5bc2f7}' +
    '.htg-tabs.htg-dark .htg-tab[aria-current="page"] svg,html[data-theme="dark"] .htg-tabs:not(.htg-light) .htg-tab[aria-current="page"] svg{background:#16324a}' +
    '.htg-tabs.htg-dark .htg-tab:focus-visible,html[data-theme="dark"] .htg-tabs:not(.htg-light) .htg-tab:focus-visible{outline-color:#5bc2f7}' +
    '.htg-tabs.htg-dark .htg-dot::after,html[data-theme="dark"] .htg-tabs:not(.htg-light) .htg-dot::after{box-shadow:0 0 0 2px #0b1a2a}' +
    '@media (prefers-color-scheme:dark){html:not([data-theme="light"]) .htg-tabs:not(.htg-light){background:#0b1a2a;border-color:#1c3954;box-shadow:0 -10px 26px -20px rgba(0,0,0,.8)}' +
    'html:not([data-theme="light"]) .htg-tabs:not(.htg-light) .htg-tab{color:#a9bed0}' +
    'html:not([data-theme="light"]) .htg-tabs:not(.htg-light) .htg-tab:hover{color:#e8eef3}' +
    'html:not([data-theme="light"]) .htg-tabs:not(.htg-light) .htg-tab[aria-current="page"]{color:#5bc2f7}' +
    'html:not([data-theme="light"]) .htg-tabs:not(.htg-light) .htg-tab[aria-current="page"] svg{background:#16324a}' +
    'html:not([data-theme="light"]) .htg-tabs:not(.htg-light) .htg-tab:focus-visible{outline-color:#5bc2f7}' +
    'html:not([data-theme="light"]) .htg-tabs:not(.htg-light) .htg-dot::after{box-shadow:0 0 0 2px #0b1a2a}}' +
    '@media (max-width:360px){.htg-tab svg{padding:3px 8px}.htg-tab{font-size:10.5px}}' +
    '@media (prefers-reduced-motion:reduce){.htg-tab svg{transition:none}}' +
    '@media print{.htg-tabs{display:none!important}}' +
    // the other pages: room under the content for the bar, and what floats at the bottom waits above it
    // phones and narrow windows: room under the content for the bar, and what floats at the bottom waits above it
    '@media (max-width:760px){' +
    'html.htg-tabbed{--htg-tabs-h:calc(63px + env(safe-area-inset-bottom));scroll-padding-bottom:var(--htg-tabs-h)}' +
    'html.htg-tabbed body{padding-bottom:calc(var(--htg-tabs-h) + 64px)!important}' +
    'html.htg-tabbed .hv-btn{bottom:calc(var(--htg-tabs-h) + 14px)!important}' +
    'html.htg-tabbed .hv-card{bottom:calc(var(--htg-tabs-h) + 78px)!important}' +
    'html.htg-tabbed .hv-tip{bottom:calc(var(--htg-tabs-h) + 22px)!important}' +
    'html.htg-tabbed .hb-fab{bottom:calc(var(--htg-tabs-h) + 14px)!important}' +
    'html.htg-tabbed .chat-toast,html.htg-tabbed .toast{bottom:calc(var(--htg-tabs-h) + 16px)!important}' +
    'html.htg-tabbed .chat-pop{bottom:calc(var(--htg-tabs-h) + 12px)!important}}' +
    'html.htg-tabbed #htkBack,html.htg-tabbed .app-back{display:none!important}' +
    // wide screens (iPad, the app on a Mac; the Bible's own tab row moves to the top at the same width): the tabs are a
    // bar along the top, icon and name side by side; the page starts below it
    '@media (min-width:761px){' +
    '.htg-tabs{top:0;bottom:auto;padding-top:env(safe-area-inset-top);padding-bottom:0;border-top:0;border-bottom:1px solid #d6e1e9;box-shadow:0 8px 22px -20px rgba(11,26,42,.5)}' +
    '.htg-tabs-in{max-width:1320px;justify-content:center;gap:6px;padding:8px 16px}' +
    '.htg-tab{flex:0 0 auto;flex-direction:row;gap:8px;min-height:44px;min-width:44px;padding:0 18px;border-radius:999px;font-size:15.5px;font-weight:800;letter-spacing:0}' +
    '.htg-tab svg{width:20px;height:20px;padding:0;background:none!important}' +
    '.htg-tab:hover{background:#f6f8fa}' +
    '.htg-tab[aria-current="page"]{background:#e4f4fd}' +
    '.htg-tab.htg-dot::after{top:7px;left:33px}' +
    '.htg-tabs.htg-dark,html[data-theme="dark"] .htg-tabs:not(.htg-light){border-color:#1c3954}' +
    '.htg-tabs.htg-dark .htg-tab:hover,html[data-theme="dark"] .htg-tabs:not(.htg-light) .htg-tab:hover{background:#132a40}' +
    '.htg-tabs.htg-dark .htg-tab[aria-current="page"],html[data-theme="dark"] .htg-tabs:not(.htg-light) .htg-tab[aria-current="page"]{background:#16324a}' +
    'html.htg-tabbed{--htg-tabs-h:calc(61px + env(safe-area-inset-top));scroll-padding-top:var(--htg-tabs-h)}' +
    'html.htg-tabbed body{padding-top:var(--htg-tabs-h)!important}' +
    'html.htg-tabbed body::before{display:none!important}' +
    // what sticks to the top of a page sticks under the bar instead
    'html.htg-tabbed .two>:first-child,html.htg-tabbed .chat-side{top:calc(var(--htg-tabs-h) + 24px)}' +
    'html.htg-tabbed .pw-filter,html.htk-in-app.htg-tabbed header.top{top:var(--htg-tabs-h)}' +
    'html.htg-tabbed .v-side,html.htg-tabbed .v-summary,html.htk-in-app.htg-tabbed .bx-side{top:calc(var(--htg-tabs-h) + 92px)}' +
    'html.htg-tabbed .sem .filters{top:calc(var(--htg-tabs-h) + 76px)}}' +
    '@media (min-width:761px) and (prefers-color-scheme:dark){' +
    'html:not([data-theme="light"]) .htg-tabs:not(.htg-light) .htg-tab:hover{background:#132a40}' +
    'html:not([data-theme="light"]) .htg-tabs:not(.htg-light) .htg-tab[aria-current="page"]{background:#16324a}}' +
    // the kids pages (their own layout): below the status bar, with a solid strip under it, like the site's pages
    '@media (max-width:760px){html.htk-in-app body{padding-top:env(safe-area-inset-top)}' +
    // the kids site's own menus (8 Dec 2026, Pastor Anthony: "kids has a menu already"): its header stays below the
    // status bar when it sticks, and its Menu opens above the tab bar, every link reachable
    'html.htk-in-app header.top{top:env(safe-area-inset-top)}' +
    'html.htk-in-app.htg-tabbed .top-menu{max-height:calc(100vh - 70px - var(--htg-tabs-h) - env(safe-area-inset-top));max-height:calc(100dvh - 70px - var(--htg-tabs-h) - env(safe-area-inset-top))}}' +
    // wide: the lessons app's header sticks under the tab bar, not behind it; the Menu ends at the bottom of the screen
    // and its sections all show, on two rows if need be, instead of a strip that scrolls sideways with no scroll bar
    '@media (min-width:761px){html.htk-in-app.htg-tabbed header.chrome{top:var(--htg-tabs-h)}' +
    'html.htk-in-app.htg-tabbed nav.tabs-top{flex-wrap:wrap;overflow:visible}' +
    'html.htk-in-app.htg-tabbed .top-menu{max-height:calc(100vh - 70px - var(--htg-tabs-h));max-height:calc(100dvh - 70px - var(--htg-tabs-h))}}' +
    'html.htk-in-app body::before{content:"";position:fixed;z-index:56;top:0;left:0;right:0;height:env(safe-area-inset-top);background:#0b1a2a;pointer-events:none}';

  function inApp() {
    try {
      if (window.top !== window.self) return false;
    } catch (e) {
      return false;
    }
    var d = document.documentElement;
    if (d.classList.contains('in-app') || d.classList.contains('htk-in-app')) return true;
    try {
      return /HTGApp\//.test(navigator.userAgent) || sessionStorage.getItem('htg.inApp') === '1';
    } catch (e) {
      return /HTGApp\//.test(navigator.userAgent);
    }
  }
  // the tab a page belongs to
  function tabOf(path) {
    path = path || location.pathname;
    if (/^\/bible\//.test(path)) return 'bible';
    if (/^\/(interactive-bible|interactive-Bible|bible-maps)\//.test(path)) return 'tour';
    if (/^\/kids(\/|$)/.test(path)) return 'kids';
    if (/^\/(heartturnacademy|academy|seminary)\//.test(path)) return 'academy';
    return 'more';
  }
  function css() {
    if (document.getElementById('htgTabsCss')) return;
    var s = document.createElement('style');
    s.id = 'htgTabsCss';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }
  // today's devotion is waiting (the Bible app keeps the date: bible/src/app/36-today-nudge.js)
  function today() {
    var d = new Date();
    return (
      d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    );
  }
  function dotWaiting() {
    try {
      return localStorage.getItem('htg.tabs.todayDot') === today();
    } catch (e) {
      return false;
    }
  }
  // the tabs' links, the current one marked
  function html(cur) {
    css();
    return (
      '<div class="htg-tabs-in">' +
      TABS.map(function (t) {
        return (
          '<a class="htg-tab" href="' +
          t[2] +
          '" data-tab="' +
          t[0] +
          '"' +
          (t[3] ? ' data-bxv="' + t[3] + '"' : '') +
          (t[0] === cur ? ' aria-current="page"' : '') +
          '><svg viewBox="0 0 24 24" aria-hidden="true">' +
          SVG[t[0]] +
          '</svg><span class="htg-tab-n">' +
          t[1] +
          '</span>' +
          (LABEL[t[0]] ? '<span class="htg-vh">' + LABEL[t[0]] + '</span>' : '') +
          (t[0] === 'more' ? '<span class="htg-vh htg-wait" hidden>' + WAITING + '</span>' : '') +
          '</a>'
        );
      }).join('') +
      '</div>'
    );
  }
  function set(nav, cur) {
    if (!nav) return;
    Array.prototype.forEach.call(nav.querySelectorAll('.htg-tab'), function (a) {
      if (a.getAttribute('data-tab') === cur) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }
  function dot(nav, on) {
    var a = nav && nav.querySelector('.htg-tab[data-tab="more"]');
    if (!a) return;
    a.classList.toggle('htg-dot', !!on);
    var w = a.querySelector('.htg-wait');
    if (w) w.hidden = !on;
  }
  // dark or light by the page's own choice (the Bible's night mode); '' follows the device
  function theme(nav, look) {
    if (!nav) return;
    nav.classList.toggle('htg-dark', look === 'dark');
    nav.classList.toggle('htg-light', look === 'light');
  }
  // the bar on its own, at the bottom of a page that isn't the Bible
  function mount() {
    if (document.getElementById('htgTabs') || !document.body) return;
    var nav = document.createElement('nav');
    nav.className = 'htg-tabs app-tabs';
    nav.id = 'htgTabs';
    nav.setAttribute('aria-label', 'The app');
    nav.innerHTML = html(tabOf());
    document.documentElement.classList.add('htg-tabbed');
    document.body.appendChild(nav);
    dot(nav, dotWaiting());
    var back = document.querySelector('.app-back');
    if (back) back.parentNode.removeChild(back);
    // the language button at the end of the bar (wide screens) and at the top of the page (phones): assets/translate.js
    if (window.HTGLang && window.HTGLang.fill) window.HTGLang.fill();
  }
  // the language picked in the app (assets/translate.js, More → Language) applies on every page of the app: a page
  // that doesn't load translate.js itself gets it here (the kids pages their own copy, with the kids logos)
  function lang() {
    if (window.HTGLang || document.querySelector('script[src*="translate.js"]')) return;
    var s = document.createElement('script');
    s.src = /^\/kids(\/|$)/.test(location.pathname) ? '/kids/translate.js?v=4' : '/assets/translate.js?v=4';
    s.defer = true;
    (document.head || document.documentElement).appendChild(s);
  }
  window.HTGAppTabs = { on: inApp, tabOf: tabOf, html: html, set: set, dot: dot, theme: theme, mount: mount };
  if (!inApp()) return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lang);
  else lang();
  if (tabOf() === 'bible') return;
  css();
  document.documentElement.classList.add('htg-tabbed');
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
