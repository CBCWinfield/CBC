/* Heart Turn Global: Give to a specific need (the Give page). The needs are in /give/causes.json; the build writes
   them into the page, and this script draws them again from the live file, starts a gift toward one on Stripe's
   secure checkout inside the page (give.js's HTGGive.checkout: POST /give/checkout on the accounts server, with the
   need's id; the server marks the gift “Gift toward: <title>” and records its note), and, for the owner only, edits and publishes them.
   Owner: the Studio's GitHub key in this browser (localStorage htg-sm-ghkey) shows an "Edit needs" button; so does
   /give/#edit-needs, which asks for the key. Publishing is one GitHub commit (causes.json, the page's cards and any
   new picture), like the Studio; Render redeploys the site a minute or two later. The key is only sent to
   api.github.com. Keep section() in step with needs_section() in _build/build.py (tests/pages.js compares them). */
(function () {
  'use strict';
  var S = window.HTGSite;
  var KEY = 'htg-sm-ghkey'; // the Studio's key (studio/js/publish.js)
  var GH = { api: 'https://api.github.com', repo: 'aryker55/heartturn-site', branch: 'main' };
  var NOJS = '#give'; // without JavaScript a need's Give link goes to the gift card (and its note on how to give)
  var $ = function (s, r) {
    return (r || document).querySelector(s);
  };

  /* ---------------------------------------------------------------- the cards (same markup as the build) */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
  }
  function money(n) {
    n = Number(n);
    return (
      '$' +
      (n === Math.floor(n)
        ? n.toLocaleString('en-US')
        : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
    );
  }
  function src(s) {
    s = String(s || '').trim();
    return /^(\/(?!\/)|https:\/\/)/.test(s) ? s : '';
  }
  function cid(c) {
    return (
      String(c.id || '')
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '') || 'need'
    );
  }
  function isNum(n) {
    return typeof n === 'number' && isFinite(n);
  }
  function card(c) {
    var i = cid(c),
      t = c.title || '',
      amt = c.amount,
      raised = c.raised;
    var b = src(c.before),
      a = src(c.after),
      im = src(c.image),
      media = '';
    if (b && a)
      media =
        '<div class="need-ba"><figure><img src="' +
        esc(b) +
        '" alt="' +
        esc(c.beforeAlt) +
        '" loading="lazy"><figcaption>Before</figcaption></figure><figure><img src="' +
        esc(a) +
        '" alt="' +
        esc(c.afterAlt) +
        '" loading="lazy"><figcaption>After</figcaption></figure></div>';
    else if (im) media = '<img class="need-img" src="' + esc(im) + '" alt="' + esc(c.imageAlt) + '" loading="lazy">';
    var paras = String(c.text || '')
      .trim()
      .split(/\n\s*\n/)
      .filter(function (p) {
        return p.trim();
      })
      .map(function (p) {
        return '<p>' + esc(p.trim().replace(/\s*\n\s*/g, ' ')) + '</p>';
      })
      .join('');
    var prog = '';
    if (isNum(raised) && raised >= 0) {
      var pct = Math.min(100, Math.floor((raised * 100) / amt + 0.5));
      prog =
        '<div class="need-prog"><div class="need-bar" role="progressbar" aria-label="Given so far" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
        pct +
        '" aria-valuetext="' +
        money(raised) +
        ' of ' +
        money(amt) +
        '"><span style="width:' +
        pct +
        '%"></span></div><p><b>' +
        money(raised) +
        '</b> given of ' +
        money(amt) +
        '</p></div>';
    }
    var note = c.note || t;
    return (
      '<article class="need" id="need-' +
      i +
      '" data-need="' +
      i +
      '">' +
      media +
      '<div class="need-body"><h3 class="need-t">' +
      esc(t) +
      '</h3><p class="need-goal"><b>' +
      money(amt) +
      '</b> <span>meets this need</span></p>' +
      paras +
      prog +
      '<div class="need-actions"><a class="btn btn-dawn" href="' +
      NOJS +
      '" data-need-give>Give ' +
      money(amt) +
      '</a><button class="btn btn-line" type="button" data-need-more aria-expanded="false" aria-controls="need-' +
      i +
      '-more">Give another amount</button></div><div class="need-more" id="need-' +
      i +
      '-more" hidden><label for="need-' +
      i +
      '-amt">Your gift toward this need (USD)</label><div class="need-more-row"><input class="input" id="need-' +
      i +
      '-amt" type="number" inputmode="decimal" min="1" step="1" placeholder="Amount" aria-describedby="need-' +
      i +
      '-amt-err"><button class="btn btn-dawn" type="button" data-need-give-other>Give</button></div><p class="err" id="need-' +
      i +
      '-amt-err"></p></div><p class="need-mark">At checkout your gift is marked “' +
      esc(note) +
      '”, so it goes to this need.</p></div></article>'
    );
  }
  function shownOf(list) {
    return list.filter(function (c) {
      return !c.hidden;
    });
  }
  function section(list) {
    var shown = shownOf(list);
    return (
      '<!--needs--><section class="section needs" id="needs" aria-labelledby="needs-h" data-needs' +
      (shown.length ? '' : ' hidden') +
      '><div class="wrap"><div class="needs-head"><div><h2 class="d-m" id="needs-h">Give to a specific need</h2>' +
      '<p class="lede">Some needs have a clear price. Choose one, and your gift goes to Heart Turn Global for that need.</p></div><div class="needs-owner" data-needs-owner></div></div>' +
      '<div class="needs-list" data-needs-list>' +
      shown.map(card).join('') +
      '</div><div class="notice" id="needs-notice" aria-live="polite"></div></div></section><!--/needs-->'
    );
  }
  window.HTGNeeds = { section: section, card: card };

  var sec = $('#needs');
  if (!sec) return;
  var listEl = $('[data-needs-list]', sec),
    ownerEl = $('[data-needs-owner]', sec),
    out = $('#needs-notice');
  var published = null, // the causes as on the site
    about = '',
    touched = false,
    editing = false;
  var blobs = {}; // new pictures waiting to be published: '/give/img/x.webp' -> { blob, url }

  function paint(list) {
    var shown = shownOf(list);
    listEl.innerHTML = shown.length
      ? shown.map(card).join('')
      : editing
        ? '<p class="needs-empty">No needs are showing. Add one, or tick “Show on the page”.</p>'
        : '';
    // Pictures picked in the editor show from this browser until they are published.
    Array.prototype.forEach.call(listEl.querySelectorAll('img'), function (img) {
      var b = blobs[img.getAttribute('src')];
      if (b) img.src = b.url;
    });
    sec.hidden = !shown.length && !owner();
  }
  function find(el) {
    var art = el.closest('[data-need]'),
      id = art && art.getAttribute('data-need'),
      list = editing ? draft : published || readPage();
    return (
      list.filter(function (c) {
        return cid(c) === id;
      })[0] || null
    );
  }

  /* ---------------------------------------------------------------- giving toward a need */
  function give(c, amount, btn) {
    var label = btn.textContent,
      note = c.note || c.title,
      email = S.EMAIL;
    btn.disabled = true;
    btn.textContent = 'Opening secure checkout…';
    window.HTGGive.checkout({ amount: amount, frequency: 'one_time', need: cid(c) }, function () {
      S.notice(out, 'wait', 'Waking up our server. This can take up to a minute the first time…');
    })
      .then(function () {
        // Stripe's form is showing at the top of the page (give.js), or the page is going to Stripe's own
        out.className = out.className.replace(/\s*\b(ok|bad|wait)\b/g, '');
        out.textContent = '';
        btn.disabled = false;
        btn.textContent = label;
      })
      .catch(function (e) {
        if (e && !e.status) console.warn('need gift', e);
        S.notice(
          out,
          'bad',
          e && e.status && e.message
            ? esc(e.message)
            : 'Checkout didn’t open. Try again in a moment, or write to <a href="mailto:' +
                email +
                '">' +
                email +
                '</a> about a gift toward “' +
                esc(note) +
                '”.'
        );
        btn.disabled = false;
        btn.textContent = label;
      });
  }
  listEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-need-give], [data-need-more], [data-need-give-other]');
    if (!b) return;
    var c = find(b);
    if (!c) return;
    touched = true;
    if (b.hasAttribute('data-need-give')) {
      e.preventDefault();
      give(c, Number(c.amount), b);
    } else if (b.hasAttribute('data-need-more')) {
      var box = document.getElementById(b.getAttribute('aria-controls')),
        open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      box.hidden = !open;
      if (open) $('input', box).focus();
    } else {
      var inp = $('input', b.closest('.need-more')),
        v = Number(inp.value);
      if (!(v >= 1)) return S.setErr(inp, 'Enter an amount of $1 or more.');
      if (v > 25000) return S.setErr(inp, 'For a gift over $25,000, please write to us first.');
      S.setErr(inp, '');
      give(c, Math.round(v * 100) / 100, b);
    }
  });
  listEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches('.need-more input')) {
      e.preventDefault();
      $('[data-need-give-other]', e.target.closest('.need-more')).click();
    }
  });

  fetch('/give/causes.json', { cache: 'no-cache' })
    .then(function (r) {
      if (!r.ok) throw new Error('causes ' + r.status);
      return r.json();
    })
    .then(function (j) {
      about = j.about || '';
      published = Array.isArray(j.causes) ? j.causes : [];
      if (!touched && !editing) paint(published);
    })
    .catch(function (e) {
      console.warn('needs: keeping the cards in the page', e);
    });

  /* ---------------------------------------------------------------- the owner's editor */
  var memKey = '';
  function key() {
    var k = '';
    try {
      k = localStorage.getItem(KEY) || '';
    } catch (e) {
      /* storage off */
    }
    return String(k || memKey).trim();
  }
  function owner() {
    return !!key() || location.hash === '#edit-needs';
  }
  function ownerButton() {
    if (!owner() || ownerEl.firstChild) return;
    ownerEl.innerHTML = '<button class="btn btn-line needs-edit-btn" type="button" data-needs-edit>Edit needs</button>';
    sec.hidden = false;
  }
  ownerButton();
  ownerEl.addEventListener('click', function (e) {
    if (e.target.closest('[data-needs-edit]')) openEditor();
  });
  function fromHash() {
    if (location.hash === '#edit-needs') {
      ownerButton();
      openEditor();
    }
  }
  window.addEventListener('hashchange', fromHash);
  setTimeout(fromHash, 0);

  var draft = [],
    ed = null;
  function clone(list) {
    return JSON.parse(JSON.stringify(list || []));
  }
  function slug(s) {
    return (
      String(s || '')
        .toLowerCase()
        .replace(/[’']/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40) || 'need'
    );
  }
  function uniqueId(base, skip) {
    var id = base,
      n = 2;
    while (
      draft.some(function (c) {
        return c !== skip && cid(c) === id;
      })
    )
      id = base + '-' + n++;
    return id;
  }
  function mode(c) {
    return c.before || c.after ? 'ba' : c.image ? 'one' : 'none';
  }
  function openEditor() {
    if (editing) return ed.scrollIntoView({ block: 'start' });
    editing = true;
    draft = clone(published || readPage());
    draft.forEach(function (c) {
      c._mode = mode(c);
    });
    ed = document.createElement('div');
    ed.className = 'needs-editor';
    ed.id = 'needs-editor';
    ed.setAttribute('role', 'region');
    ed.setAttribute('aria-labelledby', 'ne-h');
    $('.needs-head', sec).after(ed);
    drawEditor();
    paint(draft);
    loadPictures();
    ed.scrollIntoView({ block: 'start' });
  }
  // Without the live file (it didn't load), start from the cards in the page.
  function readPage() {
    return Array.prototype.map.call(listEl.querySelectorAll('[data-need]'), function (a) {
      return {
        id: a.getAttribute('data-need'),
        title: $('.need-t', a).textContent,
        amount: Number($('.need-goal b', a).textContent.replace(/[$,]/g, '')),
        raised: null,
        text: Array.prototype.map
          .call(a.querySelectorAll('.need-body > p:not([class])'), function (p) {
            return p.textContent;
          })
          .join('\n\n'),
        note: '',
        hidden: false,
      };
    });
  }
  function closeEditor() {
    editing = false;
    if (ed) ed.remove();
    ed = null;
    paint(published || draft);
  }
  var pictures = [];
  function loadPictures() {
    if (!key()) return;
    gh('GET', '/contents/give/img?ref=' + GH.branch)
      .then(function (l) {
        pictures = (l || [])
          .filter(function (f) {
            return /\.(webp|png|jpe?g|gif|avif)$/i.test(f.name);
          })
          .map(function (f) {
            return '/give/img/' + f.name;
          });
        var dl = $('#ne-pics', ed);
        if (dl)
          dl.innerHTML = pictures
            .map(function (p) {
              return '<option value="' + esc(p) + '">';
            })
            .join('');
      })
      .catch(function () {
        /* the list is only a help */
      });
  }

  function field(i, name, label, val, opts) {
    opts = opts || {};
    var id = 'ne-' + i + '-' + name;
    var input = opts.area
      ? '<textarea class="input" id="' +
        id +
        '" data-f="' +
        name +
        '" rows="5" aria-describedby="' +
        id +
        '-err">' +
        esc(val) +
        '</textarea>'
      : '<input class="input" id="' +
        id +
        '" data-f="' +
        name +
        '" type="' +
        (opts.type || 'text') +
        '"' +
        (opts.type === 'number' ? ' inputmode="decimal" min="0" step="any"' : '') +
        (opts.list ? ' list="ne-pics"' : '') +
        (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') +
        ' value="' +
        esc(val == null ? '' : val) +
        '" aria-describedby="' +
        id +
        '-err' +
        (opts.hint ? ' ' + id + '-hint' : '') +
        '">';
    return (
      '<div class="field' +
      (opts.wide ? ' ne-wide' : '') +
      '"><label for="' +
      id +
      '">' +
      label +
      '</label>' +
      (opts.hint ? '<p class="hint" id="' + id + '-hint">' + opts.hint + '</p>' : '') +
      input +
      '<p class="err" id="' +
      id +
      '-err"></p></div>'
    );
  }
  function picture(i, name, label, c) {
    return (
      '<div class="ne-pic">' +
      field(i, name, label + ' address', c[name], {
        list: true,
        ph: '/give/img/picture.webp',
        hint: 'A picture on this site (starts with /), or choose a file.',
      }) +
      '<div class="field"><label for="ne-' +
      i +
      '-' +
      name +
      '-file">Choose a file for the ' +
      label.toLowerCase() +
      '</label><input class="ne-file" id="ne-' +
      i +
      '-' +
      name +
      '-file" type="file" accept="image/*" data-up="' +
      name +
      '"></div>' +
      field(i, name + 'Alt', 'Describe the ' + label.toLowerCase() + ' (alt text)', c[name + 'Alt'], {
        ph: 'What the picture shows',
      }) +
      '</div>'
    );
  }
  function item(c, i) {
    var m = c._mode;
    return (
      '<fieldset class="ne-item" data-i="' +
      i +
      '"><legend>' +
      (i + 1) +
      '. ' +
      esc(c.title || 'New need') +
      (c.hidden ? ' <span class="ne-tag">Hidden</span>' : '') +
      '</legend><div class="ne-grid">' +
      field(i, 'title', 'Title', c.title, { wide: true, ph: 'Upgrade the kids’ illustrations' }) +
      field(i, 'amount', 'Amount (USD)', c.amount, { type: 'number', ph: '1200' }) +
      field(i, 'raised', 'Given so far (USD, optional)', c.raised, {
        type: 'number',
        hint: 'Shows a progress bar. Leave empty to hide it.',
      }) +
      field(i, 'text', 'What it is, and what a gift does', c.text, {
        area: true,
        wide: true,
        hint: 'A blank line starts a new paragraph.',
      }) +
      field(i, 'note', 'Note on the gift (optional)', c.note, {
        wide: true,
        ph: c.title || 'Illustration upgrade',
        hint: 'Short words that tell you what a gift was for. The title is used if this is empty.',
      }) +
      '<div class="field ne-wide"><label for="ne-' +
      i +
      '-mode">Picture</label><select class="input" id="ne-' +
      i +
      '-mode" data-mode><option value="none"' +
      (m === 'none' ? ' selected' : '') +
      '>No picture</option><option value="one"' +
      (m === 'one' ? ' selected' : '') +
      '>One picture</option><option value="ba"' +
      (m === 'ba' ? ' selected' : '') +
      '>Before and after</option></select></div>' +
      (m === 'one' ? picture(i, 'image', 'Picture', c) : '') +
      (m === 'ba' ? picture(i, 'before', 'Before picture', c) + picture(i, 'after', 'After picture', c) : '') +
      '</div><div class="ne-row"><label class="ne-check"><input type="checkbox" data-show' +
      (c.hidden ? '' : ' checked') +
      '> Show on the page</label><span class="ne-sp"></span>' +
      '<button class="btn btn-line ne-sm" type="button" data-act="up"' +
      (i === 0 ? ' disabled' : '') +
      '>Move up</button><button class="btn btn-line ne-sm" type="button" data-act="down"' +
      (i === draft.length - 1 ? ' disabled' : '') +
      '>Move down</button><button class="btn btn-line ne-sm ne-del" type="button" data-act="del">Delete</button></div></fieldset>'
    );
  }
  function drawEditor() {
    var k = key();
    ed.innerHTML =
      '<div class="ne-top"><h3 class="ne-h" id="ne-h">Edit needs</h3><button class="btn btn-line ne-sm" type="button" data-act="close">Close</button></div>' +
      '<p class="ne-help">Only you see this. The cards below show your changes as you type; Publish puts them on the site.</p>' +
      (k
        ? ''
        : '<div class="ne-key"><div class="field"><label for="ne-key">GitHub key (the same one the Studio uses)</label><input class="input" id="ne-key" type="password" autocomplete="off" spellcheck="false" aria-describedby="ne-key-err"><p class="err" id="ne-key-err"></p></div><label class="ne-check"><input type="checkbox" id="ne-remember" checked> Remember it in this browser</label></div>') +
      '<datalist id="ne-pics"></datalist><div class="ne-items">' +
      draft.map(item).join('') +
      '</div><div class="ne-foot"><button class="btn btn-line" type="button" data-act="add">Add a need</button><span class="ne-sp"></span><button class="btn btn-dawn" type="button" data-act="publish">Publish</button></div>' +
      '<div class="notice" id="ne-notice" aria-live="polite"></div>';
    if (pictures.length)
      $('#ne-pics', ed).innerHTML = pictures
        .map(function (p) {
          return '<option value="' + esc(p) + '">';
        })
        .join('');
    ed.oninput = onInput;
    ed.onchange = onChange;
    ed.onclick = onClick;
  }
  function idx(el) {
    var f = el.closest('[data-i]');
    return f ? Number(f.getAttribute('data-i')) : -1;
  }
  function onInput(e) {
    var t = e.target,
      i = idx(t),
      f = t.getAttribute('data-f');
    if (i < 0 || !f) return;
    var c = draft[i],
      v = t.value;
    if (f === 'amount' || f === 'raised') c[f] = v.trim() === '' ? null : Number(v);
    else c[f] = v;
    if (f === 'title') {
      var lg = t.closest('fieldset').querySelector('legend');
      lg.innerHTML =
        i + 1 + '. ' + esc(c.title || 'New need') + (c.hidden ? ' <span class="ne-tag">Hidden</span>' : '');
    }
    paint(draft);
  }
  function onChange(e) {
    var t = e.target,
      i = idx(t);
    if (i < 0) return;
    var c = draft[i];
    if (t.hasAttribute('data-mode')) {
      c._mode = t.value;
      redraw('#ne-' + i + '-mode');
    } else if (t.hasAttribute('data-show')) {
      c.hidden = !t.checked;
      redraw();
    } else if (t.hasAttribute('data-up') && t.files && t.files[0]) {
      var name = t.getAttribute('data-up');
      shrink(t.files[0])
        .then(function (b) {
          var path = '/give/img/' + slug(c.title) + '-' + Date.now().toString(36) + b.ext;
          blobs[path] = { blob: b.blob, url: URL.createObjectURL(b.blob) };
          c[name] = path;
          redraw('#ne-' + i + '-' + name + 'Alt');
        })
        .catch(function (err) {
          S.notice($('#ne-notice', ed), 'bad', esc(err.message));
        });
    }
  }
  function redraw(focus) {
    drawEditor();
    paint(draft);
    var f = focus && $(focus, ed);
    if (f) f.focus();
  }
  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act'),
      i = idx(b);
    if (act === 'close') return closeEditor();
    if (act === 'publish') return publish(b);
    if (act === 'add') {
      draft.push({
        id: uniqueId('need-' + (draft.length + 1)),
        title: '',
        amount: null,
        raised: null,
        text: '',
        note: '',
        image: '',
        imageAlt: '',
        before: '',
        beforeAlt: '',
        after: '',
        afterAlt: '',
        hidden: false,
        _mode: 'none',
        _new: true,
      });
      return redraw('#ne-' + (draft.length - 1) + '-title');
    }
    if (act === 'up' && i > 0) {
      draft.splice(i - 1, 0, draft.splice(i, 1)[0]);
      return redraw('#ne-' + (i - 1) + '-title');
    }
    if (act === 'down' && i < draft.length - 1) {
      draft.splice(i + 1, 0, draft.splice(i, 1)[0]);
      return redraw('#ne-' + (i + 1) + '-title');
    }
    if (act === 'del') {
      if (!window.confirm('Delete “' + (draft[i].title || 'this need') + '”? It leaves the page when you publish.'))
        return;
      draft.splice(i, 1);
      return redraw();
    }
  }

  // A chosen picture is made a WebP (or JPEG) at most 1600 pixels wide before it is published.
  function shrink(file) {
    return new Promise(function (res, rej) {
      if (!/^image\//.test(file.type)) return rej(new Error('That file isn’t a picture.'));
      var img = new Image(),
        url = URL.createObjectURL(file);
      img.onload = function () {
        var w = Math.min(1600, img.naturalWidth),
          h = Math.round((img.naturalHeight * w) / img.naturalWidth);
        var cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        cv.toBlob(
          function (b) {
            if (!b) return rej(new Error('The picture couldn’t be read.'));
            if (b.type === 'image/webp') return res({ blob: b, ext: '.webp' });
            cv.toBlob(
              function (j) {
                return j ? res({ blob: j, ext: '.jpg' }) : rej(new Error('The picture couldn’t be read.'));
              },
              'image/jpeg',
              0.85
            );
          },
          'image/webp',
          0.82
        );
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        rej(new Error('The picture couldn’t be opened.'));
      };
      img.src = url;
    });
  }

  /* ---------------------------------------------------------------- checking and publishing */
  function clean(c) {
    var m = c._mode;
    var o = {
      id: c._new ? uniqueId(slug(c.title), c) : cid(c),
      title: String(c.title || '').trim(),
      amount: Number(c.amount),
      raised: c.raised == null || c.raised === '' ? null : Number(c.raised),
      text: String(c.text || '').trim(),
      note: String(c.note || '').trim(),
      image: m === 'one' ? String(c.image || '').trim() : '',
      imageAlt: m === 'one' ? String(c.imageAlt || '').trim() : '',
      before: m === 'ba' ? String(c.before || '').trim() : '',
      beforeAlt: m === 'ba' ? String(c.beforeAlt || '').trim() : '',
      after: m === 'ba' ? String(c.after || '').trim() : '',
      afterAlt: m === 'ba' ? String(c.afterAlt || '').trim() : '',
      hidden: !!c.hidden,
    };
    return o;
  }
  function check() {
    var errs = [];
    function err(i, f, msg) {
      errs.push({ i: i, f: f, msg: msg });
    }
    draft.forEach(function (c, i) {
      var o = clean(c);
      if (!o.title) err(i, 'title', 'Give this need a title.');
      else if (o.title.length > 120) err(i, 'title', 'Keep the title under 120 characters.');
      if (!isNum(o.amount) || !(o.amount >= 1)) err(i, 'amount', 'Enter the amount in dollars, like 1200.');
      else if (o.amount > 1000000) err(i, 'amount', 'Enter an amount under $1,000,000.');
      if (o.raised != null && (!isNum(o.raised) || o.raised < 0))
        err(i, 'raised', 'Enter dollars given so far, like 300, or leave it empty.');
      if (o.note.length > 200) err(i, 'note', 'Keep the note under 200 characters.');
      ['image', 'before', 'after'].forEach(function (p) {
        if (c._mode === (p === 'image' ? 'one' : 'ba')) {
          if (!o[p]) err(i, p, 'Choose a picture, or set Picture to “No picture”.');
          else if (!src(o[p]))
            err(i, p, 'Use an address on this site that starts with /, or one that starts with https://.');
          else if (!o[p + 'Alt']) err(i, p + 'Alt', 'Describe the picture for people who can’t see it.');
        }
      });
    });
    return errs;
  }
  function showErrors(errs) {
    Array.prototype.forEach.call(ed.querySelectorAll('[aria-invalid="true"]'), function (x) {
      S.setErr(x, '');
    });
    errs.forEach(function (e) {
      var el = $('#ne-' + e.i + '-' + e.f, ed);
      if (el) S.setErr(el, e.msg);
    });
    if (errs.length) {
      var first = $('#ne-' + errs[0].i + '-' + errs[0].f, ed);
      if (first) first.focus();
    }
  }
  function ghErr(status, msg) {
    var t =
      status === 401
        ? 'GitHub didn’t accept the key. It may have expired or been mistyped; make a new one in the Studio’s settings.'
        : status === 403 && /rate limit/i.test(msg || '')
          ? 'GitHub says too many requests right now. Wait a minute and try again.'
          : status === 403
            ? 'The key can’t write to the site. It needs “Contents: Read and write” on aryker55/heartturn-site.'
            : status === 404
              ? 'The key can’t see aryker55/heartturn-site. Give it access to that repository.'
              : status === 409 || status === 422
                ? 'The site changed while publishing. Try again.'
                : 'GitHub error ' + status + (msg ? ': ' + msg : '');
    var e = new Error(t);
    e.status = status;
    return e;
  }
  function gh(method, path, body, raw) {
    var k = key();
    if (!k) return Promise.reject(new Error('Add your GitHub key first.'));
    var headers = {
      Authorization: 'Bearer ' + k,
      Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (body) headers['Content-Type'] = 'application/json';
    return fetch(GH.api + '/repos/' + GH.repo + path, {
      method: method,
      headers: headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    }).then(
      function (r) {
        if (r.status === 404 && raw) return null;
        if (!r.ok)
          return r
            .json()
            .catch(function () {
              return {};
            })
            .then(function (j) {
              throw ghErr(r.status, j.message);
            });
        return raw ? r.text() : r.json();
      },
      function () {
        throw new Error('Couldn’t reach GitHub. Check the connection and try again.');
      }
    );
  }
  function b64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () {
        res(String(r.result).split(',')[1]);
      };
      r.onerror = function () {
        rej(new Error('Couldn’t read a picture.'));
      };
      r.readAsDataURL(blob);
    });
  }
  function blobSha(f) {
    return (
      f.blob
        ? b64(f.blob).then(function (c) {
            return { content: c, encoding: 'base64' };
          })
        : Promise.resolve({ content: f.text, encoding: 'utf-8' })
    )
      .then(function (b) {
        return gh('POST', '/git/blobs', b);
      })
      .then(function (r) {
        return { path: f.path, mode: '100644', type: 'blob', sha: r.sha };
      });
  }
  // One commit with every file, made on top of the site as it is now (tried again if the site moved meanwhile).
  function commit(make, message, tries) {
    tries = tries || 0;
    return gh('GET', '/git/ref/heads/' + GH.branch)
      .then(function (ref) {
        var head = ref.object.sha;
        return gh('GET', '/git/commits/' + head).then(function (c) {
          return Promise.resolve(make(head))
            .then(function (files) {
              return Promise.all(files.map(blobSha));
            })
            .then(function (tree) {
              return gh('POST', '/git/trees', { base_tree: c.tree.sha, tree: tree });
            })
            .then(function (t) {
              return gh('POST', '/git/commits', { message: message, tree: t.sha, parents: [head] });
            })
            .then(function (nc) {
              return gh('PATCH', '/git/refs/heads/' + GH.branch, { sha: nc.sha, force: false }).then(function () {
                return nc.sha;
              });
            });
        });
      })
      .catch(function (e) {
        if ((e.status === 409 || e.status === 422) && tries < 2) return commit(make, message, tries + 1);
        throw e;
      });
  }
  function publish(btn) {
    var note = $('#ne-notice', ed),
      kin = $('#ne-key', ed);
    if (kin) {
      var k = kin.value.trim();
      if (!k) {
        S.setErr(kin, 'Paste the GitHub key the Studio uses.');
        return kin.focus();
      }
      S.setErr(kin, '');
      memKey = k;
      if ($('#ne-remember', ed).checked)
        try {
          localStorage.setItem(KEY, k);
        } catch (e) {
          /* storage off: kept for this visit */
        }
    }
    var errs = check();
    showErrors(errs);
    if (errs.length) {
      S.notice(
        note,
        'bad',
        'Fix the ' + (errs.length === 1 ? 'one thing' : errs.length + ' things') + ' marked in red, then Publish again.'
      );
      return;
    }
    var causes = draft.map(clean),
      seen = {};
    causes.forEach(function (c) {
      var base = c.id,
        n = 2;
      while (seen[c.id]) c.id = base + '-' + n++;
      seen[c.id] = true;
    });
    var json = JSON.stringify({ about: about, causes: causes }, null, 2) + '\n';
    var used = {};
    causes.forEach(function (c) {
      ['image', 'before', 'after'].forEach(function (p) {
        if (blobs[c[p]]) used[c[p]] = blobs[c[p]].blob;
      });
    });
    btn.disabled = true;
    btn.textContent = 'Publishing…';
    S.notice(note, 'wait', 'Publishing to the site…');
    commit(
      function (head) {
        return gh('GET', '/contents/give/index.html?ref=' + head, null, true).then(function (page) {
          var files = [{ path: 'give/causes.json', text: json }];
          // The cards written into the page (for search engines and browsers without JavaScript) change with it.
          var re = /<!--needs-->[\s\S]*?<!--\/needs-->/;
          if (page && re.test(page)) files.push({ path: 'give/index.html', text: page.replace(re, section(causes)) });
          Object.keys(used).forEach(function (p) {
            files.push({ path: p.slice(1), blob: used[p] });
          });
          return files;
        });
      },
      'Give page needs: ' +
        (causes.length
          ? causes
              .map(function (c) {
                return c.title;
              })
              .join(', ')
          : 'none') +
        ' (from the Give page)'
    )
      .then(function () {
        published = causes;
        draft = clone(causes);
        draft.forEach(function (c) {
          c._mode = mode(c);
        });
        drawEditor();
        paint(draft);
        S.notice(
          $('#ne-notice', ed),
          'ok',
          'Published. Render is updating the site now; the live Give page shows the change in a minute or two.'
        );
      })
      .catch(function (e) {
        btn.disabled = false;
        btn.textContent = 'Publish';
        S.notice(note, 'bad', esc(e.message));
      });
  }
})();
