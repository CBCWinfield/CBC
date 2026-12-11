// Live check of the Interactive Bible journey paths on heartturnglobal.org: the Jesus journey's dotted path must be
// realistic now — sea legs drawn straight across the Sea of Galilee (boat crossings), land legs routed around the water.
// Confirms the new journeys.js is live (sea/via data present), checks the geometry on the live data, loads the map in
// a real browser with no script errors, and screenshots a sea leg and a land leg. Run by GitHub Actions (chromium).
const { chromium } = require('playwright');
const fs = require('fs');
const R = (...a) => console.log('R ' + a.join(' '));
const SITE = 'https://www.heartturnglobal.org';

const LAKE = [
  [32.889, 35.628], [32.86, 35.646], [32.81, 35.652], [32.755, 35.63], [32.705, 35.585],
  [32.72, 35.54], [32.78, 35.515], [32.83, 35.52], [32.875, 35.56], [32.889, 35.6],
];
function pip(lat, lng, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const yi = poly[i][0], xi = poly[i][1], yj = poly[j][0], xj = poly[j][1];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function legPts(stops, i) {
  const st = stops[i], pts = [stops[i - 1].ll];
  (st.via || []).forEach((w) => pts.push(w));
  pts.push(st.ll);
  return pts;
}
function overLake(pts) {
  let total = 0; const segs = [];
  for (let s = 1; s < pts.length; s++) { const d = Math.hypot(pts[s][0] - pts[s - 1][0], pts[s][1] - pts[s - 1][1]); segs.push(d); total += d; }
  let hit = 0; const N = 300;
  for (let k = 0; k <= N; k++) {
    const want = (total * k) / N; let acc = 0, j = 1;
    while (j < pts.length && acc + segs[j - 1] < want) acc += segs[j++ - 1];
    if (j >= pts.length) j = pts.length - 1;
    const f = segs[j - 1] ? (want - acc) / segs[j - 1] : 0;
    if (pip(pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f, LAKE)) hit++;
  }
  return (hit / (N + 1)) * 100;
}

let bad = 0;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(String(e)));
  // 1) the Jesus journey data as it is served now
  await page.goto(SITE + '/interactive-bible/', { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.HTG_JOURNEYS, null, { timeout: 15000 }).catch(() => {});
  const data = await page.evaluate(() => {
    const j = window.HTG_JOURNEYS && window.HTG_JOURNEYS.jesus;
    if (!j) return null;
    const by = (n) => j.stops.findIndex((s) => s.n === n);
    return { stops: j.stops.map((s) => ({ n: s.n, ll: s.ll, sea: !!s.sea, via: s.via || null })), by: { gad: by('Country of the Gadarenes'), jer: by('Jerusalem (the temple cleansed)') } };
  });
  if (!data) { R('ERR Jesus journey data did not load'); process.exit(1); }
  const stops = data.stops;
  const okc = (c, m) => { if (!c) { bad++; R('FAIL ' + m); } else R('ok ' + m); };

  const gad = data.by.gad, jer = data.by.jer;
  okc(gad > 0 && stops[gad].sea === true, 'LIVE: Gadarenes crossing is a sea leg (straight across the water)');
  if (gad > 0) { const a = stops[gad - 1].ll, bq = stops[gad].ll; okc(pip((a[0] + bq[0]) / 2, (a[1] + bq[1]) / 2, LAKE), 'LIVE: Gadarenes leg midpoint is over the Sea of Galilee'); }
  okc(jer > 0 && stops[jer].via && stops[jer].via.length > 0, 'LIVE: Capernaum->Jerusalem is a land leg with waypoints');
  if (jer > 0) { const pct = overLake(legPts(stops, jer)); okc(pct < 9, 'LIVE: the land leg does not cut across the lake (' + pct.toFixed(1) + '% over water)'); }
  const seaN = stops.filter((s) => s.sea).length, viaN = stops.filter((s) => s.via).length;
  R('live Jesus journey: ' + seaN + ' sea legs, ' + viaN + ' land-routed legs');
  okc(seaN >= 5 && viaN >= 10, 'new journeys.js is deployed (routing data present)');

  // 2) the map draws with no script errors; screenshot a sea leg and a land leg
  try { fs.mkdirSync('probe/shots', { recursive: true }); } catch (e) {}
  for (const [stop, name] of [[gad + 1, 'sea-gadarenes'], [jer + 1, 'land-jerusalem']]) {
    await page.goto(SITE + '/interactive-bible/#jesus-' + stop, { waitUntil: 'load' });
    await page.waitForTimeout(4500);
    const buf = await page.screenshot({ path: 'probe/shots/jesus-' + name + '.png' });
    R('screenshot probe/shots/jesus-' + name + '.png');
    console.log('B64BEGIN ' + name);
    const bs = buf.toString('base64');
    for (let o = 0; o < bs.length; o += 4000) console.log('B64 ' + bs.slice(o, o + 4000));
    console.log('B64END ' + name);
  }
  okc(errs.length === 0, 'no script errors on the Interactive Bible (' + errs.slice(0, 3).join(' | ') + ')');

  await b.close();
  if (bad) { R('RESULT ' + bad + ' problem(s)'); process.exit(1); }
  R('RESULT journey paths are live and correct');
})().catch((e) => { R('ERR ' + e.message); process.exit(1); });
