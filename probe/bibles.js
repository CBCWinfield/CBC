// Live check: heartturn-site 775f95498 (the whole API.Bible catalogue and its audio Bibles; Bible app sw v3-235).
// Calls the accounts server's new routes and clicks through the Bible app's version list. Prints "R " lines.
const { chromium } = require('playwright');
const A = 'https://heartturn-accounts.onrender.com';
const B = 'https://www.heartturnglobal.org';
const R = (...a) => console.log('R ' + a.join(' '));
const H = { Origin: B };
const j = async (u) => {
  const r = await fetch(A + u, { headers: H });
  let b = null;
  try {
    b = await r.json();
  } catch (e) {
    /* not JSON */
  }
  return { s: r.status, b };
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  // 1. the server: the new route answers (the deploy may still be finishing; the first call reads API.Bible)
  let cat = null;
  for (let i = 0; i < 30; i++) {
    const r = await j('/bible/licensed?all=1&langs=1').catch((e) => ({ s: 0, b: { error: e.message } }));
    R('try', i, 'status', r.s, r.b && (r.b.error || ''));
    if (r.s === 200 && r.b && r.b.count && r.b.keyBibles) {
      cat = r.b;
      break;
    }
    await wait(30e3);
  }
  if (!cat) return R('CATALOGUE FAIL');
  R(
    'CATALOGUE versions=' + cat.count,
    'languages=' + cat.languageCount,
    'audioBibles=' + cat.audioCount,
    'audioLanguages=' + cat.audioLanguageCount,
    'at=' + cat.at,
    'keyBibles=' + cat.keyBibles,
    'keyAudioBibles=' + cat.keyAudioBibles
  );
  const full = await j('/bible/licensed?all=1');
  R('FULL status', full.s, 'versions', full.b && full.b.versions && full.b.versions.length, 'bytes', JSON.stringify(full.b || {}).length);
  const vs = (full.b && full.b.versions) || [];
  R('FIRST', vs.slice(0, 6).map((x) => x.id + '/' + x.short + '/' + x.language + (x.audio ? '/audio' : '')).join(' '));
  R('WITH AUDIO (text+audio)', vs.filter((x) => x.audio).length);
  const block = vs.filter((x) =>
    /new world|watch ?tower|jehovah|joseph smith|mormon|latter|apocryph|deuterocanon/i.test(
      [x.name, x.englishName, x.short, x.copyright].join(' ')
    )
  );
  R('BLOCKLIST hits in list (should be 0)', block.length, block.slice(0, 5).map((x) => x.id + ' ' + x.name).join(' | '));
  const au = await j('/bible/licensed/audio-bibles');
  R('AUDIO status', au.s, 'count', au.b && au.b.count, 'languages', au.b && au.b.languageCount);
  R('AUDIO LANGS', ((au.b && au.b.languages) || []).map((l) => l.langName + ':' + l.bibles.length).join(', ').slice(0, 1500));
  // one chapter of audio from a version with audio (Spanish if there is one)
  const pick = vs.find((x) => x.audio && x.language === 'spa') || vs.find((x) => x.audio && x.id !== 'ESV');
  if (pick) {
    const c = await j('/bible/licensed/' + encodeURIComponent(pick.id) + '/audio/JHN/3');
    R(
      'AUDIO CHAPTER',
      pick.id,
      pick.short,
      pick.language,
      'status',
      c.s,
      c.b && c.b.url ? 'url host ' + new URL(c.b.url).host : 'no url ' + JSON.stringify(c.b).slice(0, 200),
      'verse times',
      c.b && c.b.timings ? c.b.timings.verses.length : 0
    );
    const t = await j('/bible/licensed/' + encodeURIComponent(pick.id) + '/JHN/3');
    R('TEXT CHAPTER', pick.id, 'status', t.s, t.b && t.b.chapter ? t.b.chapter.content.filter((x) => x.type === 'verse').length + ' verses' : JSON.stringify(t.b).slice(0, 200));
  } else R('AUDIO CHAPTER none with audio');
  // the kids films' upload route is deployed: without a token it says 401, not 404
  const fu = await fetch(A + '/ci/kids-films/upload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  R('KIDS FILMS UPLOAD ROUTE status (401 = live)', fu.status);

  // 2. the static site: the new Bible app
  for (let i = 0; i < 12; i++) {
    const sw = await (await fetch(B + '/bible/sw.js?n=' + Date.now())).text();
    const v = (sw.match(/v3-\d+/) || [''])[0];
    const idx = await (await fetch(B + '/bible/?n=' + Date.now())).text();
    const src = (idx.match(/\/bible\/app\.js\?v=[0-9a-f]+/) || [''])[0];
    const app = src ? await (await fetch(B + src)).text() : '';
    const has = /licensed\?all=1&brief=1/.test(app);
    R('SITE try', i, 'sw', v, 'app', src, 'catalogue code', has);
    if (v === 'v3-236' && has) break;
    await wait(60e3);
  }

  // 3. a real click: the version list, a catalogue Bible, Listen
  const browser = await chromium.launch();
  for (const [w, h] of [
    [1280, 900],
    [390, 844],
  ]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await c.addInitScript(() => localStorage.setItem('htg.setupSeen', '1'));
    const p = await c.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(B + '/bible/#/KJV/JHN/3', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('#bxRead [data-v="1"]', { timeout: 30000 });
    await p.click('[data-open="versions"]');
    await p.waitForSelector('#bxVL [data-ver^="ab-"]', { timeout: 60000 }).catch(() => {});
    const n = await p.$$eval('#bxVL [data-ver^="ab-"]', (b) => b.length);
    const credit = await p.evaluate(() => (document.querySelector('#bxVL .bx-credit') || {}).textContent || '');
    R(w + 'px LIST catalogue buttons', n, '| credit:', credit.slice(-160));
    await p.fill('#bxVQ', 'Spanish');
    await p.waitForTimeout(500);
    const btn = (await p.$('#bxVL [data-ver^="ab-"]:has(small:text("Audio Bible"))')) || (await p.$('#bxVL [data-ver^="ab-"]'));
    if (!btn) {
      R(w + 'px CLICK no Spanish catalogue button');
      await c.close();
      continue;
    }
    const id = await btn.getAttribute('data-ver');
    await btn.click();
    await p
      .waitForFunction(() => document.querySelectorAll('#bxRead [data-v]').length > 5, null, { timeout: 30000 })
      .catch(() => {});
    await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({
      bar: document.querySelector('#bxVer').textContent,
      v16: ((document.querySelector('#bxRead [data-v="16"]') || {}).textContent || '').slice(0, 120),
      wide: document.documentElement.scrollWidth - innerWidth,
    }));
    R(w + 'px READ', id, JSON.stringify(r));
    await p.click('[data-listen]').catch((e) => R('listen click', e.message));
    await p.waitForTimeout(6000);
    const l = await p.evaluate(() => ({
      src: window.HTG_PLAYER && window.HTG_PLAYER.src ? new URL(window.HTG_PLAYER.src).host : '',
      sheet: document.querySelector('#bxSheet') && !document.querySelector('#bxSheet').hidden ? document.querySelector('#bxSheetH').textContent : '',
      toast: (document.querySelector('#bxToast') || {}).textContent || '',
    }));
    R(w + 'px LISTEN', JSON.stringify(l), 'errors', errs.length, errs.slice(0, 3).join(' | '));
    await p.screenshot({ path: 'shots/bible-' + w + '.png' });
    await c.close();
  }
  // a version with a publisher's recording: Listen plays it (never a computer voice)
  if (pick) {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await c.addInitScript((id) => {
      localStorage.setItem('htg.setupSeen', '1');
      localStorage.setItem('htg.bible.state', JSON.stringify({ tr: id, b: 'JHN', c: 3, view: 'bible' }));
    }, pick.id);
    const p = await c.newPage();
    await p.addInitScript(() => {
      window.__spoke = 0;
      if (window.speechSynthesis) speechSynthesis.speak = () => window.__spoke++;
    });
    await p.goto(B + '/bible/#bible', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.querySelectorAll('#bxRead [data-v]').length > 5, null, { timeout: 60000 }).catch(() => {});
    const bar = await p.evaluate(() => document.querySelector('#bxVer').textContent);
    await p.click('[data-listen]').catch((e) => R('listen click', e.message));
    await p.waitForFunction(() => window.HTG_PLAYER && window.HTG_PLAYER.src, null, { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(4000);
    const l = await p.evaluate(() => ({
      src: window.HTG_PLAYER && window.HTG_PLAYER.src ? new URL(window.HTG_PLAYER.src).host : '',
      t: window.HTG_PLAYER ? window.HTG_PLAYER.currentTime : -1,
      err: window.HTG_PLAYER && window.HTG_PLAYER.error ? window.HTG_PLAYER.error.code : 0,
      spoke: window.__spoke,
      bar: (document.querySelector('#bxPlay') || {}).textContent || '',
      ver: document.querySelector('#bxVer').textContent,
      sheet: document.querySelector('#bxSheet') && !document.querySelector('#bxSheet').hidden ? document.querySelector('#bxSheetH').textContent : '',
    }));
    R('390px AUDIO BIBLE LISTEN', pick.id, 'bar', bar, JSON.stringify(l).slice(0, 300));
    await p.screenshot({ path: 'shots/listen-390.png' });
    await c.close();
  }
  await browser.close();
  R('DONE');
})().catch((e) => {
  R('CRASH', e.stack);
  process.exit(1);
});
