// Live check after heartturn-site 391e8f898 (sw v3-231, tour label and voice hint wrap); abd35d079 (sw v3-230, welcome.css?v=9, booknames wrap <=420px); 4eac7cc1a; before that a9d128e64 (floating Bible button shows the book alone when translated; sw v3-227,
// bible-pop.css?v=8):
// /kids/welcome/ and / at 390 (and 320) in Hebrew (iw) and Tagalog (tl), with the real Google Translate. Prints "R " lines.
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const K = 'https://heartturnkids.org';
const PHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const R = (...a) => console.log('R ' + a.join(' '));

async function fresh() {
  // the new files: first try, then every 3 minutes up to 4 more times
  for (let i = 0; i < 8; i++) {
    const got = {};
    const get = async (u) => (await fetch(u + (u.includes('?') ? '&' : '?') + 'n=' + Date.now())).text();
    try {
      got.sw = (await get(B + '/bible/sw.js')).includes("'v3-231'");
    } catch (e) {
      got.sw = 'error ' + e.message;
    }
    try {
      const html = await get(B + '/kids/welcome/');
      const js = (html.match(/bible-pop\.js\?v=\d+/) || [''])[0];
      got.welcomeJs = js;
      got.welcomeCssV8 = html.includes('welcome.css?v=9');
      got.booknames = (await get(B + '/assets/booknames.js')).includes('max-width:420px') && (await get(B + '/kids/booknames.js')).includes('max-width:420px');
      const t = js ? await get(B + '/kids/' + js) : '';
      got.popCssV8 = t.includes('bible-pop.css?v=8');
    } catch (e) {
      got.popCssV8 = 'error ' + e.message;
    }
    R('live files try ' + i + ': ' + JSON.stringify(got));
    if (got.sw === true && got.popCssV8 === true && got.welcomeCssV8 && got.booknames) return true;
    if (i < 7) await new Promise((r) => setTimeout(r, 180000));
  }
  return false;
}

(async () => {
  const ok = await fresh();
  R('live files new: ' + ok);
  const browser = await chromium.launch();
  for (const lang of ['iw', 'tl']) {
    for (const w of [390, 320]) {
      const c = await browser.newContext({ viewport: { width: w, height: 844 }, userAgent: PHONE, isMobile: true, hasTouch: true });
      await c.addInitScript(() => {
        try {
          localStorage.setItem('htg.setupSeen', '1');
        } catch (e) {}
      });
      for (const host of ['www.heartturnglobal.org', '.heartturnglobal.org', 'heartturnkids.org', '.heartturnkids.org'])
        await c.addCookies([{ name: 'googtrans', value: '/en/' + lang, domain: host, path: '/' }]);
      for (const path of ['/kids/welcome/', '/']) {
        const tag = `${lang} ${path} ${w}px`;
        const p = await c.newPage();
        const errs = [];
        p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
        try {
          await p.goto(B + path + '?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
          await p.waitForTimeout(8000);
          // scroll to the end in steps so Google translates the lower sections, then back to the top
          const ends = await p.evaluate(async () => {
            const H = () => document.documentElement.scrollHeight;
            for (let y = 0; y < H(); y += Math.round(innerHeight * 0.7)) {
              scrollTo(0, y);
              await new Promise((r) => setTimeout(r, 350));
            }
            scrollTo(0, H());
            await new Promise((r) => setTimeout(r, 2500));
            const b = document.querySelector('.beliefs b, .hn-bl b');
            const t = b ? b.textContent.trim().slice(0, 60) : '';
            scrollTo(0, 0);
            return t;
          });
          await p.waitForTimeout(3000);
          R(`${tag}: after scrolling to the end, first belief reads ${JSON.stringify(ends)}`);
          const m = await p.evaluate(() => {
            const h = document.documentElement;
            const W = h.clientWidth;
            const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
            const wide = [...document.querySelectorAll('body *')]
              .filter((e) => {
                const r = e.getBoundingClientRect();
                return vis(e) && r.width && ((r.right > W + 1 && r.left < W) || (r.left < -1 && r.right > 0));
              })
              .slice(-4)
              .map((e) => {
                const r = e.getBoundingClientRect();
                return e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 25) + '[' + Math.round(r.left) + '..' + Math.round(r.right) + ']';
              });
            const ctl = [...document.querySelectorAll('.menu-btn, #menuBtn, .htg-home')].filter(vis).map((e) => {
              const r = e.getBoundingClientRect();
              return (e.className || e.id).split(' ')[0] + '[' + Math.round(r.left) + '..' + Math.round(r.right) + ']';
            });
            const refs = [...document.querySelectorAll('.htg-bref')].slice(0, 4).map((s) => JSON.stringify(s.textContent) + (s.classList.contains('notranslate') ? ' nt' : '') + (s.classList.contains('htg-sb') ? ' sb' : '') + (s.classList.contains('htg-sa') ? ' sa' : ''));
            const h1 = document.querySelector('#heroH') || document.querySelector('h1');
            return {
              sw: Math.max(h.scrollWidth, document.body.scrollWidth),
              W,
              cls: h.className.slice(0, 40),
              h1: h1 ? h1.innerText.replace(/\n/g, ' / ').slice(0, 100) : '',
              wide,
              ctl,
              refs,
              culprits: [...document.querySelectorAll('body *')]
                .filter((e) => {
                  const r = e.getBoundingClientRect();
                  return !e.closest('svg') && vis(e) && r.width && r.right > W + 1 && r.left < W && ![...e.children].some((c) => c.getBoundingClientRect().right > W + 1);
                })
                
                .slice(0, 8)
                .map((e) => {
                  const r = e.getBoundingClientRect();
                  const chain = [];
                  for (let a = e; a && a !== document.body && chain.length < 7; a = a.parentElement) {
                    const cs = getComputedStyle(a);
                    chain.push(a.tagName.toLowerCase() + (a.id ? '#' + a.id : '') + (typeof a.className === 'string' && a.className ? '.' + a.className.trim().split(/\s+/).join('.').slice(0, 30) : '') + '{' + cs.display + ',' + cs.whiteSpace + ',w' + Math.round(a.getBoundingClientRect().width) + (cs.minWidth !== 'auto' && cs.minWidth !== '0px' ? ',min' + cs.minWidth : '') + '}');
                  }
                  return '[' + Math.round(r.left) + '..' + Math.round(r.right) + '] ' + JSON.stringify(e.textContent.trim().slice(0, 70)) + ' <- ' + chain.join(' < ');
                }),
              liDetail: (() => {
                const li = [...document.querySelectorAll('.hn-bl li')].find((l) => l.getBoundingClientRect().width > l.parentElement.getBoundingClientRect().width + 1);
                if (!li) return 'no wide li';
                const nw = [...li.querySelectorAll('*')].filter((e) => !/normal/.test(getComputedStyle(e).whiteSpace) || getComputedStyle(e).display !== 'inline').map((e) => e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 30) + '{' + getComputedStyle(e).display + ',' + getComputedStyle(e).whiteSpace + ',' + getComputedStyle(e).overflowWrap + ',w' + Math.round(e.getBoundingClientRect().width) + '}');
                return { gtc: getComputedStyle(li.parentElement).gridTemplateColumns, liGtc: getComputedStyle(li).gridTemplateColumns, nw: nw.slice(0, 12), cite: (li.querySelector('cite') || {}).outerHTML?.slice(0, 400) };
              })(),
              tight: [...document.querySelectorAll('.htg-tight')].map((e) => e.className),
              popCss: [...document.querySelectorAll('link[href*="bible-pop.css"]')].map((l) => l.getAttribute('href').replace(/^.*\//, '')),
              fab: (() => {
                const f = document.querySelector('.hb-fab');
                if (!f) return 'absent';
                const r = f.getBoundingClientRect();
                const cs = getComputedStyle(f);
                const t = f.querySelector('.hb-fab-t');
                const ic = f.querySelector('.hb-ic, svg');
                return {
                  vis: !!vis(f) && cs.display !== 'none' && +cs.opacity > 0,
                  box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
                  inside: r.left >= 0 && r.right <= W && r.top >= 0 && r.bottom <= innerHeight,
                  radius: cs.borderRadius,
                  ovf: cs.overflow,
                  label: t ? { display: getComputedStyle(t).display, text: t.textContent, w: Math.round(t.getBoundingClientRect().width) } : 'none',
                  icon: ic ? Math.round(ic.getBoundingClientRect().width) + 'px ' + getComputedStyle(ic).display : 'none',
                  over: f.scrollWidth > f.clientWidth + 1,
                };
              })(),
              voice: (() => {
                const v = document.querySelector('.hv-btn');
                if (!v) return 'absent';
                const r = v.getBoundingClientRect();
                const cs = getComputedStyle(v);
                const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                return {
                  vis: !!vis(v) && cs.display !== 'none' && +cs.opacity > 0,
                  box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
                  inside: r.left >= 0 && r.right <= W && r.top >= 0 && r.bottom <= innerHeight,
                  onTop: !!top && (top === v || v.contains(top)),
                };
              })(),
            };
          });
          R(`${tag}: sideways scroll ${m.sw > m.W + 1 ? 'YES ' + m.sw + '/' + m.W + ' ' + JSON.stringify(m.wide) : 'none (' + m.sw + '/' + m.W + ')'} htmlClass="${m.cls}"`);
          R(`${tag}: h1="${m.h1}" tight=${JSON.stringify(m.tight)}`);
          R(`${tag}: controls ${JSON.stringify(m.ctl)} refs ${JSON.stringify(m.refs)} pageerrors=${errs.length} ${errs.slice(0, 2).join(' || ')}`);
          R(`${tag}: popCss=${JSON.stringify(m.popCss)} fab=${JSON.stringify(m.fab)}`);
          for (const c of m.culprits) R(`${tag}: culprit ${c}`);
          if (m.liDetail !== 'no wide li') R(`${tag}: liDetail ${JSON.stringify(m.liDetail)}`);
          R(`${tag}: voice=${JSON.stringify(m.voice)}`);
          await p.screenshot({ fullPage: true, path: `shots/bn-${lang}-${path.replace(/\W+/g, '_')}-${w}.png` }).catch(() => {});
        } catch (e) {
          R(`${tag}: FAILED ${String(e.message).split('\n')[0].slice(0, 200)}`);
        }
        await p.close();
      }
      await c.close();
    }
  }
  await browser.close();
  R('done');
})();
