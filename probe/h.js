'use strict';
const path = require('path');
const WT = '/home/claude/wt-tvdpad';
const { chromium } = require('playwright');
const TV_UA = 'Mozilla/5.0 (Linux; Android 14; Google TV Streamer; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Safari/537.36 HTGApp/1.0.8 HTGTV/1';
const OUT = process.cwd() + '/tvx-out/';
async function setup(w, h) {
  const site = { htg: process.env.HTG || 'https://www.heartturnglobal.org' };
  const browser = await chromium.launch();
  const c = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', userAgent: TV_UA });
  await c.route(/fonts\.googleapis|fonts\.gstatic|translate\.google|youtube|vimeo|googletagmanager|stripe\.com/, (r) => r.abort());
  await c.addInitScript(() => { try { localStorage.setItem('htg.setupSeen', '1'); localStorage.setItem('htg.bible.tour', '1'); } catch (e) {} });
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  return { site, browser, c, p, errs, close: async () => { await browser.close(); } };
}
async function info(p) {
  return p.evaluate(() => {
    const a = document.activeElement;
    if (!a || a === document.body) return { none: true };
    const r = a.getBoundingClientRect(), s = getComputedStyle(a);
    let ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 3) ? 'outline' + s.outlineWidth : '';
    if (/conic-gradient/.test(s.backgroundImage)) ring = ring || 'field'; if (/conic-gradient/.test(s.borderImageSource)) ring = 'border-image' + s.borderTopWidth; const lb = a.closest('label'); if (lb && a !== lb) { const q = getComputedStyle(lb, '::after'); if (q.content !== 'none' && /conic-gradient/.test(q.backgroundImage)) ring = 'label-rainbow' + q.borderTopWidth; }
    ['::before', '::after'].forEach((pe) => { const q = getComputedStyle(a, pe); if (q.content !== 'none' && /conic-gradient/.test(q.backgroundImage)) ring = 'rainbow' + q.borderTopWidth + pe; });
    return { tag: a.tagName, id: a.id, cls: (a.className && a.className.baseVal === undefined ? a.className : '').slice(0, 40), text: (a.getAttribute('aria-label') || a.textContent || a.value || '').trim().replace(/\s+/g, ' ').slice(0, 40), ring, verse: a.hasAttribute('data-tv-verse'), on: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth, r: [r.left, r.top, r.width, r.height].map(Math.round) };
  });
}
async function key(p, k, n = 1, log = true) {
  const out = [];
  for (let i = 0; i < n; i++) { await p.keyboard.press(k); await p.waitForTimeout(150); const f = await info(p); out.push(f); if (log) console.log(k, JSON.stringify(f)); }
  return out[out.length - 1];
}
// press dir until focus matches pred, max n
async function until(p, k, pred, n = 30) {
  for (let i = 0; i < n; i++) { const f = await key(p, k); if (pred(f)) return f; }
  return null;
}
const shot = (p, n) => p.screenshot({ path: OUT + n + '.png' });
module.exports = { setup, info, key, until, shot, OUT };
