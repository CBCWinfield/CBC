// keyboard-only walk of every TV feature asked for; prints PASS/FAIL per step. node full.js W H
const H = require('./h.js');
const W = +process.argv[2], HH = +process.argv[3];
const res = [];
const ok = (c, what) => { res.push((c ? 'PASS ' : 'FAIL ') + what); console.log((c ? 'PASS ' : 'FAIL ') + what); };
async function keysTo(p, keys) { let f; for (const st of keys) { const [k, n] = st.split('*'); f = await H.key(p, k, +(n || 1), false); } return f; }
async function seekKey(p, k, pred, n = 40) { for (let i = 0; i < n; i++) { const f = await H.key(p, k, 1, false); if (pred(f)) return f; } return null; }
async function hunt(p, pred) {
  for (const k of ['ArrowRight', 'ArrowLeft']) { const f = await seekKey(p, k, pred, 6); if (f) return f; }
  for (let d = 0; d < 3; d++) {
    let f = await H.key(p, 'ArrowDown', 1, false); if (pred(f)) return f;
    for (const k of ['ArrowLeft', 'ArrowRight']) { f = await seekKey(p, k, pred, 6); if (f) return f; }
  }
  return null;
}
const ringed = (f) => f && !f.none && f.on && (f.verse || /rainbow4|border-image4|label-rainbow4|field|rainbow3\.7/.test(f.ring));
(async () => {
  const s = await H.setup(W, HH); const p = s.p; const tag = W + 'x' + HH;
  const go = async (u) => { await p.goto('about:blank'); await p.goto(s.site.htg + u); await p.waitForFunction(() => window.HTGTV); await p.waitForTimeout(1200); };
  const ae = () => p.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? (a.getAttribute('aria-label') || a.textContent || a.id).trim().slice(0, 50) : ''; });
  const back = async () => { const r = await p.evaluate(() => HTGTV.back()); await p.waitForTimeout(600); return r; };
  // 1 Interactive Bible: side panel finds, photo, tours, modern/ancient, compare
  await go('/interactive-bible/?app=1');
  let f = await keysTo(p, ['ArrowDown']);
  f = await seekKey(p, 'ArrowRight', (x) => /Hide this panel/.test(x.text), 8);
  f = await seekKey(p, 'ArrowDown', (x) => /Finds and evidence/.test(x.text), 3);
  ok(ringed(f) && /Finds and evidence/.test(f.text), tag + ' IB: arrows reach the side panel’s Finds and evidence');
  await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  f = await H.key(p, 'ArrowDown', 1, false);
  ok(ringed(f) && /see the/.test(f.text), tag + ' IB: Down goes into the open finds (' + f.text + ')');
  const findName = f.text;
  await p.keyboard.press('Enter'); await p.waitForTimeout(700);
  f = await H.info(p);
  ok(ringed(f) && /Close/.test(f.text) && f.r[1] < 120, tag + ' IB: the photo opens with the focus on its Close at the top (' + JSON.stringify(f.r) + ')');
  await H.shot(p, 'full-' + tag + '-ib-photo');
  ok(await back() && (await ae()).startsWith(findName.slice(0, 30)), tag + ' IB: Back closes the photo and the focus is back on the find');
  f = await seekKey(p, 'ArrowDown', (x) => /Read more|Add a photo/.test(x.text), 6);
  ok(ringed(f), tag + ' IB: down the finds: ' + (f && f.text));
  await H.shot(p, 'full-' + tag + '-ib-finds');
  // tours
  await go('/interactive-bible/?app=1');
  // the map's tools wrap onto a second row under Following on the live site: left to Following, down, then along
  f = await keysTo(p, ['ArrowDown']); console.log('DBG tour start', JSON.stringify(f));
  f = await seekKey(p, 'ArrowLeft', (x) => x.id === 'jmPerson', 8); console.log('DBG tour person', JSON.stringify(f));
  f = await H.key(p, 'ArrowDown', 1, false); console.log('DBG tour down', JSON.stringify(f));
  if (!/Tour it today/.test(f.text)) f = await seekKey(p, 'ArrowRight', (x) => /Tour it today/.test(x.text), 3);
  ok(ringed(f), tag + ' IB: Tours button reached (' + (f && f.text) + ' / ' + (f && f.cls) + ')');
  await p.keyboard.press('Enter'); await p.waitForTimeout(1500); f = await H.info(p); console.log('DBG tours list', JSON.stringify(f));
  ok(ringed(f) && f.r[3] > 60, tag + ' IB: the tours list opens with the focus on the first tour (' + f.text + ')');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(1500); f = await H.info(p); console.log('DBG tour open', JSON.stringify(f));
  ok(ringed(f) && /Close/.test(f.text) && f.r[1] < 80 && f.r[0] + f.r[2] <= W, tag + ' IB: a tour opens full screen, Close at the top right ' + JSON.stringify(f.r));
  f = await H.key(p, 'ArrowDown', 1, false);
  ok(f.tag === 'IFRAME' && /border-image4/.test(f.ring), tag + ' IB: Down goes into the film, which wears the ring');
  const src = await p.evaluate(() => (document.querySelector('#jmLive iframe')||{}).src||'');
  ok(/autoplay=1/.test(src), tag + ' IB: the tour plays as it opens on a TV');
  const fab = await p.evaluate(() => { const b = document.querySelector('.hb-fab'); return !b || getComputedStyle(b).display === 'none'; });
  ok(fab, tag + ' IB: the floating Bible button stays off the tour');
  await H.shot(p, 'full-' + tag + '-ib-tour');
  ok(await back() && !(await p.evaluate(() => document.documentElement.classList.contains('jm-live-on'))) && /interactive-bible/.test(p.url()), tag + ' IB: Back closes the tour and stays on the page');
  // modern / ancient, following
  await go('/interactive-bible/?app=1');
  await keysTo(p, ['ArrowDown']); f = await seekKey(p, 'ArrowLeft', (x) => x.text === 'Ancient', 6);
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  let pr = await p.evaluate(() => [...document.querySelectorAll('.jm-base [data-base]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent.trim()));
  ok(pr[0] === 'Ancient', tag + ' IB: Enter on Ancient switches the map (' + pr + ')');
  f = await H.key(p, 'ArrowLeft', 1, false); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  pr = await p.evaluate(() => [...document.querySelectorAll('.jm-base [data-base]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent.trim()));
  ok(pr[0] === 'Modern' && ringed(await H.info(p)), tag + ' IB: and back to Modern (the countries of today)');
  f = await H.key(p, 'ArrowLeft', 1, false);
  const before = await p.evaluate(() => document.getElementById('jmPerson').value);
  ok(f.id === 'jmPerson' && ringed(f), tag + ' IB: Following (the person picker) takes the focus with the ring');
  await H.key(p, 'ArrowLeft', 2, false);
  f = await H.key(p, 'ArrowRight', 1, false);
  ok((await p.evaluate(() => document.getElementById('jmPerson').value)) === before && f.id !== 'jmPerson', tag + ' IB: left/right leave the picker without changing who is followed');
  await go('/interactive-bible/?app=1'); await keysTo(p, ['ArrowDown']);
  // compare: tick with Enter
  f = await seekKey(p, 'ArrowRight', (x) => /Compare people/.test(x.text), 6) || await seekKey(p, 'ArrowLeft', (x) => /Compare people/.test(x.text), 10);
  console.log('DBG compare', JSON.stringify(f));
  await p.keyboard.press('Enter'); await p.waitForTimeout(700);
  f = await H.info(p);
  ok(/label-rainbow4/.test(f.ring), tag + ' IB: Compare opens, the tick box’s label wears the ring');
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  ok((await p.evaluate(() => document.activeElement.checked)) === true, tag + ' IB: Enter ticks a person');
  await H.shot(p, 'full-' + tag + '-ib-compare');
  ok(await back() && /Compare people/.test(await ae()), tag + ' IB: Back closes Compare, focus back on its button');
  // 2 Bible: word by word, version, language
  await go('/bible/?app=1#/KJV/JHN/1');
  f = await seekKey(p, 'ArrowDown', (x) => x.verse, 10);
  ok(!!f, tag + ' Bible: arrows reach a verse');
  let word = null;
  for (let i = 0; i < 6 && !word; i++) {
    f = await seekKey(p, 'ArrowRight', (x) => !x.verse, 4);
    if (f && /bx-word/.test(f.cls)) word = f;
    else { word = await seekKey(p, 'ArrowDown', (x) => /bx-word/.test(x.cls), 8); }
  }
  if (!word) {
    // narrow screens: the word by word is in the verse's tools (select on a verse)
    await go('/bible/?app=1#/KJV/JHN/1');
    await seekKey(p, 'ArrowDown', (x) => x.verse, 10); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    word = await seekKey(p, 'ArrowDown', (x) => /bx-word/.test(x.cls), 25);
  }
  ok(ringed(word), tag + ' Bible: arrows reach a Greek word (' + (word && word.text) + ')');
  if (word) {
    await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    const card = await p.evaluate(() => { const c = document.querySelector('.bx-wcard,.bx-wgram,[class*="wcard"],[class*="wg-"]'); return document.body.innerText.match(/Noun|Verb|Article|Preposition|Pronoun/) ? 'grammar shown' : ''; });
    ok(!!card, tag + ' Bible: Enter on the word shows its card (' + card + ')');
    await H.shot(p, 'full-' + tag + '-bible-word');
  }
  await go('/bible/?app=1#/KJV/JHN/1');
  f = await keysTo(p, ['ArrowDown']);
  f = await seekKey(p, 'ArrowUp', (x) => /htg-tab/.test(x.cls), 4);
  f = await seekKey(p, 'ArrowLeft', (x) => x.text === 'Bible', 6);
  f = await H.key(p, 'ArrowDown', 1, false);
  console.log('DBG before ver', JSON.stringify(f));
  f = await seekKey(p, 'ArrowLeft', (x) => /bx-ver/.test(x.cls), 12);
  console.log('DBG ver', JSON.stringify(f));
  ok(ringed(f), tag + ' Bible: the version button is reached along the toolbar');
  await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
  // a few hundred versions: Go to a language, then Spanish, then its versions
  f = await seekKey(p, 'ArrowDown', (x) => /Go to a language/.test(x.text), 4);
  ok(ringed(f), tag + ' Bible: the version list’s Go to a language is reached (' + (f && f.text) + ')');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  f = await H.key(p, 'ArrowDown', 1, false);
  const isSpa = (x) => /^(Spanish|Español)/.test(x.text);
  if (!isSpa(f)) f = (await seekKey(p, 'ArrowLeft', isSpa, 3)) || (await seekKey(p, 'ArrowRight', isSpa, 24));
  ok(ringed(f), tag + ' Bible: the arrows reach Spanish among the languages (' + (f && f.text) + ')');
  await p.keyboard.press('Enter'); await p.waitForTimeout(800);
  f = await H.info(p);
  if (!/Reina|Biblia|Américas/.test(f.text)) f = await seekKey(p, 'ArrowDown', (x) => /Reina|Biblia|Américas/.test(x.text), 12);
  ok(ringed(f), tag + ' Bible: Spanish shows its versions, the focus on one (' + (f && f.text) + ')');
  await H.shot(p, 'full-' + tag + '-bible-versions');
  await p.keyboard.press('Enter'); await p.waitForTimeout(1800);
  const vh = p.url().split('#/')[1] || '';
  ok(!/^KJV\//.test(vh) && /bx-v|version/i.test((await p.evaluate(() => document.activeElement.className + ' ' + (document.activeElement.getAttribute('aria-label') || ''))) || ''), tag + ' Bible: Enter reads it; the focus is back on the version button (' + vh + ' / ' + (await ae()) + ')');
  f = await seekKey(p, 'ArrowUp', (x) => /htg-tab|lang/.test(x.cls), 4);
  f = await seekKey(p, 'ArrowRight', (x) => /Language/.test(x.text), 8);
  ok(ringed(f), tag + ' Bible: the language button is reached along the tabs');
  await p.keyboard.press('Enter'); await p.waitForTimeout(700); f = await H.info(p);
  ok(ringed(f) && /htg-lang-o/.test(f.cls), tag + ' Bible: the language list opens with the focus in it (' + f.text + ')');
  f = await H.key(p, 'ArrowRight', 1, false);
  ok(ringed(f) && /Español/.test(f.text), tag + ' Bible: right goes to Español');
  await H.shot(p, 'full-' + tag + '-bible-lang');
  ok(await back() && /Language/.test(await ae()), tag + ' Bible: Back closes the list, focus back on the button');
  // 3 Say it
  // the microphone floats at the bottom right, beside the reading: right from the line beside it
  await go('/bible/?app=1#/KJV/JHN/1');
  f = await seekKey(p, 'ArrowDown', (x) => x.verse, 10);
  for (let i = 0; i < 30 && f && !/Voice command/.test(f.text); i++) {
    f = await H.key(p, 'ArrowRight', 1, false);
    if (/Voice command/.test(f.text)) break;
    if (!f.verse) f = await H.key(p, 'ArrowLeft', 1, false);
    f = await H.key(p, 'ArrowDown', 1, false);
  }
  if (!f || !/Voice command/.test(f.text)) {
    // a wide screen: the reading's column ends far from it; down to the end of the chapter, where it is next
    await go('/bible/?app=1#/KJV/JHN/1');
    f = await seekKey(p, 'ArrowDown', (x) => /Voice command/.test(x.text), 70);
  }
  console.log('DBG mic', JSON.stringify(f));
  ok(ringed(f), tag + ' Say it: the microphone is reached with the arrows');
  if (f) {
    await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    ok((await p.evaluate(() => document.activeElement.id)) === 'hvSayI', tag + ' Say it: Enter opens the box with the keyboard on the words');
    f = await H.key(p, 'ArrowDown', 1, false); console.log('DBG say down', JSON.stringify(f));
    ok(ringed(f) && f.text === 'Go', tag + ' Say it: Down reaches Go');
    await H.shot(p, 'full-' + tag + '-sayit');
    ok(await back() && /Voice command/.test(await ae()), tag + ' Say it: Back closes it, focus back on the microphone');
  }
  // 4 Kids films
  await go('/kids/?app=1');
  ok(await p.evaluate(() => document.documentElement.classList.contains('tv')), tag + ' Kids: TV mode is on for the kids site');
  f = await seekKey(p, 'ArrowDown', (x) => x.text === 'Present', 8);
  ok(ringed(f), tag + ' Kids: the film’s Present is reached');
  f = await seekKey(p, 'ArrowLeft', (x) => /story-dot|story-btn/.test(x.cls), 6) || await seekKey(p, 'ArrowDown', (x) => /story-dot|story-btn/.test(x.cls), 4);
  ok(f && f.on && /rainbow4/.test(f.ring), tag + ' Kids: the film’s scene buttons are reached (' + (f && f.text) + ')');
  await H.shot(p, 'full-' + tag + '-kids-film');
  // 5 Give
  await go('/give/?app=1');
  f = await seekKey(p, 'ArrowDown', (x) => x.id === 'tvGive', 6);
  ok(ringed(f), tag + ' Give: the QR code takes the focus');
  await H.shot(p, 'full-' + tag + '-give');
  ok(!s.errs.filter((e) => !/tileLayer|layerGroup|maplibre|L is not|Leaflet/i.test(e)).length, tag + ' no script errors (' + s.errs.slice(0, 2) + ')');
  await s.close();
  console.log('SUMMARY', res.filter((r) => r.startsWith('FAIL')).length, 'fail of', res.length);
})();
