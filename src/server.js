'use strict';
const path = require('node:path');
const { App, HttpError, bodyParser, serveStatic } = require('./lib/http');
const security = require('./lib/security');
const db = require('./db');
const settings = require('./settings');
const { users } = require('./models');
const { layout } = require('./views/layout');
const V = require('./views/public');
const reminders = require('./reminders');
const covers = require('./covers');

const app = new App();
const PORT = Number(process.env.PORT || 3000);
const TRUST_PROXY = process.env.NODE_ENV === 'production' || process.env.TRUST_PROXY === '1';

// Client IP (Render sits behind a proxy).
app.use(async (req, res, next) => {
  const fwd = TRUST_PROXY && req.headers['x-forwarded-for'];
  req.ip = fwd ? String(fwd).split(',')[0].trim() : req.socket.remoteAddress;
  await next();
});

app.use(security.headers());

// Health check for Render and UptimeRobot (no database or session work).
app.use(async (req, res, next) => {
  if (req.path === '/healthz') return res.type('text/plain').send('ok');
  // The book lookup, proven live without signing in (1 Dec 2026): looks up a known book (The Purpose Driven Life) at
  // most every 10 minutes and says whether it came back, from which catalogs, and how long it took.
  // ?isbn= checks another book (each remembered 10 minutes; at most 30 different books an hour)
  if (req.path === '/healthz/isbn') {
    const lib = require('./lib/isbn');
    const want = lib.validIsbn(req.query && req.query.isbn) || '9780310205715';
    const now = Date.now();
    app.isbnProbes = app.isbnProbes || new Map();
    for (const [k, v] of app.isbnProbes) if (now - v.at > 60 * 60 * 1000) app.isbnProbes.delete(k);
    let p = app.isbnProbes.get(want);
    if (!p || now - p.at > 10 * 60 * 1000 || (req.query.fresh && now - p.at > 60 * 1000)) {
      if (!p && app.isbnProbes.size >= 30) return res.status(429).json({ ok: null, note: 'Too many different books checked this hour.' });
      const t0 = Date.now();
      let r;
      lib.webNote.last = '';
      try { r = await lib.lookup(want); } catch (e) { r = { error: e.message }; }
      p = { at: now, ok: !!(r && r.title && !r.error), ms: Date.now() - t0, found: r, web: lib.webNote.last };
      app.isbnProbes.set(want, p);
    }
    const r = p.found || {};
    return res.json({ ok: p.ok, isbn: want, checked: new Date(p.at).toISOString(), ms: p.ms, sources: r.sources, error: r.error, web_note: p.web || '',
      fills: { title: r.title, subtitle: r.subtitle, short_description: r.short_description, author: r.author, series: r.series,
        illustrator: r.detail_illustrator, reading_level: r.detail_reading_level, publisher: r.publisher, year: r.published_year,
        pages: r.pages, description: (r.description || '').slice(0, 200), cover: r.cover_url } });
  }
  // Is Gemini's Google search working on this key? (4 Dec 2026: every book answer came back without a search.)
  // Asks each model a question only a search can answer, with each way of switching search on; remembered 10 minutes.
  if (req.path === '/healthz/gemini') {
    const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_BOOKS_KEY;
    if (!key) return res.json({ ok: false, note: 'No GEMINI_API_KEY.' });
    if (!app.geminiProbe || Date.now() - app.geminiProbe.at > 10 * 60 * 1000) {
      const q = 'Search Google: what are two news headlines from today? Answer in one short line.';
      const tries = [];
      for (const m of ['gemini-3.8-flash', 'gemini-flash-latest']) for (const [label, tools] of [['google_search', [{ google_search: {} }]], ['googleSearch', [{ googleSearch: {} }]]]) {
        tries.push(fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(key)}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(60000),
          body: JSON.stringify({ contents: [{ parts: [{ text: q }] }], tools }),
        }).then((r) => r.json()).then((j) => {
          const c = j.candidates && j.candidates[0];
          const g = c && c.groundingMetadata;
          return { model: m, tool: label, error: j.error ? `${j.error.code} ${String(j.error.message || '').slice(0, 160)}` : undefined,
            grounding: g ? Object.keys(g) : null, queries: g && g.webSearchQueries, answer: c && c.content && (c.content.parts || []).map((p) => p.text || '').join('').slice(0, 200) };
        }).catch((e) => ({ model: m, tool: label, error: String(e.message || e).slice(0, 160) })));
      }
      app.geminiProbe = { at: Date.now(), results: await Promise.all(tries) };
    }
    return res.json({ checked: new Date(app.geminiProbe.at).toISOString(), searched: app.geminiProbe.results.some((r) => r.grounding), results: app.geminiProbe.results });
  }
  if (req.path === '/healthz/site-check') { const r = require('./site-check-job').last(); return res.json(r ? { ok: !r.problems.length, ...r } : { ok: null, note: 'No check yet since the last restart; it runs each morning after 7.' }); }
  await next();
});

app.use(serveStatic(path.join(__dirname, '..', 'public'), { maxAge: 86400 }));
// The catalog import accepts a large spreadsheet; everything else stays small.
app.use(bodyParser({ limit: (req) => (/^\/checkin\/announcements\/reels\/\d+\/video$/.test(req.path) ? 80 : (['/admin/books/import', '/checkin/policies', '/checkin/serve/import'].includes(req.path) || /^\/checkin\/import\//.test(req.path)) ? 30 : 6) * 1024 * 1024 }));
app.use(security.sessions());
app.use(security.csrf());

// Load the signed-in user and settings, and give every page a render helper.
app.use(async (req, res, next) => {
  req.settings = await settings.get();
  if (req.session.userId) {
    req.user = await users.get(req.session.userId);
    if (!req.user) delete req.session.userId;
  }
  res.render = (body, opts = {}) => {
    res.send(layout({
      body,
      user: req.user,
      csrf: res.locals.csrf,
      flash: security.takeFlash(req),
      settings: req.settings,
      shareBase: require('./share').origin(req),
      sharePath: req.path,
      ...opts,
    }).toString());
  };
  await next();
});

// The church website (cbcwinfield.org) is served from /site; on the church's own domain
// its pages answer at the root, e.g. cbcwinfield.org/about -> /site/about.
const SITE_HOSTS = (process.env.SITE_HOSTS || 'cbcwinfield.org,www.cbcwinfield.org').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
const SHARED = /^\/(css\/|js\/|img\/|fonts\/|sermons\/(embed|latest)|sermons\.json|announcements\/|site(\/|$)|privacy$|terms$|healthz(\/site-check|\/isbn)?$|count(\/pin)?$|sw\.js$|manifest|favicon|robots\.txt$)/;
app.beforeMatch = (req) => {
  const host = String(req.headers.host || '').split(':')[0].toLowerCase();
  if (SITE_HOSTS.includes(host) && !SHARED.test(req.path)) req.path = `/site${req.path === '/' ? '' : req.path}`;
};
require('./site/routes')(app);
require('./routes/public')(app);
require('./routes/sermons')(app);
require('./routes/account')(app);
require('./routes/admin')(app);
require('./checkin/routes')(app);

app.notFound = async (req, res) => {
  res.status(404);
  if (!res.render) return res.send('Not found');
  res.render(V.errorPage({ status: 404 }), { title: 'Page not found' });
};

app.errorHandler = async (err, req, res) => {
  const status = err instanceof HttpError ? err.status : 500;
  if (status >= 500) console.error(err);
  if (res.headersSent) return;
  res.statusCode = status;
  const message = status >= 500 ? 'Something went wrong on our end. Please try again in a moment.' : err.message;
  if ((req.headers.accept || '').includes('application/json') || req.path.startsWith('/api/')) {
    return res.json({ error: message });
  }
  if (res.render) return res.render(V.errorPage({ status, message }), { title: 'Error' });
  // Errors before the page helper is ready (an expired form, an upload that is too big) still get the
  // site header and a link home, so the visitor is never left on a bare line of text.
  try {
    return res.send(layout({ body: V.errorPage({ status, message }), title: 'Error', user: req.user, csrf: res.locals.csrf, settings: await settings.get() }).toString());
  } catch (e) {
    res.send(message);
  }
};

async function bootstrap() {
  await db.migrate();
  await settings.load();
  // Researched bestseller/award badges (runs in the background; only touches badge fields).
  require('./notable-seed').applyNotableSeed().catch((e) => console.error('Badge seeding failed:', e.message));
  require('./category-backfill').backfillCategories().catch((e) => console.error('Category backfill failed:', e.message));
  // The old library's italics and bold in descriptions, read again from the old website (once; only touches descriptions).
  require('./italics-restore').restoreItalics().catch((e) => console.error('Bringing back italics failed:', e.message));

  // First librarian account, from ADMIN_EMAIL / ADMIN_PASSWORD.
  const librarians = await db.one("SELECT count(*)::int AS n FROM users WHERE role = 'librarian'");
  if (!librarians.n) {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    if (email && password) {
      const existing = await users.byEmail(email);
      if (existing) {
        await db.query("UPDATE users SET role = 'librarian', status = 'approved', approved_at = COALESCE(approved_at, now()) WHERE id = $1", [existing.id]);
      } else {
        const code = await users.nextCode();
        await db.query(
          `INSERT INTO users (email, password_hash, first_name, last_name, role, status, library_code, approved_at)
           VALUES ($1, $2, $3, $4, 'librarian', 'approved', $5, now())`,
          [email.trim(), await security.hashPassword(password), process.env.ADMIN_FIRST_NAME || 'Library', process.env.ADMIN_LAST_NAME || 'Admin', code],
        );
      }
      console.log(`Librarian account ready: ${email}`);
    } else {
      console.warn('No librarian account yet. Set ADMIN_EMAIL and ADMIN_PASSWORD, then restart.');
    }
  }

  // Primary check-in admin (Anthony Ryker by default).
  const ciAdmins = await db.one("SELECT count(*)::int AS n FROM users WHERE checkin_role = 'admin'");
  if (!ciAdmins.n) {
    const email = (process.env.CHECKIN_ADMIN_EMAIL || 'centralbaptistchurchcalendar@gmail.com').trim();
    const existing = await users.byEmail(email);
    if (existing) {
      await db.query("UPDATE users SET checkin_role = 'admin', status = 'approved' WHERE id = $1", [existing.id]);
      console.log(`Check-in primary admin: ${email}`);
    } else {
      const password = process.env.CHECKIN_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
      if (password) {
        await db.query(`INSERT INTO users (email, password_hash, first_name, last_name, role, status, library_code, approved_at, checkin_role)
          VALUES ($1, $2, $3, $4, 'patron', 'approved', $5, now(), 'admin')`,
        [email, await security.hashPassword(password), process.env.CHECKIN_ADMIN_FIRST_NAME || 'Anthony', process.env.CHECKIN_ADMIN_LAST_NAME || 'Ryker', await users.nextCode()]);
        console.log(`Check-in primary admin created: ${email}`);
      } else {
        console.warn('No check-in admin yet. Set CHECKIN_ADMIN_PASSWORD (or ADMIN_PASSWORD), then restart.');
      }
    }
  }
  // Starter policy: the ministry manual (once per database).
  await require('./checkin/seed').seedPolicies().catch((err) => console.error('Policy seed failed:', err.message));
}

if (require.main === module) {
  bootstrap()
    .then(() => {
      app.listen(PORT, () => console.log(`Library running on port ${PORT}`));
      if (process.env.DISABLE_REMINDERS !== '1') { reminders.start(); require('./checkin/automations').start(); require('./checkin/autocheckout').start(); }
      if (process.env.DISABLE_COVERS !== '1') covers.start();
      if (process.env.DISABLE_PARTNER_LOGOS !== '1') require('./site/partner-logos').start();
      if (process.env.DISABLE_SITE_CHECK !== '1') require('./site-check-job').start(); // emails when a page or sermon video breaks
    })
    .catch((err) => {
      console.error('Startup failed:', err);
      process.exit(1);
    });
}

module.exports = { app, bootstrap };
