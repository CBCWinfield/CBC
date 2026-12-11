// Live check for the Interactive Bible stop-panel "peek" (heartturnglobal.org).
// Runs on GitHub Actions (can reach the live site). Confirms the shipped maps.js/maps.css carry the peek, then drives
// a real phone-width Chromium against the live page in app mode: first view teases the panel (html.jm-sheet-peek) then
// settles closed, the seen flag stops it, and reduced motion shows the steady handle (html.jm-peek-hint) instead.
const { chromium } = require('playwright');
const R = (...a) => console.log('R ' + a.join(' '));
const SITE = 'https://www.heartturnglobal.org';
const PAGE = SITE + '/interactive-bible/';

(async () => {
  // 1) the live files carry the peek code
  const html = await (await fetch(PAGE + '?n=' + Date.now())).text();
  const cssV = (html.match(/maps\.css\?v=[0-9a-f]+/) || ['none'])[0];
  const jsV = (html.match(/maps\.js\?v=[0-9a-f]+/) || ['none'])[0];
  R('page links', cssV, jsV);
  const css = await (await fetch(SITE + '/bible-maps/' + cssV)).text();
  const js = await (await fetch(SITE + '/bible-maps/' + jsV)).text();
  R('maps.css has jm-stop-peek', /@keyframes\s+jm-stop-peek/.test(css), 'jm-sheet-peek rule', /jm-sheet-peek/.test(css), 'jm-peek-hint', /jm-peek-hint/.test(css));
  R('maps.js has stopPeek', /function stopPeek\(/.test(js), 'seen key', /htg\.jm\.stopPeekSeen/.test(js));

  const prime = (seen) =>
    "try{localStorage.setItem('htg.mapintro','1');" +
    (seen ? "localStorage.setItem('htg.jm.stopPeekSeen','1');" : "localStorage.removeItem('htg.jm.stopPeekSeen');") +
    '}catch(e){}';

  const b = await chromium.launch();
  try {
    // 2) first view, app mode, phone: the panel peeks, then clears and is not left open
    {
      const ctx = await b.newContext({ viewport: { width: 390, height: 780 } });
      const p = await ctx.newPage();
      await p.addInitScript(prime(false));
      await p.goto(PAGE + '?app=1', { waitUntil: 'load' });
      await p.waitForFunction(() => document.documentElement.classList.contains('jm-phone') && !!document.getElementById('jmGrab'), null, { timeout: 15000 });
      const peeked = await p.waitForFunction(() => document.documentElement.classList.contains('jm-sheet-peek'), null, { timeout: 5000 }).then(() => true).catch(() => false);
      const base = await p.evaluate(() => document.querySelector('.jm-side').getBoundingClientRect().height);
      let max = base;
      for (let i = 0; i < 14; i++) { const h = await p.evaluate(() => document.querySelector('.jm-side').getBoundingClientRect().height); if (h > max) max = h; await p.waitForTimeout(50); }
      const cleared = await p.waitForFunction(() => !document.documentElement.classList.contains('jm-sheet-peek'), null, { timeout: 3000 }).then(() => true).catch(() => false);
      const open = await p.evaluate(() => document.documentElement.classList.contains('jm-sheet-up'));
      R('first view: peeked', peeked, 'grew(px)', Math.round(max - base), 'cleared', cleared, 'left open', open);
      await ctx.close();
    }
    // 3) seen flag set: no peek
    {
      const ctx = await b.newContext({ viewport: { width: 390, height: 780 } });
      const p = await ctx.newPage();
      await p.addInitScript(prime(true));
      await p.goto(PAGE + '?app=1', { waitUntil: 'load' });
      await p.waitForFunction(() => document.documentElement.classList.contains('jm-phone') && !!document.getElementById('jmGrab'), null, { timeout: 15000 });
      const peeked = await p.waitForFunction(() => document.documentElement.classList.contains('jm-sheet-peek'), null, { timeout: 2500 }).then(() => true).catch(() => false);
      await p.click('#jmGrab');
      const seen = await p.evaluate(() => localStorage.getItem('htg.jm.stopPeekSeen') === '1');
      R('seen flag set: peeked', peeked, 'opening sets flag', seen);
      await ctx.close();
    }
    // 4) reduced motion: a steady handle, no animation
    {
      const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' });
      const p = await ctx.newPage();
      await p.addInitScript(prime(false));
      await p.goto(PAGE + '?app=1', { waitUntil: 'load' });
      await p.waitForFunction(() => document.documentElement.classList.contains('jm-phone') && !!document.getElementById('jmGrab'), null, { timeout: 15000 });
      const hint = await p.waitForFunction(() => document.documentElement.classList.contains('jm-peek-hint'), null, { timeout: 5000 }).then(() => true).catch(() => false);
      const animated = await p.evaluate(() => document.documentElement.classList.contains('jm-sheet-peek'));
      R('reduced motion: handle shown', hint, 'animated', animated);
      await ctx.close();
    }
  } finally {
    await b.close();
  }
  R('DONE');
})().catch((e) => {
  R('ERR', e);
  process.exit(1);
});
