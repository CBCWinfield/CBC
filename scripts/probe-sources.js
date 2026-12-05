// Which book sites answer a cloud server (like Render) for an ISBN? Run on GitHub Actions; prints one line per try.
const isbns = process.argv.slice(2);
const to10 = (s) => { const c = s.slice(3, 12); let t = 0; for (let i = 0; i < 9; i++) t += Number(c[i]) * (10 - i); const k = (11 - (t % 11)) % 11; return c + (k === 10 ? 'X' : k); };
const SITES = {
  goodreads: (i) => `https://www.goodreads.com/book/isbn/${i}`,
  librarything: (i) => `https://www.librarything.com/isbn/${i}`,
  christianbook: (i) => `https://www.christianbook.com/apps/search?Ntt=${i}`,
  thriftbooks: (i) => `https://www.thriftbooks.com/browse/?b.search=${i}`,
  abebooks: (i) => `https://www.abebooks.com/servlet/SearchResults?isbn=${i}`,
  bookfinder: (i) => `https://www.bookfinder.com/isbn/${i}/`,
  isbnsearch: (i) => `https://isbnsearch.org/isbn/${i}`,
  isbndb: (i) => `https://isbndb.com/book/${i}`,
  biblio: (i) => `https://www.biblio.com/${i}`,
  bn: (i) => `https://www.barnesandnoble.com/s/${i}`,
  amazon: (i) => `https://www.amazon.com/dp/${to10(i)}`,
  ebay: (i) => `https://www.ebay.com/sch/i.html?_nkw=${i}`,
  bwb: (i) => `https://www.betterworldbooks.com/search/results?q=${i}`,
  gbooks_html: (i) => `https://books.google.com/books?vid=ISBN${i}`,
  worldcat: (i) => `https://search.worldcat.org/search?q=bn:${i}`,
  bing: (i) => `https://www.bing.com/search?q=%22${i}%22`,
  ddg: (i) => `https://html.duckduckgo.com/html/?q=%22${i}%22`,
  alibris: (i) => `https://www.alibris.com/booksearch?keyword=${i}`,
  bam: (i) => `https://www.booksamillion.com/search2?query=${i}`,
  directtextbook: (i) => `https://www.directtextbook.com/isbn/${i}`,
  bookscouter: (i) => `https://bookscouter.com/book/${i}`,
  ol_search: (i) => `https://openlibrary.org/search.json?q=${i}&fields=title,author_name`,
  walmart: (i) => `https://www.walmart.com/search?q=${i}`,
  mercari: (i) => `https://www.mercari.com/search/?keyword=${i}`,
  hpb: (i) => `https://www.hpb.com/search?q=${i}`,
  booktopia: (i) => `https://www.booktopia.com.au/book/${i}.html`,
  wob: (i) => `https://www.wob.com/en-us/search?q=${i}`,
  isbnplus: (i) => `https://isbnplus.com/${i}`,
};
const UA = { browser: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', plain: 'CBC-Library/1.0 (church lending library)' };
(async () => {
  for (const [name, f] of Object.entries(SITES)) {
    for (const i of isbns) {
      const url = f(i);
      let line;
      try {
        const res = await fetch(url, { headers: { 'User-Agent': UA.browser, Accept: 'text/html,application/json;q=0.9,*/*;q=0.8', 'Accept-Language': 'en-US,en;q=0.9' }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
        const t = await res.text();
        const title = ((t.match(/<title[^>]*>([\s\S]{0,140}?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim();
        const og = ((t.match(/property=["']og:title["'][^>]*content=["']([^"']{0,120})/i) || [])[1] || '');
        const ld = /application\/ld\+json/i.test(t) ? 'ld' : '';
        const hasIsbn = t.includes(i) ? 'isbn-in-page' : '';
        line = `${res.status} ${res.url.slice(0, 90)} len=${t.length} ${ld} ${hasIsbn} title="${title}" og="${og}"${name === 'ol_search' ? ' ' + t.slice(0, 160) : ''}`;
      } catch (e) { line = `ERR ${e.message}`; }
      console.log(`${name.padEnd(14)} ${i} ${line}`);
    }
  }
})();
