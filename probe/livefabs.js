// Live check: voice and Bible buttons (heartturn-site 13a051324, sw v3-233, sw-site s11: the website's stop panel
// ends above the pair at 1280; 40px pair on short phones).
// Website: bottom-right corner everywhere, journeys too (clear of Back / Next, the stop panel's buttons and its resize
// corner). App: the tool rail's column on a journey, as before.
// Prints "R " lines.
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const PHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const R = (...a) => console.log('R ' + a.join(' '));
let browser;
const allErrs = [];

// runs in the page (same rules as the site's own check)
const fabClear = (atEnd) => {
  const W = window.innerWidth,
    H = window.innerHeight;
  const vis = (e) => {
    if (!e) return null;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) {
      const c = getComputedStyle(x);
      if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return null;
    }
    const r = e.getBoundingClientRect();
    return r.width > 1 && r.height > 1 ? r : null;
  };
  const name = (e) =>
    e.tagName.toLowerCase() +
    (e.id ? '#' + e.id : '') +
    (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '') +
    ' "' +
    (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30) +
    '"';
  const stays = (e) => {
    for (let x = e; x && x.nodeType === 1 && x !== document.body; x = x.parentElement)
      if (/fixed|sticky/.test(getComputedStyle(x).position)) return true;
    return false;
  };
  const hb = document.querySelector('.hb'),
    hbOpen = hb && hb.getAttribute('data-state') !== 'closed';
  const bad = [],
    col = {};
  for (const q of ['.hv-btn', '.hb-fab']) {
    const e = document.querySelector(q);
    if (!e) {
      if (q === '.hv-btn') bad.push('no microphone button');
      continue;
    }
    if (q === '.hb-fab' && hbOpen) continue;
    const r = vis(e);
    if (!r) {
      bad.push(q + ' is hidden');
      continue;
    }
    col[q] = [r.left, r.top, r.width, r.height].map(Math.round);
    if (r.left < 0 || r.top < 0 || r.right > W + 0.5 || r.bottom > H + 0.5) bad.push(q + ' is off the screen');
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!hit || !(hit === e || e.contains(hit))) bad.push(q + ' is under ' + (hit ? name(hit) : 'nothing'));
    for (const o of document.querySelectorAll(
      'a[href],button,input,select,textarea,[role="button"],[tabindex]:not([tabindex="-1"]),.htg-tabs,.jm-nav,.htg-np,#bxPlay,.jm-rail'
    )) {
      if (o === e || e.contains(o) || o.contains(e) || o.closest('.hv-card,.hv-tip,.hb-fab,.hb-sheet,.hb-scrim')) continue;
      if (o.closest('.hb-bar') && !hbOpen) continue;
      let p = vis(o);
      // only what is really on screen: clipped by scrolling ancestors (a panel's text scrolled out is not covered)
      if (p) {
        p = { left: p.left, top: p.top, right: p.right, bottom: p.bottom, width: p.width, height: p.height };
        for (let x = o.parentElement; p && x && x !== document.documentElement; x = x.parentElement) {
          const c = getComputedStyle(x);
          if (!/(auto|scroll|hidden|clip)/.test(c.overflow + c.overflowX + c.overflowY)) continue;
          const k = x.getBoundingClientRect();
          p.left = Math.max(p.left, k.left); p.top = Math.max(p.top, k.top); p.right = Math.min(p.right, k.right); p.bottom = Math.min(p.bottom, k.bottom);
          if (p.right - p.left < 1 || p.bottom - p.top < 1) p = null;
        }
      }
      if (!p || p.right <= r.left + 1 || p.left >= r.right - 1 || p.bottom <= r.top + 1 || p.top >= r.bottom - 1) continue;
      if (!atEnd && !stays(o)) continue;
      if (p.width > W * 0.6 && p.height > H * 0.4) continue;
      bad.push(q + ' covers ' + name(o) + ' [' + [p.left, p.top, p.right, p.bottom].map(Math.round) + ']');
    }
  }
  const [m, b] = [col['.hv-btn'], col['.hb-fab']];
  if (m && b) {
    if (Math.abs(m[0] + m[2] - (b[0] + b[2])) > 1) bad.push('the two are not one column: ' + m + ' / ' + b);
    if (b[1] + b[3] > m[1] || m[1] - (b[1] + b[3]) > 16) bad.push('the Bible button is not right above the microphone');
    if (m[2] !== b[2] || m[3] !== b[3]) bad.push('the two are not the same size');
  }
  return {
    col,
    bad: [...new Set(bad)],
    sideways: document.documentElement.scrollWidth - innerWidth,
    inApp: /(^|\s)(in-app|htk-in-app|app-framed)(\s|$)/.test(document.documentElement.className),
  };
};

const journeyBoxes = () => {
  const R = (e) => {
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return r.width && r.height && getComputedStyle(e).visibility !== 'hidden' ? r.toJSON() : null;
  };
  const hits = (a, b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const ov = (a, b) =>
    a && b ? Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) : 0;
  const box = (r) => (r ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null);
  const mic = R(document.querySelector('.hv-btn')),
    fab = R(document.querySelector('.hb-fab')),
    rail = [...document.querySelectorAll('.jm-rail button')].map(R).filter(Boolean),
    tabs = R(document.querySelector('.htg-tabs')),
    side = R(document.querySelector('.jm-side')),
    nav = R(document.querySelector('.jm-nav'));
  const out = [];
  const meas = {};
  const web = !/(^|\s)(in-app|htk-in-app|app-framed)(\s|$)/.test(document.documentElement.className);
  const W = innerWidth,
    H = innerHeight;
  // what of an element is really on screen: clipped by every scrolling / clipping ancestor
  const seen = (e) => {
    const r0 = R(e);
    if (!r0) return null;
    let r = { left: r0.left, top: r0.top, right: r0.right, bottom: r0.bottom };
    for (let x = e.parentElement; x && x !== document.documentElement; x = x.parentElement) {
      const c = getComputedStyle(x);
      if (c.display === 'none' || c.visibility === 'hidden') return null;
      if (/(auto|scroll|hidden|clip)/.test(c.overflow + c.overflowX + c.overflowY)) {
        const p = x.getBoundingClientRect();
        r = { left: Math.max(r.left, p.left), top: Math.max(r.top, p.top), right: Math.min(r.right, p.right), bottom: Math.min(r.bottom, p.bottom) };
        if (r.right - r.left < 1 || r.bottom - r.top < 1) return null;
      }
    }
    return r;
  };
  const panelHits = () => {
    const o = [];
    const sideEl = document.querySelector('.jm-side');
    if (!sideEl) return o;
    for (const e of sideEl.querySelectorAll('a[href],button,input,select,[role="button"],.jm-rz,.jm-move')) {
      const r = seen(e);
      if (!r) continue;
      const lab = (e.className && typeof e.className === 'string' ? '.' + e.className.split(/\s+/)[0] : e.tagName) + ' "' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 24) + '"';
      if (hits(mic, r)) o.push('mic over panel ' + lab + ' [' + box(r) + ']');
      if (hits(fab, r)) o.push('Bible button over panel ' + lab + ' [' + box(r) + ']');
    }
    return o;
  };
  if (web) {
    meas.resize = {};
    for (const e of document.querySelectorAll('.jm-rz,.htg-fh')) {
      const k = (e.className.match(/htg-fh-[a-z]+|jm-rz/) || ['?'])[0];
      const rz = R(e);
      meas.resize[k] = { box: box(rz), micHit: !!hits(mic, rz), bibleHit: !!hits(fab, rz) };
      if (hits(mic, rz) || hits(fab, rz)) out.push('a button is over the panel resize handle ' + k + ' [' + box(rz) + ']');
    }
    panelHits().forEach((x) => out.push(x));
    if (mic && fab) {
      if (W - mic.right > 40) out.push('mic is not at the right edge (' + Math.round(W - mic.right) + 'px in)');
      if (fab.bottom > mic.top) out.push('Bible button is not above the mic');
      if (W >= 900 && H - mic.bottom > 60) out.push('mic is not at the bottom (' + Math.round(H - mic.bottom) + 'px up)');
      if (W < 900) {
        const n = R(document.querySelector('.jm-nav'));
        if (n && n.top > H * 0.3 && n.top < H) {
          if (!(mic.bottom <= n.top && n.top - mic.bottom <= 30)) out.push('not just above Back / Next (' + Math.round(mic.bottom) + ' / ' + Math.round(n.top) + ')');
        } else if (H - mic.bottom > 90) out.push('mic is not at the bottom (' + Math.round(H - mic.bottom) + 'px up)');
      }
    }
  }
  for (const [n, e] of [
    ['Back', '#jmBack'],
    ['Next', '#jmNext'],
    ['stop counter', '.jm-nav'],
    ['tab bar', '.htg-tabs'],
    ['stop panel', '.jm-side'],
  ]) {
    const t = R(document.querySelector(e));
    meas[n] = { box: box(t), micOverlapPx2: Math.round(ov(mic, t)), bibleOverlapPx2: Math.round(ov(fab, t)) };
  }
  for (const n of ['Back', 'Next', 'stop counter']) if (meas[n].micOverlapPx2 || meas[n].bibleOverlapPx2) out.push('a button is over ' + n);
  rail.forEach((x, i) => {
    if (hits(mic, x) || hits(fab, x)) out.push('a button is over tool rail button ' + (i + 1));
  });
  if (tabs && innerWidth < 761 && mic && fab && (mic.bottom > tabs.top || fab.bottom > tabs.top)) out.push('a button is on the tab bar');
  if (web);
  else if (innerWidth < 900) {
    const last = rail[rail.length - 1];
    if (!rail.length) out.push('no tool rail');
    else if (mic && fab) {
      if (Math.abs(last.right - mic.right) > 1 || Math.abs(last.right - fab.right) > 1)
        out.push('not on the tool rail right edge (' + last.right + ' / ' + mic.right + ')');
      if (Math.abs(last.width - mic.width) > 1) out.push('not the tool rail size (' + last.width + ' / ' + mic.width + ')');
      if (fab.top < last.bottom) out.push('the Bible button is not below the tool rail');
    }
    if (nav && mic && !(mic.bottom <= nav.top && nav.top - mic.bottom <= 24))
      out.push('not right above Back / Next (' + mic.bottom + ' / ' + nav.top + ')');
  } else if (side && mic && fab && (mic.right > side.left - 8 || fab.right > side.left - 8)) out.push('a button is on the stop panel');
  return {
    out,
    web,
    gapRight: mic ? Math.round(W - mic.right) : null,
    gapBottom: mic ? Math.round(H - mic.bottom) : null,
    mic: box(mic),
    bible: box(fab),
    railLast: box(rail[rail.length - 1]),
    railLabels: [...document.querySelectorAll('.jm-rail button')].map((b) => (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 12)),
    meas,
    sideways: document.documentElement.scrollWidth - innerWidth,
    inApp: /(^|\s)(in-app|htk-in-app|app-framed)(\s|$)/.test(document.documentElement.className),
  };
};

async function ctx(w, h, { app, dark, phone, sr } = {}) {
  const c = await browser.newContext({
    viewport: { width: w, height: h },
    serviceWorkers: 'block',
    colorScheme: dark ? 'dark' : 'light',
    ...(phone ? { userAgent: PHONE, isMobile: true, hasTouch: true } : {}),
  });
  await c.addInitScript(() => {
    try {
      localStorage.setItem('htg.setupSeen', '1');
    } catch (e) {}
  });
  if (sr)
    await c.addInitScript(() => {
      window.SpeechRecognition = window.webkitSpeechRecognition = class {
        start() {
          setTimeout(() => {
            const r = [{ transcript: window.__say }];
            r.isFinal = true;
            if (this.onresult) this.onresult({ results: [r] });
            if (this.onend) this.onend();
          }, window.__delay || 30);
        }
        stop() {}
        abort() {}
      };
    });
  return c;
}
const watch = (p, tag) => {
  p.on('pageerror', (e) => allErrs.push(tag + ' PAGEERROR ' + String(e.message || e).slice(0, 200) + ' @' + p.url()));
  p.on('console', (m) => {
    if (m.type() === 'error') allErrs.push(tag + ' console ' + m.text().slice(0, 160) + ' @' + p.url());
  });
};
const shotName = (s) => 'shots/' + s.replace(/[^a-z0-9]+/gi, '_').slice(0, 90) + '.png';

async function journeys() {
  const sizes = [
    [320, 568],
    [390, 844],
    [1280, 900],
  ];
  let fails = 0;
  for (const [w, h] of sizes)
    for (const app of [false, true])
      for (const dark of [false, true])
        for (const j of ['paul-10', 'jesus-12']) {
          if (app && w !== 390) continue;
          const tag = `J ${w}${app ? ' app' : ' web'}${dark ? ' dark' : ' light'} #${j}`;
          const c = await ctx(w, h, { app, dark, phone: w < 500 });
          const p = await c.newPage();
          watch(p, tag);
          try {
            await p.goto(B + '/interactive-bible/' + (app ? '?app=1' : '') + '#' + j, { waitUntil: 'load', timeout: 60000 });
            await p.waitForSelector('.hv-btn', { timeout: 20000 });
            await p.waitForSelector('#jmBack', { timeout: 20000 });
            await p.waitForSelector('.hb-fab', { timeout: 10000 }).catch(() => {});
            await p.waitForTimeout(2200);
            const a = await p.evaluate(fabClear, false);
            const b = await p.evaluate(journeyBoxes);
            const bad = [...a.bad, ...b.out];
            // the panel scrolled to its end (its last buttons must stay clear of the column)
            let endInfo = '';
            if (!app) {
              const scrolled = await p.evaluate(() => {
                const side = document.querySelector('.jm-side');
                if (!side) return 'no panel';
                let n = 0;
                for (const x of [side, ...side.querySelectorAll('*')]) {
                  const c = getComputedStyle(x);
                  if (/(auto|scroll)/.test(c.overflowY) && x.scrollHeight > x.clientHeight + 2) { x.scrollTop = 1e7; n++; }
                }
                return n ? 'scrolled ' + n : 'panel does not scroll';
              });
              await p.waitForTimeout(700);
              const a2 = await p.evaluate(fabClear, true);
              const b2 = await p.evaluate(journeyBoxes);
              [...a2.bad, ...b2.out].forEach((x) => bad.push('panel at its end: ' + x));
              endInfo = ` panelEnd=${scrolled} mic2=${b2.mic} bible2=${b2.bible}`;
              await p.screenshot({ path: shotName(tag + ' panel end') });
            }

            if (b.sideways > 0) bad.push('sideways scroll ' + b.sideways + 'px');
            if (app && !b.inApp) bad.push('not in-app');
            const f = shotName(tag);
            await p.screenshot({ path: f });
            if (bad.length) fails++;
            R(`${tag}: ${bad.length ? 'FAIL ' + bad.join('; ') : 'PASS'} mic=${b.mic} bible=${b.bible} gapRight=${b.gapRight} gapBottom=${b.gapBottom}${endInfo} railLast=${b.railLast} rail=${JSON.stringify(b.railLabels)} meas=${JSON.stringify(b.meas)} shot=${f}`);
          } catch (e) {
            fails++;
            R(`${tag}: FAIL crashed ${String(e.message).slice(0, 200)}`);
            await p.screenshot({ path: shotName(tag + ' crash') }).catch(() => {});
          }
          await c.close();
        }
  R(`STEP2 journeys: ${fails ? 'FAIL (' + fails + ' configs)' : 'PASS'}`);
}

async function pages() {
  const list = ['/', '/bible/', '/heartturnacademy/', '/study/', '/give/', '/about/', '/kids/welcome/', '/kids/lessons/zacchaeus/', '/kids/bible-coloring-pages/'];
  let fails = 0;
  for (const [w, h, app] of [
    [320, 568, false],
    [390, 844, false],
    [390, 844, true],
    [1280, 900, false],
  ]) {
    const c = await ctx(w, h, { phone: w < 500 });
    const p = await c.newPage();
    for (const u of list) {
      const tag = `P ${w}${app ? ' app' : ' web'} ${u}`;
      watch(p, tag);
      p.removeAllListeners('pageerror');
      p.removeAllListeners('console');
      watch(p, tag);
      try {
        const url = B + u + (app ? '?app=1' : '');
        const resp = await p.goto(url, { waitUntil: 'load', timeout: 60000 });
        await p.waitForSelector('.hv-btn', { timeout: 15000 }).catch(() => {});
        await p.waitForTimeout(1500);
        const top = await p.evaluate(fabClear, false);
        const bad = top.bad.slice();
        let corner = '';
        if (top.col['.hv-btn']) {
          const [mx, my, mw, mh] = top.col['.hv-btn'];
          const vw = await p.evaluate(() => [innerWidth, innerHeight]);
          const gr = vw[0] - (mx + mw), gb = vw[1] - (my + mh);
          corner = ` gapRight=${gr} gapBottom=${gb}`;
          if (!app && (u === '/' || u === '/kids/lessons/zacchaeus/') && (gr > 40 || gb > 120)) bad.push('mic is not in the bottom-right corner');
        }
        if (top.sideways > 0) bad.push('sideways scroll ' + top.sideways + 'px');
        if (resp && resp.status() >= 400) bad.push('HTTP ' + resp.status());
        if (app && !top.inApp) bad.push('not in-app');
        // tappable: a real click on it opens the card (no SR in headless chromium? it has webkitSpeechRecognition; close right after)
        let tap = 'n/a';
        if (top.col['.hv-btn']) {
          const [x, y, bw, bh] = top.col['.hv-btn'];
          const hit = await p.evaluate(([x, y]) => {
            const e = document.elementFromPoint(x, y);
            return !!(e && e.closest('.hv-btn'));
          }, [x + bw / 2, y + bh / 2]);
          tap = hit ? 'hit-test ok' : 'hit-test FAIL';
          if (!hit) bad.push('centre of mic is not the mic');
        }
        let end = { bad: [] };
        if (!/^\/bible\//.test(u)) {
          await p.evaluate(() => window.scrollTo(0, 1e7));
          await p.waitForTimeout(800);
          end = await p.evaluate(fabClear, true);
          end.bad.forEach((x) => bad.push('at page end: ' + x));
        }
        const f = shotName(tag);
        await p.screenshot({ path: f });
        if (bad.length) fails++;
        R(`${tag}: ${bad.length ? 'FAIL ' + bad.join('; ') : 'PASS'} col=${JSON.stringify(top.col)}${corner} ${tap} shot=${f}`);
      } catch (e) {
        fails++;
        R(`${tag}: FAIL crashed ${String(e.message).slice(0, 200)}`);
      }
    }
    await c.close();
  }
  R(`STEP3 pages: ${fails ? 'FAIL (' + fails + ')' : 'PASS'}`);
}

async function voice() {
  let fails = 0;
  for (const [w, h, app] of [
    [390, 844, false],
    [390, 844, true],
    [1280, 900, false],
  ]) {
    const tag = `V ${w}${app ? ' app' : ' web'}`;
    const c = await ctx(w, h, { phone: w < 500, sr: true });
    const p = await c.newPage();
    watch(p, tag);
    const q = app ? '?app=1' : '';
    try {
      // a) Listening…
      await p.goto(B + '/about/' + q, { waitUntil: 'load', timeout: 60000 });
      await p.waitForSelector('.hv-btn', { timeout: 15000 });
      await p.waitForTimeout(800);
      await p.evaluate(() => {
        window.__delay = 2500;
        window.__say = 'purple elephant banana telescope';
      });
      await p.click('.hv-btn');
      await p.waitForTimeout(500);
      const listen = await p.evaluate(() => {
        const card = document.querySelector('.hv-card');
        const r = card && card.getBoundingClientRect();
        return {
          k: (document.querySelector('.hv-k') || {}).textContent,
          did: (document.querySelector('.hv-did') || {}).textContent,
          on: !!document.querySelector('.hv-btn.on'),
          btns: card ? [...card.querySelectorAll('button')].map((b) => b.textContent.trim()).filter(Boolean) : [],
          box: r ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null,
          offScreen: r ? r.left < 0 || r.right > innerWidth + 0.5 : null,
        };
      });
      let f = shotName(tag + ' listening');
      await p.screenshot({ path: f });
      const okL = /Listening…/.test(listen.k || '') && !listen.offScreen;
      if (!okL) fails++;
      R(`${tag}: LISTENING ${JSON.stringify(listen)} -> ${okL ? 'PASS' : 'FAIL'} shot=${f}`);
      // b) gibberish -> not sure what to do
      await p
        .waitForFunction(() => /not sure what to do/i.test((document.querySelector('.hv-card') || {}).textContent || ''), null, { timeout: 8000 })
        .catch(() => {});
      const gib = await p.evaluate(() => {
        const card = document.querySelector('.hv-card');
        return {
          k: (document.querySelector('.hv-k') || {}).textContent,
          said: (document.querySelector('.hv-said') || {}).textContent,
          did: (document.querySelector('.hv-did') || {}).textContent,
          btns: card ? [...card.querySelectorAll('button')].map((b) => b.textContent.trim()).filter(Boolean) : [],
          ex: card ? [...card.querySelectorAll('.hv-ex li')].map((b) => b.textContent.trim()).slice(0, 6) : [],
        };
      });
      f = shotName(tag + ' gibberish');
      await p.screenshot({ path: f });
      const okG = /not sure what to do/i.test(gib.did || '') || /not sure/i.test(gib.k || '');
      if (!okG) fails++;
      R(`${tag}: GIBBERISH ${JSON.stringify(gib)} -> ${okG ? 'PASS' : 'FAIL'} shot=${f}`);
      // "What can I say?" in the card
      const wc = await p.$('.hv-card button:has-text("What can I say")');
      if (wc) {
        await wc.click();
        await p.waitForTimeout(600);
        const ls = await p.evaluate(() => [...document.querySelectorAll('.hv-card .hv-ex li, .hv-card li')].map((b) => b.textContent.trim()).slice(0, 8));
        R(`${tag}: WHATCANISAY list ${JSON.stringify(ls)} -> ${ls.length ? 'PASS' : 'FAIL'}`);
      } else R(`${tag}: WHATCANISAY button not in the not-sure card (info)`);
      await p.keyboard.press('Escape').catch(() => {});
      // c) read John 12 from the home page
      await p.goto(B + '/' + q, { waitUntil: 'load', timeout: 60000 });
      await p.waitForSelector('.hv-btn', { timeout: 15000 });
      await p.waitForTimeout(800);
      await p.evaluate(() => {
        window.__delay = 30;
        window.__say = 'read John 12';
      });
      const t0 = Date.now();
      await p.click('.hv-btn');
      let fb = '';
      for (let i = 0; i < 10; i++) {
        fb = await p.evaluate(() => ((document.querySelector('.hv-card') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 160)).catch(() => fb);
        if (/Opening/.test(fb)) break;
        await p.waitForTimeout(100);
      }
      await p.waitForURL(/\/bible\/.*JHN\/12/, { timeout: 15000 }).catch(() => {});
      await p.waitForSelector('#bxRead [data-v="1"]', { timeout: 30000 }).catch(() => {});
      await p.waitForTimeout(1500);
      const at = await p.evaluate(() => ({
        url: location.href,
        head: ((document.querySelector('#bxRead h1, #bxRead h2, .bx-ref, #bxRef') || {}).textContent || '').trim().slice(0, 60),
        v1: ((document.querySelector('#bxRead [data-v="1"]') || {}).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100),
      }));
      f = shotName(tag + ' read John 12');
      await p.screenshot({ path: f });
      const okJ = /\/bible\/.*JHN\/12/.test(at.url) && /Passover|Bethany/i.test(at.v1);
      if (!okJ) fails++;
      R(`${tag}: READ JOHN 12 feedback=${JSON.stringify(fb)} -> ${JSON.stringify(at)} in ${Date.now() - t0}ms -> ${okJ ? 'PASS' : 'FAIL'} shot=${f}`);
      // d) read John 12 while on /bible/ (John 3)
      await p.goto(B + '/bible/' + q + '#/KJV/JHN/3', { waitUntil: 'load', timeout: 60000 });
      await p.waitForSelector('#bxRead [data-v="16"]', { timeout: 30000 });
      await p.waitForTimeout(800);
      await p.evaluate(() => (window.__say = 'read John 12'));
      await p.click('.hv-btn');
      await p.waitForFunction(() => /JHN\/12/.test(location.hash), null, { timeout: 10000 }).catch(() => {});
      await p.waitForTimeout(1500);
      const at2 = await p.evaluate(() => ({
        url: location.href,
        did: ((document.querySelector('.hv-did') || {}).textContent || '').slice(0, 100),
        v1: ((document.querySelector('#bxRead [data-v="1"]') || {}).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80),
      }));
      await p.evaluate(() => window.HTG_PLAYER && window.HTG_PLAYER.pause()).catch(() => {});
      const okJ2 = /JHN\/12/.test(at2.url) && /Passover|Bethany/i.test(at2.v1);
      if (!okJ2) fails++;
      R(`${tag}: READ JOHN 12 inside Bible ${JSON.stringify(at2)} -> ${okJ2 ? 'PASS' : 'FAIL'}`);
    } catch (e) {
      fails++;
      R(`${tag}: FAIL crashed ${String(e.message).slice(0, 200)}`);
      await p.screenshot({ path: shotName(tag + ' crash') }).catch(() => {});
    }
    await c.close();
  }
  R(`STEP4 voice: ${fails ? 'FAIL (' + fails + ')' : 'PASS'}`);
}

(async () => {
  browser = await chromium.launch();
  await journeys();
  await pages();
  await voice();
  await browser.close();
  const pe = allErrs.filter((x) => / PAGEERROR /.test(x));
  R(`STEP5 page errors ${pe.length}: ${pe.length ? 'FAIL' : 'PASS'}`);
  [...new Set(pe)].slice(0, 20).forEach((x) => R('  ' + x));
  const ce = [...new Set(allErrs.filter((x) => !/ PAGEERROR /.test(x)))];
  R(`console errors (info) ${ce.length}`);
  ce.slice(0, 25).forEach((x) => R('  ' + x));
  R('done');
})();
