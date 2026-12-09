const { chromium } = require('playwright');
const LOCAL = require('fs').existsSync(__dirname + '/site');
const B = LOCAL ? 'http://localhost:8080' : 'https://www.heartturnglobal.org';
const DOM = LOCAL ? 'localhost' : '.heartturnglobal.org';
const NAMES = { es: 'Juan 3:16', ar: 'يوحنا 3:16', 'zh-CN': '约翰福音 3:16', 'zh-TW': '約翰福音 3:16', ko: '요한복음 3:16', ru: 'От Иоанна 3:16' };
const WORDS = { es: 'amor', ar: 'محبة', 'zh-CN': '爱', 'zh-TW': '愛', ko: '사랑', ru: 'любовь' };
const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const cut = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n || 70);
const log = (...a) => console.log('R ' + (LOCAL ? '[built] ' : '[live] ') + a.join(' '));
async function ctxFor(br, lang) {
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, userAgent: PHONE, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await c.route(/clarity\.ms|googletagmanager/, (r) => r.abort());
  if (LOCAL) await c.route(/onrender\.com/, (r) => r.abort());
  for (const d of LOCAL ? ['localhost'] : ['.heartturnglobal.org', 'www.heartturnglobal.org'])
    await c.addCookies([{ name: 'googtrans', value: '/en/' + lang, domain: d, path: '/' }]);
  await c.addInitScript(() => { try { localStorage.setItem('htg.setupSeen', '1'); localStorage.setItem('htg.tourSeen', '1'); } catch (e) {} });
  const p = await c.newPage(); p.errs = [];
  p.on('pageerror', (e) => p.errs.push(cut(e.message, 140)));
  return p;
}
async function ready(p) {
  await p.waitForSelector('#bxRead [data-v]', { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(2500);
}
async function state(p) {
  return p.evaluate(() => ({
    hash: location.hash, pass: (document.querySelector('#bxPass') || {}).textContent, ver: (document.querySelector('#bxMiniV') || {}).textContent,
    lang: window.HTGBible && HTGBible.langCode ? HTGBible.langCode() : '?', jhn: window.HTGBible && HTGBible.localName ? HTGBible.localName('JHN') : '?',
    rom: window.HTGBible && HTGBible.localName ? HTGBible.localName('ROM') : '?',
  }));
}
async function clickVisible(p, sel) {
  const els = p.locator(sel); const n = await els.count(); const info = [];
  for (let i = 0; i < n; i++) { const e = els.nth(i); const v = await e.isVisible(); info.push(v); if (v) { try { await e.click({ timeout: 5000 }); return 'clicked#' + i + '/' + n; } catch (x) { return 'click-failed#' + i + '/' + n + ' ' + cut(x.message, 160); } } }
  return 'none-visible ' + JSON.stringify(info);
}
async function search(p, q, tag) {
  const o = await clickVisible(p, '[data-findopen]');
  await p.waitForSelector('#bxSQ', { timeout: 8000 }).catch(() => {});
  const has = await p.locator('#bxSQ').count();
  if (!has) { log(tag, 'search box not found; open=' + o); return; }
  await p.fill('#bxSQ', q);
  const h0 = await p.evaluate(() => location.hash);
  await p.press('#bxSQ', 'Enter');
  let r;
  for (let i = 0; i < 40; i++) {
    await p.waitForTimeout(1500);
    r = await p.evaluate(() => {
      const sh = document.querySelector('#bxSheet'); const out = document.querySelector('#bxSR');
      return { hash: location.hash, sheetOpen: !!(sh && !sh.hidden), items: out ? out.querySelectorAll('[data-goto],[data-v],li,.bx-hit').length : -1,
        busy: !!(out && out.querySelector('.bx-prog')), txt: out ? out.textContent.replace(/\s+/g, ' ').slice(0, 90) : '' };
    });
    if (!r.sheetOpen || (!r.busy && r.items > 0)) break;
  }
  log(tag, 'q=' + JSON.stringify(q) + ' open=' + o + ' from=' + h0 + ' ' + JSON.stringify(r));
}
(async () => {
  const br = await chromium.launch();
  for (const lang of ['es', 'ar', 'zh-CN', 'zh-TW', 'ko', 'ru']) {
    const p = await ctxFor(br, lang);
    await p.goto(B + '/bible/?x=' + Date.now(), { waitUntil: 'load' });
    await ready(p);
    log(lang, 'start', JSON.stringify(await state(p)));
    // picker
    const vis = await p.evaluate(() => [...document.querySelectorAll('[data-open="books"]')].map((e) => { const r = e.getBoundingClientRect(); return e.className + '@' + Math.round(r.top) + 'x' + Math.round(r.width) + (e.offsetParent ? '' : '(hidden)'); }));
    log(lang, 'picker buttons', JSON.stringify(vis));
    const o1 = await clickVisible(p, '[data-open="books"]');
    await p.waitForSelector('[data-bk="ROM"]', { timeout: 8000 }).catch(() => {});
    const o2 = await clickVisible(p, '[data-bk="ROM"]');
    await p.waitForSelector('[data-goch="ROM.8"]', { timeout: 8000 }).catch(() => {});
    const o3 = await clickVisible(p, '[data-goch="ROM.8"]');
    await ready(p);
    log(lang, 'picker', o1, '|', o2, '|', o3, '->', JSON.stringify(await state(p)));
    await search(p, NAMES[lang], lang + ' local-ref');
    await search(p, 'John 3:16', lang + ' english-ref');
    await search(p, WORDS[lang], lang + ' word');
    log(lang, 'errors', JSON.stringify(p.errs.slice(0, 5)));
    await p.context().close();
  }
  // es -> ar -> en mid-session with the site's own language chooser
  const p = await ctxFor(br, 'es');
  await p.goto(B + '/bible/#/KJV/JHN/3', { waitUntil: 'load' }); await ready(p);
  log('switch es', JSON.stringify(await state(p)));
  for (const l of ['ar', 'en']) {
    await Promise.all([p.waitForNavigation({ timeout: 20000 }).catch(() => {}), p.evaluate((l) => HTGLang.set(l), l)]);
    await ready(p);
    log('switch ->' + l, JSON.stringify(await state(p)), 'cookie=' + (await p.evaluate(() => document.cookie.match(/googtrans=[^;]*/g))));
    await search(p, l === 'ar' ? NAMES.ar : 'Romans 8:28', 'switch ' + l + ' ref');
  }
  log('switch errors', JSON.stringify(p.errs.slice(0, 5)));
  await br.close();
})().catch((e) => { console.log('R FATAL ' + e); process.exit(1); });
