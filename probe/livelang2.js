// Live check after heartturn-site 622013468 (sw v3-222, site worker s8): Hebrew/Tagalog/Chinese, English, About, menus.
// Prints "R " lines.
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const PHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const R = (...a) => console.log('R ' + a.join(' '));
const SIZES = [
  [390, 844],
  [1280, 900],
];
const slug = (p) => p.replace(/\W+/g, '_');
let browser;

async function newCtx(w, h) {
  const c = await browser.newContext({
    viewport: { width: w, height: h },
    ...(w < 500 ? { userAgent: PHONE, isMobile: true, hasTouch: true } : {}),
  });
  await c.addInitScript(() => {
    try {
      localStorage.setItem('htg.setupSeen', '1');
    } catch (e) {}
  });
  return c;
}

function watch(p) {
  const errs = [],
    cons = [];
  p.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 250)));
  p.on('console', (m) => {
    if (m.type() === 'error') cons.push(m.text().slice(0, 200));
  });
  return { errs, cons };
}

async function settle(p, long) {
  await p.waitForTimeout(long ? 12000 : 4000);
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 150));
    }
    window.scrollTo(0, 0);
  });
  await p.waitForTimeout(long ? 5000 : 1500);
}

// visible text: letters by script, share inside Google's <font> wrappers, sideways scroll, direction
async function measure(p) {
  return p.evaluate(() => {
    const vis = (el) => {
      if (!(el.offsetWidth || el.offsetHeight || el.getClientRects().length)) return false;
      const s = getComputedStyle(el);
      return s.visibility !== 'hidden' && s.display !== 'none';
    };
    let he = 0,
      latin = 0,
      cjk = 0,
      arab = 0,
      other = 0,
      inFont = 0,
      all = 0;
    const engSamples = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) {
      const el = n.parentElement;
      if (!el || el.closest('script,style,noscript,svg,textarea,#goog-gt-tt,.skiptranslate')) continue;
      const t = n.data;
      if (!/\p{L}/u.test(t)) continue;
      if (!vis(el)) continue;
      const L = t.match(/\p{L}/gu) || [];
      let lat = 0;
      for (const ch of L) {
        if (/\p{Script=Hebrew}/u.test(ch)) he++;
        else if (/\p{Script=Latin}/u.test(ch)) (latin++, lat++);
        else if (/\p{Script=Han}/u.test(ch)) cjk++;
        else if (/\p{Script=Arabic}/u.test(ch)) arab++;
        else other++;
      }
      all += L.length;
      if (el.closest('font')) inFont += L.length;
      if (lat >= 12 && engSamples.length < 6 && /\b(the|and|of|to|for|your|with)\b/i.test(t))
        engSamples.push(t.trim().slice(0, 70));
    }
    const h = document.documentElement;
    const sw = Math.max(h.scrollWidth, document.body.scrollWidth),
      cw = h.clientWidth;
    let wide = [];
    if (sw > cw + 1) {
      wide = [...document.querySelectorAll('body *')]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.width && (r.right > cw + 1 || r.left < -1) && vis(e);
        })
        .slice(0, 5)
        .map((e) => {
          const r = e.getBoundingClientRect();
          return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}[${Math.round(r.left)}..${Math.round(r.right)}]`;
        });
    }
    return {
      he,
      latin,
      cjk,
      arab,
      other,
      all,
      inFont,
      engSamples,
      dir: h.getAttribute('dir') || '',
      compDir: getComputedStyle(document.body).direction,
      lang: h.lang,
      cls: h.className,
      dataLang: h.getAttribute('data-lang') || '',
      sw,
      cw,
      wide,
      cookie: (document.cookie.match(/googtrans=[^;]*/g) || []).join(' | '),
      h1: ((document.querySelector('h1') || {}).textContent || '').trim().slice(0, 60),
      title: document.title.slice(0, 60),
    };
  });
}
const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : 0) + '%';

// Pick a language with the site's own button on the homepage, the way a visitor does
async function pickLanguage(c, code, w) {
  const p = await c.newPage();
  const { errs } = watch(p);
  await p.goto(B + '/?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(2500);
  const btn = p.locator('.htg-lang-btn:visible').first();
  const nb = await p.locator('.htg-lang-btn').count();
  await btn.click({ timeout: 15000 });
  await p.waitForSelector('.htg-lang-o[data-lang="' + code + '"]', { state: 'visible', timeout: 10000 });
  await p.screenshot({ path: `shots/pick-${code}-${w}.png` }).catch(() => {});
  await Promise.all([
    p.waitForNavigation({ waitUntil: 'load', timeout: 60000 }).catch(() => null),
    p.click('.htg-lang-o[data-lang="' + code + '"]'),
  ]);
  await p.waitForTimeout(1500);
  const ck = await p.evaluate(() => (document.cookie.match(/googtrans=[^;]*/g) || []).join(' | '));
  const now = await p
    .evaluate(() => (window.HTGLang && HTGLang.current ? HTGLang.current() : '?'))
    .catch(() => '?');
  R(`pick ${code} ${w}px: language buttons on page=${nb}, after click cookie="${ck}" HTGLang.current=${now} pageerrors=${errs.length} ${errs.slice(0, 3).join(' || ')}`);
  await p.close();
}

async function langRun(code, pages) {
  for (const [w, h] of SIZES) {
    const c = await newCtx(w, h);
    try {
      await pickLanguage(c, code, w);
    } catch (e) {
      R(`pick ${code} ${w}px: FAILED ${String(e.message || e).split('\n')[0].slice(0, 250)}`);
      await c.close();
      continue;
    }
    for (const path of pages) {
      const tag = `${code} ${path} ${w}px`;
      const p = await c.newPage();
      const { errs, cons } = watch(p);
      try {
        const t0 = Date.now();
        const resp = await p.goto(B + path + '?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
        const tl = Date.now() - t0;
        await settle(p, true);
        const m = await measure(p);
        const script =
          code === 'he' ? `Hebrew letters ${pct(m.he, m.all)}` : code === 'zh-CN' ? `Chinese chars ${pct(m.cjk, m.all)}` : `Latin ${pct(m.latin, m.all)}`;
        R(
          `${tag}: http=${resp && resp.status()} load=${tl}ms ${script} (he=${m.he} latin=${m.latin} cjk=${m.cjk} other=${m.other} of ${m.all}) googleTranslatedShare=${pct(m.inFont, m.all)} htmlClass="${m.cls.slice(0, 60)}" dir="${m.dir}" bodyDirection=${m.compDir} lang=${m.lang} data-lang=${m.dataLang}`,
        );
        R(`${tag}: sideways scroll ${m.sw > m.cw + 1 ? 'YES scrollWidth=' + m.sw + ' clientWidth=' + m.cw + ' ' + JSON.stringify(m.wide) : 'none (' + m.sw + '/' + m.cw + ')'}`);
        R(`${tag}: h1="${m.h1}" title="${m.title}" cookie="${m.cookie}"`);
        if (m.engSamples.length) R(`${tag}: English left (samples): ${JSON.stringify(m.engSamples)}`);
        R(`${tag}: page errors ${errs.length} ${errs.length ? JSON.stringify(errs.slice(0, 4)) : ''} | console errors ${cons.length} ${cons.length ? JSON.stringify(cons.slice(0, 3)) : ''}`);
        await p.screenshot({ path: `shots/${code}-${slug(path)}-${w}.png` }).catch(() => {});
      } catch (e) {
        R(`${tag}: FAILED ${String(e.message || e).split('\n')[0].slice(0, 250)}`);
      }
      await p.close();
    }
    await c.close();
  }
}

async function english(pages) {
  for (const [w, h] of SIZES) {
    const c = await newCtx(w, h);
    for (const path of pages) {
      const tag = `en ${path} ${w}px`;
      const p = await c.newPage();
      const { errs, cons } = watch(p);
      let gReq = 0;
      p.on('request', (r) => {
        if (/translate\.google|translate_a|translate\.googleapis/.test(r.url())) gReq++;
      });
      try {
        const t0 = Date.now();
        const resp = await p.goto(B + path + '?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
        const tl = Date.now() - t0;
        await settle(p, false);
        const m = await measure(p);
        const fonts = await p.evaluate(() => document.querySelectorAll('font').length);
        R(
          `${tag}: http=${resp && resp.status()} load=${tl}ms Latin ${pct(m.latin, m.all)} (of ${m.all}) font-wrappers=${fonts} googleRequests=${gReq} htmlClass="${m.cls.slice(0, 60)}" dir="${m.dir}" lang=${m.lang} data-lang="${m.dataLang}" cookie="${m.cookie}" sideways=${m.sw > m.cw + 1 ? 'YES ' + m.sw + '/' + m.cw : 'none'}`,
        );
        R(`${tag}: h1="${m.h1}" title="${m.title}"`);
        R(`${tag}: page errors ${errs.length} ${errs.length ? JSON.stringify(errs.slice(0, 4)) : ''} | console errors ${cons.length} ${cons.length ? JSON.stringify(cons.slice(0, 3)) : ''}`);
        await p.screenshot({ path: `shots/en-${slug(path)}-${w}.png` }).catch(() => {});
      } catch (e) {
        R(`${tag}: FAILED ${String(e.message || e).split('\n')[0].slice(0, 250)}`);
      }
      await p.close();
    }
    await c.close();
  }
}

async function about() {
  for (const [w, h] of SIZES) {
    const tag = `about ${w}px`;
    const c = await newCtx(w, h);
    const p = await c.newPage();
    const { errs } = watch(p);
    let jpg = null;
    p.on('response', (r) => {
      if (/anthony-and-lacy\.(jpg|webp)/.test(r.url())) jpg = (jpg ? jpg + ', ' : '') + r.status() + ' ' + r.url().replace(B, '') + ' ' + (r.headers()['content-type'] || '');
    });
    try {
      await p.goto(B + '/about/?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
      await p.waitForTimeout(2500);
      const head = p.locator('h2', { hasText: 'Meet Pastor Anthony' });
      const hc = await head.count();
      const hv = hc ? await head.first().isVisible() : false;
      const img = p.locator('img[src*="anthony-and-lacy"]').first();
      await img.scrollIntoViewIfNeeded().catch(() => {});
      await p.waitForTimeout(2500);
      const im = await img.evaluate((i) => ({ nw: i.naturalWidth, nh: i.naturalHeight, cur: i.currentSrc.replace(location.origin, ''), complete: i.complete, w: Math.round(i.getBoundingClientRect().width) })).catch((e) => 'none: ' + e.message.split('\n')[0]);
      const direct = await c.request.get(B + '/assets/about/anthony-and-lacy.jpg?n=' + Date.now());
      const db = await direct.body();
      R(`${tag}: "Meet Pastor Anthony" h2 count=${hc} visible=${hv}; photo ${JSON.stringify(im)}; photo responses: ${jpg}; direct GET jpg=${direct.status()} ${direct.headers()['content-type']} ${db.length} bytes`);
      await p.screenshot({ path: `shots/about-photo-${w}.png` }).catch(() => {});
      // the "Why we say individual" link
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(500);
      const link = p.locator('a[href="#why-individual"]');
      const lc = await link.count();
      const ltext = lc ? (await link.first().textContent()).trim() : '';
      const before = await p.evaluate(() => scrollY);
      await link.first().scrollIntoViewIfNeeded();
      const mid = await p.evaluate(() => scrollY);
      await link.first().click();
      await p.waitForTimeout(1500);
      const after = await p.evaluate(() => {
        const t = document.getElementById('why-individual');
        const r = t ? t.getBoundingClientRect() : null;
        return { y: Math.round(scrollY), hash: location.hash, top: r ? Math.round(r.top) : null, bottom: r ? Math.round(r.bottom) : null, ih: innerHeight, text: t ? t.textContent.trim().slice(0, 40) : null };
      });
      R(`${tag}: link count=${lc} text="${ltext}" scrollY before=${before} at-link=${Math.round(mid)} after-click=${after.y} hash=${after.hash} #why-individual top=${after.top} bottom=${after.bottom} viewport=${after.ih} inView=${after.top !== null && after.top >= 0 && after.top < after.ih} text="${after.text}"`);
      await p.screenshot({ path: `shots/about-why-${w}.png` }).catch(() => {});
      const foot = await p.evaluate(() => {
        const fs = document.querySelector('footer .foot-small');
        const f = document.querySelector('footer');
        return {
          row: fs ? fs.innerText.replace(/\s+/g, ' ').trim() : null,
          rowLinks: fs ? [...fs.querySelectorAll('a')].map((a) => a.textContent.trim() + '=' + a.getAttribute('href')) : [],
          footerHasMeet: f ? /Meet Pastor Anthony/.test(f.innerText) : null,
        };
      });
      R(`${tag}: footer bottom row links ${JSON.stringify(foot.rowLinks)} hasAboutUs=${foot.rowLinks.some((x) => /^About us=/.test(x))} rowHasMeet=${/Meet Pastor Anthony/.test(foot.row || '')} wholeFooterHasMeet=${foot.footerHasMeet}`);
      R(`${tag}: page errors ${errs.length} ${errs.slice(0, 3).join(' || ')}`);
    } catch (e) {
      R(`${tag}: FAILED ${String(e.message || e).split('\n')[0].slice(0, 250)}`);
    }
    await c.close();
  }
}

async function menus() {
  for (const [w, h] of SIZES) {
    const c = await newCtx(w, h);
    const p = await c.newPage();
    await p.goto(B + '/?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(2000);
    const phone = w < 900 && (await p.locator('.menu-btn').isVisible());
    if (phone) {
      await p.click('.menu-btn');
      await p.waitForTimeout(600);
      const st = await p.evaluate(() => ({ exp: document.querySelector('.menu-btn').getAttribute('aria-expanded'), navVis: !!document.querySelector('#site-nav').offsetParent }));
      await p.screenshot({ path: `shots/menu-open-${w}.png` }).catch(() => {});
      await p.click('#site-nav .nav-top .menu-btn'); // the open menu's own Close (a copy over the real button)
      await p.waitForTimeout(600);
      const st2 = await p.evaluate(() => ({ exp: document.querySelector('.menu-btn').getAttribute('aria-expanded'), linksVisible: [...document.querySelectorAll('#site-nav a')].filter((a) => a.getBoundingClientRect().height > 0 && getComputedStyle(a).visibility !== 'hidden').length }));
      R(`menu ${w}px: open -> aria-expanded=${st.exp} navVisible=${st.navVis}; closed again -> aria-expanded=${st2.exp} visibleLinks=${st2.linksVisible}`);
      await p.screenshot({ path: `shots/menu-closed-${w}.png` }).catch(() => {});
    }
    const links = await p.evaluate(() => [...document.querySelectorAll('header a[href]')].map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim() || a.getAttribute('aria-label') || '(logo)', inNav: !!a.closest('#site-nav') })));
    await p.close();
    R(`menu ${w}px: ${links.length} header links ${JSON.stringify(links.map((l) => l.text + '=' + l.href))}`);
    let dead = 0;
    for (let i = 0; i < links.length; i++) {
      const q = await c.newPage();
      const { errs } = watch(q);
      try {
        await q.goto(B + '/?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
        await q.waitForTimeout(1500);
        let a;
        if (links[i].inNav) {
          if (phone) {
            await q.click('header .menu-btn');
            await q.waitForTimeout(600);
          }
          a = q.locator('#site-nav > a[href="' + links[i].href + '"]').first();
        } else a = q.locator('header a[href]').nth(i);
        const cover = await a.evaluate((el) => {
          const r = el.getBoundingClientRect(),
            t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return t && (t === el || el.contains(t) || t.contains(el)) ? '' : t ? t.tagName + '.' + t.className : 'nothing';
        });
        let st = null;
        const t0 = Date.now();
        const [resp] = await Promise.all([q.waitForNavigation({ waitUntil: 'load', timeout: 30000 }).catch(() => null), a.click({ timeout: 8000 })]);
        st = resp ? resp.status() : null;
        const u = q.url().replace(B, '');
        const ok = st && st < 400 && u.split('?')[0].replace(/\/$/, '') === links[i].href.replace(/\/$/, '');
        const sameHome = links[i].href === '/' && u.split('?')[0] === '/';
        if (!(ok || sameHome)) dead++;
        R(`menu ${w}px click "${links[i].text}" ${links[i].href}: ${ok || sameHome ? 'OK' : 'DEAD'} -> ${u} http=${st} ${Date.now() - t0}ms covered=${cover || 'no'} title="${(await q.title()).slice(0, 50)}" pageerrors=${errs.length}`);
      } catch (e) {
        dead++;
        R(`menu ${w}px click "${links[i].text}" ${links[i].href}: DEAD/FAILED ${String(e.message || e).split('\n')[0].slice(0, 200)}`);
      }
      await q.close();
    }
    R(`menu ${w}px: dead links ${dead} of ${links.length}`);
    await c.close();
  }
}

(async () => {
  browser = await chromium.launch();
  const only = process.env.ONLY || 'he,tl,zh,en,about,menu';
  if (only.includes('menu')) await menus();
  if (only.includes('about')) await about();
  if (only.includes('en')) await english(['/', '/study/', '/kids/welcome/', '/about/', '/give/', '/bible/']);
  if (only.includes('he')) await langRun('he', ['/', '/interactive-bible/', '/heartturnacademy/', '/study/', '/kids/welcome/', '/give/', '/bible/']);
  if (only.includes('tl')) await langRun('tl', ['/', '/study/', '/kids/welcome/']);
  if (only.includes('zh')) await langRun('zh-CN', ['/', '/study/', '/kids/welcome/']);
  await browser.close();
  R('done');
})();
