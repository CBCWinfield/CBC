'use strict';
// Book lookup by ISBN: Open Library and Google Books together (both free; GOOGLE_BOOKS_KEY is optional and only
// raises Google's daily limit). Used only by staff when adding books; it is not part of the Ask bar.
const rich = require('./richtext');

const UA = 'CBC-Library/1.0 (church lending library)';
// Digits and X only. A scanner reading the barcode with its price add-on (978… plus 2 or 5 digits) gives the ISBN first.
const clean = (s) => {
  let d = String(s || '').replace(/[^0-9Xx]/g, '').toUpperCase();
  if ((d.length === 15 || d.length === 18) && /^97[89]\d+$/.test(d)) d = d.slice(0, 13);
  return d;
};

function validIsbn(raw) {
  const s = clean(raw);
  if (s.length === 10) {
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += (s[i] === 'X' ? 10 : Number(s[i])) * (10 - i);
    return sum % 11 === 0 ? s : null;
  }
  if (s.length === 13 && /^\d+$/.test(s)) {
    let sum = 0;
    for (let i = 0; i < 13; i++) sum += Number(s[i]) * (i % 2 ? 3 : 1);
    return sum % 10 === 0 ? s : null;
  }
  return null;
}

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) return null;
  return res.json();
}

const CATEGORY_RULES = [
  [/commentar/i, 'Commentary'],
  [/devotion/i, 'Devotional'],
  [/prayer/i, 'Prayer'],
  [/grief|bereave|consolation|death/i, 'Grief & Comfort'],
  [/marriage|married|husband|wife/i, 'Marriage & Family'],
  [/parent|child rearing|families/i, 'Parenting'],
  [/prophec|eschatolog|revelation/i, 'Prophecy'],
  [/apologetic/i, 'Apologetics'],
  [/missions|missionar/i, 'Missions'],
  [/church history|reformation/i, 'Church History'],
  [/biograph/i, 'Biography'],
  [/hymn|worship|music/i, 'Music & Worship'],
  [/theolog|doctrin/i, 'Theology'],
  [/juvenile/i, 'Children'],
  [/young adult|teenager/i, 'Youth'],
  [/fiction/i, 'Fiction'],
  [/bible.*(study|criticism|introduction)/i, 'Bible Study'],
  [/^bibles?$|bible\. english/i, 'Bibles'],
  [/christian life|spiritual life|christianity/i, 'Christian Living'],
];

function guessCategory(subjects) {
  for (const [re, cat] of CATEGORY_RULES) if (subjects.some((s) => re.test(s))) return cat;
  return '';
}

// ---------- the two sources ----------
// Open Library: the record for this exact edition (pages, year), its subjects, and usually a good cover.
async function fromOpenLibrary(isbn13, get) {
  // Older books are often filed under their 10-digit ISBN only, so both are asked for.
  const keys = [isbn13, to10(isbn13)].filter(Boolean);
  const data = await get(`https://openlibrary.org/api/books?bibkeys=${keys.map((k) => `ISBN:${k}`).join(',')}&format=json&jscmd=data`);
  const key = data && keys.find((k) => data[`ISBN:${k}`]);
  const d = key && data[`ISBN:${key}`];
  if (!d) return null;
  const isbn = key;
  let description = '';
  let ed = null;
  try {
    ed = await get(`https://openlibrary.org/isbn/${isbn}.json`);
    description = textOf(ed && ed.description);
    if (!description && ed && ed.works && ed.works[0]) {
      const work = await get(`https://openlibrary.org${ed.works[0].key}.json`);
      description = textOf(work && work.description);
    }
  } catch { /* description is optional */ }
  description = description.replace(/\(\[source\]\[\d+\]\)|\[source\]\[\d+\]|\n\s*\[\d+\]: .*$/gm, '').replace(/-{3,}[\s\S]*$/, '').trim();
  return {
    title: d.title || '',
    subtitle: d.subtitle || '',
    authors: (d.authors || []).map((a) => a.name).filter(Boolean),
    publisher: ((d.publishers || [])[0] || {}).name || '',
    year: yearOf(d.publish_date),
    pages: Number(d.number_of_pages) || Number((String(d.pagination || '').match(/(\d{2,5})\s*p/) || [])[1]) || null,
    description,
    subjects: [...new Set([...(d.subjects || []).map((x) => x.name || x), ...((ed && ed.subjects) || [])].filter(Boolean))],
    cover: d.cover ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg` : '',
    // the edition record: its series ("Manga Bible ; 1"), and who illustrated it ("Kozumi Shinozawa (Illustrator)")
    series: ((ed && ed.series) || []).map((x) => String(x).replace(/\s*;\s*[\w.\s]*\d[\w.]*\s*$/, '').replace(/\.$/, '').trim()).filter(Boolean)[0] || '',
    illustrators: illustratorsOf([...((ed && ed.contributions) || []), (ed && ed.by_statement) || '', (d.by_statement) || '']),
  };
}
// "Kozumi Shinozawa (Illustrator)", "illustrated by Tim Jonke" → names
function illustratorsOf(list) {
  const out = [];
  for (const x of list) {
    const t = String(x || '');
    let m = t.match(/^(.+?)\s*\((illustrator|illustrations|ill\.)\)\s*$/i);
    if (m) { out.push(m[1].trim()); continue; }
    m = t.match(/illustrat(?:ed|ions)\s+by\s+([^;.\[\]]+)/i);
    if (m) m[1].split(/,\s*|\s+and\s+|\s*&\s*/).forEach((n) => n.trim() && out.push(n.trim()));
  }
  return [...new Set(out)];
}
const textOf = (x) => (typeof x === 'string' ? x : x && x.value ? String(x.value) : '');
const yearOf = (s) => { const y = (String(s || '').match(/\b(1[5-9]\d\d|20\d\d)\b/) || [])[1]; return y ? Number(y) : null; };

// The Library of Congress catalog (no key, and it answers servers): most books from American publishers are in it.
// Asked only when Open Library has nothing; its record is read like Open Library's (title, writers, publisher, year,
// pages, subjects, summary). Added 1 Dec 2026, when Google Books stopped answering lookups made without a key.
async function getText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/xml,text/xml' }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) return null;
  return res.text();
}
const xmlText = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/\s+/g, ' ').trim();
async function fromLoc(isbn13, getT = getText) {
  const keys = [isbn13, to10(isbn13)].filter(Boolean);
  for (const k of keys) {
    const x = await getT(`https://lx2.loc.gov/sru/lcdb?operation=searchRetrieve&version=1.1&query=bath.isbn%3D${k}&maximumRecords=1&recordSchema=mods`);
    if (!x || !/<mods[\s>]/.test(x)) continue;
    const mods = x.slice(x.search(/<mods[\s>]/));
    const one = (re) => { const m = mods.match(re); return m ? xmlText(m[1]) : ''; };
    const ti = (mods.match(/<titleInfo(?![^>]*type=)[^>]*>([\s\S]*?)<\/titleInfo>/) || [])[1] || '';
    const title = xmlText((ti.match(/<nonSort>([\s\S]*?)<\/nonSort>/) || [])[1] || '') + xmlText((ti.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
    if (!title) continue;
    const authors = [...mods.matchAll(/<name[^>]*type="personal"[^>]*>([\s\S]*?)<\/name>/g)]
      .filter((m) => !/<roleTerm[^>]*>(?!author|creator)[a-z ]+<\/roleTerm>/i.test(m[1]) || /author|creator/i.test(m[1]))
      .map((m) => xmlText(((m[1].match(/<namePart(?![^>]*type="date")[^>]*>([\s\S]*?)<\/namePart>/) || [])[1]) || ''))
      .map((n) => n.replace(/,\s*$/, '').replace(/^([^,]+),\s*(.+)$/, '$2 $1').trim())
      .filter(Boolean);
    const pagesTxt = one(/<extent>([\s\S]*?)<\/extent>/);
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    // "Downers Grove, IL : InterVarsity Press, 2021" → "InterVarsity Press"
    const pub = one(/<publisher>([\s\S]*?)<\/publisher>/).replace(/^[^:]*:\s*/, '').replace(/,?\s*(c|©)?\d{4}\.?$/, '').replace(/[,;:.]\s*$/, '').trim();
    return {
      title: cap(title.replace(/\s*[/:;]\s*$/, '')),
      subtitle: xmlText((ti.match(/<subTitle>([\s\S]*?)<\/subTitle>/) || [])[1] || '').replace(/\s*[/:;]\s*$/, ''),
      authors: [...new Set(authors)],
      publisher: pub,
      year: yearOf(one(/<dateIssued[^>]*>([\s\S]*?)<\/dateIssued>/)),
      pages: Number((pagesTxt.match(/(\d{2,5})\s*p/) || [])[1]) || null,
      description: one(/<abstract[^>]*>([\s\S]*?)<\/abstract>/),
      subjects: [...new Set([...mods.matchAll(/<topic>([\s\S]*?)<\/topic>/g)].map((m) => xmlText(m[1]).replace(/\.$/, '')).filter(Boolean))],
      cover: '',
      series: xmlText(((mods.match(/<relatedItem[^>]*type="series"[^>]*>[\s\S]*?<title>([\s\S]*?)<\/title>/) || [])[1]) || '').replace(/\s*;\s*[^;]*\d[^;]*$/, '').replace(/[.;,]\s*$/, ''),
      illustrators: [...mods.matchAll(/<name[^>]*type="personal"[^>]*>([\s\S]*?)<\/name>/g)]
        .filter((m) => /<roleTerm[^>]*>\s*(illustrator|ill\.)\s*<\/roleTerm>/i.test(m[1]))
        .map((m) => xmlText(((m[1].match(/<namePart(?![^>]*type="date")[^>]*>([\s\S]*?)<\/namePart>/) || [])[1]) || '').replace(/,\s*$/, '').replace(/^([^,]+),\s*(.+)$/, '$2 $1').trim())
        .filter(Boolean),
      audience: one(/<targetAudience[^>]*>([\s\S]*?)<\/targetAudience>/),
    };
  }
  return null;
}

// The publisher an ISBN was issued to, from its publisher prefix: for books no database has yet. Christian publishers
// the library buys from most; prefixes from the publishers' own ISBN blocks.
const PUBLISHERS = [
  ['9780785', 'Thomas Nelson'], ['9780840', 'Thomas Nelson'], ['9780718', 'Thomas Nelson'], ['97814002', 'Thomas Nelson'],
  ['97814003', 'Thomas Nelson'], ['97814041', 'Thomas Nelson'], ['9780849', 'Thomas Nelson (Word)'], ['9780310', 'Zondervan'],
  ['9780842', 'Tyndale House'], ['97814143', 'Tyndale House'], ['97814964', 'Tyndale House'], ['9780891', 'Crossway'],
  ['978158134', 'Crossway'], ['97814335', 'Crossway'], ['9780802', 'Moody Publishers'], ['9780801', 'Baker Books'],
  ['9780800', 'Revell'], ['9780764', 'Bethany House'], ['9780805', 'B&H Publishing'], ['97814336', 'B&H Publishing'],
  ['97815359', 'B&H Publishing'], ['9780830', 'InterVarsity Press'], ['9780825', 'Kregel Publications'],
  ['978087552', 'P&R Publishing'], ['978085151', 'Banner of Truth'],
];
function publisherOf(raw) {
  const d = to13(validIsbn(raw) || '') || '';
  const hit = PUBLISHERS.filter(([p]) => d.startsWith(p)).sort((a, b) => b[0].length - a[0].length)[0];
  return hit ? hit[1] : null;
}

// A Google web search for the ISBN, read by Gemini (Google's AI, which can search Google itself; free key from
// aistudio.google.com in GEMINI_API_KEY). Servers can't search Google directly (it blocks them, tested 1 Dec 2026),
// and many gift and ministry editions are in stores' listings but in no book database. The answer is kept only if
// Gemini actually searched, and says the ISBN matched; it is shown as "from a web search, check it".
const webNote = { last: '' };
// Did Gemini really run a Google search? Newer models report it in different fields (gemini-3.8-flash answered the
// Billy Graham book correctly on 1 Dec 2026 but the old check, which looked only at two fields, said it hadn't).
function searchedOf(c) {
  const g = c && (c.groundingMetadata || c.grounding_metadata);
  if (!g) return { searched: false, urls: [], keys: c ? `no grounding; candidate has ${Object.keys(c).join(',')}` : 'no candidate' };
  const arr = (k) => (Array.isArray(g[k]) ? g[k] : Array.isArray(g[k.replace(/[A-Z]/g, (x) => `_${x.toLowerCase()}`)]) ? g[k.replace(/[A-Z]/g, (x) => `_${x.toLowerCase()}`)] : []);
  const chunks = arr('groundingChunks');
  const urls = chunks.map((x) => (x && x.web && (x.web.title || x.web.uri)) || '').filter(Boolean);
  const searched = !!(chunks.length || arr('webSearchQueries').length || arr('groundingSupports').length || arr('retrievalQueries').length
    || g.searchEntryPoint || g.search_entry_point);
  return { searched, urls, keys: `grounding has ${Object.keys(g).join(',') || 'nothing'}` };
}
const normTitle = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
async function askModel(m, key, ask, post, deep) {
  let r;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(key)}`;
  const body = (thinking) => ({ contents: [{ parts: [{ text: ask }] }], tools: [{ google_search: {} }], generationConfig: { temperature: 0, ...(thinking ? { thinkingConfig: thinking } : {}) } });
  try {
    // Long thinking made the searches run past 80 seconds (1 Dec 2026); a short think is plenty to read a listing.
    // A model that doesn't take the setting is asked again without it.
    r = await post(url, body({ thinkingLevel: deep ? 'high' : 'minimal' }));
    if (r && r.error && r.error.code === 400) r = await post(url, body({ thinkingBudget: deep ? 8192 : 0 }));
    if (r && r.error && r.error.code === 400) r = await post(url, body(null));
  } catch (e) { return { m, note: `${m}: ${String((e && e.message) || e).slice(0, 120)}` }; }
  if (!r || r.error) return { m, note: `${m}: ${r && r.error ? `${r.error.code} ${String(r.error.message || '').slice(0, 120)}` : 'no answer'}` };
  const c = r.candidates && r.candidates[0];
  const s = searchedOf(c);
  const text = c && c.content && (c.content.parts || []).map((p) => p.text || '').join('');
  const brief = String(text || '').replace(/\s+/g, ' ').slice(0, 160);
  const note = `${m}: searched=${s.searched ? 'yes' : 'no'} (${s.keys}${s.urls.length ? `; sources ${s.urls.slice(0, 3).join(', ')}` : ''}); answer=${brief}`;
  const m2 = text && text.match(/\{[\s\S]*\}/);
  let j = null;
  try { j = m2 ? JSON.parse(m2[0]) : null; } catch { j = null; }
  return { m, note, j, searched: s.searched };
}
// deep: the "Retrieve this info from the internet" button, for a book the first lookup missed. Bigger models, more
// thinking, a search in several ways; it takes longer, and is cut off at 85 seconds (Cloudflare drops at 100).
async function fromWeb(isbn13, post = postJson, { deep = false, limitMs = deep ? 85000 : 0 } = {}) {
  // the library's Google key (GOOGLE_BOOKS_KEY) once the Gemini API is allowed on it, or a key of its own
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_BOOKS_KEY;
  if (!key) return null;
  const isbn10 = to10(isbn13) || '';
  const ask = `Use Google Search now to look up the book with ISBN ${isbn13}${isbn10 ? ` (ISBN-10 ${isbn10})` : ''}. ` +
    'Find the exact book that this ISBN belongs to, from a store, publisher or library listing that shows this ISBN. ' +
    'Answer with only one line of JSON and nothing else: {"found":true,"isbn_seen":"the ISBN as printed in the listing","title":"","subtitle":"","authors":[""],"publisher":"","year":0,"pages":0,"series":"","description":"one or two sentences from the listing"}. ' +
    (deep ? `Search more than one way: the ISBN-13, the ISBN-10, the ISBN with hyphens, and with words like "book" or "ISBN"; check stores such as Christianbook, Amazon, ThriftBooks, AbeBooks, Barnes & Noble, eBay and the publisher's own site. ` : '') +
    'If no listing shows this exact ISBN, answer {"found":false}. Never guess.';
  // Google retires model names (gemini-2.5-flash refused new keys on 1 Dec 2026). All are asked at once: one search
  // can take over a minute (the Michael Youssef book ran out of time on 1 Dec 2026), and the first good answer wins.
  const models = [...new Set([process.env.GEMINI_MODEL, 'gemini-3.8-flash', 'gemini-flash-latest', ...(deep ? ['gemini-3.8-pro', 'gemini-pro-latest'] : [])].filter(Boolean))];
  const usable = (a) => {
    const j = a && a.j;
    if (!j || !j.found || !j.title) return false;
    const seen = clean(j.isbn_seen || '');
    return !seen || seen === isbn13 || seen === isbn10;
  };
  const answers = [];
  const best = await new Promise((resolve) => {
    let left = models.length;
    if (limitMs) setTimeout(() => check(true), limitMs);
    const check = (final) => {
      const searched = answers.find((a) => a.searched && usable(a));
      if (searched) return resolve(searched);
      // no search reported: kept only when two models name the same book, with the same ISBN printed
      const plain = answers.filter((a) => usable(a) && clean(a.j.isbn_seen || '') && normTitle(a.j.title));
      const pair = plain.find((a, i) => plain.some((b, k) => k !== i && normTitle(b.j.title) === normTitle(a.j.title)));
      if (pair) return resolve(pair);
      // asked for by hand, with the book in hand to check against: one answer showing this exact ISBN will do
      if (final) resolve(deep ? plain[0] || null : null);
    };
    for (const m of models) {
      askModel(m, key, ask, post, deep).then((a) => { answers.push(a); left--; check(left === 0); }, () => { left--; check(left === 0); });
    }
  });
  webNote.last = answers.map((a) => a.note).join(' / ') + (best ? ` / kept ${best.m}` : '');
  if (!best) return null;
  const j = best.j;
  return {
    title: String(j.title).trim(), subtitle: String(j.subtitle || '').trim(), authors: (Array.isArray(j.authors) ? j.authors : [j.authors]).map((x) => String(x || '').trim()).filter(Boolean),
    publisher: String(j.publisher || '').trim(), year: Number(j.year) > 1400 ? Number(j.year) : null, pages: Number(j.pages) > 0 ? Number(j.pages) : null,
    series: String(j.series || '').trim(), description: String(j.description || '').trim(),
  };
}
async function postJson(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': UA }, body: JSON.stringify(body), signal: AbortSignal.timeout(75000) });
  return res.json();
}

// Google Books: usually the cleanest title, writers and publisher, and the publisher's description with its italics.
async function fromGoogle(isbn, get, given) {
  // isbn is the 13-digit form; Google matches either, and the right volume is picked by its identifiers below.
  // given: Google's answer fetched by the librarian's own browser (public/js/app.js). Google refuses servers that ask
  // without a key ("Quota exceeded", seen 1 Dec 2026 from cloud machines), but answers a person's browser.
  const key = process.env.GOOGLE_BOOKS_KEY ? `&key=${encodeURIComponent(process.env.GOOGLE_BOOKS_KEY)}` : '';
  const want = new Set([isbn, to13(isbn), to10(isbn)].filter(Boolean));
  const ids = (it) => ((it.volumeInfo && it.volumeInfo.industryIdentifiers) || []).map((x) => clean(x.identifier));
  const isbnIds = (it) => ids(it).filter((x) => /^(97[89])?\d{9}[\dX]$/.test(x));
  // Only a volume that lists this ISBN (13 or 10 digits) counts. A search for the bare number was tried on 1 Dec 2026
  // and taken out the same hour: for a book Google doesn't list, it finds old scanned reports whose pages happen to
  // contain those digits (the Billy Graham ISBN came back as "Monthly Air Force List").
  // (strict: the ISBN-10 search must find a volume listing the number; a lone result without ISBNs is trusted only
  // from the first, exact search, since the ISBN-10 search turned up an unrelated census report for 978-1-4041-2105-8)
  const pick = (list, strict) => {
    const items = (list && list.items) || [];
    return items.find((it) => ids(it).some((x) => want.has(x))) || (!strict && items.length === 1 && !isbnIds(items[0]).length ? items[0] : null);
  };
  let item = given && Array.isArray(given.items) ? pick(given) : null;
  const tries = [`isbn:${to13(isbn)}`, to10(isbn) && `isbn:${to10(isbn)}`].filter(Boolean);
  for (let i = 0; !item && i < tries.length; i++) {
    if (i === 0 && given && Array.isArray(given.items)) continue; // the browser already asked this one
    let list = null;
    try { list = await get(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(tries[i])}&maxResults=5${key}`); } catch { list = null; }
    item = pick(list, i > 0);
  }
  if (!item) return null;
  let v = item.volumeInfo || {};
  // the volume itself has the description with its formatting, and fuller subjects
  try {
    const full = item.id && await get(`https://www.googleapis.com/books/v1/volumes/${encodeURIComponent(item.id)}${key ? `?${key.slice(1)}` : ''}`);
    if (full && full.volumeInfo && full.volumeInfo.title) v = { ...v, ...full.volumeInfo };
  } catch { /* the list's copy will do */ }
  const img = v.imageLinks || {};
  const cover = (img.thumbnail || img.smallThumbnail || '').replace(/^http:/, 'https:').replace(/&edge=curl/, '');
  return {
    title: v.title || '',
    subtitle: v.subtitle || '',
    authors: (v.authors || []).filter(Boolean),
    publisher: v.publisher || '',
    year: yearOf(v.publishedDate),
    pages: Number(v.printedPageCount) || Number(v.pageCount) || null,
    description: htmlToText(v.description || ''),
    categories: (v.categories || []).filter(Boolean),
    mature: v.maturityRating === 'MATURE',
    cover: /^https:\/\/books\.google(usercontent)?\.com\//.test(cover) ? cover : '',
  };
}

// A description written in HTML → plain text, keeping italics and bold as *stars* (lib/richtext.js).
function htmlToText(h) {
  let s = rich.fromHtml(String(h || ''));
  s = s.replace(/<\s*br\s*\/?>/gi, '\n').replace(/<\/li>/gi, '\n').replace(/<\/(p|div|h[1-6]|blockquote|ul|ol)>/gi, '\n\n').replace(/<li[^>]*>/gi, '• ').replace(/<[^>]+>/g, '');
  s = s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;|&#x27;/g, "'")
    .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(Number(n))).replace(/&[a-z]+;/gi, ' ');
  return s.split('\n').map((l) => l.replace(/[ \t ]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// The form a book's ISBN is kept in: ISBN-13 when the number checks out (the barcode's number), else null.
const normalize = (raw) => {
  const s = validIsbn(raw);
  return s ? to13(s) : null;
};
// Both forms of one book's ISBN, for finding it however it was saved.
const forms = (raw) => {
  const s = validIsbn(raw);
  return s ? [...new Set([to13(s), to10(s)].filter(Boolean))] : [];
};

const to13 = (s) => {
  if (s.length !== 10) return s.length === 13 ? s : null;
  const core = '978' + s.slice(0, 9);
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(core[i]) * (i % 2 ? 3 : 1);
  return core + ((10 - (sum % 10)) % 10);
};
const to10 = (s) => {
  if (s.length !== 13 || !s.startsWith('978')) return s.length === 10 ? s : null;
  const core = s.slice(3, 12);
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(core[i]) * (10 - i);
  const c = (11 - (sum % 11)) % 11;
  return core + (c === 10 ? 'X' : String(c));
};

// ---------- tidying what comes back ----------
const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'nor', 'of', 'on', 'or', 'the', 'to', 'with']);
function titleCase(s) {
  return s.toLowerCase().split(/(\s+)/).map((w, i, all) => {
    if (/^\s+$/.test(w)) return w;
    const first = i === 0, last = i === all.length - 1;
    return !first && !last && SMALL.has(w) ? w : w.replace(/^([("'“‘]?)(\p{L})/u, (m, p, c) => p + c.toUpperCase());
  }).join('');
}
// Shouting or all lower case → Title Case; "The Shack:" → "The Shack"
function tidyTitle(s) {
  let t = String(s || '').replace(/\s+/g, ' ').replace(/\s*[/:;,.]\s*$/, '').trim();
  if (t.length > 3 && /\p{L}/u.test(t) && (t === t.toUpperCase() || t === t.toLowerCase())) t = titleCase(t);
  return t;
}
// "Rekindled (Fountain Creek Chronicles, Book 1)" → title "Rekindled", series "Fountain Creek Chronicles"
function splitSeries(title) {
  const m = /^(.+?)\s*[([]\s*([^()[\]]+?)(?:,|\s)\s*(?:book|bk\.?|vol\.?|volume|no\.?|#|number)\s*(\d+|[ivx]+|one|two|three|four|five|six|seven|eight|nine|ten)\s*[)\]]\s*$/i.exec(title);
  if (m) return { title: m[1].trim(), series: m[2].replace(/[,:]\s*$/, '').replace(/\s+series$/i, '').trim(), number: m[3] };
  const n = /^(.+?)\s*[([]\s*([^()[\]]+?\b(?:series|trilogy|chronicles|saga|collection))\s*[)\]]\s*$/i.exec(title);
  if (n) return { title: n[1].trim(), series: n[2].trim() };
  return { title };
}
// "Lucado, Max" → "Max Lucado"; drop "by" and repeats
function tidyAuthors(list) {
  const out = [];
  for (let a of list) {
    a = String(a || '').replace(/^\s*by\s+/i, '').replace(/\s*\((author|editor|illustrator|ed\.?)\)\s*$/i, '').replace(/\s+/g, ' ').trim();
    const m = /^([^,]+),\s*([^,]+)$/.exec(a);
    if (m && !/\b(jr|sr|ii|iii|iv|phd|md|dd)\.?$/i.test(m[2])) a = `${m[2]} ${m[1]}`;
    if (a && a === a.toUpperCase() && a.length > 3) a = titleCase(a);
    if (a && !out.some((x) => x.toLowerCase() === a.toLowerCase())) out.push(a);
  }
  return out;
}
const tidyPublisher = (p) => String(p || '').replace(/\s*[,;].*$/, '').replace(/\s+/g, ' ').trim();

const NOT_TAGS = /accessible|protected|lending|in library|overdrive|nyt:|^\d|large type|reading level|^(fiction|nonfiction|non-fiction|general|religion|christianity|english|american|literature|juvenile (fiction|nonfiction|literature)|young adult (fiction|nonfiction)|fiction in english|novels?)$/i;
function audiencesFrom(gb, subjects) {
  // Google's subjects are the publishers' own (BISAC); Open Library's are a mix, so they count only without Google's
  const list = gb && gb.categories && gb.categories.length ? gb.categories : subjects;
  if (list.some((s) => /young adult|^teen\b|teen (fiction|nonfiction|manga)|youth (fiction|nonfiction)|adolescen/i.test(s))) return ['Youth'];
  if (list.some((s) => /juvenile|children'?s (stories|literature|books)|picture books|board books/i.test(s))) return ['Children'];
  return [];
}

const webCache = new Map();
function webResult(isbn, web) {
  const d = web.description || '';
  return {
    isbn, title: web.title, subtitle: web.subtitle || '', series: web.series || '',
    short_description: ((d.match(/^[\s\S]{20,160}?[.!?](?=\s|$)/) || [])[0] || '').trim(),
    detail_illustrator: '', detail_reading_level: '', author: tidyAuthors(web.authors || []).join(', '),
    publisher: web.publisher || publisherOf(isbn) || '', published_year: web.year || null, pages: web.pages || null,
    description: d, category: '', subjects: [], audiences: [], audience: '', tags: '', cover_url: '',
    web: true, sources: 'a Google web search (check it against the book in hand)',
  };
}
// ---------- bookstores ----------
// Booksellers' pages, for the many church-library books (gift editions, older Christian fiction) that no free catalog
// lists. Tested from cloud servers on 4 Dec 2026: AbeBooks, Booktopia, ThriftBooks and Goodreads answer and carry
// the book in schema.org data; Amazon, Christianbook, eBay, Barnes & Noble, BookFinder and isbnsearch block servers.
const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
async function getPage(url) {
  const res = await fetch(url, { headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html,*/*;q=0.8', 'Accept-Language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(12000) });
  return { status: res.status, url: res.url, text: res.ok ? await res.text() : '' };
}
const decodeHtml = (t) => String(t || '').replace(/&quot;/g, '"').replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').trim();
// every schema.org Book or Product in a page, ItemLists opened up
function ldBooks(html) {
  const out = [];
  const walk = (x) => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) return x.forEach(walk);
    const t = [].concat(x['@type'] || []);
    if (t.includes('Book') || t.includes('Product')) out.push(x);
    if (x.itemListElement) walk(x.itemListElement);
    if (x.item) walk(x.item);
    if (x['@graph']) walk(x['@graph']);
  };
  for (const m of String(html || '').matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(m[1])); } catch { /* a broken block is skipped */ }
  }
  return out;
}
const nameOf = (x) => decodeHtml(typeof x === 'string' ? x : x && x.name);
function fromLd(b, exact) {
  const authors = [].concat(b.author || []).map(nameOf).flatMap((a) => (/,.*,/.test(a) ? a.split(/\s*,\s*(?=[A-Z])/).reduce((acc, x, i, all) => (i % 2 ? acc : acc.concat(all[i + 1] ? `${all[i + 1]} ${x}` : x)), []) : [a])).filter(Boolean);
  return {
    title: decodeHtml(b.name), authors, exact,
    publisher: exact ? nameOf(b.publisher) || nameOf(b.brand) : '',
    year: exact ? yearOf(b.datePublished || b.releaseDate) : null,
    pages: exact ? Number(b.numberOfPages) || null : null,
    description: decodeHtml(b.description),
    cover: typeof b.image === 'string' ? b.image : (b.image && (b.image.url || b.image[0])) || '',
  };
}
async function fromStores(isbn13, page = getPage) {
  const isbn10 = to10(isbn13);
  const same = (x) => [isbn13, isbn10].includes(clean(x || ''));
  const tries = [
    // AbeBooks: the listings for this ISBN, each with it
    page(`https://www.abebooks.com/servlet/SearchResults?isbn=${isbn13}`).then((p) => {
      const b = ldBooks(p.text).find((x) => same(x.isbn) || same(x.gtin13));
      return b && { ...fromLd(b, true), src: 'AbeBooks', cover: `https://pictures.abebooks.com/isbn/${isbn13}-us._SL300_.jpg` };
    }),
    // Booktopia: its book page is at the ISBN
    page(`https://www.booktopia.com.au/book/${isbn13}.html`).then((p) => {
      if (!p.url.includes(isbn13)) return null;
      const b = ldBooks(p.text).find((x) => same(x.productID) || same(x.isbn) || same(x.gtin13));
      return b && { ...fromLd(b, true), src: 'Booktopia' };
    }),
    // ThriftBooks: an ISBN search goes straight to the book; its page may show another edition's details
    page(`https://www.thriftbooks.com/browse/?b.search=${isbn13}`).then((p) => {
      if (!/\/w\//.test(p.url)) return null;
      const b = ldBooks(p.text)[0];
      return b && { ...fromLd(b, same(b.isbn)), src: 'ThriftBooks' };
    }),
    // Goodreads: /book/isbn/ goes to the book when it knows the number
    page(`https://www.goodreads.com/book/isbn/${isbn13}`).then((p) => {
      if (!/\/book\/show\//.test(p.url)) return null;
      const b = ldBooks(p.text).find((x) => same(x.isbn)) || null;
      return b && { ...fromLd(b, true), src: 'Goodreads' };
    }),
  ].map((x) => x.catch(() => null));
  const found = (await Promise.all(tries)).filter((x) => x && x.title);
  if (!found.length) return null;
  const exact = found.filter((x) => x.exact);
  const first = (k, list = found) => (list.find((x) => x[k] && (!Array.isArray(x[k]) || x[k].length)) || {})[k];
  const descs = found.map((x) => x.description).filter((d) => d && d.length >= 80).sort((a, b) => b.length - a.length);
  return {
    title: first('title', exact.length ? exact : found), subtitle: '', authors: first('authors') || [],
    publisher: first('publisher', exact) || '', year: first('year', exact) || null, pages: first('pages', exact) || null,
    description: (descs[0] || '').slice(0, 4000), subjects: [], series: '', illustrators: [],
    cover: first('cover', exact) || first('cover') || '',
    sources: [...new Set(found.map((x) => x.src))],
  };
}

async function lookup(raw, { get = getJson, getT = getText, google = null, deep = false, post = postJson, page } = {}) {
  // the bookstores are asked only in real use, not when a test hands in its own catalogs
  if (!page) page = get === getJson ? getPage : async () => ({ status: 404, url: '', text: '' });
  const typed = validIsbn(raw);
  if (!typed) return { error: isbnProblem(raw) };
  const isbn = to13(typed);
  const safe = (p) => p.catch(() => null);
  if (deep) {
    const web = await safe(fromWeb(isbn, post, { deep: true }));
    if (web && web.title) { webCache.set(isbn, { at: Date.now(), r: web }); return webResult(isbn, web); }
    const publisher = publisherOf(isbn);
    return { error: `The deeper internet search didn’t find this ISBN either. Check the number on the book, or type the details from the cover.`,
      publisher: publisher || '', search_url: `https://www.google.com/search?q=${encodeURIComponent('ISBN ' + isbn)}`, deep: true };
  }
  // Everything starts at once (faster, 1 Dec 2026): the catalogs, the Library of Congress, and the web search, which
  // is only waited for when no catalog has the book. A web answer is remembered a day, so a second copy is instant.
  const webP = webCache.has(isbn) && Date.now() - webCache.get(isbn).at < 24 * 3600 * 1000 ? Promise.resolve(webCache.get(isbn).r)
    : safe(fromWeb(isbn)).then((r) => { if (r && r.title) { webCache.set(isbn, { at: Date.now(), r }); if (webCache.size > 500) webCache.delete(webCache.keys().next().value); } return r; });
  const locP = safe(fromLoc(isbn, getT));
  const storesP = safe(fromStores(isbn, page));
  const [olFound, gb] = await Promise.all([safe(fromOpenLibrary(isbn, get)), safe(fromGoogle(isbn, get, google))]);
  // nothing from Open Library: the Library of Congress fills the same place
  // the Library of Congress: the whole record when Open Library has none, else whatever Open Library left blank
  // (Open Library often has no summary or page count; Google, which had them, no longer answers without a key)
  const loc = await locP;
  let ol = olFound || loc;
  if (olFound && loc) {
    ol = { ...olFound };
    for (const k of ['subtitle', 'publisher', 'year', 'pages', 'description', 'series', 'audience']) if (!ol[k] && loc[k]) ol[k] = loc[k];
    if (!(ol.illustrators || []).length) ol.illustrators = loc.illustrators;
    if (!ol.authors.length) ol.authors = loc.authors;
    ol.subjects = [...new Set([...(ol.subjects || []), ...(loc.subjects || [])])];
  }
  // the bookstores: the whole record when no catalog has the book, else the blanks (often the summary and cover)
  const st = await storesP;
  if (st && !ol && !gb) ol = st;
  else if (st) {
    const base = ol || {};
    ol = { title: '', subtitle: '', authors: [], subjects: [], illustrators: [], ...base };
    for (const k of ['publisher', 'year', 'pages', 'cover']) if (!ol[k] && st[k] && !(gb && k !== 'cover' && gb[k])) ol[k] = st[k];
    if (!ol.description && !(gb && gb.description) && st.description) ol.description = st.description;
    if (!(ol.authors || []).length && !(gb && gb.authors.length)) ol.authors = st.authors;
  }
  if (!ol && !gb) {
    // Last: a Google search through Gemini (free key, GEMINI_API_KEY), for books no database lists but stores do.
    const web = await webP;
    if (web && web.title) return webResult(isbn, web);
    const publisher = publisherOf(isbn);
    return {
      error: `No book database has this ISBN yet${publisher ? ` (the number belongs to ${publisher}, so that's filled in)` : ''}. Check the number and try again, search the web for it, or ask the site admin; the title can also be typed from the cover.`,
      publisher: publisher || '',
      search_url: `https://www.google.com/search?q=${encodeURIComponent('ISBN ' + isbn)}`,
    };
  }
  const pick = (...xs) => xs.find((x) => x != null && String(x).trim() !== '') ?? '';

  // the title from Google when it has one (cleaner), else Open Library's; a series in brackets moves to Series
  let title = tidyTitle(pick(gb && gb.title, ol && ol.title));
  let subtitle = tidyTitle(gb && gb.title ? gb.subtitle : ol && ol.subtitle);
  if (!subtitle) {
    // "Boundaries: When to Say Yes, How to Say No" in one line
    const at = title.indexOf(': ');
    if (at > 2 && at < title.length - 4) { subtitle = tidyTitle(title.slice(at + 2)); title = tidyTitle(title.slice(0, at)); }
  }
  const sp = splitSeries(title);
  title = sp.title;
  // Google often leaves the series off the title while Open Library has it in brackets
  let series = sp.series || (ol && ol.title ? splitSeries(tidyTitle(ol.title)).series : '') || (ol && ol.series) || '';
  if (!series && subtitle) {
    const s2 = splitSeries(`x (${subtitle.replace(/^\(|\)$/g, '')})`);
    if (s2.series) { series = s2.series; subtitle = ''; }
    else if (/^(book|volume)\s+\w+\s+(of|in)\s+the\s+/i.test(subtitle)) { series = subtitle.replace(/^(book|volume)\s+\w+\s+(of|in)\s+(the\s+)?/i, '').replace(/\s+series$/i, ''); subtitle = ''; }
  }

  const authors = tidyAuthors(gb && gb.authors.length ? gb.authors : ol ? ol.authors : []);
  const subjects = [...new Set([...(gb ? gb.categories.flatMap((c) => c.split(/\s*\/\s*/)) : []), ...(ol ? ol.subjects : [])]
    .map((x) => String(x).trim()).filter((x) => x && !/^general$/i.test(x)))];
  const olDesc = ol ? ol.description : '';
  const gbDesc = gb ? gb.description : '';
  // the publisher's description unless it's only a line and Open Library has a real one
  const description = (gbDesc && !(gbDesc.length < 80 && olDesc.length > 200) ? gbDesc : olDesc || gbDesc).slice(0, 4000);
  const audiences = audiencesFrom(gb, ol ? [...ol.subjects, ol.audience || ''] : []);
  // Reading Level: only what the catalogs say about the readers (a teen or children's book), never a guessed grade
  const readingLevel = audiences[0] === 'Youth' ? 'Teens (12 and up)' : audiences[0] === 'Children' ? 'Children' : '';
  // Short description: the description's first sentence, when it's short enough to sit under the title
  const firstSentence = (String(description).replace(/[*_]/g, '').match(/^[\s\S]{20,160}?[.!?](?=\s|$)/) || [])[0] || '';
  const illustrators = (ol && ol.illustrators) || [];
  const tags = [...new Set(subjects.filter((x) => x.length < 30 && !/,/.test(x) && !NOT_TAGS.test(x)).map((x) => x.toLowerCase()))].slice(0, 6).join(', ');

  return {
    isbn,
    title,
    subtitle,
    series,
    short_description: firstSentence.trim(),
    detail_illustrator: illustrators.join(', '),
    detail_reading_level: readingLevel,
    author: authors.join(', '),
    publisher: tidyPublisher(pick(gb && gb.publisher, ol && ol.publisher)),
    // this exact edition's year and pages, from Open Library's record of it when there is one
    published_year: pick(ol && ol.year, gb && gb.year),
    pages: pick(ol && ol.pages, gb && gb.pages),
    description,
    category: guessCategory(subjects),
    // all of them, for the category suggestions on the book screen
    subjects: subjects.filter((x) => !/accessible|protected|lending|in library|overdrive|nyt:|^\d/i.test(x)).slice(0, 30),
    audiences,
    audience: audiences[0] || '',
    tags,
    cover_url: pick(ol && ol.cover, gb && gb.cover),
    sources: [gb && 'Google Books', olFound && 'Open Library', loc && 'the Library of Congress', ...((st && st.sources) || [])].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1'),
  };
}

// Download a cover image. Only from Open Library, Google Books, the bookstores above, or the church's old website.
const IMAGE_HOSTS = ['covers.openlibrary.org', 'books.google.com', 'books.googleusercontent.com', 'www.cbcwinfield.com', 'cbcwinfield.com',
  // the bookstores' covers (fromStores)
  'pictures.abebooks.com', 'www.booktopia.com.au', 'i.thriftbooks.com', 'm.media-amazon.com', 'images-na.ssl-images-amazon.com'];
async function fetchCover(url, { maxBytes = 3 * 1024 * 1024 } = {}) {
  let u;
  try { u = new URL(url); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || !IMAGE_HOSTS.includes(u.hostname.toLowerCase())) return null;
  if (u.hostname === 'covers.openlibrary.org' && !u.searchParams.has('default')) u.searchParams.set('default', 'false');
  const res = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
  // Busy or broken server: throw so the cover finder tries again later. Missing image: give up.
  if (res.status === 429 || res.status >= 500) throw new Error(`server busy (${res.status})`);
  if (!res.ok) return null;
  const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!/^image\/(jpeg|jpg|png|webp|gif)$/.test(type)) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 800 || buf.length > maxBytes) return null;
  return { data: buf, type: type === 'image/jpg' ? 'image/jpeg' : type };
}

// Find a cover by title and author when there's no ISBN or old cover photo.
async function searchCover(title, author) {
  const words = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2);
  const q = new URLSearchParams({ title: String(title).slice(0, 120), limit: '8', fields: 'title,author_name,cover_i' });
  if (author) q.set('author', String(author).split(',')[0].slice(0, 80));
  let data = await getJson(`https://openlibrary.org/search.json?${q}`);
  if ((!data || !data.docs || !data.docs.length) && author) {
    q.delete('author');
    data = await getJson(`https://openlibrary.org/search.json?${q}`);
  }
  const want = words(title);
  const last = words(author).pop();
  for (const d of (data && data.docs) || []) {
    if (!d.cover_i) continue;
    const got = new Set(words(d.title));
    const overlap = want.filter((w) => got.has(w)).length / Math.max(1, want.length);
    const authorOk = !last || (d.author_name || []).some((a) => a.toLowerCase().includes(last));
    if (overlap >= 0.75 && authorOk) return `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`;
  }
  return null;
}

// Why a typed ISBN isn't one, in words the librarian can act on.
function isbnProblem(raw) {
  const d = clean(raw);
  if (!d) return 'Type or scan the ISBN first.';
  if (d.length !== 10 && d.length !== 13) return `That ISBN has ${d.length} digits. An ISBN has 10 or 13 (the 13-digit one is under the barcode).`;
  if (d.length === 13 && !/^97[89]/.test(d)) return 'That number doesn’t start with 978 or 979, so it isn’t an ISBN. It may be the store’s price barcode.';
  return 'That ISBN doesn’t check out, so a digit is probably mistyped. Check it against the back cover.';
}

module.exports = { webNote, publisherOf, fromWeb, fromStores, ldBooks,
  fromLoc, lookup, normalize, forms, isbnProblem, to13, to10, fetchCover, searchCover, validIsbn, htmlToText, splitSeries, tidyAuthors, tidyTitle };
