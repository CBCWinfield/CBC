'use strict';
// The church website. Pages live under /site; on cbcwinfield.org they answer at the root.
const db = require('../db');
const security = require('../lib/security');
const mailer = require('../lib/mailer');
const { esc, html } = require('../lib/html');
const Share = require('../share');
const { pushTo } = require('../notify');
const { users } = require('../models');
const { clean } = require('../routes/guards');
const yt = require('../lib/youtube');
const V = require('./views');
const C = require('./content');
const { seasonFor, styleFor } = require('./season');
const logos = require('./partner-logos');

const SITE_HOSTS = (process.env.SITE_HOSTS || 'cbcwinfield.org,www.cbcwinfield.org').split(',').map((h) => h.trim().toLowerCase());
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const baseFor = (req) => (SITE_HOSTS.includes(String(req.headers.host || '').split(':')[0].toLowerCase()) ? '' : '/site');

// Each page's picture when its link is shared or previewed (src/share.js); pages not listed use the homepage's.
const SHARE_FOR = { '/ride': 'ride', '/partners': 'partners' };
function show(req, res, page, view, { title, desc, status = 200, season, storyStyle, share, shareTitle } = {}) {
  const here = req.path.replace(/^\/site/, '') || '/';
  res.status(status);
  res.setHeader('Cache-Control', 'no-cache');
  res.send(V.layout({ title, desc, page, body: view.body, head: view.head, base: baseFor(req), season: season || seasonFor(req.query), storyStyle: storyStyle || styleFor(req.query), share: share || SHARE_FOR[here] || page, shareTitle, path: here }).toString());
}

async function saveInquiry(kind, v, { to } = {}) {
  const row = await db.one(`INSERT INTO site_inquiries (kind, name, email, phone, topic, message) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`, [kind, v.name, v.email, v.phone || null, v.topic || null, v.message || null]);
  const label = kind === 'serve' ? `Volunteer: ${v.topic || 'anywhere'}` : kind === 'ride' ? 'Bus ride request' : v.topic || 'Website message';
  try {
    await mailer.send({
      to: to || C.CHURCH.email, libraryName: 'Central Baptist Church website', subject: `${label} from ${v.name}`, heading: label,
      paragraphs: [
        `<strong>${esc(v.name)}</strong>${v.email ? `<br><a href="mailto:${esc(v.email)}">${esc(v.email)}</a>` : ''}${v.phone ? `<br>${esc(v.phone)}` : ''}`,
        v.message ? esc(v.message).replace(/\n/g, '<br>') : '',
        'Reply to this email to answer them directly.',
      ],
      button: { label: 'See all website messages', url: `${C.CHURCH.app}/checkin/inquiries` },
    });
  } catch (err) { console.error('Website message email failed:', err.message); }
  const admins = await users.checkinAdmins();
  if (admins.length) pushTo(admins.map((a) => a.id), { title: label, body: `${v.name}: ${(v.message || v.email).slice(0, 120)}`, url: '/checkin/inquiries' }).catch(() => {});
  return row;
}

function readForm(b) {
  return { name: clean(b.name, 120), email: clean(b.email, 200).toLowerCase(), phone: clean(b.phone, 40), topic: clean(b.topic, 120), message: clean(b.message, 3000) };
}

module.exports = (app) => {
  const page = (path, key, render, meta) => app.get(`/site${path}`, async (req, res) => show(req, res, key, await render(req, res), meta));

  // One address for "watch live": the stream while we're live, otherwise the newest sermon (never YouTube's "offline").
  app.get('/site/live', async (req, res) => {
    const c = await yt.current();
    res.setHeader('Cache-Control', 'no-cache');
    res.redirect(c.latest ? `https://www.youtube.com/watch?v=${c.latest.id}` : 'https://www.youtube.com/@cbcwinfield');
  });

  page('', 'home', async (req) => { const c = await yt.current(); return V.home({ latest: c.latest, live: c.live, base: baseFor(req) }); });
  page('/visit', 'visit', (req, res) => V.visit({ csrf: res.locals.csrf, base: baseFor(req), sent: req.query.sent === '1' }), { title: 'Plan your visit', desc: 'Service times, directions, and what to expect for your kids on your first Sunday at Central Baptist Church in Winfield, Kansas.' });
  page('/about', 'about', (req) => V.about({ base: baseFor(req) }), { title: 'About', desc: 'Central Baptist Church is a Southern Baptist congregation in Winfield, Kansas, celebrating 75 years of God’s faithfulness.' });
  page('/ministries', 'ministries', (req) => V.ministries({ base: baseFor(req), logos: logos.info }), { title: 'Ministries', desc: 'Central Kids, Central Teens, adult Bible studies, and missions at Central Baptist Church in Winfield, Kansas.' });
  page('/sermons', 'sermons', async () => { const c = await yt.current(); return V.sermons({ videos: c.latest ? [c.latest, ...c.videos.filter((v) => v.id !== c.latest.id)] : c.videos, live: c.live }); }, { title: 'Sermons', desc: 'Watch past sermons from Central Baptist Church in Winfield, Kansas, any day of the week.', shareTitle: 'Sermons from Central Baptist Church' });
  page('/events', 'events', async (req) => { const A = require('../announce'); const [reel, slides] = await Promise.all([A.latestReel(), A.list()]); return V.events({ base: baseFor(req), reel, slides, longDate: A.longDate, keyOf: A.keyOf }); }, { title: 'Events & announcements', desc: 'This week’s announcements and upcoming events at Central Baptist Church in Winfield, Kansas.' });
  page('/staff', 'staff', () => V.staff(), { title: 'Staff & leaders', desc: 'Meet the pastors, staff, and deacons of Central Baptist Church in Winfield, Kansas.' });
  page('/give', 'give', (req) => V.give({ base: baseFor(req) }), { title: 'Give', desc: 'Give online to Central Baptist Church in Winfield, Kansas, through our secure giving partner Vanco.' });
  page('/connect', 'connect', (req, res) => V.connect({ csrf: res.locals.csrf, base: baseFor(req), sent: req.query.sent === '1', topic: clean(req.query.topic, 120) }), { title: 'Connect', desc: 'A question about Sunday, a prayer request, or a first visit: call (620) 221-2980 or send Central Baptist Church a note.' });
  page('/serve', 'serve', (req, res) => V.serve({ csrf: res.locals.csrf, base: baseFor(req), sent: req.query.sent === '1' }), { title: 'Serve', desc: 'Find your place to serve at Central Baptist Church: kids, teens, the bus ministry, worship, hospitality, and more.' });
  page('/partners', 'partners', () => V.partners(), { title: 'Our partners', desc: 'Central Baptist Church cooperates with Southern Baptists across Kansas, the nation, and the world.' });
  // Partner logos on the Ministries page, copied from each organization's website (see partner-logos.js).
  app.get('/site/partner-logos/:file', async (req, res) => {
    const f = logos.file(String(req.params.file).replace(/\.(png|svg)$/, ''));
    if (!f) { res.status(404).type('text/plain; charset=utf-8').send('Logo not available.'); return; }
    res.setHeader('Content-Type', f.type);
    res.setHeader('Cache-Control', req.query.v === f.v ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    res.send(f.data);
  });
  // The Christmas Story and the Crucifixion and Resurrection Story, to watch any time of year.
  for (const [kind, P] of Object.entries(V.STORY_PAGES)) {
    for (const style of ['window', 'pano']) {
      app.get(`/site${P.path}${style === 'pano' ? '/landscape' : ''}`, (req, res) => {
        const view = V.storyPage({ kind, style, base: baseFor(req) });
        show(req, res, 'story', view, { title: view.title, desc: view.desc, season: kind, storyStyle: style });
      });
    }
  }
  // Old Wix addresses, so existing links and search results still land somewhere useful.
  const OLD = { '/blank': '/about', '/blank-1': '/sermons', '/blank-2': '/give', '/blank-3': '/ministries', '/blank-4': '/connect', '/blank-4-1': '/connect', '/blank-5': '/staff', '/blank-6': '/serve', '/blank-7': null, '/event-list': '/events', '/home-1-1-1': '/', '/groups': '/connect', '/my-groups': '/connect', '/sermon': '/sermons' };
  for (const [from, to] of Object.entries(OLD)) {
    app.get(`/site${from}`, async (req, res) => res.redirect(to === null ? `${C.CHURCH.app}/checkin/prayer` : `${baseFor(req)}${to}` || '/', 301));
  }
  // "Add to calendar"
  app.get('/site/events/:file', async (req, res) => {
    const e = C.EVENTS.find((x) => `${x.key}.ics` === req.params.file);
    if (!e) return show(req, res, '404', V.notFound({ base: baseFor(req) }), { title: 'Page not found', status: 404 });
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="central-${e.key}.ics"`);
    res.send(V.ics(e));
  });
  app.get('/site/event-details/:slug', async (req, res) => res.redirect(`${baseFor(req)}/events`));

  // cbcwinfield.org/library: the church library's own address. The library runs in the church app, so this sends
  // the visitor there, page and search included (cbcwinfield.org/library/books/12 → the app's /books/12).
  // A temporary redirect (302), so the library could later move here for real without browsers remembering this.
  // Link previews (Facebook, Messages, Slack...) instead get a page with the library's own preview (its picture,
  // name and welcome line, or a book's cover and title) under this address, so a shared link shows cbcwinfield.org.
  const PREVIEW_BOTS = /facebookexternalhit|facebot|twitterbot|slackbot|linkedinbot|whatsapp|telegrambot|discordbot|pinterest|redditbot|skypeuripreview|embedly|iframely|vkshare|mastodon|bluesky|cardyb|xing-contenttabreceiver|google-pagerenderer|microsoftpreview/i;
  const toLibrary = async (req, res) => {
    const rest = req.path.replace(/^\/site\/library/, '').replace(/\/{2,}/g, '/') || '/';
    const q = String(req.url || '').split('?')[1];
    const target = `${C.CHURCH.app}${rest}${q ? `?${q}` : ''}`;
    if (!PREVIEW_BOTS.test(String(req.headers['user-agent'] || ''))) return res.redirect(target, 302);
    const s = req.settings || {};
    const name = s.library_name || 'Central Baptist Church Public Christian Library';
    let title = name, description = String(s.welcome_message || '').slice(0, 220), pic = Share.picture('library');
    const id = (/^\/books\/(\d+)/.exec(rest) || [])[1];
    const book = id ? await require('../models').books.get(Number(id)).catch(() => null) : null;
    if (book && book.active) {
      title = `${book.title}${book.author ? ` by ${book.author}` : ''} | ${s.short_name || 'CBC Library'}`;
      description = (book.short_description || (book.description ? require('../lib/richtext').plain(book.description) : '') || description).slice(0, 220);
      pic = Share.bookPicture(book);
    }
    const url = `${C.CHURCH.site}/library${rest === '/' ? '' : rest}`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(html`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
${Share.tags({ title, description, siteName: name, base: C.CHURCH.app, url, pic })}
<meta http-equiv="refresh" content="0; url=${target}">
</head><body><p><a href="${target}">${name}</a></p></body></html>`.toString());
  };
  for (const p of ['', '/:a', '/:a/:b', '/:a/:b/:c', '/:a/:b/:c/:d']) app.get(`/site/library${p}`, toLibrary);

  app.post('/site/connect', security.rateLimit('site-connect', { max: 10, windowMs: 3600000 }), async (req, res) => {
    const base = baseFor(req);
    if (req.body.website) return res.redirect(`${base}/connect?sent=1`); // bots fill the hidden field
    const v = readForm(req.body);
    const visiting = v.topic === 'Planning a visit';
    const error = !v.name ? 'Please tell us your name.' : !EMAIL_RE.test(v.email) ? 'Please enter a valid email address so we can reply.' : !visiting && !v.message ? 'Please write a message.' : null;
    if (error) return show(req, res, visiting ? 'visit' : 'connect', visiting ? V.visit({ csrf: res.locals.csrf, base }) : V.connect({ csrf: res.locals.csrf, base, values: v, error }), { title: 'Connect', status: 422 });
    await saveInquiry(visiting ? 'visit' : 'connect', { ...v, message: [v.message, visiting && req.body.kids === '1' ? 'Bringing kids.' : ''].filter(Boolean).join('\n') });
    if (visiting && req.body.kids === '1') require('../checkin/kidsform').sendKidsForm({ email: v.email, name: v.name }).catch((e) => console.error('Kids form email failed:', e.message));
    res.redirect(`${base}${visiting ? '/visit' : '/connect'}?sent=1`);
  });

  app.post('/site/serve', security.rateLimit('site-serve', { max: 10, windowMs: 3600000 }), async (req, res) => {
    const base = baseFor(req);
    if (req.body.website) return res.redirect(`${base}/serve?sent=1`);
    const v = readForm(req.body);
    if (!C.SERVE_AREAS.includes(v.topic)) v.topic = 'Wherever I’m needed';
    const error = !v.name ? 'Please tell us your name.' : !EMAIL_RE.test(v.email) ? 'Please enter a valid email address.' : null;
    if (error) return show(req, res, 'serve', V.serve({ csrf: res.locals.csrf, base, values: v, error }), { title: 'Serve', status: 422 });
    await saveInquiry('serve', v);
    res.redirect(`${base}/serve?sent=1`);
  });

  // Bus ministry ride requests (emailed to the bus ministry address).
  page('/ride', 'ministries', (req, res) => V.ride({ csrf: res.locals.csrf, base: baseFor(req), sent: req.query.sent === '1' }), { title: 'Request a ride', desc: 'Ride the Central Baptist Church bus on Wednesday nights. Request a pickup anywhere in Cowley County, Kansas.' });
  app.post('/site/ride', security.rateLimit('site-ride', { max: 10, windowMs: 3600000 }), async (req, res) => {
    const base = baseFor(req);
    if (req.body.website) return res.redirect(`${base}/ride?sent=1`);
    const v = { ...readForm(req.body), address: clean(req.body.address, 200), town: clean(req.body.town, 80), riders: clean(req.body.riders, 600) };
    const CC = require('../lib/contact-check');
    const error = !v.name ? 'Please tell us your name.' : CC.phoneProblem(v.phone) || await CC.emailProblem(v.email) || (!v.address ? 'Please tell us where to pick you up.'
      : !v.riders ? 'Please tell us who needs a ride.' : null);
    if (!error) v.phone = CC.cleanPhone(v.phone);
    if (error) return show(req, res, 'ministries', V.ride({ csrf: res.locals.csrf, base, values: v, error }), { title: 'Request a ride', status: 422 });
    await saveInquiry('ride', {
      name: v.name, email: v.email, phone: v.phone, topic: 'Bus ride request',
      message: `Pickup address: ${v.address}${v.town ? `, ${v.town}` : ''}\nRiders: ${v.riders}${v.message ? `\n\nNotes: ${v.message}` : ''}`,
    }, { to: C.CHURCH.rideEmail });
    require('../checkin/kidsform').sendKidsForm({ email: v.email, name: v.name }).catch((e) => console.error('Kids form email failed:', e.message));
    res.redirect(`${base}/ride?sent=1`);
  });

  // ---------- for search engines ----------
  // robots.txt: the church website is open to search engines and points them at its sitemap; on the church app
  // (admin.cbcwinfield.org) the library catalog is open, the staff and members' pages and the copy of the website are not.
  app.get('/robots.txt', async (req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    const site = SITE_HOSTS.includes(String(req.headers.host || '').split(':')[0].toLowerCase());
    res.send(site
      ? `User-agent: *\nAllow: /\n\nSitemap: ${C.CHURCH.site}/sitemap.xml\n`
      : 'User-agent: *\nDisallow: /admin\nDisallow: /checkin\nDisallow: /account\nDisallow: /login\nDisallow: /count\nDisallow: /healthz\nDisallow: /site\n');
  });
  // The sitemap Google reads for cbcwinfield.org: every page of the church website.
  const SITEMAP = ['', '/visit', '/about', '/ministries', '/sermons', '/events', '/staff', '/give', '/connect', '/serve', '/partners', '/ride',
    ...Object.values(V.STORY_PAGES).map((P) => P.path), '/library'];
  app.get('/site/sitemap.xml', async (req, res) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${SITEMAP.map((p) => `  <url><loc>${C.CHURCH.site}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
  });

  // The old WordPress site's addresses (cbcwinfield.com, which forwards here with the path kept), each sent for good
  // (301) to the page that took its place, so Google moves its search results here. Taken from that site's sitemaps
  // on 8 Dec 2026. Library books (/product/<name>/) go to the same book in the library.
  const WP = {
    'youth-group': '/ministries', 'youth-group-registration': '/ministries', 'register-d2s': '/ministries', 'ladies-luncheon': '/ministries',
    'womens-ministry': '/ministries', 'mens-breakfast': '/ministries', 'vacation-bible-school': '/ministries', 'calendar': '/events',
    'submit-an-event': '/events', 'sunday-morning-opportunities-for-bible-study': '/connect', 'small-groups': '/connect', 'members': '/connect',
    'activity': '/connect', 'submit-website-and-or-social-media-content': '/connect', 'church-revitalization': '/about', 'who-are-we': '/about',
    'operation-christmas-child': '/partners', 'casas-por-cristo': '/partners', 'baby-bottle-project': '/partners', 'get-involved': '/serve',
    'past-sermons': '/sermons', 'privacy-statement-us': '/privacy', 'cookie-policy-us': '/privacy', 'disclaimer': '/terms',
    'library-books': 'library', 'library-news': 'library', 'reserve-library-books-online': 'library', 'shop': 'library',
    'my-account': 'library', 'checkout': 'library', 'cart': 'library',
  };
  // the old news posts, by what they were about
  const wpPost = (slug) => (/occ|christmas|shoe-box|soap|washcloth|hygiene|clothing|ideas|school-suppl|wrapping|toys|baby-bottle|casas/.test(slug) ? '/partners'
    : /vbs|bible-drill|youth|nerf|pool|summer|dare-2-share|piecemakers|childrens-worship|letter-to-parents/.test(slug) ? '/ministries'
      : /bible-study|requests|word|godliness|love-others/.test(slug) ? '/connect' : null);
  const wpGo = (req, res, to) => {
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.redirect(to === 'library' ? C.CHURCH.app : `${baseFor(req)}${to}` || '/', 301);
  };
  let slugs = null; // book title as WordPress wrote it in the address → book id, read once
  const wpSlug = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  app.get('/site/product/:slug', async (req, res) => {
    const slug = String(req.params.slug || '').toLowerCase();
    if (!slugs || Date.now() - slugs.at > 3600000) {
      const rows = await db.many('SELECT id, title FROM books WHERE active ORDER BY id').catch(() => []);
      const m = new Map();
      for (const b of rows) { const k = wpSlug(b.title); if (!m.has(k)) m.set(k, b.id); }
      slugs = { at: Date.now(), m };
    }
    // WordPress added -2, -3... to a second copy's address
    const id = slugs.m.get(slug) || slugs.m.get(slug.replace(/-\d+$/, ''));
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.redirect(id ? `${C.CHURCH.app}/books/${id}` : `${C.CHURCH.app}/?q=${encodeURIComponent(slug.replace(/-\d+$/, '').replace(/-/g, ' '))}`, 301);
  });
  for (const p of ['/site/product-category/:a', '/site/product-category/:a/:b']) app.get(p, (req, res) => wpGo(req, res, 'library'));
  for (const p of ['/site/event/:a', '/site/event/:a/:b']) app.get(p, (req, res) => wpGo(req, res, '/events'));
  for (const p of ['/site/category/:a', '/site/category/:a/:b', '/site/category/:a/:b/:c']) {
    app.get(p, (req, res) => wpGo(req, res, /library/.test(req.path) ? 'library' : /occ|christmas|baby-bottle|casas/.test(req.path) ? '/partners' : '/ministries'));
  }

  // Anything else on the church domain: an old WordPress address, or a friendly not-found page.
  app.get('/site/:rest', async (req, res) => {
    const slug = String(req.params.rest || '').toLowerCase();
    const to = WP[slug] || wpPost(slug);
    if (to) return wpGo(req, res, to);
    return show(req, res, '404', V.notFound({ base: baseFor(req) }), { title: 'Page not found', status: 404 });
  });
};
