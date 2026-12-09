// The site's pages in every language: they load translated, their controls still work, no page errors
const { chromium } = require(process.env.NODE_PATH + '/playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'https://www.heartturnglobal.org';
const ROUTE = process.env.ROUTE || '';
const LANGS = (process.env.LANGS || 'es,ar,zh-CN,zh-TW,ko,ru,hi,ja,he,fr,de,pt,sw,ht,tl,vi,uk').split(',');
const MODES = (process.env.MODES || '390').split(',');
const UA_APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 HTGApp/1.0';
const R = (...a) => console.log('R', ...a);
fs.mkdirSync('shots', { recursive: true });
async function run(b, lang, mode) {
  const w = mode.startsWith('1280') ? 1280 : 390;
  const ctx = await b.newContext({ viewport: { width: w, height: w > 500 ? 900 : 844 }, userAgent: mode.endsWith('app') ? UA_APP : undefined, hasTouch: w < 500, isMobile: w < 500 });
  await ctx.addCookies([{ name: 'googtrans', value: '/en/' + lang, domain: '.heartturnglobal.org', path: '/' }]);
  if (ROUTE) await ctx.route(BASE + '/**', async (rt) => { const u = new URL(rt.request().url()); try { const r = await fetch(ROUTE + u.pathname + u.search); await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) }); } catch (e) { await rt.abort(); } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push('PE ' + e.message.slice(0, 120)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|translate|gstatic|googleapis|ERR_|CORS/.test(m.text())) errs.push('CE ' + m.text().slice(0, 120)); });
  await p.addInitScript(() => { try { localStorage.setItem('htg.bible.tour', JSON.stringify({ done: 1, at: Date.now() })); } catch (e) {} });
  const tag = lang + ' ' + mode, res = {};
  const step = async (name, fn) => { const e0 = errs.length; try { const r = await fn(); res[name] = r.ok ? 'PASS' : 'FAIL'; R(tag, name, res[name], JSON.stringify(r.d || {}).slice(0, 320)); } catch (e) { res[name] = 'ERR'; R(tag, name, 'ERR', e.message.split('\n')[0].slice(0, 160)); } if (errs.length > e0) R(tag, name, 'errors', JSON.stringify([...new Set(errs.slice(e0))].slice(0, 3))); };
  const go = async (u, wait) => { await p.goto(BASE + u, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(wait || 8000); };
  const tr = () => p.evaluate(() => ({ cls: document.documentElement.className.match(/translated-\w+/) + '', sw: document.documentElement.scrollWidth, W: innerWidth }));
  const shot = (n) => p.screenshot({ path: `shots/site-${lang}-${mode}-${n}.jpg`, type: 'jpeg', quality: 40 }).catch(() => {});
  const click = async (sel) => { const ok = await p.evaluate((sel) => { const e = [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().width > 0); if (!e) return false; e.scrollIntoView({ block: 'center' }); return true; }, sel); if (!ok) throw new Error('no visible ' + sel); await p.locator(sel).filter({ visible: true }).first().click({ timeout: 6000 }); };

  await step('homeSearch', async () => {
    await go('/?x=' + Date.now()); const t = await tr();
    const sver = await p.evaluate(() => ((document.querySelector('[data-hn-sver]') || {}).innerText || ''));
    await p.fill('#hnQ', 'love'); await p.press('#hnQ', 'Enter'); await p.waitForTimeout(9000);
    const d = await p.evaluate(() => ({ url: location.pathname + location.hash.slice(0, 30), res: [...document.querySelectorAll('.bx-res')].reduce((n, e) => n + e.children.length, 0) }));
    await shot('homesearch');
    return { ok: d.res > 0 && t.cls !== 'null' && t.sw <= t.W + 1, d: { ...t, ...d, sverLen: sver.length, sverKJV: /King James|KJV/.test(sver) } };
  });
  await step('journeys', async () => {
    await go('/interactive-bible/?x=' + Date.now(), 10000); const t = await tr();
    const pos = () => p.evaluate(() => (document.querySelector('#jmPos') || {}).innerText || '');
    const a = await pos(); await click('#jmNext'); await p.waitForTimeout(2500); const b1 = await pos(); await click('#jmBack'); await p.waitForTimeout(2500); const c = await pos();
    const d = { ...t, a, b1, c, persons: await p.evaluate(() => document.querySelectorAll('#jmPerson option').length), base: await p.evaluate(() => [...document.querySelectorAll('[data-base]')].map((x) => x.getAttribute('data-base') + (x.hidden ? '-h' : '')).join(',')), walks: await p.evaluate(() => !!document.querySelector('[data-walks]')) };
    // the stop's verse in the Bible panel
    const bo = await p.evaluate(() => { const e = [...document.querySelectorAll('#jmCard [data-bible-open], #jmCard a[href*="/bible/"], #jmCard [data-ref]')].find((x) => x.getBoundingClientRect().width > 0); if (!e) return ''; e.click(); return e.outerHTML.slice(0, 80); });
    await p.waitForTimeout(7000);
    d.bibleOpen = bo; d.frame = await p.evaluate(() => { const f = document.querySelector('iframe[src*="/bible/"]'); return f ? f.src.replace(/^https?:\/\/[^/]+/, '').slice(0, 60) + ' vis=' + (f.getBoundingClientRect().width > 0) : ''; });
    const fr = p.frames().find((f) => /\/bible\//.test(f.url()));
    if (fr) d.frameBible = await fr.evaluate(() => ({ hash: location.hash.slice(0, 30), n: document.querySelectorAll('#bxRead [data-v]').length, cls: document.documentElement.className.match(/translated-\w+/) + '' })).catch((e) => e.message.slice(0, 40));
    await shot('journeys');
    // 3D / Google view and tours
    const g = await p.evaluate(() => { const x = document.querySelector('[data-base="google"]'); return x && !x.hidden; });
    if (g) { await click('[data-base="google"]'); await p.waitForTimeout(3000); d.g3d = await p.evaluate(() => document.querySelector('[data-base="google"]').getAttribute('aria-pressed')); }
    if (d.walks) { const wk = await p.evaluate(() => { const x = document.querySelector('[data-walks]'); const b = x && (x.querySelector('button,a') || x); if (b && b.getBoundingClientRect().width) { b.click(); return b.outerHTML.slice(0, 60); } return ''; }); await p.waitForTimeout(2500); d.walk = wk; }
    return { ok: a && b1 && a !== b1 && c === a && t.cls !== 'null', d };
  });
  await step('academy', async () => {
    await go('/heartturnacademy/#catalog?x', 9000); const t = await tr();
    const courses = await p.evaluate(() => [...document.querySelectorAll('#app a[href^="#"]')].map((a) => a.getAttribute('href')).filter((h) => h.length > 4 && !/catalog|home|programs|record|about|together/.test(h)));
    const d = { ...t, courses: courses.length };
    if (courses[0]) { await p.evaluate((h) => (location.hash = h), courses[0]); await p.waitForTimeout(4000); }
    d.lessonLinks = await p.evaluate(() => document.querySelectorAll('#app a[href*="lessons"], #app [data-lesson], #app details').length);
    const pr = await p.$('[data-run-start="practice"]'); d.practice = !!pr;
    if (pr) { await pr.scrollIntoViewIfNeeded(); await pr.click(); await p.waitForTimeout(4000); const r = await p.$$('input[type=radio][data-run]'); d.radios = r.length; if (r.length) { await r[1].click({ force: true }); await p.waitForTimeout(800); d.checked = await p.evaluate(() => document.querySelectorAll('input[type=radio][data-run]:checked').length); } }
    await shot('academy');
    return { ok: d.courses > 0 && (!d.practice || d.checked === 1), d };
  });
  await step('kidsWelcome', async () => {
    await go('/kids/welcome/?x=' + Date.now(), 8000); const t = await tr();
    const d = { ...t };
    const fp = await p.$('#filmPlay'); d.film = !!fp;
    if (fp) { await fp.scrollIntoViewIfNeeded(); await fp.click().catch((e) => (d.fpErr = e.message.slice(0, 60))); await p.waitForTimeout(4000); d.playing = await p.evaluate(() => [...document.querySelectorAll('video')].some((v) => !v.paused && v.currentTime > 0)); }
    const bb = await p.evaluate(() => { const b = [...document.querySelectorAll('[data-bible-open], .hb-btn, .hb-fab, button[aria-label*="Bible"]')].find((x) => x.getBoundingClientRect().width > 0); if (!b) return ''; b.click(); return b.className + '|' + (b.getAttribute('aria-label') || ''); });
    await p.waitForTimeout(9000); d.bibleBtn = bb;
    d.frame = await p.evaluate(() => { const f = document.querySelector('iframe[src*="/bible/"]'); return f ? f.src.replace(/^https?:\/\/[^/]+/, '').slice(0, 70) + ' vis=' + (f.getBoundingClientRect().width > 0) : ''; });
    const fr = p.frames().find((f) => /\/bible\//.test(f.url()));
    if (fr) d.fb = await fr.evaluate(() => ({ hash: location.hash.slice(0, 30), n: document.querySelectorAll('#bxRead [data-v]').length, cls: document.documentElement.className.match(/translated-\w+/) + '' })).catch((e) => e.message.slice(0, 40));
    await shot('kidswelcome');
    return { ok: t.cls !== 'null' && (!d.film || d.playing) && d.fb && d.fb.n > 0, d };
  });
  await step('kidsLessonQuiz', async () => {
    await go('/kids/#lesson/a-bride-for-isaac', 9000); const t = await tr(); const d = { ...t };
    d.lesson = await p.evaluate(() => ({ len: document.body.innerText.length, video: document.querySelectorAll('video').length, play: [...document.querySelectorAll('button')].filter((b) => /play|watch/i.test((b.getAttribute('aria-label') || '') + b.className)).length }));
    await shot('kidslesson');
    await go('/kids/#quiz', 7000);
    const tile = await p.$('[data-qz]'); d.tiles = (await p.$$('[data-qz]')).length;
    if (tile) { await tile.click(); await p.waitForTimeout(1200); const sh = await p.$('[data-qshow]'); if (sh) { await sh.click(); await p.waitForTimeout(800); } const aw = await p.$('[data-qaward]:not([data-qaward="-1"])'); if (aw) { await aw.click(); await p.waitForTimeout(800); d.awarded = true; } d.score = await p.evaluate(() => (document.body.innerText.match(/\d+\s*(pts|points)/i) || [''])[0]); }
    await shot('kidsquiz');
    return { ok: t.cls !== 'null' && d.tiles > 0 && d.awarded, d };
  });
  await step('give', async () => {
    await go('/give/?x=' + Date.now(), 8000); const t = await tr(); const d = { ...t };
    d.form = await p.evaluate(() => !!document.querySelector('#give-other'));
    d.c3 = await p.evaluate(() => /501\s*\(?c\)?\s*\(?3\)?/i.test(document.body.innerText));
    // submit with a bad amount: the error shows, no payment page opens
    await p.fill('#give-other', '0').catch(() => {});
    const sub = await p.evaluate(() => { const f = document.querySelector('#give-other').closest('form'); const b = f && [...f.querySelectorAll('button[type=submit], button:not([type])')].find((x) => x.getBoundingClientRect().width > 0); if (!b) return ''; b.click(); return b.className; });
    await p.waitForTimeout(2000);
    d.sub = sub; d.url = p.url().replace(BASE, '').slice(0, 40);
    d.err = await p.evaluate(() => { const e = document.querySelector('#give-other-err'); return e ? (e.innerText || '').length + ' vis=' + !!e.offsetParent : 'none'; });
    await shot('give');
    return { ok: d.form && d.c3 && /vis=true/.test(d.err) && /\/give/.test(d.url), d };
  });
  await step('discussion', async () => {
    await go('/go/discussion/?x=' + Date.now(), 8000); const t = await tr(); const d = { ...t, len: await p.evaluate(() => document.body.innerText.length) };
    await go('/study/?x=' + Date.now(), 8000); const t2 = await tr(); d.study = t2.cls;
    const link = await p.evaluate(() => { const a = [...document.querySelectorAll('main a[href^="/study/"]')].find((x) => x.getAttribute('href').length > 8 && x.getBoundingClientRect().width > 0); return a ? a.getAttribute('href') : ''; });
    d.topic = link;
    if (link) { await go(link, 8000); d.topicLen = await p.evaluate(() => document.querySelector('main') ? document.querySelector('main').innerText.length : 0); d.topicCls = (await tr()).cls; }
    await shot('study');
    return { ok: t.cls !== 'null' && t2.cls !== 'null' && d.topicLen > 500 && t2.sw <= t2.W + 1, d };
  });
  R(tag, 'SUMMARY', JSON.stringify(res), 'errors:', errs.length, JSON.stringify([...new Set(errs)].slice(0, 4)));
  await ctx.close();
}
(async () => {
  const b = await chromium.launch();
  const jobs = []; for (const m of MODES) for (const l of LANGS) jobs.push([l, m]);
  let i = 0;
  await Promise.all(Array.from({ length: +(process.env.PAR || 4) }, async () => { while (i < jobs.length) { const [l, m] = jobs[i++]; try { await run(b, l, m); } catch (e) { R(l, m, 'CRASH', e.message.slice(0, 120)); } } }));
  await b.close();
})();
