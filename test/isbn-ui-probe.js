const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  p.on('response', r => { if (/lookup|googleapis/.test(r.url())) console.log('NET', r.status(), r.url().slice(0, 100)); });
  await p.goto('http://localhost:3100/login'); await p.fill('input[name=email]', 'lib@example.com'); await p.fill('input[name=password]', 'testpass123'); await p.click('button[type=submit]');
  await p.waitForTimeout(1000); await p.goto('http://localhost:3100/admin/books/new');
  for (const isbn of ['9781414316802', '9780310205715']) {
    await p.fill('#b-isbn', ''); await p.type('#b-isbn', isbn, { delay: 30 });
    console.log('BOX', await p.inputValue('#b-isbn'));
    await p.waitForTimeout(9000);
    console.log('STATUS', await p.textContent('#isbn-status'));
    console.log('TITLE', await p.inputValue('[name=title]'));
  }
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
})();
