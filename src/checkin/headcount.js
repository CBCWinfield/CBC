'use strict';
// Head count (1 Dec 2026, Pastor Anthony): the number of people in each Sunday and Wednesday service.
// Sunday counts adults and kids; Wednesday also counts teens and infants/toddlers. Each service's total is the sum.
// Two ways in: the church admin (/checkin/count, co-admins and up), and a tucked-away page (/count) for whoever does
// the counting, opened with a PIN the admin sets. The PIN unlocks that phone for a year, so they don't log in each
// time; changing the PIN locks every phone that used the old one.
const crypto = require('node:crypto');
const db = require('../db');
const security = require('../lib/security');
const t = require('../lib/time');
const { html, raw } = require('../lib/html');
const P = require('../views/parts');
const D = require('./data');
const { clean } = require('../routes/guards');

const SERVICES = {
  sunday: { label: 'Sunday', day: 7, fields: ['adults', 'kids'] },
  wednesday: { label: 'Wednesday', day: 3, fields: ['adults', 'kids', 'teens', 'little'] },
};
const FIELD = { adults: 'Adults', kids: 'Kids', teens: 'Teens', little: 'Infants and toddlers' };
const COOKIE = 'cbc_count';
const PIN_KEY = 'headcount_pin';
const secure = process.env.NODE_ENV === 'production';

const today = () => t.dateKey(new Date());
const isKey = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const keyOf = (d) => (d instanceof Date ? t.dateKey(d) : String(d).slice(0, 10));
const niceDate = (k) => t.fmtDateYear(t.zoned(...k.split('-').map(Number), 12));
// The service to show first: Wednesday on a Wednesday, otherwise Sunday.
const defaultService = () => (t.weekdayOfKey(today()) === 3 ? 'wednesday' : 'sunday');
// The most recent date (today or earlier) that falls on the service's day.
function lastDateFor(service) {
  let k = today();
  for (let i = 0; i < 7 && t.weekdayOfKey(k) !== SERVICES[service].day; i++) k = t.addDaysKey(k, -1);
  return k;
}
const num = (v) => {
  const n = Number(String(v == null ? '' : v).replace(/[^0-9]/g, ''));
  return Number.isFinite(n) && String(v).trim() !== '' ? Math.min(n, 100000) : null;
};
const totalOf = (r) => SERVICES[r.service].fields.reduce((s, f) => s + (r[f] || 0), 0);

// ---- PIN
async function pinHash() {
  const row = await db.one('SELECT value FROM settings WHERE key = $1', [PIN_KEY]);
  return row && typeof row.value === 'string' ? row.value : null;
}
const unlockToken = (hash) => crypto.createHmac('sha256', hash).update('headcount').digest('base64url');
async function unlocked(req) {
  const hash = await pinHash();
  const c = req.cookies[COOKIE];
  if (!hash || !c) return false;
  const want = unlockToken(hash);
  return c.length === want.length && crypto.timingSafeEqual(Buffer.from(c), Buffer.from(want));
}

// ---- data
async function load(date, service) {
  return db.one('SELECT * FROM head_counts WHERE count_date = $1 AND service = $2', [date, service]);
}
async function recent(limit = 20) {
  return db.many('SELECT * FROM head_counts ORDER BY count_date DESC, service LIMIT $1', [limit]);
}
async function save(body, who) {
  const service = SERVICES[body.service] ? body.service : null;
  const date = isKey(body.date) ? body.date : null;
  if (!service || !date) return { error: 'Choose the service and the date.' };
  if (date > today()) return { error: 'That date hasn’t happened yet.' };
  const v = {};
  for (const f of SERVICES[service].fields) v[f] = num(body[f]);
  if (SERVICES[service].fields.every((f) => v[f] == null)) return { error: 'Type at least one number.' };
  await db.query(
    `INSERT INTO head_counts (count_date, service, adults, kids, teens, little, entered_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, now())
     ON CONFLICT (count_date, service) DO UPDATE SET adults = EXCLUDED.adults, kids = EXCLUDED.kids, teens = EXCLUDED.teens,
       little = EXCLUDED.little, entered_by = EXCLUDED.entered_by, updated_at = now()`,
    [date, service, v.adults, v.kids, v.teens == null ? null : v.teens, v.little == null ? null : v.little, clean(who, 80) || null]
  );
  const row = { service, ...v };
  return { ok: true, date, service, total: totalOf(row) };
}

// ---- views
function form({ action, csrf, service, date, row, saved, error }) {
  const s = SERVICES[service];
  const tab = (key) =>
    html`<a class="hc-tab" href="${action}?service=${key}"${key === service ? raw(' aria-current="page"') : ''}>${SERVICES[key].label}</a>`;
  return html`
  <nav class="hc-tabs" aria-label="Service">${tab('sunday')}${tab('wednesday')}</nav>
  ${saved ? html`<div class="hc-saved" role="status">Saved: ${s.label}, ${niceDate(saved.date)}. Total <strong>${saved.total}</strong>.</div>` : ''}
  ${error ? html`<div class="flash flash-error" role="alert">${error}</div>` : ''}
  <form method="post" action="${action}" class="hc-form" id="hc-form">
    ${P.csrfField(csrf)}
    <input type="hidden" name="service" value="${service}">
    <div class="field"><label for="hc-date">${s.label} date</label><input id="hc-date" type="date" name="date" value="${date}" max="${today()}" required></div>
    ${s.fields.map(
      (f) => html`<div class="field hc-line"><label for="hc-${f}">${FIELD[f]}</label>
        <input id="hc-${f}" name="${f}" type="number" inputmode="numeric" min="0" max="100000" step="1" value="${row && row[f] != null ? row[f] : ''}" data-hc-n></div>`
    )}
    <div class="hc-total"><span>Total for ${s.label}</span><strong id="hc-total">${row ? totalOf(row) : 0}</strong></div>
    <button class="btn" type="submit">${row ? 'Update the count' : 'Save the count'}</button>
    ${row ? html`<p class="small muted">Already counted${row.entered_by ? ` by ${row.entered_by}` : ''}. Saving replaces those numbers.</p>` : ''}
  </form>`;
}

function history(rows, link) {
  if (!rows.length) return html`<p class="muted">No counts yet.</p>`;
  const avg = (svc) => {
    const r = rows.filter((x) => x.service === svc);
    return r.length ? Math.round(r.reduce((s, x) => s + totalOf(x), 0) / r.length) : null;
  };
  const cell = (r, f) => (SERVICES[r.service].fields.includes(f) ? (r[f] == null ? '—' : r[f]) : '');
  return html`
  <div class="ci-stats">
    ${['sunday', 'wednesday'].filter((k) => avg(k) != null).map((k) => html`<div class="ci-stat"><span>${SERVICES[k].label} average</span><strong>${avg(k)}</strong><small>over the counts below</small></div>`)}
  </div>
  <div class="table-wrap"><table class="table ci-report hc-table"><thead><tr><th>Date</th><th>Service</th><th>Adults</th><th>Kids</th><th>Teens</th><th>Infants and toddlers</th><th>Total</th></tr></thead><tbody>
    ${rows.map((r) => {
      const k = keyOf(r.count_date);
      return html`<tr><td>${link ? html`<a href="${link}?service=${r.service}&date=${k}">${niceDate(k)}</a>` : niceDate(k)}</td><td>${SERVICES[r.service].label}</td>
        <td>${cell(r, 'adults')}</td><td>${cell(r, 'kids')}</td><td>${cell(r, 'teens')}</td><td>${cell(r, 'little')}</td><td><strong>${totalOf(r)}</strong></td></tr>`;
    })}
  </tbody></table></div>`;
}

function pick(q) {
  const service = SERVICES[q.service] ? q.service : defaultService();
  const date = isKey(q.date) && q.date <= today() ? q.date : lastDateFor(service);
  return { service, date };
}

function routes(app, { render, needRole, currentEvent }) {
  // ---- in the church admin
  app.get('/checkin/count', needRole('coadmin'), async (req, res) => {
    req.ciEvent = await currentEvent(req);
    const { service, date } = pick(req.query);
    const saved = req.session.hcSaved || null;
    delete req.session.hcSaved;
    const hasPin = Boolean(await pinHash());
    const body = html`
    <div class="ci-section-head"><div><h1>Head count</h1><p class="muted">Sunday counts adults and kids. Wednesday also counts teens and infants and toddlers.</p></div></div>
    <div class="two-col">
      <section class="box"><h2 class="box-head">Enter a count</h2><div class="box-body">${form({ action: '/checkin/count', csrf: res.locals.csrf, service, date, row: await load(date, service), saved })}</div></section>
      <section class="box"><h2 class="box-head">Counting page with a PIN</h2><div class="box-body">
        <p>Whoever counts can use <a href="/count">cbcwinfield.org/count</a> on their phone without logging in. They type the PIN once and that phone stays unlocked.</p>
        <p class="small muted">${hasPin ? 'A PIN is set. Setting a new one locks every phone that used the old one.' : 'No PIN yet: set one to turn the counting page on.'}</p>
        <form method="post" action="/checkin/count/pin" class="hc-pin-set">${P.csrfField(res.locals.csrf)}
          <div class="field"><label for="hc-newpin">${hasPin ? 'New PIN' : 'PIN'} (4 to 8 digits)</label><input id="hc-newpin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" autocomplete="new-password" required></div>
          <button class="btn btn-quiet" type="submit">${hasPin ? 'Change the PIN' : 'Set the PIN'}</button>
        </form>
      </div></section>
    </div>
    <section class="box"><h2 class="box-head">Recent counts <a class="small" href="/checkin/attendance">All weeks and spreadsheet →</a></h2><div class="box-body">${history(await recent(30), '/checkin/count')}</div></section>
    <script src="/js/count.js?v=1" defer></script>`;
    render(req, res, body, { title: 'Head count', tab: 'count' });
  });
  app.post('/checkin/count', needRole('coadmin'), async (req, res) => {
    const r = await save(req.body, `${req.user.first_name || ''} ${req.user.last_name || ''}`.trim());
    if (r.error) security.flash(req, 'error', r.error);
    else req.session.hcSaved = { date: r.date, total: r.total };
    res.redirect(`/checkin/count?service=${encodeURIComponent(r.service || req.body.service || '')}&date=${encodeURIComponent(r.date || req.body.date || '')}`);
  });
  app.post('/checkin/count/pin', needRole('coadmin'), async (req, res) => {
    const pin = String(req.body.pin || '');
    if (!/^\d{4,8}$/.test(pin)) {
      security.flash(req, 'error', 'The PIN must be 4 to 8 digits.');
      return res.redirect('/checkin/count');
    }
    const hash = await security.hashPassword(pin);
    await db.query('INSERT INTO settings (key, value) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', [PIN_KEY, JSON.stringify(hash)]);
    security.flash(req, 'success', 'PIN saved. Give it to whoever does the counting.');
    res.redirect('/checkin/count');
  });

  // ---- every week's attendance, kept for good, with a spreadsheet download
  const weeksOf = (rows) => {
    // a week runs Sunday to Saturday, so a Sunday and the Wednesday after it share a row
    const m = new Map();
    for (const r of rows) {
      const k = keyOf(r.count_date);
      let wk = k;
      while (t.weekdayOfKey(wk) !== 7) wk = t.addDaysKey(wk, -1);
      if (!m.has(wk)) m.set(wk, { week: wk, sunday: null, wednesday: null });
      m.get(wk)[r.service] = r;
    }
    return [...m.values()].sort((x, y) => (x.week < y.week ? 1 : -1));
  };
  async function rangeRows(q) {
    const from = isKey(q.from) ? q.from : null,
      to = isKey(q.to) ? q.to : null;
    return db.many(
      `SELECT * FROM head_counts WHERE ($1::date IS NULL OR count_date >= $1) AND ($2::date IS NULL OR count_date <= $2) ORDER BY count_date DESC, service`,
      [from, to]
    );
  }
  app.get('/checkin/attendance', needRole('coadmin'), async (req, res) => {
    req.ciEvent = await currentEvent(req);
    const from = isKey(req.query.from) ? req.query.from : '',
      to = isKey(req.query.to) ? req.query.to : '';
    const weeks = weeksOf(await rangeRows(req.query));
    const v = (r, f) => (r && r[f] != null ? r[f] : '');
    const tot = (r) => (r ? totalOf(r) : '');
    const avg = (svc) => {
      const r = weeks.map((w) => w[svc]).filter(Boolean);
      return r.length ? Math.round(r.reduce((s, x) => s + totalOf(x), 0) / r.length) : '—';
    };
    const qs = new URLSearchParams({ from, to }).toString();
    const body = html`
    <div class="ci-section-head"><div><h1>Attendance</h1><p class="muted">Every week's head count, Sunday and Wednesday, kept for good.</p></div>
      <div class="ci-family-tools"><a class="btn btn-small" href="/checkin/attendance.csv?${qs}">Download spreadsheet (CSV)</a><a class="btn btn-quiet btn-small" href="/checkin/count">Enter a count</a></div></div>
    <form class="filters" method="get" action="/checkin/attendance">
      <div class="field"><label for="a-from">From</label><input id="a-from" type="date" name="from" value="${from}"></div>
      <div class="field"><label for="a-to">To</label><input id="a-to" type="date" name="to" value="${to}"></div>
      <button class="btn btn-quiet" type="submit">Show</button>
    </form>
    <div class="ci-stats">
      <div class="ci-stat"><span>Weeks</span><strong>${weeks.length}</strong><small>with a count</small></div>
      <div class="ci-stat"><span>Sunday average</span><strong>${avg('sunday')}</strong><small>adults and kids</small></div>
      <div class="ci-stat"><span>Wednesday average</span><strong>${avg('wednesday')}</strong><small>everyone counted</small></div>
    </div>
    ${weeks.length
      ? html`<div class="table-wrap"><table class="table ci-report hc-table"><thead>
          <tr><th rowspan="2">Week of</th><th colspan="3">Sunday</th><th colspan="5">Wednesday</th><th rowspan="2">Week total</th></tr>
          <tr><th>Adults</th><th>Kids</th><th>Total</th><th>Adults</th><th>Kids</th><th>Teens</th><th>Infants and toddlers</th><th>Total</th></tr></thead><tbody>
          ${weeks.map((w) => html`<tr><td>${niceDate(w.week)}</td>
            <td>${v(w.sunday, 'adults')}</td><td>${v(w.sunday, 'kids')}</td><td><strong>${tot(w.sunday)}</strong></td>
            <td>${v(w.wednesday, 'adults')}</td><td>${v(w.wednesday, 'kids')}</td><td>${v(w.wednesday, 'teens')}</td><td>${v(w.wednesday, 'little')}</td><td><strong>${tot(w.wednesday)}</strong></td>
            <td><strong>${(w.sunday ? totalOf(w.sunday) : 0) + (w.wednesday ? totalOf(w.wednesday) : 0)}</strong></td></tr>`)}
        </tbody></table></div>`
      : html`<p class="muted">No counts in this range yet.</p>`}`;
    render(req, res, body, { title: 'Attendance', tab: 'attendance' });
  });
  app.get('/checkin/attendance.csv', needRole('coadmin'), async (req, res) => {
    const rows = (await rangeRows(req.query)).slice().reverse();
    const cell = (x) => (x == null ? '' : /[",\n]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : String(x));
    const lines = [['Date', 'Service', 'Adults', 'Kids', 'Teens', 'Infants and toddlers', 'Total', 'Entered by'].join(',')];
    for (const r of rows)
      lines.push([keyOf(r.count_date), SERVICES[r.service].label, r.adults, r.kids, r.teens, r.little, totalOf(r), r.entered_by].map(cell).join(','));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cbc-attendance-${today()}.csv"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send('\ufeff' + lines.join('\r\n') + '\r\n');
  });

  // ---- the tucked-away counting page
  const page = (req, res, body) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    render(req, res, html`<div class="hc-page">${body}</div><script src="/js/count.js?v=1" defer></script>`, { title: 'Head count', bare: true });
  };
  app.get('/count', async (req, res) => {
    if (!(await pinHash())) return page(req, res, html`<h1>Head count</h1><p>This page isn’t turned on yet. Ask the church office.</p>`);
    if (!(await unlocked(req)))
      return page(req, res, html`<h1>Head count</h1>
        <form method="post" action="/count/pin" class="hc-pin">${P.csrfField(res.locals.csrf)}
          <div class="field"><label for="hc-pin">PIN</label><input id="hc-pin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="8" required autofocus></div>
          <button class="btn" type="submit">Open</button>
          <p class="small muted">You only type it once on this phone.</p>
        </form>`);
    const { service, date } = pick(req.query);
    const saved = req.session.hcSaved || null;
    delete req.session.hcSaved;
    page(req, res, html`<h1>Head count</h1>
      ${form({ action: '/count', csrf: res.locals.csrf, service, date, row: await load(date, service), saved })}
      <h2 class="hc-recent">Recent counts</h2>${history(await recent(8), '/count')}`);
  });
  app.post('/count/pin', security.rateLimit('count-pin', { max: 8, windowMs: 15 * 60000 }), async (req, res) => {
    const hash = await pinHash();
    if (hash && (await security.verifyPassword(String(req.body.pin || '').trim(), hash))) {
      res.cookie(COOKIE, unlockToken(hash), { maxAge: 365 * 86400, secure });
    } else security.flash(req, 'error', 'That PIN isn’t right.');
    res.redirect('/count');
  });
  app.post('/count', async (req, res) => {
    if (!(await unlocked(req))) return res.redirect('/count');
    const r = await save(req.body, 'Counting page');
    if (r.error) security.flash(req, 'error', r.error);
    else req.session.hcSaved = { date: r.date, total: r.total };
    res.redirect(`/count?service=${encodeURIComponent(r.service || req.body.service || '')}&date=${encodeURIComponent(r.date || req.body.date || '')}`);
  });
}

module.exports = { routes, totalOf, SERVICES };
