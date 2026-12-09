// Pick a language on the home page, then measure every section: share of visible letters in the target script vs Latin.
const { chromium } = require('playwright');
const B = process.env.BASE || 'https://www.heartturnglobal.org';
const LANG = process.env.PLANG || 'he';
const SCRIPT = { es: '[ñáéíóú¿¡]', he: '[\\u0590-\\u05FF]', ar: '[\\u0600-\\u06FF]' }[LANG] || '[\\u0590-\\u05FF]';
const PAGES = (process.env.PAGES || [
  '/', '/interactive-bible/', '/heartturnacademy/', '/heartturnacademy/#bib-101', '/study/', '/study/can-i-lose-my-salvation/',
  '/kids/welcome/', '/kids/', 'KIDSLESSON', 'KIDSLESSON/color', 'KIDSLESSON/sheet', '/kids/bible-coloring-pages/', '/give/', '/bible/',
  'https://heartturnkids.org/',
].join(',')).split(',');
async function measure(p, label) {
  await p.waitForTimeout(9000);
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight && y < 20000; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); });
  await p.waitForTimeout(4000);
  const r = await p.evaluate((SCRIPT) => {
    const t = document.body.innerText || '';
    const he = (t.match(new RegExp(SCRIPT, 'g')) || []).length, la = (t.match(/[A-Za-z]/g) || []).length;
    const eng = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { const s = n.nodeValue.trim(); if (s.length > 25 && /^[\x20-\x7e’“”—–]+$/.test(s) && n.parentElement && n.parentElement.offsetParent) eng.push(s.slice(0, 70) + ' <' + n.parentElement.tagName.toLowerCase() + '.' + (n.parentElement.closest('.notranslate,[translate=no]') ? 'NOTR' : '') + '>'); }
    return { heShare: he + la ? Math.round(100 * he / (he + la)) : 0, he, la, cookie: (document.cookie.match(/googtrans=[^;]*/) || [''])[0],
      cls: document.documentElement.className.replace(/\s+/g, ' ').slice(0, 80), dir: document.documentElement.dir, hlang: document.documentElement.lang,
      ldir: document.documentElement.getAttribute('data-lang-dir'), tjs: !!window.HTGLang, g: !!(window.google && google.translate), fonts: document.querySelectorAll('font').length,
      gel: !!document.getElementById('google_translate_element'), iframes: [...document.querySelectorAll('iframe')].map(f => f.src.slice(0, 80)).slice(0, 4),
      notr: document.querySelectorAll('.notranslate,[translate=no]').length, eng: eng.slice(0, 6) };
  }, SCRIPT);
  console.log('R ' + (process.env.COOKIE||LANG) + ' ' + label + ' ' + JSON.stringify(r));
}
(async () => {
  const br = await chromium.launch();
  for (const w of (process.env.WIDTHS || '1280').split(',').map(Number)) {
    const c = await br.newContext({ viewport: { width: w, height: 900 } });
    const p = await c.newPage();
    const reqs = new Set();
    p.on('request', q => { const u = q.url(); if (/translate\.google|translate_a|translate-pa|gstatic.*translate/.test(u)) reqs.add(u.slice(0, 90)); });
    if (process.env.COOKIE) {
      await c.addCookies([{ name: 'googtrans', value: process.env.COOKIE, domain: new URL(B).hostname.replace(/^www\./, '.'), path: '/' }]);
    } else {
      await p.goto(B + '/', { waitUntil: 'load' });
      await p.locator('.htg-lang-btn:visible').first().click();
      await Promise.all([p.waitForNavigation().catch(() => {}), p.locator('[data-lang="' + LANG + '"]').click()]);
    }
    let kidsLesson = '/kids/#lesson/the-promise-of-a-saviour';
    for (const path0 of PAGES) {
      let path = path0.replace('KIDSLESSON', kidsLesson);
      try {
        await p.goto(path.startsWith('http') ? path : B + path, { waitUntil: 'load', timeout: 60000 });
        if (path0 === '/kids/') {
          const h = await p.evaluate(() => { const a = document.querySelector('a[href*="#lesson/"]'); return a && a.getAttribute('href'); });
          if (h) kidsLesson = '/kids/' + h.replace(/^.*#/, '#');
        }
        await measure(p, w + ' ' + path);
        await p.screenshot({ path: 'shots/' + w + path.replace(/[^a-z0-9]+/gi, '_') + '.png' });
        if (path0 === '/heartturnacademy/#bib-101') {
          const b = p.locator('main button, main a').filter({ hasText: /Creation, Fall/ }).first();
          if (await b.count()) { await b.click(); await measure(p, w + ' academy-lesson'); await p.screenshot({ path: 'shots/' + w + '_acad_lesson.png' }); }
          else console.log('R academy-lesson: no button');
        }
      } catch (e) { console.log('R ' + w + ' ' + path + ' ERR ' + String(e).slice(0, 150)); }
    }
    console.log('R google requests: ' + JSON.stringify([...reqs].slice(0, 12)));
    await c.close();
  }
  await br.close();
})().catch(e => { console.log('R FATAL ' + e); process.exit(1); });
