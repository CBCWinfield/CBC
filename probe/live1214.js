// Live check of heartturnglobal.org after the v3-216 release. Prints "R " lines.
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const PHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const R = (...a) => console.log('R ' + a.join(' '));
const sizes = [
  [390, 844],
  [1280, 900],
];
let browser;
const ctx = async (w, h, lang) => {
  const c = await browser.newContext({
    viewport: { width: w, height: h },
    ...(w < 500 ? { userAgent: PHONE, isMobile: true, hasTouch: true } : {}),
  });
  await c.addInitScript(() => {
    try {
      localStorage.setItem('htg.setupSeen', '1');
    } catch (e) {}
  });
  if (lang) await c.addCookies([{ name: 'googtrans', value: '/en/' + lang, domain: '.heartturnglobal.org', path: '/' }]);
  return c;
};
const watch = (p) => {
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERROR ' + String(e.message || e).slice(0, 300)));
  return errs;
};
const shot = (p, n) => p.screenshot({ path: 'shots/' + n + '.png' }).catch(() => {});

// a word in the middle of verse v: its point on screen
const wordPoint = (p, v) =>
  p.evaluate((v) => {
    const el = document.querySelector('#bxRead [data-v="' + v + '"]');
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) {
      if (n.parentNode.closest('.vn, sup, .fn, .bx-vn')) continue;
      const m = /[^\s\d.,;:!?¡¿«»"'()\[\]،؛]{3,}/u.exec(n.data);
      if (!m) continue;
      const rg = document.createRange();
      rg.setStart(n, m.index);
      rg.setEnd(n, m.index + m[0].length);
      const b = rg.getBoundingClientRect();
      if (!b.width) continue;
      const x = b.left + b.width / 2,
        y = b.top + b.height / 2,
        at = document.elementFromPoint(x, y);
      return { x, y, word: m[0], on: !!(at && el.contains(at)) };
    }
    return null;
  }, v);

async function wordTap(lang, tr, w, h, ref, v, script) {
  const tag = `wordtap ${tr} ${ref}:${v} ${w}px`;
  const c = await ctx(w, h, lang);
  const p = await c.newPage();
  const errs = watch(p);
  try {
    await p.goto(B + '/bible/#/' + tr + '/' + ref);
    await p.waitForSelector('#bxRead [data-v="' + v + '"]', { timeout: 30000 });
    await p.waitForTimeout(4000);
    const ver = await p.evaluate(() => (document.querySelector('#bxVer') || {}).textContent || '');
    let pt = null;
    for (let i = 0; i < 10 && !(pt && pt.on); i++) {
      await p.waitForTimeout(400);
      pt = await wordPoint(p, v);
    }
    if (!pt || !pt.on) {
      R(tag, 'FAIL no word to tap; version=' + ver.trim());
      return;
    }
    await p.waitForTimeout(300);
    pt = await wordPoint(p, v);
    if (w < 500) await p.touchscreen.tap(pt.x, pt.y);
    else await p.mouse.click(pt.x, pt.y);
    let ok = true;
    try {
      await p.waitForFunction(
        (src) => {
          const re = new RegExp(src, 'u');
          const hosts = [...document.querySelectorAll('#bxPop, .bx-pop, .bx-vhost')].filter((x) => x.offsetParent || x.getClientRects().length);
          return hosts.some((x) => re.test(x.textContent));
        },
        script,
        { timeout: 12000 }
      );
    } catch (e) {
      ok = false;
    }
    const pop = await p.evaluate(() => {
      const q = document.querySelector('#bxPop');
      const n = [...document.querySelectorAll('.bx-tw-orig')].find((x) => x.offsetParent);
      const host = n ? n.closest('.bx-vhost, #bxPop, .bx-pop') : q;
      return {
        open: !!(q && !q.hidden),
        kind: q && q.getAttribute('data-kind'),
        note: n ? n.textContent.replace(/\s+/g, ' ').slice(0, 90) : null,
        words: host ? [...host.querySelectorAll('.bx-word .o')].map((x) => x.textContent).slice(0, 6).join(' ') : '',
        text: host ? host.textContent.replace(/\s+/g, ' ').slice(0, 160) : '',
      };
    });
    await shot(p, `wordtap-${tr}-${w}`);
    R(tag, (ok && !errs.length ? 'PASS' : 'FAIL'), 'version=' + ver.trim(), 'tapped=' + pt.word, JSON.stringify(pop), 'errors=' + JSON.stringify(errs));
  } catch (e) {
    await shot(p, `wordtap-${tr}-${w}-err`);
    R(tag, 'FAIL ' + String(e).slice(0, 250), 'errors=' + JSON.stringify(errs));
  } finally {
    await c.close();
  }
}

async function trinity(w, h) {
  const tag = `trinity ${w}px`;
  const c = await ctx(w, h);
  const p = await c.newPage();
  const errs = watch(p);
  try {
    await p.goto(B + '/');
    await p.waitForSelector('#hnQ', { timeout: 20000 });
    await p.fill('#hnQ', 'trinity');
    await p.press('#hnQ', 'Enter');
    await p.waitForURL(/\/bible\//, { timeout: 20000 });
    await p.waitForSelector('#bxSR [data-goto]', { timeout: 30000 });
    await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({
      head: ((document.querySelector('#bxSR .bx-subj h3') || {}).textContent || '').trim(),
      n: document.querySelectorAll('#bxSR [data-goto]').length,
      first: [...document.querySelectorAll('#bxSR [data-goto]')].slice(0, 5).map((b) => b.getAttribute('data-goto')),
      ver: ((document.querySelector('#bxSVer') || {}).textContent || '').trim().slice(0, 80),
    }));
    await shot(p, `trinity-${w}`);
    R(tag, r.n > 0 && !errs.length ? 'PASS' : 'FAIL', JSON.stringify(r), 'errors=' + JSON.stringify(errs));
  } catch (e) {
    await shot(p, `trinity-${w}-err`);
    R(tag, 'FAIL ' + String(e).slice(0, 250), 'errors=' + JSON.stringify(errs));
  } finally {
    await c.close();
  }
}

async function aboutMap(ref, want, w, h) {
  const tag = `aboutmap ${ref} ${w}px`;
  const c = await ctx(w, h);
  const p = await c.newPage();
  const errs = watch(p);
  try {
    await p.goto(B + '/bible/#/KJV/' + ref);
    await p.waitForSelector('.bx-bkab', { timeout: 30000 });
    await p.waitForTimeout(1500);
    await p.click('.bx-bkab > span:not(.bx-bkab-m)');
    await p.waitForSelector('#bxBiMapW .bx-bi-open', { timeout: 15000 });
    await p.locator('#bxBiMapW').scrollIntoViewIfNeeded();
    const chip = p.locator('#bxBiMapW .bx-bi-open');
    const vis = await chip.isVisible();
    const text = ((await chip.textContent()) || '').trim();
    await shot(p, `aboutmap-${ref.replace('/', '')}-${w}`);
    await chip.click();
    await p.waitForURL(/interactive-bible/, { timeout: 15000 });
    await p.waitForTimeout(2500);
    const at = await p.evaluate(() => location.pathname + location.search + location.hash);
    const tabs = c.pages().length;
    await shot(p, `ib-${ref.replace('/', '')}-${w}`);
    const go = '/interactive-bible/?back=' + encodeURIComponent('KJV/' + ref) + '#' + want;
    const ok = vis && /^Open the full map/.test(text) && /#[a-z]+-\d+$/.test(at) && tabs === 1 && !errs.length;
    R(tag, ok ? 'PASS' : 'FAIL', 'visible=' + vis, 'text=' + JSON.stringify(text), 'landed=' + at, 'expected(test)=' + go, 'tabs=' + tabs, 'errors=' + JSON.stringify(errs));
  } catch (e) {
    await shot(p, `aboutmap-${ref.replace('/', '')}-${w}-err`);
    R(tag, 'FAIL ' + String(e).slice(0, 250), 'errors=' + JSON.stringify(errs));
  } finally {
    await c.close();
  }
}

async function kids(w, h) {
  const tag = `kidslink ${w}px`;
  const c = await ctx(w, h);
  const p = await c.newPage();
  const errs = watch(p);
  try {
    await p.goto(B + '/kids/welcome/');
    await p.waitForTimeout(2500);
    const r = await p.evaluate(() => {
      const a = document.querySelector('header .htg-home');
      if (!a) return { none: 1 };
      const b = a.getBoundingClientRect();
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return {
        text: a.innerText.replace(/\s+/g, ' ').trim(),
        aria: a.getAttribute('aria-label'),
        title: a.getAttribute('title'),
        href: a.href,
        target: a.target,
        box: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)],
        onScreen: b.width > 0 && b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight,
        covered: !(hit && a.contains(hit)),
      };
    });
    await shot(p, `kids-${w}`);
    if (r.none) {
      R(tag, 'FAIL no header .htg-home link', 'errors=' + JSON.stringify(errs));
      return;
    }
    if (w < 500) await p.locator('header .htg-home').tap();
    else await p.click('header .htg-home');
    await p.waitForURL(B + '/', { timeout: 15000 });
    const tabs = c.pages().length;
    const ok = r.onScreen && !r.covered && tabs === 1 && !errs.length;
    R(tag, ok ? 'PASS' : 'FAIL', JSON.stringify(r), 'landed=' + p.url(), 'tabs=' + tabs, 'errors=' + JSON.stringify(errs));
  } catch (e) {
    await shot(p, `kids-${w}-err`);
    R(tag, 'FAIL ' + String(e).slice(0, 250), 'errors=' + JSON.stringify(errs));
  } finally {
    await c.close();
  }
}

async function plain(path, w, h, name) {
  const tag = `${name} ${w}px`;
  const c = await ctx(w, h);
  const p = await c.newPage();
  const errs = watch(p);
  const cons = [];
  p.on('console', (m) => m.type() === 'error' && cons.push(m.text().slice(0, 160)));
  try {
    const t0 = Date.now();
    const resp = await p.goto(B + path, { waitUntil: 'load', timeout: 45000 });
    await p.waitForTimeout(6000);
    const info = await p.evaluate(() => ({
      title: document.title.slice(0, 60),
      h1: ((document.querySelector('h1') || {}).textContent || '').trim().slice(0, 60),
      bodyLen: document.body.innerText.length,
      overflowX: document.documentElement.scrollWidth > innerWidth + 1,
      sw: navigator.serviceWorker && navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : 'none',
    }));
    await shot(p, `${name.replace(/\W/g, '')}-${w}`);
    const ok = resp && resp.status() === 200 && info.bodyLen > 50 && !errs.length;
    R(tag, ok ? 'PASS' : 'FAIL', 'status=' + (resp && resp.status()), 'ms=' + (Date.now() - t0), JSON.stringify(info), 'pageErrors=' + JSON.stringify(errs), 'consoleErrors=' + JSON.stringify(cons.slice(0, 6)));
  } catch (e) {
    R(tag, 'FAIL ' + String(e).slice(0, 250), 'errors=' + JSON.stringify(errs));
  } finally {
    await c.close();
  }
}

(async () => {
  browser = await chromium.launch();
  for (const [w, h] of sizes) {
    await plain('/', w, h, 'home');
    await plain('/bible/', w, h, 'bible');
    await plain('/kids/welcome/', w, h, 'kids-welcome');
    await plain('/delete-account/', w, h, 'delete-account');
    // Spanish and Arabic, as a reader in that language gets them (googtrans), and opened by version id
    await wordTap('es', 'spa_r09', w, h, 'JHN/3', 16, '[\\u0370-\\u03FF\\u1F00-\\u1FFF]');
    await wordTap('ar', 'arb_vdv', w, h, 'JHN/3', 16, '[\\u0370-\\u03FF\\u1F00-\\u1FFF]');
    await wordTap('es', 'spa_r09', w, h, 'GEN/1', 1, '[\\u0590-\\u05FF]');
    await wordTap('ar', 'arb_vdv', w, h, 'GEN/1', 1, '[\\u0590-\\u05FF]');
    await trinity(w, h);
    await aboutMap('ACT/9', 'paul-10', w, h);
    await aboutMap('GEN/12', 'abraham-6', w, h);
    await kids(w, h);
  }
  await browser.close();
})().catch((e) => {
  R('FATAL ' + e);
  process.exit(1);
});
