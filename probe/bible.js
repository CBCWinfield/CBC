// Bible app in every language: live site (BASE) or a local copy routed in place of the site's origin (LOCAL=dir url)
const { chromium } = require(process.env.NODE_PATH + '/playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'https://www.heartturnglobal.org';
const ROUTE = process.env.ROUTE || ''; // e.g. http://127.0.0.1:8080 : serve the site's origin from here
const LANGS = (process.env.LANGS || 'es,ar,zh-CN,zh-TW,ko,ru,hi,ja,he,fr,de,pt,sw,ht,tl,vi,uk').split(',');
const MODES = (process.env.MODES || '390').split(','); // 390, 390app, 1280
const ONLY = (process.env.STEPS || '').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || 'shots';
fs.mkdirSync(SHOTS, { recursive: true });
const DEF = { en: 'KJV', es: 'spa_r09', 'zh-CN': 'cmn_cu1', 'zh-TW': 'cmn_cuv', ko: 'kor_old', vi: 'vie_1934', tl: 'tgl_wp', ar: 'arb_vdv', he: 'heb_mod', fr: 'fra_lsg', pt: 'por_blj', ru: 'rus_syn', uk: 'ukr_pan', hi: 'HINIRV', ja: 'jpn_kou', de: 'deu_l12', ht: 'hat_pds', sw: 'swh_bib' };
const SCRIPT = { ar: /[؀-ۿ]/, he: /[֐-׿]/, 'zh-CN': /[一-鿿]/, 'zh-TW': /[一-鿿]/, ja: /[぀-ヿ]/, ko: /[가-힯]/, ru: /[Ѐ-ӿ]/, uk: /[Ѐ-ӿ]/, hi: /[ऀ-ॿ]/ };
const UA_APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 HTGApp/1.0';
const out = [];
function R(...a) { const s = 'R ' + a.join(' '); console.log(s); out.push(s); }

async function vis(p, sel) {
  return p.evaluateHandle((sel) => [...document.querySelectorAll(sel)].find((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden'; }) || null, sel).then((h) => h.asElement());
}
async function clickVis(p, sel) { const e = await vis(p, sel); if (!e) throw new Error('no visible ' + sel); await e.click({ timeout: 5000 }); return e; }
async function closeAll(p) {
  await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(300);
  await p.evaluate(() => { const x = document.querySelector('#bxSheet:not([hidden]) .bx-x'); if (x) x.click(); const s = document.querySelector('#bxSel:not([hidden]) [data-act=clear]'); if (s) s.click(); const pc = document.querySelector('#bxPopScrim:not([hidden])'); if (pc) pc.click(); });
  await p.waitForTimeout(300);
}
const passOf = (p) => p.evaluate(() => (document.querySelector('#bxPass') || {}).textContent || '');
async function waitVerses(p, ms) { const t = Date.now(); while (Date.now() - t < ms) { const n = await p.evaluate(() => document.querySelectorAll('#bxRead [data-v]').length).catch(() => 0); if (n) return n; await p.waitForTimeout(500); } return 0; }
async function search(p, q) {
  let q1 = await vis(p, '#bxQ');
  if (!q1) { await clickVis(p, '[data-findopen]').catch(() => {}); await p.waitForTimeout(600); q1 = await vis(p, '#bxQ'); }
  if (!q1) throw new Error('no search box');
  await q1.fill(''); await q1.type(q, { delay: 10 }); await q1.press('Enter');
  await p.waitForTimeout(5000);
  return p.evaluate(() => ({ hash: location.hash, pass: (document.querySelector('#bxPass') || {}).textContent, res: [...document.querySelectorAll('.bx-res')].reduce((n, e) => n + (e.offsetParent ? e.children.length : 0), 0), sheet: (document.querySelector('#bxSheet:not([hidden])') || { getAttribute: () => '' }).getAttribute('data-kind'), find: ((document.querySelector('#bxFind') || {}).innerText || '').length, msg: ((document.querySelector('#bxFind .bx-msg, #bxSheet:not([hidden]) .bx-msg') || {}).innerText || '').slice(0, 60) }));
}

async function run(b, lang, mode) {
  const w = mode.startsWith('1280') ? 1280 : 390;
  const ctx = await b.newContext({ viewport: { width: w, height: w > 500 ? 900 : 844 }, userAgent: mode.endsWith('app') ? UA_APP : undefined, hasTouch: w < 500, isMobile: w < 500 });
  const host = new URL(BASE).hostname.replace(/^www\./, '');
  await ctx.addCookies([{ name: 'googtrans', value: '/en/' + lang, domain: '.' + host, path: '/' }]);
  if (ROUTE) await ctx.route(BASE + '/**', async (rt) => { const u = new URL(rt.request().url()); try { const r = await fetch(ROUTE + u.pathname + u.search); const body = Buffer.from(await r.arrayBuffer()); await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body }); } catch (e) { await rt.abort(); } });
  const p = await ctx.newPage(); const pass = () => passOf(p);
  const errs = [];
  p.on('pageerror', (e) => errs.push('PE ' + e.message.slice(0, 120)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|translate|gstatic|googleapis|ERR_/.test(m.text())) errs.push('CE ' + m.text().slice(0, 120)); });
  const tag = lang + ' ' + mode;
  const res = {};
  const step = async (name, fn) => { if (ONLY.length && !ONLY.includes(name)) return; const e0 = errs.length; try { const r = await fn(); res[name] = r.ok ? 'PASS' : 'FAIL'; R(tag, name, r.ok ? 'PASS' : 'FAIL', JSON.stringify(r.d || {}).slice(0, 300)); } catch (e) { res[name] = 'ERR'; R(tag, name, 'ERR', e.message.split('\n')[0].slice(0, 160)); } if (errs.length > e0) R(tag, name, 'errors', JSON.stringify(errs.slice(e0, e0 + 3))); };
  const shot = (n) => p.screenshot({ path: `${SHOTS}/${lang}-${mode}-${n}.jpg`, type: 'jpeg', quality: 45 }).catch(() => {});

  await p.addInitScript(() => { try { localStorage.setItem('htg.bible.tour', JSON.stringify({ done: 1, at: Date.now() })); } catch (e) {} });
  await p.goto(BASE + '/bible/?x=' + Date.now(), { waitUntil: 'load', timeout: 60000 }).catch((e) => R(tag, 'goto', e.message.slice(0, 80)));
  await step('open', async () => {
    const n = await waitVerses(p, 30000); await p.waitForTimeout(6000);
    await p.evaluate(() => { const k = document.querySelector('[data-tourskip]'); if (k) k.click(); });
    await p.evaluate(() => (location.hash = location.hash.replace(/\/[A-Z0-9]{3}\/\d+.*$/, '/JHN/3'))); await p.waitForTimeout(4000);
    const d = await p.evaluate((src) => { const t = [...document.querySelectorAll('#bxRead .v')].slice(0, 5).map((e) => e.innerText).join(' '); return { hash: location.hash, ver: (document.querySelector('#bxVer') || {}).textContent, pass: (document.querySelector('#bxPass') || {}).textContent, n: document.querySelectorAll('#bxRead [data-v]').length, html: document.documentElement.className.match(/translated-\w+/) + '', dir: getComputedStyle(document.querySelector('#bx') || document.body).direction, eng: /\b(the|and|God|that)\b/.test(t), script: src ? new RegExp(src).test(t) : null, len: t.length }; }, SCRIPT[lang] ? SCRIPT[lang].source : '');
    await shot('open');
    d.fid = await p.evaluate(async () => { try { const m = location.hash.match(/^#\/([^/]+)\/([A-Z0-9]{3})\/(\d+)/); const j = await (await fetch('https://bible.helloao.org/api/' + m[1] + '/' + m[2] + '/' + m[3] + '.json')).json(); const raw = (j.chapter.content.find((x) => x.type === 'verse' && x.number === 1) || {}).content || []; const rt = raw.map((x) => (typeof x === 'string' ? x : x.text || '')).join(' '); const el = document.querySelector('#bxRead [data-v="1"]'); const shown = [...el.childNodes].filter((n) => !(n.classList && n.classList.contains('vn'))).map((n) => n.textContent).join(''); const norm = (t) => t.normalize('NFC').replace(/[\s\p{P}]+/gu, '').toLowerCase(); const a = norm(rt), b = norm(shown); return { same: a === b, rawLen: a.length, shownLen: b.length, font: el.querySelectorAll('font').length }; } catch (e) { return 'err ' + e.message.slice(0, 50); } });
    return { ok: n > 0 && d.hash.includes(DEF[lang]) && !d.eng && d.script !== false, d };
  });
  const first = await pass();
  await step('nextprev', async () => {
    await clickVis(p, '#bxV-bible [data-go=next]'); await p.waitForTimeout(3000); const a = await pass(); const n1 = await p.evaluate(() => document.querySelectorAll('#bxRead [data-v]').length);
    await clickVis(p, '#bxV-bible [data-go=prev]'); await p.waitForTimeout(3000); const c = await pass();
    return { ok: a !== first && c === first && n1 > 0, d: { first, next: a, back: c, n1 } };
  });
  let localJohn = '';
  await step('picker', async () => {
    await closeAll(p); await clickVis(p, '#bxV-bible [data-open=books]'); await p.waitForTimeout(1000);
    if (!(await p.$('#bxSheetB .bx-bk'))) { await p.evaluate(() => document.querySelector('#bxSheetB [data-open=books]').click()); await p.waitForTimeout(1000); }
    const d = await p.evaluate(() => ({ kind: document.querySelector('#bxSheet').getAttribute('data-kind'), n: document.querySelectorAll('#bxSheetB .bx-bk').length, rom: ((document.querySelector('[data-bk=ROM]') || {}).innerText || '').trim(), jhn: ((document.querySelector('[data-bk=JHN]') || {}).innerText || '').trim(), romTr: !!(document.querySelector('[data-bk=ROM] font')) }));
    localJohn = d.jhn.replace(/\s*\d+$/, '');
    await p.evaluate(() => document.querySelector('#bxSheetB [data-bk=ROM]').click()); await p.waitForTimeout(800); await p.evaluate(() => document.querySelector('[data-goch="ROM.8"]').click()); await p.waitForTimeout(3500);
    d.after = await pass(); d.hash = await p.evaluate(() => location.hash);
    return { ok: d.n >= 66 && /\/ROM\/8/.test(d.hash), d };
  });
  await p.evaluate(() => (location.hash = location.hash.replace(/\/[A-Z0-9]{3}\/\d+.*$/, '/JHN/1'))); await p.waitForTimeout(3000);
  await step('searchLocal', async () => { const r = await search(p, localJohn + ' 3:16'); return { ok: /\/JHN\/3/.test(r.hash), d: { q: localJohn, ...r } }; });
  await closeAll(p);
  await step('searchEng', async () => { const r = await search(p, 'John 3:16'); return { ok: /\/JHN\/3/.test(r.hash), d: r }; });
  await closeAll(p);
  await step('searchWord', async () => {
    const word = await p.evaluate(() => { const el = document.querySelector('#bxRead [data-v="16"]') || document.querySelector('#bxRead [data-v]'); const t = [...el.childNodes].filter((n) => !(n.classList && n.classList.contains('vn'))).map((n) => n.textContent).join(''); const ws = t.match(/[\p{L}]+/gu) || []; let w = ws.sort((a, b) => b.length - a.length)[0] || ''; if (/[一-鿿぀-ヿ]/.test(w)) w = t.indexOf('神') >= 0 ? '神' : w.slice(0, 1); return w; });
    const r = await search(p, word); return { ok: r.res > 0, d: { wlen: word.length, ...r } };
  });
  await closeAll(p);
  await step('searchTopic', async () => { const r = await search(p, 'trinity'); await shot('topic'); return { ok: r.res > 0 || r.find > 200, d: r }; });
  await closeAll(p);
  await p.evaluate(() => (location.hash = location.hash.replace(/\/[A-Z0-9]{3}\/\d+.*$/, '/JHN/3'))); await p.waitForTimeout(3500);
  await step('tapWord', async () => {
    const pt = await p.evaluate(() => { const el = document.querySelector('#bxRead [data-v="16"]'); el.scrollIntoView({ block: 'center' }); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (n.parentNode.closest('.vn')) continue; const m = n.data.match(/[\p{L}]{2,}/u); if (!m) continue; const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + 1); const b = r.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; } return null; });
    if (!pt) throw new Error('no word');
    await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(3000);
    const d = await p.evaluate(() => { const pop = document.querySelector('#bxPop'); const sh = document.querySelector('#bxSheet:not([hidden])'); const t = (pop && !pop.hidden ? pop.innerText : '') + (sh ? sh.innerText : ''); return { pop: pop && !pop.hidden, sheet: sh && sh.getAttribute('data-kind'), greek: /[Ͱ-Ͽἀ-῿]/.test(t), heb: /[֐-׿]/.test(t), sel: !document.querySelector('#bxSel').hidden, strongs: /G\d{2,4}/.test(t) }; });
    await shot('tapword');
    return { ok: (d.pop || d.sheet) && d.greek, d };
  });
  await closeAll(p);
  await step('study', async () => {
    await clickVis(p, '#bxV-bible [data-study]'); await p.waitForTimeout(5000);
    const d = await p.evaluate(() => { const s = document.querySelector('#bxSide'); const sh = document.querySelector('#bxSheet:not([hidden])'); const t = (s && s.offsetParent ? s.innerText : '') + (sh ? sh.innerText : ''); return { side: !!(s && s.offsetParent), sheet: sh && sh.getAttribute('data-kind'), len: t.length, greek: /[Ͱ-Ͽ]/.test(t) }; });
    await shot('study');
    await clickVis(p, '#bxV-bible [data-study]').catch(() => {}); await p.waitForTimeout(500);
    return { ok: d.len > 100, d };
  });
  await closeAll(p);
  await step('compare', async () => {
    await clickVis(p, '#bxCmp'); await p.waitForTimeout(2000);
    const d = await p.evaluate(() => { const sh = document.querySelector('#bxSheet:not([hidden])'); return { kind: sh && sh.getAttribute('data-kind'), btns: sh ? sh.querySelectorAll('button').length : 0, kjv: sh ? /KJV|King James/.test(sh.innerText) : false }; });
    d.first = await p.evaluate(() => { const b = document.querySelector('#bxSheetB [data-ver]'); return b ? b.getAttribute('data-ver') : ''; }); const k = await p.$('#bxSheetB [data-ver="KJV"]');
    if (k) { await k.click(); await p.waitForTimeout(4000); } else { const any = await p.$$('#bxSheet button'); d.attrs = await p.evaluate(() => [...document.querySelectorAll('#bxSheet button')].slice(0, 6).map((b) => [...b.attributes].map((a) => a.name + '=' + a.value.slice(0, 15)).join(' '))); }
    d.c2 = await p.evaluate(() => document.querySelectorAll('#bxRead .c2').length); d.c2eng = await p.evaluate(() => /\b(the|and|God)\b/.test([...document.querySelectorAll('#bxRead .c2')].slice(0, 4).map((e) => e.innerText).join(' ')));
    await shot('compare');
    return { ok: d.c2 > 0 && d.c2eng, d };
  });
  await closeAll(p);
  await step('listen', async () => {
    await clickVis(p, '#bxV-bible [data-listen]'); await p.waitForTimeout(4000);
    const d = await p.evaluate(() => ({ toast: ((document.querySelector('#bxToast') || {}).innerText || '').slice(0, 100), play: !(document.querySelector('#bxPlay') || { hidden: true }).hidden, sheet: (document.querySelector('#bxSheet:not([hidden])') || { getAttribute: () => '' }).getAttribute('data-kind'), sheetT: ((document.querySelector('#bxSheet:not([hidden])') || {}).innerText || '').slice(0, 140) }));
    await shot('listen');
    await p.evaluate(() => { const s = document.querySelector('#bxPlay [data-stop], #bxPlay [data-pstop]'); if (s) s.click(); });
    return { ok: !!(d.toast || d.play || d.sheet), d };
  });
  await closeAll(p);
  await step('share', async () => {
    await p.evaluate(() => document.querySelector('#bxRead [data-vn="16"]').scrollIntoView({ block: 'center' }));
    await p.click('#bxRead [data-vn="16"]'); await p.waitForTimeout(1200);
    const ref = await p.evaluate(() => ((document.querySelector('#bxSel b') || {}).innerText || ''));
    await clickVis(p, '#bxSel [data-act=share]'); await p.waitForTimeout(4000);
    const d = await p.evaluate(() => { const sh = document.querySelector('dialog.hb[open]') || document.querySelector('#bxSheet:not([hidden])'); return { kind: sh && (sh.getAttribute('data-kind') || sh.className), img: sh ? sh.querySelectorAll('img,canvas').length : 0, t: sh ? sh.innerText.length : 0, txt: sh ? sh.innerText.replace(/\s+/g, ' ').slice(0, 0) : '', hasRef: sh ? sh.innerText : '' }; });
    d.refInShare = !!localJohn && d.hasRef.includes(localJohn); d.hasRef = d.hasRef.length;
    d.ref = ref;
    d.refLocal = !!localJohn && ref.includes(localJohn); await p.evaluate(() => { const g = document.querySelector('dialog.hb[open]'); if (g) g.close(); });
    await shot('share');
    return { ok: !!d.kind && d.refLocal && d.refInShare, d };
  });
  await closeAll(p);
  await step('highlightNote', async () => {
    await p.click('#bxRead [data-vn="16"]'); await p.waitForTimeout(1000);
    await clickVis(p, '#bxSel [data-hl]'); await p.waitForTimeout(800);
    const hl = await p.evaluate(() => /\bhl-/.test(document.querySelector('#bxRead [data-v="16"]').className));
    await closeAll(p);
    await p.click('#bxRead [data-vn="16"]'); await p.waitForTimeout(1000);
    await clickVis(p, '#bxSel [data-act=note]'); await p.waitForTimeout(1200);
    const ta = await p.$('textarea.bx-note'); let saved = false;
    if (ta) { await ta.fill('qa note ' + Date.now()); await p.waitForTimeout(1500); await closeAll(p); saved = await p.evaluate(() => Object.keys(localStorage).some((k) => (localStorage.getItem(k) || '').includes('qa note'))); }
    return { ok: hl && saved, d: { hl, ta: !!ta, saved } };
  });
  await closeAll(p);
  for (const v of ['more', 'plans', 'today']) {
    await step(v, async () => {
      await clickVis(p, '[data-bxv=' + v + ']').catch(async () => { await p.evaluate((v) => (location.hash = '#' + v), v); });
      await p.waitForTimeout(4000);
      const d = await p.evaluate((v) => { const s = document.querySelector('#bxV-' + v); return { shown: s && !s.hidden, len: s ? s.innerText.length : 0, btns: s ? s.querySelectorAll('button,a').length : 0 }; }, v);
      await shot(v);
      return { ok: d.shown && d.len > 200, d };
    });
  }
  // the toolbar in RTL: nothing off screen or overlapping
  await step('layout', async () => {
    await p.evaluate(() => (location.hash = location.hash.startsWith('#/') ? location.hash : '#/x/JHN/3')); await clickVis(p, '[data-bxv=bible]').catch(() => {}); await p.waitForTimeout(2500);
    const d = await p.evaluate(() => { const W = innerWidth; const off = [...document.querySelectorAll('#bxV-bible .bx-bar button, #bxV-bible .bx-bar input, .htg-lang-btn')].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { r, l: (e.getAttribute('aria-label') || e.className).slice(0, 20) }; }).filter((x) => x.r.right > W + 1 || x.r.left < -1).map((x) => x.l); return { off, sw: document.documentElement.scrollWidth, W, langBtn: !!document.querySelector('.htg-lang-btn') }; });
    await shot('layout');
    return { ok: !d.off.length && d.sw <= d.W + 1, d };
  });
  R(tag, 'SUMMARY', JSON.stringify(res), 'errors:', errs.length, JSON.stringify([...new Set(errs)].slice(0, 4)));
  await ctx.close();
  return res;
}
(async () => {
  const b = await chromium.launch();
  const jobs = []; for (const m of MODES) for (const l of LANGS) jobs.push([l, m]);
  const all = {}; let i = 0;
  const N = +(process.env.PAR || 4);
  await Promise.all(Array.from({ length: N }, async () => { while (i < jobs.length) { const [l, m] = jobs[i++]; try { all[l + ' ' + m] = await run(b, l, m); } catch (e) { R(l, m, 'CRASH', e.message.slice(0, 120)); } } }));
  R('MATRIX', JSON.stringify(all));
  fs.writeFileSync(SHOTS + '/bible-result.txt', out.join('\n'));
  await b.close();
})();
