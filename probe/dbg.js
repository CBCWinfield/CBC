// debug: focus paths on the live site. node dbg.js W H
const H = require('./h.js');
const W = +process.argv[2], HH = +process.argv[3];
const tag = W + 'x' + HH;
const fmt = (f) => f.none ? 'NONE' : `${f.tag}#${f.id}.${(f.cls||'').slice(0,25)} "${f.text}" ${JSON.stringify(f.r)} ${f.ring}`;
async function path(p, keys, label) {
  for (const k of keys) { await p.keyboard.press(k); await p.waitForTimeout(200); console.log(label, k, fmt(await H.info(p))); }
}
(async () => {
  const s = await H.setup(W, HH); const p = s.p;
  const go = async (u) => { await p.goto('about:blank'); await p.goto(s.site.htg + u); await p.waitForFunction(() => window.HTGTV); await p.waitForTimeout(2500); };
  await go('/interactive-bible/?app=1');
  await H.shot(p, 'dbg-' + tag + '-ib');
  console.log('RAIL', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('#jmRail button')].map((b) => { const r = b.getBoundingClientRect(); return [b.dataset.rail || 'all', b.hidden, [r.left, r.top, r.width, r.height].map(Math.round), getComputedStyle(b).visibility]; }))));
  console.log('STAGE', JSON.stringify(await p.evaluate(() => { const o = {}; ['.jm-stage', '#jmRail', '.jm-ctl', '.jm-side', '.leaflet-control-container', '#jmMap', '.jm-map'].forEach((q) => { const e = document.querySelector(q); if (e) { const r = e.getBoundingClientRect(); o[q] = [r.left, r.top, r.width, r.height].map(Math.round); } }); return o; })));
  console.log('FOCUSABLES', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('a[href],button,input,select,[tabindex]')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return [e.tagName, (e.getAttribute('aria-label') || e.textContent || e.className || '').trim().slice(0, 22), [r.left, r.top, r.width, r.height].map(Math.round), e.getAttribute('tabindex')]; }).filter((x) => x[2][1] < innerHeight && x[2][1] + x[2][3] > 0))));
  await path(p, ['ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown'], 'TOURPATH');
  await H.shot(p, 'dbg-' + tag + '-ib-path');
  await go('/interactive-bible/?app=1');
  await path(p, ['ArrowDown', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight'], 'CMPPATH');
  // bible versions list
  await go('/bible/?app=1#/KJV/JHN/1');
  const vb = await p.evaluate(() => { const b = document.querySelector('.bx-ver'); if (b) { b.focus(); b.click(); return true; } return false; });
  await p.waitForTimeout(2500);
  console.log('VERLIST', vb, JSON.stringify(await p.evaluate(() => { const s = document.querySelector('#bxSheet:not([hidden]),#bxPop:not([hidden])'); if (!s) return null; return { id: s.id, heads: [...s.querySelectorAll('h2,h3,h4,summary,[role=heading]')].slice(0, 40).map((h) => h.textContent.trim().slice(0, 40)), n: s.querySelectorAll('button,a[href],input,select').length, first: [...s.querySelectorAll('button,a[href],input,select')].slice(0, 30).map((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30)) }; })));
  await H.shot(p, 'dbg-' + tag + '-versions');
  // say it path
  await go('/bible/?app=1#/KJV/JHN/1');
  console.log('MIC', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('[aria-label*="Voice command"]')].map((b) => { const r = b.getBoundingClientRect(); return [b.tagName, b.className, [r.left, r.top, r.width, r.height].map(Math.round), getComputedStyle(b).position]; }))));
  await path(p, ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight'], 'SAYPATH');
  await H.shot(p, 'dbg-' + tag + '-say');
  await s.browser.close();
})().catch((e) => { console.log('ERR', e.stack); process.exit(0); });
