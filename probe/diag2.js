// Does #jmWhoIs (Interactive Bible, Hebrew) translate once scrolled into view inside its panel? What gives the 400s?
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const R = (...a) => console.log('R ' + a.join(' '));
(async () => {
  const browser = await chromium.launch();
  for (const w of [1280, 390]) {
    const c = await browser.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 }, ...(w < 500 ? { isMobile: true, hasTouch: true } : {}) });
    await c.addInitScript(() => { try { localStorage.setItem('htg.setupSeen', '1'); } catch (e) {} });
    await c.addCookies([{ name: 'googtrans', value: '/en/iw', domain: '.heartturnglobal.org', path: '/' }]);
    const p = await c.newPage();
    const bad = [];
    p.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 200)); });
    await p.goto(B + '/interactive-bible/?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(12000);
    const count = () => p.evaluate(() => {
      const box = document.getElementById('jmWhoIs');
      if (!box) return 'no #jmWhoIs';
      let he = 0, la = 0;
      const tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) { const e = n.parentElement; if (!e || !(e.offsetWidth || e.getClientRects().length)) continue;
        for (const ch of n.data.match(/\p{L}/gu) || []) { if (/\p{Script=Hebrew}/u.test(ch)) he++; else if (/\p{Script=Latin}/u.test(ch)) la++; } }
      const items = box.querySelectorAll('a,li,article').length;
      const nt = box.querySelectorAll('.notranslate,[translate="no"]').length;
      const r = box.getBoundingClientRect();
      return `he=${he} latin=${la} items=${items} notranslateInside=${nt} rect=${Math.round(r.top)}..${Math.round(r.bottom)} closestNotranslate=${!!box.closest('.notranslate,[translate="no"]')} firstText="${box.innerText.replace(/\s+/g,' ').slice(0,120)}"`;
    });
    R(`${w}px before scrolling into it: ${await count()}`);
    await p.evaluate(async () => {
      const box = document.getElementById('jmWhoIs'); if (!box) return;
      const els = [...box.querySelectorAll('*')].filter((e) => e.children.length === 0);
      for (let i = 0; i < els.length; i += 3) { els[i].scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 120)); }
    });
    await p.waitForTimeout(8000);
    R(`${w}px after scrolling through it: ${await count()}`);
    await p.evaluate(() => { const b = document.getElementById('jmWhoIs'); if (b) b.scrollIntoView({ block: 'start' }); });
    await p.waitForTimeout(1000);
    await p.screenshot({ path: `shots/whois-${w}.png` });
    R(`${w}px failed responses: ${JSON.stringify(bad.slice(0, 6))}`);
    await c.close();
  }
  for (const path of ['/give/', '/study/', '/give/', '/study/']) {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await c.addCookies([{ name: 'googtrans', value: '/en/iw', domain: '.heartturnglobal.org', path: '/' }]);
    const p = await c.newPage(); const bad = [];
    p.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.request().method() + ' ' + r.url().slice(0, 220)); });
    await p.goto(B + path + '?n=' + Date.now(), { waitUntil: 'load' }); await p.waitForTimeout(12000);
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 200)); } });
    await p.waitForTimeout(4000);
    R(`400s he ${path}: ${JSON.stringify(bad)}`);
    await c.close();
  }
  await browser.close(); R('done');
})();
