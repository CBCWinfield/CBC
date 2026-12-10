const { chromium } = require('playwright');
const R = (...a) => console.log('R ' + a.join(' '));
const A = 'https://heartturn-accounts.onrender.com';
(async () => {
  const css = await (await fetch('https://www.heartturnglobal.org/heartturnacademy/?n=' + Date.now())).text();
  R('academy page links site.css', (css.match(/site\.css\?v=\d+/) || ['none'])[0], 'sw', (css.match(/sw-site\.js[^"']*/) || [''])[0]);
  const list = await (await fetch(A + '/bible/licensed/audio-bibles')).json().catch((e) => ({ err: String(e) }));
  const flat = JSON.stringify(list);
  const id = (flat.match(/"id":"([^"]+)"/) || [])[1];
  R('audio-bibles answer starts', flat.slice(0, 200), 'first id', id);
  if (id) {
    const r = await fetch(A + '/bible/licensed/audio-bibles/' + id + '/JHN/1');
    const t = await r.text();
    R('audio chapter', r.status, 'go:true?', /"go":\s*true/.test(t), t.slice(0, 200));
    const g = await fetch(A + '/bible/licensed/audio-bibles/' + id + '/JHN/1?go=1', { redirect: 'manual' });
    R('go=1 ->', g.status, (g.headers.get('location') || '').slice(0, 80));
  }
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } });
  await p.goto('https://www.heartturnglobal.org/heartturnacademy/languages/', { waitUntil: 'networkidle' });
  for (const name of ['My Studies', 'Course Catalog']) {
    const l = p.getByRole('link', { name }).first();
    const vis = (await l.count()) ? await l.isVisible() : 'none';
    const box = (await l.count()) ? await l.boundingBox() : null;
    R('1300', name, 'visible', vis, 'inside screen', box ? box.x >= 0 && box.x + box.width <= 1300 : 'no box');
  }
  await b.close();
})().catch((e) => { R('ERR', e); process.exit(1); });
