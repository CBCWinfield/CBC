// Live check: Listen goes on with the phone locked (heartturn-site 8e6aff8bf + abd35d079, sw v3-230).
// The app's real bridge.js (probe/bridge.js, from ios-bible/App/Resources) answered by a stand-in app, as
// tests/ios-native.js does. Prints "R " lines.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const R = (...a) => console.log('R ' + a.join(' '));
const bridgeSrc = fs.readFileSync(path.join(__dirname, 'bridge.js'), 'utf8');
const IDLE = { state: 'idle', index: 0, count: 0, time: 0, duration: 0, rate: 1, session: '' };
const BLOCK = /fonts\.googleapis|fonts\.gstatic|translate\.google|clarity\.ms|youtube|vimeo|pexels|unsplash/;

(async () => {
  const browser = await chromium.launch();
  // ---------------- the app (items 2, 3, 5) ----------------
  const nat = { calls: [], state: Object.assign({}, IDLE) };
  const natSnap = (ev) => JSON.parse(JSON.stringify(Object.assign({}, nat.state, { event: ev || 'state' })));
  const ac = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ac.route(BLOCK, (r) => r.abort());
  await ac.exposeBinding('__htgApp', (src, m) => {
    if (m.cmd === 'app') return { platform: 'ios', vision: false, multipleWindows: false, openSideWindows: true };
    if (m.cmd === 'pushStatus') return 'default';
    if (m.cmd !== 'audio') return true;
    const o = m.json ? JSON.parse(m.json) : {};
    nat.calls.push([m.op, o, Date.now()]);
    const st = nat.state;
    if (m.op === 'play')
      nat.state = {
        state: 'loading',
        index: o.index || 0,
        count: o.items.length,
        time: o.items[o.index || 0].startAt || 0,
        duration: 300,
        rate: o.rate,
        muted: !!o.muted,
        session: o.session,
        item: o.items[o.index || 0],
        items: o.items,
      };
    if (m.op === 'adopt') st.session = o.session;
    if (m.op === 'append' && st.items) {
      st.items = st.items.concat(o.items || []);
      st.count = st.items.length;
    }
    if (m.op === 'pause') st.state = 'paused';
    if (m.op === 'resume') st.state = 'playing';
    if (m.op === 'seek') st.time = o.time;
    if (m.op === 'rate') st.rate = o.rate;
    if (m.op === 'stop') nat.state = Object.assign({}, IDLE);
    return natSnap(m.op);
  });
  await ac.addInitScript((src) => {
    try {
      localStorage.setItem('htg.setupSeen', '1');
      localStorage.setItem('htg.bible.notify.welcome', '1');
    } catch (e) {}
    window.webkit = { messageHandlers: { htg: { postMessage: (m) => window.__htgApp(m) } } };
    new Function(src)();
  }, bridgeSrc);
  const ops = () => nat.calls.map((x) => x[0]);
  const appended = () => nat.calls.filter((x) => x[0] === 'append').flatMap((x) => x[1].items || []);
  const emit = (p, patch) => (
    Object.assign(nat.state, patch),
    p.evaluate((d) => window.dispatchEvent(new CustomEvent('htgnativeaudio', { detail: d })), natSnap('tick'))
  );
  const wake = (p) => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const p = await ac.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 300)));
  p.on('console', (m) => m.type() === 'error' && R('console-error', m.text().slice(0, 200)));
  try {
    await p.goto(B + '/bible/?app=1#/KJV/JHN/12');
    await p.waitForSelector('#bxRead [data-v="3"]', { timeout: 20000 });
    R(
      'ITEM2 bridge',
      await p.evaluate(() => !!(window.HTGNative && window.HTGNative.platform === 'ios' && window.HTGAudioNative && window.HTGAudioNative.available))
    );
    const t0 = Date.now();
    await p.click('.bx-tools [data-listen]');
    for (let i = 0; i < 100 && !ops().includes('append'); i++) await p.waitForTimeout(100);
    const tApp = (nat.calls.find((x) => x[0] === 'append') || [])[2];
    const play = (nat.calls.find((x) => x[0] === 'play') || [])[1] || { items: [{}] };
    R('ITEM2 play first item', play.items.length, play.items[0].title, '|', play.items[0].subtitle, '|', play.items[0].url);
    R('ITEM2 ops', ops().slice(0, 6).join(','), 'append after ms', tApp ? tApp - t0 : 'none');
    await p.waitForTimeout(1500);
    const q = appended();
    R('ITEM2 appended count', q.length, 'appends', ops().filter((x) => x === 'append').length);
    R('ITEM2 titles', q.map((x) => x.title).join(', '));
    q.slice(0, 3).concat(q.slice(-1)).forEach((x) => R('ITEM2 sample', JSON.stringify({ t: x.title, s: x.subtitle, url: x.url, meta: x.meta })));
    const bad = q.filter((x) => !x.url || !/^https:/.test(x.url) || !x.meta || !x.meta.b || !x.title || !x.subtitle);
    R('ITEM2 items missing src/meta/title', bad.length);
    // spot check a few of the queued recordings really exist on the live CDN
    for (const x of [q[0], q[9], q[q.length - 1]].filter(Boolean)) {
      const st = await p.evaluate((u) => fetch(u, { method: 'HEAD' }).then((r) => r.status + ' ' + r.headers.get('content-type')).catch((e) => 'ERR ' + e), x.url);
      R('ITEM2 HEAD', x.title, st);
    }
    const ok2 =
      tApp && tApp - t0 <= 3000 && q.length >= 38 && q.length <= 40 && q[0] && q[0].title === 'John 13' && bad.length === 0;
    R('ITEM2', ok2 ? 'PASS' : 'FAIL', 'count', nat.state.count);
    await p.screenshot({ path: 'shots/app-01-listen.png' });

    // ---------------- 3: the phone unlocks while the app plays John 15, 30 s in ----------------
    await emit(p, { state: 'playing', time: 3 });
    await p.waitForTimeout(500);
    const i15 = nat.state.items.findIndex((x) => x.meta && x.meta.b === 'JHN' && +x.meta.c === 15);
    R('ITEM3 John 15 index in queue', i15);
    let wantV = null;
    if (i15 >= 0) {
      const tm = nat.state.items[i15].meta.tm;
      const tj = await p.evaluate((u) => fetch(u).then((r) => r.json()).catch(() => null), tm);
      if (tj && tj.verses) wantV = tj.verses.filter((v) => v.start <= 30).pop().v;
      R('ITEM3 timing', tm, 'verse at 30s', wantV);
      nat.calls.length = 0;
      Object.assign(nat.state, { index: i15, item: nat.state.items[i15], time: 30, state: 'playing' });
      await wake(p);
      await emit(p, { state: 'playing', time: 30 });
      const went = await p
        .waitForFunction(() => /JHN\/15/.test(location.hash), null, { timeout: 10000 })
        .then(() => true)
        .catch(() => false);
      for (let i = 0; i < 10; i++) {
        await emit(p, { state: 'playing', time: 30 });
        await p.waitForTimeout(300);
      }
      const lit = await p.evaluate(() =>
        [...document.querySelectorAll('#bxRead .now[data-v]')].map((e) => e.getAttribute('data-v')).join(',')
      );
      const head = await p.evaluate(() => (document.querySelector('#bxRead h1, #bxRead h2, .bx-ref') || {}).textContent || '');
      R('ITEM3 hash', await p.evaluate(() => location.hash), 'heading', head.trim().slice(0, 40), 'lit', lit, 'ops', ops().join(','));
      await p.screenshot({ path: 'shots/app-02-unlock-john15.png' });
      R('ITEM3', went && wantV && lit.split(',').includes(String(wantV)) ? 'PASS' : 'FAIL');
    } else R('ITEM3 FAIL no John 15 in queue');

    // ---------------- 5: another page, the small player keeps 40 queued ----------------
    await emit(p, { state: 'playing', time: 35 });
    nat.calls.length = 0;
    await p.goto(B + '/study/');
    const np = await p.waitForSelector('.htg-np', { timeout: 15000 }).then(() => true).catch(() => false);
    for (let i = 0; i < 30 && !ops().includes('adopt'); i++) await p.waitForTimeout(100);
    await p.waitForTimeout(800);
    const ahead = () => nat.state.count - nat.state.index - 1;
    R('ITEM5 mini player', np, 'ops', ops().join(','), 'ahead on arrival', ahead(), 'text', np ? (await p.textContent('.htg-np')).trim().slice(0, 80) : '');
    // the app goes on one chapter by itself (locked), then the page wakes
    nat.calls.length = 0;
    const nxt = nat.state.index + 1;
    Object.assign(nat.state, { index: nxt, item: nat.state.items[nxt], time: 4, state: 'playing' });
    await wake(p);
    await emit(p, { state: 'playing', time: 4 });
    for (let i = 0; i < 40 && !ops().includes('append'); i++) await p.waitForTimeout(100);
    await p.waitForTimeout(1000);
    const add = appended().map((x) => x.title);
    const npText = np ? (await p.textContent('.htg-np')).trim().slice(0, 80) : '';
    R('ITEM5 after one chapter on', 'now', nat.state.item.title, 'np', npText, 'appended', add.join(', '), 'ahead', ahead(), 'ops', ops().join(','));
    await p.screenshot({ path: 'shots/app-03-study-mini.png' });
    R('ITEM5', np && ahead() === 40 && !ops().includes('play') ? 'PASS' : 'FAIL');
  } catch (e) {
    R('APP EXCEPTION', String(e).slice(0, 300));
  }
  R('APP pageerrors', errs.length, errs.join(' | '));
  await ac.close();

  // ---------------- 4: the plain website at 1280 ----------------
  const wc = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await wc.route(BLOCK, (r) => r.abort());
  await wc.addInitScript(() => {
    try {
      localStorage.setItem('htg.setupSeen', '1');
      localStorage.setItem('htg.bible.notify.welcome', '1');
    } catch (e) {}
  });
  const w = await wc.newPage();
  const werrs = [];
  w.on('pageerror', (e) => werrs.push(String(e.message || e).slice(0, 300)));
  w.on('console', (m) => m.type() === 'error' && R('web console-error', m.text().slice(0, 200)));
  try {
    await w.goto(B + '/bible/#/KJV/JHN/12');
    await w.waitForSelector('#bxRead [data-v="3"]', { timeout: 20000 });
    await w.click('.bx-tools [data-listen]');
    let st = null;
    for (let i = 0; i < 30; i++) {
      await w.waitForTimeout(500);
      st = await w.evaluate(() => {
        const a = window.HTG_PLAYER || document.querySelector('audio');
        const bar = document.querySelector('#bxPlay');
        const r = bar && bar.getBoundingClientRect();
        return {
          src: a && (a.currentSrc || a.src),
          paused: a ? a.paused : null,
          t: a ? +a.currentTime.toFixed(1) : null,
          bar: !!(r && r.width > 0 && r.height > 0 && getComputedStyle(bar).display !== 'none' && getComputedStyle(bar).visibility !== 'hidden'),
          label: (document.querySelector('.bx-tools [data-listen]') || { getAttribute: () => '' }).getAttribute('aria-label'),
          native: !!window.HTGNative,
        };
      });
      if (st.t > 1.5 && !st.paused && st.bar) break;
    }
    R('ITEM4 state', JSON.stringify(st));
    await w.screenshot({ path: 'shots/web1280-listen.png' });
    R('ITEM4 pageerrors', werrs.length, werrs.join(' | '));
    R('ITEM4', st && st.t > 1.5 && !st.paused && st.bar && !werrs.length ? 'PASS' : 'FAIL');
  } catch (e) {
    R('ITEM4 EXCEPTION', String(e).slice(0, 300));
  }
  await browser.close();
})();
