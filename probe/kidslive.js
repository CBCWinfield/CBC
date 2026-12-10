// Live check: does a real visitor on heartturnglobal.org/kids/ (pages and the lessons app) hit missing files, script
// errors or dead links? Prints "R " lines. Every page in kids/sitemap.xml except the 202 lessons (a sample of 12 of
// them), at 390 and 1280; every same-site link found is then checked for its status.
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const R = (...a) => console.log('R ' + a.join(' '));
(async () => {
  const sm = await (await fetch(B + '/kids/sitemap.xml?n=' + Date.now())).text();
  let urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/^https:\/\/[^/]+/, ''));
  const lessons = urls.filter((u) => /\/kids\/lessons\/./.test(u));
  urls = urls.filter((u) => !/\/kids\/lessons\/./.test(u)).concat(lessons.filter((_, i) => i % 17 === 0));
  const tabs = ['lesson', 'upcoming', 'year', 'courses', 'activities', 'vbs', 'setup', 'brand', 'about'].map(
    (t) => '/kids/#' + t
  );
  R('pages', urls.length, 'app tabs', tabs.length);
  const browser = await chromium.launch();
  const links = new Set();
  let bad = 0;
  for (const [w, h] of [
    [1280, 900],
    [390, 844],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('htg.setupSeen', '1');
      } catch (e) {}
    });
    for (const u of urls.concat(tabs)) {
      const p = await ctx.newPage();
      const missing = [],
        errs = [];
      p.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 160)));
      p.on('response', (r) => {
        const x = r.url();
        if (r.status() >= 400 && /heartturnglobal\.org/.test(new URL(x).hostname)) missing.push(r.status() + ' ' + x.replace(B, ''));
      });
      let st = 0;
      try {
        const res = await p.goto(B + u, { waitUntil: 'load', timeout: 45000 });
        st = res ? res.status() : 0;
        await p.waitForTimeout(1200);
      } catch (e) {
        st = 'ERR ' + String(e.message).slice(0, 80);
      }
      const info = await p
        .evaluate(() => ({
          href: location.href,
          links: [...document.querySelectorAll('a[href]')].map((a) => a.href),
          wide: document.documentElement.scrollWidth - innerWidth,
        }))
        .catch(() => ({ href: '', links: [], wide: 0 }));
      info.links.forEach((l) => {
        if (/^https:\/\/(www\.)?heartturnglobal\.org\//.test(l)) links.add(l.split('#')[0]);
      });
      const problems = [];
      if (st !== 200) problems.push('status ' + st);
      if (missing.length) problems.push('missing ' + [...new Set(missing)].slice(0, 4).join(', '));
      if (errs.length) problems.push('script error ' + errs[0]);
      if (info.wide > 2) problems.push('wide ' + info.wide);
      if (problems.length) {
        bad++;
        R('BAD', w, u, '->', info.href.replace(B, ''), '|', problems.join(' | '));
      }
      await p.close();
    }
    await ctx.close();
  }
  R('pages with problems', bad);
  // every same-site link found on those pages
  let dead = 0;
  const list = [...links];
  R('links to check', list.length);
  for (let i = 0; i < list.length; i += 8) {
    await Promise.all(
      list.slice(i, i + 8).map(async (l) => {
        try {
          const r = await fetch(l, { method: 'GET', redirect: 'follow' });
          if (r.status >= 400) {
            dead++;
            R('DEAD', r.status, l.replace(B, ''));
          }
        } catch (e) {
          dead++;
          R('DEAD ERR', l, String(e.message).slice(0, 60));
        }
      })
    );
  }
  R('dead links', dead);
  await browser.close();
})();
