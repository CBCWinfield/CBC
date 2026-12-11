// App-mode speed: every tap in the app's Bible page, on a phone-sized screen with the CPU slowed 4x.
//   node measure.js [base] [out.json]
// Measures each tap with the browser's Event Timing (input delay, handlers, until the next paint), long tasks during it,
// and layouts/style recalcs (Performance.getMetrics). Page loads: first paint, JS bytes, long tasks until settled.
const { chromium } = require('playwright');
const fs = require('fs');
let RATE = +process.env.CPU || 4;

const STEPS = [
  // [name, selector to tap, what to wait for (selector visible) or ms]
  ['Tab: More (from Bible)', '#bxNav .htg-tab[data-tab="more"]', '#bxV-more .bx-dash'],
  ['More > Today', '#bxV-more [data-dash="today"]', '#bxV-today:not([hidden])'],
  ['Tab: More', '#bxNav .htg-tab[data-tab="more"]', '#bxV-more .bx-dash'],
  ['More > Plans', '#bxV-more [data-dash="plans"]', '#bxV-plans:not([hidden])'],
  ['Tab: More', '#bxNav .htg-tab[data-tab="more"]', '#bxV-more .bx-dash'],
  ['More > Journal', '#bxV-more [data-dash="journal"]', '#bxV-journal:not([hidden])'],
  ['Tab: More', '#bxNav .htg-tab[data-tab="more"]', '#bxV-more .bx-dash'],
  ['More > Community', '#bxV-more [data-dash="community"]', '#bxV-family:not([hidden])'],
  ['Tab: More', '#bxNav .htg-tab[data-tab="more"]', '#bxV-more .bx-dash'],
  ['More > Me', '#bxV-more [data-dash="me"]', '#bxV-me:not([hidden])'],
  ['Tab: More', '#bxNav .htg-tab[data-tab="more"]', '#bxV-more .bx-dash'],
  ['More > Saved (sheet open)', '#bxV-more [data-dash="saved"]', '#bxSheet:not([hidden])'],
  ['Sheet close (x)', '#bxSheet [data-close]', 300],
  ['More > Help (sheet open)', '#bxV-more [data-dash="help"]', '#bxSheet:not([hidden])'],
  ['Sheet close (x)', '#bxSheet [data-close]', 300],
  ['More > Language (open)', '#bxMoreLang', 400],
  ['Language close (Esc)', 'ESC', 300],
  ['Tab: Bible (from More)', '#bxNav .htg-tab[data-tab="bible"]', '#bxRead .v'],
  ['Books menu open', '.bx-top button[data-open="books"], button.bx-pass[data-open="books"]', '#bxSheet:not([hidden])'],
  ['Sheet close (x)', '#bxSheet [data-close]', 300],
  ['Version picker open', 'button.bx-ver[data-open="versions"]', '#bxSheet:not([hidden])'],
  ['Sheet close (x)', '#bxSheet [data-close]', 300],
  ['Compare (open)', '#bxCmp', 600],
  ['Compare (close)', 'ESC', 400],
  ['Language picker (Bible bar)', 'button.htg-lang-btn', 400],
  ['Language close (Esc)', 'ESC', 300],
  ['Notes (saved) open', 'button.bx-btn[data-open="mine"]', '#bxSheet:not([hidden])'],
  ['Sheet close (x)', '#bxSheet [data-close]', 300],
  ['More tools open', 'button.bx-traybtn', 400],
  ['More tools close (Esc)', 'ESC', 300],
  ['Study open', 'button.bx-btn[data-study]', 500],
  ['Study close (x)', 'button.bx-x, button[aria-label="Close"]', 500],
  ['Listen (start)', 'button.bx-btn[data-listen]', 'button[data-ls="toggle"]'],
  ['Listen bar: pause', 'button[data-ls="toggle"]', 400],
  ['Listen bar: next verse', 'button[data-ls="fwd"]', 400],
  ['Listen bar: faster', 'button[data-ls="faster"]', 400],
  ['Listen bar: back a verse', 'button[data-ls="back"]', 400],
  ['Next chapter', 'button.bx-tnav[data-go="next"]', '#bxRead .v'],
  ['Previous chapter', 'button.bx-tnav[data-go="prev"]', '#bxRead .v'],
  ['Verse tap (choose)', '#bxRead .v[data-v="3"]', 400],
  ['Verse tap again (unchoose)', '#bxRead .v[data-v="3"]', 400],
  ['Right column: voice button', '.hv-btn', 400],
  ['Voice close (Esc)', 'ESC', 300],
];
const NAVS = [
  ['Tab: Tour (new page)', '#bxNav .htg-tab[data-tab="tour"]', '/interactive-bible/'],
  ['Tab: Kids (new page)', '#bxNav .htg-tab[data-tab="kids"]', '/kids/welcome/'],
  ['Tab: Academy (new page)', '#bxNav .htg-tab[data-tab="academy"]', '/heartturnacademy/'],
];

const INIT = () => {
  window.__ev = [];
  window.__lt = [];
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__ev.push(e))).observe({
      type: 'event',
      buffered: true,
      durationThreshold: 16,
    });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([e.startTime, e.duration]))).observe({
      type: 'longtask',
      buffered: true,
    });
  } catch (e) {}
};

async function ctxFor(b, base) {
  const c = await b.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 3,
    serviceWorkers: 'block',
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 HTGApp/1.0',
  });
  await c.addInitScript(INIT);
  await c.addInitScript(() => {
    // the first-visit setup and the tour stay out of the way, as for someone who has used the app before
    try {
      if (!localStorage.getItem('htg.perf.init')) {
        localStorage.setItem('htg.perf.init', '1');
        localStorage.setItem('htg.bible.tour', '1');
        localStorage.setItem('htg.bible.tabsSeen', 'true');
      }
    } catch (e) {}
  });
  await c.route(/fonts\.googleapis|fonts\.gstatic|translate\.google|clarity\.ms|youtube|vimeo|pexels|unsplash|googletagmanager/, (r) => r.abort());
  if (!/^https:/.test(base)) {
    await c.route(/onrender\.com/, (r) => r.abort());
    // the recordings: the copies kept on this site
    await c.route(/r2\.dev\//, async (r) => {
      try {
        r.fulfill({ response: await r.fetch({ url: base + '/bible/audio' + new URL(r.request().url()).pathname }) });
      } catch (e) {
        r.abort();
      }
    });
    await c.route(/helloao\.org/, (r) => {
      const m = new URL(r.request().url()).pathname.match(/\/api\/([^/]+)\/([1-3]?[A-Z]{2,3})\/(\d+)\.json$/);
      if (!m) return r.fulfill({ status: 404, body: '' });
      const content = [];
      for (let v = 1; v <= 36; v++)
        content.push({ type: 'verse', number: v, content: ['Verse ' + v + ' of ' + m[2] + ' ' + m[3] + ', long enough to wrap over two lines like a real verse of Scripture does.'] });
      r.fulfill({ contentType: 'application/json', body: JSON.stringify({ chapter: { number: +m[3], content, footnotes: [] } }) });
    });
  }
  return c;
}

async function metrics(cdp) {
  const m = (await cdp.send('Performance.getMetrics')).metrics;
  const o = {};
  m.forEach((x) => (o[x.name] = x.value));
  return o;
}

async function loadStats(p) {
  return p.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    const res = performance.getEntriesByType('resource');
    let js = 0,
      jsN = 0,
      css = 0;
    res.forEach((r) => {
      if (/\.m?js(\?|$)/.test(r.name)) {
        js += r.decodedBodySize || 0;
        jsN++;
      } else if (/\.css(\?|$)/.test(r.name)) css += r.decodedBodySize || 0;
    });
    let inl = 0;
    document.querySelectorAll('script:not([src])').forEach((s) => (inl += s.textContent.length));
    const tbt = (window.__lt || []).reduce((a, t) => a + Math.max(0, t[1] - 50), 0);
    const lt = (window.__lt || []).reduce((a, t) => a + t[1], 0);
    return {
      fcp: fcp ? Math.round(fcp.startTime) : null,
      dcl: Math.round(nav.domContentLoadedEventEnd || 0),
      load: Math.round(nav.loadEventEnd || 0),
      jsKB: Math.round((js + inl) / 1024),
      jsFiles: jsN,
      cssKB: Math.round(css / 1024),
      longTaskMs: Math.round(lt),
      tbt: Math.round(tbt),
      domNodes: document.getElementsByTagName('*').length,
    };
  });
}

async function visibleBox(p, sel) {
  return p.evaluate((sel) => {
    const els = [...document.querySelectorAll(sel)];
    for (const e of els) {
      const q = e.getBoundingClientRect();
      if (q.width > 2 && q.height > 2 && q.bottom > 0 && q.top < innerHeight && getComputedStyle(e).visibility !== 'hidden') {
        const x = q.x + q.width / 2,
          y = q.y + Math.min(q.height / 2, 20);
        const top = document.elementFromPoint(x, y);
        if (top && (top === e || e.contains(top))) return { x, y };
      }
    }
    // not on screen: scroll the first into view
    const e = els.find((e) => e.offsetParent);
    if (!e) return null;
    e.scrollIntoView({ block: 'center', behavior: 'instant' });
    const q = e.getBoundingClientRect();
    return { x: q.x + q.width / 2, y: q.y + Math.min(q.height / 2, 20) };
  }, sel);
}
async function boxFor(p, sel) {
  let b = await visibleBox(p, sel);
  if (!b) return null;
  await p.waitForTimeout(150);
  return visibleBox(p, sel);
}

async function measureTap(p, cdp, name, sel, wait) {
  const before = await metrics(cdp);
  const mark = await p.evaluate(() => [window.__ev.length, performance.now()]);
  if (sel === 'ESC') await p.keyboard.press('Escape');
  else {
    const box = await boxFor(p, sel);
    if (!box) return { name, skipped: 'not found: ' + sel };
    await p.waitForTimeout(50);
    await p.touchscreen.tap(box.x, box.y);
  }
  if (typeof wait === 'number') await p.waitForTimeout(wait);
  else {
    try {
      await p.waitForSelector(wait, { state: 'visible', timeout: 8000 });
    } catch (e) {
      return { name, skipped: 'did not open: ' + wait };
    }
  }
  await p.waitForTimeout(700); // let Event Timing report the paint
  const after = await metrics(cdp);
  const r = await p.evaluate(
    ([i, t0]) => {
      const evs = window.__ev.slice(i).filter((e) => e.startTime >= t0 - 5);
      let best = null;
      evs.forEach((e) => {
        if (!best || e.duration > best.duration) best = e;
      });
      const lts = (window.__lt || []).filter((x) => x[0] >= t0 - 5);
      let inp = 0,
        handlerSum = 0,
        seen = {};
      evs.forEach((e) => {
        if (e.interactionId) inp = Math.max(inp, e.duration);
        const k = e.processingStart + ':' + e.name;
        if (!seen[k]) {
          seen[k] = 1;
          handlerSum += e.processingEnd - e.processingStart;
        }
      });
      return {
        tapToPaint: best ? best.duration : 0,
        inp: inp,
        handlerMs: Math.round(handlerSum),
        type: best ? best.name : '',
        inputDelay: best ? Math.round(best.processingStart - best.startTime) : 0,
        longTasks: lts.length,
        longMax: Math.round(lts.reduce((a, x) => Math.max(a, x[1]), 0)),
      };
    },
    [mark[0], mark[1]]
  );
  r.name = name;
  r.layouts = after.LayoutCount - before.LayoutCount;
  r.layoutMs = Math.round((after.LayoutDuration - before.LayoutDuration) * 1000);
  r.styleMs = Math.round((after.RecalcStyleDuration - before.RecalcStyleDuration) * 1000);
  r.scriptMs = Math.round((after.ScriptDuration - before.ScriptDuration) * 1000);
  return r;
}

async function run(base, opts) {
  opts = opts || {};
  const b = await chromium.launch();
  const out = { base, rate: RATE, load: {}, taps: [], navs: [] };
  const errors = [];
  // the Bible page, opened as the app opens it
  {
    const c = await ctxFor(b, base);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    const cdp = await c.newCDPSession(p);
    await cdp.send('Performance.enable');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
    const t0 = Date.now();
    await p.goto(base + '/bible/?app=1#/KJV/JHN/3', { waitUntil: 'load', timeout: 90000 });
    await p.waitForSelector('#bxRead .v', { timeout: 30000 });
    out.load.readyMs = Date.now() - t0;
    await p.waitForTimeout(4000);
    out.load.bible = await loadStats(p);
    const steps = opts.steps || STEPS;
    for (const [name, sel, wait] of steps) {
      const r = await measureTap(p, cdp, name, sel, wait);
      out.taps.push(r);
      if (opts.log) console.log(JSON.stringify(r));
    }
    await c.close();
  }
  // the tabs that are pages of their own: tap → the new page's first paint
  for (const [name, sel, path] of opts.navs || NAVS) {
    const c = await ctxFor(b, base);
    const p = await c.newPage();
    const cdp = await c.newCDPSession(p);
    await p.goto(base + '/bible/?app=1#/KJV/JHN/3', { waitUntil: 'load', timeout: 90000 });
    await p.waitForSelector('#bxRead .v', { timeout: 30000 });
    await p.waitForTimeout(1500);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
    const box = await visibleBox(p, sel);
    const tapAt = await p.evaluate(() => performance.timeOrigin + performance.now());
    await Promise.all([p.waitForURL('**' + path + '**', { timeout: 30000 }), p.touchscreen.tap(box.x, box.y)]);
    await p.waitForLoadState('load');
    await p.waitForTimeout(2500);
    const s = await loadStats(p);
    const origin = await p.evaluate(() => performance.timeOrigin);
    s.name = name;
    s.tapToFcp = s.fcp != null ? Math.round(origin + s.fcp - tapAt) : null;
    out.navs.push(s);
    if (opts.log) console.log(JSON.stringify(s));
    await c.close();
  }
  out.errors = errors;
  await b.close();
  return out;
}

function med(a) {
  a = a.filter((x) => typeof x === 'number').sort((x, y) => x - y);
  return a.length ? a[Math.floor((a.length - 1) / 2)] : null;
}
// the median of each number over the runs
function median(runs) {
  const o = JSON.parse(JSON.stringify(runs[0]));
  o.runs = runs.length;
  const f = (get, set) => set(med(runs.map(get)));
  Object.keys(o.load.bible).forEach((k) => f((r) => r.load.bible[k], (v) => (o.load.bible[k] = v)));
  f((r) => r.load.readyMs, (v) => (o.load.readyMs = v));
  o.taps.forEach((t, i) =>
    Object.keys(t).forEach((k) => {
      if (typeof t[k] === 'number') f((r) => r.taps[i] && r.taps[i][k], (v) => (t[k] = v));
    })
  );
  o.navs.forEach((t, i) =>
    Object.keys(t).forEach((k) => {
      if (typeof t[k] === 'number') f((r) => r.navs[i] && r.navs[i][k], (v) => (t[k] = v));
    })
  );
  o.errors = [].concat(...runs.map((r) => r.errors));
  return o;
}
function table(o) {
  const pad = (s, n) => String(s).padEnd(n);
  console.log('CPU ' + o.rate + 'x slower, 390x844, runs: ' + o.runs + ' (median)');
  console.log('Bible page load:', JSON.stringify(o.load));
  console.log(pad('tap', 34) + pad('tap>paint', 10) + pad('INP', 6) + pad('handlers', 9) + pad('longtask', 9) + pad('layouts', 8) + pad('layoutMs', 9) + pad('styleMs', 8));
  o.taps.forEach((t) =>
    console.log(
      t.skipped
        ? pad(t.name, 34) + 'skipped: ' + t.skipped
        : pad(t.name, 34) + pad(t.tapToPaint, 10) + pad(t.inp, 6) + pad(t.handlerMs, 9) + pad(t.longMax, 9) + pad(t.layouts, 8) + pad(t.layoutMs, 9) + pad(t.styleMs, 8)
    )
  );
  o.navs.forEach((n) => console.log(pad(n.name, 34) + 'tap>first paint ' + n.tapToFcp + ' ms, JS ' + n.jsKB + ' KB in ' + n.jsFiles + ' files, TBT ' + n.tbt));
  console.log('errors', o.errors.length, o.errors.slice(0, 3));
}

module.exports = { run, STEPS, NAVS, median, table, _ctxFor: ctxFor, _measureTap: measureTap };


// how fast this runner is, against the computer the app's budgets were set on (tests/app-speed.js): the CPU is slowed
// so that every run is the same mid-range phone
async function calibrate() {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent('<div id=a></div>');
  const t = [];
  for (let i = 0; i < 5; i++)
    t.push(
      await p.evaluate(() => {
        const t0 = performance.now();
        let x = 0;
        for (let i = 0; i < 3e6; i++) x += Math.sqrt(i) % 7;
        const a = document.getElementById('a');
        for (let k = 0; k < 40; k++) {
          a.innerHTML = '<p>' + 'word '.repeat(400) + '</p>'.repeat(3);
          a.style.width = 200 + k + 'px';
          void a.offsetHeight;
        }
        return x > 0 ? performance.now() - t0 : 0;
      })
    );
  await b.close();
  t.sort((a, b) => a - b);
  return t[2];
}

// the files: which version the live site serves
async function files(base) {
  const get = async (u) => {
    const r = await fetch(base + u, { headers: { 'cache-control': 'no-cache' } });
    return { status: r.status, text: await r.text(), cc: r.headers.get('cache-control'), age: r.headers.get('age') };
  };
  const out = {};
  const page = await get('/bible/');
  const v = (name) => (page.text.match(new RegExp(name.replace('.', '\\.') + '\\?v=([0-9a-f]+)')) || [])[1];
  out.pageCacheControl = page.cc;
  for (const [f, word] of [
    ['/bible/app.js', 'function vpRead'],
    ['/assets/voice.js', 'dockSoon'],
    ['/assets/app-tabs.js', 'rel = \'prefetch\''],
    ['/bible/sw.js', "'v3-242'"],
    ['/bible/app-shell.css', 'touch-action: manipulation'],
  ]) {
    const name = f.split('/').pop();
    const hv = v(name);
    const r = await get(f + (hv ? '?v=' + hv : ''));
    out[f] = { v: hv || '', status: r.status, newVersion: r.text.includes(word), cacheControl: r.cc };
  }
  return out;
}

// a real click test: the bottom tabs and More's tiles on the live app, and the site's menu links not covered
async function clicks(base) {
  const b = await chromium.launch();
  const bad = [];
  const ok = [];
  const c = await ctxFor(b, base);
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base + '/bible/?app=1#/KJV/JHN/3', { waitUntil: 'load', timeout: 60000 });
  await p.waitForSelector('#bxRead .v', { timeout: 30000 });
  const tap = async (sel) => {
    const box = await boxFor(p, sel);
    if (!box) throw new Error('not found ' + sel);
    await p.touchscreen.tap(box.x, box.y);
  };
  const tries = [
    ['More tab', '#bxNav .htg-tab[data-tab="more"]', '#bxV-more .bx-dash'],
    ['More > Today', '#bxV-more [data-dash="today"]', '#bxV-today:not([hidden])'],
    ['More tab', '#bxNav .htg-tab[data-tab="more"]', '#bxV-more .bx-dash'],
    ['More > Plans', '#bxV-more [data-dash="plans"]', '#bxV-plans:not([hidden])'],
    ['More tab', '#bxNav .htg-tab[data-tab="more"]', '#bxV-more .bx-dash'],
    ['More > Me', '#bxV-more [data-dash="me"]', '#bxV-me:not([hidden])'],
    ['Bible tab', '#bxNav .htg-tab[data-tab="bible"]', '#bxV-bible:not([hidden]) #bxRead .v'],
    ['Books menu', 'button.bx-pass[data-open="books"]', '#bxSheet:not([hidden])'],
    ['Close', '#bxSheet .bx-x', '#bxSheet[hidden]'],
    ['Versions', 'button.bx-ver[data-open="versions"]', '#bxSheet:not([hidden])'],
    ['Close', '#bxSheet .bx-x', '#bxSheet[hidden]'],
    ['Next chapter', 'button.bx-tnav[data-go="next"]', '#bxRead .v'],
  ];
  for (const [name, sel, want] of tries) {
    try {
      await tap(sel);
      await p.waitForSelector(want, { state: /\[hidden\]$/.test(want) ? 'attached' : 'visible', timeout: 10000 });
      ok.push(name);
    } catch (e) {
      bad.push(name + ': ' + e.message.split('\n')[0]);
    }
  }
  await p.waitForFunction(() => document.querySelectorAll('link[rel=prefetch]').length >= 3, null, { timeout: 15000 }).catch(() => {});
  const pre = await p.evaluate(() => [...document.querySelectorAll('link[rel=prefetch]')].map((l) => l.getAttribute('href')));
  for (const [name, sel, path] of NAVS) {
    try {
      await p.goto(base + '/bible/?app=1#/KJV/JHN/3', { waitUntil: 'load', timeout: 60000 });
      await p.waitForSelector('#bxRead .v', { timeout: 30000 });
      const box = await boxFor(p, sel);
      await Promise.all([p.waitForURL('**' + path + '**', { timeout: 30000 }), p.touchscreen.tap(box.x, box.y)]);
      ok.push(name);
    } catch (e) {
      bad.push(name + ': ' + e.message.split('\n')[0]);
    }
  }
  await c.close();
  // the menus of the main pages at computer and phone width: nothing lies over a link (as tests/links.js)
  for (const w of [1300, 390]) {
    for (const path of ['/', '/bible/', '/heartturnacademy/', '/interactive-bible/', '/kids/', '/give/']) {
      const pg = await b.newPage({ viewport: { width: w, height: 850 } });
      try {
        await pg.goto(base + path, { waitUntil: 'load', timeout: 60000 });
        await pg.waitForTimeout(2500);
        const r = await pg.evaluate(() =>
          [...document.querySelectorAll('header a[href], nav a[href], header button, .tabs a, [role="tablist"] a, [role="tablist"] button')]
            .filter((a) => {
              const q = a.getBoundingClientRect();
              return a.offsetParent && q.width > 4 && q.height > 4 && q.bottom > 0 && q.top < innerHeight;
            })
            .map((a) => {
              const q = a.getBoundingClientRect(),
                top = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2);
              if (!top) return null;
              return top === a || a.contains(top) || top.contains(a) ? null : (a.textContent.trim().slice(0, 20) || a.tagName);
            })
            .filter(Boolean)
        );
        if (r.length) bad.push('covered links ' + w + ' ' + path + ': ' + r.join(', '));
        else ok.push('menu links ' + w + ' ' + path);
      } catch (e) {
        bad.push('page ' + w + ' ' + path + ': ' + e.message.split('\n')[0]);
      }
      await pg.close();
    }
  }
  await b.close();
  return { ok, bad, prefetch: pre, errors: errs.slice(0, 5) };
}

(async () => {
  const base = (process.argv[2] || 'https://heartturnglobal.org').replace(/\/$/, '');
  const ms = await calibrate();
  RATE = Math.max(1, Math.min(12, (4 * 32) / ms));
  console.log('runner: ' + ms.toFixed(0) + ' ms for the test work (32 on the reference computer): CPU ' + RATE.toFixed(2) + 'x slower');
  console.log('FILES ' + JSON.stringify(await files(base), null, 1));
  const ck = await clicks(base);
  console.log('CLICKS ok ' + ck.ok.length + ': ' + ck.ok.join(' | '));
  console.log('CLICKS bad ' + ck.bad.length + ': ' + ck.bad.join(' | '));
  console.log('prefetched in the app: ' + JSON.stringify(ck.prefetch) + ' errors: ' + JSON.stringify(ck.errors));
  const runs = [];
  for (let i = 0; i < (+process.env.RUNS || 3); i++) runs.push(await run(base));
  table(median(runs));
})();
