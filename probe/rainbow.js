// Live check: the rainbow focus ring (heartturn-site f92e23efa, sw v3-234). Prints "R " lines.
// The Tab key moves the focus: the home nav link and a Bible chapter-grid button must wear the ring
// (a ::after/::before with the conic --rainbow); a mouse click must leave no ring anywhere.
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const R = (...a) => console.log('R ' + a.join(' '));
const ringJs = () => {
  window.__ring = (e) => {
    for (const pe of ['::after', '::before']) {
      const s = getComputedStyle(e, pe);
      if (s.content !== 'none' && s.zIndex === '4' && /conic-gradient/.test(s.backgroundImage)) return pe;
    }
    return '';
  };
};
const desc = (p) =>
  p.evaluate(() => {
    const a = document.activeElement;
    return {
      tag: a.tagName,
      cls: a.className && String(a.className).slice(0, 60),
      text: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 30),
      nav: !!a.closest('nav, header'),
      vis: a.matches(':focus-visible'),
      ring: window.__ring(a),
    };
  });
(async () => {
  const browser = await chromium.launch();
  let fails = 0;
  for (const [w, h, scheme] of [
    [1280, 900, 'light'],
    [390, 844, 'dark'],
  ]) {
    const c = await browser.newContext({
      viewport: { width: w, height: h },
      colorScheme: scheme,
      ...(w < 500 ? { isMobile: true, hasTouch: true } : {}),
    });
    await c.addInitScript(() => {
      try {
        localStorage.setItem('htg.setupSeen', '1');
        localStorage.setItem('htg.bible.tour', '1');
      } catch (e) {}
    });
    const p = await c.newPage();
    // 1. home: Tab until a nav or header link has the focus
    await p.goto(B + '/?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(2500);
    await p.evaluate(ringJs);
    let got = null;
    for (let i = 0; i < 12; i++) {
      await p.keyboard.press('Tab');
      await p.waitForTimeout(120);
      const d = await desc(p);
      if (d.nav && d.tag === 'A') {
        got = d;
        if (d.ring) break;
      }
    }
    R(`${w}px ${scheme} home nav focus:`, JSON.stringify(got));
    if (!got || !got.ring) fails++;
    await p.screenshot({ path: `shots/home-${w}.png`, clip: { x: 0, y: 0, width: w, height: 180 } });
    const sw = await p.evaluate(async () => {
      try {
        return (await (await fetch('/sw-site.js?n=' + Date.now())).text()).match(/V = '(s\d+)'/)[1];
      } catch (e) {
        return 'none';
      }
    });
    R(`${w}px sw-site.js live: ${sw}`);
    // 2. the Bible: open the chapters of John, Tab into the grid
    await p.goto(B + '/bible/#/KJV/JHN/3', { waitUntil: 'load', timeout: 60000 });
    await p.waitForSelector('#bxRead .bx-text [data-v="1"]', { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(1500);
    await p.evaluate(ringJs);
    const swb = await p.evaluate(async () => (await (await fetch('/bible/sw.js?n=' + Date.now())).text()).match(/v3-\d+/)[0]);
    R(`${w}px bible/sw.js live: ${swb}`);
    await p.evaluate(() => document.querySelector('[data-open="books"]').click());
    await p.waitForSelector('.bx-cgrid button, .bx-bk[data-bk="JHN"]', { timeout: 10000 }).catch(() => {});
    await p.evaluate(() => {
      if (!document.querySelector('.bx-cgrid button')) document.querySelector('.bx-bk[data-bk="JHN"]').click();
    });
    await p.waitForSelector('.bx-cgrid button', { timeout: 10000 }).catch(() => {});
    await p.waitForTimeout(500);
    // start from the sheet's Close button (on a phone the page's own controls come before the sheet in Tab order)
    await p.keyboard.press('Shift');
    await p.evaluate(() => {
      const x = document.querySelector('#bxSheet .bx-x');
      if (x) x.focus();
    });
    let ch = null;
    for (let i = 0; i < 80; i++) {
      await p.keyboard.press('Tab');
      await p.waitForTimeout(80);
      const inGrid = await p.evaluate(() => !!document.activeElement.closest('.bx-cgrid'));
      if (inGrid) {
        ch = await desc(p);
        break;
      }
    }
    // Tab once more, so the focus sits on a chapter other than the current one
    if (ch) {
      await p.keyboard.press('Tab');
      await p.waitForTimeout(150);
      ch = await desc(p);
    }
    const cur = await p.evaluate(() =>
      [...document.querySelectorAll('.bx-cgrid button')]
        .filter((b) => /conic-gradient/.test(getComputedStyle(b, '::before').backgroundImage))
        .map((b) => b.textContent)
        .join()
    );
    R(`${w}px ${scheme} chapter grid focus:`, JSON.stringify(ch), 'current marked:', cur);
    if (!ch || !ch.ring) fails++;
    if (cur !== '3') fails++;
    await p.screenshot({ path: `shots/chapters-${w}.png` });
    // 3. a mouse click leaves no ring
    const at = await p.evaluate(() => {
      const r = document.querySelector('.bx-cgrid button:nth-child(5)').getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
    await p.mouse.click(at[0], at[1]);
    await p.waitForTimeout(1500);
    const left = await p.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((e) => window.__ring(e))
        .map((e) => e.tagName + '.' + e.className)
        .join(', ')
    );
    R(`${w}px after a mouse click on chapter 5: url=${p.url().replace(B, '')} rings left: ${left || 'none'}`);
    if (left) fails++;
    await c.close();
  }
  R(fails ? 'FAIL ' + fails : 'ALL PASS');
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
