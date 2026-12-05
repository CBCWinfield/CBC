// Hit rate on church-library-type books: ISBNs gathered from AbeBooks publisher searches, then looked up
// with and without the bookstores (and without AbeBooks itself, which would always find its own books).
const I = require('../src/lib/isbn');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const page = async (u) => { const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: AbortSignal.timeout(15000) }); return { status: r.status, url: r.url, text: r.ok ? await r.text() : '' }; };
const QUERIES = ['pn=Thomas+Nelson&kn=gift', 'pn=Barbour&kn=devotional', 'pn=Harvest+House', 'pn=Bethany+House&kn=novel', 'pn=Love+Inspired', 'pn=DaySpring', 'pn=Christian+Art+Gifts', 'pn=Revell&kn=fiction', 'pn=Tyndale&kn=children', 'pn=Zondervan&kn=kids', 'pn=Multnomah', 'pn=B%26H&kn=bible+study'];
(async () => {
  const isbns = new Set();
  for (const q of QUERIES) {
    try {
      const p = await page(`https://www.abebooks.com/servlet/SearchResults?${q}&sortby=17&n=100121503`);
      const got = I.ldBooks(p.text).map((b) => String(b.isbn || '')).filter((x) => /^97[89]\d{10}$/.test(x));
      console.log(`harvest ${q}: ${got.length}`);
      got.slice(0, 6).forEach((x) => isbns.add(x));
    } catch (e) { console.log(`harvest ${q}: ERR ${e.message}`); }
  }
  const list = [...isbns];
  const noAbe = async (u) => (u.includes('abebooks') ? { status: 404, url: '', text: '' } : page(u));
  const none = async () => ({ status: 404, url: '', text: '' });
  const tally = { before: 0, stores_no_abe: 0, stores: 0 };
  for (const i of list) {
    const before = await I.lookup(i, { page: none }).catch(() => ({}));
    const mid = await I.lookup(i, { page: noAbe }).catch(() => ({}));
    const after = await I.lookup(i, { page }).catch(() => ({}));
    if (before.title) tally.before++;
    if (mid.title) tally.stores_no_abe++;
    if (after.title) tally.stores++;
    console.log(`${i} before=${before.title ? 'Y' : '-'} noAbe=${mid.title ? 'Y' : '-'} all=${after.title ? 'Y' : '-'} | ${after.title || ''} | ${after.author || ''} | ${after.publisher || ''} | pages=${after.pages || ''} yr=${after.published_year || ''} desc=${(after.description || '').length} cover=${after.cover_url ? 'Y' : '-'} | ${after.sources || ''}`);
  }
  console.log(`TOTAL ${list.length}: catalogs only ${tally.before}, + stores without AbeBooks ${tally.stores_no_abe}, + all stores ${tally.stores}`);
})();
