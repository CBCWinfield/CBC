// Live check: "Jesus' Next Stops" (the second-coming continuation of the Jesus journey) must be served on the real
// site — the journey data the app and map read, the chapter index that surfaces the About map, the public journey page,
// and each stop's share page. Prints R lines; exits 1 if anything is missing.
const { chromium } = require('playwright');
const R = (...a) => console.log('R ' + a.join(' '));
const bust = () => '?n=' + Date.now();
const SITE = 'https://www.heartturnglobal.org';
const NAMES = [
  'Coming on the clouds from heaven',
  'Setting foot on the Mount of Olives',
  'Marching in the storms of the south',
  'Armageddon',
];

(async () => {
  let bad = 0;
  const need = (cond, msg) => {
    R(cond ? 'ok  ' : 'FAIL', msg);
    if (!cond) bad++;
  };

  // 1) The journey data the app's About map and the interactive map read.
  const js = await (await fetch(SITE + '/bible/journeys.js' + bust())).text();
  need(/Jesus’ Next Stops|Jesus' Next Stops/.test(js), 'journeys.js has the "Jesus Next Stops" leg');
  for (const n of NAMES) need(js.indexOf(n) >= 0, 'journeys.js has stop: ' + n);
  need(js.indexOf("'ZEC 9:14'") >= 0 || js.indexOf('"ZEC 9:14"') >= 0, 'journeys.js cites ZEC 9:14');
  need(js.indexOf("'REV 16:16'") >= 0 || js.indexOf('"REV 16:16"') >= 0, 'journeys.js cites REV 16:16');

  // 2) The chapter index that makes the About map offer the journey on the new chapters.
  const ix = await (await fetch(SITE + '/bible/journey-chapters.json' + bust())).json();
  need(ix.ZEC && ix.ZEC.includes(9), 'journey-chapters.json surfaces ZEC 9');
  need(ix.DAN && ix.DAN.includes(7), 'journey-chapters.json surfaces DAN 7');
  need(ix.REV && ix.REV.includes(16), 'journey-chapters.json surfaces REV 16');

  // 3) The public journey page lists the four stops, in order, marked "Still to come", each with its references.
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await p.goto(SITE + '/journeys/jesus/' + bust(), { waitUntil: 'load' });
  const html = await p.content();
  let last = -1;
  for (const n of NAMES) {
    const at = html.indexOf('<h3>' + n);
    need(at > last, 'journeys/jesus/ shows "' + n + '" in order');
    last = at;
  }
  for (const r of ['Acts 1:11', 'Daniel 7:13', 'Matthew 24:30', 'Revelation 1:7', 'Zechariah 14:4', 'Zechariah 9:14', 'Revelation 16:16'])
    need(html.indexOf(r) >= 0, 'journeys/jesus/ cites ' + r);
  need((html.match(/Still to come/g) || []).length >= 4, 'journeys/jesus/ marks the stops "Still to come"');

  // 4) Each stop has its own live share page (jesus/58..61), titled and in order.
  for (let i = 0; i < NAMES.length; i++) {
    const res = await fetch(SITE + '/interactive-bible/s/jesus/' + (58 + i) + '/' + bust());
    const raw = await res.text();
    need(res.status === 200 && raw.indexOf('<title>' + NAMES[i] + ' ·') >= 0, 'share page ' + (58 + i) + ' = "' + NAMES[i] + '"');
  }

  await b.close();
  R('RESULT', bad === 0 ? 'ALL LIVE CHECKS PASSED' : bad + ' live check(s) failed');
  if (bad) process.exit(1);
})().catch((e) => {
  R('ERR', e);
  process.exit(1);
});
