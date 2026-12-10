// Live check: voice commands (heartturn-site ffadb0153). Prints "R " lines.
// 1. desktop Chrome: the microphone button, "play Revelation 5" (a stand-in recognizer: no microphone on a runner)
// 2. the iPhone app (a stand-in HTGNative with the app's player): the button plays no web audio, the app is asked
// 3. a TV (HTGTV/ user agent): the microphone opens Say it; "play Revelation 5" typed and Enter opens Revelation 5
// 4. ?say=go to Psalm 23 opens Psalm 23
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const R = (...a) => console.log('R ' + a.join(' '));
const fakeSR = (words) => {
  window.__said = words;
  class SR {
    constructor() {
      this.lang = 'en-US';
      this.interimResults = false;
    }
    start() {
      const self = this;
      const ev = (k, x) => self['on' + k] && self['on' + k](Object.assign({ type: k }, x || {}));
      setTimeout(() => ev('start'), 50);
      setTimeout(() => ev('audiostart'), 80);
      setTimeout(() => ev('speechstart'), 300);
      const parts = window.__said.split(' ');
      parts.forEach((_, i) =>
        setTimeout(() => {
          const r = [{ transcript: parts.slice(0, i + 1).join(' '), confidence: 0.9 }];
          r.isFinal = i === parts.length - 1;
          ev('result', { results: [r], resultIndex: 0 });
        }, 400 + 250 * i)
      );
      setTimeout(() => ev('end'), 400 + 250 * parts.length + 300);
    }
    stop() {}
    abort() {}
  }
  Object.defineProperty(window, 'SpeechRecognition', { value: SR, configurable: true, writable: true });
  Object.defineProperty(window, 'webkitSpeechRecognition', { value: SR, configurable: true, writable: true });
};
(async () => {
  const browser = await chromium.launch();
  let fails = 0;
  const ok = (cond, what) => {
    R((cond ? 'PASS ' : 'FAIL ') + what);
    if (!cond) fails++;
  };
  // 1. desktop Chrome
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await c.addInitScript(fakeSR, 'play Revelation 5');
    const p = await c.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(B + '/bible/#/KJV/JHN/1');
    await p.waitForSelector('.hv-btn', { timeout: 20000 });
    await p.waitForTimeout(1500);
    await p.click('.hv-btn');
    await p.waitForFunction(() => /REV\/5$/.test(location.hash), null, { timeout: 15000 }).catch(() => {});
    const h = await p.evaluate(() => location.hash);
    const said = await p.evaluate(() => (document.querySelector('.hv-said') || {}).textContent || '');
    ok(/REV\/5$/.test(h), 'desktop Chrome: the microphone, “play Revelation 5” opens Revelation 5 (' + h + ', card ' + said + ')');
    await p.waitForTimeout(2500);
    const playing = await p.evaluate(() => {
      const a = window.HTG_PLAYER;
      return !!(a && !a.paused) || !!document.querySelector('.bx-lbar:not([hidden]), #bxListen:not([hidden]), [data-listen].on');
    });
    ok(playing, 'desktop Chrome: and Listen starts');
    await p.screenshot({ path: 'shots/1-desktop-rev5.png' });
    ok(!errs.length, 'desktop Chrome: no script errors ' + (errs[0] || ''));
    await c.close();
  }
  // 2. the iPhone app
  {
    const c = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 HTGApp/1.0',
    });
    await c.addInitScript(() => {
      window.__plays = 0;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.__plays++;
        return play.call(this);
      };
      window.__speech = [];
      const audio = {
        element: () => ({ play() {}, pause() {}, addEventListener() {}, removeEventListener() {} }),
        state: () => Promise.resolve({ state: 'idle' }),
        play: () => Promise.resolve({ state: 'playing' }),
        pause: () => Promise.resolve({}),
        stop: () => Promise.resolve({}),
        on() {},
      };
      Object.defineProperty(window, 'HTGNative', {
        value: Object.freeze({ platform: 'ios', audio, app: () => Promise.resolve({}), openSettings: () => Promise.resolve(true) }),
      });
      class SR {
        start() {
          window.__speech.push('start');
        }
        stop() {}
        abort() {}
      }
      Object.defineProperty(window, 'SpeechRecognition', { value: SR, configurable: true, writable: true });
      Object.defineProperty(window, 'webkitSpeechRecognition', { value: SR, configurable: true, writable: true });
    });
    const p = await c.newPage();
    for (const u of ['/interactive-bible/?app=1', '/bible/?app=1#/KJV/JHN/1', '/?app=1']) {
      await p.goto(B + u);
      await p.waitForSelector('.hv-btn', { timeout: 20000 });
      await p.waitForTimeout(1500);
      await p.evaluate(() => ((window.__plays = 0), (window.__speech = [])));
      await p.tap('.hv-btn').catch(() => p.click('.hv-btn'));
      await p.waitForTimeout(800);
      const r = await p.evaluate(() => ({ plays: window.__plays, speech: window.__speech.join() }));
      ok(r.plays === 0, 'iPhone app ' + u + ': the microphone (the first tap) plays no web audio (' + r.plays + ' plays)');
      ok(r.speech === 'start', 'iPhone app ' + u + ': the app’s recognizer is started (' + r.speech + ')');
    }
    await c.close();
  }
  // 3. a TV
  {
    const c = await browser.newContext({
      viewport: { width: 960, height: 540 },
      userAgent:
        'Mozilla/5.0 (Linux; Android 14; Google TV Streamer; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Safari/537.36 HTGApp/1.0.8 HTGTV/1',
    });
    const p = await c.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(B + '/bible/?app=1#/KJV/JHN/1');
    await p.waitForFunction(() => window.HTGTV && window.HTGVoice && window.HTGVoice.sayBox, null, { timeout: 20000 });
    await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelector('.hv-btn').focus());
    await p.keyboard.press('Enter');
    const open = await p
      .waitForFunction(() => {
        const d = document.querySelector('dialog.hv-say');
        return d && d.open && document.activeElement && document.activeElement.id === 'hvSayI';
      }, null, { timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    ok(open, 'TV: the microphone opens Say it, the box ready for the TV keyboard');
    await p.screenshot({ path: 'shots/3-tv-say-it.png' });
    await p.keyboard.type('play Revelation 5');
    await p.keyboard.press('Enter');
    await p.waitForFunction(() => /REV\/5$/.test(location.hash), null, { timeout: 15000 }).catch(() => {});
    const h = await p.evaluate(() => location.hash);
    ok(/REV\/5$/.test(h), 'TV: “play Revelation 5” opens Revelation 5 (' + h + ')');
    await p.waitForTimeout(2500);
    ok(await p.evaluate(() => !!(window.HTGBibleTV && HTGBibleTV.playing())), 'TV: and reads it aloud');
    await p.screenshot({ path: 'shots/3-tv-rev5.png' });
    // 4. ?say=
    await p.goto(B + '/bible/?app=1&say=go%20to%20Psalm%2023#/KJV/JHN/1');
    await p.waitForFunction(() => /PSA\/23$/.test(location.hash), null, { timeout: 15000 }).catch(() => {});
    const h2 = await p.evaluate(() => location.hash + ' ' + location.search);
    ok(/PSA\/23 /.test(h2 + ' ') && !/say=/.test(h2), '?say=go to Psalm 23 opens Psalm 23, and leaves the address (' + h2 + ')');
    ok(!errs.length, 'TV: no script errors ' + (errs[0] || ''));
    await c.close();
  }
  await browser.close();
  R(fails ? 'RESULT FAIL ' + fails : 'RESULT PASS');
  process.exit(fails ? 1 : 0);
})();
