// Bing results for an ISBN from a cloud server, and whether the result pages themselves answer.
const isbns = process.argv.slice(2);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const get = async (url) => { const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,*/*;q=0.8', 'Accept-Language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(15000) }); return { status: r.status, url: r.url, text: await r.text() }; };
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#0?39;/g, "'").replace(/&nbsp;|&ensp;|&#183;/g, ' ').replace(/\s+/g, ' ').trim();
(async () => {
  for (const i of isbns) {
    for (const q of [`"${i}"`, `ISBN ${i}`]) {
      const r = await get(`https://www.bing.com/search?q=${encodeURIComponent(q)}&setlang=en-US&cc=US`);
      const items = r.text.split('<li class="b_algo"').slice(1).map((b) => {
        const a = b.match(/<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
        const p = b.match(/<p[^>]*>([\s\S]*?)<\/p>/) || b.match(/class="b_caption"[^>]*>([\s\S]*?)<\/div>/);
        return a ? { url: a[1].replace(/&amp;/g, '&'), title: strip(a[2]), snip: p ? strip(p[1]).slice(0, 200) : '' } : null;
      }).filter(Boolean);
      console.log(`\n=== ${i} q=${q} status=${r.status} results=${items.length}`);
      for (const it of items.slice(0, 8)) console.log(`  - ${it.title} | ${it.url.slice(0, 110)} | ${it.snip}`);
      if (q.startsWith('"')) for (const it of items.slice(0, 5)) {
        let u = it.url;
        try {
          if (/bing\.com\/ck\//.test(u)) { const m = u.match(/[?&]u=a1([^&]+)/); if (m) u = Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString(); }
          const p = await get(u);
          const og = (p.text.match(/property=["']og:title["'][^>]*content=["']([^"']{0,120})/i) || [])[1] || '';
          const ld = (p.text.match(/"@type"\s*:\s*"(Book|Product)"/) || [])[1] || '';
          console.log(`    fetch ${p.status} ${u.slice(0, 90)} len=${p.text.length} ld=${ld} isbn=${p.text.includes(i)} og="${og}"`);
        } catch (e) { console.log(`    fetch ERR ${u.slice(0, 90)} ${e.message}`); }
      }
    }
  }
  // AbeBooks result counts
  for (const i of isbns) {
    const r = await get(`https://www.abebooks.com/servlet/SearchResults?isbn=${i}`);
    const n = (r.text.match(/data-cy="listing-title"[^>]*>([\s\S]{0,150}?)</) || [])[1];
    console.log(`abebooks ${i} first listing: ${n ? strip(n) : '(none)'} | ${(r.text.match(/(\d[\d,]*) results?/) || [])[0] || ''}`);
  }
})();
