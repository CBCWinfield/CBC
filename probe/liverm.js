// Live check: The Lord's Return and The Ryker View removed (heartturn-site 70b575ae4, sw v3-218). Prints "R " lines.
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const PHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const R = (...a) => console.log('R ' + a.join(' '));
let browser;
const ctx = async (w) => {
  const c = await browser.newContext({
    viewport: { width: w, height: w < 500 ? 844 : 900 },
    ...(w < 500 ? { userAgent: PHONE, isMobile: true, hasTouch: true } : {}),
  });
  await c.addInitScript(() => {
    try { localStorage.setItem('htg.setupSeen', '1'); } catch (e) {}
  });
  return c;
};
const BAD_HREF = /\/the-lords-return\/|\/prophecy\/|\/go\/lords-return/;

async function step3(path, w) {
  const tag = `STEP3 ${path} ${w}px`;
  const c = await ctx(w);
  const p = await c.newPage();
  const errs = [], fails = [];
  p.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 300)));
  p.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(B)) fails.push(r.status() + ' ' + r.url().replace(B, '')); });
  try {
    const t0 = Date.now();
    const resp = await p.goto(B + path + '?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(5000);
    await p.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 800) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); }
      window.scrollTo(0, 0);
    });
    await p.waitForTimeout(1500);
    const info = await p.evaluate((re) => {
      const rx = new RegExp(re);
      const html = document.documentElement.outerHTML;
      const links = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => rx.test(h));
      const txt = document.body.innerText;
      const hit = (s) => { const i = txt.toLowerCase().indexOf(s); return i < 0 ? null : txt.slice(Math.max(0, i - 60), i + 60).replace(/\s+/g, ' '); };
      return { title: document.title, h1: (document.querySelector('h1') || {}).textContent, links, ryker: hit('ryker view'), rykerHtml: /ryker view/i.test(html), lr: hit("lord's return") || hit('lord’s return'), len: txt.length };
    }, BAD_HREF.source);
    R(`${tag}: http=${resp && resp.status()} load=${Date.now() - t0}ms title=${JSON.stringify(info.title)} h1=${JSON.stringify((info.h1 || '').trim().slice(0, 80))} textLen=${info.len}`);
    R(`${tag}: "Ryker View" visible=${JSON.stringify(info.ryker)} inHTML=${info.rykerHtml}; links to removed pages=${JSON.stringify(info.links)}`);
    R(`${tag}: "Lord's Return" text=${JSON.stringify(info.lr)}`);
    R(`${tag}: page errors ${errs.length} ${JSON.stringify(errs.slice(0, 5))}; site 4xx/5xx ${JSON.stringify(fails.slice(0, 8))}`);
    await p.screenshot({ path: `shots/s3-${path.replace(/\W+/g, '_')}-${w}.png`, fullPage: false });
  } catch (e) { R(`${tag}: FAILED ${String(e.message || e).slice(0, 300)}`); }
  await c.close();
}

async function step4(w) {
  const tag = `STEP4 /bible/ Plans ${w}px`;
  const c = await ctx(w);
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 300)));
  try {
    await p.goto(B + '/bible/?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(6000);
    const sw = await p.evaluate(async () => {
      const r = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
      return r ? (r.active || r.waiting || r.installing || {}).scriptURL : 'none';
    });
    const tab = p.locator('button, a, [role="tab"]').filter({ hasText: /^\s*Plans\s*$/ });
    const n = await tab.count();
    let clicked = false;
    for (let i = 0; i < n && !clicked; i++) { const t = tab.nth(i); if (await t.isVisible()) { await t.click(); clicked = true; } }
    await p.waitForTimeout(3000);
    const info = await p.evaluate(() => {
      const txt = document.body.innerText;
      const i = txt.indexOf('Jesus Is Coming');
      return { has: i >= 0, ctx: i < 0 ? null : txt.slice(Math.max(0, i - 80), i + 80).replace(/\s+/g, ' '), plans: (window.HTG_STUDIES || []).map((s) => s.name), hash: location.hash, sample: txt.slice(0, 400).replace(/\s+/g, ' ') };
    });
    R(`${tag}: Plans tab clicked=${clicked} (${n} candidates) hash=${info.hash} sw=${sw}`);
    R(`${tag}: studies loaded: ${JSON.stringify(info.plans)}`);
    R(`${tag}: "Jesus Is Coming" visible=${info.has} ${JSON.stringify(info.ctx)}`);
    if (!clicked) R(`${tag}: page text start ${JSON.stringify(info.sample)}`);
    R(`${tag}: page errors ${errs.length} ${JSON.stringify(errs.slice(0, 5))}`);
    await p.screenshot({ path: `shots/s4-plans-${w}.png` });
    // scroll the plans list through to find it anywhere further down
    const any = await p.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
      return [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /Jesus Is Coming/i.test(e.textContent) && e.getClientRects().length).map((e) => e.tagName + ':' + e.textContent.trim().slice(0, 80));
    });
    R(`${tag}: visible elements mentioning it after scrolling: ${JSON.stringify(any.slice(0, 5))}`);
  } catch (e) { R(`${tag}: FAILED ${String(e.message || e).slice(0, 300)}`); }
  await c.close();
}

async function step5(w) {
  const tag = `STEP5 / ${w}px`;
  const c = await ctx(w);
  const p = await c.newPage();
  try {
    await p.goto(B + '/?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(4000);
    const SEL = 'header a[href], nav a[href], header button, .tabs a, [role="tablist"] a, [role="tablist"] button';
    const covered = async (label) => p.evaluate((sel) =>
      [...document.querySelectorAll(sel)]
        .filter((a) => { const q = a.getBoundingClientRect(); return a.offsetParent && q.width > 4 && q.height > 4 && q.bottom > 0 && q.top < innerHeight; })
        .map((a) => {
          const q = a.getBoundingClientRect(), top = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2);
          if (!top) return null;
          const ok = top === a || a.contains(top) || top.contains(a);
          return ok ? null : (a.textContent.trim().slice(0, 20) || a.getAttribute('aria-label') || a.tagName) + ' covered by ' + top.tagName.toLowerCase() + (top.id ? '#' + top.id : '') + (typeof top.className === 'string' && top.className ? '.' + top.className.trim().split(/\s+/).join('.') : '');
        }).filter(Boolean), SEL);
    const c1 = await covered();
    R(`${tag}: menu closed, covered links: ${c1.length} ${JSON.stringify(c1)}`);
    // open the menu if there is a toggle
    const toggled = await p.evaluate(() => {
      const t = [...document.querySelectorAll('header button, button[aria-expanded], .menu-toggle, .nav-toggle, [aria-controls]')].find((b) => b.offsetParent && /menu|nav/i.test((b.getAttribute('aria-label') || '') + ' ' + b.className + ' ' + b.id + ' ' + b.textContent));
      if (!t) return null;
      t.click();
      return (t.getAttribute('aria-label') || t.textContent || t.className).trim().slice(0, 40);
    });
    await p.waitForTimeout(800);
    if (toggled) {
      const c2 = await covered();
      R(`${tag}: menu opened via ${JSON.stringify(toggled)}, covered links: ${c2.length} ${JSON.stringify(c2)}`);
      await p.screenshot({ path: `shots/s5-menu-open-${w}.png` });
    } else R(`${tag}: no menu toggle found (menu shown inline)`);
    // collect every menu link (header/nav, including those in the opened menu) and fetch each
    const hrefs = await p.evaluate(() => [...new Set([...document.querySelectorAll('header a[href], nav a[href]')].map((a) => a.href).filter((h) => /^https?:/.test(h)))]);
    const bad = [];
    for (const h of hrefs) {
      if (BAD_HREF.test(h)) bad.push('links to removed page: ' + h);
      try {
        const r = await c.request.get(h, { timeout: 30000, maxRedirects: 5 });
        if (r.status() >= 400) bad.push(r.status() + ' ' + h);
      } catch (e) { bad.push('ERR ' + h + ' ' + String(e.message).slice(0, 80)); }
    }
    R(`${tag}: ${hrefs.length} menu links fetched, dead: ${bad.length} ${JSON.stringify(bad)}`);
    // real clicks on each visible menu link (re-open menu each time)
    const labels = await p.evaluate(() => [...document.querySelectorAll('header a[href], nav a[href]')].filter((a) => a.offsetParent && a.getClientRects().length).map((a) => a.getAttribute('href')));
    const res = [];
    for (const href of [...new Set(labels)]) {
      const q = await c.newPage();
      try {
        await q.goto(B + '/?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
        await q.waitForTimeout(2500);
        if (toggled) await q.evaluate(() => {
          const t = [...document.querySelectorAll('header button, button[aria-expanded], .menu-toggle, .nav-toggle, [aria-controls]')].find((b) => b.offsetParent && /menu|nav/i.test((b.getAttribute('aria-label') || '') + ' ' + b.className + ' ' + b.id + ' ' + b.textContent));
          if (t) t.click();
        });
        await q.waitForTimeout(600);
        const loc = q.locator(`header a[href="${href}"]:visible, nav a[href="${href}"]:visible`).first();
        if (!(await loc.count())) { res.push(`${href}: not visible after reload`); continue; }
        const before = q.url();
        await Promise.all([q.waitForLoadState('load').catch(() => {}), loc.click({ timeout: 5000 })]);
        await q.waitForTimeout(1500);
        const after = q.url();
        const moved = after !== before || /^#/.test(href) || /^(mailto|tel):/.test(href);
        res.push(`${href}: ${moved ? 'ok -> ' + after.replace(B, '') : 'DEAD (no navigation)'}`);
      } catch (e) { res.push(`${href}: CLICK FAILED ${String(e.message).split('\n')[0].slice(0, 120)}`); }
      await q.close();
    }
    R(`${tag}: clicked ${res.length} visible menu links`);
    for (const r of res) R(`${tag}:   ${r}`);
  } catch (e) { R(`${tag}: FAILED ${String(e.message || e).slice(0, 300)}`); }
  await c.close();
}

(async () => {
  browser = await chromium.launch();
  const only = process.env.ONLY;
  if (!only) for (const path of ['/', '/study/', '/study/s/the-lords-return/']) for (const w of [390, 1280]) await step3(path, w);
  if (!only || only === '4') for (const w of [390, 1280]) await step4(w);
  if (!only) for (const w of [390, 1280]) await step5(w);
  await browser.close();
  R('done');
})();
