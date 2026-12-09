// Live check: book names in the reader's language (heartturn-site f8d72ee61, sw v3-217). Prints "R " lines.
const { chromium } = require('playwright');
const B = 'https://www.heartturnglobal.org';
const PHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const R = (...a) => console.log('R ' + a.join(' '));
const sizes = [
  [390, 844],
  [1280, 900],
];
const PAGES = ['/', '/interactive-bible/', '/kids/lessons/zacchaeus/', '/study/'];
const PLAN = { en: PAGES, es: PAGES, tl: ['/kids/lessons/zacchaeus/', '/study/'] };
let browser;
const ctx = async (w, h, lang) => {
  const c = await browser.newContext({
    viewport: { width: w, height: h },
    ...(w < 500 ? { userAgent: PHONE, isMobile: true, hasTouch: true } : {}),
  });
  await c.addInitScript(() => {
    try {
      localStorage.setItem('htg.setupSeen', '1');
    } catch (e) {}
  });
  if (lang !== 'en')
    await c.addCookies([
      { name: 'googtrans', value: '/en/' + lang, domain: '.heartturnglobal.org', path: '/' },
      { name: 'googtrans', value: '/en/' + lang, domain: 'www.heartturnglobal.org', path: '/' },
    ]);
  return c;
};
const EN_RE =
  /\b(Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation)\s+\d+:\d+/g;

async function run(lang, path, w, h) {
  const tag = `${lang} ${path} ${w}px`;
  const c = await ctx(w, h, lang);
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 300)));
  let bnStatus = null;
  p.on('response', (r) => {
    if (/\/booknames\.js/.test(r.url())) bnStatus = r.status() + ' ' + r.url().replace(B, '');
  });
  try {
    const t0 = Date.now();
    const resp = await p.goto(B + path + '?n=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(lang === 'en' ? 5000 : 12000);
    // scroll through so lazy parts render, then wait again
    await p.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 800) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 150));
      }
      window.scrollTo(0, 0);
    });
    await p.waitForTimeout(lang === 'en' ? 1500 : 5000);
    const info = await p.evaluate((src) => {
      const re = new RegExp(src, 'g');
      const spans = [...document.querySelectorAll('.htg-bref')];
      const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
      const sp = spans.map((s) => ({
        t: s.textContent.trim(),
        was: s.getAttribute('data-bwas'),
        nt: s.classList.contains('notranslate'),
        v: vis(s),
      }));
      // English references left in the visible text, outside the marked spans
      const left = [];
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = tw.nextNode())) {
        const el = n.parentElement;
        if (!el || el.closest('script,style,noscript,.htg-bref,input,textarea')) continue;
        if (!vis(el)) continue;
        const m = n.data.match(re);
        if (m) left.push(...m);
      }
      let sample = null;
      try {
        sample = window.HTGRefs ? HTGRefs.text('Luke 19:1-10 · Genesis 1:1 · John 3:16') : null;
      } catch (e) {
        sample = 'ERR ' + e.message;
      }
      return {
        refs: !!window.HTGRefs,
        cur: window.HTGLang && HTGLang.current ? HTGLang.current() : '?',
        sample,
        sp,
        left,
        htmlLang: document.documentElement.lang,
        gt: document.documentElement.className.includes('translated'),
      };
    }, EN_RE.source);
    const changed = info.sp.filter((s) => s.t.split(/\s+\d/)[0] !== (s.was || '').trim());
    R(
      `${tag}: http=${resp && resp.status()} load=${Date.now() - t0}ms lang=${info.cur} googleTranslated=${info.gt} HTGRefs=${info.refs} booknames.js=${bnStatus || 'not requested'}`,
    );
    R(`${tag}: HTGRefs.text sample -> ${JSON.stringify(info.sample)}`);
    R(
      `${tag}: ${info.sp.length} reference spans (${info.sp.filter((s) => s.v).length} visible, ${changed.length} renamed, ${info.sp.filter((s) => s.nt).length} notranslate)`,
    );
    R(
      `${tag}: examples ` +
        JSON.stringify(
          info.sp
            .filter((s) => s.v)
            .slice(0, 8)
            .map((s) => `${s.was} -> ${s.t}`),
        ),
    );
    const uniq = [...new Set(info.left)];
    R(`${tag}: English refs still visible outside spans: ${info.left.length} ${JSON.stringify(uniq.slice(0, 10))}`);
    R(`${tag}: page errors ${errs.length} ${errs.length ? JSON.stringify(errs.slice(0, 5)) : ''}`);
    await p.screenshot({ path: `shots/${lang}-${path.replace(/\W+/g, '_')}-${w}.png` }).catch(() => {});
    // scroll to first visible span for a screenshot of it
    const has = await p.evaluate(() => {
      const s = [...document.querySelectorAll('.htg-bref')].find((x) => x.getClientRects().length);
      if (s) s.scrollIntoView({ block: 'center' });
      return !!s;
    });
    if (has)
      await p.screenshot({ path: `shots/${lang}-${path.replace(/\W+/g, '_')}-${w}-ref.png` }).catch(() => {});
  } catch (e) {
    R(`${tag}: FAILED ${String(e.message || e).slice(0, 300)}`);
  }
  await c.close();
}

(async () => {
  browser = await chromium.launch();
  for (const [lang, pages] of Object.entries(PLAN))
    for (const path of pages) for (const [w, h] of sizes) await run(lang, path, w, h);
  await browser.close();
  R('done');
})();
