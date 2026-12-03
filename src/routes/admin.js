'use strict';
const db = require('../db');
const security = require('../lib/security');
const settingsStore = require('../settings');
const { HttpError } = require('../lib/http');
const { books, users, checkouts, fullName, SORTS } = require('../models');
const A = require('../views/admin');
const P = require('../views/parts');
const notify = require('../notify');
const mailer = require('../lib/mailer');
const push = require('../lib/push');
const isbnLib = require('../lib/isbn');
const covers = require('../covers');
const woo = require('../lib/woo');
const { parseCsvObjects } = require('../lib/csv');
const cats = require('../lib/cats');
const catSuggest = require('../lib/catsuggest');
const t = require('../lib/time');
const { requireStaff, requireLibrarian, intParam, clean } = require('./guards');
const publicRoutes = require('./public');
const { approve, normalCode } = publicRoutes;
// The category suggester learns from the catalog; it's rebuilt after books change (and at most every 10 minutes).
let suggestModel = { at: 0, model: null, building: null };
async function catModel() {
  if (suggestModel.model && Date.now() - suggestModel.at < 600000) return suggestModel.model;
  if (!suggestModel.building) {
    suggestModel.building = books.forSuggest().then((rows) => { suggestModel = { at: Date.now(), model: catSuggest.build(rows), building: null }; return suggestModel.model; },
      (e) => { suggestModel.building = null; throw e; });
  }
  return suggestModel.building;
}
const refreshSearch = () => { suggestModel.at = 0; if (publicRoutes.clearSearchCache) publicRoutes.clearSearchCache(); };

const PAGE = 50;
const FORMATS = ['Book', 'Paperback', 'Hardback', 'Board Book', 'Large Print', 'Workbook', 'Audiobook', 'CD', 'DVD', 'Blu-ray', 'Pamphlet', 'Other'];
const AUD = require('../lib/audience');
const italics = require('../italics-restore');

async function pendingCount() {
  return (await db.one("SELECT count(*)::int AS n FROM users WHERE status = 'pending'")).n;
}

// Render a page inside the librarian shell.
async function page(req, res, current, title, body) {
  const pending = req.user.role === 'librarian' ? await pendingCount() : 0;
  const toConfirm = await checkouts.toConfirmCount();
  res.render(A.shell({ user: req.user, current, pending, toConfirm, body, title }), { title, current: 'admin', wide: true });
}

const int = (v, { min = 0, max = 1e6, fallback = null } = {}) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
};

function decodeDataUrl(s) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(s || ''));
  if (!m) return null;
  const data = Buffer.from(m[2], 'base64');
  if (data.length > 2 * 1024 * 1024) return null;
  return { type: m[1], data };
}

function bookValues(body) {
  const v = {
    title: clean(body.title, 300),
    subtitle: clean(body.subtitle, 300) || null,
    author: clean(body.author, 300) || null,
    isbn: null, // below: the 13-digit ISBN when the number checks out
    category: clean(body.category, 80) || null,
    audience: null, // below, from the groups
    format: clean(body.format, 40) || 'Book',
    description: clean(body.description, 8000) || null,
    tags: clean(body.tags, 500) || null,
    publisher: clean(body.publisher, 200) || null,
    published_year: int(body.published_year, { min: 1000, max: 2200 }),
    pages: int(body.pages, { min: 1, max: 100000 }),
    copies_total: int(body.copies_total ?? body.copies, { min: 0, max: 999, fallback: 1 }),
    shelf_location: clean(body.shelf_location ?? body.shelf, 80) || null,
    call_number: clean(body.call_number, 40) || null,
    series: clean(body.series, 200) || null,
    subcategory: clean(body.subcategory, 200) || null,
    short_description: clean(body.short_description, 500) || null,
  };
  // Who it's for: the boxes on the book screen (audiences[], with audience_form=1 so none ticked is clear), or one
  // value from a list ("Adults; Teens" gives both). Nothing given: unchanged on an edit, Adults for a new book.
  if (body.audiences !== undefined || body.audience_form === '1') v.audiences = AUD.normalize(body.audiences);
  else if (body.audience !== undefined && String(body.audience).trim()) v.audiences = AUD.normalize(body.audience);
  else v.audiences = null;
  if (v.audiences && !v.audiences.length) v.audiences = body.audience_form === '1' ? ['Everyone'] : null;
  v.audience = v.audiences ? v.audiences[0] : 'Adults';
  // Categories: the checklist on the book screen (category_paths[], with category_form=1 so "none ticked" is clear),
  // a new one typed in, or, from lists and older forms, one category (several allowed, separated by ";").
  const newName = clean(body.new_category_name, 80).replace(/[›>]/g, '-');
  const typed = newName ? [clean(body.new_category_parent, 300), newName].filter(Boolean).join(' › ') : '';
  const listed = [].concat(body.category_paths || [], body.category_path !== undefined ? body.category_path : []).map((x) => clean(x, 300));
  let paths = null;
  if (body.category_form === '1' || body.category_paths !== undefined || body.category_path !== undefined) paths = cats.cleanPaths([...listed, typed]);
  else if (typed) paths = cats.cleanPaths([typed]);
  else if (v.category) paths = cats.cleanPaths(v.category.split(/\s*;\s*/).map((c, i) => (i === 0 && v.subcategory ? `${c} › ${v.subcategory}` : c)));
  if (paths) {
    // the main one first: the one marked main on the screen, else the first in the list
    const main = cats.cleanPath(clean(body.category_main, 300)).toLowerCase();
    const at = main ? paths.findIndex((p) => p.toLowerCase() === main) : -1;
    if (at > 0) paths.unshift(paths.splice(at, 1)[0]);
    v.categories = paths;
    Object.assign(v, cats.primary(paths));
  } else v.categories = null;
  // Attributes kept as details (only the ones on the form; others from the old system are left alone).
  const DETAIL_FORM = { detail_illustrator: 'Illustrator', detail_reading_level: 'Reading Level', detail_read_by: 'Book read by', detail_rated: 'Rated', detail_running_time: 'Running Time' };
  if (Object.keys(DETAIL_FORM).some((k) => k in body)) {
    v.detailUpdates = {};
    for (const [field, key] of Object.entries(DETAIL_FORM)) if (field in body) v.detailUpdates[key] = clean(body[field], 120);
  }
  const errors = {};
  if (!v.title) errors.title = 'A title is required.';
  // ISBNs are kept as ISBN-13 (the number under the barcode), so a book is found however its ISBN is typed.
  // A number that doesn't check out is kept as typed (old catalog numbers, imports) and flagged on the form.
  const isbnRaw = clean(body.isbn, 40);
  if (isbnRaw) {
    v.isbn = isbnLib.normalize(isbnRaw);
    if (!v.isbn) {
      v.isbn = isbnRaw.replace(/[^0-9Xx]/g, '').toUpperCase() || null;
      errors.isbn = isbnLib.isbnProblem(isbnRaw);
    }
  }
  return { v, errors };
}

// The librarian's sign-off on a book's categories: 'now' (signed off by this person), 'keep' or 'clear'.
// Changing the categories clears it, unless a librarian ticks "These categories are right" as they save.
function signOff(req, v, existing) {
  const lib = req.user && req.user.role === 'librarian';
  const paths = v.categories || cats.pathsOf(existing);
  if (!paths.length) return 'clear';
  const changed = !existing || (v.categories && !cats.sameSet(v.categories, cats.pathsOf(existing)));
  if (lib && req.body.categories_confirm_form === '1') return req.body.categories_confirm === '1' ? (changed || !existing.categories_ok_at ? 'now' : 'keep') : 'clear';
  if (lib && req.body.categories_confirm === '1') return 'now'; // a list imported by the librarian
  return changed ? 'clear' : 'keep';
}

function mergeDetails(existing, updates) {
  if (!updates) return existing || null;
  const out = { ...(existing || {}) };
  for (const [k, val] of Object.entries(updates)) { if (val) out[k] = val; else delete out[k]; }
  return Object.keys(out).length ? out : null;
}

async function coverFrom(body) {
  const fromUpload = decodeDataUrl(body.cover_data);
  if (fromUpload) return fromUpload;
  if (body.cover_url) {
    try { return await isbnLib.fetchCover(body.cover_url); } catch { return null; }
  }
  return null;
}

module.exports = (app) => {
  // ---------- Today ----------
  app.get('/admin', requireStaff, async (req, res) => {
    const now = new Date();
    const { year, month, day } = t.parseKey(t.dateKey(now));
    const start = t.zoned(year, month, day, 0, 0);
    const end = new Date(t.endOfLocalDay(now).getTime() + 1000);
    const CO = `SELECT c.*, b.title, b.author, b.shelf_location, u.first_name, u.last_name, u.phone, u.library_code
      FROM checkouts c JOIN books b ON b.id = c.book_id JOIN users u ON u.id = c.user_id`;
    const [todays, overdue, counts] = await Promise.all([
      db.many(`${CO} WHERE c.status = 'reserved' AND c.pickup_at >= $1 AND c.pickup_at < $2 ORDER BY c.pickup_at`, [start, end]),
      db.many(`${CO} WHERE c.status = 'checked_out' AND c.due_at < now() ORDER BY c.due_at`),
      db.one(`SELECT (SELECT count(*) FROM books WHERE active)::int AS books,
        (SELECT COALESCE(sum(copies_total),0) FROM books WHERE active)::int AS copies,
        (SELECT count(*) FROM checkouts WHERE status = 'checked_out')::int AS out,
        (SELECT count(*) FROM checkouts WHERE status = 'reserved')::int AS holds,
        (SELECT count(*) FROM users WHERE status = 'approved')::int AS patrons`),
    ]);
    const pending = req.user.role === 'librarian' ? await pendingCount() : 0;
    const confirm = await checkouts.toConfirm();
    const catReview = req.user.role === 'librarian' ? await books.toReview() : 0;
    await page(req, res, 'home', 'Today', A.home({ user: req.user, csrf: res.locals.csrf, todays, overdue, pending, counts, s: req.settings, now, confirm, catReview }));
  });

  // ---------- Pickups & checkouts ----------
  app.get('/admin/checkouts', requireStaff, async (req, res) => {
    const view = ['pickups', 'out', 'history'].includes(req.query.view) ? req.query.view : 'pickups';
    const rows = view === 'pickups' ? await checkouts.reserved() : view === 'out' ? await checkouts.out() : await checkouts.history();
    await page(req, res, 'checkouts', 'Pickups & checkouts', A.checkoutsPage({ view, rows, csrf: res.locals.csrf, now: new Date() }));
  });

  const back = (req, fallback = '/admin/checkouts') => {
    const ref = req.headers.referer;
    try {
      const u = new URL(ref);
      if (u.host === req.headers.host && u.pathname.startsWith('/admin')) return u.pathname + u.search;
    } catch { /* ignore */ }
    return fallback;
  };

  // ---- "Confirm this pickup" tasks: the patron's chosen time works, or the librarian sets a new one.
  const sameVisit = async (id) => {
    const c = await db.one("SELECT user_id, pickup_at FROM checkouts WHERE id = $1 AND status = 'reserved'", [id]);
    return c ? db.many("SELECT id FROM checkouts WHERE user_id = $1 AND pickup_at = $2 AND status = 'reserved'", [c.user_id, c.pickup_at]) : [];
  };
  app.post('/admin/checkouts/:id/confirm', requireStaff, async (req, res) => {
    const ids = (await sameVisit(intParam(req.params.id))).map((r) => r.id);
    if (ids.length) await db.query('UPDATE checkouts SET confirmed_at = now(), confirmed_by = $2 WHERE id = ANY($1::int[])', [ids, req.user.id]);
    security.flash(req, 'ok', ids.length ? 'Pickup confirmed.' : 'That hold was already handled.');
    res.redirect(back(req, '/admin'));
  });
  app.post('/admin/checkouts/:id/reschedule', requireStaff, async (req, res) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(req.body.pickup_at || ''));
    if (!m) { security.flash(req, 'error', 'Choose a new pickup date and time.'); return res.redirect(back(req, '/admin')); }
    const when = t.zoned(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]));
    if (when < new Date()) { security.flash(req, 'error', 'The new pickup time is in the past.'); return res.redirect(back(req, '/admin')); }
    const ids = (await sameVisit(intParam(req.params.id))).map((r) => r.id);
    if (!ids.length) { security.flash(req, 'error', 'That hold was already handled.'); return res.redirect(back(req, '/admin')); }
    await db.query('UPDATE checkouts SET pickup_at = $2, confirmed_at = now(), confirmed_by = $3, pickup_reminder_sent = false WHERE id = ANY($1::int[])', [ids, when, req.user.id]);
    const items = await db.many('SELECT c.*, b.title FROM checkouts c JOIN books b ON b.id = c.book_id WHERE c.id = ANY($1::int[]) ORDER BY c.id', [ids]);
    const patron = await users.get(items[0].user_id);
    notify.rescheduled(patron, items);
    security.flash(req, 'ok', `Pickup moved to ${t.fmtDateTime(when)}. We emailed ${patron.first_name} the new time.`);
    res.redirect(back(req, '/admin'));
  });

  app.post('/admin/checkouts/:id/pickup', requireStaff, async (req, res) => {
    const due = t.endOfLocalDay(new Date(), Number(req.settings.checkout_days));
    const c = await db.one(`UPDATE checkouts SET status = 'checked_out', picked_up_at = now(), due_at = $2, confirmed_at = COALESCE(confirmed_at, now())
      WHERE id = $1 AND status = 'reserved' RETURNING *`, [intParam(req.params.id), due]);
    if (c) {
      const full = await checkouts.get(c.id);
      notify.pickedUp(await users.get(c.user_id), full);
      security.flash(req, 'ok', `Checked out “${full.title}” to ${full.first_name} ${full.last_name}. Due ${t.fmtDate(due)}.`);
    } else security.flash(req, 'error', 'That hold was already handled.');
    res.redirect(back(req));
  });

  app.post('/admin/checkouts/:id/return', requireStaff, async (req, res) => {
    const c = await db.one(`UPDATE checkouts SET status = 'returned', returned_at = now() WHERE id = $1 AND status = 'checked_out' RETURNING id`, [intParam(req.params.id)]);
    if (c) {
      const full = await checkouts.get(c.id);
      security.flash(req, 'ok', `“${full.title}” is checked in.${full.shelf_location ? ` It goes on shelf ${full.shelf_location}.` : ''}`);
    } else security.flash(req, 'error', 'That book was already checked in.');
    res.redirect(back(req));
  });

  app.post('/admin/checkouts/:id/cancel', requireStaff, async (req, res) => {
    const c = await db.one(`UPDATE checkouts SET status = 'cancelled', cancelled_at = now(), cancel_reason = 'Cancelled by library'
      WHERE id = $1 AND status = 'reserved' RETURNING id, user_id`, [intParam(req.params.id)]);
    if (c) {
      const full = await checkouts.get(c.id);
      notify.cancelledByLibrary(await users.get(c.user_id), full, clean(req.body.reason, 300));
      security.flash(req, 'ok', `Hold on “${full.title}” cancelled. ${full.first_name} was emailed.`);
    } else security.flash(req, 'error', 'That hold was already handled.');
    res.redirect(back(req));
  });

  app.post('/admin/checkouts/:id/extend', requireStaff, async (req, res) => {
    const s = req.settings;
    const c = await checkouts.get(intParam(req.params.id));
    if (!c || c.status !== 'checked_out') {
      security.flash(req, 'error', 'Only checked-out books can be extended.');
    } else if (c.times_extended >= s.max_extensions && req.user.role !== 'librarian') {
      security.flash(req, 'error', `This book has already been extended ${c.times_extended} time${c.times_extended === 1 ? '' : 's'}, the limit. Ask the librarian.`);
    } else {
      const from = new Date(Math.max(new Date(c.due_at).getTime(), Date.now()));
      const due = t.endOfLocalDay(from, Number(s.checkout_days));
      await db.query(`UPDATE checkouts SET due_at = $2, times_extended = times_extended + 1, due_reminder_sent = false, last_overdue_notice_at = NULL WHERE id = $1`, [c.id, due]);
      security.flash(req, 'ok', `“${c.title}” is now due ${t.fmtDate(due)}.`);
    }
    res.redirect(back(req));
  });

  app.get('/admin/checkouts/new', requireStaff, async (req, res) => {
    await page(req, res, 'checkouts', 'Check out at the desk', A.deskCheckout({ csrf: res.locals.csrf, books: await books.all() }));
  });

  app.post('/admin/checkouts/new', requireStaff, async (req, res) => {
    const values = { patron: clean(req.body.patron, 200), book: clean(req.body.book, 400) };
    const fail = async (error) => {
      res.status(422);
      await page(req, res, 'checkouts', 'Check out at the desk', A.deskCheckout({ csrf: res.locals.csrf, books: await books.all(), error, values }));
    };
    const patron = values.patron.includes('@')
      ? await users.byEmail(values.patron)
      : await db.one('SELECT * FROM users WHERE library_code = $1', [normalCode(values.patron)]);
    if (!patron) return fail('No patron has that library code or email.');
    if (patron.status !== 'approved') return fail(`${fullName(patron)}'s account is ${patron.status}, so they can't check out books.`);
    const idMatch = /^#(\d+)/.exec(values.book);
    const book = idMatch ? await books.get(Number(idMatch[1])) : null;
    if (!book) return fail('Choose the book from the list as you type, so the right one is used.');
    if (book.available <= 0) return fail(`All copies of “${book.title}” are checked out or on hold.`);
    const dup = await db.one(`SELECT id FROM checkouts WHERE user_id = $1 AND book_id = $2 AND status IN ('reserved','checked_out')`, [patron.id, book.id]);
    if (dup) return fail(`${patron.first_name} already has “${book.title}” on hold or checked out. Use Pickups & checkouts to mark it picked up.`);
    const due = t.endOfLocalDay(new Date(), Number(req.settings.checkout_days));
    const c = await db.one(`INSERT INTO checkouts (book_id, user_id, status, picked_up_at, due_at) VALUES ($1, $2, 'checked_out', now(), $3) RETURNING id`, [book.id, patron.id, due]);
    notify.pickedUp(patron, await checkouts.get(c.id));
    security.flash(req, 'ok', `Checked out “${book.title}” to ${fullName(patron)}. Due ${t.fmtDate(due)}.`);
    res.redirect('/admin/checkouts/new');
  });

  // ---------- Books ----------
  app.get('/admin/books', requireStaff, async (req, res) => {
    const q = clean(req.query.q, 200);
    const category = clean(req.query.category, 100);
    const noCover = req.query.nocover === '1';
    const show = ['review', 'uncategorized'].includes(req.query.show) ? req.query.show : '';
    const pg = Math.max(1, parseInt(req.query.page, 10) || 1);
    const sort = SORTS[req.query.sort] ? req.query.sort : 'title';
    const { rows, total } = await books.list({ q, category, noCover, includeInactive: true, review: show === 'review', uncategorized: show === 'uncategorized' },
      { limit: PAGE, offset: (pg - 1) * PAGE, sort });
    const keep = { q, category, nocover: noCover ? '1' : '', show };
    const params = new URLSearchParams(Object.entries({ ...keep, sort: sort === 'title' ? '' : sort }).filter(([, v]) => v));
    await page(req, res, 'books', 'Books', A.booksPage({
      rows, q, category, noCover, show, toReview: await books.toReview(), user: req.user, back: req.originalUrl || req.url,
      total, page: pg, pages: Math.ceil(total / PAGE), base: `/admin/books?${params}`,
      sort, sortBase: `/admin/books?${new URLSearchParams(Object.entries(keep).filter(([, v]) => v))}`, sorts: Object.entries(SORTS).map(([k, v]) => [k, v.label]),
      categories: await books.categories(), coverStatus: await covers.status(), csrf: res.locals.csrf,
    }));
  });

  app.get('/admin/books/new', requireStaff, async (req, res) => {
    await page(req, res, 'books', 'Add a book', A.bookForm({ csrf: res.locals.csrf, user: req.user, book: { copies_total: 1 }, categoryPaths: await books.categoryPaths(), isNew: true }));
  });

  // Suggested categories for the book on the screen (from the library's own catalog; nothing leaves the server).
  app.post('/admin/books/suggest-categories', requireStaff, security.rateLimit('catsuggest', { max: 120, windowMs: 600000 }), async (req, res) => {
    const b = req.body || {};
    const id = parseInt(b.id, 10) || null;
    const saved = id ? await db.one('SELECT id, author, series, publisher, format, audience, categories FROM books WHERE id = $1', [id]) : null;
    const book = {
      title: clean(b.title, 300), subtitle: clean(b.subtitle, 300), author: clean(b.author, 300), series: clean(b.series, 200),
      tags: clean(b.tags, 500), short_description: clean(b.short_description, 500), description: clean(b.description, 4000),
      publisher: clean(b.publisher, 200), format: clean(b.format, 40), audience: AUD.primary(b.audiences !== undefined ? b.audiences : b.audience),
      audiences: AUD.normalize(b.audiences !== undefined ? b.audiences : b.audience),
      subjects: (Array.isArray(b.subjects) ? b.subjects : []).slice(0, 30).map((x) => clean(x, 120)).filter(Boolean),
    };
    if (!book.title && !book.description && !book.author) return res.json({ suggestions: [], note: 'Type the title (and the writer, if you know it) first.' });
    const model = await catModel();
    const suggestions = catSuggest.suggest(model, book, { exclude: saved ? saved.id : null, saved });
    res.json({ suggestions, basis: model ? model.N : 0, note: suggestions.length ? '' : 'Nothing in the catalog is close enough to suggest. Choose from the list below.' });
  });

  // The librarian signs off on a book's categories, from the list of books to check (one, or every one shown).
  app.post('/admin/books/categories/confirm', requireLibrarian, async (req, res) => {
    const ids = [].concat(req.body.ids || [], req.body.id || []).map((x) => parseInt(x, 10)).filter(Boolean).slice(0, 200);
    const done = ids.length ? await db.many(`UPDATE books SET categories_ok_at = now(), categories_ok_by = $2
      WHERE id = ANY($1::int[]) AND categories <> '{}' AND categories_ok_at IS NULL RETURNING id`, [ids, req.user.id]) : [];
    security.flash(req, 'ok', done.length === 1 ? 'Signed off on that book’s categories.' : `Signed off on the categories of ${done.length} books.`);
    const back = String(req.body.back || '');
    res.redirect(back.startsWith('/admin/books') ? back : '/admin/books?show=review');
  });

  // GET: the server asks Open Library and Google itself. POST {isbn, google}: the same, with Google's answer as the
  // librarian's browser got it (Google refuses servers that ask without a key; public/js/app.js sends it).
  const lookupRoute = async (req, res, raw, google, deep) => {
    try {
      // Already in the catalog? Checked first, so it's said even when the lookup services find nothing.
      const forms = isbnLib.forms(raw);
      const dup = forms.length ? await db.one('SELECT id, title FROM books WHERE isbn = ANY($1) LIMIT 1', [forms]) : null;
      const result = await isbnLib.lookup(raw, { google: google && typeof google === 'object' ? google : null, deep: !!deep });
      if (dup) result.duplicate = dup;
      res.json(result);
    } catch {
      res.json({ error: 'The book lookup service didn’t answer. You can type the details in yourself.' });
    }
  };
  app.get('/admin/books/lookup', requireStaff, security.rateLimit('isbn', { max: 60, windowMs: 600000 }), (req, res) => lookupRoute(req, res, req.query.isbn, null));
  app.post('/admin/books/lookup', requireStaff, security.rateLimit('isbn', { max: 60, windowMs: 600000 }), (req, res) =>
    lookupRoute(req, res, (req.body && req.body.isbn) || '', req.body && req.body.google, req.body && req.body.deep));

  app.post('/admin/books', requireStaff, async (req, res) => {
    const { v, errors } = bookValues(req.body);
    if (Object.keys(errors).length) {
      res.status(422);
      return page(req, res, 'books', 'Add a book', A.bookForm({ csrf: res.locals.csrf, user: req.user, book: v, errors, categoryPaths: await books.categoryPaths(), isNew: true }));
    }
    const cover = await coverFrom(req.body);
    const details = mergeDetails(null, v.detailUpdates);
    const ok = signOff(req, v, null) === 'now';
    const row = await db.one(`INSERT INTO books (title, subtitle, author, isbn, category, audience, format, description, tags, publisher,
      published_year, pages, copies_total, shelf_location, call_number, series, subcategory, cover_image, cover_type, cover_status,
      short_description, details, active, categories, categories_ok_at, categories_ok_by, audiences)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24::text[],
        CASE WHEN $25::boolean THEN now() END, CASE WHEN $25::boolean THEN $26::int END, $27::text[]) RETURNING id`,
    [v.title, v.subtitle, v.author, v.isbn, v.category, v.audience, v.format, v.description, v.tags, v.publisher,
      v.published_year, v.pages, v.copies_total, v.shelf_location, v.call_number, v.series, v.subcategory,
      cover ? cover.data : null, cover ? cover.type : null, cover ? 'done' : 'none',
      v.short_description, details ? JSON.stringify(details) : null, req.body.active_present ? req.body.active === '1' : true,
      v.categories || [], ok, req.user.id, v.audiences || ['Adults']]);
    refreshSearch();
    security.flash(req, 'ok', `Added “${v.title}”.`);
    res.redirect(req.body.and_new ? '/admin/books/new' : `/admin/books/${row.id}/edit`);
  });

  app.get('/admin/books/:id/edit', requireStaff, async (req, res) => {
    const book = await books.get(intParam(req.params.id));
    if (!book) throw new HttpError(404, 'That book wasn’t found.');
    await page(req, res, 'books', 'Edit book', A.bookForm({ csrf: res.locals.csrf, user: req.user, book, categoryPaths: await books.categoryPaths(), history: await checkouts.forBook(book.id) }));
  });

  // From the book page: set or clear the book's badge (bestseller, award, classic...).
  app.post('/admin/books/:id/notable', requireStaff, async (req, res) => {
    const id = intParam(req.params.id);
    const kind = P.NOTABLE_KINDS.some(([k]) => k === req.body.kind) ? req.body.kind : null;
    const row = await db.one(`UPDATE books SET notable = $2, notable_kind = $3, notable_note = CASE WHEN $2 THEN notable_note ELSE NULL END
      WHERE id = $1 RETURNING title`, [id, !!kind, kind]);
    if (!row) throw new HttpError(404, 'That book wasn’t found.');
    refreshSearch();
    const label = kind && P.NOTABLE_KINDS.find(([k]) => k === kind)[2];
    security.flash(req, 'ok', kind ? `“${row.title}” now shows the “${label}” badge. You can add a short line about it on the edit page.` : `Removed the badge from “${row.title}”.`);
    res.redirect(`/books/${id}`);
  });

  app.post('/admin/books/:id', requireStaff, async (req, res) => {
    const id = intParam(req.params.id);
    const existing = await books.get(id);
    if (!existing) throw new HttpError(404, 'That book wasn’t found.');
    const { v, errors } = bookValues(req.body);
    if (errors.isbn && v.isbn === existing.isbn) delete errors.isbn; // an old catalog number, unchanged
    if (Object.keys(errors).length) {
      res.status(422);
      return page(req, res, 'books', 'Edit book', A.bookForm({ csrf: res.locals.csrf, user: req.user, book: { ...existing, ...v }, errors, categoryPaths: await books.categoryPaths() }));
    }
    const details = mergeDetails(existing.details, v.detailUpdates);
    const ok = signOff(req, v, existing);
    if (!v.categories) { v.categories = cats.pathsOf(existing); Object.assign(v, cats.primary(v.categories)); }
    if (!v.audiences) { v.audiences = AUD.of(existing); if (!v.audiences.length) v.audiences = ['Adults']; v.audience = v.audiences[0]; }
    await db.query(`UPDATE books SET title=$2, subtitle=$3, author=$4, isbn=$5, category=$6, audience=$7, format=$8, description=$9, tags=$10,
      publisher=$11, published_year=$12, pages=$13, copies_total=$14, shelf_location=$15, active=$16, call_number=$17, series=$18, subcategory=$19,
      short_description=$20, details=$21, categories=$22::text[],
      categories_ok_at = CASE $23::text WHEN 'now' THEN now() WHEN 'clear' THEN NULL ELSE categories_ok_at END,
      categories_ok_by = CASE $23::text WHEN 'now' THEN $24::int WHEN 'clear' THEN NULL ELSE categories_ok_by END, audiences=$25::text[], updated_at=now() WHERE id=$1`,
    [id, v.title, v.subtitle, v.author, v.isbn, v.category, v.audience, v.format, v.description, v.tags, v.publisher,
      v.published_year, v.pages, v.copies_total, v.shelf_location, req.body.active === '1', v.call_number, v.series, v.subcategory,
      v.short_description, details ? JSON.stringify(details) : null, v.categories, ok, req.user.id, v.audiences]);
    if (req.body.notable_form === '1') {
      const kind = P.NOTABLE_KINDS.some(([k]) => k === req.body.notable_kind) ? req.body.notable_kind : null;
      await db.query('UPDATE books SET notable = $2, notable_kind = $3, notable_note = $4 WHERE id = $1', [id, !!kind, kind, kind ? clean(req.body.notable_note, 200) || null : null]);
    }
    const cover = await coverFrom(req.body);
    if (cover) await db.query("UPDATE books SET cover_image = $2, cover_type = $3, cover_status = 'done', cover_note = 'added by staff' WHERE id = $1", [id, cover.data, cover.type]);
    else if (req.body.remove_cover === '1') await db.query("UPDATE books SET cover_image = NULL, cover_type = NULL, cover_status = 'none' WHERE id = $1", [id]);
    refreshSearch();
    security.flash(req, 'ok', `Saved “${v.title}”.`);
    res.redirect(`/admin/books/${id}/edit`);
  });

  app.post('/admin/books/:id/delete', requireStaff, async (req, res) => {
    const id = intParam(req.params.id);
    const book = await books.get(id);
    if (!book) throw new HttpError(404, 'That book wasn’t found.');
    if (book.out_count > 0) {
      security.flash(req, 'error', `“${book.title}” is on hold or checked out. Check it in or cancel the hold first.`);
      return res.redirect(`/admin/books/${id}/edit`);
    }
    const used = await db.one('SELECT count(*)::int AS n FROM checkouts WHERE book_id = $1', [id]);
    if (used.n) {
      await db.query('UPDATE books SET active = false, updated_at = now() WHERE id = $1', [id]);
      security.flash(req, 'ok', `“${book.title}” is archived and hidden from the catalog. Its checkout history is kept.`);
    } else {
      await db.query('DELETE FROM books WHERE id = $1', [id]);
      security.flash(req, 'ok', `“${book.title}” was removed.`);
    }
    refreshSearch();
    res.redirect('/admin/books');
  });

  app.get('/admin/books/import', requireStaff, async (req, res) => {
    await page(req, res, 'books', 'Import books', A.importPage({ csrf: res.locals.csrf, italics: await italics.state(db) }));
  });

  app.get('/admin/books/template.csv', requireStaff, async (req, res) => {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="library-books-template.csv"');
    res.send([
      'title,subtitle,author,isbn,category,audience,format,description,tags,publisher,year,pages,copies,shelf',
      '"Mere Christianity",,"C. S. Lewis",9780060652920,Apologetics,Adults,Book,"Lewis explains the core of Christian belief.","faith, reason",HarperOne,1952,227,2,A-4',
      '"The Jesus Storybook Bible","Every Story Whispers His Name","Sally Lloyd-Jones",9780310708254,"Children\'s Books; Bible Stories",Children,Book,,"bible stories, kids",Zonderkidz,2007,351,1,Children\'s corner',
    ].join('\r\n') + '\r\n');
  });

  app.post('/admin/books/import', requireStaff, async (req, res) => {
    const text = String(req.body.csv || '');
    const skipDup = req.body.skip_duplicates === '1';
    const result = { added: 0, updated: 0, skipped: [], format: 'simple', coversQueued: 0 };

    if (woo.isWooExport(text) && req.body.formatting_only === '1') {
      // The old export once more, only to bring back the italics and bold the first import dropped. A description is
      // changed only while it's still word for word what that import left, so nothing anyone has edited since is touched.
      result.format = 'formatting';
      const { books: rows } = woo.parseWoo(text);
      Object.assign(result, await italics.apply(db, rows.map((b) => ({ id: String(b.legacy_id || ''), title: b.title, description: b.description || '', short_description: b.short_description || '' }))));
      refreshSearch();
    } else if (woo.isWooExport(text)) {
      // The old library system's export: add new books, update ones imported before (matched by old ID).
      result.format = 'old';
      const { books: rows, skipped } = woo.parseWoo(text);
      result.skipped.push(...skipped);
      const existing = new Set((await db.many('SELECT legacy_id FROM books WHERE legacy_id IS NOT NULL')).map((r) => r.legacy_id));
      const COLS = ['legacy_id', 'call_number', 'title', 'author', 'category', 'subcategory', 'audience', 'format', 'description', 'tags',
        'publisher', 'published_year', 'pages', 'series', 'copies_total', 'active', 'details', 'cover_source_url', 'short_description', 'categories', 'audiences'];
      const ARRAYS = new Set(['categories', 'audiences']);
      for (let i = 0; i < rows.length; i += 100) {
        const chunk = rows.slice(i, i + 100);
        const params = [];
        const values = chunk.map((b) => {
          const ph = COLS.map((c) => { params.push(c === 'details' ? (b.details ? JSON.stringify(b.details) : null) : c === 'categories' ? b.categories || [] : c === 'audiences' ? AUD.normalize(b.audience) : b[c]); return `$${params.length}${ARRAYS.has(c) ? '::text[]' : ''}`; });
          return `(${ph.join(',')}, 'pending', ${b.categories && b.categories.length ? 'now()' : 'NULL'})`;
        });
        // The old library's categories were the librarian's own, so they count as signed off.
        await db.query(`INSERT INTO books (${COLS.join(', ')}, cover_status, categories_ok_at) VALUES ${values.join(',\n')}
          ON CONFLICT (legacy_id) WHERE legacy_id IS NOT NULL DO UPDATE SET
            call_number = EXCLUDED.call_number, title = EXCLUDED.title, author = EXCLUDED.author, category = EXCLUDED.category,
            subcategory = EXCLUDED.subcategory, audience = EXCLUDED.audience, format = EXCLUDED.format, description = EXCLUDED.description,
            tags = EXCLUDED.tags, publisher = EXCLUDED.publisher, published_year = EXCLUDED.published_year, pages = EXCLUDED.pages,
            series = EXCLUDED.series, copies_total = EXCLUDED.copies_total, active = EXCLUDED.active, details = EXCLUDED.details,
            cover_source_url = EXCLUDED.cover_source_url, short_description = EXCLUDED.short_description,
            categories = EXCLUDED.categories, categories_ok_at = EXCLUDED.categories_ok_at, categories_ok_by = NULL, audiences = EXCLUDED.audiences,
            cover_status = CASE WHEN books.cover_image IS NULL THEN 'pending' ELSE books.cover_status END,
            updated_at = now()`, params);
        for (const b of chunk) { if (existing.has(b.legacy_id)) result.updated++; else result.added++; }
      }
    refreshSearch();
      result.coversQueued = (await db.one("SELECT count(*)::int AS n FROM books WHERE cover_status = 'pending'")).n;
      covers.kick();
    } else {
      const rows = parseCsvObjects(text);
      for (let i = 0; i < rows.length && i < 5000; i++) {
        const r = rows[i];
        const { v, errors } = bookValues({ ...r, published_year: r.year || r.published_year, copies_total: r.copies || r.copies_total || 1 });
        if (errors.title) { result.skipped.push({ row: i + 2, reason: 'no title' }); continue; }
        if (r.audience && !v.audiences) { v.audiences = ['Everyone']; v.audience = 'Everyone'; } // a value we don't know
        if (!v.audiences) v.audiences = ['Adults'];
        if (skipDup) {
          const dup = v.isbn
            ? await db.one('SELECT id FROM books WHERE isbn = ANY($1) LIMIT 1', [isbnLib.forms(v.isbn).concat(v.isbn)])
            : await db.one('SELECT id FROM books WHERE lower(title) = lower($1) AND lower(COALESCE(author, \'\')) = lower(COALESCE($2, \'\')) LIMIT 1', [v.title, v.author]);
          if (dup) { result.skipped.push({ row: i + 2, reason: `“${v.title}” is already in the catalog` }); continue; }
        }
        // A list the librarian imports counts as signed off; one an assistant imports waits for the librarian.
        const ok = req.user.role === 'librarian' && !!(v.categories && v.categories.length);
        await db.query(`INSERT INTO books (title, subtitle, author, isbn, category, audience, format, description, tags, publisher, published_year, pages,
          copies_total, shelf_location, call_number, series, subcategory, cover_status, categories, categories_ok_at, categories_ok_by, audiences)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'none',$18::text[], CASE WHEN $19::boolean THEN now() END, CASE WHEN $19::boolean THEN $20::int END, $21::text[])`,
        [v.title, v.subtitle, v.author, v.isbn, v.category, v.audience, v.format, v.description, v.tags, v.publisher, v.published_year, v.pages,
          v.copies_total, v.shelf_location, v.call_number, v.series, v.subcategory, v.categories || [], ok, req.user.id, v.audiences]);
        result.added++;
      }
      if (!rows.length) result.skipped.push({ row: 1, reason: 'no rows found. Make sure the first line has the column names.' });
    }
    await page(req, res, 'books', 'Import books', A.importPage({ csrf: res.locals.csrf, result, italics: await italics.state(db) }));
  });

  // Download the whole catalog in the old library system's format.
  app.get('/admin/books/export.csv', requireStaff, async (req, res) => {
    const rows = await db.many(`SELECT ${require('../models').BOOK_COLS} FROM ${require('../models').BOOK_FROM} ORDER BY b.title`);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cbc-library-export-${t.dateKey(new Date())}.csv"`);
    res.send('\uFEFF' + woo.toWooCsv(rows, notify.BASE_URL));
  });

  // ---------- Covers ----------
  app.get('/admin/covers/status', requireStaff, async (req, res) => res.json(await covers.status()));

  app.post('/admin/covers/find-missing', requireStaff, async (req, res) => {
    const n = await covers.queueMissing();
    security.flash(req, 'ok', n ? `Looking for covers for ${n} book${n === 1 ? '' : 's'}. This runs in the background; you can keep working.` : 'Every book that can have a cover already has one or is being looked up.');
    res.redirect('/admin/books');
  });

  app.post('/admin/books/:id/find-cover', requireStaff, async (req, res) => {
    const id = intParam(req.params.id);
    await covers.queueBook(id);
    security.flash(req, 'ok', 'Looking for a cover now. Refresh this page in a few seconds.');
    res.redirect(`/admin/books/${id}/edit`);
  });

  // ---------- Applications (librarian) ----------
  app.get('/admin/applications', requireLibrarian, async (req, res) => {
    const pending = await db.many("SELECT * FROM users WHERE status = 'pending' ORDER BY created_at");
    const recent = await db.many("SELECT id, first_name, last_name, status FROM users WHERE status IN ('approved','denied') AND role = 'patron' ORDER BY COALESCE(approved_at, created_at) DESC LIMIT 10");
    await page(req, res, 'applications', 'Applications', A.applicationsPage({ csrf: res.locals.csrf, pending, recent, s: req.settings }));
  });

  app.post('/admin/applications/:id/approve', requireLibrarian, async (req, res) => {
    const u = await users.get(intParam(req.params.id));
    if (!u) throw new HttpError(404, 'That person wasn’t found.');
    if (u.status === 'approved') {
      security.flash(req, 'ok', `${fullName(u)} is already approved.`);
    } else {
      const updated = await approve(u);
      notify.approved(updated);
      security.flash(req, 'ok', `Approved ${fullName(u)}. Their library code is ${updated.library_code}, and it was emailed to them.`);
    }
    res.redirect(back(req, '/admin/applications'));
  });

  app.post('/admin/applications/:id/deny', requireLibrarian, async (req, res) => {
    const u = await db.one("UPDATE users SET status = 'denied' WHERE id = $1 AND status = 'pending' AND role = 'patron' RETURNING *", [intParam(req.params.id)]);
    if (u) {
      notify.denied(u);
      security.flash(req, 'ok', `${fullName(u)}’s application was denied.`);
    }
    res.redirect('/admin/applications');
  });

  app.post('/admin/settings/auto-approve', requireLibrarian, async (req, res) => {
    const on = req.body.auto_approve === '1';
    req.settings = await settingsStore.set({ auto_approve: on });
    security.flash(req, 'ok', on ? 'Automatic approval is on. New applicants are approved right away.' : 'Automatic approval is off. You’ll review new applications.');
    res.redirect('/admin/applications');
  });

  // ---------- Patrons ----------
  app.get('/admin/patrons', requireStaff, async (req, res) => {
    const q = clean(req.query.q, 200);
    const status = ['approved', 'pending', 'paused', 'denied'].includes(req.query.status) ? req.query.status : '';
    const where = [];
    const params = [];
    if (status) { params.push(status); where.push(`u.status = $${params.length}`); }
    if (q) {
      params.push(`%${q}%`);
      const i = params.length;
      where.push(`(u.first_name || ' ' || u.last_name ILIKE $${i} OR u.email ILIKE $${i} OR u.phone ILIKE $${i} OR u.library_code ILIKE $${i})`);
    }
    const rows = await db.many(`SELECT u.*, (SELECT count(*) FROM checkouts c WHERE c.user_id = u.id AND c.status IN ('reserved','checked_out'))::int AS active_count
      FROM users u ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY u.last_name, u.first_name LIMIT 500`, params);
    const countRows = await db.many('SELECT status, count(*)::int AS n FROM users GROUP BY status');
    const counts = { all: countRows.reduce((a, r) => a + r.n, 0) };
    for (const r of countRows) counts[r.status] = r.n;
    await page(req, res, 'patrons', 'Patrons', A.patronsPage({ rows, q, status, counts, csrf: res.locals.csrf, user: req.user }));
  });

  // Add a patron directly (no application needed). They get an email with their code and a set-password link.
  app.post('/admin/patrons/new', requireLibrarian, async (req, res) => {
    const first = clean(req.body.first_name, 120);
    const last = clean(req.body.last_name, 120);
    const email = clean(req.body.email, 200).toLowerCase();
    if (!first || !last || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      security.flash(req, 'error', 'First name, last name and a valid email are required.');
      return res.redirect('/admin/patrons');
    }
    if (await users.byEmail(email)) {
      security.flash(req, 'error', 'That email already has an account.');
      return res.redirect('/admin/patrons');
    }
    const tok = security.token(24);
    const row = await db.one(`INSERT INTO users (email, password_hash, first_name, last_name, phone, role, status, library_code, approved_at, reset_token_hash, reset_expires)
      VALUES ($1, $2, $3, $4, $5, 'patron', 'approved', $6, now(), $7, now() + interval '7 days') RETURNING id`,
    [email, await security.hashPassword(security.tempPassword()), first, last, clean(req.body.phone, 40) || null, await users.nextCode(), security.sha256(tok)]);
    const u = await users.get(row.id);
    notify.accountCreated(u, { link: notify.url(`/reset/${tok}`), role: 'patron', addedBy: fullName(req.user) });
    security.flash(req, 'ok', `Added ${fullName(u)} (library code ${u.library_code}). We emailed them their code and a link to set their password.`);
    res.redirect(`/admin/patrons/${u.id}`);
  });

  async function patronView(req, res, id, extra = {}) {
    const patron = await users.get(id);
    if (!patron) throw new HttpError(404, 'That person wasn’t found.');
    const items = await checkouts.forUser(id);
    await page(req, res, 'patrons', null, A.patronPage({ user: req.user, patron, items, csrf: res.locals.csrf, now: new Date(), ...extra }));
  }

  // ---- Card numbers from the old library: match a pasted list to accounts here, check it, then use them ----
  async function matchOldNumbers(text) {
    const rows = [];
    const seen = new Map();
    for (const [i, raw] of String(text || '').split(/\r?\n/).entries()) {
      const line = raw.trim(); if (!line) continue;
      const cells = line.split(/\t|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((x) => x.replace(/^"|"$/g, '').trim()).filter(Boolean);
      const numCell = cells.find((x) => /^(?:#|no\.?\s*|cbc-?\s*)?\d{1,7}$/i.test(x));
      if (!numCell) { if (i === 0) continue; rows.push({ line, problem: 'No card number on this line.' }); continue; } // a heading line is skipped
      const code = normalCode(numCell);
      const rest = cells.filter((x) => x !== numCell);
      const email = rest.find((x) => x.includes('@'));
      const name = rest.filter((x) => !x.includes('@')).join(' ').replace(/\s+/g, ' ').trim();
      let u = email ? await users.byEmail(email) : null;
      if (!u && name) {
        // "First Last" or "Last, First" (a comma inside one cell) or the two names in two cells
        const flip = name.includes(',') ? name.split(',').map((x) => x.trim()).reverse().join(' ') : name;
        const found = await db.many(`SELECT * FROM users WHERE lower(first_name || ' ' || last_name) = lower($1) OR lower(last_name || ' ' || first_name) = lower($1)`, [flip]);
        if (found.length === 1) u = found[0];
        else if (found.length > 1) { rows.push({ line, code, problem: `${found.length} accounts are named ${flip}. Add the email to this line.` }); continue; }
      }
      if (!u) { rows.push({ line, code, problem: 'No account here matches. They can apply (or you can add them) first.' }); continue; }
      const holder = await db.one('SELECT id, first_name, last_name FROM users WHERE library_code = $1 AND id <> $2', [code, u.id]);
      if (holder) { rows.push({ line, code, user: u, problem: `${code} already belongs to ${holder.first_name} ${holder.last_name}.` }); continue; }
      if (seen.has(code)) { rows.push({ line, code, user: u, problem: `${code} is on another line too.` }); continue; }
      if (seen.has('u' + u.id)) { rows.push({ line, code, user: u, problem: `${u.first_name} ${u.last_name} is on another line too.` }); continue; }
      seen.set(code, 1); seen.set('u' + u.id, 1);
      rows.push({ line, code, user: u, same: u.library_code === code });
    }
    return rows;
  }
  app.get('/admin/patrons/old-numbers', requireLibrarian, async (req, res) => {
    await page(req, res, 'patrons', 'Card numbers from the old library', A.oldNumbersPage({ csrf: res.locals.csrf }));
  });
  app.post('/admin/patrons/old-numbers', requireLibrarian, async (req, res) => {
    const text = String(req.body.list || '').slice(0, 100000);
    const rows = await matchOldNumbers(text);
    if (req.body.apply === '1') {
      const good = rows.filter((r) => r.user && !r.problem && !r.same);
      await db.tx(async (c) => { for (const r of good) await c.query('UPDATE users SET library_code = $2 WHERE id = $1', [r.user.id, r.code]); });
      security.flash(req, 'ok', good.length ? `Gave ${good.length} ${good.length === 1 ? 'person their' : 'people their'} old library card number.` : 'Nothing to change.');
      return res.redirect('/admin/patrons');
    }
    await page(req, res, 'patrons', 'Card numbers from the old library', A.oldNumbersPage({ csrf: res.locals.csrf, text, rows }));
  });

  app.get('/admin/patrons/:id', requireStaff, async (req, res) => patronView(req, res, intParam(req.params.id)));

  app.post('/admin/patrons/:id', requireLibrarian, async (req, res) => {
    const id = intParam(req.params.id);
    const email = clean(req.body.email, 200).toLowerCase();
    const first = clean(req.body.first_name, 120);
    const last = clean(req.body.last_name, 120);
    if (!first || !last || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      security.flash(req, 'error', 'Name and a valid email are required.');
      return res.redirect(`/admin/patrons/${id}`);
    }
    const clash = await users.byEmail(email);
    if (clash && clash.id !== id) {
      security.flash(req, 'error', 'Another account already uses that email.');
      return res.redirect(`/admin/patrons/${id}`);
    }
    // The library code can be changed by hand, e.g. to the card number someone had in the old library.
    const before = await db.one('SELECT library_code FROM users WHERE id = $1', [id]);
    let code = before ? before.library_code : null;
    if (req.body.library_code !== undefined && clean(req.body.library_code, 40)) {
      const want = normalCode(req.body.library_code);
      if (!want) { security.flash(req, 'error', 'A library code needs a number, like 1004 or CBC-1004.'); return res.redirect(`/admin/patrons/${id}`); }
      const holder = await db.one('SELECT id, first_name, last_name FROM users WHERE library_code = $1 AND id <> $2', [want, id]);
      if (holder) { security.flash(req, 'error', `${want} already belongs to ${holder.first_name} ${holder.last_name}.`); return res.redirect(`/admin/patrons/${id}`); }
      code = want;
    }
    const rest = ['phone', 'address', 'city', 'state', 'zip'].map((k) => clean(req.body[k], 120) || null);
    await db.query('UPDATE users SET first_name=$2, last_name=$3, email=$4, phone=$5, address=$6, city=$7, state=$8, zip=$9, library_code=$10 WHERE id=$1', [id, first, last, email, ...rest, code]);
    security.flash(req, 'ok', before && code !== before.library_code ? `Details saved. ${first}’s library code is now ${code}; let them know.` : 'Details saved.');
    res.redirect(`/admin/patrons/${id}`);
  });

  app.post('/admin/patrons/:id/pause', requireLibrarian, async (req, res) => {
    const id = intParam(req.params.id);
    if (id === req.user.id) throw new HttpError(400, 'You can’t pause your own account.');
    const u = await db.one("UPDATE users SET status = 'paused' WHERE id = $1 AND status = 'approved' RETURNING *", [id]);
    if (u) { notify.paused(u); security.flash(req, 'ok', `${fullName(u)}’s account is paused.`); }
    res.redirect(`/admin/patrons/${id}`);
  });

  app.post('/admin/patrons/:id/resume', requireLibrarian, async (req, res) => {
    const id = intParam(req.params.id);
    const u = await db.one("UPDATE users SET status = 'approved' WHERE id = $1 AND status = 'paused' RETURNING *", [id]);
    if (u) { notify.resumed(u); security.flash(req, 'ok', `${fullName(u)}’s account is active again. We emailed them.`); }
    res.redirect(`/admin/patrons/${id}`);
  });

  app.post('/admin/patrons/:id/reset-password', requireLibrarian, async (req, res) => {
    const id = intParam(req.params.id);
    const temp = security.tempPassword();
    const tok = security.token(24);
    await db.query("UPDATE users SET password_hash = $2, reset_token_hash = $3, reset_expires = now() + interval '7 days' WHERE id = $1", [id, await security.hashPassword(temp), security.sha256(tok)]);
    await db.query("DELETE FROM sessions WHERE data->>'userId' = $1", [String(id)]);
    notify.passwordSetByStaff(await users.get(id), notify.url(`/reset/${tok}`));
    await patronView(req, res, id, { tempPassword: temp });
  });

  app.post('/admin/patrons/:id/delete', requireLibrarian, async (req, res) => {
    const id = intParam(req.params.id);
    if (id === req.user.id) throw new HttpError(400, 'You can’t delete your own account.');
    const u = await users.get(id);
    if (!u) throw new HttpError(404, 'That person wasn’t found.');
    if (await users.activeCount(id)) {
      security.flash(req, 'error', `${fullName(u)} still has books on hold or checked out. Check them in or cancel the holds first.`);
      return res.redirect(`/admin/patrons/${id}`);
    }
    if (u.role === 'librarian') {
      const n = (await db.one("SELECT count(*)::int AS n FROM users WHERE role = 'librarian'")).n;
      if (n <= 1) throw new HttpError(400, 'The library needs at least one librarian.');
    }
    await db.query("DELETE FROM sessions WHERE data->>'userId' = $1", [String(id)]);
    await db.query('DELETE FROM users WHERE id = $1', [id]);
    security.flash(req, 'ok', `${fullName(u)}’s account was deleted.`);
    res.redirect('/admin/patrons');
  });

  // ---------- Staff (librarian) ----------
  const staffList = () => db.many("SELECT * FROM users WHERE role IN ('librarian','assistant') ORDER BY role DESC, last_name");

  app.get('/admin/staff', requireLibrarian, async (req, res) => {
    await page(req, res, 'staff', 'Staff', A.staffPage({ csrf: res.locals.csrf, staff: await staffList(), user: req.user }));
  });

  app.post('/admin/staff/promote', requireLibrarian, async (req, res) => {
    const who = clean(req.body.who, 200);
    const role = req.body.role === 'librarian' ? 'librarian' : 'assistant';
    const u = who.includes('@') ? await users.byEmail(who) : await db.one('SELECT * FROM users WHERE library_code = $1', [normalCode(who)]);
    if (!u) {
      security.flash(req, 'error', 'No account has that email or library code. Use “Create a new staff account” instead.');
      return res.redirect('/admin/staff');
    }
    let updated = u;
    if (u.status !== 'approved') updated = await approve(u);
    await db.query('UPDATE users SET role = $2 WHERE id = $1', [u.id, role]);
    if (u.role !== role) notify.staffRole(updated, role);
    security.flash(req, 'ok', `${fullName(updated)} is now ${role === 'librarian' ? 'a librarian' : 'an assistant'}.`);
    res.redirect('/admin/staff');
  });

  app.post('/admin/staff/create', requireLibrarian, async (req, res) => {
    const first = clean(req.body.first_name, 120);
    const last = clean(req.body.last_name, 120);
    const email = clean(req.body.email, 200).toLowerCase();
    const role = req.body.role === 'librarian' ? 'librarian' : 'assistant';
    if (!first || !last || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      security.flash(req, 'error', 'First name, last name and a valid email are required.');
      return res.redirect('/admin/staff');
    }
    if (await users.byEmail(email)) {
      security.flash(req, 'error', 'That email already has an account. Use “Give an existing patron staff access.”');
      return res.redirect('/admin/staff');
    }
    const temp = security.tempPassword();
    const code = await users.nextCode();
    const tok = security.token(24);
    const row = await db.one(`INSERT INTO users (email, password_hash, first_name, last_name, role, status, library_code, approved_at, reset_token_hash, reset_expires)
      VALUES ($1,$2,$3,$4,$5,'approved',$6, now(), $7, now() + interval '7 days') RETURNING id`, [email, await security.hashPassword(temp), first, last, role, code, security.sha256(tok)]);
    notify.accountCreated(await users.get(row.id), { link: notify.url(`/reset/${tok}`), role, addedBy: fullName(req.user) });
    await page(req, res, 'staff', 'Staff', A.staffPage({ csrf: res.locals.csrf, staff: await staffList(), user: req.user, tempPassword: temp, created: `${first} ${last}` }));
  });

  app.post('/admin/staff/:id/remove', requireLibrarian, async (req, res) => {
    const id = intParam(req.params.id);
    if (id === req.user.id) throw new HttpError(400, 'You can’t remove your own staff access.');
    const u = await users.get(id);
    if (u && u.role === 'librarian') {
      const n = (await db.one("SELECT count(*)::int AS n FROM users WHERE role = 'librarian'")).n;
      if (n <= 1) throw new HttpError(400, 'The library needs at least one librarian.');
    }
    if (u) {
      await db.query("UPDATE users SET role = 'patron' WHERE id = $1", [id]);
      security.flash(req, 'ok', `${fullName(u)} no longer has staff access.`);
    }
    res.redirect('/admin/staff');
  });

  // ---------- Settings (librarian) ----------
  app.get('/admin/settings', requireLibrarian, async (req, res) => {
    await page(req, res, 'settings', 'Settings', A.settingsPage({ csrf: res.locals.csrf, s: req.settings, mailOn: mailer.enabled(), pushOn: push.enabled() }));
  });

  app.post('/admin/settings', requireLibrarian, async (req, res) => {
    const b = req.body;
    const time = (v, fb) => (/^\d{2}:\d{2}$/.test(v || '') ? v : fb);
    const today = t.dateKey(new Date());
    const closed = String(b.closed_dates || '').split(/[\s,]+/).map((x) => x.trim())
      .filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x) && x >= today);
    const days = [].concat(b.pickup_days || []).map(Number).filter((d) => d >= 1 && d <= 7);
    const s = req.settings;
    const next = {
      checkout_days: int(b.checkout_days, { min: 1, max: 365, fallback: s.checkout_days }),
      max_books: int(b.max_books, { min: 1, max: 50, fallback: s.max_books }),
      max_extensions: int(b.max_extensions, { min: 0, max: 10, fallback: s.max_extensions }),
      missed_pickup_days: int(b.missed_pickup_days, { min: 1, max: 30, fallback: s.missed_pickup_days }),
      auto_approve: b.auto_approve === '1',
      pickup_days: days.length ? [...new Set(days)].sort() : s.pickup_days,
      pickup_start: time(b.pickup_start, s.pickup_start),
      pickup_end: time(b.pickup_end, s.pickup_end),
      slot_minutes: int(b.slot_minutes, { min: 5, max: 120, fallback: s.slot_minutes }),
      slot_capacity: int(b.slot_capacity, { min: 1, max: 20, fallback: s.slot_capacity }),
      booking_window_days: int(b.booking_window_days, { min: 1, max: 90, fallback: s.booking_window_days }),
      min_lead_minutes: int(b.min_lead_minutes, { min: 0, max: 2880, fallback: s.min_lead_minutes }),
      closed_dates: [...new Set(closed)].sort(),
      library_name: clean(b.library_name, 150) || s.library_name,
      short_name: clean(b.short_name, 40) || s.short_name,
      church_name: clean(b.church_name, 150) || s.church_name,
      welcome_message: clean(b.welcome_message, 600) || s.welcome_message,
      library_address: clean(b.library_address, 200),
      contact_phone: clean(b.contact_phone, 40),
      contact_email: clean(b.contact_email, 120),
    };
    if (next.pickup_end <= next.pickup_start) {
      security.flash(req, 'error', 'Closing time must be after opening time. Nothing was saved.');
      return res.redirect('/admin/settings');
    }
    if (!days.length) security.flash(req, 'error', 'Pick at least one pickup day. The previous days were kept.');
    req.settings = await settingsStore.set(next);
    security.flash(req, 'ok', 'Settings saved.');
    res.redirect('/admin/settings');
  });
};
