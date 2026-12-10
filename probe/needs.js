const { chromium } = require('playwright');
const R = (...a) => console.log('R ' + a.join(' '));
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.goto('https://www.heartturnglobal.org/give/?n=' + Date.now(), { waitUntil: 'networkidle' });
    const html = await p.content();
    R(w, 'page has $1,200 text:', /1,200/.test(await p.innerText('body')), 'needs section visible:', await p.isVisible('#needs'), 'built hidden attr:', /data-needs hidden/.test(html));
    R(w, 'give form visible:', await p.isVisible('#give, [data-give]'));
  }
  const j = await (await fetch('https://www.heartturnglobal.org/give/causes.json?n=' + Date.now())).json();
  R('causes.json hidden:', j.causes.map((c) => c.id + '=' + c.hidden).join(','));
  await b.close();
})().catch((e) => { R('ERR', e); process.exit(1); });
