// Live check of "Play from here" (heartturnglobal.org/bible): on the website (real recording in the page's <audio>)
// and in the app (the app's real bridge.js on the live page, with a stand-in app player that records play/seek/adopt).
'use strict';
const fs = require('fs');
const { chromium } = require('playwright');
const SITE = 'https://www.heartturnglobal.org';
let failed = 0;
const R = (ok, what) => {
  console.log('R ' + (ok ? 'ok   ' : 'FAIL ') + what);
  if (!ok) failed++;
};
const wordIn = (p, n) =>
  p.evaluate((n) => {
    const v = document.querySelector('#bxRead .bx-text [data-v="' + n + '"]') || document.querySelector('#bxRead [data-v="' + n + '"]');
    if (!v) return null;
    window.scrollTo({ top: window.scrollY + v.getBoundingClientRect().top - 220, behavior: 'instant' });
    const tw = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
    let t;
    while ((t = tw.nextNode())) {
      if (t.parentNode.closest('.vn, sup, .fn, .bx-vn')) continue;
      const m = /[A-Za-z]{3,}/.exec(t.data);
      if (!m) continue;
      const r = document.createRange();
      r.setStart(t, m.index);
      r.setEnd(t, m.index + m[0].length);
      const b = r.getBoundingClientRect();
      if (!b.width) continue;
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: m[0] };
    }
    return null;
  }, n);
const near = (a, b) => typeof a === 'number' && Math.abs(a - b) < 0.6;

(async () => {
  const browser = await chromium.launch();
  // the verse times of Anthony's John 1 (the same file the page reads)
  let timing = null;
  {
    const c = await browser.newContext();
    const p = await c.newPage();
    const tm = [];
    p.on('response', (r) => {
      if (/\/JHN\/1\.json(\?|$)/.test(r.url()) && /kjv\/anthony/.test(r.url())) tm.push(r);
    });
    await p.goto(SITE + '/bible/#/KJV/JHN/1');
    await p.waitForSelector('#bxRead [data-v="3"]', { timeout: 30000 });
    // ask Listen once, so the page fetches the times
    await p.click('.bx-tools [data-listen]').catch(() => {});
    for (let i = 0; i < 80 && !tm.length; i++) await p.waitForTimeout(100);
    if (tm.length) timing = await tm[0].json().catch(() => null);
    await c.close();
  }
  const startOf = (v) => ((timing && timing.verses.find((x) => x.v === v)) || {}).start;
  R(!!timing && startOf(7) > 0, 'John 1 verse times from the live site (verse 7 at ' + startOf(7) + ' s)');

  // ---------- the website, 1280 and 390 ----------
  for (const [w, h, touch] of [
    [1280, 900, false],
    [390, 844, true],
  ]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
    const p = await c.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(SITE + '/bible/?n=' + Date.now() + '#/KJV/JHN/1');
    await p.waitForSelector('#bxRead [data-v="7"]', { timeout: 30000 });
    await p.waitForTimeout(1500);
    const q = await wordIn(p, 7);
    if (touch) await p.touchscreen.tap(q.x, q.y);
    else await p.mouse.click(q.x, q.y);
    const open = await p
      .waitForSelector('#bxPop:not([hidden]) [data-pop="play"]', { timeout: 8000 })
      .then(() => true)
      .catch(() => false);
    const cls = open ? await p.evaluate(() => document.querySelector('#bxPop [data-pop="play"]').className) : '';
    R(open && /bx-hi-go/.test(cls) && /bx-hi\b/.test(cls), 'website ' + w + ': the word card opens with Play from here glowing (' + cls + ')');
    await p.screenshot({ path: 'tvx-out/web-' + w + '-glow.png' });
    await p.waitForTimeout(2700);
    const cls2 = open ? await p.evaluate(() => document.querySelector('#bxPop [data-pop="play"]').className) : '';
    R(/bx-hi\b/.test(cls2) && !/bx-hi-go/.test(cls2), 'website ' + w + ': two seconds on, the rainbow edge stays (' + cls2 + ')');
    if (open) await p.click('#bxPop [data-pop="play"]');
    await p.waitForFunction(() => window.HTG_PLAYER && window.HTG_PLAYER.currentTime > 0, null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(1200);
    const s = await p.evaluate(() => ({
      t: window.HTG_PLAYER ? window.HTG_PLAYER.currentTime : null,
      now: [...document.querySelectorAll('#bxRead .v.now')].map((e) => e.getAttribute('data-v')),
    }));
    R(s.t >= startOf(7) - 0.5 && s.t < startOf(7) + 6, 'website ' + w + ': Play from here on a word of verse 7 plays from verse 7 (' + JSON.stringify(s) + ')');
    R(!errs.length, 'website ' + w + ': no script errors ' + errs.slice(0, 2).join(' | '));
    await c.close();
  }

  // ---------- the app: the real bridge.js, a stand-in player ----------
  const bridgeSrc = fs.readFileSync(__dirname + '/bridge.js', 'utf8');
  const nat = { calls: [], state: { state: 'idle', index: 0, count: 0, time: 0, duration: 0, rate: 1, session: '' } };
  const snap = (ev) => JSON.parse(JSON.stringify(Object.assign({}, nat.state, { event: ev || 'state' })));
  const ac = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 HTGApp/1.0',
  });
  await ac.exposeBinding('__htgApp', (src, m) => {
    if (m.cmd === 'app') return { platform: 'ios', vision: false, multipleWindows: false, openSideWindows: true };
    if (m.cmd === 'pushStatus') return 'default';
    if (m.cmd !== 'audio') return true;
    const o = m.json ? JSON.parse(m.json) : {};
    nat.calls.push([m.op, o]);
    const st = nat.state;
    if (m.op === 'play')
      nat.state = {
        state: 'loading', index: o.index || 0, count: o.items.length, time: o.items[o.index || 0].startAt || 0,
        duration: 600, rate: o.rate, session: o.session, item: o.items[o.index || 0], items: o.items,
      };
    if (m.op === 'adopt') st.session = o.session;
    if (m.op === 'append' && st.items) {
      st.items = st.items.concat(o.items || []);
      st.count = st.items.length;
    }
    if (m.op === 'pause') st.state = 'paused';
    if (m.op === 'resume') st.state = 'playing';
    if (m.op === 'seek') st.time = o.time;
    if (m.op === 'stop') nat.state = { state: 'idle', index: 0, count: 0, time: 0, duration: 0, rate: 1, session: '' };
    return snap(m.op);
  });
  await ac.addInitScript((src) => {
    try {
      localStorage.setItem('htg.setupSeen', '1');
    } catch (e) {
      /* fine */
    }
    window.webkit = { messageHandlers: { htg: { postMessage: (m) => window.__htgApp(m) } } };
    // eslint-disable-next-line no-new-func
    new Function(src)();
  }, bridgeSrc);
  const p = await ac.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const emit = (patch) => (Object.assign(nat.state, patch), p.evaluate((d) => window.dispatchEvent(new CustomEvent('htgnativeaudio', { detail: d })), snap('tick')));
  const ops = () => nat.calls.map((x) => x[0]).filter((x) => x !== 'state' && x !== 'append');
  const settle = async (want) => {
    for (let i = 0; i < 80 && !near(nat.state.time, want); i++) {
      await p.waitForTimeout(100);
      if (nat.state.session && nat.state.state !== 'idle') await emit({});
    }
  };
  const playFrom = async (n, viaVerse) => {
    await p.evaluate(() => {
      const x = document.querySelector('#bxPop:not([hidden]) [data-popclose]');
      if (x) x.click();
    });
    await p.waitForTimeout(400);
    const q = await wordIn(p, n);
    await p.touchscreen.tap(q.x, q.y);
    await p.waitForSelector('#bxPop:not([hidden]) [data-pop="play"]', { timeout: 8000 });
    if (viaVerse) {
      await p.click('#bxPop [data-twverse]');
      await p.waitForSelector('#bxPop:not([hidden])[data-kind="verse"] [data-pop="play"]', { timeout: 8000 });
    }
    const cls = await p.evaluate(() => document.querySelector('#bxPop [data-pop="play"]').className);
    await p.click('#bxPop [data-pop="play"]');
    return cls;
  };
  await p.goto(SITE + '/bible/?n=' + Date.now() + '#/KJV/JHN/1');
  await p.waitForSelector('#bxRead [data-v="7"]', { timeout: 30000 });
  await p.waitForTimeout(1500);
  R(await p.evaluate(() => !!(window.HTGAudioNative && window.HTGAudioNative.available)), 'app: the live Bible sees the app’s player');
  // 1. nothing playing: verse 7
  let cls = await playFrom(7);
  R(/bx-hi-go/.test(cls), 'app: the word card’s Play from here glows as it opens (' + cls + ')');
  for (let i = 0; i < 100 && !ops().includes('play'); i++) await p.waitForTimeout(100);
  await emit({ state: 'playing' });
  await settle(startOf(7));
  R(near(nat.state.time, startOf(7)), 'app, nothing playing: starts John 1 at verse 7 (' + startOf(7) + ' s): the app at ' + nat.state.time + ' (' + ops() + ')');
  for (let i = 0; i < 60 && !nat.calls.some((x) => x[0] === 'append'); i++) await p.waitForTimeout(100);
  R((nat.state.items || []).length > 5, 'app: the chapters after it are queued (' + (nat.state.items || []).length + ')');
  // 2. playing at verse 8: a word of verse 12
  await emit({ state: 'playing', time: startOf(8) + 1 });
  const queued = nat.state.items.length;
  nat.calls.length = 0;
  await playFrom(12);
  await settle(startOf(12));
  R(near(nat.state.time, startOf(12)) && !ops().includes('play') && nat.state.items.length >= queued && nat.state.state === 'playing',
    'app, playing: Play from here on verse 12 jumps the reading there, queue kept (' + startOf(12) + ' s): ' + JSON.stringify(nat.calls.filter((x) => x[0] !== 'state').map((x) => [x[0], x[1].time])) + ', ' + nat.state.items.length + ' chapters');
  // 3. paused: the verse menu on verse 3
  await emit({ state: 'paused' });
  await p.waitForTimeout(300);
  nat.calls.length = 0;
  cls = await playFrom(3, true);
  await settle(startOf(3));
  R(/bx-hi-go/.test(cls) && near(nat.state.time, startOf(3)) && nat.state.state === 'playing',
    'app, paused: the verse menu’s Play from here on verse 3 plays from verse 3 (' + startOf(3) + ' s): ' + JSON.stringify(nat.calls.filter((x) => x[0] !== 'state').map((x) => [x[0], x[1].time])) + ' ' + cls);
  await p.screenshot({ path: 'tvx-out/app-390.png' });
  R(!errs.length, 'app: no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log('R ' + (failed ? failed + ' FAILED' : 'ALL OK'));
})().catch((e) => {
  console.log('R CRASH ' + (e && e.stack));
  process.exit(1);
});
