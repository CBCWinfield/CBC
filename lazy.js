const fs = require('fs');
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
(async () => {
  const br = await chromium.launch();
  const c = await br.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await c.route(/^https:\/\/www\.heartturnglobal\.org\/[^?#]*\.(js|css)(\?|$)/, async (r) => {
    const f = 'after' + new URL(r.request().url()).pathname;
    if (fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript' });
    return r.continue();
  });
  await c.addCookies([{ name: 'googtrans', value: '/en/iw', domain: '.heartturnglobal.org', path: '/' }]);
  const p = await c.newPage();
  await p.goto(B + '/kids/#lesson/the-promise-of-a-saviour', { waitUntil: 'load' });
  await p.waitForTimeout(9000);
  // the Latin text left on the lesson page, by element
  const left = await p.evaluate(() => {
    const out = {}; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const s = n.nodeValue; const la = (s.match(/[A-Za-z]/g) || []).length; if (la < 3) continue; const e = n.parentElement; if (!e || !e.getClientRects().length) continue;
      const anc = e.closest('[class],[id]'); const k = e.tagName + ' in ' + (anc ? anc.tagName + '#' + anc.id + '.' + String(anc.className).slice(0, 40) : '') + (e.closest('.notranslate,[translate=no]') ? ' NOTR' : '') + ' y=' + Math.round(e.getBoundingClientRect().top);
      out[k] = out[k] || [0, s.trim().slice(0, 60)]; out[k][0] += la; }
    return Object.entries(out).sort((a, b) => b[1][0] - a[1][0]).slice(0, 15);
  });
  for (const l of left) console.log('R left ' + JSON.stringify(l));
  // where does Google translate newly added text: in view, off to the side, invisible in view
  await p.evaluate(() => {
    const mk = (id, css) => { const d = document.createElement('div'); d.id = id; d.style.cssText = css; d.innerHTML = '<p>The shepherd looked for the lost sheep until he found it.</p><h3>Coloring sheet</h3>'; document.body.appendChild(d); };
    mk('inview', 'position:fixed;left:10px;top:200px;width:600px;background:#fff;z-index:9');
    mk('offside', 'position:fixed;left:-10000px;top:0;width:7.8in');
    mk('hidden0', 'position:fixed;left:0;top:0;width:7.8in;opacity:0;z-index:-1;pointer-events:none');
    mk('clipped', 'position:fixed;left:0;top:0;width:7.8in;clip-path:inset(50%);pointer-events:none');
    mk('below', 'position:absolute;left:0;top:20000px;width:7.8in');
  });
  await p.waitForTimeout(6000);
  console.log('R where ' + JSON.stringify(await p.evaluate(() => ['inview', 'offside', 'hidden0', 'clipped', 'below'].map(id => id + ':' + document.getElementById(id).innerText.replace(/\s+/g, ' ').slice(0, 50)))));
  await br.close();
})().catch(e => { console.log('R FATAL ' + e); process.exit(1); });
