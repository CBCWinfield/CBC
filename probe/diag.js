// Follow-up diagnostics for livelang2: sideways scroll culprits, English left on he pages, 400s, the phone menu.
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const PHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const R = (...a) => console.log('R ' + a.join(' '));
let browser;
async function ctx(w, lang) {
  const c = await browser.newContext({
    viewport: { width: w, height: w < 500 ? 844 : 900 },
    ...(w < 500 ? { userAgent: PHONE, isMobile: true, hasTouch: true } : {}),
  });
  await c.addInitScript(() => {
    try {
      localStorage.setItem('htg.setupSeen', '1');
    } catch (e) {}
  });
  if (lang)
    await c.addCookies([
      { name: 'googtrans', value: '/en/' + lang, domain: '.heartturnglobal.org', path: '/' },
      { name: 'googtrans', value: '/en/' + lang, domain: 'www.heartturnglobal.org', path: '/' },
    ]);
  return c;
}
async function open(c, path, wait) {
  const p = await c.newPage();
  const bad = [];
  p.on('response', (r) => {
    if (r.status() >= 400) bad.push(r.status() + ' ' + r.request().method() + ' ' + r.url().slice(0, 160));
  });
  await p.goto(B + path + (path.includes('?') ? '&' : '?') + 'n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(wait);
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 150));
    }
    window.scrollTo(0, 0);
  });
  await p.waitForTimeout(4000);
  return { p, bad };
}

async function overflow(lang, path, w) {
  const c = await ctx(w, lang);
  const { p, bad } = await open(c, path, 12000);
  const o = await p.evaluate(() => {
    const cw = document.documentElement.clientWidth;
    const clipped = (e) => {
      for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (/(hidden|clip|auto|scroll)/.test(s.overflowX)) return true;
      }
      return false;
    };
    const out = [...document.querySelectorAll('body *')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.right > cw + 1 || r.left < -1) && !clipped(e) && getComputedStyle(e).position !== 'fixed';
      })
      .filter((e, i, arr) => !arr.some((x) => x !== e && x.contains(e)))
      .slice(0, 6)
      .map((e) => {
        const r = e.getBoundingClientRect();
        return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${typeof e.className === 'string' ? e.className.trim().split(/\s+/).slice(0, 3).join('.') : ''} [${Math.round(r.left)}..${Math.round(r.right)}] "${(e.innerText || '').replace(/\s+/g, ' ').slice(0, 60)}"`;
      });
    const hdr = document.querySelector('header');
    return { sw: document.documentElement.scrollWidth, cw, out, header: hdr ? hdr.innerText.replace(/\s+/g, ' ').slice(0, 160) : '' };
  });
  R(`overflow ${lang} ${path} ${w}px: scrollWidth=${o.sw} clientWidth=${o.cw} outermost unclipped culprits ${JSON.stringify(o.out)}`);
  R(`overflow ${lang} ${path} ${w}px: header text "${o.header}"`);
  if (bad.length) R(`overflow ${lang} ${path} ${w}px: failed responses ${JSON.stringify(bad.slice(0, 6))}`);
  await p.screenshot({ path: `shots/ovf-${lang}-${path.replace(/\W+/g, '_')}-${w}.png` });
  await c.close();
}

async function english(lang, path, w, wait) {
  const c = await ctx(w, lang);
  const { p, bad } = await open(c, path, wait);
  const o = await p.evaluate(() => {
    const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden';
    const groups = {};
    let tot = 0,
      lat = 0;
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) {
      const el = n.parentElement;
      if (!el || el.closest('script,style,noscript,svg,textarea')) continue;
      if (!vis(el)) continue;
      const L = n.data.match(/\p{L}/gu) || [];
      tot += L.length;
      const l = L.filter((ch) => /\p{Script=Latin}/u.test(ch)).length;
      if (!l) continue;
      lat += l;
      // group by the nearest ancestor with an id, else nearest with a class
      let g = el.closest('[id]');
      const key = g ? g.tagName.toLowerCase() + '#' + g.id : el.tagName.toLowerCase();
      const nt = !!el.closest('.notranslate,[translate="no"]');
      const k = key + (nt ? ' [notranslate]' : '') + (el.closest('font') ? ' [in-font]' : '');
      const r = el.getBoundingClientRect();
      groups[k] = groups[k] || { n: 0, ex: n.data.trim().slice(0, 60), inView: 0 };
      groups[k].n += l;
      if (r.bottom > 0 && r.top < innerHeight) groups[k].inView += l;
    }
    const top = Object.entries(groups)
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 10)
      .map(([k, v]) => `${k}: ${v.n} latin (${v.inView} in first screen) e.g. "${v.ex}"`);
    return { tot, lat, top };
  });
  R(`latin ${lang} ${path} ${w}px wait=${wait}ms: Latin ${o.lat} of ${o.tot} letters; biggest groups:`);
  o.top.forEach((t) => R('   ' + t));
  if (bad.length) R(`latin ${lang} ${path} ${w}px: failed responses ${JSON.stringify(bad.slice(0, 6))}`);
  await p.screenshot({ path: `shots/lat-${lang}-${path.replace(/\W+/g, '_')}-${w}.png` });
  await c.close();
}

async function menu() {
  const c = await ctx(390, '');
  const p = await c.newPage();
  await p.goto(B + '/?n=' + Date.now(), { waitUntil: 'load' });
  await p.waitForTimeout(2000);
  await p.click('header .menu-btn');
  await p.waitForTimeout(700);
  const s = await p.evaluate(() => {
    const nav = document.getElementById('site-nav');
    const cs = getComputedStyle(nav);
    const r = nav.getBoundingClientRect();
    const links = [...nav.querySelectorAll(':scope > a')].map((a) => {
      const q = a.getBoundingClientRect();
      const t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2);
      return a.textContent.trim() + (t && (t === a || a.contains(t)) ? ' ok' : ' covered') + ` [${Math.round(q.left)},${Math.round(q.top)} ${Math.round(q.width)}x${Math.round(q.height)}]`;
    });
    return { parent: nav.parentElement.tagName, display: cs.display, pos: cs.position, vis: cs.visibility, rect: [r.left, r.top, r.width, r.height].map(Math.round), links };
  });
  R(`menu 390 open: nav parent=${s.parent} display=${s.display} position=${s.position} visibility=${s.vis} rect=${s.rect} links ${JSON.stringify(s.links)}`);
  await p.screenshot({ path: 'shots/menu-open-390.png' });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  R(`menu 390 Escape: aria-expanded=${await p.getAttribute('header .menu-btn', 'aria-expanded')} navOpen=${await p.evaluate(() => document.getElementById('site-nav').classList.contains('open'))}`);
  await c.close();
}

(async () => {
  browser = await chromium.launch();
  await menu();
  await overflow('iw', '/kids/welcome/', 390);
  await overflow('tl', '/kids/welcome/', 390);
  await overflow('tl', '/', 390);
  await overflow('', '/kids/welcome/', 390);
  await english('iw', '/interactive-bible/', 1280, 12000);
  await english('iw', '/interactive-bible/', 1280, 30000);
  await english('iw', '/interactive-bible/', 390, 12000);
  await english('', '/interactive-bible/', 1280, 5000);
  await english('iw', '/bible/', 1280, 12000);
  await english('iw', '/bible/', 1280, 30000);
  await english('iw', '/give/', 390, 12000);
  await english('tl', '/study/', 390, 12000);
  await browser.close();
  R('done');
})();
