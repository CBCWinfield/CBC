const { chromium } = require('playwright');
const LOCAL = require('fs').existsSync(__dirname + '/site');
const B = 'https://www.heartturnglobal.org';
const FS = require('fs');
let SERVED = 0;
const MINE = { '/bible/': ['bible/index.html', 'text/html'], '/bible/index.html': ['bible/index.html', 'text/html'], '/bible/app.js': ['bible/app.js', 'application/javascript'], '/kids/bible-api.js': ['kids/bible-api.js', 'application/javascript'] };
const VARS = { es: ['Romanos 8:28', '1 Juan 4:8'], ar: ['رومية 8:28', 'يوحنا 3:16'], 'zh-CN': ['约翰福音3:16', '罗马书 8:28', '约 3:16'], 'zh-TW': ['約翰福音3:16', '羅馬書 8:28'], ko: ['요한복음3:16', '로마서 8:28', '요 3:16'], ru: ['Иоанна 3:16', 'Римлянам 8:28', 'Ин 3:16'] };
const NAMES = { es: 'Juan 3:16', ar: 'يُوحَنّا 3:16', 'zh-CN': '约翰福音 3:16', 'zh-TW': '約翰福音 3:16', ko: '요한복음 3:16', ru: 'Евангелие от Иоанна 3:16' };
const WORDS = { es: 'amor', ar: 'محبة', 'zh-CN': '爱', 'zh-TW': '愛', ko: '사랑', ru: 'любовь' };
const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const cut = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n || 70);
const log = (...a) => console.log('R ' + (LOCAL ? '[built] ' : '[live] ') + a.join(' '));
async function ctxFor(br, lang) {
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, userAgent: PHONE, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await c.route(/clarity\.ms|googletagmanager/, (r) => r.abort());
  if (LOCAL) await c.route(/heartturnglobal\.org\/(bible\/|kids\/bible-api)/, (r) => { const u = new URL(r.request().url()); const f = MINE[u.pathname]; if (!f) return r.continue(); SERVED++; return r.fulfill({ status: 200, contentType: f[1], body: FS.readFileSync(__dirname + '/site/' + f[0]) }); });
  for (const d of ['.heartturnglobal.org', 'www.heartturnglobal.org'])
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
  const vis = await p.locator('#bxQ').isVisible().catch(() => false);
  if (!vis) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500); }
  const h0 = await p.evaluate(() => location.hash);
  try { await p.locator('#bxQ').fill(q, { timeout: 5000 }); } catch (e) { log(tag, 'bxQ not usable visible=' + vis + ' ' + cut(e.message, 120)); return; }
  await p.locator('#bxQ').press('Enter');
  let r;
  for (let i = 0; i < 25; i++) {
    await p.waitForTimeout(1500);
    r = await p.evaluate(() => {
      const sh = document.querySelector('#bxSheet'); const out = document.querySelector('#bxSR');
      return { hash: location.hash, sheet: !!(sh && !sh.hidden), items: out ? out.querySelectorAll('[data-goto]').length : -1,
        busy: !!(out && out.querySelector('.bx-prog')), txt: out ? out.textContent.replace(/\s+/g, ' ').slice(0, 80) : '' };
    });
    if (r.hash !== h0 || (!r.busy && r.items > 0)) break;
  }
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  log(tag, 'q=' + JSON.stringify(q) + ' from=' + h0 + ' -> ' + JSON.stringify(r));
}
(async () => {
  const br = await chromium.launch();
  for (const lang of ['es', 'ar', 'zh-CN', 'zh-TW', 'ko', 'ru']) {
    const p = await ctxFor(br, lang);
    await p.goto(B + '/bible/?x=' + Date.now(), { waitUntil: 'load' });
    await ready(p);
    log(lang, 'start', JSON.stringify(await state(p)), 'served-built=' + SERVED);
    // picker
    const vis = await p.evaluate(() => [...document.querySelectorAll('[data-open="books"]')].map((e) => { const r = e.getBoundingClientRect(); return e.className + '@' + Math.round(r.top) + 'x' + Math.round(r.width) + (e.offsetParent ? '' : '(hidden)'); }));
    log(lang, 'picker buttons', JSON.stringify(vis));
    const o1 = await clickVisible(p, '[data-open="books"]');
    await p.waitForSelector('[data-bk="ROM"]', { timeout: 8000 }).catch(() => {});
    await p.waitForSelector('#bxSheet [data-open="books"]', { timeout: 8000 }).catch(() => {});
    const o1b = await clickVisible(p, '#bxSheet [data-open="books"]');
    await p.waitForSelector('[data-bk="ROM"]', { timeout: 8000 }).catch(() => {});
    const o2 = o1b + ' ' + await clickVisible(p, '[data-bk="ROM"]');
    await p.waitForSelector('[data-goch="ROM.8"]', { timeout: 8000 }).catch(() => {});
    const o3 = await clickVisible(p, '[data-goch="ROM.8"]');
    await ready(p);
    log(lang, 'picker', o1, '|', o2, '|', o3, '->', JSON.stringify(await state(p)));
    await search(p, NAMES[lang], lang + ' local-ref');
    await search(p, 'John 3:16', lang + ' english-ref');
    for (const v of VARS[lang]) await search(p, v, lang + ' variant');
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
