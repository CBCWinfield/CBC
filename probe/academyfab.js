// Live check: the Academy's Bible button, the Bible beside the page and the voice button (heartturnglobal.org).
'use strict';
const { chromium } = require('playwright');
const SITE = 'https://www.heartturnglobal.org';
let failed = 0;
const R = (ok, what) => {
  console.log('R ' + (ok ? 'ok   ' : 'FAIL ') + what);
  if (!ok) failed++;
};
const PAGES = [
  '/heartturnacademy/#home',
  '/heartturnacademy/#catalog',
  '/heartturnacademy/#BIB101',
  '/heartturnacademy/languages/',
  '/heartturnacademy/languages/#/grc/read/JHN/1',
  '/heartturnacademy/certificate/',
];
const column = (p) =>
  p.evaluate(() => {
    const fab = document.querySelector('.hb-fab'),
      mic = document.querySelector('.hv-btn');
    if (!fab) return 'no Bible button';
    if (!mic) return 'no voice button';
    const on = (e) => {
      const r = e.getBoundingClientRect();
      if (!r.width || r.bottom > innerHeight + 1 || r.right > innerWidth + 1) return null;
      const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return t && (t === e || e.contains(t)) ? r : null;
    };
    const f = on(fab),
      m = on(mic);
    if (!f) return 'Bible button hidden or covered';
    if (!m) return 'voice button hidden or covered';
    if (Math.abs(f.right - m.right) > 1 || f.bottom > m.top) return 'not one column';
    if (innerWidth - m.right > 40 || innerHeight - m.bottom > 140) return 'not at the bottom right';
    return 'ok ' + [Math.round(f.left), Math.round(f.top), Math.round(m.left), Math.round(m.top)].join(',');
  });
(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [1280, 900],
  ])
    for (const app of ['', '?app=1']) {
      const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
      await c.addInitScript(() => localStorage.setItem('htg.setupSeen', '1'));
      const p = await c.newPage();
      const errs = [];
      p.on('pageerror', (e) => errs.push(e.message));
      for (const u of PAGES) {
        const url = app ? u.replace(/\/(#|$)/, '/' + app + '$1') : u;
        await p.goto(SITE + url, { waitUntil: 'load' });
        await p.waitForSelector('.hb-fab', { timeout: 15000 }).catch(() => {});
        await p.waitForTimeout(1200);
        const r = await column(p);
        R(/^ok/.test(r), w + 'px ' + url + ': ' + r);
      }
      R(!errs.length, w + 'px' + app + ' no script errors ' + (errs[0] || ''));
      await c.close();
    }
  const frameHash = (p) =>
    p.evaluate(() => {
      const f = document.querySelector('.hb-frame');
      try {
        return f ? f.contentWindow.location.hash : '';
      } catch (e) {
        return '';
      }
    });
  const waitHash = async (p, re) => {
    for (let i = 0; i < 100 && !re.test(await frameHash(p)); i++) await p.waitForTimeout(200);
    return frameHash(p);
  };
  for (const [w, h] of [
    [390, 844],
    [1280, 900],
  ]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
    await c.addInitScript(() => localStorage.setItem('htg.setupSeen', '1'));
    const p = await c.newPage();
    await p.goto(SITE + '/heartturnacademy/#BIB101');
    await p.waitForSelector('.hb-fab', { timeout: 15000 });
    await p.waitForTimeout(1500);
    await p.click('.hb-fab');
    let hs = await waitHash(p, /\/GEN\/1$/);
    R(/\/GEN\/1$/.test(hs), w + 'px Bible button on BIB 101 opens Genesis 1 (' + hs + ')');
    if (w > 900) R(await p.evaluate(() => document.documentElement.classList.contains('hb-side')), '1280 the Bible is beside the page');
    await p.evaluate(() => window.HTGVoice.run(window.HTGVoice.parse('play Revelation 5')));
    hs = await waitHash(p, /\/REV\/5$/);
    R(/\/REV\/5$/.test(hs), w + 'px voice "play Revelation 5" with the Bible open (' + hs + ')');
    const mic = await p.evaluate(() => {
      const b = document.querySelector('.hv-btn'),
        r = b && b.getBoundingClientRect();
      return !!r && !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('.hv-btn');
    });
    R(mic, w + 'px voice button still there and on top with the Bible open');
    await p.keyboard.press('Escape');
    await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('a.ref[data-bible-open]')[2].scrollIntoView({ block: 'center' }));
    await p.click('a.ref[data-bible-open] >> nth=2');
    hs = await waitHash(p, /\/EXO\/12$/);
    R(/\/EXO\/12$/.test(hs) && c.pages().length === 1, w + 'px lesson 3 "Read Exodus 12" opens it beside the page (' + hs + ')');
    await p.screenshot({ path: 'tvx-out/academy-' + w + '.png' });
    await c.close();
  }
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await c.addInitScript(() => localStorage.setItem('htg.setupSeen', '1'));
    const p = await c.newPage();
    await p.goto(SITE + '/heartturnacademy/languages/#/grc/read/JHN/1');
    await p.waitForSelector('[data-bible-lesson]', { timeout: 20000 }).catch(() => {});
    await p.click('.hb-fab');
    const hs = await waitHash(p, /\/JHN\/1$/);
    R(/\/JHN\/1$/.test(hs), 'Language Lab John 1 opens the Bible at John 1 (' + hs + ')');
    await p.goto(SITE + '/heartturnacademy/#catalog');
    await p.waitForFunction(() => window.HTKBible && window.HTGVoice && window.HTGVoice.run);
    await p.evaluate(() => {
      window.HTKBible.close();
      window.HTGVoice.run(window.HTGVoice.parse('go to John 3'));
    });
    await p.waitForURL(/\/bible\//, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(1500);
    R(/JHN\/3/.test(p.url()), 'voice "go to John 3" from the Academy (' + p.url() + ')');
    await c.close();
  }
  await browser.close();
  console.log('R ' + (failed ? failed + ' FAILED' : 'ALL OK'));
})();
