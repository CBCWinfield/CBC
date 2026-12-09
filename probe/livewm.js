// Live check: one word tapped, held or dragged over gets the verse menu (heartturn-site 95779f3, sw v3-224).
// Prints "R " lines.
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const PHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const R = (...a) => console.log('R ' + a.join(' '));
const CONFIGS = [
  { name: 'phone390', w: 390, h: 844, phone: true, q: '' },
  { name: 'app390', w: 390, h: 844, phone: true, q: '?app=1' },
  { name: 'web1280', w: 1280, h: 900, phone: false, q: '' },
];
const GREEK = /[Ͱ-Ͽἀ-῿]/;
let browser;

async function run(cf) {
  const tag = cf.name;
  const c = await browser.newContext({
    viewport: { width: cf.w, height: cf.h },
    serviceWorkers: 'block',
    ...(cf.phone ? { userAgent: PHONE, isMobile: true, hasTouch: true } : {}),
  });
  await c.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: B });
  await c.addInitScript(() => {
    try {
      localStorage.setItem('htg.setupSeen', '1');
    } catch (e) {}
  });
  const p = await c.newPage();
  const errs = [],
    cons = [],
    mp3 = [];
  p.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error') cons.push(m.text().slice(0, 200));
  });
  p.on('request', (q) => {
    if (/\.mp3/.test(q.url())) mp3.push(q.url().replace(/\?.*/, ''));
  });
  let shotN = 0;
  const shot = async (what) => {
    const f = `shots/${tag}-${String(++shotN).padStart(2, '0')}-${what}.png`;
    await p.screenshot({ path: f }).catch(() => {});
    return f;
  };
  const sleep = (ms) => p.waitForTimeout(ms);
  const toastWatch = () =>
    p.evaluate(() => {
      window.__toasts = [];
      const t = document.querySelector('#bxToast');
      if (t && !window.__tobs) {
        window.__tobs = new MutationObserver(() => window.__toasts.push(t.textContent));
        window.__tobs.observe(t, { childList: true, characterData: true, subtree: true, attributes: true });
      }
    });
  // a word of verse n in view: middle, start and end
  const word = (n, pick) =>
    p.evaluate(
      ([n, pick]) => {
        const v =
          document.querySelector('#bxRead .bx-text [data-v="' + n + '"]') ||
          document.querySelector('#bxRead [data-v="' + n + '"]');
        if (!v) return null;
        window.scrollTo({ top: window.scrollY + v.getBoundingClientRect().top - 260, behavior: 'instant' });
        const tw = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
        let t;
        while ((t = tw.nextNode())) {
          if (t.parentNode.closest('.vn, sup, .fn')) continue;
          let i = pick ? t.data.indexOf(pick) : -1,
            len = pick ? pick.length : 0;
          if (i < 0) {
            const m = /[A-Za-z]{4,}/.exec(t.data);
            if (!m) continue;
            i = m.index;
            len = m[0].length;
          }
          const r = document.createRange();
          r.setStart(t, i);
          r.setEnd(t, i + len);
          const q = r.getBoundingClientRect();
          window.__word = [t, i, len];
          return {
            w: t.data.substr(i, len),
            x: q.left + q.width / 2,
            y: q.top + q.height / 2,
            x0: q.left + 1,
            x1: q.right - 1,
          };
        }
        return null;
      },
      [n, pick || '']
    );
  const verseText = (n) =>
    p.evaluate((n) => {
      const v =
        document.querySelector('#bxRead .bx-text [data-v="' + n + '"]') ||
        document.querySelector('#bxRead [data-v="' + n + '"]');
      return v ? v.textContent.replace(/\s+/g, ' ').trim().slice(0, 140) : null;
    }, n);
  const menu = async () => {
    await p.waitForSelector('#bxPop:not([hidden])[data-kind="word"] [data-pop="copy"]', { timeout: 6000 }).catch(() => {});
    // wait for the Hebrew/Greek to arrive
    await p
      .waitForFunction(
        (src) => {
          const pop = document.querySelector('#bxPop:not([hidden])');
          return pop && new RegExp(src).test(pop.textContent);
        },
        GREEK.source,
        { timeout: 8000 }
      )
      .catch(() => {});
    return p.evaluate((src) => {
      const pop = document.querySelector('#bxPop');
      if (!pop || pop.hidden) return { open: false };
      const r = pop.getBoundingClientRect();
      const btns = [...pop.querySelectorAll('[data-pop]')]
        .filter((b) => b.getBoundingClientRect().width > 0)
        .map((b) => b.textContent.trim());
      const il = pop.querySelector('.bx-tw, .bx-pop-il');
      const g = (il ? il.textContent : pop.textContent).match(new RegExp(src + '+', 'g')) || [];
      return {
        open: true,
        kind: pop.getAttribute('data-kind'),
        head: (pop.querySelector('.bx-row, header, h3') || pop).textContent.replace(/\s+/g, ' ').trim().slice(0, 80),
        btns,
        greek: g.slice(0, 3),
        ilText: il ? il.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) : '',
        box: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)],
        offScreen: r.left < -1 || r.right > innerWidth + 1,
        vh: innerHeight,
        btnRects: [...pop.querySelectorAll('[data-pop]')]
          .filter((b) => b.getBoundingClientRect().width > 0)
          .map((b) => { const q = b.getBoundingClientRect(); return b.textContent.trim().slice(0, 6) + '@' + Math.round(q.top) + '-' + Math.round(q.bottom); }),
        ovf: getComputedStyle(pop).overflowY + ' sh=' + pop.scrollHeight + ' ch=' + pop.clientHeight + ' pos=' + getComputedStyle(pop).position,
        canScrollPage: document.documentElement.scrollHeight - innerHeight - scrollY,
      };
    }, GREEK.source);
  };
  const close = async () => {
    if (await p.$('#bxPop:not([hidden]) [data-popclose]')) await p.click('#bxPop:not([hidden]) [data-popclose]').catch(() => {});
    await p.evaluate(() => {
      getSelection().removeAllRanges();
      const c = document.querySelector('#bxSel:not([hidden]) [data-act="clear"]');
      if (c) c.click();
      if (window.HTG_PLAYER) window.HTG_PLAYER.pause();
    });
    await p.keyboard.press('Escape').catch(() => {});
    await sleep(900);
  };
  const tapWord = async (q) => {
    if (cf.phone) await p.touchscreen.tap(q.x, q.y);
    else await p.mouse.click(q.x, q.y);
  };
  const clip = () => p.evaluate(() => navigator.clipboard.readText().catch((e) => 'ERR ' + e.message));
  const MUST = ['Play from here', 'Note', 'Choose', 'Copy', 'Share', 'More'];
  const missing = (btns) => MUST.filter((x) => btns.indexOf(x) < 0);

  try {
    const t0 = Date.now();
    await p.goto(B + '/bible/' + cf.q + '#/KJV/JHN/1', { waitUntil: 'load', timeout: 60000 });
    await p.waitForSelector('#bxRead [data-v="7"]', { timeout: 30000 });
    await sleep(1500);
    const env = await p.evaluate(() => ({
      inApp: document.documentElement.classList.contains('in-app'),
      v7: !!document.querySelector('#bxRead [data-v="7"]'),
      sw: [...document.scripts].map((s) => s.src).find((s) => /bible\/app\.js/.test(s)),
    }));
    R(`${tag}: loaded in ${Date.now() - t0}ms in-app=${env.inApp} app.js=${env.sw}`);
    R(`${tag}: v6 text ${JSON.stringify(await verseText(6))}`);
    R(`${tag}: v7 text ${JSON.stringify(await verseText(7))}`);
    R(`${tag}: v9 text ${JSON.stringify(await verseText(9))}`);

    // A. tap one word in verse 7: menu + Hebrew/Greek, then Copy
    let q = await word(7, 'witness');
    R(`${tag}: A word ${JSON.stringify(q)}`);
    await tapWord(q);
    let m = await menu();
    let f = await shot('A-tap-word-v7');
    R(`${tag}: A tap word menu ${JSON.stringify(m)} shot=${f}`);
    R(`${tag}: A RESULT tap word: ${m.open && m.kind === 'word' && !missing(m.btns).length ? 'PASS' : 'FAIL missing ' + missing(m.btns || []).join(',')} greek=${m.greek && m.greek.length ? 'PASS ' + m.greek.join(' ') : 'FAIL'}`);
    if (m.open) {
      await toastWatch();
      await p.click('#bxPop [data-pop="copy"]');
      await sleep(600);
      const text = await clip();
      const toasts = await p.evaluate(() => window.__toasts || []);
      const ok = /John 1:7/.test(text) && /witness/i.test(text);
      R(`${tag}: COPY clipboard=${JSON.stringify(text)} toasts=${JSON.stringify(toasts)} -> ${ok ? 'PASS' : 'FAIL'}`);
      await shot('A-after-copy');
    }
    await close();

    if (process.env.QUICK) { await close(); await c.close(); return; }
    // B. tap word in verse 7, Choose
    q = await word(7, 'witness');
    await tapWord(q);
    m = await menu();
    if (m.open && m.btns.includes('Choose')) {
      await p.click('#bxPop [data-pop="choose"]');
      await sleep(500);
      const chosen = await p.evaluate(() => ({
        sel: [...document.querySelectorAll('#bxRead [data-v].sel')].map((e) => e.getAttribute('data-v')),
        bar: !document.querySelector('#bxSel').hidden && document.querySelector('#bxSel b') && document.querySelector('#bxSel b').textContent,
        words: getSelection().toString(),
        pop: !document.querySelector('#bxPop').hidden,
      }));
      f = await shot('B-choose-v7');
      const ok = chosen.sel.length && chosen.sel.every((x) => x === '7') && /1:7$/.test(chosen.bar || '');
      R(`${tag}: CHOOSE ${JSON.stringify(chosen)} -> ${ok ? 'PASS' : 'FAIL'} shot=${f}`);
    } else R(`${tag}: CHOOSE FAIL no menu ${JSON.stringify(m)}`);
    await close();

    // C. Play from here on a word in verse 7
    q = await word(7, 'witness');
    await tapWord(q);
    m = await menu();
    if (m.open && m.btns.includes('Play from here')) {
      await p.click('#bxPop [data-pop="play"]');
      await p.waitForFunction(() => document.querySelector('#bxRead .v.now'), null, { timeout: 15000 }).catch(() => {});
      await sleep(1500);
      const s = await p.evaluate(() => ({
        now: [...document.querySelectorAll('#bxRead .v.now')].map((e) => e.getAttribute('data-v')),
        t: window.HTG_PLAYER ? Math.round(window.HTG_PLAYER.currentTime * 10) / 10 : null,
        paused: window.HTG_PLAYER ? window.HTG_PLAYER.paused : null,
        bar: !!document.querySelector('#bxPlay') && !document.querySelector('#bxPlay').hidden,
        pop: !document.querySelector('#bxPop').hidden,
      }));
      f = await shot('C-play-from-v7');
      // verse 7 starts at 28.16 s in Anthony's John 1
      const ok = s.now[0] === '7' && s.t != null && s.t >= 27.5 && s.t <= 40;
      R(`${tag}: PLAY ${JSON.stringify(s)} mp3=${JSON.stringify([...new Set(mp3)].slice(0, 3))} -> ${ok ? 'PASS' : 'FAIL'} shot=${f}`);
      await sleep(3000);
      const s2 = await p.evaluate(() => ({
        now: [...document.querySelectorAll('#bxRead .v.now')].map((e) => e.getAttribute('data-v')),
        t: window.HTG_PLAYER ? Math.round(window.HTG_PLAYER.currentTime * 10) / 10 : null,
      }));
      R(`${tag}: PLAY 3s later ${JSON.stringify(s2)}`);
    } else R(`${tag}: PLAY FAIL no menu ${JSON.stringify(m)}`);
    await close();

    // D. long-press a word (verse 6)
    q = await word(6, 'sent');
    if (cf.phone) {
      const cdp = await c.newCDPSession(p);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: q.x, y: q.y }] });
      await sleep(500);
      // the phone chooses the word under a held finger, then cancels the page's touch
      await p.evaluate(() => {
        const [t, i, len] = window.__word;
        getSelection().setBaseAndExtent(t, i, t, i + len);
      });
      await sleep(300);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
      await cdp.detach();
    } else {
      await p.mouse.move(q.x, q.y);
      await p.mouse.down();
      await sleep(800);
      await p.mouse.up();
    }
    await sleep(700);
    m = await menu();
    f = await shot('D-long-press-v6');
    R(`${tag}: LONGPRESS menu ${JSON.stringify(m)} -> ${m.open && m.kind === 'word' && !missing(m.btns).length ? 'PASS' : 'FAIL'} shot=${f}`);
    await close();

    // D2. drag over exactly one word (1280 mouse) / handles on one word (phone: already D)
    if (!cf.phone) {
      q = await word(6, 'sent');
      await p.mouse.move(q.x0, q.y);
      await p.mouse.down();
      await p.mouse.move(q.x, q.y, { steps: 3 });
      await p.mouse.move(q.x1, q.y, { steps: 3 });
      await p.mouse.up();
      await sleep(800);
      m = await menu();
      f = await shot('D2-drag-one-word');
      R(`${tag}: DRAG1WORD menu ${JSON.stringify(m)} -> ${m.open && m.kind === 'word' && !missing(m.btns).length ? 'PASS' : 'FAIL'} shot=${f}`);
      await close();
    }

    // E. part of a verse (several words in verse 9)
    q = await word(9, 'true');
    const q2 = await word(9, 'lighteth');
    if (!cf.phone && q && q2 && Math.abs(q.y - q2.y) < 4) {
      await p.mouse.move(q.x0, q.y);
      await p.mouse.down();
      await p.mouse.move((q.x0 + q2.x1) / 2, q.y, { steps: 4 });
      await p.mouse.move(q2.x1, q2.y, { steps: 4 });
      await p.mouse.up();
    } else {
      await p.evaluate(() => {
        const v = document.querySelector('#bxRead .bx-text [data-v="9"]') || document.querySelector('#bxRead [data-v="9"]');
        const tw = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
        let t, a, b;
        while ((t = tw.nextNode())) {
          if (t.parentNode.closest('.vn, sup, .fn')) continue;
          if (!a && t.data.indexOf('true') >= 0) a = [t, t.data.indexOf('true')];
          if (t.data.indexOf('lighteth') >= 0) b = [t, t.data.indexOf('lighteth') + 8];
        }
        if (a && b) getSelection().setBaseAndExtent(a[0], a[1], b[0], b[1]);
      });
    }
    await sleep(1500);
    const bar = await p.evaluate(() => {
      const el = document.querySelector('#bxStool');
      const r = el && !el.hidden ? el.getBoundingClientRect() : null;
      return {
        sel: getSelection().toString().slice(0, 80),
        btns: [...document.querySelectorAll('#bxStool:not([hidden]) [data-st]')]
          .filter((b) => b.getBoundingClientRect().width > 0)
          .map((b) => b.textContent.trim()),
        box: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] : null,
        offScreen: r ? r.left < -1 || r.right > innerWidth + 1 : null,
        pop: !document.querySelector('#bxPop').hidden,
      };
    });
    f = await shot('E-part-of-verse9');
    const miss = ['Play from here', 'Choose', 'Note', 'Copy', 'Share'].filter((x) => bar.btns.indexOf(x) < 0);
    R(`${tag}: PARTVERSE ${JSON.stringify(bar)} -> ${miss.length ? 'FAIL missing ' + miss.join(',') : 'PASS'} shot=${f}`);
    if (!miss.length) {
      await p.click('#bxStool [data-st="copy"]');
      await sleep(600);
      R(`${tag}: PARTVERSE copy clipboard=${JSON.stringify(await clip())}`);
    }
    await close();

    // F. drag across two verses (9 to 10) still selects them
    const a9 = await word(9, 'true');
    const b10 = await word(10, 'world');
    if (!cf.phone && a9 && b10) {
      await word(9, 'true');
      const a = await word(9, 'true');
      const b = await p.evaluate(() => {
        const v = document.querySelector('#bxRead .bx-text [data-v="10"]') || document.querySelector('#bxRead [data-v="10"]');
        const tw = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
        let t;
        while ((t = tw.nextNode())) {
          if (t.parentNode.closest('.vn, sup, .fn')) continue;
          const i = t.data.indexOf('world');
          if (i < 0) continue;
          const r = document.createRange();
          r.setStart(t, i);
          r.setEnd(t, i + 5);
          const q = r.getBoundingClientRect();
          return { x: q.right - 1, y: q.top + q.height / 2 };
        }
      });
      await p.mouse.move(a.x0, a.y);
      await p.mouse.down();
      await p.mouse.move(a.x0 + 40, a.y + 10, { steps: 4 });
      await p.mouse.move(b.x, b.y, { steps: 8 });
      await p.mouse.up();
    } else {
      await p.evaluate(() => {
        const g = (n, w, end) => {
          const v = document.querySelector('#bxRead .bx-text [data-v="' + n + '"]') || document.querySelector('#bxRead [data-v="' + n + '"]');
          const tw = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
          let t;
          while ((t = tw.nextNode())) {
            if (t.parentNode.closest('.vn, sup, .fn')) continue;
            const i = t.data.indexOf(w);
            if (i >= 0) return [t, i + (end ? w.length : 0)];
          }
        };
        const a = g(9, 'true'),
          b = g(10, 'world', 1);
        if (a && b) getSelection().setBaseAndExtent(a[0], a[1], b[0], b[1]);
      });
    }
    await sleep(1500);
    const bar2 = await p.evaluate(() => ({
      sel: getSelection().toString().replace(/\s+/g, ' ').slice(0, 120),
      btns: [...document.querySelectorAll('#bxStool:not([hidden]) [data-st]')]
        .filter((b) => b.getBoundingClientRect().width > 0)
        .map((b) => b.textContent.trim()),
    }));
    f = await shot('F-drag-v9-v10');
    let cp = '';
    if (bar2.btns.includes('Copy')) {
      await p.click('#bxStool [data-st="copy"]');
      await sleep(600);
      cp = await clip();
    }
    const ok = bar2.sel.length > 20 && bar2.btns.includes('Copy') && /John 1:9.?10/.test(cp);
    R(`${tag}: DRAG2VERSES ${JSON.stringify(bar2)} copy=${JSON.stringify(cp)} -> ${ok ? 'PASS' : 'FAIL'} shot=${f}`);
    await close();

    R(`${tag}: page errors ${errs.length} ${JSON.stringify(errs.slice(0, 6))}`);
    R(`${tag}: console errors ${cons.length} ${JSON.stringify(cons.slice(0, 6))}`);
  } catch (e) {
    R(`${tag}: FAILED ${String(e.message || e).slice(0, 300)}`);
    await shot('crash');
    R(`${tag}: page errors ${errs.length} ${JSON.stringify(errs.slice(0, 6))}`);
  }
  await c.close();
}

(async () => {
  browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const cf of CONFIGS) await run(cf);
  await browser.close();
  R('done');
})();
