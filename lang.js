// Pick a language on the home page, then measure every section: share of visible letters in the target script vs Latin.
// MODE=after serves the fixed files (after/<path>) in place of the live ones.
const fs = require('fs');
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const LANG = process.env.PLANG || 'he';
const MODE = process.env.MODE || 'before';
const SCRIPT = { he: '[\\u0590-\\u05FF]', ar: '[\\u0600-\\u06FF]' }[LANG];
const PAGES = ['/', '/interactive-bible/', '/heartturnacademy/', '/heartturnacademy/#bib-101', '/study/', '/study/can-i-lose-my-salvation/',
  '/kids/welcome/', '/kids/', 'KL', 'KL/color', 'KL/sheet', '/kids/bible-coloring-pages/', '/kids/lessons/the-good-shepherd/', '/give/', '/bible/', 'https://www.heartturnkids.org/'];
const share = (SCRIPT) => {
  const t = document.body.innerText || '';
  const he = (t.match(new RegExp(SCRIPT, 'g')) || []).length, la = (t.match(/[A-Za-z]/g) || []).length;
  return he + la ? Math.round(100 * he / (he + la)) : 0;
};
async function measure(p, label) {
  await p.waitForTimeout(8000);
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight && y < 30000; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 150)); } scrollTo(0, 0); });
  await p.waitForTimeout(4000);
  const r = await p.evaluate((SCRIPT) => {
    const t = document.body.innerText || '';
    const he = (t.match(new RegExp(SCRIPT, 'g')) || []).length, la = (t.match(/[A-Za-z]/g) || []).length;
    const eng = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { const s = n.nodeValue.trim(); if (s.length > 20 && /^[\x20-\x7e’“”—–·]+$/.test(s) && n.parentElement && n.parentElement.getClientRects().length) eng.push(s.slice(0, 60) + ' <' + n.parentElement.tagName.toLowerCase() + (n.parentElement.closest('.notranslate,[translate=no]') ? ' NOTR' : '') + '>'); }
    return { share: he + la ? Math.round(100 * he / (he + la)) : 0, he, la, cookie: (document.cookie.match(/googtrans=[^;]*/) || [''])[0],
      tr: (document.documentElement.className.match(/translated-\w+/) || [''])[0], dir: document.documentElement.dir, fonts: document.querySelectorAll('font').length,
      eng: eng.slice(0, 8) };
  }, SCRIPT);
  console.log('R ' + MODE + ' ' + label + ' ' + JSON.stringify(r));
  return r;
}
(async () => {
  const br = await chromium.launch();
  const c = await br.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  if (MODE === 'after')
    await c.route(/^https:\/\/www\.heartturnglobal\.org\/[^?#]*\.(js|css)(\?|$)/, async (r) => {
      const f = 'after' + new URL(r.request().url()).pathname;
      if (fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript' });
      return r.continue();
    });
  const p = await c.newPage();
  // printing: what goes to the printer / the PDF
  await p.addInitScript(() => {
    window.__printed = [];
    window.print = () => { const r = document.getElementById('print-root'); window.__printed.push(r ? r.innerText : ''); };
    const hook = () => { if (window.HTGPrintPDF && !HTGPrintPDF.__h) { const m = HTGPrintPDF.make; HTGPrintPDF.__h = 1; HTGPrintPDF.make = (pp, o) => { window.__printed.push(pp.map(x => x.innerText).join('\n')); return Promise.reject(new Error('probe')); }; } };
    setInterval(hook, 200);
  });
  await p.goto(B + '/', { waitUntil: 'load' });
  await p.locator('.htg-lang-btn:visible').first().click();
  await Promise.all([p.waitForNavigation().catch(() => {}), p.locator('[data-lang="' + LANG + '"]').click()]);
  let KL = '/kids/#lesson/the-promise-of-a-saviour';
  const sum = [];
  for (const path0 of PAGES) {
    const path = path0.replace(/^KL/, KL);
    try {
      await p.goto('about:blank');
      await p.goto(path.startsWith('http') ? path : B + path, { waitUntil: 'load', timeout: 60000 });
      if (path0 === '/kids/') {
        await p.waitForTimeout(2500);
        const h = await p.evaluate(() => (location.hash.match(/#lesson\/[a-z0-9-]+/) || [])[0] || (document.querySelector('a[href*="#lesson/"]') || {}).hash);
        console.log('R kids url ' + p.url() + ' lesson ' + h);
        if (h) KL = '/kids/' + h;
      }
      const r = await measure(p, path);
      sum.push([path, r.share, r.dir, r.tr]);
      await p.screenshot({ path: 'shots/' + MODE + path.replace(/[^a-z0-9]+/gi, '_') + '.png' });
      if (path0 === '/heartturnacademy/#bib-101') {
        const texts = await p.evaluate(() => [...document.querySelectorAll('main button, main a')].map(b => b.innerText.trim().slice(0, 40)).filter(Boolean).slice(0, 40));
        console.log('R course buttons ' + JSON.stringify(texts));
        const b = p.locator('main button, main a').filter({ hasText: /Creation|Lesson 1|Unit 1|Begin|Start/ }).first();
        if (await b.count()) { await b.click(); const r2 = await measure(p, 'academy lesson'); sum.push(['academy lesson', r2.share, r2.dir, r2.tr]); await p.screenshot({ path: 'shots/' + MODE + '_acad_lesson.png' }); }
      }
      if (/^KL\//.test(path0)) {
        const kinds = await p.evaluate(() => [...document.querySelectorAll('[data-print]')].filter(b => b.getClientRects().length).map(b => b.getAttribute('data-print')));
        for (const k of [...new Set(kinds)]) {
          await p.evaluate(() => (window.__printed = []));
          await p.locator('[data-print="' + k + '"]:visible').first().click();
          await p.waitForFunction(() => window.__printed.length, null, { timeout: 20000 }).catch(() => {});
          await p.waitForTimeout(1500);
          const t = await p.evaluate(() => window.__printed.join('\n'));
          const he = (t.match(new RegExp(SCRIPT, 'g')) || []).length, la = (t.match(/[A-Za-z]/g) || []).length;
          const s = he + la ? Math.round(100 * he / (he + la)) : 0;
          console.log('R ' + MODE + ' print ' + path + ' [' + k + '] share=' + s + ' he=' + he + ' la=' + la + ' sample=' + JSON.stringify(t.replace(/\s+/g, ' ').slice(0, 160)));
          sum.push(['print ' + path0 + ' ' + k, s]);
        }
      }
    } catch (e) { console.log('R ' + path + ' ERR ' + String(e).slice(0, 150)); }
  }
  console.log('R SUMMARY ' + MODE + ' ' + JSON.stringify(sum));
  await br.close();
})().catch(e => { console.log('R FATAL ' + e); process.exit(1); });
