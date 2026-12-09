const { chromium } = require(process.env.NODE_PATH + '/playwright');
const BASE = process.env.BASE || 'https://www.heartturnglobal.org';
const R = (...a) => console.log('R', ...a);
(async () => {
  const b = await chromium.launch();
  // 1. which cookie value Google needs for Hebrew (and a few others)
  for (const v of ['he', 'iw', 'tl', 'fil', 'ht', 'zh-TW']) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addCookies([{ name: 'googtrans', value: '/en/' + v, domain: '.heartturnglobal.org', path: '/' }]);
    const p = await ctx.newPage();
    await p.goto(BASE + '/about/?x=' + Date.now(), { waitUntil: 'load' }); await p.waitForTimeout(9000);
    const d = await p.evaluate(() => ({ cls: document.documentElement.className.match(/translated-\w+/) + '', lang: document.documentElement.lang, heb: /[֐-׿]/.test(document.body.innerText), h1: ((document.querySelector('h1') || {}).innerText || '').slice(0, 40), btn: ((document.querySelector('.htg-lang-btn') || {}).getAttribute ? document.querySelector('.htg-lang-btn').getAttribute('data-lang-now') : '') }));
    R('cookie', v, JSON.stringify(d));
    await ctx.close();
  }
  // 2. book names in the catalogue for a few default versions
  for (const id of ['heb_mod', 'arb_vdv', 'spa_r09', 'cmn_cu1', 'jpn_kou', 'hat_pds', 'swh_bib', 'tgl_wp', 'HINIRV']) {
    try { const j = await (await fetch('https://bible.helloao.org/api/' + id + '/books.json')).json(); const jn = (j.books || []).find((x) => x.id === 'JHN') || {}; R('names', id, JSON.stringify({ n: (j.books || []).length, jhn: jn.name, common: jn.commonName, title: (jn.title || '').slice(0, 30) })); } catch (e) { R('names', id, 'ERR', e.message); }
  }
  // 3. switching mid-session by the button: es -> ar -> en, on the Bible app at 390
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 100)));
  await p.addInitScript(() => { try { localStorage.setItem('htg.bible.tour', JSON.stringify({ done: 1, at: Date.now() })); } catch (e) {} });
  await p.goto(BASE + '/bible/?x=' + Date.now(), { waitUntil: 'load' }); await p.waitForTimeout(8000);
  await p.evaluate(() => (location.hash = location.hash.replace(/\/[A-Z0-9]{3}\/\d+.*$/, '/ROM/8'))); await p.waitForTimeout(3000);
  // highlight a verse in English first
  await p.click('#bxRead [data-vn="28"]').catch(() => {}); await p.waitForTimeout(800); await p.evaluate(() => { const d = document.querySelector('#bxSel [data-hl]'); if (d) d.click(); });
  const st = async (tag) => { const d = await p.evaluate(() => ({ hash: location.hash, pass: (document.querySelector('#bxPass') || {}).textContent, ver: (document.querySelector('#bxVer') || {}).textContent, n: document.querySelectorAll('#bxRead [data-v]').length, hl: !!document.querySelector('#bxRead [data-v="28"][class*="hl-"]'), cls: document.documentElement.className.match(/translated-\w+/) + '', dir: document.documentElement.dir, btns: document.querySelectorAll('.htg-lang-btn').length, now: (document.querySelector('.htg-lang-btn') || { getAttribute: () => '' }).getAttribute('data-lang-now'), dupBars: document.querySelectorAll('#bx').length, fonts: document.querySelectorAll('#bxPass font, .vn font').length, sw: document.documentElement.scrollWidth })); R('switch', tag, JSON.stringify(d)); };
  await st('en');
  for (const code of ['es', 'ar', 'en']) {
    const btn = await p.evaluateHandle(() => [...document.querySelectorAll('.htg-lang-btn')].find((e) => e.getBoundingClientRect().width > 0)); 
    try { await btn.asElement().click(); await p.waitForTimeout(800); await Promise.all([p.waitForNavigation({ timeout: 20000 }).catch(() => {}), p.click('.htg-lang-dlg [data-lang="' + code + '"]')]); } catch (e) { R('switch', code, 'ERR', e.message.slice(0, 100)); }
    await p.waitForTimeout(12000);
    await st(code);
    await p.screenshot({ path: 'shots/switch-' + code + '.jpg', type: 'jpeg', quality: 45 });
  }
  R('switch errors', JSON.stringify(errs.slice(0, 5)));
  await b.close();
})();
