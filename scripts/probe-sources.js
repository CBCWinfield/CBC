// What a store page gives for a book: JSON-LD, og tags, and where an ISBN search lands.
const isbns = process.argv.slice(2);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const get = async (url) => { const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,*/*;q=0.8', 'Accept-Language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(15000) }); return { status: r.status, url: r.url, text: await r.text() }; };
const SITES = {
  goodreads: (i) => `https://www.goodreads.com/book/isbn/${i}`,
  thriftbooks: (i) => `https://www.thriftbooks.com/browse/?b.search=${i}`,
  booktopia: (i) => `https://www.booktopia.com.au/book/${i}.html`,
  abebooks: (i) => `https://www.abebooks.com/servlet/SearchResults?isbn=${i}`,
  wob: (i) => `https://www.worldofbooks.com/search?q=${i}`,
};
(async () => {
  for (const i of isbns) for (const [n, f] of Object.entries(SITES)) {
    try {
      const p = await get(f(i));
      const lds = [...p.text.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1].trim()).filter((x) => /Book|Product/.test(x));
      const metas = [...p.text.matchAll(/<meta[^>]+(?:property|name)=["'](og:[a-z:]+|books:[a-z_]+|description)["'][^>]*content=["']([^"']{0,200})/gi)].map((m) => `${m[1]}=${m[2]}`);
      console.log(`\n### ${n} ${i} ${p.status} ${p.url}`);
      console.log('META ' + metas.slice(0, 8).join(' || '));
      for (const l of lds.slice(0, 2)) console.log('LD ' + l.replace(/\s+/g, ' ').slice(0, 1200));
      if (n === 'abebooks' || n === 'wob') {
        const idx = p.text.search(/listing-title|product-card|data-cy="listing|productTitle|"name":/);
        console.log('SNIP ' + p.text.slice(Math.max(0, idx - 200), idx + 800).replace(/\s+/g, ' '));
      }
    } catch (e) { console.log(`### ${n} ${i} ERR ${e.message}`); }
  }
})();
