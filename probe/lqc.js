const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const L = process.env.LANG_CODE;
const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 HTGApp/1.0';
const log = (...a) => console.log('R ' + L + ' ' + a.join(' '));
const T = (fn, ms = 20000) => Promise.race([fn(), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), ms))]);
(async () => {
  const br = await chromium.launch();
  async function ctx(w, ua, cookie = true) {
    const c = await br.newContext({ viewport: { width: w, height: 820 }, userAgent: ua, isMobile: w < 500, hasTouch: w < 500 });
    if (cookie) await c.addCookies([{ name: 'googtrans', value: '/en/' + L, domain: '.heartturnglobal.org', path: '/' }]);
    return c;
  }
  async function pg(c) {
    const p = await c.newPage(); p.errs = [];
    p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text().slice(0, 140)); });
    p.on('pageerror', e => p.errs.push('pageerror ' + String(e).slice(0, 160)));
    p.on('dialog', d => { p.errs.push('DIALOG ' + d.type() + ' ' + d.message().slice(0, 80)); d.dismiss(); });
    return p;
  }
  async function tr(p) { await p.waitForFunction(() => /translated/.test(document.documentElement.className), null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(1500);
    return p.evaluate(() => document.documentElement.className.match(/translated-\w+/) + ' lang=' + document.documentElement.lang + ' ovf=' + (document.documentElement.scrollWidth - innerWidth)); }
  // overlaps among fixed/sticky bars and header children
  const layout = () => {
    const out = [];
    const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const bars = [...document.querySelectorAll('.site-head, .htg-app-top, .htg-tabs, #bxNav, .bx-bar-in, header')].filter(vis);
    for (const b of bars) {
      const br = b.getBoundingClientRect();
      if (br.right > innerWidth + 1 || br.left < -1) out.push('BAR-OUT ' + (b.id || b.className).toString().slice(0, 30) + ' ' + Math.round(br.left) + '..' + Math.round(br.right));
      const kids = [...b.querySelectorAll('a, button, .logo, input')].filter(vis).filter(k => !k.closest('nav[hidden], [hidden], dialog'));
      for (const k of kids) { const r = k.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1) out.push('OUT ' + (k.getAttribute('aria-label') || k.textContent).trim().slice(0, 20) + ' ' + Math.round(r.left) + '..' + Math.round(r.right)); }
      for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
        if (kids[i].contains(kids[j]) || kids[j].contains(kids[i])) continue;
        const a = kids[i].getBoundingClientRect(), c = kids[j].getBoundingClientRect();
        const ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
        if (ox > 3 && oy > 3) out.push('OVERLAP ' + (kids[i].getAttribute('aria-label') || kids[i].textContent).trim().slice(0, 18) + ' / ' + (kids[j].getAttribute('aria-label') || kids[j].textContent).trim().slice(0, 18));
      }
    }
    return out.slice(0, 8);
  };
  async function step(tag, p, fn) {
    try { const r = await T(fn, 45000); log(tag, 'OK', r || ''); } catch (e) { log(tag, 'FAIL', String(e).slice(0, 200)); }
  }
  const modes = [['w1280', 1280, undefined], ['w390', 390, PHONE], ['app390', 390, APP]];
  // language button
  for (const [m, w, ua] of [modes[0], modes[1]]) {
    const c = await ctx(w, ua, false); const p = await pg(c);
    await step(m + ' langbutton', p, async () => {
      await p.goto(B + '/?x=' + Date.now(), { waitUntil: 'load' });
      if (w < 500) { const mb = p.locator('.menu-btn'); if (await mb.isVisible()) await mb.click(); }
      const b = p.locator('.htg-lang-btn:visible').first(); await b.click();
      await p.locator('#htgLangDlg [data-lang="' + L + '"]').click();
      await p.waitForLoadState('load'); await p.waitForTimeout(1000);
      const ck = (await c.cookies()).filter(x => x.name === 'googtrans').map(x => x.domain + '=' + x.value).join(',');
      return 'cookie ' + ck + ' ' + await tr(p) + ' btn=' + await p.locator('.htg-lang-btn').first().getAttribute('data-lang-now');
    });
    log(m, 'langbutton errs', JSON.stringify(p.errs.slice(0, 5))); await c.close();
  }
  for (const [m, w, ua] of modes) {
    const c = await ctx(w, ua);
    // home + search + layout
    let p = await pg(c);
    await step(m + ' home', p, async () => { await p.goto(B + '/', { waitUntil: 'load' }); const t = await tr(p); return t + ' layout=' + JSON.stringify(await p.evaluate(layout)); });
    await p.screenshot({ path: `shots/${L}-${m}-home.png` }).catch(() => {});
    await step(m + ' search', p, async () => { const q = p.locator('#hnQ'); await q.scrollIntoViewIfNeeded(); await q.fill('grace'); await q.press('Enter'); await p.waitForURL(/bible/, { timeout: 15000 }); await p.waitForTimeout(4000); return p.url().replace(B, '') + ' results=' + await p.evaluate(() => document.querySelectorAll('[class*="hit"], [class*="result"], .sr li, mark').length); });
    log(m, 'home errs', JSON.stringify(p.errs.slice(0, 6))); await p.close();
    // interactive bible
    p = await pg(c);
    await step(m + ' ib-load', p, async () => { await p.goto(B + '/interactive-bible/', { waitUntil: 'load' }); await p.waitForSelector('#jmNext', { timeout: 15000 }); return await tr(p) + ' layout=' + JSON.stringify(await p.evaluate(layout)); });
    await step(m + ' ib-next-back', p, async () => {
      const pos = () => p.evaluate(() => (document.getElementById('jmPos') || {}).textContent + '|' + ((document.getElementById('jmTitle') || {}).textContent || '').slice(0, 25));
      const a = await pos(); await p.click('#jmNext'); await p.waitForTimeout(1200); const b = await pos(); await p.click('#jmBack'); await p.waitForTimeout(1200); const c2 = await pos();
      if (a === b) throw new Error('next did not move: ' + a); return [a, b, c2].join(' -> ');
    });
    await step(m + ' ib-bible', p, async () => {
      const r = p.locator('[data-read]:visible').first(); await r.click();
      const f = await p.waitForSelector('iframe.hb-frame', { timeout: 15000 }); const src = await f.getAttribute('src');
      const fr = await f.contentFrame(); await fr.waitForSelector('#bxVer', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(4000);
      const v = await fr.evaluate(() => ['bxVer', 'bxSVer'].map(i => (document.getElementById(i) || {}).textContent).join('/') + ' htmlLang=' + document.documentElement.lang).catch(e => 'eval ' + e);
      const close = p.locator('[data-hb="close"]:visible').first(); if (await close.count()) await close.click();
      return 'src=' + src.replace(B, '') + ' ver=' + v;
    });
    await step(m + ' ib-3d', p, async () => {
      let b = p.locator('[data-3d="flip"]:visible').first();
      if (!(await b.count())) { const ms = p.locator('[aria-label="Map style"]:visible, .jm-base-btn:visible').first(); if (await ms.count()) await ms.click(); b = p.locator('[data-3d]:visible').first(); }
      await b.click(); await p.waitForTimeout(5000);
      const s = await p.evaluate(() => ({ d3: !!document.querySelector('[aria-label^="3D map"]:not([hidden])'), btn: [...document.querySelectorAll('[data-3d]')].map(x => x.textContent + ':' + x.getAttribute('aria-pressed')).join(',') }));
      const back = p.locator('[data-3d="flip"]:visible').first(); if (await back.count()) await back.click().catch(() => {});
      return JSON.stringify(s);
    });
    await step(m + ' ib-tours', p, async () => { await p.locator('[data-walks]:visible').first().click(); await p.waitForTimeout(2500); return await p.evaluate(() => { const d = [...document.querySelectorAll('dialog[open], [role="dialog"]:not([hidden]), .wk-panel, .walks')].filter(e => e.offsetWidth); return d.length + ' ' + (d[0] ? (d[0].className + ' ' + d[0].textContent.trim().slice(0, 60)) : ''); }); });
    await p.screenshot({ path: `shots/${L}-${m}-ib.png` }).catch(() => {});
    log(m, 'ib errs', JSON.stringify(p.errs.slice(0, 6))); await p.close();
    // academy
    p = await pg(c);
    await p.addInitScript(() => localStorage.setItem('htg.chat', JSON.stringify({ token: 'probe', name: 'Probe' })));
    await p.route(/heartturn-accounts|\/academy\//, async (r) => {
      const u = r.request().url();
      if (u.includes('/academy/start')) { const b = JSON.parse(r.request().postData() || '{}'); return r.fulfill({ json: { id: 'probe', items: [0, 1, 2, 3, 4], ends: null, bank: b.bank } }); }
      if (u.includes('/academy/submit')) return r.abort();
      if (u.includes('/academy/')) return r.fulfill({ json: { courses: {} } });
      return r.continue();
    });
    await step(m + ' academy-course', p, async () => { await p.goto(B + '/heartturnacademy/', { waitUntil: 'load' }); await tr(p); await p.locator('[data-course]:visible').first().click(); await p.waitForTimeout(2500); return p.url().split('#')[1] + ' h=' + await p.evaluate(() => (document.querySelector('main h1, h1') || {}).textContent.slice(0, 40)); });
    await step(m + ' academy-lesson', p, async () => { const s = p.locator('details.lesson-full summary').first(); await s.scrollIntoViewIfNeeded(); await s.click(); await p.waitForTimeout(800); return 'open=' + await p.evaluate(() => document.querySelector('details.lesson-full').open + ' len=' + document.querySelector('details.lesson-full .lesson-body').textContent.length); });
    await step(m + ' academy-practice', p, async () => {
      const s = p.locator('[data-run-start="practice"]'); await s.scrollIntoViewIfNeeded(); await s.click();
      await p.waitForSelector('input[data-run]', { timeout: 15000 }); await p.waitForTimeout(3000); // let Google rewrite
      const res = [];
      for (let i = 0; i < 3; i++) {
        const lab = p.locator('li:has(input[data-run]) >> nth=' + i).locator('label').nth(1);
        await lab.click(); await p.waitForTimeout(700);
        res.push(await p.evaluate(() => document.querySelectorAll('input[data-run]:checked').length));
      }
      // click on the translated text span itself
      const span = p.locator('li:has(input[data-run]) >> nth=3').locator('label span, label font').first(); await span.click(); await p.waitForTimeout(700);
      res.push(await p.evaluate(() => document.querySelectorAll('input[data-run]:checked').length));
      const close = p.locator('[data-run-close]').first();
      if (res.join() !== '1,2,3,4') throw new Error('checked counts ' + res.join());
      return 'checked ' + res.join();
    });
    await p.screenshot({ path: `shots/${L}-${m}-academy.png` }).catch(() => {});
    log(m, 'academy errs', JSON.stringify(p.errs.slice(0, 6))); await p.close();
    // kids
    p = await pg(c);
    await step(m + ' kids-welcome', p, async () => { await p.goto(B + '/kids/welcome/', { waitUntil: 'load' }); const t = await tr(p); await p.waitForTimeout(1500); return t + ' film=' + await p.evaluate(() => { const b = document.getElementById('filmPlay'); return b ? b.getAttribute('aria-pressed') : 'none'; }) + ' layout=' + JSON.stringify(await p.evaluate(layout)); });
    await step(m + ' kids-film', p, async () => {
      await p.goto(B + '/kids/', { waitUntil: 'load' }); await tr(p); await p.waitForSelector('#player [data-play]', { timeout: 20000 });
      const b = p.locator('#player [data-play]'); await b.scrollIntoViewIfNeeded();
      const before = await b.getAttribute('aria-pressed'); await b.click(); await p.waitForTimeout(3000);
      const after = await b.getAttribute('aria-pressed');
      return 'pressed ' + before + ' -> ' + after + ' label=' + await b.getAttribute('aria-label');
    });
    await step(m + ' kids-bible', p, async () => {
      const b = p.locator('[data-bible-open]:visible').first(); await b.scrollIntoViewIfNeeded(); await b.click();
      const f = await p.waitForSelector('iframe.hb-frame', { timeout: 15000 }); return 'src=' + (await f.getAttribute('src')).slice(0, 90);
    });
    log(m, 'kids errs', JSON.stringify(p.errs.slice(0, 6))); await p.close();
    p = await pg(c);
    await step(m + ' kids-quiz', p, async () => {
      await p.goto(B + '/kids/#activities/quiz', { waitUntil: 'load' }); await tr(p);
      await p.waitForSelector('#actStage', { timeout: 20000 });
      let t = p.locator('.qz-tile:visible').first();
      if (!(await t.count())) { const btns = await p.evaluate(() => [...document.querySelectorAll('#actStage button')].filter(b => b.offsetWidth).map(b => b.textContent.trim().slice(0, 20)).slice(0, 8)); const st = p.locator('#actStage [data-qteams]:visible, #actStage .btn-brand:visible').first(); if (await st.count()) await st.click(); await p.waitForTimeout(1000); t = p.locator('.qz-tile:visible').first(); if (!(await t.count())) throw new Error('no tiles; buttons ' + JSON.stringify(btns)); }
      await t.click(); await p.waitForTimeout(1200);
      const q = await p.evaluate(() => !!document.querySelector('[data-qshow]'));
      if (!q) throw new Error('question did not open');
      await p.click('[data-qshow]'); await p.waitForTimeout(500); await p.click('[data-qback]').catch(() => {});
      return 'question opened, tiles=' + await p.locator('.qz-tile').count();
    });
    await p.screenshot({ path: `shots/${L}-${m}-kidsquiz.png` }).catch(() => {});
    log(m, 'kidsquiz errs', JSON.stringify(p.errs.slice(0, 6))); await p.close();
    // give
    p = await pg(c);
    await p.route(/stripe|checkout|\/give\/(start|session)/, r => r.abort());
    await step(m + ' give', p, async () => {
      await p.goto(B + '/give/', { waitUntil: 'load' }); await tr(p);
      await p.click('[data-a="other"]'); await p.fill('#give-other', ''); await p.locator('[data-give-go]').first().click(); await p.waitForTimeout(800);
      const e1 = await p.evaluate(() => { const e = document.getElementById('give-other-err'); return e && !e.hidden && e.offsetWidth ? e.textContent.trim().slice(0, 50) : ''; });
      await p.fill('#give-other', '99999'); await p.locator('[data-give-go]').first().click(); await p.waitForTimeout(800);
      const e2 = await p.evaluate(() => { const e = document.getElementById('give-other-err'); return e && !e.hidden && e.offsetWidth ? e.textContent.trim().slice(0, 50) : ''; });
      if (!e1 || !e2) throw new Error('validation missing e1=' + e1 + ' e2=' + e2);
      return 'empty:"' + e1 + '" big:"' + e2 + '" layout=' + JSON.stringify(await p.evaluate(layout));
    });
    log(m, 'give errs', JSON.stringify(p.errs.slice(0, 6))); await p.close();
    // delete-account, discussion
    p = await pg(c);
    await step(m + ' delete-account', p, async () => { const r = await p.goto(B + '/delete-account/', { waitUntil: 'load' }); await p.waitForSelector('#dlaAcctH', { timeout: 15000 }); return r.status() + ' ' + await tr(p); });
    await step(m + ' discussion', p, async () => { await p.goto(B + '/study/', { waitUntil: 'load' }); await tr(p); const a = p.locator('a[href^="/study/"][href$="/"]:visible').filter({ hasNot: p.locator('[href="/study/"]') }).nth(2); const h = await a.getAttribute('href'); await a.click(); await p.waitForLoadState('load'); await p.waitForTimeout(2500); return h + ' -> ' + p.url().replace(B, '') + ' h1=' + await p.evaluate(() => ((document.querySelector('h1') || {}).textContent || '').slice(0, 40)) + ' paras=' + await p.locator('main p').count(); });
    log(m, 'misc errs', JSON.stringify(p.errs.slice(0, 6))); await p.close();
    await c.close();
  }
  await br.close();
})().catch(e => { console.log('R FATAL ' + e); process.exit(1); });
